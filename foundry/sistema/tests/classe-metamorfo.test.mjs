/** Metamorfo inteiro: níveis 1 a 20, 31 formas, tamanho, armas naturais e talentos (tabela aprovada pelo usuário em 31/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { atualizacaoDeEscolha, blocosDeEscolha, bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, talentoDoCatalogo, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { estadoDoDruida, formasAtivas, formasMarcadas, linhaDaForma, quantasFormas, semMagiaNaForma, sincronizacaoDasFormas, voltarAoNormal } from "../module/roll20/druida.mjs";
import { assumirFormas, nadaMudou, proibidosPelaMente, quadroDaForma } from "../module/roll20/metamorfo.mjs";
import { classesDaMesmaFamilia } from "../module/roll20/prestigio.mjs";
import { deslocamentos, efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { escreverEstado } from "../module/roll20/ladino.mjs";
import { bonusDaManobra } from "../module/roll20/monge.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel, ordem = 1) => ({ ordem, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" });
/** Metamorfo com FOR 16 (+3), SAB 18 (+4), DES e CON 14. fixas: Forma Fluida; aspecto: "Aumentar" ou "Diminuir". */
function montar(nivel, lista = [], { formas = "", esc = {}, on = false, fixas = "", aspecto = "", ...mais } = {}) {
  const s = { for_valor: 16, sab_valor: 18, con_valor: 14, des_valor: 14, car_valor: 10, pv: 10, deslocamento_valor: 9, divindade: "Natureza", rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Metamorfo", nivel) }, rep_arma: {}, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "metamorfo").talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`), ...(x === "Forma Fluida" ? { xtal_escolhas: fixas } : {}) }; });
  sincronizar(s);
  for (const t of Object.values(s.rep_talento)) if (t.xtal_concedido === "metamorfo:aspecto-natureza" && aspecto) t.xtal_escolhas = `${aspecto} uma categoria`;
  linhaDaForma(s)[1].xtal_escolhas = formas; linhaDaForma(s)[1].xtal_estado = escreverEstado(esc);
  if (on) linhaDaForma(s)[1].xtal_estado = escreverEstado(assumirFormas(s));
  return pronto(s);
}
const pronto = (s) => { aplicar(s, sincronizacaoDasFormas(s, op)); return sincronizar(sincronizar(s)); };
const num = (s, c) => new FichaRoll20(s).numero(c), usosMax = (s, chave = "metamorfo:forma-selvagem") => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === chave)?.[0]; return id ? f.numero("max_usos", f.linha("talento", id)) : null; };
const quadro = (s) => quadroDaForma(s, { sab: num(s, "sab_mod"), con: num(s, "con_mod"), meioNivel: num(s, "meio_nivel") });
const armas = (s) => Object.values(s.rep_arma).map((a) => `${a.xarma_nome} ${a.xarma_dano}`).sort(), arma = (s, nome) => Object.values(s.rep_arma).find((a) => a.xarma_nome === nome);
const bonus = (s, a) => { const f = new FichaRoll20(s); return bonusDeArma(s, a, (h) => f.numero(`${h}_mod`)); };
const diferenca = (a, b, campos) => Object.fromEntries(campos.map((c) => [c, num(b, c) - num(a, c)]).filter(([, v]) => v));
const defesas = (s) => efeitosDeDefesa(s, (h) => num(s, `${h}_mod`), cat).filter((e) => !e.quando), imune = (s, t) => defesas(s).some((e) => e.grupo === "imune" && e.tipo === t), rd = (s) => Math.max(0, ...defesas(s).filter((e) => e.grupo === "rd").map((e) => e.valor));
const anda = (s) => Object.fromEntries(deslocamentos(s, num(s, "deslocamento_total")).map((d) => [d.rotulo, d.total]));


