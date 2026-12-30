/** Necromante inteiro: níveis 1 a 20, foice, lacaio, Lich, talentos e descanso (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { bonusDaFoice, cdSemItem, chatDaPeste, ESFERA, ESFERAS, estadoDoNecromante, fimDoCombateNecromante, limiteDaHorda, linhaDaEsfera, linhaDoItem, magiasDaHorda, novoDiaDoNecromante, PURGATORIO, quadroDoNecromante, rodadaDoNecromante,
  sincronizacaoDaFoice, TUMULOS, VAGA_DA_HORDA, valorDosOssos } from "../module/roll20/necromante.mjs";
import { ajustesDaMagia } from "../module/roll20/ajustes-de-magia.mjs";
import { abaDosCompanheiros, fichaDoCompanheiro, linhaDoLacaio, linhasDosCompanheiros, mudarCompanheiro } from "../module/roll20/companheiro.mjs";
import { deslocamentos, efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { proficienciasDoTalento, sabeUsarArmadura } from "../module/roll20/armadura.mjs";
import { escreverEstado } from "../module/roll20/ladino.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { ESCOLHAS_DE_CLASSE } from "../module/roll20/escolhas.mjs";
import { descansoLongo, descansoRapido } from "../module/roll20/descanso.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe")), daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const modsDe = (s) => { const f = new FichaRoll20(s); return { con: 0, car: 0, sab: f.numero("sab_mod"), int: f.numero("int_mod") }; };
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: modsDe(s) })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); };
const classe = (nome, nivel, ordem = 1) => ({ ordem, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: "0.5", xclasse_pv: "2" });
/** Necromante com INT 18 (+4), CON 14. caminho: Guerreiro ou Comandante; est: estado do Item de Poder. */
function montar(nivel, lista = [], { caminho = "Guerreiro", est = null, ...mais } = {}) {
  const s = { int_valor: 18, con_valor: 14, des_valor: 14, pv: 10, pv_temp: 0, deslocamento_valor: 9, rep_mods: {}, rep_talento: {}, rep_class: { a: classe("Necromante", nivel) }, rep_arma: {}, ...mais };
  lista.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "necromante").talentos.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s);
  for (const t of Object.values(s.rep_talento)) if (t.xtal_concedido === TUMULOS) t.xtal_escolhas = caminho;
  if (est) linhaDoItem(s)[1].xtal_estado = escreverEstado(est);
  return pronto(s);
}
const pronto = (s) => { aplicar(s, sincronizacaoDaFoice(s, op)); return sincronizar(sincronizar(s)); };
const num = (s, c) => new FichaRoll20(s).numero(c), usosMax = (s, chave) => { const f = new FichaRoll20(s), id = Object.entries(s.rep_talento).find(([, t]) => (t.xtal_concedido || t.nome) === chave)?.[0]; return id ? f.numero("max_usos", f.linha("talento", id)) : null; };
const quadro = (s) => quadroDoNecromante(s, { int: num(s, "int_mod"), meioNivel: num(s, "meio_nivel"), pvMax: num(s, "pv_max") });
const foices = (s) => Object.values(s.rep_arma).filter((a) => a.xarma_nome === "Foice Negra"), bonus = (s, a, h) => { const f = new FichaRoll20(s); return bonusDeArma(s, a, (x) => f.numero(`${x}_mod`)); };
const defesas = (s) => efeitosDeDefesa(s, (h) => num(s, `${h}_mod`), cat).filter((e) => !e.quando), imune = (s, t) => defesas(s).some((e) => e.grupo === "imune" && e.tipo === t);
const nomes = (l) => l.map((x) => x.acao).join(" "), LICH = "Ritual do Lich";

