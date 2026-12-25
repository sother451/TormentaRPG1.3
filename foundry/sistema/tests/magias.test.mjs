import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { executarMacro } from "../module/roll20/macro.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { danoDaMagia, aprimorarDaMagia } from "../ferramentas/enriquecer-magias.mjs";
import { atualizacaoDeMagias, custoDoLancamento, macroDeMagia, curaAcelerada, conteudoDoLancamento, magiaDoIndice, limparTextoAntigo, dadosDoNivelZero, magiaBase, noCompendio, planoDeLimpeza, anotacaoDoItem, escolasDaMagia, passaNoFiltro, maiorNivelDeMagia, reservaDaMagia, semDano, versoesDaMagia } from "../module/roll20/magias.mjs";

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
const { versoes: versoesCFL, ...baseCFL } = indice["Curar Ferimentos Leves"];
assert.deepEqual(baseCFL, { pm: 1, dano: "1d8+1", cura: true });
const massa = versoesCFL.find((v) => v.nome.endsWith("Leves em Massa"));
assert.deepEqual(massa, { nome: "Curar Ferimentos Leves em Massa", pm: 5, dano: "1d8+9", cura: true });
assert.equal(new Set(magias.map((m) => `${m.system.ciclo} ${m.name}`)).size, magias.length, "sem nome repetido no mesmo nível");

/* Arrastar do compêndio: a linha já vem com custo, dano, cura e Aprimorar */
const cfl = magia("Curar Ferimentos Leves");
const { secao, dados } = linhaDeItem({ type: "magia", name: cfl.name, system: cfl.system });
assert.equal(secao, "magias1");
assert.equal(dados.xmagias_pm, 1);
assert.equal(dados.xmagias_dano, "1d8+1");
assert.equal(dados.xmagias_cura, true);
assert.equal(linhaDeItem({ type: "magia", name: "Raio de Luz", system: magia("Raio de Luz").system }).dados.xmagias_procedencia, "Divina");

const paraFicha = (nome) => linhaDeItem({ type: "magia", name: nome, system: magia(nome).system }).dados;
assert.equal(paraFicha("Bola de Fogo").xmagias_descritor, "Fogo", "\"Evocação, Fogo\": o descritor que a ficha tem");
assert.equal(paraFicha("Aprimorar Atributo").xmagias_procedencia, "Nenhum", "arcana e divina");
// Como no site: nos dois níveis, com o mesmo nome.
assert.deepEqual(magias.filter((m) => m.name === "Antipatia").map((m) => linhaDeItem(m).dados).map((d) => [d.xmagias_pm, d.xmagias_procedencia]), [[8, "Arcana"], [9, "Divina"]]);
assert.ok(!magias.some((m) => /\((Arcana|Divina)\)$/.test(m.name)));
assert.equal(magiaDoIndice(indice, "Antipatia", "Divina").pm, 9);
assert.equal(magiaDoIndice(indice, "Antipatia", "Arcana").pm, 8);
assert.equal(magiaDoIndice(indice, "Antipatia (Divina)", "Divina").pm, 9, "nome que as fichas da v0.7 já têm");

/* Versões: custo próprio, pela tradição da magia na ficha */
const nomes = (linha) => versoesDaMagia(linha, indice).map((v) => `${v.nome} ${v.pm}`);
assert.ok(nomes({ xmagias_nome: "Compreender Idiomas", xmagias_procedencia: "Arcana" }).includes("Idiomas 3"));
assert.ok(nomes({ xmagias_nome: "Compreender Idiomas", xmagias_procedencia: "Divina" }).includes("Idiomas 4"));
assert.ok(nomes({ xmagias_nome: "Compreender Idiomas", xmagias_procedencia: "Nenhum" }).includes("Idiomas (Divina) 4"));
assert.ok(!nomes({ xmagias_nome: "Escuridão", xmagias_procedencia: "Arcana" }).some((n) => n.startsWith("Escuridão Profunda")), "só divina");
assert.deepEqual(nomes({ xmagias_nome: "Magia Inventada" }), []);
assert.equal(nomes({ xmagias_nome: "Invocar Monstro" }).length, 8, "I é a magia base; II a IX são versões");
assert.equal(magiaDoIndice(indice, "Misseis Mágicos"), indice["Mísseis Mágicos"], "nome antigo sem acento");
assert.equal(custoDoLancamento({ xmagias_pm: 1 }, massa), 5);
const comVersao = macroDeMagia(FICHA.repetiveis.magias1.salvos.macro_texto.inicial, { cura: true, gasto: 5, versao: massa });
assert.ok(comVersao.includes("{{Cura: [[1d8+9 + @{meio_nivel}]]}}") && !comVersao.includes("{{Dano:"));
assert.ok(comVersao.includes("{{Versão: Curar Ferimentos Leves em Massa}}"));
assert.ok(macroDeMagia(FICHA.repetiveis.magias1.salvos.macro_texto.inicial, { versao: { nome: "X", pm: 3, dano: "", cura: false } }).includes("@{xmagias_dano} + @{dano_magia}"), "versão sem dano próprio usa o da base");
const janela = conteudoDoLancamento({ nome: "Curar Ferimentos Leves", base: 1, opcoes: versoesCFL, maximo: 3, disponivel: 2 });
assert.ok(janela.includes('type="checkbox" name="aprimorar"') && janela.includes("2 PM — Curar Ferimentos Moderados: 2d8+3<"));
assert.ok(janela.includes("5 PM — Curar Ferimentos Leves em Massa: 1d8+9 (acima do seu máximo, 3 PM; faltam PM)"));
assert.ok(conteudoDoLancamento({ nome: "Inventada", base: 1 }).includes('name="extra"'), "fora do compêndio: PM a mais livre");

