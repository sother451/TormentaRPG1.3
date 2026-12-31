/** Guerreiro inteiro: níveis 1 a 20, posturas, golpes, talentos, escolas e multiclasse (regras confirmadas em 29/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { atualizacaoDePostura, ligarOpcao, usoDaOpcao } from "../module/roll20/opcoes-de-classe.mjs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { dadoHeroico, armaConhecida, estadoDoGolpe, golpesPreparados, grupoDaArma, maisDados, textoDoGolpe } from "../module/roll20/guerreiro.mjs";
import { linhaDeTalento, montarCatalogo, montarProgressao, sincronizacaoDeHabilidades, talentoPorId } from "../module/roll20/progressao.mjs";
import { conferirPrerequisitos, contextoDaFicha } from "../module/roll20/prerequisitos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { macroDeArma } from "../module/roll20/macro.mjs";
import { FICHA } from "../module/roll20/campos.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
const daClasse = cat.classes.find((c) => c.id === "guerreiro").talentos;
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const P = "opcao:guerreiro:posturas:", G = "opcao:guerreiro:golpes-marciais:", E = "opcao:guerreiro:escolas-de-combate:";
const arma = (mais) => ({ ordem: 1, xarma_nome: "Espada Longa", xarma_ataque: 0, xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_extra: "0", ...mais });
const sincronizar = (s) => { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 3, car: 0 } })); return aplicar(s, sincronizacaoDeModificadores(s, op, null, { ...cat, pvMax: new FichaRoll20(s).numero("pv_max") })); };
/** Guerreiro com FOR 20, DES 14, CON 16; talentos pelo nome ou pelo id da opção (linhas t0, t1...). */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 20, des_valor: 14, con_valor: 16, pv: 999, escudo_equip: true, escudo: "Escudo Pesado", escudo_ca: 5, rep_mods: {}, rep_talento: {},
    rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "5" } }, rep_arma: { e: arma() }, ...mais };
  lista.forEach((x, i) => { const t = x.startsWith("opcao:") ? talentoPorId(cat, x) : daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x);
    assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(s);
}
const linhaDe = (s, concedido) => Object.values(s.rep_talento).find((t) => t.xtal_concedido === concedido);
const ver = (s) => { const f = new FichaRoll20(s), a = abaDeAtaques(s, f, { catalogo: cat }).armas[0]; return { f, a, atq: Number(a.ataque), dano: a.dano, fixo: Number(/[+]\d+$/.exec(a.dano)?.[0] ?? 0), crit: a.critico, ca: f.numero("ca"), fort: f.numero("fortitude"), ref: f.numero("reflexo") }; };
const postura = (s, id = "t0") => aplicar(s, atualizacaoDePostura(s, id, true));
const preparar = (s, id = "t0", energia = 2) => { s.rep_talento[id].xtal_estado = estadoDoGolpe(energia, energia); return s; };

/* ---------- Níveis ---------- */
for (const [n, energia, vagas] of [[1, 3, 2], [4, 3, 4], [8, 6, 8], [12, 9, 12], [16, 12, 16], [20, 15, 20]]) {
  const s = montar(n), prog = montarProgressao(s, cat);
  assert.equal(linhaDe(s, "guerreiro:conhecimento-golpe").xtal_reserva, String(energia), `energia no ${n}º`);
  const ops = JSON.stringify(prog).match(/"id":"op-guerreiro-(golpes|posturas)-\d+-\d+"/g) ?? [];
  assert.equal(new Set(ops).size, vagas, `golpes e posturas no ${n}º`);
  assert.equal(Boolean(linhaDe(s, "guerreiro:morrer-pela-lamina")), n >= 8);
}
assert.deepEqual([linhaDe(montar(8), "guerreiro:morrer-pela-lamina").xtal_reserva, linhaDe(montar(8), "guerreiro:morrer-pela-lamina").usos_atual], ["1", 1]);

/* ---------- Soldado Veterano: Força e Constituição na Fortitude ---------- */
const fortDoVeterano = (n, mais) => { const s = montar(n, [], mais), v = Object.entries(s.rep_mods).filter(([, m]) => /Soldado Veterano/.test(m.xmod_nome)), sem = structuredClone(s); for (const [id] of v) delete sem.rep_mods[id]; return ver(s).fort - ver(sem).fort; };
assert.deepEqual([fortDoVeterano(11), fortDoVeterano(12), fortDoVeterano(12, { fortitude_mod: "@{for_mod}" }), fortDoVeterano(12, { for_valor: 8 })], [0, 5, 3, 0]);

