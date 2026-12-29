/* Itens mágicos: efeitos ao equipar, versões, vagas e limite. Rodar: node tests/itens-magicos.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { atualizacaoDeEquipar, linhaDeInventario } from "../module/roll20/inventario.mjs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { defesaDaFicha } from "../module/roll20/armadura.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { slug } from "../module/roll20/texto.mjs";
import * as itens from "../module/roll20/itens-magicos.mjs";

const compendio = JSON.parse(readFileSync(new URL("../data/itens-magicos.json", import.meta.url)));
const linha = (nome, mais = {}) => ({ ...linhaDeInventario(compendio.find((i) => i.name === nome)), ...mais });
let n = 0;
const op = { novoId: () => `n${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
/** Aplica um update do Foundry num objeto simples. */
function aplicar(system, update) {
  for (const [k, v] of Object.entries(update)) {
    const partes = k.split(".").slice(1);
    const fim = partes.pop();
    let o = system;
    for (const p of partes) o = o[p] ??= {};
    if (fim.startsWith("-=")) delete o[fim.slice(2)];
    else o[fim] = v;
  }
  return system;
}
/** O que o ator faz depois de cada mudança: vagas (uma por vez) e Modificadores. */
function sincronizar(s) {
  for (let i = 0; i < 20; i++) {
    const u = { ...itens.sincronizacaoDeVagas(s, op) };
    Object.assign(u, sincronizacaoDeModificadores(s, op));
    if (!Object.keys(u).length) return s;
    aplicar(s, u);
  }
  throw new Error("a sincronização não para");
}
const equipar = (s, id, sim = true) => sincronizar(aplicar(s, atualizacaoDeEquipar(s, id, sim, op)));
const mods = (s) => Object.values(s.rep_mods ?? {}).map((m) => `${m.xmod_tipo} ${m.xmod_extra}${m.xmod_equip ? "" : " desligado"}`).sort();
const novo = (rep_itens, mais = {}) => ({ for_valor: 10, des_valor: 10, con_valor: 10, int_valor: 10, sab_valor: 10, car_valor: 10, rep_itens, ...mais });

/* Toda chave da tabela existe no compêndio; todo parâmetro existe na ficha */
const nomes = new Set(compendio.map((i) => slug(i.name)));
for (const k of Object.keys(itens.EFEITOS_DE_ITENS)) assert.ok(nomes.has(k), `fora do compêndio: ${k}`);
for (const [c, chaves] of Object.entries(itens.CATEGORIAS_DE_ITEM)) for (const k of chaves) {
  assert.ok(nomes.has(k), `${c}: fora do compêndio: ${k}`);
  assert.ok(!itens.EFEITOS_DE_ITENS[k], `${k} é ${c} e está na tabela de acessórios`);
}
const semAcento = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[ /]/g, "_");
for (const [k, r] of Object.entries(itens.EFEITOS_DE_ITENS)) for (const e of r.bonus ?? []) {
  if (e.alvo !== "atributo") assert.ok(FICHA.alvosDeModificador.includes(`${semAcento(e.alvo)}_outros`), `${k}: ${e.alvo}`);
}

