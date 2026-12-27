import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { montarCatalogo, montarProgressao, podeAdicionarTalento, talentosDoVigesimo, talentosAdicionaisDaClasse, talentoPorId,
  linhaDeTalento } from "../module/roll20/progressao.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../module/roll20/prerequisitos.mjs";
import { proficienciasDoTexto } from "../module/roll20/armadura.mjs";
import { BONUS_DE_HABILIDADES, BONUS_DE_TALENTOS_DE_CLASSE, ESCOLHAS_NA_LINHA, modificadoresDosTalentos, identificarTalento,
  sincronizacaoDeModificadores, escolhasDaLinha, atualizacaoDeEscolha, bonusDeArma } from "../module/roll20/bonus-talentos.mjs";
import { slug } from "../module/roll20/progressao.mjs";

const ler = (arquivo) => JSON.parse(readFileSync(new URL(`../data/${arquivo}.json`, import.meta.url), "utf8"));
const classes = ler("classes-progressao");
const catalogo = montarCatalogo(ler("talentos"), classes);
const racas = ler("racas-indice");

const ficha = (sys) => {
  const ctx = contextoDaFicha(sys, new FichaRoll20(structuredClone(sys)), catalogo, racas);
  return { ctx, conferir: (t) => conferirPrerequisitos(t, ctx), ok: (t) => conferirPrerequisitos(t, ctx).ok };
};

/* Proficiências dos talentos adicionais das classes */
assert.deepEqual([...proficienciasDoTexto("Usar Armaduras (leves, médias e pesadas), Usar Armas (simples e marciais), Usar Escudos")].sort(),
  ["arma-marcial", "arma-simples", "armadura-leve", "armadura-media", "armadura-pesada", "escudo"]);
assert.deepEqual([...proficienciasDoTexto("Usar Armaduras Leves, Usar Armas Simples")].sort(), ["arma-simples", "armadura-leve"]);

/* Um ranger élfico de 8º nível */
const ranger = {
  raca: "Elfos", tendencia: "CB", divindade: "Natureza", tamanho: "0",
  for_valor: 16, des_valor: 18, con_valor: 12, int_valor: 10, sab_valor: 14, car_valor: 14,
  percepcao_treinada: true, iniciativa_treinada: true, sobrevivencia_treinada: true,
  rep_class: { a: { ordem: 1, xclass_nome: "Ranger", xclasse_nivel: 8, xclasse_bba: "1", xclasse_pv: "5" } },
  rep_talento: {
    a: { ordem: 1, nome: "Ataque Poderoso" },
    b: { ordem: 2, nome: "Especialização em Arma (Arco Longo)" },
    c: { ordem: 3, nome: "Foco em Perícia (Percepção)" },
    d: { ordem: 4, nome: "Fintar Aprimorada" }
  }
};
const { ok, conferir, ctx } = ficha(ranger);
assert.equal(ctx.nivel, 8);
assert.equal(ok("4º nível"), true);
assert.equal(ok("10º nível"), false);
assert.equal(ok("8º Nível de Ranger"), true, "nível na classe");
assert.equal(ok("8º Nível de Guerreiro"), false);
assert.equal(ok("Destreza 18"), true);
assert.equal(ok("Força 18"), false);
assert.equal(ok("Inteligência ou Sabedoria 14"), true, "um dos atributos basta");
assert.equal(ok("Carisma 7 ou menos"), false);
assert.equal(ok("Treinado em Percepção"), true);
assert.equal(ok("Treinado em Cura e Iniciativa"), false, "precisa das duas");
assert.equal(ok("Treinado em Ofício ou Sobrevivência"), true, "uma das duas");
assert.equal(ok("Ataque Poderoso"), true);
assert.equal(ok("Fintar Aprimorado"), true, "nome com gênero trocado");
assert.equal(ok("Tiro Preciso"), false);
assert.equal(ok("Foco em Perícia (Percepção), Olho Marcial"), false);
assert.equal(ok("Foco em Perícia (Percepção)"), true, "escolha entre parênteses");
assert.equal(ok("Foco em Perícia (Atuação)"), false, "outra escolha");
assert.equal(ok("Especialização em Arma (Qualquer arma corpo a corpo de perfuração)"), true, "\"qualquer\" aceita a que tem");
assert.equal(ok("Devoto da Natureza"), true);
assert.equal(ok("Devoto de Allihanna"), true, "nome antigo vale como o reino");
assert.equal(ok("Devoto da Guerra"), false);
assert.equal(ok("Bônus Base de Ataque: +8"), true, "BBA = nível de personagem");
assert.equal(ok("Bônus Base de Ataque: +9"), false);
assert.equal(ok("Tendência Caótica"), true);
assert.equal(ok("Tendência não Leal"), true);
assert.equal(ok("Tendência Leal"), false);
assert.equal(ok("Elfo, Elfo-do-Mar, Elfo-do-Céu, Elfo Sombrio ou Meio-Elfo, 5º nível de personagem"), true, "lista de raças");
assert.equal(ok("Elfo-do-Mar, Trog, Goblin, Hobgoblin ou Bugbear"), false);
assert.equal(ok("Não Humano"), true);
assert.equal(ok("Minotauro ou Força 18"), false);
assert.equal(ok("Minotauro ou Destreza 18"), true);
assert.equal(ok("Tamanho Pequeno ou menor"), false);
assert.equal(ok("Usar Armaduras Pesadas"), true, "proficiência do Ranger");
assert.equal(ok("Usar Escudo"), false, "Ranger não usa escudo");
assert.equal(ok("Dois outros talentos da Tormenta"), false);
assert.equal(ok("Capacidade de lançar magias de 6º nível"), false);
assert.equal(ok("Autorização do Narrador"), false, "jogador: só o mestre adiciona");
assert.equal(conferirPrerequisitos("Autorização do Narrador", contextoDaFicha(ranger, new FichaRoll20(structuredClone(ranger)), catalogo, racas,
  { mestre: true })).ok, null, "mestre: confira");
