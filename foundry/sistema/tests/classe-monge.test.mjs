/** Monge inteiro: níveis 1 a 20, ataque desarmado, Chi, Ensinamentos, talentos, itens, Defender e ataques por turno (regras confirmadas em 29/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { ligarOpcao, usoDaOpcao } from "../module/roll20/opcoes-de-classe.mjs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, montarProgressao, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import { alcancesDoSentir, bonusDaManobra, curaDaDor, dadoDesarmado, ehNatural, ensinamentoDa, quadroDoMonge, sincronizacaoDoDesarmado } from "../module/roll20/monge.mjs";
import { ataquesPorTurno, REGRAS_DA_WIKI } from "../module/roll20/ataques-por-turno.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
const daClasse = cat.classes.flatMap((c) => c.talentos);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const sincronizar = (s, condicoes = null) => {
  const f = new FichaRoll20(s); aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 0, car: 0, sab: f.numero("sab_mod") } }));
  aplicar(s, sincronizacaoDoDesarmado(s, op, { for: f.numero("for_mod"), des: f.numero("des_mod") }));
  return aplicar(s, sincronizacaoDeModificadores(s, op, condicoes, { ...cat, pvMax: new FichaRoll20(s).numero("pv_max") }));
};
const idDe = (s, x) => Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === `monge:${x}`)?.[0];
const ens = (s, x) => idDe(s, `ensinamentos-do-monasterio:${x}`);
const classe = (nome, nivel, bba = "0.75") => ({ ordem: 1, xclass_nome: nome, xclasse_nivel: nivel, xclasse_bba: bba, xclasse_pv: "4" });
/** Monge com FOR 14, DES 18, SAB 20 (+5). */
function montar(nivel, lista = [], mais = {}) {
  const s = { for_valor: 14, des_valor: 18, sab_valor: 20, pv: 50, rep_mods: {}, rep_talento: {}, rep_arma: {}, rep_class: { a: classe("Monge", nivel) }, ...mais };
  lista.forEach((x, i) => { const t = daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  return sincronizar(sincronizar(s));
}
const punho = (s) => { const f = new FichaRoll20(s), a = abaDeAtaques(s, f, { catalogo: cat }).armas.find((x) => x.desarmado); return { ...a, atq: Number(a.ataque), dado: /^\d*d\d+/.exec(a.dano)[0], fixo: Number(/[+]\d+$/.exec(a.dano)?.[0] ?? 0) }; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const ligar = (s, id) => sincronizar(aplicar(s, ligarOpcao(s, id, true)));
const defesas = (s, soValendo = true) => { const f = new FichaRoll20(s); return efeitosDeDefesa(s, (h) => f.numero(`${h}_mod`), cat).filter((e) => e.grupo === "re" && (!e.quando || !soValendo)).map((e) => e.valor); };
const item = (nome, valor = "") => ({ rep_itens: { i: { xitem_nome: nome, xitem_tipo: "itemMagico", xitem_equipado: true, xitem_vaga: "item1", xitem_valor: valor, ordem: 1 } } });

/* ---------- Níveis: dado, Chi e Ensinamentos entram sozinhos ---------- */
for (const [n, dado, quantos] of [[1, "1d6", 2], [4, "1d6", 4], [5, "1d8", 4], [8, "1d8", 6], [10, "1d10", 6], [12, "1d10", 8], [15, "1d12", 8], [16, "1d12", 10], [20, "2d8", 10]]) {
  const s = montar(n), chi = s.rep_talento[idDe(s, "ensinamento-monasterio")];
  assert.deepEqual([punho(s).dado, chi.xtal_reserva, chi.usos_atual], [dado, String(n), n], `${n}º nível`);
  assert.equal(Object.values(s.rep_talento).filter((t) => ensinamentoDa(t.xtal_opcao)).length, quantos, `ensinamentos no ${n}º`);
  assert.deepEqual(Object.keys(sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 0, car: 0, sab: 5 } })), [], "nada muda na segunda vez");
  assert.equal(montarProgressao(s, cat).pendentes >= 0, true);
}
{ // Sobe e desce de nível; o dado acompanha, e o que o jogador mudou fica
  const s = montar(16), [id] = Object.keys(s.rep_arma); s.rep_arma[id].xarma_nome = "Punho de Ferro"; s.rep_class.a.xclasse_nivel = 20; sincronizar(s);
  assert.deepEqual([s.rep_arma[id].xarma_nome, s.rep_arma[id].xarma_dano, Object.keys(s.rep_arma).length], ["Punho de Ferro", "2d8", 1]);
  s.rep_class.a.xclasse_nivel = 3; sincronizar(s); assert.equal(s.rep_arma[id].xarma_dano, "1d6"); assert.ok(!ens(s, "explosao-de-chi") && ens(s, "chute-do-sol-nascente"));
  assert.equal(s.rep_arma[id].xarma_hab_ataque, "@{des_mod}", "ataca com o melhor entre FOR e DES"); s.rep_arma[id].xarma_hab_ataque = ""; sincronizar(s); assert.equal(s.rep_arma[id].xarma_hab_ataque, "", "a escolha do jogador fica");
  s.rep_class.a.xclass_nome = "Guerreiro"; sincronizar(s); assert.equal(Object.keys(s.rep_arma).length, 0, "sem a classe nem o talento, sai");
}
{ // Linha criada à mão antes desta versão: a ficha passa a cuidar dela, sem duplicar
  const s = montar(10, [], { rep_arma: { m: { ordem: 1, xarma_nome: "Ataque Desarmado", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2 } } });
  assert.deepEqual([Object.keys(s.rep_arma), s.rep_arma.m.xarma_dano, s.rep_arma.m.xarma_origem], [["m"], "1d10", "desarmado"]);
}
assert.equal(dadoDesarmado(montar(1, ["Ataque Desarmado Aprimorado"], { rep_class: { a: classe("Guerreiro", 12, "1") } })), "1d6", "o talento sozinho dá 1d6");

