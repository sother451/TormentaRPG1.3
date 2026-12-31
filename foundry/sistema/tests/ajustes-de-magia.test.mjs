/** Talentos e habilidades de classe que mudam PM, CD, dano e cura das magias. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { ajustesDaMagia, custoEmPm, CUSTOS_EM_PM, conteudoDosAjustes, contaDoLancamento, formulaAjustada, lerLancamento, macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { ajusteDePmAtual, resumoDasReservas, magiasConhecidas, modsPermanentes, sincronizacaoDePm } from "../module/roll20/conjuracao.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";

import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const compendio = ler("magias");
let n = 0;
const ops = { novoId: () => `n${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function aplicar(s, u) {
  for (const [k, v] of Object.entries(u)) {
    const p = k.replace(/^system\./, "").split(".");
    let o = s;
    for (const x of p.slice(0, -1)) o = o[x] ??= {};
    if (p.at(-1).startsWith("-=")) delete o[p.at(-1).slice(2)]; else o[p.at(-1)] = v;
  }
  return Object.keys(u).length;
}
const f = (s) => new FichaRoll20(structuredClone(s));
const sinc = (s) => {
  let mudou = aplicar(s, sincronizacaoDeHabilidades(s, catalogo, ops));
  mudou += aplicar(s, sincronizacaoDePm(s, catalogo, ops, (c) => f(s).numero(c)));
  mudou += aplicar(s, sincronizacaoDeModificadores(s, ops, null, catalogo));
  const x = f(s);
  return mudou + aplicar(s, ajusteDePmAtual(s, (id) => x.numero("xpm_total", x.linha("pms", id))));
};
/** Personagem com INT 16 (+3), SAB 14 (+2), CAR 12 (+1); talentos: "Nome" ou ["Nome", campos] */
const novo = (classes, talentos = [], mais = {}) => {
  const s = { int_valor: 16, sab_valor: 14, car_valor: 12, rep_mods: {}, rep_pms: {},
    rep_class: Object.fromEntries(classes.map(([xclass_nome, xclasse_nivel], i) => [`c${i}`, { ordem: i + 1, xclass_nome, xclasse_nivel }])),
    rep_talento: Object.fromEntries(talentos.map((t, i) => [`t${i}`, { ordem: i + 1, ...(Array.isArray(t) ? { nome: t[0], ...t[1] } : { nome: t }) }])), ...mais };
  sinc(s);
  return s;
};
const pm = (s) => Object.fromEntries(Object.entries(s.rep_pms).map(([id, l]) => [l.xpm_classe, [f(s).numero("xpm_total", f(s).linha("pms", id)), l.xpm_atual]]));
const reserva = (s, classe) => Object.entries(s.rep_pms).find(([, l]) => l.xpm_classe === classe)?.[0] ?? null;
const magia = (nome, vaga = "", mais = {}) => ({ ...linhaDeItem(compendio.find((m) => m.name === nome)).dados, xmagias_vaga: vaga ? `${vaga}:n1` : "", ...mais });
const nivelDe = (nome) => compendio.find((m) => m.name === nome).system.ciclo;
const ajustes = (s, nome, classe, mais) => { const x = f(s); return ajustesDaMagia(s, magia(nome, classe, mais), { catalogo, reserva: reserva(s, classe), nivel: nivelDe(nome), numero: (c) => x.numero(c) }); };
const conta = (s, nome, classe, marcados = null, { base = nivelDe(nome), gratis = "", dado = 0 } = {}) =>
  contaDoLancamento(base, ajustes(s, nome, classe), marcados && { marcados, gratis }, { system: s, dado });
const ids = (a) => a.map((x) => x.id);

