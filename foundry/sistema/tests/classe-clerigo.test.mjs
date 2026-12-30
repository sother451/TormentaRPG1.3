/** Clérigo inteiro: níveis 1 a 20, energia por divindade, talentos, magias e descanso (tabela aprovada pelo usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { CANALIZAR, cdSemSimbolo, comediasDaFe, dadosDeCanalizar, estadoDoClerigo, fimDoCombateClerigo, linhaDeCanalizar, luzETrevas, nivelDoAlvo, passoDaFe, quadroDoClerigo, rodadaDoClerigo, temporariosDaPiedade } from "../module/roll20/clerigo.mjs";
import { ajustesDaMagia, contaDoLancamento, formulaAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { escreverEstado } from "../module/roll20/ladino.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { conferirPrerequisitos, contextoDaFicha } from "../module/roll20/prerequisitos.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel, ordem = 1) => ({ ordem, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" });
/** Clérigo com SAB 18 (+4) e CAR 14 (+2). */
function montar(nivel, lista = [], mais = {}) {
  const s = { sab_valor: 18, car_valor: 14, pv: 10, divindade: "Vida", rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Clérigo", nivel) }, rep_arma: {}, ...mais };
  lista.forEach((x, i) => { const t = daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(sincronizar(s));
}
const com = (s, e) => { linhaDeCanalizar(s)[1].xtal_estado = escreverEstado(e); return sincronizar(s); };
const num = (s, c) => new FichaRoll20(s).numero(c), usosMax = (s, chave = CANALIZAR) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === chave)?.[0]; return id ? f.numero("max_usos", f.linha("talento", id)) : null; };
const quadro = (s) => quadroDoClerigo(s, { sab: num(s, "sab_mod"), meioNivel: num(s, "meio_nivel"), pvMax: num(s, "pv_max") }), botao = (s, nome) => quadro(s).habilidades.find((h) => h.nome === nome);

// Dados, usos e CD do 1º ao 20º
for (const [nivel, dados, usos, cd] of [[1, "1d6", 4, 14], [4, "2d6", 6, 16], [8, "4d6", 8, 18], [12, "6d6", 10, 20], [16, "8d6", 12, 22], [20, "10d6", 14, 24]]) {
  const s = montar(nivel);
  assert.equal(dadosDeCanalizar(s), dados, nivel); assert.equal(usosMax(s), usos, nivel); assert.equal(linhaDeCanalizar(s)[1].usos_atual, usos, nivel); assert.equal(quadro(s).cd, cd, nivel);
  assert.equal(usosMax(s, "clerigo:fe-move-montanha"), nivel >= 10 ? 3 : null); assert.equal(usosMax(s, "clerigo:apostolizacao"), nivel >= 15 ? 3 : null); assert.equal(usosMax(s, "clerigo:ultima-ceia"), nivel >= 20 ? 1 : null);
  assert.equal(Boolean(botao(s, "Exorcismo Final")), nivel >= 5);
}
// Multiclasse: usos e CD pelo nível do personagem, dados pelo de Clérigo
{ const s = montar(5, [], { rep_class: { a: classe("Clérigo", 5), b: classe("Guerreiro", 5, 2) } });
  assert.equal(dadosDeCanalizar(s), "3d6"); assert.equal(usosMax(s), 9); assert.equal(quadro(s).cd, 19); }
// Divindades
assert.equal(dadosDeCanalizar(montar(5, [], { divindade: "Magia" })), "3d4");
assert.deepEqual(["Vida", "Morte", "Magia", ""].map((d) => comediasDaFe(montar(9, [], { divindade: d }))), [["exorcismo"], ["baixa"], ["exorcismo", "baixa"], []]);
assert.deepEqual(["Vida", "Morte", "Magia"].map((d) => nivelDoAlvo(montar(9, [], { divindade: d }))), [9, 9, 5]);
assert.ok(quadro(montar(9, [], { divindade: "" })).falta, "sem reino, não canaliza");
assert.equal(quadroDoClerigo({ rep_class: { a: classe("Mago", 5) }, rep_talento: {} }), null);

// De Corpo e Alma e Infusão de Glória
{ let s = montar(12, ["De Corpo e Alma", "Infusão de Glória"]);
  assert.equal(quadro(s).denovo.falta, true, "só depois de canalizar");
  s = com(s, { can: true }); assert.equal(quadro(s).denovo.falta, false); assert.equal(quadro(s).denovo.dados, "3d6");
  const vistos = [];
  for (let i = 0; i < 5; i++) { s = com(s, rodadaDoClerigo(s).estado); vistos.push(dadosDeCanalizar(s)); s = com(s, { ...estadoDoClerigo(s), can: true }); }
  assert.deepEqual(vistos, ["7d6", "8d6", "9d6", "9d6", "9d6"]); assert.equal(dadosDeCanalizar(s, { metade: true }), "3d6", "metade dos dados originais"); assert.equal(dadosDeCanalizar(s, { puro: true }), "6d6");
  s = com(s, { ...estadoDoClerigo(s), can: false }); s = com(s, rodadaDoClerigo(s).estado); assert.equal(dadosDeCanalizar(s), "8d6", "parou, perde um");
  assert.equal(fimDoCombateClerigo(s).estado.inf, 0); }
// Banhado na Glória
{ const s = com(montar(20, ["Banhado na Glória", "Infusão de Glória"]), { inf: 3 }); assert.equal(dadosDeCanalizar(s), "13d12"); assert.equal(quadro(s).livre, true); assert.equal(quadro(s).alcance, 18);
  linhaDeCanalizar(s)[1].usos_atual = 0; assert.equal(quadro(s).falta, false);
  assert.equal(dadosDeCanalizar(montar(20, ["Banhado na Glória"], { divindade: "Magia" })), "10d8"); }

// Graças de Dante e Apatia para os Mortos (até o fim do combate)
{ const s = montar(12, ["Graças de Dante", "Apatia para os Mortos"]), antes = ["ataque_cac", "toque_dis", "fortitude"].map((c) => num(s, c));
  let n = com(s, { nd: 9 }); assert.deepEqual(quadro(n).nd.mortos.map((x) => x.nome), ["Graças de Dante +4", "Apatia para os Mortos +2"]);
  n = com(n, { nd: 9, apa: 2 }); assert.deepEqual(["ataque_cac", "toque_dis", "fortitude"].map((c, i) => num(n, c) - antes[i]), [2, 2, 2]);
  assert.deepEqual(fimDoCombateClerigo(n).terminou, ["Apatia para os Mortos"]); n = com(n, fimDoCombateClerigo(n).estado); assert.equal(num(n, "ataque_cac"), antes[0]); }

// Janela Lançar
const cura = { xmagias_nome: "Curar Ferimentos Leves", xmagias_descritor: "Cura", xmagias_cura: true, xmagias_dano: "1d8+1", xmagias_pm: 1, xmagias_procedencia: "Divina", xmagias_alcance: "Toque", xmagias_detalhes: "Alvo/Área: 1 criatura" };
const necro = { ...cura, xmagias_nome: "Infligir", xmagias_descritor: "Necromancia", xmagias_cura: false };
const ajustes = (s, l) => { const f = new FichaRoll20(s); return ajustesDaMagia(s, l, { catalogo: cat, reserva: Object.keys(s.rep_pms ?? {})[0] ?? null, nivel: 1, numero: (c) => f.numero(c) }); };
{ let s = com(montar(12, ["Roda do Destino", "Evangelismo", "Piedade dos Anjos", "Mover-se com Fé"]), { ult: "necro" }), a = ajustes(s, cura);
  assert.deepEqual(a.opcoes.map((o) => o.id).filter((x) => ["roda", "evangelismo", "piedade"].includes(x)), ["roda", "evangelismo", "piedade"]);
  assert.equal(contaDoLancamento(3, a).gasto, 2); assert.equal(contaDoLancamento(1, a).gasto, 1, "mínimo 1");
  const c = contaDoLancamento(3, a, { marcados: { evangelismo: 1 } }); assert.equal(c.maximizar, true); assert.equal(c.gasto, 3); assert.match(formulaAjustada("1d8+1", c, true), /^8\+1/);
  assert.ok(!ajustes(s, necro).opcoes.some((o) => o.id === "roda"), "necromancia depois de necromancia, não");
  s = com(s, { ult: "cura" }); assert.ok(ajustes(s, necro).opcoes.some((o) => o.id === "roda")); assert.ok(!ajustes(com(s, {}), cura).opcoes.some((o) => o.id === "roda"));
  assert.deepEqual(Object.keys(ajustes(com(s, {}), cura).opcoes.find((o) => o.id === "piedade").niveis), ["1", "2"]); assert.deepEqual(Object.keys(ajustes(com(s, { pie: true }), cura).opcoes.find((o) => o.id === "piedade").niveis), ["1"]);
  assert.deepEqual([4, 6, 12, 18].map((n) => passoDaFe(montar(n, ["Mover-se com Fé"]))), [1.5, 3, 4.5, 6]); }
assert.deepEqual([temporariosDaPiedade(20, 100, false), temporariosDaPiedade(20, 6, false), temporariosDaPiedade(20, 0, true)], [10, 3, 10]);
{ const s = montar(4, ["Cura Gentil"]), g = ajustes(s, cura).autos.find((x) => x.id === "cura-gentil"); assert.equal(g.cura, 2); assert.ok(!ajustes(s, necro).autos.some((x) => x.id === "cura-gentil")); }
// Símbolo Sagrado e Luz e Trevas
assert.equal(cdSemSimbolo(montar(5), 3), 0); assert.equal(cdSemSimbolo(com(montar(5), { sem: true }), 3), 18);
{ const s = montar(20, ["Luz e Trevas"]), ver = (e, m) => luzETrevas(com(s, e), { total: 15, cura: true, alvo: "1 criatura", ...m });
  assert.equal(ver({}), null); assert.equal(ver({ luz: "corrupcao" }).valor, 7); assert.equal(ver({ luz: "corrupcao" }, { cura: false }), null); assert.equal(ver({ luz: "salvacao" }, { cura: false }).nome, "Salvação");
  assert.equal(ver({ luz: "corrupcao", lz: true }), null, "uma vez por rodada"); assert.equal(ver({ luz: "corrupcao" }, { alvo: "Esfera de 6m" }), null); }
// Descanso: usos e escolhas do dia
{ const s = com(montar(20, ["Luz e Trevas"]), { luz: "salvacao", pie: true, inl: true, ceia: "x" }); linhaDeCanalizar(s)[1].usos_atual = 1; aplicar(s, descansoLongo(s, new FichaRoll20(s)).update);
  assert.deepEqual(estadoDoClerigo(s), { ceia: "x" }); assert.equal(linhaDeCanalizar(s)[1].usos_atual, 14); }
// Divindade Neutra não pega os talentos de energia positiva ou negativa
for (const nome of ["Expulsar/Fascinar Mortos-Vivos", "Luz da Alvorada/Ocaso"]) {
  const t = cat.talentos.find((x) => x.nome === nome); assert.ok(t, nome);
  const passa = (d, n = 6) => { const s = montar(n, [], { divindade: d, sab_valor: 20, car_valor: 20 }); return conferirPrerequisitos(t.prerequisito, contextoDaFicha(s, new FichaRoll20(s), cat)); }, item = (d) => (passa(d).itens ?? passa(d)).find((x) => /Canalizar/.test(x.texto));
  assert.deepEqual(["Vida", "Morte", "Magia", ""].map((d) => item(d).ok), [true, true, false, null], nome);
}
console.log("classe-clerigo ok");
