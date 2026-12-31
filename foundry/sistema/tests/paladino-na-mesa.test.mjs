/** Botões, magias e turnos do Paladino (documents/actor.mjs) num Foundry simulado. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", digitado = "";
class AtorSimulado {
  constructor(system, id = "ator", nome = "Mira") { this.id = id; this.uuid = `Actor.${id}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.effects = []; this.fonte = system; this.montar(); }
  async toggleStatusEffect(id, { active }) { this.effects = active ? [...this.effects, { statuses: [id] }] : this.effects.filter((x) => !x.statuses.includes(id)); }
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u) {
    for (const [c, v] of Object.entries(u)) { if (c.startsWith("flags.")) { this.flags = { tormenta13: { ...this.flags.tormenta13, [c.split(".").at(-1)]: v } }; continue; } const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=") || (v === null && /^rep_/.test(p[0]) && p.length === 1)) { delete o[f.replace("-=", "")]; continue; } o[f] = p[0] === "rep_arma" && p.length === 1 && v && typeof v === "object" ? { ...PADRAO_DA_ARMA(), ...v } : v; }
    this.montar(); return this;
  }
}
// O modelo de dados do Foundry completa os campos de uma linha nova
const PADRAO_DA_ARMA = () => Object.fromEntries(Object.entries(FICHA.repetiveis.arma.salvos).map(([k, x]) => [k, x.inicial]));
const ler = (u) => JSON.parse(fs.readFileSync(new URL(`../${u}`, import.meta.url), "utf8"));
let n = 0;
Object.assign(globalThis, {
  foundry: { documents: { Actor: AtorSimulado }, utils: { escapeHTML: (t) => t, randomID: () => `m${++n}`, deepClone: structuredClone },
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { escolha: { value: escolhido }, numero: { value: digitado }, dano: { value: digitado }, texto: { value: digitado } } } }) } } } },
  ui: { notifications: { warn: (t) => { avisos.push(t); return null; }, error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map(), user: { targets: [] }, combats: [], users: { activeGM: { isSelf: true } }, actors: { get: (id) => todos.get(id), find: (f) => [...todos.values()].find(f) } },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = /\dd\d|\{/.test(this.formula) ? resultado : Function("floor", `return ${this.formula}`)(Math.floor); const dados = [...this.formula.matchAll(/(\d+)d(\d+)/g)]; this.dice = dados.map(([, q, f]) => ({ faces: +f, total: resultado * q, results: Array.from({ length: +q }, () => ({ result: resultado, active: true })) })); return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { estadoDoPaladino } = await import("../module/roll20/paladino.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}", hab = (id, nome, usos, mais = {}) => ({ nome, macro: BASE, xtal_concedido: `paladino:${id}`, ...(usos === undefined ? {} : { xtal_reserva: String(usos), usos_atual: usos }), ...mais });
const novo = (nivel, { talentos = [], conds = "", ...mais } = {}) => { const a = new TormentaActor({ car_valor: 18, sab_valor: 14, con_valor: 14, divindade: "Justiça", pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Paladino", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "5" } },
  rep_arma: { w: { ...PADRAO_DA_ARMA(), ordem: 1, xarma_nome: "Espada", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8" }, d: { ...PADRAO_DA_ARMA(), ordem: 2, xarma_nome: "Arco", xarma_tipo: "@{ataque_dis}", xarma_dano: "1d8" } },
  rep_talento: { g: hab("golpe-divino", "Golpe divino", 5), i: hab("impor-mao", "Impor de Mãos", 7), f: hab("armamento-fe", "Armamentos da Fé"), c: hab("imposicao-celestial", "Imposição de Celestial", undefined, { xtal_escolhas: conds }), ...Object.fromEntries(talentos.map((t, n) => [`t${n}`, { nome: t, macro: BASE }])) }, ...mais }); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("g", acao), usos = (a, id) => a.fonte.rep_talento[id].usos_atual, est = (a) => estadoDoPaladino(a.fonte);
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Golpe Divino: gasta ao anunciar, cancela, vale num ataque corpo a corpo
{ const a = novo(10, { talentos: ["Golpes Purificadores"] }); await mexer(a, "golpe"); assert.equal(usos(a, "g"), 4); await mexer(a, "golpe"); assert.equal(usos(a, "g"), 5, "cancelar devolve"); await mexer(a, "golpe"); await a.usarLinha("arma", "d"); assert.equal(est(a).gol, true, "à distância não vale"); assert.doesNotMatch(tudo(), /Golpe Divino/);
  await a.usarLinha("arma", "w"); assert.ok(!est(a).gol); const t = tudo(); assert.match(t, /\+4 no ataque e \+10 de dano sagrado, só contra Maligno/); assert.match(t, /Purificadores/); await a.usarLinha("arma", "w"); assert.doesNotMatch(tudo(), /Golpe Divino/); }
// Impor de Mãos
{ const a = novo(10, { talentos: ["Intervenção Divina"], conds: "Exausto|Cego" }); resultado = 12; formulas.length = 0; escolhido = "Exausto"; a.effects = [{ statuses: ["exausto"] }]; await mexer(a, "impor:mim"); assert.equal(a.fonte.pv, 17); assert.ok(formulas.includes("6d10+3"), formulas.join("|")); assert.deepEqual([...a.condicoesAtivas()], ["fatigado"]); assert.match(tudo(), /recupera 12 PV/);
  a.effects = []; escolhido = "nenhuma"; await mexer(a, "impor:outro"); assert.equal(a.fonte.pv, 17); assert.ok(!formulas.some((f) => /1d20/.test(f)), "em aliado não rola toque"); assert.match(tudo(), /criaturas vivas/); await mexer(a, "impor:dano"); assert.ok(formulas.some((f) => /1d20/.test(f))); assert.match(tudo(), /Dano sagrado.*mortos-vivos/s);
  await mexer(a, "impor:aliado"); await mexer(a, "impor:aliado"); assert.equal(est(a).u.int, 2); const antes = usos(a, "i"); await mexer(a, "impor:aliado"); assert.match(avisos.at(-1), /Intervenção Divina em aliados acabou/); assert.equal(usos(a, "i"), antes); tudo();
  a.fonte.rep_talento.i.usos_atual = 0; a.montar(); await mexer(a, "impor:mim"); assert.match(avisos.at(-1), /acabaram/); assert.equal(tudo(), ""); }
// Caminho Maligna: causa a condição; sem reino, avisa
{ const mal = ["Morte", "Traição", "Tirania", "Trevas", "Guerra", "Monstros"], { caminhoDoPaladino } = await import("../module/roll20/paladino.mjs"), a = novo(10, { divindade: mal.find((d) => caminhoDoPaladino({ divindade: d }) === "Maligna"), conds: "Apavorado", talentos: ["Aura de Devoção"] }); escolhido = "Apavorado"; resultado = 3; await mexer(a, "impor:dano"); assert.match(tudo(), /Dano profano.*criaturas vivas.*Fortitude CD 19: se falhar, Apavorado por 3 rodadas, só se já estiver Abalado/s);
  await mexer(a, "desespero"); assert.match(tudo(), /CD 24/); await mexer(a, "desespero"); assert.match(avisos.at(-1), /acabou/); await mexer(a, "impor:devocao"); assert.match(tudo(), /Cura/); const s = novo(3, { divindade: "" }); await mexer(s, "impor:mim"); assert.match(avisos.at(-1), /reino/); await mexer(s, "golpe"); assert.equal(usos(s, "g"), 5); }
// Poder Sagrado, Campeão, Soar de Sinos: duram, contam e voltam no descanso
{ const a = novo(18, { talentos: ["Soar de Sinos"] }); await a.sincronizarBonusDeTalentos(); const at = a.system.ficha.numero("ataque_cac"); await mexer(a, "poder"); await a.sincronizarBonusDeTalentos(); assert.equal(a.system.ficha.numero("ataque_cac") - at, 4); await mexer(a, "poder"); assert.match(avisos.at(-1), /acabou/); await mexer(a, "campeao"); await mexer(a, "sinos"); assert.equal(usos(a, "g"), 4);
  await a.comecarTurno(); assert.deepEqual([est(a).sin, est(a).pod, est(a).cam], [1, 9, 9]); await a.comecarTurno(); assert.ok(!est(a).sin); await mexer(a, "fim:pod"); await a.sincronizarBonusDeTalentos(); assert.equal(a.system.ficha.numero("ataque_cac"), at); await a.descansoLongo(); assert.deepEqual(est(a), {}); assert.equal(usos(a, "g"), 5); tudo(); }
// Benção, Queimar, Defensor Ardente, Drenar e Dissipar
{ const a = novo(16, { pv: 40, talentos: ["Benção da Proteção", "Queimar os Infiéis", "Defensor Ardente", "Fantasma Santo", "Golpes Purificadores"] }); await mexer(a, "bencao"); assert.equal(a.fonte.pv_temp, 45); await a.descansoLongo(); assert.equal(a.fonte.pv_temp, 0); tudo(); resultado = 21; formulas.length = 0; await mexer(a, "queimar"); assert.match(tudo(), /perde.*10.*PM/s); assert.ok(formulas.includes("4d8+4"), formulas.join("|"));
  await mexer(a, "ardente"); assert.match(avisos.at(-1), /Defender/); await a.toggleStatusEffect("defendendo", { active: true }); await mexer(a, "ardente"); assert.match(tudo(), /Dano sagrado/); await mexer(a, "drenar"); assert.equal(a.fonte.pv_temp, 10); await mexer(a, "dissipar"); assert.match(tudo(), /Fortitude CD 24.*Vontade/s); await a.usarLinha("talento", "t0"); assert.equal(usos(a, "i"), 5); tudo(); }
console.log("paladino-na-mesa ok");
