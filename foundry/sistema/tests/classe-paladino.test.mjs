/** Paladino inteiro: contas, bônus, talentos e montaria (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import * as P from "../module/roll20/paladino.mjs";
import { fichaDoCompanheiro, linhasDosCompanheiros, SAGRADA } from "../module/roll20/companheiro.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const sincronizar = (s) => { for (let i = 0; i < 3; i++) { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 2, car: num(s, "car_mod"), sab: num(s, "sab_mod"), int: 0 } })); aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); } return s; };
/** Paladino com CAR 18 (+4) e SAB 14 (+2). */
function montar(nivel, { talentos = [], estado = null, ativas = null, outra = null, ...mais } = {}) {
  const s = { car_valor: 18, sab_valor: 14, des_valor: 14, int_valor: 10, con_valor: 14, pv: 10, pv_temp: 0, divindade: "Justiça", rep_mods: {}, rep_arma: {}, rep_talento: {},
    rep_class: { a: { ordem: 1, xclass_nome: "Paladino", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "3" }, ...(outra ? { b: { ordem: 2, xclass_nome: "Guerreiro", xclasse_nivel: outra, xclasse_bba: "1", xclasse_pv: "5" } } : {}) }, ...mais };
  talentos.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "paladino").talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s);
  if (estado) P.linhaDoGolpe(s)[1].xtal_estado = JSON.stringify(estado);
  if (ativas) s.magias_ativas = JSON.stringify(ativas.map((a, i) => ({ id: `a${i}`, mim: true, ...a })));
  return sincronizar(s);
}
const usos = (s, k) => { const f = new FichaRoll20(s), [id] = Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === k); return f.numero("max_usos", f.linha("talento", id)); };
const defesas = (s, tipo) => efeitosDeDefesa(s, new FichaRoll20(s), cat).filter((e) => !e.quando && JSON.stringify(e).includes(tipo));
const MAL = { divindade: ["Morte", "Traição", "Tirania", "Trevas", "Guerra", "Monstros"].find((d) => P.caminhoDoPaladino({ divindade: d }) === "Maligna") };

assert.ok(MAL.divindade); assert.equal(P.caminhoDoPaladino({ divindade: "Justiça" }), "Bondosa"); assert.equal(P.caminhoDoPaladino({}), "");
// Usos por dia e dados, como na tabela da classe
assert.deepEqual([1, 3, 4, 7, 10, 13, 16, 19, 20].map(P.usosDoGolpe), [3, 3, 5, 7, 9, 11, 13, 15, 15]);
{ const s = montar(10); assert.equal(usos(s, P.GOLPE), 9); assert.equal(usos(s, P.IMPOR), 7); assert.equal(usos(montar(4, { outra: 6 }), P.GOLPE), 5, "nível de Paladino");
  assert.deepEqual([2, 6, 10, 14, 18].map((n) => P.formulaDeImpor(montar(n), { car: 4 })), ["1d8+1", "2d8+2", "3d8+3", "4d8+4", "5d8+5"]); }
// Intervenção dobra só os dados; Julgamento soma CAR; no caminho Maligna, d10
{ const i = montar(10, { talentos: ["Intervenção Divina"] }), j = montar(10, { talentos: ["Julgamento"] }), ij = montar(10, { talentos: ["Intervenção Divina", "Julgamento"] }), f = P.formulaDeImpor;
  assert.equal(f(i, { car: 4, intervencao: true }), "6d10+3"); assert.equal(f(i, { car: 4 }), "3d8+3"); assert.equal(f(j, { car: 4 }), "3d8+7"); assert.equal(f(j, { car: 4, ferir: true }), "3d10+7"); assert.equal(f(ij, { car: 4, intervencao: true }), "6d10+7");
  assert.equal(f(ij, { car: 4, puro: true, intervencao: true }), "3d8+3", "Queimar os Infiéis: sem Julgamento nem Intervenção"); assert.deepEqual([4, 8, 16].map((n) => P.usosDaIntervencao(montar(n, { talentos: ["Intervenção Divina"] }))), [1, 2, 3]); }
