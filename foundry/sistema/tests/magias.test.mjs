import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { executarMacro } from "../module/roll20/macro.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { danoDaMagia, aprimorarDaMagia } from "../ferramentas/enriquecer-magias.mjs";
import { atualizacaoDeMagias, custoDoLancamento, macroDeMagia, curaAcelerada, conteudoDoLancamento, magiaDoIndice, reservaDaMagia, semDano, versoesDaMagia } from "../module/roll20/magias.mjs";

const ler = (arquivo) => JSON.parse(readFileSync(new URL(`../data/${arquivo}.json`, import.meta.url), "utf8"));
const magias = ler("magias");
const indice = ler("magias-indice");
const magia = (nome) => magias.find((m) => m.name === nome);

/* Dados do compêndio: custo = círculo; dano/cura tirados do texto */
for (const m of magias) assert.equal(m.system.custoPM, m.system.ciclo, `${m.name}: PM = círculo`);
assert.deepEqual(danoDaMagia("Você dispara um raio. O alvo sofre 1d3 pontos de dano e fica lento."), { dano: "1d3", cura: false });
assert.deepEqual(danoDaMagia("A lâmina causa 1d4 de dano sônico substituindo o golpe."), { dano: "1d4", cura: false });
assert.deepEqual(danoDaMagia("Energia positiva que recupera 1d8+1 pontos de vida da criatura tocada."), { dano: "1d8+1", cura: true });
assert.deepEqual(danoDaMagia("A vítima sofre 1d6 pontos de dano temporário de Força."), { dano: "", cura: false }, "dano de atributo não");
assert.deepEqual(danoDaMagia("Fica apavorada por 1d4 rodadas."), { dano: "", cura: false });
assert.equal(aprimorarDaMagia("... Aprimorar (+2 PM): mais 1d8 de dano."), 2);
assert.equal(magia("Bola de Fogo").system.dano, "6d6");
assert.equal(magia("Curar Ferimentos Leves").system.cura, true);
assert.equal(magia("Lâmina Fantasma").system.dano, "1d4");
assert.ok(magias.filter((m) => m.system.aprimorar).length >= 20, "magias com Aprimorar");
const { versoes: versoesCFL, ...baseCFL } = indice["Curar Ferimentos Leves"];
assert.deepEqual(baseCFL, { pm: 1, dano: "1d8+1", cura: true, aprimorar: 1 });
assert.deepEqual(versoesCFL[0], { nome: "Curar Ferimentos Leves em Massa", pm: 5, dano: "1d8+9", cura: true });
assert.equal(new Set(magias.map((m) => m.name)).size, magias.length, "sem nomes repetidos");

/* Arrastar do compêndio: a linha já vem com custo, dano, cura e Aprimorar */
const cfl = magia("Curar Ferimentos Leves");
const { secao, dados } = linhaDeItem({ type: "magia", name: cfl.name, system: cfl.system });
assert.equal(secao, "magias1");
assert.equal(dados.xmagias_pm, 1);
assert.equal(dados.xmagias_dano, "1d8+1");
assert.equal(dados.xmagias_cura, true);
assert.equal(dados.xmagias_aprimorar, 1);
assert.equal(linhaDeItem({ type: "magia", name: "Raio de Luz", system: magia("Raio de Luz").system }).dados.xmagias_procedencia, "Divina");

const paraFicha = (nome) => linhaDeItem({ type: "magia", name: nome, system: magia(nome).system }).dados;
assert.equal(paraFicha("Bola de Fogo").xmagias_descritor, "Fogo", "\"Evocação, Fogo\": o descritor que a ficha tem");
assert.equal(paraFicha("Aprimorar Atributo").xmagias_procedencia, "Nenhum", "arcana e divina");
assert.equal(paraFicha("Antipatia (Arcana)").xmagias_pm, 8);
assert.equal(paraFicha("Antipatia (Divina)").xmagias_pm, 9);
assert.equal(paraFicha("Antipatia (Divina)").xmagias_procedencia, "Divina");

/* Versões: custo próprio, pela tradição da magia na ficha */
const nomes = (linha) => versoesDaMagia(linha, indice).map((v) => `${v.nome} ${v.pm}`);
assert.ok(nomes({ xmagias_nome: "Compreender Idiomas", xmagias_procedencia: "Arcana" }).includes("Idiomas 3"));
assert.ok(nomes({ xmagias_nome: "Compreender Idiomas", xmagias_procedencia: "Divina" }).includes("Idiomas 4"));
assert.ok(nomes({ xmagias_nome: "Compreender Idiomas", xmagias_procedencia: "Nenhum" }).includes("Idiomas (Divina) 4"));
assert.ok(!nomes({ xmagias_nome: "Escuridão", xmagias_procedencia: "Arcana" }).some((n) => n.startsWith("Escuridão Profunda")), "só divina");
assert.deepEqual(nomes({ xmagias_nome: "Magia Inventada" }), []);
assert.equal(nomes({ xmagias_nome: "Invocar Monstro" }).length, 8, "I é a magia base; II a IX são versões");
assert.equal(magiaDoIndice(indice, "Misseis Mágicos"), indice["Mísseis Mágicos"], "nome antigo sem acento");
const massa = versoesCFL[0];
assert.equal(custoDoLancamento({ xmagias_pm: 1, xmagias_aprimorar: 1 }, 0, massa), 5);
const comVersao = macroDeMagia(FICHA.repetiveis.magias1.salvos.macro_texto.inicial, { cura: true, gasto: 5, versao: massa });
assert.ok(comVersao.includes("{{Cura: [[1d8+9 + @{meio_nivel}]]}}") && !comVersao.includes("{{Dano:"));
assert.ok(comVersao.includes("{{Versão: Curar Ferimentos Leves em Massa}}"));
assert.ok(macroDeMagia(FICHA.repetiveis.magias1.salvos.macro_texto.inicial, { versao: { nome: "X", pm: 3, dano: "", cura: false } }).includes("@{xmagias_dano} + @{dano_magia}"), "versão sem dano próprio usa o da base");
const janela = conteudoDoLancamento("Curar Ferimentos Leves", 1, 1, versoesCFL);
assert.ok(janela.includes("Curar Ferimentos Leves em Massa (5 PM)") && janela.includes('name="vezes"'));
assert.ok(!conteudoDoLancamento("Bola de Fogo", 3, 0, versoesCFL).includes('name="vezes"'));