assert.equal(ok("nenhum."), true);
assert.equal(ok("Ataque com Escudo.; Escudo Heroico"), false, "só o trecho antes do ';' conta");
const mestre = conferir("16º nível, Especialização em Arma Aprimorada.; 10º Nível, Pisotear");
assert.deepEqual([mestre.ok, mestre.falta, mestre.confira], [false, ["16º nível", "Especialização em Arma Aprimorada"], ["10º Nível, Pisotear"]]);

/* Todos os pré-requisitos do compêndio são lidos sem erro; poucos ficam "confira" */
let confira = 0, total = 0;
for (const t of catalogo.talentos) {
  if (!t.prerequisito) continue;
  total++;
  if (conferirPrerequisitos(t.prerequisito, ctx).confira.length) confira++;
}
assert.ok(confira / total < 0.05, `poucos "confira": ${confira} de ${total}`);

/* Progressão: talento sem pré-requisito bloqueado (no fim da lista, com o que falta) */
const prog = montarProgressao(ranger, catalogo, { conferir });
const vaga = prog.niveis.flatMap((n) => n.vagas).find((v) => v.id === "n7-geral");
const bloqueadas = vaga.grupos.find((g) => g.bloqueadas);
assert.ok(bloqueadas, "grupo de bloqueados");
const camuflagem = bloqueadas.opcoes.find((o) => o.nome === "Camuflagem");
assert.ok(camuflagem?.bloqueado && /Elfo-do-Mar/.test(camuflagem.falta));
assert.ok(camuflagem.travado, "jogador não escolhe o bloqueado");
{
  const doMestre = montarProgressao(ranger, catalogo, { conferir, mestre: true }).niveis.flatMap((n) => n.vagas).find((v) => v.id === "n7-geral");
  const c = doMestre.grupos.find((g) => g.bloqueadas).opcoes.find((o) => o.nome === "Camuflagem");
  assert.ok(c.bloqueado && !c.travado, "mestre escolhe o bloqueado (continua no grupo, com o que falta)");
}
assert.ok(vaga.grupos.filter((g) => !g.bloqueadas).flatMap((g) => g.opcoes).some((o) => o.nome === "Ágil"), "Ágil liberado (Des 18)");
assert.ok(!vaga.grupos.filter((g) => !g.grupo.startsWith("Já na ficha")).flatMap((g) => g.opcoes).some((o) => o.nome === "Ataque Poderoso"), "o que já tem não aparece de novo");
assert.ok(vaga.grupos.find((g) => g.grupo.startsWith("Já na ficha")).opcoes.some((o) => o.nome === "Ataque Poderoso" && o.id.startsWith("linha:")), "o que está sem vaga pode ocupar esta");

