/** Botões do Guerreiro (documents/actor.mjs) num Foundry simulado: preparar, atacar, cancelar, Aparar, Morrer pela Lâmina e posturas. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, armaEscolhida = "";
class AtorSimulado {
  constructor(system) { this.id = "ator"; this.flags = {}; this.name = "Valen"; this.isOwner = true; this.fonte = system; this.montar(); }
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u) {
    for (const [c, v] of Object.entries(u)) { if (c.startsWith("flags.")) { this.flags = { tormenta13: { [c.split(".").at(-1)]: v } }; continue; } const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; o[f] = v; }
    this.montar(); return this;
  }
}
Object.assign(globalThis, {
  foundry: { documents: { Actor: AtorSimulado }, utils: { escapeHTML: (t) => t, randomID: () => "id" },
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { custo: { value: "5" }, arma: { value: armaEscolhida } } } }) } } } },
  ui: { notifications: { warn: (t) => avisos.push(t), error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map() },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = resultado; this.dice = []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../${u.replace("systems/tormenta13/", "")}`, import.meta.url), "utf8")) })
});
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");

const opcao = (lista, nome, custo, mais = {}) => ({ nome, descricao: `Texto de ${nome}.`, xtal_opcao: `guerreiro:${lista}:${nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, "-")}`, xtal_custo: custo, ...mais });
const arma = (nome) => ({ xarma_nome: nome, xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial });
const novo = () => new TormentaActor({ for_valor: 20, con_valor: 16, pv: 10, rep_class: { a: { xclass_nome: "Guerreiro", xclasse_nivel: 8, xclasse_bba: "1", xclasse_pv: "5" } }, rep_arma: { e: arma("Espada Longa") },
  rep_mods: { m: { xmod_origem: "bloqueio#0", xmod_nome: "Bloqueio de Escudo (golpe)", xmod_tipo: "CA", xmod_extra: 4, xmod_fonte: "Golpe", xmod_equip: false } },
  rep_talento: { golpes: { nome: "Conhecimento de Golpes", xtal_concedido: "guerreiro:conhecimento-golpe", xtal_reserva: "6", usos_atual: 6 }, lamina: { nome: "Morrer pela Lâmina (-1)", xtal_concedido: "guerreiro:morrer-pela-lamina", xtal_reserva: "1", usos_atual: 1 },
    degolar: opcao("golpes-marciais", "Degolar", 2), tudo: opcao("golpes-marciais", "Tudo ou Nada", 3), aparar: opcao("golpes-marciais", "Aparar", 1), bloqueio: opcao("golpes-marciais", "Bloqueio de Escudo", 1),
    investida: opcao("golpes-marciais", "Investida do Touro", 1), baixo: opcao("golpes-marciais", "Golpe Baixo", 1), tenaz: opcao("posturas", "Espírito Tenaz", 0, { xtal_reserva: "8", usos_atual: 1 }), heroica: opcao("posturas", "Base Heroica", 0) } });
const energia = (a) => a.fonte.rep_talento.golpes.usos_atual, estado = (a, id) => a.fonte.rep_talento[id].xtal_estado ?? "";

// Preparar gasta; o mesmo golpe não prepara duas vezes; cancelar devolve só o dele
let a = novo();
await a.usarLinha("talento", "degolar");
assert.deepEqual([energia(a), estado(a, "degolar")], [4, "2/2"]); assert.match(mensagens.at(-1), /Preparado/);
await a.usarLinha("talento", "degolar"); assert.equal(energia(a), 4); assert.match(avisos.at(-1), /já está preparado/);
await a.usarLinha("talento", "baixo"); assert.deepEqual([energia(a), estado(a, "baixo")], [3, "1/1"]);
await a.mexerReserva("degolar", "cancelar"); assert.deepEqual([energia(a), estado(a, "degolar"), estado(a, "baixo")], [5, "", "1/1"]); await a.mexerReserva("baixo", "cancelar"); assert.equal(energia(a), 6);
// Dois golpes no mesmo ataque saem juntos
await a.usarLinha("talento", "degolar"); await a.usarLinha("talento", "baixo"); await a.usarLinha("arma", "e"); assert.match(mensagens.at(-1), /Degolar.*Golpe Baixo/s); assert.deepEqual([estado(a, "degolar"), estado(a, "baixo")], ["", ""]);
// Golpe que nenhuma arma pode usar é recusado sem gastar; com duas armas, só a certa o leva
a = novo(); a.fonte.rep_talento.pesado = opcao("golpes-marciais", "Ataque Pesado", 1); a.montar(); await a.usarLinha("talento", "pesado"); assert.equal(energia(a), 6); assert.match(avisos.at(-1), /pede arma de esmagamento/);
a.fonte.rep_arma.g = arma("Maça"); a.montar(); await a.usarLinha("talento", "pesado"); await a.usarLinha("arma", "e"); assert.equal(estado(a, "pesado"), "1/1"); await a.usarLinha("arma", "g"); assert.equal(estado(a, "pesado"), ""); assert.match(mensagens.at(-1), /Ataque Pesado/);
a = novo();
// Atacar usa o golpe uma vez só
await a.usarLinha("talento", "degolar"); formulas.length = 0;
await a.usarLinha("arma", "e"); assert.equal(estado(a, "degolar"), ""); assert.match(mensagens.at(-1), /Golpe<\/th><td>Degolar/); assert.ok(formulas.some((f) => /\* ?3/.test(f)), formulas.join(" | "));
await a.usarLinha("arma", "e"); assert.doesNotMatch(mensagens.at(-1), /Degolar/);
// Golpe Baixo leva a CD: 10 + 4 (metade do nível) + 5 (FOR)
await a.usarLinha("talento", "baixo"); formulas.length = 0; await a.usarLinha("arma", "e");
assert.match(mensagens.at(-1), /Fortitude do alvo/); assert.ok(formulas.some((f) => f === "10 + floor(8/2) + 5"), formulas.join(" | "));
// Morrer pela Lâmina: uma vez por dia; o desconto não diminui Tudo ou Nada
a = novo(); await a.usarPostura("lamina", true); assert.deepEqual([a.fonte.rep_talento.lamina.usos_atual, a.fonte.rep_talento.lamina.xtal_ativa], [0, true]);
await a.usarLinha("talento", "tudo"); assert.deepEqual([energia(a), estado(a, "tudo")], [1, "6/5"]);
await a.usarPostura("lamina", false); await a.usarPostura("lamina", true); assert.equal(a.fonte.rep_talento.lamina.xtal_ativa, false); assert.match(avisos.at(-1), /uso de hoje acabou/);
// Aparar rola o ataque da arma escolhida e não gasta o golpe preparado
a = novo(); a.fonte.rep_arma.f = { ...arma("Machado"), ordem: 2 }; a.montar(); armaEscolhida = "f";
await a.usarLinha("talento", "degolar"); await a.usarLinha("talento", "aparar");
assert.match(mensagens.at(-1), /Jogada de ataque.*Machado/s); assert.match(mensagens.at(-1), /Texto de Aparar/); assert.deepEqual([energia(a), estado(a, "degolar")], [3, "2/2"]);
// Bloqueio de Escudo liga o bônus na CA; Encerrar desliga; sem energia, não liga
a = novo(); await a.usarPostura("bloqueio", true); assert.deepEqual([energia(a), a.fonte.rep_mods.m.xmod_equip], [5, true]);
await a.mexerReserva("bloqueio", "encerrar"); assert.equal(a.fonte.rep_mods.m.xmod_equip, false);
await a.update({ "system.rep_talento.golpes.usos_atual": 0 }); await a.usarPostura("bloqueio", true); assert.ok(!a.fonte.rep_talento.bloqueio.xtal_ativa);
// Investida do Touro soma com o golpe; depois do ataque continua ativa, à espera de outra investida
a = novo(); await a.usarLinha("talento", "degolar"); await a.usarLinha("talento", "investida"); assert.equal(energia(a), 3);
await a.usarLinha("arma", "e"); assert.match(mensagens.at(-1), /Degolar.*Investida do Touro/s); assert.deepEqual([estado(a, "investida"), a.fonte.rep_talento.investida.xtal_ativa], ["", true]);
await a.usarLinha("arma", "e"); assert.doesNotMatch(mensagens.at(-1), /Investida/);
await a.mexerReserva("investida", "investir"); await a.usarLinha("arma", "e"); assert.match(mensagens.at(-1), /Investida/);
await a.mexerReserva("investida", "encerrar"); assert.equal(a.fonte.rep_talento.investida.xtal_ativa, false);
await a.usarLinha("talento", "investida"); await a.mexerReserva("investida", "cancelar"); assert.deepEqual([energia(a), a.fonte.rep_talento.investida.xtal_ativa], [3, false]);
// O mesmo golpe, uma vez por rodada; os outros passam; cancelar libera; na rodada seguinte, de novo
const combate = { id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] }; globalThis.game.combats = [combate];
a = novo(); armaEscolhida = "e"; await a.usarLinha("talento", "baixo"); await a.mexerReserva("baixo", "cancelar"); await a.usarLinha("talento", "baixo"); await a.usarLinha("arma", "e"); assert.equal(energia(a), 5);
await a.usarLinha("talento", "baixo"); assert.equal(energia(a), 5); assert.match(avisos.at(-1), /já usou este golpe nesta rodada/);
await a.usarLinha("talento", "degolar"); await a.usarLinha("talento", "aparar"); await a.usarLinha("talento", "investida"); assert.equal(energia(a), 1);
combate.round = 2; await a.usarLinha("talento", "baixo"); assert.equal(energia(a), 0); globalThis.game.combats = [];
// Espírito Tenaz: cura CON e gasta a rodada; Base Heroica: no máximo, o dado cresce
await a.usarLinha("talento", "tenaz"); assert.deepEqual([a.fonte.pv, a.fonte.rep_talento.tenaz.usos_atual, a.fonte.rep_talento.tenaz.xtal_ativa], [13, 0, true]);
await a.usarLinha("talento", "tenaz"); assert.equal(a.fonte.pv, 13);
await a.usarLinha("talento", "heroica"); assert.equal(estado(a, "heroica"), ""); resultado = 4;
await a.usarLinha("talento", "heroica"); assert.equal(estado(a, "heroica"), "1"); assert.match(mensagens.at(-1), /1d6/);
console.log("golpes-na-mesa: ok");
