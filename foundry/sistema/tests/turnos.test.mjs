/** Turnos do combate: o que conta no começo do turno, o fim do combate, a aba Parâmetros (condições), a aba Regras e o ataque da outra mão. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, escolhido = "", armaEscolhida = "", caixas = {}, perguntas = 0;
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
    applications: { api: { DialogV2: { prompt: async (o) => (perguntas++, o.ok.callback)(null, { form: { elements: { custo: { value: "5" }, arma: { value: armaEscolhida }, escolha: { value: escolhido }, ...caixas } } }) } } } },
  ui: { notifications: { warn: (t) => avisos.push(t), error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map() },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = resultado; this.dice = []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../${u.replace("systems/tormenta13/", "")}`, import.meta.url), "utf8")) })
});
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");
const { turnosQueComecaram, jaContado } = await import("../module/roll20/turnos.mjs");
const { listaDeCondicoes } = await import("../module/roll20/condicoes.mjs");
const { regrasDaWiki, REGRAS_DA_WIKI } = await import("../module/roll20/ataques-por-turno.mjs");
const { abaDeAtaques } = await import("../module/roll20/aba-ataques.mjs");
const igual = assert.deepEqual;

/* Quem começou o turno, com 3 combatentes */
const quem = (a, b) => turnosQueComecaram({ round: a[0], turn: a[1] }, { round: b[0], turn: b[1] }, 3).map((x) => `${x.round}.${x.turn}`);
igual([quem([0, null], [1, 0]), quem([1, 0], [1, 1]), quem([1, 2], [2, 0]), quem([2, 0], [2, 1])], [[], [], ["2.0"], ["2.1"]], "a 1ª rodada não conta");
igual([quem([2, 1], [2, 0]), quem([3, 0], [2, 2]), quem([2, 1], [2, 1])], [[], [], []], "voltar não conta");
igual([quem([2, 0], [3, 0]), quem([2, 0], [2, 2])], [["2.1", "2.2", "3.0"], ["2.1", "2.2"]], "quem foi pulado conta");
igual([quem([2, 0], [90, 0]).length < 5, turnosQueComecaram({ round: 1, turn: 0 }, { round: 2, turn: 0 }, 0)], [true, []]);
igual([jaContado("c:3", "c:3"), jaContado("c:3", "c:2"), jaContado("c:3", "c:4"), jaContado("c:3", "d:1"), jaContado("", "c:2")], [true, true, false, false, false]);

/* Personagem com três classes: tudo conta de uma vez, e uma vez só por turno */
const combate = { id: "c", round: 2, started: true, combatants: [{ actorId: "ator" }] }; globalThis.game.combats = [combate];
const SAM = "samurai:tecnicas-do-bushido:", MON = "monge:ensinamentos-do-monasterio:", GUE = "guerreiro:golpes-marciais:";
const ator = new TormentaActor({ for_valor: 16, con_valor: 14, sab_valor: 16, pv: 10, pv_temp: 0, rep_mods: {},
  rep_class: { a: { xclass_nome: "Bárbaro", xclasse_nivel: 12, xclasse_bba: "1", xclasse_pv: "6" }, b: { xclass_nome: "Monge", xclasse_nivel: 4, xclasse_bba: "0.75", xclasse_pv: "4" } },
  rep_arma: { p: { ordem: 1, xarma_nome: "Ataque Desarmado", xarma_origem: "desarmado", xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_extra: "0" } },
  rep_talento: { fur: { nome: "Fúria", xtal_concedido: "barbaro:furia", xtal_ativa: true, xtal_estado: "3" }, reg: { nome: "Regeneração Raivosa" }, kiai: { nome: "Grito de Kiai", xtal_concedido: "samurai:grito-kiai", xtal_ativa: true, xtal_estado: "1" },
    ossos: { nome: "Ventos", xtal_opcao: `${SAM}olhar-do-vulcao`, xtal_ativa: true, xtal_estado: "3" }, blo: { nome: "Bloqueio de Escudo", xtal_opcao: `${GUE}bloqueio-de-escudo`, xtal_ativa: true }, inv: { nome: "Investida do Touro", xtal_opcao: `${GUE}investida-do-touro`, xtal_ativa: true, xtal_estado: "1/1" },
    chi: { nome: "Ensinamentos", xtal_concedido: "monge:ensinamento-monasterio", xtal_reserva: "4", usos_atual: 4 }, gar: { nome: "Garras do Dragão", xtal_opcao: `${MON}garras-do-dragao`, xtal_ativa: true }, tig: { nome: "Punho", xtal_opcao: `${MON}punho-do-tigre-branco`, xtal_estado: "1/3/0/0/c:1" }, maq: { nome: "Máquina de Guerra", xtal_estado: "2" } } });
