/** Classes conjuradoras: reserva de PM, CD e magias conhecidas. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { ajusteDePmAtual, atributoDoConjurador, cdDaMagia, CONJURACAO, itensDeMagia, itensDeTroca, trocaPeloId, magiasConhecidas, modsPermanentes, resumoDasReservas, sincronizacaoDePm } from "../module/roll20/conjuracao.mjs";
import { contextoDaProgressao } from "../module/roll20/contexto.mjs";
import { maiorNivelDeMagia, reservaDaMagia, tradicoesDaMagia } from "../module/roll20/magias.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const compendio = ler("magias");
let n = 0;
const ops = { novoId: () => `p${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function aplicar(s, u) {
  for (const [k, v] of Object.entries(u)) {
    const p = k.replace(/^system\./, "").split(".");
    let o = s;
    for (const x of p.slice(0, -1)) o = o[x] ??= {};
    if (p.at(-1).startsWith("-=")) delete o[p.at(-1).slice(2)]; else o[p.at(-1)] = v;
  }
  return Object.keys(u).length;
}
const classes = (...cs) => Object.fromEntries(cs.map(([xclass_nome, xclasse_nivel], i) => [`c${i}`, { ordem: i + 1, xclass_nome, xclasse_nivel }]));
const nova = (cs, mais = {}) => ({ int_valor: 16, sab_valor: 14, rep_mods: {}, rep_talento: {}, rep_class: classes(...cs), ...mais });
const f = (s) => new FichaRoll20(structuredClone(s));
const sinc = (s) => { const x = f(s); return aplicar(s, sincronizacaoDePm(s, catalogo, ops, (c) => x.numero(c))); };
const conhecidas = (s) => magiasConhecidas(s, catalogo, modsPermanentes(s, f(s)));
const reservas = (s) => Object.entries(s.rep_pms ?? {}).map(([id, l]) => [l.xpm_classe, l.xpm_tradicao, f(s).numero("xpm_total", f(s).linha("pms", id)), l.xpm_atual]);

for (const id of Object.keys(CONJURACAO)) assert.ok(catalogo.classes.some((c) => c.id === id), `classe ${id}`);

/* PM: base + modificador + PM por nível seguinte (INT 16 = +3, SAB 14 = +2) */
for (const [nome, nivel, total] of [["Clérigo", 1, 3], ["Clérigo", 5, 15], ["Druida", 3, 9], ["Cruzado", 4, 9], ["Ranger", 1, 3], ["Senhor das Feras", 2, 5], ["Cronomante", 3, 12],
  ["Numeromante", 1, 6], ["Necromante", 3, 10], ["Geomante (Naturalista)", 2, 7], ["Artifice", 2, 7], ["Cavaleiro Arcano", 2, 9], ["Usurpador", 3, 9]]) {
  const s = nova([[nome, nivel]]);
  sinc(s);
  assert.deepEqual(reservas(s).map((r) => r.slice(2)), [[total, total]], nome);
  assert.equal(s.magia_cd_mod, `@{${CONJURACAO[Object.values(s.rep_pms)[0].xpm_classe].hab}_mod}`, nome);
  assert.equal(sinc(s), 0, `${nome}: segunda vez não muda nada`);
}
{ // Quem não conjura não ganha nada
  const s = nova([["Guerreiro", 5]]);
  assert.equal(sinc(s), 0);
  assert.equal(conhecidas(s).classes.length, 0);
}
{ // Subir de nível: os PM novos entram em Atual; tirar a classe leva a reserva e a CD
  const s = nova([["Clérigo", 1]]);
  sinc(s);
  const id = Object.keys(s.rep_pms)[0];
  s.rep_pms[id].xpm_atual = 1;
  s.rep_class.c0.xclasse_nivel = 3;
  sinc(s);
  const atual = () => { const x = f(s); return aplicar(s, ajusteDePmAtual(s, (i) => x.numero("xpm_total", x.linha("pms", i)))); };
  atual();
  assert.deepEqual(reservas(s), [["clerigo", "Divina", 9, 7]]);
  assert.equal(atual(), 0);
  s.rep_class = classes(["Guerreiro", 3]);
  sinc(s);
  assert.deepEqual([reservas(s), s.magia_cd_mod, s.xcd_auto], [[], "0", ""]);
}
{ // A linha feita à mão é aproveitada sem perder o que o jogador escreveu; a habilidade da CD também
  const s = nova([["Clérigo", 5]], { magia_cd_mod: "@{car_mod}", rep_pms: { m: { ordem: 1, xpm_nivel: 4, xpm_base: 6, xpm_habilidade: "@{sab_mod}", xpm_pmnivel: "0", xpm_atual: 2 } } });
  sinc(s);
  assert.deepEqual(Object.keys(s.rep_pms), ["m"]);
  assert.deepEqual([s.rep_pms.m.xpm_base, s.rep_pms.m.xpm_pmnivel, s.rep_pms.m.xpm_nivel, s.rep_pms.m.xpm_atual, s.magia_cd_mod], [6, "3", 5, 2, "@{car_mod}"]);
  assert.equal(sinc(s), 0);
}
{ // Multiclasse: reservas separadas; cada magia usa os PM e a CD da sua classe
  const s = nova([["Clérigo", 3], ["Cronomante", 2]]);
  sinc(s);
  assert.deepEqual(reservas(s).map((r) => r.slice(0, 3)), [["clerigo", "Divina", 9], ["cronomante", "Arcana", 9]]);
  const [cle, cro] = Object.keys(s.rep_pms);
  assert.equal(reservaDaMagia(s, "Nenhum", "cronomante"), cro);
  assert.equal(cdDaMagia(s, { xmagias_vaga: "clerigo:n1" }, cle, catalogo), "");
  assert.equal(cdDaMagia(s, { xmagias_vaga: "cronomante:n1" }, cro, catalogo), "(@{magia_cd} - @{magia_cd_mod} + @{int_mod})");
  const r = resumoDasReservas(s, f(s), conhecidas(s));
  assert.deepEqual([r[cle].cd, r[cro].cd, r[cle].prepara], [14, 15, 4], "10 + metade do nível (2) + modificador");
}
{ // Prestígio soma na classe arcana
  const s = nova([["Necromante", 5], ["Bruxa da Tormenta", 2]]);
  assert.deepEqual([conhecidas(s).classes[0].nivel, conhecidas(s).classes[0].ciclo, maiorNivelDeMagia(s)], [7, 4, 4]);
}

