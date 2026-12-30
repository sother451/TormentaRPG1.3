/**
 * Cronomante: Item de Poder, Piscadela, magia adiada, 10ª Esfera e talentos da classe (site, classe Cronomante; dúvidas respondidas pelo
 * usuário em 30/12/2026, tabela em revisao-classes/cronomante.md).
 *
 * - Magia adiada e Ecos: os dados rolam ao lançar e o chat lembra quando o efeito acontece; o resto é com o jogador.
 * - Exílio Cósmico e Renascimento Regenerativo: voltam no descanso longo, com o aviso "uma vez por semana".
 * - Magia de 10º ciclo custa 10 PM. A magia a mais do Transe Temporal paga o custo normal.
 * - Parar o Tempo, com Colapso Temporal, dura sempre 5 rodadas e não aceita Estender Magia.
 * - Roubar Segundos conta por alvo (usuário, 30/12/2026): +1 CA e +2 Iniciativa por criatura, cada um até metade do nível na classe, pela duração
 *   original da magia. O número fica na magia ativa: afeta = criaturas; afetaFim = rodadas em que a duração original já acabou (Estender Magia).
 * O que está em andamento fica em xtal_estado da linha Item de Poder (JSON, só o que não está vazio):
 *   mag = magias lançadas na rodada (Regra de Três; truques e a magia grátis contam);
 *   sem = lança sem o item; ini = PV no começo do turno (Inversão, 12º nível); muv = Mais uma Vez espera o próximo turno; esf = id da 10ª Esfera.
 * Puro (testável em Node).
 */
