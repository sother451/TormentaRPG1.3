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
SO_TREINADAS = ["adestrar_animais", "conhecimento", "identificar_magia", "ladinagem"]
# Perícias que se dividem em várias (uma linha por especialidade).
ESPECIALIZAVEIS = ["atuacao", "conhecimento", "oficio"]


def regras_de_treino(template):
    """- Perícias só treinadas: o botão de rolar só aparece com a perícia marcada como treinada.
    - Atuação/Conhecimento/Ofício: "+ Adicionar" especialidade só aparece com a perícia base treinada."""
    def rolagem(m):
        # ou liberada por habilidade de classe ou talento (sem-treino.mjs)
        return f"{{{{#if (or v.{m.group(2)}_treinada (lookup @root.pericias_liberadas '{m.group(2)}'))}}}}{m.group(1)}{{{{/if}}}}"
    padrao = r'(<button[^>]*data-macro=":teste_(' + "|".join(SO_TREINADAS) + r')"[^>]*>.*?</button>)'
    template, n = re.subn(padrao, rolagem, template, flags=re.S)
    assert n == len(SO_TREINADAS), f"botões de perícia só treinada encontrados: {n}"

    def adicionar(m):
        return f"{{{{#if @root.v.{m.group(2)}_treinada}}}}{m.group(1)}{{{{/if}}}}"
    padrao = r'(<div class="repcontrol"><button[^>]*data-secao="(' + "|".join(ESPECIALIZAVEIS) + r')">.*?</button></div>)'
    template, n = re.subn(padrao, adicionar, template, flags=re.S)
    assert n == len(ESPECIALIZAVEIS), f"botões de adicionar especialidade encontrados: {n}"
    return template


# Fontes de bônus do 1.3 (página Bônus e Níveis do site): cada grupo de talentos é uma fonte.
FONTES_DE_BONUS = ["Classe", "Raça", "Magia", "Item", "Talento de Combate", "Talento de Perícia", "Talento de Magia",
                   "Talento de Destino", "Poder Concedido", "Talento da Tormenta", "Talento Racial", "Talento Moreau",
                   "Talento de Classe"]

# A coluna é estreita: rótulo curto, nome completo na dica.
ROTULO_DA_FONTE = {"": "Outra", "Talento de Combate": "Combate", "Talento de Perícia": "Perícia", "Talento de Magia": "T. Magia",
                   "Talento de Destino": "Destino", "Poder Concedido": "Poder", "Talento da Tormenta": "Tormenta",
                   "Talento Racial": "T. Racial", "Talento Moreau": "Moreau", "Talento de Classe": "T. Classe"}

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


GRUPOS_DE_TALENTO = [
    # (lista no contexto, título, mostra "+ Adicionar")
    ("raca", "Traços da Raça (entram sozinhos com a raça)", False),
    ("bonus", "Talentos Bônus da Classe (entram sozinhos com a primeira classe; na multiclasse, o escolhido)", False),
    ("habilidades", "Habilidades de Classe (entram sozinhas conforme o nível da classe)", False),
    ("opcoes", "Golpes, Gritos e Outras Escolhas da Classe (escolha na aba Progressão)", False),
    ("classe", "Talentos de Classe", False),
    ("gerais", "Talentos", True),
]


