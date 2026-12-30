/** Cronomante inteiro: níveis 1 a 20, talentos, magias dadas e descanso (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { alvosRoubados, AVISO_SEMANAL, contarMagia, cdSemItemDoTempo, comTempoFixo, ESFERA, ESFERAS_DO_TEMPO, EXILIO, fimDoCombateCronomante, linhaDaEsferaDoTempo, linhaDoItemDoTempo, magiasDoCronomante, PISCADELA, quadroDoCronomante, renascimento, rodadaDoCronomante,
  VAGA_DO_COLAPSO, VAGA_DO_GRUPO } from "../module/roll20/cronomante.mjs";
import { ajustesDaMagia, contaDoLancamento } from "../module/roll20/ajustes-de-magia.mjs";
import { escreverEstado } from "../module/roll20/ladino.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 0, car: 0, sab: num(s, "sab_mod"), int: num(s, "int_mod") } })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
/** Cronomante com INT 18 (+4), CON 14 e DES 14. */
function montar(nivel, lista = [], { est = null, int = 18, outra = 0, ...mais } = {}) {
  const c = (nome, n, ordem) => ({ ordem, xclass_nome: nome, xclasse_nivel: n, xclasse_bba: "0.5", xclasse_pv: "2" });
  const s = { int_valor: int, con_valor: 14, des_valor: 14, pv: 10, pv_temp: 0, rep_pms: { p: { xpm_classe: "cronomante", xpm_tradicao: "Arcana", xpm_atual: 0, xpm_temp: 40 } }, rep_mods: {}, rep_talento: {}, rep_class: { a: c("Cronomante", nivel, 1), ...(outra ? { b: c("Guerreiro", outra, 2) } : {}) }, rep_arma: {}, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((y) => y.id === "cronomante").talentos.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s); if (est) linhaDoItemDoTempo(s)[1].xtal_estado = escreverEstado(est);
  return sincronizar(sincronizar(s));
}
const usosMax = (s, chave) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === chave)?.[0]; return id ? f.numero("max_usos", f.linha("talento", id)) : null; };
const quadro = (s) => quadroDoCronomante(s, { int: num(s, "int_mod"), pvMax: num(s, "pv_max") }), nomes = (s) => quadro(s).habilidades.map((h) => h.acao).join(" ");
const MAGIA = { xmagias_nome: "Raio Teste", xmagias_procedencia: "Arcana", xmagias_descritor: "Tempo", xmagias_dano: "3d6", xmagias_detalhes: "Alcance: 9 metros · Alvo/Área: 1 criatura · Duração: 3 rodadas", xmagias_resistencia: "Nenhum" };
const ajustes = (s, nivel = 3, mais = {}) => ajustesDaMagia(s, { ...MAGIA, ...mais }, { catalogo: cat, reserva: "p", nivel, numero: (c) => num(s, c) });

assert.equal(quadroDoCronomante({ rep_talento: {}, rep_class: {} }), null);
// Velocidade do Pensamento: INT ou nível de Cronomante, o menor (multiclasse não conta)
for (const [n, int, outra, v] of [[1, 18, 0, 1], [3, 18, 0, 3], [4, 18, 0, 4], [12, 18, 0, 4], [2, 18, 6, 2], [5, 10, 0, 0]]) {
  const s = montar(n, [], { int, outra }), sem = structuredClone(s); for (const [id, l] of Object.entries(sem.rep_mods)) if (/Iniciativa/.test(JSON.stringify(l)) && /velocidade|pensamento/i.test(JSON.stringify(l))) delete sem.rep_mods[id];
  assert.equal(num(s, "iniciativa") - num(sem, "iniciativa"), v, `${n}/${int}/${outra}`);
}

// Quadro por nível
assert.equal(nomes(montar(1)), ""); assert.equal(nomes(montar(5)), "piscadela"); assert.equal(nomes(montar(15)), "piscadela exilio"); assert.equal(nomes(montar(20)), "piscadela exilio esfera");
{ const q = quadro(montar(5)); assert.equal(q.item.com, true); assert.equal(q.item.pv, Math.floor(num(montar(5), "pv_max") / 2)); assert.equal(cdSemItemDoTempo(montar(5, [], { est: { sem: true } }), 3), 18); assert.equal(cdSemItemDoTempo(montar(5), 3), 0); }

// Usos do dia: 1, 2 no 8º e 3 no 16º; Paradoxos 3; as semanais, 1 com o aviso
for (const t of ["Inversão", "Mais uma Vez"]) for (const [n, u] of [[4, 1], [7, 1], [8, 2], [15, 2], [16, 3], [20, 3]]) assert.equal(usosMax(montar(n, [t]), t), u, `${t} ${n}`);
assert.equal(usosMax(montar(12, ["Paradoxos"]), "Paradoxos"), 3); assert.equal(usosMax(montar(15), EXILIO), 1); assert.equal(usosMax(montar(20), ESFERA), 1); assert.equal(usosMax(montar(20, ["Renascimento Regenerativo"]), "Renascimento Regenerativo"), 1);
for (const h of quadro(montar(20, ["Renascimento Regenerativo"])).habilidades.filter((x) => /exilio|renasc/.test(x.acao))) assert.ok(h.dica.includes(AVISO_SEMANAL));