/* PM: Poder Mágico, Estudos Diletantes, Fundamentalista */
assert.deepEqual(pm(novo([["Clérigo", 5]])), { clerigo: [15, 15] });
{
  const s = novo([["Clérigo", 5]]);
  s.rep_pms[reserva(s, "clerigo")].xpm_atual = 4;
  s.rep_talento.p = { ordem: 9, nome: "Poder Mágico" };
  sinc(s);
  assert.deepEqual(pm(s), { clerigo: [20, 9] }, "Poder Mágico: +1 por nível, já disponível em Atual");
  s.rep_class.c0.xclasse_nivel = 6;
  sinc(s);
  assert.deepEqual(pm(s), { clerigo: [24, 13] }, "subir de nível soma também o de Poder Mágico");
  delete s.rep_talento.p;
  sinc(s);
  assert.deepEqual(pm(s), { clerigo: [18, 7] });
  assert.equal(sinc(s), 0);
}
assert.deepEqual(pm(novo([["Clérigo", 5]], ["Poder Mágico", "Estudos Diletantes"])).clerigo[0], 15);
{
  // Multiclasse: Poder Mágico soma o nível de personagem em cada reserva (regra confirmada pela mesa)
  const cs = [["Clérigo", 5], ["Cronomante", 5]], sem = pm(novo(cs)), com = pm(novo(cs, ["Poder Mágico"]));
  for (const c of ["clerigo", "cronomante"]) assert.equal(com[c][0] - sem[c][0], 10, `Poder Mágico em ${c}`);
}

/* "2 PM adicionais por nível nesta classe": só na reserva da classe, e a INT +4 conta no PM */
for (const classe of ["Numeromante", "Necromante"]) {
  const s = novo([[classe, 20], ["Clérigo", 1]], ["Expansão de Grimório"]);
  const base = classe === "Numeromante" ? 3 : 1;
  assert.equal(pm(s)[classe.toLowerCase()][0], base + 5 + 57 + 40, `${classe}: INT 20 (+5) e +40 PM`);
  assert.equal(pm(s).clerigo[0], 3, "a reserva do Clérigo não muda");
}
assert.equal(pm(novo([["Cronomante", 20], ["Clérigo", 1]], ["Velho como o Mundo"])).clerigo[0], 3);
for (const [vinculo, total] of [["Divindade", 1 + 4 + 57 + 40], ["Natureza", 1 + 2 + 57], ["", 1 + 2 + 57]]) {
  const s = novo([["Druida", 20]], ["Avatar dos Deuses"]);
  Object.values(s.rep_talento).find((t) => t.xtal_concedido === "druida:sitio-sagrado").xtal_escolhas = vinculo;
  sinc(s);
  assert.equal(pm(s).druida[0], total, `Avatar dos Deuses, vínculo "${vinculo}"`);
}
assert.equal(f(novo([["Senhor das Feras", 20]], ["Contos da Floresta"])).numero("sab_mod"), 4);

/* Tradição Perdida: muda PM e CD; tirar o talento volta */
{
  const s = novo([["Clérigo", 3]], [["Tradição Perdida", { xtal_escolhas: "Inteligência" }]], { raca: "Elfos" });
  assert.deepEqual([pm(s).clerigo[0], s.magia_cd_mod], [10, "@{int_mod}"]);
  s.rep_talento.t0.xtal_escolhas = "Carisma";
  sinc(s);
  assert.deepEqual([pm(s).clerigo[0], s.magia_cd_mod], [8, "@{car_mod}"]);
  delete s.rep_talento.t0;
  sinc(s);
  assert.deepEqual([pm(s).clerigo[0], s.magia_cd_mod], [9, "@{sab_mod}"]);
}

/* Foco em Magia, Dominar Magia: só na magia escolhida */
{
  const s = novo([["Cronomante", 6]], [["Foco em Magia", { xtal_textos: "Bola de Fogo" }], "Dominar Magia (Bola de Fogo)"]);
  assert.deepEqual([conta(s, "Bola de Fogo", "cronomante").cd, conta(s, "Bola de Fogo", "cronomante").gasto], [2, 2]);
  assert.deepEqual([conta(s, "Relâmpago", "cronomante").cd, conta(s, "Relâmpago", "cronomante").gasto], [0, 3]);
  assert.equal(conta(s, "Bola de Fogo", "cronomante", null, { base: 1 }).gasto, 1, "mínimo 1 PM");
  s.rep_talento.a = { nome: "Foco em Magia Aprimorado", xtal_textos: "Bola de Fogo" };
  assert.equal(conta(s, "Bola de Fogo", "cronomante").cd, 4);
  // Mesma fonte (Talento de Magia): Canto Monástico não soma na CD, mas o Carisma entra no dano
  s.rep_talento.b = { nome: "Canto Monástico" };
  const c = conta(s, "Bola de Fogo", "cronomante", { canto: 1 });
  assert.deepEqual([c.cd, c.dano], [4, 1]);
  assert.equal(conta(s, "Relâmpago", "cronomante", { canto: 1 }).cd, 2);
  s.rep_talento.a.xtal_semprereq = s.rep_talento.t0.xtal_semprereq = "4º nível";
  assert.equal(conta(s, "Bola de Fogo", "cronomante").cd, 0, "sem o pré-requisito não vale");
}

