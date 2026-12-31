/** Golpes, posturas, gritos... (opcoes-de-classe.mjs) e escolhas feitas na linha (escolhas.mjs). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { BONUS_DE_OPCOES, atualizacaoDePostura, camposDaReserva, LISTAS, RESERVAS, recuperacao, usoDaOpcao, vagasDeOpcoes } from "../module/roll20/opcoes-de-classe.mjs";
import { ESCOLHAS_DE_CLASSE, ESCOLHAS_DE_TALENTO } from "../module/roll20/escolhas.mjs";
import { atualizacaoDeEscolha, atualizacaoDeTexto, blocosDeEscolha, modificadoresDosTalentos } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, montarProgressao, regraDaLinha, sincronizacaoDeHabilidades, talentoPorId } from "../module/roll20/progressao.mjs";
import { conferirPrerequisitos, contextoDaFicha } from "../module/roll20/prerequisitos.mjs";
import { htmlDaEscolha, itensDaVaga, vagasDaProgressao } from "../module/roll20/janela-escolha.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe");
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
const porId = Object.fromEntries(catalogo.classes.map((c) => [c.id, c]));

/* ---------- Dados e chaves ---------- */
const quantas = Object.fromEntries(LISTAS.map((l) => [l.id, opcoes[l.classe][l.lista].length]));
assert.deepEqual(quantas, { golpes: 24, posturas: 11, ensinamentos: 10, escolas: 7, gritos: 19, tecnicas: 17, musicas: 25, orgulhos: 10 });
const concedidos = new Set();
for (const c of catalogo.classes) {
  const system = { rep_class: { a: { xclass_nome: c.nome, xclasse_nivel: 20 } }, rep_talento: {} };
  let n = 0;
  const u = sincronizacaoDeHabilidades(system, catalogo, { novoId: () => `h${++n}`, apagar: () => ({}) });
  for (const v of Object.values(u)) if (v?.xtal_concedido) concedidos.add(v.xtal_concedido);
}
for (const chave of [...Object.keys(ESCOLHAS_DE_CLASSE), ...Object.keys(RESERVAS).filter((k) => !k.startsWith("talento:") && k.split(":").length === 2), "guerreiro:morrer-pela-lamina", "barbaro:furia"]) {
  assert.ok(concedidos.has(chave), `habilidade ${chave} existe na tabela da classe`);
}
const nomes = new Set(catalogo.talentos.map((t) => slug(t.nome.replace(/\([^)]*\)/g, " "))));
for (const chave of Object.keys(ESCOLHAS_DE_TALENTO)) assert.ok(nomes.has(chave), `talento ${chave} existe`);
for (const chave of Object.keys(BONUS_DE_OPCOES)) assert.ok(talentoPorId(catalogo, `opcao:${chave}`), `opção ${chave} existe`);
for (const t of ["uniao-do-corpo-e-espada", "deus-grego", "gritar-aos-ceus", "elementalista", "mestre-da-arte", "aprendizado-dos-cacadores"]) {
  assert.ok(catalogo.classes.some((c) => c.talentos.some((x) => slug(x.nome) === t)), `talento de classe ${t}`);
}

/* ---------- Vagas ---------- */
const contar = (classe, nivel, id) => (vagasDeOpcoes(catalogo, classe, nivel).find((g) => g.def.id === id)?.vagas ?? []).length;
assert.deepEqual([1, 4, 5, 17].map((n) => contar("guerreiro", n, "golpes")), [2, 2, 4, 10]);
assert.deepEqual([1, 2, 18].map((n) => contar("guerreiro", n, "posturas")), [0, 2, 10]);
assert.deepEqual([2, 3, 18].map((n) => contar("barbaro", n, "gritos")), [0, 2, 12]);
assert.deepEqual([1, 3, 9, 16, 20].map((n) => contar("bardo", n, "musicas")), [2, 3, 10, 17, 19]);
assert.deepEqual([1, 19].map((n) => contar("cavaleiro-nobre-vassalo", n, "orgulhos")), [1, 10]);
assert.deepEqual([11, 12].map((n) => contar("guerreiro", n, "escolas")), [0, 1]);

