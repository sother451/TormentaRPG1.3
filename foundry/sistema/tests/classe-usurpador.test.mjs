/** Usurpador inteiro: criador de essências, contas, limites e talentos (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import * as U from "../module/roll20/essencias.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { resumoDaMagia } from "../module/roll20/bonus-de-magias.mjs";
import { sincronizacaoDePm } from "../module/roll20/conjuracao.mjs";
import { abaDeMagias } from "../module/roll20/aba-magias.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 2, car: 0, sab: 0, int: num(s, "int_mod") } })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
/** Usurpador com SAB 18 (+4). */
function montar(nivel, lista = [], mais = {}) {
  const s = { sab_valor: 18, int_valor: 10, con_valor: 14, pv: 10, pv_temp: 0, rep_pms: { p: { xpm_classe: "usurpador", xpm_tradicao: "Divina", xpm_nivel: nivel, xpm_base: 3, xpm_habilidade: "@{sab_mod}", xpm_hab_auto: "@{sab_mod}", xpm_pmnivel: "2", xpm_atual: 10 } }, rep_mods: {}, rep_talento: {}, rep_arma: {}, rep_class: { a: { ordem: 1, xclass_nome: "Usurpador", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "usurpador").talentos.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s);
  return sincronizar(sincronizar(s));
}
const usosMax = (s, nome) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === nome)[0]; return f.numero("max_usos", f.linha("talento", id)); };

const ficha = (s) => new FichaRoll20(s), GARRA = { id: "g", nome: "Garras de lobo", monstro: "Lobo", nd: "1", ataques: [{ nome: "Garra", tipo: "cac", dano: "1d6+1", dtipo: "corte", margem: 20, mult: 2, teste: "" }], efeitos: [] };
const SOPRO = { id: "s", nome: "Sopro", nd: "7", area: "cone de 9m", ataques: [{ nome: "", tipo: "area", dano: "6d6", dtipo: "fogo", margem: 20, mult: 2, teste: "Reflexos reduz à metade" }], efeitos: [] };
const PELE = { id: "p", nome: "Pele de pedra", nd: "3", ataques: [], efeitos: [{ alvo: "CA", valor: "+3", quais: "" }, { alvo: "re", valor: "10", quais: "fogo, frio" }, { alvo: "voo", valor: "12", quais: "" }, { alvo: "cura", valor: "2", quais: "" }, { alvo: "imune", valor: "", quais: "sono" }] };
const com = (lista, mais = {}) => ({ essencias: JSON.stringify({ lista, ...mais }) }), contas = (s) => U.contasDasEssencias(s, ficha(s)), painel = (s) => U.painelDasEssencias(s, ficha(s)), carta = (s, id) => painel(s).lista.find((x) => x.id === id);
const ligar = (s, ...ids) => { s.magias_ativas = JSON.stringify(ids.map((id) => ({ ...U.novaEssenciaAtiva(s, U.estadoDasEssencias(s).lista.find((x) => x.id === id)), id: `a${id}` }))); return sincronizar(s); };

// Ciclo pelo ND, como na tabela do Furto de Essência; o custo é o ciclo
assert.deepEqual(["0", "0.5", "1", "2", "3", "4", "5", "18", "19", "20", "21", "30"].map(U.cicloDoNd), [0, 0, 1, 1, 2, 2, 3, 9, 10, 10, 10, 10]);
assert.deepEqual([1, 2, 3, 5, 18, 19, 20].map((n) => U.ndMaximo(montar(n))), [2, 2, 4, 6, 18, 20, 20]); assert.equal(U.ndMaximo(montar(20, ["Anátema"])), 30);
assert.deepEqual([U.custoDaEssencia(GARRA), U.custoDaEssencia({ ...GARRA, nd: "0.5" }), U.custoDaEssencia({ nd: "9", ev: true }, 15), U.custoDaEssencia({ nd: "9", ev: true }, 14)], [1, 0, 2, 5], "ciclo 0 é como truque"); assert.deepEqual([U.custoDaEssencia({ nd: "0", ev: true }), U.custoDaEssencia({ nd: "1", ev: true }), U.pvDaAutofagia(montar(9), { ciclo: 0 })], [0, 1, 0], "o que custa algo nunca desce de 1");

// PE, CD, limite de conhecidas, ataque com SAB
for (const [n, pe, cd, sabe, atq] of [[1, 7, 14, 4, 5], [5, 15, 16, 6, 9], [10, 25, 19, 9, 14], [20, 45, 24, 14, 24]]) { const s = montar(n, [], com([GARRA])), f = ficha(s); assert.deepEqual([f.numero("xpm_total", f.linha("pms", "p")), contas(s).cd, painel(s).limite, contas(s).ataque.cac], [pe, cd, sabe, atq], `nível ${n}`); }
{ const s = montar(20, ["Anátema"]); aplicar(s, sincronizacaoDePm(s, cat, op, (c) => num(s, c))); const f = ficha(s); assert.deepEqual([f.numero("xpm_total", f.linha("pms", "p")), painel(s).limite], [83, 28]); s.rep_talento = {}; aplicar(s, sincronizacaoDePm(s, cat, op, (c) => num(s, c))); assert.equal(s.rep_pms.p.xpm_pmnivel, "2", "volta sem o talento"); }
assert.equal(num(montar(20, ["Tempos de Mudança"]), "sab_mod") - num(montar(20), "sab_mod"), 2);

