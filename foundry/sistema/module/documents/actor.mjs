import { FICHA } from "../roll20/campos.mjs";
import { executarMacro, macroDeArma, macroDeItem } from "../roll20/macro.mjs";
import { contaDaRolagem, htmlDaConta } from "../roll20/conta.mjs";
import { inteiro } from "../roll20/motor.mjs";
import { atualizacaoDeEquipar, sincronizacaoDasDescricoes } from "../roll20/inventario.mjs";
import { atualizacaoDePostura, recuperacao, RESERVAS, usoDaOpcao } from "../roll20/opcoes-de-classe.mjs";
import { NIVEL_MAXIMO, podeEntrarNaClasse } from "../roll20/prestigio.mjs";
import { linhaDeTalento, montarProgressao, regraDaLinha, sincronizacaoDeHabilidades, talentoPorId, vagaParaTalento } from "../roll20/progressao.mjs";
import { conferenciaDaFicha, contextoDaFicha, conferirPrerequisitos } from "../roll20/prerequisitos.mjs";
import { carregarCatalogo, carregarIndiceDeMagias, carregarTextosDeMagias, carregarIndiceDeRacas } from "../roll20/catalogo.mjs";
import { atualizacaoDeRaca } from "../roll20/racas.mjs";
import { sincronizacaoDaRaca } from "../roll20/tracos-raciais.mjs";
import { reinoDe } from "../roll20/reinos.mjs";
import { atualizacaoDeMagias, conteudoDoLancamento, noCompendio, curaAcelerada, custoDoLancamento, macroDeMagia, magiaDoIndice, maiorNivelDeMagia, dadosDoNivelZero, reservaDaMagia, semDano, temTextoAntigo,
  versoesDaMagia } from "../roll20/magias.mjs";
import { linhaForjada } from "../roll20/forja.mjs";
import { ajustesNoItem, atualizacaoDeRecarga, cdDoItem, fontesDeRecarga, gastoDoItem, magiasDoItem, pmDoItem, poderDaLinha, temAtivacaoMatematica, tipoDeCarga } from "../roll20/itens-de-poder.mjs";
import { FichaRoll20 } from "../roll20/motor.mjs";
import { itensDoInventario, sincronizacaoDasPecas, sincronizacaoDeVagas } from "../roll20/itens-magicos.mjs";
import { acuidadeDaArma, atualizacaoDeEscolha, atualizacaoDeTexto, bonusDeArma, sincronizacaoDeModificadores } from "../roll20/bonus-talentos.mjs";
import { NOMES as NOMES_DAS_PERICIAS, sincronizacaoDePericias } from "../roll20/pericias.mjs";
import { ajustesDaMagia, ajustesDaVarinha, contaDoLancamento, custoEmPm, conteudoDosAjustes, lerLancamento, macroAjustada, temOpcoes } from "../roll20/ajustes-de-magia.mjs";
import { emColunas, macroCurta, macroPadrao, textoDaMagia, textoRecolhido } from "../roll20/chat-da-magia.mjs";
import { ajusteDePmAtual, atributoDoConjurador, camposDoLugar, cdDaMagia, magiasConhecidas, modsPermanentes, sincronizacaoDePm, USOS_DO_DEVOTO } from "../roll20/conjuracao.mjs";
import { linhaDeItem } from "../roll20/do-item.mjs";
import { descansoLongo, descansoRapido } from "../roll20/descanso.mjs";

/** Rola uma fórmula com os dados do Foundry (para o interpretador de macros). */
async function rolarNoFoundry(formula) {
  const roll = await new Roll(formula).evaluate();
  const naturais = roll.dice.flatMap((d) => d.results.filter((r) => r.active !== false).map((r) => r.result));
  const dados = roll.dice.map((d) => ({ total: d.total, resultados: d.results.filter((r) => r.active !== false).map((r) => r.result) }));
  return { total: roll.total, formula: roll.formula, naturais, dados, roll };
}

const escapar = (t) => foundry.utils.escapeHTML?.(String(t)) ?? String(t);

/** Descrições dos compêndios de itens, lidas uma vez por sessão. */
let descricoesDosItens = null;

/** Remove uma chave de um objeto num update (operador _del da v14; "-=chave" nas anteriores). */
export function apagar(caminho, chave) {
  return globalThis._del !== undefined ? { [`${caminho}.${chave}`]: globalThis._del } : { [`${caminho}.-=${chave}`]: null };
}

export class TormentaActor extends foundry.documents.Actor {
  /** @nome nas fórmulas do Foundry (iniciativa, macros): os mesmos nomes da ficha do Roll20. */
  getRollData() {
    return { ...(this.system.ficha?.dadosDeRolagem() ?? {}), recursos: this.system.recursos };
  }