/* Magias conhecidas: truques + 1º ciclo + as de cada nível, com o ciclo de cada nível */
const conta = (cs, mais) => { const s = nova(cs, mais); return conhecidas(s).classes[0].grupos.map((g) => [g.id.split(":")[1], g.quantas, g.max]); };
assert.deepEqual(conta([["Clérigo", 5]]), [["truques", 5, 0], ["n1", 5, 1], ["n2", 2, 1], ["n3", 2, 2], ["n4", 2, 2], ["n5", 2, 3]]);
assert.deepEqual(conta([["Ranger", 4]]), [["truques", 4, 0], ["n1", 3, 1], ["n2", 2, 1], ["n3", 2, 1], ["n4", 2, 2]]);
assert.deepEqual(conta([["Artifice", 2]]), [["n1", 4, 1], ["n2", 1, 1]]);
assert.deepEqual(conta([["Geomante (Naturalista)", 2]]), [["truques", 5, 0], ["n1", 4, 1], ["n2", 1, 1]]);
assert.equal(conta([["Clérigo", 20]]).at(-1)[2], 9);
assert.equal(conta([["Ranger", 20]]).at(-1)[2], 6);
assert.equal(conta([["Clérigo", 1]], { sab_valor: 14, sab_temp: 6 })[1][1], 5, "Sabedoria temporária não dá magia");
assert.deepEqual(conta([["Clérigo", 2]], { rep_talento: { e: { nome: "Estudos Diletantes" } } }).at(-1), ["n2", 3, 1]);
assert.ok(conta([["Necromante", 15]]).some(([id, q, max]) => id === "necronomicon" && q === 5 && max === 6));
assert.deepEqual(conhecidas(nova([["Cavaleiro Arcano", 3]])).classes[0].grupos, []);

