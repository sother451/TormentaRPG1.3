/** Botões do Ranger e do companheiro animal (documents/actor.mjs) num Foundry simulado. */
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
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { escolha: { value: escolhido }, dano: { value: digitado }, texto: { value: digitado } } } }) } } } },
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
const { estadoDoRanger } = await import("../module/roll20/ranger.mjs"), { companheiroDe } = await import("../module/roll20/companheiro.mjs"), { acertarRecebidas, magiasEnviadas } = await import("../module/roll20/magias-recebidas.mjs"), { bonusDeArma } = await import("../module/roll20/bonus-talentos.mjs");



const hab = (id, nome, usos) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", xtal_concedido: `ranger:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const arma = (ordem, nome, dano) => ({ ordem, xarma_nome: nome, xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: dano, xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial });
const novo = (nivel, mais = {}) => { const a = new TormentaActor({ for_valor: 14, des_valor: 14, sab_valor: 18, pv: 50, deslocamento_valor: 9, rep_mods: {}, rep_class: { a: { xclass_nome: "Ranger", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "4" } },
  rep_arma: { p: arma(1, "Espada Longa", "1d8") }, rep_talento: { t: { ...hab("lista-presa", "Lista de Presas"), xtal_textos: "Troll|Grifo" }, ...mais } }, "ator", "Lia"); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("t", acao), e = (a) => estadoDoRanger(a.fonte), criticoGarantido = () => formulas.includes("0 - 999"), limpo = (t) => assert.doesNotMatch(t, /undefined|NaN|@\{/);

// Presas: riscar abre a vaga, a riscada fica; trocar gasta o uso do dia
let a = novo(15, { r: hab("riscar-a-presa", "Riscar as Presas", 1) }); await mexer(a, "riscar:0"); assert.deepEqual([e(a).ris, a.fonte.rep_talento.t.xtal_textos], [["Troll"], "|Grifo"]); await a.escolherTexto("t", 0, "Lobo"); assert.equal(a.fonte.rep_talento.t.xtal_textos, "Lobo|Grifo");
escolhido = "1"; digitado = "Dragão"; await a.usarLinha("talento", "r"); assert.equal(a.fonte.rep_talento.t.xtal_textos, "Lobo|Dragão"); assert.equal(a.fonte.rep_talento.r.usos_atual, 0); await mexer(a, "trocar"); assert.match(avisos.at(-1), /acabou/); await mexer(a, "desriscar:0"); assert.deepEqual(e(a).ris, []);
await mexer(a, "alvo:p"); assert.equal(e(a).al, "p"); await mexer(a, "terreno"); assert.ok(e(a).ter); await a.encerrarCombate(); assert.deepEqual([e(a).al, e(a).ter], [undefined, true]);

// Escola do Gato: estuda, vale nas duas rodadas seguintes e só sai quando acerta
a = novo(8, { s: { ...hab("escola-ranger", "Escola de Ranger"), xtal_escolhas: "Escola do Gato|Escola do Lobo" } }); await mexer(a, "gato"); assert.match(mensagens.at(-1), /acerto crítico/); limpo(mensagens.at(-1)); assert.deepEqual([e(a).gat, e(a).u.gato], [3, 1]); await a.comecarTurno(); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(criticoGarantido());
 await a.comecarTurno(); assert.equal(e(a).gat, 1); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(criticoGarantido()); await mexer(a, "fim-gato"); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(!criticoGarantido());
await mexer(a, "gato"); await a.comecarTurno(); await a.comecarTurno(); await a.comecarTurno(); assert.equal(e(a).gat, undefined); assert.match(mensagens.at(-1), /Terminou: Escola do Gato/); await mexer(a, "gato"); assert.match(avisos.at(-1), /usos de hoje/); await mexer(a, "lobo"); assert.match(mensagens.at(-1), /mesma jogada/); await a.descansoLongo(); assert.equal(e(a).u, undefined);

// Mordida do Mangusto: uma vez por combate, 1d8 a cada turno até parar
a = novo(12, { m: talento("Mordida do Mangusto") }); await a.usarLinha("arma", "p"); assert.equal(e(a).man, undefined, "alvo fora da lista"); await mexer(a, "alvo:p"); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(formulas.some((f) => /1d8/.test(f))); assert.equal(e(a).man, "s"); await mexer(a, "nao-mordeu"); assert.equal(e(a).man, undefined); await a.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /Fortitude CD/); limpo(mensagens.at(-1));
formulas.length = 0; await a.comecarTurno(); assert.ok(formulas.includes("1d8"), formulas.join("|")); await mexer(a, "parou"); formulas.length = 0; await a.comecarTurno(); assert.ok(!formulas.includes("1d8")); await a.usarLinha("arma", "p"); assert.equal(e(a).man, "f"); await a.encerrarCombate(); assert.equal(e(a).man, undefined);

// Forma de Sangue: 10 rodadas, inconsciente por uma; a criatura morta entra riscada
a = novo(20, { f: talento("Forma de Sangue", 1) }); await a.usarLinha("talento", "f"); assert.equal(e(a).san, 10); digitado = "Grifo"; await mexer(a, "abatida"); assert.deepEqual([e(a).ris, a.fonte.rep_talento.t.xtal_textos], [["Grifo"], "Troll"]); digitado = "Ogro"; await mexer(a, "abatida"); assert.deepEqual(e(a).ris, ["Grifo", "Ogro"]);
for (let i = 0; i < 9; i++) await a.comecarTurno(); assert.ok(!a.condicoesAtivas().has("inconsciente")); assert.equal(e(a).san, 1); await a.comecarTurno(); assert.ok(a.condicoesAtivas().has("inconsciente")); await a.comecarTurno(); assert.ok(!a.condicoesAtivas().has("inconsciente")); assert.equal(e(a).inc, undefined); await mexer(a, "sangue"); assert.match(avisos.at(-1), /acabaram/);

// Provisão sem magia ativa, Lista de Vítimas, Resistência Natural
a = novo(8, { p: talento("Provisão"), v: talento("Lista de Vítimas"), n: talento("Resistência Natural", 1) }); a.fonte.pv = 1; a.montar(); await a.comecarTurno(); assert.equal(a.fonte.pv, 1); await mexer(a, "terreno"); await a.comecarTurno(); assert.equal(a.fonte.pv, 7); assert.match(mensagens.at(-1), /Provisão/); digitado = "5"; await a.usarLinha("talento", "v"); assert.equal(a.fonte.pv, 17);
await a.toggleStatusEffect("cego", { active: true }); await mexer(a, "natural"); assert.match(avisos.at(-1), /Lista de Presas/); await mexer(a, "alvo:p"); await mexer(a, "natural"); assert.deepEqual([[...a.condicoesAtivas()], a.fonte.rep_talento.n.usos_atual], [[], 0]);

// Técnicas, troféu e vento
a = novo(20, { c: { ...hab("tecnica-ranger", "Técnicas"), xtal_escolhas: "Armadilhas|Uso de Ervas" }, o: hab("trofeu-cacador", "Troféu do Caçador"), i: talento("Caçada Incansável") }); for (let i = 0; i < 5; i++) { await mexer(a, "armadilha"); limpo(mensagens.at(-1)); } assert.match(mensagens.at(-1), /Reflexos/); await mexer(a, "armadilha"); assert.match(avisos.at(-1), /usos de hoje/); await mexer(a, "ervas"); assert.equal(e(a).u.ervas, 1);
escolhido = "animal"; await a.usarLinha("talento", "o"); assert.equal(e(a).tro, "animal"); await mexer(a, "trofeu"); assert.ok(e(a).trv); await mexer(a, "vento"); assert.ok(e(a).ven); await mexer(a, "vento"); assert.equal(e(a).ven, undefined);

// Grupo de Caça: os aliados marcados recebem; o Ranger não soma duas vezes
a = novo(16, { g: talento("Grupo de Caça") }); await mexer(a, "grupo"); assert.match(avisos.at(-1), /marque no mapa/); const aliado = new TormentaActor({ rep_mods: {}, rep_class: {}, rep_talento: {}, rep_arma: {} }, "alia", "Bram"); todos.set("alia", aliado); globalThis.game.user.targets = [{ actor: aliado }]; await mexer(a, "grupo");
const { lista } = acertarRecebidas([], magiasEnviadas([a].map((x) => ({ uuid: x.uuid, nome: x.name, system: x.fonte }))).get("Actor.alia")); assert.deepEqual([lista[0].nome, lista[0].mim, JSON.parse(a.fonte.magias_ativas)[0].mim], ["Grupo de Caça", true, false]);
const { modificadoresDasMagias } = await import("../module/roll20/bonus-de-magias.mjs"); assert.deepEqual([...new Set([...modificadoresDasMagias({ magias_ativas: JSON.stringify(lista) }).values()].map((x) => `${x.extra} ${x.situacional} ${x.fonte}`))], ["1 true Classe", "3 true Classe"]); globalThis.game.user.targets = [];

// Companheiro animal: monta, ataca, testa, cai e descansa
a = novo(8, { b: { ...hab("bencao-caca", "Benção da Caça"), xtal_escolhas: "Vínculo com a natureza" } }); await a.mudarCompanheiro("nome", "Fúria {x}"); await a.mudarCompanheiro("hab:0", "veneno"); await a.mudarCompanheiro("hab:1", "teia"); formulas.length = 0; await a.mexerReserva("b", "comp-atacar"); assert.deepEqual(formulas, ["1d20 + 12", "1d6 + 8", "4d12"]); assert.match(mensagens.at(-1), /CD 18/); limpo(mensagens.at(-1));
for (const x of ["comp-teia", "comp-teste:fortitude", "comp-teste:percepcao"]) { const antes = mensagens.length; await a.mexerReserva("b", x); assert.equal(mensagens.length, antes + 1, x); limpo(mensagens.at(-1)); }
await a.mudarCompanheiro("pv", "0"); await a.mexerReserva("b", "comp-atacar"); assert.match(avisos.at(-1), /0 PV/); await a.mexerReserva("b", "comp-voltar"); assert.equal(companheiroDe(a.fonte, 4).pv, companheiroDe(a.fonte, 4).pvMax); await a.mudarCompanheiro("pv", "3"); await a.descansoLongo(); const c = companheiroDe(a.fonte, 4); assert.equal(c.pv, c.pvMax); assert.equal(c.hab.length, 2);
console.log("ranger-na-mesa: ok");
