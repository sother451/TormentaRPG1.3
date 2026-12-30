/** Botões, foice, lacaio, magias e turnos do Necromante (documents/actor.mjs) num Foundry simulado. */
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
const { estadoDoNecromante } = await import("../module/roll20/necromante.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{name=@{nome}}}", MACRO = FICHA.repetiveis.arma.salvos.macro_texto.inicial;
const hab = (id, nome, usos, mais = {}) => ({ nome, macro: BASE, xtal_concedido: `necromante:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const magia = (nome, mais = {}) => ({ xmagias_nome: nome, xmagias_cura: false, xmagias_dano: "3d6", xmagias_pm: 3, xmagias_procedencia: "Arcana", xmagias_descritor: "Necromancia", xmagias_resistencia: "Nenhum", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false, ...mais });
const novo = (nivel, talentos = [], { caminho = "Guerreiro", ...mais } = {}) => { const a = new TormentaActor({ int_valor: 18, con_valor: 14, pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Necromante", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, rep_arma: {}, rep_pms: { p: { xpm_classe: "necromante", xpm_tradicao: "Arcana", xpm_atual: 30 } }, rep_magias1: { n: magia("Raio Teste") },
  rep_talento: { o: hab("item-poder", "Item de Poder", 1), r: hab("ritual-tumulo", "Ritual dos Túmulos", 0, { xtal_escolhas: caminho }), ...(nivel >= 10 ? { c: hab("colheita-sombria", "Colheita Sombria") } : {}), ...(nivel >= 15 ? { p: hab("purgatorio", "Purgatório", 1) } : {}), ...(nivel >= 20 ? { x: hab("10-esfera", "A 10º Esfera", 1) } : {}),
    ...Object.fromEntries(talentos.map((t, i) => [`t${i}`, talento(t, t === "Duro de Matar" ? 2 : 0)])) }, ...mais }); todos.set("ator", a); return a; };
const mexer = (a, acao, id = "o") => a.mexerReserva(id, acao), e = (a) => estadoDoNecromante(a.fonte), pm = (a) => a.fonte.rep_pms.p.xpm_atual, num = (a, c) => a.system.ficha.numero(c), foice = (a) => Object.entries(a.fonte.rep_arma).find(([, x]) => x.xarma_origem === "tumulo:foice")[0];
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Foice: entra sozinha; o golpe preenche o Valor; cura uma vez; corrigir o valor libera
{ const n = novo(10); await n.sincronizarBonusDeTalentos(); assert.equal(Object.keys(n.fonte.rep_arma).length, 1); n.fonte.rep_arma[foice(n)].macro_texto ||= MACRO; n.montar(); resultado = 9; await n.usarLinha("arma", foice(n)); assert.match(tudo(), /Foice Negra/); assert.ok(e(n).val > 0); assert.equal(e(n).us, undefined);
  await n.mudarNecromante("val", "7"); await mexer(n, "foice"); assert.equal(n.fonte.pv, 12); await mexer(n, "foice"); assert.match(avisos.at(-1), /já foi usado/); assert.equal(n.fonte.pv, 12);
  await mexer(n, "colheita"); assert.equal(n.fonte.pv_temp, 7); await mexer(n, "colheita"); assert.equal(n.fonte.pv_temp, 7); await n.mudarNecromante("val", "999"); await mexer(n, "colheita"); assert.equal(n.fonte.pv_temp, Math.floor(num(n, "pv_max") / 2)); assert.match(tudo(), /limite é metade/);
  await n.mudarNecromante("xyz", "9"); assert.equal(e(n).xyz, undefined); await mexer(n, "purgatorio"); await n.mudarNecromante("val", "0"); await mexer(n, "foice"); assert.match(avisos.at(-1), /campo Valor/); tudo(); }
// Magia de dano: Valor sem a cura da foice; sem o item, teste e PM gasto
{ const n = novo(12, ["Peste Sanguínea"]); await n.sincronizarBonusDeTalentos(); resultado = 11; await n.usarLinha("magias1", "n"); assert.match(tudo(), /Raio Teste.*Peste Sanguínea.*Fortitude CD 20/s); assert.equal(pm(n), 27); assert.ok(e(n).val > 0); assert.deepEqual(e(n).us, ["foice"]);
  await mexer(n, "item"); await n.usarLinha("magias1", "n"); assert.match(tudo(), /Sem o Item de Poder.*contra CD 16/s); assert.equal(pm(n), 24); await mexer(n, "item"); await n.usarLinha("magias1", "n"); assert.doesNotMatch(tudo(), /Sem o Item/); }
// Purgatório e Duro de Matar
{ const n = novo(16, ["Duro de Matar"]); await n.mudarNecromante("val", "20"); await n.usarLinha("talento", "p"); assert.equal(n.fonte.pv, 25); assert.equal(n.fonte.rep_talento.p.usos_atual, 0); await n.mudarNecromante("val", "20"); await mexer(n, "purgatorio"); assert.equal(n.fonte.pv, 25);
  await n.usarLinha("talento", "t0"); assert.equal(n.fonte.rep_talento.t0.usos_atual, 1); assert.match(tudo(), /Purgatório.*Duro de Matar.*resta 1/s); }
// Ossos e Lâmina: 1 PM cada; sem PM não liga
{ const n = novo(10, ["Armadura de Ossos", "Lâmina Profana"]); await n.sincronizarBonusDeTalentos(); const ca = num(n, "CA"); await n.usarLinha("talento", "t0"); await n.sincronizarBonusDeTalentos(); assert.equal(num(n, "CA"), ca + 7); assert.equal(pm(n), 29); await mexer(n, "fim-ossos"); await n.sincronizarBonusDeTalentos(); assert.equal(num(n, "CA"), ca);
  await n.usarLinha("talento", "t1"); assert.equal(pm(n), 28); assert.equal(e(n).lar, 10); assert.match(tudo(), /Lâmina Profana.*Foice Negra.*restam 28/s); await n.comecarTurno(); assert.equal(e(n).lar, 9); await n.encerrarCombate(); assert.equal(e(n).lar, undefined); assert.match(tudo(), /Terminou: Lâmina Profana/);
  n.fonte.rep_pms.p.xpm_atual = 0; n.montar(); await mexer(n, "ossos"); assert.match(avisos.at(-1), /custa 1 PM/); assert.equal(e(n).oss, undefined); }
// Peste: 10 rolagens no total, só no começo dos turnos, soma em PV temporários
{ const n = novo(12, ["Peste Sanguínea"]); await mexer(n, "peste"); assert.match(avisos.at(-1), /quantas criaturas/); await n.mudarNecromante("pes", "2"); resultado = 5; formulas.length = 0; await mexer(n, "peste"); assert.deepEqual([n.fonte.pv_temp, formulas.length, e(n).per], [0, 0, 10], "o clique não rola"); await n.comecarTurno(); assert.equal(n.fonte.pv_temp, 10); assert.deepEqual(formulas, ["1d6 + 4", "1d6 + 4"]);
  for (let i = 0; i < 12; i++) await n.comecarTurno(); assert.equal(formulas.length, 20); assert.equal(e(n).per, undefined); assert.match(tudo(), /Terminou: Peste Sanguínea/); }
// Lich
{ const n = novo(20, ["Ritual do Lich"]); await mexer(n, "toque"); await mexer(n, "aura"); assert.match(tudo(), /Toque paralisante.*Aura de medo/s); }
// 10ª Esfera: escolhe, gasta 10 PM, uma vez por dia
{ const n = novo(20); escolhido = "contagio"; await n.usarLinha("talento", "x"); const [id, m] = Object.entries(n.fonte.rep_magias9)[0]; assert.equal(m.xmagias_nome, "Contágio Torpe"); assert.equal(e(n).esf, id); Object.assign(m, { macro_texto: FICHA.repetiveis.magias9.salvos.macro_texto.inicial, xmagias_aprimora: false, xmagias_dano: "0" }); n.montar(); tudo();
  await mexer(n, "esfera"); assert.equal(pm(n), 20); assert.equal(n.fonte.rep_talento.x.usos_atual, 0); assert.match(tudo(), /Contágio Torpe/); await mexer(n, "esfera"); assert.equal(pm(n), 20); assert.match(avisos.at(-1), /uso de hoje/); }
// Lacaio: ataca, com arma também, e o dano serve à Colheita; caído não ataca
{ const n = novo(10, [], { caminho: "Comandante" }); await n.sincronizarBonusDeTalentos(); assert.equal(Object.keys(n.fonte.rep_arma).length, 0); resultado = 14; await mexer(n, "comp-atacar", "r"); assert.match(tudo(), /Lacaio morto-vivo: arma natural/); assert.equal(e(n).val, 14); await mexer(n, "colheita"); assert.equal(n.fonte.pv_temp, 14);
  await n.mudarCompanheiro("arma", "Machado", "r"); await n.mudarCompanheiro("dado", "1d12", "r"); await n.mudarCompanheiro("cri", "20/x3", "r"); await mexer(n, "comp-arma", "r"); assert.match(tudo(), /Machado.*20\/x3/s); await mexer(n, "comp-teste:vontade", "r"); assert.match(tudo(), /Vontade/);
  await n.mudarCompanheiro("pv", "0", "r"); await mexer(n, "comp-atacar", "r"); assert.match(avisos.at(-1), /0 PV/); }
// Horda Cinzenta: as três do compêndio, uma vez só; sem o talento, saem
{ const doc = (name, ciclo) => ({ name, type: "magia", system: { ciclo, custoPM: ciclo, procedencia: "Arcana", descricao: "", escola: "Necromancia", tempo: "Ação padrão", alcance: "9 metros" } });
  game.packs.set("tormenta13.magias", { getDocuments: async () => [doc("Criar Mortos-Vivos Menor", 4), doc("Criar Esqueletos Arcanos", 5), doc("Servos de Tenebra", 5)] });
  const n = novo(10, ["Horda Cinzenta"]); await n.sincronizarBonusDeTalentos(); await n.sincronizarBonusDeTalentos(); const tem = () => [4, 5].flatMap((c) => Object.values(n.fonte[`rep_magias${c}`] ?? {})); assert.equal(tem().length, 3); assert.ok(tem().every((m) => m.xmagias_fora && m.xmagias_info));
  delete n.fonte.rep_talento.t0; n.montar(); await n.sincronizarBonusDeTalentos(); assert.equal(tem().length, 0); }
console.log("necromante-na-mesa: ok");
