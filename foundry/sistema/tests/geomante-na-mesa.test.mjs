/** Botões, magias e turnos do Geomante (documents/actor.mjs) num Foundry simulado. */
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
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = /\dd\d|\{/.test(this.formula) ? resultado : Function("floor", `return ${this.formula}`)(Math.floor); const dados = [...this.formula.matchAll(/(\d+)d(\d+)/g)]; this.dice = dados.map(([, q, f]) => ({ faces: +f, total: resultado * q, results: Array.from({ length: +q }, () => ({ result: resultado, active: true })) })); return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { estadoDoGeomante } = await import("../module/roll20/geomante.mjs");
const { fichaDoCompanheiro } = await import("../module/roll20/companheiro.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}";
const hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `geomante-naturalista:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const magia = (nome, mais = {}) => ({ xmagias_nome: nome, xmagias_cura: false, xmagias_dano: "3d6", xmagias_pm: 1, xmagias_procedencia: "Arcana", xmagias_descritor: "Tempo", xmagias_resistencia: "Nenhum", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false, ...mais });
const novo = (nivel, talentos = {}, mais = {}) => { const a = new TormentaActor({ int_valor: 18, con_valor: 14, pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Geomante (Naturalista)", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, rep_arma: {}, rep_pms: { p: { ...Object.fromEntries(Object.entries(FICHA.repetiveis.pms.salvos).map(([k, x]) => [k, x.inicial])), xpm_classe: "geomante-naturalista", xpm_tradicao: "Arcana", xpm_atual: 30, xpm_temp: 40 } }, rep_magias1: { n: magia("Raio Teste") },
  rep_talento: { o: hab("servo-elemental", "Servo Elemental"), s: hab("surto-natureza", "Surto da Natureza"), f: hab("forma-pura", "Forma Pura"), ...(nivel >= 20 ? { x: hab("10-esfera", "A 10ª Esfera", 1) } : {}), ...Object.fromEntries(Object.entries(talentos).map(([t, u], i) => [`t${i}`, talento(t, u)])) }, ...mais }); todos.set("ator", a); return a; };
const num = (a, c) => a.system.ficha.numero(c);
const mexer = (a, acao) => a.mexerReserva("o", /^comp-/.test(acao) ? acao : `servo:${acao}`), e = (a) => estadoDoGeomante(a.fonte), pm = (a) => a.fonte.rep_pms.p.xpm_atual, usos = (a, id) => a.fonte.rep_talento[id].usos_atual, max = (a) => a.system.ficha.numero("pv_max"), pvDe = async (a, v) => a.update({ "system.pv": v });
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

const lancar = async (n, marcados = {}, linha = "n", secao = "magias1") => { const api = foundry.applications.api.DialogV2, antes = api.prompt; api.prompt = async (o) => o.ok.callback(null, { form: { elements: Object.fromEntries(Object.entries(marcados).map(([k, v]) => [`aj-${k}`, { value: String(v), checked: Boolean(v) }])) } }); await n.usarLinha(secao, linha); api.prompt = antes; };
const com = (n, mais) => { Object.assign(n.fonte.rep_magias1.n, { xmagias_aprimora: true, ...mais }); n.montar(); return n; };

const servo = (n) => fichaDoCompanheiro(n.fonte, "o", { int: num(n, "int_mod"), cd: num(n, "magia_cd") });
const PESSOAL = { xmagias_nome: "Escudo Arcano", xmagias_dano: "", xmagias_detalhes: "Alcance: Pessoal · Alvo/Área: Você · Duração: 1 minuto" }, TOQUE = { xmagias_nome: "Toque Teste", xmagias_descritor: "Frio", xmagias_detalhes: "Alcance: Toque · Alvo/Área: 1 criatura · Duração: Instantânea" };

// Magia pessoal no Servo: o bônus vai para ele, não para você; em mim, o contrário
{ const n = com(novo(8, { "Duro como Pedra": 0 }), PESSOAL); await n.sincronizarBonusDeTalentos(); await n.mudarCompanheiro("forma", "durao", "o"); const ca = num(n, "CA"), dele = servo(n).ca.total; await lancar(n, { servo: 1 }); await n.sincronizarBonusDeTalentos(); assert.deepEqual([n.magiasAtivas[0].servo, n.magiasAtivas[0].mim], [true, false]); assert.deepEqual([num(n, "CA"), servo(n).ca.total, servo(n).rd], [ca, dele + 4, 8]);
  await lancar(n); await n.sincronizarBonusDeTalentos(); assert.equal(n.magiasAtivas.length, 2, "nos dois ao mesmo tempo"); assert.deepEqual([num(n, "CA"), servo(n).ca.total], [ca + 4, dele + 4]); for (let i = 0; i < 10; i++) await n.comecarTurno(); assert.equal(servo(n).rd, 5, "a magia acabou, o bônus sai"); tudo(); }
// Magia de toque pelo ataque do Servo: sem outra jogada de ataque
{ const n = com(novo(8, { "Partir Montanhas": 0 }), TOQUE); await n.mudarCompanheiro("forma", "lutador", "o"); await lancar(n, { "pelo-servo": 1 }); assert.match(tudo(), /Partir Montanhas/); assert.ok(!formulas.some((f) => /1d20/.test(f)), formulas.join("|")); formulas.length = 0; }
// Ataques, tiro, resistências; Forma Pura de Luz ou Trevas: o primeiro ataque da rodada é um botão
{ const n = novo(20, { "Forma Pura Ascendida": 0 }); await n.mudarCompanheiro("amb", "tundra", "o"); await n.mudarCompanheiro("forma", "atirador", "o"); await mexer(n, "comp-atacar"); assert.match(tudo(), /pancada.*de frio.*20\/x2/s); await mexer(n, "comp-tiro"); assert.match(tudo(), /tiro \(até 30m\)/); await mexer(n, "comp-teste:vontade"); assert.match(tudo(), /Vontade/);
  escolhido = "trevas"; await n.usarLinha("talento", "f"); assert.deepEqual([pm(n), e(n).el, e(n).pr], [25, "trevas", 10]); assert.match(tudo(), /Trevas, por 1 minuto.*5 PM, restam 25/s); await mexer(n, "pura"); assert.match(avisos.at(-1), /já está ativa/); await mexer(n, "comp-atacar:primeiro"); assert.match(tudo(), /Fome de Vida/); await mexer(n, "comp-atacar"); assert.doesNotMatch(tudo(), /Fome de Vida/); await mexer(n, "comp-tiro:primeiro"); assert.match(tudo(), /tiro.*Fome de Vida/s);
  await n.encerrarCombate(); assert.equal(e(n).el, undefined); assert.match(tudo(), /Terminou: Forma Pura/); escolhido = "luz"; await mexer(n, "pura"); await mexer(n, "comp-atacar:primeiro"); assert.match(tudo(), /Cura \(Carrasco da Morte\)/); }
// Forma Pura pelo botão do elemento, sem depender do ambiente; sem PM não
{ const n = novo(15); await mexer(n, "pura:fogo"); assert.deepEqual([e(n).el, pm(n)], ["fogo", 25]); await n.encerrarCombate(); await n.update({ "system.rep_pms.p.xpm_atual": 4 }); await mexer(n, "pura:ar"); assert.match(avisos.at(-1), /custa 5 PM e só há 4/); assert.equal(e(n).el, undefined); tudo(); }
// Domínio dos Elementos: troca o ambiente e volta ao de antes; Surto dura a rodada
{ const n = novo(20, { "Domínio dos Elementos": 0, "Fúria das Estações": 0 }); await n.mudarCompanheiro("amb", "floresta", "o"); escolhido = "aquatico"; await n.usarLinha("talento", "t0"); assert.deepEqual([e(n).amb, e(n).ant, e(n).dr, pm(n)], ["aquatico", "floresta", 10, 25]); await n.usarLinha("talento", "s"); assert.match(tudo(), /ação de movimento/); assert.equal(servo(n).ataquesPorTurno, 5); await n.comecarTurno(); assert.equal(servo(n).ataquesPorTurno, 4); for (let i = 0; i < 9; i++) await n.comecarTurno(); assert.deepEqual([e(n).amb, e(n).dr], ["floresta", undefined]); assert.match(tudo(), /Terminou: Domínio dos Elementos/); }
// Cuidado da Natureza, desfazer e invocar
{ const n = novo(5, { "Cuidado da Natureza": 1 }); await n.usarLinha("talento", "t0"); assert.deepEqual([e(n).fora, usos(n, "t0")], [true, 0]); await mexer(n, "comp-atacar"); assert.match(avisos.at(-1), /está desfeito/); await mexer(n, "surto"); assert.equal(e(n).sur, undefined); await mexer(n, "fora"); assert.equal(e(n).fora, undefined); tudo(); }
// Generosidade Arcana: diz quanto o dano diminui
{ const n = novo(4, { "Generosidade Arcana": 0 }); await n.usarLinha("talento", "t0"); assert.match(tudo(), /diminui 5, antes de dividir por 2/); assert.equal(pm(n), 29); }
// 10ª Esfera: o Gêmeo põe a pancada em Ataques e tira no fim; Forma Monstruosa sopra uma vez por dia
{ const n = novo(20), pronta = (id) => { Object.assign(n.fonte.rep_magias9[id], { macro_texto: FICHA.repetiveis.magias9.salvos.macro_texto.inicial, xmagias_aprimora: true, xmagias_dano: "0" }); n.montar(); }; escolhido = "gemeo"; await n.usarLinha("talento", "x"); const id = e(n).esf; pronta(id); await lancar(n, {}, id, "magias9"); await n.sincronizarBonusDeTalentos(); assert.deepEqual([pm(n), usos(n, "x"), n.magiasAtivas[0].rodadas], [20, 0, 3]); assert.ok(Object.values(n.fonte.rep_arma).some((a) => /Pancada/.test(a.xarma_nome)));
  for (let i = 0; i < 3; i++) await n.comecarTurno(); await n.sincronizarBonusDeTalentos(); assert.equal(Object.values(n.fonte.rep_arma).filter((a) => /Pancada/.test(a.xarma_nome)).length, 0); tudo(); delete n.fonte.rep_magias9[id]; n.fonte.rep_talento.x.usos_atual = 1; n.montar(); escolhido = "monstruosa"; await mexer(n, "esfera"); const m = e(n).esf; pronta(m); await lancar(n, { servo: 1 }, m, "magias9"); assert.equal(n.magiasAtivas[0].servo, true);
  await mexer(n, "sopro"); assert.match(avisos.at(-1), /escolha a energia/); await n.mudarMagiaAtiva(n.magiasAtivas[0].id, "escolha", "fogo"); tudo(); await mexer(n, "sopro"); assert.match(tudo(), /de fogo.*CD 23 reduz/s); assert.ok(formulas.includes("20d6")); await mexer(n, "sopro"); assert.match(avisos.at(-1), /já foi usado/); }
console.log("geomante-na-mesa: ok");
