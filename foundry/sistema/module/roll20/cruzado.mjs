/**
 * Cruzado: Arma Sagrada, Armadura Sagrada, Canalizar Destruição, Consagração e talentos (respostas do usuário em 31/12/2026; tabela em
 * revisao-classes/cruzado.md).
 *
 * - Arma Sagrada: caixinha no cartão da arma (xarma_sagrada). Marcada, dano, margem e multiplicador são os da tabela, mesmo quando são piores.
 *   Aprimoramentos, encantamentos, talentos e Força continuam. O dano da arma é sagrado; o elemental de outro benefício fica separado.
 * - Armadura Sagrada: CA, Máx DES 0 e penalidade 0 da tabela, no lugar dos da armadura; o aprimoramento dela continua somando.
 * - Canalizar Destruição: o botão ativa, e a próxima rolagem com a Arma Sagrada na mesma rodada soma os dados e gasta o uso, sem perguntar se acertou.
 *   No Decreto Sagrado, 1 uso por ataque.
 * - Momento de Glória e Veredito Final: 1 vez por dia cada um.
 * - Dados, bônus e dano da aura pelo nível de Cruzado; CD pelo nível do personagem.
 * Estado em xtal_estado da linha Arma Sagrada (JSON): arm = Armadura Sagrada ligada; can = Canalizar ativo; ja = já canalizou nesta rodada; con, ver = rodadas de Consagração e
 * de Veredito Final; adv = dano guardado de Força na Adversidade; u = usados hoje ({ arm, inq, glo, ver }).
 * Puro (testável em Node).
 */
import { ARMADURAS_BASE, ARMAS_BASE } from "./pecas-base.mjs";
import { pecaMagica } from "./pecas-magicas.mjs";
import { temTalentoDePaladino as tem } from "./paladino.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const marcado = (v) => v === true || v === 1 || v === "1" || v === "on";
export const ARMA_SAGRADA = "cruzado:arma-sagrada", CANALIZAR_DESTRUICAO = "cruzado:canalizar-destruicao", CONSAGRACAO = "cruzado:consagracao", GLORIA = "cruzado:momento-de-gloria", SOBRA_DO_VEREDITO = "cruzado:veredito-final";

export const nivelDeCruzado = (system) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "cruzado").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
const daClasse = (system, id) => Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === id) ?? null;
export const linhaDoCruzado = (system) => daClasse(system, ARMA_SAGRADA);
export const temTalentoDeCruzado = tem;
export function estadoDoCruzado(system) { try { return JSON.parse(linhaDoCruzado(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; } }

/* ---------- Arma Sagrada ---------- */

const ARMA = [[20, "2d10", 17, 4], [15, "2d8", 18, 3], [10, "1d12", 18, 3], [5, "1d10", 19, 2], [1, "1d8", 19, 2]];
/** Linha da tabela: { dado, critico, multiplicador }. */
export function tabelaDaArma(n) { const l = ARMA.find(([x]) => n >= x); return l ? { dado: l[1], critico: l[2], multiplicador: l[3] } : null; }
export const limiteDeArmas = (system) => (tem(system, "arte-da-guerra") ? 2 : 1);
export const ehSagrada = (system, arma) => marcado(arma?.xarma_sagrada) && nivelDeCruzado(system) > 0 && Boolean(linhaDoCruzado(system));
export const armasSagradas = (system) => Object.entries(system.rep_arma ?? {}).filter(([, a]) => ehSagrada(system, a)).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0));
/** Marca ou desmarca a caixinha; passou do limite, a mais antiga da lista sai. */
export function marcarSagrada(system, id, ligar) {
  const update = { [`system.rep_arma.${id}.xarma_sagrada`]: ligar };
  if (ligar) for (const [outra] of armasSagradas(system).filter(([k]) => k !== id).slice(0, Math.max(0, armasSagradas(system).filter(([k]) => k !== id).length + 1 - limiteDeArmas(system)))) update[`system.rep_arma.${outra}.xarma_sagrada`] = false;
  return update;
}
/**
 * A arma com os números da tabela (a mesma arma, se não for sagrada). base: a arma comum da peça mágica; o que o encantamento
 * já tinha melhorado na margem e no multiplicador continua.
 */