// Foice: uma linha, bônus mágico 1/5/10/15/20, INT no ataque e no dano; Comandante não tem
for (const [nivel, b] of [[1, 1], [4, 1], [5, 2], [10, 3], [15, 4], [20, 5]]) {
  const s = montar(nivel); assert.equal(bonusDaFoice(s), b); assert.equal(foices(s).length, 1); pronto(s); assert.equal(foices(s).length, 1);
  const [f] = foices(s), x = bonus(s, f); assert.deepEqual([f.xarma_dano, f.xarma_critico, f.xarma_multiplicador, f.xarma_habilidade], ["2d6", 19, 4, "@{int_mod}"]); assert.deepEqual([x.ataque, x.dano], [b, b]); assert.equal(x.trocaHab.nome, "INT");
}
{ const s = montar(5, [], { caminho: "Comandante" }); assert.equal(foices(s).length, 0); const g = montar(5); Object.values(g.rep_talento).find((t) => t.xtal_concedido === TUMULOS).xtal_escolhas = "Comandante"; pronto(g); assert.equal(foices(g).length, 0); assert.equal(linhaDoLacaio(montar(5)), null); }
assert.equal(quadroDoNecromante({ rep_talento: {}, rep_class: { a: classe("Druida", 5) } }), null);

// Quadro por nível
{ const q1 = quadro(montar(1)); assert.equal(nomes(q1.valores), "foice"); assert.equal(q1.item.com, true); assert.equal(q1.item.pv, Math.floor(num(montar(1), "pv_max") / 2));
  assert.match(quadro(montar(1, [], { caminho: "" })).falta, /Guerreiro ou Comandante/);
  assert.equal(nomes(quadro(montar(10)).valores), "foice colheita"); const q15 = quadro(montar(15, [], { est: { val: 8, us: ["foice"] } })); assert.deepEqual(q15.valores.map((v) => [v.acao, v.falta]), [["foice", true], ["colheita", false], ["purgatorio", false]]);
  assert.equal(usosMax(montar(15), PURGATORIO), 1); assert.equal(usosMax(montar(20), ESFERA), 1); assert.equal(quadro(montar(20)).habilidades.at(-1).acao, "esfera"); }

// Armadura de Ossos: +4 no 1º, +1 a cada 3, +10 no 19º; não soma com armadura nem Armadura Arcana
for (const [n, v] of [[1, 4], [4, 5], [7, 6], [10, 7], [13, 8], [16, 9], [18, 9], [19, 10], [20, 10]]) assert.equal(valorDosOssos({ rep_class: { a: classe("Necromante", n) } }), v, n);
{ const sem = montar(7, ["Armadura de Ossos"]), com = montar(7, ["Armadura de Ossos"], { est: { oss: true } }); assert.equal(num(com, "CA") - num(sem, "CA"), 6); assert.match(quadro(com).ativos[0].resumo, /CA \+6/); assert.equal(num(montar(7, [], { est: { oss: true } }), "CA"), num(sem, "CA"), "sem o talento não vale"); }

// Duro de Matar 1/2/3; Lâmina Profana; Golpe do Flagelo
for (const [n, u] of [[4, 1], [7, 1], [8, 2], [15, 2], [16, 3]]) assert.equal(usosMax(montar(n, ["Duro de Matar"]), "Duro de Matar"), u, n);
{ const s = montar(8, ["Lâmina Profana"]), id = Object.keys(s.rep_arma)[0]; linhaDoItem(s)[1].xtal_estado = escreverEstado({ lam: id, lar: 2 }); assert.match(bonus(s, s.rep_arma[id]).texto, /energia negativa/); assert.equal(quadro(s).ativos[0].rodadas, 2);
  const r = rodadaDoNecromante(s); assert.equal(r.estado.lar, 1); linhaDoItem(s)[1].xtal_estado = escreverEstado(r.estado); assert.deepEqual(rodadaDoNecromante(s).terminou, ["Lâmina Profana"]); }
{ const veste = (s) => { return Object.assign(s, { armadura_equipado: true, armadura_type: "Leve", armadura_ca: "2" }); }, prof = cat.classes.find((c) => c.id === "necromante"); assert.deepEqual(proficienciasDoTalento("Golpe do Flagelo"), ["armadura-leve"]);
  const antes = sabeUsarArmadura(veste(montar(12)), prof), depois = sabeUsarArmadura(veste(montar(12, ["Golpe do Flagelo"])), prof); assert.deepEqual([antes, depois], [false, true]); }

