/** Pontos dos testes com jogadores (27/12/2026): Samurai, habilidade Magias, talentos de classe e Moreau. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { conferenciaDaFicha } from "../module/roll20/prerequisitos.mjs";
import { itensDaVaga, htmlDaEscolha } from "../module/roll20/janela-escolha.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { usoDaOpcao } from "../module/roll20/opcoes-de-classe.mjs";
import { montarCatalogo, montarProgressao, podeAdicionarTalento, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const racas = ler("racas-indice");
let n = 0;
const ops = { novoId: () => `n${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
const ficha = (classe, nivel, mais = {}) => ({ raca: "Humanos", rep_mods: {}, rep_talento: {}, rep_class: { a: { ordem: 1, xclass_nome: classe, xclasse_nivel: nivel } }, ...mais });
const conferir = (s) => conferenciaDaFicha(s, new FichaRoll20(structuredClone(s)), catalogo, racas);
const prog = (s) => montarProgressao(s, catalogo, { conferir: conferir(s) });
const vagas = (p) => [...p.racial, ...p.niveis.flatMap((x) => x.vagas)];
const linhas = (u) => Object.values(u).filter((x) => x?.xtal_concedido);

/* Samurai: toda técnica custa 1, também as já escolhidas */
{
  const s = ficha("Samurai", 5, { rep_talento: { t: { ordem: 1, nome: "Ossos da Montanha", xtal_opcao: "samurai:tecnicas-do-bushido:ossos-da-montanha", xtal_custo: 0 } } });
  assert.equal(sincronizacaoDeHabilidades(s, catalogo, ops)["system.rep_talento.t.xtal_custo"], 1);
  s.rep_talento.t.xtal_custo = 1;
  s.rep_talento.m = { ordem: 2, nome: "Mente Sobre o Corpo", xtal_concedido: "samurai:mente-sobre-corpo", usos_atual: 6 };
  const uso = usoDaOpcao(s, "t", catalogo);
  assert.deepEqual([uso.custo, uso.reserva.id], [1, "m"]);
}

/* Samurai, 20º nível (Vidência dos Ancestrais): um dos três talentos e uma das duas técnicas de 20º */
{
  const doSamurai = (nivel, linhas = {}) => {
    const c = prog(ficha("Samurai", nivel, { rep_talento: linhas })).classes[0];
    return { talento: c.vagas.find((v) => v.tipo === "vigesimo"), tecnicas: c.opcoes[0].vagas };
  };
  const nomes = (v) => v.grupos.flatMap((g) => g.opcoes).map((o) => o.nome).sort();
  const vinte = doSamurai(20);
  assert.equal(nomes(vinte.talento).length, 3);
  assert.equal(vinte.tecnicas.length, 11);
  assert.deepEqual(nomes(vinte.tecnicas.find((v) => v.id === "op-samurai-tecnicas-20-1")), ["Andorinha Reversa", "O Tempo Fica Parado"]);
  for (const v of vinte.tecnicas.filter((x) => x.id !== "op-samurai-tecnicas-20-1")) assert.ok(!nomes(v).some((n) => /^(Andorinha Reversa|O Tempo Fica Parado)$/.test(n)), v.id);
  assert.equal(doSamurai(19).tecnicas.length, 10);
  const linha = { nome: "Andorinha Reversa", xtal_opcao: "samurai:tecnicas-do-bushido:andorinha-reversa", xtal_custo: 1 };
  // Solta na ficha: só a vaga do 20º a aceita
  assert.deepEqual(doSamurai(20, { a: linha }).tecnicas.filter((v) => nomes(v).includes("Andorinha Reversa")).map((v) => v.id), ["op-samurai-tecnicas-20-1"]);
  // Escolhida antes numa vaga antiga: muda de vaga e libera a antiga
  const velha = ficha("Samurai", 20, { rep_talento: { a: { ...linha, xtal_vaga: "op-samurai-tecnicas-17-1" } } });
  assert.equal(sincronizacaoDeHabilidades(velha, catalogo, ops)["system.rep_talento.a.xtal_vaga"], "op-samurai-tecnicas-20-1");
}

/* Habilidade Magias nas classes que aprendem magias */
for (const id of ["clerigo", "cruzado", "druida", "senhor-das-feras", "ranger", "cronomante", "geomante-naturalista", "necromante", "numeromante"]) {
  const c = catalogo.classes.find((x) => x.id === id);
  const l = linhas(sincronizacaoDeHabilidades(ficha(c.nome, 1), catalogo, ops)).find((x) => x.xtal_concedido === `${id}:magias`);
  assert.ok(l && /Magias Conhecidas: /.test(l.descricao) && /Pontos de Magia/.test(l.descricao), id);
  assert.ok(!c.habilidades.some((h) => h.id !== "magias" && /Magias Conhecidas: /.test(h.descricao)), `${id}: texto só na habilidade Magias`);
}
{
  const magias = catalogo.classes.find((x) => x.id === "ranger").habilidades.find((h) => h.id === "magias").descricao;
  const s = ficha("Ranger", 1, { rep_talento: { a: { nome: "Sentidos Aguçados (+1)", xtal_concedido: "ranger:sentido-agucado", descricao: `Ranger, 1º nível.\nTexto.\nMagias\n${magias}\nMinha nota` } } });
  assert.equal(sincronizacaoDeHabilidades(s, catalogo, ops)["system.rep_talento.a.descricao"], "Ranger, 1º nível.\nTexto.\nMinha nota", "sai só o trecho das magias");
}