/* As que já estão na ficha ocupam os lugares sozinhas */
{
  const m = (nome, mais = {}) => ({ xmagias_nome: nome, xmagias_procedencia: "Divina", xmagias_descritor: "Cura", ...mais });
  const s = nova([["Clérigo", 3]], { rep_magias0: { a: m("Luz"), b: m("Globos", { xmagias_fora: true }) }, rep_magias1: { c: m("Curar"), d: m("Bola", { xmagias_procedencia: "Arcana" }), v: m("") },
    rep_magias2: { e: m("Dois"), f: m("Tres"), g: m("Quatro") } });
  const { classes: [c], amais } = conhecidas(s);
  assert.deepEqual(c.grupos.map((g) => g.escolhidas.map((x) => x.nome)), [["Luz"], ["Curar"], [], ["Dois", "Tres"]]);
  assert.deepEqual(amais.map((x) => x.nome), ["Quatro", "Bola"]);
  assert.deepEqual([c.feitas, c.total], [4, 14]);
  s.rep_magias1.c.xmagias_vaga = "clerigo:n3";
  assert.deepEqual(conhecidas(s).classes[0].grupos[3].escolhidas.map((x) => x.nome), ["Curar", "Dois"], "o lugar escolhido vale primeiro");
}

/* Ataque das magias: atributo do conjurador */
{
  const atr = (s, vaga = "") => { sinc(s); const id = Object.entries(s.rep_pms ?? {}).find(([, l]) => l.xpm_classe === vaga.split(":")[0])?.[0] ?? null; return atributoDoConjurador(s, { xmagias_vaga: vaga }, id, catalogo); };
  assert.equal(atr(nova([["Numeromante", 1]]), "numeromante:n1"), "@{int_mod}");
  assert.equal(atr(nova([["Clérigo", 1]]), "clerigo:n1"), "@{sab_mod}");
  assert.equal(atr(nova([["Clérigo", 1], ["Numeromante", 1]]), "numeromante:n1"), "@{int_mod}", "multiclasse: o da classe da magia");
  assert.equal(atr(nova([["Numeromante", 1], ["Clérigo", 1]]), "clerigo:n1"), "@{sab_mod}");
  assert.equal(atr(nova([["Guerreiro", 1]])), "", "sem conjuração fica o da ficha");
  assert.equal(atr(nova([["Guerreiro", 1]], { magia_cd_mod: "@{car_mod}" })), "@{car_mod}", "escolhido à mão na CD");
}