const ficha = (classe, nivel, talentos = {}, extra = {}) => ({ for_valor: 14, des_valor: 14, con_valor: 14, int_valor: 10, sab_valor: 10, car_valor: 14,
  rep_class: { a: { ordem: 1, xclass_nome: porId[classe].nome, xclasse_nivel: nivel } }, rep_talento: talentos, ...extra });
const linha = (id, vaga = "", extra = {}) => ({ ...linhaDeTalento(talentoPorId(catalogo, `opcao:${id}`), vaga), ...extra });

const g1 = ficha("guerreiro", 1);
let prog = montarProgressao(g1, catalogo);
assert.ok(prog.ganhos.some((g) => g.onde === "Golpes Marciais, 1º nível" && g.texto === "escolha 2 golpes"));
g1.rep_talento.a = linha("guerreiro:golpes-marciais:aparar", "op-guerreiro-golpes-1-1");
prog = montarProgressao(g1, catalogo);
assert.ok(prog.ganhos.some((g) => g.texto === "escolha 1 golpe"));
g1.rep_talento.b = linha("guerreiro:golpes-marciais:finalizar", "op-guerreiro-golpes-1-2");
prog = montarProgressao(g1, catalogo);
assert.ok(!prog.ganhos.some((g) => /golpe/.test(g.texto)), "o aviso some depois de escolher");
assert.deepEqual(prog.semVaga, []);
assert.equal(prog.classes[0].opcoes[0].feitas, 2);
assert.equal(prog.classes[0].opcoes[0].textos.length, 24);

// A escola é opcional: nunca conta como pendente
const g12 = montarProgressao(ficha("guerreiro", 12), catalogo);
assert.ok(!g12.ganhos.some((g) => /escola/.test(g.texto)));
assert.ok(g12.classes[0].opcoes.find((o) => o.titulo === "Escolas de Combate").vagas[0].opcional);

// Vida da Arte (9º): as quatro músicas são de estilos diferentes
const metal = opcoes.bardo["musicas-de-bardo"].filter((o) => /Estilo Metal/.test(o.nome));
const b9 = { a: linha(`bardo:musicas-de-bardo:${slug(metal[0].nome)}`, "op-bardo-musicas-9-vida-arte-1") };
const vagasB = vagasDeOpcoes(catalogo, "bardo", 9, b9)[0].vagas;
assert.ok(!vagasB.find((v) => v.id === "op-bardo-musicas-9-vida-arte-2").opcoes.some((o) => /Estilo Metal/.test(o.nome)));
assert.ok(vagasB.find((v) => v.id === "op-bardo-musicas-1-1").opcoes.some((o) => /Estilo Metal/.test(o.nome)));

/* ---------- Pré-requisitos das escolas ---------- */
const escola = regraDaLinha(catalogo, linha("guerreiro:escolas-de-combate:escola-a-distancia"));
const confere = (sys) => conferirPrerequisitos(escola.prerequisito, contextoDaFicha(sys, new FichaRoll20(structuredClone(sys)), catalogo, {}, { mestre: true }));
const g14 = ficha("guerreiro", 14);
assert.ok(confere(g14).falta.some((f) => /Degolar/i.test(f)));
g14.rep_talento = { a: linha("guerreiro:golpes-marciais:folego-concentrado"), b: linha("guerreiro:golpes-marciais:degolar"), c: linha("guerreiro:posturas:passo-do-touro") };
assert.ok(!confere(g14).falta.some((f) => /Golpe|Postura/i.test(f)), confere(g14).falta.join());

