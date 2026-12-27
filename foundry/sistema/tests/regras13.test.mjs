/** Regras de 25/12/2026: traços de raça, Carisma da Tormenta, Devoto por reino, perícias treinadas, acuidade, avisos. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARMAS_DE_ACUIDADE, acuidadeDaArma, atualizacaoDeEscolha, blocosDeEscolha, bonusDeArma, escolhasDaLinha, sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { contextoDaProgressao } from "../module/roll20/contexto.mjs";
import { executarMacro, macroDeArma } from "../module/roll20/macro.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { contagemDePericias, periciasDeClasse, periciasTreinadas } from "../module/roll20/pericias.mjs";
import { montarCatalogo, montarProgressao, sincronizacaoDeHabilidades, talentoPorId, vagaParaTalento } from "../module/roll20/progressao.mjs";
import { atualizacaoDeRaca, blocoDaRaca } from "../module/roll20/racas.mjs";
import { REINOS, SIGO_AS_OBRIGACOES, reinoDe } from "../module/roll20/reinos.mjs";
import { TRACOS, sincronizacaoDaRaca, vagasDaRaca } from "../module/roll20/tracos-raciais.mjs";

const ler = (a) => JSON.parse(readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const indice = ler("racas-indice");
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"));
let n = 0;
const op = { novoId: () => `id${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function aplicar(alvo, update) {
  for (const [caminho, valor] of Object.entries(update)) {
    const partes = caminho.replace(/^system\./, "").split(".");
    let o = alvo;
    for (const p of partes.slice(0, -1)) o = o[p] ??= {};
    const u = partes.at(-1);
    if (u.startsWith("-=")) delete o[u.slice(2)]; else o[u] = valor;
  }
  return alvo;
}
const base = () => ({ for_valor: 10, des_valor: 10, con_valor: 10, int_valor: 10, sab_valor: 10, car_valor: 10, rep_class: {}, rep_talento: {}, rep_mods: {}, rep_arma: {} });
const sincronizar = (s) => { aplicar(s, sincronizacaoDaRaca(s, op)); return aplicar(s, sincronizacaoDeModificadores(s, op, [], catalogo)); };
const comRaca = (raca, mais = {}) => { const s = Object.assign(base(), { raca }, mais); aplicar(s, atualizacaoDeRaca(s, indice, { raca: true })); return sincronizar(s); };
const traco = (s, id, nome, marcar) => { aplicar(s, atualizacaoDeRaca(s, indice, { traco: { id, nome, marcar } })); return sincronizar(s); };
const num = (s, campo) => new FichaRoll20(structuredClone(s)).numero(campo);

/* ---------- Raças ---------- */
const alvos = new Set(FICHA.repetiveis.mods.salvos.xmod_tipo.opcoes);
for (const [nome, r] of Object.entries(TRACOS)) {
  assert.ok(indice[nome], `${nome}: não está no compêndio`);
  const efeitos = [...(r.bonus ?? []), ...(r.escolhas ?? []).flatMap((e) => (e.opcoes ?? []).flatMap((o) => o.efeitos ?? []))];
  for (const e of efeitos) assert.ok(alvos.has(e.alvo), `${nome}: parâmetro "${e.alvo}"`);
  for (const v of r.vagas ?? []) for (const t of v.nomes ?? []) assert.ok(talentoPorId(catalogo, `nomeado:${t}`).descricao, `${nome}: talento ${t}`);
}
const semNada = Object.keys(indice).filter((k) => !TRACOS[k]);
assert.deepEqual(semNada, ["Aggelus", "Sprites"], "raças sem bônus fixo, escolha ou arma natural");

// Fixos ligados, condicionais desligados
const orc = comRaca("Orcs");
const mods = (s) => Object.values(s.rep_mods);
assert.equal(num(orc, "dano_cac_outros"), 1);
assert.equal(num(orc, "intimidacao_outros"), 4);
assert.equal(num(orc, "ataque_cac_outros"), 0, "sensibilidade à luz entra desligada");
assert.ok(mods(orc).some((m) => /luz do sol/.test(m.xmod_nome) && !m.xmod_equip));
assert.ok(mods(orc).every((m) => m.xmod_fonte === "Raça"));
assert.deepEqual(sincronizacaoDeModificadores(orc, op, [], catalogo), {}, "nada muda na segunda vez");
// Troca de raça: saem as linhas antigas
orc.raca = "Humanos"; aplicar(orc, atualizacaoDeRaca(orc, indice, { raca: true })); sincronizar(orc);
assert.equal(mods(orc).length, 0);