// Acelerar Magia: 3 → 2 com Pense Rápido; adiar no 10º, com Explosão Controlada no 12º
const acelerar = (s) => ajustes(s).metamagicos.find((m) => m.id === "acelerar-magia") ?? ajustes(s).metamagicos.find((m) => /Acelerar/.test(m.nome));
{ const pm = (l) => { const s = montar(8, ["Acelerar Magia", ...l]), a = ajustes(s), m = acelerar(s); return contaDoLancamento(3, a, { marcados: { [m.id]: 1 } }).gasto - 3; }; assert.deepEqual([pm([]), pm(["Pense Rápido"])], [3, 2]); }
{ const adiar = (s) => ajustes(s).opcoes.find((o) => o.id === "adiar"); assert.equal(adiar(montar(9)), undefined); assert.match(adiar(montar(10)).nota, /próxima rodada/); assert.match(adiar(montar(12, ["Explosão Controlada"])).nota, /10 minutos/); assert.ok(!adiar(montar(10)).marcado);
  assert.equal(contaDoLancamento(3, ajustes(montar(10)), { marcados: { adiar: 1 } }).gasto, 3, "adiar não custa PM"); }
// Ecos: ciclo menos 1, grátis no 1º
{ const s = montar(12, ["Ecos"]), custo = (n) => { const a = ajustes(s, n), m = a.metamagicos.find((x) => /Ecos/.test(x.nome)); return contaDoLancamento(n, a, { marcados: { [m.id]: 1 } }).gasto; }; assert.deepEqual([custo(1), custo(3), custo(9)], [1, 5, 17]); }

// Controle de Grupo e Colapso Temporal: magias sempre prontas; Parar o Tempo sem Estender e com 5 rodadas
{ const listas = (s) => magiasDoCronomante(s).map((l) => l.faltam.map(([n]) => n)); assert.deepEqual(listas(montar(20)), [[], []]); assert.deepEqual(listas(montar(20, ["Controle de Grupo", "Colapso Temporal"])), [["Lentidão", "Velocidade"], ["Parar o Tempo"]]);
  const s = montar(20, [], { rep_magias3: { a: { xmagias_nome: "Lentidão", xmagias_vaga: VAGA_DO_GRUPO }, b: { xmagias_nome: "Velocidade" } }, rep_magias9: { c: { xmagias_nome: "Parar o Tempo", xmagias_vaga: VAGA_DO_COLAPSO } } }); assert.deepEqual(magiasDoCronomante(s).flatMap((l) => l.sobram), [["magias3", "a"], ["magias9", "c"]], "a que o jogador escolheu fica");
  assert.match(comTempoFixo("Alcance: Pessoal · Duração: 1d4+1 rodadas"), /Duração: 5 rodadas/);
  const estender = (l) => ajustes(montar(20, ["Estender Magia", ...l]), 9, { xmagias_nome: "Parar o Tempo" }).metamagicos.some((m) => /Estender/.test(m.nome)); assert.deepEqual([estender([]), estender(["Colapso Temporal"])], [true, false]); }

// 10ª Esfera: 10 PM e texto do site
{ const texto = cat.classes.find((c) => c.id === "cronomante").habilidades.find((h) => h.id === "10-esfera").descricao;
  for (const [q, d] of Object.entries(ESFERAS_DO_TEMPO)) { const l = linhaDaEsferaDoTempo(q, texto); assert.deepEqual([l.xmagias_pm, l.xmagias_nome, l.xmagias_descritor, l.xmagias_vaga, l.xmagias_info], [10, d.nome, "Tempo", "cronomante:esfera", true]); assert.ok(l.xmagias_descricao.length > 80 && !/Descritor/.test(l.xmagias_descricao), q); }
  assert.equal(linhaDaEsferaDoTempo("propria").xmagias_pm, undefined); }

// Turno: PV anotados só do 12º em diante; Mais uma Vez solta nível + INT; o fim do combate limpa
assert.equal(rodadaDoCronomante(montar(11, ["Inversão"]), 4).estado.ini, 0); assert.equal(rodadaDoCronomante(montar(12, ["Inversão"]), 4).estado.ini, 10); assert.equal(rodadaDoCronomante(montar(12), 4).estado.ini, 0);
{ const s = montar(9, ["Mais uma Vez"], { est: { muv: true, sem: true } }), r = rodadaDoCronomante(s, 4); assert.deepEqual([r.temporarios, r.estado.muv, r.estado.sem], [13, false, true]); assert.equal(rodadaDoCronomante(montar(9), 4).temporarios, 0); assert.equal(escreverEstado(fimDoCombateCronomante(s)), '{"sem":true}'); }