assert.deepEqual([4, 8, 16].map((n) => P.pvDaBencao(montar(n), 4)), [8, 17, 45]); assert.deepEqual([3, 10, 18].map((n) => P.cdDoDesespero(montar(n), { meio: Math.floor(n / 2), car: 4 })), [15, 24, null]);
// Graça Divina: CAR ou o nível de Paladino, o menor
{ const v = (n, mais) => num(montar(n, mais), "vontade") - Math.floor((n + (mais?.outra ?? 0)) / 2) - 2; assert.deepEqual([v(1), v(2), v(3), v(4), v(10)], [0, 2, 3, 4, 4]); assert.equal(v(2, { outra: 8 }), 2, "multiclasse"); }
// Poder Sagrado, Seraphim e Campeão só enquanto duram
{ const at = (s) => [num(s, "ataque_cac"), num(s, "toque_cac")], base = montar(12), com = montar(12, { estado: { pod: 10 } }); assert.deepEqual(at(com).map((x, i) => x - at(base)[i]), [4, 4]);
  const ser = montar(20, { talentos: ["Seraphim"], estado: { pod: 3 } }); assert.equal(at(ser)[0] - at(montar(20))[0], 8); assert.equal(defesas(ser, "acertos críticos").length, 1); assert.equal(defesas(montar(20, { talentos: ["Seraphim"] }), "acertos críticos").length, 0);
  assert.equal(defesas(montar(18, { estado: { cam: 2 } }), "rd").length, 1); assert.equal(defesas(montar(18), '"rd"').length, 0); }
// Aura de Coragem: o Paladino conta como aliado
{ const aura = (s) => Object.values(s.rep_mods).filter((m) => /encantamento/.test(m.xmod_nome)).map((m) => [m.xmod_extra, m.xmod_equip]); assert.deepEqual(aura(montar(10)), [[6, false]]); assert.deepEqual(aura(montar(9)), []); assert.deepEqual(aura(montar(10, MAL)), []); assert.deepEqual(aura(montar(18)), []);
  assert.equal(defesas(montar(18), '"encantamento"').length, 1); assert.equal(defesas(montar(18, MAL), '"encantamento"').length, 0); assert.equal(defesas(montar(3), '"medo"').length, 1); }
// Guardião Celestial só com escudo
{ const g = (mais) => defesas(montar(8, { talentos: ["Guardião Celestial"], ...mais }), "paralisia").length; assert.equal(g({}), 0); assert.equal(g({ escudo_equip: true, escudo_ca: 2 }), 1); }
// Armas: Golpe Divino, Soar de Sinos e Poder Sagrado somam
{ const arma = (mais = {}) => ({ ordem: 1, xarma_nome: "Espada longa", xarma_tipo: "@{ataque_cac}", xarma_critico: "19", xarma_multiplicador: "2", xarma_dano: "1d8", ...mais }), dis = arma({ xarma_nome: "Arco longo", xarma_tipo: "@{ataque_dis}" });
  const b = (s, a, o) => bonusDeArma(s, a, (h) => num(s, `${h}_mod`), { pvMax: 50, ...o }), dif = (estado, a = arma(), t = [], n = 12) => { const x = b(montar(n, { talentos: t, estado }), a), y = b(montar(n, { talentos: t }), a); return [x.ataque - y.ataque, x.dano - y.dano, x.margem - y.margem, x.mult - y.mult]; };
  assert.deepEqual(dif({ gol: true }), [4, 12, 0, 0]); assert.deepEqual(dif({ gol: true }, dis), [0, 0, 0, 0], "só corpo a corpo"); assert.deepEqual(dif({ sin: 2 }, dis), [3, 3, 0, 0]); assert.deepEqual(dif({ gol: true, sin: 2, pod: 3 }), [7, 15, 0, 0], "o Poder Sagrado entra pelo total de ataque");
  assert.deepEqual(dif({ pod: 3 }, dis, ["Seraphim"], 20), [0, 0, 2, 2]); assert.equal(b(montar(12, { estado: { gol: true } }), arma(), { semGolpe: true }).golpeDivino, null); assert.ok(b(montar(4), arma()).fontes.some((f) => /Arma da Fé/.test(f))); }