/* Talento Devoto: duas divinas de nível 0, como um clérigo */
{
  const d = nova([["Guerreiro", 1]], { magia_cd_mod: "0", rep_talento: { t: { ordem: 1, nome: "Devoto", xtal_textos: "Luz|" } } });
  const lugar = conhecidas(d).devoto;
  assert.deepEqual([lugar.faltam, lugar.anotadas], [2, "Luz"]);
  const opcoes = itensDeMagia(lugar, compendio, d, catalogo);
  assert.ok(opcoes.length > 5 && opcoes.every((o) => o.ciclo === 0 && !o.travado));
  assert.ok(opcoes.every((o) => compendio.some((m) => m.name === o.nome && m.system.ciclo === 0 && tradicoesDaMagia(m).includes("Divina"))), "nenhuma só arcana");
  const ctx = () => contextoDaProgressao(d, f(d), [], { catalogo }).prog;
  assert.ok(ctx().ganhos.some((g) => g.onde === "Devoto" && /2 magias divinas de nível 0/.test(g.texto)));
  const antes = ctx().pendentes;
  const linha = (nome, vaga) => ({ xmagias_nome: nome, xmagias_procedencia: "Divina", xmagias_vaga: vaga });
  d.rep_magias0 = { a: linha(opcoes[0].nome, "devoto:truques"), b: linha(opcoes[1].nome, "") };
  assert.equal(ctx().pendentes, antes - 2, "a que já estava na ficha também ocupa o lugar");
  for (const l of Object.values(d.rep_magias0)) assert.equal(cdDaMagia(d, l, null, catalogo), "(@{magia_cd} - 0 + @{sab_mod})");
  assert.equal(conhecidas(nova([["Clérigo", 1]], { rep_talento: { t: { nome: "Devoto", xtal_concedido: "clerigo:devoto" } } })).devoto, null, "o da classe não dá as duas");
  assert.equal(atributoDoConjurador(d, d.rep_magias0.a, null, catalogo), "@{sab_mod}");
  assert.equal(Object.keys(contextoDaProgressao(d, f(d), [], { catalogo }).usos_devoto).length, 2);
  // Clérigo com o talento: primeiro enche os truques da classe
  const c = nova([["Clérigo", 1]], { rep_talento: { t: { nome: "Devoto" } }, rep_magias0: { a: linha("Luz", "") } });
  assert.deepEqual([conhecidas(c).devoto.faltam, conhecidas(c).classes[0].grupos[0].escolhidas.length], [2, 1]);
}

