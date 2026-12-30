/** Exemplo do usuário (30/12/2026): Perfeição dos Animais num aliado marcado com T, do lançamento até largar a concentração. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", digitado = "";
class AtorSimulado {
  constructor(system, id = "ator", nome = "Aldo") { this.id = id; this.uuid = `Actor.${id}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.effects = []; this.fonte = system; this.montar(); }
  async toggleStatusEffect(id, { active }) { this.effects = active ? [...this.effects, { statuses: [id] }] : this.effects.filter((x) => !x.statuses.includes(id)); }
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u) {
    for (const [c, v] of Object.entries(u)) { if (c.startsWith("flags.")) { this.flags = { tormenta13: { ...this.flags.tormenta13, [c.split(".").at(-1)]: v } }; continue; } const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = v; }
    this.montar(); return this;
  }
}
const ler = (u) => JSON.parse(fs.readFileSync(new URL(`../${u}`, import.meta.url), "utf8"));
let n = 0;
Object.assign(globalThis, {
  foundry: { documents: { Actor: AtorSimulado }, utils: { escapeHTML: (t) => t, randomID: () => `m${++n}` },
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { escolha: { value: escolhido }, dano: { value: digitado }, texto: { value: digitado } } } }) } } } },
  ui: { notifications: { warn: (t) => { avisos.push(t); return null; }, error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map(), user: { targets: [] }, combats: [], users: { activeGM: { isSelf: true } }, actors: { get: (id) => todos.get(id), find: (f) => [...todos.values()].find(f) } },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = /\dd\d/.test(this.formula) ? resultado : Function("floor", `return ${this.formula}`)(Math.floor); this.dice = /d20/.test(this.formula) ? [{ total: resultado, results: [{ result: resultado }] }] : []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");

const { linhaDeItem } = await import("../module/roll20/do-item.mjs"), { conferirMagiasRecebidas } = await import("../module/roll20/magias-recebidas.mjs");

Object.assign(foundry.utils, { deepClone: structuredClone });
const m = ler("data/magias.json").find((x) => x.name === "Perfeição dos Animais"), r = linhaDeItem({ name: m.name, type: "magia", system: m.system }), linha = { ...(r.dados ?? r.linha ?? r), xmagias_aprimora: false };
const criar = (id, nome, mais = {}) => { const a = new TormentaActor({ for_valor: 10, des_valor: 12, con_valor: 14, int_valor: 10, sab_valor: 18, car_valor: 10, pv: 20, rep_mods: {}, rep_talento: {}, rep_arma: {}, rep_class: { a: { xclass_nome: "Clérigo", xclasse_nivel: 12, xclasse_bba: "0.5", xclasse_pv: "2" } }, ...mais }, id, nome); todos.set(id, a); return a; };
const eu = criar("eu", "Eu", { rep_pms: { p: { xpm_classe: "clerigo", xpm_atual: 50 } }, rep_magias6: { x: linha } }), ele = criar("ele", "Ele"), fichas = [eu, ele];
game.actors.filter = (f) => fichas.filter(f);
// No Foundry, quem chama as duas conferências são os ganchos
const conferir = async () => { await conferirMagiasRecebidas(); for (const a of fichas) await a.sincronizarBonusDeTalentos(); };
const atributos = (a) => ["for", "des", "con", "int", "sab", "car"].map((c) => a.system.ficha.numero(c));
await conferir(); const antes = fichas.map(atributos);
game.user.targets = [{ actor: ele }]; await eu.usarLinha("magias6", "x"); await conferir();
assert.deepEqual(atributos(ele), antes[1].map((v) => v + 4), "+4 em tudo no aliado"); assert.deepEqual(atributos(eu), antes[0], "nada em quem lançou"); assert.equal(eu.fonte.rep_pms.p.xpm_atual, 44);
await eu.encerrarMagia(eu.magiasAtivas[0].id); await conferir();
assert.deepEqual(fichas.map(atributos), antes, "largou a concentração: os bônus somem"); assert.equal(ele.magiasAtivas.length, 0); assert.deepEqual(avisos, []);
console.log("magia-em-aliado ok");
