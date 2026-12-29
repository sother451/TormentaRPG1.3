/** Aba Personagem: identidade, experiência, atributos com origens, classes, itens mágicos; e o fim da aba Configurações. */
import assert from "node:assert/strict";
import fs from "node:fs";
import Handlebars from "handlebars";
import { abaDePersonagem } from "../module/roll20/aba-personagem.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const igual = assert.deepEqual, raiz = new URL("../", import.meta.url);
const ler = (c) => fs.readFileSync(new URL(c, raiz), "utf8");
const aba = (s, mais) => abaDePersonagem(s, new FichaRoll20(s), mais);
const mod = (ordem, xmod_nome, xmod_tipo, xmod_extra, mais) => ({ ordem, xmod_nome, xmod_tipo, xmod_extra, xmod_habilidade: "0", xmod_equip: true, ...mais });

const s = { raca: "Humano", experiencia: "4500", tendencia: "CB", tamanho: "1", for_valor: 16, for_temp: -2, des_valor: 14, car_valor: 8, car_nulo: true, item1: "Anel <raro>",
  xprog_raca: JSON.stringify({ raca: "Humano", pacote: "4/2/-2", atributos: ["FOR", "CON", "CAR"] }), xprog_atributos: JSON.stringify({ 2: "FOR", 4: "DES", 20: "FOR" }),
  rep_class: { b: { ordem: 2, xclass_nome: "Ladino", xclasse_nivel: 1, xclasse_bba: "1", xclasse_pv: "3" }, a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 8, xclasse_bba: "1", xclasse_pv: "5" } },
  rep_item_magico: { x: { ordem: 1, itemextra: "Botas" } },
  rep_mods: { m: mod(1, "Cinto", "FOR", 4, { xmod_fonte: "Item" }), n: mod(2, "Luvas", "FOR", 4, { xmod_fonte: "Item" }), h: mod(3, "Bênção", "Habilidades", 1), d: mod(4, "Desligado", "DES", 6, { xmod_equip: false }) } };
const t = aba(s, { nulos: { car: { automatico: false, dica: "Nulo" } }, reinos: ["Justiça"] }), at = Object.fromEntries(t.atributos.map((x) => [x.id, x]));

igual([t.resumo, t.nivel, t.bba, t.pv], ["Humano · Guerreiro 8 / Ladino 1", 9, "+9", 58]);
igual([t.tendencia.find((o) => o.marcada).t, t.tamanho.find((o) => o.marcada).t], ["Caótico e Bom", "Pequeno"]);
igual([t.xp, aba({ ...s, experiencia: "9000" }).xp.chegou], [{ meta: "9.000", parte: 50, chegou: false }, true]);
/* Atributos: a soma das origens bate com o bônus, e mesma fonte não soma duas vezes */
const ficha = new FichaRoll20(s), valor = (x) => Number(x.replace("−", "-"));
for (const x of t.atributos) igual(x.origens.reduce((n, o) => n + valor(o.valor), 0), ficha.numero(`${x.id}_outros`), x.id);
igual([at.for.total, at.for.mod, at.for.origens.map((o) => o.nome).slice(0, 3), at.for.origens.length], [24, "+7", ["Raça", "Níveis pares", "Bênção"], 4]); // 16 −2 temp. +4 +1 +1 +4
igual([at.for.origens[0].valor, at.car.origens[0], at.des.origens.map((o) => o.nome)], ["+4", { nome: "Raça", valor: "−2", perda: true }, ["Níveis pares", "Bênção"]]);
igual([at.car.mod, at.car.nulo.dica], ["+0", "Nulo"]);
/* Classes na ordem, com os PV de cada uma (a primeira conta o triplo no 1º nível) */
igual(t.classes.map((c) => [c.nome, c.nivel, c.total]), [["Guerreiro", 8, 55], ["Ladino", 1, 3]]);
igual([t.itens.usadas, t.itens.limite, t.itens.passou], [2, 4, false]);
igual([aba({}).resumo, aba({}).classes, aba({}).xp.chegou], ["", [], false]);

/* Template: todos os campos da aba antiga, uma vez só; botões de rolagem existem */
Handlebars.registerHelper("eq", (x, y) => x === y);
const desenhar = (x) => Handlebars.compile(ler("templates/actor/personagem.hbs"))({ aba_personagem: x, actor: { name: "Valen" }, v: s });
const html = desenhar(t), nomes = [...html.matchAll(/ name="([^"]+)"/g)].map((m) => m[1]);
igual(new Set(nomes).size, nomes.length);
const simples = ["raca", "tendencia", "character_sex", "idade", "divindade", "tamanho", "idiomas", "experiencia", "ponto_acao", "item1", "item2", "item3", "item4", ...["for", "des", "con", "int", "sab", "car"].flatMap((a) => [`${a}_valor`, `${a}_temp`, `${a}_nulo`])];
for (const c of simples) assert.ok(c in FICHA.salvos && nomes.includes(`system.${c}`), c);
for (const c of ["xclass_nome", "xclasse_nivel", "xclasse_bba", "xclasse_pv"]) assert.ok(c in FICHA.repetiveis.class.salvos && nomes.includes(`system.rep_class.a.${c}`), c);
assert.ok(nomes.includes("name") && nomes.includes("system.rep_item_magico.x.itemextra") && html.includes("Anel &lt;raro&gt;"));
const macros = [...html.matchAll(/data-macro="([^"]+)"/g)].map((m) => m[1]);
igual(macros.length, 6);
for (const m of macros) assert.ok(m in FICHA.macros, m);
for (const [c, lista] of [["tendencia", t.tendencia], ["tamanho", t.tamanho]]) igual(lista.map((o) => o.v), FICHA.salvos[c].opcoes);
for (const [c, lista] of [["xclasse_bba", t.classes[0].bba], ["xclasse_pv", t.classes[0].pv]]) igual(lista.map((o) => o.v), FICHA.repetiveis.class.salvos[c].opcoes);
// Nulo dado pela classe: marcado e travado, sem campo no formulário
const travado = desenhar(aba(s, { nulos: { con: { automatico: true, dica: "Nulo por Lich" } } }));
assert.ok(!travado.includes('name="system.con_nulo"') && travado.includes("Nulo por Lich"));

/* Configurações saiu; o tema está em Progressão, e a ficha usa a aba nova */
const inteira = ler("templates/actor/ficha-roll20.hbs") + ler("templates/actor/ficha-roll20-abas.hbs");
assert.ok(!/configuracao|backgroundcolour|data-tema/.test(inteira) && inteira.includes("actor/personagem.hbs") && !FICHA.abas.includes("configuracao"));
igual(ler("templates/actor/progressao.hbs").match(/<select data-tema>/g).length, 1);
assert.ok("backgroundcolour" in FICHA.salvos); // a importação do Roll20 continua aceitando
assert.ok(ler("module/tormenta13.mjs").includes('"personagem"'));
console.log("aba-personagem: ok");