/* Aprimorar: cada custo com o nome, o dano e o efeito das tabelas do site */
const opcao = (nome, pm, filtro = () => true) => indice[nome].versoes.find((v) => v.pm === pm && filtro(v));
assert.equal(indice["Mísseis Mágicos"].dano, "2d4+2", "1 PM: dois dardos");
assert.deepEqual([2, 3, 5, 9].map((pm) => { const o = opcao("Mísseis Mágicos", pm); return `${o.nome}|${o.dano}|${o.efeito}`; }), [
  "Mísseis Mágicos|3d4+3|3 dardos de 1d4+1 cada", "Mísseis Mágicos Maior|4d6+8|4 dardos de 1d6+2 cada",
  "Mísseis Mágicos Supremo|6d8+18|6 dardos de 1d8+3 cada", "Mísseis Mágicos Supremo|10d8+30|10 dardos de 1d8+3 cada"]);
// O custo é o nível da versão, sem somar ao da magia base
const lista = (nome) => indice[nome].versoes.map((v) => `${v.pm} ${v.nome}${v.dano ? ` ${v.dano}` : ""}`);
assert.deepEqual(lista("Combustão"), ["3 Combustão em Massa"]);
assert.deepEqual(lista("Ataque Certeiro"), ["4 Ataque Certeiro Maior"]);
assert.deepEqual(lista("Toque Chocante"), ["3 Toque Chocante Maior 4d8"]);
assert.deepEqual(lista("Choque Estático"), ["6 Choque Estático Maior 8d8"]);
assert.deepEqual(versoesCFL.map((v) => `${v.pm} ${v.dano}`), ["2 2d8+3", "3 3d8+5", "4 4d8+7", "5 1d8+9", "6 2d8+11", "7 3d8+13", "8 4d8+15"]);
const armaMagica = (xmagias_procedencia) => nomes({ xmagias_nome: "Arma Mágica", xmagias_procedencia });
assert.deepEqual(armaMagica("Arcana"), ["Arma Mágica Maior 3", "Arma Mágica Suprema 5"]);
assert.deepEqual(armaMagica("Divina"), ["Arma Mágica Maior 4", "Arma Mágica Suprema 6"]);
assert.ok(!/\+3 PM/.test(paraFicha("Combustão").xmagias_descricao));
assert.equal(opcao("Aumentar Pessoa", 8).nome, "Aumentar Pessoa em Massa", "massa 4 PM + Aprimorar 4 PM");
assert.equal(indice["Escudo Arcano"].versoes.length, 2, "Maior e Supremo");
assert.equal(indice["Espírito Animal"].versoes.length, 4, "\"escolha a versão\" não soma +1 PM");
for (const [nome, m] of Object.entries(indice)) for (const v of m.versoes ?? []) assert.ok(v.pm >= m.pm && v.pm <= 9, `${nome}: ${v.nome} ${v.pm} PM`);
const macroMisseis = macroDeMagia(FICHA.repetiveis.magias1.salvos.macro_texto.inicial, { gasto: 3, restante: 4, versao: opcao("Mísseis Mágicos", 3), detalhes: "x" });
assert.ok(macroMisseis.includes("{{Dano: [[4d6+8 + @{dano_magia} ]]}}") && macroMisseis.includes("{{Versão: Mísseis Mágicos Maior: 4 dardos de 1d6+2 cada}}")
  && macroMisseis.includes("{{@{xmagias_detalhes}}}{{@{xmagias_descricao}}}"));

