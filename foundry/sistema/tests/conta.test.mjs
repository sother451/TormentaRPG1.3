/** "Como foi calculado": as parcelas de cada rolagem e de onde vieram. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma } from "../module/roll20/bonus-talentos.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { contaDaRolagem, htmlDaConta } from "../module/roll20/conta.mjs";
import { macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { executarMacro, macroDeArma } from "../module/roll20/macro.mjs";
import { avaliarAritmetica, FichaRoll20 } from "../module/roll20/motor.mjs";

/** Rola como o Foundry, com os resultados dados: aritmética, {a, b}cs>=n e {a, b}dl1. */
function rolador(resultados) {
  const fila = [...resultados];
  return async (formula) => {
    const dados = [];
    let f = formula.replace(/(\d*)d(\d+)(min\d+)?/g, (_, n) => {
      const r = fila.splice(0, Number(n || 1));
      dados.push({ resultados: r, total: r.reduce((s, x) => s + x, 0) });
      return String(dados.at(-1).total);
    });
    const grupo = /^\{(.*)\}(cs>=|dl)(-?\d+)$/.exec(f.replace(/\s+/g, ""));
    let total;
    if (grupo) {
      const v = grupo[1].split(",").map(avaliarAritmetica);
      total = grupo[2] === "dl" ? Math.max(...v) : v.filter((x) => x >= Number(grupo[3])).length;
    } else total = avaliarAritmetica(f);
    return { total, formula, naturais: dados.flatMap((d) => d.resultados), dados };
  };
}
/** HTML → [["Força", "+3"], ...]; os títulos viram ["# Dano"]. */
const ler = (html) => [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(([, l]) => (l.startsWith("<th") ? [`# ${l.replace(/<[^>]+>/g, "")}`] : [...l.matchAll(/<td>(.*?)<\/td>/g)].map((c) => c[1])));
const mod = (nome, tipo, extra, fonte = "") => ({ xmod_equip: true, xmod_nome: nome, xmod_tipo: tipo, xmod_habilidade: "0", xmod_extra: extra, xmod_fonte: fonte });
const base = { for_valor: 16, des_valor: 14, int_valor: 18, sab_valor: 10, rep_class: { c: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 6, xclasse_bba: "1" } } };
const rolar = async (s, macro, dados, linha = null) => { const f = new FichaRoll20(structuredClone(s)); return executarMacro(macro, f, linha && f.linha(...linha), rolador(dados)); };

