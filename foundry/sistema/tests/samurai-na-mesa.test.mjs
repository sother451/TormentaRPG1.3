/** Botões do Samurai (documents/actor.mjs) num Foundry simulado: técnicas, Kiai, usos por dia, quadros especiais e talentos. */
import assert from "node:assert/strict";
import fs from "node:fs";

const avisos = [], mensagens = [], formulas = [];
let resultado = 1, armaEscolhida = "", caixas = {}, perguntas = 0;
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
    applications: { api: { DialogV2: { prompt: async (o) => (perguntas++, o.ok.callback)(null, { form: { elements: { custo: { value: "5" }, arma: { value: armaEscolhida }, ...caixas } } }) } } } },
  ui: { notifications: { warn: (t) => avisos.push(t), error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { settings: { settings: new Map(), get: () => "" }, packs: new Map() },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; formulas.push(f); } async evaluate() { this.total = resultado; this.dice = []; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../${u.replace("systems/tormenta13/", "")}`, import.meta.url), "utf8")) })
});
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { FICHA } = await import("../module/roll20/campos.mjs");


const tec = (chave, nome, mais = {}) => ({ nome, descricao: `Texto de ${nome}.`, xtal_opcao: `samurai:tecnicas-do-bushido:${chave}`, xtal_custo: 1, ...mais });
const hab = (chave, nome, usos, mais = {}) => ({ nome, descricao: `Texto de ${nome}.`, xtal_concedido: `samurai:${chave}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const talento = (nome, mais = {}) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", ...mais });
const arma = (nome, mais = {}) => ({ xarma_nome: nome, xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d10", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial, ...mais });
const mod = (origem, tipo, nome) => ({ xmod_origem: origem, xmod_nome: nome, xmod_tipo: tipo, xmod_extra: 0, xmod_habilidade: "@{sab_mod}", xmod_teto: 99, xmod_fonte: "", xmod_equip: false });
const novo = (nivel = 8, mais = {}) => new TormentaActor({ for_valor: 18, des_valor: 14, sab_valor: 20, pv: 10, pv_temp: 0, rep_class: { a: { xclass_nome: "Samurai", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "6" } },
  rep_arma: { k: arma("Katana", { xarma_origem: "ancestral:0" }) }, rep_mods: { d: mod("decisao#0", "Pericias", "Decisão (no próximo teste)"), s: mod("eras#0", "CA", "Sabedoria das Eras (em uso)"), g: mod("kiai#0", "Ataques", "Kiai (nesta rodada)") },
  rep_talento: { energia: hab("mente-sobre-corpo", "Mente sobre o Corpo", 6), ancestrais: hab("arma-ancestrai", "Armas Ancestrais", 2), kiai: hab("grito-kiai", "Grito de Kiai", 6), decisao: hab("decisao-ancestrai", "Decisão dos Ancestrais", 3), olhar: hab("olhar-assustador", "Olhar Assustador"),
    repouso: hab("repouso-lamina", "Repouso da Lâmina"), ossos: tec("ossos-da-montanha", "Ossos da Montanha"), eras: tec("sabedoria-das-eras", "Sabedoria das Eras"), ventos: tec("ventos-de-aco", "Ventos de Aço"), rios: tec("fluir-dos-rios", "Fluir dos Rios"),
    vacuo: tec("ataque-do-vacuo", "Ataque do Vácuo"), garra: tec("garra-do-dragao", "Garra do Dragão"), vulcao: tec("olhar-do-vulcao", "Olhar do Vulcão"), mente: tec("aperfeicoar-a-mente", "Aperfeiçoar a Mente"), ...mais } });
const t = (a, id) => a.fonte.rep_talento[id], energia = (a) => t(a, "energia").usos_atual;

// Fora de combate não há limite por rodada nem cura; Ossos preparada, atacou, acertou: três rodadas
let a = novo(); await a.usarLinha("talento", "ossos"); assert.deepEqual([energia(a), t(a, "ossos").xtal_estado, a.fonte.pv], [5, "1/1/0", 10]); assert.doesNotMatch(mensagens.at(-1), /Repouso da Lâmina=|cura 8/);
await a.usarLinha("talento", "ossos"); assert.match(avisos.at(-1), /já está preparada/); await a.usarLinha("arma", "k"); assert.match(mensagens.at(-1), /Ossos da Montanha/); assert.equal(t(a, "ossos").xtal_estado, "?");
await a.usarLinha("talento", "ossos"); assert.match(avisos.at(-1), /se o último ataque acertou/); await a.mexerReserva("ossos", "acertou"); assert.deepEqual([t(a, "ossos").xtal_ativa, t(a, "ossos").xtal_estado], [true, "3"]);
await a.usarLinha("talento", "eras"); await a.usarLinha("talento", "ventos"); await a.usarLinha("arma", "k"); assert.deepEqual([t(a, "eras").xtal_estado, t(a, "ventos").xtal_estado], ["?", ""]); await a.mexerReserva("eras", "acertou"); assert.ok(a.fonte.rep_mods.s.xmod_equip);
for (let i = 0; i < 3; i++) await a.mexerReserva("energia", "rodada"); assert.deepEqual([t(a, "ossos").xtal_ativa, t(a, "eras").xtal_ativa, a.fonte.rep_mods.s.xmod_equip], [false, false, false]); assert.match(mensagens.at(-1), /Ossos da Montanha, Sabedoria das Eras/);
await a.usarLinha("talento", "eras"); await a.usarLinha("arma", "k"); await a.mexerReserva("eras", "errou"); assert.deepEqual([t(a, "eras").xtal_estado, Boolean(t(a, "eras").xtal_ativa)], ["", false]);
await a.usarLinha("talento", "rios"); assert.deepEqual([energia(a), t(a, "rios").xtal_estado], [1, "10"]); await a.mexerReserva("rios", "encerrar"); assert.equal(t(a, "rios").xtal_ativa, false); await a.usarLinha("talento", "mente"); assert.equal(energia(a), 0); await a.usarLinha("talento", "ventos"); assert.match(avisos.at(-1), /custa 1 de energia e só há 0/);
await a.mexerReserva("energia"); assert.equal(energia(a), 3, "ação completa recupera 3");

// Combate: uma técnica por rodada, com a reação; Repouso cura o nível; cancelar devolve tudo
const combate = { id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] }; globalThis.game.combats = [combate];
a = novo(); await a.usarLinha("talento", "ventos"); assert.deepEqual([a.fonte.pv, energia(a)], [18, 5]); await a.usarLinha("talento", "mente"); assert.match(avisos.at(-1), /já usou uma técnica nesta rodada/); await a.mexerReserva("ventos", "cancelar"); assert.deepEqual([a.fonte.pv, energia(a), t(a, "ventos").xtal_estado], [10, 6, ""]);
await a.usarLinha("talento", "mente"); assert.equal(a.fonte.pv, 18); combate.round = 2; await a.usarLinha("talento", "mente"); assert.equal(energia(a), 4);
a = novo(20, { u: talento("União do Corpo e Espada") }); for (const x of ["ossos", "eras", "ventos", "rios", "mente"]) await a.usarLinha("talento", x); assert.equal(energia(a), 1); await a.usarLinha("talento", "mente"); assert.match(avisos.at(-1), /já usou esta técnica/); await a.usarLinha("talento", "garra"); assert.match(avisos.at(-1), /já usou 5 técnicas/);
// Novo Foundry sem combate: ataques e testes das técnicas
globalThis.game.combats = []; a = novo(); armaEscolhida = "k"; caixas = { sim: { checked: true } }; perguntas = 0; formulas.length = 0; await a.usarLinha("talento", "vacuo"); assert.equal(perguntas, 1); assert.ok(formulas.includes("0 - 999"), formulas.join(" | ")); assert.match(mensagens.at(-1), /se acertar, é crítico/); assert.match(mensagens.at(-1), /Katana/);
caixas = {}; formulas.length = 0; await a.usarLinha("talento", "vacuo"); assert.ok(!formulas.includes("0 - 999")); await a.usarLinha("talento", "garra"); assert.equal(perguntas, 2, "uma arma só: não pergunta"); assert.match(mensagens.at(-1), /Fortitude do alvo/); assert.ok(formulas.some((x) => /10 \+ floor\(8\/2\) \+ 5/.test(x)), formulas.join(" | "));

// Decisão: vale no próximo teste de perícia, também no Olhar; cancelar devolve
await a.usarLinha("talento", "decisao"); assert.deepEqual([t(a, "decisao").usos_atual, a.fonte.rep_mods.d.xmod_equip], [2, true]); await a.usarLinha("arma", "k"); assert.ok(t(a, "decisao").xtal_ativa, "ataque não gasta"); await a.rolarBotao(":teste_percepcao"); assert.deepEqual([t(a, "decisao").xtal_ativa, a.fonte.rep_mods.d.xmod_equip], [false, false]);
await a.usarLinha("talento", "decisao"); await a.mexerReserva("decisao", "cancelar"); assert.equal(t(a, "decisao").usos_atual, 2); await a.usarLinha("talento", "decisao"); await a.usarLinha("talento", "olhar"); assert.match(mensagens.at(-1), /Intimidação/); assert.ok(!t(a, "decisao").xtal_ativa);
await a.usarLinha("talento", "decisao"); await a.usarLinha("talento", "vulcao"); assert.match(mensagens.at(-1), /desprevenido/); assert.ok(!t(a, "decisao").xtal_ativa); await a.usarLinha("talento", "decisao"); assert.match(avisos.at(-1), /uso de hoje acabou/);
// Kiai: a rodada inteira; Julgamento de Honra só com ele; Refletir até encerrar
a = novo(10, { j: talento("Julgamento de Honra") }); a.fonte.pv_temp = 2; a.montar(); await a.mexerReserva("j", "honra"); assert.equal(a.fonte.pv_temp, 2); await a.usarLinha("talento", "kiai"); assert.deepEqual([t(a, "kiai").usos_atual, a.fonte.rep_mods.g.xmod_equip], [5, true]);
await a.usarLinha("arma", "k"); assert.match(mensagens.at(-1), /ignora até 10 de RD/); await a.usarLinha("arma", "k"); assert.ok(t(a, "kiai").xtal_ativa); await a.mexerReserva("j", "honra"); assert.equal(a.fonte.pv_temp, 7); await a.usarLinha("talento", "kiai"); assert.match(avisos.at(-1), /já está valendo/);
await a.usarLinha("talento", "ancestrais"); await a.mexerReserva("energia", "rodada"); assert.deepEqual([t(a, "kiai").xtal_ativa, t(a, "ancestrais").xtal_ativa, t(a, "ancestrais").usos_atual], [false, true, 1]); await a.mexerReserva("ancestrais", "encerrar"); assert.equal(t(a, "ancestrais").xtal_ativa, false);

// Andorinha: o primeiro ataque paga, errar não gasta de novo, uma vez por dia; Tempo: seis e mais seis
const especiais = { and: tec("andorinha-reversa", "Andorinha Reversa", { xtal_reserva: "1", usos_atual: 1 }), tempo: tec("o-tempo-fica-parado", "O Tempo Fica Parado", { xtal_reserva: "1", usos_atual: 1 }) };
a = novo(20, structuredClone(especiais)); resultado = 7; formulas.length = 0; await a.mexerReserva("and", "arma:k"); assert.deepEqual([energia(a), t(a, "and").usos_atual, t(a, "and").xtal_ativa], [5, 0, true]); assert.match(mensagens.at(-1), /Dano final: 3 vezes/); assert.ok(formulas.includes("3 * (7 + 7)"), formulas.join(" | "));
await a.mexerReserva("and", "arma:k"); assert.equal(energia(a), 5); await a.mexerReserva("and", "encerrar"); await a.mexerReserva("and", "arma:k"); assert.match(avisos.at(-1), /uso de hoje acabou/);
await a.usarLinha("talento", "tempo"); assert.deepEqual([energia(a), t(a, "tempo").xtal_ativa], [4, true]); assert.equal(mensagens.at(-1).match(/Ataque \d:/g).length >= 6, true); assert.match(mensagens.at(-1), /primeiros 6/); await a.mexerReserva("tempo", "arma:k"); assert.deepEqual([energia(a), t(a, "tempo").xtal_ativa, t(a, "tempo").usos_atual], [4, false, 0]); assert.match(mensagens.at(-1), /outros 6/);
resultado = 1;

// Racha-Pedra: só 1d20 + FOR, guardado para o próximo corpo a corpo; Sombra e Fluir soltam; Respingos rola o ataque
a = novo(16, { r: talento("Golpe Racha-Pedra"), so: hab("sombra-relampago", "Sombra do Relâmpago", 3), f: talento("Fluir as Emoções", { xtal_reserva: "1", usos_atual: 1 }), l: talento("Respingos no Lago") }); a.fonte.rep_arma.arco = arma("Arco longo", { xarma_tipo: "@{ataque_dis}", xarma_habilidade: "@{des_mod}" }); a.montar();
formulas.length = 0; resultado = 19; await a.usarLinha("talento", "r"); assert.deepEqual(formulas, ["1d20 + 4"]); assert.equal(t(a, "r").xtal_estado, "19"); resultado = 1; await a.usarLinha("talento", "r"); assert.match(avisos.at(-1), /já está guardado/); await a.usarLinha("arma", "arco"); assert.equal(t(a, "r").xtal_estado, "19", "arco não gasta");
formulas.length = 0; await a.usarLinha("arma", "k"); assert.equal(t(a, "r").xtal_estado, ""); assert.ok(formulas.some((x) => /19/.test(x) && /1d10/.test(x)), formulas.join(" | ")); await a.usarLinha("talento", "r"); await a.mexerReserva("r", "cancelar"); assert.equal(t(a, "r").xtal_estado, "");
for (const c of ["agarrado", "enredado", "cego", "abalado", "pasmo"]) await a.toggleStatusEffect(c, { active: true }); await a.usarLinha("talento", "so"); assert.deepEqual([...a.condicoesAtivas()], ["cego", "abalado", "pasmo"]); assert.equal(t(a, "so").usos_atual, 2);
caixas = { c_cego: { checked: true }, c_pasmo: { checked: true } }; await a.usarLinha("talento", "f"); assert.deepEqual([...a.condicoesAtivas()], ["abalado"]); assert.equal(t(a, "f").usos_atual, 0); await a.usarLinha("talento", "f"); assert.match(avisos.at(-1), /uso de hoje acabou/);
globalThis.game.combats = [combate]; await a.usarLinha("talento", "l"); assert.match(mensagens.at(-1), /Jogada de ataque/); await a.usarLinha("talento", "l"); assert.match(avisos.at(-1), /só uma vez por rodada/); await a.usarLinha("talento", "so"); await a.usarLinha("talento", "so"); assert.equal(t(a, "so").usos_atual, 1);
console.log("samurai-na-mesa: ok");