// Armas naturais em Ataques; apagada pelo jogador não volta; sai com a raça
const troglo = comRaca("Trogloditas");
assert.deepEqual(Object.values(troglo.rep_arma).map((a) => [a.xarma_nome, a.xarma_dano]), [["Mordida", "1d6"]]);
assert.equal(num(troglo, "ca_outros"), 2);
troglo.rep_arma = {};
assert.deepEqual(sincronizacaoDaRaca(troglo, op), {}, "arma apagada à mão não volta");
const cac = comRaca("Caçadoras");
assert.equal(Object.keys(cac.rep_arma).length, 2);
cac.raca = "Elfos"; aplicar(cac, atualizacaoDeRaca(cac, indice, { raca: true })); sincronizar(cac);
assert.equal(Object.keys(cac.rep_arma).length, 0);

// Halfling: Atletismo por DES, e volta a FOR ao trocar
const half = comRaca("Halflings");
assert.equal(half.atletismo_hab, "@{des_mod}");
assert.equal(num(half, "fortitude_outros"), 2);
half.raca = "Humanos"; aplicar(half, atualizacaoDeRaca(half, indice, { raca: true })); sincronizar(half);
assert.equal(half.atletismo_hab, "@{for_mod}");

// Lefou: deformidade; escalada 4,5m, 9m com a Aprimorada
const lefou = comRaca("Lefou");
assert.equal(blocoDaRaca(lefou, indice).escolhas[0].faltam, 1);
traco(lefou, "deformidade", "Dedos rígidos");
assert.equal(lefou.deslocamento_escalada, 4.5);
lefou.rep_talento.a = { ordem: 1, nome: "Deformidade Aprimorada", xtal_vaga: "raca-lefou-1" };
sincronizar(lefou);
assert.equal(lefou.deslocamento_escalada, 9);
traco(lefou, "deformidade", "Dentes afiados");
assert.equal(lefou.deslocamento_escalada, 0);

// Voo de 18m: escolha do Meio-Elfo, e fichas antigas de Elfo-do-Céu e Feithnari com voo 0
const meio = comRaca("Meio-Elfos");
traco(meio, "variante", "Elfo-do-Céu: voo 18m");
assert.equal(meio.deslocamento_voo, 18);
traco(meio, "variante", "Elfo: Vigilância");
assert.equal(meio.deslocamento_voo, 0, "trocou a escolha: o voo sai");
for (const [raca, antes, depois] of [["Elfos-do-Céu", 0, 18], ["Feithnari", 0, 18], ["Elfos-do-Céu", 24, 24]]) {
  const s = Object.assign(base(), { raca, xprog_raca: JSON.stringify({ raca, pacote: "", atributos: [] }), deslocamento_voo: antes });
  sincronizar(s);
  assert.equal(s.deslocamento_voo, depois, `${raca} com voo ${antes}`);
  assert.deepEqual(sincronizacaoDaRaca(s, op), {}, "só uma vez");
}
assert.equal(num(lefou, "intimidacao_outros"), 4);
assert.ok(Object.values(lefou.rep_arma).some((a) => a.xarma_nome === "Mordida" && a.xarma_dano === "1d4"));

// Elfo: +1 de ataque só com a arma escolhida
const elfo = traco(comRaca("Elfos"), "arma", "Arco Longo");
assert.equal(bonusDeArma(elfo, { xarma_nome: "Arco longo +1", xarma_tipo: "@{ataque_dis}" }).ataque, 1);
assert.equal(bonusDeArma(elfo, { xarma_nome: "Florete" }).ataque, 0);

// Minauro: três de quatro; o talento abre a vaga e a habilidade abre outra escolha
const min = comRaca("Minauros");
for (const t of ["+2 em uma habilidade", "1 talento", "+4 em Diplomacia e Obter Informação", "1 perícia treinada da classe"]) traco(min, "tracos", t, true);
assert.equal(blocoDaRaca(min, indice).escolhas[0].feitas, 3, "a quarta não entra");
assert.equal(vagasDaRaca(min).length, 1);
traco(min, "habilidade", "CON");
assert.equal(num(min, "con"), 12);

// Linha com os traços em texto
const comTexto = comRaca("Elfos");
aplicar(comTexto, sincronizacaoDeHabilidades(comTexto, catalogo, op, { racas: indice }));
const linha = Object.values(comTexto.rep_talento)[0];
assert.ok(linha.nome === "Traços de Elfos" && linha.tipo === "Racial" && /Visão na Penumbra/.test(linha.descricao));
assert.deepEqual(sincronizacaoDeHabilidades(comTexto, catalogo, op), {}, "sem o índice das raças, a linha fica");

