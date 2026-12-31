import { ativaDaEssencia, AUTOFAGIA, CLASSE as USURPADOR, CONDICOES_DA_LENDARIA, contaDaAtivacao, contasDasEssencias, desalmadoAtivo, devorarAtivo, escolhasAoAtivar, escreverEssencias, essenciaNova, essenciasAtivas, estadoDasEssencias,
  habilidadeAtiva, LENDARIA, macroDoAtaque, mudarEssencia, mudarLinhas, nivelDeUsurpador, novaEssenciaAtiva, pvDaAutofagia, quantasDaLendaria, temTalentoDeUsurpador } from "../roll20/essencias.mjs";
import { AMBIENTES, CLASSE as GEOMANTE, contaDoGeomante, CUIDADO, ELEMENTOS, elementosPossiveis, ESFERA as ESFERA_DO_GEOMANTE, ESFERAS_DO_GEOMANTE, estadoDoGeomante, fimDoCombateGeomante, FORMA_PURA, generosidade,
  linhaDaEsferaDoGeomante, linhaDoServo, monstruosaAtiva, nivelDeGeomante, rodadaDoGeomante, SERVO, sincronizacaoDoGemeo, SURTO, temTalentoDeGeomante } from "../roll20/geomante.mjs";
import { cdSemItemDosNumeros, chatDaGeometria, depoisDaMagiaDoNumeromante, dividirTexto, ANGULO, ESFERA as ESFERA_DOS_NUMEROS, ESFERAS_DOS_NUMEROS, estadoDoNumeromante, fimDoCombateNumeromante,
  ITEM as ITEM_DOS_NUMEROS, linhaDaEsferaDosNumeros, linhaDoItemDosNumeros, magiasDoNumeromante, rodadaDoNumeromante, sonoComNiveis, temTalentoDeNumeromante } from "../roll20/numeromante.mjs";
import { FICHA } from "../roll20/campos.mjs";
import { executarMacro, macroDaOutraMao, macroDeArma, macroDeItem } from "../roll20/macro.mjs";
import { comNome, contaDaRolagem, htmlDaConta } from "../roll20/conta.mjs";
import { inteiro } from "../roll20/motor.mjs";
import { atualizacaoDeEquipar, sincronizacaoDasDescricoes } from "../roll20/inventario.mjs";
import { atualizacaoDePostura, ligarOpcao, recuperacao, RESERVAS, usoDaOpcao } from "../roll20/opcoes-de-classe.mjs";
import { CHAT_DO_TALENTO, CONDICOES_DO_IMPARAVEL, curaDaRodada, duracaoDaFuria, emFuria, estadoDaFuria, FURIA, furiaDe, gritoPreparado, incansavel, quantasDoImparavel, somarPvTemporarios, terminamComAFuria, transeDeBatalha } from "../roll20/barbaro.mjs";
import { curaTenaz, dadoHeroico, estadoDoGolpe, golpesPreparados, investidaDoTouro, maquinaDeGuerra, mantido, passoHeroico, regraDoGolpe, rolaAtaque, textoDoGolpe } from "../roll20/guerreiro.mjs";
import { ANCESTRAIS, bonusAncestral, chatDoOlhar, comLaminaCega, CONDICOES_DA_SOMBRA, DECISAO, emKiai, ENERGIA, INTIMIDAR, KIAI, macroDeSeisAtaques, OLHAR, quantasDoFluir, rachaPedra, repousoDaLamina, rodadaDoSamurai, sincronizacaoDasAncestrais, SOMBRA,
  tecnicaDa, tecnicasPorRodada, tecnicasPreparadas } from "../roll20/samurai.mjs";
import { alcancesDoSentir, anotarCombate, atributosFeridos, bonusDaManobra, CHI, combateDoMonge, CONDICOES_DA_TOLERANCIA, curaDaDor, defendendo, descontoDoSol, ehDesarmado, ehNatural, ensinamentoDa, ensinamentosPorRodada, ensinamentosPreparados, estadoPreparado,
  FORCA_INTERIOR, INTEGRIDADE, MEDITACAO, quantasDaTolerancia, rodadaDoMonge, SENTIR, sincronizacaoDoDesarmado, terminamComOCombate, vencidos } from "../roll20/monge.mjs";
import { dadoMarcado, dadosDoFurtivo, DADOS, depoisDeAtacar, doTalento, EFEITOS, escreverEstado, estadoDoLadino, FURTIVO, impedeFurtivo, IMPROVISADO, linhaDoFurtivo, rodadaDoLadino, SUBMUNDO, temEvasao, temIncapacitante,
  temTalentoDeLadino, usosDe } from "../roll20/ladino.mjs";
import { bonusDoAco, CHAVE as CHAVE_SONICA, cicloDoFrasco, CONSTRUTOS, diasDoItemMagico, estadoDoArtifice, FRASCO, IMPROVISO, linhaDoArtifice, maximoDeAfiar, temTalentoDeArtifice } from "../roll20/artifice.mjs";
import { aoCair, automatosDestruidos, estadoDoAutomato, instalar, linhaDoAutomato, MODIFICACOES, modoNoArtifice, rodadaDoAutomato, sairDoModo, usosDaModificacao } from "../roll20/automato.mjs";
import { pecaNoLugar } from "../roll20/armadura.mjs";
import { achadaNaForja, curasAte } from "../roll20/forja.mjs";
import { fichaDoCompanheiro, linhaDoCompanheiro, linhasDosCompanheiros, montariaDe, mudarCompanheiro } from "../roll20/companheiro.mjs";
import { aliadosAtivos, bonusParaAliados, CONDICOES_DO_CAVALEIRO, curaDoAliado, curaDoSangueAzul, EFEITOS_DO_ORGULHO, estadoDoCavaleiro, fimDoCombateCavaleiro, gastarDoLorde, limiteDeAliados, linhaDoOrgulho,
  nivelDeCavaleiro, ORGULHO, quantasDoCavaleiro, restamAoLorde, rodadaDoCavaleiro } from "../roll20/cavaleiro.mjs";
import { APOSTOLIZACAO, CANALIZAR, cdSemSimbolo, CEIA, COMEDIA, COMEDIAS, comediasDaFe, dadosDeCanalizar, depoisDaMagiaDoClerigo, estadoDoClerigo, FE, fimDoCombateClerigo,
  linhaDeCanalizar, luzETrevas, nivelDoAlvo, passoDaFe, rodadaDoClerigo, semLimiteDeUsos, temporariosDaPiedade, tendenciaDaFe, temTalentoDeClerigo } from "../roll20/clerigo.mjs";
import { alvosRoubados, AVISO_SEMANAL, cdSemItemDoTempo, comTempoFixo, contarMagia, ESFERA as ESFERA_DO_TEMPO, ESFERAS_DO_TEMPO, estadoDoCronomante, EXILIO, fimDoCombateCronomante, inversaoCura, INVERSAO, ITEM as ITEM_DO_TEMPO, linhaDaEsferaDoTempo, linhaDoItemDoTempo,
  MAIS_UMA_VEZ, magiasDoCronomante, PARADOXOS, PISCADELA, RENASCIMENTO, renascimento, rodadaDoCronomante, temTalentoDeCronomante, tempoFixo, VAGA_DO_COLAPSO } from "../roll20/cronomante.mjs";
import { CAMPOS_DO_NECROMANTE, cdSemItem, chatDaPeste, COLHEITA, criaturasDaPeste, ehFoice, ESFERA, ESFERAS, estadoDoNecromante, fimDoCombateNecromante, ITEM, linhaDaEsfera, linhaDoItem, magiasDaHorda, MINUTO as MINUTO_DO_NECROMANTE,
  PURGATORIO, rodadaDoNecromante, sincronizacaoDaFoice, temPeste, temTalentoDeNecromante, TUMULOS, VAGA_DA_HORDA, valorDosOssos } from "../roll20/necromante.mjs";
import { assumirFormas, comLobo, curasDaFera, danoDoTouro, mudarInstintos, nadaMudou, problemasDosInstintos, proibidosPelaMente, rodadaDaForma, temAcertoCritico, temRodadaDaForma, trocaCarnivora, valorDaFrenetica } from "../roll20/metamorfo.mjs";
import { CAMPOS_DO_DRUIDA, chatDaCura, curaDaRegeneracao, curaDoFeerico, curaNaHora, ehForma, emForma, escolhasDasFormas, ESPIRITO, estadoDoDruida, formaAtiva, formaDeMetamorfo, formaExigida, FORMAS, formasMarcadas, formasPermanentes, linhaDaForma, nivelDaForma,
  quantasDaRecomposicao, semLimiteDeFormas, semMagiaNaForma, sincronizacaoDasFormas, temTalentoDeDruida, valorDaRegeneracao, voltarAoNormal } from "../roll20/druida.mjs";
import { podeUsarNaForma } from "../roll20/ataques-por-turno.mjs";
import { alvoDoRanger, CONDICOES_DO_RANGER, curaDaProvisao, depoisDoAtaqueRanger, estadoDoRanger, fimDoCombateRanger, gastarHoje, impedeEscola, linhaDasPresas, MINUTO, presasDo, PRESAS, quantasDoRanger, QUANTAS_PRESAS, restamHoje, RISCAR,
  rodadaDoRanger, temTalentoDeRanger, TIPOS_DE_CRIATURA, TROFEU } from "../roll20/ranger.mjs";
import { acaoDoTruque, armasDeShuriken, CONDICOES_DO_MANTO, DEMONIO, depoisDoAtaqueNinja, depoisDoTruque, estadoDoNinja, fimDoCombateNinja, GOLPE_NINJA, impedeTruque, linhaDosTruques, nivelDeNinja, quantasDoManto,
  rodadaDoNinja, troncosPorCombate, TRUQUES, TRUQUES_NINJA } from "../roll20/ninja.mjs";
import { chaveDaMusica, contaDaMusica, espiritoDoBardo, estadoDoBardo, LISTA as MUSICAS_DE_BARDO, linhaDaMusica, MUSICA, musicasAtivas, musicasConhecidas, nivelDeBardo, novaMusicaAtiva, passosDoFreestyle, temTalentoDeBardo, totalDeAtuacao } from "../roll20/bardo.mjs";
import { alvoDoGolpe, caminhoDoPaladino, cdDoDesespero, condicoesDaImposicao, DEPOIS_DA_CURA, depoisDoGolpe, estadoDoPaladino, formulaDeImpor, GOLPE, IMPOR, linhaDeImpor, linhaDoGolpe, MINUTO as MINUTO_DO_PALADINO, nivelDePaladino, pvDaBencao, rodadaDoPaladino, SO_SE_JA_ESTIVER,
  temTalentoDePaladino, tipoDoDano, usosDaIntervencao } from "../roll20/paladino.mjs";
import { ARMA_SAGRADA, armaduraSagradaEmUso, armasSagradas, aspectoDaGuerra, CANALIZAR_DESTRUICAO, CONSAGRACAO, consagrado, curaDaBarricada, dadosDeCanalizarDestruicao, DO_INQUISIDOR, duracaoDaConsagracao, estadoDoCruzado, GLORIA, limiteDoInquisidor,
  linhaDoCruzado, marcarSagrada, nivelDeCruzado, rodadaDoCruzado, santificacao, SOBRA_DO_VEREDITO, tabelaDaArmadura, temTalentoDeCruzado, textoDaConsagracao } from "../roll20/cruzado.mjs";
import { impedidaPelaArmadura } from "../roll20/armadura.mjs";
import { CONDICOES } from "../roll20/condicoes.mjs";
import { jaContado } from "../roll20/turnos.mjs";
import { slug } from "../roll20/texto.mjs";
import { NIVEL_MAXIMO, podeEntrarNaClasse } from "../roll20/prestigio.mjs";
import { linhaDeTalento, montarProgressao, regraDaLinha, sincronizacaoDeHabilidades, talentoPorId, vagaParaTalento } from "../roll20/progressao.mjs";
import { conferenciaDaFicha, contextoDaFicha, conferirPrerequisitos } from "../roll20/prerequisitos.mjs";
import { carregarCatalogo, carregarIndiceDeMagias, carregarTextosDeMagias, carregarIndiceDeRacas } from "../roll20/catalogo.mjs";
import { atualizacaoDeRaca } from "../roll20/racas.mjs";
import { sincronizacaoDaRaca } from "../roll20/tracos-raciais.mjs";
import { reinoDe } from "../roll20/reinos.mjs";
import { atualizacaoDeMagias, conteudoDoLancamento, noCompendio, curaAcelerada, custoDoLancamento, macroDeMagia, magiaDoIndice, maiorNivelDeMagia, dadosDoNivelZero, somarDadosDeDano, reservaDaMagia, semDano, temTextoAntigo,
  versoesDaMagia } from "../roll20/magias.mjs";
import { linhaForjada } from "../roll20/forja.mjs";
import { ajustesNoItem, atualizacaoDeRecarga, cdDoItem, fontesDeRecarga, gastoDoItem, magiasDoItem, pmDoItem, poderDaLinha, temAtivacaoMatematica, tipoDeCarga } from "../roll20/itens-de-poder.mjs";
import { FichaRoll20 } from "../roll20/motor.mjs";
import { itensDoInventario, sincronizacaoDasPecas, sincronizacaoDeVagas } from "../roll20/itens-magicos.mjs";
import { acuidadeDaArma, atualizacaoDeEscolha, atualizacaoDeTexto, bonusDeArma, sincronizacaoDeModificadores, temArmaParaOGolpe } from "../roll20/bonus-talentos.mjs";
import { NOMES as NOMES_DAS_PERICIAS, sincronizacaoDePericias } from "../roll20/pericias.mjs";
import { ajustesDaMagia, ajustesDaVarinha, contaDoLancamento, custoEmPm, conteudoDosAjustes, lerLancamento, macroAjustada, temOpcoes } from "../roll20/ajustes-de-magia.mjs";
import { emColunas, macroCurta, macroPadrao, textoDaMagia, textoRecolhido } from "../roll20/chat-da-magia.mjs";
import { ajusteDePmAtual, atributoDoConjurador, camposDoLugar, cdDaMagia, magiasConhecidas, modsPermanentes, sincronizacaoDePm, USOS_DO_DEVOTO } from "../roll20/conjuracao.mjs";
import { linhaDeItem } from "../roll20/do-item.mjs";
import { descansoLongo, descansoRapido } from "../roll20/descanso.mjs";
import { depoisDoDescanso, encaixar, novaMagiaAtiva, oQueFoiLancado, passarRodadaDasMagias, quebrarConcentracao } from "../roll20/magias-ativas.mjs";
import { comecaEmMim, curaDasMagias, efeitoDaMagia, emMimComAlvos, magiasAtivasDe, podeIrParaOutros } from "../roll20/bonus-de-magias.mjs";
import { acertarRecebidas } from "../roll20/magias-recebidas.mjs";

