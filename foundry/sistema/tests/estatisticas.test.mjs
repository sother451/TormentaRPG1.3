// Outras Estatísticas: RD, RE, imunidades e deslocamentos que raça, classe e talentos dão, e o template.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import { outrasEstatisticas } from "../module/roll20/estatisticas.mjs";
import * as fonteDoModulo from "../module/roll20/estatisticas.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { slug } from "../module/roll20/texto.mjs";

const raiz = path.resolve(import.meta.dirname, "..");
const ler = (n) => JSON.parse(fs.readFileSync(path.join(raiz, "data", `${n}.json`), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));

function montar({ classe, nivel = 1, talentos = [], raca = "", tracos = null, escolhas = {}, ...mais } = {}) {
  const nome = classe ? catalogo.classes.find((c) => c.id === classe).nome : "Guerreiro";
  const s = { raca, for_valor: 10, des_valor: 10, con_valor: 16, int_valor: 10, sab_valor: 14, car_valor: 10, deslocamento_valor: 9,
    rep_class: { a: { ordem: 1, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "5" } }, rep_talento: {}, ...mais };
  if (tracos) s.xprog_raca = JSON.stringify({ raca, tracos });
  let n = 0;
  const up = sincronizacaoDeHabilidades(s, catalogo, { novoId: () => `h${++n}`, apagar: () => ({}) });
  for (const [k, v] of Object.entries(up)) { const p = k.replace("system.", "").split("."); let o = s; for (const x of p.slice(0, -1)) o = o[x] ??= {}; o[p.at(-1)] = v; }
  talentos.forEach(([t, e = ""], i) => {
    assert.ok(catalogo.talentos.some((x) => slug(x.nome) === slug(t)), `talento ${t}`);
    s.rep_talento[`t${i}`] = { ordem: 50 + i, nome: t, tipo: "Talento", descricao: "", xtal_escolhas: e };
  });
  for (const [id, e] of Object.entries(escolhas)) {
    const linha = Object.values(s.rep_talento).find((t) => t.xtal_concedido === id);
    assert.ok(linha, id);
    linha.xtal_escolhas = e;
  }
  const o = outrasEstatisticas(s, new FichaRoll20(s), catalogo);
  const texto = [(l) => `${l.valor} ${l.nome}`, (l) => `${l.nome} ${l.valor}`, (l) => l.nome];
  const de = (i) => o.grupos[i].linhas.map(texto[i]).sort();
  return { o, s, rd: de(0), re: de(1), im: de(2), sit: o.grupos.flatMap((g, i) => g.situacionais.map(texto[i])), anda: Object.fromEntries(o.deslocamentos.map((d) => [d.rotulo, d.total])) };
}

// Nada na ficha: nada inventado
{ const f = montar({ classe: "guerreiro", nivel: 5 }); assert.deepEqual([f.rd, f.re, f.im, f.sit], [[], [], [], []]); assert.deepEqual(f.anda, { Terra: "9m", Voo: "—", Natação: "—", Escalada: "—" }); }

// Raças
assert.deepEqual(montar({ raca: "Sulfure" }).re, ["Eletricidade 5", "Fogo 5", "Frio 5"]);
assert.deepEqual(montar({ raca: "Qareen", tracos: { descendencia: ["Terra"] } }).rd, ["3 RD/Cortante ou Perfurante"]);
assert.deepEqual(montar({ raca: "Qareen", tracos: { descendencia: ["Trevas"] } }).re, ["Energia negativa 5", "Ácido 5"].sort());
assert.deepEqual(montar({ raca: "Nimbus", tracos: { energia: ["Sônico"] } }).re, ["Sônico 10"]);
// Herança Extraplanar: a escolhida vai a 10 e as outras ficam em 5; asas no 10º
{ const f = montar({ raca: "Aggelus", nivel: 10, talentos: [["Herança Extraplanar", "Frio"]] });
  assert.deepEqual(f.re, ["Eletricidade 5", "Frio 10", "Ácido 5"].sort()); assert.equal(f.anda.Voo, "18m"); }

