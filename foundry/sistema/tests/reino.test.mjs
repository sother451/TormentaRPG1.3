/** Aba Progressão: escolha do reino de quem tem Devoto. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { contextoDaProgressao } from "../module/roll20/contexto.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { escolhaDoReino, INFLUENCIAS, REINOS, tendenciaDoReino } from "../module/roll20/reinos.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let n = 0;
function ficha(nomes, mais = {}) {
  const s = { int_valor: 10, rep_mods: {}, rep_talento: {}, rep_class: Object.fromEntries(nomes.map((x, i) => [`c${i}`, { ordem: i + 1, xclass_nome: x, xclasse_nivel: 1 }])), ...mais };
  for (const [k, v] of Object.entries(sincronizacaoDeHabilidades(s, catalogo, { novoId: () => `h${++n}`, apagar: () => ({}) }))) if (typeof v === "object") s.rep_talento[k.split(".").at(-1)] = v;
  return s;
}
const nomes = (s) => escolhaDoReino(s, catalogo).opcoes.map((o) => o.nome).sort();
const NATURAIS = ["Caos", "Dragões", "Mares", "Monstros", "Natureza"];

assert.equal(escolhaDoReino(ficha(["Guerreiro"]), catalogo), null, "sem Devoto não aparece");
for (const c of ["Druida", "Senhor das Feras"]) assert.deepEqual(nomes(ficha([c])), NATURAIS, c);
for (const c of ["Clérigo", "Cruzado"]) assert.equal(nomes(ficha([c])).length, 20, c);
// Tendência pelas influências (Bem / Mal); Paladino só segue Bondosa ou Maligna
const de = (t) => REINOS.filter((r) => tendenciaDoReino(r) === t).sort();
assert.deepEqual(Object.keys(INFLUENCIAS).sort(), [...REINOS].sort());
assert.deepEqual(de("Bondosa"), ["Ambição", "Justiça", "Natureza", "Paz", "Sol", "Vida"]);
assert.deepEqual(de("Maligna"), ["Dragões", "Força", "Guerra", "Monstros", "Morte", "Traição", "Trevas"]);
assert.deepEqual(de("Neutra"), ["Caos", "Conhecimento", "Honra", "Magia", "Mares", "Ressurreição", "Trapaça"]);
assert.deepEqual(nomes(ficha(["Paladino"])), [...de("Bondosa"), ...de("Maligna")].sort());
assert.equal(escolhaDoReino(ficha(["Paladino"], { divindade: "Honra" }), catalogo).aviso, "Honra não é um reino permitido para Paladino");
assert.deepEqual(nomes(ficha(["Paladino", "Druida"])), ["Dragões", "Monstros", "Natureza"], "duas classes com limite: o que serve às duas");
assert.deepEqual(nomes(ficha(["Clérigo", "Druida"])), NATURAIS, "duas classes: vale o limite da que tem");
// Talento comprado por classe sem Devoto: qualquer reino, com as obrigações dele para ler
const comprado = ficha(["Guerreiro"], { rep_talento: { d: { ordem: 1, nome: "Devoto" } }, divindade: "Khalmyr" });
const r = escolhaDoReino(comprado, catalogo);
assert.deepEqual([r.opcoes.length, r.escolhido, r.pendente, r.regras.length > 0], [REINOS.length, "Justiça", false, true]);
assert.match(escolhaDoReino(ficha(["Médico de Salistick"], { rep_talento: { d: { ordem: 1, nome: "Devoto" } } }), catalogo).nota, /não pode ser devoto/);
// Pendente sem reino, com um reino que a classe não permite ou com um nome desconhecido
const estado = (s) => { const x = escolhaDoReino(s, catalogo); return [x.pendente, x.aviso]; };
assert.deepEqual(estado(ficha(["Druida"])), [true, ""]);
assert.deepEqual(estado(ficha(["Druida"], { divindade: "Justiça" })), [true, "Justiça não é um reino permitido para Druida"]);
assert.deepEqual(estado(ficha(["Clérigo"], { divindade: "Fulano" })), [true, '"Fulano" não é um dos 20 reinos']);
// Na aba: conta como pendente, aparece no topo e o bloco abre; escolhido, o bloco fecha com o reino no resumo
const aba = (s) => contextoDaProgressao(s, new FichaRoll20(structuredClone(s)), [], { catalogo }).prog;
const falta = aba(ficha(["Druida"])), feito = aba(ficha(["Druida"], { divindade: "Natureza" }));
assert.equal(falta.pendentes, feito.pendentes + 1);
assert.deepEqual([falta.ganhos[0], falta.blocoDevoto.aberto], [{ onde: "Devoto", texto: "escolha o reino" }, true]);
assert.deepEqual([feito.blocoDevoto.aberto, feito.blocoDevoto.resumo], [false, "Natureza"]);
console.log("reino.test.mjs: todos os testes passaram");
