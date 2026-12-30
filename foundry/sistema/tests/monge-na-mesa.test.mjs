/** Botões do Monge (documents/actor.mjs) num Foundry simulado: Chi, Ensinamentos, limites da rodada e do combate, Defender e talentos. */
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

const ens = (chave, nome, custo, mais = {}) => ({ nome, descricao: `Texto de ${nome}.`, xtal_opcao: `monge:ensinamentos-do-monasterio:${chave}`, xtal_concedido: `monge:ensinamentos-do-monasterio:${chave}`, xtal_custo: custo, ...mais });
const hab = (chave, nome, usos, mais = {}) => ({ nome, descricao: `Texto de ${nome}.`, xtal_concedido: `monge:${chave}`, ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const talento = (nome, usos = 0, mais = {}) => ({ nome, macro: "&{template:default} {{name=@{nome}}}", ...(usos ? { xtal_reserva: String(usos), usos_atual: usos } : {}), ...mais });
const SEIS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];
const novo = (nivel = 20, mais = {}, chi = nivel) => new TormentaActor({ for_valor: 14, des_valor: 18, con_valor: 14, sab_valor: 20, pv: 50, pv_temp: 0, rep_class: { a: { xclass_nome: "Monge", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" } },
  rep_arma: { p: { ordem: 1, xarma_nome: "Ataque Desarmado", xarma_origem: "desarmado", xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_extra: "0", macro_texto: FICHA.repetiveis.arma.salvos.macro_texto.inicial } },
  rep_mods: Object.fromEntries(SEIS.map((a, n) => [`x${n}`, { xmod_origem: `expl#${n}`, xmod_nome: "Explosão de Chi (em uso)", xmod_tipo: a, xmod_extra: 6, xmod_equip: false }])),
  rep_talento: { chi: hab("ensinamento-monasterio", "Ensinamentos do Monastério", chi), touro: ens("investida-do-touro", "Investida do Touro", 1), sol: ens("chute-do-sol-nascente", "Chute do Sol Nascente", 1), rajada: ens("rajada-de-golpes", "Rajada de Golpes", 2), serp: ens("rastejar-da-serpente", "Rastejar da Serpente", 2),
    garca: ens("danca-da-garca", "Dança da Garça", 3), tigre: ens("punho-do-tigre-branco", "Punho do Tigre Branco", 3), pontos: ens("pontos-de-pressao", "Pontos de Pressão", 4), olho: ens("olho-do-tigre", "Olho do Tigre", 4), garras: ens("garras-do-dragao", "Garras do Dragão", 5), expl: ens("explosao-de-chi", "Explosão de Chi", 5), ...mais } });
const t = (a, id) => a.fonte.rep_talento[id], chi = (a) => t(a, "chi").usos_atual, usar = (a, id) => a.usarLinha("talento", id), estado = (a, id) => String(t(a, id).xtal_estado ?? "");
const combate = { id: "c", round: 1, started: true, combatants: [{ actorId: "ator" }] };
globalThis.game.combats = [];

// Preparado: errou, continua valendo; causou dano, cura e se gasta
let a = novo(8); await usar(a, "tigre"); assert.equal(chi(a), 5); await usar(a, "tigre"); assert.match(avisos.at(-1), /já está preparado/);
await a.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /Punho do Tigre Branco/); assert.match(estado(a, "tigre"), /^\?/); await usar(a, "tigre"); assert.match(avisos.at(-1), /se o último ataque causou dano/);
await a.mexerReserva("tigre", "nao-causou"); assert.match(estado(a, "tigre"), /^1/); await a.usarLinha("arma", "p"); a.fonte.pv = 10; a.montar(); await a.mexerReserva("tigre", "causou"); assert.deepEqual([a.fonte.pv, estado(a, "tigre"), chi(a)], [19, "", 5], "metade do nível 4 + SAB 5");
// Garça: gasta no primeiro ataque; Touro: causou, rola a manobra; Serpente: só o texto
await usar(a, "garca"); await a.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /todas as criaturas adjacentes/); assert.equal(estado(a, "garca"), "");
a = novo(8, { ao: talento("Ao Chão") }); await usar(a, "touro"); await a.usarLinha("arma", "p"); formulas.length = 0; await a.mexerReserva("touro", "causou"); assert.match(mensagens.at(-1), /Derrubar/); assert.match(mensagens.at(-1), /começar a manobra de agarrar/); assert.ok(formulas.some((f) => /^1d20/.test(f) && /\+ ?4\b/.test(f)), formulas.join(" | "));
await a.mexerReserva("ao", "manobra:Agarrar"); assert.match(mensagens.at(-1), /Agarrar/); await usar(a, "serp"); assert.match(mensagens.at(-1), /Texto de Rastejar/); assert.equal(chi(a), 5);
// Sol: o desconto espera o próximo ensinamento; cancelar devolve tudo
await usar(a, "sol"); await a.usarLinha("arma", "p"); await a.mexerReserva("sol", "causou"); assert.deepEqual([t(a, "sol").xtal_ativa, estado(a, "sol"), chi(a)], [true, "", 4]); await usar(a, "tigre"); assert.deepEqual([chi(a), t(a, "sol").xtal_ativa], [2, false]);
await a.mexerReserva("tigre", "cancelar"); assert.deepEqual([chi(a), t(a, "sol").xtal_ativa, estado(a, "tigre")], [4, true, ""]);
await usar(a, "rajada"); assert.equal(chi(a), 3); assert.match(mensagens.at(-1), /ataque adicional/); await usar(a, "pontos"); assert.match(avisos.at(-1), /custa 4 de Chi e só há 3/);
// Pontos de Pressão: margem e multiplicador entram na rolagem
a = novo(12); formulas.length = 0; await usar(a, "pontos"); await a.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /margem de ameaça e multiplicador \+2/); await a.mexerReserva("pontos", "causou"); assert.equal(estado(a, "pontos"), "");
// Olho do Tigre: uma habilidade só, nunca passa do que perdeu
a = novo(12); a.fonte.for_temp = -2; a.fonte.con_temp = -5; a.montar(); await usar(a, "olho"); await a.usarLinha("arma", "p"); escolhido = "con"; resultado = 4; await a.mexerReserva("olho", "causou"); assert.deepEqual([a.fonte.con_temp, a.fonte.for_temp], [-1, -2]);
a.fonte.con_temp = 0; a.montar(); await usar(a, "olho"); await a.usarLinha("arma", "p"); await a.mexerReserva("olho", "causou"); assert.equal(a.fonte.for_temp, 0); resultado = 1;

