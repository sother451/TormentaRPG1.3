/**
 * Ficha do personagem com o visual e o comportamento da ficha do Roll20.
 * O template (templates/actor/ficha-roll20.hbs) e o CSS são gerados pelo conversor a partir do
 * HTML/CSS originais; aqui ficam só os comportamentos (abas, botões, seções repetíveis).
 */
import { itensDeTruque, itensDoLorde, itensDoSubmundo } from "../roll20/conjuracao.mjs";
import { SUBMUNDO, usosDe } from "../roll20/ladino.mjs";
import { SYSTEM_ID } from "../config.mjs";
import { FichaRoll20 } from "../roll20/motor.mjs";
import { linhaDeItem } from "../roll20/do-item.mjs";
import { magiaAtual } from "../limpeza-magias.mjs";
import { linhaDeInventario, TIPOS_DE_INVENTARIO } from "../roll20/inventario.mjs";
import { importarDoRoll20 } from "../roll20/importar.mjs";
import { apagar } from "../documents/actor.mjs";
import { podeAdicionarTalento } from "../roll20/progressao.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../roll20/prerequisitos.mjs";
import { carregarCatalogo, carregarIndiceDeRacas } from "../roll20/catalogo.mjs";
import { contextoDaProgressao } from "../roll20/contexto.mjs";
import { htmlDaEscolha, itensDaVaga, ligarEscolha, textoCorrido, vagasDaProgressao } from "../roll20/janela-escolha.mjs";
import { itensDeMagia, itensDeTroca, trocaPeloId, magiasConhecidas, todosOsLugares, modsPermanentes } from "../roll20/conjuracao.mjs";
import { abaDeMagias, ligarAbaDeMagias } from "../roll20/aba-magias.mjs";
import { abaDeHabilidades } from "../roll20/aba-habilidades.mjs";
import { outrasEstatisticas } from "../roll20/estatisticas.mjs";
import { receitaDaLinha } from "../roll20/forja.mjs";
import { ligarForja } from "../roll20/janela-forja.mjs";
import { contexto as contextoDaPeca } from "../roll20/pecas-magicas.mjs";
import { abaDeInventario } from "../roll20/aba-inventario.mjs";
import { abaDeAtaques } from "../roll20/aba-ataques.mjs";
import { estadoDoCavaleiro, restamAoLorde } from "../roll20/cavaleiro.mjs";
import { abaDosCompanheiros } from "../roll20/companheiro.mjs";
import { abaDeParametros } from "../roll20/aba-parametros.mjs";
import { abaDeProgressao, irParaPasso, ligarAbaDeProgressao } from "../roll20/aba-progressao.mjs";
import { abaDePersonagem } from "../roll20/aba-personagem.mjs";
import { itensDePrestigio } from "../roll20/prestigio.mjs";
import { marcarModificadoresIguais } from "../roll20/bonus-talentos.mjs";
import { regrasDaWiki } from "../roll20/ataques-por-turno.mjs";
import { faixaDeCondicoes, listaDeCondicoes } from "../roll20/condicoes.mjs";
import { aplicarTema, mudarTema, temaEscuro } from "../tema.mjs";

const { HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export class FichaRoll20Sheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  /** Estado só da interface (no Roll20 eram atributos escondidos). */
  ui = { aba: "personagem", detalhes: {}, magias: {}, habilidades: {}, inventario: {}, parametros: {}, progressao: {} };

  static DEFAULT_OPTIONS = {
    classes: ["tormenta13-r20"],
    position: { width: 900, height: 860 },
    window: {
      resizable: true,
      controls: [
        { action: "trocarTema", icon: "fa-solid fa-circle-half-stroke", label: "Tema claro/escuro" },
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
      textoDaMagia: FichaRoll20Sheet.#textoDaMagia,
      repAdicionar: FichaRoll20Sheet.#repAdicionar,
      repApagar: FichaRoll20Sheet.#repApagar,
      prepararMagia: FichaRoll20Sheet.#prepararMagia,
      equipar: FichaRoll20Sheet.#equipar,
      forjarItem: FichaRoll20Sheet.#forjarItem,
      editarForja: FichaRoll20Sheet.#forjarItem,
      lancarDoItem: FichaRoll20Sheet.#lancarDoItem,
      recarregarItem: FichaRoll20Sheet.#recarregarItem,
      atacarDoItem: FichaRoll20Sheet.#atacarDoItem,
      mostrarItem: FichaRoll20Sheet.#mostrarItem,
      mexerQuantidade: FichaRoll20Sheet.#mexerQuantidade,
      preencherVaga: FichaRoll20Sheet.#preencherVaga,
      liberarVaga: FichaRoll20Sheet.#liberarVaga,
      usarOpcao: FichaRoll20Sheet.#repRolar,
      mexerReserva: FichaRoll20Sheet.#mexerReserva,
      mexerEssencia: FichaRoll20Sheet.#mexerEssencia,
      defender: FichaRoll20Sheet.#defender,
      condicao: FichaRoll20Sheet.#condicao,
      passarTurno: FichaRoll20Sheet.#passarTurno,
      encerrarMagia: FichaRoll20Sheet.#encerrarMagia,
      alvosDaMagia: FichaRoll20Sheet.#alvosDaMagia,
      perderImagem: FichaRoll20Sheet.#perderImagem,
      fimDoCombate: FichaRoll20Sheet.#fimDoCombate,
      outraMao: FichaRoll20Sheet.#outraMao,
      porEmJogo: FichaRoll20Sheet.#porEmJogo,
      escolherMagia: FichaRoll20Sheet.#escolherMagia,
      trocarMagia: FichaRoll20Sheet.#trocarMagia,
      entrarEmPrestigio: FichaRoll20Sheet.#entrarEmPrestigio,
      tirarMagia: FichaRoll20Sheet.#tirarMagia,
      importarRoll20: FichaRoll20Sheet.#importarRoll20,
      trocarTema: FichaRoll20Sheet.#trocarTema,
      curar: FichaRoll20Sheet.#curar,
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
    const ficha = new FichaRoll20(fonte, { nome: this.actor.name });
    const { v, b, reps } = ficha.paraTemplate(fonte);
    let racas = {};
    let catalogo = null;
    try {
      racas = await carregarIndiceDeRacas();
    } catch (erro) {
      console.error("tormenta13 | raças", erro);
    }
    try {
      catalogo = await carregarCatalogo();
    } catch (erro) {
      console.error("tormenta13 | progressão", erro);
    }
    const progressao = contextoDaProgressao(fonte, ficha, reps.talento, { catalogo, racas, mestre: game.user.isGM });
    this._prog = progressao.prog;
    const magias = abaDeMagias(fonte, ficha, { catalogo, ui: this.ui.magias, detalhes: this.ui.detalhes, ativas: this.actor.magiasNoQuadro, emCombate: this.actor.emCombate });
    const companheiro = abaDosCompanheiros(fonte, { sab: ficha.numero("sab_mod"), pvMax: ficha.numero("pv_max"), int: ficha.numero("int_mod"), cd: ficha.numero("magia_cd") }, { catalogo, detalhes: this.ui.detalhes });
    // A aba some com o companheiro: quem estava nela volta para Ataques
    if (!companheiro && this.ui.aba === "companheiro") this.ui.aba = "ataque";
    return Object.assign(contexto, {
      aba_companheiro: companheiro,
      actor: this.actor, v, b, ...progressao,
      estatisticas: outrasEstatisticas(fonte, ficha, catalogo),
      mestre: game.user.isGM,
      aba_progressao: abaDeProgressao(progressao.prog, progressao.pericias_conta, this.ui.progressao),
      aba_ataques: abaDeAtaques(fonte, ficha, { detalhes: this.ui.detalhes, magias, catalogo, emCombate: this.actor.emCombate }),
      aba_regras: regrasDaWiki(), condicoes_todas: listaDeCondicoes(this.actor.condicoesAtivas()),
      aba_parametros: abaDeParametros(fonte, ficha, { ...progressao, ui: this.ui.parametros, detalhes: this.ui.detalhes }),
      aba_personagem: abaDePersonagem(fonte, ficha, progressao),
      aba_inventario: abaDeInventario(fonte, ficha, { ui: this.ui.inventario, detalhes: this.ui.detalhes }),
      aba_habilidades: abaDeHabilidades(fonte, ficha, progressao.grupos_talento, { catalogo, ui: this.ui.habilidades, detalhes: this.ui.detalhes }),
      aba_magias: magias,
      reps, condicoes: [...progressao.faixa_atributos, ...faixaDeCondicoes(this.actor.condicoesAtivas(), this.actor.system._source)],
      ui: this.ui, editavel: this.isEditable
    });
  }

  /** Personagens criados antes dos bônus automáticos: a tabela Modificadores é acertada ao abrir a ficha. */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    if (this.isEditable) {
      this.actor.sincronizarHabilidadesDeClasse();
      this.actor.sincronizarBonusDeTalentos();
      this.actor.sincronizarMagias();
      this.actor.sincronizarDescricoes();
    }
  }

  /**
   * Campos que aparecem mais de uma vez na ficha do Roll20 (ex.: a caixa "treinada" escondida que o CSS
   * consulta, os PM no topo da aba Magias e na tabela): só uma cópia vai no formulário; as outras
   * ("espelhos", com data-campo) salvam por conta própria.
   */
  _onRender(context, options) {
    super._onRender(context, options);
    ligarAbaDeMagias(this.element, this.ui.magias);
    ligarAbaDeMagias(this.element, this.ui.habilidades, ".t13-hab:not(.t13-inv)");
    ligarAbaDeMagias(this.element, this.ui.inventario, ".t13-inv");
    ligarAbaDeMagias(this.element, this.ui.parametros, ".t13-par:not(.t13-atq)");
    ligarAbaDeProgressao(this.element, this.ui.progressao);
    // Tema claro/escuro (de cada jogador; não é um campo do personagem)
    aplicarTema(this.element);
    for (const campo of this.element.querySelectorAll("select[data-tema]")) {
      campo.disabled = false; // também para quem só pode ver a ficha
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        mudarTema(campo.value === "escuro");
      });
    }
    // Magias ativas: "Em mim", arma, atributo ou elemento
    for (const campo of this.element.querySelectorAll("[data-ativa]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarMagiaAtiva(campo.dataset.ativa, campo.dataset.ativaCampo, campo.type === "checkbox" ? campo.checked : campo.value);
      });
    }
    // Artífice: magia do Frasco Escarlate e calculadora de fabricação
    for (const campo of this.element.querySelectorAll("[data-artifice]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarArtifice(campo.dataset.artifice, campo.value);
      });
    }
    // Cruzado: caixinha Arma Sagrada no cartão da arma
    for (const campo of this.element.querySelectorAll("[data-sagrada]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.marcarArmaSagrada(campo.dataset.sagrada, campo.checked);
      });
    }
    // Bardo: "Em mim" de cada música
    for (const campo of this.element.querySelectorAll("[data-musica]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.marcarMusica(campo.dataset.musica, campo.checked);
      });
    }
    // Cavaleiro: aliados no combate e os da Alta Ordem
    for (const campo of this.element.querySelectorAll("[data-cavaleiro]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarCavaleiro(campo.dataset.cavaleiro, campo.value);
      });
    }
    // Cura: escrever não salva a ficha (redesenharia antes do clique em Curar); Enter vale como o botão
    for (const campo of this.element.querySelectorAll("[data-curar]")) {
      campo.addEventListener("change", (event) => event.stopPropagation());
      campo.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        event.stopPropagation();
        if (this.isEditable) this.actor.curar(campo.value);
      });
    }
    // Clérigo: ND do morto-vivo
    for (const campo of this.element.querySelectorAll("[data-clerigo]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarClerigo(campo.dataset.clerigo, campo.value);
      });
    }
    // Necromante: Valor, criaturas com a Peste e nomes do Fogo Amigo Maior
    for (const campo of this.element.querySelectorAll("[data-necromante]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarNecromante(campo.dataset.necromante, campo.value);
      });
    }
    // Druida: atributo, tamanho e elemento das formas
    for (const campo of this.element.querySelectorAll("[data-druida]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarDruida(campo.dataset.druida, campo.value);
      });
    }
    // Companheiro animal e montaria: nome, PV e escolhas
    for (const campo of this.element.querySelectorAll("[data-companheiro]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarCompanheiro(campo.dataset.companheiro, campo.value, campo.closest(".repitem")?.dataset.linha);
      });
    }
    // Usurpador: campos do criador de essências
    for (const campo of this.element.querySelectorAll("[data-ess]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.mudarEssencia(campo.dataset.ess, campo.dataset.essCampo, campo.type === "checkbox" ? campo.checked : campo.value);
      });
    }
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
    // Aba Progressão: reino do Devoto (o mesmo campo Divindade da aba Personagem)
    for (const campo of this.element.querySelectorAll("select[data-reino]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (this.isEditable) this.actor.update({ "system.divindade": campo.value });
      });
    }
    // Aba Progressão: escolhas da raça (deformidade, arma de elfo, descendência...)
    for (const campo of this.element.querySelectorAll("[data-traco]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        if (!this.isEditable) return;
        const id = campo.dataset.traco;
        const caixa = campo.type === "checkbox";
        this.actor.escolherRaca({ traco: caixa ? { id, nome: campo.dataset.nome, marcar: campo.checked } : { id, nome: campo.value.trim() } });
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
    // Menus e campos de escolha da linha; caixa "Em uso" (posturas)
    for (const campo of this.element.querySelectorAll("[data-escolha-indice], [data-postura]")) {
      campo.addEventListener("change", (event) => {
        event.stopPropagation();
        const id = campo.closest(".repitem")?.dataset.linha;
        if (!this.isEditable || !id) return;
        if (campo.type === "checkbox") this.actor.usarPostura(id, campo.checked);
        else this.actor.escolherTexto(id, Number(campo.dataset.escolhaIndice), campo.value);
      });
    }
    // Listas abertas continuam abertas depois de redesenhar a ficha
    for (const lista of this.element.querySelectorAll("details[data-detalhe]")) {
      // Arma nova: a edição abre sozinha e não pode fechar no primeiro campo preenchido
      if (lista.open && lista.dataset.detalhe.startsWith("atq-ed-")) this.ui.detalhes[lista.dataset.detalhe] = true;
      lista.addEventListener("toggle", () => { this.ui.detalhes[lista.dataset.detalhe] = lista.open; });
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
    // Progressão: o passo do aviso clicado; pela aba, se o passo aberto já está completo, o primeiro com escolha a fazer
    if (this.ui.aba === "progressao") irParaPasso(this.element, alvo);
    if (this.ui.aba === "parametro" && alvo.closest(".t13-guia")) this.element.querySelector('.t13-par [data-mag-lista="preparadas"]')?.click();
    // Aviso "falta escolher" do topo: abre a lista Todas já nas linhas com escolha pendente
    if (this.ui.aba === "habilidade" && alvo.matches(".t13-ganho, [data-falta]")) {
      Object.assign(this.ui.habilidades, { lista: "conhecidas", busca: "", filtros: { aviso: "Falta escolher" } });
      for (const linha of this.element.querySelectorAll('.t13-hab [data-f-aviso="Falta escolher"]')) this.ui.detalhes[linha.dataset.detalhe] = true;
      this.render();
    }
  }

  static #rolar(event, alvo) {
    const { id } = FichaRoll20Sheet.#linhaDe(alvo);
    return this.actor.rolarBotao(alvo.dataset.macro, id, { fixo: Number(alvo.dataset.fixo) || 0 });
  }

  static #repRolar(event, alvo) {
    const { secao, id } = FichaRoll20Sheet.#linhaDe(alvo);
    if (secao === "talento" && this.actor.system._source.rep_talento?.[id]?.xtal_concedido === SUBMUNDO) return this.#negociosDoSubmundo();
    return this.actor.usarLinha(secao, id);
  }

  /** Negócios do Submundo (Ladino 8): escolhe a magia numa janela com busca; o ator faz o resto. */
  async #negociosDoSubmundo() {
    if (!this.isEditable) return null;
    const uso = usosDe(this.actor.system._source, SUBMUNDO);
    if (!uso) return null;
    if (uso.atual <= 0) return ui.notifications.warn("Negócios do Submundo: os usos de hoje acabaram. Voltam no descanso longo.");
    const compendio = await game.packs.get("tormenta13.magias").getDocuments();
    return this.#abrirEscolha(`Negócios do Submundo (${uso.atual === 1 ? "resta 1 uso" : `restam ${uso.atual} usos`} hoje)`, itensDoSubmundo(this.actor.system._source, compendio, textoCorrido), async (opcao, janela) => {
      await janela.close();
      await this.actor.usarSubmundo(compendio.find((m) => m.id === opcao));
      return null;
    });
  }

  /** Truques do Ofício (Bardo): qualquer truque, arcano ou divino. chaves: as músicas da vez (duas, com Palavras da Criação). */
  async escolherTruque(chaves) {
    const compendio = await game.packs.get("tormenta13.magias").getDocuments();
    return this.#abrirEscolha("Truques do Ofício", itensDeTruque(compendio, textoCorrido), async (opcao, janela) => {
      await janela.close();
      await this.actor.usarMusicas(chaves, compendio.find((m) => m.id === opcao));
      return null;
    });
  }

  /** Lorde Governante (Cavaleiro 16): escolhe a magia divina uma vez; depois, o botão a lança. */
  async #magiaDoLorde(trocar) {
    const compendio = await game.packs.get("tormenta13.magias").getDocuments(), { mag } = estadoDoCavaleiro(this.actor.system._source);
    if (mag && !trocar) {
      if (!restamAoLorde(this.actor.system._source, "mag")) return ui.notifications.warn(`${mag}: o uso de hoje acabou. Volta no descanso longo.`);
      const item = compendio.find((m) => m.name === mag);
      return item ? this.actor.lancarMagiaDoLorde(item) : ui.notifications.warn(`${mag}: não está mais no compêndio. Escolha de novo.`);
    }
    return this.#abrirEscolha("Magia divina do Lorde Governante (até 5º ciclo)", itensDoLorde(compendio, textoCorrido), async (opcao, janela) => {
      await janela.close();
      await this.actor.mudarCavaleiro("mag", compendio.find((m) => m.id === opcao)?.name ?? "");
      return null;
    });
  }

  static #textoDaMagia(event, alvo) {
    const { secao, id } = FichaRoll20Sheet.#linhaDe(alvo);
    return this.actor.mostrarTextoDaMagia(secao, id);
  }

  /** Usurpador: painel e criador de essências (aba Magias). */
  static async #mexerEssencia(event, alvo) {
    if (!this.isEditable) return;
    const [acao, id] = alvo.dataset.acao.split(":");
    if (acao === "esquecer" && !(await DialogV2.confirm({ window: { title: "Esquecer essência" }, content: "<p>Apagar esta essência da lista?</p>", rejectClose: false }))) return;
    if (acao === "nova") this.ui.magias.lista = "essencias";
    return this.actor.mexerEssencia(alvo.dataset.acao, id);
  }

  static #mexerReserva(event, alvo) {
    if (!this.isEditable) return;
    if (alvo.dataset.acao === "submundo") return this.#negociosDoSubmundo();
    if (["magia-lorde", "trocar-magia"].includes(alvo.dataset.acao)) return this.#magiaDoLorde(alvo.dataset.acao === "trocar-magia");
    return this.actor.mexerReserva(FichaRoll20Sheet.#linhaDe(alvo).id, alvo.dataset.acao);
  }

  static #defender() {
    return this.isEditable ? this.actor.defender() : null;
  }

  /** Condição marcada na aba Parâmetros: a mesma do token (efeito de status). */
  static #condicao(event, alvo) {
    return this.isEditable ? this.actor.toggleStatusEffect(alvo.dataset.condicao) : null;
  }

  static #passarTurno() {
    return this.isEditable ? this.actor.comecarTurno() : null;
  }

  static #encerrarMagia(event, alvo) {
    return this.isEditable ? this.actor.encerrarMagia(alvo.dataset.magia) : null;
  }

  static #alvosDaMagia(event, alvo) {
    return this.isEditable ? this.actor.definirAlvosDaMagia(alvo.dataset.magia) : null;
  }

  static #perderImagem(event, alvo) {
    return this.isEditable ? this.actor.mudarMagiaAtiva(alvo.dataset.magia, "perdeu") : null;
  }

  static #fimDoCombate() {
    return this.isEditable ? this.actor.encerrarCombate() : null;
  }

  static #outraMao(event, alvo) {
    return this.actor.atacarComOutraMao(alvo.closest("[data-linha]").dataset.linha);
  }

  static #repAdicionar(event, alvo) {
    if (!this.isEditable) return;
    // Magia nova à mão: a busca não pode esconder a linha que acabou de nascer
    if (/^magias\d$/.test(alvo.dataset.secao)) Object.assign(this.ui.magias, { busca: "", filtros: {} });
    const { secao } = FichaRoll20Sheet.#linhaDe(alvo);
    if (secao === "talento") Object.assign(this.ui.habilidades, { lista: "conhecidas", busca: "", filtros: {} });
    if (secao === "mods") Object.assign(this.ui.parametros, { lista: "conhecidas", busca: "", filtros: {} });
    if (secao === "itens") {
      Object.assign(this.ui.inventario, { lista: "conhecidas", busca: "", filtros: {} });
      return this.actor.adicionarLinha("itens", { xitem_qtd: 1 });
    }
    return this.actor.adicionarLinha(alvo.dataset.secao ?? secao);
  }

  static async #repApagar(event, alvo) {
    if (!this.isEditable) return;
    const { secao, id } = FichaRoll20Sheet.#linhaDe(alvo);
    const ok = await DialogV2.confirm({
      window: { title: "Apagar linha" }, content: "<p>Apagar esta linha da ficha?</p>", rejectClose: false
    });
    if (ok) return this.actor.apagarLinha(secao, id);
  }

  /** Botão Equipar ou Guardar do inventário. */
  static #equipar(event, alvo) {
    if (!this.isEditable) return;
    const { id } = FichaRoll20Sheet.#linhaDe(alvo);
    const equipado = Boolean(this.actor.system.rep_itens?.[id]?.xitem_equipado);
    return this.actor.equiparItem(id, !equipado);
  }

  /** Inventário: magia da varinha, do cajado ou do item de poder. */
  static #lancarDoItem(event, alvo) {
    if (!this.isEditable) return null;
    return this.actor.lancarDoItem(FichaRoll20Sheet.#linhaDe(alvo).id, alvo.dataset.magia);
  }

  /** Inventário: ataque que o item equipado criou na aba Ataques. */
  static #atacarDoItem(event, alvo) {
    return this.actor.usarLinha("arma", alvo.dataset.arma);
  }

  static #mostrarItem(event, alvo) {
    return this.actor.mostrarItem(FichaRoll20Sheet.#linhaDe(alvo).id);
  }

  /** Inventário: − e + da quantidade. */
  static #mexerQuantidade(event, alvo) {
    if (!this.isEditable) return null;
    const { id } = FichaRoll20Sheet.#linhaDe(alvo), linha = this.actor.system._source.rep_itens?.[id];
    if (!linha) return null;
    return this.actor.update({ [`system.rep_itens.${id}.xitem_qtd`]: Math.max(0, (Number(linha.xitem_qtd) || 0) + Number(alvo.dataset.soma)) });
  }

  static #recarregarItem(event, alvo) {
    if (!this.isEditable) return null;
    return this.actor.recarregarItem(FichaRoll20Sheet.#linhaDe(alvo).id);
  }

  /** Inventário: abre a Forja, vazia ou com a receita do item da linha. */
  static async #forjarItem(event, alvo) {
    if (!this.isEditable) return;
    const id = alvo.dataset.action === "editarForja" ? FichaRoll20Sheet.#linhaDe(alvo).id : null;
    const receita = id ? receitaDaLinha(this.actor.system._source.rep_itens?.[id]) : null;
    if (id && !receita) return ui.notifications.warn("A receita deste item não pôde ser lida.");
    // O nome que vale é o do inventário
    if (receita) receita.nome = this.actor.system._source.rep_itens[id].xitem_nome;
    await foundry.applications.instances.get(`t13-forja-${this.actor.id}`)?.close();
    const janela = new DialogV2({
      id: `t13-forja-${this.actor.id}`,
      window: { title: `${this.actor.name}: ${receita ? `receita de ${receita.nome}` : "forjar item"}`, resizable: true },
      classes: ["t13-janela-escolha", "t13-janela-forja", ...(temaEscuro() ? ["t13-escuro"] : [])],
      position: { width: 960 },
      content: '<div class="t13-forja-alvo"></div>',
      buttons: [{ action: "fechar", label: "Fechar" }]
    });
    await janela.render({ force: true });
    ligarForja(janela.element.querySelector(".t13-forja-alvo"), {
      receita, contexto: contextoDaPeca(this.actor.system._source, null, (h) => this.actor.system.ficha?.numero(`${h}_mod`) ?? 0),
      salvar: async (nova) => {
        await this.actor.forjarItem(nova, id);
        await janela.close();
        ui.notifications.info(id ? "Receita salva." : "Item forjado: está no Inventário. Clique em Equipar para usar.");
      }
    });
    janela.setPosition({ height: "auto" });
  }

  /** Aba Progressão: abre a janela de escolha da vaga (busca, filtros e texto). */
  static async #preencherVaga(event, alvo) {
    if (!this.isEditable) return;
    const id = alvo.closest(".t13-vaga")?.dataset.vaga;
    const vaga = vagasDaProgressao(this._prog ?? {}).find((v) => v.id === id);
    if (!vaga || vaga.escolhido) return;
    const itens = itensDaVaga(vaga, await carregarCatalogo(), this.actor.system._source.rep_talento);
    await this.#abrirEscolha(vaga.rotulo, itens, async (opcao, janela) => {
      await janela.close();
      await this.actor.preencherVaga(id, opcao);
    });
  }

  /** Janela de escolha (busca, filtros e texto). `escolher(id, janela)` pode devolver { aviso } para continuar aberta. */
  async #abrirEscolha(titulo, itens, escolher, opcoes = {}) {
    await foundry.applications.instances.get(`t13-escolha-${this.actor.id}`)?.close();
    const janela = new DialogV2({
      id: `t13-escolha-${this.actor.id}`,
      window: { title: `${this.actor.name}: ${titulo}`, resizable: true },
      classes: ["t13-janela-escolha", ...(temaEscuro() ? ["t13-escuro"] : [])],
      position: { width: 820 },
      content: '<div class="t13-escolha-alvo"></div>',
      buttons: [{ action: "fechar", label: "Fechar" }]
    });
    await janela.render({ force: true });
    const alvoDaLista = janela.element.querySelector(".t13-escolha-alvo");
    alvoDaLista.innerHTML = htmlDaEscolha(itens, opcoes);
    ligarEscolha(alvoDaLista.firstElementChild, itens, (opcao) => escolher(opcao, janela));
    janela.setPosition({ height: "auto" });
  }

  /** Aba Progressão: escolhe as magias conhecidas de um lugar; a janela fica aberta até preencher todas. */
  static async #escolherMagia(event, alvo) {
    if (!this.isEditable) return;
    const id = alvo.closest("[data-lugar]")?.dataset.lugar;
    const catalogo = await carregarCatalogo();
    const lugar = () => todosOsLugares(magiasConhecidas(this.actor.system._source, catalogo, modsPermanentes(this.actor.system._source, this.actor.system.ficha)))
      .find((g) => g.id === id);
    const agora = lugar();
    if (!agora?.faltam) return;
    const compendio = await game.packs.get("tormenta13.magias").getDocuments();
    const itens = itensDeMagia(agora, compendio, this.actor.system._source, catalogo, { mestre: game.user.isGM, texto: textoCorrido });
    await this.#abrirEscolha(`${agora.rotulo} (faltam ${agora.faltam})`, itens, async (opcao, janela) => {
      const antes = lugar();
      if (!antes?.faltam) { await janela.close(); return null; }
      const magia = compendio.find((m) => m.id === opcao);
      await this.actor.aprenderMagia(magia, antes);
      const faltam = lugar()?.faltam ?? 0;
      if (!faltam) { await janela.close(); return null; }
      return { aviso: `${magia.name} foi para a aba Magias. Falta${faltam > 1 ? "m" : ""} ${faltam}.` };
    });
  }

  /** Aba Progressão: entrar numa classe de prestígio (só as que o personagem pode; as outras, marcando a caixa). */
  static async #entrarEmPrestigio() {
    if (!this.isEditable) return;
    const catalogo = await carregarCatalogo();
    const itens = itensDePrestigio(this.actor.system._source, this.actor.system.ficha, catalogo, await carregarIndiceDeRacas(), { mestre: game.user.isGM });
    if (!itens.length) return;
    await this.#abrirEscolha("Classe de prestígio", itens, async (id, janela) => {
      await janela.close();
      const { nome } = itens.find((i) => i.id === id);
      const item = (await game.packs.get("tormenta13.classes").getDocuments()).find((c) => c.name === nome);
      if (!item) return ui.notifications.warn(`${nome} não está no compêndio de classes.`);
      if (await this.actor.entrarNaClasse(item)) ui.notifications.info(`${this.actor.name} entrou em ${nome}, no 1º nível da classe.`);
    }, { semLivres: "Ainda não há classe de prestígio com os pré-requisitos cumpridos. Marque a caixa acima para ver o que falta em cada uma." });
  }

  /** Aba Progressão, Substituir Magias: primeiro a que sai, depois a que entra. Nada muda até escolher a segunda. */
  static async #trocarMagia(event, alvo) {
    if (!this.isEditable) return;
    const id = alvo.closest("[data-classe]")?.dataset.classe;
    const catalogo = await carregarCatalogo();
    const classe = () => magiasConhecidas(this.actor.system._source, catalogo, modsPermanentes(this.actor.system._source, this.actor.system.ficha)).classes.find((c) => c.id === id);
    const agora = classe();
    if (!agora?.trocas.opcoes.length) return;
    const compendio = await game.packs.get("tormenta13.magias").getDocuments();
    await this.#abrirEscolha("Substituir magia: qual sai?", itensDeTroca(agora, compendio, { texto: textoCorrido }), async (qual, janela) => {
      await janela.close();
      const troca = trocaPeloId(classe(), qual);
      if (!troca) return;
      const novas = itensDeMagia(troca.lugar, compendio, this.actor.system._source, catalogo, { mestre: game.user.isGM, texto: textoCorrido });
      await this.#abrirEscolha(troca.lugar.rotulo, novas, async (opcao, segunda) => {
        await segunda.close();
        // Confere de novo: a ficha pode ter mudado com a janela aberta
        const valida = trocaPeloId(classe(), qual);
        if (valida) await this.actor.trocarMagia(valida, compendio.find((m) => m.id === opcao));
      });
    });
  }

  /** Aba Progressão: tira uma magia conhecida (apaga a linha da aba Magias). */
  static #tirarMagia(event, alvo) {
    if (!this.isEditable) return;
    const { secao, linha } = alvo.closest("[data-linha]").dataset;
    return this.actor.apagarLinha(secao, linha);
  }

  /** Aba Progressão: libera a vaga (apaga o talento da ficha). */
  static #liberarVaga(event, alvo) {
    if (!this.isEditable) return;
    return this.actor.apagarLinha("talento", alvo.dataset.linha);
  }

  /** Aba Habilidades: estrela que põe ou tira de "Em jogo". */
  static #porEmJogo(event, alvo) {
    if (!this.isEditable) return;
    const { id } = FichaRoll20Sheet.#linhaDe(alvo);
    return this.actor.update({ [`system.rep_talento.${id}.xtal_jogo`]: alvo.dataset.valor });
  }

  /** Aba Magias: estrela que põe ou tira das preparadas. */
  static #prepararMagia(event, alvo) {
    if (!this.isEditable) return;
    const { secao, id } = FichaRoll20Sheet.#linhaDe(alvo);
    const linha = this.actor.system[`rep_${secao}`]?.[id];
    if (linha) return this.actor.update({ [`system.rep_${secao}.${id}.xmagias_info`]: !linha.xmagias_info });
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
    // Classe de prestígio: só com o pré-requisito. O mestre pode passar por cima (com aviso).
    if (item.type === "classe") {
      const pode = await this.actor.podeEntrarNaClasse(item.name);
      if (pode.ok === false) {
        if (!game.user.isGM) {
          ui.notifications.warn(`${item.name}: falta ${pode.falta.join(", ")}. Só o mestre pode adicionar mesmo assim.`);
          return null;
        }
        ui.notifications.warn(`${item.name} adicionada pelo mestre sem o pré-requisito (falta ${pode.falta.join(", ")}).`);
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
    // Talento arrastado: ocupa a vaga aberta que combina com ele (aba Progressão).
    let vaga = "";
    if (r && item.type === "talento") {
      vaga = await this.actor.vagaPara(item.name);
      if (vaga) r.dados.xtal_vaga = vaga;
    }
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
    ui.notifications.info(`${item.name} adicionado à ficha${vaga ? " e à vaga da aba Progressão" : ""}.`);
    return null;
  }

  /** Pode adicionar o talento? (pré-requisitos e talento do 20º nível) */
  async #podeAdicionarTalento(nome) {
    try {
      const fonte = this.actor.system.toObject(false);
      const catalogo = await carregarCatalogo();
      const ctx = contextoDaFicha(fonte, this.actor.system.ficha, catalogo, await carregarIndiceDeRacas(), { mestre: game.user.isGM });
      return podeAdicionarTalento(fonte, catalogo, nome, (texto, opcoes) => conferirPrerequisitos(texto, ctx, opcoes));
    } catch (erro) {
      console.error("tormenta13 | pré-requisitos", erro);
      return { ok: true, motivo: "", confira: [] };
    }
  }

  static #trocarTema() {
    return mudarTema(!temaEscuro());
  }

  static #curar(_event, alvo) {
    if (this.isEditable) return this.actor.curar(alvo.parentElement.querySelector("[data-curar]").value);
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