/* Reserva de PM pela tradição */
const multi = { rep_pms: {
  arc: { ordem: 1, xpm_tradicao: "Arcana", xpm_atual: 10 },
  div: { ordem: 2, xpm_tradicao: "Divina", xpm_atual: 8, xpm_uso: true }
} };
assert.equal(reservaDaMagia(multi, "Arcana"), "arc");
assert.equal(reservaDaMagia(multi, "Divina"), "div");
assert.equal(reservaDaMagia(multi, "Nenhum"), "div", "magia das duas listas: a reserva marcada Uso");
assert.equal(reservaDaMagia({ rep_pms: { a: { ordem: 1, xpm_uso: true } } }, "Arcana"), "a", "sem reserva da tradição: a de Uso");
assert.equal(reservaDaMagia({ rep_pms: { a: { ordem: 1 }, b: { ordem: 2 } } }, "Divina"), "a");
assert.equal(reservaDaMagia({}, "Arcana"), null);

/* Custo com Aprimorar */
assert.equal(custoDoLancamento({ xmagias_pm: 1, xmagias_aprimorar: 2 }, 3), 7);
assert.equal(custoDoLancamento({ xmagias_pm: 3 }), 3);

/* Macro: Cura no lugar de Dano; sem dano some a linha; gasto de PM no fim */
const padrao = FICHA.repetiveis.magias1.salvos.macro_texto.inicial;
assert.ok(padrao.includes("{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}"), "linha de dano padrão do Roll20");
const comCura = macroDeMagia(padrao, { cura: true, gasto: 3, vezes: 2, restante: 7 });
assert.ok(comCura.includes("{{Cura: [[@{xmagias_dano} + @{meio_nivel}]]}}") && !comCura.includes("{{Dano:"));
assert.ok(comCura.endsWith("{{PM: 3 PM, aprimorada 2×, restam 7}}"));
assert.ok(!macroDeMagia(padrao, { semDano: true }).includes("Dano"));
assert.equal(macroDeMagia("minha macro", { cura: true }), "minha macro", "macro reescrita pelo jogador não muda");
assert.equal(semDano({ xmagias_dano: "0" }), true);

const ficha = new FichaRoll20({ sab_valor: 14, rep_class: { a: { xclasse_nivel: 8, xclasse_bba: "0.5" } }, rep_magias1: { m: { ordem: 1, ...dados, macro_texto: padrao } } });
const resultado = await executarMacro(macroDeMagia(padrao, { cura: true, gasto: 1, restante: 5 }), ficha, ficha.linha("magias1", "m"),
  async (formula) => ({ total: formula === "1d8+1 + floor(8/2)" ? 10 : 0, formula, naturais: [] }));
assert.ok(resultado.rolagens.some((r) => r.total === 10), "cura soma metade do nível (8º: +4)");
const acelerada = magia("Imbuir Cura Acelerada");
const linhaAcelerada = linhaDeItem({ type: "magia", name: acelerada.name, system: acelerada.system }).dados;
assert.equal(curaAcelerada(linhaAcelerada), true);
assert.equal(curaAcelerada(dados), false, "Curar Ferimentos Leves não é cura acelerada");
assert.ok(macroDeMagia(padrao, { cura: true, acelerada: true }).includes("{{Cura: [[@{xmagias_dano}]]}}"), "cura acelerada não soma metade do nível");
assert.deepEqual([magia("Regeneração").system.cura, magia("Regeneração").system.dano], [true, "4d8+13"]);
for (const n of ["Restauração Menor", "Recuperar Musculatura"]) assert.deepEqual([magia(n).system.cura, magia(n).system.dano], [false, ""], `${n}: cura atributo, não PV`);
assert.deepEqual([magia("Dano ao Contrário").system.cura, magia("Dano ao Contrário").system.dano], [false, ""], "50 PV é só o exemplo do texto");
assert.ok(resultado.html.includes("Cura: <span"), resultado.html);
assert.ok(resultado.html.includes("PM: 1 PM, restam 5"));

/* Fichas antigas: magias com PM 0 ganham o custo; o que o jogador preencheu fica */
const antiga = { rep_magias1: {
  a: { xmagias_nome: "Curar Ferimentos Leves", xmagias_pm: 0, xmagias_dano: "0" },
  b: { xmagias_nome: "Bola de Fogo", xmagias_pm: 5, xmagias_dano: "8d6" },
  c: { xmagias_nome: "Magia Inventada", xmagias_pm: 0 }
} };
assert.deepEqual(atualizacaoDeMagias(antiga, indice), {
  "system.rep_magias1.a.xmagias_pm": 1, "system.rep_magias1.a.xmagias_dano": "1d8+1",
  "system.rep_magias1.a.xmagias_cura": true, "system.rep_magias1.a.xmagias_aprimorar": 1
});

console.log("magias.test.mjs: todos os testes passaram");
