/** Mensagem da magia no chat: só rolagens, CD e lembretes; o texto vai recolhido. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { ataquesDaMagia, emColunas, macroCurta, macroPadrao, resistenciaDaMagia, textoDaMagia, textoRecolhido } from "../module/roll20/chat-da-magia.mjs";
import { macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { curaAcelerada, macroDeMagia, versoesDaMagia } from "../module/roll20/magias.mjs";

const magias = JSON.parse(fs.readFileSync(new URL("../data/magias.json", import.meta.url), "utf8"));
const linha = (nome, mais = {}) => ({ ...linhaDeItem(magias.find((m) => m.name === nome)).dados, ...mais });

/* Ataque só quando a magia pede, e com o bônus certo */
assert.deepEqual(ataquesDaMagia(linha("Bola de Fogo")), []);
assert.deepEqual(ataquesDaMagia(linha("Bênção")), []);
assert.deepEqual(ataquesDaMagia(linha("Raio de Frio")), ["dis"]);
assert.deepEqual(ataquesDaMagia(linha("Toque Chocante")), ["cac"]);
assert.deepEqual(ataquesDaMagia(linha("Criar Chama")), ["cac", "dis"]);
assert.deepEqual(ataquesDaMagia(linha("Proteção Contra Raios")), [], "fala de ataque de toque, mas não pede");
assert.deepEqual(ataquesDaMagia(linha("Toque da Fadiga"), { nome: "Raio da Exaustão" }), ["dis"], "a versão troca o ataque");
assert.deepEqual(ataquesDaMagia(linha("Bênção", { xmagias_ataque: "cac" })), ["cac"], "escolha do jogador");
const ofensivas = ["Infligir Ferimentos Leves", "Envenenamento", "Malogro", "Praga", "Rogar Maldição", "Drenar Força Vital", "Toque Enferrujante", "Doença Plena", "Aprisionamento",
  "Amor Incontestável de Raviollius", "Dança Irresistível", "Lágrimas de Wynna", "Magia Perdida", "Modificar Memória", "Teletransporte Ilusório", "Toque do Nada", "Vazio"];
for (const nome of ofensivas) assert.deepEqual(ataquesDaMagia(linha(nome)), ["cac"], nome);
assert.deepEqual(ataquesDaMagia(linha("Infligir Ferimentos Leves"), { nome: "Infligir Ferimentos Leves em Massa" }), [], "em massa não é toque");
for (const nome of ["Santuário", "Armadilha de Fogo", "Curar Ferimentos Leves", "Runas Explosivas"]) assert.deepEqual(ataquesDaMagia(linha(nome)), [], nome);
assert.deepEqual(ataquesDaMagia(linha("Raio de Frio", { xmagias_ataque: "nao" })), []);

/* CD com o teste de resistência */
assert.equal(resistenciaDaMagia(linha("Bola de Fogo")), "Reflexos reduz à metade");
assert.equal(resistenciaDaMagia(linha("Raio de Frio")), "Reflexos");
assert.equal(resistenciaDaMagia(linha("Raio de Frio"), { nome: "Raio Polar" }), null, "a versão não tem teste");
assert.equal(resistenciaDaMagia(linha("Bênção")), null);
assert.equal(resistenciaDaMagia({ xmagias_nome: "Minha" }, null, false), "", "magia escrita à mão: mostra a CD");

/* Mensagem curta */
const macro = (l, info = {}, conta = null) => {
  const m = macroDeMagia(macroCurta(l, { versao: info.versao }), info);
  return emColunas(conta ? macroAjustada(m, conta, { dano: l.xmagias_dano }) : m);
};
const vazia = { cd: 0, dano: 0, cura: 0, ataque: 0, dados: [], notas: [] };
const bola = macro(linha("Bola de Fogo"), { gasto: 3, restante: 9 }, { ...vazia, cd: 2, potencializar: true, notas: ["Potencializar Magia"] });
assert.ok(!/descricao|Alcance|Ataque/.test(bola), "sem texto e sem ataque");
assert.ok(bola.includes("{{Dano=[[floor((6d6 + @{dano_magia})*1.5)]]}}"), bola);
assert.ok(bola.includes("Reflexos reduz à metade}}") && bola.includes("{{PM=3 PM, restam 9}}") && bola.includes("{{Ajustes=Potencializar Magia}}"));
assert.ok(macro(linha("Raio de Frio"), {}, { ...vazia, ataque: 4 }).includes("[[1d20+(@{toque_dis} + 4)]]"), "bônus de ataque no toque à distância");
assert.ok(macro(linha("Curar Ferimentos Leves"), { cura: true }).includes("{{Cura=[[@{xmagias_dano} + @{meio_nivel}]]}}"));
assert.ok(!macro(linha("Bênção"), { semDano: true }).includes("[["), "nada a rolar");
// Curas de valor fixo também somam metade do nível (confirmado pela mesa)
const chuva = linha("Chuva Restauradora de Allihanna (Absoluta)");
assert.ok(macro(chuva, { cura: chuva.xmagias_cura, acelerada: curaAcelerada(chuva) }).includes("{{Cura=[[@{xmagias_dano} + @{meio_nivel}]]}}"));
const consertar = linha("Consertar");
const reparar = versoesDaMagia(consertar, JSON.parse(fs.readFileSync(new URL("../data/magias-indice.json", import.meta.url), "utf8")));
for (const [nome, pv] of [["Reparar Objetos", 20], ["Reparar Objetos Maior", 100]]) {
  const versao = reparar.find((v) => v.nome.startsWith(nome) && v.dano === String(pv));
  assert.ok(macro(consertar, { versao, acelerada: curaAcelerada(consertar) }).includes(`{{Cura=[[${pv} + @{meio_nivel}]]}}`), nome);
}

/* Macro reescrita pelo jogador continua dele */
assert.ok(macroPadrao({ macro_texto: FICHA.repetiveis.magias3.salvos.macro_texto.inicial }) && macroPadrao({}));
assert.ok(!macroPadrao({ macro_texto: "{{Minha: [[1d6]]}}" }));

/* Texto: recolhido traz a versão lançada; o botão traz tudo */
const raio = linha("Raio de Frio");
assert.ok(!textoRecolhido(raio).includes("Raio Polar"));
assert.ok(textoRecolhido(raio, { nome: "Raio Polar" }).includes("15d6"));
assert.ok(textoDaMagia(raio, "todas").includes("Raio Polar") && textoDaMagia(raio).includes("9 metros"));
assert.ok(!textoDaMagia({ xmagias_descricao: "<img onerror=x>" }).includes("<img"), "texto escapado");
assert.equal(textoRecolhido({}), "");
console.log("chat-da-magia: ok");
