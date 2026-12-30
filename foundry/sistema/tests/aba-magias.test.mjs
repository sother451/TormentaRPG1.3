// Aba Magias: reservas, preparadas, conhecidas, números iguais aos do botão Lançar e o template.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import { abaDeMagias, formulaCurta } from "../module/roll20/aba-magias.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";

const raiz = path.resolve(import.meta.dirname, "..");
const ler = (n) => JSON.parse(fs.readFileSync(path.join(raiz, "data", `${n}.json`), "utf8"));
const magias = ler("magias");
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const linha = (nome, mais = {}) => { const m = magias.find((x) => x.name === nome); assert.ok(m, nome); const { secao, dados } = linhaDeItem({ type: "magia", name: m.name, system: m.system }); return [secao, { ...dados, ...mais }]; };
function ficha(classe, nivel, lista, mais = {}) {
  const s = { rep_class: { a: { ordem: 1, xclass_nome: classe, xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "5" } }, ...mais };
  lista.forEach(([secao, dados], i) => { (s[`rep_${secao}`] ??= {})[`m${i}`] = { ordem: i + 1, ...dados }; });
  return s;
}
const aba = (s, o = {}) => abaDeMagias(s, new FichaRoll20(s), { catalogo, ...o });

// Fórmulas: soma o que não é dado
assert.equal(formulaCurta("2d4+2 + (floor(7/2) + 0 + 0 + 0)"), "2d4 + 5");
assert.equal(formulaCurta("(1d8 + 1) - 3"), "1d8 - 2");
assert.equal(formulaCurta("1d6 + 2d4 + 0"), "1d6 + 2d4");
assert.equal(formulaCurta("floor((6d6 + 5)*1.5)"), "floor((6d6+5)*1.5)");
assert.equal(formulaCurta("10 + 2"), "12");
assert.equal(formulaCurta("metade dos PV"), "metade dos PV");

const pms = { p: { ordem: 1, xpm_classe: "cronomante", xpm_tradicao: "Arcana", xpm_nivel: 7, xpm_base: 3, xpm_habilidade: "@{int_mod}", xpm_pmnivel: "3", xpm_atual: 2 } };
const s = ficha("Cronomante", 7, [linha("Raio de Frio", { xmagias_info: true }), linha("Mísseis Mágicos", { xmagias_info: true }), linha("Bola de Fogo", { xmagias_info: true }), linha("Invisibilidade")],
  { int_valor: 18, magia_cd_mod: "@{int_mod}", rep_pms: pms });
const a = aba(s);
assert.equal(a.lista, "preparadas");
assert.deepEqual(a.preparadas.magias.map((m) => m.nome), ["Raio de Frio", "Mísseis Mágicos", "Bola de Fogo"], "em ordem de ciclo");
assert.equal(a.conhecidas.total, 4);
const f = new FichaRoll20(s);
assert.deepEqual(a.reservas[0].preparadas, { feitas: 2, limite: f.numero("meio_nivel") + f.numero("int_mod"), passou: false, livres: f.numero("meio_nivel") + f.numero("int_mod") - 2 });
assert.equal(a.reservas[0].pm.atual, 2);
assert.equal(a.reservas[0].pm.total, f.numero("xpm_total", f.linha("pms", "p")));
assert.equal(a.reservas[0].pm.pouco, true);
const [raio, misseis, bola] = a.preparadas.magias;
assert.equal(raio.cd, f.numero("magia_cd"));
assert.deepEqual(raio.ataques.map((x) => x.nome), ["Toque à distância"]);
assert.equal(misseis.cd, null, "sem teste de resistência não mostra CD");
assert.equal(misseis.semPm, false);
assert.equal(bola.semPm, true, "3 PM com 2 na reserva");
assert.equal(bola.gasto, 3);
assert.match(bola.dano, /^\d+d6( \+ \d+)?$/);
assert.ok(raio.versoes.some((v) => v.nome === "Raio Polar" && v.custo === "8 PM"));
assert.equal(a.filtros.find((x) => x.chave === "ciclo").opcoes.length, 4);

