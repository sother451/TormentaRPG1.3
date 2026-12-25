/** Atributos nulos (Anticarisma, Lich, Fantasma Santo, caixa "Nulo") e atributos em 0. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { atributosNulos, faixaDeAtributos, TORNA_NULO } from "../module/roll20/atributos-nulos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo, montarProgressao, podeAdicionarTalento, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../module/roll20/prerequisitos.mjs";
import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"));
const personagem = (classe, nivel, extra = {}) => {
  const s = { for_valor: 16, des_valor: 12, con_valor: 14, int_valor: 10, sab_valor: 10, car_valor: 18, tamanho: "0", rep_talento: {}, rep_mods: {},
    rep_class: { a: { ordem: 1, xclass_nome: classe, xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "4" } }, ...extra };
  let n = 0;
  for (const [k, v] of Object.entries(sincronizacaoDeHabilidades(s, catalogo, { novoId: () => `h${++n}`, apagar: () => ({}) }))) {
    if (typeof v === "object") s.rep_talento[k.split(".").at(-1)] = v;
  }
  return s;
};
const ficha = (s) => new FichaRoll20(structuredClone(s));

// As habilidades e talentos da tabela existem nas classes
for (const chave of Object.keys(TORNA_NULO)) {
  assert.ok(catalogo.classes.some((c) => [...c.habilidades, ...c.talentos].some((h) => (chave.includes(":") ? `${c.id}:${slug(h.nome)}` : slug(h.nome)) === chave)), chave);
}

/* ---------- Algoz e Bruxa: Carisma travado em 10 ---------- */
for (const classe of ["Algoz da Tormenta", "Bruxa da Tormenta"]) {
  const s = personagem(classe, 1);
  const f = ficha(s);
  assert.equal(f.numero("car"), 10, classe);
  assert.equal(f.numero("car_mod"), 0);
  // Nada mexe: Temp, talentos da Tormenta, +1 de nível par, Modificadores
  s.car_temp = -9;
  s.rep_mods = { t: { xmod_equip: true, xmod_nome: "Tormenta", xmod_tipo: "CAR", xmod_habilidade: "0", xmod_extra: -6 } };
  assert.equal(ficha(s).numero("car"), 10);
  assert.equal(ficha(s).numero("car_mod"), 0);
  assert.equal(s.car_valor, 18, "o valor digitado continua guardado");
  assert.deepEqual(faixaDeAtributos(s, ficha(s)).map((x) => x.nome), ["Carisma nulo"], "sem Inconsciente");
  // Intimidação: For (+3) e Con (+2); as outras de Carisma falham
  assert.equal(f.numero("intimidacao_outros"), 5);
  assert.equal(ficha({ ...s, intimidacao_hab: "@{for_mod}" }).numero("intimidacao"), f.numero("intimidacao"), "FOR escolhida na perícia não conta duas vezes");
  assert.ok(f.periciasQueFalham().includes("diplomacia") && f.periciasQueFalham().includes("enganacao"));
  assert.ok(!f.periciasQueFalham().includes("intimidacao") && !f.periciasQueFalham().includes("percepcao"));
}
// Saiu da classe: volta o valor digitado
const comum = personagem("Guerreiro", 5);
assert.equal(ficha(comum).numero("car_mod"), 4);
assert.deepEqual(ficha(comum).periciasQueFalham(), []);
assert.deepEqual(faixaDeAtributos(comum, ficha(comum)), []);

/* ---------- Lich, Fantasma Santo e caixa Nulo ---------- */
const lich = personagem("Necromante", 20);
const pvAntes = ficha(lich);
lich.rep_talento.l = { nome: "Ritual do Lich", xtal_vaga: "c-necromante-20" };
assert.equal(ficha(lich).numero("con_mod"), 0);
assert.equal(pvAntes.numero("con_mod"), 2);
assert.equal(atributosNulos({ rep_talento: { a: { nome: "Fantasma Santo" } } }).for.via, "Fantasma Santo");
assert.deepEqual(atributosNulos({ rep_talento: { a: { nome: "Fantasma Santo", xtal_semprereq: "20º nível" } } }), {}, "talento desligado não vale");
const manual = ficha({ ...comum, int_nulo: true, int_valor: 3 });
assert.deepEqual([manual.numero("int"), manual.numero("int_mod")], [10, 0]);