// Classes: nível, escolha e armadura
assert.deepEqual(montar({ classe: "barbaro", nivel: 5 }).rd, []);
{ const f = montar({ classe: "barbaro", nivel: 14 }); assert.deepEqual([f.rd, f.re, f.im], [["3 RD/Aço Rubi"], ["Todas as energias 3"], ["Encantamento", "Medo"]]); }
assert.deepEqual(montar({ classe: "barbaro", nivel: 6, armadura_equipado: true, armadura_ca: 4, armadura_type: "Média" }).rd, [], "Pele de Aço não vale com armadura");
assert.deepEqual(montar({ classe: "barbaro", nivel: 6, escudo_equip: true, escudo_ca: 1 }).rd, ["3 RD/Aço Rubi"], "escudo não é armadura");
{ const urso = { classe: "ranger", nivel: 8, escolhas: { "ranger:escola-ranger": "Escola do Urso" } };
  assert.deepEqual(montar(urso).rd, []);
  assert.deepEqual(montar({ ...urso, armadura_equipado: true, armadura_ca: 8, armadura_type: "Pesada" }).rd, ["2 RD"]); }
assert.deepEqual(montar({ classe: "paladino", nivel: 18 }).sit, ["20 RD"]);
assert.deepEqual(montar({ classe: "monge", nivel: 18 }).sit, ["Todas as energias 2"]);
assert.ok(montar({ classe: "druida", nivel: 1 }).im.includes("Venenos"));
assert.deepEqual(montar({ classe: "algoz-da-tormenta", nivel: 2, escolhas: { "algoz-da-tormenta:aspecto-corrupcao": "Imunidades|Imune a dano de habilidade" } }).im, ["Dano de habilidade"]);

// Talentos: do mesmo grupo vale a maior; de fontes diferentes somam; "cumulativa" soma; sem pré-requisito não vale
{ const f = montar({ raca: "Lefou", tracos: { deformidade: ["Pele rígida"] }, talentos: [["Corpo Aberrante"], ["Deformidade Aprimorada"], ["Manto Mucoso", "Fogo"]] });
  assert.deepEqual([f.rd, f.re], [["4 RD"], ["Fogo 3", "Ácido, eletricidade, frio e sônico 2"].sort()]); }
{ const f = montar({ raca: "Feithnari", talentos: [["Corpo Aberrante"], ["Manto Mucoso", "Fogo"]] }); // raça 5 + Tormenta 2 (a outra da Tormenta, 1, não)
  const l = f.o.grupos[1].linhas.find((x) => x.nome === "Fogo");
  assert.equal(l.valor, 7); assert.equal(l.conta, "Feithnari 5 + Manto Mucoso 2"); assert.equal(l.quantasFora, 1);
  assert.deepEqual(l.partes.map((p) => [p.texto, p.porque]), [["Feithnari 5", "Raça"], ["Manto Mucoso 2", "Talento da Tormenta"], ["Corpo Aberrante 1", "Talento da Tormenta: vale a de Manto Mucoso"]]); }
{ const { s } = montar({ talentos: [["Coragem Total"]] }); Object.values(s.rep_talento).find((t) => t.nome === "Coragem Total").xtal_semprereq = "Devoto da Guerra";
  assert.deepEqual(outrasEstatisticas(s, new FichaRoll20(s), catalogo).grupos[2].linhas, []); }

// O que o jogador adiciona entra na mesma conta: fontes diferentes somam, da mesma vale a maior; desligada ou vazia não conta
const minha = (valor, tipo, nome, mais = {}) => ({ ordem: 1, xdef_ativo: true, xdef_valor: valor, xdef_tipo: tipo, xdef_nome: nome, xdef_fonte: "Item", ...mais });
{ const f = montar({ raca: "Sulfure", rep_res: { a: minha(10, "fogo", "Anel"), b: minha(2, "fogo", "Manto"), c: minha(30, "ácido", "Poção", { xdef_ativo: false }), d: minha(0, "sônico", ""), e: minha(3, "frio", "Bênção", { xdef_fonte: "Raça" }) } });
  assert.deepEqual(f.re, ["Eletricidade 5", "Fogo 15", "Frio 5"]);
  assert.equal(f.o.grupos[1].linhas.find((l) => l.nome === "Fogo").conta, "Anel 10 + Sulfure 5");
  assert.equal(f.o.grupos[1].minhas.length, 5, "desligadas continuam na lista"); }
