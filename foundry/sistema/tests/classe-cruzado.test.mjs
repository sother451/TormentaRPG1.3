/** Cruzado inteiro: arma, armadura, Consagração e talentos (respostas do usuário em 31/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import * as C from "../module/roll20/cruzado.mjs";
import { defesaDaFicha } from "../module/roll20/armadura.mjs";
import { macroDeArma } from "../module/roll20/macro.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const sincronizar = (s) => { for (let i = 0; i < 3; i++) { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 2, car: num(s, "car_mod"), sab: num(s, "sab_mod"), int: 0 } })); aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); } return s; };
/** Cruzado com SAB 16 (+3) e FOR 14 (+2). */
function montar(nivel, { talentos = [], estado = null, outra = null, ...mais } = {}) {
  const s = { car_valor: 10, sab_valor: 16, des_valor: 14, int_valor: 10, con_valor: 14, for_valor: 14, pv: 10, pv_temp: 0, divindade: "Justiça", rep_mods: {}, rep_arma: {}, rep_itens: {}, rep_talento: {},
    rep_class: { a: { ordem: 1, xclass_nome: "Cruzado", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "3" }, ...(outra ? { b: { ordem: 2, xclass_nome: "Guerreiro", xclasse_nivel: outra, xclasse_bba: "1", xclasse_pv: "5" } } : {}) }, ...mais };
  talentos.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "cruzado").talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s);
  if (estado) C.linhaDoCruzado(s)[1].xtal_estado = JSON.stringify(estado);
  return sincronizar(s);
}
const usos = (s, k) => { const f = new FichaRoll20(s), [id] = Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === k); return f.numero("max_usos", f.linha("talento", id)); };
const arma = (mais = {}) => ({ ordem: 1, xarma_nome: "Machado grande", xarma_tipo: "@{ataque_cac}", xarma_critico: "20", xarma_multiplicador: "3", xarma_dano: "1d12", xarma_sagrada: true, ...mais });
const b = (s, a, o) => bonusDeArma(s, a, (h) => num(s, `${h}_mod`), { pvMax: 50, ...o });
const COMPLETA = { armadura: "Armadura Completa", armadura_ca: 9, armadura_max_des: 0, armadura_penalidade: -5, armadura_type: "Pesada", armadura_equipado: true };

// Tabelas, usos por dia e texto da ficha com o dano novo
assert.deepEqual([1, 4, 5, 10, 15, 20].map((n) => Object.values(C.tabelaDaArma(n))), [["1d8", 19, 2], ["1d8", 19, 2], ["1d10", 19, 2], ["1d12", 18, 3], ["2d8", 18, 3], ["2d10", 17, 4]]);
assert.deepEqual([3, 4, 8, 12, 16, 20].map((n) => C.tabelaDaArmadura(n)?.ca ?? null), [null, 6, 7, 8, 9, 10]);
assert.deepEqual([1, 5, 9, 13, 17].map((n) => C.dadosDeCanalizarDestruicao(montar(n))), ["1d6", "2d6", "3d6", "4d6", "5d6"]);
{ const s = montar(8); assert.equal(usos(s, C.CANALIZAR_DESTRUICAO), 4); assert.equal(usos(s, C.CONSAGRACAO), 1); assert.equal(usos(montar(8, { talentos: ["Solo Santificado"] }), C.CONSAGRACAO), 3); }
assert.match(cat.classes.find((c) => c.id === "cruzado").habilidades.find((h) => h.id === "arma-sagrada").descricao, /1\n1d8\n19-20[\s\S]*20\n2d10\n17-20\nx4/);

