/** Bárbaro inteiro: níveis 1 a 20, fúria, gritos, talentos e multiclasse (regras confirmadas em 29/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { atualizacaoDePostura, ligarOpcao, usoDaOpcao } from "../module/roll20/opcoes-de-classe.mjs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { dadoHeroico, estadoDoGolpe, grupoDaArma, maisDados, textoDoGolpe } from "../module/roll20/guerreiro.mjs";
import { linhaDeTalento, montarCatalogo, montarProgressao, sincronizacaoDeHabilidades, talentoPorId } from "../module/roll20/progressao.mjs";
import { conferirPrerequisitos, contextoDaFicha } from "../module/roll20/prerequisitos.mjs";
import { bonusDaFuria, curaDaRodada, duracaoDaFuria, somarPvTemporarios, terminamComAFuria, umaCategoriaAcima } from "../module/roll20/barbaro.mjs";
import { condicoesAnuladas, faixaDeCondicoes } from "../module/roll20/condicoes.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { macroDeArma } from "../module/roll20/macro.mjs";
import { FICHA } from "../module/roll20/campos.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
const daClasse = cat.classes.find((c) => c.id === "barbaro").talentos;
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const P = "opcao:guerreiro:posturas:", G = "opcao:guerreiro:golpes-marciais:", E = "opcao:guerreiro:escolas-de-combate:";
const arma = (mais) => ({ ordem: 1, xarma_nome: "Espada Longa", xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_extra: "0", ...mais });
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 3, car: 0 } })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, { ...cat, pvMax: new FichaRoll20(s).numero("pv_max") })); };
/** Bárbaro com FOR 20, DES 14, CON 16; talentos pelo nome ou pelo id da opção (linhas t0, t1...). */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 20, des_valor: 14, con_valor: 16, pv: 999, escudo_equip: false, escudo: "Escudo Pesado", escudo_ca: 5, rep_mods: {}, rep_talento: {},
    rep_class: { a: { ordem: 1, xclass_nome: "Bárbaro", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "5" } }, rep_arma: { e: arma() }, ...mais };
  lista.forEach((x, i) => { const t = x.startsWith("opcao:") ? talentoPorId(cat, x) : daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x);
    assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(s);
}
const linhaDe = (s, concedido) => Object.values(s.rep_talento).find((t) => t.xtal_concedido === concedido);
const ver = (s) => { const f = new FichaRoll20(s), a = abaDeAtaques(s, f, { catalogo: cat }).armas[0]; return { f, a, atq: Number(a.ataque), dano: a.dano, fixo: Number(/[+]\d+$/.exec(a.dano)?.[0] ?? 0), crit: a.critico, ca: f.numero("ca"), fort: f.numero("fortitude"), ref: f.numero("reflexo") }; };
const postura = (s, id = "t0") => aplicar(s, atualizacaoDePostura(s, id, true));
const preparar = (s, id = "t0", energia = 2) => { s.rep_talento[id].xtal_estado = estadoDoGolpe(energia, energia); return s; };

const B = "opcao:barbaro:gritos-de-poder:";
const idDe = (s, concedido) => Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === concedido)?.[0];
/** Entra em fúria e sincroniza, como o botão faz. */
const enfurecer = (s, rodadas = 9) => { const id = idDe(s, "barbaro:furia"); aplicar(s, ligarOpcao(s, id, true)); s.rep_talento[id].xtal_estado = String(rodadas); return sincronizar(s); };
const mods = (s) => { const f = new FichaRoll20(s); return ["for_mod", "con_mod", "ca"].map((c) => f.numero(c)); };
const defesas = (s) => { const f = new FichaRoll20(s); return efeitosDeDefesa(s, (h) => f.numero(`${h}_mod`), cat).filter((e) => e.grupo !== "imune").map((e) => `${e.grupo} ${e.valor} ${e.tipo}`); };