/* ---------- Reservas ---------- */
const ctx = (nivelClasse, tidos = []) => ({ nivel: nivelClasse, nivelClasse, mods: { con: 2, car: 3 }, tem: (t) => tidos.includes(t) });
const golpes = "guerreiro:conhecimento-golpe";
assert.deepEqual(camposDaReserva(golpes, {}, ctx(1)), { xtal_reserva: "3", usos_atual: 3 });
assert.deepEqual(camposDaReserva(golpes, { xtal_reserva: "3", usos_atual: 1 }, ctx(5)), { xtal_reserva: "6", usos_atual: 4 });
assert.deepEqual(camposDaReserva(golpes, { xtal_reserva: "15", usos_atual: 1 }, ctx(17)), {});
assert.equal(camposDaReserva(golpes, {}, ctx(17)).xtal_reserva, "15");
assert.equal(camposDaReserva("samurai:mente-sobre-corpo", {}, ctx(20, ["uniao-do-corpo-e-espada"])).xtal_reserva, "40");
assert.deepEqual([1, 4, 20].map((n) => camposDaReserva("barbaro:furia", {}, ctx(n)).usos_atual), [1, 2, 6]);
assert.deepEqual(camposDaReserva("barbaro:grito-poder", { xtal_reserva: "max(0, 3+@{con_mod})", usos_atual: 4 }, ctx(3)), { xtal_reserva: "", usos_atual: 0 });
assert.deepEqual(camposDaReserva(golpes, { usos_nivel: "@{nivel}" }, ctx(5)), {}, "fórmula feita à mão fica");
{
  const sys = ficha("cavaleiro-nobre-vassalo", 5, { a: { nome: "Orgulho", xtal_reserva: "max(1, @{meio_nivel}+@{car_mod})" }, e: { nome: "Energia", xtal_reserva: "6" }, v: { nome: "x" } });
  const f = new FichaRoll20(sys);
  assert.deepEqual(["a", "e", "v"].map((id) => f.numero("max_usos", f.linha("talento", id))), [4, 6, 0]);
}

/* ---------- Custo ---------- */
const uso = ficha("guerreiro", 9, { r: { nome: "Conhecimento de Golpes", xtal_concedido: golpes, usos_atual: 5 },
  l: { nome: "Morrer pela Lâmina (-2)", xtal_concedido: "guerreiro:morrer-pela-lamina" },
  t: linha("guerreiro:golpes-marciais:tudo-ou-nada"), p: linha("guerreiro:posturas:folego-de-tauron") });
assert.deepEqual([usoDaOpcao(uso, "t", catalogo).custo, usoDaOpcao(uso, "t", catalogo).variavel, usoDaOpcao(uso, "t", catalogo).reserva.atual], [3, true, 5]);
uso.rep_talento.l.xtal_ativa = true;
assert.equal(usoDaOpcao(uso, "t", catalogo).custo, 1);
assert.equal(recuperacao(uso, golpes), 3);
uso.rep_talento.p.xtal_ativa = true;
assert.equal(recuperacao(uso, golpes), 6);
assert.equal(usoDaOpcao(uso, "r"), null);

/* ---------- Posturas: bônus só em uso, uma por vez ---------- */
const pos = ficha("guerreiro", 6, { a: linha("guerreiro:posturas:abraco-da-montanha", "", { xtal_ativa: true }), b: linha("guerreiro:posturas:aposta-de-hyninn") });
const pedidos = (sys, id) => [...modificadoresDosTalentos(sys, { classes: catalogo.classes, talentos: catalogo.talentos, opcoes }).values()].filter((m) => m.origem.startsWith(`${id}#`));
assert.equal(pedidos(pos, "a").filter((m) => !m.situacional).length, 2);
assert.equal(pedidos(pos, "b").filter((m) => !m.situacional).length, 0);
pos.rep_mods = Object.fromEntries([...pedidos(pos, "a"), ...pedidos(pos, "b")].map((m, i) => [`m${i}`, { xmod_origem: m.origem, xmod_equip: !m.situacional }]));
const troca = atualizacaoDePostura(pos, "b", true);
assert.equal(troca["system.rep_talento.a.xtal_ativa"], false);
assert.equal(troca["system.rep_talento.b.xtal_ativa"], true);
assert.equal(Object.entries(troca).filter(([k]) => k.endsWith("xmod_equip")).length, 3);

/* ---------- Opção com nome de talento não vira talento ---------- */
const pis = ficha("barbaro", 3, { a: { nome: "Ataque Poderoso", xtal_opcao: "barbaro:gritos-de-poder:x" } });
assert.equal(pedidos(pis, "a").length, 0);

