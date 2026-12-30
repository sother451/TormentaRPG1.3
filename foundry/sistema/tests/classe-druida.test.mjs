/** Druida inteiro: níveis 1 a 20, formas, equipamento, elementos, magias, companheiro e descanso (tabela aprovada pelo usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { blocosDeEscolha, bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { assumirForma, dadoPorTamanho, escolhasDasFormas, estadoDoDruida, FORMA, formasMarcadas, linhaDaForma, mesmasFormas, quadroDoDruida, quantasFormas, rodadaDoDruida, semMagiaNaForma, sincronizacaoDasFormas, SITIO, voltarAoNormal } from "../module/roll20/druida.mjs";
import { ajustesDaMagia, contaDoLancamento } from "../module/roll20/ajustes-de-magia.mjs";
import { ataquesPorTurno, podeUsarNaForma } from "../module/roll20/ataques-por-turno.mjs";
import { abaDosCompanheiros, companheiroDe, fichaDoCompanheiro } from "../module/roll20/companheiro.mjs";
import { deslocamentos, efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { defesaDaFicha } from "../module/roll20/armadura.mjs";
import { escreverEstado } from "../module/roll20/ladino.mjs";
import { vagasDeConcentracao } from "../module/roll20/magias-ativas.mjs";
import { bonusDaManobra } from "../module/roll20/monge.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel, ordem = 1) => ({ ordem, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" });
/** Druida com SAB 18 (+4), DES 14, CON 14. formas: "Bote|Voar"; esc: escolhas das formas; vinculo do Sítio Sagrado. */
function montar(nivel, lista = [], { formas = "", esc = {}, on = false, vinculo = "Divindade", ...mais } = {}) {
  const s = { sab_valor: 18, con_valor: 14, des_valor: 14, pv: 10, deslocamento_valor: 9, divindade: "Natureza", rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Druida", nivel) }, rep_arma: {}, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "druida").talentos.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s);
  for (const t of Object.values(s.rep_talento)) if (t.xtal_concedido === SITIO) t.xtal_escolhas = vinculo; else if (t.xtal_concedido === FORMA) t.xtal_escolhas = formas;
  if (linhaDaForma(s)) { linhaDaForma(s)[1].xtal_estado = escreverEstado(esc); if (on) linhaDaForma(s)[1].xtal_estado = escreverEstado(assumirForma(s)); }
  return pronto(s);
}
const pronto = (s) => { aplicar(s, sincronizacaoDasFormas(s, op)); return sincronizar(sincronizar(s)); };
const num = (s, c) => new FichaRoll20(s).numero(c), usosMax = (s, chave = FORMA) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === chave)?.[0]; return id ? f.numero("max_usos", f.linha("talento", id)) : null; };
const quadro = (s) => quadroDoDruida(s, { sab: num(s, "sab_mod"), con: num(s, "con_mod"), meioNivel: num(s, "meio_nivel") });
const armas = (s) => Object.values(s.rep_arma).map((a) => `${a.xarma_nome} ${a.xarma_dano}`).sort(), arma = (s, nome) => Object.values(s.rep_arma).find((a) => a.xarma_nome === nome);
const bonus = (s, a) => { const f = new FichaRoll20(s); return bonusDeArma(s, a, (h) => f.numero(`${h}_mod`)); };
const diferenca = (a, b, campos) => Object.fromEntries(campos.map((c) => [c, num(b, c) - num(a, c)]).filter(([, v]) => v));
const defesas = (s) => efeitosDeDefesa(s, (h) => num(s, `${h}_mod`), cat).filter((e) => !e.quando), imune = (s, t) => defesas(s).some((e) => e.grupo === "imune" && e.tipo === t), rd = (s) => Math.max(0, ...defesas(s).filter((e) => e.grupo === "rd").map((e) => e.valor));
const anda = (s) => Object.fromEntries(deslocamentos(s, num(s, "deslocamento_total")).map((d) => [d.rotulo, d.total]));