// Dano: só o do monstro até o 9º; Chama Interior soma SAB no 10º, também na cura
{ const d = (n, l = GARRA.ataques[0], t = []) => U.contaDoAtaque(l, contas(montar(n, t))); assert.deepEqual([d(9).dano, d(10).dano, d(10, { tipo: "cura", dano: "2d8" }).dano], ["1d6+1", "1d6+1 + 4", "2d8 + 4"]); assert.deepEqual([d(12).margem, d(12, undefined, ["Colheita Sombria"]).margem, d(12, undefined, ["Colheita Sombria"]).mult], [20, 19, 3]); assert.equal(d(9, { tipo: "cac", dano: "agarra o alvo" }).texto, "agarra o alvo"); assert.equal(d(9, { tipo: "area", dano: "4d6" }).rola, false);
  const m = U.macroDoAtaque(GARRA, GARRA.ataques[0], contas(montar(10))); assert.match(m, /1d20cs>20 \+ 14/); assert.match(m, /\(1d6\+1 \+ 4\)\*\$\[\[3\]\]/); const s = U.macroDoAtaque(SOPRO, SOPRO.ataques[0], contas(montar(7))); assert.doesNotMatch(s, /1d20/); assert.match(s, /\[\[6d6\]\] de fogo.*Reflexos reduz à metade, CD 17.*cone de 9m/); }
// Conduite e Desalmado são botões
{ const T = ["Conduite de Alma", "Desalmado"], s = montar(12, T, com([GARRA])), l = montar(12, T, com([GARRA], { cond: true })); assert.deepEqual([contas(l).ataque.cac - contas(s).ataque.cac, contas(l).conduite], [3, 3]); assert.equal(contas(montar(12, [], com([GARRA], { cond: true }))).conduite, 0); l.magias_ativas = JSON.stringify([{ ...U.habilidadeAtiva(l, "desalmado"), id: "d" }]); assert.equal(contas(l).cd - contas(s).cd, 3); assert.equal(num(l, "magia_cd"), num(s, "magia_cd"), "só as essências"); }

// Criador: campos, linhas, valores inválidos
{ let s = montar(5, [], com([U.essenciaNova("a", "ataque"), U.essenciaNova("b", "area"), U.essenciaNova("c", "efeito")])); const passo = (id, c, v) => { s = { ...s, essencias: U.escreverEssencias(U.mudarEssencia(s, id, c, v)) }; }, x = (id) => U.estadoDasEssencias(s).lista.find((y) => y.id === id);
  passo("a", "nome", "Mordida"); passo("a", "ataques.0.dano", "2d6"); passo("a", "ataques.0.mult", "3"); passo("a", "nd", "99"); passo("a", "conc", true); passo("a", "inexistente", "x"); passo("a", "ataques.7.dano", "x"); passo("a", "ataques.0.inventado", "x"); assert.deepEqual([x("a").nome, x("a").ataques[0].dano, x("a").ataques[0].mult, x("a").nd, x("a").conc], ["Mordida", "2d6", 3, "1", true]); assert.equal("inexistente" in x("a") || "inventado" in x("a").ataques[0], false);
  s = { ...s, essencias: U.escreverEssencias(U.mudarLinhas(s, "a", "mais.efeitos")) }; s = { ...s, essencias: U.escreverEssencias(U.mudarLinhas(s, "a", "mais.ataques")) }; assert.deepEqual([x("a").ataques.length, x("a").efeitos.length], [2, 1]); s = { ...s, essencias: U.escreverEssencias(U.mudarLinhas(s, "a", "menos.ataques.0")) }; assert.equal(x("a").ataques[0].nome, ""); assert.deepEqual([x("b").ataques[0].tipo, x("c").efeitos.length], ["area", 1]); assert.equal(U.escreverEssencias({ lista: [], obs: false }), ""); assert.deepEqual(U.estadoDasEssencias({ essencias: "{quebrado" }), { lista: [] }); }