/* ---------- Níveis: usos, bônus e duração (com a CON já aumentada: 3, +2, +3 ou +4) ---------- */
for (const [n, usos, bonus, dura, gritos] of [[1, 1, 4, 8, 0], [4, 2, 4, 8, 2], [8, 3, 4, 8, 4], [11, 3, 6, 11, 6], [12, 4, 6, 11, 8], [16, 5, 6, 11, 10], [20, 6, 8, 17, 12]]) {
  const s = montar(n), antes = mods(s), t = linhaDe(s, "barbaro:furia");
  assert.deepEqual([t.xtal_reserva, t.usos_atual], [String(usos), usos], `usos no ${n}º`);
  enfurecer(s); const depois = mods(s);
  assert.deepEqual(depois.map((v, i) => v - antes[i]), [bonus / 2, bonus / 2, -2], `fúria no ${n}º`);
  assert.equal(duracaoDaFuria(s, depois[1]), dura, `duração no ${n}º`);
  assert.equal(new Set(JSON.stringify(montarProgressao(s, cat)).match(/"id":"op-barbaro-gritos-\d+-\d+"/g) ?? []).size, gritos, `gritos no ${n}º`);
  aplicar(s, ligarOpcao(s, idDe(s, "barbaro:furia"), false)); sincronizar(s); assert.deepEqual(mods(s), antes, "sair devolve tudo");
}
{ const s = enfurecer(montar(20, ["Superar Limites"])); assert.equal(mods(s)[0], 13); assert.equal(duracaoDaFuria(s, mods(s)[1]), 12); }
assert.equal(linhaDe(montar(20, ["Controle de Raiva"]), "barbaro:furia").xtal_reserva, "10");
assert.equal(bonusDaFuria({ nivelClasse: 10 }), 4);
assert.equal(linhaDe(montar(10), "barbaro:movimento-rapido").nome, "Movimento Rápido 4,5m");

/* ---------- Fúria Guerreira não acumula ---------- */
{ const s = montar(12, ["Fúria Guerreira"]), dela = () => Object.values(s.rep_mods).filter((m) => /^Fúria Guerreira/.test(m.xmod_nome));
  assert.equal(dela().length, 3); s.rep_talento.t0.xtal_semprereq = ""; sincronizar(s); for (const m of dela()) m.xmod_equip = true;
  enfurecer(s); assert.ok(dela().every((m) => !m.xmod_equip && /não acumula/.test(m.xmod_nome)));
  aplicar(s, ligarOpcao(s, idDe(s, "barbaro:furia"), false)); sincronizar(s); assert.ok(dela().every((m) => !m.xmod_equip && !/não acumula/.test(m.xmod_nome))); }

/* ---------- Pele de Aço e Esquiva Sobrenatural ---------- */
const couro = { armadura_equipado: true, armadura: "Couro Batido", armadura_ca: 3, armadura_max_des: 5, armadura_type: "Leve" };
assert.deepEqual(defesas(montar(8)), ["rd 3 aço rubi", "re 3 todas"]); assert.deepEqual(defesas(enfurecer(montar(8))), ["rd 5 aço rubi", "re 5 todas"]);
assert.deepEqual([defesas(montar(8, [], couro)).length, defesas(montar(8, ["Alma de Bronze"], couro)).length, defesas(montar(8, ["Alma de Bronze"], { ...couro, armadura_type: "Pesada" })).length], [0, 2, 0]);
{ const s = montar(2), ca = mods(s)[2]; aplicar(s, sincronizacaoDeModificadores(s, op, ["desprevenido"], cat)); assert.equal(mods(s)[2], ca);
  assert.match(faixaDeCondicoes(["desprevenido"], s)[0].texto, /não vale para você: Esquiva/); assert.deepEqual(condicoesAnuladas(montar(1)), {});
  const um = montar(1), antes = mods(um)[2]; aplicar(um, sincronizacaoDeModificadores(um, op, ["desprevenido"], cat)); assert.equal(mods(um)[2], antes - 4); }

/* ---------- Gritos ---------- */
{ const s = enfurecer(montar(12, [`${B}suplica-de-protecao`, `${B}alcancar-os-ceus`, `${B}finalizar`, `${B}urro-da-vida`, `${B}amuleto`]), 6), ca = mods(s)[2];
  assert.deepEqual([usoDaOpcao(s, "t0", cat).custo, usoDaOpcao(s, "t0", cat).reserva.atual], [3, 6]);
  aplicar(s, ligarOpcao(s, "t0", true)); sincronizar(s); assert.equal(mods(s)[2], ca + 4);
  aplicar(s, ligarOpcao(s, "t4", true)); sincronizar(s); assert.ok(Object.values(s.rep_mods).some((m) => /^Amuleto/.test(m.xmod_nome) && !m.xmod_equip), "contra magias: liga na hora");
  const antes = ver(s).crit; s.rep_talento.t2.xtal_estado = "1/2"; assert.deepEqual([antes, ver(s).crit, ver(s).a.golpe], ["19-20/x2", "17-20/x2", "Finalizar"]);
  s.rep_talento.t3.xtal_estado = "16"; assert.deepEqual(terminamComAFuria(s), { ids: ["t0", "t2", "t3", "t4"], pvTemp: 16 }); }