// Formas e usos do 1º ao 20º
for (const [nivel, formas, opcoes] of [[1, 0, 0], [3, 1, 8], [6, 1, 8], [7, 2, 15], [11, 3, 15], [15, 4, 15], [19, 5, 15], [20, 5, 15]]) {
  const s = montar(nivel);
  assert.equal(quantasFormas(s), formas, nivel); assert.equal(usosMax(s), nivel >= 3 ? 5 : null, nivel);
  assert.equal(quadro(s)?.formas.length ?? 0, opcoes, nivel); if (nivel >= 3) assert.equal(linhaDaForma(s)[1].usos_atual, 5);
}
assert.equal(quadroDoDruida(montar(2)), null);
// O limite do botão (nome da habilidade na tabela) é o mesmo do quadro
for (let nivel = 3; nivel <= 20; nivel++) { const s = montar(nivel), b = blocosDeEscolha(s, linhaDaForma(s)[0], { classes: cat.classes, opcoes: cat.opcoes ?? {} })[0]; assert.equal(b.max, quantasFormas(s), `botões no nível ${nivel}`); }
{ const s = montar(20, ["Elementalista"]); assert.equal(quantasFormas(s), 8); assert.equal(quadro(s).livre, true); assert.equal(quadro(s).formas.length, 16); }
// Nível 6 com forma de 7º marcada: não conta; e só cabe uma
assert.deepEqual(formasMarcadas(montar(6, [], { formas: "Voar|Bote|Guerreiro" })), ["bote"]);
// Astúcia sem escolher o atributo
assert.deepEqual(escolhasDasFormas(montar(7, [], { formas: "Astúcia" })).faltam, ["Astúcia"]);

// Armadura Natural e Guerreiro: SAB ou nível, o menor; fora da forma, nada; dano mágico não sobe
{ const f = "Armadura Natural|Guerreiro|Voar", antes = montar(20, [], { formas: f }), s = montar(20, [], { formas: f, on: true }), campos = ["ca", "ataque_cac", "ataque_dis", "dano_cac_outros", "dano_dis_outros", "dano_magia_outros"];
  assert.deepEqual(diferenca(montar(20), antes, campos), {}); assert.deepEqual(diferenca(antes, s, campos), { ca: 4, ataque_cac: 4, ataque_dis: 4, dano_cac_outros: 4, dano_dis_outros: 4 });
  assert.equal(num(montar(3, [], { formas: "Armadura Natural", on: true, sab_valor: 20 }), "ca") - num(montar(3, [], { sab_valor: 20 }), "ca"), 3); }
// Astúcia em SAB: +6 no 11º; sobe a CA da forma, não os PM nem os usos
{ const f = { formas: "Astúcia|Armadura Natural", esc: { ast: "SAB" } }, antes = montar(11, [], f), s = montar(11, [], { ...f, on: true });
  assert.equal(num(s, "sab"), 24); assert.equal(num(s, "ca") - num(antes, "ca"), 7); assert.equal(usosMax(s), 5); assert.equal(num(s, "sab_permanente"), 4); assert.equal(num(montar(7, [], { ...f, on: true }), "sab"), 22); }
// Resiliência em CON: mais PV; Resiliência Feral não soma com ela
{ const s = montar(8, ["Resiliência Feral"], { formas: "Resiliência", esc: { res: "CON" }, on: true }); assert.equal(num(s, "con"), 18); assert.equal(num(s, "pv_max") - num(montar(8), "pv_max"), 16);
  linhaDaForma(s)[1].xtal_estado = escreverEstado({ ...estadoDoDruida(s), rf: 1 }); assert.equal(num(pronto(s), "con"), 20, "vale a maior, +6"); }