/* ---------- Tormenta: −2 de Carisma por talento (Lefou: −1) ---------- */
const tor = Object.assign(base(), { raca: "Humanos" });
tor.rep_talento = { a: { nome: "Carapaça" }, b: { nome: "Sangue Ácido" }, c: { nome: "Vitalidade" } };
sincronizar(tor);
assert.equal(num(tor, "car"), 6, "dois talentos: −4");
delete tor.rep_talento.b; sincronizar(tor);
assert.equal(num(tor, "car"), 8);
delete tor.rep_talento.a; sincronizar(tor);
assert.equal(num(tor, "car"), 10);
const lef = comRaca("Lefou", { rep_talento: { a: { nome: "Carapaça", xtal_vaga: "raca-lefou-1" }, b: { nome: "Sangue Ácido", xtal_vaga: "n1-geral" } } });
assert.equal(num(lef, "car"), 9, "o talento da raça do Lefou não conta; cada outro tira 1");
lef.rep_talento.c = { nome: "Visco Rubro", xtal_vaga: "n3-geral" }; sincronizar(lef);
assert.equal(num(lef, "car"), 8, "dois além do da raça: −2");
const linhaCar = () => mods(lef).find((m) => m.xmod_origem === "tormenta:carisma");
assert.equal(linhaCar().xmod_nome, "Talentos da Tormenta (2): −1 de Carisma cada");
lef.raca = "Humanos"; sincronizar(lef);
assert.equal(linhaCar().xmod_nome, "Talentos da Tormenta (3): −2 de Carisma cada", "ao trocar de raça, a linha acompanha");
assert.equal(linhaCar().xmod_extra, -6);
// Todo talento do grupo da Tormenta conta
for (const t of ler("talentos").filter((x) => x.system.grupo === "Talentos da Tormenta")) {
  const s = sincronizar(Object.assign(base(), { rep_talento: { a: { nome: t.name } } }));
  assert.ok(mods(s).some((m) => m.xmod_origem === "tormenta:carisma"), t.name);
}

/* ---------- Reinos e Devoto ---------- */
assert.equal(REINOS.length, 20);
assert.deepEqual(ler("reinos").map((r) => r.nome).sort(), [...REINOS].sort());
for (const [deus, reino] of [["Khalmyr", "Justiça"], ["Grande Oceano", "Mares"], ["Keenn", "Guerra"], ["Tanna-Toh", "Conhecimento"], ["Devoto das Trevas", "Trevas"], ["Paz", "Paz"], ["Fulano", ""]]) {
  assert.equal(reinoDe(deus), reino, deus);
}
const dev = Object.assign(base(), { raca: "Humanos", divindade: "Justiça", rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 1 } }, rep_talento: { d: { nome: "Devoto", xtal_vaga: "n1-geral" } } });
const caixa = escolhasDaLinha(dev, "d", catalogo);
assert.equal(caixa.opcoes[0].nome, SIGO_AS_OBRIGACOES);
assert.ok(caixa.regras.length);
assert.equal(montarProgressao(dev, catalogo).devoto.length, 0);
aplicar(dev, atualizacaoDeEscolha(dev, "d", SIGO_AS_OBRIGACOES, true));
const vagaDev = montarProgressao(dev, catalogo).devoto[0];
assert.ok(vagaDev.grupos.every((g) => /Magia|Metam|Poder Concedido|Sem o pré/.test(g.grupo)), vagaDev.grupos.map((g) => g.grupo).join());
dev.rep_talento.h = { nome: "Devoto", xtal_concedido: "clerigo:devoto" };
assert.equal(montarProgressao(dev, catalogo).devoto.length, 0, "com Devoto da classe nada muda");
assert.equal(blocosDeEscolha(dev, "d", catalogo).some((x) => x.caixa), false);

