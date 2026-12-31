/** Ninja inteiro: níveis 1 a 20, Inteligência no ataque e na CA, truques e talentos (tabela aprovada pelo usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { acaoDoTruque, armaDoNinja, armasDeShuriken, depoisDoTruque, estadoDoNinja, fimDoCombateNinja, impedeTruque, INSTRUMENTOS, linhaDosTruques, quadroDoNinja, rodadaDoNinja, TRUQUES, truquesDisponiveis } from "../module/roll20/ninja.mjs";
import { armaConhecida } from "../module/roll20/guerreiro.mjs";
import { condicoesAnuladas } from "../module/roll20/condicoes.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel) => ({ ordem: 1, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" });
/** Ninja com FOR 14, DES 18, INT 20 (+5). */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 14, des_valor: 18, sab_valor: 12, int_valor: 20, pv: 50, furtividade_treinada: true, rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Ninja", nivel) },
    rep_arma: { a: { ordem: 1, xarma_nome: "Adaga", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d4", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_ataque: 0, xarma_extra: "0" } }, ...mais };
  lista.forEach((x, i) => { const t = daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(sincronizar(s));
}

const com = (s, e) => { linhaDosTruques(s)[1].xtal_estado = JSON.stringify(e); return sincronizar(s); }, num = (s, k2) => new FichaRoll20(s).numero(k2);
const arma = (s, mais = {}, op2) => { const f = new FichaRoll20(s); return bonusDeArma(s, { ...s.rep_arma.a, ...mais }, (h) => f.numero(`${h}_mod`), op2); };
const preparar = (s, ...nomes) => { linhaDosTruques(s)[1].xtal_escolhas = nomes.join("|"); return s; }, parte = (b, nome) => b.partes.find((p) => p.nome.startsWith(nome));
const mods = (s, texto) => Object.values(s.rep_mods).filter((m) => String(m.xmod_nome).startsWith(texto));

/* Os nomes do código são os do site */
const doSite = ler("opcoes-de-classe").ninja["truques-ninja"]; assert.deepEqual(Object.keys(TRUQUES).sort(), doSite.map((o) => slug(o.nome)).sort());
for (const o of doSite) { assert.equal(TRUQUES[slug(o.nome)].nome, o.nome); assert.equal(TRUQUES[slug(o.nome)].nivel, parseInt(o.prerequisito, 10), o.nome); }
for (const nome of INSTRUMENTOS) assert.ok(armaConhecida(nome), nome);
assert.deepEqual(["Cajado de batalha", "Bordão", "Lança montada", "Adaga +1", "Katana"].map((x) => { const y = armaDoNinja({ xarma_nome: x }); return [y.instrumento, y.simples]; }), [[true, true], [false, true], [false, false], [true, true], [false, false]]);

/* Níveis: CA, armadilhas, usos, ação */
const semNinja = num({ ...montar(1), rep_class: {}, rep_talento: {}, rep_mods: {} }, "ca");
for (const [n, ca, arm, usos] of [[1, 0, 0, null], [2, 0, 0, null], [3, 3, 0, null], [4, 4, 0, 6], [6, 5, 0, 6], [7, 5, 2, 6], [10, 5, 2, 6], [11, 5, 4, 6], [12, 5, 4, 6], [15, 5, 6, 6], [16, 5, 6, 6], [19, 5, 8, 6], [20, 5, 8, 6]]) {
  const s = montar(n); assert.equal(num(s, "ca") - semNinja - Math.floor(n / 2), ca, `Esquiva Engenhosa no ${n}º`);
  const a = mods(s, "Sentir Armadilhas"); assert.deepEqual(a.map((m) => [m.xmod_extra, m.xmod_equip]), arm ? Array(3).fill([arm, false]) : [], `armadilhas no ${n}º`);
  assert.equal(linhaDosTruques(s)?.[1].usos_atual ?? null, usos, `usos no ${n}º`);
}
const pesado = sincronizar(Object.assign(montar(8), { armadura_type: "Média", armadura_equipado: true, armadura: "Brunea", armadura_ca: 5 })); assert.match(mods(pesado, "Esquiva Engenhosa")[0].xmod_nome, /desligado/); assert.equal(mods(pesado, "Esquiva Engenhosa")[0].xmod_equip, false);
assert.deepEqual([4, 11, 18].map((n) => acaoDoTruque(montar(n))), ["ação padrão", "ação de movimento", "ação livre"]);

/* Inteligência no ataque: simples e as nove; só quando é maior; o dano não muda */
let s = montar(8); for (const [nome, sim] of [["Adaga", true], ["Bordão", true], ["Kusari-gama", true], ["Katana", false], ["Espada Longa", false]]) assert.equal(Boolean(arma(s, { xarma_nome: nome }).trocaHab), sim, nome);
assert.ok(arma(s, { xarma_nome: "Arco Curto", xarma_tipo: "@{ataque_dis}" }).trocaHab); s.int_valor = 14; assert.ok(!arma(s, { xarma_hab_ataque: "@{des_mod}" }).trocaHab, "DES +4 é melhor que INT +2"); assert.ok(!arma(s).trocaHab, "empate com FOR"); s.int_valor = 20;
let cartao = abaDeAtaques(s, new FichaRoll20(s), {}).armas.find((x) => x.nome === "Adaga"); assert.equal(cartao.ataque, "+13", cartao.contaDoAtaque); assert.match(cartao.contaDoAtaque, /INT \+5/); assert.equal(cartao.dano, "1d4+6");
assert.equal(arma(s, { xarma_nome: "Kusari-gama", xarma_dano: "1d6/1d4" }).dado, "1d6", "arma dupla rola a primeira ponta");

/* Truques: preparados, nível, Mestre Arsenal, um por rodada */
s = preparar(montar(8), "Pipa Ninja", "Toque da Morte", "Bomba de Fumaça"); assert.deepEqual(truquesDisponiveis(s), ["bomba-de-fumaca", "pipa-ninja"], "Toque da Morte é do 16º");
assert.match(impedeTruque(s, "terror-ninja"), /não está preparado/); assert.match(impedeTruque(s, "pipa-ninja", true), /um truque por rodada/); assert.equal(impedeTruque(s, "pipa-ninja"), "");
s = montar(20, ["Mestre Arsenal"]); assert.equal(truquesDisponiveis(s).length, 15); assert.equal(num(s, "int_mod"), 5); assert.equal(linhaDosTruques(s)[1].usos_atual, 25);

/* Efeitos que duram */
s = montar(8); const ca = num(s, "ca"); com(s, { esp: 3 }); assert.equal(num(s, "ca"), ca + 8, "soma com a Esquiva Engenhosa"); com(s, {}); assert.equal(num(s, "ca"), ca); assert.equal(mods(s, "Ilusão").length, 0);
s = montar(8, ["Técnicas Sombrias"]); const furt = num(s, "furtividade"); assert.equal(depoisDoTruque(s, "pipa-ninja").tec, true); com(s, { tec: true }); assert.equal(num(s, "furtividade"), furt + 4);
assert.deepEqual(rodadaDoNinja(com(s, { tec: true, toq: 2, fra: 1, esp: 2, go: true, tro: 1 })), { estado: { tec: false, toq: 1, fra: 0, esp: 2, go: true, tro: 1, pre: false, des: false, tem: false, dem: 0, du: "" }, terminou: ["Atacar os Fracos"] });
assert.deepEqual(fimDoCombateNinja(s).terminou, ["Ilusão dos Espelhos"]); com(s, { dem: 2 }); preparar(s, "Pipa Ninja"); assert.equal(depoisDoTruque(s, "pipa-ninja").du, "pipa-ninja"); com(s, depoisDoTruque(s, "pipa-ninja")); assert.match(impedeTruque(s, "pipa-ninja"), /diferentes/);

/* Golpe Ninja, Premeditado, Símbolos da Morte, Facas, Mestre das Sombras */
s = com(montar(12, ["Premeditado", "Símbolos da Morte", "Truque das Facas"]), { go: true, pre: true }); let r = arma(s);
assert.deepEqual([parte(r, "Golpe Ninja").ataque, parte(r, "Golpe Ninja").dano, parte(r, "Premeditado").ataque, r.dado], [4, 12, 4, "1d6"]); assert.deepEqual(r.ninja, { golpe: true, premeditado: true });
assert.equal(parte(arma(s, { xarma_nome: "Bordão" }), "Premeditado").dano, 2); assert.equal(arma(s, { xarma_nome: "Bordão", xarma_dano: "1d6" }).dado, "", "Bordão não é um dos nove");
assert.equal(parte(arma(s, { xarma_nome: "Shuriken" }), "Premeditado"), undefined, "Shuriken é arremesso"); assert.deepEqual(arma(s, {}, { semGolpe: true }).ninja, {}); assert.equal(parte(arma(s, {}, { ninja: { reacao: true } }), "Golpe Ninja"), undefined);
r = arma(s, { xarma_nome: "Shuriken" }, { ninja: { rajada: true } }); assert.equal(parte(r, "Rajada de Shuriken").dano, 3); assert.equal(parte(r, "Truque das Facas").ataque, 1); assert.equal(parte(arma(s), "Truque das Facas"), undefined);
s = com(montar(20, ["Mestre das Sombras"]), { des: true }); assert.deepEqual(arma(s).extras, [["Mestre das Sombras", "5d6"]]); assert.deepEqual(arma(s, { xarma_nome: "Katana" }).extras, []);

/* Hierarquia do Clã: INT +4 e INT no lugar de CAR; Elusivo */
s = montar(20); const antes = num(s, "diplomacia"), intim = num(s, "atletismo"); const h = montar(20, ["Hierarquia do Clã"]); assert.equal(num(h, "int_mod"), 7); assert.equal(num(h, "diplomacia") - antes, 7 - num(h, "car_mod")); assert.equal(num(h, "atletismo"), intim);
assert.deepEqual(condicoesAnuladas(montar(4, ["Elusivo"])), { desprevenido: "Elusivo" }); assert.deepEqual(condicoesAnuladas(montar(4)), {});

/* Quadro */
assert.equal(quadroDoNinja(montar(3)), null); let q = quadroDoNinja(montar(5)); assert.match(q.vazio, /aba Habilidades/); assert.deepEqual(q.habilidades.map((x) => x.nome), ["Golpe Ninja", "Derrubei: +1 truque"]); assert.equal(q.conta, false);
s = montar(19); s.pv = 0; assert.equal(quadroDoNinja(s).demonio, true); s.pv = 1; assert.equal(quadroDoNinja(s).demonio, false);
s = montar(8); s.rep_arma.z = { ordem: 9, xarma_nome: "Shuriken" }; assert.deepEqual(armasDeShuriken(s), ["z"]);
assert.equal(quadroDoNinja({ rep_talento: {}, rep_class: {} }), null); assert.deepEqual(estadoDoNinja({}), {});
console.log("classe-ninja: ok");