const criar = (s, nome) => bonus(s, arma(s, nome));
// Formas, usos e botões do 1º ao 20º
for (const [nivel, formas, opcoes] of [[1, 1, 15], [2, 1, 15], [3, 2, 15], [6, 3, 15], [7, 4, 31], [11, 6, 31], [19, 10, 31], [20, 10, 31]]) {
  const s = montar(nivel); assert.equal(quantasFormas(s), formas, nivel); assert.equal(usosMax(s), 5); assert.equal(quadro(s).formas.length, opcoes, nivel);
}
for (let nivel = 1; nivel <= 20; nivel++) { const s = montar(nivel), b = blocosDeEscolha(s, linhaDaForma(s)[0], { classes: cat.classes, opcoes: cat.opcoes ?? {} })[0]; assert.equal(b.max, quantasFormas(s), `botões no nível ${nivel}`); assert.equal(b.opcoes.length, 31); }
{ const s = montar(20, ["Elementalista"]); assert.equal(quantasFormas(s), 15); assert.equal(quadro(s).livre, true); assert.equal(quadro(s).formas.length, 32); }
// Pré-requisito: sem a outra, não conta; em cadeia também
assert.deepEqual(formasMarcadas(montar(7, [], { formas: "Regeneração|Bote|Dilacerar" })), ["bote", "dilacerar"]);
assert.deepEqual(formasMarcadas(montar(9, [], { formas: "Titânico|Constrição|Voar" })), ["voar"]);
assert.deepEqual(formasMarcadas(montar(6, [], { formas: "Voar|Bote" })), ["bote"], "Voar é do 7º");
{ const s = montar(9, [], { formas: "Agarrar Instantâneo|Constrição|Titânico" }), u = atualizacaoDeEscolha(s, linhaDaForma(s)[0], "Agarrar Instantâneo", false, { classes: cat.classes, opcoes: cat.opcoes ?? {} }); assert.equal(Object.values(u)[0], "", "desmarcar leva as que dependem"); }
{ const q = quadro(montar(1)); assert.equal(q.formas.find((f) => f.nome === "Regeneração").trava, "Armadura Natural"); assert.equal(q.formas.find((f) => f.nome === "Bote").trava, ""); assert.ok(!q.habilidades.some((h) => /Empatia/.test(h.nome))); }

// Números das formas
{ const f = "Armadura Natural|Guerreiro|Pernas Poderosas|Bote|Lebre|Instintos Apurados", antes = montar(11, [], { formas: f }), s = montar(11, [], { formas: f, on: true });
  assert.deepEqual(diferenca(antes, s, ["ca", "ataque_cac", "dano_cac_outros", "deslocamento_total", "atletismo", "acrobacia", "percepcao"]), { ca: 4, ataque_cac: 4, dano_cac_outros: 4, deslocamento_total: 6, atletismo: 10, acrobacia: 10, percepcao: 4 });
  assert.deepEqual(diferenca(montar(11), antes, ["ca", "atletismo", "percepcao"]), {}, "fora da forma, nada"); }
{ const s = montar(2, [], { formas: "Armadura Natural", on: true }); assert.equal(num(s, "ca") - num(montar(2), "ca"), 2, "nível, o menor"); }
{ const d = Object.values(anda(montar(11, [], { formas: "Voar|Mobilidade Ambiental", on: true }))); assert.ok(d.includes("12m"), "voo"); assert.ok(d.filter((x) => x === "18m").length >= 2, "natação e escalada"); }
// Mente Selvagem: Força na Intimidação, melhor ou pior; avisa do que não usa
{ const s = montar(4), f = montar(4, [], { for_valor: 8, car_valor: 18 }); assert.equal(num(s, "intimidacao") - num(montar(4, [], { for_valor: 10 }), "intimidacao"), 3); assert.equal(num(f, "intimidacao") - num(montar(4, [], { for_valor: 10, car_valor: 18 }), "intimidacao"), -1);
  assert.deepEqual(proibidosPelaMente(s), []); assert.deepEqual(proibidosPelaMente(montar(4, [], { armadura: "Couro", armadura_equipado: true, rep_arma: { e: { xarma_nome: "Espada Longa" }, d: { xarma_nome: "Ataque Desarmado", xarma_origem: "desarmado" } }, rep_magias1: { a: { xmagias_nome: "Luz" } } })), ["Espada Longa", "Couro", "magias"]);
  assert.equal(semMagiaNaForma(montar(4, [], { formas: "Bote", on: true })), false, "só avisa"); }