/* ---------- Perícias ---------- */
for (const c of catalogo.classes.filter((x) => x.categoria === "basica")) {
  assert.ok(periciasTreinadas(c)?.base === 4, `${c.nome}: perícias treinadas`);
  assert.equal(periciasTreinadas(c).quantas, c.id === "bardo" ? 3 : 1);
  assert.equal(periciasDeClasse(c).length, [...c.periciasDeClasse.matchAll(/\(/g)].length, `${c.nome}: lista de perícias`);
}
const conta = (s) => contagemDePericias(s, new FichaRoll20(structuredClone(s)), catalogo);
const gue = (mais = {}) => Object.assign(base(), { rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 1 } } }, mais);
assert.equal(conta(gue()).total, 4, "a perícia dada pela classe fica fora da conta");
assert.equal(conta(gue({ int_valor: 14 })).total, 6);
assert.equal(conta(gue({ int_valor: 10, int_temp: 4 })).total, 4, "Inteligência temporária não conta");
assert.equal(conta(gue({ int_valor: 1 })).total, 0, "no mínimo fica só a perícia da classe");
assert.equal(conta(base()), null, "sem classe");
// Fora da lista gasta duas; o Humano tem duas livres
const marcas = { atletismo_treinada: true, furtividade_treinada: true };
assert.deepEqual([conta(gue(marcas)).gasto, conta(gue({ ...marcas, raca: "Humanos" })).gasto, conta(gue({ ...marcas, raca: "Humanos" })).total], [3, 2, 6]);
// Especialidades: cada uma é uma perícia
const esp = gue({ conhecimento_treinada: true, rep_conhecimento: { a: { xconhecimento_nome: "Estratégia" }, b: { xconhecimento_nome: "Nobreza" }, c: { xconhecimento_nome: "Religião", xconhecimento_treinada: false } } });
assert.equal(conta(esp).gasto, 1, "Estratégia é da classe");
assert.equal(conta(gue({ int_valor: 14, rep_talento: { a: { nome: "Treino em Perícia" } } })).total, 6 + 3);
// A rolagem da especialidade sem a caixa perde o treino
for (const [p, chave] of [["conhecimento", "conhecimento:xconhecimento_teste"], ["oficio", "oficio:xatuacao_teste"], ["atuacao", "atuacao:xatuacao_teste"]]) {
  const total = async (treinada) => {
    const s = gue({ [`${p}_treinada`]: true, [`rep_${p}`]: { a: { [`x${p}_nome`]: "X", [`x${p}_valor`]: "2", [`x${p}_treinada`]: treinada } } });
    const f = new FichaRoll20(s);
    let formula = "";
    await executarMacro(FICHA.macros[chave], f, f.linha(p, "a"), async (x) => { formula = x; return { total: 0, formula: x, naturais: [] }; });
    return Function(`return ${formula.replace("1d20", "0").replace(/floor/g, "Math.floor").replace(/ceil/g, "Math.ceil")}`)();
  };
  assert.equal(await total(true) - await total(false), 4, `${p}: bônus de treino do 1º nível`);
}

/* ---------- Multiclasse: talento adicional ou perícia ---------- */
const multi = gue({ rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 4 }, b: { ordem: 2, xclass_nome: "Ladino", xclasse_nivel: 1 } }, atletismo_treinada: true });
const vm = montarProgressao(multi, catalogo).classes[1].vagas[0];
const doGrupo = (re) => vm.grupos.filter((g) => re.test(g.grupo)).flatMap((g) => g.opcoes.map((o) => o.nome));
assert.ok(doGrupo(/adicionais/).includes("Usar Venenos"));
assert.ok(doGrupo(/perícia treinada/).includes("Perícia treinada (Furtividade)"));
assert.ok(!doGrupo(/perícia treinada/).includes("Perícia treinada (Atletismo)"), "já treinada");
assert.equal(talentoPorId(catalogo, "pericia:ladino:furtividade").nome, "Perícia treinada (Furtividade)");
const antes = conta(multi).total;
multi.rep_talento.p = { nome: "Perícia treinada (Furtividade)", xtal_vaga: "c-ladino-adicional" };
assert.equal(conta(multi).total, antes, "a perícia da multiclasse fica fora da conta");

/* ---------- Avisos no topo e talento arrastado ---------- */
const n4 = gue({ raca: "Meio-Orcs", rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 4 } } });
const prog = montarProgressao(n4, catalogo);
assert.deepEqual(prog.ganhos.map((g) => `${g.onde}: ${g.texto}`), ["Raça: escolha 1 talento de combate", "1º nível: escolha 2 talentos (quaisquer)",
  "Golpes Marciais, 1º nível: escolha 2 golpes", "Posturas, 2º nível: escolha 2 posturas",
  "3º nível: escolha 1 talento (qualquer um)", "4º nível: escolha 1 talento de combate, magia, Tormenta ou poder concedido", "4º nível: escolha 1 talento de destino ou de classe"]);
