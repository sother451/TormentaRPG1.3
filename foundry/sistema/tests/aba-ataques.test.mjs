/** Aba Ataques: os números do cartão são os da rolagem de verdade, e os campos do formulário aparecem uma vez só. */
import assert from "node:assert/strict";
import fs from "node:fs";
import Handlebars from "handlebars";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { acuidadeDaArma, bonusDeArma } from "../module/roll20/bonus-talentos.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { executarMacro, macroDeArma } from "../module/roll20/macro.mjs";
import { avaliarAritmetica, FichaRoll20 } from "../module/roll20/motor.mjs";

const igual = assert.deepEqual, raiz = new URL("../", import.meta.url), ler = (c) => fs.readFileSync(new URL(c, raiz), "utf8");
const valor = (x) => Number(String(x).replace("−", "-")), somar = (l) => l.reduce((n, p) => n + valor(p.valor), 0);
const mod = (xmod_nome, xmod_tipo, xmod_extra, mais) => ({ xmod_nome, xmod_tipo, xmod_extra, xmod_habilidade: "0", xmod_equip: true, ...mais });
const arma = (ordem, xarma_nome, mais) => ({ ordem, xarma_nome, xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_extra: "0", ...mais });
const s = { for_valor: 16, des_valor: 18, car_valor: 14, tamanho: "-1", ataque_cac_temp: 1, toque_dis_mod: "@{des_mod}",
  rep_class: { c: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 9, xclasse_bba: "1" } },
  rep_mods: { a: mod("Bênção", "Testes", 1), b: mod("Fúria", "Dano CaC", 2), c: mod("Mira", "Ataque Dis", 2), d: mod("Abalado", "Ataques", -2), e: mod("Anel", "Danos", 1, { xmod_fonte: "Item" }) },
  rep_talento: { e: { nome: "Especialização em Arma" }, m: { nome: "Mestre em Arma" }, k: { nome: "Acerto Crítico Aprimorado" }, t: { nome: "Treinamento de Armas", xtal_concedido: "guerreiro:treinamento-arma" } },
  rep_itens: { x: { xitem_tipo: "itemMagico", xitem_equipado: true, xitem_nome: "Língua flamejante" } },
  rep_arma: { l: arma(1, "Espada Longa", { xarma_ataque: 1, xarma_critico: 19, xarma_especializada: true, xarma_mestre: true, xarma_treinamento: true }),
    f: arma(2, "Florete", { xarma_critico: 18, xarma_dano: "1d6", xarma_hab_ataque: "@{des_mod}", xarma_habilidade: "@{car_mod}" }),
    b: arma(3, "Arco Curto", { xarma_tipo: "@{ataque_dis}", xarma_dano: "1d6", xarma_habilidade: "0", xarma_multiplicador: 3, xarma_municao: "20" }),
    q: arma(4, "Língua flamejante", { xarma_critico: 19, xarma_origem: "x" }), n: arma(5, "Bomba", { xarma_tipo: "0", xarma_dano: "2d6", xarma_habilidade: "0" }),
    v: arma(6, "Garra fraca", { xarma_ataque: -30, xarma_dano: "1d4+1" }) } };
const ficha = new FichaRoll20(s), aba = (x, mais) => abaDeAtaques(x, new FichaRoll20(x), mais), t = aba(s), a = (id) => t.armas.find((x) => x.id === id);

/* Faixa: parcelas e total iguais ao valor da ficha */
for (const x of t.ataques) { igual([somar(x.parcelas), valor(x.total)], [ficha.numero(x.id), ficha.numero(x.id)], x.id); assert.ok(FICHA.macros[x.macro].includes(`@{${x.id}}`), x.macro); }