/* Entra ao equipar, com a versão escolhida; sai ao desequipar */
{
  const s = novo({ a: linha("Anel de proteção"), b: linha("Itens de Atributo +2/+4/+6") });
  equipar(s, "a");
  assert.deepEqual(mods(s), []);
  assert.equal(itens.itensDoInventario(s).a.aviso, "Escolha o valor.");
  s.rep_itens.a.xitem_valor = "3"; sincronizar(s);
  assert.deepEqual(mods(s), ["CA 3"]);
  assert.equal(s.item1, "Anel de proteção +3");
  assert.equal(Object.values(s.rep_mods)[0].xmod_fonte, "Item");
  assert.equal(new FichaRoll20(s).numero("ca_outros"), 3);
  s.rep_itens.a.xitem_valor = "5"; sincronizar(s);
  assert.deepEqual(mods(s), ["CA 5"]);
  equipar(s, "b"); Object.assign(s.rep_itens.b, { xitem_valor: "4", xitem_atributo: "FOR" }); sincronizar(s);
  assert.equal(s.item2, "Item de Atributo: Força +4");
  assert.equal(new FichaRoll20(s).numero("for_mod"), 2);
  equipar(s, "a", false);
  assert.deepEqual(mods(s), ["FOR 4"]);
  assert.equal(s.item1, "");
  equipar(s, "b", false);
  assert.deepEqual(mods(s), []);
  assert.equal(new FichaRoll20(s).numero("for_mod"), 0);
}
/* Entre itens vale o maior; com outra fonte soma */
{
  const s = novo({ a: linha("Anel de proteção", { xitem_valor: "2" }), k: linha("Manto de Keenn") },
    { rep_mods: { t: { ordem: 1, xmod_equip: true, xmod_nome: "Bênção", xmod_tipo: "CA", xmod_extra: 1, xmod_habilidade: "0", xmod_fonte: "Magia" } } });
  equipar(s, "a"); equipar(s, "k");
  assert.equal(new FichaRoll20(s).numero("ca_outros"), 3);
}
/* Situacional entra desligado */
{
  const s = novo({ m: linha("Manto élfico") });
  equipar(s, "m");
  assert.deepEqual(mods(s), ["Furtividade 5 desligado"]);
}
/* Braçadeiras da armadura: vale a maior entre elas e a armadura */
{
  const s = novo({ b: linha("Braçadeiras da armadura", { xitem_valor: "6" }) });
  equipar(s, "b");
  assert.deepEqual(mods(s), ["CA 6"]);
  Object.assign(s, { armadura: "Cota", armadura_equipado: true, armadura_ca: 4, armadura_max_des: 2 }); sincronizar(s);
  assert.equal(defesaDaFicha(s).ca, 4);
  assert.deepEqual(mods(s), ["CA 2"]);
  s.armadura_ca = 8; sincronizar(s);
  assert.deepEqual(mods(s), []);
}
/* Limite: o quinto não tem efeito até liberar uma vaga; Artífice usa mais */
{
  const cinco = () => novo({ a: linha("Monóculo da Águia"), b: linha("Manto Cinzento"), c: linha("Braçadeiras Bélicas"), d: linha("Braçadeiras do arqueiro"), e: linha("Capa de Thyatis") });
  const s = cinco();
  for (const id of "abcde") equipar(s, id);
  assert.equal(mods(s).length, 4);
  assert.ok(!mods(s).includes("CAR 2"));
  assert.match(itens.itensDoInventario(s).e.aviso, /já usa 4 itens/);
  assert.ok(!efeitosDeDefesa(s, () => 0).some((x) => x.fonte === "Capa de Thyatis"));
  equipar(s, "b", false);
  assert.ok(mods(s).includes("CAR 2"));
  assert.equal(s.item2, "Capa de Thyatis");
  assert.deepEqual(s.rep_item_magico, {});
  const art = cinco();
  art.rep_class = { a: { xclass_nome: "Artífice", xclasse_nivel: 3 } };
  for (const id of "abcde") equipar(art, id);
  assert.ok(mods(art).includes("CAR 2"));
  assert.equal(itens.limiteDeItens({ rep_class: { a: { xclass_nome: "Artífice", xclasse_nivel: 15 } } }), 7);
}
/* Arma, escudo e cajado não ocupam vaga; armadura ocupa. Nas fichas antigas, a arma que ocupava sai */
{
  const s = novo({ v: linha("Espada Vorpal"), e: linha("Escudo do leão"), c: linha("Cajado da Cura"), p: linha("Armadura celestial") });
  for (const id of "vecp") equipar(s, id);
  assert.equal(s.item1, "Armadura celestial");
  assert.equal(s.item2 ?? "", "");
  const antiga = novo({ v: linha("Espada Vorpal", { xitem_equipado: true }), a: linha("Manto de Keenn", { xitem_equipado: true }) }, { item1: "Espada Vorpal", item2: "Manto de Keenn" });
  sincronizar(antiga);
  assert.equal(antiga.item1, "");
  assert.equal(antiga.rep_itens.a.xitem_vaga, "item2");
  assert.deepEqual(mods(antiga), ["Ataques 1", "CA 1"]);
}
/* Dois itens iguais ocupam duas vagas; tirar um não tira o outro */
{
  const s = novo({ a: linha("Manto de Keenn"), b: linha("Manto de Keenn") });
  equipar(s, "a"); equipar(s, "b"); equipar(s, "a", false);
  assert.equal(s.item1, ""); assert.equal(s.item2, "Manto de Keenn");
  assert.equal(new FichaRoll20(s).numero("ca_outros"), 1);
}
/* RD, RE e imunidades */
{
  const s = novo({ r: linha("Os Rubis da Virtude", { xitem_qtd: 2 }), t: linha("Toga do Reitor"), p: linha("Periapto da saúde") });
  for (const id of "rtp") equipar(s, id);
  const d = efeitosDeDefesa(s, () => 0);
  assert.deepEqual(d.map((x) => [x.grupo, x.valor, x.tipo, x.categoria]), [["rd", 2, "mágica", ""], ["re", 10, "todas", "Item"], ["imune", undefined, "doenças", "Item"]]);
  assert.equal(new FichaRoll20(s).numero("resistencias_outros"), 9); // Toga +5 (Item) e 2 rubis +4 (somam sempre)
}
/* PM do anel: só na reserva arcana, e só o maior */
{
  const s = novo({ a: linha("Anel do arcano"), b: linha("Anel Arcano Maior") });
  equipar(s, "a"); equipar(s, "b");
  assert.deepEqual(mods(s), []);
  assert.match(itens.itensDoInventario(s).a.aviso, /reserva de PM arcana/);
  s.rep_pms = { m: { xpm_tradicao: "Arcana", xpm_classe: "mago" }, c: { xpm_tradicao: "Divina", xpm_classe: "clerigo" } }; sincronizar(s);
  assert.deepEqual(mods(s), ["PM 20"]);
  assert.equal(Object.values(s.rep_mods)[0].xmod_classe, "mago");
}
/* Já somado à mão com o nome do item: não conta duas vezes */
{
  const s = novo({ k: linha("Manto de Keenn") }, { rep_mods: { t: { ordem: 1, xmod_equip: true, xmod_nome: "Manto de Keenn", xmod_tipo: "CA", xmod_extra: 1, xmod_habilidade: "0" } } });
  equipar(s, "k");
  assert.equal(new FichaRoll20(s).numero("ca_outros"), 1);
  assert.match(itens.itensDoInventario(s).k.aviso, /à mão/);
  delete s.rep_mods.t; sincronizar(s);
  assert.deepEqual(mods(s), ["Ataques 1", "CA 1"]);
}
/* Atributo de item ou magia: só o modificador (testes e CD), sem PM; o ganho permanente (talento) dá */
{
  const s = novo({ i: linha("Itens de Atributo +2/+4/+6", { xitem_valor: "6", xitem_atributo: "INT" }) }, { int_valor: 14,
    rep_pms: { m: { xpm_tradicao: "Arcana", xpm_classe: "mago", xpm_nivel: 1, xpm_base: 3, xpm_habilidade: "@{int_mod}", xpm_pmnivel: "3" } } });
  const pm = (x) => { const f = new FichaRoll20(structuredClone(x)); return [f.numero("int_mod"), f.modPermanente("int"), f.numero("xpm_total", f.linha("pms", "m"))]; };
  assert.deepEqual(pm(s), [2, 2, 5]);
  equipar(s, "i");
  assert.deepEqual(pm(s), [5, 2, 5]);
  s.int_temp = 4; assert.deepEqual(pm(s), [7, 2, 5]);
  s.int_temp = -4; assert.deepEqual(pm(s), [3, 2, 3]);
  s.int_temp = 0;
  s.rep_mods.t = { ordem: 9, xmod_equip: true, xmod_nome: "Talento", xmod_tipo: "INT", xmod_extra: 2, xmod_habilidade: "0", xmod_fonte: "Classe" };
  assert.deepEqual(pm(s), [6, 3, 6]);
}
/* Equipar tudo do compêndio não quebra e a sincronização para */
for (const i of compendio) equipar(novo({ x: linha(i.name, { xitem_valor: "2", xitem_atributo: "INT" }) }), "x");

console.log("itens-magicos.test.mjs: todos os testes passaram");