// RD por tipo, no sentido do site (a barra é o que ignora), e a conta junta: a coberta volta a valer quando a maior é ignorada
{ const f = montar({ classe: "barbaro", nivel: 6, rep_rds: { a: minha(2, "", "Bordão", { xdef_fonte: "" }), b: minha(10, "mágica", "Forma Elemental", { xdef_fonte: "Classe" }) } });
  const l = f.o.grupos[0].linhas;
  assert.deepEqual(l.map((x) => [x.nome, x.valor]), [["RD", 2], ["RD/Aço Rubi", 3], ["RD/Mágica", 10], ["Golpe comum", 12]]);
  assert.equal(l[3].conta, "contra Aço Rubi: 12; Mágica: 5");
  assert.deepEqual(l[3].partes.map((p) => [p.texto, Boolean(p.fora)]), [["Forma Elemental 10/Mágica", false], ["Bordão 2", false], ["Pele de Aço 3/Aço Rubi", true]]); }
{ const f = montar({ rep_rds: { a: minha(5, "corte", "A"), b: minha(3, "cortante ou perfurante", "B", { xdef_fonte: "Magia" }), c: minha(1, "esmagamento e mágica", "C", { xdef_fonte: "" }) } });
  assert.equal(f.o.grupos[0].linhas.at(-1).conta, "contra Corte: 1; Cortante ou Perfurante: 6; Esmagamento e Mágica: 8"); }
// "Todas" entra na conta de cada energia; imune aparece na energia; a mesma imunidade não repete
{ const f = montar({ raca: "Sulfure", rep_res: { a: minha(10, "todas", "Absorção") } }); assert.deepEqual(f.re, ["Eletricidade 15", "Fogo 15", "Frio 15", "Ácido e sônico 10"].sort()); }
{ const f = montar({ raca: "Sulfure", talentos: [["Coragem Total"]], rep_imunidades: { a: { ordem: 1, xdef_ativo: true, xdef_tipo: "fogo", xdef_nome: "Anel" }, b: { ordem: 2, xdef_ativo: true, xdef_tipo: "Medo", xdef_nome: "Elmo" }, c: { ordem: 3, xdef_ativo: true, xdef_tipo: "", xdef_nome: "" } } });
  assert.ok(f.re.includes("Fogo Imune")); assert.equal(f.o.grupos[2].linhas.find((l) => l.nome === "Medo").conta, "Coragem Total + Elmo"); assert.equal(f.im.length, 3); }

// Toda chave do módulo existe no compêndio
const codigo = fs.readFileSync(path.join(raiz, "module/roll20/estatisticas.mjs"), "utf8");
const habilidades = new Set(catalogo.classes.flatMap((c) => c.habilidades.map((h) => `${c.id}:${h.id}`)));
for (const [, k] of codigo.matchAll(/"([a-z-]+:[a-z-]+)"/g)) assert.ok(habilidades.has(k), `habilidade ${k}`);
const bloco = codigo.slice(codigo.indexOf("const DE_TALENTO"), codigo.indexOf("const semParenteses"));
const nomes = new Set(catalogo.talentos.map((t) => slug(t.nome.replace(/\([^)]*\)/g, " "))));
for (const [, k] of bloco.matchAll(/"([a-z-]+)": \(/g)) assert.ok(nomes.has(k), `talento ${k}`);
assert.ok(fonteDoModulo.efeitosDeDefesa);

// Template: cada campo uma vez, com o que o jogador anotou
{ const { o } = montar({ raca: "Sulfure", rds: "5/mágica" });
  Handlebars.registerHelper("eq", (a, b) => a === b);
  const html = Handlebars.compile(fs.readFileSync(path.join(raiz, "templates/actor/estatisticas.hbs"), "utf8"))({ estatisticas: o });
  for (const c of ["deslocamento_valor", "deslocamento_voo", "deslocamento_nado", "deslocamento_escalada", "rds"]) assert.equal(html.split(`name="system.${c}"`).length, 2, c);
  assert.match(html, /value="5\/mágica"/);
  assert.ok(!html.includes('name="system.res"'), "anotação antiga vazia não aparece");
  for (const s of ["rds", "res", "imunidades"]) assert.match(html, new RegExp(`data-action="repAdicionar" data-secao="${s}"`)); }
// Cada campo das linhas do jogador está na tela uma vez
{ const { o } = montar({ rep_rds: { x: minha(2, "adamante", "A") }, rep_res: { x: minha(2, "fogo", "B") }, rep_imunidades: { x: { ordem: 1, xdef_ativo: true, xdef_tipo: "Sono", xdef_nome: "C" } } });
  const html = Handlebars.compile(fs.readFileSync(path.join(raiz, "templates/actor/estatisticas.hbs"), "utf8"))({ estatisticas: o });
  for (const s of ["rds", "res", "imunidades"]) for (const c of Object.keys(FICHA.repetiveis[s].salvos)) assert.equal(html.split(`name="system.rep_${s}.x.${c}"`).length, 2, `${s}.${c}`);
  assert.match(html, /value="adamante" selected/); }
console.log("Outras Estatísticas: ok");