/* Janela: tradição, ciclo, escolas proibidas e magias só de devotos */
const lugar = (s, id) => conhecidas(s).classes.flatMap((c) => c.grupos).find((g) => g.id === id);
const itens = (s, id, mais) => itensDeMagia(lugar(s, id), compendio, s, catalogo, mais);
{
  const s = nova([["Clérigo", 5]], { divindade: "Justiça", rep_magias1: { a: { xmagias_nome: "Abençoar Água" } } });
  const cinco = itens(s, "clerigo:n5");
  assert.deepEqual([...new Set(cinco.map((i) => i.ciclo))], [3, 2, 1, 0]);
  const proc = new Map(compendio.map((m) => [m.flags.tormenta13.sourceId, m.system.procedencia]));
  assert.ok(cinco.every((i) => /divin/i.test(proc.get(i.id))), "só divinas");
  assert.ok(!cinco.some((i) => i.nome === "Abençoar Água"), "a que já está na ficha sai da lista");
  assert.ok(itens(s, "clerigo:truques").every((i) => i.ciclo === 0));
  const arma = compendio.find((m) => m.name === "Arma Espinhenta");
  const onde = (reino) => itensDeMagia({ ...lugar(s, "clerigo:n5"), max: 9 }, [arma], { ...s, divindade: reino }, catalogo)[0];
  assert.deepEqual([onde("Justiça").travado, onde("Mares").travado], [true, false]);
  assert.match(onde("Justiça").falta, /Natureza/);
  const cruz = nova([["Cruzado", 4]]);
  assert.ok(!itens(cruz, "cruzado:n4").some((i) => i.marcas.includes("Cura") || i.marcas.includes("Necromancia")));
  const nec = nova([["Necromante", 15]]);
  assert.ok(!itens(nec, "necromante:n3").some((i) => i.marcas.includes("Encantamento")));
  assert.ok(itens(nec, "necromante:necronomicon").every((i) => i.marcas.includes("Necromancia") && i.ciclo <= 6 && /divin/i.test(proc.get(i.id))));
  const art = itens(nova([["Artifice", 1]]), "artifice:n1");
  assert.ok(art.length && art.every((i) => i.ciclo === 1 && (i.marcas.includes("Abjuração") || i.marcas.includes("Transmutação")) && !/Instant/.test(i.detalhes)));
}
{ // Aba Progressão: conta como pendente e aparece no topo
  const s = nova([["Clérigo", 1]], { divindade: "Vida" });
  const { prog, reservas_magia } = contextoDaProgressao(s, f(s), [], { catalogo });
  assert.equal(prog.classes[0].magias.faltam, 10);
  assert.ok(prog.classes[0].magias.faltam === 10 && prog.ganhos.some((g) => g.onde === "Magias de Clérigo" && g.texto === "escolha 10 magias"));
  assert.deepEqual(reservas_magia, {});
}
{ // Substituir Magias: uma troca por nível que dá magia, por uma do maior ciclo daquele nível
  const classe = (s) => conhecidas(s).classes[0];
  const s = nova([["Clérigo", 5]], { divindade: "Vida",
    rep_magias0: { l: { xmagias_nome: "Luz", xmagias_vaga: "clerigo:truques" } },
    rep_magias1: { a: { xmagias_nome: "Abençoar Água", xmagias_vaga: "clerigo:n1" }, b: { xmagias_nome: "Curar Ferimentos Leves", xmagias_vaga: "clerigo:n4" } } });
  assert.deepEqual(classe(s).trocas.livres, [3, 4, 5], "no 2º nível ainda não há ciclo menor que o mais alto");
  const opcoes = () => itensDeTroca(classe(s), compendio).map((i) => [i.nome, i.ciclo, Number(/(\d+)º nível$/.exec(i.info)[1])]);
  assert.deepEqual(opcoes(), [["Abençoar Água", 3, 5], ["Curar Ferimentos Leves", 3, 5], ["Abençoar Água", 2, 3]], "truque (Luz) não sai");
  // Troca do 3º nível: Abençoar Água (1º ciclo) por uma de 2º, no mesmo lugar
  const t = trocaPeloId(classe(s), "2|1|a");
  const entram = itensDeMagia(t.lugar, compendio, s, catalogo);
  assert.ok(entram.length && entram.every((i) => i.ciclo === 2));
  assert.deepEqual(t.campos, { xmagias_vaga: "clerigo:n1", xmagias_procedencia: "Divina", xmagias_troca: "3>Abençoar Água" });
  delete s.rep_magias1.a;
  s.rep_magias2 = { x: { xmagias_nome: "Augúrio", ...t.campos } };
  assert.deepEqual([classe(s).trocas.feitas, classe(s).trocas.livres, conhecidas(s).amais], [[{ nivel: 3, saiu: "Abençoar Água", entrou: "Augúrio" }], [4, 5], []]);
  assert.deepEqual(classe(s).grupos.find((g) => g.id === "clerigo:n1").escolhidas.map((m) => m.nome), ["Augúrio"], "fica no lugar da que saiu, mesmo sendo de 2º ciclo");
  // Trocar a que já tinha entrado: só num nível depois do 3º, e o histórico continua
  assert.deepEqual(opcoes().filter(([nome]) => nome === "Augúrio"), [["Augúrio", 3, 5]]);
  const de5 = trocaPeloId(classe(s), "3|2|x");
  assert.equal(de5.campos.xmagias_troca, "3>Abençoar Água|5>Augúrio");
  delete s.rep_magias2.x;
  s.rep_magias3 = { y: { xmagias_nome: "Dissipar Magia", ...de5.campos } };
  assert.deepEqual(classe(s).trocas.feitas.map((x) => [x.nivel, x.saiu, x.entrou]), [[3, "Abençoar Água", "Augúrio"], [5, "Augúrio", "Dissipar Magia"]]);
  assert.ok(!opcoes().some(([, ciclo]) => ciclo === 3), "a troca do 5º nível já foi usada");
  assert.equal(trocaPeloId(classe(s), "3|1|b"), null);
  // Nível a menos: a troca deixa de valer e a magia aparece como além das conhecidas
  s.rep_class.c0.xclasse_nivel = 4;
  assert.deepEqual(conhecidas(s).amais.map((m) => m.nome), ["Dissipar Magia"]);
  // 1º nível não troca; classe sem magias do compêndio também não
  assert.deepEqual(classe(nova([["Clérigo", 1]])).trocas, { feitas: [], livres: [], opcoes: [] });
  assert.equal(classe(nova([["Usurpador", 5]])).trocas.livres.length, 0);
}
console.log("conjuracao.test.mjs: todos os testes passaram");