def pericias_treinadas(macros, template):
    """Perícias: quantas treinadas o personagem pode ter e quantas estão marcadas; caixa "treinada" em cada
    especialidade (sem ela, a rolagem da especialidade perde o bônus de treino)."""
    titulo = '<span class="sheet-table-nome">Perícias</span>'
    assert template.count(titulo) == 1, "tabela de Perícias não encontrada"
    conta = ('{{#with @root.pericias_conta as |pc|}}<div class="t13-pericias-conta{{#if pc.excedeu}} excedeu{{/if}}" title="{{pc.texto}}">'
             'Escolhidas: <b>{{pc.gasto}} de {{pc.total}}</b>{{#if pc.sobra}} — pode marcar mais {{pc.sobra}}{{/if}}'
             '{{#if pc.excedeu}} — passou do limite{{/if}}'
             '<br><span>Da classe, fora da conta: {{pc.fixa}}{{#if pc.aviso}}. {{pc.aviso}}{{/if}}</span></div>{{/with}}'
             '{{#if @root.pericias_falham}}<div class="t13-pericias-conta excedeu"><b>Anticarisma:</b> falham sozinhas {{@root.pericias_falham}}. '
             'Intimidação usa os modificadores de Força e Constituição (somados em Outros).</div>{{/if}}')
    # Fica logo acima da tabela (dentro dela viraria uma célula)
    i = template.rindex('<div class="sheet-table">', 0, template.index(titulo))
    template = template[:i] + conta + template[i:]
    # Perícia dada pela classe: caixa marcada e travada
    def travar(m):
        return (f"{{{{#if (lookup pericias_dadas '{m.group(2)}')}}}}<span class=\"t13-travada-classe\" title=\"{{{{lookup pericias_dadas '{m.group(2)}'}}}}\">"
                f"<input class=\"check-pericia-treinada-show\" type=\"checkbox\" checked tabindex=\"-1\" aria-disabled=\"true\" /></span>{{{{else}}}}{m.group(1)}{{{{/if}}}}")
    template, n = re.subn(r'(<input class="check-pericia-treinada-show" title="\w+_treinada" type="checkbox" name="system\.(\w+)_treinada" .*?/>)', travar, template)
    assert n >= 20, f"caixas de perícia encontradas: {n}"
    for p in ESPECIALIZAVEIS:
        chave = next(k for k in macros if k.startswith(f"{p}:"))
        fim = f"@{{x{p}_valor}}]]"
        assert macros[chave].count(fim) == 1, chave
        macros[chave] = macros[chave].replace(fim, f"@{{x{p}_valor}} + (@{{x{p}_treinada}} - 1) * @{{{p}_treinada}} * @{{pericia_treinada}}"
                                                f" + (1 - @{{x{p}_treinada}}) * @{{{p}_treinada}} * @{{{p}_sem_treino}}]]")
        padrao = re.compile(r'(<button type="button" data-action="rolar" data-macro="' + chave + r'">.*?</button>)', re.S)
        # Especialidade dada pela classe: marcada, travada e sem o botão de apagar
        apagar = f'data-secao="{p}">{{{{#each @root.reps.{p}}}}}<div class="repitem" data-linha="{{{{id}}}}"><div class="itemcontrol">'
        i = template.index(apagar) + len(apagar)
        j = template.index("</div>", i)
        template = template[:i] + f"{{{{#unless v.x{p}_origem}}}}" + template[i:j] + "{{/unless}}" + template[j:]
        campo_nome = f'name="system.rep_{p}.{{{{id}}}}.x{p}_nome"'
        assert template.count(campo_nome) == 1, p
        template = template.replace(campo_nome, campo_nome + f'{{{{#if v.x{p}_origem}}}} placeholder="escreva qual"{{{{/if}}}}')
        # Usada sem treino (Chave sônica, Conhecimentos de Bardo): caixa vazia e travada
        semtreino = {"oficio": "usar:chave-sonica", "conhecimento": "usar:conhecimento"}.get(p)
        vazia = (f'{{{{#if (eq v.x{p}_origem "{semtreino}")}}}}<span class="t13-travada-classe" title="Você usa sem ser treinado: não conta nas escolhas">'
                 '<input type="checkbox" tabindex="-1" aria-disabled="true" /></span>{{else}}') if semtreino else ""
        caixa = vazia + (f'{{{{#if v.x{p}_origem}}}}<span class="t13-travada-classe" title="Dada pela classe: não conta nas escolhas"><input type="checkbox" checked tabindex="-1" aria-disabled="true" /></span>{{{{else}}}}'
                 f'{{{{#if @root.v.{p}_treinada}}}}<input type="checkbox" title="Treinada nesta especialidade (conta como uma perícia)" '
                 f'name="system.rep_{p}.{{{{id}}}}.x{p}_treinada" {{{{#if v.x{p}_treinada}}}}checked{{{{/if}}}} />{{{{/if}}}}{{{{/if}}}}') + ("{{/if}}" if semtreino else "")

        def trocar(m):
            botao = m.group(1)
            if p in SO_TREINADAS:
                botao = f"{{{{#if (or v.x{p}_treinada (lookup @root.pericias_liberadas '{p}'))}}}}{botao}{{{{/if}}}}"
            return f'<span class="t13-especialidade">{caixa}{botao}</span>'
        template, n = padrao.subn(trocar, template)
        assert n == 1, f"especialidade de {p}: {n}"
    return template