// Descanso longo devolve também as semanais; o Renascimento devolve o resto, menos elas
{ const s = montar(20, ["Renascimento Regenerativo", "Paradoxos"]), id = (c) => Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === c)[0];
  for (const c of [EXILIO, ESFERA, "Renascimento Regenerativo", "Paradoxos"]) s.rep_talento[id(c)].usos_atual = 0;
  const u = descansoLongo(s, new FichaRoll20(s)).update, r = renascimento(s, { ...u, "system.pv": 99, "system.int_temp": 0 }), de = (x, c) => x[`system.rep_talento.${id(c)}.usos_atual`];
  assert.deepEqual([de(u, EXILIO), de(u, "Renascimento Regenerativo"), de(u, ESFERA)], [1, 1, 1]); assert.deepEqual([de(r, EXILIO), de(r, "Renascimento Regenerativo"), de(r, ESFERA), de(r, "Paradoxos")], [undefined, undefined, 1, 3]); assert.equal(r["system.pv"], 99); assert.equal(r["system.int_temp"], undefined); }
// Roubar Segundos: +1 CA e +2 Iniciativa por criatura, cada um até metade do nível na classe; duração original; some com a magia
{ const com = (nivel, lista, est) => montar(nivel, ["Roubar Segundos"], { magias_ativas: JSON.stringify(lista), ...est }), delta = (nivel, lista, mais) => ["CA", "iniciativa"].map((c) => num(com(nivel, lista, mais), c) - num(com(nivel, [], mais), c)), at = (afeta, mais = {}) => ({ id: "m", nome: "Velocidade", rodadas: 5, afeta, ...mais });
  assert.deepEqual(delta(20, [at(1)]), [1, 2]); assert.deepEqual(delta(20, [at(5)]), [5, 10]); assert.deepEqual(delta(10, [at(5)]), [5, 5]); assert.deepEqual(delta(4, [at(2)]), [2, 2]); assert.deepEqual(delta(12, [at(2), at(3)]), [5, 6]); assert.deepEqual(delta(12, [at(0)]), [0, 0]); assert.deepEqual(delta(6, [at(5)], { outra: 10 }), [3, 3], "só o nível de Cronomante");
  const e = alvosRoubados({ rodadas: 6, estendida: true }, 3); assert.deepEqual(e, { afeta: 3, afetaFim: 3 }); assert.deepEqual([6, 4, 3, 1].map((r) => delta(20, [{ ...at(0), ...e, rodadas: r }])[0]), [3, 3, 0, 0], "Estender Magia não estica o bônus"); assert.deepEqual(alvosRoubados({ rodadas: 6 }, 0), {});
  const op3 = (s, d, a = "9 metros") => ajustes(s, 3, { xmagias_detalhes: `Alcance: ${a} · Duração: ${d}` }).opcoes.find((o) => o.id === "roubar"), s = montar(10, ["Roubar Segundos"]);
  assert.deepEqual(Object.keys(op3(s, "3 rodadas").niveis), ["1", "2", "3", "4", "5"]); assert.match(op3(s, "3 rodadas").niveis[5], /ou mais: CA \+5, Iniciativa \+5/); assert.equal(op3(s, "Instantânea"), undefined); assert.equal(op3(s, "3 rodadas", "Pessoal"), undefined); assert.equal(op3(montar(10), "3 rodadas"), undefined);
  assert.match(quadro(com(20, [at(3)])).ativos[0].resumo, /3 criaturas: CA \+3, Iniciativa \+6/); }
// Regra de Três: marcada só na terceira; mínimo 1 PM; truque continua de graça
{ const s = (mag) => montar(8, ["Regra de Três"], { est: { mag } }), tres = (mag) => ajustes(s(mag)).opcoes.find((o) => o.id === "tres"), custo = (mag, n) => contaDoLancamento(n, ajustes(s(mag), n)).gasto; assert.deepEqual([0, 1, 2, 3].map((n) => Boolean(tres(n).marcado)), [false, false, true, false]); assert.deepEqual([custo(1, 5), custo(2, 5), custo(2, 2), custo(2, 0), custo(3, 5)], [5, 2, 1, 0, 5]);
  assert.match(quadro(s(2)).ativos.at(-1).resumo, /2 magias nesta rodada; a próxima custa 3 PM a menos/); assert.equal(rodadaDoCronomante(s(2)).estado.mag, 0); assert.equal(contarMagia(s(1)).mag, 2); assert.equal(contarMagia(montar(8)), null); }
assert.ok(PISCADELA);
console.log("classe-cronomante: ok");