/* ---------- Grupos de armas ---------- */
assert.deepEqual(["Machado Táurico", "Machadinha", "Lança de falange", "Katana", "Espada grande", "Martelo de Guerra", "Marreta Ogra", "Espada de duas lâminas", "Besta pesada de repetição (10 Virotes)", "Arco élfico"].map((n) => grupoDaArma(n)),
  ["Machados", "Machados", "Armas de haste", "Espadas de uma mão", "Espadas de duas mãos", "Maças", "Maças", "Duplas", "Bestas", "Arcos"]);
assert.deepEqual(["Adaga", "Picareta", "Foice", "Chicote", "Escudo Pesado", "Mosquete", "Lança-foguete"].map((n) => grupoDaArma(n)), Array(7).fill(""));
{ const s = montar(9), base = ver(s).atq, t = linhaDe(s, "guerreiro:treinamento-arma");
  t.xtal_escolhas = "Machados|Arcos"; assert.equal(ver(s).atq, base);
  t.xtal_escolhas = "Machados|Espadas de uma mão"; assert.equal(ver(s).atq, base + 2); assert.equal(ver(s).a.falta, false);
  t.xtal_escolhas = "Machados|Arcos|Bestas|Espadas de uma mão"; assert.equal(ver(s).atq, base, "no 9º só três grupos"); }
{ const s = montar(8, ["Especialização em Arma", "Irmão das Armas"]), base = ver(s);
  s.rep_talento.t1.xtal_escolhas = "Espadas de uma mão";
  assert.deepEqual([ver(s).atq - base.atq, ver(s).fixo - base.fixo], [1, 2]); }

/* ---------- Posturas somam com o Treinamento e com os golpes ---------- */
{ const treinada = { rep_arma: { e: arma({ xarma_treinamento: true }) } };
  for (const [nome, d] of [["abraco-da-montanha", [2, 0, -2, 0]], ["passo-do-touro", [1, 0, 1, 0]], ["pata-do-leopardo", [2, 0, 0, -2]], ["halito-elemental", [0, 1, 0, 0]], ["aposta-de-hyninn", [0, 0, 4, 0]], ["corrida-selvagem", [0, 0, -2, 0]]]) {
    const s = montar(18, [P + nome], treinada), a = ver(s), b = ver(postura(s));
    assert.deepEqual([b.atq - a.atq, b.fixo - a.fixo, b.ca - a.ca, b.ref - a.ref], d, nome);
  }
  const s = montar(18, [`${P}aposta-de-hyninn`, `${G}bloqueio-de-escudo`]), ca = ver(s).ca;
  aplicar(postura(s), ligarOpcao(s, "t1", true)); assert.equal(ver(s).ca, ca + 8);
  assert.ok(s.rep_talento.t0.xtal_ativa && s.rep_talento.t1.xtal_ativa);
  aplicar(s, ligarOpcao(s, "t1", false)); assert.equal(ver(s).ca, ca + 4);
  const selvagem = montar(6, [`${P}base-selvagem`]); assert.equal(ver(postura(selvagem)).fixo, ver(montar(6)).fixo, "Base Selvagem fica para o jogador ligar"); }

/* ---------- Talentos ---------- */
{ const esp = { rep_arma: { e: arma({ xarma_especializada: true }) } };
  assert.match(ver(montar(8, ["Especialização em Arma", "Equipamento padronizado"], esp)).dano, /^2d8\+/);
  assert.match(ver(montar(8, ["Especialização em Arma", "Equipamento padronizado"])).dano, /^1d8\+/);
  assert.deepEqual([maisDados("2d6", 1), maisDados("1d10", 1), maisDados("0", 1)], ["3d6", "2d10", "0"]);
  // Vitória Absoluta soma com Acerto Crítico Aprimorado, Mestre em Arma e Degolar, só acima da metade dos PV
  const lista = [`${G}degolar`, "Vitória Absoluta", "Especialização em Arma", "Acerto Crítico Aprimorado", "Especialização em Arma Aprimorada", "Mestre em Arma"];
  const s = montar(16, lista, { rep_arma: { e: arma({ xarma_especializada: true, xarma_mestre: true }) } }), max = new FichaRoll20(s).numero("pv_max");
  s.pv = Math.floor(max / 2) + 1; assert.equal(ver(s).crit, "15-20/x3"); assert.equal(ver(preparar(s)).crit, "14-20/x4");
  s.rep_talento.t0.xtal_estado = ""; s.pv = Math.floor(max / 2); assert.equal(ver(s).crit, "16-20/x2"); }