def reino_da_divindade(template):
    """Divindade: a 1.3 usa só o reino; o campo sugere os 20 (o nome do deus vira o reino sozinho)."""
    campo = '<input type="text" name="system.divindade"'
    assert template.count(campo) == 1, "campo Divindade não encontrado"
    template = template.replace(campo, '<input type="text" list="t13-reinos" placeholder="Reino" name="system.divindade"')
    fim = 'title="{{v.divindade}}" />'
    assert template.count(fim) == 1
    return template.replace(fim, fim + '<datalist id="t13-reinos">{{#each @root.reinos}}<option value="{{this}}"></option>{{/each}}</datalist>')


def talentos_nas_armas(template):
    """Armas: caixas dos talentos que valem numa arma só e o bônus que eles dão; Modificadores: marca as linhas
    criadas por talentos."""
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
    linha_mods = '<div class="repcontainer" data-secao="mods">{{#each @root.reps.mods}}<div class="repitem" data-linha="{{id}}">'
    assert template.count(linha_mods) == 1, "linha de Modificadores não encontrada"
    return template.replace(linha_mods, linha_mods.replace(
        '<div class="repitem" data-linha="{{id}}">',
        '<div class="repitem{{#if v.xmod_origem}} t13-auto{{/if}}{{#if cond}} t13-cond{{/if}}" data-linha="{{id}}"'
        '{{#if cond}} title="Criada pela condição do token: sai quando a condição sai. Desmarque a caixa para não somar."'
        '{{else if v.xmod_origem}} title="Criada pelo talento, pela raça ou pelo item: o valor acompanha a ficha. Desmarque a caixa para não somar."{{/if}}>'))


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


def fonte_dos_modificadores(template):
    """Modificadores: coluna Fonte (da mesma fonte só vale o maior) e aviso na linha que não conta."""
    i = template.index('<span class="sheet-table-nome">Modificadores</span>')
    j = template.index('data-action="repAdicionar" data-secao="mods"', i)
    t = template[i:j]

    def trocar(a, b):
        nonlocal t
        assert t.count(a) == 1, f"Modificadores: {a[:60]}"
        t = t.replace(a, b)

    trocar('style="width:30%">Parametro', 'style="width:23%">Parametro')
    trocar('style="width:25%">Nome</span>', 'style="width:23%">Nome</span><span class="sheet-table-header" style="width:19%">Fonte</span>')
    trocar('style="width:15%">Hab<', 'style="width:10%">Hab<')
    trocar('style="width:15%">Extra<', 'style="width:10%">Extra<')
    trocar('style="width:30%">\n', 'style="width:23%">\n')
    trocar('style="width:15% ">', 'style="width:10% ">')
    trocar('style="width:15%"><input type="number"', 'style="width:10%"><input type="number"')
    trocar('style="width:25%"><input type="text" placeholder="Nome"', 'style="width:23%"><input type="text" placeholder="Nome"')
    nome = 'value="{{v.xmod_nome}}" title="{{v.xmod_nome}}" /></span>'
    opcoes = "".join(f'<option value="{f}" {{{{#if (eq v.xmod_fonte "{f}")}}}}selected{{{{/if}}}} title="{f or "Soma sempre"}">{ROTULO_DA_FONTE.get(f, f)}</option>'
                     for f in ["", *FONTES_DE_BONUS])
    trocar(nome, nome + '<span class="sheet-table-data-center" style="width:19%"><select name="system.rep_mods.{{id}}.xmod_fonte" '
           'title="{{#if v.xmod_fonte}}{{v.xmod_fonte}}: da mesma fonte, vale só o maior{{else}}Outra: soma sempre{{/if}}" {{#if v.xmod_origem}}disabled{{/if}}>' + opcoes + '</select></span>')
    trocar('{{#if cond}} t13-cond{{/if}}"', '{{#if cond}} t13-cond{{/if}}{{#if b.xmod_coberto}} t13-coberto{{/if}}"')
    trocar('{{#if cond}} title="', '{{#if b.xmod_coberto}} title="Não soma: {{b.xmod_coberto}} é da mesma fonte e é maior."{{else if cond}} title="')
    return template[:i] + t + template[j:]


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


