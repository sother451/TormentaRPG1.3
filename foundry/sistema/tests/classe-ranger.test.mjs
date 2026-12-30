/** Ranger inteiro: níveis 1 a 20, alvo e terreno, talentos e companheiro animal (regras confirmadas pelo usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { curaDaProvisao, estadoDoRanger, fimDoCombateRanger, impedeEscola, linhaDasPresas, metamagicosDoGrifo, penalidadeDasPresas, presasDo, quadroDoRanger, rodadaDoRanger, sentidosAgucados } from "../module/roll20/ranger.mjs";
import { companheiroDe, HABILIDADES, linhaDoCompanheiro, mudarCompanheiro, abaDoCompanheiro } from "../module/roll20/companheiro.mjs";
import { ajustesDaMagia, contaDoLancamento } from "../module/roll20/ajustes-de-magia.mjs";
import { deslocamentos, efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel) => ({ ordem: 1, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "4" });
/** Ranger com FOR 14, DES 18, SAB 18 (+4). */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 14, des_valor: 18, sab_valor: 12, int_valor: 12, sab_valor: 18, pv: 50, furtividade_treinada: true, rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Ranger", nivel) },
    rep_arma: { a: { ordem: 1, xarma_nome: "Adaga", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d4", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_ataque: 0, xarma_extra: "0" } }, ...mais };
  lista.forEach((x, i) => { const t = daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(sincronizar(s));
}


const com = (s, e) => { linhaDasPresas(s)[1].xtal_estado = JSON.stringify(e); return sincronizar(s); }, num = (s, k2) => new FichaRoll20(s).numero(k2);
const marcar = (s, linha, ...nomes) => { Object.values(s.rep_talento).find((t) => t.xtal_concedido === `ranger:${linha}`).xtal_escolhas = nomes.join("|"); return s; };
const arma = (s, mais = {}, op2) => { const f = new FichaRoll20(s); return bonusDeArma(s, { ...s.rep_arma.a, ...mais }, (h) => f.numero(`${h}_mod`), op2); };
const FOCO = ["bencao-caca", "Focar nas presas"], VINCULO = ["bencao-caca", "Vínculo com a natureza"];

/* Sentidos Aguçados e Caminho do Caçador, nível a nível */
for (const [n, p, r, ter] of [[1, 1, 3, 0], [4, 1, 3, 2], [5, 1, 3, 2], [6, 2, 4, 2], [9, 2, 4, 2], [10, 2, 4, 4], [12, 3, 5, 4], [16, 3, 5, 6], [20, 4, 6, 6]]) {
  const s = montar(n), nada = ["ataque_cac", "percepcao", "sobrevivencia", "intuicao", "ca", "fortitude"].map((k3) => num(s, k3));
  for (const [al, v] of [["p", p], ["r", r]]) { com(s, { al }); assert.deepEqual(["ataque_cac", "percepcao", "sobrevivencia", "intuicao"].map((k3, i) => num(s, k3) - nada[i]), [v, v, v, v], `${n}º, alvo ${al}`); assert.equal(num(s, "dano_cac_outros"), v); }
  com(s, { ter: true }); assert.deepEqual([num(s, "ca") - nada[4], num(s, "fortitude") - nada[5]], [ter, ter], `terreno no ${n}º`); com(s, {}); assert.equal(num(s, "ca"), nada[4]);
}
assert.equal(quadroDoRanger(montar(3)).terreno, null);

/* Benção da Caça, Temido e Regras de Combate */
let s = marcar(montar(12, ["Temido"]), ...FOCO); assert.deepEqual([arma(s).margem, arma(s).mult], [0, 0]); com(s, { al: "p" }); assert.deepEqual([arma(s).margem, arma(s).mult, penalidadeDasPresas(s)], [2, 0, 1]); com(s, { al: "r" }); assert.deepEqual([arma(s).margem, arma(s).mult, penalidadeDasPresas(s)], [3, 1, 2]);
s = marcar(montar(20, ["Regras de Combate"]), ...FOCO); com(s, { al: "p" }); assert.deepEqual([arma(s).margem, penalidadeDasPresas(s)], [2, 4]); com(s, { al: "r" }); assert.deepEqual([arma(s).margem, penalidadeDasPresas(s)], [4, 8]); assert.match(arma(s).texto, /imunidade a críticos/);
s = marcar(montar(20, ["Regras de Combate", "Temido"]), ...FOCO); com(s, { al: "p" }); assert.deepEqual([arma(s).margem, arma(s).mult], [4, 0], "Temido também dobra"); com(s, { al: "r" }); assert.deepEqual([arma(s).margem, arma(s).mult], [6, 2]);
s = marcar(montar(20, ["Regras de Combate", "Temido"]), ...VINCULO); com(s, { al: "r" }); assert.deepEqual([arma(s).margem, arma(s).mult], [1, 1], "com o vínculo não dobra");
s = marcar(montar(5), ...VINCULO); com(s, { al: "r" }); assert.equal(arma(s).margem, 0, "com o vínculo não há margem");

/* Lista: riscar abre a vaga; as riscadas ficam */
s = montar(1); linhaDasPresas(s)[1].xtal_textos = "Troll||Grifo"; com(s, { ris: ["Lobo"] }); assert.deepEqual(presasDo(s), { ativas: [{ indice: 0, nome: "Troll" }, { indice: 2, nome: "Grifo" }], riscadas: ["Lobo"], vagas: 8 });

/* Forma de Sangue: 10 rodadas, todos riscados, Anti-Criatura V, inconsciente no fim */
s = montar(20, ["Forma de Sangue"]); const antes = ["for_mod", "des_mod", "con_mod", "deslocamento_total"].map((k3) => num(s, k3)); assert.equal(sentidosAgucados(s), 0); com(s, { san: 10 });
assert.deepEqual(["for_mod", "des_mod", "con_mod", "deslocamento_total"].map((k3, i) => num(s, k3) - antes[i]), [4, 4, 4, 6]); assert.equal(sentidosAgucados(s), 6);
let r = arma(s); assert.ok(r.partes.some((p) => /Anti-Criatura V/.test(p.nome) && p.ataque === 4)); assert.deepEqual(r.extras, [["Anti-Criatura", "4d6"]]);
const defesa = (x) => efeitosDeDefesa(x, (h) => num(x, `${h}_mod`), { classes: cat.classes, opcoes: cat.opcoes, talentos: cat.talentos }); assert.ok(defesa(s).some((e) => e.grupo === "re" && e.valor === 20 && !e.quando)); assert.ok(defesa(s).some((e) => e.tipo === "necromancia" && !e.quando)); com(s, {}); assert.ok(defesa(s).filter((e) => e.valor === 20).every((e) => e.quando));
com(s, { san: 1 }); r = rodadaDoRanger(s); assert.deepEqual([r.estado.san, r.desmaia, r.acorda, r.terminou], [0, true, false, ["Forma de Sangue"]]); com(s, { inc: true }); r = rodadaDoRanger(s); assert.deepEqual([r.estado.inc, r.desmaia, r.acorda], [false, false, true]);

/* Caçada Incansável: +10 no lugar do +6, vento liga e desliga */
s = montar(20); const ca = num(s, "ca"); s = montar(20, ["Caçada Incansável"]); assert.equal(num(s, "ca") - ca, 10); com(s, { ter: true }); assert.equal(num(s, "ca") - ca, 10); assert.equal(deslocamentos(s, 9)[1].total, "—"); com(s, { ven: true }); assert.equal(deslocamentos(s, 9)[1].total, "180m");

/* Provisão, Mordida do Mangusto, Troféu */
for (const [n, v] of [[4, 3], [8, 6], [12, 9], [16, 12], [20, 15]]) { s = com(montar(n, ["Provisão"]), { ter: true }); assert.equal(curaDaProvisao(s).valor, v); com(s, {}); assert.equal(curaDaProvisao(s), null); }
s = com(montar(12, ["Mordida do Mangusto"]), { al: "p" }); assert.deepEqual([arma(s).extras, arma(s).ranger], [[["Mordida do Mangusto", "1d8"]], { mangusto: true }]); com(s, { al: "p", man: "s" }); assert.deepEqual(arma(s).extras, []); assert.equal(fimDoCombateRanger(s).estado.man, ""); com(s, {}); assert.deepEqual(arma(s).extras, []);
s = com(montar(19), { tro: "animal", trv: true, al: "p" }); assert.ok(defesa(s).some((e) => e.grupo === "rd" && e.valor === 5)); const inti = num(s, "intimidacao"); com(s, { tro: "animal", trv: true, al: "r" }); assert.equal(num(s, "intimidacao") - inti, 10); assert.ok(defesa(s).some((e) => e.grupo === "rd" && e.valor === 10) && defesa(s).some((e) => e.tipo === "ilusão (animal)")); com(s, { tro: "animal" }); assert.ok(!defesa(s).some((e) => e.grupo === "rd"));

/* Escolas: armadura e usos do dia */
s = marcar(montar(8), "escola-ranger", "Escola do Grifo"); const vestir = (tipo) => Object.assign(s, { armadura_type: tipo, armadura_equipado: true, armadura_ca: 3 });
assert.match(impedeEscola(s, "grifo"), /média/); vestir("Média"); assert.equal(impedeEscola(s, "grifo"), ""); assert.deepEqual(metamagicosDoGrifo(s).map((m) => [m.id, m.restam]), [["grifo-aumentar-magia", 2], ["grifo-ampliar-magia", 2], ["grifo-estender-magia", 2]]); com(s, { u: { grifo: 2 } }); assert.equal(metamagicosDoGrifo(s)[0].restam, 0);
marcar(s, "escola-ranger", "Escola do Gato"); assert.match(impedeEscola(s, "gato"), /leve/); vestir("Leve"); assert.equal(impedeEscola(s, "gato"), ""); marcar(s, "escola-ranger", "Escola do Lobo"); vestir("Pesada"); assert.match(impedeEscola(s, "lobo"), /média ou leve/);
com(s, { u: { lobo: 2 }, ris: ["Lobo"] }); const d = descansoLongo(s, new FichaRoll20(s)).update[`system.rep_talento.${linhaDasPresas(s)[0]}.xtal_estado`]; assert.deepEqual(JSON.parse(d), { ris: ["Lobo"] }, "descansar devolve os usos e mantém as riscadas");

/* Janela de Lançar: Grifo sem custo, Revisar Recursos, Conjurador Selvagem pelo alvo */
s = marcar(montar(12, ["Revisar Recursos", "Conjurador Selvagem"]), "escola-ranger", "Escola do Grifo"); vestir("Média"); s.rep_pms = { p: { xpm_classe: "ranger", xpm_atual: 20 } };
const magia = { xmagias_nome: "Teste", xmagias_procedencia: "Divina", xmagias_dano: "3d6", xmagias_pm: 3, xmagias_vaga: "ranger:1", xmagias_detalhes: "Alcance: 9 metros · Alvo/Área: Esfera de 6m · Duração: 1 minuto" };
com(s, { al: "r", ter: true }); let aj = ajustesDaMagia(s, magia, { catalogo: cat, reserva: "p", nivel: 2, numero: (c2) => num(s, c2) }); assert.equal(aj.opcoes.find((o) => o.id === "selvagem").valor, 4); assert.equal(contaDoLancamento(3, aj).gasto, 2);
const marcados = { "grifo-aumentar-magia": 1, "grifo-ampliar-magia": 1, "grifo-estender-magia": 1 }; assert.equal(aj.metamagicos.length, 3); assert.equal(contaDoLancamento(3, aj, { marcados }).gasto, 2); assert.equal(contaDoLancamento(3, aj, { marcados }).notas.length, 4);
com(s, {}); aj = ajustesDaMagia(s, magia, { catalogo: cat, reserva: "p", nivel: 2, numero: (c2) => num(s, c2) }); assert.equal(contaDoLancamento(3, aj).gasto, 3); assert.ok(!aj.opcoes.find((o) => o.id === "selvagem").marcado);

/* Companheiro animal */
assert.equal(companheiroDe(montar(5), 4), null, "só com o vínculo"); const daLista = cat.classes.find((x) => x.id === "ranger").habilidades.find((h) => h.id === "caca-selvagem").descricao; for (const [, [nome]] of Object.entries(HABILIDADES)) assert.match(daLista, new RegExp(`\\* ${nome}\\b|${nome},|${nome} -`), nome);
const animal = (n, e, talentos) => { const x = marcar(montar(n, talentos), ...VINCULO); linhaDoCompanheiro(x)[1].xtal_estado = JSON.stringify(e); return x; };
let k3 = companheiroDe(animal(5, {}), 4); assert.deepEqual([k3.nivel, k3.pvMax, k3.ca.total, k3.ataque.total, k3.dado, k3.dano.total, k3.vagas, k3.atr.length], [5, 15 + 4 * 6, 15, 11, "1d6", 6, 3, 2]); assert.deepEqual(k3.resistencias.map((x) => x.total), [5, 5, 2]);
k3 = companheiroDe(animal(8, { hab: ["resiliencia", "runas", "garras-e-presas"], atr: ["for", "for", "des", "for"], per: ["Atletismo", "Furtividade"] }), 4); assert.deepEqual([k3.valores.for, k3.valores.des], [20, 17], "nunca o mesmo atributo duas vezes seguidas"); assert.equal(k3.pvMax, 19 + 7 * 7); assert.equal(k3.ca.total, 10 + 4 + 3 + 4); assert.equal(k3.ataque.total, 4 + 8 + 5 + 2); assert.equal(k3.pericias.find((p) => p.nome === "Atletismo").total, 4 + 5 + 7);
k3 = companheiroDe(animal(16, { hab: ["monstruosidade", "veneno", "armadura", "brutalidade", "crescimento"], mon: "for", tam: "+" }), 4); assert.deepEqual([k3.valores.for, k3.veneno, k3.dado, k3.tamanho, k3.cd, k3.vagas], [26, "6d12", "1d10", "Grande", 22, 5]); assert.equal(k3.rd, 5); assert.equal(k3.ca.total, 10 + 8 + 3 - 1);
let y = animal(20, { hab: ["instinto"], tam2: "+" }, ["Regras de Combate"]); com(y, { al: "r", ter: true }); k3 = companheiroDe(y, 4); assert.deepEqual([k3.valores.for, k3.valores.con, k3.pvMax], [26, 20, 17 + 19 * 8 + 40]); assert.equal(k3.ca.total, 10 + 10 + 4 - 1 + 4 + 6); assert.equal(k3.ataque.total, 10 + 20 + 8 - 1 + 6); assert.equal(k3.pericias.find((p) => p.nome === "Percepção").total, 10 + 1 + 13 + 4 + 6);
assert.equal(companheiroDe(animal(8, {}, ["Tocado pela Caça"]), 4).vagas, 5); y = animal(5, { pv: 0 }); assert.equal(companheiroDe(y, 4).pv, 0); assert.deepEqual(mudarCompanheiro(y, "hab:2", "teia"), { pv: 0, hab: ["", "", "teia"] }); assert.deepEqual(mudarCompanheiro(y, "pv", ""), {}); assert.equal(abaDoCompanheiro(y, 4).faltam, 7);

/* Aba Companheiro: textos do site, só para quem tem */
const { textosDasHabilidades } = await import("../module/roll20/companheiro.mjs"); assert.deepEqual(Object.keys(textosDasHabilidades(cat)).sort(), Object.keys(HABILIDADES).sort(), "toda habilidade tem o texto do site");
assert.equal(abaDoCompanheiro(marcar(montar(20), ...FOCO), 4), null); assert.equal(abaDoCompanheiro(montar(4), 4), null);
const tela = abaDoCompanheiro(animal(16, { hab: ["monstruosidade", "teia"], pv: 0 }), 4, { catalogo: cat }); assert.ok(tela.habilidades[0].falta && tela.habilidades[0].extra.falta && !tela.habilidades[1].falta); assert.match(tela.habilidades[1].texto, /imobilizada/); assert.match(tela.volta, /1 hora/); assert.ok(tela.caido && tela.evolucaoAberta); assert.ok(!tela.pericias.some((p) => p.nome === "Ladinagem"));
assert.equal(abaDoCompanheiro(animal(5, {}), 4, { detalhes: { "cmp-evolucao": false } }).evolucaoAberta, false);

/* Quadro */
const q = quadroDoRanger(marcar(marcar(montar(20, ["Lista de Vítimas", "Resistência Natural", "Grupo de Caça", "Forma de Sangue"]), "tecnica-ranger", "Armadilhas", "Uso de Ervas"), "escola-ranger", "Escola do Lobo"), { sab: 4 }); assert.deepEqual(q.habilidades.map((h) => [h.nome, h.resta]), [["Escola do Lobo", "2"], ["Armadilha", "5"], ["Uso de Ervas", "1"], ["Trocar presa", "1"], ["Matei a presa", undefined], ["Resistência Natural", "1"], ["Grupo de Caça", undefined], ["Forma de Sangue", "1"], ["Fazer troféu", undefined]]);
assert.equal(quadroDoRanger({ rep_talento: {} }), null); assert.deepEqual(estadoDoRanger({}), {});
console.log("classe-ranger: ok");