// Jogada de ataque (usuário, 31/12/2026): nível do personagem no lugar de metade do nível + BBA; o BBA só conta os ataques extras
{ const de = (bba, mais = {}) => { const s = montar(12, mais); for (const c of Object.values(s.rep_class)) c.xclasse_bba = bba; return s; }, base = (s) => ["ataque_cac", "ataque_dis", "toque_cac", "toque_dis"].map((k) => num(s, k)); assert.deepEqual(base(de("1")), base(de("0.5")), "o BBA não muda o acerto"); assert.deepEqual([num(de("1"), "bba"), num(de("0.5"), "bba")], [12, 6]);
  assert.equal(num(montar(12, { outra: 4 }), "ataque_cac") - num(montar(12), "ataque_cac"), 4, "nível do personagem, não da classe"); }
// Condições de cada caminho; Entre Paladinos troca
{ const s = montar(18); Object.values(s.rep_talento).find((t) => t.xtal_concedido === P.IMPOSICAO).xtal_escolhas = "Abalado|Doente|Enredado|Cego|Envenenado"; assert.deepEqual(P.condicoesDaImposicao(s, "Bondosa"), ["Abalado", "Doente", "Cego", "Envenenado"]); assert.deepEqual(P.condicoesDaImposicao(s, "Maligna"), ["Abalado", "Enredado", "Cego"]);
  assert.equal(P.caminhoDoPaladino(montar(20, { estado: { lado: "Maligna" } })), "Bondosa"); assert.equal(P.caminhoDoPaladino(montar(20, { talentos: ["Paladino Entre Paladinos"], estado: { lado: "Maligna" } })), "Maligna"); }
// Montaria Sagrada: nível de Paladino, metade dos PV no 10º
{ const de = (n, mais) => { const s = montar(n, mais), l = linhasDosCompanheiros(s).find(([, t]) => t.xtal_concedido === SAGRADA); return l ? fichaDoCompanheiro(s, l[0], { pvMax: 100 }) : null; };
  assert.equal(de(4), null); const m = de(5); assert.deepEqual([m.nivel, m.pvMax, m.ca.total, m.ataque.total, m.dado, m.deslocamento, m.tamanho, m.acoesProprias], [5, 51, 17, 9, "1d4", 18, "Médio", true]); assert.equal(de(10).pvMax, 23 + 9 * 7 + 50); assert.equal(de(5, { outra: 5 }).nivel, 5); }
// Rodadas, descanso e quadro
{ const s = montar(18, { talentos: ["Soar de Sinos"], estado: { sin: 1, pod: 2, cam: 1, gol: true, u: { pod: 1 } } }); const r = P.rodadaDoPaladino(s); assert.deepEqual(r.terminou, ["Soar de Sinos", "Campeão dos Deuses"]); assert.equal(r.estado.pod, 1); const { update } = descansoLongo(s, new FichaRoll20(s)); assert.equal(update[`system.rep_talento.${P.linhaDoGolpe(s)[0]}.xtal_estado`], "");
  const q = P.quadroDoPaladino(s, { car: 4, meio: 9 }); assert.equal(q.ativos.length, 3); assert.equal(q.habilidades.find((h) => h.acao === "poder").falta, true); assert.equal(P.quadroDoPaladino({ rep_talento: {}, rep_class: {} }), null); assert.doesNotMatch(JSON.stringify(q), /undefined|NaN/);
  const mal = P.quadroDoPaladino(montar(10, MAL), { car: 4, meio: 5 }); assert.ok(mal.habilidades.some((h) => h.acao === "desespero")); assert.ok(!q.habilidades.some((h) => h.acao === "desespero")); }
console.log("classe-paladino ok");