  /** A barra do token mostra PV/PV máximo; editar a barra muda o campo PV da ficha. */
  async modifyTokenAttribute(attribute, value, isDelta, isBar) {
    if (attribute === "recursos.pv") {
      const atual = Number(this.system.pv) || 0;
      return this.update({ "system.pv": isDelta ? atual + value : value });
    }
    return super.modifyTokenAttribute(attribute, value, isDelta, isBar);
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Linhas das seções repetíveis                                                               */
  /* ------------------------------------------------------------------------------------------ */

  linha(secao, id) {
    return this.system.ficha?.linha(secao, id) ?? null;
  }

  async adicionarLinha(secao, dados = {}) {
    const linhas = this.system[`rep_${secao}`] ?? {};
    const ordem = Math.max(0, ...Object.values(linhas).map((l) => Number(l.ordem) || 0)) + 1;
    const id = foundry.utils.randomID();
    await this.update({ [`system.rep_${secao}.${id}`]: { ...dados, ordem } });
    return id;
  }

  async apagarLinha(secao, id) {
    // Item equipado que sai do inventário é desequipado antes (some de Ataques, Armadura etc.).
    if (secao === "itens" && this.system.rep_itens?.[id]?.xitem_equipado) await this.equiparItem(id, false);
    return this.update(apagar(`system.rep_${secao}`, id));
  }

  /** Forja (module/roll20/forja.mjs): item novo no Inventário, ou a receita nova do item `id`. */
  async forjarItem(receita, id = null) {
    if (!id) return this.adicionarLinha("itens", linhaForjada(receita));
    const linha = this.system._source.rep_itens?.[id];
    if (!linha) return null;
    await this.update(Object.fromEntries(Object.entries(linhaForjada(receita, linha)).map(([k, v]) => [`system.rep_itens.${id}.${k}`, v])));
    return id;
  }

  /** Varinha, cajado ou item de poder: lança a magia com os PM (ou o uso do dia) do item (module/roll20/itens-de-poder.mjs). */
  async lancarDoItem(itemId, magiaId) {
    const fonte = this.system._source, linha = fonte.rep_itens?.[itemId], magia = linha && magiasDoItem(linha).find((m) => m.id === magiaId);
    if (!magia) return null;
    const tipo = magia.diaria ? "" : tipoDeCarga(linha), disponivel = magia.diaria ? null : pmDoItem(linha);
    if (magia.diaria && (!linha.xitem_equipado || !magia.restam)) {
      ui.notifications.warn(linha.xitem_equipado ? `${linha.xitem_nome}: os três usos de hoje de ${magia.nome} acabaram. Voltam no descanso longo.` : `Marque Equipar em ${linha.xitem_nome} para usar.`);
      return null;
    }
    const compendio = await game.packs.get("tormenta13.magias").getDocuments();
    const item = noCompendio(compendio, magia.base, magia.tradicao, magia.versao ? null : magia.ciclo);
    if (!item) return ui.notifications.warn(`${magia.base} não está no compêndio de magias.`);
    const { secao, dados } = linhaDeItem(item), indice = await carregarIndiceDeMagias().catch(() => ({})), catalogo = await carregarCatalogo().catch(() => null);
    const versao = magia.versao ? versoesDaMagia(dados, indice).find((v) => v.nome === magia.versao && v.pm === magia.ciclo) ?? null : null;
    const reserva = tipo === "cajado" ? reservaDaMagia(fonte, dados.xmagias_procedencia) : null, numero = (c) => this.system.ficha?.numero(c) ?? 0;
    const todos = ajustesDaMagia(fonte, dados, { catalogo, reserva, nivel: magia.ciclo, numero }), proprios = tipo === "varinha" ? ajustesDaVarinha(fonte, dados, todos.magia, poderDaLinha(linha)) : [];
    const ajustes = ajustesNoItem(todos, { proprios, cajado: tipo !== "varinha", metamagia: Boolean(tipo) && temAtivacaoMatematica(fonte) });
    let escolha = null;
    if (ajustes.metamagicos.length) {
      escolha = await this.#perguntarAprimorar({ nome: `${magia.nome} (${linha.xitem_nome})`, base: magia.pm, opcoes: [], disponivel, posse: "o item tem", aprimorar: false,
        ajustes: conteudoDosAjustes(ajustes), leitura: { opcoes: [], ajustes },
        total: (e) => { const { gasto: pm } = contaDoLancamento(magia.pm, ajustes, e); return `Custo total: ${pm} PM do item${pm > disponivel ? " (faltam PM)" : ""}`; } });
      if (!escolha) return null;
    }
    const conta = contaDoLancamento(magia.pm, ajustes, escolha, { system: fonte }), { gasto } = conta;
    // Lê de novo: o item pode ter mudado com a janela aberta
    const agora = this.system._source.rep_itens?.[itemId];
    if (!agora) return null;
    if (!magia.diaria && gasto > pmDoItem(agora)) {
      ui.notifications.warn(`${linha.xitem_nome}: ${magia.nome} custa ${gasto} PM e o item só tem ${pmDoItem(agora)}.`);
      return null;
    }
    // Antes de gravar: a gravação muda `agora`
    const restante = magia.diaria ? null : pmDoItem(agora) - gasto;
    const update = gastoDoItem(agora, itemId, magia, gasto);
    if (Object.keys(update).length) await this.update(update);
    // Arcano I e Focalizador I: como um mago do nível do personagem
    const maximo = magia.diaria ? Math.min(9, 1 + Math.floor(Math.max(0, numero("nivel") - 1) / 2)) : maiorNivelDeMagia(fonte);
    const ref = magiaDoIndice(indice, dados.xmagias_nome, dados.xmagias_procedencia);
    const macro = macroDeMagia(macroCurta(dados, { versao, conhecida: true }), { cura: Boolean(dados.xmagias_cura), acelerada: curaAcelerada(dados), semDano: semDano(dados), gasto, restante, versao,
      efeito: ref?.efeito ?? "", dano: dados.xmagias_dano, dadosExtras: magia.ciclo === 0 ? dadosDoNivelZero(maximo) : 0 });
    const cd = cdDoItem(tipo, magia) || (catalogo && tipo ? cdDaMagia(fonte, dados, reserva, catalogo) : ""), atributo = catalogo && tipo === "cajado" ? atributoDoConjurador(fonte, dados, reserva, catalogo) : "";
    const pronta = `${macroAjustada(macro, conta, { dano: versao?.dano || dados.xmagias_dano, cd, atributo, nomes: true, critico: true })}{{Item=${String(linha.xitem_nome).replace(/[{}=]/g, "")}${magia.diaria ? ` (${magia.restam - 1} de 3 hoje)` : ""}}}`;
    // Linha só para a rolagem: a magia não está na aba Magias
    const virtual = new FichaRoll20({ [`rep_${secao}`]: { [`item-${magia.id}`]: dados } }).linha(secao, `item-${magia.id}`);
    return this.executarMacro(emColunas(pronta), virtual, textoRecolhido(dados, versao));
  }

  /** Artífice (Transfusão de Cargas): põe PM numa varinha ou num cajado. */
  async recarregarItem(id) {
    const fontes = fontesDeRecarga(this.system._source, id), nome = this.system._source.rep_itens?.[id]?.xitem_nome;
    if (!fontes.length) return ui.notifications.warn("Só um Artífice com Transfusão de Cargas recarrega, e com PM para passar.");
    let escolha;
    try {
      escolha = await foundry.applications.api.DialogV2.prompt({
        window: { title: `Recarregar ${nome}` },
        content: `<label>De: <select name="fonte">${fontes.map((f) => `<option value="${escapar(f.id)}">${escapar(f.nome)} (até ${f.max} PM)</option>`).join("")}</select></label>
          <label>PM: <input type="number" name="pm" min="1" max="${Math.max(...fontes.map((f) => f.max))}" step="1" value="1" autofocus></label>`,
        ok: { label: "Recarregar", callback: (_evento, botao) => ({ fonte: botao.form.elements.fonte.value, pm: botao.form.elements.pm.value }) },
        rejectClose: true
      });
    } catch {
      return null;
    }
    const antes = pmDoItem(this.system._source.rep_itens?.[id]), update = atualizacaoDeRecarga(this.system._source, id, escolha.fonte, escolha.pm);
    if (!Object.keys(update).length) return null;
    await this.update(update);
    const depois = pmDoItem(this.system._source.rep_itens[id]);
    return this.#mensagem(`${this.name}: Transfusão de Cargas`, [`${escapar(nome)} recebe <strong>${depois - antes} PM</strong> e fica com ${depois}.`]);
  }

  /** Mostra o item no chat, sem gastar. */
  async mostrarItem(id) {
    const linha = this.system._source.rep_itens?.[id];
    if (!linha) return null;
    const { resumo = "", nota = "" } = itensDoInventario(this.system._source)[id] ?? {};
    return this.#mensagem(linha.xitem_nome || "Item", [resumo, String(linha.xitem_descricao ?? "").trim(), nota].filter(Boolean).map((t) => escapar(t).replace(/\n/g, "<br>")));
  }

  /** Equipa ou desequipa um item do inventário (ver module/roll20/inventario.mjs). */
  async equiparItem(id, equipar) {
    const update = atualizacaoDeEquipar(this.system._source, id, equipar, { novoId: () => foundry.utils.randomID(), apagar });
    if (!Object.keys(update).length) return null;
    const feito = await this.update(update);
    if (equipar) {
      const { aviso } = itensDoInventario(this.system._source)[id] ?? {};
      if (aviso) ui.notifications.warn(`${this.system._source.rep_itens[id].xitem_nome}: ${aviso}`);
    }
    return feito;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Progressão (aba Progressão)                                                                 */
  /* ------------------------------------------------------------------------------------------ */

  /** Ocupa uma vaga de talento com um talento do catálogo (vira uma linha em Talentos & Habilidades). */
  async preencherVaga(vagaId, talentoId) {
    // Talento que já está na ficha sem vaga: só passa a ocupar esta
    if (talentoId.startsWith("linha:")) return this.update({ [`system.rep_talento.${talentoId.slice(6)}.xtal_vaga`]: vagaId });
    const catalogo = await carregarCatalogo();
    const talento = talentoPorId(catalogo, talentoId);
    if (!talento) return null;
    return this.adicionarLinha("talento", linhaDeTalento(talento, vagaId));
  }

  /** Magia do compêndio aprendida num lugar da aba Progressão (module/roll20/conjuracao.mjs). */
  aprenderMagia(magia, lugar) {
    const { secao, dados } = linhaDeItem(magia);
    return this.adicionarLinha(secao, { ...dados, ...camposDoLugar(lugar) });
  }

  /** Pode entrar nesta classe? Só as de prestígio têm pré-requisito (module/roll20/prestigio.mjs). */
  async podeEntrarNaClasse(nome) {
    try {
      return podeEntrarNaClasse(this.system._source, this.system.ficha, await carregarCatalogo(), await carregarIndiceDeRacas(), nome, { mestre: game.user.isGM });
    } catch (erro) {
      console.error("tormenta13 | classe de prestígio", erro);
      return { ok: true, falta: [], confira: [] };
    }
  }

  /** Aba Progressão: entra no 1º nível de uma classe de prestígio (item do compêndio de classes). */
  async entrarNaClasse(item) {
    const { ok, falta } = await this.podeEntrarNaClasse(item.name);
    if (ok === false && !game.user.isGM) {
      ui.notifications.warn(`${item.name}: falta ${falta.join(", ")}.`);
      return null;
    }
    if (this.system.ficha.numero("nivel") >= NIVEL_MAXIMO) return null;
    const { secao, dados } = linhaDeItem(item);
    return this.adicionarLinha(secao, dados);
  }

  /** Substituir Magias: a nova entra no lugar da antiga (troca de trocaPeloId). */
  trocarMagia(troca, magia) {
    const { secao, dados } = linhaDeItem(magia);
    const ordem = Math.max(0, ...Object.values(this.system[`rep_${secao}`] ?? {}).map((l) => Number(l.ordem) || 0)) + 1;
    return this.update({ ...apagar(`system.rep_magias${troca.magia.ciclo}`, troca.magia.id),
      [`system.rep_${secao}.${foundry.utils.randomID()}`]: { ...dados, ...troca.campos, ordem } });
  }

  /** Vaga aberta da Progressão que combina com um talento arrastado ("" = nenhuma). */
  async vagaPara(nome) {
    try {
      const fonte = this.system.toObject(false);
      const catalogo = await carregarCatalogo();
      const conferir = conferenciaDaFicha(fonte, this.system.ficha, catalogo, await carregarIndiceDeRacas(), { mestre: game.user.isGM });
      return vagaParaTalento(montarProgressao(fonte, catalogo, { conferir, mestre: game.user.isGM }), catalogo, nome);
    } catch (erro) {
      console.error("tormenta13 | vaga do talento", erro);
      return "";
    }
  }

  /** +1 em atributo escolhido num nível par (o motor soma em Outros: FichaRoll20.atributosDaProgressao). */
  escolherAtributo(nivel, atributo) {
    let atual = {};
    try { atual = JSON.parse(this.system._source.xprog_atributos || "{}") ?? {}; } catch { atual = {}; }
    if (atributo) atual[nivel] = atributo;
    else delete atual[nivel];
    return this.update({ "system.xprog_atributos": JSON.stringify(atual) });
  }

  /**
   * Bloco Raça da aba Progressão (module/roll20/racas.mjs): pacote, atributos, tamanho e escolhas dos traços; com
   * { raca: true }, a raça mudou (tamanho e deslocamento da raça nova entram sozinhos). Bônus, armas naturais e
   * texto dos traços vêm na sincronização.
   */
  async escolherRaca(mudanca) {
    try {
      const indice = await carregarIndiceDeRacas();
      const update = atualizacaoDeRaca(this.system._source, indice, mudanca);
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
      await this.sincronizarBonusDeTalentos();
      if (mudanca.raca) await this.sincronizarHabilidadesDeClasse();
    } catch (erro) {
      console.error("tormenta13 | raça", erro);
    }
  }

  /** Coloca/tira as habilidades de classe conforme o nível de cada classe, as perícias que a classe dá e a linha com os traços da raça (na mesma fila dos bônus). */
  sincronizarHabilidadesDeClasse() {
    this._tormenta13Fila = (this._tormenta13Fila ?? Promise.resolve()).then(async () => {
      if (!this.isOwner) return;
      const catalogo = await carregarCatalogo();
      const racas = await carregarIndiceDeRacas().catch(() => null);
      const update = sincronizacaoDeHabilidades(this.system._source, catalogo, { novoId: () => foundry.utils.randomID(), apagar },
        { racas, mods: { con: this.system.ficha?.numero("con_mod") ?? 0, car: this.system.ficha?.numero("car_mod") ?? 0 } });
      Object.assign(update, sincronizacaoDePericias(this.system._source, catalogo, { novoId: () => foundry.utils.randomID(), apagar }));
      // Classe conjuradora: reserva de PM e habilidade da CD (aba Magias)
      Object.assign(update, sincronizacaoDePm(this.system._source, catalogo, { novoId: () => foundry.utils.randomID(), apagar },
        (campo) => this.system.ficha?.numero(campo) ?? 0));
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
    }).catch((erro) => console.error("tormenta13 | habilidades de classe", erro));
    return this._tormenta13Fila;
  }

  /**
   * Bônus numéricos dos talentos na tabela Modificadores (module/roll20/bonus-talentos.mjs).
   * As chamadas entram numa fila: duas sincronizações ao mesmo tempo criariam linhas repetidas.
   */
  sincronizarBonusDeTalentos() {
    this._tormenta13Fila = (this._tormenta13Fila ?? Promise.resolve()).then(async () => {
      if (!this.isOwner) return;
      let catalogo = null;
      try {
        catalogo = await carregarCatalogo();
      } catch (erro) {
        console.error("tormenta13 | catálogo", erro);
      }
      // Talento sem o pré-requisito: marca a linha (xtal_semprereq) e os bônus dele ficam desligados.
      const fonte = foundry.utils.deepClone(this.system._source);
      const update = catalogo ? await this.#marcarPrerequisitos(fonte, catalogo) : {};
      // A 1.3 usa só o reino: "Khalmyr" vira "Justiça"
      const reino = reinoDe(fonte.divindade);
      if (reino && reino !== fonte.divindade) update["system.divindade"] = reino;
      Object.assign(update, sincronizacaoDeVagas(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, sincronizacaoDasPecas(fonte, { novoId: () => foundry.utils.randomID() }));
      Object.assign(update, sincronizacaoDaRaca(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, sincronizacaoDeModificadores(fonte, { novoId: () => foundry.utils.randomID(), apagar },
        this.condicoesAtivas(), { classes: catalogo?.classes ?? [], talentos: catalogo?.talentos ?? [], opcoes: catalogo?.opcoes ?? {} }));
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
      // PM atuais acompanham o máximo (Poder Mágico, nível, habilidade-chave...)
      const { ficha } = this.system;
      const pm = ficha ? ajusteDePmAtual(this.system._source, (id) => ficha.numero("xpm_total", this.linha("pms", id))) : {};
      if (Object.keys(pm).length) await this.update(pm, { tormenta13Sincronizacao: true });
    }).catch((erro) => console.error("tormenta13 | bônus de talentos", erro));
    return this._tormenta13Fila;
  }

  /**
   * Confere o pré-requisito de cada talento da ficha (como mestre: "Autorização do Narrador" não desliga nada)
   * e grava o que falta em xtal_semprereq. Muda `fonte` junto, para a sincronização dos Modificadores.
   */
  async #marcarPrerequisitos(fonte, catalogo) {
    const update = {};
    const ficha = this.system.ficha;
    if (!ficha) return update;
    let racas = {};
    try {
      racas = await carregarIndiceDeRacas();
    } catch (erro) {
      console.error("tormenta13 | raças", erro);
    }
    const ctx = contextoDaFicha(fonte, ficha, catalogo, racas, { mestre: true });
    for (const [id, t] of Object.entries(fonte.rep_talento ?? {})) {
      if (t.xtal_concedido) continue;
      const c = regraDaLinha(catalogo, t);
      const r = c?.prerequisito ? conferirPrerequisitos(c.prerequisito, ctx, { naFicha: true }) : null;
      const falta = r?.ok === false ? r.falta.join(", ") : "";
      if ((t.xtal_semprereq ?? "") !== falta) {
        update[`system.rep_talento.${id}.xtal_semprereq`] = falta;
        t.xtal_semprereq = falta;
      }
    }
    return update;
  }

  /** Aba Habilidades: marca/desmarca uma escolha feita na linha do talento (Aspecto da Corrupção, Heranças...). */
  async escolherNaLinha(id, nome, marcar) {
    let classes = [];
    let opcoes = {};
    try {
      ({ classes, opcoes } = await carregarCatalogo());
    } catch (erro) {
      console.error("tormenta13 | catálogo", erro);
    }
    const update = atualizacaoDeEscolha(this.system._source, id, nome, marcar, { classes, opcoes });
    if (!update) {
      ui.notifications.warn("Já tem todas as escolhas que o nível permite: desmarque uma antes.");
      return null;
    }
    return this.update(update);
  }

  /** Aba Habilidades: menu ou campo de escolha da linha (perícias da Maestria, arma, magia...). */
  escolherTexto(id, indice, valor) {
    return this.update(atualizacaoDeTexto(this.system._source, id, indice, valor));
  }

  /** Caixa "Em uso": postura (uma por vez) ou Morrer pela Lâmina. */
  usarPostura(id, ativar) {
    return this.update(this.system._source.rep_talento?.[id]?.xtal_opcao ? atualizacaoDePostura(this.system._source, id, ativar)
      : { [`system.rep_talento.${id}.xtal_ativa`]: ativar });
  }

  /** Botões da reserva: recuperar energia (ação completa), entrar em fúria (enche) e passar uma rodada de fúria. */
  mexerReserva(id, acao) {
    const linha = this.system._source.rep_talento?.[id];
    const maximo = this.system.ficha.numero("max_usos", this.linha("talento", id));
    const atual = inteiro(linha.usos_atual);
    const novo = acao === "encher" ? maximo : acao === "rodada" ? Math.max(0, atual - 1)
      : Math.max(atual, Math.min(maximo, atual + recuperacao(this.system._source, linha.xtal_concedido)));
    return novo === atual ? null : this.update({ [`system.rep_talento.${id}.usos_atual`]: novo });
  }

  /** Usa um golpe, grito, técnica, música ou orgulho: desconta o custo da reserva e manda o texto ao chat. */
  async #usarOpcao(id, dados) {
    const catalogo = await carregarCatalogo().catch(() => null);
    const uso = usoDaOpcao(this.system._source, id, catalogo);
    let custo = uso.custo;
    if (uso.variavel) {
      custo = await this.#perguntarCusto(dados.nome, uso);
      if (custo === null) return null;
    }
    const partes = [`{{name=${dados.nome}}}`];
    if (uso.reserva && custo > 0) {
      if (uso.reserva.atual < custo) {
        ui.notifications.warn(`${dados.nome} custa ${custo} e só há ${uso.reserva.atual} em ${uso.reserva.nome}.`);
        return null;
      }
      const restante = uso.reserva.atual - custo;
      await this.update({ [`system.rep_talento.${uso.reserva.id}.usos_atual`]: restante });
      partes.push(`{{${uso.reserva.nome}=gastou ${custo}, ${restante === 1 ? "resta" : "restam"} ${restante}}}`);
    }
    return this.executarMacro(`&{template:default} ${partes.join(" ")} {{@{descricao}}}`, this.linha("talento", id));
  }

  /** Custo "no mínimo 3" (Tudo ou Nada): pergunta quanto gastar; null = cancelou. */
  async #perguntarCusto(nome, uso) {
    const { DialogV2 } = foundry.applications.api;
    const maximo = uso.maximo ?? Math.max(uso.custo, uso.reserva?.atual ?? uso.custo);
    const passo = uso.passo ?? 1;
    try {
      return await DialogV2.prompt({
        window: { title: nome },
        content: `<label>${escapar(uso.nomeDaReserva)} a gastar (mínimo ${uso.custo}): <input type="number" name="custo" min="${uso.custo}" max="${maximo}" step="${passo}" value="${uso.custo}" autofocus></label>`,
        ok: { label: "Usar", callback: (_evento, botao) => {
          const pedido = Math.max(uso.custo, inteiro(botao.form.elements.custo.value));
          return uso.maximo === undefined ? pedido : Math.floor(Math.min(uso.maximo, pedido) / passo) * passo;
        } },
        rejectClose: true
      });
    } catch {
      return null;
    }
  }

  /** Janela de lançar: Aprimorar, metamágicos e o que depende da situação; null = cancelou. */
  async #perguntarAprimorar(info) {
    const { DialogV2 } = foundry.applications.api;
    try {
      return await DialogV2.prompt({
        window: { title: `Lançar ${info.nome}` },
        content: conteudoDoLancamento(info),
        ok: {
          label: "Lançar",
          callback: (_evento, botao) => lerLancamento(botao.form.elements, info.leitura)
        },
        // Custo total enquanto o jogador marca as opções
        render: (_evento, janela) => {
          const raiz = janela?.element ?? janela;
          const form = raiz?.querySelector?.("form") ?? raiz?.closest?.("form");
          const total = raiz?.querySelector?.(".t13-lancar-total");
          if (!form || !total) return;
          const mostrar = () => { total.textContent = info.total(lerLancamento(form.elements, info.leitura)); };
          form.addEventListener("change", mostrar);
          form.addEventListener("input", mostrar);
          mostrar();
        },
        rejectClose: true
      });
    } catch {
      return null;
    }
  }

  /** Fichas antigas: magias com PM 0 recebem custo, dano e cura do compêndio (pelo nome); o texto antigo vira o do site. */
  async sincronizarMagias() {
    if (!this.isOwner) return;
    try {
      const fonte = this.system._source;
      const update = atualizacaoDeMagias(fonte, await carregarIndiceDeMagias(), temTextoAntigo(fonte) ? await carregarTextosDeMagias() : {});
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
    } catch (erro) {
      console.error("tormenta13 | magias", erro);
    }
  }

  /** Fichas antigas: a descrição dos itens do compêndio, que entrava cortada, volta inteira (module/roll20/inventario.mjs). */
  async sincronizarDescricoes() {
    if (!this.isOwner || !Object.keys(this.system._source.rep_itens ?? {}).length) return;
    try {
      descricoesDosItens ??= Promise.all(["armas", "armaduras", "equipamentos", "itens-magicos"].map((p) => game.packs.get(`tormenta13.${p}`)?.getIndex({ fields: ["system.descricao"] }) ?? []))
        .then((indices) => indices.flatMap((i) => Array.from(i)));
      const update = sincronizacaoDasDescricoes(this.system._source, await descricoesDosItens);
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
    } catch (erro) {
      descricoesDosItens = null;
      console.error("tormenta13 | descrição dos itens", erro);
    }
  }

  /** Efeitos de status ativos (condições do token), lidos direto dos efeitos para não depender do prepareData. */
  condicoesAtivas() {
    const ids = new Set();
    for (const efeito of this.effects ?? []) {
      if (efeito.disabled || efeito.isSuppressed) continue;
      for (const s of efeito.statuses ?? []) ids.add(s);
    }
    return ids;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Descanso (module/roll20/descanso.mjs)                                                       */
  /* ------------------------------------------------------------------------------------------ */

  async #mensagem(titulo, linhas, rolls = [], fim = "") {
    const corpo = linhas.map((l) => `<tr><td colspan="2">${l}</td></tr>`).join("");
    return ChatMessage.implementation.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="tormenta13-chat"><div class="t13-template"><div class="t13-titulo">${escapar(titulo)}</div><table>${corpo}</table></div>${fim}</div>`,
      rolls, ...(rolls.length ? { sound: CONFIG.sounds.dice } : {})
    });
  }

  /** Descanso rápido: teste de Constituição, recupera o resultado (× nível/5) em PV. */
  async descansoRapido() {
    const ficha = this.system.ficha;
    const teste = "1d20 + @{meio_nivel} + @{con_mod}";
    const rolagem = await rolarNoFoundry(ficha.expandir(teste, null, { numerico: true }));
    const { roll } = rolagem;
    const { update, cura, multiplicador } = descansoRapido(this.system._source, ficha, roll.total);
    if (Object.keys(update).length) await this.update(update);
    const conta = multiplicador > 1 ? `${roll.total} × ${multiplicador}` : `${roll.total}`;
    return this.#mensagem(`${this.name}: descanso rápido`, [
      `Teste de Constituição: <span class="t13-rolagem" title="${escapar(roll.formula)}">${roll.total}</span>`,
      cura ? `Recupera <strong>${cura} PV</strong> (${conta}, até o máximo).` : "Já está com os PV no máximo."
    ], [roll], htmlDaConta([{ rotulo: "Teste de Constituição", ...contaDaRolagem(ficha.expandir(teste, null, { numerico: true, marcar: true }), rolagem) }]));
  }

  /** Descanso longo: todos os PV e PM, usos diários, 1 ponto de dano de habilidade. */
  async descansoLongo() {
    const { update, partes } = descansoLongo(this.system._source, this.system.ficha);
    if (Object.keys(update).length) await this.update(update);
    return this.#mensagem(`${this.name}: descanso longo`,
      partes.length ? ["Recupera:", ...partes.map((p) => `• ${escapar(p)}`)] : ["Nada a recuperar: tudo já estava no máximo."]);
  }

  /** Classe ou talento mudou: sincroniza habilidades de classe e bônus de talentos; avisa das escolhas novas. */
  async _onUpdate(changed, options, userId) {
    await super._onUpdate(changed, options, userId);
    if (userId !== game.user.id || !changed.system) return;
    const nivelAntes = this._tormenta13Nivel; // as sincronizações abaixo gravam de novo e trocam este valor
    const chaves = Object.keys(foundry.utils.flattenObject(changed.system));
    const mudouClasse = chaves.some((k) => k.startsWith("rep_class"));
    const mudouTalento = chaves.some((k) => k.startsWith("rep_talento"));
    if (chaves.includes("raca") && !options.tormenta13Sincronizacao) this.escolherRaca({ raca: true });
    // Atributos, perícias, raça, tendência... mudam pré-requisitos: confere de novo (só o que o jogador mudou).
    const mudouPre = !options.tormenta13Sincronizacao && chaves.some((k) => /^(raca|tamanho|tendencia|divindade)$|^(armadura|escudo)|_hab$|_valor$|_temp$|_nulo$|_treinada$|^rep_(mods|pms|magias|atuacao|oficio|conhecimento)|^xprog_/.test(k));
    const mudouPericia = chaves.some((k) => /_treinada$/.test(k)); // também as marcadas pela classe
    const mudouItem = chaves.some((k) => /^rep_itens\.(.*xitem_(equipado|valor|atributo|base|nome|vaga|qtd|aplicado|forja)$|.*-=)|^rep_itens\.[^.]+$|^rep_arma\..*xarma_forma$/.test(k));
    if (mudouClasse || mudouTalento || mudouPre || mudouPericia || mudouItem) this.sincronizarBonusDeTalentos();
    if (options.tormenta13Sincronizacao) return;
    // Talentos que mudam a energia, os usos ou as formas da classe (União do Corpo e Espada, Deus Grego...)
    if (!mudouClasse && chaves.some((k) => /^rep_talento\.([^.]+|.*(\.nome|\.-=.*|-=[^.]*))$/.test(k))) this.sincronizarHabilidadesDeClasse();
    if (!mudouClasse) return;
    try {
      await this.sincronizarHabilidadesDeClasse();
      const nivel = this.system.ficha?.numero("nivel") ?? 0;
      if (nivel > (nivelAntes ?? nivel)) {
        const prog = montarProgressao(this.system._source, await carregarCatalogo());
        ui.notifications.info(`${this.name} chegou ao ${nivel}º nível: ${prog.pendentes} escolha(s) pendente(s) na aba Progressão.`);
      }
      this._tormenta13Nivel = nivel;
    } catch (erro) {
      console.error("tormenta13 | progressão", erro);
    }
  }

  /** Personagem novo: token vinculado à ficha (condições e PV do token valem na ficha da barra lateral). */
  async _preCreate(data, options, user) {
    if ((await super._preCreate(data, options, user)) === false) return false;
    if (this.type === "character" && foundry.utils.getProperty(data, "prototypeToken.actorLink") === undefined) {
      this.updateSource({ "prototypeToken.actorLink": true });
    }
  }

  /** Guarda o nível antes da mudança (para o aviso de subir de nível). */
  async _preUpdate(changed, options, user) {
    if ((await super._preUpdate(changed, options, user)) === false) return false;
    this._tormenta13Nivel = this.system.ficha?.numero("nivel") ?? 0;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Macros do Roll20                                                                            */
  /* ------------------------------------------------------------------------------------------ */

  /** Executa uma macro (texto do Roll20) e manda o resultado ao chat. fim: HTML depois do resultado. */
  async executarMacro(texto, linha = null, fim = "") {
    let resultado;
    try {
      resultado = await executarMacro(texto, this.system.ficha, linha, rolarNoFoundry);
    } catch (erro) {
      console.error(erro);
      ui.notifications.error(`Não foi possível rolar a macro: ${erro.message}`);
      return null;
    }
    const rolls = resultado.rolagens.map((r) => r.roll).filter((r) => r?.dice?.length);
    const html = resultado.emote
      ? `<span class="t13-emote">${escapar(this.name)} ${resultado.html}</span>`
      : resultado.html;
    const dados = {
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="tormenta13-chat">${html}${resultado.conta}${fim}</div>`,
      rolls
    };
    if (rolls.length) dados.sound = CONFIG.sounds.dice;
    const modo = game.settings.settings.has("core.messageMode")
      ? game.settings.get("core", "messageMode") : game.settings.get("core", "rollMode");
    return ChatMessage.implementation.create(dados, { messageMode: modo, rollMode: modo });
  }

  /** Iniciativa do rastreador de combate: a mesma conta das outras rolagens ("" = não deu). */
  contaDaIniciativa(roll) {
    const ficha = this.system.ficha;
    if (!ficha || !roll?._evaluated) return "";
    const marcado = ficha.expandir("1d20 + @{iniciativa}", null, { numerico: true, marcar: true });
    const dados = roll.dice.map((d) => ({ total: d.total, resultados: d.results.filter((r) => r.active !== false).map((r) => r.result) }));
    return htmlDaConta([{ rotulo: "Iniciativa", ...contaDaRolagem(marcado, { total: roll.total, formula: roll.formula, dados }, { origens: (c) => ficha.origensDe(c) }) }]);
  }

  /** Botão de rolagem fixo da ficha (testes, resistências, perícias, ataques básicos). */
  rolarBotao(chave, idLinha = null) {
    const texto = FICHA.macros[chave];
    if (!texto) return ui.notifications.warn(`Macro "${chave}" não encontrada.`);
    const secao = chave.split(":")[0];
    // Anticarisma: perícia de Carisma falha sem rolar
    const pericia = /^:teste_(\w+)$/.exec(chave)?.[1] ?? secao;
    if (this.system.ficha.periciasQueFalham().includes(pericia)) {
      const especialidade = secao ? this.system[`rep_${secao}`]?.[idLinha]?.[`x${secao}_nome`] : "";
      return this.#mensagem(`${this.name}: ${NOMES_DAS_PERICIAS[pericia.replace(/_/g, "-")] ?? pericia}${especialidade ? ` (${especialidade})` : ""}`,
        ["<strong>Falha automática</strong>: Carisma nulo (Anticarisma)."]);
    }
    return this.executarMacro(texto, secao ? this.linha(secao, idLinha) : null);
  }

  /** Botão de texto da magia: manda a descrição inteira ao chat, sem rolar nem gastar PM. */
  async mostrarTextoDaMagia(secao, id) {
    const dados = this.system[`rep_${secao}`]?.[id];
    if (!dados) return null;
    const texto = textoDaMagia(dados, "todas");
    if (!texto) return ui.notifications.warn(`${dados.xmagias_nome || "Esta magia"} não tem texto na ficha.`);
    return this.#mensagem(dados.xmagias_nome || "Magia", [`<div class="t13-texto-magia">${texto}</div>`]);
  }

  /**
   * Botão de rolar de uma linha (clicked:repeating_*): gasta munição, usos, PM ou quantidade
   * como o script do Roll20 e rola a macro da linha.
   */
  async usarLinha(secao, id) {
    const dados = this.system[`rep_${secao}`]?.[id];
    if (!dados) return null;
    const caminho = `system.rep_${secao}.${id}`;

    if (secao === "arma") {
      const atual = inteiro(dados.xarma_municao);
      if (atual !== 0 && dados.xarma_tipo === "@{ataque_dis}") await this.update({ [`${caminho}.xarma_municao`]: String(atual - 1) });
      const ajuste = { ...bonusDeArma(this.system._source, dados, (h) => this.system.ficha?.numero(`${h}_mod`) ?? 0), comDestreza: acuidadeDaArma(this.system._source, dados).comDestreza, critico: inteiro(dados.xarma_critico) || 20 };
      return this.executarMacro(macroDeArma(dados.macro_texto ?? "", dados.xarma_tipo, ajuste), this.linha(secao, id));
    }
    if (secao === "talento" && dados.xtal_opcao) return this.#usarOpcao(id, dados);
    if (secao === "talento") {
      // Entrar em fúria: as rodadas da fúria voltam ao máximo (os gritos gastam delas)
      if (dados.xtal_concedido === "barbaro:furia") {
        const gritos = Object.entries(this.system._source.rep_talento).find(([, t]) => RESERVAS[t.xtal_concedido]?.furia)?.[0];
        if (gritos) await this.mexerReserva(gritos, "encher");
      }
      // Energia e rodadas de fúria só são gastas ao usar um golpe, técnica ou grito
      if (RESERVAS[dados.xtal_concedido] && !RESERVAS[dados.xtal_concedido].porDia && dados.xtal_reserva) return this.executarMacro(dados.macro ?? "", this.linha(secao, id));
      const gastos = {};
      let macro = dados.macro ?? "";
      // Habilidade que custa PM (Piscadela, Forma Pura, Conjurar Arma...): sai da reserva da classe
      const custo = custoEmPm(this.system._source, dados, { catalogo: await carregarCatalogo().catch(() => null), numero: (c) => this.system.ficha?.numero(c) ?? 0 });
      if (custo) {
        const pm = inteiro(this.system.rep_pms[custo.reserva].xpm_atual);
        const gasto = custo.maximo > custo.minimo ? await this.#perguntarCusto(dados.nome, { ...custo, custo: custo.minimo, nomeDaReserva: "PM", reserva: null }) : custo.minimo;
        if (gasto === null) return null;
        if (gasto > pm) {
          ui.notifications.warn(`${dados.nome} custa ${gasto} PM e só há ${pm}.`);
          return null;
        }
        if (gasto) {
          gastos[`system.rep_pms.${custo.reserva}.xpm_atual`] = pm - gasto;
          macro += `{{PM: ${gasto} PM, ${pm - gasto === 1 ? "resta" : "restam"} ${pm - gasto}}}`;
        }
      }
      const atual = inteiro(dados.usos_atual);
      if (atual !== 0) gastos[`${caminho}.usos_atual`] = atual - 1;
      if (Object.keys(gastos).length) await this.update(gastos);
      return this.executarMacro(macro, this.linha(secao, id));
    }
    if (/^magias\d$/.test(secao)) {
      // Aprimorar: pergunta se quer e quantos PM gastar (cancelar não lança). A caixa na linha da magia desliga a pergunta.
      const indice = await carregarIndiceDeMagias().catch(() => ({}));
      const ref = magiaDoIndice(indice, dados.xmagias_nome, dados.xmagias_procedencia);
      const opcoes = versoesDaMagia(dados, indice);
      const reserva = reservaDaMagia(this.system._source, dados.xmagias_procedencia, String(dados.xmagias_vaga ?? "").split(":")[0]);
      const maximo = maiorNivelDeMagia(this.system._source);
      // Talentos e habilidades que mudam custo, CD e dano (module/roll20/ajustes-de-magia.mjs)
      const catalogo = await carregarCatalogo().catch(() => null);
      const fonte = this.system._source;
      // Talento Devoto: cada magia só três vezes por dia
      const doDevoto = secao === "magias0" && catalogo && this.system.ficha
        && magiasConhecidas(fonte, catalogo, modsPermanentes(fonte, this.system.ficha)).devoto?.escolhidas.some((m) => m.id === id);
      const usos = doDevoto ? inteiro(dados.xmagias_usos ?? USOS_DO_DEVOTO) : null;
      if (usos !== null && usos <= 0) {
        ui.notifications.warn(`${dados.xmagias_nome}: os três usos de hoje do talento Devoto acabaram. Voltam no descanso longo.`);
        return null;
      }
      const ajustes = ajustesDaMagia(fonte, dados, { catalogo, reserva, nivel: inteiro(secao.slice(6)), numero: (c) => this.system.ficha?.numero(c) ?? 0 });
      let [versao, extra, escolha] = [null, 0, null];
      const aprimorar = Boolean(opcoes.length || !ref);
      if (dados.xmagias_aprimora !== false && (aprimorar || temOpcoes(ajustes))) {
        const disponivel = reserva ? inteiro(this.system.rep_pms[reserva].xpm_atual) : null;
        escolha = await this.#perguntarAprimorar({
          nome: dados.xmagias_nome || "magia", base: inteiro(dados.xmagias_pm), opcoes, regra: ref?.regra, maximo, disponivel,
          aprimorar, ajustes: temOpcoes(ajustes) || ajustes.autos.length ? conteudoDosAjustes(ajustes) : "", leitura: { opcoes, ajustes },
          total: (e) => {
            const { gasto: pm } = contaDoLancamento(custoDoLancamento(dados, e.versao, e.extra), ajustes, e);
            return `Custo total: ${pm} PM${disponivel !== null && pm > disponivel ? " (faltam PM)" : ""}`;
          }
        });
        if (!escolha) return null;
        ({ versao, extra } = escolha);
      }
      const custo = custoDoLancamento(dados, versao, extra);
      const rolado = ajustes.opcoes.find((o) => o.rola && escolha?.marcados[o.id]);
      const conta = contaDoLancamento(custo, ajustes, escolha, { system: fonte, dado: rolado ? (await rolarNoFoundry(rolado.rola)).total : 0 });
      const { gasto } = conta;
      let restante = null;
      const gastos = Object.fromEntries(conta.usos.map((id) => [`system.rep_talento.${id}.usos_atual`, Math.max(0, inteiro(fonte.rep_talento[id]?.usos_atual) - 1)]));
      if (reserva && gasto > 0) {
        restante = inteiro(this.system.rep_pms[reserva].xpm_atual) - gasto;
        gastos[`system.rep_pms.${reserva}.xpm_atual`] = restante;
      }
      if (usos !== null) gastos[`${caminho}.xmagias_usos`] = usos - 1;
      if (Object.keys(gastos).length) await this.update(gastos);
      // Mensagem curta: só rolagens, CD e lembretes; o texto vai recolhido (module/roll20/chat-da-magia.mjs)
      const curta = macroPadrao(dados);
      const macro = macroDeMagia(curta ? macroCurta(dados, { versao, conhecida: Boolean(ref) }) : dados.macro_texto, {
        cura: Boolean(dados.xmagias_cura), acelerada: curaAcelerada(dados), semDano: semDano(dados), gasto, extra, restante, versao,
        efeito: ref?.dano === dados.xmagias_dano ? ref?.efeito : "", detalhes: curta ? "" : dados.xmagias_detalhes,
        dano: dados.xmagias_dano, dadosExtras: secao === "magias0" && custo === 0 ? dadosDoNivelZero(maximo) : 0
      });
      const cd = catalogo ? cdDaMagia(this.system._source, dados, reserva, catalogo) : "";
      const atributo = catalogo ? atributoDoConjurador(this.system._source, dados, reserva, catalogo) : "";
      const pronta = macroAjustada(macro, conta, { dano: versao?.dano || dados.xmagias_dano, cd, atributo, nomes: true, critico: curta })
        + (usos === null ? "" : `{{Devoto=${usos === 1 ? "último uso de hoje" : `${usos === 2 ? "resta" : "restam"} ${usos - 1} de 3 hoje`}}}`);
      return this.executarMacro(curta ? emColunas(pronta) : pronta, this.linha(secao, id), curta ? textoRecolhido(dados, versao) : "");
    }
    if (secao === "itens") {
      let atual = inteiro(dados.xitem_qtd);
      if (atual !== 0) atual--;
      await this.update({ [`${caminho}.xitem_qtd`]: atual });
      // Descrição longa vai recolhida, como o texto das magias
      const texto = String(dados.xitem_descricao ?? "").trim(), longa = texto.length > 250 || texto.includes("\n");
      const macro = macroDeItem(FICHA.calculados.xitem_macro_texto, atual);
      return this.executarMacro(longa ? macro.replace("{{@{xitem_descricao}}}", "") : macro, this.linha(secao, id),
        longa ? `<details class="t13-texto-magia"><summary>Descrição</summary>${escapar(texto).replace(/\n/g, "<br>")}</details>` : "");
    }
    return null;
  }
}
