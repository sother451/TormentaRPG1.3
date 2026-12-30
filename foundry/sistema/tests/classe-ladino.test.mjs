/** Ladino inteiro: níveis 1 a 20, furtivo, usos do dia, perícias, talentos e itens (tabela aprovada pelo usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { depoisDeAtacar, escolherSemPressao, escreverEstado, estadoDoLadino, FURTIVO, impedeFurtivo, linhaDoFurtivo, quadroDoLadino, rodadaDoLadino, serveNoSubmundo, SUBMUNDO, usosDe } from "../module/roll20/ladino.mjs";
import { itensDoSubmundo } from "../module/roll20/conjuracao.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { abaDeParametros } from "../module/roll20/aba-parametros.mjs";
import { macroDeArma } from "../module/roll20/macro.mjs";
import { periciasLiberadas } from "../module/roll20/sem-treino.mjs";
import { FICHA } from "../module/roll20/campos.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel) => ({ ordem: 1, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" });
/** Ladino com DES 18, INT 16 (+3) e uma adaga. */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 14, des_valor: 18, sab_valor: 12, int_valor: 16, pv: 50, furtividade_treinada: true, rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Ladino", nivel) },
    rep_arma: { a: { ordem: 1, xarma_nome: "Adaga", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d4", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_ataque: 0, xarma_extra: "0" } }, ...mais };
  lista.forEach((x, i) => { const t = daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(sincronizar(s));
}
const com = (s, e) => { linhaDoFurtivo(s)[1].xtal_estado = escreverEstado(e); return sincronizar(s); };
const arma = (s, mais) => bonusDeArma(s, s.rep_arma.a, undefined, mais), num = (s, c) => new FichaRoll20(s).numero(c);
const tem = (s, id) => Object.values(s.rep_talento).some((t) => t.xtal_concedido === `ladino:${id}`), usos = (s, x) => usosDe(s, x)?.atual ?? null;

/* ---------- Nenhuma habilidade some: "Ataque Furtivo Improvisado" não toma o lugar de "Ataque Furtivo" ---------- */
for (let n = 1; n <= 20; n++) { const s = montar(n); assert.ok(tem(s, "ataque-furtivo"), `furtivo no ${n}º`); assert.equal(tem(s, "ataque-furtivo-improvisado"), n >= 12, `improvisado no ${n}º`); }
for (const [n, ids] of [[5, ["esquiva-sobrenatural"]], [20, ["furia", "esquiva-sobrenatural"]]]) {
  const s = sincronizar({ rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Bárbaro", n) } }), nomes = Object.values(s.rep_talento).map((t) => t.nome);
  for (const id of ids) assert.ok(Object.values(s.rep_talento).some((t) => t.xtal_concedido === `barbaro:${id}`), `Bárbaro ${n}: ${id}`);
  assert.equal(new Set(nomes).size, nomes.length, nomes.join(", "));
}

/* ---------- Ataque Furtivo por nível ---------- */
for (const [n, dados, nivel, limite] of [[1, "1d6", 0, 1], [4, "2d6", 0, 1], [8, "4d6", 0, 1], [11, "6d6", 11, 2], [12, "6d6", 12, 2], [16, "8d6", 16, 2], [20, "10d6", 20, 2]]) {
  const s = montar(n), antes = arma(s); assert.equal(antes.furtivo, null); com(s, { m: "n", ef: "ca" });
  const b = arma(s), q = quadroDoLadino(s);
  assert.deepEqual([b.extras.at(-1), b.dano - antes.dano, q.limite, q.opcoes.length], [["Ataque Furtivo", dados], nivel, limite, n >= 4 ? 3 : 1], `${n}º nível`);
  // O nível fica no golpe (multiplica no crítico); os dados, no Extra (não multiplicam)
  const macro = macroDeArma(FICHA.repetiveis.arma.salvos.macro_texto.inicial, "@{ataque_cac}", { ...b, critico: 19, multiplicador: 2, danoDaArma: "1d4" }), extra = /\{\{Extra=.*?\]\] ?\}\}/.exec(macro)[0];
  assert.ok(extra.includes(dados) && !macro.replace(extra, "").includes(dados)); if (nivel) assert.ok(!extra.includes("(nível)") && macro.includes("Ataque Furtivo (nível)"));
  assert.equal(arma(s, { semGolpe: true }).furtivo, null, "reações não gastam o furtivo");
}
assert.match(arma(com(montar(4), { m: "n", ef: "desloca" })).texto, /Golpe Incapacitante=.*deslocamento 3m menor por 1 minuto.*1 hora/);

/* ---------- Limite da rodada, erro, improvisado ---------- */
{ const s = montar(11); com(s, { m: "n", ef: "ca" }); com(s, depoisDeAtacar(s)); assert.deepEqual([estadoDoLadino(s).m, estadoDoLadino(s).ef, impedeFurtivo(s)], ["n", "ca", ""], "fica ligado");
  com(s, rodadaDoLadino(s).estado); assert.deepEqual([estadoDoLadino(s).m, estadoDoLadino(s).ef], ["n", "ca"], "e passa de turno ligado"); assert.match(arma(s).texto, /até 2 acertos por rodada/); }
{ const s = montar(12); assert.equal(usos(s, "ladino:ataque-furtivo-improvisado"), 3); com(s, { m: "i" }); com(s, depoisDeAtacar(s)); assert.ok(!estadoDoLadino(s).m, "improvisado já foi"); assert.match(impedeFurtivo(s, true), /uma vez por rodada/); assert.equal(impedeFurtivo(s), ""); }
assert.match(impedeFurtivo(montar(11), true), /12º/);

/* ---------- Usos do dia ---------- */
for (const [n, rolamento, marcados, dado] of [[4, 1, 1, "1d4"], [8, 2, 3, "1d8"], [16, 3, 5, "1d12"]]) {
  const s = montar(n, ["Rolamento Defensivo", "Dados Marcados"]);
  assert.deepEqual([usos(s, "talento:rolamento-defensivo"), usos(s, "talento:dados-marcados")], [rolamento, marcados]); assert.match(JSON.stringify(quadroDoLadino(s).habilidades), new RegExp(dado));
}
assert.equal(usos(montar(8), SUBMUNDO), 3, "INT 16"); assert.equal(usos(montar(8, [], { int_valor: 8 }), SUBMUNDO), 1, "mínimo 1"); assert.deepEqual([usos(montar(15), "ladino:rolar-o-dado"), usos(montar(16), "ladino:rolar-o-dado")], [null, 3]);

/* ---------- Perícias ---------- */
for (const [n, v] of [[2, 2], [5, 2], [6, 4], [10, 6], [14, 8], [18, 10]]) {
  const linhas = Object.values(montar(n).rep_mods).filter((m) => /contra armadilhas/.test(m.xmod_nome));
  assert.deepEqual([linhas.map((m) => m.xmod_tipo), linhas.map((m) => m.xmod_extra), linhas.some((m) => m.xmod_equip)], [["Pericias", "Resistencias", "CA"], [v, v, v], false], `Sentir Armadilhas no ${n}º`);
}
const aba = (s) => abaDeParametros(s, new FichaRoll20(s), { pericias_liberadas: periciasLiberadas(s) });
{ const s = montar(4); assert.equal(escolherSemPressao(s), null); const [, m] = Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === "ladino:maestria-em-pericia"); m.xtal_escolhas = "Furtividade|Conhecimento: Arcano"; s.conhecimento_treinada = true;
  s.rep_conhecimento = { c: { xconhecimento_nome: "Arcano" }, d: { xconhecimento_nome: "Geografia" } }; const p = aba(s);
  assert.deepEqual(p.pericias.filter((x) => x.fixo).map((x) => [x.id, x.fixo]), [["furtividade", 10]]); assert.deepEqual(p.especialidades.find((x) => x.secao === "conhecimento").linhas.map((l) => l.fixo), [10, null]); }
{ const antes = montar(20), s = montar(20, ["O Mestre de Tudo"]);
  assert.equal(num(s, "int") - num(antes, "int"), 4); assert.equal(num(s, "furtividade") - num(antes, "furtividade"), 10, "nível inteiro no lugar da metade");
  assert.equal(num(s, "acrobacia") - num(antes, "acrobacia"), 10 + 13, "não treinada vira treinada"); assert.equal(num(s, "ladinagem") - num(antes, "ladinagem"), 23);
  assert.ok(aba(s).pericias.every((p) => p.fixo === 15 && p.bonus !== "—")); { const f = new FichaRoll20(s); assert.equal(f.numero("max_usos", f.linha("talento", usosDe(s, SUBMUNDO).id)), 5, "INT 20"); } }

/* ---------- Talentos no ataque ---------- */
{ const s = montar(12, ["Oportunista", "Sanguinário", "Faça sua Sorte", "Ácido como meu Humor"]), antes = arma(s); assert.ok(!Object.values(s.rep_mods).some((m) => /Oportunista/.test(m.xmod_nome)));
  com(s, { op: true }); assert.deepEqual([arma(s).ataque - antes.ataque, arma(s).dano - antes.dano], [3, 3]);
  com(s, { fin: 2, des: true }); assert.deepEqual([arma(s).margem, arma(s).mult], [antes.margem + 1, antes.mult + 1]);
  com(s, { m: "n", ven: true }); assert.equal(arma(s).extras.at(-1)[1], "6d6r1"); assert.match(arma(s).texto, /CD do veneno aumenta em 4/); }
{ const s = montar(8); com(s, { fin: 2, des: true }); assert.ok(!estadoDoLadino(com(s, depoisDeAtacar(s))).des, "sem Sorria, só o próximo ataque"); }
{ const s = montar(8, ["Sorria"]); com(s, { fin: 2, des: true }); com(s, depoisDeAtacar(s)); assert.ok(estadoDoLadino(s).des); com(s, rodadaDoLadino(s).estado); assert.deepEqual([estadoDoLadino(s).des, quadroDoLadino(s).ativos[0].rodadas], [true, 1]); const r = rodadaDoLadino(s); assert.deepEqual([escreverEstado(r.estado), r.terminou], ["", ["finta"]]); }
{ const s = montar(20, ["Assassino Frontal"]); com(s, { m: "i", imp: 2 }); assert.deepEqual([quadroDoLadino(s).dano, quadroDoLadino(s).limite, usos(s, "ladino:ataque-furtivo-improvisado"), impedeFurtivo(s, true)], ["10d8+20", 4, 6, ""]); }
{ const s = montar(20, ["Sobre o véu da Noite"]), sem = num(montar(20), "furtividade"); assert.equal(num(s, "furtividade") - sem, 10); com(s, depoisDeAtacar(s)); assert.equal(num(s, "furtividade"), sem, "atacou: visível"); com(s, rodadaDoLadino(s).estado); assert.equal(num(s, "furtividade") - sem, 10);
  com(s, { vis: "eu" }); com(s, rodadaDoLadino(s).estado); assert.equal(num(s, "furtividade"), sem, "suprimiu por vontade: continua visível"); }

/* ---------- Espada da Sutileza ---------- */
{ const s = montar(8, [], { rep_itens: { i: { xitem_nome: "Espada da sutileza", xitem_tipo: "itemMagico", xitem_equipado: true, ordem: 1 } } }); Object.assign(s.rep_arma.a, { xarma_nome: "Espada da Sutileza", xarma_origem: "i" });
  const antes = arma(s); com(s, { m: "n" }); assert.deepEqual([antes.magica?.situacoes[0].marcada, arma(s).magica?.situacoes[0].marcada, arma(s).ataque - antes.ataque, arma(s).dano - antes.dano], [false, true, 3, 3]); }

/* ---------- Negócios do Submundo ---------- */
{ const compendio = ler("magias"), s = montar(8), lista = itensDoSubmundo(s, compendio); assert.equal(lista.length, 36); assert.ok(lista.every((m) => m.ciclo <= 3)); assert.ok(lista.some((m) => m.nome === "Reflexos")); assert.ok(!lista.some((m) => m.nome === "Invisibilidade"));
  const arcano = itensDoSubmundo(montar(8, ["Trapaceiro Arcano"]), compendio); assert.equal(arcano.length, 61); assert.ok(!serveNoSubmundo(s, { ciclo: 4, alcance: "Pessoal", duracao: "1 hora" })); }

/* ---------- Aba Ataques ---------- */
{ const s = montar(12); com(s, { m: "n", ef: "ca" }); const a = abaDeAtaques(s, new FichaRoll20(s), { catalogo: cat }); assert.equal(a.armas[0].noBotao, "furtivo"); assert.match(a.armas[0].extras, /^6d6 de Ataque Furtivo$/); assert.ok(!a.turno.passar, "o furtivo ligado não conta rodada"); com(s, { imp: 1 }); assert.ok(abaDeAtaques(s, new FichaRoll20(s), { catalogo: cat }).turno.passar); assert.equal(linhaDoFurtivo(s)[1].xtal_concedido, FURTIVO); }
console.log("classe-ladino: ok");
