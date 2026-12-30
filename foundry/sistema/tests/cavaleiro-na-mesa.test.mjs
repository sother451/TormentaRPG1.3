/** Botões do Cavaleiro e da montaria (documents/actor.mjs) num Foundry simulado. */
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
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map(), user: { targets: [] }, combats: [], actors: { get: (id) => todos.get(id), find: (f) => [...todos.values()].find(f) } },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = resultado; this.dice = /d20/.test(this.formula) ? [{ total: resultado, results: [{ result: resultado }] }] : []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => ler(u.replace("systems/tormenta13/", "")) })
});
const todos = new Map();
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { estadoDoCavaleiro } = await import("../module/roll20/cavaleiro.mjs"), { montariaDe } = await import("../module/roll20/companheiro.mjs"), { linhaDeItem } = await import("../module/roll20/do-item.mjs"), { bonusDeArma } = await import("../module/roll20/bonus-talentos.mjs");

const C = "cavaleiro-nobre-vassalo", BASE = "&{template:default} {{name=@{nome}}}";
const hab = (id, nome, usos, mais = {}) => ({ nome, macro: BASE, xtal_concedido: `${C}:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const talento = (nome, usos) => ({ nome, macro: BASE, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const efeito = (nome, chave) => ({ nome, xtal_opcao: `${C}:orgulho-do-cavaleiro:${chave}`, xtal_custo: 1, descricao: `Texto de ${nome}` });
const arma = { ordem: 1, xarma_nome: "Espada Longa", xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial };
const novo = (nivel, mais = {}, id = "ator", nome = "Aldo") => { const a = new TormentaActor({ for_valor: 14, des_valor: 12, car_valor: 18, sab_valor: 14, pv: 20, deslocamento_valor: 9, rep_mods: {}, rep_class: { a: { xclass_nome: "Cavaleiro", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" } },
  rep_arma: { p: structuredClone(arma) }, rep_talento: { o: hab("orgulho-cavaleiro", "Orgulho do Cavaleiro", 8), ...mais } }, id, nome); todos.set(id, a); return a; };
const mexer = (a, acao) => a.mexerReserva("o", acao), e = (a) => estadoDoCavaleiro(a.fonte), usos = (a, id = "o") => a.fonte.rep_talento[id].usos_atual, limpo = (t) => assert.doesNotMatch(t, /undefined|NaN|@\{/);
const marcar = (...atores) => { game.user.targets = atores.map((x) => ({ actor: x })); };

// Botões do quadro e Sem Trégua: liga e desliga, sem perguntar nada
let a = novo(11); await mexer(a, "botao:tre"); assert.ok(e(a).fla && e(a).tre, "liga o flanquear junto"); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(formulas.some((f) => /2d6/.test(f)), formulas.join(" | ")); limpo(mensagens.at(-1));
formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(formulas.some((f) => /2d6/.test(f)), "continua ligada"); await mexer(a, "botao:tre"); assert.deepEqual([e(a).fla, Boolean(e(a).tre)], [true, false]); formulas.length = 0; await a.usarLinha("arma", "p"); assert.ok(!formulas.some((f) => /2d6/.test(f))); await mexer(a, "botao:tre"); await a.comecarTurno(); assert.ok(e(a).tre); await mexer(a, "botao:fla"); assert.ok(!e(a).tre, "sem flanquear, sem dados"); await mexer(a, "botao:tre"); await a.mudarCavaleiro("ali", "3"); assert.equal(e(a).ali, 3); await a.encerrarCombate(); assert.deepEqual([e(a).fla, e(a).ali, Boolean(e(a).tre)], [undefined, undefined, false]);

// Orgulhos: gastam o uso, contam a rodada e param sem usos
a = novo(12, { d: efeito("Duelo", "duelo"), i: efeito("Integridade", "integridade"), s: efeito("Sangue Azul", "sangue-azul"), v: efeito("Altivez", "altivez"), g: efeito("Orgulho", "orgulho"), r: efeito("Resolução", "resolucao"), c: efeito("Confiança", "confianca") });
await a.usarLinha("talento", "d"); assert.deepEqual([e(a).due, usos(a)], [10, 7]); assert.match(mensagens.at(-1), /Texto de Duelo/); limpo(mensagens.at(-1)); await mexer(a, "orgulho:integridade"); assert.ok(e(a).int); await mexer(a, "fim-integridade"); await mexer(a, "fim-duelo"); assert.deepEqual(e(a), {});
resultado = 9; await mexer(a, "orgulho:sangue-azul"); assert.equal(a.fonte.pv, 29); assert.ok(formulas.includes("5d8 + 5")); resultado = 1; await mexer(a, "orgulho:altivez"); limpo(mensagens.at(-1)); assert.match(mensagens.at(-1), /Vontade CD <[^>]*"10 \+ floor\(12\/2\) \+ 4"/, "CD 10 + ½ nível 6 + CAR 4");
// Em Formação: só o efeito Orgulho, e uma vez por rodada
game.combats = [{ id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] }]; await mexer(a, "botao:adj"); await mexer(a, "orgulho:orgulho"); assert.match(mensagens.at(-1), /ação livre/); let antes = usos(a); await mexer(a, "orgulho:orgulho"); assert.match(avisos.at(-1), /uma vez por rodada/); assert.equal(usos(a), antes);
await mexer(a, "orgulho:altivez"); assert.doesNotMatch(mensagens.at(-1), /ação livre/); game.combats = [];
// Resolução: a sua última resistência, com +4, ou a do aliado marcado; uma vez por dia para cada um
antes = usos(a); await mexer(a, "orgulho:resolucao"); assert.match(avisos.at(-1), /role antes/); assert.equal(usos(a), antes); await a.rolarBotao(":vontade_save"); formulas.length = 0; await mexer(a, "orgulho:resolucao"); assert.match(formulas[0], /\+ 4$/); assert.match(mensagens.at(-1), /segundo resultado/); limpo(mensagens.at(-1));
await a.rolarBotao(":vontade_save"); await mexer(a, "orgulho:resolucao"); assert.match(avisos.at(-1), /já usou hoje/); const b = novo(5, {}, "bia", "Bia"); marcar(b); await mexer(a, "orgulho:resolucao"); assert.match(mensagens.at(-1), /Bia refaz/); await a.descansoLongo(); assert.equal(e(a).res, undefined);
// Confiança: só quem está marcado recebe
await a.update({ "system.rep_talento.o.usos_atual": 2 }); marcar(); await mexer(a, "orgulho:confianca"); assert.match(avisos.at(-1), /marque no mapa/); marcar(a, b); await mexer(a, "orgulho:confianca"); assert.match(mensagens.at(-1), /Bia/); let m = a.magiasAtivas.at(-1); assert.deepEqual([m.nome, m.bonus, m.rodadas, Boolean(m.mim), m.alvos.length], ["Confiança", 2, 10, false, 1]);
a.fonte.rep_talento.o.usos_atual = 0; a.montar(); await mexer(a, "orgulho:duelo"); assert.match(avisos.at(-1), /usos de hoje/); marcar();

// Lorde Governante: repete perícia e lança a magia sem gastar PM
a = novo(16, { x: hab("entre-cruz-espada", "Entre a Cruz e a Espada", 0, { xtal_escolhas: "Lorde Governante" }) }); await mexer(a, "repetir"); assert.match(avisos.at(-1), /role antes/); await a.rolarBotao(":teste_diplomacia"); await mexer(a, "repetir"); assert.match(mensagens.at(-1), /Diplomacia/); assert.equal(e(a).u.rep, 1); limpo(mensagens.at(-1)); await a.rolarBotao(":vontade_save"); await mexer(a, "repetir"); assert.match(avisos.at(-1), /perícia/);
const cru = ler("data/magias.json"), item = (Array.isArray(cru) ? cru : cru.magias ?? cru.itens ?? Object.values(cru).flat()).find((x) => /divina/i.test(x.system?.procedencia ?? "") && x.system.ciclo === 5);
await a.mudarCavaleiro("mag", item.name); await a.lancarMagiaDoLorde(item); assert.match(mensagens.at(-1), /como um clérigo/); limpo(mensagens.at(-1)); assert.equal(e(a).u.mag, 1); antes = mensagens.length; await a.lancarMagiaDoLorde(item); assert.equal(mensagens.length, antes, "uma vez por dia"); await a.descansoLongo(); assert.deepEqual([e(a).u, e(a).mag], [undefined, item.name]);

// Talentos: botão do quadro e da aba Habilidades fazem o mesmo
a = novo(20, { v: talento("Vida Longa ao Rei", 1), p: talento("Me Protejam!", 3), f: talento("Comandar o Fluxo", 4), l: talento("Liderar pelo Exemplo", 4), k: talento("Proteção do Cavaleiro", 1), q: talento("Formação Inquebrável", 1), m: hab("montaria-real", "Montaria Real") });
await mexer(a, "vida"); assert.match(avisos.at(-1), /nenhuma condição/); assert.equal(usos(a, "v"), 1); await a.toggleStatusEffect("cego", { active: true }); await a.toggleStatusEffect("paralisado", { active: true }); await a.usarLinha("talento", "v"); assert.equal(a.effects.length, 0); assert.equal(usos(a, "v"), 0);
for (const [acao, id] of [["protejam", "p"], ["fluxo", "f"], ["formacao", "q"]]) { antes = usos(a, id); await mexer(a, acao); assert.equal(usos(a, id), antes - 1, acao); limpo(mensagens.at(-1)); } await a.usarLinha("talento", "q"); assert.match(avisos.at(-1), /Formação Inquebrável: o uso de hoje acabou/);
escolhido = "diplomacia"; antes = mensagens.length; await mexer(a, "liderar"); assert.equal(mensagens.length, antes + 2); assert.equal(usos(a, "l"), 3);
const pvMax = a.system.ficha.numero("pv_max"), antesM = montariaDe(a.fonte, { pvMax }); await mexer(a, "sacrificio"); const metade = Math.floor(antesM.pvMax / 2); assert.equal(montariaDe(a.fonte, { pvMax }).pv, antesM.pvMax - metade); assert.equal(a.fonte.pv, Math.min(pvMax, 20 + metade)); await mexer(a, "sacrificio"); assert.match(avisos.at(-1), /usos de hoje/);

// Montaria: rola, cai, volta no descanso
formulas.length = 0; await a.mexerReserva("m", "comp-atacar"); assert.match(formulas[0], /^1d20 \+ \d+$/); await a.mexerReserva("m", "comp-teste:reflexos"); limpo(mensagens.at(-1)); await a.mudarCompanheiro("nome", "Trovão", "m"); assert.equal(montariaDe(a.fonte).nome, "Trovão"); await a.mudarCompanheiro("pv", "0", "m"); await a.mexerReserva("m", "comp-atacar"); assert.match(avisos.at(-1), /0 PV/);
await a.descansoLongo(); assert.equal(montariaDe(a.fonte, { pvMax }).pv, antesM.pvMax); assert.equal(a.mudarCompanheiro("pv", "3", "o"), null);

// Aliados: chamar o segundo avisa do limite, mas deixa; e a contagem pelo combate
a = novo(14); await mexer(a, "aliado:0"); assert.match(avisos.at(-1), /escolha antes/); for (const [i, x] of ["soldado", "guardiao", "destruidor"].entries()) await a.mudarCavaleiro(`ald:${i}`, x); await mexer(a, "aliado:0"); antes = avisos.length; await mexer(a, "aliado:1"); assert.equal(avisos.length, antes, "CAR 18 permite 2"); await mexer(a, "aliado:2"); assert.match(avisos.at(-1), /permite 2 ao mesmo tempo/); assert.deepEqual(e(a).ala, [0, 1], "não entra"); a.fonte.car_valor = 9; a.montar(); await a.mudarCavaleiro("ald:3", "fortao"); a.fonte.rep_talento.o.xtal_estado = JSON.stringify({ ...e(a), ala: [] }); a.montar(); await mexer(a, "aliado:0"); assert.match(avisos.at(-1), /Carisma 10/); a.fonte.car_valor = 18; a.montar(); await mexer(a, "aliado:0"); await mexer(a, "aliado:2");
await mexer(a, "destruidor"); assert.ok(formulas.includes("4d6")); await a.mudarCavaleiro("ald:1", ""); assert.deepEqual(e(a).ala, [0, 2]); await mexer(a, "aliado:0"); assert.deepEqual(e(a).ala, [2]);
await a.contarAliados({ combatants: [{ actorId: "ator", token: { disposition: 1 } }, { actorId: "bia", token: { disposition: 1 } }, { actorId: "x", token: { disposition: -1 } }] }); assert.equal(e(a).ali, 1);
console.log("cavaleiro-na-mesa: ok");