// Armas naturais, crítico, venenos e lembretes
{ const f = "Garras e Presas|Presas Perfurantes|Tirar Bocados|Bico|Ferrão|Veneno|Planta", s = montar(13, ["Peso Pesado", "Predador Primal"], { formas: f, on: true });
  assert.deepEqual(armas(s), ["Bico 1d8", "Ferrão 1d8", "Garras 1d8", "Mordida 1d10", "Pancada 1d10"]); assert.deepEqual([arma(s, "Bico").xarma_critico, arma(s, "Bico").xarma_multiplicador, arma(s, "Garras").xarma_critico], [19, 3, 20]);
  const b = criar(s, "Garras"); assert.deepEqual([b.margem, b.mult], [1, 1]); assert.match(b.texto, /Presas Perfurantes=.*2d2 de dano em Força/); assert.match(b.texto, /Veneno=.*2d2 de dano em Constituição/); assert.match(b.texto, /Peso Pesado/); assert.match(b.texto, /arma mágica maior/); assert.doesNotMatch(b.texto, /Ferrão=/); assert.match(criar(s, "Ferrão").texto, /até −8/); assert.ok(imune(s, "paralisia")); }
for (const [nivel, t, aura] of [[3, [], ""], [4, [], "menor"], [10, [], "média"], [8, ["Predador Primal"], "média"], [10, ["Predador Primal"], "maior"]]) { const s = montar(nivel, t, { formas: "Garras e Presas", on: true }), x = criar(s, "Garras").texto; if (aura) assert.match(x, new RegExp(`mágica ${aura}`)); else assert.doesNotMatch(x, /Fúria/); }
// Agarrar Instantâneo sem o +4 do Druida
{ const s = montar(11, [], { formas: "Agarrar Instantâneo|Garras e Presas", on: true }); assert.ok(!bonusDaManobra(s, "Agarrar").some(([n]) => /Instantâneo/.test(n))); assert.match(criar(s, "Garras").texto, /primeiro acerto da rodada, pode começar a agarrar como ação livre\}/); }
// Tigre soma com Tirar Bocados; Lobo soma +3 e 3; Investida Aérea soma com Guerreiro
{ const s = montar(13, ["Selvageria do Tigre", "Selvageria do Lobo"], { formas: "Garras e Presas|Tirar Bocados|Guerreiro|Voar|Investida Aérea", on: true }), e = estadoDoDruida(s); assert.equal(e.lo, 2); const a = criar(s, "Garras");
  linhaDaForma(s)[1].xtal_estado = escreverEstado({ ...e, ti: true, av: true, lo: 0 }); const c = criar(s, "Garras"); assert.deepEqual([a.ataque, a.dano, a.margem], [3, 3, 1]); assert.deepEqual([c.ataque, c.dano, c.margem, c.mult], [2, 4, 2, 2]); }