// Arma Sagrada: troca dano e crítico até quando são piores; o resto continua
{ const s = montar(4), x = b(s, arma()), y = b(s, arma({ xarma_sagrada: false })); assert.deepEqual([x.sagrada, x.dado], [{ dado: "1d8", critico: 19, multiplicador: 2 }, "1d8"]); assert.equal(y.sagrada, null); assert.deepEqual([x.ataque, x.dano], [y.ataque, y.dano], "ataque e dano fixo não mudam");
  assert.equal(b(s, arma({ xarma_dano: "1d12+2" })).dado, "1d8+2", "número fixo escrito na arma continua"); assert.equal(b(montar(12, { outra: 8 }), arma()).dado, "1d12", "nível de Cruzado");
  const l = b(montar(12, { talentos: ["Lâmina Consagrada"] }), arma()); assert.deepEqual([l.margem - b(montar(12), arma()).margem, l.mult], [1, 1]); assert.equal(b(montar(12, { talentos: ["Lâmina Consagrada"] }), arma({ xarma_sagrada: false })).mult, 0);
  assert.equal(C.efeitosDoCruzado({ rep_class: { a: { xclass_nome: "Guerreiro", xclasse_nivel: 9 } } }, arma()).sagrada, null, "só o Cruzado"); }
// A macro da ficha usa os números da tabela, sem margem de sobra
{ const m = "[[1d20cs>@{xarma_critico} + 1]] [[@{xarma_dano}]] [[@{xarma_multiplicador}]]", t = macroDeArma(m, "@{ataque_cac}", { ataque: 0, dano: 0, margem: 0, mult: 0, sagrada: {}, critico: 19, multiplicador: 2, dado: "1d8", extras: [] }); assert.match(t, /cs>19/); assert.doesNotMatch(t, /xarma_critico|xarma_multiplicador/); }
// Encantamento que já melhorou a arma continua: Lâmina Élfica (Espada Longa com margem +1)
{ const s = montar(5), e = C.comArmaSagrada(s, arma({ xarma_critico: 18, xarma_multiplicador: 2, xarma_dano: "1d8" }), "Espada Longa"); assert.deepEqual([e.xarma_dano, e.xarma_critico, e.xarma_multiplicador], ["1d10", 18, 2]); }
// Uma arma por vez; duas com Arte da Guerra
{ const armas = { x: arma(), y: arma({ ordem: 2 }), z: arma({ ordem: 3, xarma_sagrada: false }) }; const de = (t) => { const s = montar(8, { talentos: t, rep_arma: structuredClone(armas) }); return aplicar(s, C.marcarSagrada(s, "z", true)); };
  assert.deepEqual(C.armasSagradas(de([])).map(([k]) => k), ["z"]); assert.deepEqual(C.armasSagradas(de(["Arte da Guerra"])).map(([k]) => k), ["y", "z"]); }
// Canalizar e Força na Adversidade: entram no próximo ataque, não em Aparar
{ const s = montar(12, { estado: { can: true, adv: 3 } }), x = b(s, arma()), y = b(montar(12), arma()); assert.equal(x.canaliza, "3d6"); assert.equal(x.dano - y.dano, 3); assert.equal(b(s, arma({ xarma_sagrada: false })).canaliza, ""); assert.deepEqual([b(s, arma(), { semGolpe: true }).canaliza, b(s, arma(), { semGolpe: true }).adversidade], ["", 0]); }

// Armadura Sagrada: CA da tabela, Máx DES 0 e sem penalidade; aprimoramento soma; sem armadura, nada
{ const sem = defesaDaFicha(montar(4, COMPLETA)), com = defesaDaFicha(montar(4, { ...COMPLETA, estado: { arm: true } })); assert.deepEqual([sem.ca, com.ca, com.maxDes], [9, 6, 0]); assert.ok(sem.penalidades.armadura < 0); assert.ok(!com.penalidades.armadura);
  assert.equal(defesaDaFicha(montar(12, { ...COMPLETA, armadura_ca: 11, estado: { arm: true } })).ca, 10, "8 + aprimoramento 2"); assert.equal(defesaDaFicha(montar(12, { ...COMPLETA, armadura: "Armadura Completa +2", armadura_ca: 11, estado: { arm: true } })).ca, 10, "nome com +2"); assert.equal(defesaDaFicha(montar(12, { estado: { arm: true } })).ca, 0); assert.equal(defesaDaFicha(montar(3, { ...COMPLETA, estado: { arm: true } })).ca, 9, "só no 4º nível");
  const imunes = (s) => efeitosDeDefesa(s, new FichaRoll20(s), cat).filter((e) => !e.quando && /Enjoado/.test(JSON.stringify(e))).length; assert.equal(imunes(montar(9, { ...COMPLETA, estado: { arm: true } })), 1); assert.equal(imunes(montar(9, COMPLETA)), 0); }