// Armas naturais: entram com a forma, saem sem ela, com o dado do nível e do tamanho
assert.deepEqual(armas(montar(3, [], { formas: "Garras e Presas" })), []); assert.deepEqual(armas(montar(3, [], { formas: "Garras e Presas", on: true })), ["Garras 1d4", "Mordida 1d6"]);
{ const s = montar(11, [], { formas: "Garras e Presas|Planta|Mudança de Tamanho", esc: { tam: "1" }, on: true }), antes = montar(11);
  assert.deepEqual(armas(s), ["Garras 1d10", "Mordida 1d12", "Pancada 1d12"]); assert.deepEqual(diferenca(antes, s, ["ca", "ataque_cac", "toque_dis", "furtividade"]), { ca: -1, ataque_cac: -1, toque_dis: -1, furtividade: -4 });
  assert.deepEqual(bonusDaManobra(s, "Agarrar"), [["Tamanho (manobra)", 4]]); assert.ok(imune(s, "sono")); assert.equal(ataquesPorTurno(s, 5).variantes[0].nome, "com arma natural");
  linhaDaForma(s)[1].xtal_estado = escreverEstado(voltarAoNormal(s)); pronto(s); assert.deepEqual(armas(s), []); assert.deepEqual(diferenca(antes, s, ["ca", "furtividade", "ataque_cac"]), {}); }
// Pequeno: um passo a menos; dois menores no 11º
assert.deepEqual(armas(montar(3, [], { formas: "Garras e Presas", on: true, tamanho: "1" })), ["Garras 1", "Mordida 1d4"]);
assert.equal(num(montar(11, [], { formas: "Mudança de Tamanho", esc: { tam: "-2" }, on: true }), "ca") - num(montar(11), "ca"), 2); assert.equal(dadoPorTamanho("2d6", 1), "2d6");
// Selvageria só em arma natural e só na forma; Veneno e Agarrar no chat
{ const o = { formas: "Garras e Presas|Veneno|Agarrar Instantâneo", rep_arma: { c: { xarma_nome: "Cimitarra", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6" }, m: { xarma_nome: "Chifres", xarma_origem: "raca:x", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6" } } }, fora = montar(12, ["Selvageria"], o), s = montar(12, ["Selvageria"], { ...o, on: true }), g = bonus(s, arma(s, "Garras"));
  assert.deepEqual([g.ataque, g.dano], [3, 3]); assert.match(g.texto, /Veneno=.*Fortitude.*2d2/); assert.match(g.texto, /Agarrar Instantâneo=.*\+4/); assert.equal(bonus(fora, arma(fora, "Chifres")).ataque, 0);
  assert.equal(podeUsarNaForma(s, arma(s, "Cimitarra")), false); assert.equal(podeUsarNaForma(s, arma(s, "Chifres")), true); assert.equal(podeUsarNaForma(fora, arma(fora, "Cimitarra")), true); }

// Equipamento absorvido; acessório mágico continua
{ const e = { armadura: "Gibão de Peles", armadura_equipado: true, armadura_type: "Média", armadura_ca: 4, armadura_max_des: 3, armadura_penalidade: -3, escudo_equip: true, escudo: "Escudo Leve", escudo_ca: 1,
    rep_itens: { i: { xitem_nome: "Anel de proteção", xitem_tipo: "itemMagico", xitem_equipado: true, xitem_valor: "2", xitem_vaga: "item1" } } };
  const fora = montar(3, [], { formas: "Bote", ...e }), s = montar(3, [], { formas: "Bote", on: true, ...e });
  assert.equal(num(fora, "ca") - num(s, "ca"), 5); assert.deepEqual([defesaDaFicha(s).ca, defesaDaFicha(s).escudo, defesaDaFicha(s).penalidade], [0, 0, 0]);
  assert.ok(Object.values(s.rep_mods).some((m) => /anel de prote/i.test(m.xmod_nome) && m.xmod_equip), "o anel vale na forma"); }