def tema_da_ficha(template):
    """Configurações: tema claro ou escuro (preferência do jogador, module/tema.mjs; sem name, não é salvo no personagem)."""
    antes = '<div class="sheet-configuracao">'
    assert template.count(antes) == 1
    return template.replace(antes, antes + '\n<p class="t13-tema"><label>Tema da ficha: <select data-tema>'
        '<option value="escuro">Escuro</option><option value="claro">Claro (Roll20)</option></select></label> '
        '<span class="t13-dica">Só muda para você e vale para todas as fichas.</span></p>')


def deslocamento(template):
    """Modificadores: parâmetro "Deslocamento"; Outras Estatísticas: estatisticas.hbs."""
    opcao = '<option {{#if (eq v.xmod_tipo "CA")}}selected{{/if}}>CA</option>'
    assert template.count(opcao) == 1, "opção CA dos Modificadores não encontrada"
    template = template.replace(opcao, opcao + '\n\t\t\t\t\t\t\t\t\t\t<option {{#if (eq v.xmod_tipo "Deslocamento")}}selected{{/if}}>'
                                'Deslocamento</option>')
    # Outras Estatísticas: o quadro inteiro (deslocamentos, RD, RE e imunidades) vem de estatisticas.hbs
    i = template.index('<span class="sheet-table-nome">Outras Estatísticas</span>')
    i = template.rindex('<div class="sheet-table">', 0, i)
    fim = fim_do_div(template, i)
    j = template.index('<div class="sheet-table">', fim)
    assert template[fim:j].strip() == "", "tabela das RDs não encontrada"
    fim = fim_do_div(template, j)
    assert all(f'name="system.{c}"' in template[i:fim] for c in ("deslocamento_valor", "deslocamento_escalada", "rds", "res", "imunidades"))
    template = template[:i] + '{{> "systems/tormenta13/templates/actor/estatisticas.hbs"}}' + template[fim:]
    extra = '<input type="number" name="system.rep_mods.{{id}}.xmod_extra"'
    assert template.count(extra) == 1, "Extra dos Modificadores não encontrado"
    template = template.replace(extra, extra.replace('type="number"', 'type="number" step="any"'))
    return template


def condicoes_e_descanso(abas, template):
    """Faixa das condições ativas (fixa, abaixo das abas) e botões de descanso abaixo do quadro de PV."""
    faixa = ('{{#if @root.condicoes.length}}<div class="t13-condicoes">'
             '{{#each @root.condicoes}}<span class="t13-condicao{{#if substituida}} substituida{{/if}}{{#if neutra}} neutra{{/if}}">'
             '<b>{{nome}}</b>{{#if via}} <i>(por {{via}})</i>{{/if}}: {{texto}}</span>{{/each}}</div>{{/if}}\n')
    # Talento ganho e ainda não escolhido: mesma faixa; o clique abre a aba Progressão.
    faixa = ('{{#if @root.prog.avisosDoTopo.length}}<div class="t13-condicoes t13-ganhos">'
             '{{#each @root.prog.avisosDoTopo}}<button type="button" class="t13-ganho" data-action="aba" data-aba="{{#if aba}}{{aba}}{{else}}progressao{{/if}}" '
             'title="Abrir a aba {{#if aba}}Habilidades{{else}}Progressão{{/if}}"><b>{{onde}}</b>: {{texto}}</button>{{/each}}</div>{{/if}}\n') + faixa
    abas = abas.rstrip() + "\n" + faixa
    pv = ('<input type="number" title="PV-temp" min="0" name="system.pv_temp" value="{{v.pv_temp}}" /></span>'
          '\n\t\t\t\t\t\t</div>\n\t\t\t\t\t</div>')
    assert template.count(pv) == 1, "quadro de PV não encontrado"
    botoes = ('\n\t\t\t\t\t{{#if @root.editavel}}<div class="t13-descanso">'
              '<button type="button" data-action="descansoRapido" title="Teste de Constituição: recupera o resultado em PV '
              '(dobro no 5º nível, triplo no 10º, quádruplo no 15º)"><i class="fa-solid fa-mug-hot"></i> Descanso rápido</button>'
              '<button type="button" data-action="descansoLongo" title="Recupera todos os PV e PM, os usos diários e 1 ponto '
              'de dano de habilidade"><i class="fa-solid fa-bed"></i> Descanso longo</button></div>{{/if}}')
    return abas, template.replace(pv, pv + botoes)


