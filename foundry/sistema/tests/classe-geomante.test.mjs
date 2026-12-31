/** Geomante inteiro: Servo Elemental, ambiente, formas, talentos, 10ª Esfera e Benção da Natureza (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import * as G from "../module/roll20/geomante.mjs";
import { abaDosCompanheiros, fichaDoCompanheiro, linhasDosCompanheiros, mudarCompanheiro } from "../module/roll20/companheiro.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { itensDeMagia, magiasConhecidas, modsPermanentes } from "../module/roll20/conjuracao.mjs";
import { encaixar } from "../module/roll20/magias-ativas.mjs";
import { resumoDaMagia } from "../module/roll20/bonus-de-magias.mjs";
import { ajustesDaMagia, contaDoLancamento, macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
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
/** Geomante com INT 18 (+4). */
function montar(nivel, lista = [], { est = null, ...mais } = {}) {
  const s = { int_valor: 18, con_valor: 14, pv: 10, pv_temp: 0, rep_pms: { p: { xpm_classe: "geomante-naturalista", xpm_tradicao: "Arcana", xpm_atual: 0 } }, rep_mods: {}, rep_talento: {}, rep_arma: {}, rep_class: { a: { ordem: 1, xclass_nome: "Geomante (Naturalista)", xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" } }, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "geomante-naturalista").talentos.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s); if (est) G.linhaDoServo(s)[1].xtal_estado = escreverEstado(est);
  return sincronizar(sincronizar(s));
}
const usosMax = (s, nome) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === nome)[0]; return f.numero("max_usos", f.linha("talento", id)); };
const BOLA = { xmagias_nome: "Bola de Fogo", xmagias_procedencia: "Arcana", xmagias_descritor: "Fogo", xmagias_dano: "6d6", xmagias_detalhes: "Alcance: 90 metros · Alvo/Área: Explosão com 6 metros de raio · Duração: Instantânea", xmagias_resistencia: "Reflexos" };
const ajustes = (s, mais = {}, nivel = 3) => ajustesDaMagia(s, { ...BOLA, ...mais }, { catalogo: cat, reserva: "p", nivel, numero: (c) => num(s, c) });
const conta = (s, marcados, base = 3, mais = {}) => contaDoLancamento(base, ajustes(s, mais), { marcados }), dano = (c, d = "6d6") => macroAjustada("{{Dano: [[@{xmagias_dano}]]}}", c, { dano: d }).split("{{Ajustes")[0];

const servo = (s, dono = { int: 4, cd: 24 }) => fichaDoCompanheiro(s, G.linhaDoServo(s)[0], dono), tela = (s) => abaDosCompanheiros(s, { int: 4, cd: 24 }, { catalogo: cat }).lista[0];
const ativa = (base, mais = {}) => ({ id: base, base, nome: base, rodadas: 5, ...mais }), com = (...l) => ({ magias_ativas: JSON.stringify(l) });

// Tabela do Servo: ataque, dano, CA, dado, deslocamento, voo e ataques por turno (a mesma conta mostrada ao usuário)
for (const [n, atq, dano, ca, dado, terra, voo, ataques] of [[1, 3, 3, 13, "1d4", 9, 0, 2], [5, 10, 7, 15, "1d6", 9, 0, 2], [10, 17, 14, 20, "1d8", 12, 0, 3], [15, 23, 16, 30, "2d6", 12, 0, 3], [20, 30, 19, 33, "3d6", 15, 18, 4]]) {
  const c = servo(montar(n)); assert.deepEqual([c.ataque.total, c.dano.total, c.ca.total, c.dado, c.deslocamento, c.voo, c.ataquesPorTurno], [atq, dano, ca, dado, terra, voo, ataques], `nível ${n}`); assert.equal(c.critico, "20/x2"); assert.equal(c.resistencias[0].total, Math.floor(n / 2), "CON nula"); }
{ const s = montar(1), t = tela(s); assert.equal(abaDosCompanheiros(s, {}, {}).rotulo, "Servo"); assert.equal(linhasDosCompanheiros(s).length, 1); assert.equal(servo(s).vagasDePericia, 4); assert.ok(t.pericias.some((p) => p.nome === "Diplomacia") && !t.pericias.some((p) => /Conhecimento|Ofício|Ladinagem/.test(p.nome))); assert.match(t.imunidades, /atordoamento.*sono/); assert.equal(t.servo.menus.length, 2, "Molde só no 5º"); assert.equal(t.servo.botoes.length, 0);
  assert.equal(servo(montar(4, [], { est: { atr: ["for", "for"] } })).valores.for, 17, "nunca duas vezes seguidas"); assert.equal(mudarCompanheiro(s, "amb", "tundra", G.linhaDoServo(s)[0]).amb, "tundra"); }

// Dado por tamanho, como o usuário explicou
assert.deepEqual([1, 2, 3, 4].map((p) => G.dadoPorTamanho("2d6", p)), ["2d8", "2d10", "2d12", "3d8"]); assert.deepEqual([G.dadoPorTamanho("1d6", 4), G.dadoPorTamanho("1d4", -1), G.dadoPorTamanho("1d4", 1), G.dadoPorTamanho("3d6", 1), G.dadoPorTamanho("3d6", -1), G.dadoPorTamanho("1d12", 1)], ["2d8", "1", "1d6", "3d8", "3d4", "2d8"]);
{ const [m, g, p] = [{}, { tam: "+" }, { tam: "-" }].map((est) => servo(montar(13, [], { est }))); assert.deepEqual([m, g, p].map((c) => [c.dado, c.tamanho]), [["2d6", "Médio"], ["2d8", "Grande"], ["2d4", "Pequeno"]]); assert.deepEqual([g.ca.total - m.ca.total, p.ataque.total - m.ataque.total], [-1, 1]); }

// 1001 Formas, Forças da Natureza, Duro como Pedra, Partir Montanhas
{ const T = ["Forças da Natureza", "Duro como Pedra", "Partir Montanhas", "Ao Alcance da Mão"], f = (forma, mais = {}) => montar(12, T, { est: { forma }, ...mais }), nu = servo(montar(12, T)), lut = servo(f("lutador")), dur = servo(f("durao")), ati = servo(f("atirador"));
  assert.deepEqual([lut.ataque.total - nu.ataque.total, lut.dano.total - nu.dano.total, nu.critico], [2, 2, "19-20/x3"]); assert.deepEqual([dur.rd, dur.resistencias[2].total - nu.resistencias[2].total], [5, 2]); assert.deepEqual([ati.tiro.alcance, ati.tiro.ataque.total, ati.tiro.dano.total, nu.tiro], [9, 6 + 9 + 5, 6 + 4, null]);
  const tres = servo(f("durao", com(...["a", "b", "c", "d"].map((x) => ativa(x, { servo: true, pessoal: true })), ativa("e", { servo: true })))); assert.deepEqual([tres.rd, tres.camadas, tres.resistencias[0].total - nu.resistencias[0].total], [14, 3, 8]); assert.equal(servo(f("durao", com(ativa("a", { pessoal: true, mim: true })))).rd, 5, "só as lançadas nele");
  const TOQUE = { xmagias_detalhes: "Alcance: Toque · Alvo/Área: 1 criatura · Duração: Instantânea", xmagias_descritor: "Frio" }, c = conta(f("lutador"), { "pelo-servo": 1 }, 3, TOQUE); assert.deepEqual([c.cd, c.semAtaque], [3, true]); assert.equal(conta(f("lutador"), {}, 3, TOQUE).cd, 0); assert.equal(conta(f("durao"), { "pelo-servo": 1 }, 3, TOQUE).cd, 0); assert.equal(ajustes(f("lutador")).opcoes.some((o) => o.id === "pelo-servo"), false, "só toque");
  const M = "&{template:default} {{name=x}}{{Ataque de toque: [[1d20+@{toque_cac}]]}}{{Dano: [[@{xmagias_dano}]]}}", texto = macroAjustada(M, c, { dano: "6d6", critico: true }); assert.doesNotMatch(texto, /toque|\$\[\[3/); assert.match(texto, /Dano: \[\[6d6 \+/); assert.match(macroAjustada(M, conta(f("lutador"), {}, 3, TOQUE), { dano: "6d6", critico: true }), /crítico 20/); }

// Ambiente, Camaleão Natural (os dois), Per Aspera Ad Astra
{ const s = montar(10, [], { est: { amb: "tundra" } }), re = (x) => JSON.stringify(efeitosDeDefesa(x, () => 0, { classes: cat.classes, talentos: cat.talentos, opcoes: cat.opcoes })); assert.deepEqual(servo(s).re, [{ tipo: "frio", valor: 15 }]); assert.match(re(s), /"valor":15,"tipo":"frio"/); assert.match(re(montar(10)), /"tipo":"região"/); assert.deepEqual(servo(montar(9, [], { est: { amb: "tundra" } })).re, []);
  assert.deepEqual(servo(montar(10, [], { est: { amb: "floresta" } })).re, [{ tipo: "corte", valor: 15 }]); const p = montar(20, ["Per Aspera Ad Astra", "Maximizar Magia", "Acelerar Magia"], { est: { amb: "tundra", rev: true } }); assert.equal(G.descritorDe(p), "fogo"); assert.equal(G.descritorDe(montar(20, [], { est: { amb: "tundra", rev: true } })), "frio");
  const frio = ajustes(p, { xmagias_descritor: "Frio" }), fogo = ajustes(p), nada = ajustes(p, { xmagias_descritor: "Ácido" }), ids = (a) => a.metamagicos.map((x) => x.id); assert.ok(contaDoLancamento(3, frio, { marcados: {} }).maximizar); assert.ok(!ids(frio).includes("maximizar-magia") && ids(frio).includes("acelerar-magia")); assert.ok(!ids(fogo).includes("acelerar-magia") && !contaDoLancamento(3, fogo, { marcados: {} }).maximizar); assert.equal(nada.autos.some((a) => /aspera|astra/.test(a.id)), false); }

// Forma Pura: elemento à escolha, 1001 Formas continua, RD que não soma com a do Durão, CD de magia
{ assert.deepEqual(G.elementosPossiveis(montar(20)), ["agua", "ar", "fogo", "terra"], "o jogador escolhe, em qualquer ambiente"); assert.equal(G.elementosPossiveis(montar(20, ["Forma Pura Ascendida"])).length, 6); assert.deepEqual([14, 15].map((n) => tela(montar(n)).servo.puras.length), [0, 4]);
  const pura = (el, mais = {}) => servo(montar(16, [], { est: { el, pr: 10, amb: "montanha", ...mais } })); assert.deepEqual([pura("terra").rd, pura("terra", { forma: "durao" }).rd, pura("terra").deslocamento], [32, 32, 18]); assert.equal(pura("fogo", { forma: "lutador" }).ataque.total - pura("fogo").ataque.total, 2, "1001 Formas continua"); assert.equal(pura("terra", { tam: "+" }).tamanho, "Grande", "o Molde continua"); assert.deepEqual([pura("ar").voo, pura("agua").nado, pura("luz").voo], [30, 27, 18]); assert.match(pura("agua").imunidades, /fogo\. Vulnerável a frio/); assert.match(pura("ar").pura.notas.join(), /Reflexos CD 24/); }

// Itens: tudo menos a arma; magias no Servo; maior de cada fonte
{ const item = (xitem_nome, mais = {}) => ({ xitem_nome, xitem_tipo: "itemMagico", xitem_equipado: true, xitem_qtd: 1, ...mais }), nu = servo(montar(5)), mais = (i) => servo(montar(5, [], i));
  const cinto = mais({ rep_itens: { a: item("Itens de Atributo (+2/+4/+6)", { xitem_valor: "4", xitem_atributo: "FOR", xitem_vaga: "item1" }) } }); assert.equal(cinto.valores.for - nu.valores.for, 4, "o exemplo do texto");
  const arm = mais({ armadura_equipado: true, armadura_ca: 5, armadura_type: "Média", escudo_equip: true, escudo_ca: 2 }); assert.equal(arm.ca.total - nu.ca.total, 7); const bordao = mais({ rep_itens: { a: item("Bordão do Geomante") } }); assert.deepEqual([bordao.ataque.total - nu.ataque.total, bordao.dano.total - nu.dano.total, bordao.ca.total - nu.ca.total, bordao.resistencias[1].total - nu.resistencias[1].total, bordao.rd], [1, 1, 1, 1, 0]);
  assert.equal(mais({ rep_itens: { a: item("Bordão da Defesa") } }).ca.total, nu.ca.total, "a arma não");
  const s = montar(5, [], com(ativa("Escudo Arcano", { servo: true, mim: false }), ativa("Roupa Encantada", { servo: true, mim: false }))); assert.equal(servo(s).ca.total - nu.ca.total, 4, "entre magias, a maior"); assert.equal(num(s, "CA"), num(montar(5), "CA"), "não vale para você"); assert.match(resumoDaMagia(JSON.parse(s.magias_ativas)[0], s).texto, /^no Servo Elemental: \+4 CA/); assert.ok(resumoDaMagia(JSON.parse(s.magias_ativas)[0], s).fixa); }

// Dualidade: a magia no Servo usa a vaga dele sozinha
{ const s = montar(12, ["Dualidade dos Elementos"]), nova = { linha: "n", nome: "X", conc: true }, minha = { id: "a", linha: "z", nome: "Y", conc: true, vaga: "" }; assert.equal(encaixar(s, [minha], { ...nova, servo: true }).vaga, "dualidade"); assert.ok(encaixar(s, [minha], nova).cheia); assert.deepEqual(encaixar(s, [{ id: "p", linha: "n", nome: "X", pessoal: true, servo: true }], { linha: "n", nome: "X", pessoal: true }).sai, [], "em você e no Servo ao mesmo tempo"); }

// 10ª Esfera: Gêmeo e Forma Monstruosa
{ const T = cat.classes.find((c) => c.id === "geomante-naturalista").habilidades.find((h) => h.id === "10-esfera").descricao; for (const [q, d] of Object.entries(G.ESFERAS_DO_GEOMANTE)) { const l = G.linhaDaEsferaDoGeomante(q, T); assert.deepEqual([l.xmagias_nome, l.xmagias_pm, l.xmagias_descritor], [d.nome, 10, "Transmutação"]); assert.ok(l.xmagias_descricao.length > 60, q); }
  const est = { forma: "durao", amb: "tundra" }, nu = montar(20, [], { est }), g = montar(20, [], { est, ...com(ativa("Elemental Gêmeo", { mim: true, pessoal: true })) }); assert.equal(num(g, "for_mod") - num(nu, "for_mod"), 2); assert.equal(num(g, "CA") - num(nu, "CA"), 8 + 2);
  const junto = montar(20, [], { est, ...com(ativa("Elemental Gêmeo", { mim: true }), ativa("Escudo Arcano", { mim: true })) }); assert.equal(num(junto, "CA"), num(g, "CA"), "as duas são magia: vale a maior"); let u = G.sincronizacaoDoGemeo(g, op); const arma = Object.values(u)[0]; assert.deepEqual([arma.xarma_dano, arma.xarma_critico], ["3d6", 20]); assert.deepEqual(G.somasDoGemeo(g, arma, () => 4), [["", 0, 4, "Natureza da Magia"]]); assert.deepEqual(G.sincronizacaoDoGemeo(nu, op), {}); assert.deepEqual(Object.keys(G.sincronizacaoDoGemeo({ ...nu, rep_arma: { z: arma } }, op)), ["system.rep_arma.-=z"]);
  const f = montar(20, [], com(ativa("Forma Monstruosa", { servo: true, mim: false, escolha: "fogo" }))), c = servo(f), b = servo(montar(20)); assert.deepEqual([c.valores.for - b.valores.for, c.valores.des - b.valores.des, c.ca.total - b.ca.total, c.voo, c.int], [8, 6, 4 + 3, 30, 3]); assert.match(c.imunidades, /fogo/); assert.ok(tela(f).servo.botoes.some((x) => x.nome === "Sopro")); }

// Benção da Natureza: 5 a mais, divinas e pessoais até o 6º ciclo, contam como Arcanas
{ const lugar = (n) => { const s = montar(n); return magiasConhecidas(s, cat, modsPermanentes(s, new FichaRoll20(s))).classes[0].grupos.find((g) => /Benção/.test(g.rotulo)); }, m = (name, mais) => ({ _id: name, name, system: { ciclo: 3, procedencia: "Divina", alcance: "Pessoal", descritor: "Luz", descricao: "", ...mais } }); assert.equal(lugar(14), undefined); const l = lugar(15); assert.deepEqual([l.quantas, l.max, l.viram], [5, 6, "Arcana"]);
  assert.deepEqual(itensDeMagia(l, [m("Sim"), m("Longe", { alcance: "9 metros" }), m("Alta", { ciclo: 7 }), m("Outra", { procedencia: "Arcana" })], montar(15), cat).map((x) => x.nome), ["Sim"]); }

// Rodadas, fim do combate, descanso, usos e lembretes
{ const T = ["Domínio dos Elementos", "Generosidade Divina", "Cuidado da Natureza"], s = (est) => montar(20, T, { est }), x = { sur: 1, el: "ar", pr: 1, dr: 1, amb: "aquatico", ant: "tundra", sop: true }; assert.deepEqual(G.rodadaDoGeomante(s(x)), { estado: { amb: "tundra", sop: true }, terminou: ["Forma Pura", "Domínio dos Elementos"] }); assert.deepEqual(G.rodadaDoGeomante(s({ el: "ar", pr: 5 })).estado, { el: "ar", pr: 4 }); assert.deepEqual(G.depoisDoDescansoGeomante(s(x)), { amb: "tundra" });
  assert.equal(G.contaDoGeomante(s({ amb: "tundra" })), false); assert.equal(servo(s({ sur: 1 })).ataquesPorTurno, 5); assert.equal(servo(s({ sur: 1 })).deslocamento, 24); assert.deepEqual([4, 8, 12, 16].map((n) => G.curaDivina(montar(n, ["Generosidade Divina"]))), [3, 6, 9, 12]); assert.match(tela(s({})).servo.notas.join(), /a até 3m, você tem Cura Acelerada 12/); assert.equal(usosMax(s({}), "Cuidado da Natureza"), 1); assert.equal(usosMax(s({}), G.ESFERA), 1); assert.equal(G.generosidade(3), 15);
  const d = s({ sop: true, amb: "tundra" }); assert.equal(descansoLongo(d, new FichaRoll20(d)).update[`system.rep_talento.${G.linhaDoServo(d)[0]}.xtal_estado`], '{"amb":"tundra"}'); }
console.log("classe-geomante: ok");
