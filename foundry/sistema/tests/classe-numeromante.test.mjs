/** Numeromante inteiro: níveis, talentos, Geometria da Magia, dados e descanso (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { ANGULO, cdSemItemDosNumeros, chatDaGeometria, conferirDados, depoisDaMagiaDoNumeromante, dividirFormula, dividirTexto, ESFERA, ESFERAS_DOS_NUMEROS, linhaDaEsferaDosNumeros, linhaDoItemDosNumeros, magiasDoNumeromante,
  modificadorEquacoes, quadroDoNumeromante, rodadaDoNumeromante } from "../module/roll20/numeromante.mjs";
import { ajustesDaMagia, contaDoLancamento, macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { efeitoDaMagia } from "../module/roll20/bonus-de-magias.mjs";
import { escreverEstado } from "../module/roll20/ladino.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 2, car: 0, sab: 0, int: num(s, "int_mod") } })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
/** Numeromante com INT 18 (+4). */
function montar(nivel, lista = [], { est = null, ...mais } = {}) {
  const s = { int_valor: 18, con_valor: 14, pv: 10, pv_temp: 0, rep_pms: { p: { xpm_classe: "numeromante", xpm_tradicao: "Arcana", xpm_atual: 0 } }, rep_mods: {}, rep_talento: {}, rep_arma: {}, rep_class: { a: { ordem: 1, xclass_nome: "Numeromante", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "numeromante").talentos.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s); if (est) linhaDoItemDosNumeros(s)[1].xtal_estado = escreverEstado(est);
  return sincronizar(sincronizar(s));
}
const usosMax = (s, nome) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === nome)[0]; return f.numero("max_usos", f.linha("talento", id)); };
const BOLA = { xmagias_nome: "Bola de Fogo", xmagias_procedencia: "Arcana", xmagias_descritor: "Fogo", xmagias_dano: "6d6", xmagias_detalhes: "Alcance: 90 metros · Alvo/Área: Explosão com 6 metros de raio · Duração: Instantânea", xmagias_resistencia: "Reflexos" };
const ajustes = (s, mais = {}, nivel = 3) => ajustesDaMagia(s, { ...BOLA, ...mais }, { catalogo: cat, reserva: "p", nivel, numero: (c) => num(s, c) });
const conta = (s, marcados, base = 3, mais = {}) => contaDoLancamento(base, ajustes(s, mais), { marcados }), dano = (c, d = "6d6") => macroAjustada("{{Dano: [[@{xmagias_dano}]]}}", c, { dano: d }).split("{{Ajustes")[0];

// Custos: Cálculos Rápidos, Juros Compostos (não pega Multiplicar nem Matemática Teórica)
{ const M = ["Potencializar Magia", "Aumentar Magia", "Magia Camuflada"], pm = (s, m) => conta(s, m).gasto - 3;
  assert.deepEqual([pm(montar(10, M), { germinar: 1 }), pm(montar(10, [...M, "Cálculos Rápidos"]), { germinar: 1 })], [3, 1]);
  const j = montar(20, [...M, "Juros Compostos"]), jc = montar(20, [...M, "Juros Compostos", "Cálculos Rápidos", "Matemática Teórica"]);
  assert.deepEqual([pm(j, { germinar: 1 }), pm(j, { "potencializar-magia": 1 }), pm(j, { "aumentar-magia": 1 }), pm(j, { "magia-camuflada": 3 }), pm(j, { "potencializar-magia": 1, multiplicar: 1 })], [2, 0, 0, 2, 1]); assert.deepEqual([pm(jc, { germinar: 1 }), pm(jc, { multiplicar: 1 })], [0, 1]); }

