/** Perícias usadas sem treino: Chave sônica, Conhecimentos de Bardo e as que liberam tudo. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { avaliarAritmetica, FichaRoll20 } from "../module/roll20/motor.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { contagemDePericias, sincronizacaoDePericias } from "../module/roll20/pericias.mjs";
import { modificadoresDosTalentos } from "../module/roll20/bonus-talentos.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";
import { periciasLiberadas } from "../module/roll20/sem-treino.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let ids = 0;
const op = { novoId: () => `n${++ids}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
const sincronizar = (s) => {
  for (const [k, v] of Object.entries(sincronizacaoDePericias(s, catalogo, op))) {
    const partes = k.split(".").slice(1), ultimo = partes.pop();
    const alvo = partes.reduce((o, p) => (o[p] ??= {}), s);
    if (ultimo.startsWith("-=")) delete alvo[ultimo.slice(2)]; else alvo[ultimo] = v;
  }
  assert.deepEqual(sincronizacaoDePericias(s, catalogo, op), {}, "a segunda vez não muda nada");
  return s;
};
const classe = (xclass_nome, xclasse_nivel) => ({ c: { ordem: 1, xclass_nome, xclasse_nivel, xclasse_bba: "1" } });
const linha = (s, p, nome) => Object.entries(s[`rep_${p}`] ?? {}).find(([, l]) => l[`x${p}_nome`] === nome);
/** Bônus da rolagem de uma linha de especialidade. */
const rolar = async (s, p, nome) => {
  const f = new FichaRoll20(s);
  const macro = Object.entries(FICHA.macros).find(([k]) => k.startsWith(`${p}:`))[1];
  const formula = /\[\[1d20 \+ (.*)\]\]/.exec(macro)[1];
  const l = f.reps[p].find((x) => x.id === linha(s, p, nome)[0]);
  return avaliarAritmetica(f.expandir(formula, l, { numerico: true }));
};

// Artífice: Ladinagem liberada e a linha de Ofício, sem treino e sem gastar escolha
const art = sincronizar({ int_valor: 14, rep_class: classe("Artífice", 6) });
assert.deepEqual(periciasLiberadas(art), { ladinagem: "Chave sônica" });
const [, chave] = linha(art, "oficio", "Chave sônica");
assert.equal(chave.xoficio_treinada, false);
assert.ok(!art.oficio_treinada && !art.ladinagem_treinada);
const conta = (s) => contagemDePericias(s, new FichaRoll20(s), catalogo).gasto;
assert.equal(conta(art), 0);
assert.equal(await rolar(art, "oficio", "Chave sônica"), 5, "metade do nível + Int");
// Treinou Ofício em outra coisa: a chave continua sem treino e não conta
art.oficio_treinada = true;
art.rep_oficio.a = { ordem: 1, xoficio_nome: "Ferreiro", xoficio_treinada: true };
sincronizar(art);
assert.deepEqual([await rolar(art, "oficio", "Chave sônica"), await rolar(art, "oficio", "Ferreiro")], [5, 11]);
assert.equal(conta(art), 1);
// Deixou de ser Artífice: só a linha da chave sai
art.rep_class = classe("Guerreiro", 6);
sincronizar(art);
assert.ok(!linha(art, "oficio", "Chave sônica") && linha(art, "oficio", "Ferreiro"));
// Quem já tinha escrito a linha fica com a dele
const manual = sincronizar({ rep_class: classe("Artífice", 1), rep_oficio: { m: { ordem: 1, xoficio_nome: "Chave Sonica", xoficio_treinada: true } } });
assert.equal(Object.keys(manual.rep_oficio).length, 1);

// Bardo: sem treino, nível + Inteligência; treinado, nível + 3 + Inteligência
const bardo = sincronizar({ int_valor: 16, rep_class: classe("Bardo", 3) });
assert.equal(new FichaRoll20(bardo).numero("conhecimento"), 6);
assert.equal(await rolar(bardo, "conhecimento", "Qualquer outro"), 6);
bardo.conhecimento_treinada = true;
bardo.rep_conhecimento.a = { ordem: 1, xconhecimento_nome: "Nobreza", xconhecimento_treinada: true };
sincronizar(bardo);
assert.deepEqual([await rolar(bardo, "conhecimento", "Nobreza"), await rolar(bardo, "conhecimento", "Qualquer outro")], [9, 6]);
assert.deepEqual(Object.keys(periciasLiberadas(bardo)), ["conhecimento"]);
assert.equal(Object.keys(periciasLiberadas({ rep_class: classe("Bardo", 4) })).length, 4);
// Domínio do Conhecimento faz o mesmo; os outros seguem precisando de treino
const devoto = { int_valor: 10, rep_class: classe("Clérigo", 5), rep_talento: { t: { nome: "Domínio do Conhecimento" } } };
assert.equal(new FichaRoll20(devoto).numero("conhecimento"), 5);
assert.equal(new FichaRoll20({ rep_class: classe("Clérigo", 5) }).numero("conhecimento"), 2);
assert.deepEqual(periciasLiberadas({ rep_class: classe("Clérigo", 5) }), {});
console.log("sem treino: ok");

/* +1 nas não treinadas (Jack of All Trades, Homem dos Sete Instrumentos) e metade do nível em todas (Maestria) */
const jack = sincronizar({ int_valor: 10, rep_class: classe("Bardo", 4), percepcao_treinada: true, conhecimento_treinada: true,
  rep_conhecimento: { a: { ordem: 1, xconhecimento_nome: "Nobreza", xconhecimento_treinada: true } } });
const fj = new FichaRoll20(jack);
assert.deepEqual([fj.numero("intuicao"), fj.numero("percepcao")], [3, 7], "metade do nível + 1; treinada: nível + 3, sem o +1");
assert.deepEqual([await rolar(jack, "conhecimento", "Nobreza"), await rolar(jack, "conhecimento", "Qualquer outro")], [7, 5]);
assert.deepEqual(fj.origensDe("intuicao_outros"), [{ nome: "Jack of All Trades (Classe)", valor: 1 }]);
const dois = { ...jack, rep_talento: { h: { nome: "Homem dos Sete Instrumentos" } } };
assert.equal(new FichaRoll20(dois).numero("intuicao_outros"), 2, "fontes diferentes somam");
assert.equal(new FichaRoll20({ ...jack, rep_mods: { m: { xmod_equip: true, xmod_nome: "Jack of all trades", xmod_tipo: "Intuiçao", xmod_habilidade: "0", xmod_extra: 1 } } }).numero("intuicao_outros"), 1);
assert.equal(new FichaRoll20({ ...jack, rep_class: classe("Bardo", 3) }).numero("intuicao_outros"), 0);
const maestria = (n) => [...modificadoresDosTalentos({ rep_class: classe("Ladino", n), rep_talento: { t: { nome: "Maestria em Perícia", xtal_concedido: "ladino:maestria-em-pericia" } } }, catalogo).values()]
  .filter((m) => /Maestria/.test(m.nome)).map((m) => [m.tipo, m.extra, m.fonte]);
assert.deepEqual([maestria(4), maestria(9)], [[["Pericias", 2, "Classe"]], [["Pericias", 4, "Classe"]]]);
console.log("bônus sem treino: ok");
