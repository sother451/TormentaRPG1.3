/** Os toques da aba Ataques e as magias de toque usam a mesma conta; só o atributo pode mudar (o do conjurador). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { abaDeMagias } from "../module/roll20/aba-magias.mjs";
import { ajustesDaMagia, contaDoLancamento, macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { ataquesDaMagia, macroCurta } from "../module/roll20/chat-da-magia.mjs";
import { atributoDoConjurador } from "../module/roll20/conjuracao.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { avaliarAritmetica, FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const CATALOGO = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), MAGIAS = ler("magias");
const linha = (nome) => { const m = MAGIAS.find((x) => x.name === nome); return linhaDeItem({ type: "magia", name: m.name, system: m.system }).dados; };
const base = { for_valor: 14, des_valor: 16, int_valor: 20, toque_cac_mod: "@{for_mod}", toque_dis_mod: "@{des_mod}", rep_mods: {},
  rep_class: { c: { ordem: 1, xclass_nome: "Mago", xclasse_nivel: 8, xclasse_bba: "0.5" } }, rep_pms: { a: { ordem: 1, xpm_tradicao: "Arcana", xpm_habilidade: "@{int_mod}", xpm_uso: true, xpm_atual: 12 } } };
const mod = (xmod_tipo, xmod_extra) => ({ rep_mods: { m: { xmod_equip: true, xmod_nome: "Bônus", xmod_tipo, xmod_extra, xmod_habilidade: "0", xmod_fonte: "" } } });

/** [toque, toque à distância] na aba, na magia lançada pelo conjurador e na magia sem conjurador (varinha). */
function numeros(mais) {
  const s = { ...base, ...mais }, f = new FichaRoll20(s), aba = abaDeAtaques(s, f).ataques.slice(2).map((a) => Number(a.total.replace("−", "-")));
  const lancar = (doConjurador) => ["Toque Chocante", "Raio de Frio"].map((nome, i) => {
    const dados = linha(nome);
    assert.deepEqual(ataquesDaMagia(dados), [["cac"], ["dis"]][i], nome);
    const ajustes = ajustesDaMagia(s, dados, { catalogo: CATALOGO, reserva: "a", nivel: 1, numero: (c) => f.numero(c) });
    const macro = macroAjustada(macroCurta(dados, { conhecida: true }), contaDoLancamento(1, ajustes, null, { system: s }), { dano: dados.xmagias_dano, atributo: doConjurador ? atributoDoConjurador(s, dados, "a", CATALOGO) : "" });
    return avaliarAritmetica(f.expandir(/1d20\+((?:(?!\]\]).)+)\]\]/.exec(macro)[1], null, { numerico: true }));
  });
  return { aba, magia: lancar(true), varinha: lancar(false) };
}
const inicio = numeros({}), INT = 5, FOR = 2, DES = 3;
assert.deepEqual(inicio.magia, [inicio.aba[0] - FOR + INT, inicio.aba[1] - DES + INT], "a magia troca o atributo do toque pelo do conjurador");
for (const [rotulo, mais, soma] of [["temporário", { toque_cac_temp: 3, toque_dis_temp: 3 }, 3], ["Modificadores: Toques", mod("Toques", 2), 2], ["Modificadores: Testes", mod("Testes", -2), -2], ["tamanho", { tamanho: "1" }, 1]]) {
  const n = numeros(mais);
  for (const onde of ["aba", "magia", "varinha"]) assert.deepEqual(n[onde], inicio[onde].map((x) => x + soma), `${rotulo} em ${onde}`);
  assert.deepEqual(n.varinha, n.aba, `varinha com ${rotulo}: igual à aba`);
}
const comInt = numeros({ toque_cac_mod: "@{int_mod}", toque_dis_mod: "@{int_mod}" });
assert.deepEqual([comInt.aba, comInt.magia, comInt.varinha], [inicio.magia, inicio.magia, inicio.magia], "com o atributo do conjurador, os três são iguais");
/* O quadro do toque mostra o valor das magias conhecidas, o mesmo do lançamento */
const quadros = (mais) => { const s = { ...base, ...mais }, f = new FichaRoll20(s); return abaDeAtaques(s, f, { magias: abaDeMagias(s, f, { catalogo: CATALOGO }) }).ataques.map((a) => a.magias); };
const conhecidas = { rep_magias0: { r: linha("Raio de Frio") }, rep_magias1: { t: linha("Toque Chocante") } };
assert.deepEqual(quadros({}), [null, null, null, null], "sem magia de toque, nada a mostrar");
const q = quadros(conhecidas);
assert.deepEqual([q[0], q[1], q[2].valor, q[3].valor], [null, null, `+${inicio.magia[0]}`, `+${inicio.magia[1]}`]);
assert.match(q[3].dica, /Raio de Frio \+13/);
const clerigo = { rep_class: { ...base.rep_class, d: { ordem: 2, xclass_nome: "Clérigo", xclasse_nivel: 1, xclasse_bba: "0.75" } }, sab_valor: 12,
  rep_pms: { a: { ...base.rep_pms.a, xpm_classe: "mago" }, d: { ordem: 2, xpm_tradicao: "Divina", xpm_classe: "clerigo", xpm_habilidade: "@{sab_mod}", xpm_uso: true } } };
const divina = Object.fromEntries(Object.entries(linha("Toque Chocante")).map(([k, x]) => [k, k === "xmagias_procedencia" ? "Divina" : x]));
assert.match(quadros({ ...conhecidas, ...clerigo, rep_magias1: { t: linha("Toque Chocante"), d: divina } })[2].valor, /^\+\d+ a \+\d+$/, "duas classes com atributos diferentes");
console.log("toques-e-magias: ok", JSON.stringify(inicio));