/* Vaga de destino ou de classe: os talentos da classe primeiro, com filtro próprio */
{
  const s = ficha("Ranger", 8);
  const v = vagas(prog(s)).find((x) => x.id === "n8-classe");
  const itens = itensDaVaga(v, catalogo);
  assert.equal(itens[0].grupo, "Talentos de classe: Ranger");
  const classe = itens.filter((i) => i.grupo === "Talentos de classe: Ranger" && !i.bloqueado);
  assert.ok(classe.length && classe.every((i) => /^(4|8)º Nível/.test(i.prerequisito)));
  assert.match(htmlDaEscolha(itens), />Classe: Ranger</);
  // Níveis ímpares também; raça, combate e perícia não
  const comClasse = (nivel) => vagas(prog(ficha("Ranger", nivel))).filter((x) => x.grupos.some((g) => g.opcoes.some((o) => /^classe:ranger:/.test(o.id) && !o.bloqueado))).map((x) => x.id).sort();
  assert.deepEqual(comClasse(3), [], "abaixo do 4º nível nenhum cumpre o pré-requisito");
  assert.deepEqual(comClasse(5), ["n4-classe", "n5-geral"], "as vagas do 1º e do 3º nível não aceitam talento de 4º");
  const cinco = vagas(prog(ficha("Ranger", 5))).find((x) => x.id === "n5-geral").grupos.flatMap((g) => g.opcoes).filter((o) => o.id.startsWith("classe:"));
  assert.ok(cinco.every((o) => /^classe:ranger:/.test(o.id) && /^4º/.test(o.prerequisito)), "só da própria classe e da faixa já alcançada");
}

/* Cada vaga confere como a ficha era no nível dela */
{
  const opcao = (s, vaga, nome) => vagas(prog(s)).find((x) => x.id === vaga).grupos.flatMap((g) => g.opcoes).find((o) => o.nome === nome);
  const ranger = ficha("Ranger", 12);
  assert.deepEqual([opcao(ranger, "n1-geral", "Provisão").travado, opcao(ranger, "n5-geral", "Provisão").bloqueado], [true, false]);
  assert.match(opcao(ranger, "n1-geral", "Provisão").falta, /4º Nível de Ranger \(este talento é do 1º nível\)/);
  assert.equal(opcao(ranger, "n7-geral", "Revisar Recursos").bloqueado, true, "8º nível de Ranger na vaga do 7º");
  assert.equal(opcao(ranger, "n9-geral", "Revisar Recursos").bloqueado, false);
  assert.equal(opcao(ranger, "raca-humano-1", "Mestre em Arma")?.bloqueado ?? true, true, "o talento da raça é do 1º nível");
  // Multiclasse: a segunda classe não existia no 1º nível
  const multi = ficha("Guerreiro", 4);
  multi.rep_class.b = { ordem: 2, xclass_nome: "Ranger", xclasse_nivel: 4 };
  assert.equal(opcao(multi, "n4-classe", "Provisão").bloqueado, true, "no máximo Ranger 3 no 4º nível");
  assert.equal(opcao(multi, "n5-geral", "Provisão").bloqueado, false);
  // Talento e atributo ganhos depois não contam antes
  const g = ficha("Guerreiro", 6, { for_valor: 12, xprog_atributos: '{"2":"FOR"}', rep_talento: { a: { nome: "Ataque Poderoso", xtal_vaga: "n5-geral" } } });
  assert.equal(opcao(g, "n1-geral", "Trespassar").bloqueado, true, "Trespassar exige Ataque Poderoso, que veio no 5º");
  assert.deepEqual(["n1-geral", "n3-geral"].map((v) => conferir(g)("Força 13", { noNivel: Number(v[1]) }).ok), [false, true]);
  // Já escolhido cedo demais: avisa e continua valendo
  const antigo = ficha("Ranger", 12, { rep_talento: { p: { nome: "Provisão", tipo: "Classe", xtal_vaga: "n1-geral" }, s: { nome: "Temido", tipo: "Classe" } } });
  const p = prog(antigo);
  assert.deepEqual([p.cedoDemais.map((x) => [x.nome, x.nivel]), p.avisos.length], [[["Provisão", 1]], 0]);
  assert.ok(opcao(antigo, "n3-geral", "Temido").travado && !opcao(antigo, "n12-classe", "Temido").travado, "sem vaga na ficha também respeita o nível");
}

/* Moreau: só a raça, só na vaga da raça, só um */
{
  const temMoreau = (v) => v.grupos.some((g) => g.opcoes.some((o) => o.grupo === "Talentos Moreau"));
  assert.ok(!vagas(prog(ficha("Guerreiro", 12))).some(temMoreau), "humano não vê");
  const s = ficha("Guerreiro", 12, { raca: "Moreaus" });
  assert.deepEqual(vagas(prog(s)).filter(temMoreau).map((v) => [v.id, v.disponiveis]), [["raca-moreau-1", 12]]);
  assert.equal(podeAdicionarTalento(ficha("Guerreiro", 1), catalogo, "Herança do Urso", conferir(ficha("Guerreiro", 1))).ok, false);
  assert.equal(podeAdicionarTalento(s, catalogo, "Herança do Urso", conferir(s)).ok, true);
  s.rep_talento.h = { ordem: 1, nome: "Herança do Gato" };
  assert.match(podeAdicionarTalento(s, catalogo, "Herança do Urso", conferir(s)).motivo, /só um talento Moreau/);
}
console.log("pontos-dos-testes: ok");
