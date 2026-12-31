/** Botões, magias e turnos do Numeromante (documents/actor.mjs) num Foundry simulado. */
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
const { estadoDoNumeromante } = await import("../module/roll20/numeromante.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}";
const hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `numeromante:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const magia = (nome, mais = {}) => ({ xmagias_nome: nome, xmagias_cura: false, xmagias_dano: "3d6", xmagias_pm: 1, xmagias_procedencia: "Arcana", xmagias_descritor: "Tempo", xmagias_resistencia: "Nenhum", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false, ...mais });
const novo = (nivel, talentos = {}, mais = {}) => { const a = new TormentaActor({ int_valor: 18, con_valor: 14, pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Numeromante", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, rep_arma: {}, rep_pms: { p: { ...Object.fromEntries(Object.entries(FICHA.repetiveis.pms.salvos).map(([k, x]) => [k, x.inicial])), xpm_classe: "numeromante", xpm_tradicao: "Arcana", xpm_atual: 30, xpm_temp: 40 } }, rep_magias1: { n: magia("Raio Teste") },
  rep_talento: { o: hab("item-poder", "Item de Poder", 1), c: hab("dado-numeromantico", "Dado Numeromântico", 2), g: hab("germinar-magia", "Germinar Magia"), ...(nivel >= 20 ? { x: hab("10-esfera", "A 10ª Esfera", 1) } : {}), ...Object.fromEntries(Object.entries(talentos).map(([t, u], i) => [`t${i}`, talento(t, u)])) }, ...mais }); todos.set("ator", a); return a; };
const num = (a, c) => a.system.ficha.numero(c);
const mexer = (a, acao) => a.mexerReserva("o", acao), e = (a) => estadoDoNumeromante(a.fonte), pm = (a) => a.fonte.rep_pms.p.xpm_atual, usos = (a, id) => a.fonte.rep_talento[id].usos_atual, max = (a) => a.system.ficha.numero("pv_max"), pvDe = async (a, v) => a.update({ "system.pv": v });
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

const lancar = async (n, marcados = {}, linha = "n", secao = "magias1") => { const api = foundry.applications.api.DialogV2, antes = api.prompt; api.prompt = async (o) => o.ok.callback(null, { form: { elements: Object.fromEntries(Object.entries(marcados).map(([k, v]) => [`aj-${k}`, { value: String(v), checked: Boolean(v) }])) } }); await n.usarLinha(secao, linha); api.prompt = antes; };
const com = (n, mais) => { Object.assign(n.fonte.rep_magias1.n, { xmagias_aprimora: true, ...mais }); n.montar(); return n; };

// Aplicar Constante, Truque das Equações e Ângulo Crescente leem os dados do dano
{ const n = com(novo(12, { "Aplicar Constante": 0, "Truque das Equações": 0, "Ângulo Crescente": 2 })); await n.sincronizarBonusDeTalentos(); const ca = num(n, "CA"); resultado = 6; await n.usarLinha("talento", "t2"); assert.equal(usos(n, "t2"), 1); await mexer(n, "angulo"); assert.match(avisos.at(-1), /já está ativado/); await lancar(n);
  await n.sincronizarBonusDeTalentos(); assert.equal(e(n).ca, 3); assert.equal(num(n, "CA"), ca + 3); assert.equal(e(n).ang, undefined); assert.equal(n.magiasAtivas.find((a) => a.nome === "Ângulo Crescente").pv, 6); assert.equal(pm(n), 29); assert.match(tudo(), /3 dados no máximo, CA \+3.*6 PV temporários/s);
  resultado = 2; await lancar(n); assert.equal(e(n).ca, 3); assert.equal(pm(n), 29, "gastou 1 e recuperou 1"); assert.match(tudo(), /Recupera 1 PM: 28 → 29/); await n.comecarTurno(); assert.equal(e(n).ca, undefined); await n.comecarTurno(); await n.comecarTurno(); assert.equal(n.magiasAtivas.length, 0); tudo(); }
// Dado Numeromântico + Dados do Destino
{ const n = com(novo(8, { "Dados do Destino": 0 })); resultado = 4; await lancar(n, { dado: 1 }); assert.equal(e(n).des, 4); assert.equal(usos(n, "c"), 1); assert.match(tudo(), /\+4 nas resistências/); await n.encerrarCombate(); assert.equal(e(n).des, undefined); tudo(); }
// Germinar: duas rolagens na mesma mensagem, e o Truque soma as duas
{ const n = com(novo(12, { "Truque das Equações": 0 })); resultado = 1; formulas.length = 0; await lancar(n, { germinar: 1 }); assert.equal(formulas.filter((f) => /3d6/.test(f)).length, 2); assert.equal(pm(n), 27, "gastou 4 e recuperou 1 só"); assert.match(tudo(), /os dados somaram 6, na média \(21\)/); }
// Geometria: a magia ativa entra dividida, com a duração menor; divisão que zera a duração não entra na lista
{ const n = com(novo(12, { "Geometria da Magia": 0 }), { xmagias_nome: "Escudo Arcano", xmagias_dano: "", xmagias_detalhes: "Alcance: Pessoal · Alvo/Área: Você · Duração: 1 minuto" }); await n.sincronizarBonusDeTalentos(); const ca = num(n, "CA"); await lancar(n, { geometria: 2 }); await n.sincronizarBonusDeTalentos(); assert.deepEqual([n.magiasAtivas[0].div, n.magiasAtivas[0].rodadas], [2, 5]); assert.equal(num(n, "CA"), ca + 2); assert.match(tudo(), /dividida em 2\. duração: 5 rodadas/);
  com(n, { xmagias_nome: "Velocidade", xmagias_detalhes: "Alcance: 9 metros · Alvo/Área: 1 criatura · Duração: 3 rodadas" }); await n.encerrarCombate(); const antes = n.magiasAtivas.length; await lancar(n, { geometria: 4 }); assert.equal(n.magiasAtivas.length, antes); tudo(); }
// Força em Números: Sono rola os níveis; as magias vêm do compêndio
{ const n = com(novo(8, { "Força em Números": 0 }), { xmagias_nome: "Sono", xmagias_dano: "", xmagias_detalhes: "Alcance: 30 metros · Alvo/Área: Explosão com 3 metros de raio · Duração: 1 hora" }); resultado = 3; formulas.length = 0; await lancar(n); assert.ok(formulas.some((f) => /floor\(\(2d4\)\*1\.5\)/.test(f)), formulas.join("|")); assert.match(tudo(), /Níveis afetados/); }
// Item de Poder e 10ª Esfera
{ const n = novo(20); resultado = 3; await mexer(n, "item"); await n.usarLinha("magias1", "n"); assert.match(tudo(), /Sem o Item de Poder.*a magia falha/s); await mexer(n, "item"); escolhido = "dividir"; n.fonte.rep_pms.p.xpm_atual = 30; n.montar(); await n.usarLinha("talento", "x"); const [id, m] = Object.entries(n.fonte.rep_magias9)[0]; assert.equal(m.xmagias_nome, "Dividir para Conquistar"); Object.assign(m, { macro_texto: FICHA.repetiveis.magias9.salvos.macro_texto.inicial, xmagias_aprimora: false, xmagias_dano: "0" }); n.montar();
  await mexer(n, "esfera"); assert.deepEqual([pm(n), usos(n, "x"), e(n).esf], [20, 0, id]); formulas.length = 0; com(n, { xmagias_aprimora: false }); await n.usarLinha("magias1", "n"); assert.equal(formulas.filter((f) => /3d6/.test(f)).length, 4); await n.comecarTurno(); formulas.length = 0; await n.usarLinha("magias1", "n"); assert.equal(formulas.filter((f) => /3d6/.test(f)).length, 1); tudo(); }
console.log("numeromante-na-mesa: ok");
