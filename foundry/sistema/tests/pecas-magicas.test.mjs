/* Armas, armaduras e escudos mágicos prontos. Rodar: node tests/pecas-magicas.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { textoDasBases } from "../ferramentas/pecas-base.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { acuidadeDaArma, bonusDeArma, resumoDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { defesaDaFicha } from "../module/roll20/armadura.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { atualizacaoDeEquipar, linhaDeInventario } from "../module/roll20/inventario.mjs";
import { macroDeArma } from "../module/roll20/macro.mjs";
import { semMarcas } from "../module/roll20/conta.mjs";
import * as itens from "../module/roll20/itens-magicos.mjs";
import * as pecas from "../module/roll20/pecas-magicas.mjs";

const ler = (nome) => JSON.parse(readFileSync(new URL(`../data/${nome}.json`, import.meta.url)));
const magicos = ler("itens-magicos"), armaduras = ler("armaduras");
const linha = (nome, mais = {}) => ({ ...linhaDeInventario([...magicos, ...armaduras].find((i) => i.name === nome)), ...mais });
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
/** O que o ator faz depois de cada mudança. */
function sincronizar(s) {
  for (let i = 0; i < 20; i++) {
    const u = { ...itens.sincronizacaoDeVagas(s, op), ...itens.sincronizacaoDasPecas(s, op), ...sincronizacaoDeModificadores(s, op) };
    if (!Object.keys(u).length) return s;
    aplicar(s, u);
  }
  throw new Error("a sincronização não para");
}
const equipar = (s, id, sim = true) => sincronizar(aplicar(s, atualizacaoDeEquipar(s, id, sim, op)));
const novo = (rep_itens, mais = {}) => ({ for_valor: 10, des_valor: 10, con_valor: 10, int_valor: 10, sab_valor: 10, car_valor: 10, rep_itens, ...mais });
const com = (nome, mais = {}, naLinha = {}) => equipar(novo({ x: linha(nome, naLinha) }, mais), "x");
const armas = (s) => Object.values(s.rep_arma ?? {});
const arma = (s) => { const [a] = armas(s); const r = bonusDeArma(s, a); return [r.ataque, r.dano, a.xarma_dano, a.xarma_critico, a.xarma_multiplicador, r.extras.map(([, v]) => v).join("+")]; };
const armadura = (s) => [s.armadura_ca, s.armadura_max_des, s.armadura_penalidade, s.armadura_type];
const devoto = (reino, nivel) => ({ divindade: reino, rep_class: { a: { xclass_nome: "Guerreiro", xclasse_nivel: nivel } }, rep_talento: { d: { nome: "Devoto" } } });
const igual = assert.deepEqual;

/* A tabela de bases acompanha o compêndio; toda arma, armadura e escudo do compêndio tem regra, e vice-versa */
assert.equal(readFileSync(new URL("../module/roll20/pecas-base.mjs", import.meta.url), "utf8").replace(/\r\n/g, "\n"), textoDasBases(), "rode node ferramentas/pecas-base.mjs");
igual(Object.keys(pecas.ARMAS_MAGICAS).filter((k) => !/^(cajado|varinha)-/.test(k)).sort(), [...itens.CATEGORIAS_DE_ITEM.arma].sort());
igual(Object.keys(pecas.PROTECOES_MAGICAS).sort(), [...itens.CATEGORIAS_DE_ITEM.armadura, ...itens.CATEGORIAS_DE_ITEM.escudo].sort());
{
  const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[ /]/g, "_");
  for (const i of magicos) for (const mais of [{}, ...["Sol", "Trapaça", "Guerra", "Honra", "Conhecimento"].map((r) => devoto(r, 11))]) {
    const l = linha(i.name);
    for (const e of pecas.pecaMagica(novo({}, mais), l)?.itens ?? []) assert.ok(FICHA.alvosDeModificador.includes(`${semAcento(e.alvo)}_outros`), `${i.name}: ${e.alvo}`);
  }
}