/* ---------- Custo: Foco Espiritual e Chute do Sol Nascente ---------- */
{
  const s = montar(16), custo = (x) => usoDaOpcao(s, ens(s, x), cat).custo, foco = s.rep_talento[idDe(s, "foco-espiritual")];
  assert.deepEqual(["investida-do-touro", "rajada-de-golpes", "danca-da-garca", "olho-do-tigre", "explosao-de-chi"].map(custo), [1, 2, 3, 4, 5]);
  foco.xtal_textos = "Rajada de Golpes|Rajada de Golpes|Rajada de Golpes|Explosão de Chi"; assert.deepEqual([custo("rajada-de-golpes"), custo("explosao-de-chi"), custo("danca-da-garca")], [0, 4, 3], "repetido soma, mínimo 0");
  s.rep_talento[ens(s, "chute-do-sol-nascente")].xtal_ativa = true; assert.deepEqual([custo("rajada-de-golpes"), custo("explosao-de-chi")], [0, 3]);
}

/* ---------- Ataque desarmado ---------- */
{
  const s = montar(16, ["Movimentos Contínuos", "Toque Místico"]), sem = montar(16), chi = s.rep_talento[idDe(s, "ensinamento-monasterio")];
  assert.deepEqual([punho(s).atq - punho(sem).atq, punho(s).fixo - punho(sem).fixo], [3, 3]); assert.match(bonusDeArma(s, Object.values(s.rep_arma)[0]).texto, /Toque Místico/);
  const espada = { xarma_nome: "Espada longa", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8" }; assert.equal(bonusDeArma(s, espada).ataque, 0, "só no ataque desarmado");
  chi.xtal_estado = "3||rajada-de-golpes,rastejar-da-serpente"; assert.equal(punho(s).atq - punho(sem).atq, 3); chi.xtal_estado = "3||rajada-de-golpes,rajada-de-golpes"; assert.equal(punho(s).atq, punho(sem).atq, "repetiu: perde");
  sem.rep_talento[ens(sem, "garras-do-dragao")].xtal_ativa = true; assert.equal(punho(sem).dado, "2d10", "1d12 duas categorias acima");
  sem.rep_talento[ens(sem, "pontos-de-pressao")].xtal_estado = "1/4/0/0/"; assert.equal(punho(sem).critico, "18-20/x4"); assert.match(punho(sem).noBotao, /Pontos de Pressão/);
  sem.rep_talento[ens(sem, "pontos-de-pressao")].xtal_estado = "?/4/0/0/"; assert.equal(punho(sem).critico, "18-20/x4", "continua valendo até encerrar");
}
{ // Explosão de Chi: +6 nos seis atributos
  const s = montar(16), antes = ["for", "des", "con", "int", "sab", "car"].map((a) => num(s, `${a}_mod`)); ligar(s, ens(s, "explosao-de-chi")); assert.deepEqual(["for", "des", "con", "int", "sab", "car"].map((a) => num(s, `${a}_mod`) - antes[["for", "des", "con", "int", "sab", "car"].indexOf(a)]), [3, 3, 3, 3, 3, 3]);
}
{ // Amuleto: no desarmado e na arma natural, sem dobrar com a linha à mão; Golpes da Tempestade
  const s = montar(5, [], item("Amuleto dos punhos poderosos", "3")), sem = montar(5); assert.deepEqual([punho(s).atq - punho(sem).atq, punho(s).fixo - punho(sem).fixo], [3, 3]);
  for (const m of Object.values(s.rep_mods)) if (String(m.xmod_origem).startsWith("item:i")) m.xmod_equip = true; assert.equal(punho(s).atq - punho(sem).atq, 3, "entre itens vale o maior");
}
{ // Cinto do monge: dado cinco níveis acima e limite da CA; quem não é monge fica como um de 5º
  const s = montar(3, [], item("Cinto do monge")), sem = montar(3); assert.equal(punho(s).dado, "1d8"); assert.deepEqual([num(sem, "ca") + 2, punho(sem).dado], [num(s, "ca"), "1d6"], "SAB +5: limite 3 vira 8");
  const g = montar(1, [], { ...item("Cinto do monge"), rep_class: { a: classe("Mago", 1, "0.5") } }), gs = montar(1, [], { rep_class: { a: classe("Mago", 1, "0.5") } }); assert.deepEqual([punho(g).dado, num(g, "ca") - num(gs, "ca")], ["1d8", 5]);
}

/* ---------- Defender, RE e outros talentos ---------- */
{
  const s = montar(20, ["Voe como uma Borboleta", "Ascenção"]), f = idDe(s, "forca-interior"), ca = num(s, "ca"), ref = num(s, "reflexo"), vontade = num(s, "vontade");
  assert.equal(s.rep_talento[idDe(s, "ensinamento-monasterio")].xtal_reserva, "40"); assert.deepEqual([defesas(s), defesas(s, false).sort((a, b) => a - b)], [[], [10, 15]]);
  sincronizar(s, ["defendendo"]); assert.deepEqual([num(s, "ca") - ca, num(s, "reflexo") - ref, num(s, "vontade") - vontade, defesas(s)], [4, 4, 0, [10]]);
  s.rep_talento[f].xtal_ativa = true; assert.deepEqual(defesas(s).sort((a, b) => a - b), [10, 15], "Força Interior com Ascenção: 3 vezes a SAB"); sincronizar(s, []); assert.equal(num(s, "ca"), ca); assert.deepEqual(defesas(s), [15]);
  assert.deepEqual([5, 6, 11].map((n) => alcancesDoSentir(montar(n)).length), [1, 2, 3]);
  const d = montar(8, ["Expelir a Dor", "Ao Chão"]); assert.deepEqual([curaDaDor(d, 2, 1, { sab: 5, metade: 4 }), curaDaDor(d, 0, 2, { sab: 5, metade: 4 }), curaDaDor(d, 1, 5, { sab: 5, metade: 4 }), curaDaDor(montar(5, ["Expelir a Dor"]), 0, 3, { sab: 5, metade: 2 })], [9, 0, 18, 5]);
  assert.deepEqual([bonusDaManobra(d, "Derrubar"), bonusDaManobra(d, "Empurrar"), bonusDaManobra({ ...d, tamanho: "-1" }, "Agarrar")], [[["Ao Chão", 4]], [], [["Tamanho (manobra)", 4], ["Ao Chão", 4]]]);
  assert.equal(quadroDoMonge(montar(5, [], { rep_class: { a: classe("Guerreiro", 5, "1") } })), null);
  const q = quadroDoMonge(montar(20, ["Auto-Perfeição", "Ao Chão", "Lutador Elusivo", "Karma Bom"])); assert.equal(q.habilidades.filter((h) => /com 15/.test(h.nome)).length, 3); assert.equal(q.reacoes.length, 0, "reações só depois de Defender"); assert.equal(q.ensinamentos.length, 10);
}

/* ---------- Ataques por turno ---------- */
{
  const arma = (nome, mais = {}) => ({ xarma_nome: nome, xarma_tipo: "@{ataque_cac}", ...mais }), conta = (armas, bba, talentos = {}) => { const t = ataquesPorTurno({ rep_arma: armas, rep_talento: talentos }, bba); return [t.base, ...t.variantes.map((v) => `${v.nome} ${v.total}`)]; };
  assert.deepEqual([0, 5, 6, 11, 12, 18, 20].map((b) => conta({}, b)[0]), [1, 1, 2, 2, 3, 4, 4]);
  assert.deepEqual(conta({ a: arma("Garras") }, 6), [2, "com arma natural 3"], "exemplo do usuário: BBA 6 e arma natural, 3 ataques");
  assert.deepEqual(conta({ a: arma("Garras") }, 6, { r: { nome: "Rasgar a Carne" } }), [2, "com arma natural 4"]);
  assert.deepEqual(conta({ a: arma("Adaga") }, 6), [2, "com duas armas 3"]); assert.deepEqual(conta({ a: arma("Machado grande"), b: arma("Arco longo", { xarma_tipo: "@{ataque_dis}" }) }, 6), [2]);
  assert.deepEqual(conta({ a: arma("Ataque Desarmado", { xarma_origem: "desarmado" }) }, 6), [2, "com duas armas 3"], "dois punhos"); assert.deepEqual(conta({ a: arma("Ataque Desarmado", { xarma_origem: "desarmado" }), b: arma("Espada longa") }, 6), [2, "com duas armas 3"]);
  assert.match(ataquesPorTurno({ rep_arma: { a: arma("Adaga") } }, 6).variantes[0].dica, /só o dado/); assert.equal(ataquesPorTurno({ rep_arma: { a: arma("Adaga") }, rep_talento: { c: { nome: "Combater com Duas Armas Aprimorado" } } }, 6).variantes[0].soDado, false);
  assert.deepEqual([arma("Garra Feroz"), arma("Garras"), arma("Mordida"), arma("Serpentes", { xarma_origem: "raca:medusas:Serpentes" })].map(ehNatural), [false, true, true, true]);
  // Os atalhos apontam para regras que existem no site
  const site = ["../../../src/data/combate.ts", "../../../src/pages/combate/index.astro"].map((a) => fs.readFileSync(new URL(a, import.meta.url), "utf8")).join("\n");
  for (const [id] of REGRAS_DA_WIKI.flatMap(([, l]) => l)) assert.match(site, new RegExp(`id["']?[:=]\\s*["']${id}["']`), id);
}
console.log("classe-monge: ok");
