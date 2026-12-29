/** Aba Inventário: topo, À mão, Tudo, filtros, botões e campos do formulário. */
import assert from "node:assert/strict";
import fs from "node:fs";
import Handlebars from "handlebars";
import { abaDeInventario } from "../module/roll20/aba-inventario.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { achadaNaForja, linhaForjada, receitaVazia } from "../module/roll20/forja.mjs";
import { textoDeHtml } from "../module/roll20/do-item.mjs";
import { atualizacaoDeEquipar, linhaDeInventario, sincronizacaoDasDescricoes } from "../module/roll20/inventario.mjs";
import { sincronizacaoDasPecas } from "../module/roll20/itens-magicos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const igual = assert.deepEqual, raiz = new URL("../", import.meta.url);
const ler = (n) => JSON.parse(fs.readFileSync(new URL(`data/${n}.json`, raiz), "utf8"));
const doCompendio = (arquivo, nome) => linhaDeInventario(ler(arquivo).find((i) => i.name === nome));
let n = 0;
const op = { novoId: () => `n${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
const aplicar = (s, u) => { for (const [k, v] of Object.entries(u)) { const p = k.split(".").slice(1), fim = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (fim.startsWith("-=")) delete o[fim.slice(2)]; else o[fim] = v; } return s; };
const aba = (s, mais) => abaDeInventario(s, new FichaRoll20(s), mais);
const varinha = linhaForjada({ ...receitaVazia("varinha"), ciclo: 1, magia: achadaNaForja("Enfeitiçar Pessoa").id });

const s = { for_valor: 14, ts: 120, rep_itens: {
  p: { ordem: 1, xitem_nome: "Poção de Cura", xitem_qtd: 2, xitem_peso: 0.5 },
  v0: { ordem: 2, xitem_nome: "Poção de Voo", xitem_qtd: 0 },
  l: { ordem: 3, ...doCompendio("armas", "Lança") },
  c: { ordem: 4, ...doCompendio("armaduras", "Cota de Malha") },
  a: { ordem: 5, ...doCompendio("itens-magicos", "Itens de Atributo +2/+4/+6") },
  k: { ordem: 6, ...doCompendio("itens-magicos", "Cajado da Cura"), xitem_pm: "10" },
  w: { ordem: 7, ...varinha },
  e: { ordem: 8, ...linhaForjada({ ...receitaVazia("arma"), base: "Espada Longa", bonus: 1, nome: "Presa" }) },
  o: { ordem: 9, xitem_nome: "Corda <15m>", xitem_qtd: 1, xitem_peso: 5, xitem_descricao: "Cânhamo." }
} };
for (const id of ["l", "c", "e"]) aplicar(s, atualizacaoDeEquipar(s, id, true, op));
aplicar(s, sincronizacaoDasPecas(s, op));
const t = aba(s), linha = (id) => t.tudo.grupos.flatMap((g) => g.linhas).find((l) => l.id === id);

/* Grupos na ordem certa, e tudo aparece uma vez */
igual(t.tudo.grupos.map((g) => [g.rotulo, g.linhas.map((l) => l.id).join(" ")]), [["Armas", "l e"], ["Armaduras e escudos", "c"], ["Varinhas, cajados e itens de poder", "k w"], ["Acessórios mágicos", "a"], ["Consumíveis", "p v0"], ["Outros itens", "o"]]);
igual(t.tudo.total, 9);
/* À mão: equipados, os que guardam PM e consumíveis com quantidade */
igual([t.lista, t.aMao.linhas.map((l) => l.id).join(" ")], ["preparadas", "l e c k w p"]);
igual(["l", "e", "c", "k", "w", "a", "p", "o"].map((id) => linha(id).detalhe), ["Arma", "Arma forjada", "Armadura", "Cajado mágico", "Varinha forjada", "Acessório mágico", "Consumível", ""]);
/* Números de arma e armadura comuns, e o que cada linha oferece */
igual([linha("l").resumo, linha("c").resumo], ["1d6, crítico 20/x2", "CA +4, Máx DES +3, penalidade −2"]);
igual([linha("l").ataques.map((x) => x.rotulo), linha("e").ataques.length, linha("k").ataques.length], [["Atacar"], 1, 0]);
assert.ok(s.rep_arma[linha("l").ataques[0].id].xarma_nome.includes("Lança"));
igual(["l", "w", "p", "o", "a"].map((id) => [linha(id).equipavel, linha(id).usavel]), [[true, false], [false, false], [false, true], [false, true], [true, false]]);
igual([linha("a").faltam.length, linha("a").aviso], [2, "Escolha o valor e o atributo."]);
igual([linha("k").cargas.pm, linha("k").cargas.pouco, linha("w").magias.map((m) => `${m.nome} ${m.custo}`)], [10, true, ["Enfeitiçar Pessoa 1 PM"]]);
igual([linha("p").peso, linha("v0").nenhum], ["1", true]);

/* Topo: dinheiro, carga e vagas */
igual(t.moedas.map((m) => [m.rotulo, m.valor]), [["T$", 120], ["TP", 0], ["TO", 0], ["TL", 0]]);
igual([t.carga.livre, t.carga.maximo, t.carga.aviso, t.vagas.usadas, t.vagas.limite], ["70", "140", "", 0, 4]);
const pesado = (peso) => aba({ ...s, peso_temp: peso }).carga;
igual([pesado(70).aviso, pesado(70).pesada, pesado(200).aviso, pesado(200).parte], ["Carga pesada: seu deslocamento diminui 3m.", true, "Passou do máximo que você carrega.", 100]);

/* Vazio, linha nova e filtros */
igual([aba({}).tudo.total, aba({}).lista, aba({}).filtros.length], [0, "conhecidas", 0]);
const nova = aba({ rep_itens: { x: { ordem: 1, xitem_qtd: 1 } } }).tudo.grupos[0].linhas[0];
igual([nova.nome, nova.aberta, nova.editando], ["Sem nome", true, true]);
igual(t.filtros.map((f) => f.chave), ["tipo", "estado"]);
assert.ok(linha("w").busca.includes("enfeiticar pessoa"));

/* Template: cada campo uma vez só no formulário, texto escapado e todos os botões ligados na ficha */
Handlebars.registerHelper("eq", (x, y) => x === y);
Handlebars.registerHelper("or", (...x) => x.slice(0, -1).some(Boolean));
const compilar = (arquivo) => Handlebars.compile(fs.readFileSync(new URL(`templates/actor/${arquivo}`, raiz), "utf8"));
const desenhar = (dados, mestre) => compilar("inventario.hbs")({ aba_inventario: dados, mestre });
const html = desenhar(t, true), nomes = [...html.matchAll(/ name="([^"]+)"/g)].map((m) => m[1]);
igual(new Set(nomes).size, nomes.length);
for (const c of ["xitem_nome", "xitem_qtd", "xitem_peso", "xitem_descricao"]) assert.ok(c in FICHA.repetiveis.itens.salvos && nomes.includes(`system.rep_itens.o.${c}`), c);
for (const c of ["ts", "tp", "to", "tl", "peso_temp"]) assert.ok(nomes.includes(`system.${c}`), c);
assert.ok(html.includes("Corda &lt;15m&gt;") && !html.includes("<15m>"));
assert.ok(html.includes('data-campo="system.rep_itens.k.xitem_pm"') && !desenhar(t, false).includes('data-campo="system.rep_itens.k.xitem_pm"')); // só o mestre muda os PM
const ficha = fs.readFileSync(new URL("module/sheets/ficha-roll20.mjs", raiz), "utf8");
const acoes = new Set([...html.matchAll(/data-action="(\w+)"/g)].map((m) => m[1]));
for (const a of acoes) assert.match(ficha, new RegExp(`^\\s+${a}: FichaRoll20Sheet\\.#`, "m"), a);
for (const a of ["atacarDoItem", "mostrarItem", "mexerQuantidade", "equipar", "lancarDoItem", "editarForja", "forjarItem", "repAdicionar", "repApagar", "repRolar"]) assert.ok(acoes.has(a), a);
assert.match(desenhar(aba({})), /Nada à mão ainda.*Inventário vazio/s);
assert.ok(fs.readFileSync(new URL("templates/actor/ficha-roll20.hbs", raiz), "utf8").includes("actor/inventario.hbs"));
assert.ok(fs.readFileSync(new URL("module/tormenta13.mjs", raiz), "utf8").includes('"inventario"'));
/* Descrição inteira do compêndio; fichas antigas são corrigidas, texto do jogador não */
{
  const doPack = ["armas", "armaduras", "equipamentos", "itens-magicos"].flatMap((a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8")));
  const rep_itens = Object.fromEntries(doPack.map((i, n) => [`i${n}`, linhaDeInventario(i)])), novas = { rep_itens };
  for (const [n, i] of doPack.entries()) assert.equal(rep_itens[`i${n}`].xitem_descricao, textoDeHtml(i.system.descricao), i.name);
  const cortar = (t) => t.split("\n")[0].slice(0, 250);
  const velhas = { rep_itens: Object.fromEntries(Object.entries(rep_itens).map(([k, l]) => [k, { ...l, xitem_descricao: cortar(l.xitem_descricao) }])) };
  const update = sincronizacaoDasDescricoes(velhas, doPack);
  for (const [k, l] of Object.entries(rep_itens)) assert.equal(update[`system.rep_itens.${k}.xitem_descricao`] ?? velhas.rep_itens[k].xitem_descricao, l.xitem_descricao, l.xitem_nome);
  assert.deepEqual(sincronizacaoDasDescricoes(novas, doPack), {}, "já inteira: nada a gravar");
  const nota = velhas.rep_itens[`i${doPack.findIndex((i) => i.name.startsWith("Nota Promissória"))}`];
  assert.deepEqual(sincronizacaoDasDescricoes({ rep_itens: { a: { ...nota, xitem_descricao: "Do meu tio" }, b: { ...nota, xitem_nome: "Contrato" } } }, doPack), {}, "texto ou nome do jogador");
}
console.log("aba-inventario: ok");