/* Armaduras: CA, Máx DES, penalidade e tipo */
/* Cajados e varinha que também são armas */
igual([arma(com("Cajado das Matas (Allihanna)"))[0], arma(com("Cajado das Matas (Allihanna)", devoto("Natureza", 11)))[0]], [1, 5]);
igual([armas(com("Varinha da Generosidade (Wynna)")).length, arma(com("Varinha da Generosidade (Wynna)", devoto("Magia", 5)))[0]], [0, 3]);
igual(armadura(com("Cota de malha élfica")), [5, 5, 0, "Leve"]);
igual(armadura(com("Couraça dos anões")), [5, 4, 0, "Média"]);
igual(armadura(com("Loriga segmentada da sorte")), [9, 0, -2, "Pesada"]);
igual(armadura(com("Armadura celestial")), [7, 8, 0, "Leve"]);
igual(armadura(com("Armadura da velocidade")), [10, 2, -2, "Média"]);
igual(armadura(com("Shorder")), [14, 0, 0, "Pesada"]);
{
  const s = com("Shorder"), f = new FichaRoll20(s);
  assert.equal(f.numero("for_mod"), 4); assert.equal(f.numero("resistencias_outros"), 4);
  igual(armas(s).map((a) => [a.xarma_nome, a.xarma_dano]), [["Maças afiadas de Shorder", "1d8"]]);
  // RD 10 do texto no lugar da metade da CA (7)
  igual(efeitosDeDefesa(s, () => 0).map((d) => [d.grupo, d.valor, d.tipo]), [["rd", 10, "mágica"]]);
  equipar(s, "x", false);
  igual([armas(s).length, s.armadura, s.armadura_ca, s.item1, Object.keys(s.rep_mods).length], [0, "", 0, "", 0]);
}
/* RD igual à metade do bônus na CA; escudo não dá */
igual(efeitosDeDefesa(com("Armadura das profundezas"), () => 0).map((d) => [d.valor, d.tipo]), [[5, "mágica"]]);
/* CA: armadura mágica soma com o anel; braçadeiras não somam com a armadura */
{
  const s = novo({ p: linha("Cota de malha élfica"), a: linha("Anel de proteção", { xitem_valor: "2" }), b: linha("Braçadeiras da armadura", { xitem_valor: "4" }) });
  const ca = () => { const f = new FichaRoll20(structuredClone(s)); return f.numero("ca_total") || f.numero("ca"); };
  const vazia = ca();
  equipar(s, "p"); equipar(s, "a");
  assert.equal(ca() - vazia, 7);
  equipar(s, "b");
  assert.equal(ca() - vazia, 7);
}
igual(efeitosDeDefesa(com("Escudo alado"), () => 0), []);
/* Conta como sem armadura: Destreza inteira, sem penalidade, e não desliga o que pede estar sem armadura */
{
  const s = com("Armadura Risonha", { des_valor: 20 }), d = defesaDaFicha(s);
  igual([d.ca, d.maxDes, d.penalidade, d.armadura], [14, null, 0, null]);
}
/* Escudos: o tipo vai no nome (Usar Escudos e Especialização em Escudo dependem dele) */
{
  const s = com("Escudo do sol");
  igual([s.escudo, s.escudo_ca, s.escudo_equip], ["Escudo do sol (pesado)", 6, true]);
  igual(efeitosDeDefesa(s, () => 0).map((d) => [d.grupo, d.valor, d.tipo]), [["re", 30, "fogo"]]);
  igual(armas(com("Escudo espinhoso")).map((a) => [a.xarma_tipo, a.xarma_critico]), [["@{ataque_dis}", 19]]);
}
/* Armadura de treinamento: escolhe a base */
{
  const s = com("Armadura de Treinamento");
  igual([s.armadura_ca, itens.itensDoInventario(s).x.aviso], [0, "Escolha a armadura base."]);
  s.rep_itens.x.xitem_base = "Couraça"; sincronizar(s);
  igual(armadura(s), [4, 4, 0, "Média"]);
  s.rep_itens.x.xitem_base = "Brunea"; sincronizar(s);
  igual(armadura(s), [3, 3, -1, "Média"]);
}
/* Uma armadura por vez, comum ou mágica; a mágica herda a vaga */
{
  const s = novo({ a: linha("Shorder"), b: linha("Cota de malha élfica"), c: linha("Couraça") });
  equipar(s, "a"); equipar(s, "b");
  igual([s.rep_itens.a.xitem_equipado, s.item1, s.item2 ?? "", s.armadura, armas(s).length], [false, "Cota de malha élfica", "", "Cota de malha élfica", 0]);
  equipar(s, "c");
  igual([s.rep_itens.b.xitem_equipado, s.item1, s.armadura, s.armadura_ca], [false, "", "Couraça", 4]);
  equipar(s, "b");
  igual([s.rep_itens.c.xitem_equipado, s.item1, s.armadura_ca], [false, "Cota de malha élfica", 5]);
}
/* Além do limite, a armadura vale como comum; volta quando abre vaga */
{
  const s = novo({ a: linha("Monóculo da Águia"), b: linha("Manto Cinzento"), c: linha("Braçadeiras Bélicas"), d: linha("Braçadeiras do arqueiro"), e: linha("Shorder") });
  for (const id of "abcde") equipar(s, id);
  igual([s.armadura_ca, efeitosDeDefesa(s, () => 0).length], [9, 0]);
  equipar(s, "a", false);
  assert.equal(s.armadura_ca, 14);
}
/* O número que o jogador muda na ficha fica */
{
  const s = com("Armadura de Treinamento", {}, { xitem_base: "Couraça" });
  s.armadura_max_des = 6; s.rep_itens.x.xitem_base = "Brunea"; sincronizar(s);
  igual(armadura(s), [3, 6, -1, "Média"]);
}
/* Ficha antiga: armadura e ataque já feitos à mão não mudam nem se repetem */
{
  const s = sincronizar(novo({ a: linha("Shorder", { xitem_equipado: true }), e: linha("Espada Vorpal", { xitem_equipado: true }) },
    { armadura: "Shorder", armadura_ca: 12, armadura_equipado: true, rep_arma: { z: { xarma_nome: "Espada Vorpal", xarma_dano: "1d8" } } }));
  assert.equal(s.armadura_ca, 12);
  igual(armas(s).map((a) => a.xarma_nome).sort(), ["Espada Vorpal", "Maças afiadas de Shorder"]);
  assert.match(itens.itensDoInventario(s).a.aviso, /à mão/); assert.match(itens.itensDoInventario(s).e.aviso, /à mão/);
  equipar(s, "a", false); equipar(s, "a");
  assert.equal(s.armadura_ca, 14);
}

