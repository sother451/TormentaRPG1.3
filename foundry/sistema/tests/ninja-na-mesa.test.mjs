/** Botões do Ninja (documents/actor.mjs) num Foundry simulado: truques, Golpe Ninja, Demônio Ninja e talentos. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", digitado = "";
class AtorSimulado {
  constructor(system, id = "ator", nome = "Vex") { this.id = id; this.uuid = `Actor.${id}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.effects = []; this.fonte = system; this.montar(); }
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
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { escolha: { value: escolhido }, dano: { value: digitado } } } }) } } } },
  ui: { notifications: { warn: (t) => { avisos.push(t); return null; }, error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map(), user: { targets: [] }, combats: [], actors: { get: (id) => todos.get(id), find: (f) => [...todos.values()].find(f) } },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = resultado; this.dice = /d20/.test(this.formula) ? [{ total: resultado, results: [{ result: resultado }] }] : []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { estadoDoNinja } = await import("../module/roll20/ninja.mjs"), { acertarRecebidas, magiasEnviadas } = await import("../module/roll20/magias-recebidas.mjs"), { bonusDeArma } = await import("../module/roll20/bonus-talentos.mjs");


const hab = (id, nome, usos) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", xtal_concedido: `ninja:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const arma = (ordem, nome, dano) => ({ ordem, xarma_nome: nome, xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: dano, xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial });
const TODOS = Object.values((await import("../module/roll20/ninja.mjs")).TRUQUES).map((x) => x.nome);
const novo = (nivel, mais = {}) => { const a = new TormentaActor({ for_valor: 14, des_valor: 14, int_valor: 18, pv: 50, deslocamento_valor: 9, rep_mods: {}, rep_class: { a: { xclass_nome: "Ninja", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" } },
  rep_arma: { p: arma(1, "Adaga", "1d4"), s: arma(2, "Shuriken", "1d4") }, rep_talento: { t: { ...hab("truque-ninja", "Truques Ninja", 5), xtal_escolhas: TODOS.join("|") }, g: hab("golpe-ninja", "Golpe Ninja"), ...mais } }, "ator", "Kaede"); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("t", acao), e = (a) => estadoDoNinja(a.fonte), usos = (a, id = "t") => a.fonte.rep_talento[id].usos_atual, ativas = (a) => JSON.parse(a.fonte.magias_ativas || "[]"), combate = { id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] };

// Todos os truques rolam sem erro, gastam um uso e mostram o texto
for (const [chave, espera] of [["passos-do-ninja", /Patas de Aranha/], ["caminhar-da-garca", /\+8/], ["estrepes-invisiveis", /CD 30/], ["bomba-de-fumaca", /Furtividade/], ["falsificacao-e-intimidacao", /Intimidação/], ["invisibilidade-ninja", /parede/], ["pipa-ninja", /18m/],
  ["ilusao-dos-espelhos", /CA \+8/], ["terror-ninja", /22|10/], ["toque-da-morte", /2 pontos de dano em Força/], ["danca-das-sombras", /1 PV/], ["atacar-os-fracos", /oportunidade/], ["shunpo", /9m/], ["mudar-o-clima", /camuflagem/]]) {
  const a = novo(16); escolhido = "apavorado"; await mexer(a, `truque:${chave}`); assert.match(mensagens.at(-1), espera, chave); assert.doesNotMatch(mensagens.at(-1), /undefined|NaN|@\{/, chave); assert.match(mensagens.at(-1), /Descrição/, chave); assert.equal(usos(a), 4, chave);
}
let a = novo(16); await mexer(a, "truque:pipa-ninja"); await mexer(a, "truque:passos-do-ninja"); assert.deepEqual(ativas(a).map((x) => [x.nome, x.rodadas, x.mim]), [["Pipa Ninja", 30, true], ["Passos do Ninja", null, true]]);
await mexer(a, "truque:invisibilidade-ninja"); assert.ok(a.condicoesAtivas().has("invisivel")); await mexer(a, "fim:inv"); assert.ok(!a.condicoesAtivas().has("invisivel") && !e(a).inv);

// Um truque por rodada no combate; sem usos avisa
globalThis.game.combats = [combate]; a = novo(16); await mexer(a, "truque:shunpo"); await mexer(a, "truque:pipa-ninja"); assert.match(avisos.at(-1), /um truque por rodada/); assert.equal(usos(a), 4); combate.round = 2; await mexer(a, "truque:pipa-ninja"); assert.equal(usos(a), 3); globalThis.game.combats = [];
a.fonte.rep_talento.t.usos_atual = 0; a.montar(); await mexer(a, "truque:shunpo"); assert.match(avisos.at(-1), /acabaram/); await a.usarLinha("talento", "t"); assert.equal(usos(a), 0);

// Rajada: três ataques com +3; não gasta o Golpe Ninja. Sem Shuriken não gasta uso
a = novo(4); await mexer(a, "golpe"); formulas.length = 0; const antes = mensagens.length; await mexer(a, "truque:rajada-de-shuriken"); assert.equal(mensagens.length - antes, 4); assert.match(mensagens.at(-1), /ataque 3 de 3/); assert.equal(formulas.filter((f) => /1d4/.test(f) && /\+ ?3/.test(f)).length, 3, formulas.join(" | ")); assert.ok(e(a).go);
a = novo(4); delete a.fonte.rep_arma.s; a.montar(); await mexer(a, "truque:rajada-de-shuriken"); assert.match(avisos.at(-1), /Shuriken na aba Ataques/); assert.equal(usos(a), 5);

// Golpe Ninja: um ataque; derrubou devolve um uso, até o máximo
a = novo(12); await a.usarLinha("talento", "g"); assert.ok(e(a).go); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(formulas.some((f) => /1d4.*\b12\b/.test(f)), formulas.join(" | ")); assert.equal(Boolean(e(a).go), false); await mexer(a, "derrubou"); assert.equal(usos(a), 5, "já estava no máximo");
await mexer(a, "truque:shunpo"); await mexer(a, "golpe"); await a.usarLinha("arma", "p"); await mexer(a, "derrubou"); assert.equal(usos(a), 5);

// Encontrar Fraqueza: crítico garantido no próximo corpo a corpo; a Shuriken não gasta
a = novo(12, { f: talento("Encontrar Fraqueza") }); await a.usarLinha("talento", "f"); assert.equal(e(a).fq, "s"); await a.usarLinha("arma", "s"); assert.equal(e(a).fq, "s"); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(formulas.includes("0 - 999"), formulas.join(" | ")); assert.equal(e(a).fq, undefined);

// Toque da Morte: sem dano em PV, até o fim do próximo turno
a = novo(16, { p: talento("Premeditado") }); await mexer(a, "truque:toque-da-morte"); assert.deepEqual([e(a).toq, e(a).pre], [2, true]); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(!formulas.some((f) => /1d4/.test(f)), formulas.join(" | ")); assert.match(mensagens.at(-1), /Toque da Morte/); assert.equal(a.fonte.rep_talento.t.xtal_estado, "");
await mexer(a, "truque:toque-da-morte"); await a.comecarTurno(); assert.equal(e(a).toq, 1); await a.comecarTurno(); assert.equal(e(a).toq, undefined); assert.match(mensagens.at(-1), /Terminou: Toque da Morte/);

// Demônio Ninja: 1 PV e dois truques diferentes na mesma rodada, gastando usos
a = novo(19, { d: hab("demonio-ninja", "Demônio Ninja", 1) }); await mexer(a, "demonio"); assert.match(avisos.at(-1), /0 ou menos PV/); a.fonte.pv = -5; a.montar(); globalThis.game.combats = [combate]; await a.usarLinha("talento", "d"); assert.deepEqual([a.fonte.pv, usos(a, "d")], [1, 0]);
await mexer(a, "truque:shunpo"); await mexer(a, "truque:shunpo"); assert.match(avisos.at(-1), /diferentes/); await mexer(a, "truque:ilusao-dos-espelhos"); assert.equal(usos(a), 3); await mexer(a, "truque:pipa-ninja"); assert.match(avisos.at(-1), /um truque por rodada/); globalThis.game.combats = [];
for (let i = 0; i < 2; i++) await mexer(a, "errou"); assert.equal(e(a).esp, 1); await a.encerrarCombate(); assert.equal(e(a).esp, undefined); assert.match(mensagens.at(-1), /Ilusão dos Espelhos/);

// Tronco por combate, Tempestade por rodada, Manto, Atacar os Fracos
a = novo(4, { x: talento("Truque do Tronco") }); await a.usarLinha("talento", "x"); assert.match(mensagens.at(-1), /ressurge a 1,5m/); await mexer(a, "tronco"); assert.match(avisos.at(-1), /combate acabaram/); await a.encerrarCombate(); await mexer(a, "tronco"); assert.equal(e(a).tro, 1);
a = novo(8, { x: talento("Tempestade de Shurikens") }); await mexer(a, "tempestade"); assert.match(mensagens.at(-1), /Shuriken adicional/); await mexer(a, "tempestade"); assert.match(avisos.at(-1), /uma vez por rodada/); await a.comecarTurno(); assert.equal(e(a).tem, undefined);
a = novo(12, { m: talento("Manto das Sombras", 1) }); await mexer(a, "manto"); assert.match(avisos.at(-1), /não tem nenhuma condição/); assert.equal(usos(a, "m"), 1); await a.toggleStatusEffect("cego", { active: true }); await a.toggleStatusEffect("caido", { active: true }); await mexer(a, "manto"); assert.deepEqual([...a.condicoesAtivas()], ["caido"]); assert.deepEqual([usos(a, "m"), usos(a)], [0, 4]);
a = novo(16); await mexer(a, "truque:atacar-os-fracos"); globalThis.foundry.applications.api.DialogV2.prompt = async (o) => o.ok.callback(null, { form: { elements: { arma: { value: "p" }, escolha: { value: escolhido } } } }); await mexer(a, "fraco"); assert.match(mensagens.at(-1), /ataque de oportunidade/);

// Táticas do Clã e Kyudan: entram na ficha dos aliados marcados, até 1 + INT
a = novo(16, { k: talento("Kyudan", 1), c: talento("Táticas do Clã", 1) }); await mexer(a, "kyudan"); assert.match(avisos.at(-1), /marque no mapa/); assert.equal(usos(a, "k"), 1);
const aliado = new TormentaActor({ for_valor: 10, int_valor: 8, rep_mods: {}, rep_class: {}, rep_talento: {}, rep_arma: { p: arma(1, "Adaga", "1d4"), l: arma(2, "Espada Longa", "1d8") } }, "alia", "Bram"); todos.set("alia", aliado); globalThis.game.user.targets = [{ actor: aliado }];
await mexer(a, "kyudan"); await mexer(a, "taticas"); assert.deepEqual(ativas(a).map((x) => [x.nome, x.rodadas, x.mim, x.alvos.length]), [["Kyudan", 3, false, 1], ["Táticas do Clã", 10, false, 1]]);
const { lista } = acertarRecebidas([], magiasEnviadas([a].map((x) => ({ uuid: x.uuid, nome: x.name, system: x.fonte }))).get("Actor.alia")); aliado.fonte.magias_ativas = JSON.stringify(lista); aliado.montar(); const mod = (h) => aliado.system.ficha.numero(`${h}_mod`);
assert.deepEqual(bonusDeArma(aliado.fonte, aliado.fonte.rep_arma.p, mod).trocaHab, { ref: "4", valor: 4, nome: "INT de Kaede" }); assert.equal(bonusDeArma(aliado.fonte, aliado.fonte.rep_arma.l, mod).trocaHab, null); resultado = 10; await aliado.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /\+0\+4-\(0\)/, "INT 4 do Ninja");
console.log("ninja-na-mesa: ok");