const t = (id) => ator.fonte.rep_talento[id];
await ator.defender(); assert.ok(ator.condicoesAtivas().has("defendendo")); assert.ok(ator.emCombate);
await ator.comecarTurno("c:2");
const pv = ator.fonte.pv; assert.ok(pv > 10, "cura por turno da fúria");
igual([t("fur").xtal_estado, t("kiai").xtal_ativa, t("ossos").xtal_estado, t("blo").xtal_ativa, t("inv").xtal_ativa, t("gar").xtal_ativa, t("tig").xtal_estado, ator.condicoesAtivas().has("defendendo")], ["2", false, "2", false, true, true, "", false]);
for (const nome of ["Grito de Kiai", "Bloqueio de Escudo", "Defender"]) assert.match(mensagens.at(-1), new RegExp(nome));
assert.equal(mensagens.filter((m) => /novo turno/.test(m)).length, 1, "uma mensagem só");
await ator.comecarTurno("c:2"); igual([t("fur").xtal_estado, ator.fonte.pv], ["2", pv], "o mestre voltou e avançou: não conta de novo");
await ator.comecarTurno("c:3"); igual([t("fur").xtal_estado, t("inv").xtal_ativa, t("ossos").xtal_estado], ["1", false, "1"]);
await ator.comecarTurno("c:4"); igual([t("fur").xtal_ativa, t("ossos").xtal_ativa], [false, false]);
await ator.encerrarCombate(); igual([t("gar").xtal_ativa, t("maq").xtal_estado], [false, ""]); assert.match(mensagens.at(-1), /Garras do Dragão/);
const antes = mensagens.length; await ator.encerrarCombate(); await ator.comecarTurno(); assert.equal(mensagens.length, antes, "nada em uso: sem mensagem");

/* Botões só quando servem: no combate do Foundry a ficha conta sozinha */
const turno = (s, emCombate) => abaDeAtaques(s, new FichaRoll20(structuredClone(s)), { emCombate }).turno;
t("blo").xtal_ativa = true; ator.montar();
igual([turno(ator.fonte, false).passar, turno(ator.fonte, true).passar, turno(ator.fonte, true).emCombate], [true, false, true]); t("blo").xtal_ativa = false; assert.equal(turno(ator.fonte, false).passar, false);

/* Outra mão: só o dado, com o mesmo ataque */
formulas.length = 0; await ator.atacarComOutraMao("p"); assert.match(mensagens.at(-1), /só o dado da arma/);
const dano = formulas.find((f) => /1d6/.test(f)); assert.ok(dano && !/[+]\s*[1-9]/.test(dano.slice(dano.indexOf("1d6"))), dano); assert.ok(formulas.some((f) => /1d20 \+/.test(f)));

/* Condições na aba Parâmetros e atalhos da aba Regras */
const lista = listaDeCondicoes(["cego"]); igual([lista.length, lista.filter((c) => c.ativa).map((c) => c.id), lista.find((c) => c.id === "desprevenido").via], [25, ["cego"], "Cego"]);
const regras = regrasDaWiki(), site = fs.readFileSync(new URL("../data/condicoes.json", import.meta.url), "utf8"); igual([regras.length, regras.at(-1).links.length], [REGRAS_DA_WIKI.length + 1, JSON.parse(site).length]);
assert.ok(regras.flatMap((r) => r.links).every((l) => /^https:\/\/sother451\.github\.io\/TormentaRPG1\.3\/(combate|condicoes)\/#[a-z-]+$/.test(l.url)));
assert.equal(mensagens.some((m) => /undefined|NaN|@\{/.test(m)), false);
console.log("turnos: ok");