// Deslocamentos, com o Instinto Feral somando em todos
assert.deepEqual(anda(montar(7, [], { formas: "Voar|Mobilidade Ambiental", on: true })), { Terra: "9m", Voo: "9m", "Natação": "12m", Escalada: "12m" });
assert.deepEqual(anda(montar(11, [], { formas: "Voar|Mobilidade Ambiental", on: true })), { Terra: "12m", Voo: "15m", "Natação": "21m", Escalada: "21m" }); assert.equal(anda(montar(11)).Voo, "—");
// Elementos
for (const [el, imunidade, reducao, onde, metros] of [["agua", "frio", 10, "Natação", "30m"], ["ar", "sônico", 10, "Voo", "33m"], ["fogo", "fogo", 10, "Terra", "21m"], ["terra", "venenos", 40, "Terra", "21m"]]) {
  const s = montar(20, ["Elementalista"], { formas: "Forma Elemental|Planta", esc: { el }, on: true });
  assert.ok(imune(s, imunidade), el); assert.equal(rd(s), reducao, el); assert.equal(anda(s)[onde], metros, el); assert.deepEqual(armas(s), ["Pancada 1d10"], "só duas pancadas, a maior"); assert.ok(quadro(s).elemento.notas.length);
}
// Trocar: só quando as marcadas mudam
{ const s = montar(7, [], { formas: "Bote|Astúcia", esc: { ast: "DES" }, on: true }); assert.equal(mesmasFormas(s), true); linhaDaForma(s)[1].xtal_estado = escreverEstado({ ...estadoDoDruida(s), ast: "SAB" }); assert.equal(quadro(s).muda, true); assert.equal(num(pronto(s), "des"), 18, "a ativa continua"); }

// Magias: só depois do 5º na forma; CD, Balança, Recomposição, Feérico
assert.deepEqual([3, 4, 5].map((n) => semMagiaNaForma(montar(n, [], { formas: "Bote", on: true }))), [true, true, false]); assert.equal(semMagiaNaForma(montar(3)), false);
const magia = (mais = {}) => ({ xmagias_nome: "Teste", xmagias_procedencia: "Divina", xmagias_pm: 3, xmagias_dano: "2d8", xmagias_cura: false, xmagias_alcance: "Pessoal", xmagias_duracao: "1 minuto", xmagias_detalhes: "Duração: 1 minuto", ...mais });
const ajustes = (s, m = magia()) => { s.rep_pms ??= { p: { xpm_classe: "druida", xpm_atual: 50 } }; const f = new FichaRoll20(s); return ajustesDaMagia(s, m, { catalogo: cat, reserva: "p", nivel: 3, numero: (c) => f.numero(c) }); };
const ids = (s, m) => { const a = ajustes(s, m); return [...a.autos, ...a.opcoes].map((x) => x.id); };
{ const fora = montar(15, ["Recomposição", "Equilíbrio"], { formas: "Bote|Feérico" }), s = montar(15, ["Recomposição", "Equilíbrio"], { formas: "Bote|Feérico", on: true }), cura = magia({ xmagias_cura: true });
  assert.deepEqual([contaDoLancamento(3, ajustes(fora)).gasto, contaDoLancamento(3, ajustes(fora)).cd], [2, 0]); assert.deepEqual([contaDoLancamento(3, ajustes(s)).gasto, contaDoLancamento(3, ajustes(s)).cd], [3, 2]);
  assert.ok(ids(s).includes("balanca") && ids(s).includes("fisico") && ids(s).includes("equilibrio")); assert.ok(!ids(fora).includes("fisico"));
  assert.equal(contaDoLancamento(3, ajustes(fora, cura)).maximizar, true); assert.equal(contaDoLancamento(3, ajustes(s, cura)).maximizar, false); assert.ok(ids(s, cura).includes("feerico"));
  assert.equal(contaDoLancamento(3, ajustes(fora, magia({ xmagias_cura: true, xmagias_nome: "Imbuir Cura Acelerada" }))).maximizar, false);
  assert.ok(!ids(montar(15, [], { formas: "Bote", on: true, vinculo: "Natureza" })).includes("sitio")); }
// Santuário Ancestral: a concentração a mais é só da Divindade
assert.equal(vagasDeConcentracao(montar(12, ["Santuário Ancestral"])).limitadas.length, 1); assert.equal(vagasDeConcentracao(montar(12, ["Santuário Ancestral"], { vinculo: "Natureza" })).limitadas.length, 0);
// Coração Selvagem: +4 em tudo, sem somar com a magia nem mexer nos PM
{ const mag = { magias_ativas: JSON.stringify([{ id: "z", nome: "Perfeição dos Animais", base: "Perfeição dos Animais", mim: true, passos: 0, rodadas: 10 }]) }, s = montar(20, ["Coração Selvagem"]), dois = montar(20, ["Coração Selvagem"], mag);
  for (const a of ["for", "des", "con", "int", "sab", "car"]) assert.equal(num(s, a) - num(montar(20), a), 4, a); assert.equal(num(dois, "sab"), num(s, "sab")); assert.equal(num(s, "sab_permanente"), 4); assert.ok(quadro(s).coracao); }