/* Armas: [ataque, dano, dado, crítico, multiplicador, extras] */
igual(arma(com("Lâmina Élfica")), [1, 0, "1d8", 18, 2, ""]);
igual(arma(com("Espada de Cavaleiro")), [1, 0, "1d10", 19, 2, "1d4"]);
igual(arma(com("Espada de Aço-Rubi")), [2, 0, "1d8", 18, 2, ""]);
igual(arma(com("Língua flamejante")), [1, 1, "1d8", 19, 2, "1d6"]);
igual(arma(com("Espada Vorpal")), [5, 5, "1d8", 17, 2, ""]);
igual(arma(com("Espada-Deus")), [6, 6, "2d12", 17, 2, ""]);
igual(arma(com("Holy Avenger")), [10, 10, "1d10", 19, 2, "4d6"]);
igual(arma(com("Arco de Tollon", { for_valor: 16 })), [1, 3, "1d8", 20, 3, ""]);
igual(arma(com("Arco de Tollon", { for_valor: 6 })), [1, 0, "1d8", 20, 3, ""]);
igual(arma(com("Masakkoulèv, Espada de Maddox")), [2, 0, "6d6+1d4+1", 19, 3, ""]);
assert.equal(armas(com("Rhumnam, Espada-Pistola")).length, 2);
igual(arma(com("Sabre da perfuração")), [2, 2, "1d8", 19, 1, ""]);
/* Espada da Sutileza: no furtivo o +1 vira +4 (não soma) */
{ const s = com("Espada da sutileza");
  igual(arma(s).slice(0, 2), [1, 1]);
  armas(s)[0].xarma_sit1 = true;
  igual(arma(s).slice(0, 2), [4, 4]);
  assert.match(bonusDeArma(s, armas(s)[0]).magica.nome, /\+4, ataque furtivo/); }