/* Cartões: rola como o Foundry (d20 = 10, cada dado de dano = 1) e compara */
const rolador = async (formula) => {
  const dados = [], f = formula.replace(/(\d*)d(\d+)/g, (_, n, lados) => { const r = Array(Number(n || 1)).fill(lados === "20" ? 10 : 1); dados.push({ resultados: r, total: r.reduce((x, y) => x + y, 0) }); return String(dados.at(-1).total); });
  const g = /^\{(.*)\}(cs>=|dl)(-?\d+)$/.exec(f.replace(/\s+/g, "")), v = g?.[1].split(",").map(avaliarAritmetica);
  return { total: !g ? avaliarAritmetica(f) : g[2] === "dl" ? Math.max(...v) : v.filter((x) => x >= Number(g[3])).length, formula, naturais: dados.flatMap((d) => d.resultados), dados };
};
for (const [id, l] of Object.entries(s.rep_arma)) {
  const ajuste = { ...bonusDeArma(s, l, (h) => ficha.numero(`${h}_mod`)), comDestreza: acuidadeDaArma(s, l).comDestreza, critico: Number(l.xarma_critico) };
  const texto = macroDeArma(FICHA.repetiveis.arma.salvos.macro_texto.inicial, l.xarma_tipo, ajuste), r = await executarMacro(texto, ficha, ficha.linha("arma", id), rolador);
  const td = Object.fromEntries([...r.html.matchAll(/<tr><th>(.*?)<\/th><td>(.*?)<\/td><\/tr>/g)].map(([, k, v]) => [k.replace(/<[^>]+>/g, "").trim(), Number(v.replace(/<[^>]+>/g, "").trim())]));
  const c = a(id), dados = Number(/^(\d+)d/.exec(l.xarma_dano)[1]), fixo = valor(c.dano.replace(/^\d+d\d+/, "") || 0);
  igual([10 + valor(c.ataque), dados + fixo], [td["Resultado do Ataque"], td["Dano do Golpe"]], c.nome);
  igual([somar(c.parcelas.ataque), somar(c.parcelas.dano)], [valor(c.ataque), fixo], `parcelas de ${c.nome}`);
  const margem = Number(/cs>(\d+)/.exec(texto)?.[1] ?? l.xarma_critico);
  igual(c.critico, `${margem < 20 ? `${margem}-20` : "20"}/x${l.xarma_multiplicador}`, c.nome);
}
igual([a("l").critico, a("b").critico, a("q").extras, a("v").ataque.startsWith("−")], ["16-20/x2", "20/x3", "1d6 de Fogo", true]);
assert.ok(a("f").contaDoAtaque.includes("DES +4") && !a("f").contaDoAtaque.includes("FOR") && a("f").contaDoDano.includes("CAR +2"));
igual([a("l").falta, a("b").falta, a("b").municao.valor, a("l").municao, a("q").doInventario, a("l").macroPropria], [false, true, "20", null, true, false]);

/* Template: os campos da aba antiga, uma vez só; toques salvam sozinhos (o formulário deles está na aba Magias) */
Handlebars.registerHelper("eq", (x, y) => x === y);
Handlebars.registerHelper("or", (...x) => x.slice(0, -1).some(Boolean));
const desenhar = (x) => Handlebars.compile(ler("templates/actor/ataques.hbs"))({ aba_ataques: x });
const html = desenhar(t), nomes = [...html.matchAll(/ name="([^"]+)"/g)].map((x) => x[1]), copias = [...html.matchAll(/ data-campo="([^"]+)"/g)].map((x) => x[1]);
igual(new Set(nomes).size, nomes.length);
for (const c of ["ataque_cac", "ataque_dis"]) for (const f of ["mod", "temp"]) assert.ok(nomes.includes(`system.${c}_${f}`), c);
igual(copias, ["cac", "dis"].flatMap((d) => [`system.toque_${d}_mod`, `system.toque_${d}_temp`]));
const inteira = ler("templates/actor/ficha-roll20.hbs");
for (const c of copias) assert.equal(inteira.split(`name="${c}"`).length, 2, `${c} na aba Magias`);
for (const c of ["nome", "ataque", "tipo", "dano", "habilidade", "critico", "multiplicador", "extra", "especializada", "mestre", "treinamento", "acuidade"]) assert.ok(nomes.includes(`system.rep_arma.l.xarma_${c}`), c);
for (const c of ["system.rep_arma.l.macro_texto", "system.rep_arma.b.xarma_municao", "system.rep_arma.f.xarma_hab_ataque"]) assert.ok(nomes.includes(c), c);
assert.ok(!nomes.includes("system.rep_arma.f.xarma_acuidade") && !nomes.includes("system.rep_arma.l.xarma_municao"));

/* Arma nova abre em Editar; ficha em branco não quebra */
const nova = aba({ rep_arma: { z: { ordem: 1 } } }).armas[0];
igual([nova.nome, nova.dano, nova.editando], ["Ataque", "0", true]);
igual(aba({ rep_arma: { z: { ordem: 1, xarma_nome: "Adaga", xarma_dano: "1d4" } } }).armas[0].editando, false);
assert.ok(desenhar(aba({})).includes("Nenhuma arma ainda"));
assert.ok(inteira.includes("actor/ataques.hbs") && !inteira.includes('data-secao="arma"') && ler("module/tormenta13.mjs").includes('"ataques", "companheiro", "regras"]'));
console.log("aba-ataques: ok");