assert.equal(vagaParaTalento(prog, catalogo, "Ataque Poderoso"), "raca-meio-orc-1");
assert.equal(vagaParaTalento(prog, catalogo, "Foco em Perícia"), "n1-extra");
assert.equal(vagaParaTalento(prog, catalogo, "Vanguarda"), "n4-classe", "talento de classe vai primeiro para a vaga de classe");
// Regra de 27/12/2026: o talento dos níveis ímpares pode ser de classe; o da raça não
const temDeClasse = (v) => v.grupos.some((g) => g.opcoes.some((o) => o.id.startsWith("classe:")));
assert.ok(prog.niveis.flatMap((x) => x.vagas).filter((x) => x.tipo === "geral").every(temDeClasse));
assert.ok(!montarProgressao({ ...n4, raca: "Humanos" }, catalogo).racial.some(temDeClasse), "talento da raça nunca é de classe");
n4.rep_talento.z = { nome: "Ataque Poderoso", xtal_vaga: "raca-meio-orc-1" };
assert.ok(!montarProgressao(n4, catalogo).ganhos.some((g) => g.onde === "Raça"), "o aviso some depois de escolher");
n4.raca = "Elfos";
assert.deepEqual(montarProgressao(n4, catalogo).semVaga, ["Ataque Poderoso"], "a vaga da raça antiga não existe mais");
const vel = montarProgressao(gue({ raca: "Velocis" }), catalogo).racial;
assert.equal(vel.length, 2);
assert.equal(vagaParaTalento(montarProgressao(gue({ raca: "Velocis" }), catalogo), catalogo, "Corrida"), "raca-veloci-1");

/* ---------- Acuidade ---------- */
assert.deepEqual([...ARMAS_DE_ACUIDADE].sort(), ler("armas").filter((a) => /acuidade/i.test(a.system.propriedades)).map((a) => a.name).sort(), "lista igual à das armas");
const s = gue({ for_valor: 10, des_valor: 18 });
assert.equal(acuidadeDaArma(s, { xarma_nome: "Florete" }).comDestreza, false, "começa com Força");
assert.ok(acuidadeDaArma(s, { xarma_nome: "Florete", xarma_hab_ataque: "@{des_mod}" }).comDestreza);
assert.ok(!acuidadeDaArma(s, { xarma_nome: "Machado", xarma_hab_ataque: "@{des_mod}" }).comDestreza, "sem Acuidade não troca");
assert.ok(!acuidadeDaArma(s, { xarma_nome: "Florete" }).sagaz);
s.rep_talento.a = { nome: "Ataque Sagaz" };
assert.ok(acuidadeDaArma(s, { xarma_nome: "Florete" }).sagaz && !acuidadeDaArma(s, { xarma_nome: "Machado" }).sagaz);
s.rep_talento.a.xtal_semprereq = "4º nível";
assert.ok(!acuidadeDaArma(s, { xarma_nome: "Florete" }).sagaz);
{
  s.rep_arma = { a: { xarma_nome: "Florete", xarma_dano: "1d6", xarma_tipo: "@{ataque_cac}" } };
  const f = new FichaRoll20(s);
  const ataque = async (comDestreza) => {
    const formulas = [];
    const macro = f.linha("arma", "a").salvos?.macro_texto ?? FICHA.repetiveis.arma.salvos.macro_texto.inicial;
    await executarMacro(macroDeArma(macro, "@{ataque_cac}", { ataque: 0, dano: 0, margem: 0, critico: 18, comDestreza }), f, f.linha("arma", "a"),
      async (x) => { formulas.push(x); return { total: 0, formula: x, naturais: [] }; });
    const x = formulas.find((q) => q.startsWith("1d20"));
    return Function(`return ${x.replace(/1d20(cs>\d+)?/, "0").replace(/floor/g, "Math.floor").replace(/ceil/g, "Math.ceil")}`)();
  };
  assert.equal(await ataque(true) - await ataque(false), 4, "ataque com DES 18 no lugar de FOR 10");
}

/* ---------- Contexto da ficha ---------- */
{
  const f = new FichaRoll20(structuredClone(n4));
  const c = contextoDaProgressao(n4, f, f.paraTemplate(n4).reps.talento, { catalogo, racas: indice });
  assert.ok(c.prog.avisosDoTopo.length <= 5 && c.pericias_conta.total && c.reinos.length === 20);
  assert.equal(contextoDaProgressao(n4, f, [], {}).prog.pendentes, 0, "sem catálogo não quebra");
}
console.log("regras13.test.mjs: todos os testes passaram");
