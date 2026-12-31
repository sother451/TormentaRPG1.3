/** Bardo inteiro: músicas, estilos, talentos e armas (respostas do usuário em 30/12/2026). */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bonusDeArma, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { linhaDeTalento, montarCatalogo, sincronizacaoDeHabilidades } from "../module/roll20/progressao.mjs";
import * as B from "../module/roll20/bardo.mjs";
import { efeitosDeDefesa } from "../module/roll20/estatisticas.mjs";
import { macroDeArma } from "../module/roll20/macro.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { slug } from "../module/roll20/texto.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const opcoes = ler("opcoes-de-classe"), cat = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), opcoes);
let k = 0;
const op = { novoId: () => `n${++k}`, apagar: (c, i) => ({ [`${c}.-=${i}`]: null }) };
const aplicar = (s, u) => { for (const [c, v] of Object.entries(u)) { const p = c.split(".").slice(1), f = p.pop(); let o = s; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = structuredClone(v); } return s; };
const num = (s, c) => new FichaRoll20(s).numero(c);
const sincronizar = (s) => { for (let i = 0; i < 3; i++) { aplicar(s, sincronizacaoDeHabilidades(s, cat, op, { mods: { con: 2, car: num(s, "car_mod"), sab: num(s, "sab_mod"), int: 0 } })); aplicar(s, sincronizacaoDeModificadores(s, op, null, cat)); } return s; };
/** Bardo com CAR 18 (+4) e SAB 14 (+2). */
function montar(nivel, { talentos = [], estilos = "", grego = "", ativas = null, outra = null, ...mais } = {}) {
  const s = { car_valor: 18, sab_valor: 14, des_valor: 14, int_valor: 10, con_valor: 14, pv: 10, pv_temp: 0, rep_mods: {}, rep_arma: {}, rep_talento: {},
    rep_class: { a: { ordem: 1, xclass_nome: "Bardo", xclasse_nivel: nivel, xclasse_bba: "0.75", xclasse_pv: "3" }, ...(outra ? { b: { ordem: 2, xclass_nome: "Guerreiro", xclasse_nivel: outra, xclasse_bba: "1", xclasse_pv: "5" } } : {}) }, ...mais };
  talentos.forEach((x, i) => { const t = cat.classes.find((c) => c.id === "bardo").talentos.find((y) => y.nome === x); assert.ok(t, x); s.rep_talento[`t${i}`] = { ordem: 50 + i, ...linhaDeTalento(t, `v${i}`), ...(x === "Deus Grego" ? { xtal_escolhas: grego } : {}) }; });
  sincronizar(s);
  const estilo = Object.values(s.rep_talento).find((t) => t.xtal_concedido === "bardo:estilo-musical");
  if (estilos) estilo.xtal_escolhas = estilos;
  if (ativas) s.magias_ativas = JSON.stringify(ativas.map((a, i) => ({ id: `a${i}`, mim: true, ...a })));
  return sincronizar(s);
}
const mods = (s) => ({ meio: num(s, "meio_nivel"), car: num(s, "car_mod") });
const conta = (s, chave) => B.contaDaMusica(s, chave, mods(s));
const ativa = (s, chave, atributo) => B.novaMusicaAtiva(conta(s, chave), atributo);

// As 25 músicas do site têm conta, e nenhuma mostra lixo
{ const nomes = opcoes.bardo["musicas-de-bardo"].map((o) => B.chaveDaMusica(`${B.LISTA}${slug(o.nome)}`)); assert.equal(new Set(nomes).size, 25); assert.ok(nomes.every(Boolean));
  for (let n = 1; n <= 20; n++) { const s = { rep_class: { a: { xclass_nome: "Bardo", xclasse_nivel: n } } }; for (const c of nomes) assert.doesNotMatch(JSON.stringify(B.contaDaMusica(s, c, { meio: 1, car: 4 })), /undefined|NaN/, `${c} ${n}`); }
  assert.equal(B.chaveDaMusica(`${B.LISTA}truques-do-oficio-freestyle`), "truques-do-oficio", "se a wiki trocar o nome do estilo"); assert.equal(B.chaveDaMusica("bardo:outra:x"), ""); }
