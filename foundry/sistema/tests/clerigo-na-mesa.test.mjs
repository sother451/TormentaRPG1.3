/** Botões e magias do Clérigo (documents/actor.mjs) num Foundry simulado. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", digitado = "";
class AtorSimulado {
  constructor(system, id = "ator", nome = "Aldo") { this.id = id; this.uuid = `Actor.${id}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.effects = []; this.fonte = system; this.montar(); }
  async toggleStatusEffect(id, { active }) { this.effects = active ? [...this.effects, { statuses: [id] }] : this.effects.filter((x) => !x.statuses.includes(id)); }
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u) {
    for (const [c, v] of Object.entries(u)) { if (c.startsWith("flags.")) { this.flags = { tormenta13: { ...this.flags.tormenta13, [c.split(".").at(-1)]: v } }; continue; } const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; o[f] = v; }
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
const { estadoDoClerigo } = await import("../module/roll20/clerigo.mjs");

const BASE = "&{template:default} {{name=@{nome}}}";
const hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `clerigo:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome) => ({ nome, macro: BASE });
const magia = (nome, escola, cura, mais = {}) => ({ xmagias_nome: nome, xmagias_descritor: escola, xmagias_cura: cura, xmagias_dano: "1d8+1", xmagias_pm: 3, xmagias_procedencia: "Divina", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, ...mais });
const novo = (nivel, talentos = [], mais = {}, id = "ator", nome = "Lena") => { const a = new TormentaActor({ sab_valor: 18, car_valor: 14, pv: 5, pv_temp: 0, divindade: "Vida", rep_mods: {}, rep_class: { a: { xclass_nome: "Clérigo", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, rep_arma: {},
  rep_pms: { p: { xpm_classe: "clerigo", xpm_atual: 50 } }, rep_magias1: { c: magia("Cura Teste", "Cura", true), n: magia("Dor Teste", "Necromancia", false) },
  rep_talento: { o: hab("canalizar-energia", "Canalizar Energia", 8), ...(nivel >= 5 ? { d: hab("divina-comedia", "Divina Comédia") } : {}), ...(nivel >= 10 ? { f: hab("fe-move-montanha", "A Fé move Montanhas", 3), a: hab("apostolizacao", "Apostolização", 3) } : {}), ...(nivel >= 20 ? { u: hab("ultima-ceia", "A última ceia", 1) } : {}),
    ...Object.fromEntries(talentos.map((t, i) => [`t${i}`, talento(t)])) }, ...mais }, id, nome); todos.set(id, a); return a; };
const mexer = (a, acao) => a.mexerReserva("o", acao), e = (a) => estadoDoClerigo(a.fonte), usos = (a, id = "o") => a.fonte.rep_talento[id].usos_atual, pv = (a) => a.fonte.pv;
const marcar = (...atores) => { game.user.targets = atores.map((x) => ({ actor: x })); }, ultima = () => mensagens.at(-1), tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Canalizar: uma rolagem para cura e dano, com a CD; não mexe nos PV de ninguém
const ana = novo(8, [], {}, "ana", "Ana"), lena = novo(8, ["De Corpo e Alma", "Mover-se com Fé"]);
resultado = 7; marcar(ana); await mexer(lena, "canalizar");
assert.deepEqual([pv(lena), pv(ana), usos(lena), e(lena).can], [5, 5, 7, true]); assert.ok(formulas.includes("4d6")); assert.equal(mensagens.length, 1);
let texto = tudo(); assert.match(texto, /Cura\/Dano.*>7</); assert.match(texto, /Vontade.*>18</); assert.match(texto, /até 3m/);
// Campo Curar: soma até o máximo. Barra do token: o dano gasta antes os PV temporários
{ const c = novo(8), max = c.system.ficha.numero("pv_max"); await c.curar("4"); assert.equal(pv(c), 9); await c.curar("999"); assert.equal(pv(c), max); await c.curar("3"); assert.match(avisos.at(-1), /no máximo/); await c.curar(""); assert.match(avisos.at(-1), /escreva/); assert.equal(pv(c), max);
  await c.update({ "system.pv_temp": 6 }); await c.modifyTokenAttribute("recursos.pv", -4, true, true); assert.deepEqual([pv(c), c.fonte.pv_temp], [max, 2]); await c.modifyTokenAttribute("recursos.pv", -5, true, true); assert.deepEqual([pv(c), c.fonte.pv_temp], [max - 3, 0]);
  await c.modifyTokenAttribute("recursos.pv", 50, true, true); assert.equal(pv(c), max); await c.modifyTokenAttribute("recursos.pv", 8, false, true); assert.equal(pv(c), 8); }
// De Corpo e Alma: metade dos dados, outro uso, uma vez por rodada
formulas.length = 0; marcar(); await mexer(lena, "de-novo"); assert.ok(formulas.includes("2d6")); assert.equal(usos(lena), 6);
await mexer(lena, "de-novo"); assert.equal(usos(lena), 6); assert.match(avisos.at(-1), /já foi usado/);
await lena.comecarTurno(); assert.deepEqual(e(lena), {}); await mexer(lena, "de-novo"); assert.match(avisos.at(-1), /antes o Canalizar/);
lena.fonte.rep_talento.o.usos_atual = 0; lena.montar(); await mexer(lena, "canalizar"); assert.match(avisos.at(-1), /acabaram/);
// Sem reino escolhido, avisa e não gasta
{ const s = novo(8, [], { divindade: "" }); await mexer(s, "canalizar"); assert.match(avisos.at(-1), /reino/); assert.equal(usos(s), 8); tudo(); }
// Banhado na Glória: não gasta, nem com os usos zerados, também pela aba Habilidades
{ const b = novo(20, ["Banhado na Glória"]); b.fonte.rep_talento.o.usos_atual = 0; b.montar(); formulas.length = 0; await b.usarLinha("talento", "o"); assert.ok(formulas.includes("10d12")); assert.equal(usos(b), 0); tudo(); }

// Divina Comédia, Graças de Dante e Os Infernos de Dante
{ const c = novo(20, ["Graças de Dante", "Os Infernos de Dante"]);
  await mexer(c, "nd:gra"); assert.match(avisos.at(-1), /ND/); await c.mudarClerigo("nd", "3"); await mexer(c, "nd:gra"); assert.equal(e(c).gra, 3);
  formulas.length = 0; await mexer(c, "comedia:exorcismo"); texto = tudo(); assert.match(texto, /Exorcismo Final/); assert.match(texto, />27</, "10 + 10 + 4 + 3"); assert.match(texto, /Os Infernos de Dante/); assert.ok(formulas.includes("10d6")); assert.equal(usos(c), 7, "o Canalizar gerado não gasta"); assert.equal(e(c).gra, undefined); assert.equal(e(c).can, undefined);
  await mexer(c, "comedia:exorcismo:livre"); assert.match(tudo(), /qualquer nível/); await mexer(c, "comedia:exorcismo:livre"); assert.match(avisos.at(-1), /sem limite/); assert.equal(usos(c), 6);
  await mexer(c, "comedia:baixa"); assert.equal(usos(c), 6, "Vida não tem Baixa do Soldado");
  const n = novo(9, [], { divindade: "Magia" }); escolhido = "baixa"; await n.usarLinha("talento", "d"); assert.match(tudo(), /Servos.*18/s); }
// Os outros botões
{ const o = novo(20, ["Palavras da Vida", "Contra o mesmo Inimigo", "Expulsar/Fascinar Mortos-Vivos", "Luz da Alvorada/Ocaso", "A Luz Alcança a Todos"]);
  await mexer(o, "vida"); await mexer(o, "vida"); assert.match(avisos.at(-1), /neste combate/); await o.encerrarCombate(); assert.equal(e(o).vid, undefined);
  await o.usarLinha("talento", "f"); assert.equal(usos(o, "f"), 2); await mexer(o, "apostolizar"); assert.equal(e(o).apo, 10); assert.equal(usos(o, "a"), 2); tudo();
  await mexer(o, "canalizar"); assert.match(tudo(), /só em quem ele estiver tocando/); for (let i = 0; i < 10; i++) await o.comecarTurno(); assert.equal(e(o).apo, undefined); assert.match(tudo(), /Apostolização/);
  await mexer(o, "expulsar"); assert.match(tudo(), /apavorado/); await mexer(o, "luz-da-arma"); assert.match(tudo(), /1 hora/); assert.equal(usos(o), 5);
  await mexer(o, "inimigo"); assert.match(avisos.at(-1), /marque no mapa/); marcar(ana); await mexer(o, "inimigo"); assert.deepEqual(o.magiasAtivas.map((a) => [a.nome, a.mim, a.alvos[0].nome]), [["Contra o mesmo Inimigo", false, "Ana"]]); marcar(); tudo(); }

// Magias: sem o símbolo, Religião; Roda do Destino depois da necromancia
escolhido = ""; const semJanela = { xmagias_aprimora: false };
{ const r = novo(8, ["Roda do Destino"], { rep_magias1: { c: magia("Cura Teste", "Cura", true, semJanela), n: magia("Dor Teste", "Necromancia", false, semJanela) } }), pm = () => r.fonte.rep_pms.p.xpm_atual;
  await r.usarLinha("magias1", "n"); assert.equal(pm(), 47); assert.equal(e(r).ult, "necro"); await r.usarLinha("magias1", "c"); assert.equal(pm(), 45, "1 PM a menos"); assert.doesNotMatch(tudo(), /Religião/);
  await r.comecarTurno(); await mexer(r, "simbolo"); assert.equal(e(r).sem, true); resultado = 1; await r.usarLinha("magias1", "c"); assert.equal(pm(), 42, "falhou, mas gasta"); assert.match(tudo(), /contra CD 16: a magia falha/); resultado = 20; await r.usarLinha("magias1", "c"); assert.match(tudo(), /a magia funciona/); }
// Luz e Trevas: a primeira da rodada
{ const l = novo(20, ["Luz e Trevas"], { rep_magias1: { c: magia("Cura Teste", "Cura", true, semJanela) } }); await mexer(l, "dia:corrupcao"); resultado = 11; await l.usarLinha("magias1", "c"); texto = tudo(); assert.match(texto, /Corrupção/); assert.match(texto, /<strong>5<\/strong>|\b5\b/); assert.match(texto, /Fortitude/);
  await l.usarLinha("magias1", "c"); assert.doesNotMatch(tudo(), /Corrupção/); }
// Piedade dos Anjos: PV temporários por 1 minuto, no lugar da cura
{ const p = novo(12, ["Piedade dos Anjos"], { rep_magias1: { c: magia("Cura Teste", "Cura", true) } }); const antiga = foundry.applications.api.DialogV2.prompt;
  foundry.applications.api.DialogV2.prompt = async (o) => o.ok.callback(null, { form: { elements: { "aj-piedade": { value: "2" } } } }); resultado = 10;
  await p.usarLinha("magias1", "c"); assert.equal(p.fonte.pv_temp, 5); assert.equal(e(p).pie, true); assert.equal(pv(p), 5); assert.match(tudo(), /5 PV temporários/); for (let i = 0; i < 10; i++) await p.comecarTurno(); assert.equal(p.fonte.pv_temp, 0); foundry.applications.api.DialogV2.prompt = antiga; tudo(); }
// A última ceia: cria a linha na aba Magias, lança uma vez por dia
{ const u = novo(20); await mexer(u, "ceia"); const id = e(u).ceia; assert.equal(u.fonte.rep_magias9[id].xmagias_nome, "A última ceia"); assert.match(tudo(), /aprovação do mestre/);
  Object.assign(u.fonte.rep_magias9[id], magia("Juízo", "Evocação", false, { ...semJanela, xmagias_pm: 15 })); u.montar(); await mexer(u, "ceia"); assert.equal(u.fonte.rep_pms.p.xpm_atual, 35); assert.equal(usos(u, "u"), 0); await u.usarLinha("magias9", id); assert.match(avisos.at(-1), /uso de hoje acabou/); assert.equal(u.fonte.rep_pms.p.xpm_atual, 35); }
console.log("clerigo-na-mesa ok");
