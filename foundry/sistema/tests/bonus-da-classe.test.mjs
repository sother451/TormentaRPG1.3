/** Talentos bônus da primeira classe: uma linha para cada um na aba Habilidades, sem contar bônus duas vezes. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { modificadoresDosTalentos } from "../module/roll20/bonus-talentos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../module/roll20/prerequisitos.mjs";
import { gruposDeTalentos, montarCatalogo, montarProgressao, sincronizacaoDeHabilidades, talentoDoCatalogo } from "../module/roll20/progressao.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let n = 0;
const op = { novoId: () => `h${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function sincronizar(s) {
  for (const [caminho, valor] of Object.entries(sincronizacaoDeHabilidades(s, catalogo, op))) {
    const partes = caminho.replace(/^system\./, "").split("."), u = partes.pop();
    let o = s;
    for (const p of partes) o = o[p] ??= {};
    if (u.startsWith("-=")) delete o[u.slice(2)]; else o[u] = valor;
  }
  assert.deepEqual(sincronizacaoDeHabilidades(s, catalogo, op), {}, "a segunda vez não muda nada");
  return s;
}
const ficha = (classe, mais = {}) => ({ for_valor: 10, int_valor: 10, rep_mods: {}, rep_talento: {}, rep_class: { a: { ordem: 1, xclass_nome: classe, xclasse_nivel: 1 } }, ...mais });
const bonus = (s) => Object.values(s.rep_talento).filter((t) => /^bonus:/.test(t.xtal_concedido ?? "")).map((t) => t.nome);

for (const c of catalogo.classes) {
  const s = sincronizar(ficha(c.nome));
  assert.equal(bonus(s).length > 0, c.categoria === "basica", c.nome);
  for (const t of Object.values(s.rep_talento).filter((x) => /^bonus:/.test(x.xtal_concedido))) {
    assert.ok(talentoDoCatalogo(catalogo, t.nome), `${c.nome}: ${t.nome} não está no compêndio`);
    assert.ok(t.descricao.length > 40 && !/[<>]|Pré-requisitos/.test(t.descricao), `${c.nome}: ${t.nome}: ${t.descricao}`);
  }
}
const g = sincronizar(ficha("Guerreiro"));
assert.deepEqual(bonus(g), ["Usar Armaduras Leves", "Usar Armaduras Médias", "Usar Armaduras Pesadas", "Usar Armas Simples", "Usar Armas Marciais", "Usar Escudos", "Resistência Aprimorada (Fortitude)"]);
assert.deepEqual(bonus(sincronizar(ficha("Ladino"))).slice(-2), ["Resistência Aprimorada (Reflexo)", "Usar Venenos"]);
assert.ok(bonus(sincronizar(ficha("Ranger"))).includes("Rastrear") && bonus(sincronizar(ficha("Cavaleiro Arcano"))).includes("Usar Escudos"));

// A Resistência Aprimorada conta uma vez só (+2)
const fort = (s) => [...modificadoresDosTalentos(s, catalogo).values()].filter((m) => /Resistência Aprimorada/.test(m.nome));
assert.deepEqual(fort(g).map((m) => [m.tipo, m.extra]), [["Fortitude", 2]]);
assert.equal(fort({ ...g, rep_talento: { ...g.rep_talento, x: { nome: "Resistência Aprimorada (Vontade)", xtal_vaga: "n1-geral" } } }).length, 2);

// Na Progressão: não aparecem como "sem vaga", não são oferecidos de novo; Resistência (outra) continua
const ctx = contextoDaFicha(g, new FichaRoll20(structuredClone(g)), catalogo, {});
const prog = montarProgressao(g, catalogo, { conferir: (t, o) => conferirPrerequisitos(t, ctx, o) });
const nomes = prog.niveis[0].vagas[0].grupos.flatMap((x) => x.opcoes).map((o) => o.nome);
assert.deepEqual([prog.semVaga, prog.avisos], [[], []]);
assert.ok(!nomes.includes("Usar Escudos") && nomes.includes("Resistência Aprimorada") && nomes.includes("Usar Armas Exóticas"));

// O que o jogador já tinha digitado não se repete; o que ocupa uma vaga não atrapalha
const digitado = sincronizar(ficha("Guerreiro", { rep_talento: { a: { ordem: 1, nome: "Usar Armas (simples e marciais)" }, b: { ordem: 2, nome: "Usar Escudo" } } }));
assert.deepEqual(bonus(digitado), ["Usar Armaduras Leves", "Usar Armaduras Médias", "Usar Armaduras Pesadas", "Resistência Aprimorada (Fortitude)"]);
// Trocar de classe troca os talentos; a segunda classe não dá os dela, só o escolhido na vaga
g.rep_class.a.xclass_nome = "Necromante";
g.rep_class.b = { ordem: 2, xclass_nome: "Ladino", xclasse_nivel: 1 };
g.rep_talento.m = { nome: "Usar Venenos", tipo: "Talento", xtal_vaga: "c-ladino-adicional" };
sincronizar(g);
assert.deepEqual(bonus(g), ["Usar Armas Simples", "Resistência Aprimorada (Vontade)"]);
assert.deepEqual(gruposDeTalentos(Object.entries(g.rep_talento).map(([id, v]) => ({ id, v })), { catalogo }).bonus.map((l) => l.v.nome).sort(), ["Resistência Aprimorada (Vontade)", "Usar Armas Simples", "Usar Venenos"]);
console.log("bonus-da-classe.test.mjs: todos os testes passaram");
