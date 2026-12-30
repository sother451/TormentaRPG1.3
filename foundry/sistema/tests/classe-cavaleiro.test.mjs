/** Cavaleiro inteiro: níveis 1 a 20, os dois caminhos, orgulhos, aliados, talentos e montaria (regras confirmadas pelo usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { ALIADOS, aliadosAtivos, curaDoAliado, curaDoSangueAzul, estadoDoCavaleiro, fimDoCombateCavaleiro, limiteDeAliados, linhaDoOrgulho, lordeDe, quadroDoCavaleiro, quantasDoCavaleiro, rodadaDoCavaleiro } from "../module/roll20/cavaleiro.mjs";
import { abaDosCompanheiros, linhasDosCompanheiros, montariaDe, mudarCompanheiro } from "../module/roll20/companheiro.mjs";
import { condicoesAnuladas } from "../module/roll20/condicoes.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: f.numero("con_mod"), car: f.numero("car_mod"), sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel) => ({ ordem: 1, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" });
/** Cavaleiro com FOR 14, DES 12, CON 14, CAR 18 (+4). */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 14, des_valor: 12, con_valor: 14, int_valor: 12, sab_valor: 12, car_valor: 18, pv: 50, furtividade_treinada: true, rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Cavaleiro", nivel) },
    rep_arma: { a: { ordem: 1, xarma_nome: "Adaga", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d4", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_ataque: 0, xarma_extra: "0" } }, ...mais };
  lista.forEach((x, i) => { const t = daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(sincronizar(s));
}

const C = "cavaleiro-nobre-vassalo", num = (s, k2) => new FichaRoll20(s).numero(k2), com = (s, e) => { linhaDoOrgulho(s)[1].xtal_estado = JSON.stringify(e); return sincronizar(s); };
const daHab = (s, id) => Object.values(s.rep_talento).find((t) => t.xtal_concedido === `${C}:${id}`), talento = (s, nome) => Object.values(s.rep_talento).find((t) => t.nome === nome && !t.xtal_concedido);
const lorde = (s, qual, pontos = "") => { Object.assign(daHab(s, "entre-cruz-espada"), { xtal_escolhas: qual, xtal_textos: pontos }); return sincronizar(s); };
const orgulho = (s, ...nomes) => { nomes.forEach((nome, i) => { const o = cat.opcoes[C]["orgulho-do-cavaleiro"].find((x) => x.nome === nome); s.rep_talento[`o${i}`] = { ordem: 80 + i, nome, xtal_opcao: `${C}:orgulho-do-cavaleiro:${slug(nome)}`, xtal_custo: 1, descricao: o.texto }; }); return sincronizar(s); };
const arma = (s, mais = {}, op2) => { const f = new FichaRoll20(s); return bonusDeArma(s, { ...s.rep_arma.a, ...mais }, (h) => f.numero(`${h}_mod`), op2); };
const dif = (antes, depois, chaves) => chaves.map((k3) => num(depois, k3) - num(antes, k3));
const defesa = (x) => efeitosDeDefesa(x, (h) => num(x, `${h}_mod`), { classes: cat.classes, opcoes: cat.opcoes, talentos: cat.talentos });

/* Usos do Orgulho e bônus dos efeitos, nível a nível */
for (const [n, usos, bonus, cura] of [[1, 4, 1, "1d8 + 1"], [4, 6, 1, "1d8 + 1"], [6, 7, 2, "3d8 + 3"], [8, 8, 2, "3d8 + 3"], [12, 10, 3, "5d8 + 5"], [16, 12, 3, "5d8 + 5"], [18, 13, 4, "7d8 + 7"], [20, 14, 4, "7d8 + 7"]]) {
  const s = orgulho(montar(n), "Duelo", "Integridade"); assert.equal(num(s, "nivel"), n); assert.equal(Number(linhaDoOrgulho(s)[1].usos_atual), usos, `usos no ${n}º`); assert.equal(curaDoSangueAzul(s), cura);
  const chaves = ["ataque_cac", "ataque_dis", "dano_cac_outros", "ca", "fortitude", "reflexo", "vontade"];
  assert.deepEqual(dif(s, com(structuredClone(s), { due: 10 }), chaves), [bonus, bonus, bonus, 0, 0, 0, 0], `Duelo no ${n}º`);
  assert.deepEqual(dif(s, com(structuredClone(s), { int: true }), chaves), [0, 0, 0, bonus, bonus, bonus, bonus], `Integridade no ${n}º soma com Autoconfiança`);
}
let s = lorde(orgulho(montar(12), "Integridade"), "Lorde Guerreiro"), t = com(structuredClone(s), { int: true }); assert.deepEqual(dif(s, t, ["ca", "fortitude"]), [3, 3], "Integridade soma com o Lorde Guerreiro");
s = montar(12); assert.deepEqual(dif(s, lorde(structuredClone(s), "Lorde Guerreiro"), ["fortitude", "vontade"]), [3, 3]);

/* Autoconfiança e Debaixo da mesma Bandeira */
assert.equal(num(montar(6), "ca") - num(montar(5), "ca"), 5, "6º: ½ nível +1 e CAR 4");
s = montar(3); for (const [ali, v] of [[0, 0], [2, 2], [4, 4], [7, 4]]) assert.equal(num(com(structuredClone(s), { ali }), "iniciativa") - num(s, "iniciativa"), v);

/* Sem Trégua */
for (const [n, ataque, dado] of [[1, 2, ""], [3, 2, ""], [4, 4, "1d6"], [10, 4, "1d6"], [11, 4, "2d6"], [17, 4, "2d6"], [18, 4, "3d6"], [20, 4, "3d6"]]) {
  s = montar(n); const nada = arma(s); com(s, { fla: true }); let a = arma(s); assert.equal(a.ataque - nada.ataque, ataque, `flanqueando no ${n}º`); assert.deepEqual(a.extras, [], "só com o botão"); com(s, { fla: true, tre: true }); a = arma(s); assert.equal(a.ataque - nada.ataque, ataque); assert.deepEqual(a.extras, dado ? [["Sem Trégua", dado]] : []);
  assert.equal(quadroDoCavaleiro(s).botoes.some((b) => /Sem Trégua/.test(b.nome)), Boolean(dado));
  a = arma(s, { xarma_tipo: "@{ataque_dis}" }); assert.deepEqual([a.ataque, a.extras], [0, []], "flanquear é só corpo a corpo");
}

/* Entre a Cruz e a Espada */
assert.equal(lordeDe(montar(7)), ""); for (const n of [8, 12, 16, 20]) { s = montar(n); const g = lorde(structuredClone(s), "Lorde Guerreiro"); assert.equal(num(g, "pv_max") - num(s, "pv_max"), n + 3, `PV de Guerreiro no ${n}º: 20 + 5 por nível, contra 16 + 4`); assert.equal(num(lorde(structuredClone(s), "Lorde Governante"), "pv_max"), num(s, "pv_max")); }
s = montar(8, [], { rep_class: { a: { ...classe("Guerreiro", 1), ordem: 1, xclasse_pv: "5" }, b: { ...classe("Cavaleiro", 8), ordem: 2 } } }); assert.equal(num(lorde(structuredClone(s), "Lorde Guerreiro"), "pv_max") - num(s, "pv_max"), 8, "segunda classe: sem os PV do 1º nível");
assert.ok(defesa(lorde(montar(16), "Lorde Guerreiro")).some((e) => e.grupo === "rd" && e.valor === 10)); assert.ok(!defesa(lorde(montar(16), "Lorde Governante")).some((e) => e.grupo === "rd"));
s = montar(20); t = lorde(structuredClone(s), "Lorde Guerreiro", "Força|Força|Força|Força|Constituição|Destreza"); assert.deepEqual(dif(s, t, ["for", "con", "des", "car"]), [4, 1, 1, 0]);
t = lorde(structuredClone(s), "Lorde Governante", "Carisma|Carisma"); assert.deepEqual(dif(s, t, ["car", "for"]), [2, 0]);
s = lorde(montar(20), "Lorde Governante"); t = lorde(montar(20, ["A onda do Imperador"]), "Lorde Governante"); assert.deepEqual(dif(s, t, ["car", "fortitude"]), [4, 5]);
t = lorde(montar(20, ["A onda do Imperador"]), "Lorde Guerreiro"); assert.deepEqual(dif(lorde(montar(20), "Lorde Guerreiro"), t, ["fortitude"]), [0], "o outro benefício são os idiomas");

/* Aliados: cinco Veteranos diferentes; com Grupo de Apoio, também um Mestre; do mesmo tipo vale o maior */
s = montar(14); const ald = ["soldado", "guardiao", "fortao", "atirador", "assassino", "soldado"]; t = com(structuredClone(s), { ald, ala: [0, 1] }); assert.deepEqual(dif(s, t, ["ataque_cac", "ca"]), [3, 3]);
t = com(structuredClone(s), { ald, ala: [2, 3] }); assert.deepEqual(arma(t).extras, [["Aliado Fortão", "1d8"]]); assert.deepEqual(arma(t, { xarma_tipo: "@{ataque_dis}" }).extras, [["Aliado Atirador", "1d6"]]);
t = com(structuredClone(s), { ald, ala: [4] }); assert.deepEqual([arma(t).ataque, arma(t).extras], [4, [["Aliado Assassino", "2d6"]]]);
assert.equal(aliadosAtivos(com(structuredClone(s), { ald, ala: [5] })).length, 0, "o Mestre só com Grupo de Apoio"); s = montar(16, ["Grupo de Apoio"]); t = com(structuredClone(s), { ald, ala: [0, 5] }); assert.deepEqual(dif(s, t, ["ataque_cac"]), [5]);
assert.deepEqual(curaDoAliado(com(montar(14), { ald: ["curandeiro"], ala: [0] })), { nome: "Aliado Curandeiro", valor: 5 }); assert.equal(com(montar(13), { ald, ala: [0] }) && aliadosAtivos(com(montar(13), { ald, ala: [0] })).length, 0);
assert.deepEqual([9, 10, 15, 16, 19, 20].map(limiteDeAliados), [0, 1, 1, 2, 2, 3]); assert.equal(Object.keys(ALIADOS).length, 7);

/* Talentos */
s = montar(12, ["Lâmina da Guarda"]); assert.deepEqual([arma(s).margem, arma(s).mult, arma(s, { xarma_tipo: "@{ataque_dis}" }).margem], [1, 1, 0]);
s = montar(12, ["Capitão do Reinado", "Costas a Costas"]); assert.deepEqual(dif(s, com(structuredClone(s), { adj: true }), ["ataque_cac", "ataque_dis", "dano_cac_outros", "dano_dis_outros"]), [3, 3, 3, 3]); assert.equal(condicoesAnuladas(s).desprevenido, undefined); assert.equal(condicoesAnuladas(com(s, { adj: true })).desprevenido, "Costas a Costas");
s = montar(8, ["Morte Montada"]); s.rep_arma.a.xarma_dano = "1d8"; assert.notEqual(arma(s).dado, "1d10"); com(s, { mon: true }); assert.equal(arma(s).dado, "1d10"); assert.notEqual(arma(s, { xarma_tipo: "@{ataque_dis}" }).dado, "1d10");
assert.ok(defesa(montar(4, ["Coração de Cavaleiro"])).some((e) => e.tipo === "medo"));
s = montar(20); t = montar(20, ["Proteção do Cavaleiro"]); assert.deepEqual(dif(s, t, ["ataque_cac", "ca", "reflexo", "fortitude", "deslocamento_total"]), [2, 2, 2, 0, 9]); assert.ok(defesa(t).some((e) => e.tipo === "acertos críticos"));
t.magias_ativas = JSON.stringify([{ id: "m1", linha: "x", base: "Velocidade", nome: "Velocidade", mim: true, passos: 0, ciclo: 3, rodadas: 10 }]); sincronizar(t); assert.deepEqual(dif(s, t, ["ca", "deslocamento_total"]), [2, 9], "não soma com a própria magia");
for (const [nome, n, usos] of [["Me Protejam!", 4, 1], ["Me Protejam!", 8, 2], ["Me Protejam!", 16, 3], ["Comandar o Fluxo", 8, 4], ["Liderar pelo Exemplo", 16, 4], ["Vida Longa ao Rei", 4, 1], ["Formação Inquebrável", 20, 1], ["Proteção do Cavaleiro", 20, 1]]) assert.equal(Number(talento(montar(n, [nome]), nome).usos_atual), usos, `${nome} no ${n}º`);
s = montar(4, ["Me Protejam!"], { rep_class: { a: classe("Cavaleiro", 4), b: { ...classe("Guerreiro", 8), ordem: 2 } } }); assert.equal(Number(talento(s, "Me Protejam!").usos_atual), 1, "conta o nível de Cavaleiro");
assert.deepEqual([4, 11, 12, 19, 20].map((n) => quantasDoCavaleiro(montar(n))), [1, 1, 2, 2, 8]);

/* Rodada, fim do combate e descanso */
s = com(montar(12), { due: 2, tre: true }); let r = rodadaDoCavaleiro(s); assert.deepEqual([r.estado.due, r.estado.tre, r.terminou], [1, true, []]); com(s, { due: 1 }); assert.deepEqual(rodadaDoCavaleiro(s).terminou, ["Duelo"]);
r = fimDoCombateCavaleiro(com(s, { due: 3, int: true, mon: true, fla: true, adj: true, ali: 3, mag: "Cura" })); assert.deepEqual([r.terminou, r.estado.mon, r.estado.mag, r.estado.int, r.estado.ali], [["Duelo", "Integridade"], true, "Cura", false, 0]);

/* Montaria: mesmo nível do Cavaleiro; no 10º, metade dos PV dele */
assert.equal(montariaDe(montar(4)), null); s = montar(5); let m = montariaDe(s, { pvMax: 60 });
assert.deepEqual([m.nivel, m.valores.for, m.valores.car, m.tamanho, m.dado, m.deslocamento, m.pvMax, m.ca.total, m.ataque.total, m.dano.total, m.vagasDePericia], [5, 18, 3, "Médio", "1d4", 18, 51, 17, 11, 6, 1]);
assert.equal(montariaDe(montar(10), { pvMax: 101 }).pvMax, 23 + 9 * 7 + 50); assert.equal(montariaDe(montar(8, ["Morte Montada"])).deslocamento, 21);
assert.equal(montariaDe(montar(12, ["Assalto da Cavalaria"])).dado, "1d6"); m = montariaDe(montar(20, ["Proteção do Cavaleiro"])); t = montariaDe(montar(20)); assert.deepEqual([m.ca.total - t.ca.total, m.ataque.total - t.ataque.total, m.deslocamento - t.deslocamento], [2, 2, 9]);
s = montar(16, ["Campeão Equestre"]); const id = linhasDosCompanheiros(s)[0][0]; s.rep_talento[id].xtal_estado = JSON.stringify(mudarCompanheiro(s, "pv2", "7", id)); assert.equal(montariaDe(s).segunda.pv, 7);
s.rep_talento[id].xtal_estado = JSON.stringify(mudarCompanheiro(s, "atr:0", "for", id)); assert.equal(montariaDe(s).valores.for, 19); const u = descansoLongo(s, new FichaRoll20(s)); assert.deepEqual(JSON.parse((u.update ?? u)[`system.rep_talento.${id}.xtal_estado`]), { atr: ["for"] });
const aba = abaDosCompanheiros(montar(15), { sab: 1, pvMax: 120 }); assert.deepEqual([aba.rotulo, aba.lista.length, aba.lista[0].montaria], ["Montaria", 1, true]); assert.match(aba.lista[0].volta, /1 hora/); assert.equal(abaDosCompanheiros(montar(4)), null);

/* Quadro */
assert.equal(quadroDoCavaleiro({ rep_talento: {} }), null); assert.deepEqual(estadoDoCavaleiro({}), {});
const q = quadroDoCavaleiro(com(lorde(orgulho(montar(16, ["Vida Longa ao Rei", "Comandar o Fluxo"]), "Duelo", "Nobreza"), "Lorde Governante"), { adj: true, due: 4, ali: 2 }), { car: 4, carisma: 18 });
assert.deepEqual(q.orgulhos.map((o) => [o.nome, o.ativo]), [["Duelo", true], ["Nobreza", false]]); assert.deepEqual(q.habilidades.map((h) => [h.nome, h.resta]), [["Repetir perícia", "5"], ["Escolher magia divina", "1"], ["Vida Longa ao Rei", "1"], ["Comandar o Fluxo", "4"]]);
assert.deepEqual([q.aliados.length, q.limite, q.iniciativa, q.ativos.length], [5, 2, { valor: 2, bonus: 2 }, 1]); assert.match(q.notas, /ação livre/); assert.equal(quadroDoCavaleiro(montar(2)).iniciativa, null);
console.log("classe-cavaleiro: ok");
