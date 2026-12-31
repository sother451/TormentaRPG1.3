// Bônus das magias ativas: os números do texto do site, uma fonte só ("Magia"), arma, RD/RE, cura e quem recebe.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { comecaEmMim, curaDasMagias, defesasDasMagias, efeitoDaMagia, modificadoresDasMagias, resumoDaMagia } from "../module/roll20/bonus-de-magias.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { slug } from "../module/roll20/texto.mjs";

const magias = JSON.parse(readFileSync(new URL("../data/magias.json", import.meta.url), "utf8"));
let n = 0;
const at = (base, mais = {}) => ({ id: `m${++n}`, base, nome: base, passos: 0, mim: true, ...mais });
const ficha = (ativas, mais = {}) => {
  const s = { for_valor: 14, des_valor: 10, con_valor: 10, int_valor: 10, sab_valor: 10, car_valor: 10, ca_base: "0", rep_class: { a: { xclass_nome: "Clérigo", xclasse_nivel: 8 } }, rep_mods: {}, rep_talento: {}, rep_arma: {}, magias_ativas: JSON.stringify(ativas), ...mais };
  let i = 0; const u = sincronizacaoDeModificadores(s, { novoId: () => `n${++i}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) }, []);
  for (const [c, v] of Object.entries(u)) { const p = c.replace(/^system\./, "").split("."), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; o[f] = v; }
  return { s, f: new FichaRoll20(structuredClone(s)) };
};
const num = (ativas, campo, mais) => ficha(ativas, mais).f.numero(campo) - ficha([], mais).f.numero(campo);

/* Toda regra aponta para uma magia que existe */
const fonte = readFileSync(new URL("../module/roll20/bonus-de-magias.mjs", import.meta.url), "utf8"), nomes = new Set(magias.map((m) => slug(m.name)));
const chaves = [...fonte.slice(fonte.indexOf("const REGRAS")).matchAll(/^ {2}"([a-z-]+)":/gm)].map((x) => x[1]);
assert.ok(chaves.length > 45); // Do Ninja, do Ranger, do Cavaleiro, do Clérigo e do Druida: duram no mesmo quadro, mas não são magia
const DO_NINJA = new Set(["passos-do-ninja", "pipa-ninja", "taticas-do-cla", "kyudan", "grupo-de-caca", "confianca", "gloria", "contra-o-mesmo-inimigo", "piedade-dos-anjos", "mais-uma-vez", "angulo-crescente", "elemental-gemeo", "forma-monstruosa", "lider-da-matilha"]); for (const c of chaves) assert.ok(nomes.has(c) || DO_NINJA.has(c), `sem magia: ${c}`);

/* Entre magias vale o maior; Armadura Arcana soma com magia, não com armadura */
assert.equal(num([at("Escudo da Fé")], "ca"), 2);
assert.equal(num([at("Escudo da Fé", { passos: 2 })], "ca"), 4);
assert.equal(num([at("Escudo da Fé"), at("Escudo Arcano")], "ca"), 4);
assert.equal(num([at("Armadura Arcana"), at("Escudo Arcano")], "ca"), 8, "exemplo do texto");
assert.equal(num([at("Armadura Arcana", { nome: "Armadura Arcana Suprema" })], "ca", { armadura_equipado: true, armadura: "Couro", armadura_ca: 2, armadura_max_des: 6 }), 4, "só o que passa da armadura");
assert.equal(num([at("Heroísmo"), at("Bênção")], "ataque_cac_outros"), 2);
assert.equal(num([at("Oração")], "vontade_outros"), 1);
assert.equal(num([at("Bênção")], "vontade_outros"), 0, "contra medo entra desligado");
assert.equal(num([at("Físico do Leão")], "for"), 4);
assert.equal(num([at("Aprimorar Atributo", { escolha: "SAB" })], "sab"), 4);
assert.equal(num([at("Aprimorar Atributo")], "sab"), 0, "sem atributo escolhido");
assert.equal(num([at("Velocidade")], "deslocamento_total"), 9);
assert.equal(num([at("Reflexos", { perdeu: 2 })], "ca"), 2);
assert.equal(num([at("Escudo da Fé", { mim: false })], "ca"), 0);

/* Arma escolhida, arma natural e encantamento */
const armas = { rep_arma: { e: { ordem: 1, xarma_nome: "Espada Longa", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8" }, c: { ordem: 2, xarma_nome: "Cajado", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6" } } };
const arma = (ativas, id) => { const { s } = ficha(ativas, structuredClone(armas)); const r = bonusDeArma(s, s.rep_arma[id]); return [r.ataque, r.dano, r.margem]; };
const mais = (ativas, id) => arma(ativas, id).map((v, i) => v - arma([], id)[i]);
assert.deepEqual(mais([at("Arma Mágica", { nome: "Arma Mágica Maior", arma: "e" })], "e"), [2, 2, 0]);
assert.deepEqual(mais([at("Arma Mágica", { arma: "e" })], "c"), [0, 0, 0]);
assert.deepEqual(mais([at("Arma Gloriosa", { arma: "e" })], "e"), [1, 1, 1]);
assert.deepEqual(mais([at("Arma Gloriosa", { arma: "e" }), at("Elmo Glorioso", { mim: null }), at("Armadura Gloriosa")], "e"), [3, 3, 1], "+1 por outra magia gloriosa");
{ const { s } = ficha([at("Cajado Abençoado", { arma: "c" }), at("Arma Elemental", { arma: "c", escolha: "fogo" })], structuredClone(armas)), r = bonusDeArma(s, s.rep_arma.c);
  assert.deepEqual([r.dado, r.extras.at(-1)], ["2d6", ["Arma Elemental (fogo)", "1d6"]], "exemplo do texto: 1d6 vira 2d6"); }

/* Lâmina Afiada: dobra a margem da arma e soma com Acerto Crítico Aprimorado. Roupa Encantada: vale a maior */
const lamina = (critico, talentos = {}) => { const { s } = ficha([at("Lâmina Afiada", { arma: "e" })], { rep_arma: { e: { ordem: 1, xarma_nome: "Espada Longa", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_critico: critico, xarma_especializada: true } }, rep_talento: talentos }); return bonusDeArma(s, s.rep_arma.e).margem; };
assert.deepEqual([lamina(19), lamina(20), lamina(18)], [2, 1, 3], "exemplo do texto: 19-20 vira 17-20");
assert.equal(lamina(19, { a: { nome: "Especialização em Arma" }, b: { nome: "Acerto Crítico Aprimorado" } }), 4);
assert.equal(num([at("Roupa Encantada")], "ca"), 2); assert.equal(num([at("Roupa Encantada"), at("Escudo da Fé")], "ca"), 2); assert.equal(num([at("Roupa Encantada"), at("Escudo da Fé", { passos: 1 })], "ca"), 3);

/* Defesas, cura e quem recebe */
assert.deepEqual(defesasDasMagias(ficha([at("Aspecto do Dragão", { escolha: "fogo" })]).s)[0].efeitos, [{ grupo: "re", valor: 10, tipo: "fogo" }]);
assert.deepEqual(curaDasMagias(ficha([at("Aspecto da Nagah"), at("Imbuir Cura Acelerada", { nome: "Imbuir Cura Acelerada Maior" })]).s), { nome: "Imbuir Cura Acelerada Maior", valor: 7 });
assert.deepEqual([efeitoDaMagia(at("Determinação", { passos: 2 }), {}).pv, efeitoDaMagia(at("Determinação", { passos: 2 }), {}).cura], ["20", 3]);
assert.deepEqual([comecaEmMim(at("Escudo da Fé")), comecaEmMim(at("Bênção")), comecaEmMim(at("Oração")), comecaEmMim(at("Imobilizar Pessoa"))], [true, true, true, null], "você é seu próprio aliado");
assert.deepEqual([at("Aura Sagrada"), at("Heroísmo"), at("Físico do Leão", { nome: "Físico do Leão em Massa" })].map(comecaEmMim), [false, true, false], "vários alvos: escolha você também");
assert.equal(modificadoresDasMagias({ magias_ativas: "lixo" }).size, 0);
assert.equal(resumoDaMagia(at("Escudo da Fé"), {}).texto, "+2 CA");
assert.equal(resumoDaMagia(at("Arma Mágica"), ficha([], armas).s).escolhas[0].falta, true);
console.log("bônus de magias: ok");