// Consagração: +3m, aura, Barricada da Fé
{ const d = (s) => num(s, "deslocamento"), m = (s) => Object.values(s.rep_mods).filter((x) => x.xmod_tipo === "Deslocamento" && x.xmod_equip).reduce((t, x) => t + Number(x.xmod_extra), 0); assert.equal(m(montar(9, { estado: { con: 5 } })) - m(montar(9)), 3); assert.ok(d); }
assert.deepEqual([4, 8, 12, 16, 20].map((n) => C.curaDaBarricada(montar(n, { talentos: ["Barricada da Fé"], estado: { con: 3 } })).valor), [3, 6, 9, 12, 15]); assert.equal(C.curaDaBarricada(montar(8, { talentos: ["Barricada da Fé"] })), null);
{ const t = C.textoDaConsagracao(montar(16, { talentos: ["Consagração pelas Chamas", "Aegis Sagrada"] })).join(" "); assert.match(t, /3m: <strong>8/); assert.match(t, /1,5m: <strong>16/); assert.match(t, /Aliados.*8/); assert.match(C.textoDaConsagracao(montar(20, { talentos: ["Das Cinzas às Cinzas"] })).join(" "), /9m: <strong>10/); }
// Santificação: 2 × nível da magia; truque nada
{ const s = montar(12, { ...COMPLETA, talentos: ["Força na Adversidade"], estado: { arm: true } }); assert.deepEqual(C.santificacao(s, { pessoal: true, ciclo: 3 }), { pv: 6, dano: 3 }); assert.equal(C.santificacao(s, { pessoal: true, ciclo: 0 }), null); assert.equal(C.santificacao(s, { pessoal: false, ciclo: 3 }), null); assert.equal(C.santificacao(montar(7), { pessoal: true, ciclo: 3 }), null); }
// Aspecto da Guerra: PV temporários, 1 PV, PM, e o que sobra volta aos PV
{ const f = (x, d) => { const r = C.aspectoDaGuerra(x, d); return [r.pv, r.temp, r.pm]; }, pms = [{ id: "o", atual: 5, classe: "clerigo" }, { id: "c", atual: 4, classe: "cruzado" }]; assert.deepEqual(f({ pv: 10, pms }, 5), [5, 0, 0]); assert.deepEqual(f({ pv: 10, temp: 3, pms }, 18), [1, 0, 6]);
  assert.deepEqual(C.aspectoDaGuerra({ pv: 10, pms }, 15).gastos, { c: 0, o: 3 }); assert.deepEqual(f({ pv: 10, pms }, 20), [-1, 0, 9]); assert.deepEqual(f({ pv: 1, pms: [] }, 4), [-3, 0, 0]); assert.deepEqual(f({ pv: -2, pms: [{ id: "c", atual: 9 }] }, 4), [-2, 0, 4]); }
// Descanso longo: usos voltam, Consagração acaba, a armadura continua ligada
{ const s = montar(20, { estado: { arm: true, con: 4, ver: 2, adv: 3, can: true, u: { glo: 1 } } }); assert.deepEqual(C.novoDiaDoCruzado(s), { arm: true }); assert.ok(descansoLongo); }
assert.deepEqual([4, 12, 20].map((n) => C.limiteDoInquisidor(montar(n))), [1, 2, Infinity]); assert.equal(C.quadroDoCruzado(montar(3)).armadura, null);
console.log("classe-cruzado ok");