// Talento na ficha que deixou de cumprir o pré-requisito
const fraco = structuredClone(ranger);
fraco.rep_talento.e = { ordem: 5, nome: "Ágil" };
fraco.des_valor = 12;
const avisos = montarProgressao(fraco, catalogo, ficha(fraco)).avisos;
assert.deepEqual(avisos, [{ nome: "Ágil", falta: "Destreza 14" }]);

/* 20º nível: só um dos três talentos da classe */
const vinte = talentosDoVigesimo(catalogo, "guerreiro").map((t) => t.nome);
assert.equal(vinte.length, 3);
for (const c of classes.filter((x) => x.talentos.some((t) => t.nivel === 20))) {
  assert.equal(talentosDoVigesimo(catalogo, c.id).length, 3, `${c.id}: três talentos do 20º`);
}
const guerreiro = {
  for_valor: 18, rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 20, xclasse_bba: "1", xclasse_pv: "5" } },
  rep_talento: {}
};
let pg = montarProgressao(guerreiro, catalogo, ficha(guerreiro));
let v20 = pg.classes[0].vagas.find((v) => v.tipo === "vigesimo");
assert.ok(v20 && !v20.escolhido, "vaga do 20º aberta");
assert.deepEqual(v20.grupos.flatMap((g) => g.opcoes).map((o) => o.nome).sort(), [...vinte].sort());
guerreiro.rep_talento.x = { ordem: 1, nome: vinte[1], tipo: "Classe" };   // adicionado à mão (sem vaga)
pg = montarProgressao(guerreiro, catalogo, ficha(guerreiro));
v20 = pg.classes[0].vagas.find((v) => v.tipo === "vigesimo");
assert.equal(v20.escolhido?.nome, vinte[1], "o talento já na ficha ocupa a vaga");
const segundo = podeAdicionarTalento(guerreiro, catalogo, vinte[0], ficha(guerreiro).conferir);
assert.equal(segundo.ok, false);
assert.match(segundo.motivo, /só um talento do 20º nível/);
assert.equal(podeAdicionarTalento(guerreiro, catalogo, "Ataque Poderoso", ficha(guerreiro).conferir).ok, true);
assert.equal(podeAdicionarTalento(ranger, catalogo, "Camuflagem", conferir).ok, false);
assert.equal(podeAdicionarTalento(ranger, catalogo, "Talento Inventado", conferir).ok, true, "fora do compêndio passa");

/* Bônus de classe: tabelas apontam para habilidades e talentos que existem; parâmetros válidos */
const opcoes = new Set(FICHA.repetiveis.mods.salvos.xmod_tipo.opcoes);
const habilidades = new Set(classes.flatMap((c) => c.habilidades.map((h) => `${c.id}:${h.id}`)));
for (const [k, efeitos] of Object.entries(BONUS_DE_HABILIDADES)) {
  assert.ok(habilidades.has(k), `habilidade ${k}`);
  for (const e of efeitos) assert.ok(opcoes.has(e.alvo), `${k}: ${e.alvo}`);
}
const talentosDeClasse = new Set(classes.flatMap((c) => c.talentos.map((t) => slug(t.nome))));
for (const [k, efeitos] of Object.entries(BONUS_DE_TALENTOS_DE_CLASSE)) {
  assert.ok(talentosDeClasse.has(k), `talento de classe ${k}`);
  for (const e of efeitos) assert.ok(opcoes.has(e.alvo), `${k}: ${e.alvo}`);
}