export function comArmaSagrada(system, arma, base = "") {
  if (!ehSagrada(system, arma)) return arma;
  const t = tabelaDaArma(nivelDeCruzado(system)), fixo = /^\s*\d*d\d+(?:\/\d*d\d+)?\s*([+-]\s*\d+)\s*$/i.exec(String(arma.xarma_dano ?? ""))?.[1].replace(/\s/g, "") ?? "";
  const comum = ARMAS_BASE[base], margem = comum ? Math.max(0, (inteiro(comum.critico) || 20) - (inteiro(arma.xarma_critico) || 20)) : 0;
  // "19-20/x3", "20/x3" ou só "19-20" (x2)
  const mult = comum ? Math.max(0, (inteiro(arma.xarma_multiplicador) || 2) - (inteiro(/x\s*(\d+)/i.exec(comum.critico ?? "")?.[1]) || 2)) : 0;
  return { ...arma, xarma_dano: `${t.dado}${fixo}`, xarma_critico: t.critico - margem, xarma_multiplicador: t.multiplicador + mult };
}
export const dadosDeCanalizarDestruicao = (system) => (nivelDeCruzado(system) ? `${1 + marcos(nivelDeCruzado(system), [5, 9, 13, 17])}d6` : "");

/** O que o Cruzado muda num ataque. sagrada: { dado, critico, multiplicador } da tabela. */
export function efeitosDoCruzado(system, arma, { semGolpe = false, base = "" } = {}) {
  const s = { sagrada: null, margem: 0, mult: 0, adv: 0, canaliza: "", fontes: [] };
  if (!nivelDeCruzado(system)) return s;
  const e = estadoDoCruzado(system);
  if (ehSagrada(system, arma)) {
    const a = comArmaSagrada(system, arma, base);
    s.sagrada = { dado: a.xarma_dano, critico: a.xarma_critico, multiplicador: a.xarma_multiplicador };
    s.fontes.push("Arma Sagrada: dano sagrado");
    if (tem(system, "lamina-consagrada")) { s.margem = 1; s.mult = 1; s.fontes.push("Lâmina Consagrada: margem e multiplicador +1"); }
    if (e.can && !semGolpe) s.canaliza = dadosDeCanalizarDestruicao(system);
  }
  if (!semGolpe) s.adv = inteiro(e.adv);
  return s;
}

/* ---------- Armadura Sagrada ---------- */

const ARMADURA = [[20, 10, "10d8"], [16, 9, "8d8"], [12, 8, "6d6"], [8, 7, "4d6"], [4, 6, "2d6"]];
export function tabelaDaArmadura(n) { const l = ARMADURA.find(([x]) => n >= x); return l ? { ca: l[1], cura: l[2] } : null; }
/** A bênção está ligada (o efeito ainda pede uma armadura em uso: armadura.mjs). */
export const armaduraAbencoada = (system) => Boolean(estadoDoCruzado(system).arm) && nivelDeCruzado(system) >= 4;
/** Aprimoramento da armadura equipada: o que ela dá acima da peça comum. "" escrita à mão, sem nome da tabela: a ficha não sabe, 0. */
export function aprimoramentoDaArmadura(system) {
  const nome = slug(system.armadura);
  const item = Object.values(system.rep_itens ?? {}).find((l) => l.xitem_tipo === "itemMagico" && l.xitem_equipado && slug(l.xitem_nome) === nome);
  const comum = ARMADURAS_BASE[item ? pecaMagica(system, item)?.base : Object.keys(ARMADURAS_BASE).find((n) => slug(n) === slug(String(system.armadura ?? "").replace(/\s*\+\s*\d+\s*$/, "")))];
  return comum && !comum.escudo ? Math.max(0, inteiro(system.armadura_ca) - comum.ca) : 0;
}
const vestida = (system) => armaduraAbencoada(system) && marcado(system.armadura_equipado) && Boolean(inteiro(system.armadura_ca) || inteiro(system.armadura_penalidade) || ["leve", "media", "pesada"].includes(slug(system.armadura_type)));
export const armaduraSagradaEmUso = vestida;

/* ---------- Consagração e talentos ---------- */

export const consagrado = (system) => inteiro(estadoDoCruzado(system).con) > 0;
export const duracaoDaConsagracao = (system) => (tem(system, "solo-santificado") ? 100 : 10);
export const alcanceDaConsagracao = (system) => (tem(system, "das-cinzas-as-cinzas") ? 9 : 3);
/** O que o começo do turno mostra: dano sagrado sem teste e, com Aegis Sagrada, a cura dos aliados. */
export function textoDaConsagracao(system) {
  const n = nivelDeCruzado(system), metade = Math.floor(n / 2);
  return [`Inimigos a até ${alcanceDaConsagracao(system)}m: <strong>${metade}</strong> de dano sagrado.`,
    ...(tem(system, "consagracao-pelas-chamas") ? [`A até 1,5m: <strong>${n}</strong> no lugar.`] : []),
    ...(tem(system, "aegis-sagrada") ? [`Aliados na área recuperam <strong>${metade}</strong> PV. Você, não.`] : [])];
}
/** Barricada da Fé: cura acelerada enquanto a Consagração dura. */
export const curaDaBarricada = (system) => (tem(system, "barricada-da-fe") && consagrado(system) ? { nome: "Barricada da Fé", valor: 3 * marcos(nivelDeCruzado(system), [4, 8, 12, 16, 20]) } : null);

