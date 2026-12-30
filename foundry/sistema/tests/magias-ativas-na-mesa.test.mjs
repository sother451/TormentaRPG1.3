/** Magias ativas na ficha (documents/actor.mjs) num Foundry simulado: lançar, trocar, contar turno, bônus e descansar. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";

const avisos = [], mensagens = [], janelas = [];
let resultado = 1, resposta = "nao", seq = 0;
class AtorSimulado {
  constructor(system) { this.id = "ator"; this.type = "character"; this.flags = {}; this.name = "Valen"; this.isOwner = true; this.fonte = system; this.montar(); }
  async toggleStatusEffect() {}
  async _preUpdate() {}
  async _onUpdate() {}
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u, options = {}) {
    const system = {};
    await this._preUpdate(u, options, game.user);
    for (const [c, v] of Object.entries(u)) {
      if (c.startsWith("flags.")) { this.flags = { tormenta13: { ...this.flags.tormenta13, [c.split(".").at(-1)]: v } }; continue; }
      const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = v; system[c.slice(7)] = v;
    }
    this.montar();
    await this._onUpdate(Object.keys(system).length ? { system } : {}, options, game.user.id);
    return this;
  }
}
Object.assign(globalThis, {
  foundry: { documents: { Actor: AtorSimulado }, utils: { escapeHTML: (t) => t, randomID: () => `id${++seq}`, flattenObject: (o) => o, deepClone: structuredClone },
    applications: { api: { DialogV2: {
      prompt: async () => ({ versao: null, extra: 0, marcados: {} }),
      wait: async (o) => { janelas.push(o); return typeof resposta === "function" ? resposta(o) : resposta; } } } } },
  ui: { notifications: { warn: (t) => avisos.push(t), error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { user: { id: "u" }, combats: [], settings: { settings: new Map(), get: () => "" }, packs: new Map() },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; } async evaluate() { this.total = resultado; this.dice = [{ total: resultado, results: [{ result: 10, active: true }] }]; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../${u.replace("systems/tormenta13/", "")}`, import.meta.url), "utf8")) })
});
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const compendio = JSON.parse(fs.readFileSync(new URL("../data/magias.json", import.meta.url), "utf8"));
const magia = (nome, ciclo) => ({ ...linhaDeItem(compendio.find((m) => m.name === nome && (!ciclo || m.system.ciclo === ciclo))).dados, xmagias_aprimora: false, macro_texto: "" });
const novo = (classe = "Clérigo", talentos = [], pm = 20) => new TormentaActor({ pv: 50, pv_temp: 5, sab_valor: 16, int_valor: 16, rep_class: { a: { xclass_nome: classe, xclasse_nivel: 10, xclasse_pv: "5" } },
  rep_pms: { p: { xpm_atual: pm, xpm_classe: classe === "Artífice" ? "artifice" : "clerigo", xpm_tradicao: classe === "Artífice" ? "" : "Divina" } }, rep_mods: {}, rep_itens: {}, rep_arma: {},
  rep_talento: Object.fromEntries(talentos.map((nome, i) => [`t${i}`, { nome }])),
  rep_magias1: { fe: magia("Escudo da Fé") }, rep_magias2: { imob: magia("Imobilizar Pessoa", 2) }, rep_magias3: { voo: magia("Voo") } });
const nomes = (a) => a.magiasAtivas.map((m) => m.nome), pm = (a) => a.fonte.rep_pms.p.xpm_atual;

// Lançar entra na lista; trocar pergunta antes de gastar os PM
let a = novo(); await a.usarLinha("magias1", "fe"); assert.deepEqual([nomes(a), pm(a), janelas.length], [["Escudo da Fé"], 19, 0]);
assert.equal(await a.usarLinha("magias2", "imob"), null); assert.deepEqual([nomes(a), pm(a)], [["Escudo da Fé"], 19], "desistiu: não gasta nem encerra");
resposta = (o) => o.buttons[0].action; await a.usarLinha("magias2", "imob"); assert.deepEqual([nomes(a), pm(a)], [["Imobilizar Pessoa"], 17]); assert.match(mensagens.at(-1), /encerrou Escudo da Fé/);
// Dano não abre janela nem encerra: a ficha só mostra a CD
janelas.length = 0; a = novo(); await a.usarLinha("magias2", "imob"); await a.update({ "system.pv": 20 }); assert.deepEqual([janelas.length, nomes(a)], [0, ["Imobilizar Pessoa"]]);
for (let i = 0; i < 9; i++) await a.comecarTurno(); assert.equal(a.magiasAtivas[0].rodadas, 1); await a.comecarTurno(); assert.equal(nomes(a).length, 0);
// Dupla Concentração: as duas ficam, sem pergunta
janelas.length = 0; a = novo("Clérigo", ["Dupla Concentração"]); await a.usarLinha("magias1", "fe"); await a.usarLinha("magias2", "imob"); assert.deepEqual([nomes(a), janelas.length], [["Escudo da Fé", "Imobilizar Pessoa"], 0]);
// Os bônus entram e saem com a magia
const espera = () => new Promise((ok) => setTimeout(ok, 30)), linhasDe = (x) => Object.values(x.fonte.rep_mods).filter((l) => l && String(l.xmod_origem).startsWith("magia:"));
a = novo(); await a.usarLinha("magias1", "fe"); await espera(); assert.deepEqual(linhasDe(a).map((l) => [l.xmod_tipo, Number(l.xmod_extra), l.xmod_fonte]), [["CA", 2, "Magia"]]);
await a.mudarMagiaAtiva(a.magiasAtivas[0].id, "mim", false); await espera(); assert.equal(linhasDe(a).length, 0, "lançada em outra pessoa");
await a.mudarMagiaAtiva(a.magiasAtivas[0].id, "mim", true); await espera(); assert.equal(linhasDe(a).length, 1);
await a.encerrarMagia(a.magiasAtivas[0].id); await espera(); assert.equal(linhasDe(a).length, 0);
// PV temporários entram ao lançar e somem quando a magia termina
a = novo(); a.fonte.rep_magias4 = { pd: magia("Poder Divino") }; a.montar(); resultado = 10; await a.usarLinha("magias4", "pd"); await espera();
assert.equal(Number(a.fonte.pv_temp), 5 + a.magiasAtivas[0].pvTemp); assert.ok(a.magiasAtivas[0].pvTemp > 0); await a.encerrarMagia(a.magiasAtivas[0].id); assert.equal(Number(a.fonte.pv_temp), 5);
resultado = 1;
// Encerrar e descansar
await a.usarLinha("magias1", "fe"); await a.encerrarMagia(a.magiasAtivas[0].id); assert.equal(nomes(a).length, 0);
await a.usarLinha("magias3", "voo"); await a.descansoLongo(); assert.equal(nomes(a).length, 0); assert.match(mensagens.at(-1), /magias que terminaram: Voo/);
// Artífice: duas infusões ao mesmo tempo, com a duração original
janelas.length = 0; a = novo("Artífice"); await a.usarLinha("magias1", "fe"); await a.usarLinha("magias2", "imob"); assert.deepEqual([a.magiasAtivas.map((m) => [m.conc, m.rodadas]), janelas.length], [[[false, 10], [false, 10]], 0]);
console.log("magias ativas na mesa: ok");