const extras = (sys) => [...modificadoresDosTalentos(sys, { classes }).values()].map((d) => `${d.tipo}:${d.extra}${d.situacional ? "s" : ""}`);
const barbaro = (nivel, talentos = {}) => ({
  rep_class: { a: { ordem: 1, xclass_nome: "Bárbaro", xclasse_nivel: nivel } },
  rep_talento: { i: { ordem: 1, nome: "Instinto Selvagem", xtal_concedido: "barbaro:instinto-selvagem" }, ...talentos }
});
assert.deepEqual(extras(barbaro(2)), ["Fortitude:2"], "antes do 3º: só a Resistência Aprimorada da classe");
assert.deepEqual(extras(barbaro(9)), ["Iniciativa:2", "Reflexo:2", "Vontade:2", "Fortitude:2"]);
assert.deepEqual(extras(barbaro(9, { r: { ordem: 2, nome: "Resistência Aprimorada (Fortitude)" } })),
  ["Iniciativa:2", "Reflexo:2", "Vontade:2", "Fortitude:2"], "a da classe não duplica a do talento");
assert.deepEqual(extras(barbaro(9, { r: { ordem: 2, nome: "Resistência Aprimorada" } })).filter((x) => x.startsWith("Fortitude")), [],
  "Resistência Aprimorada sem escolha: a da classe não entra (o jogador escolhe)");
const bardo = { rep_class: { a: { ordem: 1, xclass_nome: "Bardo", xclasse_nivel: 1 }, b: { ordem: 2, xclass_nome: "Guerreiro", xclasse_nivel: 1 } }, rep_talento: {} };
assert.deepEqual(extras(bardo), ["Reflexo:2", "Vontade:2"], "só a primeira classe dá os talentos adicionais");
const manual = { ...barbaro(1), rep_mods: { m: { xmod_nome: "Resistência Aprimorada", xmod_tipo: "Fortitude", xmod_extra: 2 } } };
assert.deepEqual(extras(manual), [], "linha manual com o nome: não duplica");

const ninja = (n) => ({ rep_class: { a: { ordem: 1, xclass_nome: "Ninja", xclasse_nivel: n } },
  rep_talento: { p: { ordem: 1, nome: "Passo Ninja", xtal_concedido: "ninja:passo-ninja" } } });
assert.deepEqual(extras(ninja(1)).filter((x) => !/Reflexo|Vontade/.test(x)), [], "Passo Ninja só a partir do 2º");
assert.deepEqual(extras(ninja(14)).slice(0, 2), ["Acrobacia:12", "Furtividade:12"]);

const mago = { rep_class: { a: { ordem: 1, xclass_nome: "Cronomante", xclasse_nivel: 20 } },
  rep_talento: { v: { ordem: 1, nome: "Velho como o Mundo", tipo: "Classe" }, g: { ordem: 2, nome: "Revanche", tipo: "Classe" } } };
assert.deepEqual(extras(mago).slice(0, 2), ["INT:4", "PM:40"], "+2 PM por nível na classe");
assert.ok(extras(mago).includes("Ataques:3s"), "Revanche situacional");
assert.equal(identificarTalento("Velho como o Mundo").chave, "velho-como-o-mundo");

