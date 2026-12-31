/** Botões, magias e turnos do Bardo (documents/actor.mjs) num Foundry simulado. */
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
const { linhaDaMusica, LISTA, musicasAtivas, estadoDoBardo } = await import("../module/roll20/bardo.mjs");

console.error = (...x) => assert.fail(x.map((y) => y?.stack ?? y).join(" "));
const BASE = "&{template:default} {{nome=@{nome}}}";
const PADRAO = { reaja: "diva", "melodia-revigorante": "diva", "inspirar-grandeza": "diva", "cantico-de-resiliencia": "diva", "inspirar-coragem": "velha-guarda", "roda-punk": "metal", "ruido-da-mandragora": "metal", "nascido-nas-ruas": "livre", "espiritos-da-musica": "livre", "truques-do-oficio": "livre" };
const novo = (nivel, { talentos = [], estilos = "", mim = [], usos = 10, ...mais } = {}) => { const a = new TormentaActor({ car_valor: 18, sab_valor: 14, con_valor: 14, pv: 5, pv_temp: 0, rep_mods: {}, rep_arma: {}, rep_class: { a: { xclass_nome: "Bardo", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "3" } },
  rep_talento: { m: { nome: "Música de Bardo", macro: BASE, xtal_concedido: "bardo:musica-bardo", xtal_reserva: "30", usos_atual: usos, xtal_estado: JSON.stringify({ mim }) }, e: { nome: "Estilo Musical", macro: BASE, xtal_concedido: "bardo:estilo-musical", xtal_escolhas: estilos },
    ...Object.fromEntries(Object.entries(PADRAO).map(([c, e]) => [c, { nome: c, macro: BASE, xtal_opcao: `${LISTA}${c}-estilo-${e}` }])), ...Object.fromEntries(talentos.map((t, i) => [`t${i}`, { nome: t, macro: BASE }])) }, ...mais }); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("m", `mus:${acao}`), usos = (a) => a.fonte.rep_talento.m.usos_atual, ativas = (a) => musicasAtivas(a.fonte).map((x) => x.musica);
const tudo = () => { const t = mensagens.join("\n"); mensagens.length = 0; assert.doesNotMatch(t, /undefined|NaN|@\{/); return t; };

// Usar: gasta 1, cura só com "Em mim"
{ const a = novo(8); resultado = 20; await mexer(a, "usar:melodia-revigorante"); assert.equal(usos(a), 9); assert.equal(a.fonte.pv, 5, "sem Em mim não mexe na ficha"); assert.match(tudo(), /Cura.*20/s);
  await a.marcarMusica("melodia-revigorante", true); assert.deepEqual(estadoDoBardo(a.fonte).mim, ["melodia-revigorante"]); await mexer(a, "usar:melodia-revigorante"); assert.equal(a.fonte.pv, 25); assert.match(tudo(), /recupera 20 PV/); await a.marcarMusica("melodia-revigorante", false); assert.deepEqual(estadoDoBardo(a.fonte).mim, []);
  await mexer(a, "usar:ruido-da-mandragora"); assert.match(tudo(), /Fortitude CD 18; passou, metade do dano/); a.fonte.rep_talento.m.usos_atual = 0; a.montar(); await mexer(a, "usar:reaja"); assert.match(avisos.at(-1), /acabaram/); assert.equal(tudo(), ""); }
// O que dura entra na ficha, conta rodadas e sai
{ const a = novo(8, { mim: ["inspirar-coragem", "inspirar-grandeza"] }); await a.sincronizarBonusDeTalentos(); const ca = a.system.ficha.numero("ca"); await mexer(a, "usar:inspirar-coragem"); await a.sincronizarBonusDeTalentos(); assert.equal(a.system.ficha.numero("ca") - ca, 4); assert.deepEqual(ativas(a), ["inspirar-coragem"]);
  await mexer(a, "usar:inspirar-grandeza"); assert.equal(a.fonte.pv_temp, 20); await a.comecarTurno(); await a.sincronizarBonusDeTalentos(); assert.deepEqual(ativas(a), []); assert.equal(a.system.ficha.numero("ca"), ca); assert.equal(a.fonte.pv_temp, 0, "somem com a música");
  await a.usarLinha("talento", "inspirar-coragem"); assert.equal(usos(a), 7, "o Usar da lista Todas é o mesmo"); await mexer(a, "fim:inspirar-coragem"); assert.deepEqual(ativas(a), []); tudo(); }
// A mesma música não vale duas vezes na rodada
{ const a = novo(8); const combates = game.combats; game.combats = [{ id: "c", started: true, round: 1, combatants: [{ actor: a, actorId: "ator" }], getCombatantsByActor: () => [{}] }]; await mexer(a, "usar:reaja"); if (a.flags.tormenta13?.usadosNaRodada) { await mexer(a, "usar:reaja"); assert.match(avisos.at(-1), /duas vezes na mesma rodada/); assert.equal(usos(a), 9); await mexer(a, "usar:inspirar-coragem"); assert.equal(usos(a), 8); } else assert.fail("não marcou a rodada"); game.combats = combates; tudo(); }
// Palavras da Criação junta duas e gasta 1; Roda Punk pergunta o atributo
{ const a = novo(20, { mim: ["roda-punk", "cantico-de-resiliencia"] }); escolhido = "FOR"; await a.usarMusicas(["roda-punk", "cantico-de-resiliencia"]); assert.equal(usos(a), 9); assert.deepEqual(ativas(a), ["roda-punk", "cantico-de-resiliencia"]); assert.match(tudo(), /Palavras da Criação: Roda Punk \+ Cântico/);
  assert.deepEqual(musicasAtivas(a.fonte)[0].efeitos, [{ alvo: "FOR", valor: 6 }]); const pv = a.fonte.pv; await a.comecarTurno(); assert.equal(a.fonte.pv - pv, 15, "Cura Acelerada no início do turno"); assert.equal(musicasAtivas(a.fonte)[0].rodadas, null, "até o fim do dia"); tudo(); }
// Freestyle, Ao Alcance da Voz, Bring me to Life e o espírito
{ const a = novo(12, { estilos: "Freestyle", talentos: ["Ao Alcance da Voz", "Bring me to Life"], rep_arma: { w: { ...PADRAO_DA_ARMA(), ordem: 1, xarma_nome: "Espada", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8" } } }); await a.sincronizarBonusDeTalentos(); const d = a.system.ficha.numero("deslocamento");
  await mexer(a, "usar:espiritos-da-musica"); assert.deepEqual(ativas(a), ["espiritos-da-musica", "freestyle"]); assert.equal(estadoDoBardo(a.fonte).voz, true); assert.match(tudo(), /Invocar Monstro IV/); formulas.length = 0; await mexer(a, "espirito"); assert.ok(formulas.some((f) => /1d20 \+ 9/.test(f)) && formulas.some((f) => /1d6\+7/.test(f)), formulas.join("|"));
  await a.usarLinha("arma", "w"); assert.ok(!estadoDoBardo(a.fonte).voz, "saiu ao atacar"); await mexer(a, "voz"); await a.encerrarCombate(); assert.ok(!estadoDoBardo(a.fonte).voz); digitado = "7"; await mexer(a, "vida"); assert.equal(a.fonte.pv_temp, 7); await a.comecarTurno(); assert.deepEqual(ativas(a), ["espiritos-da-musica"], "o passo dura 1 rodada"); tudo(); }
// Truques do Ofício: abre a lista; a escolha gasta 1 música e soma 6 dados no 16º
{ const a = novo(16); let pediu = null; a.sheet = { escolherTruque: (c) => { pediu = c; return null; } }; await mexer(a, "usar:truques-do-oficio"); assert.deepEqual(pediu, ["truques-do-oficio"]); assert.equal(usos(a), 10, "só gasta ao escolher");
  const item = { name: "Raio de Teste", type: "magia", system: { ciclo: 0, procedencia: "Arcana", dano: "1d3", descricao: "Teste", alcance: "Curto", alvo: "1 criatura", duracao: "Instantânea", resistencia: "Vontade anula" }, flags: {} };
  formulas.length = 0; await a.usarMusicas(["truques-do-oficio"], item); assert.equal(usos(a), 9); const t = tudo(); assert.match(t, /Raio de Teste/); assert.ok(formulas.some((f) => /7d3/.test(f)), formulas.join("|")); assert.match(t + formulas.join("|"), /22/); }
// Descanso longo: a música gasta do dia que acabou, passa por este descanso e sai no seguinte
{ const a = novo(8, { mim: ["roda-punk", "inspirar-coragem"], usos: 3, talentos: ["Ao Alcance da Voz"] }); escolhido = "CON"; await mexer(a, "usar:roda-punk"); await mexer(a, "usar:inspirar-coragem"); assert.equal(usos(a), 1); await a.descansoLongo(); assert.ok(usos(a) > 3, "os usos voltam"); assert.deepEqual(ativas(a), ["roda-punk"]); assert.ok(!estadoDoBardo(a.fonte).voz);
  await a.sincronizarBonusDeTalentos(); assert.equal(a.system.ficha.numero("con_mod"), 4); await a.descansoLongo(); assert.deepEqual(ativas(a), []); tudo(); }
console.log("bardo-na-mesa ok");
