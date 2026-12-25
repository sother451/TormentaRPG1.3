/**
 * Ficha do personagem com o visual e o comportamento da ficha do Roll20.
 * O template (templates/actor/ficha-roll20.hbs) e o CSS são gerados pelo conversor a partir do
 * HTML/CSS originais; aqui ficam só os comportamentos (abas, botões, seções repetíveis).
 */
import { SYSTEM_ID } from "../config.mjs";
import { FichaRoll20 } from "../roll20/motor.mjs";
import { linhaDeItem } from "../roll20/do-item.mjs";
import { magiaAtual } from "../limpeza-magias.mjs";
import { linhaDeInventario, TIPOS_DE_INVENTARIO } from "../roll20/inventario.mjs";
import { importarDoRoll20 } from "../roll20/importar.mjs";
import { apagar } from "../documents/actor.mjs";
import { montarProgressao, gruposDeTalentos, podeAdicionarTalento } from "../roll20/progressao.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../roll20/prerequisitos.mjs";
import { carregarCatalogo, carregarIndiceDeRacas } from "../roll20/catalogo.mjs";
import { blocoDaRaca } from "../roll20/racas.mjs";
import { bonusDeArma, resumoDeArma, marcarModificadoresIguais, escolhasDaLinha } from "../roll20/bonus-talentos.mjs";
import { faixaDeCondicoes } from "../roll20/condicoes.mjs";

const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

/** Linha de cada arma: quais caixas de talento mostrar e o resumo do bônus (para o template). */
export function bonusDasArmas(fonte) {
  const saida = {};
  for (const [id, arma] of Object.entries(fonte.rep_arma ?? {})) {
    const bonus = bonusDeArma(fonte, arma);
    const { disponiveis } = bonus;
    saida[id] = { ...disponiveis, algum: Object.values(disponiveis).some(Boolean), resumo: resumoDeArma(bonus), fontes: bonus.fontes.join(", ") };
  }
  return saida;
}

/** Linhas automáticas de Modificadores: marca as de condição (outra cor e outra dica no template). */
export function marcarModificadores(reps) {
  for (const linha of reps.mods ?? []) linha.cond = String(linha.v?.xmod_origem ?? "").startsWith("cond:");
  return reps;
}