/* Deslocamento: habilidades e talentos somam no deslocamento base (inclusive 1,5 m) */
let seq = 0;
const op = { novoId: () => `n${++seq}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) };
const aplicar = (sys, update) => {
  for (const [chave, valor] of Object.entries(update)) {
    const partes = chave.replace(/^system\./, "").split(".");
    const ultima = partes.pop();
    let alvo = sys;
    for (const p of partes) alvo = alvo[p] ??= {};
    if (ultima.startsWith("-=")) delete alvo[ultima.slice(2)]; else alvo[ultima] = valor;
  }
  return sys;
};
const sincronizar = (sys) => aplicar(sys, sincronizacaoDeModificadores(sys, op, null, { classes }));
const ninja8 = sincronizar({ ...ninja(8), deslocamento_valor: 9, rep_mods: {} });
assert.equal(new FichaRoll20(ninja8).numero("deslocamento_total"), 15, "Passo Ninja no 8º: +6m");
const barb = sincronizar({ ...barbaro(5), deslocamento_valor: 9, rep_mods: {},
  rep_talento: { m: { ordem: 1, nome: "Movimento Rápido", xtal_concedido: "barbaro:movimento-rapido" } } });
assert.equal(new FichaRoll20(barb).numero("deslocamento_total"), 12, "Movimento Rápido no 5º: +3m (1,5 + 1,5)");
assert.deepEqual(sincronizacaoDeModificadores(barb, op, null, { classes }), {}, "decimal estável (não reescreve 1,5)");

/* Sem o pré-requisito: as linhas do talento ficam desligadas e religam quando o pré-requisito volta */
const corredor = sincronizar({ rep_class: { a: { ordem: 1, xclass_nome: "Cronomante", xclasse_nivel: 1 } }, deslocamento_valor: 9,
  rep_mods: {}, rep_talento: { c: { ordem: 1, nome: "Corrida", xtal_semprereq: "Força 13" } } });
const linhaCorrida = () => Object.values(corredor.rep_mods).find((m) => m.xmod_origem === "c#0");
assert.equal(linhaCorrida().xmod_equip, false, "entra desligada");
assert.match(linhaCorrida().xmod_nome, /sem pré-requisito/);
corredor.rep_talento.c.xtal_semprereq = "";
sincronizar(corredor);
assert.deepEqual([linhaCorrida().xmod_equip, linhaCorrida().xmod_nome], [true, "Corrida"], "religa");
corredor.rep_talento.c.xtal_semprereq = "Força 13";
sincronizar(corredor);
assert.equal(linhaCorrida().xmod_equip, false, "desliga de novo");
const espec = { rep_talento: { e: { nome: "Especialização em Arma", xtal_semprereq: "BBA 4" } } };
assert.equal(bonusDeArma(espec, { xarma_especializada: true }).ataque, 0, "talento de arma sem pré-requisito não soma");

/* Escolhas na linha: Aspecto da Corrupção (pelo nível), Heranças Moreau (pelo texto) */
for (const k of Object.keys(ESCOLHAS_NA_LINHA)) assert.ok(habilidades.has(k), `escolhas: habilidade ${k}`);
const algoz = { rep_class: { a: { ordem: 1, xclass_nome: "Algoz da Tormenta", xclasse_nivel: 6 } },
  rep_talento: { a: { ordem: 1, nome: "Aspecto da Corrupção", xtal_concedido: "algoz-da-tormenta:aspecto-corrupcao" },
    t1: { ordem: 2, nome: "Carapaça" }, t2: { ordem: 3, nome: "Visco Rubro" }, t3: { ordem: 4, nome: "Visão Ampla" } } };
assert.equal(escolhasDaLinha(algoz, "a").max, 2, "2º e 6º nível");
aplicar(algoz, atualizacaoDeEscolha(algoz, "a", "Coordenação Perfeita", true));
aplicar(algoz, atualizacaoDeEscolha(algoz, "a", "Imortalidade", true));
assert.equal(atualizacaoDeEscolha(algoz, "a", "Nutrientes", true), null, "não passa do máximo");
assert.ok(extras(algoz).includes("Pericias:2"), "Coordenação Perfeita: +1, +1 a cada 3 talentos da Tormenta");
const coelho = { rep_class: {}, rep_talento: { h: { ordem: 1, nome: "Herança do Coelho",
  descricao: linhaDeTalento(catalogo.talentos.find((t) => t.nome === "Herança do Coelho")).descricao } } };
const opcoesCoelho = escolhasDaLinha(coelho, "h");
assert.equal(opcoesCoelho.max, 2);
assert.deepEqual(opcoesCoelho.opcoes.map((o) => o.efeito), ["Percepçao +4", "Iniciativa +4", "Intuiçao +4", "Deslocamento +3", ""]);
aplicar(coelho, atualizacaoDeEscolha(coelho, "h", "Deslocamento +3m", true));
assert.deepEqual(extras(coelho), ["Deslocamento:3", "DES:2"]);

/* Treinamento de Armas (Guerreiro): caixa na arma, +1 no 5º e +1 a cada 4 níveis */
const guerreiro9 = { rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 9 } },
  rep_talento: { t: { nome: "Treinamento de Armas", xtal_concedido: "guerreiro:treinamento-arma" } } };
assert.deepEqual([bonusDeArma(guerreiro9, { xarma_treinamento: true }).ataque, bonusDeArma(guerreiro9, {}).disponiveis.xarma_treinamento], [2, true]);
assert.equal(escolhasDaLinha(guerreiro9, "t").max, 3, "3 grupos no 9º");

/* Multiclasse: um talento adicional da nova classe básica */
assert.deepEqual(talentosAdicionaisDaClasse("Usar Armaduras (leves), Usar Armas (Simples), Resistência Aprimorada (Reflexos e Vontade, Ataque Desarmado Aprimorado."),
  ["Usar Armaduras Leves", "Usar Armas Simples", "Resistência Aprimorada (Reflexo)", "Resistência Aprimorada (Vontade)", "Ataque Desarmado Aprimorado"]);
const multi = { rep_class: { a: { ordem: 1, xclass_nome: "Cronomante", xclasse_nivel: 3 }, b: { ordem: 2, xclass_nome: "Ladino", xclasse_nivel: 1 } },
  rep_talento: {} };
let vagaMulti = montarProgressao(multi, catalogo).classes[1].vagas.find((v) => v.tipo === "adicional");
const nomesMulti = vagaMulti.grupos.flatMap((g) => g.opcoes).map((o) => o.nome);
assert.ok(nomesMulti.includes("Resistência Aprimorada (Reflexo)") && nomesMulti.includes("Usar Armas Marciais"));
assert.ok(!nomesMulti.includes("Usar Armas Simples"), "o que a primeira classe já dá não aparece");
const escolhido = talentoPorId(catalogo, vagaMulti.grupos[0].opcoes.find((o) => o.nome === "Usar Armas Marciais").id);
multi.rep_talento.x = { ordem: 1, ...linhaDeTalento(escolhido, vagaMulti.id) };
vagaMulti = montarProgressao(multi, catalogo).classes[1].vagas.find((v) => v.tipo === "adicional");
assert.equal(vagaMulti.escolhido?.nome, "Usar Armas Marciais");
assert.equal(montarProgressao(multi, catalogo).classes[0].vagas.some((v) => v.tipo === "adicional"), false, "a primeira classe não tem a vaga");
const comPrestigio = { rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 5 }, b: { ordem: 2, xclass_nome: "Algoz da Tormenta", xclasse_nivel: 1 } } };
assert.equal(montarProgressao(comPrestigio, catalogo).classes[1].vagas.some((v) => v.tipo === "adicional"), false, "classe de prestígio não dá");
assert.equal(ficha(multi).ok("Usar Armas Marciais"), true, "proficiência do talento adicional escolhido");
assert.equal(ficha({ ...multi, rep_talento: {} }).ok("Usar Armas Marciais"), false, "a segunda classe não dá todas as proficiências");

/* Traços raciais nos pré-requisitos */
assert.equal(ficha({ raca: "Gnoll" }).ok("Faro"), true);
assert.equal(ficha({ raca: "Minotauros" }).ok("Arma Natural (Chifres)"), true);
assert.equal(ficha({ raca: "Humano" }).ok("Faro"), null, "não achado: confira");

console.log("prerequisitos.test.mjs: todos os testes passaram");
