/**
 * Prévia da ficha sem o Foundry: renderiza o template com um personagem de exemplo
 * e grava um HTML para abrir no navegador.
 *
 *   node ferramentas/roll20/previa.mjs <arquivo-de-saida.html> [aba]
 */
import { magiasAtivasDe } from "../../module/roll20/bonus-de-magias.mjs";
import { regrasDaWiki } from "../../module/roll20/ataques-por-turno.mjs";
import { sincronizacaoDoDesarmado } from "../../module/roll20/monge.mjs";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import { abaDeMagias, ligarAbaDeMagias } from "../../module/roll20/aba-magias.mjs";
import { abaDeHabilidades } from "../../module/roll20/aba-habilidades.mjs";
import { sincronizacaoDaFoice } from "../../module/roll20/necromante.mjs";
import { sincronizacaoDasFormas } from "../../module/roll20/druida.mjs";
import { sincronizacaoDasAncestrais } from "../../module/roll20/samurai.mjs";
import { abaDeAtaques } from "../../module/roll20/aba-ataques.mjs";
import { abaDosCompanheiros } from "../../module/roll20/companheiro.mjs";
import { abaDeParametros } from "../../module/roll20/aba-parametros.mjs";
import { abaDeProgressao, irParaPasso, ligarAbaDeProgressao } from "../../module/roll20/aba-progressao.mjs";
import { abaDePersonagem } from "../../module/roll20/aba-personagem.mjs";
import { abaDeInventario } from "../../module/roll20/aba-inventario.mjs";
import { sincronizacaoDasPecas, sincronizacaoDeVagas } from "../../module/roll20/itens-magicos.mjs";
import { ARMADURAS_BASE, ARMAS_BASE } from "../../module/roll20/pecas-base.mjs";
import { outrasEstatisticas } from "../../module/roll20/estatisticas.mjs";
import { sincronizacaoDePericias } from "../../module/roll20/pericias.mjs";
import { FichaRoll20 } from "../../module/roll20/motor.mjs";
import { htmlDaEscolha, htmlDoTexto, itensDaVaga, ligarEscolha, normalizar, textoCorrido, vagasDaProgressao } from "../../module/roll20/janela-escolha.mjs";
import { itensDeMagia, itensDeTroca, trocaPeloId, magiasConhecidas, todosOsLugares, modsPermanentes, sincronizacaoDePm } from "../../module/roll20/conjuracao.mjs";
import { atualizacaoDeEquipar, linhaDeInventario } from "../../module/roll20/inventario.mjs";
import { linhaDeItem } from "../../module/roll20/do-item.mjs";
import { linhaForjada } from "../../module/roll20/forja.mjs";
import { contexto as contextoDaPeca } from "../../module/roll20/pecas-magicas.mjs";
import { atualizacaoDeRaca } from "../../module/roll20/racas.mjs";
import { sincronizacaoDaRaca } from "../../module/roll20/tracos-raciais.mjs";
import { itensDePrestigio } from "../../module/roll20/prestigio.mjs";
import { contextoDaProgressao } from "../../module/roll20/contexto.mjs";
import { contextoDaFicha, conferirPrerequisitos } from "../../module/roll20/prerequisitos.mjs";
import { sincronizacaoDeModificadores } from "../../module/roll20/bonus-talentos.mjs";
import { faixaDeCondicoes, listaDeCondicoes } from "../../module/roll20/condicoes.mjs";
import { montarCatalogo, sincronizacaoDeHabilidades, regraDaLinha, talentoPorId, linhaDeTalento }
  from "../../module/roll20/progressao.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..", "..");
const saida = process.argv[2] ?? path.join(RAIZ, "previa.html");
const aba = process.argv[3] ?? "personagem";

// Mesmo comportamento do helper "eq" do Foundry.
Handlebars.registerHelper("eq", (a, b) => a === b);
Handlebars.registerHelper("or", (...x) => x.slice(0, -1).some(Boolean));
for (const n of ["progressao", "magias", "estatisticas", "habilidades", "inventario", "personagem", "parametros", "ataques", "companheiro", "regras"]) Handlebars.registerPartial(`systems/tormenta13/templates/actor/${n}.hbs`,
  fs.readFileSync(path.join(RAIZ, `templates/actor/${n}.hbs`), "utf8"));
const lerDados = (arquivo) => JSON.parse(fs.readFileSync(path.join(RAIZ, "data", `${arquivo}.json`), "utf8"));

