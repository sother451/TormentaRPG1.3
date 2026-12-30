/** Botões do Bárbaro (documents/actor.mjs) num Foundry simulado: entrar em fúria, gritos, passar a rodada, sair e talentos. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, armaEscolhida = "", caixas = {};
class AtorSimulado {
  constructor(system) { this.id = "ator"; this.flags = {}; this.name = "Valen"; this.isOwner = true; this.fonte = system; this.montar(); }
  async toggleStatusEffect(id, { active }) { this.effects = active ? [...(this.effects ?? []), { statuses: [id] }] : (this.effects ?? []).filter((e) => !e.statuses.includes(id)); }
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u) {
    for (const [c, v] of Object.entries(u)) { if (c.startsWith("flags.")) { this.flags = { tormenta13: { ...this.flags.tormenta13, [c.split(".").at(-1)]: v } }; continue; } const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; o[f] = v; }
    this.montar(); return this;
  }
}
Object.assign(globalThis, {
  foundry: { documents: { Actor: AtorSimulado }, utils: { escapeHTML: (t) => t, randomID: () => "id" },
    applications: { api: { DialogV2: { prompt: async (o) => o.ok.callback(null, { form: { elements: { custo: { value: "5" }, arma: { value: armaEscolhida }, ...caixas } } }) } } } },
  ui: { notifications: { warn: (t) => avisos.push(t), error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map() },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = resultado; this.dice = []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../${u.replace("systems/tormenta13/", "")}`, import.meta.url), "utf8")) })
});
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");

const grito = (nome, custo) => ({ nome, descricao: `Texto de ${nome}.`, xtal_opcao: `barbaro:gritos-de-poder:${nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, "-")}`, xtal_custo: custo });
const arma = (nome, mais = {}) => ({ xarma_nome: nome, xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial, ...mais });
const mod = (origem, tipo, extra, nome) => ({ xmod_origem: origem, xmod_nome: nome, xmod_tipo: tipo, xmod_extra: extra, xmod_fonte: "Classe", xmod_equip: false });
const talento = (nome, mais = {}) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", xtal_reserva: "1", usos_atual: 1, ...mais });
const novo = (nivel = 8, mais = {}) => new TormentaActor({ for_valor: 20, con_valor: 16, pv: 10, pv_temp: 5, rep_class: { a: { xclass_nome: "Bárbaro", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "6" } }, rep_arma: { e: arma("Espada Longa") },
  rep_mods: { f: mod("furia#0", "FOR", 4, "Fúria (em fúria)"), c: mod("furia#1", "CON", 4, "Fúria (em fúria)"), s: mod("suplica#0", "CA", 4, "Súplica (grito)") },
  rep_talento: { furia: { nome: "Fúria 3/dia", xtal_concedido: "barbaro:furia", xtal_reserva: "3", usos_atual: 3 }, suplica: grito("Súplica de Proteção", 3), finalizar: grito("Finalizar", 2), urro: grito("Urro da Vida", 1), berro: grito("Berro Doloroso", 4),
    vinganca: grito("Vingança", 4), dilacerar: grito("Dilacerar", 2), sangue: grito("Sanguinolência", 3), ...mais } });
const f = (a) => a.fonte.rep_talento.furia, situacao = (a) => [f(a).usos_atual, f(a).xtal_estado ?? "", Boolean(f(a).xtal_ativa)];

// Grito fora da fúria: recusado. Entrar: 3 + CON aumentada (5) = 8 rodadas
let a = novo(); await a.usarLinha("talento", "suplica"); assert.match(avisos.at(-1), /só dá para usar em fúria/);
await a.usarLinha("talento", "furia"); assert.deepEqual(situacao(a), [2, "8", true]); assert.ok(a.fonte.rep_mods.f.xmod_equip); assert.match(mensagens.at(-1), /8 rodadas/);
// Gritos: Súplica fica ligada; Urro soma 15 PV temporários aos 5; Finalizar vale um ataque e pode ser cancelado
await a.usarLinha("talento", "suplica"); assert.deepEqual([f(a).xtal_estado, a.fonte.rep_mods.s.xmod_equip], ["5", true]);
await a.usarLinha("talento", "suplica"); assert.match(avisos.at(-1), /já está valendo/);
await a.usarLinha("talento", "urro"); assert.deepEqual([f(a).xtal_estado, a.fonte.pv_temp], ["4", 20]);
await a.usarLinha("talento", "finalizar"); assert.equal(f(a).xtal_estado, "2"); await a.mexerReserva("finalizar", "cancelar"); assert.deepEqual([f(a).xtal_estado, a.fonte.rep_talento.finalizar.xtal_estado], ["4", ""]);
await a.usarLinha("talento", "finalizar"); await a.usarLinha("arma", "e"); assert.equal(a.fonte.rep_talento.finalizar.xtal_estado, "");
await a.usarLinha("talento", "berro"); assert.match(avisos.at(-1), /custa 4 rodada/);
// Última rodada: sai, desliga tudo, tira os PV temporários do grito e cansa
a.fonte.pv = 999; a.montar(); await a.mexerReserva("furia", "rodada"); assert.equal(f(a).xtal_estado, "1"); await a.mexerReserva("furia", "rodada");
assert.deepEqual(situacao(a), [2, "", false]); assert.deepEqual([a.fonte.rep_mods.f.xmod_equip, a.fonte.rep_mods.s.xmod_equip, a.fonte.pv_temp, a.fonte.rep_talento.suplica.xtal_ativa], [false, false, 5, false]);
assert.equal(a.fonte.pv, a.system.ficha.numero("pv_max")); assert.ok(a.condicoesAtivas().has("fatigado")); assert.match(mensagens.at(-1), /Fatigado/);
// Sem usos; no 17º nível não cansa; Encerrar
a.fonte.rep_talento.furia.usos_atual = 0; a.montar(); await a.usarLinha("talento", "furia"); assert.match(avisos.at(-1), /usos de hoje acabaram/); assert.equal(situacao(a)[2], false);
a = novo(17); await a.usarLinha("talento", "furia"); await a.mexerReserva("furia", "encerrar"); assert.ok(!a.condicoesAtivas().has("fatigado")); assert.match(mensagens.at(-1), /Sem fadiga/);
// Combate: uma fúria por encontro; um grito por rodada; Vingança é reação e ataca
const combate = { id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] }; globalThis.game.combats = [combate];
a = novo(); armaEscolhida = "e"; await a.usarLinha("talento", "furia"); await a.usarLinha("talento", "urro"); for (const outro of ["urro", "finalizar", "suplica"]) { await a.usarLinha("talento", outro); assert.match(avisos.at(-1), /já usou um grito nesta rodada/); } assert.equal(f(a).xtal_estado, "7");
combate.round = 2; await a.usarLinha("talento", "finalizar"); await a.mexerReserva("finalizar", "cancelar"); assert.equal(f(a).xtal_estado, "7"); await a.usarLinha("talento", "berro"); assert.equal(f(a).xtal_estado, "3");
combate.round = 3; await a.usarLinha("talento", "berro"); assert.match(avisos.at(-1), /a fúria só tem 3/); combate.round = 1;
a = novo(); await a.usarLinha("talento", "furia"); assert.ok(f(a).xtal_ativa); await a.usarLinha("talento", "urro"); await a.usarLinha("talento", "vinganca"); assert.equal(f(a).xtal_estado, "3"); assert.match(mensagens.at(-1), /Espada Longa/); assert.match(mensagens.at(-2), /Vingança/);
combate.round = 2; await a.usarLinha("talento", "suplica"); assert.equal(f(a).xtal_estado, "0"); assert.ok(f(a).xtal_ativa, "a rodada em andamento vale até o fim");
await a.mexerReserva("furia", "rodada"); assert.equal(f(a).xtal_ativa, false); await a.usarLinha("talento", "furia"); assert.match(avisos.at(-1), /uma vez por encontro/); combate.id = "d"; await a.usarLinha("talento", "furia"); assert.ok(f(a).xtal_ativa); globalThis.game.combats = [];
// Berro com CD 10 + 4 + 5; Dilacerar rola a arma secundária; Sanguinolência usa o último crítico
a = novo(); a.fonte.rep_arma.g = arma("Machadinha", { xarma_dano: "1d6", xarma_secundaria: true }); a.montar(); await a.usarLinha("talento", "furia"); formulas.length = 0; await a.usarLinha("talento", "berro");
assert.ok(formulas.some((x) => /10 \+ floor\(8\/2\) \+ 5/.test(x)), formulas.join(" | ")); assert.match(mensagens.at(-1), /Dano sônico/);
await a.usarLinha("talento", "dilacerar"); assert.match(mensagens.at(-1), /Dano adicional.*Machadinha/s); assert.ok(formulas.at(-1).includes("1d6"), formulas.at(-1));
a._ultimoGolpe = { arma: "Espada Longa", critico: true, dano: 17 }; await a.mexerReserva("furia", "encerrar"); await a.usarLinha("talento", "furia"); await a.usarLinha("talento", "sangue"); assert.match(mensagens.at(-1), /Dano a mais.*17/s);
// Regeneração Raivosa cura ao passar a rodada; Mão dos Titãs dá uma rodada, ou uma fúria de uma rodada sem gastar uso nem cansar
a = novo(8, { r: talento("Regeneração Raivosa"), m: talento("Mão dos Titãs") }); await a.mexerReserva("furia", "critico"); assert.deepEqual(situacao(a), [3, "1/livre", true]);
await a.mexerReserva("furia", "rodada"); assert.deepEqual([a.fonte.pv, situacao(a)[2], a.condicoesAtivas().size], [15, false, 0]);
await a.usarLinha("talento", "furia"); await a.mexerReserva("furia", "critico"); assert.equal(f(a).xtal_estado, "9");
// Transe de Batalha sobe a cada ataque; Imparável tira a condição escolhida e gasta o uso; Brado traz os números
a = novo(12, { t: talento("Transe de Batalha"), i: talento("Imparável"), b: talento("Brado de Batalha") }); await a.usarLinha("talento", "i"); assert.match(avisos.at(-1), /só dá para usar em fúria/); assert.equal(a.fonte.rep_talento.i.usos_atual, 1);
await a.usarLinha("talento", "furia"); await a.usarLinha("arma", "e"); await a.usarLinha("arma", "e"); assert.equal(a.fonte.rep_talento.t.xtal_estado, "2");
await a.mexerReserva("t", "outra"); await a.usarLinha("arma", "e"); assert.equal(a.fonte.rep_talento.t.xtal_estado, "outra"); await a.mexerReserva("t", "zerar"); assert.equal(a.fonte.rep_talento.t.xtal_estado, "");
for (const c of ["cego", "abalado", "pasmo", "caido"]) await a.toggleStatusEffect(c, { active: true }); caixas = { c_cego: { checked: true }, c_pasmo: { checked: true } };
await a.usarLinha("talento", "i"); assert.deepEqual([...a.condicoesAtivas()], ["abalado", "caido"]); assert.match(mensagens.at(-1), /Cego, Pasmo/);
await a.usarLinha("talento", "i"); assert.match(avisos.at(-1), /uso de hoje acabou/);
await a.usarLinha("talento", "b"); assert.match(mensagens.at(-1), /RD\/Aço Rubi/); assert.equal(a.fonte.rep_talento.b.usos_atual, 0);
console.log("furia-na-mesa: ok");