// Valores da tabela no 1º, 4º, 8º, 12º, 16º e 20º
{ const s = (n) => ({ rep_class: { a: { xclass_nome: "Bardo", xclasse_nivel: n } } }), valores = (c) => [1, 4, 8, 12, 16, 20].map((n) => B.contaDaMusica(s(n), c, { car: 4 }).valor);
  assert.deepEqual(valores("melodia-revigorante"), [2, 4, 6, 8, 10, 12].map((d) => `${d}d6+4 de cura`));
  assert.deepEqual(valores("rachar-o-aco"), [3, 6, 9, 12, 15, 18].map((d) => `${d}d6+4 de dano sônico`));
  assert.deepEqual(valores("metal-e-pesado"), [1, 1, 2, 2, 3, 3].map((d) => `${d}d6 de dano sônico`), "sem CAR");
  assert.deepEqual(valores("cantico-de-resiliencia"), [3, 3, 9, 9, 15, 15].map((v) => `Cura Acelerada ${v}`));
  assert.deepEqual(valores("inspirar-grandeza"), [10, 10, 20, 20, 30, 30].map((v) => `${v} PV temporários`));
  assert.deepEqual(valores("inspirar-coragem"), [2, 2, 4, 4, 6, 6].map((v) => `+${v} na CA e nas resistências`));
  assert.deepEqual([1, 6, 12, 18].map((n) => B.contaDaMusica(s(n), "9-sinfonia").valor[1]), ["1", "2", "3", "4"]);
  assert.deepEqual([1, 6, 12, 18].map((n) => B.contaDaMusica(s(n), "inspirar-competencia").valor.slice(0, 2)), ["+2", "+4", "+6", "+8"]);
  assert.deepEqual(valores("para-a-lua").map((v) => v[1]), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(valores("espiritos-da-musica"), ["I", "II", "III", "IV", "V", "VI"].map((g) => `Invocar Monstro ${g}`));
  assert.deepEqual([11, 12].map((n) => B.contaDaMusica(s(n), "inspirar-coragem").rodadas), [1, 3], "Música Persistente"); assert.equal(B.contaDaMusica(s(12), "cantico-de-resiliencia").rodadas, 10); }
// CD: 10 + metade do nível do personagem + CAR; Clássico +2, ou CAR de novo com Deus Grego (que também dá +4 em CAR)
{ assert.equal(conta(montar(8), "ruido-da-mandragora").cd, 18); assert.equal(conta(montar(8, { outra: 4 }), "ruido-da-mandragora").cd, 20, "nível do personagem");
  assert.equal(conta(montar(8, { estilos: "Clássico" }), "cancao-apavorante").cd, 20); assert.equal(conta(montar(8, { estilos: "Clássico" }), "ruido-da-mandragora").cd, 18, "só nas músicas do estilo");
  const g = montar(20, { estilos: "Clássico", talentos: ["Deus Grego"], grego: "Clássico" }); assert.equal(num(g, "car_mod"), 6); assert.equal(conta(g, "cancao-apavorante").cd, 10 + 10 + 6 + 6);
  assert.deepEqual([1, 8, 16].map((n) => conta(montar(n, { outra: 2 }), "truques-do-oficio").cd), [14, 18, 22], "metade do nível de Bardo a partir do 8º"); }
// Estilos
{ const m = montar(9, { estilos: "Metal|Velha Guarda" }); assert.match(conta(m, "ruido-da-mandragora").formula, /^6d8\+4$/); assert.equal(conta(m, "inspirar-coragem").alcance, 18); assert.equal(conta(m, "melodia-revigorante").alcance, 9);
  assert.equal(conta(m, "para-a-lua").podeEmMim, true); assert.equal(conta(montar(9), "para-a-lua").podeEmMim, false, "a um aliado, sem Velha Guarda");
  const g = (estilo) => montar(20, { estilos: estilo, talentos: ["Deus Grego"], grego: estilo });
  assert.match(conta(g("Metal"), "ruido-da-mandragora").formula, /^12d12\+6$/); assert.match(conta(g("Diva"), "melodia-revigorante").formula, /^2 \* \(12d6\+6\)$/); assert.equal(conta(g("Diva"), "cantico-de-resiliencia").valor, "Cura Acelerada 30");
  assert.equal(conta(g("Diva"), "inspirar-grandeza").valor, "30 PV temporários", "PV temporários não são cura"); assert.equal(conta(g("Velha Guarda"), "inspirar-coragem").alcance, 36); assert.equal(conta(g("Diva"), "inspirar-coragem").alcance, 18, "dobra todas");
  assert.deepEqual([conta(g("Freestyle"), "truques-do-oficio").acao, conta(g("Freestyle"), "nascido-nas-ruas").metros], ["Movimento", 18]); assert.equal(conta(montar(2, { estilos: "Freestyle" }), "nascido-nas-ruas").metros, 9); assert.equal(conta(montar(2), "nascido-nas-ruas").metros, 0);
  assert.equal(conta(montar(20, { talentos: ["Mestre da Arte"] }), "inspirar-coragem").alcance, 18, "Mestre da Arte: os cinco estilos"); }
// Em mim: fonte Música, que soma com a classe e não com outra música
{ const base = montar(8), ca = num(base, "ca"), von = num(base, "vontade"), com = (...l) => montar(8, { ativas: l });
  const cor = ativa(base, "inspirar-coragem"), rua = ativa(base, "nascido-nas-ruas"), s = com(cor); assert.deepEqual([num(s, "ca") - ca, num(s, "vontade") - von], [4, 4]);
  assert.equal(num(com(rua), "ca") - ca, 5); assert.equal(num(com(cor, rua), "ca") - ca, 5, "duas músicas: a maior"); assert.ok(efeitosDeDefesa(com(rua), new FichaRoll20(com(rua)), cat).some((e) => /mísseis/i.test(JSON.stringify(e))));
  const escudo = { linha: "x", base: "Escudo Arcano", nome: "Escudo Arcano", ciclo: 1, passos: 0, duracao: "1 minuto", rodadas: 10 }, so = num(com(escudo), "ca") - ca; assert.equal(so, 4); assert.equal(num(com(escudo, rua), "ca") - ca, 5, "com a magia: o maior dos dois");
  assert.equal(num(com(ativa(base, "roda-punk", "DES")), "des_mod") - num(base, "des_mod"), 2); assert.equal(num(com(ativa(base, "inspirar-competencia")), "atuacao") - num(base, "atuacao"), 4); assert.equal(num(com(ativa(base, "para-a-lua")), "ataque_cac") - num(base, "ataque_cac"), 3); }
// Habilidades e talentos fixos
{ assert.equal(num(montar(6), "vontade") - num(montar(5), "vontade"), 1 + 4, "Força da Personalidade: entra o CAR; mais o meio nível"); assert.equal(num(montar(6, { vontade_mod: "@{car_mod}" }), "vontade"), num(montar(6), "vontade"));
  const at = (n, t) => num(montar(n, { talentos: t }), "atuacao"); assert.equal(at(18) - at(17), 1 + 4); assert.equal(at(20, ["Mestre da Arte"]) - at(20), 4, "Celebridade vira +8");
  const musa = montar(20, { talentos: ["Musa Inspiradora"] }); assert.equal(num(musa, "iniciativa") - num(montar(20), "iniciativa"), 4); assert.ok(efeitosDeDefesa(musa, new FichaRoll20(musa), cat).some((e) => /encantamento/.test(JSON.stringify(e)))); }
// Músicas por dia: 10 + nível + CAR
{ const usos = (s) => { const f = new FichaRoll20(s); return f.numero("max_usos", f.linha("talento", B.linhaDaMusica(s)[0])); }; assert.equal(usos(montar(12)), 26); }
// Armas
{ const arma = (nome, mais = {}) => ({ ordem: 1, xarma_nome: nome, xarma_tipo: "@{ataque_cac}", xarma_critico: "19", xarma_multiplicador: "2", xarma_dano: "1d8", ...mais }), dis = { xarma_tipo: "@{ataque_dis}" };
  const b = (s, a) => { s.rep_arma = { a }; return bonusDeArma(s, a, (h) => num(s, `${h}_mod`), { pvMax: 50 }); }, dif = (com, sem, a) => { const x = b(com, a), y = b(sem, a); return [x.ataque - y.ataque, x.dano - y.dano, x.margem - y.margem, (x.mult ?? 0) - (y.mult ?? 0)]; };
  const cs = montar(12, { talentos: ["Corda Sublime"] }), sem = montar(12); assert.deepEqual(dif(cs, sem, arma("Arco longo", dis)), [1, 1, 0, 0]); assert.deepEqual(dif(cs, sem, arma("Besta leve", dis)), [0, 0, 0, 0]); assert.deepEqual(dif(cs, sem, arma("Espada longa")), [0, 0, 0, 0]);
  const voz = montar(12, { talentos: ["Ao Alcance da Voz"] }); assert.deepEqual(dif(voz, sem, arma("Espada longa")), [0, 0, 0, 0]); B.linhaDaMusica(voz)[1].xtal_estado = JSON.stringify({ voz: true }); assert.deepEqual(dif(voz, sem, arma("Espada longa")), [2, 2, 1, 1]); assert.deepEqual(dif(voz, sem, arma("Arco longo", dis)), [0, 0, 0, 0]);
  const musa = montar(20, { talentos: ["Musa Inspiradora"], rep_atuacao: { x: { xatuacao_nome: "Canto", xatuacao_treinada: true, xatuacao_valor: "3" } } }), a = arma("Espada longa", { xarma_atuacao: true }), x = b(musa, a); assert.equal(x.atuacao, true); assert.equal(b(montar(20), a).atuacao, false, "sem o talento a caixa não vale");
  const total = B.totalDeAtuacao(musa, new FichaRoll20(musa)); assert.equal(total, num(musa, "atuacao") + 3); const m = macroDeArma("[[1d20 + @{xarma_tipo} + @{xarma_ataque}]]", a.xarma_tipo, { ...x, totalDeAtuacao: total }); assert.ok(m.includes(String(total)) && !m.includes("@{ataque_cac}") && !m.includes("@{xarma_ataque}"), m); }
// Quadro
{ const s = montar(20, { estilos: "Diva", talentos: ["Minueto do Viajante", "Trovador", "Ao Alcance da Voz", "Bring me to Life"] }), q = B.quadroDoBardo(s, { ...mods(s), catalogo: cat }); assert.deepEqual(q.cartoes.map((c) => c.chave), ["9-sinfonia", "inspiracao-do-coracao-draconico"], "dadas pelos talentos"); assert.equal(q.faltaEstilo, 2);
  assert.deepEqual(q.botoes.map((b) => b.acao), ["mus:combinar", "mus:voz", "mus:vida"]); assert.equal(B.quadroDoBardo({ rep_class: {}, rep_talento: {} }), null); assert.ok(q.cartoes[0].texto.length > 20); }
console.log("classe-bardo ok");