/* Conforme o usuário */
igual(arma(com("Espada Sagrada", { tendencia: "N" })), [1, 1, "1d8", 19, 2, ""]);
igual(arma(com("Espada Sagrada", { tendencia: "LB" })), [1, 1, "1d8", 19, 2, "3d6"]);
igual(arma(com("Martelo de arremesso anão", { raca: "Anões" })), [3, 3, "1d8", 20, 3, "1d8"]);
igual(arma(com("Vingadora sagrada", { tendencia: "LB", rep_class: { a: { xclass_nome: "Paladino", xclasse_nivel: 5 } } })), [5, 5, "1d8", 19, 2, "3d6"]);
igual(arma(com("Vingança de Khinlanas", { raca: "Elfos", car_valor: 14 })), [6, 8, "1d8", 20, 3, ""]);
igual(arma(com("Adaga Sorrateira (Hyninn)", devoto("Justiça", 11))), [1, 1, "1d4", 19, 2, ""]);
igual(arma(com("Adaga Sorrateira (Hyninn)", devoto("Trapaça", 5))), [3, 3, "1d4", 18, 2, ""]);
{
  const s = com("Adaga Sorrateira (Hyninn)", devoto("Trapaça", 10));
  s.rep_class.a.xclasse_nivel = 11; sincronizar(s);
  igual(arma(s), [5, 5, "1d4", 17, 2, ""]);
  assert.ok(acuidadeDaArma(s, armas(s)[0]).acuidade);
  const v = com("Sabre Vampírico"); assert.ok(acuidadeDaArma(v, armas(v)[0]).peloNome);
}
/* Formas trocam a arma; situações somam */
{
  const s = com("O Desbravador");
  igual(arma(s), [6, 6, "1d8", 20, 2, ""]);
  armas(s)[0].xarma_forma = "machado"; sincronizar(s);
  igual(arma(s), [6, 6, "1d8", 19, 3, ""]);
  armas(s)[0].xarma_sit1 = true;
  igual(arma(s), [8, 6, "1d8", 19, 3, "2d6"]);
  armas(s)[0].xarma_forma = ""; sincronizar(s);
  igual(arma(s), [8, 6, "1d8", 20, 2, "2d6"]);
  const j = com("Arco do juramento"); armas(j)[0].xarma_forma = "jurado"; sincronizar(j);
  igual(arma(j), [5, 5, "1d8", 20, 4, "2d6"]);
  const d = com("Florete do Duelo", { car_valor: 22 }); armas(d)[0].xarma_forma = "duelo";
  igual(arma(d).slice(0, 2), [6, 6]);
  const k = com("Kailash"); igual(arma(k), [3, 3, "1d6", 19, 2, "1d6"]);
  armas(k)[0].xarma_forma = "maca"; sincronizar(k); igual(arma(k), [3, 3, "1d8", 20, 2, ""]);
}
/* Afiado das armas prontas não soma com Acerto Crítico Aprimorado */
{
  const s = com("Espada Vorpal", { rep_talento: { a: { nome: "Acerto Crítico Aprimorado" }, b: { nome: "Especialização em Arma" } } }), [a] = armas(s);
  a.xarma_especializada = true;
  igual([a.xarma_critico, bonusDeArma(s, a).margem], [17, 0]);
}
/* Entre itens vale o maior; com talentos soma */
{
  const s = novo({ x: linha("Lâmina Élfica"), k: linha("Manto de Keenn"), v: linha("Espada Vorpal") });
  for (const id of "xkv") equipar(s, id);
  const [elfica, vorpal] = armas(s).map((a) => bonusDeArma(s, a).ataque);
  igual([elfica, vorpal], [0, 4]);
}
/* Bônus que vale com a arma na mão; sai com ela, e não gasta o limite de itens */
{
  const s = novo({ x: linha("Bordão da Defesa"), a: linha("Anel de proteção", { xitem_valor: "1" }) });
  equipar(s, "x"); equipar(s, "a");
  igual([new FichaRoll20(s).numero("ca_outros"), s.item1], [2, "Anel de proteção +1"]);
  equipar(s, "x", false);
  igual([new FichaRoll20(s).numero("ca_outros"), armas(s).length], [1, 0]);
}
/* Arma que o jogador escolhe; linha apagada não volta */
{
  const s = com("Arma do Plebeu");
  igual([armas(s).length, itens.itensDoInventario(s).x.aviso], [0, "Escolha a arma base."]);
  s.rep_itens.x.xitem_base = "Katana"; sincronizar(s);
  igual([armas(s)[0].xarma_nome, armas(s)[0].xarma_dano], ["Arma do Plebeu (Katana)", "1d10"]);
  s.rep_arma = {}; sincronizar(s);
  assert.equal(armas(s).length, 0);
  assert.ok(pecas.basesPossiveis("distancia").every((b) => /arco|besta|funda|pistola|mosquet|arcabuz|catapulta|fukiya|lança-foguete|granada|balestra|bazuca|canh|fecho|trabuco/i.test(b)));
}
/* Na rolagem: o bônus entra no golpe e os dados extras vão para Extra */
{
  const s = com("Língua flamejante"), [a] = armas(s);
  const texto = semMarcas(macroDeArma(FICHA.repetiveis.arma.salvos.macro_texto.inicial, a.xarma_tipo, { ...bonusDeArma(s, a), critico: a.xarma_critico }));
  assert.match(texto, /@\{dano_cac_outros\}\+1 \+ @\{meio_nivel\}/); assert.match(texto, /\[\[@\{xarma_extra\}\+1d6\]\]/);
  assert.equal(resumoDeArma(bonusDeArma(s, a)), "+1 ataque, +1 dano, 1d6 de Fogo");
}
/* Tudo do compêndio equipa, desequipa e não deixa resto */
for (const i of magicos) {
  const s = com(i.name, {}, { xitem_valor: "2", xitem_atributo: "INT", xitem_base: "Katana" });
  equipar(s, "x", false);
  igual([armas(s).length, s.armadura ?? "", s.escudo ?? "", s.item1 ?? "", Object.keys(s.rep_mods ?? {}).length], [0, "", "", "", 0], i.name);
}
console.log("pecas-magicas.test.mjs: todos os testes passaram");