// Ativa: 1 minuto, 1 hora no 15º; concentração só se marcada; os efeitos somam na ficha
{ const s = montar(5, [], com([PELE])), antes = num(s, "CA"), nova = U.novaEssenciaAtiva(s, PELE); assert.deepEqual([nova.rodadas, nova.conc, nova.ciclo], [10, false, 2]); assert.deepEqual([U.novaEssenciaAtiva(montar(15), PELE).duracao, U.novaEssenciaAtiva(s, { ...PELE, conc: true }).duracao, U.novaEssenciaAtiva(s, PELE, { surto: true }).rodadas], ["1 hora", "Concentração, até 1 minuto", null]);
  ligar(s, "p"); assert.equal(num(s, "CA") - antes, 3); assert.match(resumoDaMagia(JSON.parse(s.magias_ativas)[0], s).texto, /\+3 CA.*RE 10 fogo.*RE 10 frio.*imune a sono.*voo 12m.*cura acelerada 2/); assert.match(JSON.stringify(efeitosDeDefesa(s, () => 0, { classes: cat.classes, talentos: cat.talentos, opcoes: cat.opcoes })), /"valor":10,"tipo":"fogo"/); s.magias_ativas = ""; sincronizar(s); assert.equal(num(s, "CA"), antes); }

// Metamagia, Surto, Sifão, Tempos de Mudança
{ const L = [GARRA, { ...GARRA, id: "h", nome: "Mordida" }, PELE, SOPRO]; assert.equal(U.escolhasAoAtivar(montar(4, [], com(L)), GARRA), null); const s = montar(8, ["Surto de Essência", "Sifão de Poder"], com(L)), c = (o, x = SOPRO) => U.contaDaAtivacao(s, x, o); assert.deepEqual([c({}).gasto, c({ metas: ["ampliar"] }).gasto, c({ metas: ["mutavel"], vira: ["g", "h"] }).gasto, c({ modo: "surto" }).gasto, c({ modo: "surto" }, GARRA).gasto], [4, 5, 6, 2, 1]); assert.deepEqual(c({ metas: ["mutavel"], vira: ["g", "h"] }).vira, ["g"]);
  assert.equal(U.escolhasAoAtivar(s, PELE).modos.length, 2, "sem duas ativas não há Sifão"); ligar(s, "g", "h"); const sif = U.escolhasAoAtivar(s, PELE).modos.at(-1)[0]; assert.equal(sif, "sifao:ag:ah"); assert.deepEqual([c({ modo: sif }, PELE).gasto, c({ modo: sif }, PELE).sai], [0, ["ag", "ah"]]); assert.equal(U.escolhasAoAtivar(s, SOPRO).modos.some(([v]) => v.startsWith("sifao")), false, "só um ciclo acima"); assert.deepEqual(U.escolhasAoAtivar(s, GARRA).outras.map(([id]) => id), ["h"], "mesmo ciclo ou menor");
  const t = montar(20, ["Tempos de Mudança"], com(L)), livre = U.contaDaAtivacao(t, SOPRO, { metas: ["ampliar", "mutavel", "camuflar", "dupla"], vira: ["g", "p"] }); assert.deepEqual([livre.gasto, livre.vira], [4, ["g", "p"]]); assert.match(livre.notas.join(), /\+12m.*24 horas.*Essência Dupla/); }

// Painel: Evolução, limite, Glutão, ND acima, usos e talentos
{ const muitas = Array.from({ length: 8 }, (_, i) => ({ ...GARRA, id: `x${i}` })); assert.equal(painel(montar(5, [], com(muitas))).passou, true); const s = montar(15, [], com([{ ...GARRA, ev: true }, SOPRO])); assert.deepEqual([painel(s).contam, painel(s).evoluidas, carta(s, "g").custo], [1, 1, 1]); assert.match(carta(montar(5, [], com([SOPRO])), "s").alto, /ND 7 passa do seu máximo \(ND 6\)/); assert.deepEqual([carta(montar(1, [], com([GARRA])), "g").glutao, carta(montar(9, [], com([GARRA])), "g").glutao], [1, 4]);
  const T = ["Autofagia", "Resistência Lendária", "Devorar", "“Professor” de Monstros"], t = montar(16, T, com([PELE])); assert.deepEqual([usosMax(t, "Autofagia"), usosMax(t, "Resistência Lendária"), U.curaDeDevorar(t), U.quantasDaLendaria(t), U.pvDaAutofagia(t, { ciclo: 3 }), U.pvDaAutofagia(montar(9), { ciclo: 3 })], [3, 1, 12, 2, 12, 6]); assert.match(painel(t).notas.join(), /até 5 criaturas ganham \+2/); assert.deepEqual([4, 8, 12, 16, 20].map((n) => U.curaDeDevorar(montar(n))), [3, 6, 9, 12, 15]);
  const aba = abaDeMagias(s, ficha(s), { catalogo: cat }); assert.deepEqual([aba.lista, aba.soEssencias, aba.reservas[0].sigla], ["essencias", true, "PE"]); assert.equal(U.painelDasEssencias({ rep_class: { a: { xclass_nome: "Ladino", xclasse_nivel: 5 } } }, ficha(s)), null);
  assert.equal(s.rep_talento && Object.values(s.rep_talento).some((x) => /Desalmado/.test(x.nome)), false); const d = ligar(montar(16, [], com([GARRA])), "g"); assert.ok(descansoLongo(d, ficha(d)).update, "descansa sem erro"); }
console.log("classe-usurpador: ok");