/** Rola uma fórmula com os dados do Foundry (para o interpretador de macros). */
async function rolarNoFoundry(formula) {
  const roll = await new Roll(formula).evaluate();
  const naturais = roll.dice.flatMap((d) => d.results.filter((r) => r.active !== false).map((r) => r.result));
  const dados = roll.dice.map((d) => ({ faces: d.faces, total: d.total, resultados: d.results.filter((r) => r.active !== false).map((r) => r.result) }));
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
      if (!isDelta) return this.update({ "system.pv": value });
      // PV temporários "são os primeiros a serem perdidos"; a cura não passa do máximo
      const temp = Math.max(0, inteiro(this.system._source.pv_temp)), absorve = Math.min(temp, Math.max(0, -value));
      return this.update({ "system.pv": value > 0 ? Math.max(atual, Math.min(this.system.ficha.numero("pv_max"), atual + value)) : atual + value + absorve, ...(absorve ? { "system.pv_temp": temp - absorve } : {}) });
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
        { racas, mods: Object.fromEntries(["con", "car", "sab", "int"].map((h) => [h, this.system.ficha?.modPermanente(h) ?? 0])) });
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
      // Forma Selvagem: "você reverte à forma normal se ficar inconsciente ou morrer"
      const caiu = emForma(fonte) && ["inconsciente", "dead"].some((c) => this.condicoesAtivas().has(c));
      if (caiu) {
        const [idForma, linhaForma] = linhaDaForma(fonte);
        linhaForma.xtal_estado = update[`system.rep_talento.${idForma}.xtal_estado`] = escreverEstado(voltarAoNormal(fonte));
      }
      // O autômato ocupa o lugar da armadura ou do escudo: equipar outra peça encerra o modo
      const emModo = modoNoArtifice(fonte)?.modo;
      if (emModo && pecaNoLugar(fonte, emModo)) {
        const [idAutomato, linhaAutomato] = linhaDoAutomato(fonte);
        linhaAutomato.xtal_estado = update[`system.rep_talento.${idAutomato}.xtal_estado`] = JSON.stringify(sairDoModo(estadoDoAutomato(fonte)));
        ui.notifications.info(`${MODIFICACOES[emModo].nome} encerrado: ${pecaNoLugar(fonte, emModo)} ocupa o mesmo lugar.`);
      }
      Object.assign(update, sincronizacaoDasFormas(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      // A 1.3 usa só o reino: "Khalmyr" vira "Justiça"
      const reino = reinoDe(fonte.divindade);
      if (reino && reino !== fonte.divindade) update["system.divindade"] = reino;
      Object.assign(update, sincronizacaoDeVagas(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, sincronizacaoDasPecas(fonte, { novoId: () => foundry.utils.randomID() }));
      Object.assign(update, sincronizacaoDaRaca(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, sincronizacaoDasAncestrais(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, sincronizacaoDaFoice(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, sincronizacaoDoGemeo(fonte, { novoId: () => foundry.utils.randomID(), apagar }));
      Object.assign(update, await this.#magiasDaHorda(fonte));
      Object.assign(update, sincronizacaoDoDesarmado(fonte, { novoId: () => foundry.utils.randomID(), apagar }, { for: this.system.ficha?.numero("for_mod") ?? 0, des: this.system.ficha?.numero("des_mod") ?? 0 }));
      Object.assign(update, sincronizacaoDeModificadores(fonte, { novoId: () => foundry.utils.randomID(), apagar },
        this.condicoesAtivas(), { classes: catalogo?.classes ?? [], talentos: catalogo?.talentos ?? [], opcoes: catalogo?.opcoes ?? {}, pvMax: this.system.ficha?.numero("pv_max") ?? 0 }));
      if (Object.keys(update).length) await this.update(update, { tormenta13Sincronizacao: true });
      if (caiu) await this.#cortarPv();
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
      const c = regraDaLinha(catalogo, t, fonte);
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

  /** Caixa "Em uso": postura (uma por vez), Bloqueio de Escudo ou Morrer pela Lâmina (ligar estes dois é usar: gasta). */
  async usarPostura(id, ativar) {
    const linha = this.system._source.rep_talento?.[id];
    if (/^guerreiro:posturas:/.test(linha?.xtal_opcao ?? "")) return this.update(atualizacaoDePostura(this.system._source, id, ativar));
    if (!ativar) return this.update(ligarOpcao(this.system._source, id, false));
    await this.usarLinha("talento", id);
    if (!this.system._source.rep_talento?.[id]?.xtal_ativa) this.sheet?.render(); // sem energia ou uso: a caixa volta
    return null;
  }

  /** Botões da reserva (recuperar energia, numa ação completa) e dos quadros do Guerreiro e do Bárbaro. */
  mexerReserva(id, acao) {
    const linha = this.system._source.rep_talento?.[id];
    if (linha?.xtal_concedido === SERVO && String(acao).startsWith("servo:")) return this.#mexerNoServo(String(acao).slice(6));
    if (String(acao).startsWith("comp-")) return this.#rolarCompanheiro(id, acao);
    if (linha?.xtal_concedido === FURIA) return acao === "rodada" ? this.#rodadaDeFuria() : acao === "encerrar" ? this.#sairDaFuria() : acao === "critico" ? this.#maoDosTitas() : null;
    if (linha?.xtal_concedido === ENERGIA && acao === "rodada") return this.#passarRodadaDoSamurai();
    if (this.#ehDoMonge(linha) && acao && acao !== "recuperar") return this.#mexerNoMonge(id, linha, acao);
    if (this.#ehDoSamurai(linha) && acao) return this.#mexerNoSamurai(id, linha, acao);
    if (linha?.xtal_concedido === FURTIVO && acao) return this.#mexerNoLadino(acao);
    if (linha?.xtal_concedido === TRUQUES_NINJA && acao) return this.#mexerNoNinja(acao);
    if (linha?.xtal_concedido === PRESAS && acao) return this.#mexerNoRanger(acao);
    if (linha?.xtal_concedido === ORGULHO && acao) return this.#mexerNoCavaleiro(acao);
    if (linha?.xtal_concedido === MUSICA && String(acao).startsWith("mus:")) return this.#mexerNoBardo(String(acao).slice(4));
    if (linha?.xtal_concedido === CHAVE_SONICA && acao) return this.#mexerNoArtifice(acao);
    if (linha?.xtal_concedido === ARMA_SAGRADA && acao) return this.#mexerNoCruzado(acao);
    if (linha?.xtal_concedido === GOLPE && acao) return this.#mexerNoPaladino(acao);
    if (linha?.xtal_concedido === CANALIZAR && acao) return this.#mexerNoClerigo(acao);
    if (ehForma(linha?.xtal_concedido) && acao) return this.#mexerNoDruida(acao);
    if (linha?.xtal_concedido === ITEM_DOS_NUMEROS && acao) return this.#mexerNoNumeromante(acao);
    if (linha?.xtal_concedido === ITEM_DO_TEMPO && acao) return this.#mexerNoCronomante(acao);
    if (linha?.xtal_concedido === ITEM && acao) return this.#mexerNoNecromante(acao);
    const grito = gritoPreparado(this.system._source);
    if (acao === "cancelar" && grito?.id === id) {
      const furia = furiaDe(this.system._source);
      return this.update({ [`system.rep_talento.${id}.xtal_estado`]: "", ...this.#devolverUsoNaRodada("grito"), ...(furia ? { [`system.rep_talento.${furia.id}.xtal_estado`]: estadoDaFuria(furia.rodadas + grito.paga, furia.livre) } : {}) });
    }
    // Transe de Batalha: atacou o alvo, atacou outra criatura, recomeçar
    if (["alvo", "outra"].includes(acao)) return this.update({ [`system.rep_talento.${id}.xtal_estado`]: acao === "outra" ? "outra" : String(Math.min(4, inteiro(linha.xtal_estado) + 1)) });
    // Quadro da aba Ataques (guerreiro.mjs)
    if (acao === "cancelar") {
      const golpe = [...golpesPreparados(this.system._source), investidaDoTouro(this.system._source)].find((g) => g?.id === id), energia = usoDaOpcao(this.system._source, id)?.reserva;
      return !golpe ? null : this.update({ [`system.rep_talento.${id}.xtal_estado`]: "", ...(linha.xtal_ativa ? { [`system.rep_talento.${id}.xtal_ativa`]: false } : this.#devolverUsoNaRodada(id)), ...(energia ? { [`system.rep_talento.${energia.id}.usos_atual`]: energia.atual + golpe.paga } : {}) });
    }
    if (acao === "encerrar") return this.update({ ...ligarOpcao(this.system._source, id, false), [`system.rep_talento.${id}.xtal_estado`]: "" });
    if (acao === "investir") {
      const { marcada, paga } = investidaDoTouro(this.system._source) ?? {};
      return this.update({ [`system.rep_talento.${id}.xtal_estado`]: marcada ? "" : estadoDoGolpe(1, paga ?? 0) });
    }
    if (acao === "trocar" || acao === "zerar") return this.update({ [`system.rep_talento.${id}.xtal_estado`]: acao === "zerar" ? "" : String(inteiro(linha.xtal_estado) + 1) });
    const maximo = this.system.ficha.numero("max_usos", this.linha("talento", id));
    const atual = inteiro(linha.usos_atual);
    const novo = Math.max(atual, Math.min(maximo, atual + recuperacao(this.system._source, linha.xtal_concedido)));
    return novo === atual ? null : this.update({ [`system.rep_talento.${id}.usos_atual`]: novo });
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Fúria (module/roll20/barbaro.mjs)                                                           */
  /* ------------------------------------------------------------------------------------------ */

  /** Entra em fúria. livre: a rodada de Mão dos Titãs, que não gasta uso, dura 1 e não cansa. */
  async #entrarEmFuria({ livre = false } = {}) {
    const fonte = this.system._source, furia = furiaDe(fonte), dados = fonte.rep_talento[furia.id], combate = this.#rodadaDeCombate().split(":")[0];
    if (!livre) {
      if (furia.porDia && furia.usos <= 0) {
        ui.notifications.warn(`${dados.nome}: os usos de hoje acabaram. Voltam no descanso longo.`);
        return null;
      }
      if (combate && !incansavel(fonte) && this.flags?.tormenta13?.furiaDoCombate === combate) {
        ui.notifications.warn(`${dados.nome}: só uma vez por encontro até o 17º nível.`);
        return null;
      }
    }
    const usos = furia.porDia && !livre ? furia.usos - 1 : null;
    await this.update({ ...ligarOpcao(fonte, furia.id, true), [`system.rep_talento.${furia.id}.xtal_estado`]: estadoDaFuria(1, livre),
      ...(usos === null ? {} : { [`system.rep_talento.${furia.id}.usos_atual`]: usos }), ...(livre ? {} : { "flags.tormenta13.furiaDoCombate": combate }) });
    // A duração usa a Constituição já aumentada: só depois de ligar os bônus
    const rodadas = livre ? 1 : duracaoDaFuria(this.system._source, this.system.ficha.numero("con_mod"));
    if (!livre) await this.update({ [`system.rep_talento.${furia.id}.xtal_estado`]: estadoDaFuria(rodadas) });
    return this.executarMacro(`&{template:default} {{name=${livre ? "Mão dos Titãs: fúria" : "Entra em fúria!"}}} {{Duração=${rodadas} rodada${rodadas === 1 ? "" : "s"}}}${usos === null ? "" : ` {{Usos hoje=${usos === 1 ? "resta" : "restam"} ${usos}}}`} {{Sem magias, Furtividade nem outra ação que exija paciência ou concentração}}`, this.linha("talento", furia.id));
  }

  /** Começo do turno: cura (Regeneração Raivosa, Cicatrizar) e uma rodada a menos; sem rodadas, a fúria termina. */
  async #rodadaDeFuria() {
    const fonte = this.system._source, furia = furiaDe(fonte);
    if (!furia?.ativa) return null;
    const cura = curaDaRodada(fonte), resta = furia.rodadas - 1, partes = [];
    const pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + cura.total));
    if (cura.total) partes.push(`{{Cura acelerada=${cura.partes.map(([n, v]) => `${n} ${v}`).join(" + ")} (PV ${pv} → ${novo})}}`);
    await this.update({ "system.pv": novo, [`system.rep_talento.${furia.id}.xtal_estado`]: estadoDaFuria(resta, furia.livre) });
    if (resta <= 0) return this.#sairDaFuria(partes.join(" "));
    return this.executarMacro(`&{template:default} {{name=Fúria}} ${partes.join(" ")} {{Duração=${resta === 1 ? "resta 1 rodada" : `restam ${resta} rodadas`}}}`, this.linha("talento", furia.id));
  }

  /** Termina a fúria: desliga os bônus e os gritos e, até o 16º nível, deixa fatigado. */
  async #sairDaFuria(antes = "") {
    const fonte = this.system._source, furia = furiaDe(fonte);
    if (!furia?.ativa) return null;
    const { ids, pvTemp } = terminamComAFuria(fonte), update = { ...ligarOpcao(fonte, furia.id, false), [`system.rep_talento.${furia.id}.xtal_estado`]: "" };
    for (const id of ids) Object.assign(update, ligarOpcao(fonte, id, false), { [`system.rep_talento.${id}.xtal_estado`]: "" });
    if (pvTemp) update["system.pv_temp"] = Math.max(0, inteiro(fonte.pv_temp) - pvTemp);
    await this.update(update);
    await this.#cortarPv();
    const cansa = !furia.livre && !incansavel(fonte);
    if (cansa) await this.toggleStatusEffect?.("fatigado", { active: true });
    return this.executarMacro(`&{template:default} {{name=A fúria terminou}} ${antes} {{${cansa ? "Fatigado por um minuto (a condição já está no personagem; tire depois)" : "Sem fadiga"}}}`, this.linha("talento", furia.id));
  }

  /** Sem a Constituição a mais (fúria, Explosão de Chi) o máximo cai: PV e PV temporários vão junto. */
  async #cortarPv() {
    const maximo = this.system.ficha.numero("pv_max"), metade = Math.floor(maximo / 2), pv = inteiro(this.system._source.pv), corte = {};
    if (pv > maximo) corte["system.pv"] = maximo;
    if (inteiro(this.system._source.pv_temp) > metade) corte["system.pv_temp"] = metade;
    if (Object.keys(corte).length) await this.update(corte);
  }

  /** Mão dos Titãs, acerto crítico com duas mãos: mais uma rodada de fúria, ou uma fúria de uma rodada. */
  #maoDosTitas() {
    const furia = furiaDe(this.system._source);
    return furia.ativa ? this.update({ [`system.rep_talento.${furia.id}.xtal_estado`]: estadoDaFuria(furia.rodadas + 1, furia.livre) }) : this.#entrarEmFuria({ livre: true });
  }

  /** Grito de poder: só em fúria, um por rodada (menos Desdém e Vingança, que são reações), pago com rodadas da fúria. */
  async #usarGrito(id, dados, uso) {
    const fonte = this.system._source, furia = furiaDe(fonte), { grito, custo } = uso, caminho = `system.rep_talento.${id}`;
    const recusar = (motivo) => { ui.notifications.warn(`${dados.nome}: ${motivo}`); return null; };
    if (!furia?.ativa) return recusar("só dá para usar em fúria.");
    if ((grito.liga && dados.xtal_ativa) || (grito.prepara && dados.xtal_estado)) return recusar("já está valendo.");
    const naRodada = grito.reacao ? {} : this.#usoNaRodada("grito");
    if (naRodada.jaUsou) return recusar("você já usou um grito nesta rodada.");
    if (custo > furia.rodadas) return recusar(`custa ${custo} rodada(s) e a fúria só tem ${furia.rodadas}.`);
    // Com que arma, antes de gastar; a marcada como secundária não pergunta
    let arma = null;
    if (grito.arma) {
      const marcada = grito.arma === "secundaria" ? Object.entries(this.system.rep_arma ?? {}).find(([, a]) => a.xarma_secundaria) : null;
      arma = marcada ? { id: marcada[0], dados: marcada[1] } : await this.#armaDaReacao(dados.nome);
      if (arma === false) return null;
      if (!arma) return recusar("não há arma corpo a corpo na aba Ataques.");
    }
    const partes = [], update = { [`system.rep_talento.${furia.id}.xtal_estado`]: estadoDaFuria(furia.rodadas - custo, furia.livre), ...naRodada.marca };
    if (grito.liga) Object.assign(update, ligarOpcao(fonte, id, true));
    if (grito.prepara) { update[`${caminho}.xtal_estado`] = estadoDoGolpe(1, custo); partes.push("{{Preparado=vale no próximo ataque}}"); }
    if (grito.pvTemp) {
      const tinha = inteiro(fonte.pv_temp), dela = inteiro(dados.xtal_estado), novo = somarPvTemporarios(tinha, grito.pvTemp(this.system.ficha.numero("con_mod")), this.system.ficha.numero("pv_max"));
      update["system.pv_temp"] = novo; update[`${caminho}.xtal_estado`] = String(dela + novo - tinha);
      partes.push(`{{PV temporários=+${novo - tinha}, até a fúria terminar (total ${novo}, no máximo metade dos PV)}}`);
    }
    if (grito.critico && this._ultimoGolpe?.critico) partes.push(`{{Dano a mais=${this._ultimoGolpe.dano} (${this._ultimoGolpe.arma}, uma vez a mais o dano do golpe)}}`);
    const resta = furia.rodadas - custo;
    await this.update(update);
    const texto = (mais, linha) => this.executarMacro(`&{template:default} {{name=${dados.nome}}} {{Rodadas de fúria=${custo ? `gastou ${custo}, ` : ""}${resta === 1 ? "resta" : "restam"} ${resta}}} ${partes.join(" ")} ${grito.chat ?? ""} ${mais}`, linha);
    if (grito.arma === "secundaria") {
      const dano = "{{Dano adicional=[[@{xarma_dano} + @{meio_nivel} + @{xarma_habilidade}]] (@{xarma_nome})}}";
      return texto(macroDeArma(dano, arma.dados.xarma_tipo, this.#ajusteDaArma(arma.dados, { semGolpe: true })), this.linha("arma", arma.id));
    }
    const mensagem = await texto("{{@{descricao}}}", this.linha("talento", id));
    return grito.arma === "ataca" ? this.usarLinha("arma", arma.id) : mensagem;
  }

  /** Imparável, Fluir as Emoções e Alta Tolerância (que não pedem fúria): livra das condições escolhidas; null = não usou. */
  async #imparavel(nome, { quantas = quantasDoImparavel(this.system._source), foraDaFuria = false, lista = CONDICOES_DO_IMPARAVEL } = {}) {
    const ativas = [...this.condicoesAtivas()].filter((c) => lista.includes(c));
    if (!foraDaFuria && !emFuria(this.system._source)) { ui.notifications.warn(`${nome}: só dá para usar em fúria.`); return null; }
    if (!ativas.length) { ui.notifications.warn(`${nome}: o personagem não tem nenhuma condição da lista.`); return null; }
    let tirar = ativas;
    if (ativas.length > quantas) {
      try {
        tirar = await foundry.applications.api.DialogV2.prompt({ window: { title: nome },
          content: `<p>Escolha ${quantas === 1 ? "uma" : `até ${quantas}`}:</p>${ativas.map((c, n) => `<label><input type="checkbox" name="c_${c}"${n < quantas ? " checked" : ""}> ${escapar(CONDICOES[c].nome)}</label>`).join("<br>")}`,
          ok: { label: "Livrar-se", callback: (_evento, botao) => ativas.filter((c) => botao.form.elements[`c_${c}`]?.checked) }, rejectClose: true });
      } catch {
        return null;
      }
      if (!tirar.length || tirar.length > quantas) { ui.notifications.warn(`${nome}: escolha ${quantas === 1 ? "uma condição" : `até ${quantas} condições`}.`); return null; }
    }
    for (const c of tirar) await this.toggleStatusEffect(c, { active: false });
    return `{{Livre de=${tirar.map((c) => CONDICOES[c].nome).join(", ")}}}`;
  }

  /** Usa um golpe, grito, técnica, música ou orgulho: desconta o custo da reserva e manda o texto ao chat. */
  async #usarOpcao(id, dados) {
    if (String(dados.xtal_opcao).startsWith(MUSICAS_DE_BARDO) && linhaDaMusica(this.system._source)) return this.usarMusicas([chaveDaMusica(dados.xtal_opcao)]);
    const catalogo = await carregarCatalogo().catch(() => null);
    const uso = usoDaOpcao(this.system._source, id, catalogo);
    if (uso.grito) return this.#usarGrito(id, dados, uso);
    if (uso.tecnica) return this.#usarTecnica(id, dados, uso);
    if (uso.ensinamento) return this.#usarEnsinamento(id);
    if (uso.tenaz) return this.#rodadaTenaz(id, dados, uso);
    if (uso.heroica) return this.#rolarBaseHeroica(id, dados);
    if (String(dados.xtal_opcao).startsWith(EFEITOS_DO_ORGULHO)) return this.#usarOrgulho(id, dados, uso);
    // Quantos golpes diferentes a energia pagar, desde que a arma sirva; cada golpe, uma vez por turno
    const naRodada = this.#usoNaRodada(id);
    const motivo = !uso.prepara ? "" : dados.xtal_estado ? "já está preparado." : naRodada.jaUsou ? "você já usou este golpe nesta rodada."
      : temArmaParaOGolpe(this.system._source, dados.xtal_opcao) ? "" : `pede ${regraDoGolpe(dados.xtal_opcao).com}, e nenhuma arma da aba Ataques serve.`;
    if (motivo) {
      ui.notifications.warn(`${dados.nome}: ${motivo}`);
      return null;
    }
    if (uso.investida && dados.xtal_ativa) {
      ui.notifications.warn(`${dados.nome} já está em uso.`);
      return null;
    }
    // Aparar e Ripostar: com que arma (antes de gastar)
    const arma = rolaAtaque(dados.xtal_opcao) ? await this.#armaDaReacao(dados.nome) : null;
    if (arma === false) return null;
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
      await this.update({ [`system.rep_talento.${uso.reserva.id}.usos_atual`]: restante,
        // O desconto de Morrer pela Lâmina não diminui o efeito de Tudo ou Nada
        ...(uso.prepara ? { [`system.rep_talento.${id}.xtal_estado`]: estadoDoGolpe(custo + uso.custoBase - uso.custo, custo), ...naRodada.marca } : {}),
        ...(uso.investida ? { [`system.rep_talento.${id}.xtal_ativa`]: true, [`system.rep_talento.${id}.xtal_estado`]: estadoDoGolpe(1, custo), "flags.tormenta13.investida": "" } : {}),
        ...(uso.mantem ? ligarOpcao(this.system._source, id, true) : {}) });
      partes.push(`{{${uso.reserva.nome}=gastou ${custo}, ${restante === 1 ? "resta" : "restam"} ${restante}}}`);
    }
    if (uso.prepara) partes.push("{{Preparado=vale no próximo ataque}}");
    if (arma) return this.#jogadaDaReacao(arma, partes, dados);
    return this.executarMacro(`&{template:default} ${partes.join(" ")} {{@{descricao}}}`, this.linha("talento", id));
  }

  /** Só a jogada de ataque, com o texto da habilidade (Aparar, Ripostar, Respingos no Lago). */
  #jogadaDaReacao(arma, partes, dados) {
    const ataque = "{{Jogada de ataque=[[1d20cs>@{xarma_critico} + @{xarma_tipo} + @{xarma_ataque}]] (@{xarma_nome})}}";
    return this.executarMacro(`&{template:default} ${partes.join(" ")} ${macroDeArma(ataque, arma.dados.xarma_tipo, this.#ajusteDaArma(arma.dados, { semGolpe: true }))} {{${String(dados.descricao ?? "").replace(/[{}]/g, "")}}}`,
      this.linha("arma", arma.id));
  }

  /**
   * Ataque com uma arma: gasta munição e o que estava preparado e rola a macro da linha.
   * ninja: ataque da Rajada ou de reação (ninja.mjs, efeitosDoNinja). texto: linhas a mais no chat; sempreCritico: Ataque do Vácuo; vezes: o dano final multiplicado depois do crítico (Andorinha Reversa).
   */
  async #atacar(id, { texto = "", sempreCritico = false, vezes = 1, ninja = {}, canaliza = null } = {}) {
    if (this.#foiAbsorvida(this.system.rep_arma[id])) return null;
    await this.#acertarMonge();
    const dados = this.system.rep_arma[id], caminho = `system.rep_arma.${id}`, atual = inteiro(dados.xarma_municao);
    if (atual !== 0 && dados.xarma_tipo === "@{ataque_dis}") await this.update({ [`${caminho}.xarma_municao`]: String(atual - 1) });
    const ajuste = this.#ajusteDaArma(dados, { ninja });
    // Decreto Sagrado: quem usou o botão já escolheu em quantos ataques canalizar
    if (canaliza !== null) ajuste.canaliza = canaliza && ajuste.sagrada ? dadosDeCanalizarDestruicao(this.system._source) : "";
    ajuste.sempreCritico = sempreCritico || Boolean(ajuste.ninja.fraqueza || ajuste.ranger.gato);
    // O dano três vezes precisa da macro da ficha: nela a sexta rolagem é o golpe e a sétima, o Extra
    const base = ajuste.ninja.toque ? this.#toqueDaMorte() : vezes > 1 ? FICHA.repetiveis.arma.salvos.macro_texto.inicial : dados.macro_texto ?? "";
    const final = vezes > 1 ? `{{Dano final: ${vezes} vezes=[[${vezes} * ($[[5]] + $[[6]])]]}}` : "";
    const macro = macroDeArma(base, dados.xarma_tipo, ajuste) + final + ajuste.golpes.map((g) => textoDoGolpe(g, dados)).join("") + ajuste.texto + texto;
    // Os golpes preparados que servem para esta arma valem neste ataque; os outros continuam esperando
    const usados = [...ajuste.golpes, ajuste.grito].filter(Boolean).map((g) => [`system.rep_talento.${g.id}.xtal_estado`, ""]);
    // As que duram depois de acertar já entram em uso; se errou, o jogador encerra
    for (const t of ajuste.tecnicas) usados.push(...(t.acertar ? Object.entries({ ...ligarOpcao(this.system._source, t.id, true), [`system.rep_talento.${t.id}.xtal_estado`]: String(t.acertar) }) : [[`system.rep_talento.${t.id}.xtal_estado`, ""]]));
    // Ensinamentos que valem "se causar dano" continuam na rodada, com o efeito num botão; o desconto do Sol já entra; os outros se gastam aqui
    for (const p of ajuste.ensinamentos) {
      const fica = p.regra.causou && p.regra.causou !== "desconto";
      usados.push([`system.rep_talento.${p.id}.xtal_estado`, fica ? estadoPreparado({ ...p, fase: "?" }) : ""]);
      if (p.regra.causou === "desconto") usados.push([`system.rep_talento.${p.id}.xtal_ativa`, true]);
    }
    // Ataque Furtivo: o improvisado gasta o uso do dia ao atacar
    const furtivo = linhaDoFurtivo(this.system._source);
    if (furtivo) {
      const novo = escreverEstado(depoisDeAtacar(this.system._source)), improvisado = ajuste.furtivo?.tipo === "i" ? usosDe(this.system._source, IMPROVISADO) : null;
      if (novo !== escreverEstado(estadoDoLadino(this.system._source))) usados.push([`system.rep_talento.${furtivo[0]}.xtal_estado`, novo]);
      if (improvisado) usados.push([`system.rep_talento.${improvisado.id}.usos_atual`, Math.max(0, improvisado.atual - 1)]);
    }
    // Ninja: sai o que valeu neste ataque
    if (Object.keys(ajuste.ninja).length) usados.push([`system.rep_talento.${linhaDosTruques(this.system._source)[0]}.xtal_estado`, escreverEstado(depoisDoAtaqueNinja(this.system._source, ajuste.ninja))]);
    // Ranger: a Mordida do Mangusto começa
    if (Object.keys(ajuste.ranger).length) usados.push([`system.rep_talento.${linhaDasPresas(this.system._source)[0]}.xtal_estado`, escreverEstado(depoisDoAtaqueRanger(this.system._source, ajuste.ranger))]);
    // Golpe Divino: vale para um ataque, e o uso já foi gasto ao anunciar
    if (ajuste.golpeDivino) usados.push([`system.rep_talento.${linhaDoGolpe(this.system._source)[0]}.xtal_estado`, escreverEstado(depoisDoGolpe(this.system._source))]);
    // Canalizar Destruição se gasta nesta rolagem; Força na Adversidade também
    if (ajuste.canaliza || ajuste.adversidade) {
      const { can, adv, ...resto } = estadoDoCruzado(this.system._source), canal = usosDe(this.system._source, CANALIZAR_DESTRUICAO);
      usados.push([`system.rep_talento.${linhaDoCruzado(this.system._source)[0]}.xtal_estado`, escreverEstado({ ...resto, ...(ajuste.canaliza ? { ja: true } : { can }), ...(ajuste.adversidade ? {} : { adv }) })]);
      if (ajuste.canaliza) usados.push([`system.rep_talento.${canal.id}.usos_atual`, Math.max(0, canal.atual - 1)]);
    }
    // Ao Alcance da Voz: valeu neste ataque
    if (ajuste.voz) usados.push([`system.rep_talento.${linhaDaMusica(this.system._source)[0]}.xtal_estado`, escreverEstado({ ...estadoDoBardo(this.system._source), voz: false })]);
    if (usados.length) await this.update(Object.fromEntries(usados));
    const mensagem = await this.executarMacro(macro + (ajuste.golpeDivino ? this.#textoDoGolpeDivino(ajuste.golpeDivino) : "") + (ajuste.sagrada ? "{{Arma Sagrada=o dano da arma é sagrado}}" : "") + (ajuste.canaliza ? `{{Canalizar Destruição=[[${ajuste.canaliza}]] de dano sagrado, não multiplica no crítico}}` : ""), this.linha("arma", id));
    // Força da Convicção: o que o Canalizar rolou também cura
    if (mensagem && ajuste.canaliza && temTalentoDeCruzado(this.system._source, "forca-da-conviccao")) await this.#curarCruzado("Força da Convicção", this._rolagens.at(-1)?.total ?? 0);
    if (mensagem) this.#lembrarTeste(`Ataque com ${dados.xarma_nome || "a arma"}`, { golpe: this._ultimoGolpe?.dano ?? 0, mult: ajuste.multiplicador + (ajuste.mult ?? 0) });
    if (mensagem) await this.#anotarDano(this._ultimoGolpe?.causado, ehFoice(dados));
    // Transe de Batalha: cada ataque corpo a corpo soma +1 para os seguintes
    const transe = transeDeBatalha(this.system._source);
    if (transe && !transe.errou && transe.bonus < 4 && dados.xarma_tipo === "@{ataque_cac}") await this.update({ [`system.rep_talento.${transe.id}.xtal_estado`]: String(transe.bonus + 1) });
    return mensagem;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Samurai (module/roll20/samurai.mjs)                                                         */
  /* ------------------------------------------------------------------------------------------ */

  #ehDoSamurai(linha) {
    return Boolean(tecnicaDa(linha?.xtal_opcao)) || [ANCESTRAIS, KIAI, DECISAO].includes(linha?.xtal_concedido)
      || (!linha?.xtal_opcao && !linha?.xtal_concedido && ["golpe-racha-pedra", "julgamento-de-honra"].includes(slug(String(linha?.nome ?? "").replace(/\([^)]*\)/g, " "))));
  }

  /** Botões do quadro do Samurai na aba Ataques. */
  #mexerNoSamurai(id, linha, acao) {
    const fonte = this.system._source, caminho = `system.rep_talento.${id}`, tecnica = tecnicaDa(linha.xtal_opcao);
    if (acao.startsWith("arma:")) return tecnica?.especial ? this.#ataqueEspecial(id, linha, tecnica, acao.slice(5)) : null;
    if (acao === "honra") {
      const tinha = inteiro(fonte.pv_temp), novo = somarPvTemporarios(tinha, this.system.ficha.numero("sab_mod"), this.system.ficha.numero("pv_max"));
      if (!emKiai(fonte)) return null;
      return this.update({ "system.pv_temp": novo }).then(() => this.executarMacro(`&{template:default} {{name=${linha.nome}}} {{PV temporários=+${novo - tinha} (total ${novo}, no máximo metade dos PV)}}`, this.linha("talento", id)));
    }
    if (acao === "cancelar") {
      const preparada = tecnicasPreparadas(fonte).find((t) => t.id === id), energia = usoDaOpcao(fonte, id)?.reserva;
      // Decisão dos Ancestrais ainda não rolou: o uso volta
      if (linha.xtal_concedido === DECISAO && linha.xtal_ativa) return this.update({ ...ligarOpcao(fonte, id, false), [`${caminho}.usos_atual`]: inteiro(linha.usos_atual) + 1 });
      if (!preparada) return rachaPedra(fonte)?.id === id ? this.update({ [`${caminho}.xtal_estado`]: "" }) : null;
      return this.update({ [`${caminho}.xtal_estado`]: "", ...this.#devolverUsoNaRodada(`tecnica:${id}`), ...(energia ? { [`system.rep_talento.${energia.id}.usos_atual`]: energia.atual + preparada.paga } : {}),
        ...(preparada.curou ? { "system.pv": inteiro(fonte.pv) - preparada.curou } : {}) });
    }
    if (acao === "encerrar") return this.update({ ...ligarOpcao(fonte, id, false), [`${caminho}.xtal_estado`]: "" });
    return null;
  }

  /**
   * Começo do turno do personagem: conta uma rodada em tudo o que tem duração. No combate do Foundry quem chama é o gancho
   * combatTurnChange (tormenta13.mjs), com a chave "<combate>:<rodada>"; fora dele, o botão Passar turno da aba Ataques.
   */
  async comecarTurno(chave = "") {
    if (chave) {
      if (jaContado(this.flags?.tormenta13?.turnoContado, chave)) return;
      await this.update({ "flags.tormenta13.turnoContado": chave });
    }
    const terminou = [];
    if (furiaDe(this.system._source)?.ativa) await this.#rodadaDeFuria();
    await this.#passarRodadaDoGuerreiro(terminou);
    await this.#passarRodadaDoSamurai(terminou);
    await this.#passarRodadaDoMonge(terminou);
    await this.#passarRodadaDoLadino(terminou);
    await this.#passarRodadaDoNinja(terminou);
    await this.#passarRodadaDoRanger(terminou);
    await this.#passarRodadaDoCavaleiro(terminou);
    await this.#passarRodadaDoClerigo(terminou);
    await this.#passarRodadaDoPaladino(terminou);
    await this.#curaDasMagias();
    await this.#passarRodadaDoCruzado(terminou);
    await this.#passarRodadaDoAutomato(terminou);
    await this.#passarRodadaDoDruida(terminou);
    await this.#passarRodadaDoNecromante(terminou);
    if (this.magiasAtivas.length) {
      const { ativas, terminaram } = passarRodadaDasMagias(this.magiasAtivas);
      await this.#guardarMagiasAtivas(ativas);
      terminou.push(...terminaram);
    }
    // Conduite de Alma vale só na rodada em que a essência foi criada
    if (estadoDasEssencias(this.system._source).cond) await this.#gravarEssencias({ ...estadoDasEssencias(this.system._source), cond: false });
    await this.#passarRodadaDoCronomante();
    const dosNumeros = linhaDoItemDosNumeros(this.system._source);
    if (dosNumeros?.[1].xtal_estado) await this.#gravarNumeromante(rodadaDoNumeromante(this.system._source));
    if (contaDoGeomante(this.system._source)) {
      const { estado, terminou: acabou } = rodadaDoGeomante(this.system._source);
      await this.#gravarGeomante(estado);
      terminou.push(...acabou);
    }
    if (terminou.length) await this.#mensagem(`${this.name}: novo turno`, [`Terminou: ${terminou.map(escapar).join(", ")}.`]);
  }

  /** Magias que estão durando (module/roll20/magias-ativas.mjs). */
  get magiasAtivas() {
    return magiasAtivasDe(this.system._source);
  }

  /** As mesmas, para o quadro: a recebida mostra as rodadas que faltam na ficha de quem lançou. */
  get magiasNoQuadro() {
    return this.magiasAtivas.map((a) => {
      const original = a.de ? game.actors?.find((x) => x.uuid === a.de.uuid)?.magiasAtivas?.find((x) => x.id === a.id) : null;
      return original ? { ...a, rodadas: original.rodadas, duracao: original.duracao } : a;
    });
  }

  /** Personagens marcados como alvo no mapa (tecla T): { eu, outros: [{ uuid, nome }] }; null = nenhum. */
  #alvosNoMapa() {
    const atores = [...new Set([...(game.user.targets ?? [])].map((t) => t.actor))]
      .filter((a) => a === this || (a?.type === "character" && game.actors.get(a.id) === a));
    if (!atores.length) return null;
    // Token solto (não ligado à ficha) não aparece para os outros: não envia
    const envio = game.actors.get(this.id) === this;
    return { eu: atores.includes(this), outros: envio ? atores.filter((a) => a !== this).map((a) => ({ uuid: a.uuid, nome: a.name })) : [] };
  }

  /** Troca os alvos de uma magia ativa pelos que estão marcados no mapa. */
  definirAlvosDaMagia(id) {
    const magia = this.magiasAtivas.find((a) => a.id === id), alvos = this.#alvosNoMapa();
    if (!magia || magia.de || !podeIrParaOutros(magia)) return null;
    if (!alvos) { ui.notifications.warn("Marque no mapa os personagens que recebem a magia (tecla T sobre o token) e clique de novo."); return null; }
    return this.#guardarMagiasAtivas(this.magiasAtivas.map((a) => (a.id === id ? { ...a, alvos: alvos.outros, mim: emMimComAlvos(a, alvos.eu) } : a)));
  }

  /** Acerta as magias que os aliados lançaram nesta ficha; devolve as que entraram agora. */
  async receberMagias(enviadas) {
    const { lista, entraram, mudou } = acertarRecebidas(this.magiasAtivas, enviadas,
      { recusadas: this.flags?.tormenta13?.magiasRecusadas ?? [], armas: Object.keys(this.system._source.rep_arma ?? {}) });
    if (mudou) await this.#guardarMagiasAtivas(lista);
    return entraram;
  }

  /** Update com a lista nova e os PV temporários das magias: entram com ela e "desaparecem quando a magia termina" (site). */
  #updateDasAtivas(lista) {
    const fonte = this.system._source, antes = this.magiasAtivas, tinha = Math.max(0, inteiro(fonte.pv_temp));
    let temp = tinha;
    for (const a of antes) if (a.pvTemp && !lista.some((x) => x.id === a.id && x.mim)) temp = Math.max(0, temp - a.pvTemp);
    const ativas = lista.map((a) => {
      if (!a.pv) return a;
      if (!a.mim) return { ...a, pvTemp: 0, pvDado: false };
      if (a.pvDado) return a;
      const novo = somarPvTemporarios(temp, a.pv, this.system.ficha.numero("pv_max")), ganho = novo - temp;
      temp = novo;
      return { ...a, pvTemp: ganho, pvDado: true };
    });
    return { "system.magias_ativas": ativas.length ? JSON.stringify(ativas) : "", ...(temp === tinha ? {} : { "system.pv_temp": temp }) };
  }

  async #guardarMagiasAtivas(lista) {
    const saem = this.magiasAtivas.filter((a) => a.mim && !lista.some((x) => x.id === a.id && x.mim));
    const con = saem.some((a) => (efeitoDaMagia(a, this.system._source).mods ?? []).some((x) => x.alvo === "CON"));
    await this.update(this.#updateDasAtivas(lista));
    // Sem a Constituição a mais, o máximo de PV cai
    if (con) { await this.sincronizarBonusDeTalentos(); await this.#cortarPv(); }
  }

  /** Quadro das magias ativas: "Em mim", a arma, o atributo ou o elemento, e a imagem perdida (Reflexos). */
  mudarMagiaAtiva(id, campo, valor) {
    if (!["mim", "arma", "escolha", "perdeu"].includes(campo)) return null;
    return this.#guardarMagiasAtivas(this.magiasAtivas.map((a) => (a.id === id ? { ...a, [campo]: campo === "perdeu" ? inteiro(a.perdeu) + 1 : valor } : a)));
  }

  /** Antes de gastar os PM: onde a magia entra. Sem vaga de concentração, pergunta; null = desistiu de lançar. */
  async #vagaDaMagia(nova) {
    const lugar = encaixar(this.system._source, this.magiasAtivas, nova);
    if (!lugar.cheia) return lugar;
    const botoes = [...lugar.ocupam.map((a) => ({ action: `sai:${a.id}`, label: `Encerrar ${a.nome}` })),
      ...lugar.limitadas.map((v) => ({ action: `vaga:${v.id}`, label: `Usar ${v.nome} (${v.quando})` })), { action: "nao", label: "Não lançar" }];
    const escolha = await foundry.applications.api.DialogV2.wait({ window: { title: `Concentração: ${nova.nome}` }, buttons: botoes, rejectClose: false,
      content: `<p>Você já está concentrado em <strong>${lugar.ocupam.map((a) => escapar(a.nome)).join("</strong> e <strong>")}</strong>. Lançar ${escapar(nova.nome)} encerra ${lugar.ocupam.length > 1 ? "uma delas" : "essa magia"}.</p>` });
    const [tipo, id] = String(escolha ?? "nao").split(":");
    return tipo === "sai" ? { vaga: "", sai: [id] } : tipo === "vaga" ? { vaga: id, sai: [] } : null;
  }

  /** Encerra uma magia ativa. */
  async encerrarMagia(id) {
    const magia = this.magiasAtivas.find((a) => a.id === id);
    if (!magia) return null;
    if (magia.de) {
      // Recebida: sai só desta ficha e não volta enquanto quem lançou a mantiver
      await this.update({ "flags.tormenta13.magiasRecusadas": [...(this.flags?.tormenta13?.magiasRecusadas ?? []), id].slice(-30) });
      await this.#guardarMagiasAtivas(this.magiasAtivas.filter((a) => a.id !== id));
      return this.#mensagem(`${this.name}: ${magia.nome}`, [`Saiu desta ficha. A magia de ${escapar(magia.de.nome)} continua ativa.`]);
    }
    // "Concentração + 1 minuto": o primeiro clique larga a concentração e a sobra continua contando
    await this.#guardarMagiasAtivas(quebrarConcentracao(this.magiasAtivas, id));
    const sobra = this.magiasAtivas.find((a) => a.id === id);
    return this.#mensagem(`${this.name}: ${magia.nome}`, [sobra ? `Largou a concentração. Ainda dura ${sobra.rodadas} rodadas.` : `A magia terminou${magia.alvos?.length ? `, também em ${escapar(magia.alvos.map((x) => x.nome).join(", "))}` : ""}.`]);
  }

  /** Cura acelerada, no início do turno. Não acumula com a da fúria: só entra o que passar dela. */
  async #curaDasMagias() {
    const fonte = this.system._source, cura = [curaDasMagias(fonte), curaDaProvisao(fonte), curaDoAliado(fonte), curaDaBarricada(fonte)].filter(Boolean).sort((x, y) => y.valor - x.valor)[0] ?? null, daForma = curaDaRegeneracao(fonte);
    const daFera = curasDaFera(fonte, this.system.ficha.numero("sab_mod")), daClasse = daForma ? [[daForma.nome, daForma.valor]] : daFera;
    if (daClasse.length) return this.#curaComRegeneracao(cura, daClasse);
    if (!cura) return;
    const daFuria = furiaDe(fonte)?.ativa ? curaDaRodada(fonte).total : 0, pv = inteiro(fonte.pv);
    const novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + Math.max(0, cura.valor - daFuria)));
    if (novo === pv) return;
    await this.update({ "system.pv": novo });
    await this.#mensagem(`${this.name}: ${cura.nome}`, [`Cura acelerada ${cura.valor}: PV ${pv} → ${novo}.`]);
  }

  /** O combate acabou: termina o que vale "até o fim do combate" e o que valia até o próximo turno. */
  async encerrarCombate() {
    const fonte = this.system._source, maquina = maquinaDeGuerra(fonte), preparados = ensinamentosPreparados(fonte), terminou = [];
    const update = Object.fromEntries(preparados.map((p) => [`system.rep_talento.${p.id}.xtal_estado`, ""]));
    if (maquina?.trocas) { update[`system.rep_talento.${maquina.id}.xtal_estado`] = ""; terminou.push("Máquina de Guerra"); }
    // Sombra: "não mais de uma vez no mesmo combate"
    const furtivo = linhaDoFurtivo(fonte);
    if (furtivo && (estadoDoLadino(fonte).som || estadoDoLadino(fonte).m)) update[`system.rep_talento.${furtivo[0]}.xtal_estado`] = escreverEstado({ ...estadoDoLadino(fonte), som: false, m: "", ef: "", ven: false });
    // Truque do Tronco recomeça e a Ilusão dos Espelhos acaba
    const truques = linhaDosTruques(fonte);
    if (truques?.[1].xtal_estado) {
      const { estado, terminou: acabou } = fimDoCombateNinja(fonte);
      update[`system.rep_talento.${truques[0]}.xtal_estado`] = escreverEstado(estado);
      terminou.push(...acabou);
    }
    if (estadoDoBardo(fonte).voz) { update[`system.rep_talento.${linhaDaMusica(fonte)[0]}.xtal_estado`] = escreverEstado({ ...estadoDoBardo(fonte), voz: false }); terminou.push("Ao Alcance da Voz"); }
    const presas = linhaDasPresas(fonte);
    if (presas?.[1].xtal_estado) {
      const { estado, terminou: acabou } = fimDoCombateRanger(fonte);
      update[`system.rep_talento.${presas[0]}.xtal_estado`] = escreverEstado(estado);
      terminou.push(...acabou);
    }
    const orgulho = linhaDoOrgulho(fonte);
    if (orgulho?.[1].xtal_estado) {
      const { estado, terminou: acabou } = fimDoCombateCavaleiro(fonte);
      update[`system.rep_talento.${orgulho[0]}.xtal_estado`] = escreverEstado(estado);
      terminou.push(...acabou);
    }
    const canalizar = linhaDeCanalizar(fonte);
    if (canalizar?.[1].xtal_estado) {
      const { estado, terminou: acabou } = fimDoCombateClerigo(fonte);
      update[`system.rep_talento.${canalizar[0]}.xtal_estado`] = escreverEstado(estado);
      terminou.push(...acabou);
    }
    const dosNumeros = linhaDoItemDosNumeros(fonte);
    if (dosNumeros?.[1].xtal_estado) update[`system.rep_talento.${dosNumeros[0]}.xtal_estado`] = escreverEstado(fimDoCombateNumeromante(fonte));
    if (contaDoGeomante(fonte)) {
      const { estado, terminou: acabou } = fimDoCombateGeomante(fonte);
      update[`system.rep_talento.${linhaDoServo(fonte)[0]}.xtal_estado`] = escreverEstado(estado);
      terminou.push(...acabou);
    }
    const doTempo = linhaDoItemDoTempo(fonte);
    if (doTempo?.[1].xtal_estado) update[`system.rep_talento.${doTempo[0]}.xtal_estado`] = escreverEstado(fimDoCombateCronomante(fonte));
    const item = linhaDoItem(fonte);
    if (item?.[1].xtal_estado) {
      const { estado, terminou: acabou } = fimDoCombateNecromante(fonte);
      update[`system.rep_talento.${item[0]}.xtal_estado`] = escreverEstado(estado);
      terminou.push(...acabou);
    }
    if (Object.keys(update).length) await this.update(update);
    if (this.#chi()?.linha.xtal_estado || terminamComOCombate(fonte).length) terminou.push(...await this.#fimDoCombateDoMonge());
    if (this.condicoesAtivas().has("defendendo")) { await this.toggleStatusEffect("defendendo", { active: false }); terminou.push("Defender"); }
    return terminou.length ? this.#mensagem(`${this.name}: fim do combate`, [`Terminou: ${terminou.map(escapar).join(", ")}.`]) : null;
  }

  /** Está num combate iniciado no Foundry? (a ficha conta os turnos sozinha) */
  get emCombate() {
    return Boolean(this.#rodadaDeCombate());
  }

  /** Bloqueio de Escudo acaba no turno seguinte; Investida do Touro dura mais um. */
  async #passarRodadaDoGuerreiro(terminou) {
    const fonte = this.system._source, update = {}, investida = investidaDoTouro(fonte);
    for (const [id, t] of Object.entries(fonte.rep_talento ?? {})) {
      if (!mantido(t.xtal_opcao) || !t.xtal_ativa) continue;
      Object.assign(update, ligarOpcao(fonte, id, false));
      terminou.push(t.nome);
    }
    if (investida && this.flags?.tormenta13?.investida === investida.id) {
      Object.assign(update, ligarOpcao(fonte, investida.id, false), { [`system.rep_talento.${investida.id}.xtal_estado`]: "", "flags.tormenta13.investida": "" });
      terminou.push(investida.nome);
    } else if (investida) update["flags.tormenta13.investida"] = investida.id;
    if (Object.keys(update).length) await this.update(update);
  }

  /** Uma rodada a menos em cada técnica com duração, e o Kiai acaba. `juntar`: lista que recebe o que terminou, no lugar da mensagem. */
  async #passarRodadaDoSamurai(juntar = null) {
    const fonte = this.system._source, { mudar, terminam } = rodadaDoSamurai(fonte), update = {};
    for (const [id, resta] of Object.entries(mudar)) update[`system.rep_talento.${id}.xtal_estado`] = resta;
    for (const [id] of terminam) Object.assign(update, ligarOpcao(fonte, id, false), { [`system.rep_talento.${id}.xtal_estado`]: "" });
    if (Object.keys(update).length) await this.update(update);
    if (juntar) return void juntar.push(...terminam.map(([, nome]) => nome));
    return terminam.length ? this.#mensagem(`${this.name}: fim da rodada`, [`Terminou: ${terminam.map(([, nome]) => escapar(nome)).join(", ")}.`]) : null;
  }

  /** Paga uma técnica: energia, limite da rodada e a cura do Repouso da Lâmina. null = não pode; senão { update, partes, curou }. */
  #pagarTecnica(id, dados, uso) {
    const fonte = this.system._source, limite = tecnicasPorRodada(fonte), rodada = this.#usoNaRodada(`tecnica:${id}`);
    const recusar = (motivo) => { ui.notifications.warn(`${dados.nome}: ${motivo}`); return null; };
    if (rodada.jaUsou) return recusar("você já usou esta técnica nesta rodada.");
    if (rodada.usados.filter((x) => x.startsWith("tecnica:")).length >= limite) return recusar(limite === 1 ? "você já usou uma técnica nesta rodada." : `você já usou ${limite} técnicas nesta rodada.`);
    if (!uso.reserva || uso.reserva.atual < uso.custo) return recusar(`custa ${uso.custo} de energia e só há ${uso.reserva?.atual ?? 0}.`);
    const resta = uso.reserva.atual - uso.custo, update = { [`system.rep_talento.${uso.reserva.id}.usos_atual`]: resta, ...rodada.marca }, partes = [`{{Energia=gastou ${uso.custo}, ${resta === 1 ? "resta" : "restam"} ${resta}}}`];
    let curou = 0;
    if (repousoDaLamina(fonte) && this.#rodadaDeCombate()) {
      const pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + repousoDaLamina(fonte)));
      curou = novo - pv;
      update["system.pv"] = novo;
      partes.push(`{{Repouso da Lâmina=cura ${repousoDaLamina(fonte)} (PV ${pv} → ${novo})}}`);
    }
    return { update, partes, curou };
  }

  /** Técnica do Bushido: prepara, liga, ataca com a arma escolhida ou rola Intimidação. */
  async #usarTecnica(id, dados, uso) {
    const d = uso.tecnica, caminho = `system.rep_talento.${id}`, estado = String(dados.xtal_estado ?? "");
    if (d.especial) {
      const arma = await this.#armaDaReacao(dados.nome, { todas: true });
      if (arma === null) ui.notifications.warn(`${dados.nome}: não há arma na aba Ataques.`);
      return arma ? this.#ataqueEspecial(id, dados, d, arma.id) : null;
    }
    if (dados.xtal_ativa || (estado && estado !== "?")) {
      ui.notifications.warn(`${dados.nome}: ${d.prepara && !dados.xtal_ativa ? "já está preparada." : "já está valendo."}`);
      return null;
    }
    // Com que arma, antes de gastar
    const arma = d.ataca ? await this.#armaDaReacao(dados.nome, { todas: true, pergunta: d.alvo ? "O alvo está abaixo de 50% dos PV" : "" }) : null;
    if (arma === false) return null;
    if (d.ataca && !arma) { ui.notifications.warn(`${dados.nome}: não há arma na aba Ataques.`); return null; }
    const pago = this.#pagarTecnica(id, dados, uso);
    if (!pago) return null;
    const { update, partes } = pago;
    if (d.prepara) { update[`${caminho}.xtal_estado`] = `1/${uso.custo}/${pago.curou}`; partes.push("{{Preparada=vale no próximo ataque}}"); }
    if (d.dura) { Object.assign(update, ligarOpcao(this.system._source, id, true), { [`${caminho}.xtal_estado`]: String(d.dura) }); partes.push(`{{Duração=${d.dura === 10 ? "1 minuto (10 rodadas)" : `${d.dura} rodadas`}}}`); }
    await this.update(update);
    if (arma) {
      return this.#atacar(arma.id, { sempreCritico: Boolean(arma.sim),
        texto: `{{Técnica=${dados.nome}}}${arma.sim ? "{{Alvo abaixo de 50% dos PV=se acertar, é crítico}}" : ""}${d.chat ?? ""}${partes.join("")}` });
    }
    const mensagem = await this.executarMacro(`&{template:default} {{name=${dados.nome}}} ${partes.join(" ")} ${d.intimida ? INTIMIDAR : ""} ${d.chat ?? ""} {{@{descricao}}}`, this.linha("talento", id));
    if (d.intimida) await this.#gastarDecisao();
    return mensagem;
  }

  /** Andorinha Reversa e O Tempo Fica Parado: uma vez por dia. O primeiro clique paga; Andorinha fica valendo até acertar, e o Tempo dá mais seis ataques. */
  async #ataqueEspecial(id, dados, d, idArma) {
    const arma = this.system.rep_arma?.[idArma], caminho = `system.rep_talento.${id}`, nova = !dados.xtal_ativa;
    if (!arma) return null;
    let partes = [];
    if (nova) {
      if (inteiro(dados.usos_atual) <= 0) { ui.notifications.warn(`${dados.nome}: o uso de hoje acabou. Volta no descanso longo.`); return null; }
      const pago = this.#pagarTecnica(id, dados, usoDaOpcao(this.system._source, id));
      if (!pago) return null;
      partes = pago.partes;
      await this.update({ ...pago.update, [`${caminho}.usos_atual`]: inteiro(dados.usos_atual) - 1, [`${caminho}.xtal_ativa`]: true });
    } else if (d.ataques) await this.update({ [`${caminho}.xtal_ativa`]: false });
    if (d.vezes) return this.#atacar(idArma, { vezes: d.vezes, texto: `{{Técnica=${dados.nome}: se acertar, o dano final vale ${d.vezes} vezes}}${partes.join("")}` });
    const municao = inteiro(arma.xarma_municao), ajuste = this.#ajusteDaArma(arma, { semGolpe: true });
    if (municao !== 0 && arma.xarma_tipo === "@{ataque_dis}") await this.update({ [`system.rep_arma.${idArma}.xarma_municao`]: String(Math.max(0, municao - d.ataques)) });
    const conta = macroDeArma(FICHA.repetiveis.arma.salvos.macro_texto.inicial, arma.xarma_tipo, ajuste);
    return this.executarMacro(`${macroDeSeisAtaques(conta, `${dados.nome}, ${nova ? "primeiros" : "outros"} ${d.ataques} ataques`, "@{xarma_nome}", { vezes: d.ataques, extraDaArma: arma.xarma_extra })}${ajuste.texto}${partes.join("")}`, this.linha("arma", idArma));
  }

  /** Decisão dos Ancestrais valeu neste teste de perícia: desliga. */
  async #gastarDecisao() {
    const [id, linha] = Object.entries(this.system._source.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === DECISAO) ?? [];
    if (linha?.xtal_ativa) await this.update(ligarOpcao(this.system._source, id, false));
  }

  /** Habilidades e talentos do Samurai com botão. undefined = não é daqui; null = não usou. */
  async #usarDoSamurai(id, dados, chave) {
    const fonte = this.system._source, caminho = `system.rep_talento.${id}`, concedido = dados.xtal_concedido, usos = inteiro(dados.usos_atual);
    const recusar = (motivo) => { ui.notifications.warn(`${dados.nome}: ${motivo}`); return null; };
    const contar = (mais = "") => this.executarMacro(`&{template:default} {{name=${dados.nome}}} {{Usos hoje=${usos === 2 ? "resta" : "restam"} ${usos - 1}}} ${mais} {{@{descricao}}}`, this.linha("talento", id));
    if ([ANCESTRAIS, KIAI, DECISAO].includes(concedido)) {
      if (dados.xtal_ativa) return recusar("já está valendo.");
      await this.update({ ...ligarOpcao(fonte, id, true), [`${caminho}.usos_atual`]: usos - 1, ...(concedido === KIAI ? { [`${caminho}.xtal_estado`]: "1" } : {}) });
      return contar(concedido === KIAI ? "{{Vale=em tudo o que fizer nesta rodada}}" : concedido === DECISAO ? "{{Vale=no próximo teste de perícia}}" : `{{Armas Ancestrais +${bonusAncestral(fonte)}=[[@{sab_mod}]] nas resistências e perícias contra uma criatura do combate}}`);
    }
    if (concedido === OLHAR) {
      const mensagem = await this.executarMacro(`&{template:default} {{name=${dados.nome}}} ${chatDoOlhar(fonte)}`, this.linha("talento", id));
      await this.#gastarDecisao();
      return mensagem;
    }
    if (concedido === SOMBRA || chave === "respingos-no-lago") {
      const rodada = this.#usoNaRodada(concedido === SOMBRA ? "sombra" : "respingos");
      if (rodada.jaUsou) return recusar("só uma vez por rodada.");
      if (chave) {
        const arma = await this.#armaDaReacao(dados.nome);
        if (arma === null) return recusar("não há arma corpo a corpo na aba Ataques.");
        if (!arma) return null;
        if (Object.keys(rodada.marca).length) await this.update(rodada.marca);
        return this.#jogadaDaReacao(arma, [`{{name=${dados.nome}}}`], dados);
      }
      const livres = CONDICOES_DA_SOMBRA.filter((c) => this.condicoesAtivas().has(c));
      await this.update({ ...rodada.marca, [`${caminho}.usos_atual`]: usos - 1 });
      for (const c of livres) await this.toggleStatusEffect(c, { active: false });
      return contar(livres.length ? `{{Livre de=${livres.map((c) => CONDICOES[c].nome).join(", ")}}}` : "");
    }
    if (chave === "golpe-racha-pedra") {
      if (String(dados.xtal_estado ?? "")) return recusar("o resultado já está guardado para o próximo ataque corpo a corpo.");
      // Só 1d20 + Força, como na ficha do Roll20 (usuário, 29/12/2026)
      const mensagem = await this.executarMacro(`&{template:default} {{name=${dados.nome}}} {{Teste de Força=[[1d20 + @{for_mod}]]}} {{Vale=soma no dano do próximo ataque corpo a corpo}}`, this.linha("talento", id));
      if (mensagem) await this.update({ [`${caminho}.xtal_estado`]: String(Math.max(0, this._rolagens[0].total)) });
      return mensagem;
    }
    if (chave === "fluir-as-emocoes") {
      const livrou = await this.#imparavel(dados.nome, { quantas: quantasDoFluir(fonte), foraDaFuria: true });
      if (!livrou) return null;
      await this.update({ [`${caminho}.usos_atual`]: usos - 1 });
      return contar(livrou);
    }
    return undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Monge (module/roll20/monge.mjs) e a ação Defender                                           */
  /* ------------------------------------------------------------------------------------------ */

  /** Defender (qualquer personagem): +4 na CA e em Reflexos, com o escudo no token, até o próximo turno. */
  async defender() {
    const ligar = !this.condicoesAtivas().has("defendendo");
    await this.toggleStatusEffect("defendendo", { active: ligar });
    return ligar ? this.#mensagem(`${this.name}: Defender`, ["+4 na CA e em Reflexos até o início do próximo turno.", "Sem ataques de oportunidade enquanto se defende."]) : null;
  }

  #chi() {
    const [id, linha] = Object.entries(this.system._source.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === CHI) ?? [];
    return id ? { id, linha, atual: inteiro(linha.usos_atual), maximo: this.system.ficha.numero("max_usos", this.linha("talento", id)) } : null;
  }

  #ehDoMonge(linha) {
    return Boolean(ensinamentoDa(linha?.xtal_opcao)) || String(linha?.xtal_concedido ?? "").startsWith("monge:")
      || (!linha?.xtal_opcao && ["ao-chao", "lutador-elusivo", "ferroe-como-abelha", "auto-perfeicao", "ataque-atordoante", "armamentos-da-ordem", "imobilizacao"].includes(slug(String(linha?.nome ?? "").replace(/\([^)]*\)/g, " "))));
  }

  /** Linha do ataque desarmado em Ataques: o id, ou "" (com aviso). */
  #desarmado(nome) {
    const armas = Object.entries(this.system._source.rep_arma ?? {}), [id] = armas.find(([, a]) => a.xarma_origem === "desarmado") ?? armas.find(([, a]) => ehDesarmado(a)) ?? [];
    if (!id) ui.notifications.warn(`${nome}: não há ataque desarmado na aba Ataques.`);
    return id ?? "";
  }

  /** Antes de atacar ou usar um ensinamento: perde o que era de outra rodada e, em outro combate, recomeça a conta. */
  async #acertarMonge() {
    const fonte = this.system._source, agora = this.#rodadaDeCombate(), combate = agora.split(":")[0], conta = combateDoMonge(fonte), chi = this.#chi();
    const perdidos = vencidos(fonte, agora);
    if (perdidos.length) await this.update(Object.fromEntries(perdidos.map((p) => [`system.rep_talento.${p.id}.xtal_estado`, ""])));
    if (chi && conta.combate && conta.combate !== combate) await this.#fimDoCombateDoMonge();
  }

  /** Garras do Dragão e Explosão de Chi terminam; Movimentos Contínuos, Expelir a Dor e "uma vez por combate" recomeçam. Devolve o que terminou. */
  async #fimDoCombateDoMonge() {
    const fonte = this.system._source, chi = this.#chi(), terminam = terminamComOCombate(fonte), update = chi ? { [`system.rep_talento.${chi.id}.xtal_estado`]: "" } : {};
    for (const [id] of terminam) Object.assign(update, ligarOpcao(fonte, id, false));
    if (Object.keys(update).length) await this.update(update);
    if (terminam.length) await this.#cortarPv();
    return terminam.map(([, nome]) => nome);
  }

  /** Paga Chi: { update, partes, curou } ou null (não há o bastante). usado: ensinamento que entra na conta do combate. */
  #pagarChi(nome, custo, usado = "") {
    const fonte = this.system._source, chi = this.#chi(), conta = combateDoMonge(fonte), rodada = this.#rodadaDeCombate();
    if (!chi || chi.atual < custo) { ui.notifications.warn(`${nome}: custa ${custo} de Chi e só há ${chi?.atual ?? 0}.`); return null; }
    const resta = chi.atual - custo, caminho = `system.rep_talento.${chi.id}`, partes = [`{{Chi=gastou ${custo}, ${resta === 1 ? "resta" : "restam"} ${resta}}}`];
    const cura = rodada ? curaDaDor(fonte, conta.gasto, custo, { sab: this.system.ficha.numero("sab_mod"), metade: this.system.ficha.numero("meio_nivel") }) : 0, pv = inteiro(fonte.pv), novo = cura ? this.#pvCom(cura) : pv;
    if (cura) partes.push(`{{Expelir a Dor=cura ${cura} (PV ${pv} → ${novo})}}`);
    return { partes, curou: novo - pv, update: { [`${caminho}.usos_atual`]: resta, ...(cura ? { "system.pv": novo } : {}),
      [`${caminho}.xtal_estado`]: anotarCombate({ gasto: conta.gasto + (rodada ? custo : 0), combate: rodada.split(":")[0], usados: usado ? [...conta.usados, usado] : conta.usados }) } };
  }

  /** PV depois de uma cura, até o máximo. */
  #pvCom(cura) {
    const pv = inteiro(this.system._source.pv);
    return Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + cura));
  }

  /** Ensinamento do Monastério: ação livre, um por rodada (dois diferentes com Armamentos da Ordem). */
  async #usarEnsinamento(id) {
    await this.#acertarMonge();
    const fonte = this.system._source, dados = fonte.rep_talento[id], uso = usoDaOpcao(fonte, id), d = uso.ensinamento, chave = dados.xtal_opcao.split(":")[2], caminho = `system.rep_talento.${id}`;
    const recusar = (motivo) => { ui.notifications.warn(`${dados.nome}: ${motivo}`); return null; };
    const pendente = ensinamentosPreparados(fonte).find((p) => p.id === id);
    if (pendente) return recusar(pendente.esperando ? "já está valendo nesta rodada." : "já está preparado.");
    if (d.liga && dados.xtal_ativa) return recusar("já está valendo.");
    if (d.liga && combateDoMonge(fonte).usados.includes(chave)) return recusar("só uma vez por combate. Se o combate acabou, use Fim do combate na aba Ataques.");
    const limite = ensinamentosPorRodada(fonte), rodada = this.#usoNaRodada(`ensino:${id}`);
    if (rodada.jaUsou) return recusar("você já usou este Ensinamento nesta rodada.");
    if (rodada.usados.filter((x) => x.startsWith("ensino:")).length >= limite) return recusar(limite === 1 ? "você já usou um Ensinamento nesta rodada." : "você já usou dois Ensinamentos nesta rodada.");
    const arma = d.ataca ? this.#desarmado(dados.nome) : "";
    if (d.ataca && !arma) return null;
    const pago = this.#pagarChi(dados.nome, uso.custo, chave);
    if (!pago) return null;
    const { update, partes } = pago, sol = descontoDoSol(fonte);
    Object.assign(update, rodada.marca);
    if (sol) update[`system.rep_talento.${sol}.xtal_ativa`] = false;
    if (d.prepara) { update[`${caminho}.xtal_estado`] = estadoPreparado({ paga: uso.custo, curou: pago.curou, sol: Boolean(sol), rodada: this.#rodadaDeCombate() }); partes.push("{{Preparado=vale no próximo ataque desarmado desta rodada}}"); }
    if (d.liga) { Object.assign(update, ligarOpcao(fonte, id, true)); partes.push("{{Duração=até o fim do combate}}"); }
    const forca = this.#linhaDaForcaInterior();
    if (forca) { update[`system.rep_talento.${forca}.xtal_ativa`] = true; partes.push(`{{Força Interior=RE [[${this.#temTalento("ascencao") ? 3 : 1} * @{sab_mod}]] até o início do seu próximo turno}}`); }
    await this.update(update);
    if (arma) return this.#atacar(arma, { texto: `{{Ensinamento=${dados.nome}: ataque adicional}}${partes.join("")}` });
    return this.executarMacro(`&{template:default} {{name=${dados.nome}}} ${partes.join(" ")} {{@{descricao}}}`, this.linha("talento", id));
  }

  #linhaDaForcaInterior() {
    return Object.entries(this.system._source.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === FORCA_INTERIOR)?.[0] ?? "";
  }

  #temTalento(chave) {
    return Object.values(this.system._source.rep_talento ?? {}).some((t) => !t.xtal_opcao && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
  }

  /** Teste de manobra com o ataque desarmado: tamanho, Ao Chão e Manobra Aprimorada somam. */
  #manobra(nome, texto = "") {
    const id = this.#desarmado(nome);
    if (!id) return null;
    const arma = this.system.rep_arma[id], bonus = bonusDaManobra(this.system._source, nome).map(([rotulo, n]) => `+${comNome(rotulo, n)}`).join("");
    const jogada = `{{Jogada de manobra=[[1d20 + @{xarma_tipo} + @{xarma_ataque}${bonus}]]}}`;
    return this.executarMacro(`&{template:default} {{name=${nome}}} ${macroDeArma(jogada, arma.xarma_tipo, this.#ajusteDaArma(arma, { semGolpe: true }))} {{Contra=a jogada de manobra do alvo}} ${texto}${this.#danoDaManobra()}`, this.linha("arma", id));
  }
  /** Selvageria do Touro (Metamorfo): dano da manobra. */
  #danoDaManobra() {
    const dano = danoDoTouro(this.system._source, this.system.ficha.numero("for_mod"));
    return dano ? ` {{Selvageria do Touro=${dano.cheio} de dano se vencer; ${dano.resistido} se o alvo resistir}}` : "";
  }

  /** Botões do quadro do Monge na aba Ataques. */
  async #mexerNoMonge(id, linha, acao) {
    const fonte = this.system._source, caminho = `system.rep_talento.${id}`, [tipo, qual] = acao.split(":"), regra = ensinamentoDa(linha.xtal_opcao);
    if (tipo === "manobra") return this.#manobra(qual);
    if (tipo === "quinze") return this.executarMacro(`&{template:default} {{name=${{ fortitude: "Fortitude", reflexo: "Reflexos", vontade: "Vontade" }[qual]}}} {{Auto-Perfeição, 15 no lugar do dado=[[15 + @{${qual}}]]}}`);
    if (acao === "contra") return this.#contraAtacar(linha.nome);
    if (acao === "atingido") {
      const chi = this.#chi();
      if (!chi || !defendendo(fonte)) return null;
      if (chi.atual >= chi.maximo) return ui.notifications.warn(`${linha.nome}: o Chi já está no máximo (${chi.maximo}).`);
      return this.update({ [`system.rep_talento.${chi.id}.usos_atual`]: chi.atual + 1 });
    }
    if (acao === "rodada") return this.#passarRodadaDoMonge();
    if (acao === "fim-combate") return this.encerrarCombate();
    const preparado = ensinamentosPreparados(fonte).find((p) => p.id === id);
    if (acao === "nao-causou") return preparado ? this.update({ [`${caminho}.xtal_estado`]: "" }) : null;
    if (acao === "causou") return preparado?.esperando ? this.#causouDano(preparado) : null;
    if (acao === "cancelar" && preparado) return this.#cancelarPreparado(preparado);
    if (acao === "encerrar") {
      await this.update({ ...ligarOpcao(fonte, id, false), ...(regra || linha.xtal_concedido === MEDITACAO ? {} : { [`${caminho}.xtal_estado`]: "" }) });
      return regra?.liga ? this.#cortarPv() : null;
    }
    return null;
  }

  /** Devolve o Chi, a cura de Expelir a Dor, o desconto usado e a vez na rodada. */
  #cancelarPreparado(p) {
    const fonte = this.system._source, caminho = `system.rep_talento.${p.id}.xtal_estado`;
    if (p.regra.atordoa) return this.update({ [caminho]: "", [`system.rep_talento.${p.id}.usos_atual`]: inteiro(fonte.rep_talento[p.id].usos_atual) + 1 });
    const chi = this.#chi(), conta = combateDoMonge(fonte), n = conta.usados.lastIndexOf(p.chave), sol = Object.entries(fonte.rep_talento).find(([, t]) => /:chute-do-sol-nascente$/.test(t.xtal_opcao ?? ""))?.[0];
    const forca = ensinamentosPorRodada(fonte) === 1 ? this.#linhaDaForcaInterior() : "";
    return this.update({ ...this.#devolverUsoNaRodada(`ensino:${p.id}`), ...(p.sol && sol ? { [`system.rep_talento.${sol}.xtal_ativa`]: true } : {}), ...(forca ? { [`system.rep_talento.${forca}.xtal_ativa`]: false } : {}), [caminho]: "",
      ...(p.curou ? { "system.pv": inteiro(fonte.pv) - p.curou } : {}),
      ...(chi ? { [`system.rep_talento.${chi.id}.usos_atual`]: Math.min(chi.maximo, chi.atual + p.paga), [`system.rep_talento.${chi.id}.xtal_estado`]: anotarCombate({ ...conta, gasto: Math.max(0, conta.gasto - (p.rodada ? p.paga : 0)), usados: conta.usados.filter((_, i) => i !== n) }) } : {}) });
  }

  /** O ataque com o ensinamento causou dano: derruba, desconta, cura PV ou cura uma habilidade. */
  async #causouDano({ id, nome, regra }) {
    const fonte = this.system._source, caminho = `system.rep_talento.${id}`, linha = this.linha("talento", id);
    if (regra.causou === "derruba") {
      await this.update({ [`${caminho}.xtal_estado`]: "" });
      return this.#manobra("Derrubar", this.#temTalento("ao-chao") ? "{{Ao Chão=se derrubar, pode começar a manobra de agarrar}}" : "");
    }
    if (regra.causou === "desconto") return this.update({ [`${caminho}.xtal_estado`]: "", [`${caminho}.xtal_ativa`]: true });
    if (regra.causou === "cura") {
      const cura = Math.max(0, this.system.ficha.numero("meio_nivel") + this.system.ficha.numero("sab_mod")), pv = inteiro(fonte.pv), novo = this.#pvCom(cura);
      await this.update({ [`${caminho}.xtal_estado`]: "", "system.pv": novo });
      return this.executarMacro(`&{template:default} {{name=${nome}}} {{Cura=${cura} (PV ${pv} → ${novo})}}`, linha);
    }
    if (regra.causou === "habilidade") {
      const feridos = atributosFeridos(fonte);
      let alvo = feridos[0] ?? null;
      if (feridos.length > 1) {
        const escolha = await this.#escolher(nome, "Curar", feridos.map((x) => [x.a, `${x.nome} (perdeu ${x.perda})`]));
        if (escolha === null) return null;
        alvo = feridos.find((x) => x.a === escolha);
      }
      await this.update({ [`${caminho}.xtal_estado`]: "" });
      if (!alvo) return this.#mensagem(`${this.name}: ${nome}`, ["Nenhuma habilidade com dano para curar."]);
      const mensagem = await this.executarMacro(`&{template:default} {{name=${nome}}} {{Pontos de habilidade=[[1d6]]}} {{Cura=${alvo.nome}, que tinha perdido ${alvo.perda}}}`, linha);
      if (mensagem) await this.update({ [`system.${alvo.a}_temp`]: Math.min(0, this._rolagens[0].total - alvo.perda) });
      return mensagem;
    }
    return this.update({ [`${caminho}.xtal_estado`]: "" });
  }

  /** Janela com um menu: o valor escolhido ou null (cancelou). */
  async #escolher(titulo, rotulo, pares) {
    try {
      return await foundry.applications.api.DialogV2.prompt({ window: { title: titulo },
        content: `<label>${escapar(rotulo)}: <select name="escolha" autofocus>${pares.map(([v, t]) => `<option value="${escapar(v)}">${escapar(t)}</option>`).join("")}</select></label>`,
        ok: { label: "Usar", callback: (_evento, botao) => botao.form.elements.escolha.value }, rejectClose: true });
    } catch {
      return null;
    }
  }

  /** Início do turno: Defender e Força Interior acabam, o preparado se perde, Meditação e Armamentos contam uma rodada. */
  async #passarRodadaDoMonge(juntar = null) {
    const fonte = this.system._source, { limpar, desligar, mudar, terminou } = rodadaDoMonge(fonte), update = {};
    for (const id of limpar) update[`system.rep_talento.${id}.xtal_estado`] = "";
    for (const [id, campos] of Object.entries(mudar)) for (const [c, v] of Object.entries(campos)) update[`system.rep_talento.${id}.${c}`] = v;
    for (const [id] of desligar) Object.assign(update, ligarOpcao(fonte, id, false), { [`system.rep_talento.${id}.xtal_estado`]: "" });
    if (Object.keys(update).length) await this.update(update);
    if (this.condicoesAtivas().has("defendendo")) { await this.toggleStatusEffect("defendendo", { active: false }); terminou.push("Defender"); }
    if (juntar) return void juntar.push(...terminou);
    return terminou.length ? this.#mensagem(`${this.name}: nova rodada`, [`Terminou: ${terminou.map(escapar).join(", ")}.`]) : null;
  }

  /** Lutador Elusivo: reação enquanto se defende. */
  #contraAtacar(nome) {
    if (!defendendo(this.system._source)) { ui.notifications.warn(`${nome}: só depois de usar Defender, até o início do seu próximo turno.`); return null; }
    const arma = this.#desarmado(nome);
    return arma ? this.#atacar(arma, { texto: `{{Reação=${nome}}}` }) : null;
  }

  /** Habilidades e talentos do Monge com botão. undefined = não é daqui; null = não usou. */
  async #usarDoMonge(id, dados, chave) {
    const fonte = this.system._source, caminho = `system.rep_talento.${id}`, concedido = dados.xtal_concedido, usos = inteiro(dados.usos_atual), linha = () => this.linha("talento", id);
    const recusar = (motivo) => { ui.notifications.warn(`${dados.nome}: ${motivo}`); return null; };
    const contar = (partes) => this.executarMacro(`&{template:default} {{name=${dados.nome}}} ${partes} {{@{descricao}}}`, linha());
    if (concedido === SENTIR) {
      const alcances = alcancesDoSentir(fonte), pena = alcances.length > 1 ? await this.#escolher(dados.nome, "Penalidade", alcances.map(([n], k) => [n, `−${n}: ${alcances.slice(0, k + 1).map(([, t]) => t).join(", ")}`])) : "10";
      if (pena === null) return null;
      const n = inteiro(pena), mostra = alcances.filter(([x]) => x <= n).map(([, t]) => t).join(", ");
      const mensagem = await this.executarMacro(`&{template:default} {{name=${dados.nome}}} {{Percepção com −${n}=[[1d20 + @{percepcao} - ${n}]]}} {{A até 18m=criaturas com nível ou ND menor que o resultado}} {{Percebe=${mostra}}}`, linha());
      await this.#gastarDecisao();
      return mensagem;
    }
    if (concedido === INTEGRIDADE) {
      const cura = Math.max(1, this.system.ficha.numero("sab_mod")) * this.system.ficha.numero("nivel"), pv = inteiro(fonte.pv), novo = this.#pvCom(cura);
      if (novo === pv) return recusar("os PV já estão no máximo.");
      await this.update({ "system.pv": novo, [`${caminho}.usos_atual`]: usos - 1 });
      return contar(`{{Cura=${cura} (PV ${pv} → ${novo})}}`);
    }
    if (concedido === MEDITACAO || chave === "armamentos-da-ordem") {
      if (dados.xtal_ativa) return recusar("já está valendo.");
      await this.update({ [`${caminho}.xtal_ativa`]: true, ...(concedido ? {} : { [`${caminho}.xtal_estado`]: "10", [`${caminho}.usos_atual`]: usos - 1 }) });
      return contar(`{{Duração=${concedido ? `até ${usos} ${usos === 1 ? "rodada" : "rodadas"} hoje` : "1 minuto (10 rodadas)"}}}`);
    }
    if (chave === "ataque-atordoante") {
      if (String(dados.xtal_estado ?? "")) return recusar("já está preparado.");
      if (!this.#desarmado(dados.nome)) return null;
      await this.update({ [`${caminho}.usos_atual`]: usos - 1, [`${caminho}.xtal_estado`]: estadoPreparado({}) });
      return contar(`{{Preparado=vale no próximo ataque desarmado}} {{Usos hoje=${usos === 2 ? "resta" : "restam"} ${usos - 1}}}`);
    }
    if (chave === "karma-bom" || chave === "alta-tolerancia") {
      const chi = this.#chi();
      if (!chi) return recusar("não há reserva de Chi na ficha.");
      if (chave === "karma-bom") {
        const novo = Math.max(chi.atual, Math.min(chi.maximo, chi.atual + 5));
        if (novo === chi.atual) return recusar(`o Chi já está no máximo (${chi.maximo}).`);
        await this.update({ [`system.rep_talento.${chi.id}.usos_atual`]: novo, [`${caminho}.usos_atual`]: usos - 1 });
        return contar(`{{Chi=${chi.atual} → ${novo}}}`);
      }
      if (chi.atual < 1) return recusar("custa 1 de Chi e não há nenhum.");
      const livrou = await this.#imparavel(dados.nome, { quantas: quantasDaTolerancia(fonte), foraDaFuria: true, lista: CONDICOES_DA_TOLERANCIA });
      if (!livrou) return null;
      const pago = this.#pagarChi(dados.nome, 1);
      await this.update({ ...pago.update, [`${caminho}.usos_atual`]: usos - 1 });
      return contar(`${livrou}${pago.partes.join("")}`);
    }
    if (chave === "imobilizacao") return this.#manobra("Imobilizar", "{{Se vencer=quem você agarra fica imobilizado: indefeso, e só pode tentar se soltar}}");
    if (chave === "lutador-elusivo") return this.#contraAtacar(dados.nome);
    return undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Ladino (module/roll20/ladino.mjs)                                                           */
  /* ------------------------------------------------------------------------------------------ */

  /** Guarda o último teste rolado: Rolar os Dados repete só o d20 dele. */
  #lembrarTeste(nome, mais = {}) {
    const r = this._rolagens?.find((x) => /\bd?\d*d20/.test(x.formula));
    this._ultimoTeste = r ? { nome, formula: r.formula, total: r.total, critico: r.critico, saiuCritico: r.critico !== null && r.naturais?.[0] >= r.critico, ...mais } : null;
  }

  /** Gasta um uso do dia: o update, ou null (acabou; avisa). */
  #gastarDoDia(chave, nome) {
    const uso = usosDe(this.system._source, chave);
    if (uso && uso.atual > 0) return { [`system.rep_talento.${uso.id}.usos_atual`]: uso.atual - 1 };
    ui.notifications.warn(`${nome}: os usos de hoje acabaram. Voltam no descanso longo.`);
    return null;
  }

  /** Botões do quadro do Ladino na aba Ataques. */
  async #mexerNoLadino(acao) {
    const fonte = this.system._source, [linha] = linhaDoFurtivo(fonte), e = estadoDoLadino(fonte), [tipo, qual = ""] = acao.split(":");
    const gravar = (novo, mais = {}) => this.update({ [`system.rep_talento.${linha}.xtal_estado`]: escreverEstado(novo), ...mais });
    const impedido = (improvisado) => {
      const motivo = impedeFurtivo(fonte, improvisado);
      if (motivo) ui.notifications.warn(`${improvisado ? "Ataque Furtivo Improvisado" : "Ataque Furtivo"}: ${motivo}`);
      return Boolean(motivo);
    };
    // Fica ligado até clicar de novo
    if (tipo === "furtivo") return gravar(e.m === "n" && (e.ef ?? "") === qual ? { ...e, m: "", ef: "", ven: false } : { ...e, m: "n", ef: qual });
    if (tipo === "improviso") {
      if (e.m === "i") return gravar({ ...e, m: "n" });
      if (impedido(true)) return null;
      let efeito = e.ef;
      if (!e.m && temIncapacitante(fonte)) efeito = await this.#escolher("Ataque Furtivo Improvisado", "Golpe Incapacitante", Object.entries(EFEITOS).map(([k, x]) => [k, x.nome]));
      return efeito === null ? null : gravar({ ...e, m: "i", ef: efeito });
    }
    if (tipo === "veneno") return gravar({ ...e, ven: !e.ven });
    if (tipo === "cancelar") return gravar({ ...e, m: "", ef: "", ven: false });
    if (tipo === "oportunista") return gravar({ ...e, op: !e.op });
    if (tipo === "veu") return gravar({ ...e, vis: e.vis ? "" : "eu" });
    if (tipo === "fintar") return this.#fintar(qual === "chapeu", gravar, e);
    if (tipo === "fim-finta") return gravar({ ...e, fin: 0, des: false });
    if (tipo === "dados") return this.#rolarOsDados();
    if (tipo === "rolamento") return this.#rolamentoDefensivo();
    if (tipo === "marcados") {
      const uso = usosDe(fonte, "talento:dados-marcados");
      if (e.dm) return gravar({ ...e, dm: false }, uso ? { [`system.rep_talento.${uso.id}.usos_atual`]: uso.atual + 1 } : {});
      const gasto = this.#gastarDoDia("talento:dados-marcados", "Dados Marcados");
      return gasto ? gravar({ ...e, dm: true }, gasto) : null;
    }
    if (tipo === "sombra") {
      if (e.som) return ui.notifications.warn("Sombra: você já ignorou um efeito neste combate.");
      const rolagem = await rolarNoFoundry("1d6"), saiu = rolagem.total === 1;
      if (saiu) await gravar({ ...e, som: true });
      return this.#mensagem(`${this.name}: Sombra`, [`1d6: <span class="t13-rolagem">${rolagem.total}</span>`, saiu ? "<strong>Ignora o efeito</strong>. Não vale de novo neste combate." : "Não ignora o efeito."], [rolagem.roll]);
    }
    return null;
  }

  /** Finta: Enganação contra a Iniciativa do alvo. O efeito já entra; se falhou, o jogador encerra. */
  async #fintar(chapeu, gravar, e) {
    const vale = [temTalentoDeLadino(this.system._source, "sorria") ? "alvo desprevenido contra todos os seus ataques até o fim da próxima rodada" : "alvo desprevenido contra o seu próximo ataque",
      temTalentoDeLadino(this.system._source, "faca-sua-sorte") ? "margem de ameaça e multiplicador +1 contra ele até o fim da próxima rodada" : ""].filter(Boolean).join("; ");
    const mensagem = await this.executarMacro(`&{template:default} {{name=${chapeu ? "Truque do Chapéu" : "Finta"}}} {{Enganação=[[1d20 + @{enganacao}]]}} {{Contra=a Iniciativa do alvo${chapeu ? ", Pequeno a Enorme, a até 9m; uma vez por oponente por combate" : ""}}} {{Se vencer=${vale}${chapeu ? ". Pode testar Furtividade contra ele ou atacar, com ataque furtivo" : ""}}}`);
    if (!mensagem) return null;
    this.#lembrarTeste("Finta (Enganação)");
    await gravar({ ...e, fin: 2, des: true });
    return mensagem;
  }

  /** Rolar os Dados: repete o d20 do último ataque, perícia ou resistência e mostra os dois. */
  async #rolarOsDados() {
    const t = this._ultimoTeste, nome = "Rolar os Dados", rodada = this.#usoNaRodada("ladino:dados");
    if (!t) return ui.notifications.warn(`${nome}: role antes um ataque, uma perícia ou uma resistência.`);
    if (rodada.jaUsou) return ui.notifications.warn(`${nome}: só uma vez por rodada.`);
    const gasto = this.#gastarDoDia(DADOS, nome);
    if (!gasto) return null;
    const r = await rolarNoFoundry(t.formula), critico = t.critico !== null && t.critico !== undefined && r.naturais[0] >= t.critico;
    await this.update({ ...gasto, ...rodada.marca });
    const linhas = [`${escapar(t.nome)}: antes <span class="t13-rolagem${t.saiuCritico ? " critico" : ""}">${t.total}</span>, agora <span class="t13-rolagem${critico ? " critico" : ""}">${r.total}</span>`, "Fique com o resultado que preferir."];
    if (t.golpe && critico !== t.saiuCritico) linhas.push(`Com o novo resultado, o dano do golpe é <strong>${t.golpe * (critico ? t.mult : 1)}</strong>${critico ? " (crítico)" : " (sem crítico)"}. O Extra não muda.`);
    this._ultimoTeste = null; // o mesmo teste não se repete duas vezes
    return this.#mensagem(`${this.name}: ${nome}`, linhas, [r.roll]);
  }

  /** Rolamento Defensivo: "teste de Reflexo (CD = metade do dano sofrido). Se for bem-sucedido, sofre apenas metade". */
  async #rolamentoDefensivo() {
    const nome = "Rolamento Defensivo", gasto = this.#gastarDoDia("talento:rolamento-defensivo", nome);
    if (!gasto) return null;
    let dano = 0;
    try {
      dano = inteiro(await foundry.applications.api.DialogV2.prompt({ window: { title: nome }, content: '<label>Dano sofrido do ataque: <input type="number" name="dano" min="1" autofocus></label>',
        ok: { label: "Rolar Reflexos", callback: (_evento, botao) => botao.form.elements.dano.value }, rejectClose: true }));
    } catch { return null; }
    if (dano <= 0) return null;
    await this.update(gasto);
    const dado = await this.#usarDadoMarcado(), metade = Math.floor(dano / 2);
    const mensagem = await this.executarMacro(`&{template:default} {{name=${nome}}} {{Reflexos=[[1d20 + @{reflexo}${dado}]]}} {{CD=${metade}}} {{Se passar=sofre ${metade} de dano no lugar de ${dano}}}`);
    if (mensagem) this.#lembrarTeste("Reflexos");
    return mensagem;
  }

  /** Dados Marcados: o pedaço da fórmula ("" = não está marcado) e desmarca. */
  async #usarDadoMarcado() {
    const fonte = this.system._source, e = estadoDoLadino(fonte);
    if (!e.dm) return "";
    await this.update({ [`system.rep_talento.${linhaDoFurtivo(fonte)[0]}.xtal_estado`]: escreverEstado({ ...e, dm: false }) });
    return ` + ${comNome("Dados Marcados", dadoMarcado(fonte))}`;
  }

  /** Início do turno: os furtivos da rodada recomeçam, a finta conta e o véu da Noite volta. */
  async #passarRodadaDoLadino(terminou) {
    const fonte = this.system._source, linha = linhaDoFurtivo(fonte);
    if (!linha || !linha[1].xtal_estado) return;
    const { estado, terminou: acabou } = rodadaDoLadino(fonte);
    await this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado(estado) });
    terminou.push(...acabou);
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoLadino(dados, chave) {
    if (!linhaDoFurtivo(this.system._source)) return undefined;
    const acao = { [IMPROVISADO]: "improviso", [DADOS]: "dados" }[dados.xtal_concedido]
      ?? { "rolamento-defensivo": "rolamento", "dados-marcados": "marcados", sombra: "sombra", "truque-do-chapeu": "fintar:chapeu" }[chave];
    return acao ? this.#mexerNoLadino(acao) : undefined;
  }

  /** Negócios do Submundo: o efeito de uma magia do compêndio, na versão básica, sem concentração e com a duração original. */
  async usarSubmundo(item) {
    const fonte = this.system._source, nome = "Negócios do Submundo", uso = usosDe(fonte, SUBMUNDO), rodada = this.#usoNaRodada("ladino:submundo");
    if (!uso) return null;
    if (rodada.jaUsou) return ui.notifications.warn(`${nome}: só uma vez por rodada.`);
    const gasto = this.#gastarDoDia(SUBMUNDO, nome);
    if (!gasto) return null;
    const { secao, dados } = linhaDeItem(item), ciclo = inteiro(item.system.ciclo), arcano = temTalentoDeLadino(fonte, "trapaceiro-arcano"), numero = (c) => this.system.ficha?.numero(c) ?? 0;
    // Campeão do Submundo: os aliados marcados no mapa recebem, cada um uma vez por dia
    const marcados = temTalentoDeLadino(fonte, "campeao-do-submundo") ? this.#alvosNoMapa() : null, hoje = String(uso.linha.xtal_estado ?? "").split("|").filter(Boolean);
    const aliados = marcados?.outros.filter((a) => !hoje.includes(a.uuid)) ?? [], jaReceberam = marcados?.outros.filter((a) => hoje.includes(a.uuid)) ?? [];
    if (jaReceberam.length) ui.notifications.warn(`Campeão do Submundo: ${jaReceberam.map((a) => a.nome).join(", ")} já recebeu hoje.`);
    if (marcados && !marcados.eu && !aliados.length) return null;
    const lancada = oQueFoiLancado(dados, ciclo), nova = novaMagiaAtiva(fonte, `submundo:${slug(item.name)}`, dados, lancada, { infusao: true });
    const partes = [];
    if (nova) {
      const { dado, vezes, ...magia } = { ...nova, conc: false, sobra: 0, submundo: true, ...(marcados ? { campeao: true } : {}) };
      if (dado) magia.rodadas = (await rolarNoFoundry(dado)).total * vezes;
      if (aliados.length && podeIrParaOutros(magia)) magia.alvos = aliados;
      const antes = this.magiasAtivas.filter((a) => a.linha === magia.linha && a.nome === magia.nome);
      await this.#comecarEmMim(magia, { eu: marcados ? marcados.eu : null, antes, mdc: () => numero("int_mod") });
      await this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => !antes.some((x) => x.id === a.id)), { ...magia, id: foundry.utils.randomID(), vaga: "" }]);
      partes.push(`{{Duração=${magia.duracao}, sem concentração}}`);
    }
    if (aliados.length) partes.push(`{{Recebem=${[...(marcados.eu ? [this.name] : []), ...aliados.map((a) => a.nome)].join(", ").replace(/[{}=]/g, "")}}}`);
    await this.update({ ...gasto, ...rodada.marca, ...(aliados.length ? { [`system.rep_talento.${uso.id}.xtal_estado`]: [...hoje, ...aliados.map((a) => a.uuid)].join("|") } : {}) });
    const macro = macroDeMagia(macroCurta(dados, { versao: null, conhecida: true }), { cura: Boolean(dados.xmagias_cura), acelerada: curaAcelerada(dados), semDano: semDano(dados), gasto: 0, restante: null, versao: null,
      efeito: "", dano: dados.xmagias_dano, dadosExtras: 0 });
    const conta = contaDoLancamento(0, ajustesNoItem(ajustesDaMagia({}, dados, { reserva: null, nivel: ciclo, numero: () => 0 }), { proprios: [], cajado: false, metamagia: false }), null, { system: fonte });
    const pronta = macroAjustada(macro, conta, { dano: dados.xmagias_dano, cd: arcano ? `(10 + @{meio_nivel} + @{int_mod})` : "", atributo: arcano ? "@{int_mod}" : "", nomes: true, critico: true });
    const virtual = new FichaRoll20({ [`rep_${secao}`]: { submundo: dados } }).linha(secao, "submundo");
    return this.executarMacro(emColunas(`${pronta}${partes.join("")}{{${nome}=não é mágico: não pode ser dissipado. ${uso.atual - 1 === 1 ? "Resta 1 uso" : `Restam ${uso.atual - 1} usos`} hoje}}`), virtual, textoRecolhido(dados, null));
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Ninja (module/roll20/ninja.mjs)                                                             */
  /* ------------------------------------------------------------------------------------------ */

  /** Botões do quadro do Ninja na aba Ataques. */
  async #mexerNoNinja(acao) {
    const fonte = this.system._source, [linha, dados] = linhaDosTruques(fonte), e = estadoDoNinja(fonte), [tipo, qual = ""] = acao.split(":");
    const gravar = (novo, mais = {}) => this.update({ [`system.rep_talento.${linha}.xtal_estado`]: escreverEstado(novo), ...mais });
    const furtividade = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} {{Furtividade=[[1d20 + @{Furtividade}]]}} ${texto}`);
    if (tipo === "truque") return this.#usarTruque(qual);
    if (tipo === "golpe") return gravar({ ...e, go: !e.go });
    if (tipo === "derrubou") {
      const maximo = this.system.ficha.numero("max_usos", this.linha("talento", linha)), atual = inteiro(dados.usos_atual);
      return this.update({ [`system.rep_talento.${linha}.usos_atual`]: Math.max(atual, Math.min(maximo, atual + 1)) });
    }
    if (tipo === "fim") {
      if (qual === "inv") await this.toggleStatusEffect("invisivel", { active: false });
      return gravar({ ...e, [qual]: 0 });
    }
    if (tipo === "errou") return gravar({ ...e, esp: Math.max(0, inteiro(e.esp) - 1) });
    if (tipo === "desprevenido") return gravar({ ...e, des: !e.des });
    if (tipo === "fraqueza") {
      const mensagem = await this.executarMacro("&{template:default} {{name=Encontrar Fraqueza}} {{Percepção=[[1d20 + @{percepcao}]]}} {{CD=10 + nível da criatura}} {{Se passar=o próximo ataque corpo a corpo é um acerto crítico garantido}}");
      if (mensagem) await gravar({ ...e, fq: "s" });
      return mensagem;
    }
    if (tipo === "tempestade") {
      if (e.tem) return ui.notifications.warn("Tempestade de Shurikens: só uma vez por rodada.");
      const arma = await this.#escolherShuriken("Tempestade de Shurikens");
      if (!arma) return null;
      await gravar({ ...e, tem: true });
      return this.#atacar(arma, { ninja: { reacao: true }, texto: "{{Tempestade de Shurikens=Shuriken adicional}}" });
    }
    if (tipo === "tronco") {
      if (inteiro(e.tro) >= troncosPorCombate(fonte)) return ui.notifications.warn("Truque do Tronco: os usos deste combate acabaram.");
      await gravar({ ...e, tro: inteiro(e.tro) + 1 });
      return furtividade("Truque do Tronco", "{{Contra=a jogada de ataque que acertou você}} {{Se passar=evita o ataque e ressurge a 1,5m, em qualquer direção}}");
    }
    if (tipo === "fraco") {
      const arma = await this.#armaDaReacao("Atacar os Fracos");
      return arma ? this.#atacar(arma.id, { ninja: { reacao: true }, texto: "{{Atacar os Fracos=reação, ataque de oportunidade}}" }) : arma === null ? ui.notifications.warn("Atacar os Fracos: nenhuma arma corpo a corpo na aba Ataques.") : null;
    }
    if (tipo === "sombras") return furtividade("Mestre das Sombras", "{{Transporte=até 30m, de uma área de sombras para outra}} {{Contra=a Percepção de quem possa perceber você. Quem passar vê para onde você foi}}");
    if (tipo === "demonio") {
      if (inteiro(fonte.pv) > 0) return ui.notifications.warn("Demônio Ninja: só quando você chega a 0 ou menos PV.");
      const gasto = this.#gastarDoDia(DEMONIO, "Demônio Ninja");
      if (!gasto) return null;
      await gravar({ ...e, dem: 2, du: "" }, { ...gasto, "system.pv": 1 });
      return this.#mensagem(`${this.name}: Demônio Ninja`, ["Fica com <strong>1 PV</strong> e pode usar, como reação, 2 truques diferentes que tenha preparado."]);
    }
    if (tipo === "manto") {
      const nome = "Manto das Sombras", uso = usosDe(fonte, "talento:manto-das-sombras");
      if (uso?.atual <= 0 || inteiro(dados.usos_atual) <= 0) return ui.notifications.warn(`${nome}: ${uso?.atual <= 0 ? "o uso de hoje acabou" : "não há mais usos de Truque Ninja hoje"}.`);
      const livrou = await this.#imparavel(nome, { quantas: quantasDoManto(fonte), foraDaFuria: true, lista: CONDICOES_DO_MANTO });
      if (!livrou) return null;
      await this.update({ [`system.rep_talento.${uso.id}.usos_atual`]: uso.atual - 1, [`system.rep_talento.${linha}.usos_atual`]: inteiro(dados.usos_atual) - 1 });
      return this.executarMacro(`&{template:default} {{name=${nome}}} ${livrou} {{Truques Ninja=gastou 1 uso}}`);
    }
    if (tipo === "taticas" || tipo === "kyudan") {
      const nome = tipo === "kyudan" ? "Kyudan" : "Táticas do Clã", alvos = this.#alvosNoMapa(), int = this.system.ficha.numero("int_mod"), quantos = Math.max(0, 1 + int);
      if (!alvos?.outros.length) return ui.notifications.warn(`${nome}: marque no mapa os aliados que recebem (tecla T sobre o token) e clique de novo.`);
      if (alvos.outros.length > quantos) return ui.notifications.warn(`${nome}: no máximo ${quantos} aliado(s) (1 + INT).`);
      const gasto = this.#gastarDoDia(`talento:${slug(nome)}`, nome);
      if (!gasto) return null;
      await this.update(gasto);
      await this.#efeitoDoNinja(nome, tipo === "kyudan" ? { rodadas: 3, duracao: "3 rodadas", mdi: int } : { rodadas: 10, duracao: "1 minuto" }, alvos);
      return this.#mensagem(`${this.name}: ${nome}`, [tipo === "kyudan" ? `Atacam com INT ${int >= 0 ? "+" : ""}${int}, com armas simples e Instrumentos Mortais, por 3 rodadas.` : "Deslocamento +3m, Acrobacia e Furtividade +4 por 1 minuto.", `Recebem: ${alvos.outros.map((a) => escapar(a.nome)).join(", ")}.`]);
    }
    if (tipo === "fumaca") {
      const gasto = this.#gastarDoDia("talento:espelhos-e-fumaca", "Espelhos e Fumaça");
      if (!gasto) return null;
      await this.update(gasto);
      return furtividade("Espelhos e Fumaça", "{{Efeito=porta dimensional para você e aliados a até 6m}} {{Contra=a Percepção de quem possa perceber o grupo. Quem passar vê para onde vocês foram}}");
    }
    return null;
  }

  /** Usa um truque: um por rodada (dois com o Demônio Ninja), gasta um uso do dia e faz o que a ficha sabe fazer. */
  async #usarTruque(chave) {
    const antes = this.system._source, rodada = this.#usoNaRodada("ninja:truque"), motivo = impedeTruque(antes, chave, rodada.jaUsou), truque = TRUQUES[chave];
    if (motivo) return ui.notifications.warn(`${truque?.nome ?? "Truque"}: ${motivo}`);
    // Antes de gastar: a arma da Rajada e o efeito do Terror
    const shuriken = chave === "rajada-de-shuriken" ? await this.#escolherShuriken(truque.nome) : null;
    if (chave === "rajada-de-shuriken" && !shuriken) return null;
    const medo = chave === "terror-ninja" ? await this.#escolher(truque.nome, "Quem falhar fica", [["apavorado", "Apavorado"], ["confuso", "Confuso"]]) : "";
    if (medo === null) return null;
    const [linha, dados] = linhaDosTruques(antes), resta = inteiro(dados.usos_atual) - 1, nivel = nivelDeNinja(antes), ficha = this.system.ficha;
    await this.update({ [`system.rep_talento.${linha}.usos_atual`]: resta, [`system.rep_talento.${linha}.xtal_estado`]: escreverEstado(depoisDoTruque(antes, chave)), ...(truque.umDia ? {} : rodada.marca) });
    if (chave === "passos-do-ninja") await this.#efeitoDoNinja(truque.nome, { rodadas: null, duracao: "1 hora", pessoal: true });
    if (chave === "pipa-ninja") await this.#efeitoDoNinja(truque.nome, { rodadas: 30, duracao: "3 minutos", pessoal: true });
    if (chave === "invisibilidade-ninja") await this.toggleStatusEffect("invisivel", { active: true });
    const texto = {
      "passos-do-ninja": "{{Por 1 hora=escala paredes e teto como Patas de Aranha. Não é mágico: não pode ser dissipado}} {{Salto=role Atletismo duas vezes e some}}",
      "caminhar-da-garca": `{{Corre sobre líquidos=não protege do que o líquido causa}} {{Até o fim do dia=CD para rastrear você +${Math.floor(nivel / 2)}}}`,
      "estrepes-invisiveis": "{{Dano em quem pisar=[[1d4 + @{int_mod}]], e metade do deslocamento por um minuto}} {{Perceber=Percepção CD 30}} {{Área=um quadrado de 1,5m, a até 3m}}",
      "bomba-de-fumaca": "{{Teletransporta=até 18m}} {{Furtividade=[[1d20 + @{Furtividade}]]}} {{Contra=a Percepção de quem possa perceber você. Quem passar vê para onde você foi}}",
      "rajada-de-shuriken": "{{Três ataques=no mesmo alvo, cada acerto com +3 de dano}}",
      "falsificacao-e-intimidacao": "{{Leva um dia=cópia perfeita de um documento, com uma mensagem escondida}} {{Intimidação=[[1d20 + @{intimidacao} + 5]], sem estar presente}}",
      "invisibilidade-ninja": "{{Invisível=enquanto houver uma parede ou objeto do seu tamanho junto de você}}",
      "pipa-ninja": "{{Voo=18m por 3 minutos, a céu aberto}}",
      "ilusao-dos-espelhos": "{{Três cópias=CA +8. Quando três ataques contra você errarem, elas desaparecem}} {{Não vale=contra quem não enxerga as cópias}}",
      "terror-ninja": `{{Vontade=CD [[10 + ${Math.floor(nivel / 2)} + @{int_mod}]], oponentes a até 9m}} {{Quem falhar=${medo} por [[1d4]] rodadas}} {{Quem passar=imune por 1 hora}}`,
      "toque-da-morte": `{{Próximo ataque corpo a corpo=${this.#pontosDoToque()}, até o fim do seu próximo turno}} {{Limite=uma vez contra cada criatura}}`,
      "danca-das-sombras": "{{Clone=as suas estatísticas, com 1 PV, por 1 minuto}} {{Por turno=move-se e faz um truque ou golpe, gastando os seus usos}}",
      "atacar-os-fracos": "{{Por três rodadas=quando um aliado derruba um oponente a até 3m, use a reação para um ataque de oportunidade}}",
      shunpo: `{{Move-se=${ficha.valor("deslocamento_valor")}m, instantaneamente}} {{Ataque nesta rodada=o inimigo junto do destino conta como desprevenido}}`,
      "mudar-o-clima": "{{Clima à escolha=raio de 60m, a céu aberto, por um minuto}} {{Você, dentro da área=camuflagem (20%) e Furtividade mesmo observado}}"
    }[chave];
    const { opcoes } = await carregarCatalogo().catch(() => ({})), inteiroTeor = opcoes?.ninja?.["truques-ninja"]?.find((o) => slug(o.nome) === chave)?.texto ?? "";
    const mensagem = await this.executarMacro(`&{template:default} {{name=${truque.nome}}} ${texto} {{Truques Ninja=${truque.umDia ? "" : `${acaoDoTruque(antes)}; `}${resta === 1 ? "resta 1 uso" : `restam ${resta} usos`} hoje}}`, null,
      inteiroTeor ? `<details class="t13-texto-magia"><summary>Descrição</summary>${escapar(inteiroTeor)}</details>` : "");
    if (shuriken) for (let n = 1; n <= 3; n++) await this.#atacar(shuriken, { ninja: { rajada: true }, texto: `{{Rajada de Shuriken=ataque ${n} de 3}}` });
    return mensagem;
  }

  /** Efeito do Ninja que dura: entra no quadro Magias ativas e, com alvos, nas fichas dos aliados. */
  async #efeitoDoNinja(nome, mais, alvos = null) {
    const nova = { id: foundry.utils.randomID(), linha: `ninja:${slug(nome)}`, base: nome, nome, passos: 0, ciclo: 0, conc: false, sobra: 0, vaga: "", submundo: true, mim: alvos ? alvos.eu : true, ...(alvos ? { alvos: alvos.outros } : {}), ...mais };
    return this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => a.linha !== nova.linha), nova]);
  }

  /** A Shuriken da aba Ataques; null = não há ou desistiu. */
  async #escolherShuriken(nome) {
    const ids = armasDeShuriken(this.system._source);
    if (!ids.length) { ui.notifications.warn(`${nome}: ponha uma Shuriken na aba Ataques (equipe no Inventário).`); return null; }
    return ids.length === 1 ? ids[0] : this.#escolher(nome, "Shuriken", ids.map((id) => [id, this.system.rep_arma[id].xarma_nome]));
  }

  /** Toque da Morte: "1 ponto [...] para cada Dois Modificadores de Inteligência"; atributos temporários não contam. */
  #pontosDoToque() {
    const n = Math.max(0, Math.floor(this.system.ficha.modPermanente("int") / 2));
    return `${n} ${n === 1 ? "ponto" : "pontos"} de dano em Força, Destreza ou Constituição, à sua escolha, no lugar de PV`;
  }
  /** Macro do ataque do Toque da Morte: só a jogada, sem dano. */
  #toqueDaMorte() {
    return `&{template:default} {{name=@{xarma_nome}: Toque da Morte}} {{Resultado do Ataque=[[1d20cs>@{xarma_critico} + @{xarma_tipo} + @{xarma_ataque}]]}} {{Se acertar=${this.#pontosDoToque()}. Volta 1 por dia}}`;
  }

  /** Início do turno do Ninja. */
  async #passarRodadaDoNinja(terminou) {
    const fonte = this.system._source, linha = linhaDosTruques(fonte);
    if (!linha?.[1].xtal_estado) return;
    const { estado, terminou: acabou } = rodadaDoNinja(fonte);
    await this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado(estado) });
    terminou.push(...acabou);
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoNinja(dados, chave) {
    if (!linhaDosTruques(this.system._source)) return undefined;
    if (dados.xtal_concedido === TRUQUES_NINJA) return ui.notifications.warn("Truques Ninja: escolha o truque no quadro do Ninja, na aba Ataques.") ?? null;
    const acao = { [GOLPE_NINJA]: "golpe", [DEMONIO]: "demonio" }[dados.xtal_concedido] ?? { "truque-do-tronco": "tronco", "manto-das-sombras": "manto", "tempestade-de-shurikens": "tempestade", "encontrar-fraqueza": "fraqueza",
      "taticas-do-cla": "taticas", kyudan: "kyudan", "espelhos-e-fumaca": "fumaca", "mestre-das-sombras": "sombras" }[chave];
    return acao ? this.#mexerNoNinja(acao) : undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Ranger (module/roll20/ranger.mjs) e companheiro animal (companheiro.mjs)                     */
  /* ------------------------------------------------------------------------------------------ */

  /** Botões do quadro do Ranger na aba Ataques. */
  async #mexerNoRanger(acao) {
    const fonte = this.system._source, [linha, dados] = linhaDasPresas(fonte), e = estadoDoRanger(fonte), [tipo, qual = ""] = acao.split(":"), caminho = `system.rep_talento.${linha}`;
    const gravar = (novo, mais = {}) => this.update({ [`${caminho}.xtal_estado`]: escreverEstado(novo), ...mais });
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; }, sab = this.system.ficha.numero("sab_mod");
    const semPresa = (indice, nome = "") => { const l = String(dados.xtal_textos ?? "").split("|"); l[indice] = nome.replace(/\|/g, "/").trim(); return { [`${caminho}.xtal_textos`]: Array.from(l, (x) => x ?? "").join("|").replace(/\|+$/, "") }; };
    const doDia = async (chave, nome) => { if (restamHoje(fonte, chave, sab) <= 0) return avisar(nome, "os usos de hoje acabaram. Voltam no descanso longo."); return gastarHoje(fonte, chave); };
    const sobra = (chave) => { const n = restamHoje(this.system._source, chave, sab); return `{{Usos hoje=${n === 1 ? "resta" : "restam"} ${n}}}`; };
    if (tipo === "alvo") return gravar({ ...e, al: qual });
    if (tipo === "terreno") return gravar({ ...e, ter: !e.ter });
    if (tipo === "riscar") {
      const presa = presasDo(fonte).ativas.find((p) => p.indice === inteiro(qual));
      return presa ? gravar({ ...e, ris: [...new Set([...(e.ris ?? []), presa.nome])] }, semPresa(presa.indice)) : null;
    }
    if (tipo === "desriscar") return gravar({ ...e, ris: (e.ris ?? []).filter((_, n) => n !== inteiro(qual)) });
    if (tipo === "trocar") {
      const { ativas } = presasDo(fonte), nome = "Riscar as Presas";
      if (!ativas.length) return avisar(nome, "a lista está vazia.");
      if ((usosDe(fonte, RISCAR)?.atual ?? 0) <= 0) return avisar(nome, "o uso de hoje acabou. Volta no descanso longo.");
      const sai = await this.#escolher(nome, "Sai da lista", ativas.map((p) => [String(p.indice), p.nome]));
      const entra = sai === null ? "" : String(await this.#perguntarTexto(nome, "Entra no lugar") ?? "").trim();
      if (!entra) return null;
      await this.update({ ...semPresa(inteiro(sai), entra), ...this.#gastarDoDia(RISCAR, nome) });
      return this.#mensagem(`${this.name}: ${nome}`, [`Sai ${escapar(ativas.find((p) => p.indice === inteiro(sai)).nome)}, entra <strong>${escapar(entra)}</strong>.`]);
    }
    if (tipo === "vitima") {
      const nivel = inteiro(await this.#perguntarTexto("Lista de Vítimas", "Nível da criatura", "number"));
      if (nivel <= 0) return null;
      const pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + 2 * nivel));
      await this.update({ "system.pv": novo });
      return this.#mensagem(`${this.name}: Lista de Vítimas`, [`Recupera ${2 * nivel} PV: ${pv} → ${novo}.`]);
    }
    if (tipo === "abatida") {
      const nome = String(await this.#perguntarTexto("Forma de Sangue", "Criatura que você matou") ?? "").trim(), ja = presasDo(fonte).ativas.find((p) => slug(p.nome) === slug(nome));
      return nome ? gravar({ ...e, ris: [...new Set([...(e.ris ?? []), ja?.nome ?? nome])] }, ja ? semPresa(ja.indice) : {}) : null;
    }
    if (tipo === "lobo" || tipo === "gato") {
      const nome = `Escola do ${tipo === "lobo" ? "Lobo" : "Gato"}`, motivo = impedeEscola(fonte, tipo);
      if (motivo) return avisar(nome, motivo);
      if (tipo === "gato" && e.gat) return avisar(nome, "você já está estudando um alvo.");
      const novo = await doDia(tipo, nome);
      if (!novo) return null;
      await gravar({ ...novo, ...(tipo === "gato" ? { gat: 3 } : {}) });
      return this.executarMacro(`&{template:default} {{name=${nome}}} ${tipo === "lobo" ? "{{Ação livre=lance uma magia como parte de um ataque, sem provocar ataque de oportunidade}} {{Magia com jogada de ataque=usa a mesma jogada do seu ataque}}"
        : "{{Rodada inteira=estuda os movimentos de um alvo}} {{Nas próximas duas rodadas=se um ataque acertar esse alvo, é um acerto crítico}}"} ${sobra(tipo)}`);
    }
    if (tipo === "fim-gato") return gravar({ ...e, gat: 0 });
    if (tipo === "nao-mordeu") return gravar({ ...e, man: "" });
    if (tipo === "parou") return gravar({ ...e, man: "f" });
    if (tipo === "armadilha") {
      const novo = await doDia("armadilha", "Armadilhas");
      if (!novo) return null;
      await gravar(novo);
      return this.executarMacro(`&{template:default} {{name=Armadilha}} {{Reflexos=CD [[10 + @{meio_nivel} + @{sab_mod}]]}} {{Se falhar=[[6d6 + @{meio_nivel} + @{sab_mod}]] de perfuração ou esmagamento, ou fica imobilizada, à sua escolha}} {{Escapar=Força ou Acrobacia CD 30}} {{Encontrar=CD [[10 + @{meio_nivel} + @{sab_mod}]], só com Encontrar Armadilhas}} ${sobra("armadilha")}`);
    }
    if (tipo === "ervas") {
      const novo = await doDia("ervas", "Uso de Ervas");
      if (!novo) return null;
      await gravar(novo);
      return this.executarMacro("&{template:default} {{name=Uso de Ervas}} {{Ação padrão=você ou um aliado adjacente: cura todo o dano de habilidade e remove venenos e doenças}}");
    }
    if (tipo === "natural") {
      const nome = "Resistência Natural", uso = usosDe(fonte, "talento:resistencia-natural");
      if (!alvoDoRanger(fonte)) return avisar(nome, "só enfrentando um inimigo da Lista de Presas. Marque o alvo.");
      if (!uso || uso.atual <= 0) return avisar(nome, "o uso de hoje acabou. Volta no descanso longo.");
      const livrou = await this.#imparavel(nome, { quantas: quantasDoRanger(fonte), foraDaFuria: true, lista: CONDICOES_DO_RANGER });
      if (!livrou) return null;
      await this.update({ [`system.rep_talento.${uso.id}.usos_atual`]: uso.atual - 1 });
      return this.executarMacro(`&{template:default} {{name=${nome}}} ${livrou}`);
    }
    if (tipo === "grupo") {
      const alvos = this.#alvosNoMapa();
      if (!alvos?.outros.length) return avisar("Grupo de Caça", "marque no mapa os aliados a até 18m (tecla T sobre o token) e clique de novo.");
      await this.#efeitoDoNinja("Grupo de Caça", { rodadas: null, duracao: "enquanto estiverem a até 18m", mim: false }, alvos);
      return this.#mensagem(`${this.name}: Grupo de Caça`, [`Contra as presas da sua lista: +1 no ataque, no dano, em Percepção, Intuição e Sobrevivência; +3 contra as riscadas. Cada um liga em Modificadores.`, `Recebem: ${alvos.outros.map((a) => escapar(a.nome)).join(", ")}.`]);
    }
    if (tipo === "sangue") {
      if (e.san) return avisar("Forma de Sangue", "já está valendo.");
      const gasto = this.#gastarDoDia("talento:forma-de-sangue", "Forma de Sangue");
      if (!gasto) return null;
      await gravar({ ...e, san: MINUTO, inc: false }, gasto);
      return this.executarMacro("&{template:default} {{name=Forma de Sangue}} {{Por 1 minuto=FOR, DES e CON +8, deslocamento +6m, RE 20 e imunidades (aba Parâmetros)}} {{Todas as criaturas=contam como presas riscadas}} {{Anti-Criatura V=+4 no ataque, 4d6 de dano e vantagem nas resistências}} {{No fim=inconsciente por uma rodada}}");
    }
    if (tipo === "fim-sangue") { await gravar({ ...e, san: 0, inc: true }); return this.#fimDaFormaDeSangue(); }
    if (tipo === "vento") return gravar({ ...e, ven: !e.ven });
    if (tipo === "trofeu" && e.tro) return gravar({ ...e, trv: !e.trv });
    if (tipo === "trofeu" || tipo === "outro-trofeu") {
      const novo = await this.#escolher("Troféu do Caçador", "Feito de", TIPOS_DE_CRIATURA.map((t) => [t, t]));
      return novo ? gravar({ ...e, tro: novo, trv: false }) : null;
    }
    return null;
  }

  /** Pergunta um texto ou número; null = desistiu. */
  async #perguntarTexto(titulo, rotulo, tipo = "text") {
    try {
      return await foundry.applications.api.DialogV2.prompt({ window: { title: titulo }, content: `<label>${escapar(rotulo)}: <input type="${tipo}" name="texto"${tipo === "number" ? ' min="1"' : ""} autofocus></label>`,
        ok: { label: "Confirmar", callback: (_evento, botao) => botao.form.elements.texto.value }, rejectClose: true });
    } catch {
      return null;
    }
  }

  /** "No fim desta habilidade você fica inconsciente por 1 round": a condição entra no personagem e sai no começo do turno seguinte. */
  async #fimDaFormaDeSangue() {
    await this.#cortarPv();
    await this.toggleStatusEffect("inconsciente", { active: true });
    return this.#mensagem(`${this.name}: Forma de Sangue`, ["A forma terminou: <strong>inconsciente</strong> até o início do próximo turno."]);
  }

  /** Início do turno do Ranger. */
  async #passarRodadaDoRanger(terminou) {
    const fonte = this.system._source, linha = linhaDasPresas(fonte);
    if (!linha?.[1].xtal_estado) return;
    const antes = estadoDoRanger(fonte), { estado, terminou: acabou, mordida, desmaia, acorda } = rodadaDoRanger(fonte);
    await this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado(estado) });
    if (acorda) { await this.toggleStatusEffect("inconsciente", { active: false }); terminou.push("Inconsciente"); }
    if (desmaia && antes.san) await this.#fimDaFormaDeSangue();
    if (mordida) await this.executarMacro("&{template:default} {{name=Mordida do Mangusto}} {{Dano neste turno=[[1d8]]}} {{Para parar=ação completa e Fortitude CD [[10 + @{meio_nivel} + @{sab_mod}]]}}");
    terminou.push(...acabou);
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoRanger(dados, chave) {
    if (!linhaDasPresas(this.system._source)) return undefined;
    const acao = { [RISCAR]: "trocar", [TROFEU]: "trofeu" }[dados.xtal_concedido] ?? { "lista-de-vitimas": "vitima", "resistencia-natural": "natural", "grupo-de-caca": "grupo", "forma-de-sangue": "sangue" }[chave];
    return acao ? this.#mexerNoRanger(acao) : undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Cavaleiro (module/roll20/cavaleiro.mjs)                                                      */
  /* ------------------------------------------------------------------------------------------ */

  /** Um efeito do Orgulho do Cavaleiro: gasta o uso do dia e faz o que o texto diz. */
  async #usarOrgulho(id, dados, uso) {
    const fonte = this.system._source, chave = dados.xtal_opcao.slice(EFEITOS_DO_ORGULHO.length), nome = dados.nome, e = estadoDoCavaleiro(fonte);
    const avisar = (motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    if (!uso.reserva || uso.reserva.atual <= 0) return avisar("os usos de hoje acabaram. Voltam no descanso longo.");
    const alvos = ["confianca", "gloria", "resolucao"].includes(chave) ? this.#alvosNoMapa() : null, bonus = bonusParaAliados(fonte);
    if (["confianca", "gloria"].includes(chave) && !alvos?.outros.length) return avisar("marque no mapa os aliados a até 6m (tecla T sobre o token) e clique de novo.");
    const livre = chave === "orgulho" && e.adj && nivelDeCavaleiro(fonte) >= 10, rodada = this.#usoNaRodada("cavaleiro:orgulho-livre");
    if (livre && rodada.jaUsou) return avisar("como ação livre, só uma vez por rodada.");
    const novo = { ...e }, partes = [], rolls = [], mais = {}, cd = "Vontade CD [[10 + @{meio_nivel} + @{car_mod}]]";
    let refazer = null;
    if (chave === "resolucao") {
      // Marcado no mapa: um aliado; ninguém marcado: você mesmo. Uma vez por dia para cada um
      const aliado = alvos?.outros[0] ?? null, quem = aliado?.uuid ?? "eu", t = this._ultimoTeste;
      if ((e.res ?? []).includes(quem)) return avisar(`${aliado?.nome ?? this.name} já usou hoje. É uma vez por dia para cada um.`);
      if (!aliado && !(t && ["Fortitude", "Reflexos", "Vontade"].includes(t.nome))) return avisar("role antes a resistência que falhou, ou marque no mapa o aliado que falhou.");
      novo.res = [...(e.res ?? []), quem];
      if (aliado) partes.push(`{{Reação=${aliado.nome.replace(/[{}=]/g, "")} refaz a resistência que falhou com +4 e fica com o segundo resultado}}`);
      else refazer = t;
    }
    if (chave === "duelo") novo.due = MINUTO;
    if (chave === "integridade") novo.int = true;
    if (chave === "sangue-azul") {
      const cura = await rolarNoFoundry(curaDoSangueAzul(fonte)), pv = inteiro(fonte.pv), depois = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + cura.total));
      mais["system.pv"] = depois; rolls.push(cura.roll);
      partes.push(`{{Recupera=${cura.total} PV (${curaDoSangueAzul(fonte)}): ${pv} → ${depois}}}`);
    }
    if (["altivez", "opressao", "orgulho", "nobreza"].includes(chave)) partes.push(`{{Resistência=${cd}}}`);
    if (livre) partes.push("{{Em Formação=ação livre, uma vez por rodada}}");
    const restam = uso.reserva.atual - 1;
    await this.update({ [`system.rep_talento.${uso.reserva.id}.usos_atual`]: restam, [`system.rep_talento.${linhaDoOrgulho(fonte)[0]}.xtal_estado`]: escreverEstado(novo), ...mais, ...(livre ? rodada.marca : {}) });
    if (alvos?.outros.length && chave !== "resolucao") {
      await this.#efeitoDoNinja(nome, { rodadas: MINUTO, duracao: "1 minuto, a até 6m", bonus, mim: false }, { ...alvos, eu: false });
      partes.push(`{{Recebem +${bonus} ${chave === "gloria" ? "na CA e nas resistências" : "no ataque e no dano"}=${alvos.outros.map((a) => a.nome).join(", ").replace(/[{}=]/g, "")}}}`);
    }
    if (refazer) {
      const r = await rolarNoFoundry(`${refazer.formula} + 4`);
      this._ultimoTeste = null;
      return this.#mensagem(`${this.name}: ${nome}`, [`${escapar(refazer.nome)}: antes ${refazer.total}, agora <span class="t13-rolagem">${r.total}</span> (com +4).`, `Vale o segundo resultado. Orgulho do Cavaleiro: ${restam === 1 ? "resta 1 uso" : `restam ${restam} usos`} hoje.`], [r.roll]);
    }
    return this.executarMacro(`&{template:default} {{name=${nome}}} ${partes.join(" ")} {{Usos por dia=gastou 1, ${restam === 1 ? "resta" : "restam"} ${restam}}} {{@{descricao}}}`, this.linha("talento", id));
  }

  /** Botões do quadro do Cavaleiro na aba Ataques. */
  async #mexerNoCavaleiro(acao) {
    const fonte = this.system._source, [linha] = linhaDoOrgulho(fonte), e = estadoDoCavaleiro(fonte), [tipo, qual = ""] = acao.split(":"), car = this.system.ficha.numero("car_mod");
    const gravar = (novo, mais = {}) => this.update({ [`system.rep_talento.${linha}.xtal_estado`]: escreverEstado(novo), ...mais });
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    const chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`);
    if (tipo === "botao" && ["mon", "fla", "adj", "tre"].includes(qual)) return gravar({ ...e, [qual]: !e[qual], ...(qual === "tre" && !e.tre ? { fla: true } : qual === "fla" && e.fla ? { tre: false } : {}) });
    if (tipo === "fim-duelo") return gravar({ ...e, due: 0 });
    if (tipo === "fim-integridade") return gravar({ ...e, int: false });
    if (tipo === "orgulho") {
      const opcao = Object.entries(this.system.rep_talento).find(([, t]) => t.xtal_opcao === `${EFEITOS_DO_ORGULHO}${qual}`);
      return opcao ? this.#usarOpcao(...opcao) : null;
    }
    if (tipo === "repetir") {
      const nome = "Lorde Governante", t = this._ultimoTeste;
      if (!t || !Object.values(NOMES_DAS_PERICIAS).includes(t.nome)) return avisar(nome, "role antes o teste de perícia que quer repetir.");
      if (!restamAoLorde(fonte, "rep", car)) return avisar(nome, "os usos de hoje acabaram. Voltam no descanso longo.");
      const r = await rolarNoFoundry(t.formula);
      await gravar(gastarDoLorde(fonte, "rep"));
      this._ultimoTeste = null; // repete uma vez só
      return this.#mensagem(`${this.name}: ${nome}`, [`${escapar(t.nome)}: ${t.total} e ${r.total}. Fica com <span class="t13-rolagem">${Math.max(t.total, r.total)}</span>.`], [r.roll]);
    }
    if (tipo === "vida") {
      const nome = "Vida Longa ao Rei", uso = usosDe(fonte, "talento:vida-longa-ao-rei");
      if (!uso || uso.atual <= 0) return avisar(nome, "o uso de hoje acabou. Volta no descanso longo.");
      const livrou = await this.#imparavel(nome, { quantas: quantasDoCavaleiro(fonte), foraDaFuria: true, lista: CONDICOES_DO_CAVALEIRO });
      if (!livrou) return null;
      await this.update({ [`system.rep_talento.${uso.id}.usos_atual`]: uso.atual - 1 });
      return chat(nome, `{{Reação=com um aliado adjacente}} ${livrou}`);
    }
    // Os que só gastam o uso e avisam a mesa
    const avisos = {
      protejam: ["talento:me-protejam", "Me Protejam!", "{{Reação=o dano que derrubaria você vai para um aliado adjacente}}"],
      fluxo: ["talento:comandar-o-fluxo", "Comandar o Fluxo", "{{Reação=o aliado que errou o ataque ou falhou na perícia repete a rolagem}}"],
      formacao: ["talento:formacao-inquebravel", "Formação Inquebrável", "{{Quantos=até [[@{car_mod}]] aliados e você}} {{Pontos de vida=somem os PV de todos no início do combate. O total é de todos, e ninguém cai até ele acabar}}"]
    }[tipo];
    if (avisos) {
      const gasto = this.#gastarDoDia(avisos[0], avisos[1]);
      if (!gasto) return null;
      await this.update(gasto);
      const { atual } = usosDe(this.system._source, avisos[0]);
      return chat(avisos[1], `${avisos[2]} {{Usos hoje=${atual === 1 ? "resta" : "restam"} ${atual}}}`);
    }
    if (tipo === "liderar") {
      const nome = "Liderar pelo Exemplo", pericias = Object.entries(NOMES_DAS_PERICIAS).filter(([k]) => FICHA.macros[`:teste_${k.replace(/-/g, "_")}`]);
      if ((usosDe(fonte, "talento:liderar-pelo-exemplo")?.atual ?? 0) <= 0) return avisar(nome, "os usos de hoje acabaram. Voltam no descanso longo.");
      const pericia = await this.#escolher(nome, "Perícia em que o aliado falhou", pericias);
      if (!pericia) return null;
      await this.update(this.#gastarDoDia("talento:liderar-pelo-exemplo", nome));
      await chat(nome, "{{Reação=o aliado usa o resultado deste teste no lugar do dele}}");
      return this.rolarBotao(`:teste_${pericia.replace(/-/g, "_")}`);
    }
    if (tipo === "sacrificio") {
      const nome = "Sacrifício da montaria", m = montariaDe(fonte, { pvMax: this.system.ficha.numero("pv_max") });
      if (!m) return null;
      if (m.pv <= 0) return avisar(nome, `${m.nome} está com 0 PV ou menos.`);
      const gasto = this.#gastarDoDia("talento:protecao-do-cavaleiro", nome);
      if (!gasto) return null;
      const metade = Math.floor(m.pvMax / 2), pv = inteiro(fonte.pv), depois = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + metade));
      await this.update({ ...gasto, "system.pv": depois, [`system.rep_talento.${m.id}.xtal_estado`]: JSON.stringify(mudarCompanheiro(fonte, "pv", m.pv - metade, m.id)) });
      return this.#mensagem(`${this.name}: ${nome}`, [`${escapar(m.nome)} perde ${metade} PV: ${m.pv} → ${m.pv - metade}.`, `Você recupera ${metade} PV: ${pv} → ${depois}.`]);
    }
    if (tipo === "destruidor") {
      const aliado = aliadosAtivos(fonte).find((a) => a.dano);
      return aliado ? chat("Aliado Destruidor", `{{Ação livre=[[${aliado.dano}]] de energia num alvo a até 9m}}${aliado.mestre ? " {{Ou em área=[[6d6]] de energia, 6m de raio, a até 18m}}" : ""}`) : null;
    }
    if (tipo === "aliado") {
      const i = inteiro(qual), ligados = e.ala ?? [];
      if (!e.ald?.[i]) return avisar("Aliados", "escolha antes o tipo.");
      const ala = ligados.includes(i) ? ligados.filter((x) => x !== i) : [...ligados, i], limite = limiteDeAliados(this.system.ficha.numero("car"));
      if (ala.length > ligados.length && ala.length > limite) return avisar("Aliados", limite ? `o seu Carisma permite ${limite} ao mesmo tempo. Dispense um antes.` : "é preciso Carisma 10 ou mais.");
      return gravar({ ...e, ala });
    }
    return null;
  }

  /** Campos do quadro: "ali" (aliados no combate), "mag" (magia do Lorde Governante) e "ald:<n>" (tipo do aliado). */
  mudarCavaleiro(chave, valor) {
    const linha = linhaDoOrgulho(this.system._source), e = estadoDoCavaleiro(this.system._source), [campo, n] = String(chave).split(":");
    if (!linha) return null;
    const novo = { ...e };
    if (campo === "ali") novo.ali = Math.max(0, inteiro(valor));
    else if (campo === "mag") novo.mag = String(valor);
    else if (campo === "ald") {
      novo.ald = Array.from({ length: 6 }, (_, i) => (i === inteiro(n) ? String(valor) : e.ald?.[i] ?? ""));
      if (!valor) novo.ala = (e.ala ?? []).filter((x) => x !== inteiro(n));
    } else return null;
    return this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado(novo) });
  }

  /** Aliados no combate: os outros combatentes do mesmo lado (disposição do token). */
  contarAliados(combate) {
    const todos = [...combate.combatants], meu = todos.find((c) => c.actorId === this.id), lado = meu?.token?.disposition;
    if (!meu || lado === undefined || nivelDeCavaleiro(this.system._source) < 3) return null;
    const n = todos.filter((c) => c !== meu && c.token?.disposition === lado).length;
    return n === inteiro(estadoDoCavaleiro(this.system._source).ali) ? null : this.mudarCavaleiro("ali", n);
  }

  /** Lorde Governante (16º): "lançar esta magia como se fosse um clérigo uma vez por dia sem gastar PMs". */
  async lancarMagiaDoLorde(item) {
    const fonte = this.system._source;
    if (!restamAoLorde(fonte, "mag")) return null;
    return this.#lancarSemReserva(item, { chave: "lorde", cd: "(10 + @{meio_nivel} + @{sab_mod})", atributo: "sab_mod", fim: "{{Lorde Governante=como um clérigo, sem gastar PM. Volta no descanso longo}}",
      gastar: () => this.update({ [`system.rep_talento.${linhaDoOrgulho(fonte)[0]}.xtal_estado`]: escreverEstado(gastarDoLorde(fonte, "mag")) }) });
  }

  /** Magia do compêndio lançada por uma habilidade, sem PM e sem estar na ficha. gastar: o custo da habilidade, depois de achar vaga de concentração. */
  async #lancarSemReserva(item, { chave, cd, atributo, fim, gastar, maisDados = 0, versao = null, soEmMim = false }) {
    const fonte = this.system._source, { secao, dados } = linhaDeItem(item), ciclo = versao?.pm ?? inteiro(item.system.ciclo), partes = [];
    if (maisDados) dados.xmagias_dano = somarDadosDeDano(dados.xmagias_dano, maisDados);
    const nova = novaMagiaAtiva(fonte, `${chave}:${slug(item.name)}`, dados, oQueFoiLancado(dados, ciclo, versao)), lugar = nova ? await this.#vagaDaMagia(nova) : null;
    if (nova && !lugar) return null;
    await gastar();
    if (nova) {
      const { dado, vezes, ...magia } = nova, saem = this.magiasAtivas.filter((a) => lugar.sai.includes(a.id));
      if (dado) magia.rodadas = (await rolarNoFoundry(dado)).total * vezes;
      const ficam = lugar.sai.reduce((l, sai) => quebrarConcentracao(l, sai).filter((a) => a.id !== sai || a.nome !== magia.nome), this.magiasAtivas);
      const alvos = !soEmMim && comecaEmMim(magia) !== null && podeIrParaOutros(magia) ? this.#alvosNoMapa() : null;
      if (alvos?.outros.length) magia.alvos = alvos.outros;
      await this.#comecarEmMim(magia, { eu: soEmMim ? true : alvos ? alvos.eu : null, antes: saem, mdc: () => this.system.ficha.numero(atributo) });
      await this.#guardarMagiasAtivas([...ficam, { ...magia, id: foundry.utils.randomID(), vaga: lugar.vaga }]);
      const encerrou = saem.filter((a) => a.nome !== magia.nome).map((a) => a.nome).join(", ");
      if (encerrou) partes.push(`{{Concentração=encerrou ${encerrou}}}`);
    }
    // Frasco Escarlate: só em você, sem CD (usuário, 31/12/2026)
    const curta = macroCurta(dados, { versao, conhecida: true });
    const macro = macroDeMagia(soEmMim ? curta.replace(/\{\{CD: \[\[@\{magia_cd\}\]\][^{}]*\}\}/g, "") : curta, { cura: Boolean(dados.xmagias_cura), acelerada: curaAcelerada(dados), semDano: semDano(dados), gasto: 0, restante: null, versao,
      efeito: "", dano: dados.xmagias_dano, dadosExtras: 0 });
    const conta = contaDoLancamento(0, ajustesNoItem(ajustesDaMagia({}, dados, { reserva: null, nivel: ciclo, numero: () => 0 }), { proprios: [], cajado: false, metamagia: false }), null, { system: fonte });
    const pronta = macroAjustada(macro, conta, { dano: versao?.dano || dados.xmagias_dano, cd, atributo: `@{${atributo}}`, nomes: true, critico: true });
    const virtual = new FichaRoll20({ [`rep_${secao}`]: { lorde: dados } }).linha(secao, "lorde");
    return this.executarMacro(emColunas(`${pronta}${partes.join("")}${fim}`), virtual, textoRecolhido(dados, versao));
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Artífice (module/roll20/artifice.mjs e automato.mjs)                                        */
  /* ------------------------------------------------------------------------------------------ */

  #gravarArtifice(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoArtifice(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }
  #gravarAutomato(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoAutomato(this.system._source)[0]}.xtal_estado`]: JSON.stringify(novo), ...mais });
  }

  /** Campos do Artífice: magia do Frasco (fra) e calculadora de fabricação (cp = preço, ct = "m" mágico). */
  mudarArtifice(campo, valor) {
    const fonte = this.system._source;
    if (!["fra", "cp", "ct"].includes(campo) || !linhaDoArtifice(fonte)) return null;
    return this.#gravarArtifice({ ...estadoDoArtifice(fonte), [campo]: String(valor ?? "").trim() });
  }

  /** Modificação do autômato: instala, troca de nível ou tira. */
  #instalarNoAutomato(id, valor) {
    const { aviso, mod } = instalar(this.system._source, id, valor);
    if (aviso) { ui.notifications.warn(aviso); this.sheet?.render(); return null; }
    return this.#gravarAutomato({ ...estadoDoAutomato(this.system._source), mod });
  }

  /** O autômato foi destruído: atordoado por 1d4 rodadas. */
  async #atordoarOArtifice() {
    if (!automatosDestruidos(this.system._source)) return null;
    const r = await rolarNoFoundry("1d4");
    await this.#gravarAutomato({ ...estadoDoAutomato(this.system._source), ato: r.total });
    await this.toggleStatusEffect("atordoado", { active: true });
    return this.#mensagem("Companheiro Autômato destruído", [`${escapar(this.name)} fica atordoado por <span class="t13-rolagem">${r.total}</span> ${r.total === 1 ? "rodada" : "rodadas"}.`], [r.roll]);
  }

  async #passarRodadaDoAutomato(terminou) {
    const linha = linhaDoAutomato(this.system._source);
    if (!linha?.[1].xtal_estado) return;
    const { estado, terminou: acabou, livre } = rodadaDoAutomato(this.system._source);
    if (JSON.stringify(estado) !== JSON.stringify(estadoDoAutomato(this.system._source))) await this.#gravarAutomato(estado);
    if (livre) await this.toggleStatusEffect("atordoado", { active: false });
    terminou.push(...acabou);
  }

  /** Ataques e modificações ativas do autômato. c: automatoDe. */
  async #usarOAutomato(c, tipo, qual, nome, mais) {
    const avisar = (t) => { ui.notifications.warn(t); return null; }, chat = (titulo, texto) => this.executarMacro(`&{template:default} {{name=${nome}: ${titulo}}} ${texto}`), e = estadoDoAutomato(this.system._source);
    const golpe = (titulo, g, dado, fim = "", rotulo = "Ataque") => chat(titulo, `{{${rotulo}=[[1d20 ${mais(g.ataque.total)}]]}} {{Dano=[[${dado} ${mais(g.dano.total)}]]}}${fim}`);
    // Com Ele Vive!, o outro autômato continua livre
    const preso = ["armadura", "escudo"].includes(c.modo) && !(c.segunda?.pv > 0) && qual !== c.modo && !(c.modo === "armadura" && tipo === "comp-atacar");
    if (preso) return avisar(`${c.nome}: em ${MODIFICACOES[c.modo].nome}, ele não age. Desligue antes.`);
    if (tipo === "comp-atacar") return golpe("pancada", c, c.dado);
    if (tipo === "comp-tiro") return c.tiro ? golpe("Disparador", c.tiro, c.tiro.dado, ` {{Crítico=${c.tiro.critico}}}`) : null;
    if (tipo !== "comp-usar") return null;
    if (qual === "sentinela") {
      if (inteiro(e.sen)) { const { sen, ...resto } = e; return this.#gravarAutomato(resto); }
      await this.#gravarAutomato({ ...e, sen: 3 });
      return chat("Sentinela Blindado", "{{Barreira=3m em volta dele, até 3 rodadas}} {{Dano dos aliados dentro=vai para o autômato}} {{Para manter=a ação de movimento dele, toda rodada}}");
    }
    const m = MODIFICACOES[qual];
    if (!m?.ativa || !e.mod?.[qual]) return null;
    // Sair de um modo é de graça
    if (m.modo && c.modo === qual) { const { modo, mr, ...resto } = e; return this.#gravarAutomato(resto); }
    if (c.modo === "veiculo" && !m.modo) return avisar(`${c.nome}: em Modo Veículo, só as modificações passivas funcionam.`);
    const ocupado = m.modo ? pecaNoLugar(this.system._source, qual) : "";
    if (ocupado) return avisar(`${m.nome}: você já usa ${ocupado}. Tire antes, no Inventário ou em Parâmetros.`);
    const resta = usosDaModificacao(c.nivel, e, qual);
    let gasto = 1;
    if (qual === "varinhas" && resta > 0) gasto = inteiro(await this.#perguntarNumero(m.nome, "Ciclo da magia da varinha"));
    if (gasto <= 0) return null;
    if (gasto > resta) return avisar(`${m.nome}: ${resta ? `só há ${resta} ${resta === 1 ? "uso" : "usos"} hoje` : "os usos de hoje acabaram"}. Voltam no descanso longo.`);
    await this.#gravarAutomato({ ...e, u: { ...e.u, [qual]: inteiro(e.u?.[qual]) + gasto }, ...(m.modo ? { modo: qual, mr: qual === "armadura" ? 10 : 0 } : {}) });
    const aco = c.aco ? ` + ${c.aco}` : "", fim = ` {{Usos hoje=${resta - gasto === 1 ? "resta 1" : `restam ${resta - gasto}`}}}`;
    const rolam = {
      canhao: () => chat(m.nome, `{{Dano de essência=[[8d10${aco}]]}} {{Área=linha de 30m}} {{Teste=Reflexos CD ${c.cd}}} {{Recarregar=[[1d4+1]] rodadas}}${fim}`),
      eletrificar: () => chat(m.nome, `{{Dano de eletricidade=[[3d8 + ${c.nivel}${aco}]]}} {{Reação=em quem tocar nele, mesmo com um ataque corpo a corpo}}${fim}`),
      raio: () => chat(m.nome, `{{Toque à distância=[[1d20 ${mais(c.raio.total)}]]}} {{Dano de fogo=[[4d6 + ${c.nivel}${aco}]]}} {{Alcance=30m}}${fim}`),
      pulso: () => chat(m.nome, `{{Alvos=criaturas vivas a até 6m}} {{Teste=Fortitude CD ${c.cd}}} {{Se falhar=atordoado por [[1d4+1]] rodadas}}${fim}`),
      punho: () => golpe(m.nome, c.punho, c.dado, ` {{Alcance=9m}}${fim}`, "Ataque à distância"),
      deteccao: () => chat(m.nome, `{{Efeito=${e.det || "escolha a magia no cartão dele"}}}${fim}`),
      varinhas: () => chat(m.nome, `{{Varinha=lance pelo Inventário: os PM dela saem normalmente}} {{Toque à distância=usa a Destreza dele}}${fim}`)
    };
    return rolam[qual] ? rolam[qual]() : chat(m.nome, `{{Efeito=${m.texto}}}${fim}`);
  }

  /** Botões do quadro do Artífice na aba Ataques. */
  async #mexerNoArtifice(acao) {
    const fonte = this.system._source, e = estadoDoArtifice(fonte), [tipo, qual = ""] = acao.split(":"), int = this.system.ficha.numero("int_mod");
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; }, chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`), armas = (filtro) => Object.entries(fonte.rep_arma ?? {}).filter(([, a]) => filtro(a)).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0)).map(([k, a]) => [k, a.xarma_nome || "Arma sem nome"]);
    if (tipo === "fim") { const { [qual]: _, ...resto } = e; if (qual === "afi") delete resto.afa; return this.#gravarArtifice(resto); }
    if (tipo === "pancada") return this.mexerReserva(linhaDoAutomato(fonte)?.[0], "comp-atacar");
    if (tipo === "homunculo") return this.#gravarArtifice({ ...e, sem: !e.sem });
    if (tipo === "aco") return this.#gravarArtifice({ ...e, aco: { 0: 3, 3: 6, 6: 0 }[bonusDoAco(fonte)] });
    if (tipo === "dias") {
      const formula = diasDoItemMagico(fonte);
      return formula ? chat("Fabricar item mágico", `{{Dias=[[${formula}]]}}`) : null;
    }
    if (tipo === "afie") {
      const nome = "Afie Antes de Usar", maximo = maximoDeAfiar(int), reserva = Object.entries(fonte.rep_pms ?? {}).find(([, l]) => l.xpm_classe === "artifice"), pm = inteiro(reserva?.[1].xpm_atual), lista = armas((a) => a.xarma_tipo === "@{ataque_cac}");
      if (!maximo) return avisar(nome, "o máximo é INT − 3. Com a sua Inteligência, não há bônus.");
      if (!lista.length) return avisar(nome, "não há arma corpo a corpo na aba Ataques.");
      if (pm <= 0) return avisar(nome, "não há PM de Artífice.");
      const arma = lista.length === 1 ? lista[0][0] : await this.#escolher(nome, "Arma", lista);
      const teto = Math.min(maximo, pm), gasto = arma ? inteiro(teto === 1 ? 1 : await this.#escolher(nome, "PM (+1 de dano cada)", Array.from({ length: teto }, (_, x) => [String(teto - x), String(teto - x)]))) : 0;
      if (!gasto) return null;
      await this.#gravarArtifice({ ...e, afi: gasto, afa: arma }, { [`system.rep_pms.${reserva[0]}.xpm_atual`]: pm - gasto });
      return chat(nome, `{{${escapar(lista.find(([k]) => k === arma)[1]).replace(/[{}|@[\]=]/g, "")}=+${gasto} de dano até o fim da cena}} {{PM=${gasto}, ${pm - gasto === 1 ? "resta" : "restam"} ${pm - gasto}}}`);
    }
    if (tipo === "oficina") {
      const nome = "Oficina de Campo", pecas = [["armadura", fonte.armadura_equipado && "Armadura"], ["escudo", fonte.escudo_equipado && "Escudo"]].filter(([, t]) => t), lista = [...armas(() => true), ...pecas];
      if (!lista.length) return avisar(nome, "não há arma, armadura ou escudo em uso.");
      const peca = await this.#escolher(nome, "Sua peça", lista);
      if (!peca) return null;
      await this.#gravarArtifice({ ...e, ofi: peca });
      return chat(nome, `{{Quando=num descanso curto, vale por um dia}} {{Você=${["armadura", "escudo"].includes(peca) ? `penalidade 1 menor: ${peca}` : `+1 no ataque com ${escapar(lista.find(([k]) => k === peca)[1]).replace(/[{}|@[\]=]/g, "")}`}}} {{Cada membro do grupo=escolhe uma arma (+1 no ataque), ou armadura ou escudo (penalidade 1 menor)}}`);
    }
    if (tipo === "improviso") {
      const gasto = this.#gastarDoDia(IMPROVISO, "Improviso Mágico");
      if (!gasto) return null;
      await this.update(gasto);
      return chat("Improviso Mágico", "{{Ação livre=um item alquímico ou poção pronto na hora}} {{Custo=metade do preço, sem teste de Ofício}} {{Dura=até o fim da cena}}");
    }
    if (tipo === "construtos" || tipo === "frasco") {
      const frasco = tipo === "frasco", nome = frasco ? "Frasco Escarlate" : "Controlar Construtos", m = frasco ? curasAte(cicloDoFrasco(fonte)).find((x) => x.id === e.fra) ?? null : achadaNaForja("Dominação Total");
      if (frasco && !cicloDoFrasco(fonte)) return null;
      if (frasco && !m) return avisar(nome, "escolha a magia no quadro do Artífice, na aba Ataques.");
      const gasto = this.#gastarDoDia(frasco ? FRASCO : CONSTRUTOS, nome);
      if (!gasto) return null;
      const compendio = await game.packs.get("tormenta13.magias").getDocuments(), item = noCompendio(compendio, m.base, m.tradicao, m.versao ? null : m.ciclo);
      if (!item) return avisar(nome, `${m.base} não está no compêndio de magias.`);
      const versao = m.versao ? versoesDaMagia(linhaDeItem(item).dados, await carregarIndiceDeMagias().catch(() => ({}))).find((v) => v.nome === m.versao && v.pm === m.ciclo) ?? null : null;
      return this.#lancarSemReserva(item, { chave: `artifice-${tipo}`, cd: "(10 + @{meio_nivel} + @{int_mod})", atributo: "int_mod", versao, soEmMim: frasco, gastar: () => this.update(gasto),
        fim: frasco ? "{{Frasco Escarlate=ação de movimento, só em você, sem gastar PM. Volta no descanso longo}}" : "{{Controlar Construtos=só em construtos, sem gastar PM}}" });
    }
    return null;
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoArtifice(dados, chave) {
    if (!linhaDoArtifice(this.system._source)) return undefined;
    const acao = dados.xtal_concedido ? { [IMPROVISO]: "improviso", [CONSTRUTOS]: "construtos" }[dados.xtal_concedido] : { "frasco-escarlate": "frasco", "afie-antes-de-usar": "afie", "oficina-de-campo": "oficina" }[chave];
    return acao && (dados.xtal_concedido || temTalentoDeArtifice(this.system._source, chave)) ? this.#mexerNoArtifice(acao) : undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Cruzado (module/roll20/cruzado.mjs)                                                         */
  /* ------------------------------------------------------------------------------------------ */

  #gravarCruzado(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoCruzado(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Caixinha do cartão da arma. Uma arma por vez; duas com Arte da Guerra. */
  marcarArmaSagrada(id, ligar) {
    return this.system._source.rep_arma?.[id] ? this.update(marcarSagrada(this.system._source, id, ligar)) : null;
  }

  /** Cura a própria ficha até o máximo; devolve o que passou. */
  async #curarCruzado(nome, valor, { rolls = [], detalhe = "", fim = null } = {}) {
    const pv = inteiro(this.system._source.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + Math.max(0, valor))), passou = Math.max(0, valor - (novo - pv));
    if (novo !== pv) await this.update({ "system.pv": novo });
    const linhas = [`${escapar(this.name)} recupera <span class="t13-rolagem">${novo - pv}</span> PV (${pv} → ${novo})${detalhe}.`];
    if (fim) linhas.push(...await fim(passou));
    return this.#mensagem(nome, linhas, rolls);
  }

  async #passarRodadaDoCruzado(terminou) {
    const fonte = this.system._source;
    if (!linhaDoCruzado(fonte)?.[1].xtal_estado) return;
    if (consagrado(fonte)) await this.#mensagem(`${this.name}: Consagração`, textoDaConsagracao(fonte));
    const { estado, terminou: acabou } = rodadaDoCruzado(fonte);
    if (escreverEstado(estado) !== escreverEstado(estadoDoCruzado(fonte))) await this.#gravarCruzado(estado);
    terminou.push(...acabou);
  }

  /** Santificação e Força na Adversidade, depois de lançar uma magia pessoal. */
  async #santificar(lancada) {
    const fonte = this.system._source, s = linhaDoCruzado(fonte) ? santificacao(fonte, lancada) : null;
    if (!s) return;
    const tinha = inteiro(fonte.pv_temp), novo = somarPvTemporarios(tinha, s.pv, this.system.ficha.numero("pv_max"));
    await this.#gravarCruzado(s.dano ? { ...estadoDoCruzado(fonte), adv: s.dano } : estadoDoCruzado(fonte), novo === tinha ? {} : { "system.pv_temp": novo });
    await this.#mensagem(`${this.name}: Santificação`, [`PV temporários: +${novo - tinha} (total ${novo}).`, ...(s.dano ? [`Força na Adversidade: +${s.dano} de dano no próximo ataque.`] : [])]);
  }

  /** Decreto Sagrado: um ataque por alvo; cada Canalizar Destruição gasta 1 uso. */
  async #decretoSagrado() {
    const fonte = this.system._source, nome = "Decreto Sagrado", avisar = (motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    if (!consagrado(fonte)) return avisar("precisa da Consagração ativa.");
    const armas = armasSagradas(fonte).filter(([, a]) => a.xarma_tipo === "@{ataque_cac}");
    if (!armas.length) return avisar("marque Arma Sagrada numa arma corpo a corpo.");
    const id = armas.length === 1 ? armas[0][0] : await this.#escolher(nome, "Arma", armas.map(([k, a]) => [k, a.xarma_nome || "Arma sem nome"]));
    const alvos = id ? inteiro(await this.#escolher(nome, "Alvos dentro da Consagração", [1, 2, 3, 4].map((x) => [String(x), String(x)]))) : 0;
    if (!alvos) return null;
    const usos = usosDe(fonte, CANALIZAR_DESTRUICAO)?.atual ?? 0, maximo = Math.min(alvos, usos);
    const quantos = maximo ? await this.#escolher(nome, "Ataques com Canalizar Destruição (1 uso cada)", Array.from({ length: maximo + 1 }, (_, x) => [String(maximo - x), String(maximo - x)])) : "0";
    if (quantos === null) return null;
    let ultima = null;
    for (let i = 0; i < alvos; i++) ultima = await this.#atacar(id, { canaliza: i < inteiro(quantos), texto: `{{Decreto Sagrado=alvo ${i + 1} de ${alvos}}}` });
    return ultima;
  }

  /** Botões do quadro do Cruzado na aba Ataques. */
  async #mexerNoCruzado(acao) {
    const fonte = this.system._source, e = estadoDoCruzado(fonte), [tipo, qual = ""] = acao.split(":"), numero = (c) => this.system.ficha.numero(c), sab = numero("sab_mod"), nivel = nivelDeCruzado(fonte);
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; }, chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`);
    const doDia = (k, nome) => (e.u?.[k] ? avisar(nome, "o uso de hoje acabou. Volta no descanso longo.") : { ...e, u: { ...e.u, [k]: 1 } }), veste = armaduraSagradaEmUso(fonte), semArmadura = (nome) => avisar(nome, "precisa da Armadura Sagrada ligada e vestida.");
    const cinzas = `{{Das Cinzas às Cinzas=Fortitude CD ${10 + numero("meio_nivel") + sab}. Se falhar: até o 5º nível, morre; do 6º ao 14º, paralisado por [[1d4+1]] rodadas; do 15º em diante, atordoado por [[1d3]] rodadas. Se passar: cego por 1 rodada. Depois, imune por 24 horas}}`;
    if (tipo === "fim") { const { [qual]: _, ...resto } = e; return this.#gravarCruzado(resto); }
    if (tipo === "armadura") return nivel >= 4 ? this.#gravarCruzado({ ...e, arm: !e.arm }) : null;
    if (tipo === "decreto") return this.#decretoSagrado();
    if (tipo === "canalizar") {
      const nome = "Canalizar Destruição";
      if (e.can) return this.#gravarCruzado({ ...e, can: false });
      if (!armasSagradas(fonte).length) return avisar(nome, "marque Arma Sagrada no cartão de uma arma.");
      if ((usosDe(fonte, CANALIZAR_DESTRUICAO)?.atual ?? 0) <= 0) return avisar(nome, "os usos de hoje acabaram. Voltam no descanso longo.");
      if (e.ja) return avisar(nome, "já foi usado nesta rodada. Volta no seu próximo turno (Passar turno, fora do combate do Foundry).");
      return this.#gravarCruzado({ ...e, can: true });
    }
    if (tipo === "consagrar") {
      if (consagrado(fonte)) return avisar("Consagração", "já está ativa.");
      const gasto = this.#gastarDoDia(CONSAGRACAO, "Consagração"), rodadas = duracaoDaConsagracao(fonte);
      if (!gasto) return null;
      await this.#gravarCruzado({ ...e, con: rodadas }, gasto);
      return chat("Consagração", `{{Dura=${rodadas === 100 ? "10 minutos" : "1 minuto"}}} {{No começo de cada turno seu=${textoDaConsagracao(this.system._source).join(" ").replace(/<\/?strong>/g, "**")}}}${temTalentoDeCruzado(fonte, "das-cinzas-as-cinzas") ? ` ${cinzas}` : ""}`);
    }
    if (tipo === "cinzas") return chat("Das Cinzas às Cinzas", cinzas);
    if (tipo === "recuperar") {
      const nome = "Armadura Sagrada";
      if (!veste) return semArmadura(nome);
      if (inteiro(fonte.pv) > 0) return avisar(nome, "só quando você cai a 0 PV ou menos.");
      const novo = doDia("arm", nome);
      if (!novo) return null;
      await this.#gravarCruzado(novo);
      const formula = `${tabelaDaArmadura(nivel).cura} + ${sab}`, r = await rolarNoFoundry(formula);
      return this.#curarCruzado(nome, r.total, { rolls: [r.roll], detalhe: ` <small>${r.total} em ${formula}</small>` });
    }
    if (tipo === "aspecto") {
      const nome = "Aspecto da Guerra", dano = inteiro(await this.#perguntarNumero(nome, "Dano sofrido"));
      if (dano <= 0) return null;
      const pms = Object.entries(fonte.rep_pms ?? {}).map(([id, l]) => ({ id, atual: inteiro(l.xpm_atual), classe: l.xpm_classe })), tinha = inteiro(fonte.pv), temp = Math.max(0, inteiro(fonte.pv_temp)), r = aspectoDaGuerra({ pv: tinha, temp, pms }, dano);
      await this.update({ "system.pv": r.pv, ...(r.temp === temp ? {} : { "system.pv_temp": r.temp }), ...Object.fromEntries(Object.entries(r.gastos).map(([id, v]) => [`system.rep_pms.${id}.xpm_atual`, v])) });
      return this.#mensagem(nome, [`${dano} de dano: PV ${tinha} → ${r.pv}${r.temp === temp ? "" : `, PV temporários ${temp} → ${r.temp}`}.`, r.pm ? `PM gastos no lugar dos PV: ${r.pm}.` : "O dano não chegou a deixar você com menos de 1 PV: nenhum PM gasto."]);
    }
    if (tipo === "inquisidor") {
      const nome = "Inquisidor Incansável", tenho = DO_INQUISIDOR.filter((c) => this.condicoesAtivas().has(c)), limite = limiteDoInquisidor(fonte), saem = [];
      if (!veste) return semArmadura(nome);
      const novo = doDia("inq", nome);
      if (!novo) return null;
      if (!tenho.length) return avisar(nome, "você não tem nenhuma condição da lista.");
      if (tenho.length <= limite) saem.push(...tenho);
      else for (let i = 0; i < limite; i++) {
        const c = await this.#escolher(nome, limite > 1 ? `Condição a remover (${i + 1} de ${limite})` : "Condição a remover", tenho.filter((x) => !saem.includes(x)).map((x) => [x, CONDICOES[x].nome]));
        if (c === null) return null;
        saem.push(c);
      }
      await this.#gravarCruzado(novo);
      for (const c of saem) await this.toggleStatusEffect(c, { active: false });
      return this.#mensagem(nome, [`Remove ${saem.map((c) => CONDICOES[c].nome).join(" e ")}.`]);
    }
    if (tipo === "comando") return chat("Comando Virtuoso", "{{Alvos=até 2 aliados a até 3m, uma arma de cada}} {{Arma Sagrada=como Cruzado de 10º nível: dano 1d12 sagrado, crítico 18-20/x3}}");
    if (tipo === "barricada") return chat("Barricada Sagrada", "{{Alvos=até 2 aliados a até 3m, a armadura de cada um}} {{Armadura Sagrada=como Cruzado de 12º nível: CA 8, Máx DES 0, sem penalidade}} {{Ao cair a 0 PV ou menos=uma vez no dia, recupera 6d6 + SAB}}");
    if (tipo === "gloria") {
      const nome = "Momento de Glória";
      if (!armasSagradas(fonte).length) return avisar(nome, "marque Arma Sagrada no cartão de uma arma.");
      const novo = doDia("glo", nome);
      if (!novo) return null;
      await this.#gravarCruzado(novo);
      const efeito = (base, n, mais = {}) => ({ id: foundry.utils.randomID(), linha: GLORIA, base, nome: n, passos: 0, ciclo: 0, duracao: "1 minuto", rodadas: 10, conc: false, sobra: 0, vaga: "", pessoal: true, mim: true, ...mais });
      await this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => a.linha !== GLORIA), efeito("Velocidade", "Velocidade"), efeito("Heroísmo", "Heroísmo Maior", { pv: 10 })]);
      return chat(nome, "{{Por 1 minuto=Velocidade e Heroísmo Maior}} {{Ação padrão=teleporte até um alvo a até 30m que você veja, e os seus ataques na mesma ação}}");
    }
    if (tipo === "veredito") {
      const nome = "Veredito Final";
      if (!veste) return semArmadura(nome);
      const novo = doDia("ver", nome);
      if (!novo) return null;
      await this.#gravarCruzado({ ...novo, ver: 3 });
      return chat(nome, "{{Por 3 rodadas=todo dano que você causar cura você}} {{Na ficha=clique em Curar e digite o dano causado}}");
    }
    if (tipo === "curar") {
      const nome = "Veredito Final", rodadas = inteiro(e.ver);
      if (!rodadas) return null;
      const dano = inteiro(await this.#perguntarNumero(nome, "Dano que você causou"));
      if (dano <= 0) return null;
      return this.#curarCruzado(nome, dano, { fim: async (passou) => {
        if (!passou) return [];
        // Os PV a mais duram até 3 rodadas depois do fim do Veredito
        const agora = this.system._source, antes = this.magiasAtivas.find((a) => a.linha === SOBRA_DO_VEREDITO), tinha = Math.max(0, inteiro(agora.pv_temp)), novo = somarPvTemporarios(tinha, passou, this.system.ficha.numero("pv_max")), ganho = novo - tinha;
        const sobra = { id: antes?.id ?? foundry.utils.randomID(), linha: SOBRA_DO_VEREDITO, base: "Veredito Final: PV temporários", nome: "Veredito Final: PV temporários", passos: 0, ciclo: 0, duracao: "3 rodadas depois do fim", rodadas: rodadas + 3, conc: false, sobra: 0, vaga: "", pessoal: true, mim: true, efeitos: [], pv: (antes?.pv ?? 0) + passou, pvTemp: (antes?.pvTemp ?? 0) + ganho, pvDado: true };
        await this.update({ "system.magias_ativas": JSON.stringify([...this.magiasAtivas.filter((a) => a.id !== sobra.id), sobra]), ...(ganho ? { "system.pv_temp": novo } : {}) });
        return [`Passou do máximo: +${ganho} PV temporários (total ${novo}, no máximo metade dos PV).`];
      } });
    }
    return null;
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoCruzado(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDoCruzado(fonte) || !nivelDeCruzado(fonte)) return undefined;
    const acao = dados.xtal_concedido ? { [CANALIZAR_DESTRUICAO]: "canalizar", [CONSAGRACAO]: "consagrar", "cruzado:armadura-sagrada": "armadura", "cruzado:decreto-sagrado": "decreto", "cruzado:aspecto-guerra": "aspecto" }[dados.xtal_concedido]
      : { "inquisidor-incansavel": "inquisidor", "comando-virtuoso": "comando", "barricada-sagrada": "barricada", "momento-de-gloria": "gloria", "veredito-final": "veredito" }[chave];
    return acao ? this.#mexerNoCruzado(acao) : undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Paladino (module/roll20/paladino.mjs)                                                       */
  /* ------------------------------------------------------------------------------------------ */

  #gravarPaladino(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoGolpe(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Vontade contra quem lançou a magia; bônus máximo de +20 (Dissipar Magia Maior). */
  #testeDeDissipar() {
    return `Vontade [[1d20 + ${Math.min(20, this.system.ficha.numero("vontade"))}]] contra CD 10 + nível da magia + modificador de quem a lançou`;
  }

  #textoDoGolpeDivino({ ataque, dano }) {
    const fonte = this.system._source, purifica = temTalentoDePaladino(fonte, "golpes-purificadores") ? `{{Golpes Purificadores=com arma de duas mãos, dissipa magia maior: ${this.#testeDeDissipar()}. Um teste por magia}}` : "";
    return `{{Golpe Divino=já somados +${ataque} no ataque e +${dano} de dano ${tipoDoDano(fonte)}, só contra ${alvoDoGolpe(fonte)}}}${purifica}`;
  }

  async #passarRodadaDoPaladino(terminou) {
    if (!linhaDoGolpe(this.system._source)?.[1].xtal_estado) return;
    const { estado, terminou: acabou } = rodadaDoPaladino(this.system._source);
    if (escreverEstado(estado) !== escreverEstado(estadoDoPaladino(this.system._source))) await this.#gravarPaladino(estado);
    terminou.push(...acabou);
  }

  /** Impor de Mãos: em mim, em outro, num aliado com Intervenção, dano, ou a reação da Aura de Devoção (sempre cura). */
  async #imporAsMaos(como) {
    const fonte = this.system._source, e = estadoDoPaladino(fonte), nome = como === "devocao" ? "Aura de Devoção" : "Impor de Mãos", mal = caminhoDoPaladino(fonte) === "Maligna", car = this.system.ficha.numero("car_mod");
    const avisar = (motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    if (!caminhoDoPaladino(fonte)) return avisar("escolha o reino da sua divindade na aba Progressão.");
    if (como === "aliado" && inteiro(e.u?.int) >= usosDaIntervencao(fonte)) return avisar("a Intervenção Divina em aliados acabou por hoje. Volta no descanso longo.");
    const fere = como === "dano", cura = !mal || como === "devocao", linhas = [], rolls = [];
    if (inteiro(linhaDeImpor(fonte)?.[1].usos_atual) <= 0) return this.#gastarDoDia(IMPOR, nome);
    // Imposição de Celestial: o caminho Bondosa remove ao curar; o Maligna causa ao ferir
    let condicao = "";
    if ((!mal && !fere) || (mal && fere)) {
      const minhas = this.condicoesAtivas(), opcoes = condicoesDaImposicao(fonte).filter((c) => como !== "mim" || !CONDICOES[slug(c)] || minhas.has(slug(c)));
      if (opcoes.length) {
        condicao = await this.#escolher("Imposição de Celestial", fere ? "Condição a causar" : "Condição a remover", [...opcoes.map((c) => [c, c]), ["nenhuma", "Nenhuma"]]);
        if (condicao === null) return null;
        if (condicao === "nenhuma") condicao = "";
      }
    }
    const gasto = this.#gastarDoDia(IMPOR, nome);
    if (!gasto) return null;
    await this.#gravarPaladino(como === "aliado" ? { ...e, u: { ...e.u, int: inteiro(e.u?.int) + 1 } } : e, gasto);
    if (fere) {
      const toque = await rolarNoFoundry(`1d20 + ${this.system.ficha.numero("toque_cac")}`);
      rolls.push(toque.roll);
      linhas.push(`Jogada de toque: <span class="t13-rolagem">${toque.total}</span> <small>(sem crítico)</small>`);
    }
    const formula = formulaDeImpor(fonte, { car, intervencao: ["mim", "aliado"].includes(como), ferir: mal && como !== "devocao" }), r = await rolarNoFoundry(formula);
    rolls.push(r.roll);
    linhas.push(`${fere ? `Dano ${tipoDoDano(fonte)}` : "Cura"}: <span class="t13-rolagem">${r.total}</span> <small>(${formula})</small>`);
    if (como === "mim") {
      const pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + r.total));
      if (novo !== pv) await this.update({ "system.pv": novo });
      linhas.push(`${escapar(this.name)} recupera ${novo - pv} PV (${pv} → ${novo}).`);
    } else linhas.push(como === "devocao" ? "Num aliado a até 3m que caiu a 0 PV ou menos." : `${temTalentoDePaladino(fonte, "julgamento") ? "A até 9m" : "Com o toque"}, só em ${cura !== fere ? "criaturas vivas" : "mortos-vivos"}.`);
    if (!fere && !mal && temTalentoDePaladino(fonte, "julgamento")) linhas.push("Julgamento: uma segunda criatura recupera os mesmos PV.");
    if (condicao && fere) {
      const d = await rolarNoFoundry("1d3+1"), antes = SO_SE_JA_ESTIVER[slug(condicao)];
      rolls.push(d.roll);
      linhas.push(`Fortitude CD ${10 + this.system.ficha.numero("meio_nivel") + car}: se falhar, ${escapar(condicao)} por ${d.total} rodadas${antes ? `, só se já estiver ${antes}` : ""}.`);
    } else if (condicao) {
      const id = slug(condicao), fica = DEPOIS_DA_CURA[id];
      if (como === "mim" && CONDICOES[id]) { await this.toggleStatusEffect(id, { active: false }); if (fica) await this.toggleStatusEffect(fica, { active: true }); }
      linhas.push(`Remove ${escapar(condicao)}${fica ? `: fica ${CONDICOES[fica].nome}` : ""}.`);
    }
    const resta = inteiro(linhaDeImpor(this.system._source)[1].usos_atual);
    linhas.push(`Impor de Mãos hoje: ${resta === 1 ? "resta" : "restam"} ${resta}`);
    return this.#mensagem(como === "aliado" ? "Impor de Mãos: Intervenção Divina" : nome, linhas, rolls);
  }

  /** Botões do quadro do Paladino na aba Ataques. */
  async #mexerNoPaladino(acao) {
    const fonte = this.system._source, e = estadoDoPaladino(fonte), [tipo, qual = ""] = acao.split(":"), numero = (c) => this.system.ficha.numero(c), car = numero("car_mod"), golpe = linhaDoGolpe(fonte);
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; }, chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`);
    const doDia = (k, nome) => (inteiro(e.u?.[k]) ? avisar(nome, "o uso de hoje acabou. Volta no descanso longo.") : { ...e, u: { ...e.u, [k]: 1 } });
    const temporarios = (valor) => { const tinha = inteiro(fonte.pv_temp); return { tinha, novo: somarPvTemporarios(tinha, valor, numero("pv_max")) }; };
    if (tipo === "lado") return temTalentoDePaladino(fonte, "paladino-entre-paladinos") ? this.#gravarPaladino({ ...e, lado: qual }) : null;
    if (tipo === "fim") return this.#gravarPaladino({ ...e, [qual]: 0 });
    if (tipo === "impor") return this.#imporAsMaos(qual);
    if (tipo === "golpe") {
      if (e.gol) return this.#gravarPaladino({ ...e, gol: false }, { [`system.rep_talento.${golpe[0]}.usos_atual`]: inteiro(golpe[1].usos_atual) + 1 });
      if (!caminhoDoPaladino(fonte)) return avisar("Golpe Divino", "escolha o reino da sua divindade na aba Progressão.");
      const gasto = this.#gastarDoDia(GOLPE, "Golpe Divino");
      return gasto ? this.#gravarPaladino({ ...e, gol: true }, gasto) : null;
    }
    if (tipo === "sinos") {
      const gasto = this.#gastarDoDia(GOLPE, "Soar de Sinos");
      if (!gasto) return null;
      await this.#gravarPaladino({ ...e, sin: 2 }, gasto);
      return chat("Soar de Sinos", "{{Alvo=uma criatura que você veja, a até 18m}} {{Bônus=+3 no ataque e no dano contra ela, até o fim da próxima rodada}}");
    }
    if (tipo === "detectar") return chat(caminhoDoPaladino(fonte) === "Maligna" ? "Detectar o Bem" : "Detectar o Mal", "{{Ação=de movimento, à vontade e sem gastar PM}}");
    if (tipo === "poder" || tipo === "campeao") {
      const nome = tipo === "poder" ? "Poder Sagrado" : "Campeão dos Deuses", k = tipo === "poder" ? "pod" : "cam", novo = doDia(k, nome), serafim = tipo === "poder" && temTalentoDePaladino(fonte, "seraphim");
      if (!novo) return null;
      await this.#gravarPaladino({ ...novo, [k]: MINUTO_DO_PALADINO });
      return chat(nome, `{{Por 1 minuto=${tipo === "campeao" ? "RD 20" : `+${serafim ? 8 : 4} no ataque e no dano`}}}${serafim ? " {{Seraphim=margem e multiplicador +2; imune a dano de habilidade, acertos críticos e golpes de misericórdia}}" : ""}`);
    }
    if (tipo === "desespero") {
      const novo = doDia("des", "Aura do Desespero"), cd = cdDoDesespero(fonte, { meio: numero("meio_nivel"), car });
      if (!novo) return null;
      await this.#gravarPaladino(novo);
      return chat("Aura do Desespero", `{{Inimigos=todos a até 3m}} {{${cd === null ? "Sem teste=" : `Vontade=CD ${cd}. Se falhar, `}Abalados por 1 minuto}}`);
    }
    if (tipo === "bencao") {
      const gasto = this.#gastarDoDia(IMPOR, "Benção da Proteção"), pv = pvDaBencao(fonte, car);
      if (!gasto) return null;
      await this.update(gasto);
      const nova = { id: foundry.utils.randomID(), linha: "paladino:bencao", base: "Benção da Proteção", nome: "Benção da Proteção", ciclo: 0, duracao: "1 minuto", rodadas: MINUTO_DO_PALADINO, conc: false, vaga: "", pessoal: true, mim: true, efeitos: [], pv };
      await this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => a.linha !== nova.linha), nova]);
      return chat("Benção da Proteção", `{{PV temporários=${pv}, por 1 minuto (no máximo metade dos PV)}}`);
    }
    if (tipo === "dissipar") return chat("Golpes Purificadores", `{{Dissipar Magia Maior=${this.#testeDeDissipar()}}}`);
    if (tipo === "ardente") return this.condicoesAtivas().has("defendendo") ? chat("Defensor Ardente", `{{Dano ${tipoDoDano(fonte)}=[[2d6 + ${car}]], de volta ao atacante}}`) : avisar("Defensor Ardente", "só depois de usar Defender, até o início do seu próximo turno.");
    if (tipo === "queimar") {
      const gasto = this.#gastarDoDia(IMPOR, "Queimar os Infiéis");
      if (!gasto) return null;
      await this.update(gasto);
      const vontade = await rolarNoFoundry(`1d20 + ${numero("vontade")}`), formula = formulaDeImpor(fonte, { puro: true }), dados = await rolarNoFoundry(formula);
      return this.#mensagem("Queimar os Infiéis", [`Vontade: <span class="t13-rolagem">${vontade.total}</span>, contra a de um conjurador arcano a até 9m`, `Se você vencer, ele perde <span class="t13-rolagem">${Math.floor(dados.total / 2)}</span> PM <small>(metade de ${dados.total}, ${formula})</small>`], [vontade.roll, dados.roll]);
    }
    if (tipo === "drenar") {
      const { tinha, novo } = temporarios(10);
      if (novo !== tinha) await this.update({ "system.pv_temp": novo });
      return chat("Drenar Energia", `{{Alvo=sofre dois níveis negativos}} {{PV temporários=+${novo - tinha} (total ${novo})}} {{Um dia depois=Fortitude CD ${20 + car} para cada um. Se falhar, o nível se perde}}`);
    }
    return null;
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoPaladino(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDoGolpe(fonte) || !nivelDePaladino(fonte)) return undefined;
    if (dados.xtal_concedido === IMPOR) return this.#escolher("Impor de Mãos", "Como usar", [["mim", "Em mim"], ["outro", "Curar outro"], ["dano", "Causar dano"]]).then((x) => (x ? this.#imporAsMaos(x) : null));
    const acao = dados.xtal_concedido ? { [GOLPE]: "golpe", "paladino:encontrar-inimigo": "detectar" }[dados.xtal_concedido]
      : { "bencao-da-protecao": "bencao", "soar-de-sinos": "sinos", "golpes-purificadores": "dissipar", "defensor-ardente": "ardente", "queimar-os-infieis": "queimar", "aura-de-devocao": "impor:devocao" }[chave];
    return acao ? this.#mexerNoPaladino(acao) : undefined;
  }

  /* ------------------------------------------------------------------------------------------ */
  /*  Bardo (module/roll20/bardo.mjs)                                                             */
  /* ------------------------------------------------------------------------------------------ */

  /** "Em mim" de uma música: ao usar, o efeito também entra nesta ficha. */
  marcarMusica(chave, marcado) {
    const fonte = this.system._source, linha = linhaDaMusica(fonte), e = estadoDoBardo(fonte), mim = (e.mim ?? []).filter((x) => x !== chave);
    return linha ? this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado({ ...e, mim: marcado ? [...mim, chave] : mim }) }) : null;
  }

  async #mexerNoBardo(acao) {
    const fonte = this.system._source, linha = linhaDaMusica(fonte), e = estadoDoBardo(fonte), [tipo, chave = ""] = acao.split(":");
    if (tipo === "usar") return this.usarMusicas([chave]);
    if (tipo === "fim") return this.#guardarMagiasAtivas(this.magiasAtivas.filter((a) => a.musica !== chave));
    if (tipo === "voz") return this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado({ ...e, voz: !e.voz }) });
    if (tipo === "espirito") {
      if (!musicasAtivas(fonte).some((a) => a.musica === "espiritos-da-musica")) return null;
      const x = espiritoDoBardo(nivelDeBardo(fonte));
      return this.executarMacro(`&{template:default} {{name=Espírito da Música: pancada}} {{Ataque=[[1d20 + ${x.ataque}]]}} {{Dano=[[${x.dano}]]}}`, this.linha("talento", linha[0]));
    }
    if (tipo === "vida") {
      const nivel = inteiro(await this.#perguntarNumero("Bring me to Life", "Nível da criatura que caiu"));
      if (nivel <= 0) return null;
      const tinha = inteiro(fonte.pv_temp), novo = somarPvTemporarios(tinha, nivel, this.system.ficha.numero("pv_max"));
      if (novo !== tinha) await this.update({ "system.pv_temp": novo });
      return this.#mensagem(`${this.name}: Bring me to Life`, [`PV temporários: +${novo - tinha} (total ${novo}).`]);
    }
    if (tipo === "combinar") {
      const nomes = musicasConhecidas(fonte).map((m) => [m.chave, contaDaMusica(fonte, m.chave).nome]);
      const primeira = await this.#escolher("Palavras da Criação", "Primeira música", nomes);
      const segunda = primeira ? await this.#escolher("Palavras da Criação", "Segunda música", nomes.filter(([k]) => k !== primeira)) : null;
      return segunda ? this.usarMusicas([primeira, segunda]) : null;
    }
    return null;
  }

  async #perguntarNumero(titulo, rotulo) {
    try {
      return await foundry.applications.api.DialogV2.prompt({ window: { title: titulo }, content: `<label>${escapar(rotulo)}: <input type="number" name="numero" min="1" autofocus></label>`,
        ok: { label: "Usar", callback: (_evento, botao) => botao.form.elements.numero.value }, rejectClose: true });
    } catch {
      return null;
    }
  }

  /** Usa uma música, ou duas em uma com Palavras da Criação: gasta 1. truque: a magia escolhida em Truques do Ofício. */
  async usarMusicas(chaves, truque = null) {
    const fonte = this.system._source, linha = linhaDaMusica(fonte), numero = (c) => this.system.ficha.numero(c), avisar = (t) => { ui.notifications.warn(t); return null; };
    const contas = chaves.map((c) => contaDaMusica(fonte, c, { meio: numero("meio_nivel"), car: numero("car_mod") }));
    if (!linha || !contas.length || contas.some((c) => !c)) return null;
    const usos = inteiro(linha[1].usos_atual);
    if (usos <= 0) return avisar("As músicas de hoje acabaram. Voltam no descanso longo.");
    const rodada = this.#usoNaRodada(""), repetida = contas.find((c) => rodada.usados.includes(`mus:${c.chave}`));
    if (repetida) return avisar(`${repetida.nome}: a mesma música não pode ser usada duas vezes na mesma rodada.`);
    if (!truque && contas.some((c) => c.truque)) return this.sheet?.escolherTruque(chaves) ?? null;
    const marcadas = estadoDoBardo(fonte).mim ?? [], novas = [];
    for (const c of contas) {
      c.emMim = c.sempre || (c.podeEmMim && marcadas.includes(c.chave));
      if (!c.emMim) continue;
      const atributo = c.atributo ? await this.#escolher(c.nome, "Aumentar em você", c.atributo) : "";
      if (atributo === null) return null;
      const nova = novaMusicaAtiva(c, atributo);
      if (nova) novas.push(nova);
    }
    const metros = Math.max(...contas.map((c) => c.metros));
    if (metros) novas.push(passosDoFreestyle(metros));
    const marca = Object.keys(rodada.marca).length ? { "flags.tormenta13.usadosNaRodada": [this.#rodadaDeCombate(), ...rodada.usados, ...contas.map((c) => `mus:${c.chave}`)].join("|") } : {};
    const gastar = () => this.update({ [`system.rep_talento.${linha[0]}.usos_atual`]: usos - 1, ...marca,
      ...(temTalentoDeBardo(fonte, "ao-alcance-da-voz") ? { [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado({ ...estadoDoBardo(fonte), voz: true }) } : {}) });
    if (truque) {
      const c = contas.find((x) => x.truque), lancou = await this.#lancarSemReserva(truque, { chave: "musica-truque", cd: String(c.cd), atributo: "car_mod", maisDados: nivelDeBardo(fonte) >= 16 ? 6 : 0, fim: "{{Truques do Ofício=gasta 1 música}}", gastar });
      if (!lancou) return null;
    } else await gastar();
    if (novas.length) await this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => !novas.some((n) => n.linha === a.linha)), ...novas.map((n) => ({ ...n, id: foundry.utils.randomID() }))]);
    const linhas = [], rolls = [];
    for (const c of contas) {
      if (c.truque) continue;
      if (contas.length > 1) linhas.push(`<b>${escapar(c.nome)}</b>`);
      if (c.formula) {
        const r = await rolarNoFoundry(c.formula);
        rolls.push(r.roll);
        linhas.push(`${c.cura ? "Cura" : `Dano ${c.dano}`}: <span class="t13-rolagem">${r.total}</span> <small>(${escapar(c.valor)})</small>`);
        if (c.cura && c.emMim) {
          const pv = inteiro(this.system._source.pv), novo = Math.max(pv, Math.min(numero("pv_max"), pv + r.total));
          if (novo !== pv) await this.update({ "system.pv": novo });
          linhas.push(`${escapar(this.name)} recupera ${novo - pv} PV.`);
        }
      } else if (c.valor) linhas.push(escapar(c.valor.replace(/^./, (l) => l.toUpperCase())));
      if (c.teste) linhas.push(`${c.teste} CD ${c.cd}${c.falhou ? `: falhou, ${c.falhou}` : ""}${c.passou ? `; passou, ${c.passou}` : ""}`);
      linhas.push([`Alcance ${c.alcance}m`, c.instantanea ? "" : c.duracao, c.emMim && !c.sempre ? `também em ${escapar(this.name)}` : ""].filter(Boolean).join(" · "));
      if (c.notas.length) linhas.push(`<small>${escapar(c.notas.join(". "))}.</small>`);
    }
    linhas.push(`Músicas hoje: ${usos - 1 === 1 ? "resta" : "restam"} ${usos - 1}`);
    const combinou = contas.length > 1 ? `Palavras da Criação: ${contas.map((c) => c.nome).join(" + ")}` : contas[0].nome;
    return this.#mensagem(combinou, linhas, rolls);
  }

  /** Início do turno do Cavaleiro. */
  async #passarRodadaDoCavaleiro(terminou) {
    const fonte = this.system._source, linha = linhaDoOrgulho(fonte);
    if (!linha?.[1].xtal_estado) return;
    const { estado, terminou: acabou } = rodadaDoCavaleiro(fonte);
    await this.update({ [`system.rep_talento.${linha[0]}.xtal_estado`]: escreverEstado(estado) });
    terminou.push(...acabou);
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoCavaleiro(dados, chave) {
    if (!linhaDoOrgulho(this.system._source) || dados.xtal_concedido) return undefined;
    const acao = { "vida-longa-ao-rei": "vida", "me-protejam": "protejam", "comandar-o-fluxo": "fluxo", "liderar-pelo-exemplo": "liderar", "protecao-do-cavaleiro": "sacrificio", "formacao-inquebravel": "formacao" }[chave];
    return acao ? this.#mexerNoCavaleiro(acao) : undefined;
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Clérigo (module/roll20/clerigo.mjs)                                                          */
  /* -------------------------------------------------------------------------------------------- */

  #gravarClerigo(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDeCanalizar(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Campo do quadro do Clérigo (ND do morto-vivo). */
  mudarClerigo(campo, valor) {
    const fonte = this.system._source;
    if (campo !== "nd" || !linhaDeCanalizar(fonte)) return null;
    return this.#gravarClerigo({ ...estadoDoClerigo(fonte), nd: Math.max(0, inteiro(valor)) });
  }

  /** O gasto de um uso de Canalizar: {} com Banhado na Glória, null = acabou (e avisa). */
  #usoDeCanalizar(nome) {
    return semLimiteDeUsos(this.system._source) ? {} : this.#gastarDoDia(CANALIZAR, nome);
  }

  /** Rola a onda: uma rolagem só, para a cura e para o dano. Cada um soma na própria ficha. puro: a que Os Infernos de Dante gera. */
  #canalizar(nome, { metade = false, puro = false, extra = "" } = {}) {
    const fonte = this.system._source, passo = passoDaFe(fonte);
    return this.executarMacro(`&{template:default} {{name=${nome}}} {{Cura/Dano=[[${dadosDeCanalizar(fonte, { metade, puro })}]]}} {{Vontade=CD [[10 + @{meio_nivel} + @{sab_mod}]], metade do dano}}`
      + `${passo ? ` {{Mover-se com Fé=se você se curou, até ${String(passo).replace(".", ",")}m}}` : ""}${extra}`);
  }

  /** Campo Curar da aba Parâmetros: soma nos PV, sem passar do máximo. */
  async curar(valor) {
    const cura = inteiro(valor), antes = inteiro(this.system._source.pv), maximo = this.system.ficha.numero("pv_max");
    if (cura <= 0) return ui.notifications.warn("Curar: escreva quantos PV recuperou.");
    if (antes >= maximo) return ui.notifications.warn("Curar: os PV já estão no máximo.");
    return this.update({ "system.pv": Math.min(maximo, antes + cura) });
  }

  /** Botões do quadro do Clérigo na aba Ataques. */
  async #mexerNoClerigo(acao) {
    const fonte = this.system._source, e = estadoDoClerigo(fonte), [tipo, qual = "", modo = ""] = acao.split(":"), sab = this.system.ficha.numero("sab_mod");
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    const chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`);
    const resta = (gasto) => { const n = Object.values(gasto)[0]; return n === undefined ? "" : ` {{Usos hoje=${n === 1 ? "resta 1" : `restam ${n}`}}}`; };
    if (tipo === "simbolo") return this.#gravarClerigo({ ...e, sem: !e.sem });
    if (tipo === "dia") return this.#gravarClerigo({ ...e, luz: e.luz === qual ? "" : qual });
    if (tipo === "fim-apostolizacao") return this.#gravarClerigo({ ...e, apo: 0 });
    if (tipo === "nd") {
      if (e[qual]) return this.#gravarClerigo({ ...e, [qual]: 0 });
      const valor = Math.min(inteiro(e.nd), qual === "gra" ? sab : Math.floor(sab / 2));
      return valor > 0 ? this.#gravarClerigo({ ...e, [qual]: valor }) : avisar(qual === "gra" ? "Graças de Dante" : "Apatia para os Mortos", "escreva antes o ND do morto-vivo afetado.");
    }
    if (["canalizar", "de-novo", "comedia", "expulsar", "luz-da-arma"].includes(tipo) && !tendenciaDaFe(fonte)) return avisar("Canalizar Energia", "escolha o reino da sua divindade na aba Progressão.");
    const portador = inteiro(e.apo) && temTalentoDeClerigo(fonte, "a-luz-alcanca-a-todos") ? " {{A Luz Alcança a Todos=pode sair de um aliado da Apostolização, só em quem ele estiver tocando}}" : "";
    if (tipo === "canalizar" || tipo === "de-novo") {
      const metade = tipo === "de-novo", nome = metade ? "De Corpo e Alma" : "Canalizar Energia";
      if (metade && (!e.can || e.dup)) return avisar(nome, e.dup ? "já foi usado nesta rodada." : "use antes o Canalizar Energia, nesta rodada.");
      const gasto = this.#usoDeCanalizar(nome);
      if (!gasto) return null;
      // Os dados saem do estado de antes: gravar não muda a Infusão
      await this.#gravarClerigo({ ...e, can: true, ...(metade ? { dup: true } : {}) }, gasto);
      return this.#canalizar(nome, { metade, extra: `${portador}${resta(gasto)}` });
    }
    if (tipo === "comedia") {
      const def = COMEDIAS[qual], livre = modo === "livre", infernos = temTalentoDeClerigo(fonte, "os-infernos-de-dante");
      if (!def || !comediasDaFe(fonte).includes(qual)) return null;
      if (livre && e.inl) return avisar("Os Infernos de Dante", "o uso sem limite de nível de hoje acabou. Volta no descanso longo.");
      const feito = livre && comediasDaFe(fonte).length > 1 ? await this.#escolher("Últimas Escolhas", "Efeito", comediasDaFe(fonte).map((k) => [k, COMEDIAS[k].nome])) : qual;
      if (!feito) return null;
      const gasto = this.#usoDeCanalizar("Divina Comédia");
      if (!gasto) return null;
      await this.#gravarClerigo({ ...e, gra: 0, ...(livre ? { inl: true } : {}) }, gasto);
      const dela = COMEDIAS[feito], servo = feito === "baixa" ? ` {{Servos=no máximo ${2 * (nivelDoAlvo(fonte) + (tendenciaDaFe(fonte) === "Neutra" ? 4 : 0))}. Com INT 3 ou mais, repete o teste a cada hora}}` : "";
      const mensagem = await chat(dela.nome, `{{Alvo=um morto-vivo${infernos ? " ou espírito" : ""} ${livre ? "de qualquer nível" : `de até ${nivelDoAlvo(fonte)}º nível`}, a até ${infernos ? 18 : 9}m}} {{Vontade=CD [[10 + @{meio_nivel} + @{sab_mod}${inteiro(e.gra) ? ` + ${comNome("Graças de Dante", inteiro(e.gra))}` : ""}]]}} {{Se falhar=${dela.falha}}}${servo}${portador}${resta(gasto)}`);
      if (mensagem && infernos) await this.#canalizar("Os Infernos de Dante", { puro: true });
      return mensagem;
    }
    if (tipo === "detectar") return chat("Detectar Mortos-Vivos", "{{Ação=de movimento, à vontade e sem gastar PM}}");
    if (tipo === "vida") {
      if (e.vid) return avisar("Palavras da Vida", "já foi usado neste combate.");
      await this.#gravarClerigo({ ...e, vid: true });
      return chat("Palavras da Vida", "{{Agora=lance uma magia de cura só em você, na hora}} {{Quando=o primeiro ataque corpo a corpo que atinge você no combate}}");
    }
    if (tipo === "fe" || tipo === "apostolizar") {
      const nome = tipo === "fe" ? "A Fé move Montanhas" : "Apostolização", gasto = this.#gastarDoDia(tipo === "fe" ? FE : APOSTOLIZACAO, nome);
      if (!gasto) return null;
      if (tipo === "fe") { await this.update(gasto); return chat(nome, `{{Puxa=um aliado a até 30m, na sua linha de visão, para um espaço livre junto de você}} {{Sem=ataques de oportunidade}}${resta(gasto)}`); }
      await this.#gravarClerigo({ ...e, apo: MINUTO }, gasto);
      return chat(nome, `{{Aliados=até ${Math.max(0, sab)}, a até 30m}} {{Por 1 minuto=suas magias de toque podem sair deles}}${resta(gasto)}`);
    }
    if (tipo === "inimigo") {
      const nome = "Contra o mesmo Inimigo", alvos = this.#alvosNoMapa();
      if (!alvos?.outros.length) return avisar(nome, "marque no mapa os aliados que recebem o bônus (tecla T sobre o token).");
      await this.#efeitoDoNinja(nome, { rodadas: null, duracao: "enquanto estiverem no alcance da Divina Comédia" }, { eu: false, outros: alvos.outros });
      return this.#mensagem(`${this.name}: ${nome}`, ["+4 no ataque e no dano contra mortos-vivos: cada um liga em Modificadores.", `Recebem: ${alvos.outros.map((a) => escapar(a.nome)).join(", ")}.`]);
    }
    if (tipo === "expulsar" || tipo === "luz-da-arma") {
      const maligna = tendenciaDaFe(fonte) === "Maligna", nome = tipo === "expulsar" ? `${maligna ? "Fascinar" : "Expulsar"} Mortos-Vivos` : maligna ? "Luz do Ocaso" : "Luz da Alvorada", gasto = this.#usoDeCanalizar(nome);
      if (!gasto) return null;
      if (Object.keys(gasto).length) await this.update(gasto);
      return chat(nome, tipo === "expulsar" ? `{{Mortos-vivos=a até 9m, com a soma dos níveis até [[2*@{nivel}]]}} {{Vontade=CD [[10 + @{meio_nivel} + @{car_mod}]]}} {{Se falhar=${maligna ? "fascinado" : "apavorado"} por 1 minuto}}${resta(gasto)}`
        : `{{Luz=raio de 9m, por 1 hora}} {{Revela=criaturas incorpóreas na área}}${resta(gasto)}`);
    }
    if (tipo === "ceia") {
      const magia = this.system.rep_magias9?.[e.ceia];
      if (magia && magia.xmagias_nome) return this.usarLinha("magias9", e.ceia);
      if (magia) return avisar("A última ceia", "monte a magia na aba Magias, no 9º ciclo.");
      const id = await this.adicionarLinha("magias9", { xmagias_nome: "A última ceia", xmagias_procedencia: "Divina" });
      await this.#gravarClerigo({ ...e, ceia: id });
      return this.#mensagem(`${this.name}: A última ceia`, ["A magia está na aba Magias, em Conhecidas, no 9º ciclo.", "Junte o custo e o efeito de 3 magias que somem até 10 níveis, com a aprovação do mestre. Não precisa preparar e sai uma vez por dia."]);
    }
    return null;
  }

  /** O que o Clérigo soma ao chat da magia: teste de Religião sem o Símbolo e Mover-se com Fé. */
  async #chatDoClerigo({ magia, classe }, ciclo) {
    const fonte = this.system._source, ficha = this.system.ficha;
    if (!linhaDeCanalizar(fonte)) return "";
    const cd = classe === "clerigo" ? cdSemSimbolo(fonte, ciclo) : 0, passo = magia.cura ? passoDaFe(fonte) : 0;
    let texto = passo ? `{{Mover-se com Fé=se a cura foi em você, até ${String(passo).replace(".", ",")}m sem ataques de oportunidade}}` : "";
    if (cd) {
      const religiao = Object.entries(fonte.rep_conhecimento ?? {}).find(([, l]) => /religi/i.test(l.xconhecimento_nome ?? "")), formula = /\[\[(.*)\]\]/s.exec(religiao ? FICHA.macros["conhecimento:xconhecimento_teste"] : FICHA.macros[":teste_conhecimento"] ?? "")?.[1] ?? "1d20 + @{conhecimento}";
      const { total } = await rolarNoFoundry(ficha.expandir(formula, religiao ? this.linha("conhecimento", religiao[0]) : null, { numerico: true }));
      texto += `{{Sem o Símbolo Sagrado=Religião ${total} contra CD ${cd}: ${total >= cd ? "a magia funciona" : "a magia falha, e os PM foram gastos"}}}`;
    }
    return texto;
  }

  /** Depois da magia: a escola dela (Roda do Destino, Evangelismo), Piedade dos Anjos e Luz e Trevas. */
  async #depoisDaMagia(macro, linha, magia, escolha) {
    const fonte = this.system._source, feerico = magia.cura && curaDoFeerico(fonte, 2) > 0;
    if (!linhaDeCanalizar(fonte) && !feerico && !linhaDoItem(fonte)) return;
    const texto = this.system.ficha.expandir(macro, linha), rotulo = /\{\{(Cura|Dano)\s*[:=]\s*\[\[/.exec(texto);
    const total = rotulo ? this._rolagens[(texto.slice(0, rotulo.index).match(/(?<!\$)\[\[/g) ?? []).length]?.total ?? 0 : 0;
    if (!magia.cura) await this.#anotarDano(total);
    if (feerico && total > 1 && !escolha?.marcados?.feerico) await this.#mensagem(`${this.name}: Feérico`, [`Se a cura foi em outra criatura, você recupera metade do que ela recuperou: até <strong>${curaDoFeerico(fonte, total)}</strong> PV.`]);
    if (!linhaDeCanalizar(fonte)) return;
    const piedade = magia.cura ? inteiro(escolha?.marcados?.piedade) : 0;
    const trevas = luzETrevas(fonte, { total, cura: magia.cura, alvo: magia.alvo });
    await this.#gravarClerigo(depoisDaMagiaDoClerigo(fonte, magia.escola, { ...(trevas ? { lz: true } : {}), ...(piedade === 2 ? { pie: true } : {}) }));
    if (piedade) {
      const pv = temporariosDaPiedade(total, this.system.ficha.numero("pv_max") - inteiro(fonte.pv), piedade === 2), nome = "Piedade dos Anjos";
      if (pv > 0) await this.#efeitoDoNinja(nome, { rodadas: MINUTO, duracao: "1 minuto", pv });
      await this.#mensagem(`${this.name}: ${nome}`, [pv > 0 ? `${pv} PV temporários por 1 minuto, no lugar da cura.` : "Os PV já estão cheios: a magia não recuperaria nada."]);
    }
    if (trevas) await this.executarMacro(`&{template:default} {{name=${trevas.nome}}} {{Luz e Trevas=${trevas.texto.replace(/<\/?strong>/g, "**")}}}${trevas.resiste ? " {{Fortitude=CD [[10 + @{meio_nivel} + @{sab_mod}]] anula}}" : ""}`);
  }

  /** Início do turno do Clérigo. */
  async #passarRodadaDoClerigo(terminou) {
    const fonte = this.system._source;
    if (!linhaDeCanalizar(fonte)?.[1].xtal_estado) return;
    const { estado, terminou: acabou } = rodadaDoClerigo(fonte);
    await this.#gravarClerigo(estado);
    terminou.push(...acabou);
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoClerigo(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDeCanalizar(fonte)) return undefined;
    if (dados.xtal_concedido === COMEDIA) {
      const opcoes = comediasDaFe(fonte);
      return opcoes.length < 2 ? this.#mexerNoClerigo(`comedia:${opcoes[0] ?? ""}`) : this.#escolher("Últimas Escolhas", "Efeito", opcoes.map((k) => [k, COMEDIAS[k].nome])).then((k) => (k ? this.#mexerNoClerigo(`comedia:${k}`) : null));
    }
    const acao = dados.xtal_concedido ? { [CANALIZAR]: "canalizar", [FE]: "fe", [APOSTOLIZACAO]: "apostolizar", [CEIA]: "ceia" }[dados.xtal_concedido]
      : { "de-corpo-e-alma": "de-novo", "palavras-da-vida": "vida", "contra-o-mesmo-inimigo": "inimigo", "expulsar-fascinar-mortos-vivos": "expulsar", "luz-da-alvorada-ocaso": "luz-da-arma" }[chave];
    return acao ? this.#mexerNoClerigo(acao) : undefined;
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Druida (module/roll20/druida.mjs)                                                            */
  /* -------------------------------------------------------------------------------------------- */

  #gravarDruida(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDaForma(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Arma que a Forma Selvagem absorveu: avisa e não ataca. */
  #foiAbsorvida(arma) {
    if (podeUsarNaForma(this.system._source, arma)) return false;
    ui.notifications.warn(`${arma.xarma_nome || "Esta arma"}: foi absorvida pela Forma Selvagem. Use as armas naturais ou volte ao normal.`);
    return true;
  }

  /** Menus do quadro: atributo da Astúcia e da Resiliência, tamanho e elemento. */
  async mudarDruida(campo, valor) {
    const fonte = this.system._source;
    if (!linhaDaForma(fonte)) return null;
    const instintos = mudarInstintos(fonte, campo, valor);
    if (instintos) return this.#gravarDruida(instintos);
    if (!CAMPOS_DO_DRUIDA.includes(campo)) return null;
    const feito = await this.#gravarDruida({ ...estadoDoDruida(fonte), [campo]: String(valor ?? "") });
    // As permanentes da Forma Fluida valem na hora
    if (campo.startsWith("p")) { await this.sincronizarBonusDeTalentos(); await this.#cortarPv(); }
    return feito;
  }

  /** Regeneração Selvagem recomeça (não acumula com ela mesma). Com Recomposição, entra toda de uma vez. */
  async #regenerar() {
    const fonte = this.system._source, valor = valorDaRegeneracao(fonte);
    if (!valor) return "";
    if (!curaNaHora(fonte)) { await this.#gravarDruida({ ...estadoDoDruida(fonte), rg: 3 }); return ` {{Regeneração Selvagem=cura acelerada ${valor} por 3 rodadas}}`; }
    const pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + 3 * valor));
    if (novo !== pv) await this.update({ "system.pv": novo });
    return ` {{Regeneração e Recomposição=${3 * valor} de cura na hora (PV ${pv} → ${novo})}}`;
  }

  /** Recomposição na forma: a cura acelerada das magias que você lançou em si entra toda de uma vez, e a magia se encerra em você. */
  async #curaInstantanea() {
    const fonte = this.system._source;
    if (!curaNaHora(fonte)) return;
    for (const a of this.magiasAtivas.filter((x) => x.mim && !x.de && inteiro(x.rodadas) > 0)) {
      const { cura } = efeitoDaMagia(a, this.system._source);
      if (!cura) continue;
      const pv = inteiro(this.system._source.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + cura * inteiro(a.rodadas)));
      if (novo !== pv) await this.update({ "system.pv": novo });
      await this.#guardarMagiasAtivas(this.magiasAtivas.flatMap((x) => (x.id !== a.id ? [x] : x.alvos?.length ? [{ ...x, mim: false }] : [])));
      await this.#mensagem(`${this.name}: Recomposição`, [`${escapar(a.nome)}: ${cura * inteiro(a.rodadas)} de cura na hora. PV ${pv} → ${novo}.`]);
    }
  }

  /** Regeneração Selvagem (ou as duas do Metamorfo) soma com a cura acelerada que o próprio personagem se deu; com a recebida de outros, vale a maior. */
  async #curaComRegeneracao(outra, daForma) {
    const fonte = this.system._source, minhas = curaDasMagias({ ...fonte, magias_ativas: JSON.stringify(this.magiasAtivas.filter((a) => !a.de)) });
    const partes = [...daForma, ...(minhas ? [[minhas.nome, minhas.valor]] : [])], soma = partes.reduce((s, [, v]) => s + v, 0);
    const valem = outra && outra.valor > soma ? [[outra.nome, outra.valor]] : partes, daFuria = furiaDe(fonte)?.ativa ? curaDaRodada(fonte).total : 0;
    const total = valem.reduce((s, [, v]) => s + v, 0), pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + Math.max(0, total - daFuria)));
    if (novo === pv) return;
    await this.update({ "system.pv": novo });
    await this.#mensagem(`${this.name}: cura acelerada`, [`${valem.map(([n, v]) => `${escapar(n)} ${v}`).join(" + ")}: PV ${pv} → ${novo}.`]);
  }

  /** Botões do quadro do Druida na aba Ataques. */
  async #mexerNoDruida(acao) {
    const fonte = this.system._source, e = estadoDoDruida(fonte), [tipo, qual = ""] = acao.split(":");
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    const chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`);
    const resta = (gasto) => { const n = Object.values(gasto)[0]; return n === undefined ? "" : ` {{Usos hoje=${n === 1 ? "resta 1" : `restam ${n}`}}}`; };
    if (tipo === "forma" && !formasMarcadas(fonte).includes(qual)) {
      const pede = formaExigida(fonte, qual);
      if (pede && ![...formasMarcadas(fonte), ...formasPermanentes(fonte)].includes(pede)) return avisar(FORMAS[qual][0], `só junto com ${FORMAS[pede][0]}. Marque antes a outra.`);
    }
    if (tipo === "forma") return FORMAS[qual] ? this.escolherNaLinha(linhaDaForma(fonte)[0], FORMAS[qual][0], !formasMarcadas(fonte).includes(qual)) : null;
    if (tipo === "companheiro") return this.#gravarDruida({ ...e, cmp: !e.cmp });
    if (tipo === "normal") {
      if (!e.on) return null;
      await this.#gravarDruida(voltarAoNormal(fonte));
      await this.sincronizarBonusDeTalentos();
      await this.#cortarPv();
      return chat("Volta à forma normal", "{{Equipamento=ressurge, e volta a valer}}");
    }
    if (tipo === "assumir") {
      const marcadas = formasMarcadas(fonte), { faltam } = escolhasDasFormas(fonte);
      if (!marcadas.length) return avisar("Forma Selvagem", "marque antes pelo menos uma forma.");
      if (faltam.length) return avisar("Forma Selvagem", `falta escolher: ${faltam.join(", ")}.`);
      const [problema] = problemasDosInstintos(fonte);
      if (problema) return avisar("Instintos Afiados", problema);
      if (nadaMudou(fonte)) return avisar("Forma Selvagem", "você já está com estas formas.");
      const gasto = semLimiteDeFormas(fonte) ? {} : this.#gastarDoDia(linhaDaForma(fonte)[1].xtal_concedido, "Forma Selvagem");
      if (!gasto) return null;
      await this.#gravarDruida(assumirFormas(fonte), gasto);
      await this.sincronizarBonusDeTalentos();
      await this.#cortarPv();
      const cura = await this.#regenerar();
      await this.#curaInstantanea();
      return chat(e.on ? "Troca de forma" : "Forma Selvagem", `{{Formas=${marcadas.map((k) => FORMAS[k][0]).join(", ")}}}${cura}${resta(gasto)}`);
    }
    if (tipo === "enganar") return e.on ? chat("Passar por animal", `{{Enganação=[[1d20 + @{enganacao} + ${comNome("Forma Selvagem", 10)}]]}} {{Contra=a Percepção de quem olha}}`) : null;
    if (tipo === "teia") return chat("Teia", "{{Toque à distância=[[1d20 + @{toque_dis}]], a até 18m}} {{Se acertar=imobilizado. Escapar: ação completa, Força ou Acrobacia CD 25}}");
    if (tipo === "empatia") return chat("Empatia Selvagem", `{{Diplomacia=[[1d20 + @{diplomacia} + @{sab_mod}${qual ? ` + ${comNome("Mesma espécie do companheiro", 4)}` : ""}]]}} {{Só com=animais}}`);
    if (tipo === "recompor") {
      const nome = "Recomposição Rápida";
      if (!e.on) return avisar(nome, "só em Forma Selvagem.");
      const gasto = this.#gastarDoDia("talento:recomposicao-rapida", nome);
      if (!gasto) return null;
      const livrou = await this.#imparavel(nome, { quantas: quantasDaRecomposicao(fonte), foraDaFuria: true });
      if (!livrou) return null;
      await this.update(gasto);
      return chat(nome, livrou);
    }
    if (tipo === "feral") {
      const nome = "Resiliência Feral";
      if (e.rf) return avisar(nome, "já está valendo nesta rodada.");
      const gasto = this.#gastarDoDia("talento:resiliencia-feral", nome);
      if (!gasto) return null;
      await this.#gravarDruida(comLobo(fonte, { ...e, rf: 1 }), gasto);
      await this.sincronizarBonusDeTalentos();
      const cura = await this.#regenerar();
      return chat(nome, `{{Constituição=+6 até o começo do seu próximo turno}}${cura}${resta(gasto)}`);
    }
    if (formaDeMetamorfo(fonte)) return this.#mexerNoMetamorfo(tipo, qual, { fonte, e, avisar, chat });
    if (tipo === "lider") {
      const nome = "Líder da Matilha", alvos = this.#alvosNoMapa();
      if (!alvos?.outros.length) return avisar(nome, "marque no mapa os aliados a até 6m (tecla T sobre o token).");
      await this.#efeitoDoNinja(nome, { rodadas: null, duracao: "enquanto estiverem a até 6m" }, { eu: false, outros: alvos.outros });
      return this.#mensagem(`${this.name}: ${nome}`, ["Instinto Feral: deslocamento +3m, sem perder deslocamento em terreno difícil, e CD +10 para rastrear.", `Recebem: ${alvos.outros.map((a) => escapar(a.nome)).join(", ")}.`]);
    }
    if (tipo === "espirito") {
      const magia = this.system.rep_magias9?.[e.esp];
      if (magia && magia.xmagias_nome) return this.usarLinha("magias9", e.esp);
      if (magia) return avisar("Convocar Espíritos", "monte a magia na aba Magias, no 9º ciclo.");
      const id = await this.adicionarLinha("magias9", { xmagias_nome: "Convocar Espíritos", xmagias_procedencia: "Divina" });
      await this.#gravarDruida({ ...e, esp: id });
      return this.#mensagem(`${this.name}: Convocar Espíritos`, ["A magia está na aba Magias, em Conhecidas, no 9º ciclo.", "Junte o custo e o efeito de 3 magias que somem até 10 níveis, com a aprovação do mestre. Não precisa preparar e sai uma vez por dia."]);
    }
    return null;
  }

  /** Botões que só o Metamorfo tem (module/roll20/metamorfo.mjs). */
  async #mexerNoMetamorfo(tipo, qual, { fonte, e, avisar, chat }) {
    const metade = Math.floor(nivelDaForma(fonte) / 2), rolarMetade = comNome("Metade do nível", metade);
    const gravar = async (novo) => { await this.#gravarDruida(novo); await this.sincronizarBonusDeTalentos(); await this.#cortarPv(); };
    if (tipo === "tigre" || tipo === "aerea") { const campo = tipo === "tigre" ? "ti" : "av"; return this.#gravarDruida({ ...e, [campo]: !e[campo] }); }
    if (tipo === "fluida" && this.#temTalento("forma-fluida")) return gravar({ ...e, ff: e.ff === Number(qual) ? 0 : Number(qual) < 0 ? -1 : 1 });
    if (tipo === "carnivoro") {
      const troca = trocaCarnivora(fonte);
      if (troca.erro) return avisar("Instinto Carnívoro", troca.erro);
      await gravar(troca.estado);
      return chat("Instinto Carnívoro", `{{Sai=${troca.saiu.map((k) => FORMAS[k][0]).join(", ")}}} {{Entra=${troca.entrou.map((k) => FORMAS[k][0]).join(", ")}}} {{Ação=livre, sem gastar uso}}`);
    }
    if (tipo === "critico" && temAcertoCritico(fonte)) {
      const cura = valorDaFrenetica(fonte), [id, linha] = linhaDaForma(fonte), maximo = this.system.ficha.numero("max_usos", this.linha("talento", id)), usos = inteiro(linha.usos_atual);
      const volta = this.#temTalento("garra-atroz") && !semLimiteDeFormas(fonte), novo = volta ? Math.max(usos, Math.min(maximo, usos + 1)) : usos;
      await this.#gravarDruida(cura ? { ...e, fr: 3 } : e, novo !== usos ? { [`system.rep_talento.${id}.usos_atual`]: novo } : {});
      return chat("Acerto crítico", `${cura ? `{{Regeneração Frenética=cura acelerada ${cura} por 3 rodadas}}` : ""}${volta ? ` {{Garra Atroz=${novo === usos ? "os usos já estão no máximo" : `recupera 1 uso (${novo} de ${maximo})`}}}` : ""}`);
    }
    if (tipo === "touro") {
      const dano = danoDoTouro(fonte, this.system.ficha.numero("for_mod"));
      return dano ? chat("Selvageria do Touro", `{{Se o alvo falhar=${dano.cheio} de dano}} {{Se o alvo resistir=${dano.resistido} de dano}}`) : null;
    }
    if (tipo === "constricao" && formaAtiva(fonte, tipo)) return chat("Constrição", `{{Dano=[[1d8 + ${rolarMetade}]]}} {{Em=quem você está agarrando, no início do seu turno}}`);
    if (tipo === "pisotear" && formaAtiva(fonte, tipo)) return chat("Pisotear", `{{Dano=[[4d6 + ${rolarMetade} + @{for_mod}]]}} {{Reflexos=CD [[10 + @{meio_nivel} + @{for_mod}]] reduz à metade}} {{Em=criaturas duas ou mais categorias menores}}`);
    if (tipo === "dilacerar" && formaAtiva(fonte, tipo)) {
      const [id, garras] = Object.entries(this.system.rep_arma ?? {}).find(([, a]) => a.xarma_origem === "forma:garras") ?? Object.entries(this.system.rep_arma ?? {}).find(([, a]) => ehNatural(a) && /garra/i.test(a.xarma_nome)) ?? [];
      if (!id) return avisar("Dilacerar", "precisa de ataques de garra (forma Garras e Presas).");
      const ajuste = this.#ajusteDaArma(garras, { semGolpe: true }), dado = String(ajuste.dado || garras.xarma_dano).replace(/^(\d*)d/i, (_, n) => `${(Number(n) || 1) + 1}d`);
      return this.executarMacro(`&{template:default} {{name=Dilacerar}} ${macroDeArma("{{Dano=[[@{xarma_dano} + @{meio_nivel} + @{xarma_habilidade}]]}}", garras.xarma_tipo, { ...ajuste, dado })} {{Quando=duas garras acertam o mesmo alvo na rodada}}`, this.linha("arma", id));
    }
    return null;
  }

  /** Início do turno do Druida ou do Metamorfo (depois da cura acelerada). */
  async #passarRodadaDoDruida(terminou) {
    const fonte = this.system._source, e = estadoDoDruida(fonte);
    if (!temRodadaDaForma(fonte)) return;
    const { estado, terminou: acabou } = rodadaDaForma(fonte);
    await this.#gravarDruida(estado);
    if (e.rf) { await this.sincronizarBonusDeTalentos(); await this.#cortarPv(); }
    terminou.push(...acabou);
  }

  /** Aba Habilidades: os mesmos botões do quadro. undefined = não é daqui. */
  #usarDoDruida(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDaForma(fonte)) return undefined;
    if (ehForma(dados.xtal_concedido)) return this.#mexerNoDruida(emForma(fonte) && nadaMudou(fonte) ? "normal" : "assumir");
    const acao = dados.xtal_concedido ? { [ESPIRITO]: "espirito", "druida:empatia-selvagem": "empatia", "metamorfo:instinto-carnivoro": "carnivoro" }[dados.xtal_concedido]
      : temTalentoDeDruida(fonte, chave) ? { "recomposicao-rapida": "recompor", "resiliencia-feral": "feral", "lider-da-matilha": "lider", "regeneracao-frenetica": "critico", "garra-atroz": "critico", "selvageria-do-touro": "touro" }[chave] : undefined;
    return acao ? this.#mexerNoDruida(acao) : undefined;
  }

  /** Escolhas, nome e PV do companheiro animal ou da montaria (id: a linha da habilidade). */
  mudarCompanheiro(chave, valor, id = linhaDoCompanheiro(this.system._source)?.[0]) {
    if (!linhasDosCompanheiros(this.system._source).some(([x]) => x === id)) return null;
    if (id === linhaDoAutomato(this.system._source)?.[0] && String(chave).startsWith("mod:")) return this.#instalarNoAutomato(String(chave).slice(4), valor);
    const novo = mudarCompanheiro(this.system._source, chave, valor, id), doAutomato = id === linhaDoAutomato(this.system._source)?.[0];
    return this.update({ [`system.rep_talento.${id}.xtal_estado`]: JSON.stringify(doAutomato ? aoCair(this.system._source, novo) : novo) });
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Necromante (module/roll20/necromante.mjs)                                                    */
  /* -------------------------------------------------------------------------------------------- */

  #gravarNecromante(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoItem(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Campos do quadro: Valor, criaturas com a Peste e nomes do Fogo Amigo Maior. */
  mudarNecromante(campo, valor) {
    const fonte = this.system._source;
    if (!CAMPOS_DO_NECROMANTE.includes(campo) || !linhaDoItem(fonte)) return null;
    const e = estadoDoNecromante(fonte), n = Math.max(0, inteiro(valor));
    return this.#gravarNecromante({ ...e, ...(campo === "fog" ? { fog: String(valor ?? "").trim() } : campo === "val" ? { val: n, us: null } : { pes: Math.min(30, n) }) });
  }

  /** O dano do último ataque ou magia vai para o campo Valor; só o da foice serve para a cura dela. */
  async #anotarDano(dano, foice = false) {
    const fonte = this.system._source, foicedele = Object.values(fonte.rep_arma ?? {}).some(ehFoice), quer = foicedele || Object.values(fonte.rep_talento ?? {}).some((t) => t.xtal_concedido === COLHEITA);
    if (!linhaDoItem(fonte) || !quer || !(inteiro(dano) > 0)) return;
    await this.#gravarNecromante({ ...estadoDoNecromante(fonte), val: inteiro(dano), us: foice ? null : ["foice"] });
  }

  /** O gasto de 1 PM da reserva de Necromante; null = não há (e avisa). */
  #pmDoNecromante(nome) {
    const [id, l] = Object.entries(this.system._source.rep_pms ?? {}).find(([, x]) => x.xpm_classe === "necromante") ?? [], pm = inteiro(l?.xpm_atual);
    if (!id || pm < 1) { ui.notifications.warn(`${nome}: custa 1 PM e não resta nenhum.`); return null; }
    return { gasto: { [`system.rep_pms.${id}.xpm_atual`]: pm - 1 }, texto: ` {{PM=1 PM, ${pm === 2 ? "resta" : "restam"} ${pm - 1}}}` };
  }

  /** Botões do quadro do Necromante na aba Ataques. */
  async #mexerNoNecromante(acao) {
    const fonte = this.system._source, e = estadoDoNecromante(fonte), ficha = this.system.ficha, tem = (k) => temTalentoDeNecromante(fonte, k), val = Math.max(0, inteiro(e.val));
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    const chat = (nome, texto) => this.executarMacro(`&{template:default} {{name=${nome}}} ${texto}`);
    const resta = (gasto) => { const n = Object.values(gasto)[0]; return `Usos hoje: ${n === 1 ? "resta 1" : `restam ${n}`}.`; };
    if (acao === "item") return this.#gravarNecromante({ ...e, sem: !e.sem });
    if (["foice", "colheita", "purgatorio"].includes(acao)) {
      const nome = { foice: "Cura da foice", colheita: "Colheita Sombria", purgatorio: "Purgatório" }[acao], us = e.us ?? [], pv = inteiro(fonte.pv), maximo = ficha.numero("pv_max");
      if (!val) return avisar(nome, "escreva antes o dano no campo Valor.");
      if (acao !== "purgatorio" && us.includes(acao)) return avisar(nome, acao === "foice" ? "este dano não veio da foice ou já foi usado." : "este dano já foi usado.");
      if (acao === "colheita") {
        const tinha = inteiro(fonte.pv_temp), novo = somarPvTemporarios(tinha, val, maximo);
        await this.#gravarNecromante({ ...e, us: [...us, acao] }, { "system.pv_temp": novo });
        return this.#mensagem(`${this.name}: ${nome}`, [`PV temporários: ${tinha} → ${novo}${novo - tinha < val ? " (o limite é metade dos PV)" : ""}.`]);
      }
      const gasto = acao === "purgatorio" ? this.#gastarDoDia(PURGATORIO, nome) : {};
      if (!gasto) return null;
      const depois = Math.max(pv, Math.min(maximo, pv + val));
      await this.#gravarNecromante({ ...e, ...(acao === "foice" ? { us: [...us, acao] } : { val: 0, us: null }) }, { ...gasto, "system.pv": depois });
      return this.#mensagem(`${this.name}: ${nome}`, [...(acao === "purgatorio" ? [`Ignora ${val} de dano.`] : []), `PV: ${pv} → ${depois}.`, ...(acao === "purgatorio" ? [resta(gasto)] : [])]);
    }
    if (acao === "duro") {
      const gasto = this.#gastarDoDia("talento:duro-de-matar", "Duro de Matar");
      if (!gasto) return null;
      await this.update(gasto);
      return this.#mensagem(`${this.name}: Duro de Matar`, ["Ignora completamente o dano que mataria você.", resta(gasto)]);
    }
    if (acao === "ossos" && tem("armadura-de-ossos")) {
      if (e.oss) return avisar("Armadura de Ossos", "já está valendo.");
      const pm = this.#pmDoNecromante("Armadura de Ossos");
      if (!pm) return null;
      await this.#gravarNecromante({ ...e, oss: true }, pm.gasto);
      return chat("Armadura de Ossos", `{{CA=+${valorDosOssos(fonte)} por 1 hora}} {{Não soma=com armadura nem com Armadura Arcana}}${pm.texto}`);
    }
    if (acao === "fim-ossos") return this.#gravarNecromante({ ...e, oss: false });
    if (acao === "lamina" && tem("lamina-profana")) {
      const nome = "Lâmina Profana", armas = Object.entries(fonte.rep_arma ?? {}).filter(([, a]) => String(a.xarma_nome ?? "").trim());
      if (inteiro(e.lar)) return avisar(nome, "já está valendo.");
      if (!armas.length) return avisar(nome, "nenhuma arma na aba Ataques.");
      const arma = armas.length === 1 ? armas[0][0] : await this.#escolher(nome, "Arma", armas.map(([id, a]) => [id, a.xarma_nome]));
      const pm = arma ? this.#pmDoNecromante(nome) : null;
      if (!pm) return null;
      await this.#gravarNecromante({ ...e, lam: arma, lar: MINUTO_DO_NECROMANTE }, pm.gasto);
      return chat(nome, `{{Arma=${escapar(fonte.rep_arma[arma].xarma_nome).replace(/[{}|@[\]=]/g, "")}, por 1 minuto}} {{Dano=de energia negativa. Ignora a imunidade a ela, mas não afeta mortos-vivos}} {{Quem for atingido=não pode ser curado até o fim da rodada}}${pm.texto}`);
    }
    if (acao === "fim-lamina") return this.#gravarNecromante({ ...e, lam: "", lar: 0 });
    if (acao === "peste" && temPeste(fonte)) {
      if (!criaturasDaPeste(fonte)) return avisar("Peste Sanguínea", "escreva antes quantas criaturas falharam no teste.");
      if (inteiro(e.per)) return avisar("Peste Sanguínea", "já está valendo.");
      // O dano rola no começo de cada turno (#passarRodadaDoNecromante), nunca no clique (usuário, 30/12/2026)
      return this.#gravarNecromante({ ...e, per: MINUTO_DO_NECROMANTE });
    }
    if (acao === "fim-peste") return this.#gravarNecromante({ ...e, per: 0 });
    if (acao === "toque" && tem("ritual-do-lich")) return chat("Toque paralisante", "{{Ataque de toque=[[1d20 + @{toque_cac}]]}} {{Dano=[[1d8 + 5]] de energia negativa}} {{Fortitude=CD [[10 + @{meio_nivel} + @{int_mod}]] ou fica paralisado permanentemente}}");
    if (acao === "aura" && tem("ritual-do-lich")) return chat("Aura de medo", "{{Vontade=CD [[10 + @{meio_nivel} + @{int_mod}]], todos a até 18m}} {{Se falhar=abalado por 1 minuto}} {{Se passar=imune por um dia}}");
    if (acao === "esfera") {
      if (fonte.rep_magias9?.[e.esf]) return this.usarLinha("magias9", e.esf);
      const qual = await this.#escolher("A 10ª Esfera", "Magia", [...Object.entries(ESFERAS).map(([k, d]) => [k, `${d.nome} (10 PM)`]), ["propria", "Criar a minha"]]);
      if (!qual) return null;
      const catalogo = await carregarCatalogo().catch(() => null), texto = catalogo?.classes?.find((c) => c.id === "necromante")?.habilidades?.find((h) => h.id === "10-esfera")?.descricao ?? "";
      const id = await this.adicionarLinha("magias9", linhaDaEsfera(qual, texto));
      await this.#gravarNecromante({ ...e, esf: id });
      return this.#mensagem(`${this.name}: A 10ª Esfera`, [`${ESFERAS[qual]?.nome ?? "A sua magia"} está na aba Magias, no 9º ciclo.`, ...(ESFERAS[qual] ? [] : ["Junte o custo e o efeito de 3 magias que somem até 10 níveis."]), "Não precisa preparar e sai uma vez por dia. Para trocar, apague a linha."]);
    }
    return null;
  }

  /** Peste Sanguínea: 1d6 + INT em cada criatura; a soma vira PV temporários. */
  async #rolarPeste() {
    const fonte = this.system._source, n = criaturasDaPeste(fonte), int = this.system.ficha.numero("int_mod"), rolagens = [];
    if (!n) return null;
    for (let i = 0; i < n; i++) rolagens.push(await rolarNoFoundry(`1d6 ${int < 0 ? "-" : "+"} ${Math.abs(int)}`));
    const total = rolagens.reduce((s, r) => s + Math.max(0, r.total), 0), tinha = inteiro(fonte.pv_temp), novo = somarPvTemporarios(tinha, total, this.system.ficha.numero("pv_max"));
    if (novo !== tinha) await this.update({ "system.pv_temp": novo });
    return this.#mensagem(`${this.name}: Peste Sanguínea`, [`Energia negativa em cada criatura: ${rolagens.map((r) => `<span class="t13-rolagem">${r.total}</span>`).join(" ")}`, `Total ${total}. PV temporários: ${tinha} → ${novo}${novo - tinha < total ? " (o limite é metade dos PV)" : ""}.`], rolagens.map((r) => r.roll).filter(Boolean));
  }

  /** O que o Necromante soma ao chat da magia: teste sem o Item de Poder e a Peste. */
  async #chatDoNecromante({ magia, classe }, ciclo) {
    const fonte = this.system._source, ficha = this.system.ficha;
    if (classe !== "necromante" || !linhaDoItem(fonte)) return "";
    const cd = cdSemItem(fonte, ciclo);
    let texto = chatDaPeste(fonte, magia, classe, 10 + ficha.numero("meio_nivel") + ficha.numero("int_mod"));
    if (cd) {
      const { total } = await rolarNoFoundry(ficha.expandir("1d20 + @{identificar_magia}", null, { numerico: true }));
      texto += `{{Sem o Item de Poder=Identificar Magia ${total} contra CD ${cd}: ${total >= cd ? "a magia funciona" : "a magia falha, e os PM foram gastos"}}}`;
    }
    return texto;
  }

  /** Início do turno do Necromante: rola a Peste e conta as rodadas. */
  async #passarRodadaDoNecromante(terminou) {
    const linha = linhaDoItem(this.system._source);
    if (!linha?.[1].xtal_estado) return;
    if (inteiro(estadoDoNecromante(this.system._source).per)) await this.#rolarPeste();
    const { estado, terminou: acabou } = rodadaDoNecromante(this.system._source);
    if (escreverEstado(estado) !== linha[1].xtal_estado) await this.#gravarNecromante(estado);
    terminou.push(...acabou);
  }

  /** Botão Usar da aba Habilidades: o que é do quadro; undefined = não é. */
  #usarDoNecromante(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDoItem(fonte)) return undefined;
    const acao = dados.xtal_concedido ? { [PURGATORIO]: "purgatorio", [ESFERA]: "esfera", [COLHEITA]: "colheita" }[dados.xtal_concedido]
      : temTalentoDeNecromante(fonte, chave) ? { "duro-de-matar": "duro", "armadura-de-ossos": "ossos", "lamina-profana": "lamina", "peste-sanguinea": "peste" }[chave] : undefined;
    return acao ? this.#mexerNoNecromante(acao) : undefined;
  }

  /** Horda Cinzenta, Controle de Grupo e Colapso Temporal: põem e tiram as magias deles, com os dados do compêndio. */
  async #magiasDaHorda(fonte) {
    const listas = [{ vaga: VAGA_DA_HORDA, ...magiasDaHorda(fonte) }, ...magiasDoCronomante(fonte), ...magiasDoNumeromante(fonte)], faltam = listas.flatMap((l) => l.faltam.map((m) => [...m, l.vaga])), sobram = listas.flatMap((l) => l.sobram), update = {};
    for (const [secao, id] of sobram) Object.assign(update, apagar(`system.rep_${secao}`, id));
    const compendio = faltam.length ? await game.packs?.get("tormenta13.magias")?.getDocuments() : null;
    for (const [nome, ciclo, vaga] of compendio ? faltam : []) {
      const item = noCompendio(compendio, nome, "Arcana", ciclo);
      if (!item) continue;
      const { secao, dados } = linhaDeItem(item), ordem = Math.max(0, ...Object.values(fonte[`rep_${secao}`] ?? {}).map((l) => Number(l.ordem) || 0)) + 1;
      update[`system.rep_${secao}.${foundry.utils.randomID()}`] = { ...dados, ...(vaga === VAGA_DO_COLAPSO ? { xmagias_detalhes: comTempoFixo(dados.xmagias_detalhes) } : {}), xmagias_vaga: vaga, xmagias_fora: true, xmagias_info: true, ordem: ordem + Object.keys(update).length };
    }
    return update;
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Numeromante (module/roll20/numeromante.mjs)                                                  */
  /* -------------------------------------------------------------------------------------------- */

  #gravarNumeromante(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoItemDosNumeros(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Botões do quadro do Numeromante na aba Ataques. */
  async #mexerNoNumeromante(acao) {
    const fonte = this.system._source, e = estadoDoNumeromante(fonte);
    if (acao === "item") return this.#gravarNumeromante({ ...e, sem: !e.sem });
    if (acao === "angulo" && temTalentoDeNumeromante(fonte, "angulo-crescente")) {
      if (e.ang) { ui.notifications.warn("Ângulo Crescente: já está ativado para a próxima magia."); return null; }
      const gasto = this.#gastarDoDia(ANGULO, "Ângulo Crescente");
      if (!gasto) return null;
      await this.#gravarNumeromante({ ...e, ang: true }, gasto);
      const n = Object.values(gasto)[0];
      return this.#mensagem(`${this.name}: Ângulo Crescente`, ["Na próxima magia, cada dado que cair no máximo dá 2 PV temporários por 3 rodadas.", `Usos hoje: ${n === 1 ? "resta 1" : `restam ${n}`}.`]);
    }
    if (acao === "esfera") {
      if (fonte.rep_magias9?.[e.esf]) return this.usarLinha("magias9", e.esf);
      const qual = await this.#escolher("A 10ª Esfera", "Magia", [...Object.entries(ESFERAS_DOS_NUMEROS).map(([k, d]) => [k, `${d.nome} (10 PM)`]), ["propria", "Criar a minha"]]);
      if (!qual) return null;
      const catalogo = await carregarCatalogo().catch(() => null), texto = catalogo?.classes?.find((c) => c.id === "numeromante")?.habilidades?.find((h) => h.id === "10-esfera")?.descricao ?? "", pronta = ESFERAS_DOS_NUMEROS[qual];
      await this.#gravarNumeromante({ ...e, esf: await this.adicionarLinha("magias9", linhaDaEsferaDosNumeros(qual, texto)) });
      return this.#mensagem(`${this.name}: A 10ª Esfera`, [`${pronta?.nome ?? "A sua magia"} está na aba Magias, no 9º ciclo.`, ...(pronta ? [] : ["Junte o custo e o efeito de 3 magias que somem até 10 níveis."]), "Não precisa preparar e sai uma vez por dia. Para trocar, apague a linha."]);
    }
    return null;
  }

  /** Teste para lançar sem o Item de Poder. */
  async #chatDoNumeromante({ classe }, ciclo) {
    const cd = classe === "numeromante" ? cdSemItemDosNumeros(this.system._source, ciclo) : 0;
    if (!cd) return "";
    const { total } = await rolarNoFoundry(this.system.ficha.expandir("1d20 + @{identificar_magia}", null, { numerico: true }));
    return `{{Sem o Item de Poder=Identificar Magia ${total} contra CD ${cd}: ${total >= cd ? "a magia funciona" : "a magia falha, e os PM foram gastos"}}}`;
  }

  /** Confere os dados que a magia rolou: Aplicar Constante, Ângulo Crescente, Truque das Equações e Dados do Destino. */
  async #depoisDoNumeromante(macro, linha, { conta, reserva, ciclo, destino }) {
    if (!linhaDoItemDosNumeros(this.system._source)) return;
    const texto = this.system.ficha.expandir(macro, linha), rolagens = [];
    for (const campo of texto.matchAll(/\{\{(?:Dano|Cura|Níveis afetados)(?: \d+)?\s*[:=][^{}]*\}\}/g)) {
      const antes = (texto.slice(0, campo.index).match(/(?<!\$)\[\[/g) ?? []).length, n = (campo[0].match(/(?<!\$)\[\[/g) ?? []).length;
      rolagens.push(...this._rolagens.slice(antes, antes + n));
    }
    const fonte = this.system._source, r = depoisDaMagiaDoNumeromante(fonte, { dados: rolagens.flatMap((x) => x.dados ?? []), maximizada: conta.maximizar, ciclo, destino });
    if (!r.texto.length) return;
    const gasto = {};
    if (r.pm && reserva) {
      const atual = inteiro(fonte.rep_pms[reserva].xpm_atual), novo = Math.max(atual, Math.min(atual + r.pm, this.system.ficha.numero("xpm_total", this.system.ficha.linha("pms", reserva))));
      gasto[`system.rep_pms.${reserva}.xpm_atual`] = novo;
      r.texto.push(novo > atual ? `Recupera 1 PM: ${atual} → ${novo}.` : "Os PM já estão no máximo.");
    }
    await this.#gravarNumeromante(r.estado, gasto);
    if (r.pv) await this.#efeitoDoNinja("Ângulo Crescente", { rodadas: 3, duracao: "3 rodadas", pv: r.pv, pessoal: true });
    await this.#mensagem(`${this.name}: ${linha?.dados?.xmagias_nome ?? "magia"}`, r.texto.map(escapar));
  }

  /** Botão Usar da aba Habilidades: o que é do quadro; undefined = não é. */
  #usarDoNumeromante(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDoItemDosNumeros(fonte)) return undefined;
    const acao = dados.xtal_concedido === ESFERA_DOS_NUMEROS ? "esfera" : !dados.xtal_concedido && chave === "angulo-crescente" ? "angulo" : "";
    return acao ? this.#mexerNoNumeromante(acao) : undefined;
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Usurpador (module/roll20/essencias.mjs)                                                      */
  /* -------------------------------------------------------------------------------------------- */

  #gravarEssencias(estado, mais = {}) {
    return this.update({ "system.essencias": escreverEssencias(estado), ...mais });
  }
  #reservaDeEssencia() {
    const [id, l] = Object.entries(this.system._source.rep_pms ?? {}).find(([, x]) => x.xpm_classe === USURPADOR) ?? [];
    return id ? { id, atual: inteiro(l.xpm_atual), total: this.system.ficha.numero("xpm_total", this.system.ficha.linha("pms", id)) } : null;
  }

  /** Campo do criador. Se a essência está ativa, os efeitos dela mudam junto. */
  async mudarEssencia(id, campo, valor) {
    const estado = mudarEssencia(this.system._source, id, campo, valor);
    await this.#gravarEssencias(estado);
    return this.#acertarEssenciaAtiva(id);
  }
  #acertarEssenciaAtiva(id) {
    const x = estadoDasEssencias(this.system._source).lista.find((y) => y.id === id), ativa = ativaDaEssencia(this.system._source, id);
    if (!x || !ativa) return null;
    return this.#guardarMagiasAtivas(this.magiasAtivas.map((a) => (a.id === ativa.id ? { ...a, nome: x.nome || a.nome, efeitos: x.efeitos ?? [] } : a)));
  }

  /** Botões do painel: "ativar:id", "usar:id:n", "nova:modelo"... */
  async mexerEssencia(pedido) {
    const fonte = this.system._source, [acao, id = "", resto = ""] = String(pedido).split(":"), estado = estadoDasEssencias(fonte), x = estado.lista.find((y) => y.id === id), tem = (t) => temTalentoDeUsurpador(fonte, t);
    const avisar = (texto) => { ui.notifications.warn(texto); return null; }, tirar = (ids) => this.#guardarMagiasAtivas(this.magiasAtivas.filter((a) => !ids.includes(a.id)));
    if (!nivelDeUsurpador(fonte)) return null;
    if (acao === "nova") return this.#gravarEssencias({ ...estado, lista: [...estado.lista, essenciaNova(foundry.utils.randomID(), id)] });
    if (acao === "obs" || acao === "cond") return this.#gravarEssencias({ ...estado, [acao]: !estado[acao] });
    if (acao === "devorar" || acao === "desalmado") {
      if (!tem(acao)) return null;
      const linha = `usurpador:${acao}`, ligado = acao === "devorar" ? devorarAtivo(fonte) : desalmadoAtivo(fonte);
      return ligado ? tirar(this.magiasAtivas.filter((a) => a.linha === linha).map((a) => a.id)) : this.#ligarDoUsurpador(acao);
    }
    if (acao === "absorver") return this.#absorver();
    if (acao === "lendaria") return this.#resistenciaLendaria();
    if (acao === "autofagia" && !x) {
      const pares = essenciasAtivas(fonte).map((a) => [a.essencia, a.nome]);
      if (!pares.length) return avisar("Autofagia: nenhuma essência ativa.");
      const qual = pares.length === 1 ? pares[0][0] : await this.#escolher("Autofagia", "Essência", pares);
      return qual ? this.mexerEssencia(`autofagia:${qual}`) : null;
    }
    if (!x) return null;
    const ativa = ativaDaEssencia(fonte, id);
    if (acao === "linha") {
      await this.#gravarEssencias(mudarLinhas(fonte, id, resto));
      return this.#acertarEssenciaAtiva(id);
    }
    if (acao === "esquecer") {
      if (ativa) await tirar([ativa.id]);
      return this.#gravarEssencias({ ...estado, lista: estado.lista.filter((y) => y.id !== id) });
    }
    if (acao === "texto") return this.#mensagem(`${this.name}: ${x.nome || "Essência"}`, [["Ação", x.acao], ["Alcance", x.alcance], ["Área ou alvo", x.area]].filter(([, v]) => v).map(([r, v]) => `<b>${r}:</b> ${escapar(v)}`).concat(escapar(x.desc || "Sem descrição.")));
    if (acao === "ativar") return this.#ativarEssencia(x);
    if (!ativa) return avisar(`${x.nome || "Essência"}: ative antes de usar.`);
    if (acao === "dispensar") return tirar([ativa.id]);
    if (acao === "usar") {
      const ataque = x.ataques?.[Number(resto)];
      return ataque ? this.executarMacro(macroDoAtaque(x, ataque, contasDasEssencias(fonte, this.system.ficha), contaDaAtivacao(fonte, x, { metas: ativa.metas ?? [], vira: ativa.vira ?? [] }).notas.filter((n) => n.startsWith("Ampliar")))) : null;
    }
    if (acao === "virar") {
      const outra = estado.lista.find((y) => y.id === resto);
      if (!outra) return null;
      // Mutável: a que entra fica com o tempo que faltava da primeira
      const nova = { ...novaEssenciaAtiva(fonte, outra, { metas: ativa.metas ?? [], vira: (ativa.vira ?? []).filter((v) => v !== resto) }), id: foundry.utils.randomID(), rodadas: ativa.rodadas };
      const lugar = await this.#vagaDaMagia(nova);
      if (!lugar) return null;
      await this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => a.id !== ativa.id && !lugar.sai.includes(a.id)), { ...nova, vaga: lugar.vaga }]);
      return this.#mensagem(`${this.name}: Essência Mutável`, [`${escapar(x.nome)} vira ${escapar(outra.nome)}.`]);
    }
    if (acao === "autofagia" && tem("autofagia")) {
      const gasto = this.#gastarDoDia(AUTOFAGIA, "Autofagia");
      if (!gasto) return null;
      const tinha = inteiro(fonte.pv_temp), novo = somarPvTemporarios(tinha, pvDaAutofagia(fonte, ativa), this.system.ficha.numero("pv_max"));
      await tirar([ativa.id]);
      await this.update({ ...gasto, "system.pv_temp": novo });
      return this.#mensagem(`${this.name}: Autofagia`, [`${escapar(ativa.nome)} se dissipa: +${novo - tinha} PV temporários (total ${novo}).`]);
    }
    return null;
  }

  #ligarDoUsurpador(qual) {
    const nova = { ...habilidadeAtiva(this.system._source, qual), id: foundry.utils.randomID() };
    return this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => a.linha !== nova.linha), nova]);
  }

  async #ativarEssencia(x) {
    const fonte = this.system._source, op = escolhasAoAtivar(fonte, x), nome = x.nome || "Essência";
    let marcado = {};
    if (op) {
      const lista = (nomeDoCampo, pares, vazio) => `<select name="${nomeDoCampo}">${vazio ? `<option value="">${vazio}</option>` : ""}${pares.map(([v, t]) => `<option value="${escapar(v)}">${escapar(t)}</option>`).join("")}</select>`;
      const metas = !op.metas.length ? "" : op.livre ? op.metas.map((m) => `<label><input type="checkbox" name="meta-${m.id}" /> ${m.nome}</label>`).join("<br>")
        : `<label>Essência da Metamagia: ${lista("meta", op.metas.map((m) => [m.id, `${m.nome} (+${m.pe} PE)`]), "Nenhuma")}</label>`;
      const vira = op.outras.length ? `<br><label>Mutável vira: ${lista("vira1", op.outras, "—")}</label>${op.livre ? `<br><label>e depois: ${lista("vira2", op.outras, "—")}</label>` : ""}` : "";
      try {
        marcado = await foundry.applications.api.DialogV2.prompt({ window: { title: `Ativar ${nome}` }, content: `<label>Custo: ${lista("modo", op.modos)}</label><br>${metas}${vira}`, rejectClose: true,
          ok: { label: "Ativar", callback: (_evento, botao) => { const el = botao.form.elements, v = (k) => el[k]?.value ?? "";
            return { modo: v("modo"), metas: op.livre ? op.metas.filter((m) => el[`meta-${m.id}`]?.checked).map((m) => m.id) : [v("meta")].filter(Boolean), vira: [v("vira1"), v("vira2")] }; } } });
      } catch { return null; }
      if (!marcado) return null;
    }
    const conta = contaDaAtivacao(fonte, x, marcado), reserva = this.#reservaDeEssencia(), pe = reserva?.atual ?? 0;
    if (conta.metas.includes("mutavel") && !conta.vira.length) { ui.notifications.warn("Essência Mutável: escolha a segunda essência."); return null; }
    if (conta.gasto > pe) { ui.notifications.warn(`${nome} custa ${conta.gasto} PE e só há ${pe}.`); return null; }
    const nova = novaEssenciaAtiva(fonte, x, conta), lugar = await this.#vagaDaMagia(nova);
    if (!lugar) return null;
    const saem = [...lugar.sai, ...conta.sai];
    if (conta.gasto) await this.update({ [`system.rep_pms.${reserva.id}.xpm_atual`]: pe - conta.gasto });
    await this.#guardarMagiasAtivas([...this.magiasAtivas.filter((a) => !saem.includes(a.id)), { ...nova, id: foundry.utils.randomID(), vaga: lugar.vaga }]);
    return this.#mensagem(`${this.name}: ${nome}`, [...(x.desc ? [escapar(x.desc)] : []), ...conta.notas.map(escapar), `${nova.duracao}. ${conta.gasto} PE, ${pe - conta.gasto === 1 ? "resta" : "restam"} ${pe - conta.gasto}.`]);
  }

  /** Absorção: o jogador diz o ND do inimigo derrotado. Desalmado liga junto. */
  async #absorver() {
    const reserva = this.#reservaDeEssencia();
    if (!reserva || nivelDeUsurpador(this.system._source) < 10) return null;
    const nd = inteiro(await this.#escolher("Absorção", "ND do inimigo derrotado", Array.from({ length: 30 }, (_, i) => [String(i + 1), String(i + 1)])));
    if (!nd) return null;
    const novo = Math.max(reserva.atual, Math.min(reserva.total, reserva.atual + nd)), desalmado = temTalentoDeUsurpador(this.system._source, "desalmado");
    await this.update({ [`system.rep_pms.${reserva.id}.xpm_atual`]: novo });
    if (desalmado) await this.#ligarDoUsurpador("desalmado");
    return this.#mensagem(`${this.name}: Absorção`, [`+${novo - reserva.atual} PE (${novo} de ${reserva.total}).`, ...(desalmado ? ["Desalmado: +3 na CD das essências por 1 minuto."] : [])]);
  }

  async #resistenciaLendaria() {
    const fonte = this.system._source, nome = "Resistência Lendária";
    if (!temTalentoDeUsurpador(fonte, "resistencia-lendaria")) return null;
    const ativas = essenciasAtivas(fonte), tenho = CONDICOES_DA_LENDARIA.filter((c) => this.condicoesAtivas().has(c)), quantas = quantasDaLendaria(fonte), rotulo = (c) => c.replace(/^./, (l) => l.toUpperCase());
    if (!ativas.length) { ui.notifications.warn(`${nome}: nenhuma essência ativa para consumir.`); return null; }
    if (!tenho.length) { ui.notifications.warn(`${nome}: nenhuma condição da lista está marcada na ficha.`); return null; }
    if (!this.#gastarDoDia(LENDARIA, nome)) return null;
    const qual = ativas.length === 1 ? ativas[0].id : await this.#escolher(nome, "Consumir", ativas.map((a) => [a.id, a.nome]));
    if (!qual) return null;
    let livres = tenho;
    if (tenho.length > quantas) {
      const pares = quantas === 1 ? tenho.map((c) => [c, rotulo(c)]) : tenho.flatMap((c, i) => tenho.slice(i + 1).map((d) => [`${c},${d}`, `${rotulo(c)} e ${rotulo(d)}`]));
      const escolha = await this.#escolher(nome, "Livrar-se de", pares);
      if (!escolha) return null;
      livres = escolha.split(",");
    }
    await this.#guardarMagiasAtivas(this.magiasAtivas.filter((a) => a.id !== qual));
    await this.update(this.#gastarDoDia(LENDARIA, nome));
    for (const c of livres) await this.toggleStatusEffect(c, { active: false });
    return this.#mensagem(`${this.name}: ${nome}`, [`${escapar(ativas.find((a) => a.id === qual).nome)} se dissipa. Livre de: ${livres.map(rotulo).join(", ")}.`]);
  }

  /** Botão Usar da aba Habilidades: o que tem botão no painel; undefined = não é. */
  #usarDoUsurpador(dados, chave) {
    if (!nivelDeUsurpador(this.system._source)) return undefined;
    const acao = dados.xtal_concedido ? { "usurpador:absorcao": "absorver" }[dados.xtal_concedido] : { autofagia: "autofagia", "resistencia-lendaria": "lendaria", devorar: "devorar", desalmado: "desalmado", "conduite-de-alma": "cond" }[chave];
    return acao ? this.mexerEssencia(acao) : undefined;
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Geomante (module/roll20/geomante.mjs e servo.mjs)                                            */
  /* -------------------------------------------------------------------------------------------- */

  #gravarGeomante(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoServo(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }
  /** Gasta PM da reserva de Geomante: o update, ou null se não há. */
  #pmDeGeomante(custo, nome) {
    const [id, l] = Object.entries(this.system._source.rep_pms ?? {}).find(([, x]) => x.xpm_classe === GEOMANTE) ?? [], pm = inteiro(l?.xpm_atual);
    if (!id || pm < custo) { ui.notifications.warn(`${nome} custa ${custo} PM e só há ${pm}.`); return null; }
    return { update: { [`system.rep_pms.${id}.xpm_atual`]: pm - custo }, texto: `${custo} PM, ${pm - custo === 1 ? "resta" : "restam"} ${pm - custo}.` };
  }

  /** Pancada ou tiro do Servo. primeiro = o botão "1º ataque" da Forma Pura de Luz ou Trevas. */
  #atacarComOServo(c, tiro, nome, primeiro) {
    const mais = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`), g = tiro ?? c, el = c.pura?.el, cura = primeiro && el === "luz", fome = primeiro && el === "trevas";
    return this.executarMacro(`&{template:default} {{name=${nome}: ${tiro ? `tiro (até ${tiro.alcance}m)` : "pancada"}}} {{Ataque=[[1d20 ${mais(g.ataque.total)}]]}} {{${cura ? "Cura (Carrasco da Morte)" : "Dano"}=[[${c.dado} ${mais(g.dano.total)}]]${c.descritor && !cura ? ` de ${c.descritor}` : ""}}}`
      + `${fome ? " {{Fome de Vida=[[5d8 + 15]] de dano profano}}" : ""} {{Crítico=${c.critico}}}`);
  }

  /** Botões da aba Servo. */
  async #mexerNoServo(pedido) {
    const [acao, qual = ""] = pedido.split(":"), fonte = this.system._source, e = estadoDoGeomante(fonte), nivel = nivelDeGeomante(fonte), tem = (x) => temTalentoDeGeomante(fonte, x), avisar = (texto) => { ui.notifications.warn(texto); return null; };
    if (acao === "fora") return this.#gravarGeomante({ ...e, fora: !e.fora, sur: 0, el: "", pr: 0 });
    if (acao === "reverso" && tem("per-aspera-ad-astra")) return this.#gravarGeomante({ ...e, rev: !e.rev });
    if (acao === "cuidado" && tem("cuidado-da-natureza")) {
      const gasto = this.#gastarDoDia(CUIDADO, "Cuidado da Natureza");
      if (!gasto) return null;
      await this.#gravarGeomante({ ...e, fora: true, sur: 0, el: "", pr: 0 }, gasto);
      return this.#mensagem(`${this.name}: Cuidado da Natureza`, ["O Servo Elemental se desfaz e o dano que ele tomaria é ignorado."]);
    }
    if (acao === "esfera" && nivel >= 20) {
      if (fonte.rep_magias9?.[e.esf]) return this.usarLinha("magias9", e.esf);
      const esfera = await this.#escolher("A 10ª Esfera", "Magia", [...Object.entries(ESFERAS_DO_GEOMANTE).map(([k, d]) => [k, `${d.nome} (10 PM)`]), ["propria", "Criar a minha"]]);
      if (!esfera) return null;
      const catalogo = await carregarCatalogo().catch(() => null), texto = catalogo?.classes?.find((c) => c.id === GEOMANTE)?.habilidades?.find((h) => h.id === "10-esfera")?.descricao ?? "", pronta = ESFERAS_DO_GEOMANTE[esfera];
      await this.#gravarGeomante({ ...e, esf: await this.adicionarLinha("magias9", linhaDaEsferaDoGeomante(esfera, texto)) });
      return this.#mensagem(`${this.name}: A 10ª Esfera`, [`${pronta?.nome ?? "A sua magia"} está na aba Magias, no 9º ciclo.`, ...(pronta ? [] : ["Junte o custo e o efeito de 3 magias que somem até 10 níveis."]), "Não precisa preparar e sai uma vez por dia. Para trocar, apague a linha."]);
    }
    if (acao === "sopro") {
      const magia = monstruosaAtiva(fonte);
      if (!magia) return null;
      if (e.sop) return avisar("Forma Monstruosa: o sopro de hoje já foi usado.");
      if (!magia.escolha) return avisar("Forma Monstruosa: escolha a energia do sopro na aba Magias.");
      const c = fichaDoCompanheiro(fonte, linhaDoServo(fonte)[0], { int: this.system.ficha.numero("int_mod"), cd: this.system.ficha.numero("magia_cd") });
      const mensagem = await this.executarMacro(`&{template:default} {{name=Forma Monstruosa: sopro}} {{Dano=[[${nivel}d6]] de ${magia.escolha}}} {{Área=cone de 9m}} {{Reflexos=CD ${10 + Math.floor(nivel / 2) + c.int} reduz à metade}}`);
      if (mensagem) await this.#gravarGeomante({ ...e, sop: true });
      return mensagem;
    }
    if (acao === "dominio" && tem("dominio-dos-elementos")) {
      if (e.dr) return avisar(`Domínio dos Elementos: já está ativo por ${e.dr} ${e.dr === 1 ? "rodada" : "rodadas"}. Troque o ambiente no menu.`);
      if (e.fora) return avisar("Domínio dos Elementos: o Servo está desfeito.");
      const amb = await this.#escolher("Domínio dos Elementos", "Ambiente", Object.entries(AMBIENTES).map(([k, a]) => [k, `${a.nome} (${a.normal})`]));
      const gasto = amb && this.#pmDeGeomante(5, "Domínio dos Elementos");
      if (!gasto) return null;
      await this.#gravarGeomante({ ...e, amb, ant: e.amb ?? "", dr: 10 }, gasto.update);
      return this.#mensagem(`${this.name}: Domínio dos Elementos`, [`${AMBIENTES[amb].nome} em 18m de raio ao redor do Servo, por 1 minuto.`, gasto.texto]);
    }
    if (e.fora) return avisar("O Servo Elemental está desfeito. Invoque de novo na aba Servo.");
    if (acao === "surto" && nivel >= 5) {
      if (e.sur) return avisar("Surto da Natureza: já vale nesta rodada.");
      await this.#gravarGeomante({ ...e, sur: 1 });
      return this.#mensagem(`${this.name}: Surto da Natureza`, [`O Servo tem deslocamento +9m e um ataque natural a mais nesta rodada (ação ${tem("furia-das-estacoes") ? "de movimento" : "padrão"} sua).`]);
    }
    if (acao === "pura" && nivel >= 15) {
      if (e.pr) return avisar(`Forma Pura: já está ativa por ${e.pr} ${e.pr === 1 ? "rodada" : "rodadas"}.`);
      const pares = elementosPossiveis(fonte);
      const el = pares.includes(qual) ? qual : await this.#escolher("Forma Pura", "Elemento", pares.map((k) => [k, ELEMENTOS[k]])), gasto = el && this.#pmDeGeomante(5, "Forma Pura");
      if (!gasto) return null;
      await this.#gravarGeomante({ ...e, el, pr: 10 }, gasto.update);
      return this.#mensagem(`${this.name}: Forma Pura`, [`O Servo vira um elemental: ${ELEMENTOS[el]}, por 1 minuto. Os efeitos estão na aba Servo.`, gasto.texto]);
    }
    return null;
  }

  /** Botão Usar da aba Habilidades: o que tem botão na aba Servo; undefined = não é. */
  #usarDoGeomante(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDoServo(fonte) || !nivelDeGeomante(fonte)) return undefined;
    const acao = { [ESFERA_DO_GEOMANTE]: "esfera", [FORMA_PURA]: "pura", [SURTO]: "surto" }[dados.xtal_concedido] ?? (dados.xtal_concedido ? "" : { "dominio-dos-elementos": "dominio", "cuidado-da-natureza": "cuidado" }[chave]);
    return acao ? this.#mexerNoServo(acao) : undefined;
  }

  /* -------------------------------------------------------------------------------------------- */
  /*  Cronomante (module/roll20/cronomante.mjs)                                                    */
  /* -------------------------------------------------------------------------------------------- */

  #gravarCronomante(novo, mais = {}) {
    return this.update({ [`system.rep_talento.${linhaDoItemDoTempo(this.system._source)[0]}.xtal_estado`]: escreverEstado(novo), ...mais });
  }

  /** Botões do quadro do Cronomante na aba Ataques. */
  async #mexerNoCronomante(acao) {
    const fonte = this.system._source, e = estadoDoCronomante(fonte), ficha = this.system.ficha, tem = (k) => temTalentoDeCronomante(fonte, k);
    const avisar = (nome, motivo) => { ui.notifications.warn(`${nome}: ${motivo}`); return null; };
    const resta = (gasto) => { const n = Object.values(gasto)[0]; return `Usos hoje: ${n === 1 ? "resta 1" : `restam ${n}`}.`; };
    const linhaDe = (chave) => Object.entries(fonte.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === chave)?.[0];
    if (acao === "item") return this.#gravarCronomante({ ...e, sem: !e.sem });
    if (acao === "piscadela") { const id = linhaDe(PISCADELA); return id ? this.usarLinha("talento", id) : null; }
    if (acao === "exilio" && linhaDe(EXILIO)) {
      const gasto = this.#gastarDoDia(EXILIO, "Exílio Cósmico"), pv = inteiro(fonte.pv), cheio = Math.max(pv, ficha.numero("pv_max"));
      if (!gasto) return null;
      await this.update({ ...gasto, "system.pv": cheio });
      return this.#mensagem(`${this.name}: Exílio Cósmico`, ["Você sofre o evento e some. Volta ao seu Plano dez anos depois, com os mesmos itens e dez anos mais velho.", `PV: ${pv} → ${cheio}. PM e usos do dia não voltam.`, "Livra você das condições que não sejam permanentes: desmarque em Parâmetros.", `${AVISO_SEMANAL}.`]);
    }
    if (acao === "inversao" && tem("inversao")) {
      const nome = "Inversão", cura = inversaoCura(fonte), pv = inteiro(fonte.pv), depois = Math.max(pv, Math.min(inteiro(e.ini), ficha.numero("pv_max"))), gasto = this.#gastarDoDia(INVERSAO, nome);
      if (!gasto) return null;
      await this.update({ ...gasto, ...(cura && depois > pv ? { "system.pv": depois } : {}) });
      return this.#mensagem(`${this.name}: ${nome}`, ["Volta para onde começou o turno.", ...(!cura ? [] : !inteiro(e.ini) ? ["A ficha não anotou os PV do começo do turno: ajuste à mão."] : [depois > pv ? `PV: ${pv} → ${depois}.` : "Nenhum PV perdido neste turno."]), resta(gasto)]);
    }
    if (acao === "mais-uma-vez" && tem("mais-uma-vez")) {
      if (e.muv) return avisar("Mais uma Vez", "já está ativado para o próximo turno.");
      const gasto = this.#gastarDoDia(MAIS_UMA_VEZ, "Mais uma Vez");
      if (!gasto) return null;
      await this.#gravarCronomante({ ...e, muv: true }, gasto);
      return this.#mensagem(`${this.name}: Mais uma Vez`, ["Os PV temporários entram no começo do seu próximo turno e duram uma rodada.", resta(gasto)]);
    }
    if (acao === "paradoxos" && tem("paradoxos")) {
      const ultima = this._ultimaMagia, linha = ultima && fonte[`rep_${ultima.secao}`]?.[ultima.id];
      if (!linha) return avisar("Paradoxos", "lance antes uma magia.");
      const gasto = this.#gastarDoDia(PARADOXOS, "Paradoxos");
      if (!gasto) return null;
      await this.update(gasto);
      const n = Object.values(gasto)[0];
      return this.executarMacro(`${ultima.macro.replace(/\{\{PM[:=][^{}]*\}\}/g, "")}{{Paradoxos=vale este resultado, mesmo se for pior. ${n === 1 ? "Resta 1 uso" : `Restam ${n} usos`} hoje}}`, this.linha(ultima.secao, ultima.id));
    }
    if (acao === "renascimento" && tem("renascimento-regenerativo")) {
      const gasto = this.#gastarDoDia(RENASCIMENTO, "Renascimento Regenerativo");
      if (!gasto) return null;
      await this.update({ ...renascimento(fonte, descansoLongo(fonte, ficha).update), ...gasto });
      return this.#mensagem(`${this.name}: Renascimento Regenerativo`, ["Recupera todos os PV, os PM e os usos do dia.", "Livra você das condições negativas que não sejam permanentes: desmarque em Parâmetros.", "Você age imediatamente, como se fosse a sua rodada.", `${AVISO_SEMANAL}.`]);
    }
    if (acao === "esfera") {
      if (fonte.rep_magias9?.[e.esf]) return this.usarLinha("magias9", e.esf);
      const qual = await this.#escolher("A 10ª Esfera", "Magia", [...Object.entries(ESFERAS_DO_TEMPO).map(([k, d]) => [k, `${d.nome} (10 PM)`]), ["propria", "Criar a minha"]]);
      if (!qual) return null;
      const catalogo = await carregarCatalogo().catch(() => null), texto = catalogo?.classes?.find((c) => c.id === "cronomante")?.habilidades?.find((h) => h.id === "10-esfera")?.descricao ?? "";
      const id = await this.adicionarLinha("magias9", linhaDaEsferaDoTempo(qual, texto));
      await this.#gravarCronomante({ ...e, esf: id });
      return this.#mensagem(`${this.name}: A 10ª Esfera`, [`${ESFERAS_DO_TEMPO[qual]?.nome ?? "A sua magia"} está na aba Magias, no 9º ciclo.`, ...(ESFERAS_DO_TEMPO[qual] ? [] : ["Junte o custo e o efeito de 3 magias que somem até 10 níveis."]), "Não precisa preparar e sai uma vez por dia. Para trocar, apague a linha."]);
    }
    return null;
  }

  /** O que o Cronomante soma ao chat da magia: teste sem o Item de Poder e Parar o Tempo de 5 rodadas. */
  async #chatDoCronomante({ magia, classe }, ciclo) {
    const fonte = this.system._source, ficha = this.system.ficha;
    if (classe !== "cronomante" || !linhaDoItemDoTempo(fonte)) return "";
    const cd = cdSemItemDoTempo(fonte, ciclo);
    let texto = tempoFixo(fonte, magia.nome) ? "{{Colapso Temporal=dura sempre 5 rodadas e não pode ser anulada}}" : "";
    if (cd) {
      const { total } = await rolarNoFoundry(ficha.expandir("1d20 + @{identificar_magia}", null, { numerico: true }));
      texto += `{{Sem o Item de Poder=Identificar Magia ${total} contra CD ${cd}: ${total >= cd ? "a magia funciona" : "a magia falha, e os PM foram gastos"}}}`;
    }
    return texto;
  }

  /** Início do turno do Cronomante, depois das magias: guarda os PV (Inversão) e solta Mais uma Vez. */
  async #passarRodadaDoCronomante() {
    const fonte = this.system._source, linha = linhaDoItemDoTempo(fonte);
    if (!linha) return;
    const { estado, temporarios } = rodadaDoCronomante(fonte, this.system.ficha.numero("int_mod"));
    if (escreverEstado(estado) !== String(linha[1].xtal_estado ?? "")) await this.#gravarCronomante(estado);
    if (!temporarios) return;
    await this.#efeitoDoNinja("Mais uma Vez", { rodadas: 1, duracao: "1 rodada", pv: temporarios, pessoal: true });
    await this.#mensagem(`${this.name}: Mais uma Vez`, [`${temporarios} PV temporários até o começo do seu próximo turno.`]);
  }

  /** Botão Usar da aba Habilidades: o que é do quadro; undefined = não é. */
  #usarDoCronomante(dados, chave) {
    const fonte = this.system._source;
    if (!linhaDoItemDoTempo(fonte)) return undefined;
    const acao = dados.xtal_concedido ? { [ESFERA_DO_TEMPO]: "esfera", [EXILIO]: "exilio" }[dados.xtal_concedido]
      : temTalentoDeCronomante(fonte, chave) ? { inversao: "inversao", "mais-uma-vez": "mais-uma-vez", paradoxos: "paradoxos", "renascimento-regenerativo": "renascimento" }[chave] : undefined;
    return acao ? this.#mexerNoCronomante(acao) : undefined;
  }

  /** Rolagens do companheiro: comp-atacar, comp-teia, comp-teste:<nome>. */
  async #rolarCompanheiro(id, acao) {
    const c = fichaDoCompanheiro(this.system._source, id, { sab: this.system.ficha.numero("sab_mod"), int: this.system.ficha.numero("int_mod"), cd: this.system.ficha.numero("magia_cd"), pvMax: this.system.ficha.numero("pv_max") }), [tipo, qual] = acao.split(":"), mais = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
    if (!c) return null;
    if (tipo === "comp-voltar") return this.mudarCompanheiro("pv", "", id);
    if (c.tipo === "automato" && (tipo === "comp-mod" || tipo === "comp-atordoar")) return tipo === "comp-mod" ? this.#instalarNoAutomato(qual, !estadoDoAutomato(this.system._source).mod?.[qual]) : this.#atordoarOArtifice();
    if (c.pv <= 0 && !(c.tipo === "automato" && c.segunda?.pv > 0)) return ui.notifications.warn(`${c.nome}: está com 0 PV ou menos.`);
    if (c.fora) return ui.notifications.warn(`${c.nome}: está desfeito. Invoque de novo na aba Servo.`);
    const nome = escapar(c.nome).replace(/[{}|@[\]]/g, "");
    if (tipo === "comp-teste") {
      const t = [...c.resistencias, ...c.pericias].find((x) => slug(x.nome) === qual);
      return t ? this.executarMacro(`&{template:default} {{name=${nome}: ${t.nome}}} {{Resultado=[[1d20 ${mais(t.total)}]]}}`) : null;
    }
    if (tipo === "comp-teia") return this.executarMacro(`&{template:default} {{name=${nome}: Teia}} {{Ataque à distância=[[1d20 ${mais(c.teia)}]]}} {{Se acertar=imobilizado. Escapar: ação completa, Força ou Acrobacia CD ${c.cd}}}`);
    if (c.tipo === "automato") return this.#usarOAutomato(c, tipo, qual, nome, mais);
    if (c.tipo === "servo") return this.#atacarComOServo(c, tipo === "comp-tiro" && c.tiro ? c.tiro : null, nome, qual === "primeiro");
    if (c.tipo === "lacaio") {
      const comArma = tipo === "comp-arma" && c.arma, g = comArma ? c.arma : c, critico = comArma && c.arma.critico ? ` {{Crítico=${escapar(c.arma.critico).replace(/[{}|@[\]=]/g, "")}}}` : "";
      const mensagem = await this.executarMacro(`&{template:default} {{name=${nome}: ${comArma ? escapar(c.arma.nome).replace(/[{}|@[\]=]/g, "") : "arma natural"}}} {{Ataque=[[1d20 ${mais(g.ataque.total)}]]}} {{Dano=[[${g.dado} ${mais(g.dano.total)}]]}}${critico}`);
      if (mensagem) await this.#anotarDano(this._rolagens[1]?.total);
      return mensagem;
    }
    const outro = c.formas?.ataques.find((a) => slug(a.nome) === qual);
    return this.executarMacro(`&{template:default} {{name=${nome}: ${outro?.nome ?? "ataque natural"}}} {{Ataque=[[1d20 ${mais(c.ataque.total)}]]}} {{Dano=[[${outro?.dado ?? c.dado} ${mais(c.dano.total)}]]}}${c.critico ? ` {{Crítico natural=${c.critico}}}` : ""}${c.veneno ? ` {{Veneno=Fortitude CD ${c.cd}, ou mais [[${c.veneno}]] de dano}}` : ""}`);
  }

  /** Magia que acabou de ser lançada: marca "Em mim", a arma e o que se guarda ou se rola na hora. eu: sou alvo? (null = sem alvos no mapa) */
  async #comecarEmMim(magia, { eu = null, antes = [], mdc }) {
    const fonte = this.system._source, mim = eu === null ? comecaEmMim(magia) : comecaEmMim(magia) === null ? null : emMimComAlvos(magia, eu), armas = Object.keys(fonte.rep_arma ?? {});
    if (mim === null) return;
    Object.assign(magia, { mim }, armas.length === 1 ? { arma: armas[0] } : {});
    const renovada = antes.find((a) => a.base === magia.base);
    if (magia.base === "Galã") magia.car = renovada?.car ?? this.system.ficha.numero("car");
    if (magia.base === "Em Chamas!" && renovada) magia.vezes = Math.min(3, (renovada.vezes ?? 1) + 1);
    if (magia.base === "Vitalidade Ilusória") magia.mdc = mdc();
    const { pv } = efeitoDaMagia(magia, fonte);
    if (pv) magia.pv = (await rolarNoFoundry(pv)).total;
  }

  /** Ataque da outra mão (Combater com Duas Armas, sem o talento Aprimorado): o dano é só o dado da arma; nada preparado se gasta. */
  async atacarComOutraMao(id) {
    const dados = this.system.rep_arma?.[id];
    if (!dados) return null;
    if (this.#foiAbsorvida(dados)) return null;
    const ajuste = this.#ajusteDaArma(dados, { semGolpe: true });
    return this.executarMacro(macroDeArma(macroDaOutraMao(ajuste.dado || dados.xarma_dano), dados.xarma_tipo, ajuste), this.linha("arma", id));
  }

  /** "<combate>:<rodada>" do combate em andamento com este personagem ("" = fora de combate, a ficha não conta rodadas). */
  #rodadaDeCombate() {
    const combate = game.combats?.find((c) => c.started && c.combatants.some((x) => x.actorId === this.id));
    return combate ? `${combate.id}:${combate.round}` : "";
  }

  /** Uma vez por rodada do combate: cada golpe (o id da linha) e um grito qualquer ("grito"). marca = o que gravar ao usar ("<rodada>|<id>|<id>"). */
  #usoNaRodada(id) {
    const rodada = this.#rodadaDeCombate(), [de, ...linhas] = String(this.flags?.tormenta13?.usadosNaRodada ?? "").split("|");
    const usados = rodada && de === rodada ? linhas : [];
    return { jaUsou: usados.includes(id), usados, marca: rodada ? { "flags.tormenta13.usadosNaRodada": [rodada, ...usados, id].join("|") } : {} };
  }

  /** Cancelar libera o uso para a mesma rodada. */
  #devolverUsoNaRodada(id) {
    return { "flags.tormenta13.usadosNaRodada": String(this.flags?.tormenta13?.usadosNaRodada ?? "").split("|").filter((x) => x !== id).join("|") };
  }

  /** Bônus de talentos, itens e golpes preparados na rolagem de uma arma. */
  #ajusteDaArma(dados, mais = {}) {
    const fonte = this.system._source, { ficha } = this.system;
    const bonus = bonusDeArma(fonte, dados, (h) => ficha?.numero(`${h}_mod`) ?? 0, { pvMax: ficha?.numero("pv_max") ?? 0, ...mais });
    return { ...bonus, comDestreza: acuidadeDaArma(fonte, dados).comDestreza,
      ...(dados.xarma_atuacao && ficha ? { totalDeAtuacao: totalDeAtuacao(fonte, ficha) } : {}), habilidade: dados.xarma_habilidade, critico: bonus.sagrada?.critico ?? (inteiro(dados.xarma_critico) || 20), multiplicador: bonus.sagrada?.multiplicador ?? (inteiro(dados.xarma_multiplicador) || 1), danoDaArma: bonus.sagrada?.dado ?? dados.xarma_dano };
  }

  /** Arma corpo a corpo (ou qualquer uma, com `todas`): a única, a escolhida, null (nenhuma na ficha) ou false (cancelou). `pergunta`: caixa a mais, em `sim`. */
  async #armaDaReacao(nome, { todas = false, pergunta = "" } = {}) {
    const armas = Object.entries(this.system.rep_arma ?? {}).filter(([, a]) => (todas || a.xarma_tipo === "@{ataque_cac}") && podeUsarNaForma(this.system._source, a)).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0));
    if (!armas.length) return null;
    let id = armas[0][0], sim = false;
    if (armas.length > 1 || pergunta) {
      try {
        ({ id, sim } = await foundry.applications.api.DialogV2.prompt({ window: { title: nome },
          content: `<label>Arma: <select name="arma" autofocus>${armas.map(([k, a]) => `<option value="${escapar(k)}">${escapar(a.xarma_nome || "Arma sem nome")}</option>`).join("")}</select></label>${pergunta ? `<label><input type="checkbox" name="sim"> ${escapar(pergunta)}</label>` : ""}`,
          ok: { label: "Rolar", callback: (_evento, botao) => ({ id: botao.form.elements.arma.value, sim: Boolean(botao.form.elements.sim?.checked) }) }, rejectClose: true }));
      } catch {
        return false;
      }
    }
    return { id, sim, dados: this.system.rep_arma[id] };
  }

  /** Espírito Tenaz: gasta uma rodada do dia, entra na postura e cura (cura acelerada = Constituição, mínimo 1). */
  async #rodadaTenaz(id, dados) {
    const fonte = this.system._source, resta = inteiro(dados.usos_atual) - 1;
    if (resta < 0) {
      ui.notifications.warn(`${dados.nome}: as rodadas de hoje acabaram. Voltam no descanso longo.`);
      return null;
    }
    const cura = curaTenaz(this.system.ficha.numero("con_mod")), pv = inteiro(fonte.pv), novo = Math.max(pv, Math.min(this.system.ficha.numero("pv_max"), pv + cura));
    await this.update({ ...(dados.xtal_ativa ? {} : atualizacaoDePostura(fonte, id, true)), [`system.rep_talento.${id}.usos_atual`]: resta, "system.pv": novo });
    return this.executarMacro(`&{template:default} {{name=${dados.nome}}} {{Cura acelerada=${cura} (PV ${pv} → ${novo})}} {{Rodadas hoje=${resta === 1 ? "resta" : "restam"} ${resta}}}`, this.linha("talento", id));
  }

  /** Base Heroica: rola o dado; no máximo ganha 1 ponto de ação e o dado aumenta. */
  async #rolarBaseHeroica(id, dados) {
    const faces = dadoHeroico(dados), { total } = await rolarNoFoundry(`1d${faces}`), ganhou = total === faces;
    if (ganhou) await this.update({ [`system.rep_talento.${id}.xtal_estado`]: passoHeroico(dados, 1) });
    return this.executarMacro(`&{template:default} {{name=${dados.nome}}} {{1d${faces}=${total}}} {{${ganhou ? `Ganhou 1 ponto de ação, até o fim do combate. Próximo dado: 1d${dadoHeroico({ xtal_estado: passoHeroico(dados, 1) })}` : "Sem ponto de ação nesta rodada"}}}`, this.linha("talento", id));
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
    if (estadoDoRanger(this.system._source).inc) await this.toggleStatusEffect("inconsciente", { active: false });
    if (Object.keys(update).length) await this.update(update);
    if (estadoDoBardo(this.system._source).voz) await this.#mexerNoBardo("voz");
    const antes = this.magiasAtivas, ficam = depoisDoDescanso(antes), acabam = antes.filter((a) => !ficam.some((x) => x.id === a.id));
    if (acabam.length || antes.some((a) => a.vespera)) await this.#guardarMagiasAtivas(ficam);
    if (acabam.length) { partes.push(`magias que terminaram: ${acabam.map((a) => a.nome).join(", ")}`); }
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
    if (mudouClasse || mudouTalento || mudouPre || mudouPericia || mudouItem || chaves.includes("magias_ativas")) this.sincronizarBonusDeTalentos();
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
      resultado = await executarMacro(texto, this.system.ficha, linha, linha?.secao === "arma" || /@\{(ataque|toque)_(cac|dis)\}/.test(texto) ? comLaminaCega(this.system._source, rolarNoFoundry) : rolarNoFoundry);
    } catch (erro) {
      console.error(erro);
      ui.notifications.error(`Não foi possível rolar a macro: ${erro.message}`);
      return null;
    }
    this._rolagens = resultado.rolagens;
    // Dano do golpe sem o multiplicador, para o grito Sanguinolência (só a macro de arma da ficha tem estas seis rolagens)
    if (linha?.secao === "arma" && /Dano do Golpe/.test(texto) && resultado.rolagens.length >= 6) {
      const [vezes, total] = [resultado.rolagens[4].total, resultado.rolagens[5].total];
      this._ultimoGolpe = { arma: String(linha.dados?.xarma_nome ?? "arma"), critico: vezes > 1, dano: vezes ? total / vezes : 0, causado: total + (resultado.rolagens[6]?.total ?? 0) };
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
    const dados = roll.dice.map((d) => ({ faces: d.faces, total: d.total, resultados: d.results.filter((r) => r.active !== false).map((r) => r.result) }));
    return htmlDaConta([{ rotulo: "Iniciativa", ...contaDaRolagem(marcado, { total: roll.total, formula: roll.formula, dados }, { origens: (c) => ficha.origensDe(c) }) }]);
  }

  /** Botão de rolagem fixo da ficha (testes, resistências, perícias, ataques básicos). */
  async rolarBotao(chave, idLinha = null, { fixo = 0 } = {}) {
    let texto = FICHA.macros[chave];
    if (!texto) return ui.notifications.warn(`Macro "${chave}" não encontrada.`);
    const secao = chave.split(":")[0];
    // Anticarisma: perícia de Carisma falha sem rolar
    const pericia = /^:teste_(\w+)$/.exec(chave)?.[1] ?? secao;
    if (this.system.ficha.periciasQueFalham().includes(pericia)) {
      const especialidade = secao ? this.system[`rep_${secao}`]?.[idLinha]?.[`x${secao}_nome`] : "";
      return this.#mensagem(`${this.name}: ${NOMES_DAS_PERICIAS[pericia.replace(/_/g, "-")] ?? pericia}${especialidade ? ` (${especialidade})` : ""}`,
        ["<strong>Falha automática</strong>: Carisma nulo (Anticarisma)."]);
    }
    // Escolher 10 (Maestria em Perícia) ou 15 (O Mestre de Tudo) no lugar do dado
    if (fixo) texto = texto.replace("1d20", comNome(`Escolheu ${fixo}`, fixo)).replace(/\]\](?!.*\]\])/s, `]] (escolheu ${fixo})`);
    const resistencia = { ":fortitude_save": "Fortitude", ":reflexo_save": "Reflexos", ":vontade_save": "Vontade" }[chave];
    if (resistencia) texto = texto.replace("1d20", `1d20${await this.#usarDadoMarcado()}`);
    if (resistencia === "Reflexos" && temEvasao(this.system._source) && !impedidaPelaArmadura(this.system._source, "media") && !this.condicoesAtivas().has("paralisado")) texto += ". *Evasão: se passar, não sofre o dano que Reflexos reduziria à metade*";
    const mensagem = await this.executarMacro(texto, secao ? this.linha(secao, idLinha) : null);
    const doTeste = resistencia ?? NOMES_DAS_PERICIAS[pericia.replace(/_/g, "-")] ?? { ":melee_attack_roll": "Ataque corpo a corpo", ":ranged_attack_roll": "Ataque à distância", ":melee_attack_roll_2": "Toque corpo a corpo", ":melee_attack_roll_3": "Toque à distância" }[chave];
    if (mensagem && doTeste && !fixo) this.#lembrarTeste(doTeste);
    if (NOMES_DAS_PERICIAS[pericia.replace(/_/g, "-")]) await this.#gastarDecisao();
    return mensagem;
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
      return this.#atacar(id);
    }
    if (secao === "talento" && dados.xtal_opcao) return this.#usarOpcao(id, dados);
    if (secao === "talento") {
      if (dados.xtal_concedido === FURIA) return dados.xtal_ativa ? this.#rodadaDeFuria() : this.#entrarEmFuria();
      // Energia só é gasta ao usar um golpe ou técnica
      if (RESERVAS[dados.xtal_concedido] && !RESERVAS[dados.xtal_concedido].porDia && dados.xtal_reserva) return this.executarMacro(dados.macro ?? "", this.linha(secao, id));
      const gastos = {}, chave = dados.xtal_concedido ? "" : slug(String(dados.nome ?? "").replace(/\([^)]*\)/g, " "));
      let macro = dados.macro ?? "";
      if (dados.xtal_reserva && RESERVAS[dados.xtal_concedido || `talento:${chave}`]?.porDia && inteiro(dados.usos_atual) <= 0 && !(dados.xtal_concedido === CANALIZAR && semLimiteDeUsos(this.system._source)) && !ehForma(dados.xtal_concedido)) {
        ui.notifications.warn(`${dados.nome}: o uso de hoje acabou. Volta no descanso longo.`);
        return null;
      }
      const doMonge = await this.#usarDoMonge(id, dados, chave);
      if (doMonge !== undefined) return doMonge;
      const doSamurai = await this.#usarDoSamurai(id, dados, chave);
      if (doSamurai !== undefined) return doSamurai;
      const doLadino = await this.#usarDoLadino(dados, chave);
      if (doLadino !== undefined) return doLadino;
      const doNinja = await this.#usarDoNinja(dados, chave);
      if (doNinja !== undefined) return doNinja;
      const doRanger = await this.#usarDoRanger(dados, chave);
      if (doRanger !== undefined) return doRanger;
      if (chave === "bring-me-to-life" && linhaDaMusica(this.system._source)) return this.#mexerNoBardo("vida");
      const doCavaleiro = await this.#usarDoCavaleiro(dados, chave);
      if (doCavaleiro !== undefined) return doCavaleiro;
      const doUsurpador = await this.#usarDoUsurpador(dados, chave);
      if (doUsurpador !== undefined) return doUsurpador;
      const doGeomante = await this.#usarDoGeomante(dados, chave);
      if (doGeomante !== undefined) return doGeomante;
      const doNumeromante = await this.#usarDoNumeromante(dados, chave);
      if (doNumeromante !== undefined) return doNumeromante;
      const doCronomante = await this.#usarDoCronomante(dados, chave);
      if (doCronomante !== undefined) return doCronomante;
      const doNecromante = await this.#usarDoNecromante(dados, chave);
      if (doNecromante !== undefined) return doNecromante;
      const doDruida = await this.#usarDoDruida(dados, chave);
      if (doDruida !== undefined) return doDruida;
      const doArtifice = await this.#usarDoArtifice(dados, chave);
      if (doArtifice !== undefined) return doArtifice;
      const doCruzado = await this.#usarDoCruzado(dados, chave);
      if (doCruzado !== undefined) return doCruzado;
      const doPaladino = await this.#usarDoPaladino(dados, chave);
      if (doPaladino !== undefined) return doPaladino;
      const doClerigo = await this.#usarDoClerigo(dados, chave);
      if (doClerigo !== undefined) return doClerigo;
      if (dados.xtal_concedido === "guerreiro:morrer-pela-lamina") gastos[`${caminho}.xtal_ativa`] = true;
      macro += CHAT_DO_TALENTO[chave] ?? "";
      if (dados.xtal_concedido === PISCADELA) macro += "{{Iniciativa=[[1d20 + @{iniciativa}]], contra a jogada de ataque}}{{Se passar=o ataque erra. Uma vez por rodada, e não vale desprevenido}}";
      if (chave === "imparavel") {
        const livrou = await this.#imparavel(dados.nome);
        if (!livrou) return null;
        macro += livrou;
      }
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
          if (chave === "generosidade-arcana") macro += `{{Dano no Servo=diminui ${generosidade(gasto)}, antes de dividir por 2}}`;
          macro += `{{PM: ${gasto} PM, ${pm - gasto === 1 ? "resta" : "restam"} ${pm - gasto}}}`;
        }
      }
      const atual = inteiro(dados.usos_atual);
      if (atual !== 0) gastos[`${caminho}.usos_atual`] = atual - 1;
      if (Object.keys(gastos).length) await this.update(gastos);
      return this.executarMacro(macro, this.linha(secao, id));
    }
    if (/^magias\d$/.test(secao)) {
      if (semMagiaNaForma(this.system._source)) return ui.notifications.warn("Em Forma Selvagem você não pode lançar magias antes do 5º nível de Druida (Magia Natural).");
      if (proibidosPelaMente(this.system._source).includes("magias")) ui.notifications.warn("Mente Selvagem: o Metamorfo não conjura magias.");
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
      // A última ceia (Clérigo) e Convocar Espíritos (Druida): a magia criada pelo jogador sai uma vez por dia
      const ceia = secao === "magias9" && estadoDoClerigo(fonte).ceia === id ? usosDe(fonte, CEIA) : secao === "magias9" && estadoDoDruida(fonte).esp === id ? usosDe(fonte, ESPIRITO) : secao === "magias9" && estadoDoNecromante(fonte).esf === id ? usosDe(fonte, ESFERA) : secao === "magias9" && estadoDoCronomante(fonte).esf === id ? usosDe(fonte, ESFERA_DO_TEMPO) : secao === "magias9" && estadoDoNumeromante(fonte).esf === id ? usosDe(fonte, ESFERA_DOS_NUMEROS) : secao === "magias9" && estadoDoGeomante(fonte).esf === id ? usosDe(fonte, ESFERA_DO_GEOMANTE) : null;
      if (ceia && ceia.atual <= 0) {
        ui.notifications.warn(`${dados.xmagias_nome}: o uso de hoje acabou. Volta no descanso longo.`);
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
      const dado = rolado ? (await rolarNoFoundry(rolado.rola)).total : 0;
      const conta = contaDoLancamento(custo, ajustes, escolha, { system: fonte, dado });
      const { gasto } = conta;
      // Magias ativas: a vaga de concentração se resolve antes de gastar os PM
      const lancada = oQueFoiLancado(dados, inteiro(secao.slice(6)), versao, opcoes), partes = conta.divide, geometria = partes > 1 ? chatDaGeometria({ ...ajustes.magia, duracao: lancada.duracao }, partes) : "";
      if (partes > 1) Object.assign(lancada, { duracao: dividirTexto(lancada.duracao, partes), original: dividirTexto(lancada.original, partes) });
      const ativa = /(^|\D)0 rodadas/.test(lancada.duracao) ? null : novaMagiaAtiva(fonte, id, dados, lancada,
        { infusao: fonte.rep_pms?.[reserva]?.xpm_classe === "artifice", estendida: Boolean((escolha?.marcados.horda && ajustes.opcoes.some((o) => o.id === "horda" && o.estende)) || escolha?.marcados["estender-magia"] || escolha?.marcados["grifo-estender-magia"] || (escolha ? escolha.marcados.balanca : ajustes.opcoes.some((o) => o.id === "balanca" && o.marcado))) });
      if (ativa && escolha?.marcados.servo) ativa.servo = true;
      const lugar = ativa ? await this.#vagaDaMagia(ativa) : null;
      if (ativa && !lugar) return null;
      let restante = null;
      const gastos = Object.fromEntries(conta.usos.map((id) => [`system.rep_talento.${id}.usos_atual`, Math.max(0, inteiro(fonte.rep_talento[id]?.usos_atual) - 1)]));
      if (reserva && gasto > 0) {
        restante = inteiro(this.system.rep_pms[reserva].xpm_atual) - gasto;
        gastos[`system.rep_pms.${reserva}.xpm_atual`] = restante;
      }
      // Escola do Grifo: um uso por magia, com um ou mais dos três metamágicos
      if (ajustes.metamagicos.some((o) => o.id.startsWith("grifo-") && escolha?.marcados[o.id])) gastos[`system.rep_talento.${linhaDasPresas(fonte)[0]}.xtal_estado`] = escreverEstado(gastarHoje(fonte, "grifo"));
      if (usos !== null) gastos[`${caminho}.xmagias_usos`] = usos - 1;
      if (ceia) gastos[`system.rep_talento.${ceia.id}.usos_atual`] = ceia.atual - 1;
      const contada = contarMagia(fonte);
      if (contada) gastos[`system.rep_talento.${linhaDoItemDoTempo(fonte)[0]}.xtal_estado`] = escreverEstado(contada);
      let encerrou = "", lista = null;
      if (ativa) {
        const { dado, vezes, ...magia } = ativa, saem = this.magiasAtivas.filter((a) => lugar.sai.includes(a.id));
        if (partes > 1) magia.div = partes;
        if (dado) magia.rodadas = Math.floor(((await rolarNoFoundry(dado)).total * vezes) / partes);
        encerrou = saem.filter((a) => a.nome !== magia.nome).map((a) => a.nome).join(", ");
        const ficam = lugar.sai.reduce((l, sai) => quebrarConcentracao(l, sai).filter((a) => a.id !== sai || a.nome !== magia.nome), this.magiasAtivas);
        const alvos = !magia.servo && comecaEmMim(magia) !== null && podeIrParaOutros(magia) ? this.#alvosNoMapa() : null;
        if (alvos?.outros.length) magia.alvos = alvos.outros;
        if (magia.servo) magia.mim = false;
        else await this.#comecarEmMim(magia, { eu: alvos ? alvos.eu : null, antes: saem, mdc: () => this.system.ficha.numero(/\w+_mod/.exec(atributoDoConjurador(fonte, dados, reserva, catalogo ?? {}) ?? "")?.[0] ?? "int_mod") });
        lista = magia.rodadas === 0 ? ficam : [...ficam, { ...magia, ...alvosRoubados(magia, escolha?.marcados.roubar), id: foundry.utils.randomID(), vaga: lugar.vaga }];
      }
      if (Object.keys(gastos).length) await this.update(gastos);
      if (lista) await this.#guardarMagiasAtivas(lista);
      // Mensagem curta: só rolagens, CD e lembretes; o texto vai recolhido (module/roll20/chat-da-magia.mjs)
      const curta = macroPadrao(dados);
      const macro = macroDeMagia(curta ? macroCurta(dados, { versao, conhecida: Boolean(ref) }) : dados.macro_texto, {
        cura: Boolean(dados.xmagias_cura), acelerada: curaAcelerada(dados), semDano: semDano(dados), gasto, extra, restante, versao,
        efeito: ref?.dano === dados.xmagias_dano ? ref?.efeito : "", detalhes: curta ? "" : dados.xmagias_detalhes,
        dano: dados.xmagias_dano, dadosExtras: secao === "magias0" && custo === 0 ? dadosDoNivelZero(maximo) : 0
      });
      const cd = catalogo ? cdDaMagia(this.system._source, dados, reserva, catalogo) : "";
      const atributo = catalogo ? atributoDoConjurador(this.system._source, dados, reserva, catalogo) : "";
      const pronta = macroAjustada(macro, conta, { dano: versao?.dano || dados.xmagias_dano, cd, atributo, nomes: true, critico: curta, niveis: sonoComNiveis(fonte, dados.xmagias_nome) ? (/profundo/i.test(versao?.nome ?? "") ? "4d4" : "2d4") : "" })
        + (usos === null ? "" : `{{Devoto=${usos === 1 ? "último uso de hoje" : `${usos === 2 ? "resta" : "restam"} ${usos - 1} de 3 hoje`}}}`)
        + (encerrou ? `{{Concentração=encerrou ${encerrou}}}` : "")
        + await this.#chatDoClerigo(ajustes, inteiro(secao.slice(6))) + await this.#chatDoNecromante(ajustes, inteiro(secao.slice(6))) + await this.#chatDoCronomante(ajustes, inteiro(secao.slice(6))) + geometria + await this.#chatDoNumeromante(ajustes, inteiro(secao.slice(6)))
        + (ajustes.magia.cura && !curaAcelerada(dados) ? chatDaCura(fonte, oQueFoiLancado(dados, inteiro(secao.slice(6)), versao, opcoes).ciclo) : "");
      const enviada = curta ? emColunas(pronta) : pronta, mensagem = await this.executarMacro(enviada, this.linha(secao, id), curta ? textoRecolhido(dados, versao) : "");
      // Paradoxos (Cronomante) rola de novo a última magia
      if (mensagem) await this.#depoisDoNumeromante(enviada, this.linha(secao, id), { conta, reserva, ciclo: inteiro(secao.slice(6)), destino: dado });
      if (mensagem) this._ultimaMagia = { macro: enviada, secao, id };
      if (mensagem) await this.#depoisDaMagia(enviada, this.linha(secao, id), ajustes.magia, escolha);
      if (mensagem) await this.#santificar(lancada);
      await this.#curaInstantanea();
      return mensagem;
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