// Rodadas e descanso
{ const s = montar(4, ["Regeneração Selvagem"]); linhaDaForma(s)[1].xtal_estado = escreverEstado({ rg: 1, rf: 1 }); const r = rodadaDoDruida(s); assert.deepEqual(r.terminou, ["Regeneração Selvagem", "Resiliência Feral"]); assert.equal(escreverEstado(r.estado), "");
  linhaDaForma(s)[1].usos_atual = 0; aplicar(s, descansoLongo(s, new FichaRoll20(s)).update); assert.equal(linhaDaForma(s)[1].usos_atual, 5); }
assert.deepEqual(["Recomposição Rápida", "Resiliência Feral", "druida:convocar-espirito"].map((x) => usosMax(montar(20, ["Recomposição Rápida", "Resiliência Feral"]), x)), [1, 3, 1]);

// Companheiro animal: Natureza, a partir do 5º; adaga 1d4; habilidades e Avatar
assert.equal(companheiroDe(montar(5), 4, true), null); assert.equal(companheiroDe(montar(4, [], { vinculo: "Natureza" }), 4, true), null);
for (const [nivel, vagas, pv] of [[5, 3, 39], [8, 3, 57], [12, 4, 81], [16, 5, 105], [20, 6, 129]]) { const c = companheiroDe(montar(nivel, [], { vinculo: "Natureza" }), 4, true); assert.deepEqual([c.nivel, c.vagas, c.pvMax, c.dado, c.critico], [nivel, vagas, pv, "1d4", ""], nivel); }
{ const t = ["Equilíbrio", "Santuário Ancestral", "Avatar dos Deuses"], o = { vinculo: "Natureza", formas: "Guerreiro|Voar|Garras e Presas|Armadura Natural|Astúcia", esc: { ast: "DES", cmp: true } }, base = companheiroDe(montar(20, [], { vinculo: "Natureza" }), 4, true), c = companheiroDe(montar(20, t, o), 4, true), junto = companheiroDe(montar(20, t, { ...o, on: true }), 4, true);
  assert.equal(c.vagas, 8); assert.equal(c.critico, "19-20/x3"); assert.equal(c.tamanho, "Grande"); assert.equal(c.dado, "1d6"); assert.equal(c.rd, 5); assert.equal(c.ca.total - base.ca.total, 4 + 1 - 1); assert.equal(c.valores.for - base.valores.for, 8);
  assert.equal(junto.ca.total - c.ca.total, 4 + 3); assert.equal(junto.ataque.total - c.ataque.total, 4); assert.equal(junto.voo, 12); assert.deepEqual(junto.formas.ataques.map((a) => `${a.nome} ${a.dado}`), ["Garras 1d10", "Mordida 1d12"]);
  assert.equal(companheiroDe(montar(20, t, { ...o, on: true, esc: { ast: "DES" } }), 4, true).voo, 0, "só com o botão ligado"); }
{ const s = montar(8, [], { vinculo: "Natureza" }), id = Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === SITIO)[0], aba = abaDosCompanheiros(s, { sab: 4 }, { catalogo: cat }); assert.equal(aba.lista.length, 1); assert.equal(aba.lista[0].dono, "Druida"); assert.equal(aba.rotulo, "Companheiro"); assert.equal(fichaDoCompanheiro(s, id, { sab: 4 }).nivel, 8); }
// Texto de Convocar Espíritos sem o pedaço da lista de formas
assert.doesNotMatch(cat.classes.find((c) => c.id === "druida").habilidades.find((h) => h.id === "convocar-espirito").descricao, /Armadura Natural/);
console.log("classe-druida ok");
