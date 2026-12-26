/** Perícias dadas pela classe: entram marcadas, não contam nas escolhas e saem com a classe. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { contagemDePericias, periciasDadas, sincronizacaoDePericias } from "../module/roll20/pericias.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"));
let n = 0;
const op = { novoId: () => `p${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function sincronizar(s) {
  const update = sincronizacaoDePericias(s, catalogo, op);
  for (const [caminho, valor] of Object.entries(update)) {
    const partes = caminho.replace(/^system\./, "").split("."), u = partes.pop();
    let o = s;
    for (const p of partes) o = o[p] ??= {};
    if (u.startsWith("-=")) delete o[u.slice(2)]; else o[u] = valor;
  }
  assert.deepEqual(sincronizacaoDePericias(s, catalogo, op), {}, "a segunda vez não muda nada");
  return s;
}
const ficha = (classe, nivel = 1, mais = {}) => ({ int_valor: 10, rep_talento: {}, rep_class: { a: { ordem: 1, xclass_nome: classe, xclasse_nivel: nivel } }, ...mais });
const conta = (s) => { const c = contagemDePericias(s, new FichaRoll20(structuredClone(s)), catalogo); return [c.gasto, c.total]; };
const linhas = (s, p) => Object.values(s[`rep_${p}`] ?? {}).map((l) => [l[`x${p}_nome`], l[`x${p}_treinada`] !== false]);

// Todas as classes básicas
for (const c of catalogo.classes.filter((x) => x.categoria === "basica")) {
  const s = sincronizar(ficha(c.nome));
  const [dada] = periciasDadas(s, catalogo);
  assert.equal(s[`${dada.campo}_treinada`], true, c.nome);
  assert.equal(linhas(s, dada.campo).length, c.id === "bardo" ? 3 : 1, c.nome);
  assert.ok(c.id === "bardo" || (dada.nome && !/[()]/.test(dada.nome)), `${c.nome}: ${dada.nome}`);
  assert.deepEqual(conta(s), [0, 4], `${c.nome}: a dada não conta`);
}
// Guerreiro: Conhecimento (Estratégia); trocar para Ladino troca por Ofício (Alquimia)
const s = sincronizar(ficha("Guerreiro"));
assert.deepEqual(linhas(s, "conhecimento"), [["Estratégia", true]]);
s.rep_conhecimento.meu = { ordem: 5, xconhecimento_nome: "Nobreza", xconhecimento_treinada: true };
s.atletismo_treinada = true;
assert.deepEqual(conta(s), [2, 4]);
s.rep_class.a.xclass_nome = "Ladino";
sincronizar(s);
assert.deepEqual([linhas(s, "conhecimento"), linhas(s, "oficio"), s.conhecimento_treinada], [[["Nobreza", true]], [["Alquimia", true]], true], "a escolhida pelo jogador fica");
assert.deepEqual(conta(s), [2, 4]);
const limpo = sincronizar(ficha("Guerreiro"));
limpo.rep_class.a.xclass_nome = "Ladino";
sincronizar(limpo);
assert.deepEqual([linhas(limpo, "conhecimento"), limpo.conhecimento_treinada, limpo.oficio_treinada], [[], false, true]);
// Mesma especialidade na classe nova: a linha continua (com o que estava nela)
const sam = sincronizar(ficha("Guerreiro"));
Object.values(sam.rep_conhecimento)[0].xconhecimento_valor = "2";
sam.rep_class.a.xclass_nome = "Samurai";
sincronizar(sam);
assert.deepEqual([linhas(sam, "conhecimento").length, Object.values(sam.rep_conhecimento)[0].xconhecimento_valor], [1, "2"]);

// Ficha antiga: a linha que já existia é aproveitada, sem repetir, e não some ao trocar de classe
const antiga = sincronizar(ficha("Mago", 3, { rep_class: { a: { ordem: 1, xclass_nome: "Necromante", xclasse_nivel: 3 } }, conhecimento_treinada: true,
  rep_conhecimento: { a: { ordem: 1, xconhecimento_nome: "Arcana" }, b: { ordem: 2, xconhecimento_nome: "História" } } }));
assert.deepEqual([linhas(antiga, "conhecimento").length, conta(antiga)], [2, [1, 4]]);
antiga.rep_class.a.xclass_nome = "Ladino";
sincronizar(antiga);
assert.equal(linhas(antiga, "conhecimento").length, 2);
// Linha solta numa perícia que não estava treinada não vira treinada
const solta = sincronizar(ficha("Guerreiro", 1, { rep_conhecimento: { a: { ordem: 1, xconhecimento_nome: "Nobreza" } } }));
assert.deepEqual([linhas(solta, "conhecimento"), conta(solta)], [[["Nobreza", false], ["Estratégia", true]], [0, 4]]);

// Bardo: as Atuações já escritas são aproveitadas; perícia adicional no 6º nível
const bardo = sincronizar(ficha("Bardo", 6, { atuacao_treinada: true, rep_atuacao: { a: { ordem: 1, xatuacao_nome: "Alaúde" }, b: { ordem: 2, xatuacao_nome: "Canto" } } }));
assert.deepEqual(linhas(bardo, "atuacao").map(([x]) => x), ["Alaúde", "Canto", ""]);
assert.deepEqual(conta(bardo), [0, 5]);
assert.deepEqual(conta(sincronizar(ficha("Bardo", 5))), [0, 4]);
// A do 6º nível é qualquer perícia: a primeira fora da lista gasta uma escolha só
const fora = { sobrevivencia_treinada: true };
assert.deepEqual([conta(sincronizar(ficha("Bardo", 5, { ...fora })))[0], conta(sincronizar(ficha("Bardo", 6, { ...fora })))[0]], [2, 1]);
assert.equal(conta(sincronizar(ficha("Bardo", 6, { ...fora, adestrar_animais_treinada: true })))[0], 3, "a segunda fora da lista gasta duas");

// Multiclasse: a perícia escolhida entra marcada e não conta; liberar a vaga desmarca
const multi = ficha("Guerreiro", 4, { atletismo_treinada: true });
multi.rep_class.b = { ordem: 2, xclass_nome: "Ladino", xclasse_nivel: 1 };
sincronizar(multi);
assert.deepEqual(linhas(multi, "oficio"), [], "a segunda classe não dá a perícia fixa");
multi.rep_talento.x = { nome: "Perícia treinada (Furtividade)", xtal_vaga: "c-ladino-adicional" };
sincronizar(multi);
assert.deepEqual([multi.furtividade_treinada, conta(multi)], [true, [1, 4]]);
multi.rep_talento.x.nome = "Perícia treinada (Conhecimento)";
sincronizar(multi);
assert.deepEqual([multi.furtividade_treinada, linhas(multi, "conhecimento"), conta(multi)], [false, [["Estratégia", true], ["", true]], [1, 4]]);
delete multi.rep_talento.x;
sincronizar(multi);
assert.deepEqual([multi.atletismo_treinada, linhas(multi, "conhecimento")], [true, [["Estratégia", true]]]);
assert.deepEqual(sincronizacaoDePericias({ int_valor: 10 }, catalogo, op), {}, "ficha em branco");
console.log("pericias.test.mjs: todos os testes passaram");
