/** Classes de prestígio: pré-requisitos de entrada e a janela da Progressão. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { contextoDaProgressao } from "../module/roll20/contexto.mjs";
import { htmlDaEscolha } from "../module/roll20/janela-escolha.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { itensDePrestigio, podeEntrarNaClasse, prestigioSemRequisito, requisitosDaClasse } from "../module/roll20/prestigio.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const racas = ler("racas-indice");
const nova = (cs, talentos = [], mais = {}) => ({ raca: "Humanos", rep_mods: {}, rep_class: Object.fromEntries(cs.map(([xclass_nome, xclasse_nivel], i) => [`c${i}`, { ordem: i + 1, xclass_nome, xclasse_nivel }])),
  rep_talento: Object.fromEntries(talentos.map((nome, i) => [`t${i}`, { ordem: i, nome }])), ...mais });
const f = (s) => new FichaRoll20(structuredClone(s));
const pode = (s, nome, o) => podeEntrarNaClasse(s, f(s), catalogo, racas, nome, o);
const itens = (s, o) => itensDePrestigio(s, f(s), catalogo, racas, o);
const livres = (s) => itens(s).filter((i) => !i.bloqueado).map((i) => i.nome);

// Toda condição do site é lida, e toda classe da lista existe no compêndio com o mesmo nome
const compendio = new Set(ler("classes").map((c) => c.name));
for (const c of catalogo.classes.filter((x) => x.categoria === "prestigio")) {
  assert.ok(requisitosDaClasse(c).length, c.id);
  const r = pode(nova([["Guerreiro", 1]], [], { divindade: "Justiça" }), c.nome);
  assert.equal(r.falta.length, requisitosDaClasse(c).length, `${c.id}: ${JSON.stringify(r)}`);
  assert.deepEqual(r.confira, [], c.id);
}
assert.ok(itens(nova([["Guerreiro", 1]])).every((i) => compendio.has(i.nome) && i.travado));
assert.equal(itens(nova([["Guerreiro", 1]])).length, 7);

// Cavaleiro da Morte: BBA +5 (completo = nível) e Ataque Poderoso
assert.deepEqual(pode(nova([["Clérigo", 5]], ["Ataque Poderoso"]), "Cavaleiro da Morte"), { ok: true, falta: [], confira: [] });
assert.equal(pode(nova([["Guerreiro", 4]], ["Ataque Poderoso"]), "Cavaleiro da Morte").ok, false);
assert.deepEqual(pode(nova([["Guerreiro", 5]]), "Cavaleiro da Morte").falta, ["Ataque Poderoso"]);
// Talento na ficha sem o próprio pré-requisito não abre a classe
const irregular = nova([["Guerreiro", 5]], ["Ataque Poderoso"]);
irregular.rep_talento.t0.xtal_semprereq = "Força 14";
assert.deepEqual(pode(irregular, "Cavaleiro da Morte").falta, ["Ataque Poderoso"]);
// Algoz: Armamento da Tormenta e mais dois da Tormenta
const tormenta = catalogo.talentos.filter((t) => t.categoria === "tormenta" && t.nome !== "Armamento da Tormenta").map((t) => t.nome);
assert.equal(pode(nova([["Guerreiro", 5]], ["Armamento da Tormenta", tormenta[0]]), "Algoz da Tormenta").ok, false, "só um outro");
assert.equal(pode(nova([["Guerreiro", 5]], ["Armamento da Tormenta", tormenta[0], tormenta[1]]), "Algoz da Tormenta").ok, true);
assert.equal(pode(nova([["Guerreiro", 5]], tormenta.slice(0, 3)), "Algoz da Tormenta").ok, false, "sem o Armamento");
// Médico: 8 graduações = treinada e 5º nível; não pode ser devoto
const medico = (nivel, mais) => pode(nova([["Ladino", nivel]], ["Médico de Campo"], { curar_treinada: true, ...mais }), "Médico de Salistick");
assert.equal(medico(5).ok, true);
assert.deepEqual(medico(4).falta, ["8 Graduações em Cura (treinada e 5º nível)"]);
assert.equal(medico(5, { curar_treinada: false }).ok, false);
assert.deepEqual(medico(5, { divindade: "Vida" }).falta, ["não ser devoto de nenhum deus"]);
// Bruxa: magia arcana de 3º ciclo (5º nível de mago); divina não serve; o nível da outra classe também não
const bruxa = (cs) => pode(nova(cs, ["Identidade Fraca"]), "Bruxa da Tormenta");
assert.equal(bruxa([["Cronomante", 5]]).ok, true);
assert.equal(bruxa([["Cronomante", 4]]).ok, false);
assert.equal(bruxa([["Clérigo", 9]]).ok, false);
assert.equal(bruxa([["Cronomante", 1], ["Clérigo", 9]]).ok, false);
assert.equal(bruxa([["Cavaleiro Arcano", 9]]).ok, null, "Zauber: confira com o mestre");

{ // Janela: as que pode ficam livres; as outras só marcando a caixa; o mestre pode todas; a que já tem sai
  const s = nova([["Guerreiro", 6]], ["Ataque Poderoso", "Olho do Caçador"], { furtividade_treinada: true });
  assert.deepEqual(livres(s), ["Cavaleiro da Morte", "Cavaleiro do Corvo"]);
  assert.ok(itens(s, { mestre: true }).every((i) => !i.travado));
  assert.match(itens(s)[0].texto, /Pontos de vida: .*\n\n1º nível: /);
  s.rep_class.p = { ordem: 2, xclass_nome: "Cavaleiro do Corvo", xclasse_nivel: 1 };
  assert.deepEqual(livres(s), ["Cavaleiro da Morte"]);
  const prog = contextoDaProgressao(s, f(s), [], { catalogo, racas }).prog;
  assert.deepEqual([prog.prestigio, prog.semRequisito], [{ podem: 1 }, []]);
  const nenhuma = itens(nova([["Guerreiro", 2]]));
  const html = htmlDaEscolha(nenhuma, { semLivres: "Ainda não" });
  assert.ok(!/t13-escolha-presos" checked/.test(html) && html.includes("Ainda não"));
  assert.match(htmlDaEscolha(nenhuma), /t13-escolha-presos" checked/, "nas outras janelas continua como era");
}
// Os níveis e talentos da própria classe não contam para entrar nela
const furou = nova([["Guerreiro", 2], ["Cavaleiro da Morte", 4]], ["Ataque Poderoso"]);
assert.deepEqual(prestigioSemRequisito(furou, f(furou), catalogo, racas), [{ nome: "Cavaleiro da Morte", falta: "Bônus Base de Ataque: +5" }]);
// 20º nível e ficha sem classe: não há o que escolher
assert.deepEqual([itens(nova([["Guerreiro", 20]])), itens(nova([]))], [[], []]);
// Classe básica não tem pré-requisito
assert.equal(pode(nova([["Guerreiro", 1]]), "Ladino").ok, true);
console.log("prestigio: ok");