export class FichaRoll20Sheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  /** Estado só da interface (no Roll20 eram atributos escondidos). */
  ui = { aba: "personagem", tab_magias: 1, tab_filtro: 0, filtro_cor: 0, abertos: {} };

  static DEFAULT_OPTIONS = {
    classes: ["tormenta13-r20"],
    position: { width: 900, height: 860 },
    window: {
      resizable: true,
      controls: [
        { action: "descansoRapido", icon: "fa-solid fa-mug-hot", label: "Descanso rápido (1 hora)", ownership: "OWNER" },
        { action: "descansoLongo", icon: "fa-solid fa-bed", label: "Descanso longo (8 horas)", ownership: "OWNER" },
        { action: "importarRoll20", icon: "fa-solid fa-file-import", label: "Importar do Roll20", ownership: "OWNER" }
      ]
    },
    form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      aba: FichaRoll20Sheet.#aba,
      rolar: FichaRoll20Sheet.#rolar,
      repRolar: FichaRoll20Sheet.#repRolar,
      repAdicionar: FichaRoll20Sheet.#repAdicionar,
      repApagar: FichaRoll20Sheet.#repApagar,
      abrir_grimorio: FichaRoll20Sheet.#abrirGrimorio,
      abrir_filtro: FichaRoll20Sheet.#abrirFiltro,
      filtrar: FichaRoll20Sheet.#filtrar,
      equipar: FichaRoll20Sheet.#equipar,
      preencherVaga: FichaRoll20Sheet.#preencherVaga,
      liberarVaga: FichaRoll20Sheet.#liberarVaga,
      recolher: FichaRoll20Sheet.#recolher,
      recolherTodos: FichaRoll20Sheet.#recolherTodos,
      importarRoll20: FichaRoll20Sheet.#importarRoll20,
      descansoRapido: FichaRoll20Sheet.#descansoRapido,
      descansoLongo: FichaRoll20Sheet.#descansoLongo
    }
  };

  static PARTS = {
    // A barra de abas fica numa parte própria, fixa no topo; só a ficha rola.
    abas: { template: `systems/${SYSTEM_ID}/templates/actor/ficha-roll20-abas.hbs` },
    ficha: { template: `systems/${SYSTEM_ID}/templates/actor/ficha-roll20.hbs`, scrollable: [""] }
  };

  async _prepareContext(options) {
    const contexto = await super._prepareContext(options);
    const fonte = this.actor.system.toObject(false);
    const ficha = new FichaRoll20(fonte, { nome: this.actor.name, filtrando: this.ui.filtro_cor === 1 });
    const { v, b, reps } = ficha.paraTemplate(fonte);
    let prog = { nivel: 0, classes: [], niveis: [], pendentes: 0 };
    let racas = {};
    let catalogo = null;
    try {
      racas = await carregarIndiceDeRacas();
    } catch (erro) {
      console.error("tormenta13 | raças", erro);
    }
    try {
      catalogo = await carregarCatalogo();
      const ctx = contextoDaFicha(fonte, ficha, catalogo, racas, { mestre: game.user.isGM });
      prog = montarProgressao(fonte, catalogo, { conferir: (texto) => conferirPrerequisitos(texto, ctx), mestre: game.user.isGM });
    } catch (erro) {
      console.error("tormenta13 | progressão", erro);
    }
    prog.raca = blocoDaRaca(fonte, racas);
    prog.pendentes += prog.raca.pendentes;
    // Aba Habilidades: grupos por família e caixas de escolha na linha (Aspecto da Corrupção, Heranças Moreau...)
    const grupos = gruposDeTalentos(reps.talento, { catalogo, avisos: prog.avisos ?? [] });
    for (const lista of Object.values(grupos)) {
      for (const l of lista) l.escolhas = escolhasDaLinha(fonte, l.id, { classes: catalogo?.classes ?? [] });
    }
    return Object.assign(contexto, {
      actor: this.actor, v, b, reps: marcarModificadores(reps), prog, condicoes: faixaDeCondicoes(this.actor.condicoesAtivas()), grupos_talento: grupos, bonus_armas: bonusDasArmas(fonte),
      ui: this.ui, editavel: this.isEditable
    });
  }

  /** Personagens criados antes dos bônus automáticos: a tabela Modificadores é acertada ao abrir a ficha. */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    if (this.isEditable) {
      this.actor.sincronizarBonusDeTalentos();
      this.actor.sincronizarMagias();
    }
  }

  /**
   * Campos que aparecem mais de uma vez na ficha do Roll20 (ex.: a caixa "treinada" escondida que o CSS
   * consulta, as magias no grimório e nas preparadas): só uma cópia vai no formulário; as outras
   * ("espelhos", com data-campo) salvam por conta própria.
   */
  _onRender(context, options) {
    super._onRender(context, options);
    // Aba Progressão: +1 em atributo por nível par
    for (const campo of this.element.querySelectorAll("select[data-atributo-nivel]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.escolherAtributo(campo.dataset.atributoNivel, campo.value);
      });
    }
    // Modificadores: linhas com o mesmo nome (ex.: as três de Torcida) ligam e desligam juntas.
    for (const caixa of this.element.querySelectorAll('[data-secao="mods"] input[type="checkbox"][name$=".xmod_equip"]')) {
      caixa.addEventListener("change", (event) => {
        event.stopPropagation();
        if (!this.isEditable) return;
        const id = caixa.closest(".repitem")?.dataset.linha;
        if (id) this.actor.update(marcarModificadoresIguais(this.actor.system._source, id, caixa.checked));
      });
    }
    // Aba Progressão: bloco Raça (pacote, atributos, tamanho)
    for (const campo of this.element.querySelectorAll("select[data-raca]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (!this.isEditable) return;
        const tipo = campo.dataset.raca;
        const mudanca = tipo === "atributo" ? { atributo: { indice: Number(campo.dataset.indice), valor: campo.value } }
          : { [tipo]: campo.value };
        this.actor.escolherRaca(mudanca);
      });
    }
    // Aba Habilidades: escolhas feitas na linha do talento
    for (const caixa of this.element.querySelectorAll(".t13-escolhas input[data-escolha]")) {
      caixa.addEventListener("change", async (event) => {
        event.stopPropagation();
        if (!this.isEditable) return;
        const id = caixa.closest(".repitem")?.dataset.linha;
        if (id && !(await this.actor.escolherNaLinha(id, caixa.dataset.escolha, caixa.checked))) caixa.checked = !caixa.checked;
      });
    }
    for (const campo of this.element.querySelectorAll(".t13-vaga-select")) {
      campo.addEventListener("change", (event) => event.stopPropagation());
    }
    for (const campo of this.element.querySelectorAll("[data-campo]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (!this.isEditable) return;
        let valor = campo.value;
        if (campo.type === "checkbox") valor = campo.checked;
        else if (campo.type === "number") valor = campo.value === "" ? null : Number(campo.value);
        this.actor.update({ [campo.dataset.campo]: valor });
      });
    }
  }

  /** Linha (seção e id) do elemento clicado. */
  static #linhaDe(alvo) {
    const item = alvo.closest(".repitem");
    const secao = alvo.closest(".repcontainer")?.dataset.secao ?? alvo.dataset.secao;
    return { secao, id: item?.dataset.linha ?? null };
  }

  static #aba(event, alvo) {
    this.ui.aba = alvo.dataset.aba;
    // As abas são o "truque" de CSS do Roll20: basta trocar o valor dos campos escondidos.
    for (const campo of this.element.querySelectorAll(".sheet-tabstoggle")) campo.setAttribute("value", this.ui.aba);
  }

  static #rolar(event, alvo) {
    const { id } = FichaRoll20Sheet.#linhaDe(alvo);
    return this.actor.rolarBotao(alvo.dataset.macro, id);
  }

  static #repRolar(event, alvo) {
    const { secao, id } = FichaRoll20Sheet.#linhaDe(alvo);
    return this.actor.usarLinha(secao, id);
  }

  static #repAdicionar(event, alvo) {
    if (!this.isEditable) return;
    return this.actor.adicionarLinha(alvo.dataset.secao);
  }

  static async #repApagar(event, alvo) {
    if (!this.isEditable) return;
    const { secao, id } = FichaRoll20Sheet.#linhaDe(alvo);
    const ok = await DialogV2.confirm({
      window: { title: "Apagar linha" }, content: "<p>Apagar esta linha da ficha?</p>", rejectClose: false
    });
    if (ok) return this.actor.apagarLinha(secao, id);
  }

  /** Caixa "Equipar" do inventário. */
  static #equipar(event, alvo) {
    if (!this.isEditable) return;
    const { id } = FichaRoll20Sheet.#linhaDe(alvo);
    const equipado = Boolean(this.actor.system.rep_itens?.[id]?.xitem_equipado);
    return this.actor.equiparItem(id, !equipado);
  }

  /** Aba Progressão: adiciona o talento escolhido na vaga. */
  static #preencherVaga(event, alvo) {
    if (!this.isEditable) return;
    const vaga = alvo.closest(".t13-vaga");
    const talento = vaga?.querySelector(".t13-vaga-select")?.value;
    if (!talento) return ui.notifications.warn("Escolha um talento na lista.");
    return this.actor.preencherVaga(vaga.dataset.vaga, talento);
  }

  /** Aba Progressão: libera a vaga (apaga o talento da ficha). */
  static #liberarVaga(event, alvo) {
    if (!this.isEditable) return;
    return this.actor.apagarLinha("talento", alvo.dataset.linha);
  }

  /** Aba Habilidades: mostra/esconde os detalhes de uma linha (só na interface, sem salvar). */
  static #recolher(event, alvo) {
    const linha = alvo.closest(".repitem");
    const abrir = linha.dataset.recolhido === "sim";
    linha.dataset.recolhido = abrir ? "nao" : "sim";
    if (abrir) this.ui.abertos[linha.dataset.linha] = true;
    else delete this.ui.abertos[linha.dataset.linha];
  }

  static #recolherTodos(event, alvo) {
    const abrir = alvo.dataset.abrir === "1";
    for (const linha of this.element.querySelectorAll(".repitem[data-recolhido]")) {
      linha.dataset.recolhido = abrir ? "nao" : "sim";
      if (abrir) this.ui.abertos[linha.dataset.linha] = true;
      else delete this.ui.abertos[linha.dataset.linha];
    }
  }

  static #abrirGrimorio() {
    this.ui.tab_magias = this.ui.tab_magias === 1 ? 0 : 1;
    this.render();
  }

  static #abrirFiltro() {
    this.ui.tab_filtro = this.ui.tab_filtro === 1 ? 0 : 1;
    this.render();
  }

  static #filtrar() {
    this.ui.filtro_cor = this.ui.filtro_cor === 1 ? 0 : 1;
    this.render();
  }

  /** Arrastar do compêndio: o item vira uma linha da ficha (não um item embutido). */
  async _onDropItem(event, item) {
    if (!this.actor.isOwner) return null;
    // Itens físicos vão para o Inventário; de lá o jogador equipa.
    if (TIPOS_DE_INVENTARIO.includes(item.type)) {
      await this.actor.adicionarLinha("itens", linhaDeInventario(item));
      ui.notifications.info(`${item.name} foi para o Inventário.`);
      return null;
    }
    // Talento: pré-requisitos e "só um talento do 20º nível". O mestre pode passar por cima (com aviso).
    if (item.type === "talento") {
      const pode = await this.#podeAdicionarTalento(item.name);
      if (!pode.ok) {
        if (!game.user.isGM) {
          ui.notifications.warn(`${item.name}: ${pode.motivo}. Só o mestre pode adicionar mesmo assim.`);
          return null;
        }
        ui.notifications.warn(`${item.name} adicionado pelo mestre sem o pré-requisito (${pode.motivo}).`);
      } else if (pode.confira.length) {
        ui.notifications.info(`${item.name}: confira com o mestre — ${pode.confira.join(", ")}.`);
      }
    }
    // Cópia de uma versão antiga do sistema: vale a magia do compêndio atual (e a "Maior" vira a magia base).
    if (item.type === "magia") {
      const atual = await magiaAtual(item);
      if (atual.versao) ui.notifications.info(`${item.name} agora é uma versão de ${atual.item.name}: marque Aprimorar ao lançar.`);
      item = atual.item;
    }
    const r = linhaDeItem(item);
    if (!r) {
      ui.notifications.warn(`A ficha não tem onde colocar itens do tipo "${item.type}".`);
      return null;
    }
    if (r.campos) {
      await this.actor.update(Object.fromEntries(Object.entries(r.campos).map(([k, v]) => [`system.${k}`, v])));
    } else {
      await this.actor.adicionarLinha(r.secao, r.dados);
      // Item copiado para o mundo numa versão antiga: completa pelo compêndio atual.
      if (r.secao.startsWith("magias")) await this.actor.sincronizarMagias();
    }
    ui.notifications.info(`${item.name} adicionado à ficha.`);
    return null;
  }

  /** Pode adicionar o talento? (pré-requisitos e talento do 20º nível) */
  async #podeAdicionarTalento(nome) {
    try {
      const fonte = this.actor.system.toObject(false);
      const catalogo = await carregarCatalogo();
      const ctx = contextoDaFicha(fonte, this.actor.system.ficha, catalogo, await carregarIndiceDeRacas(), { mestre: game.user.isGM });
      return podeAdicionarTalento(fonte, catalogo, nome, (texto) => conferirPrerequisitos(texto, ctx));
    } catch (erro) {
      console.error("tormenta13 | pré-requisitos", erro);
      return { ok: true, motivo: "", confira: [] };
    }
  }

  static #descansoRapido() {
    if (this.isEditable) return this.actor.descansoRapido();
  }

  /** Descanso longo: pede confirmação (mexe em PV, PM e usos de uma vez). */
  static async #descansoLongo() {
    if (!this.isEditable) return;
    const ok = await DialogV2.confirm({
      window: { title: `Descanso longo: ${this.actor.name}` },
      content: "<p>Recupera todos os PV e PM, os usos diários e 1 ponto de dano de habilidade (Temp negativo). Continuar?</p>"
    });
    if (ok) return this.actor.descansoLongo();
  }

  /** Importa um personagem exportado do Roll20 (JSON), substituindo os dados desta ficha. */
  static async #importarRoll20() {
    const conteudo = `
      <p>Escolha o arquivo <b>.json</b> exportado do Roll20 (VTT Enhancement Suite → Export) ou cole o conteúdo.
      <b>Os dados atuais desta ficha serão substituídos.</b></p>
      <input type="file" name="arquivo" accept=".json,application/json">
      <textarea name="texto" rows="6" style="width:100%" placeholder="...ou cole o JSON aqui"></textarea>`;
    const resposta = await DialogV2.prompt({
      window: { title: `Importar do Roll20: ${this.actor.name}` },
      content: conteudo,
      ok: {
        label: "Importar",
        callback: async (event, botao) => {
          const form = botao.form;
          const arquivo = form.elements.arquivo.files?.[0];
          return arquivo ? arquivo.text() : form.elements.texto.value;
        }
      },
      rejectClose: false
    });
    if (!resposta) return;

    let importado;
    try {
      importado = importarDoRoll20(resposta);
    } catch (erro) {
      return ui.notifications.error(`Não foi possível ler o arquivo: ${erro.message}`);
    }
    // Apaga as linhas atuais das seções repetíveis antes de gravar as do Roll20.
    const limpeza = {};
    for (const chave of Object.keys(this.actor.system._source)) {
      if (!chave.startsWith("rep_")) continue;
      for (const id of Object.keys(this.actor.system._source[chave] ?? {})) Object.assign(limpeza, apagar(`system.${chave}`, id));
    }
    if (Object.keys(limpeza).length) await this.actor.update(limpeza);
    const dados = { name: importado.name, system: importado.system };
    if (importado.img) dados.img = importado.img;
    await this.actor.update(dados);
    ui.notifications.info(`Importado do Roll20: ${importado.name}.`
      + (importado.ignorados.length ? ` ${importado.ignorados.length} atributos sem campo equivalente foram ignorados (veja o console).` : ""));
    if (importado.ignorados.length) console.log("tormenta13 | Atributos do Roll20 ignorados:", importado.ignorados);
  }
}