/* ---------- Escolhas na linha ---------- */
const op = { classes: catalogo.classes, reinos: catalogo.reinos, opcoes };
const conc = (classe, nivel, chave, extra = {}) => {
  const c = porId[classe];
  let n = 0;
  const sys = ficha(classe, nivel);
  for (const v of Object.values(sincronizacaoDeHabilidades(sys, catalogo, { novoId: () => `h${++n}`, apagar: () => ({}) }))) if (v?.xtal_concedido === chave) sys.rep_talento.x = { ...v, ...extra };
  assert.ok(sys.rep_talento.x, `${c.nome} ${nivel}: ${chave}`);
  return sys;
};
assert.deepEqual([8, 9, 16].map((n) => blocosDeEscolha(conc("bardo", n, "bardo:estilo-musical"), "x", op)[0].max), [1, 2, 3], "a cada 7 níveis: 2º, 9º e 16º");
assert.equal(blocosDeEscolha(conc("ranger", 16, "ranger:caminho-cacador"), "x", op)[0].pendentes, 3);
const escolasR = blocosDeEscolha(conc("ranger", 8, "ranger:escola-ranger"), "x", op)[0];
assert.ok(escolasR.opcoes.length >= 3, `escolas de ranger: ${escolasR.opcoes.length}`);
const monge = conc("monge", 8, "monge:foco-espiritual");
assert.equal(blocosDeEscolha(monge, "x", op)[0].campos.length, 2);
monge.rep_talento.x.xtal_textos = atualizacaoDeTexto(monge, "x", 1, "Rajada de Golpes")["system.rep_talento.x.xtal_textos"];
assert.equal(monge.rep_talento.x.xtal_textos, "|Rajada de Golpes");
assert.equal(blocosDeEscolha(monge, "x", op)[0].pendentes, 1);
// Formas: quantas pela tabela; as de nível maior e as que dependem de outra ficam travadas
const druida = conc("druida", 6, "druida:forma-selvagem");
const f = blocosDeEscolha(druida, "x", op)[0];
assert.ok(f.max >= 1 && f.pendentes === 0);
const travada = f.opcoes.find((o) => o.travada);
assert.ok(travada && atualizacaoDeEscolha(druida, "x", travada.nome, true, op) === null, "travada não marca");
assert.ok(atualizacaoDeEscolha(druida, "x", f.opcoes.find((o) => !o.travada).nome, true, op));
assert.equal(blocosDeEscolha(conc("ninja", 7, "ninja:truque-ninja"), "x", op)[0].max, 3);
// Forma Bestial soma no atributo escolhido
const meta = conc("metamorfo", 16, "metamorfo:forma-bestial", { xtal_escolhas: "Destreza" });
assert.deepEqual(pedidos(meta, "x").map((m) => `${m.tipo}${m.extra}`).sort(), ["CON4", "DES4"]);
// Talento: a escolha no nome vale; sem ela, aparece a caixa
const tal = ficha("guerreiro", 4, { a: { nome: "Manobra Aprimorada (Agarrar)" }, b: { nome: "Manobra Aprimorada" }, c: { nome: "Resistência Aprimorada" } });
assert.equal(blocosDeEscolha(tal, "a", op).length, 0);
assert.equal(blocosDeEscolha(tal, "b", op)[0].pendentes, 1);
Object.assign(tal.rep_talento.c, { xtal_escolhas: "Vontade" });
const res = pedidos(tal, "c");
assert.equal(res.length, 1);
assert.match(String(res[0].tipo), /Vontade/);

/* ---------- Janela de escolha ---------- */
{
  const sys = ficha("guerreiro", 3, { z: { nome: "Ataque Poderoso", descricao: "Texto <b>meu</b>" } });
  const c = contextoDaFicha(sys, new FichaRoll20(structuredClone(sys)), catalogo, {}, { mestre: false });
  const abertas = vagasDaProgressao(montarProgressao(sys, catalogo, { conferir: (t) => conferirPrerequisitos(t, c) })).filter((v) => !v.escolhido);
  assert.ok(abertas.length >= 5);
  for (const v of abertas) {
    const itens = itensDaVaga(v, catalogo, sys.rep_talento);
    assert.equal(itens.filter((i) => !i.bloqueado).length, v.disponiveis);
    for (const i of itens) {
      assert.ok(i.texto, `${i.nome} tem texto`);
      assert.ok(!/<[a-z/]/i.test(i.texto), `${i.nome} sem HTML`);
    }
    assert.equal((htmlDaEscolha(itens).match(/data-item=/g) ?? []).length, itens.length);
  }
  assert.ok(abertas.some((v) => itensDaVaga(v, catalogo, sys.rep_talento)[0].grupo === "Já na ficha, sem vaga"));
}

console.log("opcoes.test.mjs: todos os testes passaram");