import { conferirMagiasDadas, linhaDaEsfera as linhaDeEsfera } from "./necromante.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const ITEM = "cronomante:item-poder", PISCADELA = "cronomante:piscadela", EXILIO = "cronomante:exilio-cosmico", ESFERA = "cronomante:10-esfera";
export const INVERSAO = "talento:inversao", MAIS_UMA_VEZ = "talento:mais-uma-vez", PARADOXOS = "talento:paradoxos", RENASCIMENTO = "talento:renascimento-regenerativo";
/** Uma vez por semana: a ficha não conta os dias, só avisa. */
export const SEMANAIS = [EXILIO, RENASCIMENTO], AVISO_SEMANAL = "Só uma vez por semana. O descanso longo devolve o uso, mas a semana é você quem conta";
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
export const temTalentoDeCronomante = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDeCronomante;
export const nivelDeCronomante = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "cronomante")?.xclasse_nivel);
export const linhaDoItemDoTempo = (system) => daClasse(system, ITEM);
export function estadoDoCronomante(system) {
  try { return JSON.parse(linhaDoItemDoTempo(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Magias ---------- */

/** Sem o Item de Poder: CD do teste de Identificar Magia (0 = está com ele). */
export const cdSemItemDoTempo = (system, ciclo) => (linhaDoItemDoTempo(system) && estadoDoCronomante(system).sem ? 15 + inteiro(ciclo) : 0);
/** Congelamento Atemporal ou Explosão Controlada na janela de Lançar; null = não tem. */
export function opcaoDeAdiar(system) {
  if (!daClasse(system, "cronomante:congelamento-atemporal")) return null;
  return tem(system, "explosao-controlada") ? { id: "adiar", nome: "Explosão Controlada: adiar", nota: "o efeito acontece quando você quiser, em até 10 minutos" }
    : { id: "adiar", nome: "Congelamento Atemporal: adiar", nota: "o efeito acontece só na próxima rodada" };
}
/** Quanto Acelerar Magia barateia: Celeridade Arcana −1, e Pense Rápido mais −1. */
export const reducaoDeAcelerar = (system) => (daClasse(system, "cronomante:celeridade-arcana") ? 1 + (tem(system, "pense-rapido") ? 1 : 0) : 0);
/** Colapso Temporal: Parar o Tempo dura sempre 5 rodadas. */
export const tempoFixo = (system, nome) => slug(nome) === "parar-o-tempo" && tem(system, "colapso-temporal");
export const VAGA_DO_GRUPO = "cronomante:controle", VAGA_DO_COLAPSO = "cronomante:colapso";
/** Magias que os talentos dão, sempre prontas e fora da conta: [{ vaga, faltam: [[nome, ciclo]], sobram: [[seção, id]] }] */
export const magiasDoCronomante = (system) => [
  { vaga: VAGA_DO_GRUPO, ...conferirMagiasDadas(system, tem(system, "controle-de-grupo"), VAGA_DO_GRUPO, [["Lentidão", 3], ["Velocidade", 3]]) },
  { vaga: VAGA_DO_COLAPSO, ...conferirMagiasDadas(system, tem(system, "colapso-temporal"), VAGA_DO_COLAPSO, [["Parar o Tempo", 9]]) }];
/** Detalhes da linha Parar o Tempo dada pelo talento. */
export const comTempoFixo = (detalhes) => String(detalhes ?? "").replace(/1d4\s*\+\s*1 rodadas/i, "5 rodadas");

/** 10ª Esfera: as três do site. "" = a criada com o mestre. */
export const ESFERAS_DO_TEMPO = {
  dilatacao: { nome: "Dilatação temporal", alcance: "18 metros", alvo: "1 criatura", duracao: "Instantânea", tempo: "Reação", resistencia: "" },
  transe: { nome: "Transe Temporal", alcance: "Pessoal", alvo: "Você", duracao: "3 rodadas", tempo: "Ação completa", resistencia: "" },
  linha: { nome: "Manipular a Linha", alcance: "Pessoal", alvo: "Você", duracao: "3 rodadas", tempo: "Ação completa", resistencia: "" }
};
export const linhaDaEsferaDoTempo = (qual, descricao = "") => linhaDeEsfera(qual, descricao, { esferas: ESFERAS_DO_TEMPO, descritor: "Tempo", classe: "cronomante" });

/** Roubar Segundos na janela de Lançar: quantas criaturas além de você; null = não serve (instantânea, pessoal ou sem o talento). */
export function opcaoDeRoubar(system, m, temDuracao) {
  const teto = Math.floor(nivelDeCronomante(system) / 2);
  if (!teto || !tem(system, "roubar-segundos") || /pessoal/i.test(m.alcance) || !temDuracao) return null;
  return { id: "roubar", nome: "Roubar Segundos: criaturas afetadas, sem você e sem quem já está com outra magia sua", niveis: Object.fromEntries(Array.from({ length: teto }, (_, i) => [i + 1, `${i + 1}${i + 1 === teto && teto > 1 ? " ou mais" : ""}: CA +${i + 1}, Iniciativa +${Math.min(teto, 2 * (i + 1))}`])) };
}
/** Campos da magia ativa que guardam os alvos do Roubar Segundos. */
export const alvosRoubados = (magia, quantos) => (inteiro(quantos) ? { afeta: inteiro(quantos), ...(magia.estendida && magia.rodadas ? { afetaFim: Math.floor(magia.rodadas / 2) } : {}) } : {});
// Lida aqui, e não de bonus-de-magias.mjs, para as importações não darem a volta
const ativasDe = (system) => { try { const l = JSON.parse(system.magias_ativas || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
/** Bônus do Roubar Segundos agora: { alvos, ca, iniciativa } */
export function segundosRoubados(system) {
  const teto = Math.floor(nivelDeCronomante(system) / 2);
  const alvos = tem(system, "roubar-segundos") ? ativasDe(system).reduce((s, a) => s + (a.rodadas !== null && a.afetaFim && a.rodadas <= a.afetaFim ? 0 : inteiro(a.afeta)), 0) : 0;
  return { alvos, ca: Math.min(teto, alvos), iniciativa: Math.min(teto, 2 * alvos) };
}
/** Regra de Três: a opção já vem marcada na terceira magia da rodada. */
export function opcaoDaRegraDeTres(system) {
  if (!tem(system, "regra-de-tres")) return null;
  const n = inteiro(estadoDoCronomante(system).mag) + 1;
  return { id: "tres", nome: "Regra de Três", reduz: 3, marcado: n === 3, nota: `na terceira magia da rodada; esta é a ${n}ª` };
}
/** Estado depois de lançar mais uma magia; null = não conta. */
export const contarMagia = (system) => (linhaDoItemDoTempo(system) && tem(system, "regra-de-tres") ? { ...estadoDoCronomante(system), mag: inteiro(estadoDoCronomante(system).mag) + 1 } : null);

/* ---------- Rodadas, dia e usos ---------- */

/** Inversão devolve PV a partir do 12º nível de Cronomante. */
export const inversaoCura = (system) => tem(system, "inversao") && nivelDeCronomante(system) >= 12;
/** Começo do turno: guarda os PV e solta Mais uma Vez. { estado, temporarios } */
export function rodadaDoCronomante(system, int = 0) {
  const e = estadoDoCronomante(system);
  return { estado: { ...e, mag: 0, muv: false, ini: inversaoCura(system) ? Math.max(0, inteiro(system.pv)) : 0 }, temporarios: e.muv ? Math.max(0, nivelDeCronomante(system) + int) : 0 };
}
export const fimDoCombateCronomante = (system) => ({ ...estadoDoCronomante(system), mag: 0, muv: false, ini: 0 });

const usos = (nome, quantos) => ({ nome, porDia: true, regra: (c) => { const n = typeof quantos === "function" ? quantos(c) : quantos; return { maximo: String(n), inicial: n }; } });
const peloNivel = (c) => Math.max(1, marcos(c.nivelEm?.("cronomante") ?? 0, [4, 8, 16]));
export const RESERVAS_DO_CRONOMANTE = {
  [EXILIO]: usos("Uma vez por semana", 1), [RENASCIMENTO]: usos("Uma vez por semana", 1), [ESFERA]: usos("Usos por dia", 1),
  [INVERSAO]: usos("Usos por dia", peloNivel), [MAIS_UMA_VEZ]: usos("Usos por dia", peloNivel), [PARADOXOS]: usos("Usos por dia", 3)
};
/** Renascimento Regenerativo: do descanso longo, só PV, PM e usos do dia. */
export function renascimento(system, descanso) {
  const semanais = linhas(system).filter(([, t]) => SEMANAIS.includes(t.xtal_concedido || `talento:${slug(t.nome)}`)).map(([id]) => `system.rep_talento.${id}.usos_atual`);
  return Object.fromEntries(Object.entries(descanso).filter(([k]) => (k === "system.pv" || /\.(xpm_atual|usos_atual|xmagias_usos|xitem_usos)$/.test(k)) && !semanais.includes(k)));
}

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Cronomante. */
export function quadroDoCronomante(system, { int = 0, pvMax = 0 } = {}) {
  const linha = linhaDoItemDoTempo(system);
  if (!linha) return null;
  const e = estadoDoCronomante(system), habilidades = [], ativos = [], nivel = nivelDeCronomante(system);
  const doDia = (chave) => { const l = linhas(system).find(([, t]) => (t.xtal_concedido || `talento:${slug(t.nome)}`) === chave), n = inteiro(l?.[1].usos_atual); return { resta: String(n), falta: n <= 0 }; };
  const por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); };
  por(daClasse(system, PISCADELA), "Piscadela", "piscadela", "Reação, 1 PM, uma vez por rodada: Iniciativa contra a jogada de ataque. Se passar, o ataque erra. Não vale desprevenido");
  por(tem(system, "inversao"), "Inversão", "inversao", `Ação livre no fim do turno: volta para onde começou o turno${inversaoCura(system) ? " e recupera os PV perdidos nele" : ""}`, doDia(INVERSAO));
  por(tem(system, "mais-uma-vez"), "Mais uma Vez", "mais-uma-vez", `Ação livre: no seu próximo turno, ${nivel + int} PV temporários por uma rodada`, e.muv ? { resta: doDia(MAIS_UMA_VEZ).resta, falta: true } : doDia(MAIS_UMA_VEZ));
  por(tem(system, "paradoxos"), "Paradoxos", "paradoxos", "Rola de novo todos os dados da última magia. Vale o segundo resultado, mesmo se for pior", doDia(PARADOXOS));
  por(daClasse(system, EXILIO), "Exílio Cósmico", "exilio", `Reação: você some e volta com os PV cheios; PM e usos do dia não voltam. ${AVISO_SEMANAL}`, doDia(EXILIO));
  por(tem(system, "renascimento-regenerativo"), "Renascimento Regenerativo", "renascimento", `Reação: enche PV, PM e usos do dia, e você age na hora. ${AVISO_SEMANAL}`, doDia(RENASCIMENTO));
  if (daClasse(system, ESFERA)) { const magia = String(system.rep_magias9?.[e.esf]?.xmagias_nome ?? ""); por(true, magia || "Escolher a 10ª Esfera", "esfera", magia ? "10ª Esfera: lança a sua magia, uma vez por dia e sem preparar" : "Cria a linha da sua magia de 10º ciclo na aba Magias", magia ? doDia(ESFERA) : {}); }
  if (e.muv) ativos.push({ nome: "Mais uma Vez", resumo: `${nivel + int} PV temporários no seu próximo turno` });
  if (inteiro(e.ini) && inversaoCura(system)) ativos.push({ nome: "Inversão", resumo: `começou o turno com ${inteiro(e.ini)} PV` });
  const roubo = segundosRoubados(system), regra = tem(system, "regra-de-tres"), feitas = inteiro(e.mag);
  if (roubo.alvos) ativos.push({ nome: "Roubar Segundos", resumo: `${roubo.alvos} ${roubo.alvos === 1 ? "criatura" : "criaturas"}: CA +${roubo.ca}, Iniciativa +${roubo.iniciativa}` });
  if (regra && feitas) ativos.push({ nome: "Regra de Três", resumo: `${feitas} ${feitas === 1 ? "magia" : "magias"} nesta rodada${feitas === 2 ? "; a próxima custa 3 PM a menos" : ""}` });
  return { id: linha[0], item: { com: !e.sem, pv: Math.floor(pvMax / 2) }, habilidades, ativos, colapso: tem(system, "colapso-temporal"), conta: Boolean(e.muv || regra || inversaoCura(system)), emCombate: Boolean(e.muv || feitas || inteiro(e.ini)) };
}
