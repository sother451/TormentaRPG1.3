/* Forja: itens criados na ficha. Rodar: node tests/forja.test.mjs */
import assert from "node:assert/strict";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { FORJA } from "../module/roll20/forja-dados.mjs";
import * as forja from "../module/roll20/forja.mjs";
import { atualizacaoDeEquipar } from "../module/roll20/inventario.mjs";
import * as itens from "../module/roll20/itens-magicos.mjs";
import { htmlDaForja, resultadoDaForja } from "../module/roll20/janela-forja.mjs";
import { ARMADURAS_BASE, ARMAS_BASE } from "../module/roll20/pecas-base.mjs";

const igual = assert.deepEqual;
let n = 0;
const op = { novoId: () => `n${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function aplicar(system, update) {
  for (const [k, v] of Object.entries(update)) {
    const partes = k.split(".").slice(1), fim = partes.pop();
    let o = system;
    for (const p of partes) o = o[p] ??= {};
    if (fim.startsWith("-=")) delete o[fim.slice(2)]; else o[fim] = v;
  }
  return system;
}
function sincronizar(s) {
  for (let i = 0; i < 20; i++) {
    const u = { ...itens.sincronizacaoDeVagas(s, op), ...itens.sincronizacaoDasPecas(s, op), ...sincronizacaoDeModificadores(s, op) };
    if (!Object.keys(u).length) return s;
    aplicar(s, u);
  }
  throw new Error("a sincronização não para");
}
const equipar = (s, id, sim = true) => sincronizar(aplicar(s, atualizacaoDeEquipar(s, id, sim, op)));
const novo = (rep_itens, mais = {}) => ({ for_valor: 16, des_valor: 10, con_valor: 10, int_valor: 10, sab_valor: 10, car_valor: 10, rep_itens, ...mais });
const R = (tipo, base, mais = {}) => ({ ...forja.receitaVazia(tipo), base, ...mais });
const com = (receita, mais = {}) => equipar(novo({ x: forja.linhaForjada(receita) }, mais), "x");
const armas = (s) => Object.values(s.rep_arma ?? {});
const arma = (s) => { const [a] = armas(s), r = bonusDeArma(s, a); return [r.ataque, r.dano, a.xarma_dano, a.xarma_critico, a.xarma_multiplicador, r.extras.map(([, v]) => v).join("+")]; };
const armadura = (s) => [s.armadura_ca, s.armadura_max_des, s.armadura_penalidade, s.armadura_type];
const ficha = (s, campo) => new FichaRoll20(s).numero(campo);
const LONGA = "Espada Longa", MALHA = "Cota de Malha", PESADO = "Escudo Pesado";

/* Todo efeito do site tem um tipo (nada passa em silêncio) */
for (const m of FORJA.melhorias) assert.ok(forja.tipoDaMelhoria(m.id, m.para === "arma" ? "arma" : "armadura"), m.id);
for (const e of FORJA.encantos) { assert.equal(e.niveis.length, 5); e.niveis.forEach((_, i) => assert.ok(forja.tipoDoEncanto(e.id, i + 1), `${e.id} ${i + 1}`)); }
for (const p of FORJA.poderes) assert.ok(forja.tipoDoPoder(p.id), p.id);

/* E o tipo diz a verdade: "auto" e "situacao" mudam números, "lembrete" só muda o texto */
const ESCOLHAS = { criatura: "monstro", criatura2: "animal", elemento: "fogo", energia: "frio", escolaArcano: "Fogo", escolaFocal: "Fogo" };
const ctx = { mod: () => 3, bondoso: true, maligno: false };
const numeros = (r) => { const { nota, armas: a, ...p } = forja.pecaForjada(forja.lerReceita(r), ctx); if (p.poder) p.poder = { arcano: p.poder.arcano, focal: p.poder.focal, ataque: p.poder.ataque }; return JSON.stringify([p, p.itens.map((i) => (typeof i.valor === "function" ? i.valor({ escudo: 0 }) : i.valor)), { ...a?.golpe, nota: "" }]); };
const nota = (r) => forja.pecaForjada(forja.lerReceita(r), ctx).nota;
const confere = (tipo, antes, depois, nome) => {
  assert.equal(numeros(antes) !== numeros(depois), tipo !== "lembrete", `${nome}: ${tipo}`);
  if (tipo === "lembrete") assert.notEqual(nota(antes), nota(depois), `${nome}: sem lembrete`);
};
for (const e of FORJA.encantos) for (let i = 1; i <= 5; i++) {
  if (e.para === "poder" && i === 1) continue; // o uso diário é de itens-de-poder.mjs
  // Bônus sobrando: o direto não muda e só o encantamento aparece
  const r = (k) => R(e.para, e.para === "poder" ? "Orbe" : LONGA, { bonus: 10, encantos: { [e.id]: k }, escolhas: ESCOLHAS });
  confere(forja.tipoDoEncanto(e.id, i), r(i - 1), r(i), `${e.nome} ${i}`);
}
for (const p of FORJA.poderes) {
  const [t, base] = { escudo: ["escudo", PESADO], poder: ["poder", "Orbe"] }[p.para] ?? ["armadura", MALHA];
  const r = (poderes) => R(t, base, { bonus: 10, poderes, escolhas: ESCOLHAS });
  confere(forja.tipoDoPoder(p.id), r([]), r([p.id]), p.nome);
}
for (const m of FORJA.melhorias) {
  const tipo = m.para === "protecao" ? "armadura" : m.para, base = { arma: LONGA, armadura: MALHA, escudo: PESADO }[tipo];
  confere(forja.tipoDaMelhoria(m.id, tipo), R(tipo, base), R(tipo, base, { melhorias: [m.id] }), m.nome);
}
/* Todo alvo de Modificadores existe na ficha */
{
  const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[ /]/g, "_");
  for (const [tipo, base] of [["arma", LONGA], ["armadura", MALHA], ["escudo", PESADO]]) {
    const v = R(tipo, base, { bonus: 10, material: "materia-vermelha", escolhas: ESCOLHAS });
    const tudo = forja.lerReceita({ ...v, melhorias: FORJA.melhorias.map((m) => m.id), poderes: FORJA.poderes.map((p) => p.id), encantos: Object.fromEntries(FORJA.encantos.map((e) => [e.id, 5])) });
    for (const i of forja.pecaForjada(tudo, ctx).itens) assert.ok(FICHA.alvosDeModificador.includes(`${semAcento(i.alvo)}_outros`), i.alvo);
  }
}

/* Reserva: cada +1 vira direto ou slot; os dois vão até 5 */
igual(forja.reserva(R("arma", LONGA, { bonus: 5, encantos: { afiado: 2, elemental: 2 } })), { slots: 4, max: 5, direto: 1, sobra: 0 });
igual(forja.reserva(R("arma", LONGA, { bonus: 10, encantos: { afiado: 3 } })), { slots: 3, max: 5, direto: 5, sobra: 2 });
igual(forja.problemas(R("arma", LONGA, { bonus: 10, encantos: { afiado: 3, disparo: 3 } })), ["Os encantamentos passam da capacidade em 1 slot."]);
assert.equal(forja.problemas(R("arma", LONGA, { bonus: 0, encantos: { afiado: 1 } })).length, 1);
igual(forja.problemas(R("arma", LONGA, { bonus: 2, encantos: { elemental: 2 } })), ["Escolha: elemento."]);
igual(forja.problemas(R("arma", forja.CORPO, { bonus: 3, encantos: { primal: 2 } })), ["No corpo só entra Primal, no mesmo nível do bônus mágico."]);
/* Aprimoramentos: sem repetir; Obra-prima não acompanha Magistral */
igual(forja.lerReceita(R("arma", LONGA, { melhorias: ["brutal", "brutal", "selada"] })).melhorias, ["brutal"]);
igual(forja.alternarMelhoria(R("arma", LONGA, { melhorias: ["obra-prima", "brutal"] }), "magistral").melhorias, ["brutal", "magistral"]);
igual(forja.alternarMelhoria(R("armadura", MALHA, { melhorias: ["sob-medida"] }), "obra-prima").melhorias, ["obra-prima"]);
/* O que não cabe na peça sai */
igual(forja.lerReceita(R("arma", "Arco longo", { encantos: { primal: 2 }, material: "madeira-negra" })), forja.lerReceita(R("arma", "Arco longo")));
assert.equal(forja.lerReceita("isto não é json"), null);
assert.equal(forja.lerReceita(R("escudo", MALHA)), null);
assert.ok(forja.materiaisDaForja(R("arma", "Bordão")).some((m) => m.id === "madeira-negra"));
assert.ok(!forja.materiaisDaForja(R("armadura", MALHA)).some((m) => m.id === "prata"));

/* Arma na ficha: o exemplo da conversa (19 da base, menos mitral, Precisa e Afiado) */
const PRESA = R("arma", LONGA, { nome: "Presa do Dragão", material: "mitral", melhorias: ["precisa"], bonus: 5, encantos: { afiado: 2, elemental: 2 }, escolhas: { elemento: "fogo" } });
igual(arma(com(PRESA)), [1, 1, "1d8", 16, 2, "1d6"]);
igual(armas(com(PRESA)).map((a) => a.xarma_nome), ["Presa do Dragão"]);
/* Comum, obra-prima, magistral, e magistral com bônus mágico: vale o maior */
igual(arma(com(R("arma", LONGA))).slice(0, 2), [0, 0]);
igual(arma(com(R("arma", LONGA, { melhorias: ["obra-prima"] }))).slice(0, 2), [1, 0]);
igual(arma(com(R("arma", LONGA, { melhorias: ["magistral", "brutal"] }))).slice(0, 2), [2, 1]);
igual(arma(com(R("arma", LONGA, { melhorias: ["magistral"], bonus: 1 }))).slice(0, 2), [2, 1]);
igual(arma(com(R("arma", LONGA, { bonus: 4 }))).slice(0, 2), [4, 4]);
/* Encantamentos no bônus inteiro: fica +0 e vale a obra-prima */
igual(arma(com(R("arma", LONGA, { bonus: 5, encantos: { afiado: 5 } }))), [1, 0, "1d8", 17, 2, ""]);
igual(arma(com(R("arma", LONGA, { bonus: 5, encantos: { afiado: 5 }, melhorias: ["magistral"] }))).slice(0, 2), [2, 0]);
/* Maciça: +1 no multiplicador; adamante pelo tamanho; Primal soma Força (fora do crítico) */
igual(arma(com(R("arma", "Machado Grande", { melhorias: ["macica"], material: "adamante" }))), [0, 0, "1d12", 20, 4, "1d4"]);
igual(arma(com(R("arma", LONGA, { material: "adamante", tamanho: "enorme" })))[5], "3d4");
igual(arma(com(R("arma", LONGA, { bonus: 3, encantos: { primal: 3 } }))), [1, 4, "1d8", 19, 2, "3"]);
/* Acerto Crítico Aprimorado: +2; com Afiado não soma, vale o maior; com mitral e Precisa, soma */
{
  const talentos = { rep_talento: { a: { nome: "Acerto Crítico Aprimorado" }, b: { nome: "Especialização em Arma" } } };
  const margem = (encantos, base = LONGA, mais = {}) => { const s = com(R("arma", base, { bonus: 5, encantos, ...mais }), structuredClone(talentos)), [a] = armas(s); a.xarma_especializada = true; return a.xarma_critico - bonusDeArma(s, a).margem; };
  igual([margem({}), margem({ afiado: 2 }), margem({ afiado: 4 })], [17, 17, 17]);
  igual([margem({}, "Machado Grande"), margem({ afiado: 2 }, "Machado Grande"), margem({ afiado: 4 }, "Machado Grande"), margem({}, "Cimitarra")], [18, 18, 18, 16]);
  igual(margem({}, "Machado Grande", { material: "mitral", melhorias: ["precisa"] }), 16);
}
/* Anti-Criatura: caixa na linha da arma; Divino do neutro troca de energia */
{
  const s = com(R("arma", LONGA, { bonus: 5, encantos: { "anti-criatura": 2, divino: 2 }, escolhas: { criatura: "monstro" } })), [a] = armas(s);
  igual(arma(s).slice(0, 2), [1, 1]);
  igual(bonusDeArma(s, a).extras, [["Sagrado", "3d6"]]);
  a.xarma_sit1 = a.xarma_sit2 = true;
  igual([bonusDeArma(s, a).ataque, bonusDeArma(s, a).extras], [3, [["Energia Negativa", "3d6"], ["Anti-Criatura", "2d6"]]]);
  igual(bonusDeArma(com(R("arma", LONGA, { bonus: 2, encantos: { divino: 2 } }), { tendencia: "LM" }), { ...a, xarma_sit1: false, xarma_sit2: false, xarma_origem: "x" }).extras, [["Energia Negativa", "3d6"]]);
}
/* Defensora não soma com escudo; Dançarina na iniciativa */
{
  const r = R("arma", LONGA, { bonus: 5, encantos: { defensora: 1, dancarina: 2 } });
  igual([ficha(com(r), "ca_outros"), ficha(com(r), "iniciativa_outros")], [2, 4]);
  assert.equal(ficha(com(r, { escudo: "Escudo (pesado)", escudo_ca: 2, escudo_equip: true }), "ca_outros"), 0);
}
/* Punhos com Primal */
igual(arma(com(R("arma", forja.CORPO, { nome: "Punhos", bonus: 2, encantos: { primal: 2 } }))), [0, 4, "1", 20, 2, ""]);

/* Armaduras */
igual(armadura(com(R("armadura", MALHA))), [4, 3, -2, "Média"]);
igual(armadura(com(R("armadura", MALHA, { melhorias: ["sob-medida", "delicada", "reforcada"] }))), [5, 5, -2, "Média"]);
igual(armadura(com(R("armadura", MALHA, { material: "mitral", bonus: 1 }))), [5, 5, 0, "Leve"]);
igual(armadura(com(R("armadura", "Armadura Completa", { bonus: 7, poderes: ["leveza"] }))), [14, 5, 0, "Média"]);
{
  const rd = (r) => forjaDefesa(com(r)).filter((d) => d.grupo === "rd").map((d) => d.valor);
  function forjaDefesa(s) { return itens.defesasDosItens(s).flatMap((i) => i.efeitos); }
  igual([rd(R("armadura", MALHA)), rd(R("armadura", MALHA, { bonus: 4 })), rd(R("armadura", MALHA, { material: "adamante" }))], [[], [4], [2]]);
  igual(forjaDefesa(com(R("armadura", MALHA, { bonus: 4, poderes: ["resistencia-energia"], escolhas: { energia: "frio" } }))).find((d) => d.grupo === "re"), { grupo: "re", valor: 20, tipo: "frio" });
}
/* Armadura comum da Forja não gasta vaga; a mágica gasta, e editar a receita acerta a vaga */
{
  const s = com(R("armadura", MALHA, { nome: "Casco" }));
  assert.equal(s.item1 ?? "", "");
  Object.assign(s.rep_itens.x, forja.linhaForjada(R("armadura", MALHA, { nome: "Casco", bonus: 5, poderes: ["sombria"] }), s.rep_itens.x)); sincronizar(s);
  igual([s.item1, s.armadura_ca, ficha(s, "furtividade_outros")], ["Casco", 8, 10]);
  Object.assign(s.rep_itens.x, forja.linhaForjada(R("armadura", MALHA, { nome: "Casco" }), s.rep_itens.x)); sincronizar(s);
  igual([s.item1, s.armadura_ca, ficha(s, "furtividade_outros")], ["", 4, 0]);
}
/* Escudo: o direto vale na CA e, no golpe, em acerto e dano; espinhos sobem o dado, com uma e com duas mãos */
{
  const s = com(R("escudo", PESADO, { nome: "Muralha", melhorias: ["espinhos-escudo"], bonus: 3, encantos: { afiado: 1 } }));
  igual([s.escudo_ca, s.escudo], [4, "Muralha (pesado)"]);
  igual(arma(s), [2, 2, "1d8", 20, 2, ""]);
  igual(arma(com(R("escudo", PESADO, { bonus: 4, poderes: ["absorcao"], }))).slice(0, 2), [1, 0]);
  igual(arma(com(R("escudo", PESADO))).slice(0, 2), [0, 0]);
  const [a] = armas(s); assert.equal(a.xarma_nome, "Muralha (ataque)");
  a.xarma_forma = "duas"; sincronizar(s); assert.equal(armas(s)[0].xarma_dano, "1d10");
  equipar(s, "x", false); igual([s.escudo, armas(s).length], ["", 0]);
}
/* Preço: conta do site. 15 + 1000 (mitral) + 1500 (Precisa) + 300 (obra-prima) + 50000 */
{
  const base = ARMAS_BASE[LONGA].preco, p = forja.precoDaReceita(forja.lerReceita(PRESA));
  igual(p, { base, guardada: 0, material: 1000, melhorias: 1800, magia: 50000, total: base + 52800 });
  assert.equal(forja.precoDaReceita(R("arma", LONGA, { bonus: 2, encantos: { primal: 2 } })).magia, 8500);
  assert.equal(forja.precoDaReceita(R("escudo", PESADO, { bonus: 1 })).total, ARMADURAS_BASE[PESADO].preco + 1300);
  assert.equal(forja.emTo(1234567), "1.234.567 TO");
}
/* Editar guarda a descrição que o jogador escreveu */
{
  const antes = { ...forja.linhaForjada(PRESA), xitem_descricao: "Presente do rei" };
  assert.ok(!("xitem_descricao" in forja.linhaForjada({ ...PRESA, bonus: 6 }, antes)));
  assert.ok("xitem_descricao" in forja.linhaForjada({ ...PRESA, bonus: 6 }, forja.linhaForjada(PRESA)));
}
/* Nome igual ao de um item do compêndio: vale a receita */
igual(arma(com(R("arma", LONGA, { nome: "Espada Vorpal" }))), [0, 0, "1d8", 19, 2, ""]);
/* Toda base forja, equipa e sai sem deixar resto; a janela desenha todas */
for (const tipo of ["arma", "armadura", "escudo"]) for (const [, nomes] of forja.basesDaForja(tipo)) for (const base of nomes) {
  const r = R(tipo, base, { bonus: 5, encantos: base === forja.CORPO ? { primal: 5 } : {} });
  igual(forja.problemas(r), [], base);
  const s = com(r);
  assert.ok(itens.itensDoInventario(s).x.resumo, base);
  equipar(s, "x", false);
  igual([armas(s).length, s.armadura ?? "", s.escudo ?? "", s.item1 ?? "", Object.keys(s.rep_mods ?? {}).length], [0, "", "", "", 0], base);
  const html = htmlDaForja(r, { contexto: ctx });
  assert.ok(html.includes("data-forja-salvar") && !/undefined|NaN|\[object/.test(html), base);
}
igual(resultadoDaForja(forja.lerReceita(PRESA), ctx).numeros, [["Dano", "1d8"], ["Crítico", "16-20/x2"], ["Ataque", "+1"], ["Bônus no dano", "+1"]]);
console.log("forja.test.mjs: todos os testes passaram");
