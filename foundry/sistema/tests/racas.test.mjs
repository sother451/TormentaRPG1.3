import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { atualizacaoDeRaca, blocoDaRaca, bonusDaRaca, racaDoIndice, regraDaRaca } from "../module/roll20/racas.mjs";

const ler = (arquivo) => JSON.parse(readFileSync(new URL(`../data/${arquivo}.json`, import.meta.url), "utf8"));
const racas = ler("racas");
const indice = ler("racas-indice");

/* Índice: todas as raças com pacote e deslocamento; o índice bate com o texto */
assert.equal(Object.keys(indice).length, racas.length);
for (const r of racas) {
  const regra = indice[r.name];
  const { texto, tracos, ...semTexto } = regra;
  assert.deepEqual(semTexto, regraDaRaca(r.system.descricao), `${r.name}: índice desatualizado (node ferramentas/enriquecer-racas.mjs)`);
  assert.ok(texto && !texto.includes("<"), `${r.name}: texto sem HTML`);
  assert.ok(tracos.length && tracos.every((t) => t && !t.includes("<")), `${r.name}: traços`);
  assert.ok(regra.pacotes.length, `${r.name}: pacote de atributos`);
  assert.ok(regra.tamanhos.every((t) => t.deslocamento > 0), `${r.name}: deslocamento`);
}
assert.deepEqual(indice["Anões"].tamanhos, [{ tamanho: "0", deslocamento: 6 }]);
assert.deepEqual(indice.Aggelus.tamanhos, [{ tamanho: "0", deslocamento: 9 }, { tamanho: "1", deslocamento: 6 }]);
assert.deepEqual(indice.Moreaus.pacotes, ["2"]);
assert.deepEqual([indice.Nimbus.pacotes, indice.Nimbus.nota], [["4"], "atributo sorteado na mesa"]);
assert.deepEqual([indice.Sprites.tamanhos[0], indice.Sprites.voo], [{ tamanho: "2", deslocamento: 3 }, 12]);
assert.equal(indice.Pteros.voo, 15);
assert.deepEqual([indice["Elfos-do-Céu"].voo, indice.Feithnari.voo], [18, 18]);
assert.equal(indice["Elfos do Mar"].nado, 9);
assert.equal(indice["Caçadoras"].escalada, 6);
assert.equal(indice.Bugbears.tamanhos[0].tamanho, "-1");
assert.equal(indice.Nagahs.tamanhos[0].tamanho, "-1");
assert.equal(racaDoIndice(indice, "elfo").nome, "Elfos", "nome sem acento/plural");
assert.equal(racaDoIndice(indice, "anao").nome, "Anões");
assert.equal(racaDoIndice(indice, "Anão").nome, "Anões", "nome das fichas antigas");
assert.equal(racaDoIndice(indice, "Lefeu").nome, "Lefou");
assert.equal(racaDoIndice(indice, "Meio Orc").nome, "Meio-Orcs");
assert.equal(racaDoIndice(indice, "Meio-Elfo").nome, "Meio-Elfos");
assert.equal(racaDoIndice(indice, "Dragão"), null);

function aplicar(system, update) {
  for (const [k, v] of Object.entries(update)) system[k.replace(/^system\./, "")] = v;
  return system;
}

/* Trocar a raça: tamanho e deslocamentos entram sozinhos */
const sys = { raca: "Pteros", for_valor: 10, des_valor: 10, con_valor: 10, int_valor: 10, sab_valor: 10, car_valor: 10 };
aplicar(sys, atualizacaoDeRaca(sys, indice, { raca: true }));
assert.deepEqual([sys.tamanho, sys.deslocamento_valor, sys.deslocamento_voo], ["0", 9, 15]);
assert.deepEqual(atualizacaoDeRaca(sys, indice, { raca: true }), {}, "a mesma raça não refaz");

// Pteros tem uma escolha própria (com ou sem parceiro): conta como pendente até escolher
assert.equal(blocoDaRaca(sys, indice).pendentes, 2, "pacote e Ligação Natural");
aplicar(sys, atualizacaoDeRaca(sys, indice, { traco: { id: "parceiro", nome: "Tem parceiro(a)" } }));
let bloco = blocoDaRaca(sys, indice);
assert.equal(bloco.pendentes, 1, "falta o pacote");
assert.deepEqual(bloco.pacotes.map((p) => p.rotulo), ["+4 / +2 / -2", "+2 / +2"]);

aplicar(sys, atualizacaoDeRaca(sys, indice, { pacote: "4/2/-2" }));
bloco = blocoDaRaca(sys, indice);
assert.equal(bloco.pendentes, 3, "três atributos a escolher");
aplicar(sys, atualizacaoDeRaca(sys, indice, { atributo: { indice: 0, valor: "DES" } }));
aplicar(sys, atualizacaoDeRaca(sys, indice, { atributo: { indice: 1, valor: "SAB" } }));
bloco = blocoDaRaca(sys, indice);
assert.equal(bloco.pendentes, 1);
assert.ok(bloco.campos[2].opcoes.find((o) => o.id === "DES").bloqueado, "atributo já usado fica bloqueado");
aplicar(sys, atualizacaoDeRaca(sys, indice, { atributo: { indice: 2, valor: "INT" } }));
assert.equal(blocoDaRaca(sys, indice).pendentes, 0);
assert.deepEqual(bonusDaRaca(sys), { des: 4, sab: 2, int: -2 });

const f = new FichaRoll20(structuredClone(sys));
assert.deepEqual([f.numero("des"), f.numero("des_outros"), f.numero("sab"), f.numero("int")], [14, 4, 12, 8]);

// Trocar o pacote zera os atributos; trocar a raça ignora a escolha antiga
aplicar(sys, atualizacaoDeRaca(sys, indice, { pacote: "2/2" }));
assert.deepEqual(bonusDaRaca(sys), {});
sys.raca = "Anão";
assert.deepEqual(bonusDaRaca(sys), {}, "escolha de outra raça não vale");
aplicar(sys, atualizacaoDeRaca(sys, indice, { raca: true }));
assert.deepEqual([sys.tamanho, sys.deslocamento_valor, sys.deslocamento_voo], ["0", 6, 0]);

/* Dois tamanhos: o seletor troca tamanho e deslocamento */
const ag = aplicar({ raca: "Aggelus" }, atualizacaoDeRaca({ raca: "Aggelus" }, indice, { raca: true }));
assert.equal(blocoDaRaca(ag, indice).tamanhos.length, 2);
aplicar(ag, atualizacaoDeRaca(ag, indice, { tamanho: "1" }));
assert.deepEqual([ag.tamanho, ag.deslocamento_valor], ["1", 6]);

/* Pacote único (Moreau): já vem escolhido; Nimbus com nota */
const mo = aplicar({ raca: "Moreaus" }, atualizacaoDeRaca({ raca: "Moreaus" }, indice, { raca: true }));
assert.equal(blocoDaRaca(mo, indice).pendentes, 1, "só o atributo");
aplicar(mo, atualizacaoDeRaca(mo, indice, { atributo: { indice: 0, valor: "CAR" } }));
assert.deepEqual(bonusDaRaca(mo), { car: 2 });

/* Raça fora do compêndio e ficha sem raça */
assert.deepEqual(blocoDaRaca({ raca: "Dragão" }, indice), { nome: "Dragão", conhecida: false, pendentes: 0 });
assert.equal(blocoDaRaca({ raca: "" }, indice).pendentes, 1);

console.log("racas.test.mjs: todos os testes passaram");
