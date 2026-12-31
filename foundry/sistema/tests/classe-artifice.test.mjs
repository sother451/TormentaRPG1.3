/** Artífice inteiro: autômato, armas, Homúnculo, fabricação e Frasco (respostas do usuário em 31/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import * as C from "../module/roll20/artifice.mjs";
import * as Au from "../module/roll20/automato.mjs";
import { abaDosCompanheiros, fichaDoCompanheiro, mudarCompanheiro } from "../module/roll20/companheiro.mjs";
import { curasAte, receitaVazia } from "../module/roll20/forja.mjs";
import { htmlDoResultado } from "../module/roll20/janela-forja.mjs";
import { contexto } from "../module/roll20/pecas-magicas.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { armaduraEmUso, defesaDaFicha, escudoEmUso, pecaNoLugar } from "../module/roll20/armadura.mjs";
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
/** Artífice com INT 18 (+4), FOR 12 (+1) e DES 14 (+2). */
function montar(nivel, { talentos = [], estado = null, automato = null, ...mais } = {}) {
  const s = { car_valor: 10, sab_valor: 10, des_valor: 14, int_valor: 18, con_valor: 14, for_valor: 12, pv: 10, pv_temp: 0, rep_mods: {}, rep_arma: {}, rep_itens: {}, rep_talento: {},
    rep_class: { a: { ordem: 1, xclass_nome: "Artífice", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "3" } }, ...mais };
  talentos.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "artifice").talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s);
  if (estado) C.linhaDoArtifice(s)[1].xtal_estado = JSON.stringify(estado);
  if (automato) Au.linhaDoAutomato(s)[1].xtal_estado = JSON.stringify(automato);
  return sincronizar(s);
}
const usos = (s, k) => { const f = new FichaRoll20(s), [id] = Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === k); return f.numero("max_usos", f.linha("talento", id)); };
const aut = (s) => fichaDoCompanheiro(s, Au.linhaDoAutomato(s)[0]);
const arma = (mais = {}) => ({ ordem: 1, xarma_nome: "Martelo", xarma_tipo: "@{ataque_cac}", xarma_critico: "20", xarma_multiplicador: "2", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}", ...mais });
const b = (s, a) => bonusDeArma(s, a, (h) => num(s, `${h}_mod`), { pvMax: 50 });

// Autômato: tabela do chassi, nível + atributo + tamanho no ataque, metade do nível no resto
{ const s = montar(2); assert.equal(Au.linhaDoAutomato(s), null); assert.equal(abaDosCompanheiros(s), null); }
{ const c = aut(montar(3)); assert.deepEqual([c.pvMax, c.ca.total, c.ataque.total, c.dano.total, c.dado, c.deslocamento, c.ataquesPorTurno], [42, 15, 6, 4, "1d6", 9, 2]); assert.deepEqual(c.valores, { for: 16, des: 14, int: 3, sab: 10, car: 3 }); assert.deepEqual(c.atr, []); }
{ const c = aut(montar(12, { automato: { pos: "q", tam: "e", mod: { blindagem: 3, resiliente: 2, esmagador: 2, rodas: 1, macico: 1, arcano: 1 } } }));
  // Enorme quadrúpede: FOR 28 (+9), DES 12 (+1), −2; PV 72 + 48 + 48; CA 10 + 6 + 1 − 2 + 2 + 3 + 4
  assert.deepEqual([c.pvMax, c.ca.total, c.ataque.total, c.dano.total, c.dado, c.deslocamento, c.rd, c.ataquesPorTurno], [168, 24, 19, 15, "2d6", 24, 10, 4]); }
{ const c = aut(montar(6, { automato: { tam: "p", ata: 1, dan: 2, cai: 3, res: 1, mod: { runas: 2, disparador: 1, ascensao: 1 } } }));
  // Pequeno: FOR 10, DES 16 (+3), +1. Ascensão pede núcleo 9: não vale
  assert.deepEqual([c.ataque.total, c.dano.total, c.ca.total, c.resistencias.map((r) => r.total), c.tiro.ataque.total, c.voo], [8, 5, 22, [6, 9, 6], 11, 0]); }
// Modificações: vagas, pré-requisitos, preço pela metade no 13º
{ const s = montar(3); assert.equal(Au.limiteDeModificacoes(3), 2); assert.match(Au.instalar(s, "canhao", 1).aviso, /núcleo de nível 9/); assert.deepEqual(Au.instalar(s, "resiliente", 2).mod, { resiliente: 2 }); }
{ const s = montar(3, { automato: { mod: { resiliente: 2 } } }); assert.match(Au.instalar(s, "iluminacao", 1).aviso, /só comporta 2/); assert.deepEqual(Au.instalar(s, "resiliente", 1).mod, { resiliente: 1 }); assert.deepEqual(Au.instalar(s, "resiliente", "").mod, {}); }
{ const s = montar(5, { automato: { pos: "q" } }); assert.match(Au.instalar(s, "armadura", 1).aviso, /bípede/); assert.match(Au.instalar(montar(5, { automato: { tam: "p" } }), "armadura", 1).aviso, /Médio/); }
assert.deepEqual([Au.custoDaModificacao("blindagem", 5, {}, 12), Au.custoDaModificacao("blindagem", 5, {}, 13), Au.custoDaModificacao("armadura", 1, { tam: "g" }, 5)], [9000, 4500, 8000]);
assert.equal(Au.usosDaModificacao(5, { u: { raio: 3 } }, "raio"), 4);
// PV: 0 destrói; Matriz de Proteção deixa inativo até a metade negativa; Ele Vive! tem outro contador
{ const c = (x, t = []) => { const s = montar(20, { automato: x, talentos: t }); return [Au.automatosDestruidos(s), abaDosCompanheiros(s).lista[0].automato.inativo]; };
  assert.deepEqual(c({ pv: 0 }), [true, false]); assert.deepEqual(c({ pv: -10 }, ["Matriz de Proteção"]), [false, true]); assert.deepEqual(c({ pv: -72 }, ["Matriz de Proteção"]), [true, false]);
  assert.deepEqual(c({ pv: 0 }, ["Ele vive!"]), [false, false]); assert.deepEqual(c({ pv: 0, pv2: 0 }, ["Ele vive!"]), [true, false]); }
assert.deepEqual([4, 8, 16].map((n) => Au.consertoPorHora(montar(n, { talentos: ["Matriz de Proteção"] }))), [10, 20, 50]); assert.equal(Au.consertoPorHora(montar(16)), 5);
// Modo Escudo: armadura natural, Blindagem, Escudo Arcano, Corpo Maciço e Escudo Áureo. Modo Armadura: todas, e o botão da pancada
{ const mod = { blindagem: 4, arcano: 1, macico: 1, runas: 2, aureo: 10, rodas: 1, escudo: 1, armadura: 1 }, limpo = montar(14, { automato: { mod } }), ca = num(limpo, "ca");
  const e = montar(14, { automato: { mod, modo: "escudo" } }); assert.equal(num(e, "ca"), ca + 10); assert.equal(num(e, "fortitude"), num(limpo, "fortitude"));
  const rd = (s) => efeitosDeDefesa(s, () => 0, cat).filter((x) => x.fonte === "Companheiro Autômato"); assert.deepEqual([...new Set(rd(e).map((x) => x.grupo))].sort(), ["imune", "rd", "re"]); assert.equal(rd(e).filter((x) => x.grupo === "re").length, 5); assert.equal(rd(limpo).length, 0);
  const a = montar(14, { automato: { mod, modo: "armadura", mr: 10 } }); assert.equal(num(a, "ca"), ca + 10); assert.equal(num(a, "fortitude"), num(limpo, "fortitude") + 2); assert.equal(rd(a).filter((x) => x.grupo === "re").length, 5);
  const botao = (s) => abaDeAtaques(s, new FichaRoll20(s)).artifice.botoes.some((x) => x.acao === "pancada"); assert.deepEqual([botao(a), botao(e), botao(limpo)], [true, false, false]);
  // Contam como armadura e escudo, no lugar da peça; a outra peça continua
  assert.deepEqual([defesaDaFicha(a).ca, defesaDaFicha(a).escudo, defesaDaFicha(e).ca, defesaDaFicha(e).escudo], [10, 0, 0, 10]); assert.deepEqual([Boolean(armaduraEmUso(a)), escudoEmUso(a), Boolean(armaduraEmUso(e)), escudoEmUso(e)], [true, false, false, true]);
  const cota = { armadura: "Cota", armadura_ca: 5, armadura_max_des: 2, armadura_type: "Média", armadura_equipado: true }, broquel = { escudo: "Broquel", escudo_ca: 1, escudo_equip: true };
  assert.deepEqual([pecaNoLugar(cota, "armadura"), pecaNoLugar(cota, "escudo"), pecaNoLugar(broquel, "armadura"), pecaNoLugar(broquel, "escudo"), pecaNoLugar({ armadura_equipado: true }, "armadura")], ["Cota", "", "", "Broquel", ""]);
  assert.equal(num(montar(14, { automato: { mod, modo: "escudo" }, ...cota }), "ca"), num(montar(14, { automato: { mod }, ...cota }), "ca") + 10); assert.equal(num(montar(14, { automato: { mod, modo: "armadura" }, ...broquel }), "ca"), num(montar(14, { automato: { mod }, ...broquel }), "ca") + 10);
  assert.equal(Au.modoNoArtifice(montar(14, { automato: { mod, modo: "escudo", pv: 0 } })), null); }
{ const r = Au.rodadaDoAutomato(montar(14, { automato: { mod: { armadura: 1 }, modo: "armadura", mr: 1, ato: 1, sen: 2 } })); assert.deepEqual([r.estado.modo, r.estado.sen, r.livre, r.terminou.length], [undefined, 1, true, 2]); }
// Descanso: usos voltam; PV só com Máquina Viva
{ const d = (mod) => { const s = montar(9, { automato: { pv: 10, u: { raio: 3 }, mod } }), { update } = descansoLongo(s, new FichaRoll20(s)); return JSON.parse(update[`system.rep_talento.${Au.linhaDoAutomato(s)[0]}.xtal_estado`]); };
  assert.deepEqual(d({ raio: 1 }), { pv: 10, mod: { raio: 1 } }); assert.deepEqual(d({ viva: 1 }), { mod: { viva: 1 } }); }
{ const viva = aut(montar(9, { automato: { mod: { viva: 1 } } })); assert.doesNotMatch(viva.imunidades, /venenos|sono/); assert.match(viva.imunidades, /atordoamento/); assert.match(aut(montar(9)).imunidades, /venenos/); }
assert.equal(mudarCompanheiro(montar(3), "cai", "3", Au.linhaDoAutomato(montar(3))[0]).cai, 3);
{ const t = abaDosCompanheiros(montar(9), {}, {}); assert.equal(t.rotulo, "Autômato"); assert.equal(t.lista[0].atributos.find((x) => x.nome === "Constituição").valor, "nula"); assert.equal(t.lista[0].faltam, 2); }

// Homúnculo soma com a Chave Sônica; RD 5
{ const s = montar(11), sem = montar(11, { estado: { sem: true } }); assert.equal(num(s, "oficio") - num(sem, "oficio"), 4); assert.ok(efeitosDeDefesa(s, () => 0, cat).some((x) => x.fonte === "Homúnculo" && x.valor === 5)); assert.ok(!efeitosDeDefesa(sem, () => 0, cat).some((x) => x.fonte === "Homúnculo")); }
// A Fraqueza do Aço: +3 ou +6, também no autômato
{ const t = { talentos: ["A Fraqueza do Aço"] }, s = montar(12, t), tres = montar(12, { ...t, estado: { aco: 3 } }), seis = montar(12, { ...t, estado: { aco: 6 } }), at = (x) => num(x, "ataque_cac");
  assert.deepEqual([at(tres) - at(s), at(seis) - at(s), num(seis, "dano_dis_outros") - num(s, "dano_dis_outros"), aut(seis).ataque.total - aut(s).ataque.total, aut(seis).dano.total - aut(s).dano.total], [3, 6, 6, 6, 6]); }
// INT no lugar do atributo da arma, sem somar onde ela não usa nenhum
{ const s = montar(8, { talentos: ["Eu testo minhas Armas"] }), x = b(s, arma({ xarma_int: true })); assert.equal(x.trocaHab.nome, "INT"); assert.equal(x.intNoDano, true); assert.equal(b(s, arma()).trocaHab, null);
  assert.equal(b(s, arma({ xarma_tipo: "@{ataque_dis}", xarma_int: true })).trocaHab, null, "só corpo a corpo"); assert.equal(b(montar(8), arma({ xarma_int: true })).trocaHab, null, "sem o talento");
  const m = (hab) => macroDeArma("[[@{xarma_tipo} + @{xarma_ataque}]] [[@{xarma_dano} + @{xarma_habilidade}]]", "@{ataque_cac}", { ...x, habilidade: hab }); assert.match(m("@{for_mod}"), /\+ @\{int_mod\}\]\]/); assert.match(m("0"), /@\{xarma_habilidade\}/);
  s.rep_arma = { w: arma({ xarma_int: true }), z: arma({ ordem: 2, xarma_int: true, xarma_habilidade: "0" }) }; const c = abaDeAtaques(s, new FichaRoll20(s)).armas; assert.match(c[0].contaDoAtaque, /INT \+4/); assert.deepEqual([c[0].ataque, c[0].dano, c[1].dano], ["+12", "1d6+8", "1d6+4"]); }
