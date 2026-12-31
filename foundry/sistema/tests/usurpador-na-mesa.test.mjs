/** Botões, magias e turnos do Usurpador (documents/actor.mjs) num Foundry simulado. */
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
const { ativaDaEssencia, contasDasEssencias, desalmadoAtivo, devorarAtivo, estadoDasEssencias } = await import("../module/roll20/essencias.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}";
const hab = (id, nome, usos) => ({ nome, macro: BASE, xtal_concedido: `usurpador:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const magia = (nome, mais = {}) => ({ xmagias_nome: nome, xmagias_cura: false, xmagias_dano: "3d6", xmagias_pm: 1, xmagias_procedencia: "Arcana", xmagias_descritor: "Tempo", xmagias_resistencia: "Nenhum", xmagias_detalhes: "Alvo/Área: 1 criatura", macro_texto: FICHA.repetiveis.magias1.salvos.macro_texto.inicial, xmagias_aprimora: false, ...mais });
const novo = (nivel, talentos = {}, mais = {}) => { const a = new TormentaActor({ sab_valor: 18, int_valor: 10, con_valor: 14, pv: 5, pv_temp: 0, rep_mods: {}, rep_class: { a: { xclass_nome: "Usurpador", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, rep_arma: {}, rep_pms: { p: { ...Object.fromEntries(Object.entries(FICHA.repetiveis.pms.salvos).map(([k, x]) => [k, x.inicial])), xpm_classe: "usurpador", xpm_tradicao: "Divina", xpm_atual: 30, xpm_temp: 40 } }, rep_magias1: { n: magia("Raio Teste") },
  rep_talento: { a: hab("absorcao", "Absorção"), ...Object.fromEntries(Object.entries(talentos).map(([t, u], i) => [`t${i}`, talento(t, u)])) }, ...mais }); todos.set("ator", a); return a; };
const num = (a, c) => a.system.ficha.numero(c);
const mexer = (a, acao) => a.mexerEssencia(acao), pm = (a) => a.fonte.rep_pms.p.xpm_atual, usos = (a, id) => a.fonte.rep_talento[id].usos_atual, max = (a) => a.system.ficha.numero("pv_max"), pvDe = async (a, v) => a.update({ "system.pv": v });
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

const lancar = async (n, marcados = {}, linha = "n", secao = "magias1") => { const api = foundry.applications.api.DialogV2, antes = api.prompt; api.prompt = async (o) => o.ok.callback(null, { form: { elements: Object.fromEntries(Object.entries(marcados).map(([k, v]) => [`aj-${k}`, { value: String(v), checked: Boolean(v) }])) } }); await n.usarLinha(secao, linha); api.prompt = antes; };
const com = (n, mais) => { Object.assign(n.fonte.rep_magias1.n, { xmagias_aprimora: true, ...mais }); n.montar(); return n; };

const lista = (n) => estadoDasEssencias(n.fonte).lista, ativa = (n, id) => ativaDaEssencia(n.fonte, id), com2 = (nivel, talentos, essencias, mais = {}) => novo(nivel, talentos, { essencias: JSON.stringify({ lista: essencias }), ...mais });
const E = (id, nd, mais = {}) => ({ id, nome: `Essência ${id}`, nd, ataques: [{ nome: "Garra", tipo: "cac", dano: "1d6+1", dtipo: "corte", margem: 20, mult: 2, teste: "" }], efeitos: [], ...mais });
const responder = async (elementos, acao) => { const api = foundry.applications.api.DialogV2, antes = api.prompt; api.prompt = async (o) => o.ok.callback(null, { form: { elements: elementos } }); await acao(); api.prompt = antes; };

// Criar, preencher, ativar, usar, dispensar e esquecer
{ const n = novo(3); await mexer(n, "nova:ataque"); const id = lista(n)[0].id; for (const [c, v] of [["nome", "Garras de lobo"], ["nd", "3"], ["ataques.0.dano", "1d6+1"]]) await n.mudarEssencia(id, c, v); await mexer(n, `usar:${id}:0`); assert.match(avisos.at(-1), /ative antes/); await mexer(n, `ativar:${id}`); assert.deepEqual([pm(n), ativa(n, id).rodadas], [28, 10]); assert.match(tudo(), /1 minuto\. 2 PE, restam 28/);
  formulas.length = 0; await mexer(n, `usar:${id}:0`); assert.match(tudo(), /Garras de lobo/); assert.equal(pm(n), 28, "usar não gasta"); assert.ok(formulas.some((f) => /1d20/.test(f)) && formulas.some((f) => /1d6/.test(f)), formulas.join("|"));
  await mexer(n, `linha:${id}:mais.efeitos`); await n.mudarEssencia(id, "efeitos.0.alvo", "CA"); const ca = num(n, "CA"); await n.mudarEssencia(id, "efeitos.0.valor", "2"); await n.sincronizarBonusDeTalentos(); assert.equal(num(n, "CA") - ca, 2, "mudar a ativa muda a ficha"); await mexer(n, `dispensar:${id}`); await n.sincronizarBonusDeTalentos(); assert.equal(num(n, "CA"), ca); await mexer(n, `ativar:${id}`); for (let i = 0; i < 10; i++) await n.comecarTurno(); assert.equal(ativa(n, id), null); assert.match(tudo(), /Terminou: Garras de lobo/); await mexer(n, `esquecer:${id}`); assert.equal(n.fonte.essencias, ""); }
// Várias ao mesmo tempo; falta de PE; metamagia, Mutável e Surto
{ const n = com2(8, { "Surto de Essência": 0 }, [E("a", "7"), E("b", "1"), E("c", "5")]); await responder({ modo: { value: "" }, meta: { value: "" } }, () => mexer(n, "ativar:b")); await responder({ modo: { value: "" }, meta: { value: "mutavel" }, vira1: { value: "c" } }, () => mexer(n, "ativar:a")); assert.deepEqual([n.magiasAtivas.length, pm(n)], [2, 30 - 1 - 6]); assert.match(tudo(), /vira Essência c/); await n.comecarTurno(); await mexer(n, "virar:a:c"); assert.deepEqual([ativa(n, "a"), ativa(n, "c").rodadas, pm(n)], [null, 9, 23]);
  await responder({ modo: { value: "surto" }, meta: { value: "" } }, () => mexer(n, "ativar:a")); assert.deepEqual([pm(n), ativa(n, "a").duracao], [21, "Até o fim do seu turno"]); await responder({ modo: { value: "" }, meta: { value: "mutavel" }, vira1: { value: "" } }, () => mexer(n, "ativar:b")); assert.match(avisos.at(-1), /escolha a segunda/); await n.update({ "system.rep_pms.p.xpm_atual": 0 }); await responder({ modo: { value: "" }, meta: { value: "" } }, () => mexer(n, "ativar:b")); assert.match(avisos.at(-1), /custa 1 PE e só há 0/); tudo(); }
// Autofagia, Devorar, Conduite, Absorção com Desalmado, Resistência Lendária
{ const n = com2(12, { Autofagia: 3, Devorar: 0, "Conduite de Alma": 0, Desalmado: 0, "Resistência Lendária": 1 }, [E("a", "9"), E("b", "1")]), pronto = { modo: { value: "" }, meta: { value: "" } }; await responder(pronto, () => mexer(n, "ativar:a")); await n.usarLinha("talento", "t0"); assert.deepEqual([n.fonte.pv_temp, usos(n, "t0"), ativa(n, "a")], [20, 2, null]); assert.match(tudo(), /\+20 PV temporários/);
  await mexer(n, "devorar"); assert.ok(devorarAtivo(n.fonte)); const pv = n.fonte.pv; await n.comecarTurno(); assert.equal(n.fonte.pv - pv, 9); await mexer(n, "devorar"); assert.equal(devorarAtivo(n.fonte), false); await mexer(n, "cond"); assert.equal(contasDasEssencias(n.fonte, n.system.ficha).conduite, 3); await n.comecarTurno(); assert.equal(contasDasEssencias(n.fonte, n.system.ficha).conduite, 0);
  escolhido = "7"; const pe = pm(n); await n.usarLinha("talento", "a"); assert.equal(pm(n), pe + 7); assert.ok(desalmadoAtivo(n.fonte)); assert.match(tudo(), /Desalmado: \+3 na CD/);
  await mexer(n, "lendaria"); assert.match(avisos.at(-1), /nenhuma essência ativa/); await responder(pronto, () => mexer(n, "ativar:b")); await mexer(n, "lendaria"); assert.match(avisos.at(-1), /nenhuma condição/); for (const c of ["abalado", "cego", "surdo"]) await n.toggleStatusEffect(c, { active: true }); escolhido = "abalado,surdo"; await n.usarLinha("talento", "t4"); assert.deepEqual([[...n.condicoesAtivas()], usos(n, "t4"), ativa(n, "b")], [["cego"], 0, null]); assert.match(tudo(), /Livre de: Abalado, Surdo/); }
// Outra classe não tem painel
{ const n = novo(5); n.fonte.rep_class.a.xclass_nome = "Ladino"; n.montar(); assert.equal(await mexer(n, "nova:ataque"), null); assert.equal(lista(n).length, 0); }
console.log("usurpador-na-mesa: ok");
