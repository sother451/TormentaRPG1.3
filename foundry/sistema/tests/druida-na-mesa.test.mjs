/** Botões, formas, magias e companheiro do Druida (documents/actor.mjs) num Foundry simulado. */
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
const hab = (id, nome, usos, mais = {}) => ({ nome, macro: BASE, xtal_concedido: `druida:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const magia = (nome, cura, mais = {}) => ({ xmagias_nome: nome, xmagias_cura: cura, xmagias_dano: "1d8+1", xmagias_pm: 3, xmagias_procedencia: "Divina", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false, ...mais });
const USOS = { "Recomposição Rápida": 1, "Resiliência Feral": 3 };
const novo = (nivel, talentos = [], { formas = "Garras e Presas", vinculo = "Divindade", ...mais } = {}, id = "ator", nome = "Dara") => { const a = new TormentaActor({ sab_valor: 18, con_valor: 14, pv: 5, pv_temp: 0, divindade: "Natureza", rep_mods: {}, rep_class: { a: { xclass_nome: "Druida", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" } },
  rep_arma: { c: { xarma_nome: "Cimitarra", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}", xarma_critico: 18, xarma_multiplicador: 2, macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial } }, rep_pms: { p: { xpm_classe: "druida", xpm_atual: 50 } }, rep_magias1: { c: magia("Cura Teste", true), n: magia("Raio Teste", false) },
  rep_talento: { o: hab("forma-selvagem", `Forma Selvagem (${1 + [7, 11, 15, 19].filter((x) => nivel >= x).length} Formas)`, 5, { xtal_escolhas: formas }), emp: hab("empatia-selvagem", "Empatia Selvagem"), ...(nivel >= 5 ? { s: hab("sitio-sagrado", "Sítio Sagrado", 0, { xtal_escolhas: vinculo }), m: hab("magia-natural", "Magia Natural") } : {}), ...(nivel >= 20 ? { q: hab("convocar-espirito", "Convocar Espíritos", 1) } : {}),
    ...Object.fromEntries(talentos.map((t, i) => [`t${i}`, talento(t, USOS[t])])) }, ...mais }, id, nome); todos.set(id, a); return a; };
const mexer = (a, acao) => a.mexerReserva("o", acao), e = (a) => estadoDoDruida(a.fonte), usos = (a, id = "o") => a.fonte.rep_talento[id].usos_atual, pv = (a) => a.fonte.pv, num = (a, c) => a.system.ficha.numero(c);
const armas = (a) => Object.values(a.fonte.rep_arma).map((x) => x.xarma_nome), idDaArma = (a, nome) => Object.entries(a.fonte.rep_arma).find(([, x]) => x.xarma_nome === nome)[0];
const marcar = (...atores) => { game.user.targets = atores.map((x) => ({ actor: x })); }, tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Assumir: gasta um uso, põe as armas naturais e bloqueia a cimitarra; voltar não gasta
{ const d = novo(5, [], { formas: "" }); await mexer(d, "assumir"); assert.match(avisos.at(-1), /marque antes/); assert.equal(usos(d), 5);
  await mexer(d, "forma:garras-e-presas"); assert.equal(d.fonte.rep_talento.o.xtal_escolhas, "Garras e Presas"); await mexer(d, "forma:bote"); assert.equal(d.fonte.rep_talento.o.xtal_escolhas, "Garras e Presas", "só cabe uma no 5º");
  await mexer(d, "assumir"); assert.equal(usos(d), 4); assert.deepEqual(armas(d), ["Cimitarra", "Garras", "Mordida"]); assert.match(tudo(), /Forma Selvagem.*Garras e Presas.*4/s);
  resultado = 10; await d.usarLinha("arma", "c"); assert.match(avisos.at(-1), /absorvida/); assert.equal(mensagens.length, 0); await d.usarLinha("arma", idDaArma(d, "Mordida")); assert.match(tudo(), /Mordida/);
  await mexer(d, "assumir"); assert.match(avisos.at(-1), /já está com estas/); assert.equal(usos(d), 4);
  await mexer(d, "enganar"); assert.match(tudo(), /Enganação/); await d.usarLinha("talento", "emp"); assert.match(tudo(), /Diplomacia/);
  await d.usarLinha("talento", "o"); assert.equal(e(d).on, undefined); assert.equal(usos(d), 4); assert.deepEqual(armas(d), ["Cimitarra"]); await d.usarLinha("arma", "c"); assert.match(tudo(), /Cimitarra/); }
// Sem usos; escolha que falta; troca gasta outro uso
{ const d = novo(7, [], { formas: "Astúcia|Bote" }); await mexer(d, "assumir"); assert.match(avisos.at(-1), /Astúcia/); await d.mudarDruida("ast", "DES"); await d.mudarDruida("xyz", "DES"); assert.equal(e(d).xyz, undefined); await mexer(d, "assumir"); assert.equal(num(d, "des"), 14); assert.equal(usos(d), 4);
  await d.mudarDruida("ast", "SAB"); assert.equal(num(d, "des"), 14); await mexer(d, "assumir"); assert.deepEqual([num(d, "des"), num(d, "sab"), usos(d)], [10, 22, 3]); assert.equal(num(d, "sab_permanente"), 4); assert.match(tudo(), /Troca de forma/);
  await mexer(d, "normal"); d.fonte.rep_talento.o.usos_atual = 0; d.montar(); await mexer(d, "assumir"); assert.match(avisos.at(-1), /acabaram/); assert.equal(e(d).on, undefined); tudo(); }
// Elementalista não gasta
{ const d = novo(20, ["Elementalista"], { formas: "Forma Elemental" }); await d.mudarDruida("el", "ar"); d.fonte.rep_talento.o.usos_atual = 0; d.montar(); await mexer(d, "assumir"); assert.equal(e(d).on, true); assert.equal(usos(d), 0); assert.ok(armas(d).includes("Pancada")); tudo(); }
// Inconsciente: volta ao normal; os PV da Constituição saem
{ const d = novo(8, [], { formas: "Resiliência" }); await d.mudarDruida("res", "CON"); await mexer(d, "assumir"); const max = num(d, "pv_max"); await d.update({ "system.pv": max }); await d.toggleStatusEffect("inconsciente", { active: true }); await d.sincronizarBonusDeTalentos(); assert.equal(e(d).on, undefined); assert.equal(num(d, "pv_max"), max - 16); assert.equal(pv(d), max - 16); tudo(); }

// Magias na forma: só do 5º em diante
{ const d = novo(4); await mexer(d, "assumir"); await d.usarLinha("magias1", "n"); assert.match(avisos.at(-1), /5º nível/); assert.equal(d.fonte.rep_pms.p.xpm_atual, 50); await mexer(d, "normal"); await d.usarLinha("magias1", "n"); assert.equal(d.fonte.rep_pms.p.xpm_atual, 47); tudo(); }
// Crescimento Excessivo e Feérico
{ const d = novo(12, ["Crescimento Excessivo"], { formas: "Feérico" }); await mexer(d, "assumir"); tudo(); resultado = 9; await d.usarLinha("magias1", "c"); const t = tudo(); assert.match(t, /cura acelerada 1 por uma rodada/); assert.match(t, /Feérico/); assert.match(t, /<strong>[45]<\/strong>/); }

// Regeneração: 3 rodadas, não acumula, recomeça na troca
{ const d = novo(4, ["Regeneração Selvagem"]); await mexer(d, "assumir"); assert.equal(e(d).rg, 3); assert.equal(pv(d), 5); for (let i = 1; i <= 4; i++) { await d.comecarTurno(); assert.equal(pv(d), 5 + 3 * Math.min(i, 3)); } assert.equal(e(d).rg ?? 0, 0); tudo(); }
// Com Recomposição: as três de uma vez
{ const d = novo(12, ["Regeneração Selvagem", "Recomposição"]); await mexer(d, "assumir"); assert.equal(pv(d), 5 + 18); assert.equal(e(d).rg ?? 0, 0); assert.match(tudo(), /18 de cura/); await d.comecarTurno(); assert.equal(pv(d), 23); tudo(); }
// Resiliência Feral: +6 de CON por uma rodada, 3 por dia, liga a Regeneração, com ou sem a forma
{ const d = novo(8, ["Resiliência Feral", "Regeneração Selvagem"]), max = num(d, "pv_max"); await d.usarLinha("talento", "t0"); assert.deepEqual([num(d, "con"), num(d, "pv_max") - max, usos(d, "t0"), e(d).rg], [20, 24, 2, 3]); await mexer(d, "feral"); assert.match(avisos.at(-1), /já está valendo/); assert.equal(usos(d, "t0"), 2); await d.comecarTurno(); assert.equal(num(d, "con"), 14); assert.equal(pv(d), 8); assert.equal(e(d).rg, 2); tudo(); }
// Recomposição Rápida: só na forma, tira a condição
{ const d = novo(4, ["Recomposição Rápida"]); await d.toggleStatusEffect("atordoado", { active: true }); await mexer(d, "recompor"); assert.match(avisos.at(-1), /só em Forma/); await mexer(d, "assumir"); escolhido = "atordoado"; await mexer(d, "recompor"); assert.equal(usos(d, "t0"), 0); assert.equal(d.effects.length, 0); escolhido = ""; tudo(); }
// Líder da Matilha: precisa de alvo; vai ao aliado
{ const ana = novo(3, [], {}, "ana", "Ana"), d = novo(12, ["Líder da Matilha"]); marcar(); await mexer(d, "lider"); assert.match(avisos.at(-1), /marque no mapa/); marcar(ana); await mexer(d, "lider"); assert.deepEqual(d.magiasAtivas.map((a) => [a.nome, a.mim, a.alvos[0].nome]), [["Líder da Matilha", false, "Ana"]]); marcar(); tudo(); }
// Convocar Espíritos: cria a linha, sai uma vez por dia
{ const d = novo(20); await mexer(d, "espirito"); const id = e(d).esp; assert.equal(d.fonte.rep_magias9[id].xmagias_nome, "Convocar Espíritos"); Object.assign(d.fonte.rep_magias9[id], { ...magia("Espíritos", false), xmagias_pm: 15 }); d.montar(); tudo(); await d.usarLinha("talento", "q"); assert.equal(usos(d, "q"), 0); assert.equal(d.fonte.rep_pms.p.xpm_atual, 35); await d.usarLinha("magias9", id); assert.match(avisos.at(-1), /uso de hoje acabou/); assert.equal(d.fonte.rep_pms.p.xpm_atual, 35); tudo(); }
// Companheiro: ataca pela aba própria
{ const d = novo(20, ["Avatar dos Deuses", "Santuário Ancestral"], { vinculo: "Natureza", formas: "Garras e Presas" }); await mexer(d, "companheiro"); assert.equal(e(d).cmp, true); await mexer(d, "assumir"); tudo(); await d.mexerReserva("s", "comp-atacar"); assert.match(tudo(), /ataque natural.*19-20\/x3/s); await d.mexerReserva("s", "comp-atacar:garras"); assert.match(tudo(), /Garras/); }
console.log("druida-na-mesa ok");