// Revanche é o jogador quem liga (usuário, 30/12/2026); com Sentença de Morte, as duas são talento de classe: vale a maior
{ const s = montar(12, ["Revanche", "Sentença de Morte"]), cheio = ver(s).atq;
  const revanche = (v) => { for (const m of Object.values(s.rep_mods)) if (/Revanche/.test(m.xmod_nome)) m.xmod_equip = v; };
  s.pv = 1; sincronizar(s); assert.equal(ver(s).atq, cheio, "PV baixo não liga"); revanche(true); sincronizar(s); assert.equal(ver(s).atq, cheio + 3);
  for (const m of Object.values(s.rep_mods)) if (/Sentença/.test(m.xmod_nome)) m.xmod_equip = true;
  assert.equal(ver(s).atq, cheio + 3);
  revanche(false); sincronizar(s); assert.equal(ver(s).atq, cheio + 2, "a de Sentença fica como o jogador deixou"); }
{ const s = montar(20, ["Máquina de Guerra", "Revanche"]), a = ver(s); s.rep_talento.t0.xtal_estado = "2";
  assert.deepEqual([ver(s).atq - a.atq, ver(s).fixo - a.fixo], [4, 4]); for (const m of Object.values(s.rep_mods)) if (/Revanche/.test(m.xmod_nome)) m.xmod_equip = true; sincronizar(s); assert.equal(ver(s).atq - a.atq, 4); }
// Vanguarda: metade da CA do escudo; +3 ou mais, toda; +2 na CA do escudo no 16º
const rd = (s, nome) => efeitosDeDefesa(s, (h) => new FichaRoll20(s).numero(`${h}_mod`), cat).find((e) => e.fonte === nome);
{ const V = ["Vanguarda"], valor = (n, mais) => rd(montar(n, V, mais), "Vanguarda")?.valor;
  assert.deepEqual([valor(4), valor(4, { escudo: "Escudo Pesado +2", escudo_ca: 7 }), valor(4, { escudo: "Escudo Pesado +3", escudo_ca: 8 }), valor(16), valor(4, { escudo_equip: false })], [2, 3, 8, 3, undefined]);
  assert.equal(ver(montar(16, V)).ca, ver(montar(16)).ca + 2);
  assert.deepEqual([rd(montar(4, ["Ignorar a Dor"]), "Ignorar a Dor").valor, rd(montar(16, ["Ignorar a Dor"]), "Ignorar a Dor").valor], [5, 25]);
  assert.ok(rd(montar(4, ["Ignorar a Dor"]), "Ignorar a Dor").quando); }

