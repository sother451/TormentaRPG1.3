"""
Converte a ficha do Roll20 (original/fichaTormenta.html + .css) para o Foundry:

  templates/actor/ficha-roll20.hbs   template Handlebars com a mesma estrutura e classes
  styles/ficha-roll20.css            CSS original, escopado para a ficha do Foundry
  module/roll20/campos.mjs           campos salvos, campos calculados, fórmulas e macros

Uso (na pasta foundry/sistema):  python ferramentas/roll20/converter.py

Regras da conversão (as mesmas do Roll20):
- Um campo com fórmula (value="(@{meio_nivel} + ...)") ou só de leitura é CALCULADO: não é salvo,
  o motor (module/roll20/motor.mjs) calcula. Os demais campos são SALVOS em system.<nome>.
- Nomes ficam em minúsculas e "-" vira "_" (no Roll20 os nomes não diferenciam maiúsculas).
- Seções repetíveis viram system.rep_<seção>.<id>.<campo>, com um bloco {{#each}}.
- Botões de rolagem guardam a macro original; a ficha a interpreta ao clicar.
Só usa a biblioteca padrão do Python.
"""
import html
import html.parser
import json
import pathlib
import re

AQUI = pathlib.Path(__file__).resolve().parent
SISTEMA = AQUI.parent.parent
ORIGINAL = AQUI / "original"

ABAS = ["personagem", "parametro", "ataque", "habilidade", "magia", "inventario", "nota", "configuracao"]
# Estados só de interface (no Roll20 eram atributos escondidos mudados por botões).
ESTADO_UI = {"sheettab": "aba", "tab_magias": "tab_magias", "tab_filtro": "tab_filtro", "filtro_cor": "filtro_cor"}  # os três últimos saem com aba_de_magias()

# Saídas dos scripts (sheet workers) do Roll20: sempre calculadas, mesmo quando o HTML as mostra editáveis.
SAIDAS_DE_SCRIPT = {
    "for", "des", "con", "int", "sab", "car",
    "for_mod", "des_mod", "con_mod", "int_mod", "sab_mod", "car_mod",
    "nivel", "bba", "pv_classes", "ca_des", "furtividade_tamanho", "peso_dinheiro", "peso_inventario",
}
# Alvos da lista de modificadores ("parametroLista" no script do Roll20): o script sobrescreve todos.
ALVOS_DE_MODIFICADOR = [
    "acrobacia_outros", "adestrar_animais_outros", "ataque_cac_outros", "ataque_dis_outros", "ataques_outros",
    "atletismo_outros", "atuacao_outros", "ca_outros", "car_outros", "cavalgar_outros", "con_outros",
    "conhecimento_outros", "curar_outros", "dano_cac_outros", "dano_dis_outros", "dano_magia_outros", "danos_outros",
    "des_outros", "diplomacia_outros", "enganacao_outros", "for_outros", "fortitude_outros", "furtividade_outros",
    "habilidades_outros", "identificar_magia_outros", "iniciativa_outros", "int_outros", "intimidacao_outros",
    "intuicao_outros", "jogatina_outros", "ladinagem_outros", "magia_cd_outros", "meditacao_outros", "nenhum_outros",
    "obter_informacao_outros", "oficio_outros", "percepcao_outros", "pericias_outros", "pm_outros", "pv_outros",
    "pvnivel_outros", "reflexo_outros", "resistencias_outros", "sab_outros", "sobrevivencia_outros", "testes_outros",
    "toque_cac_outros", "toque_dis_outros", "toques_outros", "usos_diarios_outros", "vontade_outros",
    # Foundry: Deslocamento (soma no deslocamento base; Passo Ninja, Movimento Rápido, Corrida...)
    "deslocamento_outros",
]
SAIDAS_DE_SCRIPT |= set(ALVOS_DE_MODIFICADOR)


class ContadorDeMacros:
    """Botões de rolagem com o mesmo nome (o original repete "roll_Melee-Attack-Roll") ganham sufixo."""
    def __init__(self):
        self.vistos = {}

    def chave(self, secao, nome):
        base = f"{secao or ''}:{norm(nome)}"
        n = self.vistos.get(base, 0)
        self.vistos[base] = n + 1
        return base if n == 0 else f"{base}_{n + 1}"
SAIDAS_DE_SCRIPT_REP = {"class": {"xclasse_pvclasse"}, "mods": {"xmod_total"}}
for n in range(10):
    SAIDAS_DE_SCRIPT_REP[f"magias{n}"] = {"xmagias_show"}

ESCOLHIDA = {}
ICONES_DE_ACAO = {"abrir_filtro": "fa-filter", "abrir_grimorio": "fa-book"}

VAZIOS = {"input", "br", "hr", "img", "meta", "link", "col", "area", "base", "wbr", "source"}


def norm(nome: str) -> str:
    return nome.lower().replace("-", "_").replace("$", "s")


def esc_hbs(texto: str) -> str:
    """Chaves literais não podem ser lidas pelo Handlebars."""
    return texto.replace("{{", "\\{{")


def attr_html(nome, valor):
    if valor is None:
        return f" {nome}"
    return f' {nome}="{esc_hbs(html.escape(valor, quote=True))}"'