/* MdC no dano (e na cura) a partir do 10º nível, só nas magias da classe */
assert.equal(conta(novo([["Cronomante", 9]]), "Bola de Fogo", "cronomante").dano, 0);
for (const c of ["Cronomante", "Numeromante", "Necromante"]) assert.equal(conta(novo([[c, 10]]), "Bola de Fogo", c.toLowerCase()).dano, 3, c);
assert.equal(conta(novo([["Cronomante", 10]], [], { dano_magia_mod: "@{int_mod}" }), "Bola de Fogo", "cronomante").dano, 0, "já escolhido à mão: não soma de novo");
{
  const s = novo([["Clérigo", 10], ["Cronomante", 1]]);
  assert.equal(conta(s, "Curar Ferimentos Leves", "clerigo").cura, 2);
  assert.equal(conta(s, "Mísseis Mágicos", "cronomante").dano, 0, "a do Clérigo não vale para a do Cronomante");
  s.rep_talento.d = { nome: "Domínio da Cura" };
  assert.equal(conta(s, "Curar Ferimentos Leves", "clerigo", null, { base: 2 }).cura, 4, "Domínio da Cura: +1 PV por PM");
  const r = resumoDasReservas(s, f(s), magiasConhecidas(s, catalogo, modsPermanentes(s, f(s))), { modNoDano: () => ({ nome: "x", cura: true }) });
  assert.equal(r[reserva(s, "clerigo")].dano, "+2 no dano e na cura");
}
assert.equal(conta(novo([["Senhor das Feras", 12]], ["Tática dos Dragões"]), "Curar Ferimentos Leves", "senhor-das-feras").cura, 2);

/* Metamágicos: custo do texto do site, descontos de classe */
{
  const metas = ler("talentos").filter((t) => /^Metam/.test(t.system.grupo)).map((t) => t.name);
  const s = novo([["Numeromante", 10]], metas);
  const a = ajustes(s, "Bola de Fogo", "numeromante");
  const custo = Object.fromEntries(a.metamagicos.map((x) => [x.id, x.pm]));
  assert.deepEqual([custo["acelerar-magia"], custo["ampliar-magia"], custo["aumentar-magia"], custo["maximizar-magia"], custo["potencializar-magia"], custo["substituicao-elemental"]], [4, 3, 1, 3, 1, 0]);
  assert.ok(!custo["estender-magia"] && !("toque-longinquo" in custo) && !("invocacao-aberrante" in custo), "só os que servem na magia");
  assert.equal(ajustes(novo([["Cronomante", 5]], metas), "Bola de Fogo", "cronomante").metamagicos.find((x) => x.id === "acelerar-magia").pm, 3, "Celeridade Arcana");
  assert.equal(conta(s, "Bola de Fogo", "numeromante", { "potencializar-magia": 1, "maximizar-magia": 1 }).gasto, 7);
  assert.equal(conta(s, "Bola de Fogo", "numeromante", { "magia-camuflada": 3 }).gasto, 6);
  assert.equal(conta(s, "Bola de Fogo", "numeromante", { multiplicar: 1 }).gasto, 3, "Multiplicar Metamagia só com Potencializar");
  assert.equal(conta(s, "Bola de Fogo", "numeromante", { multiplicar: 1, "potencializar-magia": 1 }).gasto, 5);
  assert.equal(conta(s, "Bola de Fogo", "numeromante", { germinar: 1 }).gasto, 6);
}
assert.equal(conta(novo([["Cronomante", 5]], ["Ecos"]), "Bola de Fogo", "cronomante", { ecos: 1 }).gasto, 5);