def atributos_nulos(template):
    """Habilidades: coluna "Nulo" (raça, classe ou efeito benéfico); a que vem da classe fica marcada e travada."""
    cabeca = '<span class="sheet-table-header">Outros</span>\n\t\t\t\t\t\t\t<span class="sheet-table-header">Temp</span>'
    i = template.index(cabeca, template.index('<span class="sheet-table-nome">Habilidades</span>')) + len(cabeca)
    template = template[:i] + '\n\t\t\t\t\t\t\t<span class="sheet-table-header" title="Atributo nulo por raça, classe ou efeito benéfico: conta como 10 (modificador +0)">Nulo</span>' + template[i:]
    for a in ("for", "des", "con", "int", "sab", "car"):
        temp = f'name="system.{a}_temp" value="{{{{v.{a}_temp}}}}" /></span>'
        assert template.count(temp) == 1, a
        template = template.replace(temp, temp + f'\n\t\t\t\t\t\t\t<span class="sheet-table-data-center-habilidade t13-nulo">{{{{#if nulos.{a}.automatico}}}}'
            f'<input type="checkbox" checked disabled title="{{{{nulos.{a}.dica}}}}" />{{{{else}}}}<input type="checkbox" name="system.{a}_nulo" '
            f'title="Atributo nulo por raça, classe ou efeito benéfico: conta como 10 (modificador +0)" {{{{#if v.{a}_nulo}}}}checked{{{{/if}}}} />{{{{/if}}}}</span>')
        total = f'value="{{{{v.{a}}}}}" title="{{{{v.{a}}}}}" /></span>'
        assert template.count(total) == 1, a
        template = template.replace(total, f'value="{{{{v.{a}}}}}" title="{{{{#if nulos.{a}}}}}{{{{nulos.{a}.dica}}}}{{{{else}}}}{{{{v.{a}}}}}{{{{/if}}}}" /></span>')
    return template