export const DO_INQUISIDOR = ["abalado", "apavorado", "cego", "confuso", "enredado", "fatigado", "ofuscado", "pasmo", "surdo"];
/** Quantas condições saem de uma vez (Infinity = todas). */
export const limiteDoInquisidor = (system) => { const n = nivelDeCruzado(system); return n >= 20 ? Infinity : n >= 12 ? 2 : 1; };

/** Santificação: PV temporários e, com Força na Adversidade e a armadura, o dano do próximo golpe. */
export function santificacao(system, { pessoal = false, ciclo = 0 } = {}) {
  const nivel = inteiro(ciclo);
  if (!pessoal || nivel < 1 || nivelDeCruzado(system) < 8) return null;
  return { pv: 2 * nivel, dano: tem(system, "forca-na-adversidade") && vestida(system) ? nivel : 0 };
}

/**
 * Aspecto da Guerra: o dano que deixaria com menos de 1 PV deixa com 1, e o excesso sai dos PM. Sem PM, o que sobra volta aos PV.
 * PV temporários gastam antes. pms: [{ id, atual, classe }]; os de Cruzado saem primeiro (usuário, 31/12/2026).
 */
export function aspectoDaGuerra({ pv, temp = 0, pms = [] }, dano) {
  const absorve = Math.min(Math.max(0, temp), dano), resto = dano - absorve, gastos = {};
  if (pv - resto >= 1) return { pv: pv - resto, temp: temp - absorve, gastos, pm: 0 };
  let sobra = resto - Math.max(0, pv - 1), pm = 0;
  for (const p of [...pms].sort((a, b) => Number(b.classe === "cruzado") - Number(a.classe === "cruzado"))) {
    const usa = Math.min(Math.max(0, p.atual), sobra);
    if (!usa) continue;
    gastos[p.id] = p.atual - usa; pm += usa; sobra -= usa;
  }
  return { pv: Math.min(pv, 1) - sobra, temp: temp - absorve, gastos, pm };
}

/* ---------- Rodadas e dia ---------- */

export function rodadaDoCruzado(system) {
  const e = { ...estadoDoCruzado(system) }, terminou = [];
  // "Nesta rodada": sem ataque até o próximo turno, apaga; o uso só se gasta na rolagem
  e.ja = false;
  if (e.can) { e.can = false; terminou.push("Canalizar Destruição"); }
  for (const [k, nome] of [["con", "Consagração"], ["ver", "Veredito Final"]]) {
    if (!inteiro(e[k])) continue;
    e[k] = inteiro(e[k]) - 1;
    if (!e[k]) terminou.push(nome);
  }
  return { estado: e, terminou };
}
/** Descanso longo: voltam os usos do dia. A arma e a armadura continuam abençoadas até o jogador desligar. */
export const novoDiaDoCruzado = (system) => { const { arm } = estadoDoCruzado(system); return { arm }; };