// Cano Raiado, Afie Antes de Usar, Oficina de Campo
{ const s = montar(12, { talentos: ["Cano Raiado"] }), x = b(s, arma({ xarma_tipo: "@{ataque_dis}", xarma_minha: true })); assert.deepEqual([x.margem, x.mult], [1, 1]); assert.equal(b(s, arma({ xarma_minha: true })).margem, 0); }
assert.deepEqual([2, 3, 4, 7].map(C.maximoDeAfiar), [0, 0, 1, 4]);
{ const w = arma(), z = arma({ ordem: 2, xarma_nome: "Adaga" }), s = montar(16, { talentos: ["Afie antes de Usar", "Oficina de Campo"], estado: { afi: 2, afa: "w", ofi: "w" }, rep_arma: { w, z } }); assert.deepEqual([b(s, w).ataque, b(s, w).dano, b(s, z).ataque, b(s, z).dano], [1, 2, 0, 0]); assert.deepEqual(C.novoDiaDoArtifice(s), {}); }
{ const pecas = { armadura: "Cota", armadura_ca: 5, armadura_max_des: 2, armadura_penalidade: -5, armadura_type: "Média", armadura_equipado: true }, p = (ofi) => defesaDaFicha(montar(16, { talentos: ["Oficina de Campo"], estado: { ofi }, ...pecas })).penalidade; assert.deepEqual([p(""), p("armadura"), p("escudo")], [-5, -4, -5]); }
// Usos por dia
assert.deepEqual([usos(montar(17), C.IMPROVISO), usos(montar(18), C.CONSTRUTOS)], [7, 5]);
// Fabricação
{ const c = (n, estado, talentos) => { const x = C.calculadora(montar(n, { estado, talentos })); return x && [x.material, x.dias]; };
  assert.equal(c(1, {}), null); assert.deepEqual(c(2, { cp: "900" }), ["150", "3 dias"]); assert.deepEqual(c(10, { cp: "100" }), ["12,5", "1 dia"]); assert.deepEqual(c(8, { cp: "9000", ct: "m" }), ["4.500", "2d6+1 dias"]);
  assert.deepEqual(c(7, { cp: "600", ct: "m" }), ["100", "2 dias"], "mágico só no 8º"); assert.deepEqual(c(20, { cp: "9000", ct: "m" }, ["Para Armar um Exército"]), ["2.250", "1 dia"]); }