/* Situacionais */
{
  const s = novo([["Druida", 15]]);
  Object.values(s.rep_talento).find((t) => t.xtal_concedido === "druida:sitio-sagrado").xtal_escolhas = "Divindade";
  assert.deepEqual([conta(s, "Relâmpago", "druida", {}).gasto, conta(s, "Relâmpago", "druida", {}).cd], [2, 0], "fora da forma: 1 PM a menos");
  Object.values(s.rep_talento).find((t) => t.xtal_concedido === "druida:forma-selvagem").xtal_estado = '{"on":true,"f":["bote"]}';
  assert.deepEqual([conta(s, "Relâmpago", "druida", {}).gasto, conta(s, "Relâmpago", "druida", {}).cd], [3, 2], "na forma: sem o desconto, CD +2");
}
{
  const s = novo([["Necromante", 5]], ["Ritual Macabro"]);
  const nome = compendio.find((m) => m.system.escola === "Necromancia" && m.system.ciclo === 3 && /^1 criatura/.test(m.system.alvo)).name;
  assert.deepEqual([conta(s, nome, "necromante", null, { base: 3 }).gasto, conta(s, nome, "necromante", { macabro: 2 }, { base: 3 }).gasto, conta(s, nome, "necromante", { epidemia: 1 }, { base: 3 }).gasto], [2, 1, 6]);
  assert.deepEqual(ids(ajustes(s, "Bola de Fogo", "necromante").opcoes), []);
}
assert.equal(conta(novo([["Cronomante", 5]], ["Regra de Três"]), "Bola de Fogo", "cronomante", { tres: 1 }).gasto, 1);
{
  const s = novo([["Cruzado", 6]], ["Resolução do Cruzado"]);
  const nome = compendio.find((m) => m.system.ciclo === 2 && m.system.alcance === "Pessoal" && m.system.tempo === "Ação Padrão").name;
  const com = { ...s, armadura: "Couro", armadura_ca: 2, armadura_equipado: true, rep_talento: { ...Object.fromEntries(Object.entries(s.rep_talento).filter(([, t]) => t.xtal_concedido !== "cruzado:arma-sagrada")), arma: { nome: "Arma Sagrada", xtal_concedido: "cruzado:arma-sagrada", xtal_estado: '{"arm":true}' } } };
  assert.deepEqual([conta(s, nome, "cruzado", { prece: 1 }).gasto, conta(com, nome, "cruzado", { prece: 1 }).gasto, conta(com, nome, "cruzado", {}).gasto], [4, 3, 2], "Resolução só com a Armadura Sagrada");
}
{ // Elfo: +2 de CD só nas arcanas
  const s = novo([["Cronomante", 1], ["Clérigo", 1]], [], { raca: "Elfos", rep_mods: { r: { xmod_origem: "raca:elfos#1", xmod_tipo: "Magia CD", xmod_nome: "Elfos (situacional: magias arcanas)", xmod_extra: 2, xmod_equip: false } } });
  s.rep_mods.r = { xmod_origem: "raca:elfos#1", xmod_tipo: "Magia CD", xmod_nome: "Elfos (situacional: magias arcanas)", xmod_extra: 2, xmod_equip: false };
  assert.deepEqual([conta(s, "Mísseis Mágicos", "cronomante").cd, conta(s, "Curar Ferimentos Leves", "clerigo").cd], [2, 0]);
}

/* Usos por dia: Item de Poder, Domínio da Magia, Dado Numeromântico */
{
  const s = novo([["Numeromante", 12]], ["Domínio da Magia"]);
  const usos = (chave) => Object.values(s.rep_talento).find((t) => t.xtal_concedido === chave || t.nome === chave).usos_atual;
  assert.deepEqual([usos("numeromante:item-poder"), usos("numeromante:dado-numeromantico"), usos("Domínio da Magia")], [1, 2, 2]);
  const c = conta(s, "Bola de Fogo", "numeromante", { "potencializar-magia": 1, dado: 1 }, { gratis: "objeto", dado: 5 });
  assert.deepEqual([c.gasto, c.cd, c.usos.length], [0, 5, 2]);
  assert.equal(ajustes(s, "Bola de Fogo", "numeromante").opcoes.find((o) => o.id === "dado").rola, "1d8");
  assert.equal(c.dano, 8, "dado (5) e modificador (3)");
  assert.ok(!c.notas.join("").includes("="), "o sinal de igual partiria a linha do chat");
}