// Aspecto da Natureza: só o lado bom; a forma soma a partir dele com as penalidades dela
{ const base = montar(14), campos = ["ca", "ataque_cac", "furtividade"], manobra = (s) => bonusDaManobra(s, "Derrubar").find(([n]) => /Tamanho/.test(n))?.[1] ?? 0, garras = (o) => arma(montar(14, [], { formas: "Garras e Presas|Mudança de Tamanho", on: true, ...o }), "Garras").xarma_dano;
  const maior = montar(14, [], { aspecto: "Aumentar" }), menor = montar(14, [], { aspecto: "Diminuir" });
  assert.deepEqual(diferenca(base, maior, campos), {}); assert.equal(manobra(maior), 4); assert.deepEqual(diferenca(base, menor, campos), { ca: 1, ataque_cac: 1, furtividade: 4 }); assert.equal(manobra(menor), 0);
  assert.equal(garras({ aspecto: "Aumentar", esc: { tam: "1" } }), "1d12"); assert.equal(garras({ aspecto: "Diminuir", esc: { tam: "1" } }), "1d10"); assert.equal(garras({ aspecto: "Diminuir", esc: { tam: "-1" } }), "1d6");
  const junto = montar(14, [], { aspecto: "Aumentar", formas: "Mudança de Tamanho", esc: { tam: "1" }, on: true }); assert.deepEqual(diferenca(base, junto, campos), { ca: -1, ataque_cac: -1, furtividade: -4 }); assert.equal(manobra(junto), 8); assert.match(quadro(junto).metamorfo.tamanho, /Tamanho Grande, Enorme na forma/); }

// Forma Fluida: RD sempre, tamanho que liga e desliga, duas permanentes fora do limite e sem forma
{ const f = { fixas: "Armadura Natural|Astúcia", formas: "Regeneração|Garras e Presas", esc: { past: "DES" } }, base = montar(20), s = montar(20, ["Forma Fluida"], f);
  assert.equal(rd(s), 10); assert.deepEqual(formasAtivas(s), ["armadura-natural", "astucia"]); assert.deepEqual(diferenca(base, s, ["ca", "des"]), { ca: 7, des: 6 }); assert.equal(estadoDoDruida(s).on, undefined);
  assert.ok(!quadro(s).formas.some((x) => x.nome === "Astúcia"), "já está ativa"); assert.deepEqual(formasMarcadas(s), ["regeneracao", "garras-e-presas"], "a permanente vale de pré-requisito"); assert.match(quadro(s).metamorfo.permanentes, /Armadura Natural e Astúcia/);
  const grande = montar(20, ["Forma Fluida"], { ...f, esc: { past: "DES", ff: 1 }, on: true }); assert.equal(arma(grande, "Garras").xarma_dano, "2d8"); assert.deepEqual(diferenca(s, grande, ["ca", "furtividade"]), {}); 
  linhaDaForma(grande)[1].xtal_estado = escreverEstado(voltarAoNormal(grande)); pronto(grande); assert.deepEqual(formasAtivas(grande), ["armadura-natural", "astucia"]); assert.deepEqual(armas(grande), []); }

// Instintos Afiados: Perfeição dos Animais e o +5 dividido
{ const f = { formas: "Garras e Presas|Bico", on: true }, puro = montar(20, ["Instintos Afiados"], f), base = montar(20, [], f);
  assert.deepEqual(diferenca(base, puro, ["for", "des", "con", "int", "sab", "car"]), { for: 4, des: 4, con: 4, int: 4, sab: 4, car: 4 }); assert.equal(usosMax(puro), 5, "não dá usos a mais"); const g = criar(puro, "Garras"); assert.deepEqual([g.ataque, g.dano, g.margem], [5, 5, 0]);
  const s = montar(20, ["Instintos Afiados"], { ...f, esc: { ia: { afiado: 2, elemental: 2 }, ie: { elemento: "fogo" } } }); for (const n of ["Garras", "Mordida", "Bico"]) { const x = criar(s, n); assert.deepEqual([x.ataque, x.dano, x.margem], [1, 1, 1], n); assert.deepEqual(x.extras, [["Fogo", "1d6"]]); }
  const cheio = montar(20, ["Instintos Afiados"], { ...f, esc: { ia: { defensora: 5 } } }); assert.deepEqual([criar(cheio, "Garras").ataque, criar(cheio, "Garras").dano], [0, 0]); assert.equal(num(cheio, "ca") - num(puro, "ca"), 4);
  assert.match(quadro(montar(20, ["Instintos Afiados"], { esc: { ia: { afiado: 4, primal: 2 } } })).instintos.problema, /capacidade em 1/); assert.equal(nadaMudou(s), true); linhaDaForma(s)[1].xtal_estado = escreverEstado({ ...estadoDoDruida(s), ia: { afiado: 1 } }); assert.equal(nadaMudou(s), false, "trocar encanto é trocar de forma"); }

