/** Botões, formas e talentos do Metamorfo (documents/actor.mjs) num Foundry simulado. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", digitado = "";
class AtorSimulado {
  constructor(system, id = "ator", nome = "Dara") { this.id = id; this.uuid = `Actor.${id}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.effects = []; this.fonte = system; this.montar(); }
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
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { escolha: { value: escolhido }, dano: { value: digitado }, texto: { value: digitado } } } }) } } } },
  ui: { notifications: { warn: (t) => { avisos.push(t); return null; }, error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map(), user: { targets: [] }, combats: [], users: { activeGM: { isSelf: true } }, actors: { get: (id) => todos.get(id), find: (f) => [...todos.values()].find(f) } },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = /\dd\d|\{/.test(this.formula) ? resultado : Function("floor", `return ${this.formula}`)(Math.floor); this.dice = /d20/.test(this.formula) ? [{ total: resultado, results: [{ result: resultado }] }] : []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { estadoDoDruida } = await import("../module/roll20/druida.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{name=@{nome}}}";
const hab = (id, nome, usos, mais = {}) => ({ nome, macro: BASE, xtal_concedido: `metamorfo:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const USOS = { "Recomposição Rápida": 1, "Resiliência Feral": 3 }, magia = { xmagias_nome: "Raio Teste", xmagias_dano: "1d8", xmagias_pm: 1, xmagias_procedencia: "Divina", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false };
const novo = (nivel, talentos = [], { formas = "Garras e Presas", ...mais } = {}) => { const a = new TormentaActor({ for_valor: 16, sab_valor: 18, con_valor: 14, pv: 5, pv_temp: 0, divindade: "Natureza", rep_mods: {}, rep_class: { a: { xclass_nome: "Metamorfo", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "5" } }, rep_arma: {}, rep_pms: { p: { xpm_classe: "druida", xpm_atual: 5 } }, rep_magias1: {},
  rep_talento: { o: hab("forma-selvagem", `Forma Selvagem (${Math.min(10, Math.ceil(nivel / 2))} Formas)`, 5, { xtal_escolhas: formas }), m: hab("mente-selvagem", "Mente Selvagem"), ...(nivel >= 4 ? { f: hab("furia-primal", "Fúria Primal") } : {}), ...(nivel >= 12 ? { i: hab("instinto-carnivoro", "Instinto Carnívoro") } : {}),
    ...Object.fromEntries(talentos.map((t, i) => [`t${i}`, { nome: t, macro: BASE, ...(USOS[t] ? { xtal_reserva: String(USOS[t]), usos_atual: USOS[t] } : {}) }])) }, ...mais }); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("o", acao), e = (a) => estadoDoDruida(a.fonte), usos = (a, id = "o") => a.fonte.rep_talento[id].usos_atual, pv = (a) => a.fonte.pv, num = (a, c) => a.system.ficha.numero(c);
const armas = (a) => Object.values(a.fonte.rep_arma).map((x) => x.xarma_nome).sort(), ataque = (a, nome) => a.usarLinha("arma", Object.entries(a.fonte.rep_arma).find(([, x]) => x.xarma_nome === nome)[0]);
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Marcar com pré-requisito, assumir, trocar, voltar
{ const d = novo(3, [], { formas: "" }); await mexer(d, "assumir"); assert.match(avisos.at(-1), /marque antes/); await mexer(d, "forma:regeneracao"); assert.match(avisos.at(-1), /só junto com Armadura Natural/);
  await mexer(d, "forma:armadura-natural"); await mexer(d, "forma:regeneracao"); assert.equal(d.fonte.rep_talento.o.xtal_escolhas, "Armadura Natural|Regeneração"); const ca = num(d, "ca"); await mexer(d, "assumir"); assert.equal(usos(d), 4); assert.equal(num(d, "ca") - ca, 3); assert.match(tudo(), /Forma Selvagem.*Regeneração/s);
  await d.comecarTurno(); assert.equal(pv(d), 9, "cura acelerada 4"); await mexer(d, "assumir"); assert.match(avisos.at(-1), /já está com estas/); await mexer(d, "forma:armadura-natural"); assert.equal(d.fonte.rep_talento.o.xtal_escolhas, ""); await d.usarLinha("talento", "o"); assert.equal(e(d).on, true, "com as formas desmarcadas, não troca"); await mexer(d, "normal"); assert.equal(e(d).on, undefined); assert.equal(num(d, "ca"), ca); assert.equal(usos(d), 4); tudo(); }
// Ataque natural, Dilacerar, e a magia só avisa
{ const d = novo(11, [], { formas: "Garras e Presas|Bote|Dilacerar|Guerreiro", rep_magias1: { r: magia } }); await mexer(d, "assumir"); tudo(); resultado = 10; await ataque(d, "Garras"); assert.match(tudo(), /Fúria Primal/); formulas.length = 0; await mexer(d, "dilacerar"); assert.match(tudo(), /Dilacerar/); assert.ok(formulas.some((f) => /2d8/.test(f)), formulas.join());
  avisos.length = 0; await d.usarLinha("magias1", "r"); assert.match(avisos.join(), /não conjura magias/); assert.match(tudo(), /Raio Teste/, "avisa e lança"); }
{ const d = novo(11, [], { formas: "Bote|Dilacerar" }); await mexer(d, "assumir"); await mexer(d, "dilacerar"); assert.match(avisos.at(-1), /Garras e Presas/); tudo(); }
// Constrição, Pisotear e Investida Aérea
{ const d = novo(11, [], { formas: "Agarrar Instantâneo|Constrição|Pisotear|Voar|Investida Aérea" }); await mexer(d, "assumir"); tudo(); formulas.length = 0; await mexer(d, "constricao"); await mexer(d, "pisotear"); assert.match(tudo(), /Constrição.*Pisotear/s); assert.ok(formulas.some((f) => /1d8.*5/.test(f)) && formulas.some((f) => /4d6.*5.*3/.test(f)), formulas.join()); await mexer(d, "aerea"); assert.equal(e(d).av, true); await d.comecarTurno(); assert.equal(e(d).av, undefined); tudo(); }
// Selvageria do Lobo: esta rodada e a próxima; Resiliência Feral também liga
{ const d = novo(12, ["Selvageria do Lobo", "Resiliência Feral"]); await mexer(d, "assumir"); assert.equal(e(d).lo, 2); await d.comecarTurno(); assert.equal(e(d).lo, 1); await d.comecarTurno(); assert.equal(e(d).lo, undefined); await mexer(d, "feral"); assert.equal(e(d).lo, 2); assert.equal(num(d, "con"), 20); assert.equal(usos(d, "t1"), 2); tudo(); }
// Instinto Carnívoro: uma por outra, de graça, uma vez por rodada
{ const d = novo(12, ["Selvageria do Lobo"], { formas: "Garras e Presas|Bote|Dilacerar" }); await mexer(d, "carnivoro"); assert.match(avisos.at(-1), /só em Forma/); await mexer(d, "assumir"); await d.comecarTurno(); await mexer(d, "carnivoro"); assert.match(avisos.at(-1), /desmarque uma/);
  await mexer(d, "forma:bote"); await mexer(d, "forma:guerreiro"); await d.usarLinha("talento", "i"); assert.deepEqual([...e(d).f].sort(), ["garras-e-presas", "guerreiro"], "Dilacerar cai junto com o Bote"); assert.equal(usos(d), 4); assert.equal(e(d).lo, 2); assert.match(tudo(), /Entra.*Guerreiro/s);
  await mexer(d, "forma:guerreiro"); await mexer(d, "forma:voar"); await mexer(d, "carnivoro"); assert.match(avisos.at(-1), /uma vez por rodada/); await d.comecarTurno(); await mexer(d, "carnivoro"); assert.ok(e(d).f.includes("voar")); tudo(); }
// Acerto crítico: 3 rodadas de cura, renova; devolve um uso sem passar do máximo; soma com Regeneração
{ const d = novo(12, ["Regeneração Frenética", "Garra Atroz"], { formas: "Armadura Natural|Regeneração" }); await mexer(d, "critico"); assert.equal(usos(d), 5, "já no máximo"); await mexer(d, "assumir"); assert.equal(usos(d), 4); await mexer(d, "critico"); assert.equal(usos(d), 5); assert.equal(e(d).fr, 3); assert.match(tudo(), /recupera 1 uso \(5 de 5\)/);
  await d.comecarTurno(); assert.equal(pv(d), 5 + 14); await d.usarLinha("talento", "t0"); assert.equal(e(d).fr, 3); for (let i = 0; i < 3; i++) await d.comecarTurno(); assert.equal(e(d).fr, undefined); assert.equal(pv(d), 19 + 42); tudo(); }
// Selvageria do Touro e do Tigre
{ const d = novo(12, ["Selvageria do Touro", "Selvageria do Tigre"]); await mexer(d, "touro"); assert.match(tudo(), /9 de dano.*6 de dano/s); await mexer(d, "tigre"); assert.equal(e(d).ti, true); await mexer(d, "tigre"); assert.equal(e(d).ti, undefined); }
// Forma Fluida: liga e desliga; as permanentes ficam mesmo inconsciente
{ const d = novo(20, ["Forma Fluida"]); d.fonte.rep_talento.t0.xtal_escolhas = "Armadura Natural|Astúcia"; d.montar(); const des = num(d, "des"); await d.mudarDruida("past", "DES"); assert.equal(num(d, "des"), des + 6); await mexer(d, "fluida:-1"); assert.equal(e(d).ff, -1); await mexer(d, "fluida:1"); assert.equal(e(d).ff, 1); await mexer(d, "fluida:1"); assert.equal(e(d).ff, undefined);
  await mexer(d, "assumir"); await d.toggleStatusEffect("inconsciente", { active: true }); await d.sincronizarBonusDeTalentos(); assert.equal(e(d).on, undefined); assert.equal(num(d, "des"), des + 6); assert.deepEqual(armas(d), []); tudo(); }
// Instintos Afiados pelos menus: passa do limite, falta o elemento, vale ao assumir
{ const d = novo(20, ["Instintos Afiados"]); await d.mudarDruida("ia:afiado", "4"); await d.mudarDruida("ia:elemental", "2"); await mexer(d, "assumir"); assert.match(avisos.at(-1), /capacidade/); await d.mudarDruida("ia:afiado", "0"); await mexer(d, "assumir"); assert.match(avisos.at(-1), /elemento/); await d.mudarDruida("ie:elemento", "frio"); assert.equal(await d.mudarDruida("ia:nada", "3"), null); await mexer(d, "assumir"); assert.deepEqual(e(d).v.ia, { elemental: 2 }); tudo(); resultado = 10; await ataque(d, "Mordida"); assert.match(tudo(), /Mordida/); await d.mudarDruida("ia:elemental", "3"); await mexer(d, "assumir"); assert.equal(usos(d), 3); assert.match(tudo(), /Troca de forma/); }
// Elementalista não gasta
{ const d = novo(20, ["Elementalista"], { formas: "Forma Elemental" }); await d.mudarDruida("el", "terra"); d.fonte.rep_talento.o.usos_atual = 0; d.montar(); await mexer(d, "assumir"); assert.equal(e(d).on, true); assert.equal(usos(d), 0); await ataque(d, "Pancada"); assert.match(tudo(), /Terra/); }
console.log("metamorfo-na-mesa ok");
