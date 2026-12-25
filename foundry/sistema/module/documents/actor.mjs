import { FICHA } from "../roll20/campos.mjs";
import { executarMacro, macroDeArma, macroDeItem } from "../roll20/macro.mjs";
import { inteiro } from "../roll20/motor.mjs";
import { atualizacaoDeEquipar } from "../roll20/inventario.mjs";
import { linhaDeTalento, montarProgressao, sincronizacaoDeHabilidades, talentoDoCatalogo, talentoPorId } from "../roll20/progressao.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../roll20/prerequisitos.mjs";
import { carregarCatalogo, carregarIndiceDeMagias, carregarTextosDeMagias, carregarIndiceDeRacas } from "../roll20/catalogo.mjs";
import { atualizacaoDeRaca } from "../roll20/racas.mjs";
import { atualizacaoDeMagias, conteudoDoLancamento, curaAcelerada, custoDoLancamento, macroDeMagia, magiaDoIndice, maiorNivelDeMagia, dadosDoNivelZero, reservaDaMagia, semDano, temTextoAntigo,
  versoesDaMagia } from "../roll20/magias.mjs";
import { atualizacaoDeEscolha, bonusDeArma, sincronizacaoDeModificadores } from "../roll20/bonus-talentos.mjs";
import { descansoLongo, descansoRapido } from "../roll20/descanso.mjs";

/** Rola uma fórmula com os dados do Foundry (para o interpretador de macros). */
async function rolarNoFoundry(formula) {
  const roll = await new Roll(formula).evaluate();
  const naturais = roll.dice.flatMap((d) => d.results.filter((r) => r.active !== false).map((r) => r.result));
  return { total: roll.total, formula: roll.formula, naturais, roll };
}