assert.equal(usoDaOpcao(montar(20, [`${B}suplica-de-protecao`, "Gritar aos Céus"]), "t0", cat).custo, 0);
assert.equal(usoDaOpcao(montar(12, [`${B}suplica-de-protecao`]), "t0", cat).reserva.atual, 0, "fora da fúria não há rodadas");

// PV temporários: exemplo do site (40 PV: teto 20; com 15, mais 10 = 20); o que já passava não diminui
assert.deepEqual([somarPvTemporarios(15, 10, 40), somarPvTemporarios(0, 10, 40), somarPvTemporarios(5, 15, 41), somarPvTemporarios(25, 5, 40)], [20, 10, 20, 25]);

/* ---------- Talentos ---------- */
assert.deepEqual([4, 12, 20].map((n) => curaDaRodada(montar(n, ["Regeneração Raivosa"])).total), [5, 10, 20]);
{ const s = montar(12, ["Regeneração Raivosa", `${B}cicatrizar`]); s.rep_talento.t1.xtal_ativa = true; assert.equal(curaDaRodada(s).total, 15); }
assert.deepEqual([ver(montar(12)).crit, ver(montar(12, ["Frenesi"])).crit, ver(montar(12, ["Frenesi"], { rep_arma: { e: arma({ xarma_tipo: "@{ataque_dis}" }) } })).crit], ["19-20/x2", "18-20/x3", "19-20/x2"]);
{ const s = montar(12, ["Frenesi", "Especialização em Arma", "Acerto Crítico Aprimorado"]); for (const t of Object.values(s.rep_talento)) t.xtal_semprereq = ""; s.rep_arma.e.xarma_especializada = true; assert.equal(ver(s).crit, "16-20/x3"); }
assert.deepEqual(["1d4", "1d6+1", "1d8", "1d10", "1d12", "2d8", "4d8", "2d6", "1"].map(umaCategoriaAcima), ["1d6", "1d8+1", "1d10", "1d12", "2d8", "2d10", "4d8", "2d6", "1d4"]);
{ const s = montar(8, ["Voracidade"]); assert.match(ver(s).dano, /^1d8/); s.rep_arma.e.xarma_secundaria = true; assert.match(ver(s).dano, /^1d10/); assert.equal(ver(s).a.falta, false); }
{ const s = montar(12, ["Transe de Batalha"]), base = ver(s).atq, soma = (estado) => { s.rep_talento.t0.xtal_estado = estado; return ver(s).atq; };
  assert.equal(soma("3"), base, "só em fúria"); enfurecer(s); const f = soma(""); assert.deepEqual([soma("1"), soma("4"), soma("9"), soma("outra")].map((n) => n - f), [1, 4, 4, -2]); }
{ const s = montar(12, ["Massacrar"]), x = s.rep_arma.e, texto = (y) => macroDeArma(FICHA.repetiveis.arma.salvos.macro_texto.inicial, y.xarma_tipo, { ...bonusDeArma(s, y, () => 0), critico: 19, multiplicador: 2, danoDaArma: "1d8" });
  assert.match(texto(x), /1d8r1/); assert.doesNotMatch(texto({ ...x, xarma_tipo: "@{ataque_dis}" }), /r1/); }
for (const nome of ["Imparável", "Banner do Conquistador", "Brado de Batalha", "Liderar o Bando"]) { const t = montar(16, [nome]).rep_talento.t0; assert.deepEqual([t.xtal_reserva, t.usos_atual], ["1", 1], nome); }

/* ---------- Multiclasse: o nível que conta é o de Bárbaro ---------- */
{ const s = montar(1, ["Regeneração Raivosa"], { rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 8, xclasse_bba: "1", xclasse_pv: "5" }, b: { ordem: 2, xclass_nome: "Bárbaro", xclasse_nivel: 4, xclasse_bba: "1", xclasse_pv: "6" } } });
  assert.equal(linhaDe(s, "barbaro:furia").xtal_reserva, "2"); assert.equal(curaDaRodada(s).total, 5);
  s.rep_talento.p = { ordem: 90, ...linhaDeTalento(talentoPorId(cat, `${P}aposta-de-hyninn`), "v9") }; sincronizar(s); const ca = mods(s)[2]; postura(s, "p"); enfurecer(s); assert.equal(mods(s)[2], ca + 4 - 2, "postura e fúria juntas"); }
{ const s = enfurecer(montar(12)); assert.ok(descansoLongo({ ...s, rep_talento: { ...s.rep_talento, [idDe(s, "barbaro:furia")]: { ...linhaDe(s, "barbaro:furia"), usos_atual: 0 } } }, new FichaRoll20(s)).partes.some((p) => /usos diários/.test(p))); }
console.log("classe-barbaro: ok");