// Forma Elemental: CD com Sabedoria; Terra, RD do dobro do nível
// Forma Bestial é permanente: soma com a Astúcia e a Resiliência, e conta como atributo próprio
{ const com = (res, bestial) => { const s = montar(16, [], { formas: "Resiliência", esc: { res }, on: true }); for (const t of Object.values(s.rep_talento)) if (t.xtal_concedido === "metamorfo:forma-bestial") t.xtal_escolhas = bestial; return pronto(s); }, f = (s) => new FichaRoll20(s);
  const soma = com("FOR", "Força"), outra = com("FOR", "Destreza"); assert.equal(f(soma).numero("for") - f(outra).numero("for"), 4); assert.equal(f(soma).modPermanente("for") - f(outra).modPermanente("for"), 2);
  const con = com("CON", "Força"); assert.equal(f(con).numero("con") - f(soma).numero("con"), f(soma).numero("for") - f(con).numero("for")); assert.equal(f(con).modPermanente("con"), f(soma).modPermanente("con")); }
{ const el = (e) => montar(20, ["Elementalista"], { formas: "Forma Elemental", esc: { el: e }, on: true }), cd = 10 + 10 + 4; assert.match(quadro(el("ar")).elemento.notas.join(), new RegExp(`Reflexos CD ${cd} reduz`)); assert.match(quadro(el("agua")).elemento.notas.join(), new RegExp(`Reflexos CD ${cd}, ou`)); assert.equal(rd(el("terra")), 40); assert.match(criar(el("terra"), "Pancada").texto, /Fortitude CD \[\[10 \+ @\{meio_nivel\} \+ @\{sab_mod\}\]\]/); }

// Classes da mesma família
{ const s = { rep_class: { a: classe("Druida", 3), b: classe("Metamorfo", 2, 2), c: classe("Guerreiro", 1, 3) } }; assert.deepEqual(classesDaMesmaFamilia(s, cat), [{ familia: "Druida", classes: "Druida e Metamorfo" }]); delete s.rep_class.a; assert.deepEqual(classesDaMesmaFamilia(s, cat), []); }
// Talento com o mesmo nome em várias classes: vale o da classe do personagem
for (const [nome, classeDele, id] of [["Resiliência Feral", "Metamorfo", "metamorfo"], ["Elementalista", "Druida", "druida"], ["Estudos Arcanos", "Numeromante", "numeromante"], ["Expansão de Grimório", "Numeromante", "numeromante"], ["Regeneração Frenética", "Senhor das Feras", "senhor-das-feras"]])
  assert.equal(talentoDoCatalogo(cat, nome, { rep_class: { a: classe(classeDele, 20) } }).classe, id, nome);
// Nenhum texto quebrado, com todas as formas
for (const nivel of [1, 7, 11, 20]) { const s = montar(nivel, nivel === 20 ? ["Elementalista"] : [], { formas: "", on: false }); for (const f of quadro(s).formas) { const x = montar(nivel, nivel === 20 ? ["Elementalista"] : [], { formas: [f.trava, f.nome].filter(Boolean).join("|"), esc: { ast: "DES", res: "FOR", tam: "1", el: "ar" }, on: true }); for (const r of quadro(x).resumo) { assert.ok(r.texto, r.nome); assert.doesNotMatch(r.texto, /undefined|NaN/); } } }
console.log("classe-metamorfo ok");
