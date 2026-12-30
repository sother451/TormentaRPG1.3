/** Botões do Ladino (documents/actor.mjs) num Foundry simulado: furtivo, finta, dados, talentos e Negócios do Submundo. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", digitado = "";
class AtorSimulado {
  constructor(system, id = "ator", nome = "Vex") { this.id = id; this.uuid = `Actor.${id}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.effects = []; this.fonte = system; this.montar(); }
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
const { estadoDoLadino } = await import("../module/roll20/ladino.mjs");

const hab = (id, nome, usos) => ({ nome, descricao: "Texto.", macro: "&{template:default} {{name=@{nome}}}", xtal_concedido: `ladino:${id}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const talento = (nome, usos) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}) });
const novo = (nivel, mais = {}) => { const a = new TormentaActor({ for_valor: 14, des_valor: 18, int_valor: 16, pv: 50, rep_mods: {}, rep_class: { a: { xclass_nome: "Ladino", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" } },
  rep_arma: { p: { ordem: 1, xarma_nome: "Adaga", xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d4", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial } },
  rep_talento: { f: hab("ataque-furtivo", "Ataque Furtivo"), g: hab("golpe-incapacitante", "Golpe Incapacitante"), ...mais } }); todos.set("ator", a); return a; };
const mexer = (a, acao) => a.mexerReserva("f", acao), e = (a) => estadoDoLadino(a.fonte), usos = (a, id) => a.fonte.rep_talento[id].usos_atual, atacar = (a) => a.usarLinha("arma", "p"), combate = { id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] };

// Furtivo: liga, vale em todo ataque sem perguntar, e o mesmo botão desliga
let a = novo(12, { i: hab("ataque-furtivo-improvisado", "Ataque Furtivo Improvisado", 3) }); await mexer(a, "furtivo:ca"); formulas.length = 0; await atacar(a);
assert.ok(formulas.some((f) => /6d6/.test(f)), formulas.join(" | ")); assert.match(mensagens.at(-1), /Ataque Furtivo/); assert.match(mensagens.at(-1), /−2 na CA por 1 minuto/); assert.equal(e(a).m, "n");
formulas.length = 0; await atacar(a); assert.ok(formulas.some((f) => /6d6/.test(f)), "continua ligado"); await mexer(a, "furtivo:testes"); assert.deepEqual([e(a).m, e(a).ef], ["n", "testes"], "troca o efeito"); await mexer(a, "furtivo:testes");
assert.equal(e(a).m, undefined); formulas.length = 0; await atacar(a); assert.ok(!formulas.some((f) => /6d6/.test(f)), "desligado");
// Improvisado: pelo quadro e pela aba Habilidades; gasta ao atacar
await a.usarLinha("talento", "i"); escolhido = "testes"; await mexer(a, "cancelar"); await a.usarLinha("talento", "i"); assert.deepEqual([e(a).m, e(a).ef, usos(a, "i")], ["i", "testes", 3]); await atacar(a); assert.equal(usos(a, "i"), 2); assert.equal(e(a).m, undefined);
await mexer(a, "furtivo:ca"); await a.comecarTurno(); assert.equal(e(a).m, "n"); await a.encerrarCombate(); assert.equal(e(a).m, undefined, "o fim do combate desliga");

// Finta, com e sem Sorria; chapéu
a = novo(12, { s: talento("Faça sua Sorte"), c: talento("Truque do Chapéu") }); await mexer(a, "fintar"); assert.match(mensagens.at(-1), /Iniciativa do alvo/); assert.deepEqual([e(a).fin, e(a).des], [2, true]); resultado = 18; await atacar(a); assert.match(mensagens.at(-1), /t13-rolagem critico/, "adaga 19-20 vira 18-20"); resultado = 1; assert.deepEqual([Boolean(e(a).des), e(a).fin], [false, 2]);
await a.comecarTurno(); await a.comecarTurno(); assert.match(mensagens.at(-1), /finta/); await a.usarLinha("talento", "c"); assert.match(mensagens.at(-1), /Truque do Chapéu/); await mexer(a, "fim-finta"); assert.equal(e(a).fin, undefined);

// Dados Marcados: entra na próxima resistência e sai; cancelar devolve. Evasão avisa em Reflexos
a = novo(16, { d: talento("Dados Marcados", 5), r: talento("Rolamento Defensivo", 3), v: hab("evasao", "Evasão"), o: hab("rolar-o-dado", "Rolar os Dados", 3) }); await mexer(a, "marcados"); assert.equal(usos(a, "d"), 4); await mexer(a, "marcados"); assert.equal(usos(a, "d"), 5); await mexer(a, "marcados"); formulas.length = 0;
await a.rolarBotao(":teste_furtividade"); assert.ok(!/1d12/.test(formulas.at(-1))); await a.rolarBotao(":reflexo_save"); assert.match(formulas.at(-1), /1d12/); assert.match(mensagens.at(-1), /Evasão/); await a.rolarBotao(":fortitude_save"); assert.ok(!/1d12/.test(formulas.at(-1))); assert.doesNotMatch(mensagens.at(-1), /Evasão/);
Object.assign(a.fonte, { armadura_type: "Pesada", armadura_equipado: true, armadura: "Cota", armadura_ca: 6 }); a.montar(); await a.rolarBotao(":reflexo_save"); assert.doesNotMatch(mensagens.at(-1), /Evasão/, "armadura pesada");
// Rolamento Defensivo
digitado = "23"; await a.usarLinha("talento", "r"); assert.equal(usos(a, "r"), 2); assert.match(mensagens.at(-1), /11 de dano no lugar de 23/); digitado = ""; await mexer(a, "rolamento"); assert.equal(usos(a, "r"), 2, "sem dano digitado não gasta");
// Rolar os Dados: repete a mesma conta, uma vez; o crítico novo refaz o dano
resultado = 5; await a.rolarBotao(":vontade_save"); const f = formulas.at(-1); resultado = 17; await mexer(a, "dados"); assert.equal(formulas.at(-1), f); assert.match(mensagens.at(-1), /Vontade: antes .*5.*agora .*17/); assert.equal(usos(a, "o"), 2); await mexer(a, "dados"); assert.match(avisos.at(-1), /role antes/);
await atacar(a); resultado = 19; await mexer(a, "dados"); assert.match(mensagens.at(-1), /dano do golpe é .*\(crítico\)/); globalThis.game.combats = [combate]; await a.rolarBotao(":teste_furtividade"); await mexer(a, "dados"); assert.equal(usos(a, "o"), 0); a.fonte.rep_talento.o.usos_atual = 2; a.montar(); await a.rolarBotao(":teste_furtividade"); await mexer(a, "dados"); assert.match(avisos.at(-1), /uma vez por rodada/); globalThis.game.combats = [];
// Escolher 10 não rola dado
formulas.length = 0; await a.rolarBotao(":teste_furtividade", null, { fixo: 10 }); assert.ok(formulas.every((x) => !/d20/.test(x)), formulas.join()); assert.match(mensagens.at(-1), /escolheu 10/);
// Sombra: com 1 ignora e só volta no próximo combate
a = novo(4, { s: talento("Sombra") }); resultado = 3; await mexer(a, "sombra"); assert.match(mensagens.at(-1), /Não ignora/); resultado = 1; await a.usarLinha("talento", "s"); assert.ok(e(a).som); await mexer(a, "sombra"); assert.match(avisos.at(-1), /neste combate/); await a.encerrarCombate(); assert.ok(!e(a).som);

// Negócios do Submundo: sem concentração, duração original, bônus; Campeão leva aos aliados, um por dia
const compendio = ler("data/magias.json").map((m, i) => ({ ...m, id: `x${i}`, _id: `x${i}` })), magia = (nome) => compendio.find((m) => m.name === nome), ativas = (x) => JSON.parse(x.fonte.magias_ativas || "[]");
a = novo(16, { s: hab("negocio-submundo", "Negócios do Submundo", 3) }); await a.usarSubmundo(magia("Escudo Arcano"));
assert.deepEqual(ativas(a).map((m) => [m.nome, m.conc, m.rodadas, m.mim, m.duracao]), [["Escudo Arcano", false, 10, true, "1 minuto"]]); assert.equal(usos(a, "s"), 2); assert.match(mensagens.at(-1), /sem concentração/); assert.match(mensagens.at(-1), /não pode ser dissipado/); assert.doesNotMatch(mensagens.at(-1), /undefined|NaN/);
await a.usarSubmundo(magia("Escudo Arcano")); assert.equal(ativas(a).length, 1, "renova"); await a.usarSubmundo(magia("Reflexos")); assert.equal(ativas(a).length, 2); await a.usarSubmundo(magia("Reflexos")); assert.match(avisos.at(-1), /acabaram/);
a = novo(16, { s: hab("negocio-submundo", "Negócios do Submundo", 3), c: talento("Campeão do Submundo") }); const ana = new TormentaActor({ rep_talento: {}, rep_mods: {}, rep_class: {} }, "ana", "Ana"); todos.set("ana", ana); globalThis.game.user.targets = [{ actor: ana }];
await a.usarSubmundo(magia("Escudo Arcano")); assert.deepEqual([ativas(a)[0].alvos?.map((x) => x.nome), ativas(a)[0].mim], [["Ana"], false]); await a.usarSubmundo(magia("Reflexos")); assert.match(avisos.at(-1), /Ana já recebeu hoje/); assert.equal(usos(a, "s"), 2, "não gastou"); await a.descansoLongo(); assert.equal(a.fonte.rep_talento.s.xtal_estado, "");
globalThis.game.user.targets = []; a = novo(16, { s: hab("negocio-submundo", "Negócios do Submundo", 3), t: talento("Trapaceiro Arcano") }); formulas.length = 0; await a.usarSubmundo(magia("Sono")); assert.match(mensagens.at(-1), /CD/); assert.ok(formulas.some((x) => /10 \+ floor\(16\/2\) \+ 3/.test(x)), formulas.join(" | "));
// Duas armas: sem o talento, a outra mão é só o dado; com ele, ataca pelo botão normal, com tudo, e o furtivo ligado
const { abaDeAtaques } = await import("../module/roll20/aba-ataques.mjs"); resultado = 10;
const comDuas = (mais = {}, armas = ["Adaga", "Espada Curta"]) => { const x = novo(12, mais), p = x.fonte.rep_arma.p; x.fonte.rep_arma = { p: { ...p, xarma_nome: armas[0] }, q: { ...p, ordem: 2, xarma_nome: armas[1], xarma_dano: "1d6" } }; x.montar(); return x; };
const doTurno = (x) => { const b = abaDeAtaques(x.fonte, x.system.ficha, {}); return [b.armas.map((w) => Boolean(w.outraMao)), b.turno.variantes.find((v) => v.nome === "com duas armas")?.total]; };
a = comDuas(); assert.deepEqual(doTurno(a), [[true, true], 3]); await mexer(a, "furtivo:ca"); formulas.length = 0; await a.atacarComOutraMao("q"); assert.ok(!formulas.some((x) => /6d6|1d6.*[+]/.test(x)), formulas.join(" | ")); assert.equal(e(a).m, "n", "a outra mão não gasta o furtivo");
a = comDuas({ d: talento("Combater com Duas Armas Aprimorado") }); assert.deepEqual(doTurno(a), [[false, false], 3]); await mexer(a, "furtivo:ca"); await atacar(a); formulas.length = 0; await a.usarLinha("arma", "q"); assert.ok(formulas.some((x) => /1d6.*floor[(]12[/]2[)][+] ?2/.test(x)), formulas.join(" | ")); assert.ok(formulas.some((x) => /6d6/.test(x)), "ligado até desligar");
assert.equal(doTurno(comDuas({}, ["Espada Longa", "Espada Longa"]))[1], undefined); assert.equal(doTurno(comDuas({ d: talento("Combater com Duas Armas Aprimorado"), z: { nome: "Escola de Duas Armas", xtal_opcao: "guerreiro:escolas-de-combate:escola-de-duas-armas" } }, ["Espada Longa", "Espada Longa"]))[1], 3);
console.log("ladino-na-mesa: ok");
