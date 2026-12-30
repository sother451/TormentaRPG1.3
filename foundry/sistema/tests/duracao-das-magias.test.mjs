// Concentração (1.3): a magia tem a duração nova e a original. Estender Magia e o Artífice olham a original.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { dadosDaMagia } from "../module/roll20/ajustes-de-magia.mjs";
import { itensDeMagia } from "../module/roll20/conjuracao.mjs";
import { atualizacaoDeMagias } from "../module/roll20/magias.mjs";

const ler = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), "utf8"));
const magias = ler("magias"), indice = ler("magias-indice");
const magia = (nome) => magias.find((m) => m.name === nome);
const linha = (nome) => linhaDeItem(magia(nome)).dados;

/* Os dois campos vêm do site, e a linha da ficha guarda os dois */
for (const [nome, nova] of [["Imobilizar Pessoa", "Concentração, até 1 minuto (D)"], ["Escudo da Fé", "Concentração, até 10 minutos (D)"], ["Área Escorregadia", "Concentração, até 10 minutos (D)"]]) {
  const d = dadosDaMagia(linha(nome), 1);
  assert.deepEqual([d.duracao, d.duracaoOriginal.replace(" (D)", "")], [nova, "1 minuto"], nome);
}
assert.deepEqual([magia("Voo").system.duracao, magia("Voo").system.duracaoOriginal], ["1 minuto", ""], "Voo não é de concentração");
assert.equal(magia("Romper Morto-Vivo").system.duracao, "Instantânea");
for (const m of magias) if (m.system.duracaoOriginal) assert.match(m.system.duracao, /^Concentração, até 10? minutos? \(D\)/, m.name);

/* Artífice: aprende pela duração original; a que já era de concentração continua fora */
{
  const lugar = { min: 0, max: 9, tradicao: "", proibidas: [], escolas: ["Abjuração", "Transmutação"], duracao: /instant|permanente|concentra/i };
  const nomes = itensDeMagia(lugar, magias, {}, {}).map((x) => x.nome);
  assert.ok(nomes.includes("Escudo da Fé"));
  for (const m of magias) if (nomes.includes(m.name)) assert.ok(!lugar.duracao.test(m.system.duracaoOriginal || m.system.duracao), m.name);
}

/* Fichas antigas: troca o que está igual à 0.8.8 e deixa o que o jogador editou */
{
  const antes = JSON.parse(readFileSync(new URL("../ferramentas/magias-0.8.8.json", import.meta.url), "utf8"));
  let conferidas = 0;
  for (const m of magias) {
    const velhos = antes[m.flags.tormenta13.sourceId];
    if (!velhos) continue;
    const agora = linhaDeItem(m).dados, secao = `rep_magias${m.system.ciclo}`;
    const u = atualizacaoDeMagias({ [secao]: { a: { ...agora, ...velhos } } }, indice);
    for (const [k, v] of Object.entries(velhos)) if (v !== agora[k]) { assert.equal(u[`system.${secao}.a.${k}`], agora[k], `${m.name}: ${k}`); conferidas++; }
    assert.deepEqual(atualizacaoDeMagias({ [secao]: { a: agora } }, indice), {}, `${m.name}: não troca duas vezes`);
  }
  assert.ok(conferidas > 150);
  const editada = { ...linha("Escudo da Fé"), xmagias_detalhes: "Duração: o quanto o mestre deixar" };
  assert.deepEqual(atualizacaoDeMagias({ rep_magias1: { a: editada } }, indice), {});
}
console.log("duração das magias: ok");