/* ---------- Atributo em 0 (não nulo) ---------- */
const zero = (campos) => { const s = { ...comum, ...campos }; return faixaDeAtributos(s, ficha(s)); };
assert.equal(ficha({ ...comum, car_temp: -18 }).numero("car_mod"), -5, "0 não é nulo");
assert.match(zero({ car_temp: -18 })[0].texto, /CA 5/);
assert.deepEqual([["for_temp", -16], ["des_temp", -12], ["con_temp", -14], ["int_temp", -10], ["sab_temp", -10], ["car_temp", -18]].map(([k, v]) => zero({ [k]: v })[0].nome),
  ["Paralisado", "Paralisado", "Morte", "Inconsciente", "Inconsciente", "Inconsciente"]);
assert.match(zero({ for_temp: -16, tamanho: "1" })[0].texto, /CA 6/);
assert.deepEqual(faixaDeAtributos({ for_valor: 0 }, ficha({ for_valor: 0 })), [], "ficha em branco não avisa");

/* ---------- Pré-requisito: não compra mais, não perde o que tem ---------- */
{
  const s = personagem("Algoz da Tormenta", 1);
  const ctx = contextoDaFicha(s, ficha(s), catalogo, {}, { mestre: true });
  for (const pre of ["Carisma 13", "Carisma 10", "Carisma 7 ou menos"]) {
    assert.equal(conferirPrerequisitos(pre, ctx).ok, false, `${pre}: não compra mais`);
    assert.notEqual(conferirPrerequisitos(pre, ctx, { naFicha: true }).ok, false, `${pre}: não perde o que tem`);
  }
  assert.notEqual(conferirPrerequisitos("Destreza ou Carisma 12", ctx).ok, false, "vale o outro atributo");
  assert.equal(conferirPrerequisitos("Carisma 13, Destreza 20", ctx, { naFicha: true }).ok, false, "o resto do pré-requisito continua valendo");
  // Na Progressão: Atraente (Carisma 14) que já está na ficha não gera aviso; Comandar (Carisma 14) fica travado
  s.rep_talento.t = { nome: "Atraente" };
  const c2 = contextoDaFicha(s, ficha(s), catalogo, {});
  const prog = montarProgressao(s, catalogo, { conferir: (t, o) => conferirPrerequisitos(t, c2, o) });
  assert.ok(!prog.avisos.some((a) => a.nome === "Atraente"));
  const comandar = prog.niveis[0].vagas[0].grupos.flatMap((g) => g.opcoes).find((o) => o.nome === "Comandar");
  // Talento da Tormenta (Identidade Fraca) continua à venda; os dois outros talentos da Tormenta seguem exigidos
  const tormenta = (sys) => {
    const x = contextoDaFicha(sys, ficha(sys), catalogo, {});
    const conferir = (t, o) => conferirPrerequisitos(t, x, o);
    const op = montarProgressao(sys, catalogo, { conferir }).niveis[0].vagas[0].grupos.flatMap((g) => g.opcoes).find((o) => o.nome === "Identidade Fraca");
    assert.equal(podeAdicionarTalento(sys, catalogo, "Identidade Fraca", conferir).ok, !op.travado, "arrastar e escolher dão o mesmo resultado");
    return op;
  };
  assert.ok(tormenta(s).travado && !/Carisma/.test(tormenta(s).falta), tormenta(s).falta);
  s.rep_talento.u = { nome: "Carapaça" }; s.rep_talento.w = { nome: "Sangue Ácido" };
  assert.equal(tormenta(s).travado, false);
  // Sem Carisma nulo, a exigência de Carisma 7 ou menos continua
  assert.ok(/Carisma/.test(tormenta({ ...comum, rep_talento: { u: { nome: "Carapaça" }, w: { nome: "Sangue Ácido" } } }).falta));
  assert.ok(comandar.travado && /Carisma 14/.test(comandar.falta));
}
console.log("nulos.test.mjs: todos os testes passaram");