// Item de Poder, Peste, Horda e Comandar a Horda
{ const s = montar(12, ["Peste Sanguínea", "Horda Cinzenta"], { est: { sem: true } }); assert.equal(cdSemItem(s, 3), 18); assert.equal(cdSemItem(montar(12), 3), 0);
  assert.match(chatDaPeste(s, { escola: "Necromancia", resistencia: "" }, "necromante", 20), /Fortitude CD 20/); assert.match(chatDaPeste(s, { escola: "Necromancia", resistencia: "Vontade anula" }, "necromante", 20), /falhar no teste/);
  assert.equal(chatDaPeste(s, { escola: "Fogo", resistencia: "" }, "necromante", 20), ""); assert.equal(chatDaPeste(montar(12), { escola: "Necromancia", resistencia: "" }, "necromante", 20), "");
  assert.equal(limiteDaHorda(s), 72); assert.equal(quadro(s).horda, 72); assert.equal(magiasDaHorda(s).faltam.length, 3);
  s.rep_magias5 = { a: { xmagias_nome: "Servos de Tenebra", xmagias_vaga: VAGA_DA_HORDA } }; assert.deepEqual(magiasDaHorda(s).faltam.map(([n]) => n), ["Criar Mortos-Vivos Menor", "Criar Esqueletos Arcanos"]); const sem = montar(12, [], { rep_magias5: s.rep_magias5 }); assert.deepEqual(magiasDaHorda(sem).sobram, [["magias5", "a"]]); }
{ const s = montar(20, ["Comandar a Horda"]), f = new FichaRoll20(s), linha = (d) => ({ xmagias_nome: "X", xmagias_descritor: "Necromancia", xmagias_procedencia: "Arcana", xmagias_detalhes: d }), horda = (d) => ajustesDaMagia(s, linha(d), { catalogo: cat, reserva: null, nivel: 1, numero: (c) => f.numero(c) }).opcoes.find((o) => o.id === "horda");
  assert.equal(horda("Alcance: 9 metros · Duração: 1 minuto").estende, true); assert.equal(horda("Alcance: 9 metros · Duração: Instantânea").estende, false); assert.equal(horda("Alcance: Pessoal · Duração: 1 minuto"), undefined); }

// Necronomicon não pede mais as magias em campos de texto
assert.equal(ESCOLHAS_DE_CLASSE["necromante:necronomicon"], undefined);

// 10ª Esfera: 10 PM, texto do site, sempre pronta
{ const texto = cat.classes.find((c) => c.id === "necromante").habilidades.find((h) => h.id === "10-esfera").descricao;
  for (const [k, d] of Object.entries(ESFERAS)) { const l = linhaDaEsfera(k, texto); assert.equal(l.xmagias_pm, 10); assert.equal(l.xmagias_info, true); assert.equal(l.xmagias_nome, d.nome); assert.ok(l.xmagias_descricao.length > 80 && !/Descritor/.test(l.xmagias_descricao), k); assert.match(l.xmagias_detalhes, /Execução: .+ · Alcance: /); }
  assert.equal(linhaDaEsfera("propria").xmagias_pm, undefined); }