/* Maior nível de magia: um a cada 2 níveis (a cada 3 em ranger, cruzado...) */
const conjurador = (...cs) => maiorNivelDeMagia({ rep_class: Object.fromEntries(cs.map(([xclass_nome, xclasse_nivel], i) => [i, { xclass_nome, xclasse_nivel }])) });
assert.deepEqual([conjurador(["Necromante", 1]), conjurador(["Clérigo", 5]), conjurador(["Druida", 20]), conjurador(["Ranger", 7]), conjurador(["Ranger", 20]),
  conjurador(["Geomante (Naturalista)", 3], ["Guerreiro", 9]), conjurador(["Guerreiro", 9])], [1, 3, 9, 3, 6, 2, null]);

/* Nível 0: dados de dano a mais = maior nível de magia − 2 */
assert.deepEqual([null, 1, 2, 3, 5, 9].map(dadosDoNivelZero), [0, 0, 0, 1, 3, 7]);
const macro0 = FICHA.repetiveis.magias0.salvos.macro_texto.inicial;
const zero = (info) => macroDeMagia(macro0, { dano: "1d3", dadosExtras: 3, ...info });
assert.ok(zero().includes("{{Dano: [[4d3 + @{dano_magia} ]]}}") && zero().includes("{{Nível 0: +3 dados de dano"));
assert.ok(zero({ dadosExtras: 0 }).includes("{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}"));
assert.ok(zero({ versao: opcao("Raio de Frio", 8), gasto: 8 }).includes("{{Dano: [[15d6 + @{dano_magia} ]]}}"), "Raio Polar é de 8º nível: sem o bônus");
assert.ok(!zero({ cura: true }).includes("4d3") && !zero({ semDano: true }).includes("Dano:"), "só dados de dano");

/* Texto da magia: só a regra, sem o que as caixas já mostram, sem listas e fonte */
const raio = paraFicha("Raio de Frio");
assert.ok(raio.xmagias_descricao.startsWith("Você dispara um raio de frio. Faça um ataque de toque à distância. Se acertar, o alvo sofre 1d3"));
assert.equal(raio.xmagias_detalhes, "Alcance: 9 metros · Duração: Instantânea");
for (const m of magias) {
  const t = paraFicha(m.name).xmagias_descricao;
  assert.ok(!/^(Procedência|Escola|Execução):|\n(Listas|Classes|Fonte): /.test(t), `${m.name}: texto só com a regra`);
}
const textos = ler("magias-textos");
const velha = "Procedência: Bardo, Feiticeiro, Mago\nEscola: Frio\nExecução: Ação Padrão\nAlcance: 9 metros\nAlvo/Área: Raio\nDuração: Instantânea\nResistência: Reflexos\n\n"
  + "Você dispara um raio de frio. Faça um\nataque de toque à distância. Se acertar, o alvo\nsofre 1d3 pontos de dano.\nListas: Bardo, Feiticeiro, Mago\nFonte: Manual Básico.206";
assert.equal(limparTextoAntigo(velha), "Você dispara um raio de frio. Faça um ataque de toque à distância. Se acertar, o alvo sofre 1d3 pontos de dano.");
const comVelha = { rep_magias0: { a: { xmagias_nome: "Raio de Frio", xmagias_dano: "0", xmagias_descricao: `${velha}\nMinha anotação` },
  b: { xmagias_nome: "Raio Inventado", xmagias_descricao: velha }, c: { xmagias_nome: "Raio de Frio", xmagias_dano: "2d3", xmagias_descricao: "texto do jogador" } },
  rep_magias1: { m: { xmagias_nome: "Mísseis Mágicos", xmagias_pm: 1, xmagias_dano: "1d4+1" } } };
assert.deepEqual(atualizacaoDeMagias(comVelha, indice, textos), {
  "system.rep_magias0.a.xmagias_descricao": `${raio.xmagias_descricao}\n\nMinha anotação`, "system.rep_magias0.a.xmagias_detalhes": raio.xmagias_detalhes,
  "system.rep_magias0.a.xmagias_dano": "1d3", "system.rep_magias0.b.xmagias_descricao": limparTextoAntigo(velha), "system.rep_magias1.m.xmagias_dano": "2d4+2"
}, "texto antigo trocado, anotação e o que o jogador escreveu ficam");

/* Cópias da v0.2.0 (texto terminava com Listas, Alteração 1.3 e Fonte) */
const FIM = "<p><strong>Listas:</strong> Bardo, Feiticeiro, Mago</p><p><strong>Alteração 1.3:</strong> Aprimorar (+1 PM): Você dispara um dardo adicional.</p><p><strong>Fonte:</strong> Manual Básico.194</p>";
const copia = (name, descricao = `<p>Você pode dispará-\n-las. Esta magia também\nnão afeta objetos</p>${FIM}`) => ({ name, type: "magia",
  system: { descricao, procedencia: "Bardo, Feiticeiro, Mago", ciclo: 1 }, flags: { tormenta13: { source: "tormenta-1.3" } } });