def grupos_de_talento(template):
    """Aba Habilidades: a lista única do Roll20 vira grupos, e cada linha pode ser recolhida
    (fica só a primeira linha: rolar, tipo, nome e usos)."""
    inicio = template.index('<div class="repcontainer" data-secao="talento">')
    fim = fim_do_div(template, inicio)
    controle = template.index('<div class="repcontrol">', fim)
    fim_controle = fim_do_div(template, controle)
    bloco = template[inicio:fim]
    adicionar = template[controle:fim_controle]

    # Linha recolhível: estado só da interface (ui.abertos), recolhida por padrão.
    linha = '<div class="repitem" data-linha="{{id}}">'
    assert bloco.count(linha) == 1
    # Família do talento (subtítulo no grupo "Talentos") e talento sem o pré-requisito (borda vermelha + dica).
    bloco = bloco.replace(linha, '{{#if cabecalho}}<div class="t13-familia-titulo">{{cabecalho}}</div>{{/if}}'
                                 '<div class="repitem{{#if aviso}} t13-sem-prereq{{/if}}" data-linha="{{id}}" data-recolhido='
                                 '"{{#if (lookup @root.ui.abertos id)}}nao{{else}}sim{{/if}}"'
                                 '{{#if aviso}} title="Sem o pré-requisito: {{aviso}}"{{/if}}>')
    detalhes = '\n\t\t\t<div>\n\t\t\t\t<b>Mostrar Detalhes?</b>'
    assert bloco.count(detalhes) == 1, "detalhes do talento não encontrados"
    # Golpe, grito, técnica...: usar (desconta o custo) ou "Em uso"; reserva: recuperar energia, fúria
    travado = '{{#unless @root.editavel}}disabled{{/unless}}'
    uso = ('\n\t\t\t{{#with uso}}<div class="t13-escolhas t13-uso">'
           '{{#if postura}}<label><input type="checkbox" data-postura {{#if ativa}}checked{{/if}} ' + travado + ' /> Em uso (uma postura por vez)</label>{{/if}}'
           '{{#if usavel}}<button type="button" data-action="usarOpcao" title="Desconta o custo e manda o texto ao chat">Usar</button>'
           '<label>custo <input type="number" min="0" class="t13-custo" name="system.rep_talento.{{../id}}.xtal_custo" value="{{custoBase}}" /></label>'
           '{{#unless (eq custo custoBase)}}<i>agora custa {{custo}}</i>{{/unless}}'
           '{{#if reserva}}<span>{{reserva.nome}}: <b>{{reserva.atual}}</b></span>{{/if}}{{/if}}</div>{{/with}}'
           '{{#with reserva}}<div class="t13-escolhas t13-uso"><b>{{nome}}</b>'
           '{{#if recupera}}<button type="button" data-action="mexerReserva" data-acao="recuperar" title="Ação completa">Recuperar {{recupera}} (ação completa)</button>{{/if}}'
           '{{#if furia}}<button type="button" data-action="mexerReserva" data-acao="encher">Entrar em fúria</button>'
           '<button type="button" data-action="mexerReserva" data-acao="rodada">Passou 1 rodada</button>{{/if}}</div>{{/with}}'
           '{{#with lamina}}<div class="t13-escolhas t13-uso"><label><input type="checkbox" data-postura {{#if ativa}}checked{{/if}} ' + travado + ' /> Em uso (golpes custam menos)</label></div>{{/with}}')
    menus = ('{{#each campos}}{{#if ../texto}}<input type="text" data-escolha-indice="{{indice}}" value="{{valor}}" list="t13-{{../chave}}" ' + travado + ' />'
             '{{else}}<select data-escolha-indice="{{indice}}" ' + travado + '><option value="">— escolher —</option>'
             '{{#each opcoes}}<option value="{{nome}}" {{#if escolhida}}selected{{/if}}>{{nome}}</option>{{/each}}</select>{{/if}}{{/each}}'
             '{{#if sugestoes}}<datalist id="t13-{{chave}}">{{#each sugestoes}}<option value="{{this}}"></option>{{/each}}</datalist>{{/if}}')
    escolhas = (uso + '\n\t\t\t{{#each escolhas}}<div class="t13-escolhas{{#if pendentes}} pendente{{/if}}" data-max="{{max}}">'
                '{{#if fechado}}<details class="t13-regras" data-detalhe="{{chave}}" {{#if (lookup @root.ui.detalhes chave)}}open{{/if}}>'
                '<summary><b>{{rotulo}} ({{feitas}} de {{max}})</b>{{#if resumo}}: {{resumo}}{{/if}}</summary><div class="t13-escolhas-lista">'
                '{{else}}<span class="t13-escolhas-rotulo">{{rotulo}} ({{feitas}} de {{max}}):</span>{{/if}}' + menus +
                '{{#each opcoes}}<label title="{{texto}}{{#if falta}} | Falta: {{falta}}{{/if}}"{{#if travada}} class="t13-travada"{{/if}}><input type="checkbox" data-escolha="{{nome}}" {{#if travada}}disabled{{/if}} '
                '{{#if marcada}}checked{{/if}} {{#unless @root.editavel}}disabled{{/unless}} /> {{nome}}'
                '{{#if efeito}} <i>({{efeito}})</i>{{else if ../caixa}} <i>{{texto}}</i>{{/if}}</label>{{/each}}'
                '{{#if fechado}}</div>{{#if textos.length}}<ul>{{#each textos}}<li><b>{{nome}}:</b> {{texto}}</li>{{/each}}</ul>{{/if}}</details>{{/if}}'
                '{{#if regras.length}}<details class="t13-regras"><summary>Obrigações e restrições</summary><ul>'
                '{{#each regras}}<li>{{this}}</li>{{/each}}</ul></details>{{/if}}</div>{{/each}}')
    bloco = bloco.replace(detalhes, escolhas + detalhes)
    # Um controle só: o botão "Detalhes" já abre a descrição (sai a caixa "Mostrar Detalhes?" do Roll20).
    bloco, n = re.subn(r'<b>Mostrar Detalhes\?</b>\s*<input type="checkbox" class="sheet-section-show"[^>]*?/><span></span>\s*<div class="sheet-section">',
                       '<div class="t13-detalhes">', re.sub(r'\{\{#if v\.descricao_show\}\}checked\{\{/if\}\}', "", bloco))
    assert n == 1, "caixa Mostrar Detalhes não encontrada"
    altura = '<textarea style="height:50px;" title="repetindo_talento_X_descricao"'
    assert bloco.count(altura) == 1, "descrição do talento não encontrada"
    bloco = bloco.replace(altura, '<textarea class="t13-descricao-talento" title="repetindo_talento_X_descricao"')
    apagar = '<div class="itemcontrol">'
    bloco = bloco.replace(apagar, apagar + '<button type="button" class="t13-recolher" data-action="recolher" '
                                           'title="Mostrar/esconder detalhes"></button>', 1)

    partes = ['<div class="t13-recolher-todos"><button type="button" data-action="recolherTodos" data-abrir="1">'
              'Expandir tudo</button><button type="button" data-action="recolherTodos" data-abrir="0">'
              'Recolher tudo</button></div>']
    for chave_grupo, titulo, com_adicionar in GRUPOS_DE_TALENTO:
        lista = bloco.replace("{{#each @root.reps.talento}}", f"{{{{#each @root.grupos_talento.{chave_grupo}}}}}", 1)
        partes.append(f'<div class="t13-grupo-talento" data-grupo="{chave_grupo}">'
                      f'<div class="sheet-table"><span class="sheet-table-nome t13-subtitulo">{titulo}</span></div>'
                      f'{{{{#unless @root.grupos_talento.{chave_grupo}.length}}}}<p class="t13-vazio">Nenhum.</p>{{{{/unless}}}}'
                      f'{lista}{adicionar if com_adicionar else ""}</div>')
    return template[:inicio] + "".join(partes) + template[fim_controle:]