// Combate: um por rodada; o que não causou dano se perde com a rodada; Expelir a Dor acumula de 3 em 3
globalThis.game.combats = [combate]; a = novo(8, { dor: talento("Expelir a Dor") }); a.fonte.pv = 10; a.montar(); await usar(a, "touro"); assert.equal(a.fonte.pv, 10); await usar(a, "serp"); assert.match(avisos.at(-1), /já usou um Ensinamento nesta rodada/);
combate.round = 2; await usar(a, "rajada"); assert.deepEqual([estado(a, "touro"), a.fonte.pv, chi(a)], ["", 19, 5], "1 + 2 de Chi: SAB 5 + metade do nível 4"); assert.doesNotMatch(mensagens.at(-1), /Investida do Touro/);
combate.round = 3; await usar(a, "tigre"); assert.equal(a.fonte.pv, 28); await a.mexerReserva("tigre", "cancelar"); assert.deepEqual([a.fonte.pv, chi(a)], [19, 5]); await usar(a, "sol"); assert.equal(chi(a), 4, "cancelar libera a rodada");
combate.round = 4; await a.usarLinha("arma", "p"); assert.equal(estado(a, "sol"), "", "não causou dano na rodada: perde");
// Garras e Explosão: uma vez por combate, até o fim dele; os PV voltam ao máximo
a = novo(16, { mov: talento("Movimentos Contínuos") }); const maximo = a.system.ficha.numero("pv_max"); combate.round = 5; await usar(a, "expl"); assert.equal(a.system.ficha.numero("sab_mod"), 8); a.fonte.pv = a.system.ficha.numero("pv_max"); a.montar(); assert.ok(a.fonte.pv > maximo);
combate.round = 6; await usar(a, "garras"); await usar(a, "garras"); assert.match(avisos.at(-1), /já está valendo/); await a.mexerReserva("garras", "encerrar"); combate.round = 7; await usar(a, "garras"); assert.match(avisos.at(-1), /só uma vez por combate/);
await a.mexerReserva("chi", "fim-combate"); assert.deepEqual([t(a, "expl").xtal_ativa, a.fonte.pv, estado(a, "chi")], [false, maximo, ""]); assert.match(mensagens.at(-1), /Explosão de Chi/); await usar(a, "garras"); assert.ok(t(a, "garras").xtal_ativa);
combate.id = "d"; combate.round = 1; await a.usarLinha("arma", "p"); assert.equal(t(a, "garras").xtal_ativa, false, "outro combate: terminou");
// Armamentos da Ordem: dois diferentes; Força Interior e Defender até o próximo turno
a = novo(20, { arm: talento("Armamentos da Ordem", 1), forca: hab("forca-interior", "Força Interior") }); await usar(a, "arm"); assert.deepEqual([t(a, "arm").xtal_ativa, estado(a, "arm"), t(a, "arm").usos_atual], [true, "10", 0]); await usar(a, "touro"); await usar(a, "touro"); assert.match(avisos.at(-1), /já está preparado/); await usar(a, "tigre"); await usar(a, "serp"); assert.match(avisos.at(-1), /dois Ensinamentos/);
assert.ok(t(a, "forca").xtal_ativa); await a.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /a até 9m/); assert.deepEqual([estado(a, "touro")[0], estado(a, "tigre")[0]], ["?", "?"]);
await a.defender(); assert.ok(a.condicoesAtivas().has("defendendo")); assert.match(mensagens.at(-1), /Sem ataques de oportunidade/); await a.mexerReserva("chi", "rodada"); assert.deepEqual([a.condicoesAtivas().has("defendendo"), t(a, "forca").xtal_ativa, estado(a, "arm"), estado(a, "touro")], [false, false, "9", ""]);
for (let i = 0; i < 9; i++) await a.mexerReserva("chi", "rodada"); assert.equal(t(a, "arm").xtal_ativa, false);
// Reações enquanto se defende: contra-ataque e Chi até o máximo
a = novo(12, { lut: talento("Lutador Elusivo"), fer: talento("Ferroe como Abelha"), kar: talento("Karma Bom", 1) }); await usar(a, "lut"); assert.match(avisos.at(-1), /só depois de usar Defender/);
a.fonte.rep_mods.d = { xmod_origem: "cond:defendendo#0", xmod_tipo: "CA", xmod_extra: 4, xmod_equip: true }; t(a, "chi").usos_atual = 11; a.montar(); await a.mexerReserva("lut", "contra"); assert.match(mensagens.at(-1), /Lutador Elusivo/);
await a.mexerReserva("fer", "atingido"); assert.equal(chi(a), 12); await a.mexerReserva("fer", "atingido"); assert.equal(chi(a), 12); assert.match(avisos.at(-1), /no máximo \(12\)/); await usar(a, "kar"); assert.equal(t(a, "kar").usos_atual, 1, "cheio: não gasta o uso"); t(a, "chi").usos_atual = 9; a.montar(); await usar(a, "kar"); assert.deepEqual([chi(a), t(a, "kar").usos_atual], [12, 0]);
// Integridade, Meditação, Tolerância, Sentir o Chi, 15 nas resistências e Ataque Atordoante
globalThis.game.combats = []; a = novo(13, { int: hab("integridade-corporal", "Integridade Corporal", 1), med: hab("meditacao-guiada", "Meditação Guiada", 10), sen: hab("sentir-chi", "Sentir o Chi"), tol: talento("Alta Tolerância", 1), qui: talento("Auto-Perfeição"), ato: talento("Ataque Atordoante", 6) });
a.fonte.pv = 1; a.montar(); await usar(a, "int"); assert.deepEqual([a.fonte.pv, t(a, "int").usos_atual], [Math.min(66, a.system.ficha.numero("pv_max")), 0]); await usar(a, "int"); assert.match(avisos.at(-1), /uso de hoje acabou/);
await usar(a, "med"); await a.mexerReserva("chi", "rodada"); await a.mexerReserva("chi", "rodada"); await a.mexerReserva("med", "encerrar"); assert.deepEqual([t(a, "med").usos_atual, t(a, "med").xtal_ativa], [8, false]); await a.mexerReserva("chi", "rodada"); assert.equal(t(a, "med").usos_atual, 8);
for (const c of ["atordoado", "cego", "surdo", "pasmo"]) await a.toggleStatusEffect(c, { active: true }); caixas = { c_cego: { checked: true }, c_pasmo: { checked: true } }; await usar(a, "tol"); assert.deepEqual([[...a.condicoesAtivas()], chi(a), t(a, "tol").usos_atual], [["atordoado", "surdo"], 12, 0], "12º nível: duas; atordoado não está na lista");
escolhido = "20"; formulas.length = 0; await usar(a, "sen"); assert.match(formulas[0], /^1d20.*- 20$/); assert.match(mensagens.at(-1), /condições que as afetam/); formulas.length = 0; await a.mexerReserva("qui", "quinze:vontade"); assert.match(formulas[0], /^15 \+/);
await usar(a, "ato"); assert.equal(t(a, "ato").usos_atual, 5); await a.mexerReserva("ato", "cancelar"); assert.equal(t(a, "ato").usos_atual, 6); await usar(a, "ato"); await a.usarLinha("arma", "p"); assert.match(mensagens.at(-1), /Ataque Atordoante/); assert.ok(formulas.some((f) => /^10 \+/.test(f))); assert.equal(estado(a, "ato"), "");
assert.equal(JSON.stringify(avisos).includes("undefined"), false); assert.equal(mensagens.some((m) => /undefined|NaN|@\{/.test(m)), false);
console.log("monge-na-mesa: ok");