{ // Perícia: cada parcela com o nome; Modificadores entram um a um, com a fonte, e os gerais também
  const s = { ...base, acrobacia_treinada: true, armadura_penalidade: -2, armadura_equipado: true,
    rep_mods: { a: mod("Botas", "Acrobacia", 2, "Item"), b: mod("Luvas", "Acrobacia", 1, "Item"), c: mod("Bênção", "Testes", 1), d: mod("Abalado", "Pericias", -2, "Condição") } };
  const r = await rolar(s, FICHA.macros[":teste_acrobacia"], [12]);
  assert.deepEqual(ler(r.conta), [["# Acrobacia"], ["1d20", "12"], ["Metade do nível", "+3"], ["Destreza", "+2"], ["Perícia treinada", "+6"],
    ["Bênção", "+1"], ["Botas (Item)", "+2"], ["Abalado (Condição)", "−2"], ["Penalidade de armadura e escudo", "−2"], ["Total", "22"]]);
  assert.ok(!r.html.includes("\u0002") && !/xmod|=/.test(r.html.replace(/<[^>]+>/g, "")), "as marcas não vazam para o chat");
}
{ // Modificadores que somam negativo: cada um com o próprio sinal, sem "Outros"
  const s = { ...base, rep_mods: { a: mod("Anel", "Testes", 1, "Item"), b: mod("Abalado", "Testes", -2, "Condição") } };
  const l = ler((await rolar(s, FICHA.macros[":fortitude_save"], [10])).conta);
  assert.deepEqual(l, [["# FORTITUDE"], ["1d20", "10"], ["Metade do nível", "+3"], ["Constituição", "+0"], ["Anel (Item)", "+1"], ["Abalado (Condição)", "−2"], ["Total", "12"]]);
}
{ // Todos os botões fixos: a soma das parcelas é sempre o total
  const s = { ...base, tamanho: "-1", fortitude_temp: 1, rep_mods: { a: mod("Aura", "Testes", 1, "Moral"), b: mod("Capa", "Resistencias", 2, "Item"), c: mod("Medo", "Testes", -4, "Condição") } };
  for (const [chave, macro] of Object.entries(FICHA.macros).filter(([k]) => k.startsWith(":"))) {
    const f = new FichaRoll20(structuredClone(s));
    const r = await executarMacro(macro, f, null, rolador([10]));
    const c = r.rolagens.at(-1).conta;
    assert.ok(c.parcelas, `${chave} sem parcelas`);
    assert.equal(c.parcelas.reduce((t, p) => t + p.valor, 0), r.rolagens.at(-1).total, chave);
    assert.ok(!c.parcelas.some((p) => ["Outros", "Valor fixo"].includes(p.nome) || /^[\d(]/.test(p.nome) && !p.dado), `${chave}: ${JSON.stringify(c.parcelas)}`);
    assert.ok(r.conta.includes("Como foi calculado"), chave);
  }
}
{ // Especialidade sem treino, numa perícia treinada
  const s = { ...base, conhecimento_treinada: true, rep_conhecimento: { x: { ordem: 1, xconhecimento_nome: "Nobreza", xconhecimento_treinada: false, xconhecimento_valor: "2" } } };
  const l = ler((await rolar(s, FICHA.macros["conhecimento:xconhecimento_teste"], [10], ["conhecimento", "x"])).conta);
  assert.deepEqual(l.slice(4, 7), [["Perícia treinada", "+6"], ["Bônus da especialidade", "+2"], ["Sem treino nesta especialidade", "−6"]]);
}
{ // Arma: bônus de talento com nome, Acuidade troca Força por Destreza; no crítico, mais dados, nível e Força (talentos e modificadores não)
  const macro = FICHA.repetiveis.arma.salvos.macro_texto.inicial;
  const arma = { ordem: 1, xarma_nome: "Espada Longa", xarma_dano: "1d8+1", xarma_ataque: 1, xarma_critico: 19, xarma_multiplicador: "2", xarma_tipo: "@{ataque_cac}", xarma_habilidade: "@{for_mod}", xarma_especializada: true };
  const s = { ...base, rep_arma: { e: arma }, rep_talento: { t: { ordem: 1, nome: "Especialização em Arma" } }, rep_mods: { m: mod("Fúria", "Danos", 2) } };
  const ajuste = { ...bonusDeArma(s, arma), critico: 19 };
  const critico = ler((await rolar(s, macroDeArma(macro, arma.xarma_tipo, ajuste), [19, 5, 4], ["arma", "e"])).conta);
  assert.deepEqual(critico, [["# Resultado do Ataque"], ["1d20", "19"], ["Metade do nível", "+3"], ["BBA", "+6"], ["Força", "+3"], ["Ataque da arma", "+1"], ["Especialização em Arma", "+1"], ["Total", "33"],
    ["# Dano do Golpe"], ["Metade do nível × 2", "+6"], ["Força × 2", "+6"], ["2d8 (5, 4)", "9"], ["Dano da arma", "+1"], ["Fúria", "+2"], ["Especialização em Arma", "+2"], ["Total", "26"]]);
  const normal = ler((await rolar(s, macroDeArma(macro, arma.xarma_tipo, { ...ajuste, comDestreza: true }), [10, 5], ["arma", "e"])).conta);
  assert.ok(normal.some(([n]) => n === "Destreza") && !normal.slice(0, 8).some(([n]) => n === "Força") && !normal.some(([n]) => n.includes("×")));
}
{ // Magia: atributo do conjurador no toque, CD com base 10, ajustes com nome, Potencializar no fim
  const conta = { cd: 2, dano: 3, cura: 0, ataque: 1, dados: [], notas: [], potencializar: true, partes: { cd: [{ nome: "Foco em Magia", valor: 2 }], dano: [{ nome: "Poder Mágico", valor: 3 }], cura: [], ataque: [{ nome: "Mira", valor: 1 }] } };
  const macro = "&{template:default} {{name=Raio}}{{Ataque de toque: [[1d20+@{toque_cac}]]}}{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}{{CD: [[@{magia_cd}]]}}";
  const pronta = macroAjustada(macro, conta, { dano: "2d6+1", atributo: "@{int_mod}", nomes: true });
  const l = ler((await rolar({ ...base, magia_cd_mod: "@{int_mod}" }, pronta, [10, 4, 5])).conta);
  assert.deepEqual(l, [["# Ataque de toque"], ["1d20", "10"], ["Metade do nível", "+3"], ["BBA", "+6"], ["Inteligência", "+4"], ["Mira", "+1"], ["Total", "24"],
    ["# Dano"], ["2d6 (4, 5)", "9"], ["Dano da magia", "+1"], ["Metade do nível", "+3"], ["Poder Mágico", "+3"], ["× 1,5", ""], ["arredonda para baixo", ""], ["Total", "24"],
    ["# CD"], ["Base", "+10"], ["Metade do nível", "+3"], ["Inteligência", "+4"], ["Foco em Magia", "+2"], ["Total", "19"]]);
}
{ // Sintaxe desconhecida ou soma que não bate: só a fórmula, nunca uma conta errada
  assert.deepEqual(contaDaRolagem("{2d6, 1d8}kh1", { total: 7, formula: "{2d6, 1d8}kh1", naturais: [3, 4, 2] }), { formula: "{2d6, 1d8}kh1", total: 7 });
  assert.deepEqual(contaDaRolagem("1d6 + 2", { total: 99, formula: "1d6 + 2", naturais: [3] }), { formula: "1d6 + 2", total: 99 });
  assert.equal(htmlDaConta([{ rotulo: "", ...contaDaRolagem("5", { total: 5, formula: "5" }) }]), "", "número solto não tem conta");
  assert.match(htmlDaConta([{ rotulo: "<b>", ...contaDaRolagem("1d6", { total: 3, formula: "1d6", naturais: [3] }) }]), /&lt;b&gt;/);
}
{ // Arma mágica: no crítico, dado, nível e Força multiplicam; o bônus mágico e o 1d6 de fogo não
  const macro = FICHA.repetiveis.arma.salvos.macro_texto.inicial;
  const arma = { ordem: 1, xarma_nome: "Língua flamejante", xarma_dano: "1d8", xarma_ataque: 0, xarma_critico: 19, xarma_multiplicador: 2, xarma_tipo: "@{ataque_cac}", xarma_habilidade: "@{for_mod}", xarma_extra: "0", xarma_origem: "x" };
  const s = { ...base, rep_arma: { e: arma }, rep_itens: { x: { xitem_tipo: "itemMagico", xitem_equipado: true, xitem_nome: "Língua flamejante" } } };
  const r = await rolar(s, macroDeArma(macro, arma.xarma_tipo, { ...bonusDeArma(s, arma), critico: 19 }), [19, 5, 2, 4], ["arma", "e"]);
  const linhas = [...r.html.matchAll(/<tr><th>(.*?)<\/th><td>(.*?)<\/td><\/tr>/g)].map(([, a, b]) => [a.replace(/<[^>]+>/g, "").trim(), b.replace(/<[^>]+>/g, "").trim()]);
  // Ataque 19 + 3 (nível) + 6 (BBA) + 3 (Força) + 1; dano 2d8 (5 + 2) + 2 x (3 + 3) + 1
  assert.deepEqual(linhas, [["Resultado do Ataque", "32"], ["Dano do Golpe", "20"], ["Extra", "4"]]);
  const l = ler(r.conta);
  assert.deepEqual(l.slice(7), [["# Dano do Golpe"], ["Metade do nível × 2", "+6"], ["Força × 2", "+6"], ["2d8 (5, 2)", "7"], ["Língua flamejante +1", "+1"], ["Total", "20"],
    ["# Extra"], ["Fogo 1d6", "4"], ["Total", "4"]]);
}
console.log("conta: ok");
