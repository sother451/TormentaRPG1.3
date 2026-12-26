/** Aba Progressão: blocos com escolha a fazer nascem abertos; os já escolhidos, fechados e com resumo. */
import assert from "node:assert/strict";
import { marcarBlocos } from "../module/roll20/blocos.mjs";

const feita = (nome) => ({ escolhido: { nome } }), aberta = () => ({ escolhido: null });
const montar = (detalhes = {}) => marcarBlocos({
  raca: { nome: "Humanos", pendentes: 0, campos: [{ rotulo: "+4", escolhido: "FOR" }], escolhas: [], tamanhos: [] }, racial: [feita("Corrida")], devoto: [],
  classes: [{ nome: "Guerreiro", vagas: [], opcoes: [{ chave: "opcoes:guerreiro:golpes", titulo: "Golpes Marciais", feitas: 2, vagas: [feita("Aparar"), aberta(), feita("Finta")] },
    { chave: "opcoes:guerreiro:posturas", titulo: "Posturas", feitas: 1, vagas: [feita("Defensiva")] }] }],
  niveis: [{ nivel: 2, vagas: [], atributo: { escolhido: "" } }, { nivel: 1, vagas: [feita("Vitalidade"), { escolhido: null, opcional: true }] }]
}, { gasto: 4, total: 4, sobra: 0, excedeu: false }, detalhes);

const p = montar();
assert.deepEqual([p.raca.bloco.aberto, p.raca.bloco.resumo], [false, "+4 FOR · Corrida"]);
assert.deepEqual(p.niveis.map((n) => [n.bloco.aberto, n.bloco.faltam, n.bloco.resumo]), [[true, 1, ""], [false, 0, "Vitalidade"]]);
const [golpes, posturas] = p.classes[0].opcoes;
assert.deepEqual([p.classes[0].bloco.aberto, golpes.bloco.aberto, posturas.bloco.aberto], [true, true, false]);
// Lista com escolha nova: só ela à vista; as antigas ficam recolhidas
assert.deepEqual([golpes.novas.length, golpes.feitasAntes.length, golpes.blocoFeitas.aberto, golpes.blocoFeitas.resumo], [1, 2, false, "Aparar · Finta"]);
assert.deepEqual([posturas.novas.length, posturas.feitasAntes.length], [1, 0]);

// O jogador abriu um bloco antigo e fechou um pendente: fica assim ao redesenhar
const q = montar({ "bloco:nivel:1:feito": true, "bloco:nivel:2:falta": false });
assert.deepEqual(q.niveis.map((n) => n.bloco.aberto), [false, true]);
// Terminou o bloco: a marca de quando faltava não vale mais e ele fecha
const r = marcarBlocos({ devoto: [], classes: [], niveis: [{ nivel: 2, vagas: [], atributo: { escolhido: "CON" } }] }, null, { "bloco:nivel:2:falta": true });
assert.deepEqual([r.niveis[0].bloco.aberto, r.niveis[0].bloco.resumo], [false, "+1 CON"]);
// Perícias: passar do limite abre o bloco com o aviso
const per = { sobra: 0, excedeu: true };
marcarBlocos({ devoto: [], classes: [], niveis: [] }, per);
assert.deepEqual([per.bloco.aberto, per.bloco.aviso], [true, "passou do limite"]);
console.log("blocos.test.mjs: todos os testes passaram");
