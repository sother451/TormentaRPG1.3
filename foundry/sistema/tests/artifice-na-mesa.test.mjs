/** Botões, magias e turnos do Artífice (documents/actor.mjs) num Foundry simulado. */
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
  ui: { notifications: { warn: (t) => { avisos.push(t); return null; }, info: () => null, error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map(), user: { targets: [] }, combats: [], users: { activeGM: { isSelf: true } }, actors: { get: (id) => todos.get(id), find: (f) => [...todos.values()].find(f) } },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = /\dd\d|\{/.test(this.formula) ? resultado : Function("floor", `return ${this.formula}`)(Math.floor); const dados = [...this.formula.matchAll(/(\d+)d(\d+)/g)]; this.dice = dados.map(([, q, f]) => ({ faces: +f, total: resultado * q, results: Array.from({ length: +q }, () => ({ result: resultado, active: true })) })); return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { estadoDoArtifice } = await import("../module/roll20/artifice.mjs");
const { estadoDoAutomato } = await import("../module/roll20/automato.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}", hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `artifice:${id}`, ...(usos === undefined ? {} : { xtal_reserva: String(usos), usos_atual: usos }) });
const novo = (nivel, { talentos = [], estado = {}, automato = {}, usos = 1, ...mais } = {}) => { const a = new TormentaActor({ int_valor: 20, con_valor: 14, for_valor: 12, des_valor: 14, pv: 20, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Artífice", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "3" } }, rep_pms: { p: { xpm_classe: "artifice", xpm_atual: 10 } },
  rep_arma: { w: { ...PADRAO_DA_ARMA(), ordem: 1, xarma_nome: "Martelo", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}" }, d: { ...PADRAO_DA_ARMA(), ordem: 2, xarma_nome: "Besta", xarma_tipo: "@{ataque_dis}", xarma_dano: "1d8", xarma_habilidade: "0" } },
  rep_talento: { g: { ...hab("chave-sonica", "Chave Sônica"), xtal_estado: JSON.stringify(estado) }, a: { ...hab("companheiro-automato", "Companheiro Autômato"), xtal_estado: JSON.stringify(automato) }, i: hab("improviso-magico", "Improviso Mágico", 7), k: hab("controlar-construto", "Controlar Construtos", 1), h: hab("homunculo", "Homúnculo"),
    ...Object.fromEntries(talentos.map((t, n) => [`t${n}`, { nome: t, macro: BASE, ...(t === "Frasco Escarlate" ? { xtal_reserva: "1", usos_atual: usos } : {}) }])) }, ...mais }); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("g", acao), comp = (a, acao) => a.mexerReserva("a", acao), est = (a) => estadoDoArtifice(a.fonte), au = (a) => estadoDoAutomato(a.fonte);
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };
const rolou = (re) => assert.ok(formulas.some((f) => re.test(f)), `${re} em ${formulas.join(" | ")}`);

// Autômato: ataque, instalar, usar e usos do dia
{ const a = novo(9); await comp(a, "comp-atacar"); rolou(/1d20 \+ 12/); rolou(/1d6 \+ 7/); assert.match(tudo(), /pancada/);
  await comp(a, "comp-mod:raio"); assert.equal(au(a).mod.raio, 1); formulas.length = 0; await comp(a, "comp-usar:raio"); rolou(/4d6 \+ 9/); assert.equal(au(a).u.raio, 1); assert.match(tudo(), /restam 10/); await comp(a, "comp-mod:raio"); assert.deepEqual(au(a).mod, {});
  await a.mudarCompanheiro("mod:blindagem", "4", "a"); assert.equal(au(a).mod.blindagem, 4); await comp(a, "comp-usar:pulso"); assert.equal(tudo(), "", "sem instalar, nada"); await comp(novo(3), "comp-mod:canhao"); assert.match(avisos.at(-1), /núcleo de nível 9/); }
for (const id of ["canhao", "eletrificar", "pulso", "punho", "deteccao", "garra", "veiculo"]) { const a = novo(9, { automato: { mod: { [id]: 1 } } }); await comp(a, `comp-usar:${id}`); assert.equal(au(a).u[id], 1); assert.match(tudo(), /Usos hoje/); }
{ const a = novo(9, { automato: { mod: { varinhas: 1 }, u: { varinhas: 8 } } }); digitado = "4"; await comp(a, "comp-usar:varinhas"); assert.match(avisos.at(-1), /só há 3 usos/); digitado = "3"; await comp(a, "comp-usar:varinhas"); assert.equal(au(a).u.varinhas, 11); await comp(a, "comp-usar:varinhas"); assert.match(avisos.at(-1), /acabaram/); tudo(); }
// Modo Armadura: 10 rodadas, a pancada com os números dele, o resto dele não age; sair é de graça
{ const a = novo(9, { automato: { mod: { armadura: 1, blindagem: 3 } } }), ca = a.system.ficha.numero("ca"); await comp(a, "comp-usar:armadura"); await a.sincronizarBonusDeTalentos(); assert.equal(a.system.ficha.numero("ca"), ca + 5); assert.equal(Object.keys(a.fonte.rep_arma).length, 2); for (const bate of [() => comp(a, "comp-atacar"), () => mexer(a, "pancada")]) { formulas.length = 0; await bate(); rolou(/1d20 \+ 12/); rolou(/1d6 \+ 7/); } await comp(a, "comp-tiro"); assert.match(avisos.at(-1), /ele não age/);
  for (let i = 0; i < 10; i++) await a.comecarTurno(); await a.sincronizarBonusDeTalentos(); assert.equal(au(a).modo, undefined); assert.equal(a.system.ficha.numero("ca"), ca); assert.match(tudo(), /Terminou: Modo Armadura/);
  await comp(a, "comp-usar:armadura"); await comp(a, "comp-usar:armadura"); assert.equal(au(a).u.armadura, 2); assert.equal(au(a).modo, undefined); tudo(); }
// Ocupam o lugar da peça: com ela em uso, não liga; equipar outra encerra o modo
{ const mod = { armadura: 1, escudo: 1 }, cota = { armadura: "Cota de Malha", armadura_ca: 5, armadura_max_des: 2, armadura_type: "Média", armadura_equipado: true }, a = novo(9, { automato: { mod }, ...cota });
  await comp(a, "comp-usar:armadura"); assert.match(avisos.at(-1), /já usa Cota de Malha/); assert.equal(au(a).modo, undefined); assert.equal(au(a).u, undefined);
  await comp(a, "comp-usar:escudo"); assert.equal(au(a).modo, "escudo"); await a.sincronizarBonusDeTalentos(); assert.equal(au(a).modo, "escudo"); await a.update({ "system.escudo": "Broquel", "system.escudo_ca": 1, "system.escudo_equip": true }); await a.sincronizarBonusDeTalentos(); assert.equal(au(a).modo, undefined);
  await a.update({ "system.armadura_equipado": false, "system.escudo_equip": false }); await comp(a, "comp-usar:armadura"); assert.equal(au(a).modo, "armadura"); tudo(); }
// Caiu: o modo e o Sentinela acabam; com Ele Vive!, só quando os dois caem
{ const x = { mod: { escudo: 1 }, modo: "escudo", sen: 2 }, a = novo(20, { automato: x }); await a.mudarCompanheiro("pv", "0", "a"); assert.deepEqual(au(a), { mod: { escudo: 1 }, pv: 0 });
  const b = novo(20, { automato: x, talentos: ["Ele vive!"] }); await b.mudarCompanheiro("pv", "0", "a"); assert.equal(au(b).modo, "escudo"); await b.mudarCompanheiro("pv2", "0", "a"); assert.equal(au(b).modo, undefined); }
// Destruído: atordoado, e sai sozinho
{ const a = novo(9, { automato: { pv: 0 } }); await comp(a, "comp-atacar"); assert.match(avisos.at(-1), /0 PV/); resultado = 2; await comp(a, "comp-atordoar"); assert.ok(a.condicoesAtivas().has("atordoado")); await a.comecarTurno(); assert.ok(a.condicoesAtivas().has("atordoado")); await a.comecarTurno(); assert.ok(!a.condicoesAtivas().has("atordoado")); await comp(a, "comp-voltar"); assert.equal(au(a).pv, undefined); tudo(); }
{ const a = novo(16, { talentos: ["Sentinela Blindado"] }); await comp(a, "comp-usar:sentinela"); assert.equal(au(a).sen, 3); await comp(a, "comp-usar:sentinela"); assert.equal(au(a).sen, undefined); tudo(); }
// Quadro
{ const a = novo(12, { talentos: ["A Fraqueza do Aço"] }); for (const n of [3, 6, 0]) { await mexer(a, "aco"); assert.equal(Number(est(a).aco ?? 0), n); } await mexer(a, "homunculo"); assert.equal(est(a).sem, true); }
{ const a = novo(12, { talentos: ["Afie antes de Usar"] }); escolhido = "2"; await mexer(a, "afie"); assert.deepEqual([est(a).afi, est(a).afa, a.fonte.rep_pms.p.xpm_atual], [2, "w", 8]); formulas.length = 0; await a.usarLinha("arma", "w"); assert.ok(formulas.some((f) => /1d6/.test(f) && /\+\s*2/.test(f))); assert.match(tudo(), /Afie/); await mexer(a, "fim:afi"); assert.deepEqual(est(a), {});
  const b = novo(12, { talentos: ["Afie antes de Usar"], int_valor: 16 }); await b.usarLinha("talento", "t0"); assert.match(avisos.at(-1), /INT − 3/); assert.equal(b.fonte.rep_pms.p.xpm_atual, 10); }
{ const a = novo(16, { talentos: ["Oficina de Campo"] }); escolhido = "d"; await mexer(a, "oficina"); assert.equal(est(a).ofi, "d"); assert.match(tudo(), /ataque com Besta/); await a.descansoLongo(); assert.equal(est(a).ofi, undefined); tudo(); }
{ const a = novo(17); await a.usarLinha("talento", "i"); assert.equal(a.fonte.rep_talento.i.usos_atual, 6); assert.match(tudo(), /Improviso/); await mexer(a, "dias"); assert.match(tudo(), /Dias/); await a.mudarArtifice("cp", "900"); assert.equal(est(a).cp, "900"); assert.equal(a.mudarArtifice("sem", "1"), null); }
// Frasco e Dominação Total, com as magias do compêndio
{ const magias = ler("data/magias.json"); game.packs.set("tormenta13.magias", { getDocuments: async () => magias });
  const cura = (x) => novo(4, { talentos: ["Frasco Escarlate"], ...x }), a = cura(); await mexer(a, "frasco"); assert.match(avisos.at(-1), /escolha a magia/); assert.equal(a.fonte.rep_talento.t0.usos_atual, 1);
  await a.mudarArtifice("fra", "Curar Ferimentos Moderados|2|Divina"); formulas.length = 0; await a.usarLinha("talento", "t0"); assert.equal(a.fonte.rep_talento.t0.usos_atual, 0, avisos.at(-1)); assert.equal(a.fonte.rep_pms.p.xpm_atual, 10); const t = tudo(); assert.match(t, /Frasco Escarlate/); assert.match(t, /Cura/); rolou(/2d8/); await mexer(a, "frasco"); assert.match(avisos.at(-1), /acabaram/);
  // Nenhuma cura do Frasco mostra CD (só o quadro da mensagem; o texto da magia fica como é)
  const { curasAte } = await import("../module/roll20/forja.mjs");
  for (const m of curasAte(8)) { const x = novo(16, { talentos: ["Frasco Escarlate"] }); await x.mudarArtifice("fra", m.id); await mexer(x, "frasco"); assert.equal(x.fonte.rep_talento.t0.usos_atual, 0, m.nome); assert.doesNotMatch(mensagens.join("").split("t13-texto-magia")[0], /<th>CD/, m.nome); mensagens.length = 0; }
  const c = novo(18); await mexer(c, "construtos"); assert.equal(c.fonte.rep_talento.k.usos_atual, 0); assert.match(tudo(), /Dominação Total/); }
// Agite Antes de Usar: a besta não soma atributo no dano
{ const a = novo(8, { talentos: ["Agite antes de usar"] }); const dano = async () => { formulas.length = 0; await a.usarLinha("arma", "d"); tudo(); return formulas.find((f) => /1d8/.test(f)); }, sem = await dano(); a.fonte.rep_arma.d.xarma_int = true; a.montar(); assert.equal(await dano(), sem); rolou(/1d20/); }
console.log("artifice-na-mesa ok");