/* ---------- Golpes na rolagem ---------- */
{ const g = (nome, energia = 2, mais = [], nivel = 8) => preparar(montar(nivel, [G + nome, ...mais]), "t0", energia), base = ver(montar(8));
  for (const [energia, n] of [[3, 4], [4, 4], [5, 5], [9, 7]]) { const v = ver(g("tudo-ou-nada", energia)); assert.deepEqual([v.atq - base.atq, v.fixo - base.fixo], [n, n], `Tudo ou Nada com ${energia}`); }
  const com = (s, nome) => { s.rep_arma.e.xarma_nome = nome; return s; };
  assert.match(ver(com(g("ataque-pesado"), "Martelo de Guerra +2")).dano, /^2d8/);
  // A arma que não serve não leva o golpe, que continua esperando; arma desconhecida leva
  { const s = g("ataque-pesado"), a = ver(s).a; assert.deepEqual([/^1d8/.test(a.dano), a.golpe, a.golpesFora], [true, "", "Ataque Pesado (pede arma de esmagamento)"]); assert.equal(ver(com(s, "Quebra-ossos")).a.golpe, "Ataque Pesado"); }
  assert.deepEqual(["Adaga da avó", "Escudo Pesado", "Maça-Estrela"].map((n) => armaConhecida(n)?.tipoDano), ["Perfuração", "Esmagamento", "Esmagamento/Perfuração"]);
  for (const [golpe, serve, naoServe] of [["ferir-a-perna", "Machado de Batalha", "Adaga"], ["estocada-penetrante", "Florete", "Clava"], ["pancada-pesada", "Alabarda", "Florete"], ["sobrepujar", "Escudo Leve", "Espada Longa"], ["golpe-baixo", "Adaga", null]])
    { assert.equal(ver(com(g(golpe), serve)).a.golpesFora, "", golpe); if (naoServe) assert.equal(ver(com(g(golpe), naoServe)).a.golpe, "", golpe); }
  // Os de duas mãos só entram em arma corpo a corpo, conhecida ou não
  for (const golpe of ["pancada-pesada", "pancada-com-o-pomo", "ataque-giratorio"]) for (const nome of ["Arco Curto", "Quebra-ossos"])
    { const s = com(g(golpe), nome); s.rep_arma.e.xarma_tipo = "@{ataque_dis}"; const { a } = ver(s); assert.equal(a.golpe, "", golpe); assert.match(a.golpesFora, /corpo a corpo/); }
  // Vários golpes no mesmo ataque: todos entram
  { const s = g("tudo-ou-nada", 3, [`${G}degolar`, `${G}ataque-pesado`, `${G}finalizar`]); for (const id of ["t1", "t2", "t3"]) preparar(s, id); const v = ver(com(s, "Martelo de Guerra"));
    assert.deepEqual([v.atq - base.atq, v.crit, /^2d8/.test(v.dano), v.a.extras, v.a.golpe], [4, "18-20/x3", true, "6d6 de Finalizar", "Tudo ou Nada + Degolar + Ataque Pesado + Finalizar"]); }
  assert.match(ver(g("pancada-com-o-pomo")).dano, /^1d4/);
  assert.match(ver(g("finalizar")).a.extras, /6d6 de Finalizar/);
  const inv = g("degolar", 2, [`${G}investida-do-touro`]); Object.assign(inv.rep_talento.t1, { xtal_ativa: true, xtal_estado: "1/1" });
  assert.deepEqual([ver(inv).a.extras, ver(inv).crit, ver(inv).a.golpe], ["2d6 de Investida do Touro", "18-20/x3", "Degolar + Investida do Touro"]);
  inv.rep_arma.e.xarma_tipo = "@{ataque_dis}"; assert.equal(ver(inv).a.extras, "", "investida é corpo a corpo"); inv.rep_arma.e.xarma_tipo = "@{ataque_cac}";
  inv.rep_talento.t1.xtal_estado = ""; assert.equal(ver(inv).a.extras, "", "ativa, mas o ataque não é investida");
  const golpeEmV = g("golpe-em-v"); assert.match(textoDoGolpe(golpesPreparados(golpeEmV)[0], golpeEmV.rep_arma.e), /Próxima rodada=\[\[1d8\]\]/);
  const cd = g("golpe-baixo"), f = new FichaRoll20(cd), texto = textoDoGolpe(golpesPreparados(cd)[0], cd.rep_arma.e);
  assert.match(texto, /CD \[\[10 \+ @\{meio_nivel\} \+ @\{for_mod\}\]\]/); assert.equal(10 + f.numero("meio_nivel") + f.numero("for_mod"), 19); assert.match(texto, /\[\[1d3\]\]/);
  // Hálito Elemental: 1d6 do elemento nos golpes
  const h = postura(g("degolar", 2, [`${P}halito-elemental`]), "t1"); h.rep_talento.t1.xtal_escolhas = "Fogo"; assert.match(ver(h).a.extras, /1d6 de fogo/);
  h.rep_talento.t0.xtal_estado = ""; assert.equal(ver(h).a.extras, "");
  // A macro leva os mesmos números: dado a mais dentro do golpe (multiplica), Finalizar no Extra (não multiplica)
  const macro = FICHA.repetiveis.arma.salvos.macro_texto.inicial, monta = (s) => { const x = s.rep_arma.e; return macroDeArma(macro, x.xarma_tipo, { ...bonusDeArma(s, x, (m) => new FichaRoll20(s).numero(`${m}_mod`)), critico: x.xarma_critico, multiplicador: x.xarma_multiplicador, danoDaArma: x.xarma_dano }).replace(/[\u0001-\u0006]/g, "~"); };
  assert.match(monta(com(g("ataque-pesado"), "Maça")), /\* \(@\{xarma_dano\}\+[^@]*1d8/); assert.match(monta(g("finalizar")), /\{\{Extra= \[\[@\{xarma_extra\}\+[^\]]*6d6/);
  assert.match(monta(g("degolar")), /\*3\]\]/); assert.match(monta(g("degolar")), /cs>18/); assert.match(monta(g("pancada-com-o-pomo")), /\* \([^+]*1d4~\+/);
  // Aparar não gasta o golpe preparado
  const s = g("tudo-ou-nada", 3); assert.equal(bonusDeArma(s, s.rep_arma.e, undefined, { semGolpe: true }).golpes.length, 0); }
{ const s = montar(16, [`${G}ataque-giratorio`, `${G}aparar`]); Object.values(s.rep_talento).find((t) => t.xtal_concedido === "guerreiro:morrer-pela-lamina").xtal_ativa = true;
  assert.deepEqual(["t0", "t1"].map((id) => usoDaOpcao(s, id, cat).custo), [2, 1]);
  const { combate } = abaDeAtaques(s, new FichaRoll20(s), { catalogo: cat }); assert.deepEqual([combate.energia, combate.golpes.length, combate.preparados], ["12", 2, []]); }
assert.equal(abaDeAtaques({ rep_arma: {} }, new FichaRoll20({ rep_arma: {} })).combate, null);
// Todo golpe do site tem destino: prepara, rola ataque, fica em uso ou é só texto
{ const texto = opcoes.guerreiro["golpes-marciais"].map((o) => o.nome).filter((nome) => { const s = montar(1, [talentoPorId(cat, `${G}${linhaDeTalento({ nome }, "x").nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, "-")}`).id]), u = usoDaOpcao(s, "t0", cat); return !u.prepara && !u.mantem && !u.investida; });
  assert.deepEqual(texto, ["Aparar", "Ripostar", "Fôlego Concentrado", "Arremesso Desesperado", "Recuperação Rápida"]); }

/* ---------- Escolas (só na postura) ---------- */
{ const s = montar(12, [`${P}abraco-da-montanha`, `${E}escola-das-duas-maos`]), antes = ver(s).fixo; assert.equal(ver(postura(s)).fixo, antes + 5);
  s.rep_talento.t1.xtal_semprereq = "Erosão"; assert.equal(ver(s).fixo, antes);
  const d = montar(12, [`${P}passo-do-touro`, `${E}escola-a-distancia`], { rep_arma: { e: arma({ xarma_nome: "Arco longo", xarma_tipo: "@{ataque_dis}", xarma_critico: 20, xarma_multiplicador: 3 }) } });
  assert.equal(ver(d).crit, "20/x3"); assert.equal(ver(postura(d)).crit, "18-20/x3");
  const nomes = ["Desviar Objetos", "Combater com Duas Armas Aprimorado", `${G}golpe-em-v`, `${G}ataque-em-arco`, `${P}pata-do-leopardo`], x = montar(12, nomes);
  assert.equal(conferirPrerequisitos(opcoes.guerreiro["escolas-de-combate"][4].prerequisito, contextoDaFicha(x, new FichaRoll20(x), cat)).ok, true); }

// Escola de Escudos: pede Ataque com Escudo (site corrigido em 29/12/2026)
{ const x = montar(12, ["Especialização em Escudo", "Ataque com Escudo", `${G}sobrepujar`, `${G}racha-cranio`, `${P}folego-de-tauron`]), r = conferirPrerequisitos(opcoes.guerreiro["escolas-de-combate"].find((o) => /Escudos/.test(o.nome)).prerequisito, contextoDaFicha(x, new FichaRoll20(x), cat));
  assert.equal(r.ok, true, JSON.stringify(r)); }

/* ---------- Posturas com dado ou rodadas ---------- */
{ const s = montar(6, [`${P}espirito-tenaz`, `${P}base-heroica`]); assert.deepEqual([s.rep_talento.t0.xtal_reserva, s.rep_talento.t0.usos_atual], ["6", 6]);
  s.rep_talento.t1.xtal_estado = "5"; assert.equal(dadoHeroico(s.rep_talento.t1), 20); s.rep_talento.t0.usos_atual = 1;
  aplicar(s, descansoLongo(s, new FichaRoll20(s)).update); assert.deepEqual([dadoHeroico(s.rep_talento.t1), s.rep_talento.t0.usos_atual], [12, 6]); }

/* ---------- Multiclasse: só os níveis de Guerreiro contam ---------- */
{ const mais = { rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 5, xclasse_bba: "1", xclasse_pv: "5" }, b: { ordem: 2, xclass_nome: "Bárbaro", xclasse_nivel: 7, xclasse_bba: "1", xclasse_pv: "6" } } };
  const s = montar(5, ["Vanguarda"], mais), t = linhaDe(s, "guerreiro:treinamento-arma"), base = ver(s).atq;
  assert.equal(linhaDe(s, "guerreiro:conhecimento-golpe").xtal_reserva, "6"); assert.equal(linhaDe(s, "guerreiro:soldado-veterano"), undefined);
  t.xtal_escolhas = "Espadas de uma mão"; assert.equal(ver(s).atq, base + 1); assert.equal(rd(s, "Vanguarda").valor, 2); }
console.log("classe-guerreiro: ok");