assert.equal(magiaBase(indice, "Misseis Mágicos Maior"), "Mísseis Mágicos");
assert.equal(magiaBase(indice, "Mísseis Mágicos"), null, "a base não é versão de ninguém");
assert.equal(noCompendio(magias, "Misseis Mágicos").name, "Mísseis Mágicos");
assert.equal(noCompendio(magias, "Expulsão", "Divina").system.ciclo, 4);
assert.equal(noCompendio(magias, "Expulsão", "", 5).system.ciclo, 5);
const { copias: plano, faltam } = planoDeLimpeza([copia("Misseis Mágicos"), copia("Misseis Mágicos Maior"), copia("Magia Inventada"),
  copia("Misseis Mágicos Supremo", `<p>x</p>${FIM}<p>anotação do mestre</p>`), copia("Raio de Frio", "<p>texto do mestre</p>"),
  { ...copia("Misseis Mágicos Maior"), flags: {} }], indice, magias);
assert.deepEqual(faltam, [], "poucas cópias: não traz a lista inteira");
assert.deepEqual(plano.map((p) => [p.item.name, p.acao, p.atual?.name]), [["Misseis Mágicos", "trocar", "Mísseis Mágicos"],
  ["Misseis Mágicos Maior", "apagar", "Mísseis Mágicos"], ["Magia Inventada", "apagar", undefined], ["Misseis Mágicos Supremo", "limpar", undefined]],
  "anotada não é apagada; texto próprio e item de fora do sistema ficam como estão");
assert.ok(!/Listas|Fonte|Alteração/.test(plano[3].descricao) && plano[3].descricao.includes("anotação do mestre"));
assert.equal(anotacaoDoItem(plano[3].item.system.descricao), "<p>anotação do mestre</p>");
assert.deepEqual(planoDeLimpeza(magias, indice, magias), { copias: [], faltam: [] }, "o compêndio atual não tem nada para limpar");
for (const m of magias) assert.equal(magiaBase(indice, m.name), null, `${m.name} também é versão de outra magia do compêndio`);
const linhaDa020 = linhaDeItem(copia("Misseis Mágicos")).dados.xmagias_descricao;
assert.ok(/\nListas: /.test(linhaDa020));
assert.equal(limparTextoAntigo(linhaDa020), "Você pode dispará-las. Esta magia também não afeta objetos\n\nAprimorar (+1 PM): Você dispara um dardo adicional.");
assert.equal(atualizacaoDeMagias({ rep_magias1: { m: { xmagias_nome: "Misseis Mágicos", xmagias_pm: 1, xmagias_dano: "2d4+2", xmagias_descricao: linhaDa020 } } }, indice, textos)["system.rep_magias1.m.xmagias_descricao"],
  textos["Mísseis Mágicos"].texto, "linha que já estava na ficha");

/* Filtro do compêndio */
const comFiltro = (f) => magias.filter((m) => passaNoFiltro(m, f));
assert.equal(comFiltro({}).length, magias.length);
assert.ok(comFiltro({ tradicao: "Arcana" }).length < magias.length && comFiltro({ tradicao: "Divina" }).length < magias.length);
assert.ok(magias.every((m) => passaNoFiltro(m, { tradicao: "Arcana" }) || passaNoFiltro(m, { tradicao: "Divina" })), "toda magia tem tradição");
assert.deepEqual(comFiltro({ tradicao: "Divina" }).filter((m) => m.name === "Expulsão").map((m) => m.system.ciclo), [4]);
assert.ok(comFiltro({ tradicao: "Arcana", escola: "Fogo" }).some((m) => m.name === "Bola de Fogo") && !comFiltro({ escola: "Frio" }).some((m) => m.name === "Bola de Fogo"));
assert.equal(new Set(magias.flatMap(escolasDaMagia)).size, 26, "as escolas e descritores do site");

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
assert.equal(custoDoLancamento({ xmagias_pm: 1 }, null, 3), 4);
assert.equal(custoDoLancamento({ xmagias_pm: 3 }), 3);

/* Macro: Cura no lugar de Dano; sem dano some a linha; gasto de PM no fim */
const padrao = FICHA.repetiveis.magias1.salvos.macro_texto.inicial;
assert.ok(padrao.includes("{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}"), "linha de dano padrão do Roll20");
const comCura = macroDeMagia(padrao, { cura: true, gasto: 3, extra: 2, restante: 7 });
assert.ok(comCura.includes("{{Cura: [[@{xmagias_dano} + @{meio_nivel}]]}}") && !comCura.includes("{{Dano:"));
assert.ok(comCura.endsWith("{{PM: 3 PM, 2 a mais em Aprimorar, restam 7}}"));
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
  "system.rep_magias1.a.xmagias_cura": true
});

console.log("magias.test.mjs: todos os testes passaram");
