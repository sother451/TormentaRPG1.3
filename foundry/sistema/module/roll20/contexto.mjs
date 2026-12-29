/**
 * O que a ficha mostra além dos campos: aba Progressão, avisos do topo, grupos de Habilidades, caixas das armas e
 * contagem de perícias. Usado pela ficha (module/sheets/ficha-roll20.mjs) e pela prévia (ferramentas/roll20/previa.mjs).
 * Puro (testável em Node).
 */
import { acuidadeDaArma, blocosDeEscolha, bonusDeArma, resumoDeArma } from "./bonus-talentos.mjs";
import { cdDaRaca, modNoDano } from "./ajustes-de-magia.mjs";
import { magiasConhecidas, modsPermanentes, resumoDasReservas } from "./conjuracao.mjs";
import { faixaDeAtributos } from "./atributos-nulos.mjs";
import { recuperacao, RESERVAS, usoDaOpcao } from "./opcoes-de-classe.mjs";
import { contagemDePericias, periciasDadas, NOMES as NOMES_DAS_PERICIAS } from "./pericias.mjs";
import { conferenciaDaFicha } from "./prerequisitos.mjs";
import { gruposDeTalentos, montarProgressao } from "./progressao.mjs";
import { periciasLiberadas } from "./sem-treino.mjs";
import { itensDePrestigio, prestigioSemRequisito } from "./prestigio.mjs";
import { blocoDaRaca } from "./racas.mjs";
import { escolhaDoReino, REINOS } from "./reinos.mjs";

const VAZIA = { nivel: 0, classes: [], niveis: [], pendentes: 0, avisos: [], racial: [], devoto: [], semVaga: [], ganhos: [] };
const MAXIMO_NO_TOPO = 4;

/** Linha de cada arma: quais caixas mostrar e o resumo do bônus. */
export function bonusDasArmas(fonte, ficha = null) {
  const mod = ficha ? (h) => ficha.numero(`${h}_mod`) : undefined;
  return Object.fromEntries(Object.entries(fonte.rep_arma ?? {}).map(([id, arma]) => {
    const bonus = bonusDeArma(fonte, arma, mod);
    const resumo = resumoDeArma(bonus);
    return [id, { ...bonus.disponiveis, ...acuidadeDaArma(fonte, arma), talentos: (Boolean(resumo) && !bonus.magica) || Object.values(bonus.disponiveis).some(Boolean),
      resumo, fontes: bonus.fontes.join(", "), magica: bonus.magica }];
  }));
}

/**
 * @param {object} fonte   dados da ficha
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {object[]} linhasDeTalento  reps.talento de ficha.paraTemplate
 * @param {{catalogo: object|null, racas: object, mestre: boolean}} opcoes
 */