const porDia = (regra) => ({ nome: "Usos por dia", porDia: true, regra });
export const RESERVAS_DO_CRUZADO = {
  [CANALIZAR_DESTRUICAO]: porDia((c) => ({ maximo: "max(0, 1+@{sab_permanente})", inicial: Math.max(0, 1 + (c.mods.sab ?? 0)) })),
  [CONSAGRACAO]: porDia((c) => { const n = c.tem("solo-santificado") ? 3 : 1; return { maximo: String(n), inicial: n }; })
};

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Cruzado. ativas = nomes das magias em uso. */
export function quadroDoCruzado(system, { sab = 0, meio = 0, pv = 1 } = {}) {
  const linha = linhaDoCruzado(system), n = nivelDeCruzado(system);
  if (!linha || !n) return null;
  const e = estadoDoCruzado(system), u = e.u ?? {}, usos = inteiro(daClasse(system, CANALIZAR_DESTRUICAO)?.[1].usos_atual), con = inteiro(daClasse(system, CONSAGRACAO)?.[1].usos_atual);
  const armas = armasSagradas(system), semArma = !armas.length, veste = vestida(system), armadura = tabelaDaArmadura(n), habilidades = [], ativos = [], notas = [];
  const hoje = (k) => ({ resta: String(u[k] ? 0 : 1), falta: Boolean(u[k]) }), por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); };
  por(n >= 4, "Recuperar PV", "recuperar", `Reação, com a Armadura Sagrada: na primeira vez no dia que você cai a 0 PV ou menos, recupera ${armadura?.cura} + SAB`, { resta: String(u.arm ? 0 : 1), falta: Boolean(u.arm) || !veste || pv > 0 });
  por(n >= 13, "Decreto Sagrado", "decreto", "Ação padrão, com a Consagração e a Arma Sagrada: um ataque corpo a corpo contra cada alvo na área, até 4. Canalizar gasta 1 uso por ataque", { falta: semArma || !inteiro(e.con) });
  por(n >= 18, "Aspecto da Guerra", "aspecto", "Digite o dano que deixaria você com menos de 1 PV: você fica com 1, e o excesso sai dos PM");
  por(tem(system, "inquisidor-incansavel"), "Inquisidor Incansável", "inquisidor", `Reação, com a Armadura Sagrada: remove ${n >= 20 ? "todas as condições da lista" : n >= 12 ? "até duas condições" : "uma condição"}`, { ...hoje("inq"), falta: Boolean(u.inq) || !veste });
  por(tem(system, "das-cinzas-as-cinzas") && inteiro(e.con) > 0, "Das Cinzas às Cinzas", "cinzas", `Fortitude CD ${10 + meio + sab} para quem entrar na área`);
  por(tem(system, "comando-virtuoso"), "Comando Virtuoso", "comando", "Ação completa: até 2 aliados a até 3m recebem a Arma Sagrada do 10º nível. Os números vão para o chat");
  por(tem(system, "barricada-sagrada"), "Barricada Sagrada", "barricada", "Ação completa: até 2 aliados a até 3m recebem a Armadura Sagrada do 12º nível. Os números vão para o chat");
  por(tem(system, "momento-de-gloria"), "Momento de Glória", "gloria", "Ação livre, com a Arma Sagrada, 1 minuto: Velocidade e Heroísmo Maior entram na ficha", { ...hoje("glo"), falta: Boolean(u.glo) || semArma });
  por(tem(system, "veredito-final"), "Veredito Final", "veredito", "Ação livre, com a Armadura Sagrada, 3 rodadas: o dano que você causar cura você", { ...hoje("ver"), falta: Boolean(u.ver) || !veste });
  if (inteiro(e.con)) ativos.push({ acao: "fim:con", nome: "Consagração", rodadas: inteiro(e.con), resumo: textoDaConsagracao(system).join(" ") });
  if (inteiro(e.ver)) ativos.push({ acao: "fim:ver", nome: "Veredito Final", rodadas: inteiro(e.ver), resumo: "o dano que você causar cura você", mais: { nome: "Curar", acao: "curar" } });
  if (inteiro(e.adv)) ativos.push({ acao: "fim:adv", nome: "Força na Adversidade", resumo: `+${inteiro(e.adv)} de dano no próximo ataque` });
  if (n >= 9 && !semArma) notas.push("<b>Passo da Vanguarda:</b> com a Arma Sagrada, você passa em todo teste contra desarmar e separar.");
  if (tem(system, "momento-de-gloria")) notas.push("<b>Momento de Glória:</b> com uma ação padrão, teleporte até um alvo a até 30m que você veja e faça os seus ataques.");
  return { id: linha[0], dados: dadosDeCanalizarDestruicao(system), usos, armado: Boolean(e.can), semUsos: (usos <= 0 || Boolean(e.ja)) && !e.can, ja: Boolean(e.ja), semArma, armas: armas.map(([, a]) => a.xarma_nome || "Arma sem nome").join(" e "), convicta: tem(system, "forca-da-conviccao"),
    consagra: n >= 2 ? { usos: con, falta: con <= 0 || inteiro(e.con) > 0, acao: tem(system, "consagracao-pelas-chamas") ? "Ação de movimento" : "Ação completa", minutos: tem(system, "solo-santificado") ? "10 minutos" : "1 minuto", alcance: alcanceDaConsagracao(system) } : null,
    armadura: armadura ? { ligada: armaduraAbencoada(system), veste, ca: armadura.ca } : null, habilidades, ativos, notas, conta: Boolean(inteiro(e.con) || inteiro(e.ver)) };
}