const escapar = (t) => foundry.utils.escapeHTML?.(String(t)) ?? String(t);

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

  /** Equipa ou desequipa um item do inventário (ver module/roll20/inventario.mjs). */
  equiparItem(id, equipar) {
    const update = atualizacaoDeEquipar(this.system._source, id, equipar, { novoId: () => foundry.utils.randomID(), apagar });
    return Object.keys(update).length ? this.update(update) : null;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Progressão (aba Progressão)                                                                 */
  /* ------------------------------------------------------------------------------------------ */

  /** Ocupa uma vaga de talento com um talento do catálogo (vira uma linha em Talentos & Habilidades). */
  async preencherVaga(vagaId, talentoId) {
    const catalogo = await carregarCatalogo();
    const talento = talentoPorId(catalogo, talentoId);
    if (!talento) return null;
    return this.adicionarLinha("talento", linhaDeTalento(talento, vagaId));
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
   * Bloco Raça da aba Progressão (module/roll20/racas.mjs): pacote, atributos e tamanho; com { raca: true },
   * a raça mudou (tamanho e deslocamento da raça nova entram sozinhos).
   */
  async escolherRaca(mudanca) {
    try {
      const update = atualizacaoDeRaca(this.system._source, await carregarIndiceDeRacas(), mudanca);
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
    } catch (erro) {
      console.error("tormenta13 | raça", erro);
    }
  }

  /** Coloca/tira as habilidades de classe conforme o nível de cada classe. */
  async sincronizarHabilidadesDeClasse() {
    const catalogo = await carregarCatalogo();
    const update = sincronizacaoDeHabilidades(this.system._source, catalogo, { novoId: () => foundry.utils.randomID(), apagar });
    if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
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
      Object.assign(update, sincronizacaoDeModificadores(fonte, { novoId: () => foundry.utils.randomID(), apagar },
        this.condicoesAtivas(), { classes: catalogo?.classes ?? [], talentos: catalogo?.talentos ?? [] }));
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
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
      const c = talentoDoCatalogo(catalogo, t.nome);
      const r = c?.prerequisito ? conferirPrerequisitos(c.prerequisito, ctx) : null;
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
    try {
      ({ classes } = await carregarCatalogo());
    } catch (erro) {
      console.error("tormenta13 | catálogo", erro);
    }
    const update = atualizacaoDeEscolha(this.system._source, id, nome, marcar, { classes });
    if (!update) {
      ui.notifications.warn("Já tem todas as escolhas que o nível permite: desmarque uma antes.");
      return null;
    }
    return this.update(update);
  }

  /** Janela de lançar: qual versão e quantas vezes Aprimorar; null = cancelou. */
  async #perguntarAprimorar(info) {
    const { DialogV2 } = foundry.applications.api;
    try {
      return await DialogV2.prompt({
        window: { title: `Lançar ${info.nome}` },
        content: conteudoDoLancamento(info),
        ok: {
          label: "Lançar",
          callback: (_evento, botao) => {
            const campos = botao.form.elements;
            if (!campos.aprimorar?.checked) return { versao: null, extra: 0 };
            return { versao: info.opcoes[campos.versao?.value] ?? null, extra: Math.max(0, Math.floor(Number(campos.extra?.value) || 0)) };
          }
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

  async #mensagem(titulo, linhas, rolls = []) {
    const corpo = linhas.map((l) => `<tr><td colspan="2">${l}</td></tr>`).join("");
    return ChatMessage.implementation.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="tormenta13-chat"><div class="t13-template"><div class="t13-titulo">${escapar(titulo)}</div><table>${corpo}</table></div></div>`,
      rolls, ...(rolls.length ? { sound: CONFIG.sounds.dice } : {})
    });
  }

  /** Descanso rápido: teste de Constituição, recupera o resultado (× nível/5) em PV. */
  async descansoRapido() {
    const ficha = this.system.ficha;
    const roll = await new Roll("1d20 + @meio_nivel + @con_mod", { meio_nivel: ficha.numero("meio_nivel"), con_mod: ficha.numero("con_mod") }).evaluate();
    const { update, cura, multiplicador } = descansoRapido(this.system._source, ficha, roll.total);
    if (Object.keys(update).length) await this.update(update);
    const conta = multiplicador > 1 ? `${roll.total} × ${multiplicador}` : `${roll.total}`;
    return this.#mensagem(`${this.name}: descanso rápido`, [
      `Teste de Constituição: <span class="t13-rolagem" title="${escapar(roll.formula)}">${roll.total}</span>`,
      cura ? `Recupera <strong>${cura} PV</strong> (${conta}, até o máximo).` : "Já está com os PV no máximo."
    ], [roll]);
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
    const chaves = Object.keys(foundry.utils.flattenObject(changed.system));
    const mudouClasse = chaves.some((k) => k.startsWith("rep_class"));
    const mudouTalento = chaves.some((k) => k.startsWith("rep_talento"));
    if (chaves.includes("raca") && !options.tormenta13Sincronizacao) this.escolherRaca({ raca: true });
    // Atributos, perícias, raça, tendência... mudam pré-requisitos: confere de novo (só o que o jogador mudou).
    const mudouPre = !options.tormenta13Sincronizacao && chaves.some((k) => /^(raca|tamanho|tendencia|divindade)$|_valor$|_temp$|_treinada$|^rep_(mods|pms|magias|oficio|conhecimento)|^xprog_/.test(k));
    if (mudouClasse || mudouTalento || mudouPre) this.sincronizarBonusDeTalentos();
    if (!mudouClasse || options.tormenta13Sincronizacao) return;
    try {
      await this.sincronizarHabilidadesDeClasse();
      const nivel = this.system.ficha?.numero("nivel") ?? 0;
      if (nivel > (options.tormenta13NivelAnterior ?? this._tormenta13Nivel ?? nivel)) {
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

  /** Executa uma macro (texto do Roll20) e manda o resultado ao chat. */
  async executarMacro(texto, linha = null) {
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
      content: `<div class="tormenta13-chat">${html}</div>`,
      rolls
    };
    if (rolls.length) dados.sound = CONFIG.sounds.dice;
    const modo = game.settings.settings.has("core.messageMode")
      ? game.settings.get("core", "messageMode") : game.settings.get("core", "rollMode");
    return ChatMessage.implementation.create(dados, { messageMode: modo, rollMode: modo });
  }

  /** Botão de rolagem fixo da ficha (testes, resistências, perícias, ataques básicos). */
  rolarBotao(chave, idLinha = null) {
    const texto = FICHA.macros[chave];
    if (!texto) return ui.notifications.warn(`Macro "${chave}" não encontrada.`);
    const secao = chave.split(":")[0];
    return this.executarMacro(texto, secao ? this.linha(secao, idLinha) : null);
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
      const ajuste = { ...bonusDeArma(this.system._source, dados), critico: inteiro(dados.xarma_critico) || 20 };
      return this.executarMacro(macroDeArma(dados.macro_texto ?? "", dados.xarma_tipo, ajuste), this.linha(secao, id));
    }
    if (secao === "talento") {
      const atual = inteiro(dados.usos_atual);
      if (atual !== 0) await this.update({ [`${caminho}.usos_atual`]: atual - 1 });
      return this.executarMacro(dados.macro ?? "", this.linha(secao, id));
    }
    if (/^magias\d$/.test(secao)) {
      // Aprimorar: pergunta se quer e quantos PM gastar (cancelar não lança). A caixa na linha da magia desliga a pergunta.
      const indice = await carregarIndiceDeMagias().catch(() => ({}));
      const ref = magiaDoIndice(indice, dados.xmagias_nome, dados.xmagias_procedencia);
      const opcoes = versoesDaMagia(dados, indice);
      const reserva = reservaDaMagia(this.system._source, dados.xmagias_procedencia);
      const maximo = maiorNivelDeMagia(this.system._source);
      let [versao, extra] = [null, 0];
      if (dados.xmagias_aprimora !== false && (opcoes.length || !ref)) {
        const escolha = await this.#perguntarAprimorar({
          nome: dados.xmagias_nome || "magia", base: inteiro(dados.xmagias_pm), opcoes, regra: ref?.regra,
          maximo, disponivel: reserva ? inteiro(this.system.rep_pms[reserva].xpm_atual) : null
        });
        if (!escolha) return null;
        ({ versao, extra } = escolha);
      }
      const gasto = custoDoLancamento(dados, versao, extra);
      let restante = null;
      if (reserva && gasto > 0) {
        restante = inteiro(this.system.rep_pms[reserva].xpm_atual) - gasto;
        await this.update({ [`system.rep_pms.${reserva}.xpm_atual`]: restante });
      }
      const macro = macroDeMagia(dados.macro_texto ?? "", {
        cura: Boolean(dados.xmagias_cura), acelerada: curaAcelerada(dados), semDano: semDano(dados), gasto, extra, restante, versao,
        efeito: ref?.dano === dados.xmagias_dano ? ref?.efeito : "", detalhes: dados.xmagias_detalhes,
        dano: dados.xmagias_dano, dadosExtras: secao === "magias0" && gasto === 0 ? dadosDoNivelZero(maximo) : 0
      });
      return this.executarMacro(macro, this.linha(secao, id));
    }
    if (secao === "itens") {
      let atual = inteiro(dados.xitem_qtd);
      if (atual !== 0) atual--;
      await this.update({ [`${caminho}.xitem_qtd`]: atual });
      return this.executarMacro(macroDeItem(FICHA.calculados.xitem_macro_texto, atual), this.linha(secao, id));
    }
    return null;
  }
}