export function contextoDaProgressao(fonte, ficha, linhasDeTalento, { catalogo = null, racas = {}, mestre = false } = {}) {
  let prog = structuredClone(VAZIA);
  let pericias = null;
  if (catalogo) {
    prog = montarProgressao(fonte, catalogo, { conferir: conferenciaDaFicha(fonte, ficha, catalogo, racas, { mestre }), mestre });
    pericias = contagemDePericias(fonte, ficha, catalogo);
    // Botão "Classe de prestígio": quantas o personagem já pode escolher
    const prestigio = itensDePrestigio(fonte, ficha, catalogo, racas);
    prog.prestigio = prestigio.length ? { podem: prestigio.filter((c) => !c.bloqueado).length } : null;
    prog.semRequisito = prestigioSemRequisito(fonte, ficha, catalogo, racas);
  }
  prog.raca = blocoDaRaca(fonte, racas);
  prog.pendentes += prog.raca.pendentes;
  prog.reino = catalogo ? escolhaDoReino(fonte, catalogo) : null;
  if (prog.reino?.pendente) {
    prog.pendentes++;
    prog.ganhos.unshift({ onde: "Devoto", texto: "escolha o reino", passo: "devoto" });
  }
  // Magias conhecidas de cada classe conjuradora
  const conhecidas = catalogo ? magiasConhecidas(fonte, catalogo, modsPermanentes(fonte, ficha)) : { classes: [], devoto: null, amais: [] };
  for (const c of conhecidas.classes) {
    const naProg = prog.classes.find((x) => x.nome === c.nome);
    if (!naProg || !c.grupos.length) continue;
    naProg.magias = { classe: c.id, feitas: c.feitas, total: c.total, faltam: c.faltam, nota: c.regra.nota ?? "",
      trocas: c.trocas.feitas.length || c.trocas.livres.length ? { feitas: c.trocas.feitas, livres: c.trocas.livres.length, pode: c.trocas.opcoes.length > 0 } : null,
      grupos: c.grupos.map(({ id, rotulo, quantas, faltam, escolhidas }) => ({ id, rotulo, quantas, faltam, escolhidas, variosCiclos: !/:(truques|n1|grimorio-\d)$/.test(id) })),
      amais: c === conhecidas.classes.filter((x) => x.grupos.length).at(-1) ? conhecidas.amais.map((m) => m.nome).join(", ") : "" };
    prog.pendentes += c.faltam;
    if (c.faltam) prog.ganhos.push({ onde: `Magias de ${c.nome}`, texto: `escolha ${c.faltam} ${c.faltam > 1 ? "magias" : "magia"}`, passo: `classe:${naProg.id}` });
  }
  // Talento Devoto: duas magias divinas de nível 0
  if (conhecidas.devoto) {
    const d = prog.devotoMagias = conhecidas.devoto;
    prog.pendentes += d.faltam;
    if (d.faltam) prog.ganhos.push({ onde: "Devoto", texto: `escolha ${d.faltam} ${d.faltam > 1 ? "magias divinas" : "magia divina"} de nível 0`, passo: "devoto" });
  }
  const usosDoDevoto = Object.fromEntries((conhecidas.devoto?.escolhidas ?? []).map((m) => [m.id, true]));
  // Perícias que ainda dá para treinar
  if (pericias?.sobra) {
    prog.pendentes += pericias.sobra;
    prog.ganhos.push({ onde: "Perícias", texto: `escolha ${pericias.sobra} ${pericias.sobra > 1 ? "perícias" : "perícia"}`, passo: "pericias" });
  }
  prog.nasHabilidades = [];
  const grupos = gruposDeTalentos(linhasDeTalento, { catalogo, avisos: prog.avisos });
  for (const l of Object.values(grupos).flat()) {
    l.escolhas = blocosDeEscolha(fonte, l.id, { classes: catalogo?.classes ?? [], reinos: catalogo?.reinos ?? [], opcoes: catalogo?.opcoes ?? {} });
    // Caminhos, terrenos, condições...: escolha que falta na aba Habilidades
    for (const e of catalogo ? l.escolhas : []) {
      if (!e.pendentes) continue;
      prog.pendentes += e.pendentes;
      prog.nasHabilidades.push({ nome: l.v.nome, rotulo: e.rotulo.replace(/\s*\(.*/, ""), feitas: e.feitas, max: e.max, faltam: e.pendentes });
      prog.ganhos.push({ onde: l.v.nome, texto: `${e.rotulo.replace(/\s*\(.*/, "").toLowerCase()} (${e.feitas} de ${e.max}), na aba Habilidades`, aba: "habilidade" });
    }
    l.uso = usoDaOpcao(fonte, l.id, catalogo);
    const reserva = RESERVAS[l.v.xtal_concedido];
    if (reserva && !reserva.porDia && l.v.xtal_reserva) l.reserva = { nome: reserva.nome, furia: Boolean(reserva.furia), recupera: recuperacao(fonte, l.v.xtal_concedido) };
    if (l.v.xtal_concedido === "guerreiro:morrer-pela-lamina") l.lamina = { ativa: Boolean(fonte.rep_talento[l.id].xtal_ativa) };
  }
  // Topo da ficha: os primeiros avisos por extenso, o resto contado
  prog.avisosDoTopo = prog.ganhos.length > MAXIMO_NO_TOPO + 1
    ? [...prog.ganhos.slice(0, MAXIMO_NO_TOPO), { onde: `Mais ${prog.ganhos.length - MAXIMO_NO_TOPO}`, texto: "veja na aba Progressão" }] : prog.ganhos;
  const nulos = Object.fromEntries(Object.entries(ficha.nulos ?? {}).map(([a, n]) => [a, { ...n,
    dica: n.automatico ? `Nulo por ${n.via}: conta como 10 (modificador +0)` : "Nulo: conta como 10 (modificador +0)" }]));
  const falham = ficha.periciasQueFalham?.() ?? [];
  const dadas = Object.fromEntries((catalogo ? periciasDadas(fonte, catalogo) : []).map((d) => [d.campo, `Dada pela classe (${d.de}): não conta nas escolhas`]));
  return { nulos, usos_devoto: usosDoDevoto, reservas_magia: resumoDasReservas(fonte, ficha, conhecidas, { cdDaRaca, modNoDano }), pericias_dadas: dadas, pericias_liberadas: periciasLiberadas(fonte), pericias_falham: falham.map((p) => NOMES_DAS_PERICIAS[p.replace(/_/g, "-")] ?? p).join(", "), faixa_atributos: faixaDeAtributos(fonte, ficha),
    prog, grupos_talento: grupos, bonus_armas: bonusDasArmas(fonte, ficha), pericias_conta: pericias, reinos: REINOS };
}
