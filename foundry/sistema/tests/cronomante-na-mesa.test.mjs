/** Botões, magias e turnos do Cronomante (documents/actor.mjs) num Foundry simulado. */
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
const { estadoDoCronomante } = await import("../module/roll20/cronomante.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}";
const hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `cronomante:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const magia = (nome, mais = {}) => ({ xmagias_nome: nome, xmagias_cura: false, xmagias_dano: "3d6", xmagias_pm: 1, xmagias_procedencia: "Arcana", xmagias_descritor: "Tempo", xmagias_resistencia: "Nenhum", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false, ...mais });
const novo = (nivel, talentos = {}, mais = {}) => { const a = new TormentaActor({ int_valor: 18, con_valor: 14, pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Cronomante", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, rep_arma: {}, rep_pms: { p: { ...Object.fromEntries(Object.entries(FICHA.repetiveis.pms.salvos).map(([k, x]) => [k, x.inicial])), xpm_classe: "cronomante", xpm_tradicao: "Arcana", xpm_atual: 30, xpm_temp: 40 } }, rep_magias1: { n: magia("Raio Teste") },
  rep_talento: { o: hab("item-poder", "Item de Poder", 1), c: hab("piscadela", "Piscadela"), ...(nivel >= 15 ? { p: hab("exilio-cosmico", "Exílio Cósmico", 1) } : {}), ...(nivel >= 20 ? { x: hab("10-esfera", "A 10ª Esfera", 1) } : {}), ...Object.fromEntries(Object.entries(talentos).map(([t, u], i) => [`t${i}`, talento(t, u)])) }, ...mais }); todos.set("ator", a); return a; };
const num = (a, c) => a.system.ficha.numero(c);
const mexer = (a, acao) => a.mexerReserva("o", acao), e = (a) => estadoDoCronomante(a.fonte), pm = (a) => a.fonte.rep_pms.p.xpm_atual, usos = (a, id) => a.fonte.rep_talento[id].usos_atual, max = (a) => a.system.ficha.numero("pv_max"), pvDe = async (a, v) => a.update({ "system.pv": v });
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Piscadela: 1 PM e a Iniciativa, pelo quadro ou pela linha
{ const n = novo(5); resultado = 14; await mexer(n, "piscadela"); assert.equal(pm(n), 29); assert.match(tudo(), /Piscadela.*Iniciativa.*14.*o ataque erra/s); await n.usarLinha("talento", "c"); assert.equal(pm(n), 28); tudo(); }
// Sem o item: teste no chat e PM gasto
{ const n = novo(5); resultado = 3; await mexer(n, "item"); await n.usarLinha("magias1", "n"); assert.match(tudo(), /Sem o Item de Poder.*contra CD 16.*a magia falha/s); assert.equal(pm(n), 29); await mexer(n, "item"); await n.usarLinha("magias1", "n"); assert.doesNotMatch(tudo(), /Sem o Item/); }
// Inversão: PV do começo do turno voltam no 12º; antes, só a posição; nunca baixa os PV
{ const n = novo(12, { "Inversão": 2 }); await pvDe(n, 30); await n.comecarTurno(); assert.equal(e(n).ini, 30); await pvDe(n, 12); await n.usarLinha("talento", "t0"); assert.equal(n.fonte.pv, 30); assert.equal(usos(n, "t0"), 1); assert.match(tudo(), /12 → 30.*resta 1/s);
  await pvDe(n, 40); await mexer(n, "inversao"); assert.equal(n.fonte.pv, 40); await mexer(n, "inversao"); assert.match(avisos.at(-1), /acabaram/); await n.encerrarCombate(); assert.equal(e(n).ini, undefined); tudo();
  const b = novo(8, { "Inversão": 2 }); await pvDe(b, 30); await b.comecarTurno(); await pvDe(b, 12); await mexer(b, "inversao"); assert.equal(b.fonte.pv, 12); assert.doesNotMatch(tudo(), /PV/); }
// Mais uma Vez: entra no próximo turno e sai no seguinte, sem levar outros PV temporários
{ const n = novo(9, { "Mais uma Vez": 2 }); await mexer(n, "mais-uma-vez"); assert.equal(n.fonte.pv_temp, 0); await mexer(n, "mais-uma-vez"); assert.match(avisos.at(-1), /já está ativado/); assert.equal(usos(n, "t0"), 1);
  await n.comecarTurno(); const total = () => n.magiasAtivas.filter((a) => a.nome === "Mais uma Vez").length; assert.equal(total(), 1); assert.match(tudo(), /13 PV temporários/); await n.comecarTurno(); assert.equal(total(), 0); tudo(); }
// Paradoxos: repete a última magia, sem PM; antes de lançar, avisa e não gasta
{ const n = novo(12, { "Paradoxos": 3 }); await mexer(n, "paradoxos"); assert.match(avisos.at(-1), /lance antes/); assert.equal(usos(n, "t0"), 3); await n.usarLinha("magias1", "n"); const gasto = pm(n); tudo(); resultado = 17; await n.usarLinha("talento", "t0"); assert.equal(pm(n), gasto); assert.equal(usos(n, "t0"), 2); assert.match(tudo(), /Raio Teste.*17.*Paradoxos.*Restam 2/s); }
// Exílio: PV cheios, sem PM nem usos; Renascimento: tudo, menos as semanais
{ const n = novo(20, { "Paradoxos": 3, "Renascimento Regenerativo": 1 }); await n.update({ "system.rep_talento.t0.usos_atual": 0, "system.rep_pms.p.xpm_atual": 2 }); await n.usarLinha("talento", "p"); assert.deepEqual([n.fonte.pv, pm(n), usos(n, "t0"), usos(n, "p")], [max(n), 2, 0, 0]); assert.match(tudo(), /uma vez por semana/); await mexer(n, "exilio"); assert.match(avisos.at(-1), /acabaram/);
  await pvDe(n, 1); await n.usarLinha("talento", "t1"); assert.equal(n.fonte.pv, max(n)); assert.equal(pm(n), n.system.ficha.numero("xpm_total", n.system.ficha.linha("pms", "p"))); assert.ok(pm(n) >= 40); assert.deepEqual([usos(n, "t0"), usos(n, "p"), usos(n, "t1")], [3, 0, 0]); assert.match(tudo(), /uma vez por semana/); await n.descansoLongo(); assert.deepEqual([usos(n, "p"), usos(n, "t1")], [1, 1]); tudo(); }
// 10ª Esfera: escolhe, gasta 10 PM, uma vez por dia
{ const n = novo(20); escolhido = "transe"; await n.usarLinha("talento", "x"); const [id, m] = Object.entries(n.fonte.rep_magias9)[0]; assert.equal(m.xmagias_nome, "Transe Temporal"); assert.equal(e(n).esf, id); Object.assign(m, { macro_texto: FICHA.repetiveis.magias9.salvos.macro_texto.inicial, xmagias_aprimora: false, xmagias_dano: "0" }); n.montar(); tudo();
  await mexer(n, "esfera"); assert.equal(pm(n), 20); assert.equal(usos(n, "x"), 0); await mexer(n, "esfera"); assert.equal(pm(n), 20); tudo(); }
// Controle de Grupo e Colapso Temporal: do compêndio, uma vez só; sem o talento, saem
{ const doc = (name, ciclo, duracao) => ({ name, type: "magia", system: { ciclo, custoPM: ciclo, procedencia: "Arcana", descricao: "", escola: "Tempo", tempo: "Ação padrão", alcance: "9 metros", duracao } });
  game.packs.set("tormenta13.magias", { getDocuments: async () => [doc("Lentidão", 3, "1 rodada"), doc("Velocidade", 3, "1 rodada"), doc("Parar o Tempo", 9, "1d4+1 rodadas")] });
  const n = novo(20, { "Controle de Grupo": 0, "Colapso Temporal": 0 }); await n.sincronizarBonusDeTalentos(); await n.sincronizarBonusDeTalentos(); const tem = () => [3, 9].flatMap((c) => Object.values(n.fonte[`rep_magias${c}`] ?? {})); assert.deepEqual(tem().map((m) => m.xmagias_nome).sort(), ["Lentidão", "Parar o Tempo", "Velocidade"]); assert.ok(tem().every((m) => m.xmagias_fora && m.xmagias_info)); assert.match(tem().find((m) => m.xmagias_nome === "Parar o Tempo").xmagias_detalhes, /5 rodadas/);
  delete n.fonte.rep_talento.t0; delete n.fonte.rep_talento.t1; n.montar(); await n.sincronizarBonusDeTalentos(); assert.equal(tem().length, 0); }
// Regra de Três: truque e magia comum contam; a terceira sai com o desconto; Paradoxos não conta; o turno novo recomeça
{ const n = novo(12, { "Regra de Três": 0, "Paradoxos": 3 }, { rep_magias0: { t: magia("Truque", { xmagias_pm: 0, macro_texto: FICHA.repetiveis.magias0.salvos.macro_texto.inicial }) } }); n.fonte.rep_magias1.n.xmagias_pm = 5; n.montar();
  await n.usarLinha("magias0", "t"); assert.equal(e(n).mag, 1); await n.usarLinha("magias1", "n"); assert.deepEqual([e(n).mag, pm(n)], [2, 25]); await mexer(n, "paradoxos"); assert.equal(e(n).mag, 2); await n.usarLinha("magias1", "n"); assert.deepEqual([e(n).mag, pm(n)], [3, 23]); await n.usarLinha("magias1", "n"); assert.equal(pm(n), 18);
  await n.comecarTurno(); assert.equal(e(n).mag, undefined); tudo(); }
// Roubar Segundos: o número da janela de Lançar entra na magia ativa e o bônus sai com ela
{ const n = novo(12, { "Roubar Segundos": 0 }); n.fonte.rep_magias1.n = magia("Névoa Teste", { xmagias_aprimora: true, xmagias_detalhes: "Alcance: 9 metros · Alvo/Área: 5 criaturas · Duração: 2 rodadas" }); n.montar(); await n.sincronizarBonusDeTalentos();
  const antes = [num(n, "CA"), num(n, "iniciativa")], dif = () => [num(n, "CA") - antes[0], num(n, "iniciativa") - antes[1]], api = foundry.applications.api.DialogV2, guardado = api.prompt;
  api.prompt = async (o) => { assert.match(o.content, /Roubar Segundos: criaturas afetadas/); return o.ok.callback(null, { form: { elements: { "aj-roubar": { value: "5" } } } }); };
  await n.usarLinha("magias1", "n"); api.prompt = guardado; await n.sincronizarBonusDeTalentos(); assert.equal(n.magiasAtivas[0].afeta, 5); assert.deepEqual(dif(), [5, 6]); tudo();
  await n.comecarTurno(); await n.comecarTurno(); await n.sincronizarBonusDeTalentos(); assert.equal(n.magiasAtivas.length, 0); assert.deepEqual(dif(), [0, 0]); tudo(); }
console.log("cronomante-na-mesa: ok");
