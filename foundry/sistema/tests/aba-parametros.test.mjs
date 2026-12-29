/** Aba Parâmetros: contas de PV, CA, resistências e perícias, especialidades, modificadores e campos do formulário. */
import assert from "node:assert/strict";
import fs from "node:fs";
import Handlebars from "handlebars";
import { abaDeParametros } from "../module/roll20/aba-parametros.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const igual = assert.deepEqual, raiz = new URL("../", import.meta.url), ler = (c) => fs.readFileSync(new URL(c, raiz), "utf8");
const aba = (s, mais) => abaDeParametros(s, new FichaRoll20(s), mais);
const mod = (ordem, xmod_nome, xmod_tipo, xmod_extra, mais) => ({ ordem, xmod_nome, xmod_tipo, xmod_extra, xmod_habilidade: "0", xmod_equip: true, ...mais });
const s = { for_valor: 16, des_valor: 14, con_valor: 14, int_valor: 12, sab_valor: 8, tamanho: "1", pv: 10, pv_temp: 3, ca_temp: 1, fortitude_temp: -1,
  armadura_equipado: true, armadura: "Cota", armadura_ca: 4, armadura_max_des: 3, armadura_type: "Média", armadura_penalidade: -2, escudo_equip: true, escudo: "Broquel", escudo_ca: 1,
  atletismo_treinada: true, conhecimento_treinada: true, furtividade_temp: 2,
  rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 9, xclasse_bba: "1", xclasse_pv: "5" } },
  rep_conhecimento: { h: { ordem: 1, xconhecimento_nome: "História", xconhecimento_valor: "2", xconhecimento_treinada: true }, n: { ordem: 2, xconhecimento_nome: "Nobreza", xconhecimento_valor: "", xconhecimento_treinada: false },
    e: { ordem: 3, xconhecimento_nome: "Estratégia", xconhecimento_origem: "classe:1", xconhecimento_treinada: true }, z: { ordem: 4, xconhecimento_nome: "Estranho", xconhecimento_valor: "dois" } },
  rep_mods: { m: mod(1, "Manto", "CA", 2, { xmod_fonte: "Item" }), a: mod(2, "Anel", "CA", 1, { xmod_fonte: "Item" }), v: mod(3, "Vitalidade", "PV/nivel", 2, { xmod_origem: "t#1", xmod_fonte: "Talento de Combate" }),
    c: mod(4, "Abalado", "Testes", -2, { xmod_origem: "cond:abalado#1" }), d: mod(5, "Desligado", "Percepçao", 4, { xmod_equip: false }), x: mod(6, "Novo", "Nenhum", 0), f: mod(7, "Força no dano <b>", "Dano CaC", 1, { xmod_habilidade: "@{for_mod}" }) } };
const ficha = new FichaRoll20(s), t = aba(s, { pericias_dadas: { conhecimento: "Dada pela classe" } });
const valor = (x) => Number(String(x).replace("−", "-")), somar = (l) => l.reduce((n, p) => n + valor(p.valor), 0);

/* Contas: as parcelas somam o total mostrado e o que o motor rola */
for (const d of t.defesas) igual([somar(d.parcelas), valor(d.total)], [ficha.numero(d.id), ficha.numero(d.id)], d.id);
igual(t.defesas[0].parcelas.map((p) => p.nome), ["Base", "Nível", "Armadura", "Escudo", "Destreza", "Tamanho", "Manto (Item)", "Temporário"]);
const todas = t.pericias, per = (id) => todas.find((p) => p.id === id);
igual(todas.length, 21);
for (const p of todas) {
  igual(p.conta.split("\n").reduce((n, l) => n + valor(l.split(" ").at(-1)), 0), ficha.numero(p.id), p.id);
  assert.ok(p.macro in FICHA.macros && FICHA.macros[p.macro].toLowerCase().includes(`@{${p.id}}`), p.macro);
}
igual([per("ladinagem").bonus, per("ladinagem").so, per("curar").so, per("atletismo").treinada], ["—", true, false, true]);
igual(aba(s, { pericias_liberadas: { ladinagem: true } }).pericias.find((p) => p.id === "ladinagem").so, false);
igual([t.vida.maximo, t.vida.classes + valor(t.vida.doAtributo) + somar(t.vida.parcelas), t.vida.pouco], [ficha.numero("pv_max"), ficha.numero("pv_max"), true]);