# --------------------------------------------------------------------------------------------
# 1ª passada: inventário de todos os campos, para decidir o que é salvo e o que é calculado.
# --------------------------------------------------------------------------------------------
class Inventario(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.secao = None
        self.campos = {}          # (secao, nome) -> info
        self.select = None
        self.textarea = None
        self.macros = {}          # "secao:roll" -> texto
        self.contador = ContadorDeMacros()

    def _campo(self, nome, tag, a):
        chave = (self.secao, norm(nome))
        info = self.campos.setdefault(chave, {"ocorrencias": [], "opcoes": [], "original": nome})
        info["ocorrencias"].append({"tag": tag, **a})
        return info

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "fieldset":
            self.secao = norm(a.get("class", "").replace("repeating_", "").split()[0])
        nome = a.get("name", "")
        if tag in ("input", "select", "textarea") and nome.startswith("attr_"):
            info = self._campo(nome[5:], tag, a)
            if tag == "select":
                self.select = info
            if tag == "textarea":
                self.textarea = (info, [])
        if tag == "option" and self.select is not None:
            self.select["opcoes"].append({"valor": a.get("value"), "selected": "selected" in a, "rotulo": ""})
        if tag == "button" and a.get("type") == "roll" and nome.startswith("roll_"):
            self.macros[self.contador.chave(self.secao, nome[5:])] = a.get("value", "")

    def handle_data(self, data):
        if self.select is not None and self.select["opcoes"]:
            op = self.select["opcoes"][-1]
            op["rotulo"] += data
        if self.textarea is not None:
            self.textarea[1].append(data)

    def handle_endtag(self, tag):
        if tag == "fieldset":
            self.secao = None
        if tag == "select":
            self.select = None
        if tag == "textarea" and self.textarea:
            info, partes = self.textarea
            info["texto"] = "".join(partes)
            self.textarea = None


def classificar(inv: Inventario):
    """Devolve (salvos, calculados) por seção: {secao: {nome: definição}}."""
    salvos, calculados = {}, {}
    for (secao, nome), info in inv.campos.items():
        occ = info["ocorrencias"]
        if secao is None and nome in ESTADO_UI or nome == "character_name":
            continue
        forcados = SAIDAS_DE_SCRIPT if secao is None else SAIDAS_DE_SCRIPT_REP.get(secao, set())
        valor = next((o.get("value") for o in occ if o.get("value") is not None), None)
        formula = any("@{" in (o.get("value") or "") for o in occ if o["tag"] == "input")
        editavel = [o for o in occ if not (o["tag"] == "input" and o.get("type") == "hidden")
                    and "readonly" not in o and "disabled" not in o]
        destino = salvos if (editavel and not formula and nome not in forcados) else calculados
        visiveis = [o for o in editavel if "display:none" not in (o.get("style") or "").replace(" ", "")]
        primeiro = (visiveis or editavel)[0] if (destino is salvos) else occ[0]
        tag, tipo = primeiro["tag"], primeiro.get("type", "text")
        d = {"original": info["original"]}
        if destino is salvos:
            # Qual ocorrência do campo envia o valor pelo formulário (a primeira visível);
            # as outras viram "espelhos" (data-campo) que a ficha salva por conta própria.
            ESCOLHIDA[(secao, nome)] = occ.index(primeiro)
        if destino is calculados:
            d["padrao"] = valor if valor is not None else ""
        elif tag == "select":
            ops = [(o["valor"] if o["valor"] is not None else o["rotulo"].strip()) for o in info["opcoes"]]
            escolhida = next((o for o in info["opcoes"] if o["selected"]), info["opcoes"][0] if info["opcoes"] else None)
            d.update(tipo="texto", inicial=(escolhida["valor"] if escolhida and escolhida["valor"] is not None
                                            else (escolhida["rotulo"].strip() if escolhida else "")), opcoes=ops)
        elif tag == "textarea":
            d.update(tipo="texto", inicial=info.get("texto", ""))
        elif tipo == "checkbox":
            d.update(tipo="marcado", inicial=any("checked" in o for o in occ),
                     valorMarcado=primeiro.get("value", "on"))
        elif tipo == "number":
            try:
                ini = float(valor) if valor not in (None, "") else 0
            except ValueError:
                ini = 0
            d.update(tipo="numero", inicial=int(ini) if float(ini).is_integer() else ini)
        else:
            d.update(tipo="texto", inicial=valor or "")
        destino.setdefault(secao or "", {})[nome] = d
    return salvos, calculados


# --------------------------------------------------------------------------------------------
# 2ª passada: reescreve o HTML como template Handlebars.
# --------------------------------------------------------------------------------------------
class Conversor(html.parser.HTMLParser):
    def __init__(self, salvos, calculados):
        super().__init__(convert_charrefs=False)
        self.salvos, self.calculados = salvos, calculados
        self.saida = []
        self.secao = None
        self.select = None          # (expressão do valor, salvo?)
        self.textarea = None
        self.ocorrencias = {}       # quantas vezes cada campo já apareceu
        self.contador = ContadorDeMacros()

    def ref(self, nome):
        return f"v.{nome}"

    def caminho(self, nome):
        return f"system.{nome}" if self.secao is None else f"system.rep_{self.secao}.{{{{id}}}}.{nome}"

    def eh_salvo(self, nome):
        return nome in self.salvos.get(self.secao or "", {})

    def emitir_tag(self, tag, attrs, extra="", fechar=False):
        partes = "".join(attr_html(k, v) for k, v in attrs)
        self.saida.append(f"<{tag}{partes}{extra}{' /' if fechar else ''}>")

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        nome_attr = a.get("name", "")
        resto = [(k, v) for k, v in attrs if k not in ("name", "value", "checked", "selected")]

        if tag == "fieldset":
            self.secao = norm(a.get("class", "").replace("repeating_", "").split()[0])
            self.saida.append(
                f'<div class="repcontainer" data-secao="{self.secao}">{{{{#each @root.reps.{self.secao}}}}}'
                f'<div class="repitem" data-linha="{{{{id}}}}"><div class="itemcontrol">'
                f'<button type="button" class="repcontrol_del" data-action="repApagar" title="Apagar">✕</button></div>')
            return

        if tag in ("input", "select", "textarea") and nome_attr.startswith("attr_"):
            nome = norm(nome_attr[5:])
            tipo = a.get("type", "text")
            if self.secao is None and nome in ESTADO_UI:
                self.emitir_tag(tag, resto, f' value="{{{{@root.ui.{ESTADO_UI[nome]}}}}}"')
                return
            if nome == "character_name":
                self.emitir_tag(tag, resto, ' name="name" value="{{@root.actor.name}}"')
                return
            chave = (self.secao, nome)
            n = self.ocorrencias.get(chave, 0)
            self.ocorrencias[chave] = n + 1
            salvo = self.eh_salvo(nome) and not (tag == "input" and tipo == "hidden")
            ligar = salvo and (n == ESCOLHIDA.get(chave) or tipo == "radio")
            if ligar:
                extra = f' name="{self.caminho(nome)}"'
            elif salvo:
                extra = f' data-campo="{self.caminho(nome)}"'
            else:
                extra = ""
            r = self.ref(nome)
            if tag == "input":
                if tipo == "checkbox":
                    extra += f" {{{{#if {r}}}}}checked{{{{/if}}}}"
                elif tipo == "radio":
                    extra += f' value="{html.escape(a.get("value", ""))}" {{{{#if (eq {r} "{a.get("value", "")}")}}}}checked{{{{/if}}}}'
                elif tipo == "hidden":
                    # Valor bruto, como o Roll20 guarda ("1"/"0", "@{ataque_dis}"): o CSS consulta esses campos.
                    extra += f' value="{{{{b.{nome}}}}}"'
                else:
                    extra += f' value="{{{{{r}}}}}"'
                    if tipo == "text":
                        resto = [(k, v) for k, v in resto if k != "title"]
                        extra += f' title="{{{{{r}}}}}"'
                self.emitir_tag(tag, resto, extra, fechar=True)
            elif tag == "select":
                self.select = r
                self.emitir_tag(tag, resto, extra)
            else:
                self.textarea = True
                self.emitir_tag(tag, resto, extra)
                self.saida.append(f"{{{{{r}}}}}")
            return

        if tag == "option" and self.select:
            valor = a.get("value")
            self.saida.append(("<option" + "".join(attr_html(k, v) for k, v in resto)) +
                              (attr_html("value", valor) if valor is not None else "") + "__SELECIONADA__>")
            self._opcao_pendente = (len(self.saida) - 1, valor)
            return

        if tag == "button" and a.get("type") == "roll" and nome_attr.startswith("roll_"):
            resto = [(k, v) for k, v in resto if k != "type"]
            chave = self.contador.chave(self.secao, nome_attr[5:])
            self.emitir_tag(tag, resto, f' type="button" data-action="rolar" data-macro="{chave}"')
            self.botao = len(self.saida)
            return
        if tag == "button" and a.get("type") == "action" and nome_attr.startswith("act_"):
            acao = nome_attr[4:]
            resto = [(k, v) for k, v in resto if k != "type"]
            if acao in ABAS:
                extra = f' type="button" data-action="aba" data-aba="{acao}" name="{nome_attr}"'
            elif self.secao:
                # Qualquer botão de ação dentro de uma seção dispara clicked:repeating_<seção>.
                extra = ' type="button" data-action="repRolar"'
            else:
                extra = f' type="button" data-action="{acao}"'
            self.emitir_tag(tag, resto, extra)
            self.botao = len(self.saida)
            self.icone = ICONES_DE_ACAO.get(acao)
            return

        self.emitir_tag(tag, attrs, fechar=False)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag == "textarea":
            self.handle_endtag("textarea")

    def handle_data(self, data):
        if self.textarea:
            return
        if self.select and getattr(self, "_opcao_pendente", None):
            i, valor = self._opcao_pendente
            if valor is None:
                valor = html.unescape(data).strip()
            self.saida[i] = self.saida[i].replace(
                "__SELECIONADA__", f' {{{{#if (eq {self.select} "{html.escape(valor, quote=True)}")}}}}selected{{{{/if}}}}')
            self._opcao_pendente = None
        self.saida.append(esc_hbs(data))

    def handle_entityref(self, name):
        if not self.textarea:
            self.saida.append(f"&{name};")

    def handle_charref(self, name):
        if not self.textarea:
            self.saida.append(f"&#{name};")

    def handle_endtag(self, tag):
        if tag == "fieldset":
            s = self.secao
            self.saida.append(
                f'</div>{{{{/each}}}}</div><div class="repcontrol"><button type="button" class="repcontrol_add" '
                f'data-action="repAdicionar" data-secao="{s}">+ Adicionar</button></div>')
            self.secao = None
            return
        if tag == "option" and getattr(self, "_opcao_pendente", None):
            i, valor = self._opcao_pendente
            self.saida[i] = self.saida[i].replace(
                "__SELECIONADA__", f' {{{{#if (eq {self.select} "{html.escape(valor or "", quote=True)}")}}}}selected{{{{/if}}}}')
            self._opcao_pendente = None
        if tag == "select":
            self.select = None
        if tag == "textarea":
            if not self.textarea:
                return              # </textarea> solto: o textarea já foi fechado
            self.textarea = None
        if tag == "button" and getattr(self, "botao", None) is not None:
            texto = "".join(self.saida[self.botao:]).strip()
            icone = getattr(self, "icone", None)
            if icone:                    # letras das fontes de ícones do Roll20 (Pictos)
                self.saida[self.botao:] = [f'<i class="fa-solid {icone}"></i>']
            elif texto in ("", "t"):     # "t" na fonte dicefontd20 do Roll20 é o desenho do d20
                self.saida[self.botao:] = ['<i class="fa-solid fa-dice-d20"></i>']
            self.botao = None
            self.icone = None
        if tag in VAZIOS:
            return
        self.saida.append(f"</{tag}>")

    def handle_comment(self, data):
        pass


# --------------------------------------------------------------------------------------------
# CSS: escopo dentro da ficha do Foundry.
# --------------------------------------------------------------------------------------------
ESCOPO = ".tormenta13-r20 .charsheet"

# Seletores do CSS original que não entram (comparados sem espaços):
# - o botão de rolar perícia sumia quando a perícia não era treinada; no 1.3 pode rolar sem treino.
SELETORES_REMOVIDOS = {".check-pericia-treinada-show:not(:checked)~.button-pericia-treinada"}


def escopar_css(css: str) -> str:
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = css.replace("; !important", " !important;")   # o original tem "!important" fora da declaração

    def seletor(s):
        s = s.strip()
        s = re.sub(r"^\.ui-dialog\s+", "", s)
        if s.startswith(".charsheet"):
            return ".tormenta13-r20 " + s
        return f"{ESCOPO} {s}"

    saida = []
    for sel, corpo in regras_css(css):
        partes = [s for s in dividir_fora_de_aspas(sel, ",")
                  if s.strip() and re.sub(r"\s+", "", s) not in SELETORES_REMOVIDOS]
        if not partes:
            continue
        sel = ",\n".join(seletor(s) for s in partes)
        saida.append(f"{sel} {{{corpo.rstrip()}\n}}")
    return "\n\n".join(saida)


def dividir_fora_de_aspas(texto, separador):
    partes, atual, aspas = [], "", None
    for c in texto:
        if aspas:
            aspas = None if c == aspas else aspas
        elif c in "\"'":
            aspas = c
        elif c == separador:
            partes.append(atual)
            atual = ""
            continue
        atual += c
    partes.append(atual)
    return partes


def regras_css(css):
    """(seletor, corpo) de cada regra; chaves dentro de aspas (ex.: [value="@{x}"]) não contam."""
    regras, atual, aspas, seletor = [], "", None, None
    for c in css:
        if aspas:
            aspas = None if c == aspas else aspas
        elif c in "\"'":
            aspas = c
        elif c == "{" and seletor is None:
            seletor, atual = atual.strip(), ""
            continue
        elif c == "}" and seletor is not None:
            regras.append((seletor, atual))
            seletor, atual = None, ""
            continue
        atual += c
    return regras


# CSS próprio do Foundry: antes do CSS original (base) e depois dele (ajustes, que ganham do original).
CABECALHO_CSS = "/* Gerado por ferramentas/roll20/converter.py a partir da ficha do Roll20. Não edite à mão. */\n"


# Tormenta 1.3 (compendium, Perícias): só podem ser usadas por quem é treinado.
# Perícias que se dividem em várias (uma linha por especialidade).
ESPECIALIZAVEIS = ["atuacao", "conhecimento", "oficio"]


FONTES_DE_BONUS = ["Classe", "Raça", "Magia", "Item", "Talento de Combate", "Talento de Perícia", "Talento de Magia",
                   "Talento de Destino", "Poder Concedido", "Talento da Tormenta", "Talento Racial", "Talento Moreau",
                   "Talento de Classe"]


# Campos que não existem na ficha do Roll20 (só do Foundry):
# - inventário: de que tipo é o item do compêndio, os dados para equipar e se está equipado;
# - armas: de qual linha do inventário a arma veio (para desequipar).
CAMPOS_EXTRAS = {
    "itens": {
        "xitem_tipo": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_dados": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_equipado": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        # Item mágico (module/roll20/itens-magicos.mjs): versão (+1 a +5...), atributo e a vaga que ocupa ("item1" ou "extra:<linha>")
        "xitem_valor": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_atributo": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_vaga": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Arma ou armadura mágica (module/roll20/pecas-magicas.mjs): peça base escolhida e o que a ficha preencheu (JSON)
        "xitem_base": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_aplicado": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Item criado na Forja (module/roll20/forja.mjs): a receita (JSON)
        # Varinhas e cajados: PM guardados ("" = 50) e usos do dia dos itens de poder (itens-de-poder.mjs)
        "xitem_pm": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_usos": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xitem_forja": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
    },
    "arma": {
        "xarma_origem": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Talentos que valem só nesta arma (module/roll20/bonus-talentos.mjs)
        "xarma_especializada": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        "xarma_mestre": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        "xarma_racial": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        "xarma_treinamento": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        # Acuidade: a arma tem a propriedade; "" = ataca com a habilidade da tabela Ataques (Força), "@{des_mod}" = Destreza
        "xarma_acuidade": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        "xarma_hab_ataque": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Arma mágica (module/roll20/pecas-magicas.mjs): qual ataque do item, o que a ficha preencheu, forma e situações marcadas
        "xarma_peca": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xarma_aplicado": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xarma_forma": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xarma_sit1": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        "xarma_sit2": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
    },
    # Linha de Modificadores criada por um talento ("<linha do talento>#<n>")
    # e a fonte do bônus: da mesma fonte só vale o maior ("" = soma sempre)
    "mods": {"xmod_origem": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
             "xmod_fonte": {"original": "(foundry)", "tipo": "texto", "inicial": "", "opcoes": ["", *FONTES_DE_BONUS]},
             "xmod_classe": {"original": "(foundry)", "tipo": "texto", "inicial": ""},  # PM que valem só na reserva desta classe
             "xmod_teto": {"original": "(foundry)", "tipo": "numero", "inicial": 0}},  # modificador até este valor (0 = sem teto)
    # Progressão: vaga que o talento ocupa / habilidade de classe concedida pelo nível
    "talento": {
        "xtal_vaga": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xtal_concedido": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # O que falta do pré-requisito ("" = cumpre): os bônus automáticos do talento ficam desligados
        "xtal_semprereq": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Escolhas feitas na linha (Aspecto da Corrupção, Heranças Moreau...), separadas por "|"
        "xtal_escolhas": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Escolhas em menus e campos livres, uma posição por escolha, separadas por "|"
        "xtal_textos": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Golpe, postura, grito...: "<classe>:<lista>:<opção>", custo e "Em uso" (module/roll20/opcoes-de-classe.mjs)
        "xtal_opcao": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xtal_custo": {"original": "(foundry)", "tipo": "numero", "inicial": 0},
        "xtal_ativa": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        # Estrela da aba Habilidades: "sim" ou "nao" em "Em jogo"; "" = a ficha decide
        "xtal_jogo": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Energia, rodadas de fúria e usos por dia que a regra dá (fórmula): soma no máximo de usos
        "xtal_reserva": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
    },
    # Progressão: atributo escolhido em cada nível par (JSON {"2": "FOR", ...})
    "": {
        "xprog_atributos": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xcd_auto": {"original": "(foundry)", "tipo": "texto", "inicial": ""},  # habilidade da CD posta pela classe
        "xprog_pericias": {"original": "(foundry)", "tipo": "texto", "inicial": ""},  # perícias marcadas pela classe
        # Progressão: escolhas da raça (JSON {raca, pacote: "4/2/-2", atributos: [...], tamanho}; module/roll20/racas.mjs)
        "xprog_raca": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
    },
    # Reserva de PM: tradição que ela paga ("" = qualquer; magia de tradição sem reserva própria usa a marcada "Uso")
    "pms": {"xpm_tradicao": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
            "xpm_classe": {"original": "(foundry)", "tipo": "texto", "inicial": ""},  # classe conjuradora dona da reserva
            "xpm_hab_auto": {"original": "(foundry)", "tipo": "texto", "inicial": ""},  # habilidade posta pela classe
            "xpm_max": {"original": "(foundry)", "tipo": "texto", "inicial": ""}},  # último máximo: Atual acompanha a diferença
}
# Cada especialidade é uma perícia: caixa "treinada" por linha (as antigas, criadas com a perícia treinada, continuam treinadas)
for _pericia in ESPECIALIZAVEIS:
    CAMPOS_EXTRAS[_pericia] = {f"x{_pericia}_treinada": {"original": "(foundry)", "tipo": "marcado", "inicial": True, "valorMarcado": "1"},
                               f"x{_pericia}_origem": {"original": "(foundry)", "tipo": "texto", "inicial": ""}}  # classe que deu a especialidade
# Atributo nulo por raça, classe ou efeito benéfico (module/roll20/atributos-nulos.mjs)
for _a in ("for", "des", "con", "int", "sab", "car"):
    CAMPOS_EXTRAS[""][f"{_a}_nulo"] = {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"}
# Magias: rolam como Cura; perguntar o Aprimorar ao lançar; alcance, alvo e duração por extenso
for _ciclo in range(10):
    CAMPOS_EXTRAS[f"magias{_ciclo}"] = {
        "xmagias_cura": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        "xmagias_aprimora": {"original": "(foundry)", "tipo": "marcado", "inicial": True, "valorMarcado": "1"},
        "xmagias_ataque": {"original": "(foundry)", "tipo": "texto", "inicial": "", "opcoes": ["", "nao", "cac", "dis"]},
        "xmagias_detalhes": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        # Magias conhecidas (aba Progressão): o lugar que ela ocupa; "fora" = dada pela raça, talento ou item
        "xmagias_vaga": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
        "xmagias_fora": {"original": "(foundry)", "tipo": "marcado", "inicial": False, "valorMarcado": "1"},
        # Substituir Magias: "nível>magia que saiu", separadas por | (a magia ocupa o lugar da que saiu)
        "xmagias_troca": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
    }

# Outras Estatísticas: RD, RE e imunidades que o jogador adiciona (item, magia, bênção...; module/roll20/estatisticas.mjs)
for _secao in ("rds", "res", "imunidades"):
    CAMPOS_EXTRAS[_secao] = {
        "xdef_ativo": {"original": "(foundry)", "tipo": "marcado", "inicial": True, "valorMarcado": "1"},
        "xdef_tipo": {"original": "(foundry)", "tipo": "texto", "inicial": "todas" if _secao == "res" else ""},
        "xdef_nome": {"original": "(foundry)", "tipo": "texto", "inicial": ""},
    }
    if _secao != "imunidades":
        CAMPOS_EXTRAS[_secao]["xdef_valor"] = {"original": "(foundry)", "tipo": "numero", "inicial": 0}
        CAMPOS_EXTRAS[_secao]["xdef_fonte"] = {"original": "(foundry)", "tipo": "texto", "inicial": "Item", "opcoes": ["", *FONTES_DE_BONUS]}  # como xmod_fonte

# Usos que restam hoje: magias de nível 0 do talento Devoto (três por dia cada)
CAMPOS_EXTRAS["magias0"]["xmagias_usos"] = {"original": "(foundry)", "tipo": "numero", "inicial": 3}

# Abas só do Foundry (depois das do Roll20): botão na barra e conteúdo vindo de um template próprio.
ABAS_FOUNDRY = [("progressao", "Progressão", "systems/tormenta13/templates/actor/progressao.hbs")]


def fim_do_div(template, inicio):
    """Índice logo depois do </div> que fecha o <div> que começa em `inicio`."""
    nivel, i = 0, inicio
    while True:
        abre = template.find("<div", i)
        fecha = template.find("</div>", i)
        if abre != -1 and abre < fecha:
            nivel, i = nivel + 1, abre + 4
        else:
            nivel, i = nivel - 1, fecha + 6
            if nivel == 0:
                return i


def especialidades_treinadas(macros):
    """Especialidade sem a caixa "treinada": a rolagem perde o bônus de treino (ou soma o de sem-treino.mjs)."""
    for p in ESPECIALIZAVEIS:
        chave = next(k for k in macros if k.startswith(f"{p}:"))
        fim = f"@{{x{p}_valor}}]]"
        assert macros[chave].count(fim) == 1, chave
        macros[chave] = macros[chave].replace(fim, f"@{{x{p}_valor}} + (@{{x{p}_treinada}} - 1) * @{{{p}_treinada}} * @{{pericia_treinada}}"
                                                f" + (1 - @{{x{p}_treinada}}) * @{{{p}_treinada}} * @{{{p}_sem_treino}}]]")


def talentos_nas_armas(template):
    """Armas: caixas dos talentos que valem numa arma só e o bônus que eles dão."""
    i = template.index('<div class="repcontainer" data-secao="arma">')
    j = template.index("{{/each}}", i)
    trecho = template[i:j]
    rotulo = "<b>Mostrar Texto do Macro?</b>"
    assert trecho.count(rotulo) == 1, "linha da arma não encontrada"
    caixa = ('<label title="{rotulo}"><input type="checkbox" name="system.rep_arma.{{{{../id}}}}.{campo}" '
             '{{{{#if ../v.{campo}}}}}checked{{{{/if}}}} /> {rotulo}</label>')
    acuidade = ('{{#if ba.cac}}<div class="t13-arma-talentos t13-acuidade">'
                '{{#unless ba.peloNome}}<label title="A arma tem a propriedade Acuidade"><input type="checkbox" name="system.rep_arma.{{../id}}.xarma_acuidade" '
                '{{#if ../v.xarma_acuidade}}checked{{/if}} /> Acuidade</label>{{else}}<span title="Pela tabela de armas">Acuidade:</span>{{/unless}}'
                '{{#if ba.acuidade}}<label>ataque com <select name="system.rep_arma.{{../id}}.xarma_hab_ataque">'
                '<option value="">{{ba.padrao}}</option><option value="@{des_mod}" {{#if ba.comDestreza}}selected{{/if}}>DES</option></select></label>{{/if}}'
                '{{#if ba.sagaz}}<label title="Ataque Sagaz: a habilidade escolhida entra no dano no lugar de Força">dano com (Ataque Sagaz) '
                '<select data-campo="system.rep_arma.{{../id}}.xarma_habilidade">' + "".join(
                    f'<option value="@{{{a.lower()}_mod}}" {{{{#if (eq ../v.xarma_habilidade "@{{{a.lower()}_mod}}")}}}}selected{{{{/if}}}}>{a}</option>'
                    for a in ("FOR", "DES", "INT", "SAB", "CAR")) + '</select></label>{{/if}}</div>{{/if}}')
    magica = ('{{#if ba.magica}}<div class="t13-arma-talentos t13-arma-magica">'
              '{{#if ba.magica.formas}}<label>Forma <select name="system.rep_arma.{{../id}}.xarma_forma">'
              '{{#each ba.magica.formas}}<option value="{{valor}}"{{#if marcada}} selected{{/if}}>{{texto}}</option>{{/each}}</select></label>{{/if}}'
              '{{#each ba.magica.situacoes}}<label><input type="checkbox" name="system.rep_arma.{{../../id}}.{{campo}}" {{#if marcada}}checked{{/if}} /> {{rotulo}}</label>{{/each}}'
              '{{#if ba.resumo}}<span class="t13-arma-bonus" title="{{ba.fontes}}">{{ba.resumo}} na rolagem</span>{{/if}}'
              '{{#if ba.magica.nota}}<small>{{ba.magica.nota}}</small>{{/if}}</div>{{/if}}')
    bloco = ('{{#with (lookup @root.bonus_armas id) as |ba|}}' + acuidade + magica + '{{#if ba.talentos}}<div class="t13-arma-talentos">Talentos nesta arma: '
             '{{#if ba.xarma_especializada}}' + caixa.format(campo="xarma_especializada", rotulo="Especialização em Arma") + '{{/if}}'
             '{{#if ba.xarma_mestre}}' + caixa.format(campo="xarma_mestre", rotulo="Mestre em Arma") + '{{/if}}'
             '{{#if ba.xarma_racial}}' + caixa.format(campo="xarma_racial", rotulo="Arma racial") + '{{/if}}'
             '{{#if ba.xarma_treinamento}}' + caixa.format(campo="xarma_treinamento", rotulo="Treinamento de Armas") + '{{/if}}'
             '{{#unless ba.magica}}{{#if ba.resumo}}<span class="t13-arma-bonus" title="{{ba.fontes}}">{{ba.resumo}} na rolagem</span>{{/if}}{{/unless}}'
             '</div>{{/if}}{{/with}}\n\t\t\t\t')
    trecho = trecho.replace(rotulo, bloco + rotulo)
    template = template[:i] + trecho + template[j:]
    return template


def meio_nivel_nas_rolagens(calculados, macros, template):
    """Regra da mesa: toda rolagem soma metade do nível. A ficha do Roll20 não somava em ataques, toques e testes de
    habilidade; as tabelas de Ataques e Toques ganham a coluna Nível/2."""
    for campo in ("ataque_cac", "ataque_dis", "toque_cac", "toque_dis"):
        formula = calculados[""][campo]["padrao"]
        assert formula.startswith("(@{bba} + "), campo
        calculados[""][campo]["padrao"] = formula.replace("(@{bba} + ", "(@{meio_nivel} + @{bba} + ", 1)
    for a, chave in (("for", "forcheck"), ("des", "des_check"), ("con", "concheck"), ("int", "intcheck"),
                     ("sab", "sabcheck"), ("car", "carcheck")):
        antes = f"[[1d20 + @{{{a}_mod}}]]"
        assert antes in macros[f":{chave}"], chave
        macros[f":{chave}"] = macros[f":{chave}"].replace(antes, f"[[1d20 + @{{meio_nivel}} + @{{{a}_mod}}]]")
    cabecalho = '<span class="sheet-table-header">BBA</span>'
    celula = ('<span class="sheet-table-data-center"><input type="text" disabled value="{{v.ataque_bba}}" '
              'title="{{v.ataque_bba}}" /></span>')
    assert (template.count(cabecalho), template.count(celula)) == (2, 4), "tabelas de Ataques e Toques"
    template = template.replace(cabecalho, '<span class="sheet-table-header">Nivel/2</span>' + cabecalho)
    return template.replace(celula, celula.replace("ataque_bba", "meio_nivel") + celula)


def tradicao_dos_pms(template):
    """Linha de PM: seletor da tradição que a reserva paga (Arcana, Divina ou qualquer)."""
    i = template.index('<div class="repcontainer" data-secao="pms">')
    titulo = '<span class="sheet-table-nome">PMs</span>'
    j = template.index(titulo, i)
    seletor = ('<span class="sheet-table-nome">PMs {{#with (lookup @root.reservas_magia id)}}de {{nome}} {{/with}}<select class="t13-tradicao" name="system.rep_pms.{{id}}.xpm_tradicao" '
               'title="Magias desta tradição gastam PM desta reserva">'
               '<option value="" {{#if (eq v.xpm_tradicao "")}}selected{{/if}}>Arcanas e divinas</option>'
               '<option value="Arcana" {{#if (eq v.xpm_tradicao "Arcana")}}selected{{/if}}>Arcanas</option>'
               '<option value="Divina" {{#if (eq v.xpm_tradicao "Divina")}}selected{{/if}}>Divinas</option></select></span>')
    return template[:j] + seletor + template[j + len(titulo):]


def aba_de_magias(template):
    """Aba Magias: topo e listas vêm de magias.hbs; da ficha do Roll20 ficam as tabelas de PM, toque, CD e dano (em "PM e contas")."""
    inicio = template.index('<div class="sheet-magia">')
    fim = fim_do_div(template, inicio)
    bloco = template[inicio:fim]
    i = bloco.index('<div class="repcontainer" data-secao="pms">')
    pms = bloco[i:bloco.index("<hr>", i)]
    i = bloco.index('<div class="sheet-table">', bloco.index('<div class="sheet-section-filtro">'))
    contas = bloco[i:fim_do_div(bloco, i)]
    assert contas.count('<span class="sheet-table-nome">') == 3 and "magia_cd_temp" in contas and "dano_magia_temp" in contas and "toque_dis_temp" in contas
    novo = ('<div class="sheet-magia">\n<div class="t13-mag" data-lista="{{aba_magias.lista}}">\n'
            '{{> "systems/tormenta13/templates/actor/magias.hbs"}}\n'
            f'<div class="t13-mag-contas">\n{pms}\n{contas}\n</div>\n</div>\n</div>')
    return template[:inicio] + novo + template[fim:]


def faixa_de_condicoes(abas):
    """Faixa das condições ativas (fixa, abaixo das abas)."""
    faixa = ('{{#if @root.condicoes.length}}<div class="t13-condicoes">'
             '{{#each @root.condicoes}}<span class="t13-condicao{{#if substituida}} substituida{{/if}}{{#if neutra}} neutra{{/if}}">'
             '<b>{{nome}}</b>{{#if via}} <i>(por {{via}})</i>{{/if}}: {{texto}}</span>{{/each}}</div>{{/if}}\n')
    # Talento ganho e ainda não escolhido: mesma faixa; o clique abre a aba Progressão.
    faixa = ('{{#if @root.prog.avisosDoTopo.length}}<div class="t13-condicoes t13-ganhos">'
             '{{#each @root.prog.avisosDoTopo}}<button type="button" class="t13-ganho" data-action="aba" data-aba="{{#if aba}}{{aba}}{{else}}progressao{{/if}}"{{#if passo}} data-ir="{{passo}}"{{/if}} '
             'title="Abrir a aba {{#if aba}}Habilidades{{else}}Progressão{{/if}}"><b>{{onde}}</b>: {{texto}}</button>{{/each}}</div>{{/if}}\n') + faixa
    abas = abas.rstrip() + "\n" + faixa
    return abas


def aba_de_habilidades(template):
    """Aba Habilidades: vem inteira de habilidades.hbs (module/roll20/aba-habilidades.mjs monta o contexto)."""
    inicio = template.index('<div class="sheet-habilidade">')
    fim = fim_do_div(template, inicio)
    assert 'data-secao="talento"' in template[inicio:fim]
    return template[:inicio] + ('<div class="sheet-habilidade">{{> "systems/tormenta13/templates/actor/habilidades.hbs"}}</div>') + template[fim:]


def abas_do_foundry(abas, template):
    for aba, rotulo, parcial in ABAS_FOUNDRY:
        fim = abas.rindex("</div>")
        abas = (abas[:fim] + f'    <button class="tab_button" type="button" data-action="aba" data-aba="{aba}" '
                f'name="act_{aba}">{rotulo}{{{{#if @root.prog.pendentes}}}} ({{{{@root.prog.pendentes}}}}){{{{/if}}}}</button>\n' + abas[fim:])
        inicio = template.index('<div class="sheet-nota">')
        fim = fim_do_div(template, inicio)
        template = template[:fim] + f'\n<div class="sheet-{aba}">{{{{> "{parcial}"}}}}</div>\n' + template[fim:]
    return sem_configuracoes(abas, template)


def sem_configuracoes(abas, template):
    """A aba Configurações saiu: o tema da ficha fica na aba Progressão. "Tema cinza" (backgroundcolour) continua só nos dados,
    para a importação, e não pinta mais o fundo: sem a caixa, quem o tinha marcado não teria como tirar."""
    abas, n = re.subn(r'[ \t]*<button class="tab_button"[^>]*data-aba="configuracao"[^>]*>[^<]*</button>\n', "", abas)
    assert n == 1, "botão Configurações"
    inicio = template.index('<div class="sheet-configuracao">')
    fim = fim_do_div(template, inicio)
    assert re.findall(r'name="([^"]+)"', template[inicio:fim]) == ["system.backgroundcolour"], "a aba Configurações tem outro campo"
    template = template[:inicio] + template[fim:].lstrip()
    cor = '<input class="colorselector" type="hidden" value="{{b.backgroundcolour}}" />'
    assert template.count(cor) == 1
    return abas, template.replace(cor, '<input class="colorselector" type="hidden" value="0" />')


def aba_de_personagem(template):
    """Aba Personagem: vem inteira de personagem.hbs (module/roll20/aba-personagem.mjs monta o contexto)."""
    inicio = template.index('<div class="sheet-personagem">')
    fim = fim_do_div(template, inicio)
    assert all(f'data-secao="{s}"' in template[inicio:fim] for s in ("class", "item_magico"))
    return template[:inicio] + '<div class="sheet-personagem">{{> "systems/tormenta13/templates/actor/personagem.hbs"}}</div>' + template[fim:]


def aba_de_parametros(template):
    """Aba Parâmetros: vem inteira de parametros.hbs (module/roll20/aba-parametros.mjs monta o contexto)."""
    inicio = template.index('<div class="sheet-parametro">')
    fim = fim_do_div(template, inicio)
    assert all(f'data-secao="{s}"' in template[inicio:fim] for s in ("mods", "atuacao", "conhecimento", "oficio"))
    return template[:inicio] + '<div class="sheet-parametro">{{> "systems/tormenta13/templates/actor/parametros.hbs"}}</div>' + template[fim:]


def aba_de_inventario(template):
    """Aba Inventário: vem inteira de inventario.hbs (module/roll20/aba-inventario.mjs monta o contexto)."""
    inicio = template.index('<div class="sheet-inventario">')
    fim = fim_do_div(template, inicio)
    assert 'data-secao="itens"' in template[inicio:fim]
    return template[:inicio] + '<div class="sheet-inventario">{{> "systems/tormenta13/templates/actor/inventario.hbs"}}</div>' + template[fim:]


def separar_abas(template):
    """Tira o bloco <div class="tab_group">...</div> do corpo da ficha."""
    inicio = template.index('<div class="tab_group">')
    nivel, i = 0, inicio
    while True:
        abre = template.find("<div", i)
        fecha = template.find("</div>", i)
        if abre != -1 and abre < fecha:
            nivel, i = nivel + 1, abre + 4
        else:
            nivel, i = nivel - 1, fecha + 6
            if nivel == 0:
                break
    return template[inicio:i], template[:inicio] + template[i:]


def conhecimento_geral(calculados, macros):
    """Conhecimentos de Bardo e Domínio do Conhecimento: sem treino, nível + Inteligência (sem-treino.mjs)."""
    formula = calculados[""]["conhecimento"]["padrao"]
    treino = "@{conhecimento_treinada}*@{pericia_treinada}"
    assert formula.count(treino) == 1
    calculados[""]["conhecimento"]["padrao"] = formula.replace(treino, treino + " + (1 - @{conhecimento_treinada}) * @{conhecimento_geral}")
    chave = "conhecimento:xconhecimento_teste"
    fim = "* @{conhecimento_treinada} * @{conhecimento_sem_treino}]]"
    assert macros[chave].count(fim) == 1
    macros[chave] = macros[chave].replace(fim, fim[:-2] + " + (1 - @{xconhecimento_treinada}) * @{conhecimento_treinada} * @{conhecimento_geral}]]")


def penalidade_nas_pericias(calculados):
    """Penalidade já com talentos e habilidades (armadura.mjs)."""
    antes = "(@{armadura_penalidade} * @{armadura_equipado})"
    for campo in ("acrobacia", "atletismo", "furtividade", "ladinagem"):
        formula = calculados[""][campo]["padrao"]
        assert antes in formula, campo
        calculados[""][campo]["padrao"] = formula.replace(antes, "@{armadura_penalidade_total}")


def main():
    fonte = (ORIGINAL / "fichaTormenta.html").read_text(encoding="utf-8")
    corpo = fonte[: fonte.find('<script type="text/worker">')]

    inv = Inventario()
    inv.feed(corpo)
    salvos, calculados = classificar(inv)
    for secao, campos in CAMPOS_EXTRAS.items():
        salvos.setdefault(secao, {}).update(campos)
    # Tormenta 1.3: BBA = nível em todas as classes. A ficha do Roll20 começava a linha de classe com BBA 0.
    salvos["class"]["xclasse_bba"]["inicial"] = "1"
    # Foundry: a fórmula de usos começa fechada (só o botão "Detalhes" abre a linha do talento)
    salvos["talento"]["usos_formula_show"]["inicial"] = False
    # Foundry: parâmetro Deslocamento na tabela Modificadores (a opção entra no template em deslocamento())
    salvos["mods"]["xmod_tipo"]["opcoes"].append("Deslocamento")

    # Foundry: energia, rodadas de fúria e usos por dia da regra somam no máximo de usos
    pm = calculados["pms"]["xpm_total"]
    assert "@{pm_outros}" in pm["padrao"]
    pm["padrao"] = pm["padrao"].replace("@{pm_outros}", "@{xpm_outros}")
    # Atributo de item ou magia não dá PM: o motor calcula o modificador sem eles (scriptPm)
    assert "@{xpm_habilidade}" in pm["padrao"]
    pm["padrao"] = pm["padrao"].replace("@{xpm_habilidade}", "@{xpm_hab_mod}")
    usos = calculados["talento"]["usos_total"]
    usos["padrao"] = usos["padrao"] + "+@{xtal_reserva}"

    # Foundry: penalidade do escudo, e nada equipado numa ficha nova
    salvos[""]["escudo_penalidade"] = {"original": "(foundry)", "tipo": "numero", "inicial": 0}
    salvos[""]["armadura_equipado"]["inicial"] = salvos[""]["escudo_equip"]["inicial"] = False

    conv = Conversor(salvos, calculados)
    conv.feed(corpo)
    # A seta "<--" antes do botão de rolar perícia (texto solto do original) sai: desalinha os botões.
    template = "".join(conv.saida).replace("<--<input", "<input")
    template = aba_de_inventario(template)
    template = aba_de_personagem(template)
    template = aba_de_parametros(template)
    abas, template = separar_abas(template)
    abas, template = abas_do_foundry(abas, template)
    template = aba_de_habilidades(template)
    template = talentos_nas_armas(template)
    abas = faixa_de_condicoes(abas)
    template = tradicao_dos_pms(template)
    template = aba_de_magias(template)
    especialidades_treinadas(inv.macros)
    conhecimento_geral(calculados, inv.macros)
    penalidade_nas_pericias(calculados)
    template = meio_nivel_nas_rolagens(calculados, inv.macros, template)
    aviso = "{{!-- Gerado por ferramentas/roll20/converter.py a partir da ficha do Roll20. Não edite à mão. --}}\n"
    (SISTEMA / "templates" / "actor" / "ficha-roll20.hbs").write_text(
        aviso + '<div class="charsheet">\n' + template.strip() + "\n</div>\n", encoding="utf-8")
    (SISTEMA / "templates" / "actor" / "ficha-roll20-abas.hbs").write_text(
        aviso + '<div class="charsheet charsheet-abas">\n' + abas.strip() + "\n</div>\n", encoding="utf-8")

    css = (CABECALHO_CSS + (AQUI / "estilo-base.css").read_text(encoding="utf-8") + "\n"
           + escopar_css((ORIGINAL / "fichaTormenta.css").read_text(encoding="utf-8")) + "\n\n"
           + (AQUI / "estilo-ajustes.css").read_text(encoding="utf-8")
           + (AQUI / "estilo-escuro.css").read_text(encoding="utf-8"))
    (SISTEMA / "styles" / "ficha-roll20.css").write_text(css, encoding="utf-8")

    macros = inv.macros
    secoes = sorted({s for (s, _) in inv.campos if s} | {s for s in CAMPOS_EXTRAS if s})
    dados = {
        "salvos": salvos.get("", {}),
        "calculados": {k: v["padrao"] for k, v in calculados.get("", {}).items()},
        "repetiveis": {s: {"salvos": salvos.get(s, {}),
                           "calculados": {k: v["padrao"] for k, v in calculados.get(s, {}).items()}}
                       for s in secoes},
        "macros": macros,
        "abas": [a for a in ABAS if a != "configuracao"],
        "alvosDeModificador": ALVOS_DE_MODIFICADOR,
    }
    js = ("// Gerado por ferramentas/roll20/converter.py a partir da ficha do Roll20. Não edite à mão.\n"
          "export const FICHA = " + json.dumps(dados, ensure_ascii=False, indent=1) + ";\n")
    (SISTEMA / "module" / "roll20" / "campos.mjs").write_text(js, encoding="utf-8")

    # Conflitos de nome depois da normalização
    por_norm = {}
    for (s, n), info in inv.campos.items():
        por_norm.setdefault((s, n), set()).add(info["original"])
    conflitos = {k: v for k, v in por_norm.items() if len({x.lower() for x in v}) > 1}

    ns = len(salvos.get("", {}))
    nc = len(calculados.get("", {}))
    print(f"campos salvos: {ns} | calculados: {nc} | seções repetíveis: {len(secoes)} | macros: {len(macros)}")
    for s in secoes:
        print(f"  {s}: {len(salvos.get(s, {}))} salvos, {len(calculados.get(s, {}))} calculados")
    if conflitos:
        print("ATENÇÃO, nomes que colidem:", conflitos)


if __name__ == "__main__":
    main()