// Lacaio: 24 PV + 6, INT ou nível (o menor), equipamento, Exército dos Mortos; o descanso não cura
{ const s = montar(10, [], { caminho: "Comandante" }), [id] = linhaDoLacaio(s), dono = { int: num(s, "int_mod") }, l = fichaDoCompanheiro(s, id, dono);
  assert.deepEqual([l.nivel, l.pvMax, l.pv, l.ca.total, l.ataque.total, l.dano.total, l.dado], [10, 78, 78, 10 + 5 + 4 + 4, 5 + 10 + 4 + 4, 5 + 4 + 4, "1d6"]); assert.deepEqual(l.resistencias.map((r) => r.total), [9, 13, 9]); assert.equal(l.atr.length, 5);
  const novato = montar(2, [], { caminho: "Comandante" }); assert.equal(fichaDoCompanheiro(novato, linhaDoLacaio(novato)[0], { int: 4 }).ca.partes.find((p) => p.nome === "Seu comando").valor, "+2", "no 2º vale o nível, menor que a INT");
  const mudar = (c, v) => { s.rep_talento[id].xtal_estado = JSON.stringify(mudarCompanheiro(s, c, v, id)); };
  mudar("ca", "5"); mudar("esc", "2"); mudar("arma", "Machado de guerra"); assert.equal(fichaDoCompanheiro(s, id, dono).arma, null); assert.equal(abaDosCompanheiros(s, dono).lista[0].equipamento.falta, true);
  mudar("dado", "1d12"); mudar("mag", "2"); mudar("per:0", "Diplomacia"); mudar("per:1", "Percepção"); mudar("pv", "30"); const eq = fichaDoCompanheiro(s, id, dono); assert.equal(eq.ca.total, 30); assert.deepEqual([eq.arma.ataque.total, eq.arma.dano.total], [25, 15]); assert.ok(eq.pericias.find((p) => p.nome === "Percepção").treinada); assert.ok(!eq.pericias.some((p) => ["Diplomacia", "Conhecimento"].includes(p.nome)), "sem perícias de INT e CAR");
  const aba = abaDosCompanheiros(s, dono); assert.equal(aba.rotulo, "Lacaio"); assert.equal(aba.lista[0].atributos.find((a) => a.nome === "Constituição").valor, "nula"); assert.ok(!aba.lista[0].evolucao.at(-1).opcoes.some((o) => o.v === "con")); assert.match(aba.lista[0].volta, /8 horas/);
  aplicar(s, descansoLongo(s, new FichaRoll20(s)).update); assert.equal(fichaDoCompanheiro(s, id, dono).pv, 30); assert.equal(linhasDosCompanheiros(s).length, 1);
  const ex = montar(12, ["Exército dos Mortos"], { caminho: "Comandante" }), [ie] = linhaDoLacaio(ex), antes = fichaDoCompanheiro(ex, ie, dono).ataque.total; ex.rep_talento[ie].xtal_estado = JSON.stringify(mudarCompanheiro(ex, "adj", "3", ie)); assert.equal(fichaDoCompanheiro(ex, ie, dono).ataque.total, antes + 3); assert.equal(fichaDoCompanheiro(ex, ie, dono).exercito, 4); }

// Lich: PV, voo, RD, imunidades e descanso sem PV
{ const m = montar(20), s = montar(20, [LICH]); assert.equal(num(s, "pv_max"), 138); assert.notEqual(num(m, "pv_max"), 138); const f = deslocamentos(s, 9).find((d) => /voo/i.test(d.rotulo)); assert.equal(f?.total, "18m");
  assert.ok(defesas(s).some((e) => e.grupo === "rd" && e.valor === 15 && /mágica/.test(e.tipo))); for (const t of ["eletricidade", "frio", "venenos", "necromancia"]) assert.ok(imune(s, t), t); assert.ok(imune(montar(4, ["Proteção Positiva"]), "níveis negativos"));
  assert.equal(descansoLongo(s, new FichaRoll20(s)).update["system.pv"], undefined); assert.equal(descansoRapido(s, new FichaRoll20(s), 20).cura, 0); assert.ok(descansoLongo(m, new FichaRoll20(m)).update["system.pv"] > 10);
  assert.match(nomes(quadro(s).habilidades), /toque aura/); }

// Fim do combate e dia novo; Fogo Amigo fica
{ const s = montar(16, ["Peste Sanguínea", "Armadura de Ossos", "Fogo Amigo Maior"], { est: { oss: true, per: 4, pes: 2, val: 9, us: ["foice"], fog: "Kira", esf: "x" } }); assert.equal(quadro(s).fogo.quantas, 12); assert.deepEqual(fimDoCombateNecromante(s).terminou, ["Peste Sanguínea"]);
  assert.equal(escreverEstado(novoDiaDoNecromante(s)), escreverEstado({ pes: 2, fog: "Kira", esf: "x" })); assert.equal(estadoDoNecromante(s).oss, true); }
console.log("classe-necromante: ok");
