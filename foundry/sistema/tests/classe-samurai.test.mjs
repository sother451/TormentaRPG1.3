/** Samurai inteiro: níveis 1 a 20, Armas Ancestrais, Kiai, técnicas, talentos e multiclasse (regras confirmadas em 29/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { ligarOpcao, usoDaOpcao } from "../module/roll20/opcoes-de-classe.mjs";
import { atualizacaoDeTexto, blocosDeEscolha, bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades, talentoPorId } from "../module/roll20/progressao.mjs";
import { bonusAncestral, comLaminaCega, macroDeSeisAtaques, quadroDoSamurai, quantasDoFluir, rodadaDoSamurai, sincronizacaoDasAncestrais, tecnicaDa, tecnicasPorRodada } from "../module/roll20/samurai.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { abaDeAtaques } from "../module/roll20/aba-ataques.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { executarMacro, macroDeArma } from "../module/roll20/macro.mjs";
import { FICHA } from "../module/roll20/campos.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
const daClasse = cat.classes.find((c) => c.id === "samurai").talentos;
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const T = "opcao:samurai:tecnicas-do-bushido:";
const sincronizar = (s) => {
  const f = new FichaRoll20(s); aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 0, car: 0, sab: f.numero("sab_mod") } }));
  aplicar(s, sincronizacaoDasAncestrais(s, op)); return aplicar(s, sincronizacaoDeModificadores(s, op, null, { ...cat, pvMax: new FichaRoll20(s).numero("pv_max") }));
};
const idDe = (s, x) => Object.entries(s.rep_talento).find(([, t]) => t.xtal_concedido === `samurai:${x}`)?.[0];
/** Samurai com FOR 18, DES 14, SAB 20 (+5) e as armas escolhidas; talentos pelo nome ou pelo id da técnica (t0, t1...). */
function montar(nivel, lista = [], { armas = "Katana|Wakizashi|Arco longo", ...mais } = {}) {
  const s = { for_valor: 18, des_valor: 14, sab_valor: 20, pv: 50, rep_mods: {}, rep_talento: {}, rep_arma: {}, rep_class: { a: { ordem: 1, xclass_nome: "Samurai", xclasse_nivel: nivel, xclasse_bba: "1", xclasse_pv: "5" } }, ...mais };
  lista.forEach((x, i) => { const t = x.startsWith("opcao:") ? talentoPorId(cat, x) : daClasse.find((y) => y.nome === x) ?? cat.talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`) }; });
  sincronizar(s); s.rep_talento[idDe(s, "arma-ancestrai")].xtal_textos = armas; return sincronizar(s);
}
const carta = (s, nome) => { const f = new FichaRoll20(s), a = abaDeAtaques(s, f, { catalogo: cat }).armas.find((x) => x.nome === nome); return { ...a, atq: Number(a.ataque), fixo: Number(/[+]\d+$/.exec(a.dano)?.[0] ?? 0) }; };
const ligar = (s, id, estado = "") => { aplicar(s, ligarOpcao(s, id, true)); s.rep_talento[id].xtal_estado = estado; return sincronizar(s); };
const num = (s, ...campos) => { const f = new FichaRoll20(s); return campos.map((c) => f.numero(c)); };
const defesas = (s) => { const f = new FichaRoll20(s); return efeitosDeDefesa(s, (h) => f.numero(`${h}_mod`), cat).filter((e) => e.grupo !== "imune" && !e.quando).map((e) => `${e.grupo} ${e.valor} ${e.tipo}`); };

/* ---------- Níveis: bônus da arma, usos, energia, Kiai e SAB em Iniciativa e Intimidação ---------- */
for (const [n, magico, energia, kiai] of [[1, 1, 3, 0], [4, 1, 3, 2], [8, 2, 6, 2], [12, 3, 9, 4], [16, 4, 12, 4], [20, 5, 15, 6]]) {
  const s = montar(n), sem = structuredClone(s), katana = Object.values(s.rep_arma).find((a) => a.xarma_nome === "Katana");
  assert.equal(Object.keys(s.rep_arma).length, 3, "as três armas entram na ficha");
  assert.equal(bonusAncestral(s), magico, `+${magico} no ${n}º`);
  for (const a of Object.values(sem.rep_arma)) a.xarma_origem = "";
  const [com, base] = [carta(s, "Katana"), carta(sem, "Katana")];
  assert.deepEqual([com.atq - base.atq, com.fixo - base.fixo], [magico, magico], `ataque e dano da ancestral no ${n}º`);
  assert.deepEqual([com.ancestral, com.doInventario, katana.xarma_critico, katana.xarma_dano], [true, false, 19, "1d10"]);
  assert.equal(s.rep_talento[idDe(s, "arma-ancestrai")].xtal_reserva, String(magico), "refletir: um uso por marco");
  assert.equal(s.rep_talento[idDe(s, "mente-sobre-corpo")].xtal_reserva, String(energia));
  if (n >= 2) {
    const id = idDe(s, "grito-kiai"); assert.equal(s.rep_talento[id].usos_atual, 6, "1 + SAB por dia");
    ligar(s, id, "1"); assert.deepEqual([carta(s, "Katana").atq - com.atq, carta(s, "Katana").fixo - com.fixo, carta(s, "Arco longo").atq - carta(sem, "Arco longo").atq], [kiai, kiai, kiai + magico], `Kiai no ${n}º`);
    assert.match(bonusDeArma(s, katana).texto, n >= 18 ? /até 20 de RD/ : n >= 10 ? /até 10 de RD/ : /^$/);
  }
}
{
  const [ini6, int6] = num(montar(6), "iniciativa", "intimidacao"), [ini7, int7] = num(montar(7), "iniciativa", "intimidacao"), [ini11] = num(montar(11), "iniciativa"), [ini10] = num(montar(10), "iniciativa");
  assert.equal(int7 - int6, 5, "Olhar Assustador: SAB em Intimidação"); assert.equal(ini7, ini6); assert.equal(ini11 - ini10, 5, "Clareza de Batalha: SAB na Iniciativa");
}

/* ---------- Armas Ancestrais: trocar, renomear, apagar, texto antigo e o menu ---------- */
{
  const s = montar(5), id = idDe(s, "arma-ancestrai"), arma = (n) => Object.entries(s.rep_arma).find(([, a]) => a.xarma_origem === `ancestral:${n}`);
  arma(0)[1].xarma_nome = "Vento do Norte"; sincronizar(s); assert.equal(arma(0)[1].xarma_nome, "Vento do Norte"); assert.equal(carta(s, "Vento do Norte").atq, carta(s, "Wakizashi").atq);
  aplicar(s, atualizacaoDeTexto(s, id, 0, "Machado de Batalha")); sincronizar(s); assert.deepEqual([arma(0)[1].xarma_nome, arma(0)[1].xarma_critico], ["Vento do Norte", 20], "o nome do jogador fica");
  delete s.rep_arma[arma(1)[0]]; sincronizar(s); assert.equal(arma(1)[1].xarma_nome, "Wakizashi", "apagada volta");
  aplicar(s, atualizacaoDeTexto(s, id, 2, "")); sincronizar(s); assert.equal(arma(2), undefined);
  assert.equal(Object.keys(sincronizacaoDasAncestrais(s, op)).length, 0, "nada a fazer duas vezes");
  const bloco = blocosDeEscolha(s, id, cat)[0]; assert.deepEqual([bloco.modo, bloco.max, bloco.pendentes], ["lista", 3, 1]);
  const q = quadroDoSamurai(s, () => ({ custo: 1 })); assert.deepEqual(q.escolher.campos.map((c) => c.indice), [2]);
  assert.equal(Object.keys(montar(1, [], { armas: "katana do avô" }).rep_arma).length, 1, "texto antigo com o nome da arma vale");
}

/* ---------- Refletir e Decisão ---------- */
{
  const s = montar(6), [fort, perc] = num(s, "fortitude", "percepcao");
  ligar(s, idDe(s, "arma-ancestrai")); assert.deepEqual(num(s, "fortitude", "percepcao"), [fort + 5, perc + 5]);
  ligar(s, idDe(s, "decisao-ancestrai")); assert.deepEqual(num(s, "fortitude", "percepcao"), [fort + 5, perc + 10], "as duas somam");
  aplicar(s, ligarOpcao(s, idDe(s, "arma-ancestrai"), false)); aplicar(s, ligarOpcao(s, idDe(s, "decisao-ancestrai"), false)); assert.deepEqual(num(sincronizar(s), "fortitude", "percepcao"), [fort, perc]);
}

/* ---------- Técnicas ---------- */
for (const o of opcoes.samurai["tecnicas-do-bushido"]) { const id = talentoPorId(cat, `${T}${o.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ /g, "-")}`)?.id.slice(6); assert.ok(id && tecnicaDa(id).faz, `${o.nome} tem regra`); }
{
  const s = montar(17, ["ossos-da-montanha", "sabedoria-das-eras", "fluir-dos-rios", "ouvir-o-ar", "instancia-do-gigante", "sem-mente", "ventos-de-aco"].map((x) => T + x)), antes = num(s, "ca", "deslocamento_total", "percepcao"), katana = carta(s, "Katana");
  assert.deepEqual(defesas(s), []); assert.equal(katana.critico, "19-20/x2");
  ligar(s, "t0", "3"); ligar(s, "t1", "3"); ligar(s, "t2", "10"); ligar(s, "t3", "10"); assert.deepEqual(defesas(s), ["rd 5 mágica"]); assert.deepEqual(num(s, "ca", "deslocamento_total", "percepcao"), [antes[0] + 5, antes[1] + 6, antes[2] + 4]);
  ligar(s, "t4", "10"); ligar(s, "t5", "3"); const c = carta(s, "Katana"); assert.equal(c.critico, "18-20/x3"); assert.match(c.dano, /^1d12/, c.dano);
  s.rep_talento.t6.xtal_estado = "1/1/0"; assert.match(carta(s, "Katana").noBotao, /Ventos de Aço/);
  // Três rodadas depois, só as de um minuto continuam
  for (let r = 0; r < 3; r++) { const { mudar, terminam } = rodadaDoSamurai(s); assert.equal(terminam.length, r === 2 ? 3 : 0); for (const [id, v] of Object.entries(mudar)) s.rep_talento[id].xtal_estado = v; for (const [id] of terminam) { aplicar(s, ligarOpcao(s, id, false)); s.rep_talento[id].xtal_estado = ""; } }
  sincronizar(s); assert.deepEqual(defesas(s), []); assert.deepEqual(num(s, "ca", "deslocamento_total"), [antes[0], antes[1] + 6]); assert.equal(s.rep_talento.t2.xtal_estado, "7");
}
{
  const s = montar(20, [`${T}andorinha-reversa`, `${T}o-tempo-fica-parado`]); assert.deepEqual([s.rep_talento.t0.xtal_reserva, s.rep_talento.t0.usos_atual, s.rep_talento.t1.xtal_reserva], ["1", 1, "1"]);
  const q = quadroDoSamurai(s, (id) => usoDaOpcao(s, id, cat), abaDeAtaques(s, new FichaRoll20(s), { catalogo: cat }).armas);
  assert.equal(q.especiais.length, 2); assert.match(q.especiais[0].armas[0].numeros, /3 × \(1d10\+/); assert.equal(q.tecnicas.length, 0, "as especiais têm quadro próprio");
}

/* ---------- Talentos ---------- */
assert.deepEqual(defesas(montar(15, ["Virtude de Honra"])), ["re 4 todas"]); assert.deepEqual(defesas(montar(15, ["Virtude de Honra"], { armas: "" })), [], "sem arma ancestral, sem RE");
{
  const [sem, com, arcos, agua] = [montar(12), montar(12, ["Foco"]), montar(12, ["Movimentos Lentos"]), montar(12, ["Água sob a Ponte"])];
  assert.deepEqual([carta(com, "Arco longo").atq - carta(sem, "Arco longo").atq, carta(com, "Arco longo").fixo - carta(sem, "Arco longo").fixo, carta(com, "Katana").atq - carta(sem, "Katana").atq], [3, 3, 0], "SAB +5 no lugar de DES +2");
  assert.deepEqual([carta(sem, "Arco longo").critico, carta(arcos, "Arco longo").critico, carta(arcos, "Katana").critico], ["20/x3", "17-20/x3", "19-20/x2"]); assert.equal(carta(agua, "Katana").critico, "18-20/x3");
  sem.rep_talento.p = { ordem: 99, nome: "Golpe Racha-Pedra", xtal_estado: "17" }; assert.equal(carta(sem, "Katana").fixo - carta(montar(12), "Katana").fixo, 17); assert.equal(carta(sem, "Arco longo").fixo, carta(montar(12), "Arco longo").fixo, "só corpo a corpo");
}
{
  const s = montar(20, ["Um com os Ancestrais"], { armas: "Katana|Wakizashi|Arco longo|Adaga|Lança" }); assert.deepEqual([bonusAncestral(s), Object.keys(s.rep_arma).length, num(s, "sab_mod")[0]], [10, 5, 7]);
  assert.equal(Object.keys(montar(20, [], { armas: "Katana|Wakizashi|Arco longo|Adaga|Lança" }).rep_arma).length, 3);
  const u = montar(20, ["União do Corpo e Espada"]); assert.deepEqual([u.rep_talento[idDe(u, "mente-sobre-corpo")].xtal_reserva, tecnicasPorRodada(u), tecnicasPorRodada(s)], ["40", 5, 1]);
  assert.deepEqual([4, 12, 20].map((n) => quantasDoFluir(montar(n))), [1, 2, Infinity]);
}

/* ---------- Rolagens: Lâmina Cega, crítico certo, três vezes e seis ataques ---------- */
const inicial = FICHA.repetiveis.arma.salvos.macro_texto.inicial;
/** Rola como o Foundry: `d20` é o natural; os outros dados dão 4. */
const rolador = (d20) => async (f) => {
  const grupo = /^\{\s*(-?\d+), -9999\}cs>=\s*(-?\d+)$/.exec(f.trim());
  if (grupo) return { total: [Number(grupo[1]), -9999].filter((x) => x >= Number(grupo[2])).length, formula: f, naturais: [] };
  const maior = /^\{(.+),1\}dl1$/.exec(f.trim()); if (maior) return { total: Math.max(Number(maior[1]), 1), formula: f, naturais: [] };
  const naturais = [], dados = [];
  const conta = f.replace(/(\d*)d(\d+)(?:cs[<>=]*\d+)?/g, (_, q, faces) => { const v = faces === "20" ? d20 : 4, n = Number(q) || 1; naturais.push(...Array(n).fill(v)); dados.push({ total: v * n, resultados: Array(n).fill(v) }); return String(v * n); }).replace(/floor/g, "Math.floor").replace(/max\(/g, "Math.max(").replace(/Math\.Math/g, "Math");
  return { total: Function(`return (${conta})`)(), formula: f, naturais, dados };
};
const rolar = (s, nome, d20, mais = {}, texto = "") => {
  const f = new FichaRoll20(structuredClone(s), { nome: "Valen" }), [id, a] = Object.entries(s.rep_arma).find(([, x]) => x.xarma_nome === nome);
  const ajuste = { ...bonusDeArma(s, a, (h) => f.numero(`${h}_mod`)), habilidade: a.xarma_habilidade, critico: a.xarma_critico, multiplicador: a.xarma_multiplicador, danoDaArma: a.xarma_dano, ...mais };
  return executarMacro(macroDeArma(inicial, a.xarma_tipo, ajuste) + texto, f, f.linha("arma", id), comLaminaCega(s, rolador(d20)));
};
{
  const s = montar(8), c = carta(s, "Katana"), dano = 4 + c.fixo;
  let r = await rolar(s, "Katana", 10); assert.deepEqual([r.rolagens[0].total, r.rolagens[5].total], [10 + c.atq, dano], "o cartão e a rolagem batem");
  r = await rolar(s, "Katana", 19); assert.equal(r.rolagens[5].total, 2 * dano);
  r = await rolar(s, "Katana", 5, { sempreCritico: true }); assert.equal(r.rolagens[5].total, 2 * dano, "Ataque do Vácuo");
  for (const [d, vezes] of [[10, 3], [19, 6]]) { r = await rolar(s, "Katana", d, {}, "{{Dano final: 3 vezes=[[3 * ($[[5]] + $[[6]])]]}}"); assert.equal(r.rolagens[7].total, vezes * dano, "crítico primeiro, depois três vezes"); }
  const foco = montar(8, ["Foco"]), arco = carta(foco, "Arco longo"); r = await rolar(foco, "Arco longo", 10); assert.deepEqual([r.rolagens[0].total, r.rolagens[5].total], [10 + arco.atq, 4 + arco.fixo], "Foco na rolagem");
  const cega = montar(20, ["Lâmina Cega"]), cc = carta(cega, "Katana");
  for (const [d, atq, vezes] of [[1, 20, 2], [2, 20, 2], [3, 3, 1]]) { r = await rolar(cega, "Katana", d); assert.deepEqual([r.rolagens[0].total, r.rolagens[5].total], [atq + cc.atq, vezes * (4 + cc.fixo)], `natural ${d}`); }
  // Seis ataques numa mensagem, sem e com dano extra
  for (const extra of ["0", "2d6"]) {
    const x = structuredClone(s), [id, a] = Object.entries(x.rep_arma).find(([, y]) => y.xarma_nome === "Katana"), f = new FichaRoll20(x); a.xarma_extra = extra;
    const texto = macroDeSeisAtaques(macroDeArma(inicial, a.xarma_tipo, { ...bonusDeArma(x, a), critico: 19, multiplicador: 2, danoDaArma: a.xarma_dano }), "O Tempo Fica Parado", "Katana", { extraDaArma: extra }), f2 = new FichaRoll20(x), t = await executarMacro(texto, f2, f2.linha("arma", id), rolador(10));
    assert.equal(t.rolagens.length, extra === "0" ? 36 : 42); const linhas = t.html.match(/Ataque \d:.*?<\/tr>/gs); assert.equal(linhas.length, 6); assert.ok(f);
    for (const l of linhas) { const valores = [...l.matchAll(/>(\d+)<\/span>/g)].map((m) => Number(m[1])); assert.deepEqual(valores, [10 + c.atq, dano, ...(extra === "0" ? [] : [8])]); }
  }
}

/* ---------- Multiclasse: Guerreiro e Bárbaro ---------- */
{
  const s = montar(5, ["Especialização em Arma"]), id = Object.keys(s.rep_arma)[0], antes = carta(s, "Katana").atq; s.rep_arma[id].xarma_especializada = true; assert.equal(carta(s, "Katana").atq - antes, 1, "talento de combate soma com o item");
  s.rep_class.b = { ordem: 2, xclass_nome: "Guerreiro", xclasse_nivel: 5, xclasse_bba: "1", xclasse_pv: "5" }; sincronizar(s); assert.equal(bonusAncestral(s), 2, "só o nível de Samurai");
  assert.equal(quadroDoSamurai(montar(1), () => null).habilidades.length, 1); assert.equal(quadroDoSamurai({ rep_class: {}, rep_talento: {} }, () => null), null);
}
console.log("classe-samurai: ok");
