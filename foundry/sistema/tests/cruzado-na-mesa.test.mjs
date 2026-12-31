/** Botões, magias e turnos do Cruzado (documents/actor.mjs) num Foundry simulado. */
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
const { estadoDoCruzado } = await import("../module/roll20/cruzado.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}", hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `cruzado:${id}`, ...(usos === undefined ? {} : { xtal_reserva: String(usos), usos_atual: usos }) });
const novo = (nivel, { talentos = [], estado = null, ...mais } = {}) => { const a = new TormentaActor({ sab_valor: 16, con_valor: 14, for_valor: 14, divindade: "Justiça", pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Cruzado", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "3" } },
  armadura: "Armadura Completa", armadura_ca: 9, armadura_penalidade: -5, armadura_type: "Pesada", armadura_equipado: true, rep_pms: { p: { xpm_classe: "cruzado", xpm_atual: 10 } },
  rep_arma: { w: { ...PADRAO_DA_ARMA(), ordem: 1, xarma_nome: "Maça", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_sagrada: true }, d: { ...PADRAO_DA_ARMA(), ordem: 2, xarma_nome: "Arco", xarma_tipo: "@{ataque_dis}", xarma_dano: "1d8" } },
  rep_talento: { g: { ...hab("arma-sagrada", "Arma Sagrada"), xtal_estado: estado ? JSON.stringify(estado) : "" }, c: hab("canalizar-destruicao", "Canalizar Destruição", 4), s: hab("consagracao", "Consagração", 1), ...Object.fromEntries(talentos.map((t, n) => [`t${n}`, { nome: t, macro: BASE }])) }, ...mais }); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("g", acao), usos = (a, id) => a.fonte.rep_talento[id].usos_atual, est = (a) => estadoDoCruzado(a.fonte);
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Canalizar: ativar e cancelar é de graça; o próximo ataque com a Arma Sagrada soma, gasta e cura
{ const a = novo(9, { talentos: ["Força da Convicção"] }); await mexer(a, "canalizar"); assert.deepEqual([est(a).can, usos(a, "c")], [true, 4]); await mexer(a, "canalizar"); assert.ok(!est(a).can); await mexer(a, "canalizar");
  await a.usarLinha("arma", "d"); assert.deepEqual([est(a).can, usos(a, "c")], [true, 4], "outra arma não gasta"); assert.doesNotMatch(tudo(), /Canalizar|sagrado/); resultado = 7; formulas.length = 0; await a.usarLinha("arma", "w"); assert.ok(!est(a).can); assert.equal(usos(a, "c"), 3); assert.ok(formulas.some((f) => /^3d6$/.test(f)), formulas.join("|")); assert.ok(formulas.some((f) => /1d10/.test(f)), "dano da tabela");
  assert.equal(a.fonte.pv, 12); const t = tudo(); assert.match(t, /Canalizar Destruição/); assert.match(t, /o dano da arma é sagrado/); assert.match(t, /recupera.*7.*PV/s); await a.usarLinha("arma", "w"); assert.equal(a.fonte.pv, 12); assert.doesNotMatch(tudo(), /Canalizar/); }
{ const a = novo(9); a.fonte.rep_talento.c.usos_atual = 0; a.montar(); await mexer(a, "canalizar"); assert.match(avisos.at(-1), /acabaram/); assert.ok(!est(a).can); await a.marcarArmaSagrada("w", false); await mexer(a, "canalizar"); assert.match(avisos.at(-1), /marque Arma Sagrada/); await a.marcarArmaSagrada("w", true); await a.marcarArmaSagrada("d", true); assert.equal(a.fonte.rep_arma.w.xarma_sagrada, false); }
// Um ataque por rodada: não repete até o próximo turno, com ou sem combate no Foundry; o Decreto é a exceção
{ const a = novo(13, { estado: { con: 5 } }); await mexer(a, "canalizar"); await a.usarLinha("arma", "w"); assert.equal(usos(a, "c"), 3); await mexer(a, "canalizar"); assert.match(avisos.at(-1), /já foi usado nesta rodada/); assert.ok(!est(a).can); tudo(); await a.usarLinha("arma", "w"); assert.doesNotMatch(tudo(), /Canalizar/); assert.equal(usos(a, "c"), 3);
  escolhido = "2"; await mexer(a, "decreto"); assert.equal(usos(a, "c"), 1); await mexer(a, "canalizar"); assert.match(avisos.at(-1), /já foi usado/); await a.comecarTurno(); await mexer(a, "canalizar"); assert.equal(est(a).can, true); tudo(); }
// Canalizar vale só na rodada: sem ataque, apaga no próximo turno e o uso fica
{ const a = novo(9); await mexer(a, "canalizar"); await a.comecarTurno(); assert.ok(!est(a).can); assert.equal(usos(a, "c"), 4); assert.match(tudo(), /Canalizar Destruição/); await a.usarLinha("arma", "w"); assert.equal(usos(a, "c"), 4); assert.doesNotMatch(tudo(), /Canalizar/); }
// Consagração: aviso no começo do turno, 10 rodadas, Barricada da Fé cura
{ const a = novo(8, { talentos: ["Barricada da Fé"], pv: 1 }); await mexer(a, "consagrar"); assert.equal(usos(a, "s"), 0); assert.match(tudo(), /1 minuto/); await a.comecarTurno(); assert.equal(est(a).con, 9); assert.equal(a.fonte.pv, 7); assert.match(tudo(), /até 3m: <strong>4<\/strong> de dano sagrado/); for (let i = 0; i < 9; i++) await a.comecarTurno(); assert.ok(!est(a).con); tudo(); await a.comecarTurno(); assert.doesNotMatch(tudo(), /Inimigos/); await mexer(a, "consagrar"); assert.match(avisos.at(-1), /acab/); await a.descansoLongo(); assert.equal(usos(a, "s"), 1); }
// Armadura: liga, recupera PV uma vez por dia
{ const a = novo(8, { pv: 3 }); await mexer(a, "recuperar"); assert.match(avisos.at(-1), /Armadura Sagrada ligada/); await mexer(a, "armadura"); assert.equal(est(a).arm, true); await mexer(a, "recuperar"); assert.match(avisos.at(-1), /0 PV/); a.fonte.pv = -4; a.montar(); resultado = 14; formulas.length = 0; await mexer(a, "recuperar"); assert.ok(formulas.includes("4d6 + 3"), formulas.join("|")); assert.equal(a.fonte.pv, 10); a.fonte.pv = 0; a.montar(); await mexer(a, "recuperar"); assert.match(avisos.at(-1), /acabou/);
  await a.descansoLongo(); assert.deepEqual(est(a), { arm: true }); tudo(); }
// Número fixo no dano da arma continua
{ const a = novo(9); a.fonte.rep_arma.w.xarma_dano = "1d6+2"; a.montar(); formulas.length = 0; await a.usarLinha("arma", "w"); assert.ok(formulas.some((f) => f.includes("1d10+2")), formulas.join("|")); tudo(); }
// Decreto Sagrado: 1 uso por ataque
{ const a = novo(13, { estado: { con: 5 } }); escolhido = "3"; await mexer(a, "decreto"); assert.equal(usos(a, "c"), 1); assert.match(tudo(), /alvo 3 de 3/); await mexer(novo(13), "decreto"); assert.match(avisos.at(-1), /Consagração ativa/); }
// Aspecto da Guerra e Inquisidor
{ const a = novo(20, { talentos: ["Inquisidor Incansável"], estado: { arm: true } }); digitado = "9"; await mexer(a, "aspecto"); assert.deepEqual([a.fonte.pv, a.fonte.rep_pms.p.xpm_atual], [1, 5]); a.effects = [{ statuses: ["cego"] }, { statuses: ["surdo"] }, { statuses: ["caido"] }]; await mexer(a, "inquisidor"); assert.deepEqual([...a.condicoesAtivas()], ["caido"]); assert.equal(est(a).u.inq, 1); tudo();
  const c = novo(12, { talentos: ["Inquisidor Incansável"], estado: { arm: true } }); await mexer(c, "inquisidor"); assert.match(avisos.at(-1), /nenhuma condição/); assert.ok(!est(c).u, "sem condição não gasta"); }
// Momento de Glória e Veredito Final
{ const a = novo(20, { talentos: ["Momento de Glória"] }); await a.sincronizarBonusDeTalentos(); const at = a.system.ficha.numero("ataque_cac"); await mexer(a, "gloria"); await a.sincronizarBonusDeTalentos(); assert.equal(a.magiasAtivas.length, 2); assert.equal(a.fonte.pv_temp, 10); assert.ok(a.system.ficha.numero("ataque_cac") > at); await mexer(a, "gloria"); assert.match(avisos.at(-1), /acabou/); tudo(); }
{ const a = novo(20, { talentos: ["Veredito Final"], estado: { arm: true } }), max = a.system.ficha.numero("pv_max"); a.fonte.pv = max - 5; a.montar(); await mexer(a, "veredito"); digitado = "12"; await mexer(a, "curar"); assert.deepEqual([a.fonte.pv, a.fonte.pv_temp], [max, 7]); await mexer(a, "curar"); assert.equal(a.fonte.pv_temp, 19); assert.equal(a.magiasAtivas.length, 1);
  for (let i = 0; i < 3; i++) await a.comecarTurno(); assert.ok(!est(a).ver); assert.equal(a.fonte.pv_temp, 19); for (let i = 0; i < 4; i++) await a.comecarTurno(); assert.equal(a.fonte.pv_temp, 0, "somem 3 rodadas depois do fim"); assert.equal(a.magiasAtivas.length, 0); tudo(); }
// Números para os aliados e Das Cinzas às Cinzas
{ const a = novo(20, { talentos: ["Comando Virtuoso", "Barricada Sagrada", "Das Cinzas às Cinzas"] }); await mexer(a, "comando"); assert.match(tudo(), /1d12 sagrado/); await mexer(a, "barricada"); assert.match(tudo(), /CA 8/); await mexer(a, "consagrar"); assert.match(tudo(), /Fortitude CD 23/); }
console.log("cruzado-na-mesa ok");