def abas_do_foundry(abas, template):
    for aba, rotulo, parcial in ABAS_FOUNDRY:
        fim = abas.rindex("</div>")
        abas = (abas[:fim] + f'    <button class="tab_button" type="button" data-action="aba" data-aba="{aba}" '
                f'name="act_{aba}">{rotulo}{{{{#if @root.prog.pendentes}}}} ({{{{@root.prog.pendentes}}}}){{{{/if}}}}</button>\n' + abas[fim:])
        inicio = template.index('<div class="sheet-configuracao">')
        fim = fim_do_div(template, inicio)
        template = template[:fim] + f'\n<div class="sheet-{aba}">{{{{> "{parcial}"}}}}</div>\n' + template[fim:]
    return abas, template


def coluna_equipar(template):
    """Inventário: coluna "Equipar" para itens do compêndio que se equipam (arma, armadura, escudo, item mágico)."""
    cabecalho = ('<span class="sheet-table-header" style="width:40%;">Descrição</span>')
    assert template.count(cabecalho) == 1, "cabeçalho do inventário não encontrado"
    template = template.replace(cabecalho, '<span class="sheet-table-header" style="width:32%;">Descrição</span>'
                                '<span class="sheet-table-header" style="width:8%;">Equipar</span>')
    i = template.index('<div class="repcontainer" data-secao="itens">')
    j = template.index("{{/each}}", i)
    trecho = template[i:j]
    descricao = 'style="width:40%;"><input'
    assert trecho.count(descricao) == 1, "campo de descrição do inventário não encontrado"
    trecho = trecho.replace(descricao, 'style="width:32%;"><input')
    # A célula entra logo depois da descrição, dentro da mesma linha da tabela.
    fim_linha = trecho.index("</span>", trecho.index('style="width:32%;"><input')) + len("</span>")
    celula = ('<span class="sheet-table-data-center t13-equipar" style="width:8%;">'
              '{{#if v.xitem_tipo}}{{#unless (or (eq v.xitem_tipo "equipamento") (lookup (lookup @root.itens_magicos id) "semEquipar"))}}'
              '<input type="checkbox" data-action="equipar" title="Equipar" {{#if v.xitem_equipado}}checked{{/if}} />'
              '{{/unless}}{{/if}}</span>')
    trecho = trecho[:fim_linha] + celula + trecho[fim_linha:]
    # Item mágico: versão, efeito e avisos embaixo da linha
    def menu(campo, lista, vazio):
        return ('{{#if ' + lista + '}}<select name="system.rep_itens.{{../id}}.' + campo + '" aria-label="' + vazio + '"><option value="">' + vazio + '</option>'
                '{{#each ' + lista + '}}<option value="{{valor}}"{{#if marcada}} selected{{/if}}>{{texto}}</option>{{/each}}</select>{{/if}}')
    efeito = ('{{#with (lookup @root.itens_magicos id)}}<div class="t13-item-efeito">'
              + menu("xitem_base", "bases", "Peça base") + menu("xitem_valor", "valores", "Valor") + menu("xitem_atributo", "atributos", "Atributo")
              + '{{#if aviso}}<strong>{{aviso}}</strong> {{/if}}{{#if resumo}}<span>{{resumo}}</span>{{/if}}{{#if nota}} <small>{{nota}}</small>{{/if}}</div>{{/with}}')
    k = trecho.rindex("</div>")
    trecho = trecho[:k] + efeito + trecho[k:]
    return template[:i] + trecho + template[j:]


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