// Germinar rola duas vezes; Dividir para Conquistar 4, os dois 6; em área vem desmarcada
{ const s = montar(20), ativo = montar(20, [], { magias_ativas: JSON.stringify([{ id: "d", base: "Dividir para Conquistar", nome: "Dividir para Conquistar", rodadas: 1 }]) }), vezes = (c) => dano(c).match(/\[\[/g).length;
  assert.equal(vezes(conta(s, { germinar: 1 })), 2); assert.equal(vezes(conta(ativo, { dividir: 1 })), 4); assert.equal(vezes(conta(ativo, { dividir: 1, germinar: 1 })), 6); assert.equal(vezes(conta(s, {})), 1); assert.equal(ajustes(s).opcoes.find((o) => o.id === "dividir"), undefined);
  assert.equal(ajustes(ativo).opcoes.find((o) => o.id === "dividir").marcado, false); assert.equal(ajustes(ativo, { xmagias_detalhes: "Alcance: 9 metros · Alvo/Área: 1 criatura · Duração: Instantânea" }).opcoes.find((o) => o.id === "dividir").marcado, true); }

// Dentro da Curva e Equações: com Fora da Curva, as Equações não valem
{ const s = montar(20, ["Equações Taumatológicas"]), n = montar(15); assert.match(dano(conta(n, { dentro: 1 })), /6d6min3/); assert.match(dano(conta(s, { dentro: 1 })), /6d6eq3/); assert.doesNotMatch(dano(conta(s, { dentro: 1, fora: 1 })), /eq/); assert.match(dano(conta(s, { dentro: 1 }), "3d8"), /3d8eq4/);
  const dado = { faces: 6, results: [1, 1, 3, 3, 4, 5].map((result) => ({ result, active: true })) }; modificadorEquacoes.call(dado, "eq3"); assert.deepEqual(dado.results.map((r) => r.count ?? r.result), [6, 6, 6, 6, 4, 5]); assert.deepEqual(dado.results.map((r) => r.result), [1, 1, 3, 3, 4, 5]); }

// Geometria da Magia: menu até o mod de INT; divide dados, bônus, textos e o que a magia ativa soma
{ const s = montar(12, ["Geometria da Magia"]), o = ajustes(s).opcoes.find((x) => x.id === "geometria"); assert.deepEqual(Object.keys(o.niveis), ["2", "3", "4"]); assert.equal(ajustes(montar(12)).opcoes.find((x) => x.id === "geometria"), undefined);
  assert.equal(dano(conta(s, { geometria: 3 })), Array.from({ length: 3 }, (_, i) => `{{Dano ${i + 1}: [[2d6 + floor((0 + 4)/3)]]}}`).join("")); assert.equal(conta(s, { geometria: 3 }).gasto, 3, "paga uma vez");
  assert.equal((dano(conta(s, { geometria: 2, germinar: 1 })).match(/\[\[/g)).length, 4);
  assert.equal(dividirFormula("2d4+2", 2), "1d4 + floor((0+2)/2)"); assert.equal(dividirFormula("1d8 + 5", 2), "floor((0 + 5)/2)"); assert.equal(dividirFormula("6d6", 1), "6d6"); assert.equal(dividirFormula("2d6*10", 2), "floor((2d6*10)/2)");
  assert.deepEqual([["90 metros", 3], ["Explosão com 6 metros de raio", 4], ["1 minuto", 3], ["1 hora", 3], ["Concentração, até 10 minutos", 4], ["3 rodadas (D)", 2], ["1d4+1 rodadas", 2], ["1 dia", 4], ["Concentração + 1 minuto", 2], ["1 criatura", 2]].map(([t, n]) => dividirTexto(t, n)),
    ["30 metros", "Explosão com 1 metro de raio", "3 rodadas", "20 minutos", "Concentração, até 25 rodadas", "1 rodada (D)", "1d4+1 rodadas", "6 horas", "Concentração + 5 rodadas", "1 criatura"]);
  assert.match(chatDaGeometria({ alcance: "90 metros", alvo: "1 criatura", duracao: "Instantânea" }, 3), /dividida em 3\. alcance: 30 metros\}/);
  const mod = (base, div) => (efeitoDaMagia({ id: "x", base, nome: base, div }, s).mods ?? []).map((x) => x.valor); assert.deepEqual([mod("Escudo Arcano"), mod("Escudo Arcano", 2), mod("Escudo Arcano", 4)], [[4], [2], [1]]); assert.deepEqual(mod("Físico do Leão", 3), [1, 1, 1], "atributos também");
  const ca = (div) => num(montar(12, [], { magias_ativas: JSON.stringify([{ id: "x", base: "Escudo Arcano", nome: "Escudo Arcano", rodadas: 5, mim: true, div }]) }), "CA"); assert.equal(ca(1) - ca(2), 2); assert.equal(efeitoDaMagia({ base: "Escudo de Fogo", nome: "Escudo de Fogo", div: 2 }, s).defesa[0].valor, 5); }

// Força em Números: magias, metamágicos de graça e níveis do Sono
{ const s = montar(8, ["Força em Números", "Potencializar Magia"]), misseis = { xmagias_nome: "Mísseis Mágicos", xmagias_dano: "2d4+2" }, a = ajustes(s, misseis, 1); assert.deepEqual(magiasDoNumeromante(s)[0].faltam.map(([n]) => n), ["Mísseis Mágicos", "Sono"]); assert.equal(magiasDoNumeromante(montar(8))[0].faltam.length, 0);
  assert.ok(!a.metamagicos.some((m) => ["potencializar-magia", "multiplicar"].includes(m.id))); const c = contaDoLancamento(1, a, { marcados: {} }); assert.equal(c.gasto, 1); assert.match(dano(c, "2d4+2"), /floor\(\(2d4\+2\)\*1\.5\)/); assert.match(c.notas.join(), /×3/); assert.match(contaDoLancamento(1, ajustes(montar(12, ["Força em Números", "Matemática Teórica"]), misseis, 1)).notas.join(), /×4/);
  assert.ok(ajustes(s).metamagicos.some((m) => m.id === "potencializar-magia"), "nas outras magias, nada muda"); assert.match(macroAjustada("", contaDoLancamento(1, ajustes(s, { xmagias_nome: "Sono", xmagias_dano: "" }, 1), { marcados: {} }), { niveis: "2d4" }), /\{\{Níveis afetados: \[\[floor\(\(2d4\)\*1\.5\)\]\]\}\}/); }

// Dados no máximo, média 21 em 6d6, e o que cada talento faz
{ const T = ["Aplicar Constante", "Ângulo Crescente", "Truque das Equações", "Dados do Destino"], d = (resultados, total = resultados.reduce((x, y) => x + y, 0)) => ({ faces: 6, resultados, total }), dep = (s, mais) => depoisDaMagiaDoNumeromante(s, { ciclo: 3, ...mais });
  assert.deepEqual(conferirDados([d([6, 6, 1, 1, 1, 1])]), { maximos: 2, quantos: 6, total: 16, media: 21 }); const s = montar(8, T);
  assert.equal(dep(s, { dados: [d([6, 6, 6, 1, 1, 1])] }).pm, 1, "21 ainda é a média"); assert.equal(dep(s, { dados: [d([6, 6, 6, 2, 1, 1])] }).pm, 0); assert.equal(dep(s, { dados: [d([1, 1, 1, 1, 1, 1])], ciclo: 0 }).pm, 0, "truque não"); assert.equal(dep(s, { dados: [d([1, 1, 1, 1, 1, 1], 36)] }).pm, 0, "vale o resultado depois das curvas");
  assert.deepEqual([dep(s, { dados: [d([6, 6, 1])] }).estado.ca, dep(s, { dados: [d([6, 6, 6, 6, 6, 6])] }).estado.ca], [2, 4], "até metade do nível"); assert.equal(dep(montar(8, T, { est: { ca: 3 } }), { dados: [d([6, 1])] }).estado.ca, 3, "vale o maior"); assert.equal(dep(s, { dados: [d([6, 6])], maximizada: true }).estado.ca, undefined);
  const a = montar(8, T, { est: { ang: true } }); assert.deepEqual([dep(a, { dados: [d([6, 6, 1])] }).pv, dep(a, { dados: [d([6, 6, 1])] }).estado.ang, dep(a, { dados: [] }).estado.ang, dep(s, { dados: [d([6, 6, 1])] }).pv], [4, false, true, 0]);
  assert.deepEqual([dep(s, { dados: [d([6, 6]), d([1, 1])] }).pm, dep(s, { dados: [d([1, 1]), d([1, 1])] }).pm, dep(s, { dados: [d([6, 6]), d([2, 1])] }).pm], [1, 1, 0], "várias rolagens: soma tudo, 1 PM só");
  assert.equal(dep(a, { dados: [d([6, 6])], maximizada: true }).estado.ang, true, "com Maximizar, o Ângulo espera"); assert.equal(dep(s, { destino: 5 }).estado.des, 5); assert.equal(dep(montar(8), { destino: 5, dados: [d([6])] }).texto.length, 0);
  const com = montar(8, T, { est: { ca: 3, des: 5, sem: true } }); assert.equal(num(com, "CA") - num(s, "CA"), 3); for (const r of ["fortitude", "reflexos", "vontade"]) if (num(s, r) || num(com, r)) assert.equal(num(com, r) - num(s, r), 5, r); assert.equal(escreverEstado(rodadaDoNumeromante(com)), '{"sem":true}'); assert.equal(cdSemItemDosNumeros(com, 3), 18); assert.equal(quadroDoNumeromante(com).ativos.length, 2); }

// Usos, quadro, 10ª Esfera e descanso
for (const [n, u] of [[4, 1], [8, 2], [16, 3]]) assert.equal(usosMax(montar(n, ["Ângulo Crescente"]), "Ângulo Crescente"), u);
assert.equal(usosMax(montar(20), ESFERA), 1); assert.ok(ANGULO); assert.equal(quadroDoNumeromante({ rep_talento: {} }), null); assert.equal(quadroDoNumeromante(montar(1)).habilidades.length, 0);
{ const texto = cat.classes.find((c) => c.id === "numeromante").habilidades.find((h) => h.id === "10-esfera").descricao; for (const [q, d] of Object.entries(ESFERAS_DOS_NUMEROS)) { const l = linhaDaEsferaDosNumeros(q, texto); assert.deepEqual([l.xmagias_nome, l.xmagias_pm, l.xmagias_descritor], [d.nome, 10, d.descritor]); assert.ok(l.xmagias_descricao.length > 60 && !/Descritor/.test(l.xmagias_descricao), q); }
  assert.deepEqual([linhaDaEsferaDosNumeros("contagem", texto).xmagias_dano, linhaDaEsferaDosNumeros("contagem", texto).xmagias_resistencia], ["40d20+20", "Fortitude"]); }
{ const s = montar(8, ["Ângulo Crescente"], { est: { ca: 2, ang: true, sem: true } }), u = descansoLongo(s, new FichaRoll20(s)).update; assert.equal(u[`system.rep_talento.${linhaDoItemDosNumeros(s)[0]}.xtal_estado`], '{"sem":true}'); }
console.log("classe-numeromante: ok");