// Preparadas acima do limite: só avisa
const muitas = ficha("Cronomante", 1, Array.from({ length: 6 }, () => linha("Sono", { xmagias_info: true })), { int_valor: 12, rep_pms: { p: { ...pms.p, xpm_nivel: 1 } } });
assert.equal(aba(muitas).reservas[0].preparadas.passou, true);
// Fora das conhecidas não conta na classe
for (const l of Object.values(muitas.rep_magias1)) l.xmagias_fora = true;
assert.equal(aba(muitas).reservas[0].preparadas.feitas, 0);

// Truques não contam no limite do dia
const truques = ficha("Cronomante", 1, Array.from({ length: 6 }, () => linha("Luz", { xmagias_info: true })), { int_valor: 12, rep_pms: { p: { ...pms.p, xpm_nivel: 1 } } });
assert.deepEqual([aba(truques).reservas[0].preparadas.feitas, aba(truques).preparadas.total], [0, 6]);

// Devoto: usos do dia
const d = ficha("Guerreiro", 3, [linha("Luz", { xmagias_vaga: "devoto:truques", xmagias_procedencia: "Divina", xmagias_info: true, xmagias_usos: 0 })], { rep_talento: { t: { ordem: 1, nome: "Devoto" } } });
assert.deepEqual([aba(d).preparadas.magias[0].usos.restam, aba(d).preparadas.magias[0].usos.acabou], [0, true]);
assert.deepEqual(aba(d).reservas, []);

// Sem catálogo ainda abre; linha vazia nasce aberta para preencher
const vazia = ficha("Clérigo", 1, [["magias2", {}]]);
const v = abaDeMagias(vazia, new FichaRoll20(vazia)).conhecidas.grupos[0].magias[0];
assert.deepEqual([v.nome, v.aberta, v.editando], ["Magia sem nome", true, true]);

// Template: cada campo salvo aparece uma vez só no formulário, com todos os da linha de magia editáveis
Handlebars.registerHelper("eq", (x, y) => x === y);
Handlebars.registerHelper("or", (...x) => x.slice(0, -1).some(Boolean));
for (const n of ["progressao", "magias", "estatisticas", "habilidades", "inventario", "personagem", "parametros", "ataques", "companheiro", "regras"]) Handlebars.registerPartial(`systems/tormenta13/templates/actor/${n}.hbs`, n === "magias" ? fs.readFileSync(path.join(raiz, "templates/actor/magias.hbs"), "utf8") : "");
const hbs = fs.readFileSync(path.join(raiz, "templates/actor/ficha-roll20.hbs"), "utf8");
const i = hbs.indexOf('<div class="sheet-magia">');
assert.ok(i > 0);
const t = new FichaRoll20(s).paraTemplate(s);
const html = Handlebars.compile(hbs)({ ...t, aba_magias: a, ui: { aba: "magia", abertos: {}, detalhes: {} }, prog: {}, grupos_talento: {}, reservas_magia: {} });
const nomes = [...html.matchAll(/ name="(system\.(?:rep_magias\d|rep_pms|magia_cd|dano_magia|toque_)[^"]*)"/g)].map((m) => m[1]);
assert.equal(new Set(nomes).size, nomes.length, "campo repetido no formulário");
const SO_DA_TELA_ANTIGA = ["xmagias_info", "description_show", "macro_texto_show", "xmagias_vaga", "xmagias_troca", "xmagias_usos", "ordem"];
for (const campo of Object.keys(FICHA.repetiveis.magias1.salvos).filter((c) => !SO_DA_TELA_ANTIGA.includes(c))) assert.ok(nomes.includes(`system.rep_magias1.m1.${campo}`), campo);
for (const campo of ["xpm_nivel", "xpm_base", "xpm_habilidade", "xpm_pmnivel", "xpm_temp", "xpm_uso", "xpm_atual", "xpm_tradicao"]) assert.ok(nomes.includes(`system.rep_pms.p.${campo}`), campo);
for (const campo of ["magia_cd_mod", "magia_cd_temp", "dano_magia_mod", "dano_magia_temp", "toque_cac_mod", "toque_cac_temp", "toque_dis_mod", "toque_dis_temp"]) assert.ok(nomes.includes(`system.${campo}`), campo);
// Dano estranho não derruba a ficha
for (const dano of ["@{xmagias_dano}", "2d", "(1d6", "metade", "]]"]) assert.equal(aba(ficha("Cronomante", 3, [linha("Bola de Fogo", { xmagias_dano: dano })])).conhecidas.total, 1, dano);
console.log("aba-magias: ok");