def armadura_e_escudo(calculados, template):
    """Penalidade já com talentos e habilidades (armadura.mjs), e a linha que explica o que entrou na conta."""
    antes = "(@{armadura_penalidade} * @{armadura_equipado})"
    for campo in ("acrobacia", "atletismo", "furtividade", "ladinagem"):
        formula = calculados[""][campo]["padrao"]
        assert antes in formula, campo
        calculados[""][campo]["padrao"] = formula.replace(antes, "@{armadura_penalidade_total}")
    # Escudo: a coluna "Penal." da armadura vale também para ele
    linha = template.index('name="system.escudo_ca"')
    vazia = '<span class="sheet-table-data-center" style="width:10% "></span>'
    i = template.index(vazia, template.index(vazia, linha) + len(vazia))
    template = (template[:i] + '<span class="sheet-table-data-center" style="width:10% "><input title="escudo_penalidade" type="number" max="0" '
                'name="system.escudo_penalidade" value="{{v.escudo_penalidade}}" /></span>' + template[i + len(vazia):])
    # Falha arcana: a mesa não usa (o campo continua só nos dados, para as fichas antigas e a importação)
    titulo = '<span class="sheet-table-header" style="width:10% ">F. Arcana</span>'
    assert template.count(titulo) == 1
    template = template.replace(titulo, "").replace('<span class="sheet-table-header" style="width:10%">Tipo</span>', '<span class="sheet-table-header" style="width:20%">Tipo</span>', 1)
    template, n = re.subn(r'<span class="sheet-table-data-center"><input [^>]*name="system\.armadura_falha_arcana"[^>]*/></span>', "", template)
    assert n == 1, "falha arcana"
    # O espaço dela vai para o Tipo, que cortava "Nenhum"
    template, n = re.subn(r'<span class="sheet-table-data-center">(\s*<select title="armadura-type")', r'<span class="sheet-table-data-center" style="width:20%">\1', template)
    assert n == 1, "tipo da armadura"
    i = template.index('<span class="sheet-table-data-center" style="width:10%"></span>', template.index('name="system.escudo_ca"'))
    template = template[:i] + template[i:].replace("width:10%", "width:20%", 1)
    i = template.index(vazia, template.index('name="system.escudo_penalidade"'))
    template = template[:i] + template[i + len(vazia):]
    # Casca Grossa: a coluna mostra a Constituição
    inicio = template.index("Classe de Armadura</span>")
    coluna = '<span class="sheet-table-header">Des</span>'
    i = template.index(coluna, inicio)
    template = template[:i] + '<span class="sheet-table-header">{{#if b.ca_com_con}}Con{{else}}Des{{/if}}</span>' + template[i + len(coluna):]
    resistencias = '<span class="sheet-table-nome">Resistências</span>'
    assert template.count(resistencias) == 1, "quadro de Resistências"
    i = template.rindex("<br>", 0, template.index(resistencias))
    return template[:i] + '{{#if b.armadura_resumo}}<p class="t13-dica t13-defesa">{{b.armadura_resumo}}.</p>{{/if}}\n\t\t\t\t\t' + template[i:]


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
    template = regras_de_treino(template)
    template = coluna_equipar(template)
    abas, template = separar_abas(template)
    abas, template = abas_do_foundry(abas, template)
    template = grupos_de_talento(template)
    template = talentos_nas_armas(template)
    abas, template = condicoes_e_descanso(abas, template)
    template = deslocamento(template)
    template = tema_da_ficha(template)
    template = atributos_nulos(template)
    template = tradicao_dos_pms(template)
    template = aba_de_magias(template)
    template = fonte_dos_modificadores(template)
    template = pericias_treinadas(inv.macros, template)
    conhecimento_geral(calculados, inv.macros)
    template = reino_da_divindade(template)
    template = armadura_e_escudo(calculados, template)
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
        "abas": ABAS,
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
