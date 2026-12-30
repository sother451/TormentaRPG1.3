/** Aba Habilidades: Em jogo, Todas, reservas no topo, avisos, filtros e campos do formulário. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Handlebars from "handlebars";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeHabilidades } from "../module/roll20/aba-habilidades.mjs";
import { contextoDaProgressao } from "../module/roll20/contexto.mjs";
import { linhaDeTalento, montarCatalogo, talentoPorId } from "../module/roll20/progressao.mjs";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (n) => JSON.parse(fs.readFileSync(path.join(raiz, `data/${n}.json`), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const racas = ler("racas-indice");
const golpe = (id, vaga, extra) => ({ ...linhaDeTalento(talentoPorId(catalogo, id), vaga), ...extra });

const system = (talentos) => ({ for_valor: 16, con_valor: 14, rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 5, xclasse_bba: "1", xclasse_pv: "5" } }, rep_talento: talentos });
const contexto = (s, op = {}) => {
  const ficha = new FichaRoll20(s);
  const t = ficha.paraTemplate(s);
  const prog = contextoDaProgressao(s, ficha, t.reps.talento, { catalogo, racas, mestre: false, detalhes: {} });
  return { t, prog, aba: abaDeHabilidades(s, ficha, prog.grupos_talento, { catalogo, ...op }) };
};
const s = system({
  e: { ordem: 1, nome: "Conhecimento de Golpe", tipo: "Classe", descricao: "Guerreiro, 1º nível.\nTexto.", xtal_concedido: "guerreiro:conhecimento-golpe", xtal_reserva: "6", usos_atual: 1 },
  u: { ordem: 2, nome: "Usar Armaduras", tipo: "Classe", descricao: "Guerreiro, 1º nível.", xtal_concedido: "guerreiro:usar-armaduras" },
  g: { ordem: 3, ...golpe("opcao:guerreiro:golpes-marciais:aparar", "op-guerreiro-golpes-1-1", { xtal_custo: 2 }) },
  t: { ordem: 4, nome: "Ataque Poderoso", tipo: "Talento", descricao: "Troca <ataque> por dano.", xtal_jogo: "sim" },
  d: { ordem: 5, nome: "Golpe divino (9 Usos)", tipo: "Outro" },
  c: { ordem: 6, nome: "Meu poder", tipo: "Outro", usos_temp: 3, usos_atual: 0 },
  n: { ordem: 7, nome: "", tipo: "Nenhum" }
});
const { t, prog, aba } = contexto(s);
const linha = (id) => aba.todas.grupos.flatMap((g) => g.linhas).find((l) => l.id === id);

// Energia no topo, com quanto resta; a linha dela não repete o contador
assert.deepEqual([aba.reservas.length, aba.reservas[0].nome, aba.reservas[0].atual, aba.reservas[0].maximo, aba.reservas[0].pouco], [1, "Energia", 1, 6, true]);
assert.equal(linha("e").contador, null);
// Em jogo: custo, usos e contagem no nome entram sozinhos; a estrela põe e tira
assert.deepEqual(aba.emJogo.grupos.flatMap((g) => g.linhas).map((l) => l.id).sort(), ["c", "d", "g", "t"]);
assert.equal(aba.lista, "preparadas");
s.rep_talento.g.xtal_jogo = "nao";
assert.ok(!contexto(s).aba.emJogo.grupos.flatMap((g) => g.linhas).some((l) => l.id === "g"));
delete s.rep_talento.g.xtal_jogo;
// Golpe: custo no botão, e avisa quando a energia não dá
assert.deepEqual([linha("g").botao, linha("g").custo, linha("g").semReserva], ["Usar", "2", true]);
assert.match(linha("g").dicaDoBotao, /Desconta 2 de Energia \(restam 1\)/);
// Usos da fórmula; sem usos restantes
assert.deepEqual([linha("c").contador.maximo, linha("c").acabou], [3, true]);
// Passiva: só mostra no chat; o nível vem do texto
assert.deepEqual([linha("u").usavel, linha("u").emJogo, linha("u").detalhe], [false, false, "1º nível"]);
assert.deepEqual(aba.todas.grupos[0].rotulo, "Guerreiro");
// Linha nova nasce aberta para preencher
assert.deepEqual([linha("n").nome, linha("n").aberta, linha("n").editando], ["Sem nome", true, true]);
// Todas as linhas aparecem uma vez
assert.equal(aba.todas.total, 7);
// Só passivas: abre direto em Todas; sem catálogo e sem talento nenhum também abre
assert.equal(contexto(system({ u: s.rep_talento.u })).aba.lista, "conhecidas");
assert.deepEqual([abaDeHabilidades({}, new FichaRoll20({}), {}).todas.total, abaDeHabilidades({}, new FichaRoll20({}), {}).lista], [0, "conhecidas"]);

// Template: cada campo uma vez só no formulário, e todos os da linha editáveis
Handlebars.registerHelper("eq", (x, y) => x === y);
Handlebars.registerHelper("or", (...x) => x.slice(0, -1).some(Boolean));
for (const n of ["progressao", "magias", "estatisticas", "habilidades", "inventario", "personagem", "parametros", "ataques", "companheiro", "regras"]) Handlebars.registerPartial(`systems/tormenta13/templates/actor/${n}.hbs`, n === "habilidades" ? fs.readFileSync(path.join(raiz, "templates/actor/habilidades.hbs"), "utf8") : "");
const html = Handlebars.compile(fs.readFileSync(path.join(raiz, "templates/actor/ficha-roll20.hbs"), "utf8"))({ ...t, ...prog, aba_habilidades: aba, editavel: true, ui: { aba: "habilidade", detalhes: {} } });
const nomes = [...html.matchAll(/ name="(system\.rep_talento[^"]*)"/g)].map((m) => m[1]);
assert.equal(new Set(nomes).size, nomes.length, "campo repetido no formulário");
for (const campo of ["nome", "tipo", "descricao", "macro", "usos_atual", "usos_nivel", "usos_habilidade", "usos_temp", "xtal_custo"]) {
  assert.ok(campo in FICHA.repetiveis.talento.salvos && nomes.includes(`system.rep_talento.g.${campo}`), campo);
}
assert.ok(!nomes.includes("system.rep_talento.u.xtal_custo"));
assert.ok(html.includes("Troca &lt;ataque&gt; por dano.") && !html.includes("<ataque>"));
console.log("aba-habilidades: ok");