/* Especialidades: bônus igual ao da rolagem; a da classe é travada; texto no extra não derruba */
const con = t.especialidades[1], base = ficha.numero("conhecimento");
igual(con.linhas.map((l) => [l.nome, l.bonus && valor(l.bonus), l.travada, l.pode]), [["História", base + 2, false, true], ["Nobreza", base - ficha.numero("pericia_treinada"), false, false], ["Estratégia", base, true, true], ["Estranho", con.linhas[3].bonus && valor(con.linhas[3].bonus), false, true]]);
igual(t.especialidades.map((e) => [e.nome, e.base]), [["Atuações", false], ["Conhecimentos", true], ["Ofícios", false]]);

/* Modificadores: grupos, estado e quem criou */
const mods = t.mods.grupos.flatMap((g) => g.linhas), m = (id) => mods.find((x) => x.id === id);
igual(t.mods.grupos.map((g) => [g.rotulo, g.linhas.map((l) => l.id).join("")]), [["Sem parâmetro", "x"], ["Testes e atributos", "c"], ["Ataque e dano", "f"], ["Defesa e movimento", "ma"], ["PV, PM e usos", "v"], ["Perícias", "d"]]);
igual(["m", "a", "d"].map((id) => m(id).filtros.estado), ["Somando", "Não soma", "Desligado"]);
igual(["m", "v", "c"].map((id) => m(id).filtros.quem), ["À mão", "Automático", "Condição"]);
igual([m("f").total, m("f").comAtributo, m("a").coberto], ["+4", "FOR", "Manto"]);
// Todo parâmetro da ficha aparece uma vez no menu, e nenhum a mais
const menu = m("x").alvos.flatMap((g) => g.opcoes.map((o) => o.v)), oficiais = FICHA.repetiveis.mods.salvos.xmod_tipo.opcoes.filter((o) => o && o !== "Nenhum");
igual([...menu].sort(), [...oficiais].sort());

/* Template: todos os campos da aba antiga, uma vez só no formulário */
Handlebars.registerHelper("eq", (x, y) => x === y);
Handlebars.registerHelper("or", (...x) => x.slice(0, -1).some(Boolean));
Handlebars.registerPartial("systems/tormenta13/templates/actor/estatisticas.hbs", "[estatisticas {{estatisticas.marca}}]");
const desenhar = (x, mais) => Handlebars.compile(ler("templates/actor/parametros.hbs"))({ aba_parametros: x, editavel: true, estatisticas: { marca: "ok" }, ...mais });
const html = desenhar(t), nomes = [...html.matchAll(/ name="([^"]+)"/g)].map((x) => x[1]);
igual(new Set(nomes).size, nomes.length);
const simples = ["pv", "pv_temp", "pv_formula_hab", "ca_base", "ca_temp", "armadura_equipado", "armadura", "armadura_ca", "armadura_max_des", "armadura_type", "armadura_penalidade", "escudo_equip", "escudo", "escudo_ca", "escudo_penalidade",
  ...["fortitude", "reflexo", "vontade"].flatMap((r) => [`${r}_mod`, `${r}_temp`]), ...todas.flatMap((p) => [`${p.id}_hab`, `${p.id}_temp`, ...(p.dada ? [] : [`${p.id}_treinada`])])];
for (const c of simples) assert.ok(c in FICHA.salvos && nomes.includes(`system.${c}`), c);
assert.ok(!nomes.includes("system.conhecimento_treinada")); // dada pela classe: travada
for (const c of ["xmod_equip", "xmod_tipo", "xmod_nome", "xmod_fonte", "xmod_habilidade", "xmod_extra"]) assert.ok(nomes.includes(`system.rep_mods.m.${c}`), c);
igual(nomes.filter((x) => x.startsWith("system.rep_mods.v.")), ["system.rep_mods.v.xmod_equip", "system.rep_mods.v.xmod_tipo"]); // automático: só liga, desliga e escolhe onde soma
for (const c of ["nome", "valor", "treinada"]) assert.ok(nomes.includes(`system.rep_conhecimento.h.xconhecimento_${c}`), c);
assert.ok(!nomes.includes("system.rep_conhecimento.e.xconhecimento_treinada"));
for (const x of html.matchAll(/data-macro="([^"]+)"/g)) assert.ok(x[1] in FICHA.macros, x[1]);
igual([...html.matchAll(/data-action="(descanso\w+)"/g)].length, 2);
assert.ok(!desenhar(t, { editavel: false }).includes("descansoRapido") && html.includes("[estatisticas ok]") && html.includes("Força no dano &lt;b&gt;"));
/* Ficha em branco */
assert.ok(desenhar(aba({})).includes("Nenhum modificador"));
const inteira = ler("templates/actor/ficha-roll20.hbs");
assert.ok(inteira.includes("actor/parametros.hbs") && !inteira.includes('data-secao="mods"') && ler("module/tormenta13.mjs").includes('"parametros"]'));
console.log("aba-parametros: ok");