/* Habilidades que gastam PM ao serem usadas */
{
  const custo = (s, nome) => custoEmPm(s, Object.values(s.rep_talento).find((t) => t.nome.startsWith(nome)), { catalogo, numero: (c) => f(s).numero(c) });
  const cro = novo([["Cronomante", 5]]);
  assert.deepEqual(custo(cro, "Piscadela"), { minimo: 1, maximo: 1, passo: 1, reserva: reserva(cro, "cronomante") });
  assert.equal(custo(cro, "Item de Poder"), null);
  assert.equal(custo(novo([["Senhor das Feras", 8]], ["Instinto de Sobrevivência"]), "Instinto").maximo, 2);
  const g = custo(novo([["Clérigo", 6]], ["Conjurar Arma"]), "Conjurar Arma");
  assert.deepEqual([g.minimo, g.maximo, g.passo], [0, 6, 2]);
  const nomes = new Set([...ler("talentos"), ...ler("talentos-de-classe")].map((t) => slug(t.name)));
  for (const k of Object.keys(CUSTOS_EM_PM)) {
    const [classe, h] = k.split(":");
    assert.ok(h ? catalogo.classes.find((c) => c.id === classe)?.habilidades.some((x) => x.id === h) : nomes.has(k), k);
  }
}

/* Fórmulas */
const base = { dados: [], cura: 0, dano: 0 };
assert.equal(formulaAjustada("6d6 + 5", { ...base, potencializar: true }), "floor((6d6 + 5)*1.5)");
assert.equal(formulaAjustada("6d6 + 5", { ...base, maximizar: true }), "36 + 5");
assert.equal(formulaAjustada("6d6 + 5", { ...base, maximizar: true, potencializar: true }), "36 + 5 + floor((6d6 + 5)/2)");
assert.equal(formulaAjustada("6d6", { ...base, minimo: true, umDado: true, dano: 3 }), "(6*1d6min3) + 3");
assert.equal(formulaAjustada("2d6", { ...base, dados: ["2d6"] }), "2d6 + 2d6");
const macro = "{{Ataque: [[1d20+@{toque_cac}]]}}{{CD: [[@{magia_cd}]]}}{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}";
assert.equal(macroAjustada(macro, contaDoLancamento(3, { autos: [], opcoes: [], metamagicos: [], gratis: [], magia: {} }), { dano: "6d6" }), macro, "sem ajustes, nada muda");
assert.equal(macroAjustada(macro, { ...base, cd: 2, ataque: 2, dano: 3, notas: ["Foco"] }, { dano: "6d6" }),
  "{{Ataque: [[1d20+(@{toque_cac} + 2)]]}}{{CD: [[(@{magia_cd} + 2)]]}}{{Dano: [[6d6 + @{dano_magia} + 3]]}}{{Ajustes: Foco}}");

assert.equal(macroAjustada("[[1d20+@{toque_dis}]]", { ...base, ataque: 4, notas: [] }, { atributo: "@{int_mod}" }), "[[1d20+(@{toque_dis} - @{toque_dis_mod} + @{int_mod} + 4)]]");

/* Janela: o que está marcado volta igual */
{
  const s = novo([["Numeromante", 15]], ["Potencializar Magia", "Magia Camuflada", "Especialização em Raio"]);
  const a = ajustes(s, "Bola de Fogo", "numeromante");
  const html = conteudoDosAjustes(a);
  for (const x of ["aj-potencializar-magia", "aj-magia-camuflada", "aj-dado", "aj-dentro", "aj-raio", 'name="gratis"']) assert.ok(html.includes(x), x);
  const lido = lerLancamento({ aprimorar: { checked: false }, "aj-potencializar-magia": { checked: true }, "aj-magia-camuflada": { value: "2" }, gratis: { value: "" } }, { ajustes: a });
  assert.equal(contaDoLancamento(3, a, lido).gasto, 6);
}
console.log("ajustes-de-magia: ok");