assert.deepEqual([[7], [8], [15], [20], [20, "Para Armar um Exército"]].map(([n, t]) => C.bonusMaximo(montar(n, { talentos: t ? [t] : [] }))), [null, 2, 5, 8, 10]);
{ const r = { ...receitaVazia("arma"), bonus: 3 }, html = (s) => htmlDoResultado(r, contexto(s, null)); assert.match(html(montar(8)), /só permite itens de até \+2/); assert.match(html(montar(8)), /Você fabrica por/); assert.doesNotMatch(html(montar(10)), /só permite/); assert.match(html(montar(5)), /a partir do 8º nível/);
  const g = montar(8); g.rep_class.a.xclass_nome = "Guerreiro"; assert.doesNotMatch(html(g), /Artífice|Você fabrica/); }
// Frasco Escarlate: ciclos 2, 4, 6 e 8
assert.deepEqual([4, 8, 12, 16].map((n) => C.cicloDoFrasco(montar(n, { talentos: ["Frasco Escarlate"] }))), [2, 4, 6, 8]); assert.equal(C.cicloDoFrasco(montar(16)), 0);
{ const nomes = curasAte(2).map((m) => m.nome); assert.ok(nomes.includes("Curar Ferimentos Moderados")); assert.ok(!nomes.includes("Curar Ferimentos Graves")); assert.equal(curasAte(0).length, 0); }
console.log("classe-artifice ok");