/** Aplica um update "plano" do Foundry (chaves "system.a.b", "-=chave") num objeto, como o Foundry faria. */
function aplicar(alvo, update) {
  for (const [caminho, valor] of Object.entries(update)) {
    const partes = caminho.replace(/^system\./, "").split(".");
    let o = alvo;
    for (const p of partes.slice(0, -1)) o = o[p] ??= {};
    const ultima = partes.at(-1);
    if (ultima.startsWith("-=")) delete o[ultima.slice(2)];
    else o[ultima] = valor;
  }
}

const doCompendio = (arquivo, nome) => {
  const lista = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", `${arquivo}.json`), "utf8"));
  return typeof nome === "number" ? lista[nome] : lista.find((i) => i.name === nome) ?? lista[0];
};

const fonte = {
  raca: process.env.RACA ?? "Humano", idade: 27, divindade: "Justiça", tamanho: "0",
  for_valor: 16, des_valor: 14, con_valor: 13, int_valor: 10, sab_valor: 12, car_valor: 8,
  pv: 30, ca_base: "floor(@{nivel}/2)", pv_formula_hab: "@{con_mod}", ataque_cac_mod: "@{for_mod}", ataque_dis_mod: "@{des_mod}",
  armadura_equipado: true, armadura: "Cota de Malha", armadura_ca: 4, armadura_max_des: 2, armadura_penalidade: -2,
  atletismo_treinada: true, percepcao_treinada: true, iniciativa_treinada: true, conhecimento_treinada: true,
  rep_class: { a: { ordem: 1, xclass_nome: "Guerreiro", xclasse_nivel: 8, xclasse_bba: "1", xclasse_pv: "5" },
    // Multiclasse: Ladino de 1º nível (vaga de um talento adicional do Ladino na aba Progressão)
    l: { ordem: 2, xclass_nome: "Ladino", xclasse_nivel: 1, xclasse_bba: "1", xclasse_pv: "3" } },
  rep_arma: {
    e: { ordem: 1, xarma_nome: "Espada Longa", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8", xarma_habilidade: "@{for_mod}", xarma_critico: 19, xarma_multiplicador: 2, xarma_especializada: true, xarma_treinamento: true },
    f: { ordem: 3, xarma_nome: "Florete", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d6", xarma_habilidade: "@{for_mod}", xarma_critico: 18, xarma_multiplicador: 2, xarma_hab_ataque: "@{des_mod}" },
    b: { ordem: 2, xarma_nome: "Arco Curto", xarma_tipo: "@{ataque_dis}", xarma_dano: "1d6", xarma_habilidade: "0", xarma_critico: 20, xarma_multiplicador: 3, xarma_municao: "20" }
  },
  // Vagas já preenchidas na aba Progressão (1º nível e o de classe do 4º)
  rep_talento: {
    t: { ordem: 1, nome: "Ataque Poderoso", tipo: "Talento", descricao: "Troca ataque por dano.", xtal_vaga: "n1-geral" },
    v: { ordem: 2, nome: "Vanguarda", tipo: "Classe", descricao: "", xtal_vaga: "n4-classe" },
    // Talentos com bônus automáticos (tabela Modificadores e linha da arma)
    x: { ordem: 3, nome: "Vitalidade", tipo: "Talento", descricao: "", xtal_vaga: "n3-geral" },
    y: { ordem: 4, nome: "Resistência Aprimorada (Vontade)", tipo: "Talento", descricao: "", xtal_vaga: "n5-geral" },
    z: { ordem: 5, nome: "Torcida", tipo: "Talento", descricao: "", xtal_vaga: "n7-geral" },
    w: { ordem: 6, nome: "Especialização em Arma (Espada Longa, Arco Curto, Adaga)", tipo: "Talento", descricao: "", xtal_vaga: "n4-combate" },
    k: { ordem: 7, nome: "Acerto Crítico Aprimorado", tipo: "Talento", descricao: "", xtal_vaga: "n8-classe" },
    // Deslocamento +3m; Herança do Coelho (escolhas na linha) num Humano: sem o pré-requisito, desligada
    r: { ordem: 8, nome: "Corrida", tipo: "Talento", descricao: "", xtal_vaga: "n9-geral" },
    // Sem o pré-requisito (Sab 14): borda vermelha, aviso na Progressão, linha de Modificadores desligada
    q: { ordem: 10, nome: "Visão Ampla", tipo: "Talento", descricao: "" },
    // Devoto (Destino) seguindo as obrigações do reino: abre uma vaga de magia ou poder concedido
    d: { ordem: 11, nome: "Devoto", tipo: "Talento", descricao: "", xtal_escolhas: "Sigo as obrigações do reino" },
    s: { ordem: 12, nome: "Ataque Sagaz", tipo: "Talento", descricao: "" }
  },
  rep_conhecimento: { c1: { ordem: 1, xconhecimento_nome: "Estratégia" }, c2: { ordem: 2, xconhecimento_nome: "Nobreza", xconhecimento_treinada: false } },
  xprog_atributos: JSON.stringify({ 2: "FOR", 4: "CON" }),
  rep_mods: { m: { ordem: 1, xmod_equip: true, xmod_nome: "Anel de Proteção", xmod_tipo: "CA", xmod_fonte: "Item", xmod_habilidade: "0", xmod_extra: 1 },
    // Da mesma fonte só vale o maior: o Anel não conta
    m2: { ordem: 1, xmod_equip: true, xmod_nome: "Manto de Proteção", xmod_tipo: "CA", xmod_fonte: "Item", xmod_habilidade: "0", xmod_extra: 2 } },
  rep_itens: {
    i: { ordem: 1, xitem_nome: "Poção de Cura", xitem_qtd: 2, xitem_peso: 0.5 },
    // Itens vindos do compêndio (com a caixa Equipar); a Cota de Malha está equipada
    c: { ordem: 2, ...linhaDeInventario(doCompendio("armaduras", "Cota de Malha")), xitem_equipado: true },
    l: { ordem: 3, ...linhaDeInventario(doCompendio("armas", "Lança")) },
    m: { ordem: 4, ...linhaDeInventario(doCompendio("itens-magicos", 0)) },
    e: { ordem: 5, ...linhaDeInventario(doCompendio("equipamentos", 0)) }
  },
  ts: 120,
  // Magias (aba Magias, 1º círculo): duas reservas de PM, uma por tradição
  rep_pms: {
    a: { ordem: 1, xpm_tradicao: "Arcana", xpm_nivel: 8, xpm_base: 4, xpm_habilidade: "@{int_mod}", xpm_pmnivel: "2", xpm_uso: true, xpm_atual: 12 },
    d: { ordem: 2, xpm_tradicao: "Divina", xpm_nivel: 2, xpm_base: 2, xpm_habilidade: "@{sab_mod}", xpm_pmnivel: "1", xpm_atual: 3 }
  }
};
{
  const h = linhaDeTalento(catalogo0().talentos.find((t) => t.nome === "Herança do Coelho"), "n1-extra");
  fonte.rep_talento.c = { ordem: 9, ...h, xtal_escolhas: "Deslocamento +3m|+4 em testes de Percepção" };
}
function catalogo0() { return montarCatalogo(lerDados("talentos"), lerDados("classes-progressao")); }
for (const [n, nome] of ["Raio de Frio", "Mísseis Mágicos", "Curar Ferimentos Leves", "Toque Chocante"].entries()) {
  const m = doCompendio("magias", nome);
  const { secao, dados } = linhaDeItem({ type: "magia", name: m.name, system: m.system });
  (fonte[`rep_${secao}`] ??= {})[`s${n}`] = { ordem: n + 1, ...dados };
}

// CLASSE="barbaro:9": troca as classes do exemplo; OPCOES="opcao:guerreiro:golpes-marciais:aparar@op-guerreiro-golpes-1-1;..."
if (process.env.CLASSE) {
  const [classe, nivel] = process.env.CLASSE.split(":");
  const dados = lerDados("classes-progressao").find((c) => c.id === classe);
  fonte.rep_class = { a: { ordem: 1, xclass_nome: dados.nome, xclasse_nivel: Number(nivel), xclasse_bba: process.env.BBA || "1", xclasse_pv: "5" } };
}
// Habilidades de classe concedidas pelo nível (o que a ficha faz sozinha ao mudar o nível da classe)
const catalogo = montarCatalogo(lerDados("talentos"), lerDados("classes-progressao"), lerDados("reinos"), lerDados("opcoes-de-classe"));
Object.assign(fonte, JSON.parse(process.env.CAMPOS ?? "{}")); // CAMPOS='{"for_temp":-20}'
const racas = lerDados("racas-indice");
let contadorIds = 0;
// TALENTOS="Atraente,Comandar": talentos a mais na ficha
for (const [n, nome] of (process.env.TALENTOS ?? "").split(",").filter(Boolean).entries()) {
  fonte.rep_talento[`e${n}`] = { ordem: 200 + n, ...linhaDeTalento([...catalogo.talentos, ...catalogo.classes.flatMap((c) => c.talentos)].find((t) => t.nome === nome), "") };
}
aplicar(fonte, sincronizacaoDeHabilidades(fonte, catalogo, {
  novoId: () => `h${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null })
}, { racas }));
aplicar(fonte, sincronizacaoDePericias(fonte, catalogo, { novoId: () => `p${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }));
{
  const f = new FichaRoll20(structuredClone(fonte));
  aplicar(fonte, sincronizacaoDePm(fonte, catalogo, { novoId: () => `q${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }, (c) => f.numero(c)));
}
// MAGIAS="Curar Ferimentos Leves@clerigo:n1;*Luz": magias a mais, com ou sem o lugar; * = preparada
for (const [n, x] of (process.env.MAGIAS ?? "").split(";").filter(Boolean).entries()) {
  const preparada = x.startsWith("*"), [nome, lugar] = x.replace("*", "").split("@"), m = doCompendio("magias", nome);
  const { secao, dados } = linhaDeItem({ type: "magia", name: m.name, system: m.system });
  (fonte[`rep_${secao}`] ??= {})[`g${n}`] = { ordem: 50 + n, ...dados, ...(preparada ? { xmagias_info: true } : {}), ...(lugar ? { xmagias_vaga: lugar } : {}) };
}
for (const [n, x] of (process.env.OPCOES ?? "").split(";").filter(Boolean).entries()) {
  const [id, vaga] = x.split("@");
  fonte.rep_talento[`o${n}`] = { ordem: 100 + n, ...linhaDeTalento(talentoPorId(catalogo, id), vaga) };
}
// ATIVA="o3": postura em uso
if (process.env.ATIVA) fonte.rep_talento[process.env.ATIVA].xtal_ativa = true;
// FURIA="7": em fúria, com 7 rodadas
if (process.env.FURIA) Object.assign(Object.values(fonte.rep_talento).find((t) => t.xtal_concedido === "barbaro:furia"), { xtal_ativa: true, xtal_estado: process.env.FURIA });
// ESTADO="o1=2/2": golpe preparado, trocas da Máquina de Guerra
for (const x of (process.env.ESTADO ?? "").split(";").filter(Boolean)) { const [id, v] = x.split("="); fonte.rep_talento[id].xtal_estado = v; }
// ITENS="Anel de proteção=3;Itens de Atributo +2/+4/+6=4/FOR;-Manto élfico": itens mágicos equipados (- = só no inventário)
{
  const op = { novoId: () => `v${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) };
  for (const [n, x] of (process.env.ITENS ?? "").split(";").filter(Boolean).entries()) {
    const [nome, valor = ""] = x.replace(/^-/, "").split("="), [xitem_valor = "", xitem_atributo = ""] = valor.split("/"), id = `w${n}`;
    fonte.rep_itens[id] = { ordem: 20 + n, ...linhaDeInventario(doCompendio("itens-magicos", nome)), xitem_valor, xitem_atributo };
    if (ARMAS_BASE[xitem_valor] || ARMADURAS_BASE[xitem_valor]) Object.assign(fonte.rep_itens[id], { xitem_valor: "", xitem_base: xitem_valor });
    if (!x.startsWith("-")) aplicar(fonte, atualizacaoDeEquipar(fonte, id, true, op));
    aplicar(fonte, sincronizacaoDeVagas(fonte, op));
    aplicar(fonte, sincronizacaoDasPecas(fonte, op));
  }
}
// FORJA='[{"tipo":"arma","base":"Espada Longa","bonus":3}]': itens forjados, já equipados
{
  const op = { novoId: () => `z${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) };
  for (const [n, receita] of JSON.parse(process.env.FORJA ?? "[]").entries()) {
    fonte.rep_itens[`f${n}`] = { ordem: 40 + n, ...linhaForjada(receita) };
    aplicar(fonte, atualizacaoDeEquipar(fonte, `f${n}`, true, op));
    aplicar(fonte, sincronizacaoDeVagas(fonte, op));
    aplicar(fonte, sincronizacaoDasPecas(fonte, op));
  }
}
// Raça antes (o deslocamento base vem dela)
aplicar(fonte, atualizacaoDeRaca(fonte, racas, { raca: true }));
// TRACOS="id=nome;id=nome": escolhas da raça
for (const t of (process.env.TRACOS ?? "").split(";").filter(Boolean)) {
  const [id, nome] = t.split("=");
  aplicar(fonte, atualizacaoDeRaca(fonte, racas, { traco: { id, nome, marcar: true } }));
}
aplicar(fonte, sincronizacaoDaRaca(fonte, { novoId: () => `n${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }));
// Escolhas da linha: Treinamento de Armas (dois grupos no 8º)
const treino = Object.entries(fonte.rep_talento).find(([, t]) => t.xtal_concedido === "guerreiro:treinamento-arma")?.[0];
if (treino) fonte.rep_talento[treino].xtal_escolhas = "Espadas de uma mão|Arcos";
// ESCOLHAS="ranger:escola-ranger=Escola do Lobo|Escola do Gato": caixas marcadas na linha
for (const x of (process.env.ESCOLHAS ?? "").split(";").filter(Boolean)) { const [chave, v] = x.split("="); Object.values(fonte.rep_talento).find((t) => t.xtal_concedido === chave).xtal_escolhas = v; }
// TEXTOS="samurai:arma-ancestrai=Katana|Wakizashi": menus da linha; as Armas Ancestrais entram em Ataques
for (const x of (process.env.TEXTOS ?? "").split(";").filter(Boolean)) { const [chave, v] = x.split("="); Object.values(fonte.rep_talento).find((t) => t.xtal_concedido === chave).xtal_textos = v; }
{ const f = new FichaRoll20(structuredClone(fonte)); aplicar(fonte, sincronizacaoDoDesarmado(fonte, { novoId: () => `z${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }, { for: f.numero("for_mod"), des: f.numero("des_mod") })); }
aplicar(fonte, sincronizacaoDasAncestrais(fonte, { novoId: () => `y${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }));
// LIGAR="samurai:grito-kiai=1;o2=3;!monge:...:pontos-de-pressao=1/4": em uso, com as rodadas que restam; com "!", só preparado
for (const x of (process.env.LIGAR ?? "").split(";").filter(Boolean)) { const [chave, v] = x.replace("!", "").split("="); Object.assign(fonte.rep_talento[chave] ?? Object.values(fonte.rep_talento).find((t) => t.xtal_concedido === chave), { xtal_ativa: !x.startsWith("!"), xtal_estado: v ?? "" }); }
// Pré-requisitos dos talentos da ficha (o que TormentaActor.#marcarPrerequisitos faz, conferindo como mestre)
{
  const ctx = contextoDaFicha(fonte, new FichaRoll20(structuredClone(fonte)), catalogo, racas, { mestre: true });
  for (const t of Object.values(fonte.rep_talento)) {
    if (t.xtal_concedido) continue;
    const c = regraDaLinha(catalogo, t);
    const r = c?.prerequisito ? conferirPrerequisitos(c.prerequisito, ctx, { naFicha: true }) : null;
    t.xtal_semprereq = r?.ok === false ? r.falta.join(", ") : "";
  }
}
// Condições no token da prévia: Abalado e Cego (que traz Desprevenido)
const condicoes = (process.env.CONDICOES ?? "abalado,cego").split(",").filter(Boolean);
// ATIVAS='[{"id":"a","base":"Escudo da Fé","nome":"Escudo da Fé","mim":true,...}]': magias ativas, com os bônus delas
fonte.magias_ativas = process.env.ATIVAS ?? "";
aplicar(fonte, sincronizacaoDaFoice(fonte, { novoId: () => `n${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }));
aplicar(fonte, sincronizacaoDasFormas(fonte, { novoId: () => `f${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null }) }));
aplicar(fonte, sincronizacaoDeModificadores(fonte, {
  novoId: () => `b${++contadorIds}`, apagar: (caminho, chave) => ({ [`${caminho}.-=${chave}`]: null })
}, condicoes, { classes: catalogo.classes, talentos: catalogo.talentos, opcoes: catalogo.opcoes }));
// Raça: Humano com +4 FOR, +2 CON, −2 CAR (bloco Raça da aba Progressão)
aplicar(fonte, atualizacaoDeRaca(fonte, racas, { pacote: "4/2/-2" }));
for (const [i, a] of ["FOR", "CON", "CAR"].entries()) aplicar(fonte, atualizacaoDeRaca(fonte, racas, { atributo: { indice: i, valor: a } }));
const ficha = new FichaRoll20(fonte, { nome: "Valen" });
const { v, b, reps } = ficha.paraTemplate(fonte);
const compilar = (arquivo) => Handlebars.compile(fs.readFileSync(path.join(RAIZ, "templates/actor", arquivo), "utf8"));
// O mesmo contexto da ficha (module/roll20/contexto.mjs); LISTA=conhecidas: a aba Habilidades ou Magias já nessa lista
const extra = contextoDaProgressao(fonte, ficha, reps.talento, { catalogo, racas, mestre: process.env.MESTRE === "1" });
const detalhes = Object.fromEntries((process.env.DETALHES ?? "").split(",").filter(Boolean).map((x) => [x, true]));
const contexto = { actor: { name: "Valen" }, v, b, reps, ...extra, estatisticas: outrasEstatisticas(fonte, ficha, catalogo), mestre: process.env.MESTRE === "1", aba_magias: abaDeMagias(fonte, ficha, { catalogo, detalhes, ui: { lista: process.env.LISTA }, emCombate: process.env.COMBATE === "1", ativas: magiasAtivasDe(fonte) }),
  condicoes: [...extra.faixa_atributos, ...faixaDeCondicoes(condicoes)], editavel: true,
  aba_progressao: abaDeProgressao(extra.prog, extra.pericias_conta, { passo: process.env.PASSO }),
  aba_regras: regrasDaWiki(), condicoes_todas: listaDeCondicoes(condicoes),
  aba_ataques: abaDeAtaques(fonte, ficha, { detalhes, catalogo, emCombate: process.env.COMBATE === "1", magias: abaDeMagias(fonte, ficha, { catalogo }) }),
  aba_companheiro: abaDosCompanheiros(fonte, { cd: ficha.numero("magia_cd"), sab: ficha.numero("sab_mod"), pvMax: ficha.numero("pv_max"), int: ficha.numero("int_mod") }, { catalogo, detalhes }),
  aba_parametros: abaDeParametros(fonte, ficha, { ...extra, ui: { lista: process.env.LISTA || undefined }, detalhes }),
  aba_personagem: abaDePersonagem(fonte, ficha, extra),
  aba_inventario: abaDeInventario(fonte, ficha, { ui: { lista: process.env.LISTA }, detalhes }),
  aba_habilidades: abaDeHabilidades(fonte, ficha, extra.grupos_talento, { catalogo, ui: { lista: process.env.LISTA }, detalhes }),
  ui: { aba, detalhes } };
const abas = compilar("ficha-roll20-abas.hbs")(contexto);
const corpo = compilar("ficha-roll20.hbs")(contexto);
const css = fs.readFileSync(path.join(RAIZ, "styles/ficha-roll20.css"), "utf8");

// Imitação do tema escuro do Foundry v14 (em @layer, como o CSS do Foundry), para a prévia mostrar
// os mesmos conflitos que a janela real.
const temaFoundry = `@layer foundry {
  body { margin: 0; background: #1b1d24 url() ; font-family: Signika, Arial, sans-serif; }
  .theme-dark { color-scheme: dark; color: #e7d1b1; }
  .application { position: relative; width: 900px; height: 860px; margin: 16px auto; display: flex; flex-direction: column;
    background: #0b0a13; border-radius: 6px; box-shadow: 0 0 16px #000; overflow: hidden; }
  .window-header { flex: 0 0 auto; background: #18171f; color: #eee; padding: 8px 10px; font-size: 14px; }
  .window-content { flex: 1; padding: 1rem; overflow: hidden auto; }
  .application input, .application select, .application textarea { background: rgba(0,0,0,.35); color: #efe6d8;
    border: 1px solid #555; border-radius: 4px; height: 28px; font-size: 14px; font-family: Signika, sans-serif; }
  .application button { background: rgba(255,255,255,.08); color: #ddd; border: 1px solid #555; height: 28px; font-size: 14px; }
}`;

// Caixas de marcar do Foundry: desenhadas com ::before/::after sobre um input sem aparência nativa,
// fora de @layer e com seletor forte (pior caso), como aparecem na janela real.
const caixasFoundry = `.application.theme-dark input[type="checkbox"] { appearance: none; position: relative;
    width: 18px; height: 18px; margin: 0; }
  .application.theme-dark input[type="checkbox"]::before { content: ""; position: absolute; inset: 0;
    background: #2a2633; border: 1px solid #555; border-radius: 3px; }
  .application.theme-dark input[type="checkbox"]:checked::before { background: #ff9a2e; }
  .application.theme-dark input[type="checkbox"]::after { content: "✓"; position: absolute; left: 3px; top: -1px;
    color: #fff; font-size: 13px; opacity: 0; }
  .application.theme-dark input[type="checkbox"]:checked::after { opacity: 1; }`;

// Na prévia, as abas trocam por JavaScript (no Foundry quem faz isso é a ficha).
const script = `const tema = document.querySelector("[data-tema]"); tema.value = document.querySelector("form.t13-escuro") ? "escuro" : "claro";
tema.addEventListener("change", () => document.querySelector("form").classList.toggle("t13-escuro", tema.value === "escuro"));
document.addEventListener("click", (e) => {
  const s = e.target.closest("[data-action=prepararMagia]");
  if (s) { const l = s.closest(".repitem"), liga = s.getAttribute("aria-pressed") !== "true"; document.querySelectorAll('.t13-mag [data-linha="' + l.dataset.linha + '"]').forEach((x) => { x.classList.toggle("preparada", liga);
    const b = x.querySelector("[data-action=prepararMagia]"); b.setAttribute("aria-pressed", liga); b.firstElementChild.className = (liga ? "fa-solid" : "fa-regular") + " fa-star"; if (x.matches(".t13-mag-cartao")) x.hidden = !liga; }); return; }
  const b = e.target.closest("[data-aba]"); if (!b) return;
  document.querySelectorAll(".sheet-tabstoggle").forEach((i) => i.setAttribute("value", b.dataset.aba));
  if (b.dataset.aba === "progressao") (${irParaPasso})(document.querySelector("form"), b);
});`;

// Janela de escolha das vagas: o mesmo HTML e os mesmos cliques do Foundry (escolher só mostra o que seria adicionado)
const janelas = Object.fromEntries(vagasDaProgressao(extra.prog).filter((x) => !x.escolhido).map((x) => {
  const itens = itensDaVaga(x, catalogo, fonte.rep_talento);
  return [x.id, { titulo: x.rotulo, itens, html: htmlDaEscolha(itens) }];
}));
// Lugares de magia (só dois, para o arquivo não ficar enorme)
for (const g of todosOsLugares(magiasConhecidas(fonte, catalogo, modsPermanentes(fonte, ficha))).filter((x) => x.faltam).filter((_, i, l) => i === 0 || i === l.length - 1)) {
  const itens = itensDeMagia(g, lerDados("magias"), fonte, catalogo, { texto: textoCorrido });
  janelas[g.id] = { titulo: `${g.rotulo} (faltam ${g.faltam})`, itens, html: htmlDaEscolha(itens), faltam: g.faltam };
}
// Classe de prestígio
{
  const itens = itensDePrestigio(fonte, ficha, catalogo, racas);
  if (itens.length) janelas.prestigio = { titulo: "Classe de prestígio", itens, html: htmlDaEscolha(itens, { semLivres: "Ainda não há classe de prestígio com os pré-requisitos cumpridos. Marque a caixa acima para ver o que falta em cada uma." }) };
}
// Substituir Magias: a janela da que sai e, por ciclo, a da que entra
for (const c of magiasConhecidas(fonte, catalogo, modsPermanentes(fonte, ficha)).classes) {
  const saem = itensDeTroca(c, lerDados("magias"), { texto: textoCorrido });
  if (!saem.length) continue;
  janelas[`troca:${c.id}`] = { titulo: "Substituir magia: qual sai?", itens: saem, html: htmlDaEscolha(saem) };
  for (const i of saem) if (!janelas[`entra:${i.ciclo}`]) {
    const { lugar } = trocaPeloId(c, i.id), itens = itensDeMagia(lugar, lerDados("magias"), fonte, catalogo, { texto: textoCorrido });
    janelas[`entra:${i.ciclo}`] = { titulo: `Magia nova de ${i.ciclo}º ciclo`, itens, html: htmlDaEscolha(itens) };
  }
}
const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const scriptJanela = `const escapar = ${escapar}; const normalizar = ${normalizar}; const JANELAS = ${JSON.stringify(janelas).replace(/</g, "\\u003c")};
const htmlDoTexto = ${htmlDoTexto};
${ligarEscolha}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-action=preencherVaga], [data-action=escolherMagia]"); if (!b) return;
  const vaga = b.closest(".t13-vaga"), j = JANELAS[vaga.dataset.vaga ?? vaga.dataset.lugar]; if (!j) return; const d = document.createElement("dialog"); d.className = "t13-previa-janela" + (document.querySelector("form.t13-escuro") ? " t13-escuro" : "");
  d.innerHTML = "<header>" + escapar(j.titulo) + "<button type=button>✕</button></header>" + j.html; document.body.append(d); d.showModal(); d.querySelector("header button").onclick = () => d.remove();
  ligarEscolha(d.querySelector(".t13-escolha"), j.itens, (id) => { if (j.faltam > 1) { j.faltam--; return { aviso: j.itens.find((i) => i.id === id).nome + " foi para a aba Magias. Faltam " + j.faltam + "." }; } d.remove(); b.outerHTML = "<span class=t13-vaga-escolha>" + escapar(j.itens.find((i) => i.id === id).nome) + "</span>"; vaga.classList.replace("pendente", "feita"); }); });`;

const scriptTroca = `document.addEventListener("click", (e) => { if (!e.target.closest("[data-action=entrarEmPrestigio]")) return; const j = JANELAS.prestigio, d = document.createElement("dialog"); d.className = "t13-previa-janela" + (document.querySelector("form.t13-escuro") ? " t13-escuro" : "");
  d.innerHTML = "<header>" + escapar(j.titulo) + "<button type=button>✕</button></header>" + j.html; document.body.append(d); d.showModal(); d.querySelector("header button").onclick = () => d.remove(); ligarEscolha(d.querySelector(".t13-escolha"), j.itens, () => d.remove()); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-action=trocarMagia]"); if (!b) return;
  const abrir = (j, titulo, ao) => { const d = document.createElement("dialog"); d.className = "t13-previa-janela" + (document.querySelector("form.t13-escuro") ? " t13-escuro" : "");
    d.innerHTML = "<header>" + escapar(titulo) + "<button type=button>✕</button></header>" + j.html; document.body.append(d); d.showModal(); d.querySelector("header button").onclick = () => d.remove();
    ligarEscolha(d.querySelector(".t13-escolha"), j.itens, (id) => { d.remove(); ao(j.itens.find((i) => i.id === id)); }); };
  const j = JANELAS["troca:" + b.closest("[data-classe]").dataset.classe];
  abrir(j, j.titulo, (sai) => { const k = JANELAS["entra:" + sai.ciclo]; abrir(k, k.titulo + " no lugar de " + sai.nome, (entra) => b.insertAdjacentHTML("beforebegin", "<span class='t13-magia-ficha t13-magia-troca'>" + escapar(sai.nome + " → " + entra.nome) + "</span>")); }); });`;

// Forja: usa os módulos de verdade, copiados para o lado da prévia (salvar só avisa)
fs.cpSync(path.join(RAIZ, "module"), path.join(path.dirname(saida), "modulos-da-previa"), { recursive: true });
const { mod: _, ...doUsuario } = contextoDaPeca(fonte, null);
delete doUsuario.devoto; delete doUsuario.classe;
const scriptForja = `import { ligarForja } from "./modulos-da-previa/roll20/janela-forja.mjs"; import { receitaDaLinha } from "./modulos-da-previa/roll20/forja.mjs";
const LINHAS = ${JSON.stringify(fonte.rep_itens).replace(/</g, "\\u003c")}, FOR = ${ficha.numero("for_mod")}, USUARIO = ${JSON.stringify(doUsuario)};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-action=forjarItem], [data-action=editarForja]"); if (!b) return;
  const d = document.createElement("dialog"); d.className = "t13-previa-janela t13-previa-forja" + (document.querySelector("form.t13-escuro") ? " t13-escuro" : ""); d.innerHTML = "<header>Forjar item<button type=button>✕</button></header><div></div>";
  document.body.append(d); d.showModal(); d.querySelector("header button").onclick = () => d.remove();
  ligarForja(d.lastElementChild, { receita: b.dataset.action === "editarForja" ? receitaDaLinha(LINHAS[b.closest(".repitem").dataset.linha]) : null, contexto: { feitor: "talento", nivel: 10, ...USUARIO, mod: (h) => (h === "for" ? FOR : 0) }, salvar: (r) => { window.forjado = r; d.remove(); } }); });`;

fs.writeFileSync(saida, `<!doctype html><meta charset="utf-8"><title>Prévia da ficha</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<style>${temaFoundry}</style><style>${caixasFoundry}</style><style>${css}</style>
<form class="application sheet tormenta13-r20 theme-dark${process.env.TEMA === "escuro" ? " t13-escuro" : ""}"><header class="window-header">Valen (prévia, sem Foundry)</header>
<section class="window-content"><div data-application-part="abas">${abas}</div><div data-application-part="ficha">${corpo}</div></section></form>
<style>.t13-previa-janela { width: 820px; max-width: 96vw; padding: 0 10px 10px; background: #0b0a13; border: 1px solid #555; border-radius: 6px; } .t13-previa-forja { width: 960px; } .t13-previa-janela header { display: flex; justify-content: space-between; color: #eee; padding: 8px 0; font: 14px Signika, Arial, sans-serif; }</style>
<script>${script}\n(${ligarAbaDeMagias})(document.querySelector("form"), {}); (${ligarAbaDeMagias})(document.querySelector("form"), {}, ".t13-hab:not(.t13-inv)"); (${ligarAbaDeMagias})(document.querySelector("form"), {}, ".t13-inv"); (${ligarAbaDeMagias})(document.querySelector("form"), {}, ".t13-par:not(.t13-atq)"); (${ligarAbaDeProgressao})(document.querySelector("form"), {});</script><script>${scriptJanela}\n${scriptTroca}</script><script type="module">${scriptForja}</script>`);
console.log(`prévia gravada em ${saida}`);
