/**
 * Ninja: Instrumentos Mortais, truques, Golpe Ninja e talentos da classe (site, classe Ninja; dúvidas confirmadas pelo usuário em
 * 30/12/2026).
 *
 * - "Um dos seus Instrumentos Mortais" (Símbolos da Morte, Premeditado, Mestre das Sombras) = as nove armas da lista; "Cajado" é o Cajado
 *   de batalha. A Inteligência no ataque vale para qualquer arma simples, e as nove contam como simples.
 * - Arma de arremesso ataca com Força (site, Combate): a Shuriken fica como corpo a corpo na ficha, mas não vale no que pede ataque corpo a corpo.
 * - Sentir Armadilhas segue o texto: 7º, 11º, 15º e 19º.
 * - Técnicas Sombrias e Premeditado: até o fim da rodada. Ilusão dos Espelhos: soma com a Esquiva Engenhosa e vai até o terceiro erro ou o
 *   fim do combate. Os dois truques do Demônio Ninja gastam usos.
 * O que está em andamento fica em xtal_estado da linha Truques Ninja (JSON, só o que não está vazio):
 *   go = Golpe Ninja marcado; pre = Premeditado; tec = Técnicas Sombrias; esp = imagens que restam;
 *   inv = Invisibilidade Ninja; toq, cl, fra, cli = rodadas que faltam de Toque da Morte, Dança das Sombras, Atacar os Fracos e Mudar o Clima;
 *   fq "s" = Encontrar Fraqueza: o próximo corpo a corpo é crítico; des = alvo desprevenido (Mestre das Sombras);
 *   tem = Tempestade de Shurikens já usada na rodada; tro = Truque do Tronco usados no combate; dem = truques que o Demônio Ninja ainda permite;
 *   du = o truque que ele já usou (os dois precisam ser diferentes).
 * Puro (testável em Node).
 */
import { umaCategoriaAcima } from "./barbaro.mjs";
import { magiasAtivasDe } from "./bonus-de-magias.mjs";
import { armaConhecida } from "./guerreiro.mjs";
import { ataqueMagico } from "./pecas-magicas.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
const semParenteses = (nome) => slug(String(nome ?? "").replace(/\([^)]*\)/g, " "));
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
const doTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && semParenteses(t.nome) === chave) ?? null;
const tem = (system, chave) => Boolean(doTalento(system, chave));
export const temTalentoDeNinja = tem;

export const TRUQUES_NINJA = "ninja:truque-ninja", GOLPE_NINJA = "ninja:golpe-ninja", DEMONIO = "ninja:demonio-ninja";
export const nivelDeNinja = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "ninja")?.xclasse_nivel);

export const linhaDosTruques = (system) => daClasse(system, TRUQUES_NINJA);
export function estadoDoNinja(system) {
  try { return JSON.parse(linhaDosTruques(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Truques ---------- */

/** nivel = pré-requisito; dica = o que a ficha faz. */
export const TRUQUES = {
  "passos-do-ninja": { nome: "Passos do Ninja", nivel: 4, dica: "Escala paredes por 1 hora, como Patas de Aranha" },
  "caminhar-da-garca": { nome: "Caminhar da Garça", nivel: 4, dica: "Corre sobre líquidos; rastrear você fica mais difícil até o fim do dia" },
  "estrepes-invisiveis": { nome: "Estrepes Invisíveis", nivel: 4, dica: "1d4 + INT e metade do deslocamento em quem pisar" },
  "bomba-de-fumaca": { nome: "Bomba de Fumaça", nivel: 4, dica: "Teletransporta até 18m e rola Furtividade" },
  "rajada-de-shuriken": { nome: "Rajada de Shuriken", nivel: 4, dica: "Três ataques com a Shuriken num alvo, +3 de dano em cada" },
  "falsificacao-e-intimidacao": { nome: "Falsificação e Intimidação", nivel: 8, dica: "Leva um dia. Intimidação à distância com +5", umDia: true },
  "invisibilidade-ninja": { nome: "Invisibilidade Ninja", nivel: 8, dica: "Invisível enquanto estiver junto de uma parede ou objeto do seu tamanho" },
  "pipa-ninja": { nome: "Pipa Ninja", nivel: 8, dica: "Voo 18m por 3 minutos, a céu aberto" },
  "ilusao-dos-espelhos": { nome: "Ilusão dos Espelhos", nivel: 8, dica: "CA +8 até três ataques contra você errarem" },
  "terror-ninja": { nome: "Terror Ninja", nivel: 8, dica: "Oponentes a até 9m: Vontade ou apavorados, ou confusos" },
  "toque-da-morte": { nome: "Toque da Morte", nivel: 16, dica: "O próximo ataque corpo a corpo tira pontos de habilidade no lugar de PV" },
  "danca-das-sombras": { nome: "Dança das Sombras", nivel: 16, dica: "Um clone com 1 PV por 1 minuto" },
  "atacar-os-fracos": { nome: "Atacar os Fracos", nivel: 16, dica: "Por três rodadas, ataque de oportunidade quando um aliado derruba alguém perto" },
  "shunpo": { nome: "Shunpo", nivel: 16, dica: "Move-se na hora; o alvo junto do destino conta como desprevenido nesta rodada" },
  "mudar-o-clima": { nome: "Mudar o Clima", nivel: 16, dica: "Clima à escolha em 60m por 1 minuto, com camuflagem para você" }
};
/** Truques que dá para usar hoje: os preparados ou, com Mestre Arsenal, todos os do nível. */
export function truquesDisponiveis(system) {
  const [, linha] = linhaDosTruques(system) ?? [], nivel = nivelDeNinja(system);
  if (!linha) return [];
  const doNivel = Object.keys(TRUQUES).filter((k) => nivel >= TRUQUES[k].nivel);
  if (tem(system, "mestre-arsenal")) return doNivel;
  const feitos = new Set([linha.xtal_escolhas, linha.xtal_textos].flatMap((x) => String(x ?? "").split("|")).map(slug));
  return doNivel.filter((k) => feitos.has(k));
}
export const acaoDoTruque = (system) => { const n = nivelDeNinja(system); return n >= 18 ? "ação livre" : n >= 11 ? "ação de movimento" : "ação padrão"; };

/** Por que não dá para usar este truque agora ("" = dá). jaUsou = um truque nesta rodada do combate. */
export function impedeTruque(system, chave, jaUsou = false) {
  const [, linha] = linhaDosTruques(system) ?? [], e = estadoDoNinja(system);
  if (!linha || !TRUQUES[chave]) return "você não conhece este truque.";
  if (!truquesDisponiveis(system).includes(chave)) return "este truque não está preparado hoje.";
  if (inteiro(linha.usos_atual) <= 0) return "os usos de hoje acabaram. Voltam no descanso longo.";
  if (inteiro(e.dem)) return e.du === chave ? "o Demônio Ninja pede dois truques diferentes." : "";
  return jaUsou && !TRUQUES[chave].umDia ? "só um truque por rodada." : "";
}

/** O que muda no estado depois de usar um truque. */
export function depoisDoTruque(system, chave) {
  const e = estadoDoNinja(system), dem = inteiro(e.dem), novo = { ...e };
  if (dem) { novo.dem = dem - 1; novo.du = dem > 1 ? chave : ""; }
  if (TRUQUES[chave].umDia) return novo;
  if (tem(system, "premeditado")) novo.pre = true;
  if (tem(system, "tecnicas-sombrias")) novo.tec = true;
  return { ...novo, ...({ "ilusao-dos-espelhos": { esp: 3 }, "invisibilidade-ninja": { inv: true }, "toque-da-morte": { toq: 2 }, "danca-das-sombras": { cl: 10 }, "atacar-os-fracos": { fra: 3 }, "mudar-o-clima": { cli: 10 } }[chave] ?? {}) };
}

/* ---------- Armas ---------- */

export const INSTRUMENTOS = ["Cajado de batalha", "Fukiya", "Arco Curto", "Kusari-gama", "Garra Feroz", "Espada Curta", "Shuriken", "Adaga", "Lança"];
/** O que a arma é para o Ninja: { nome, instrumento (uma das nove), simples }. */
export function armaDoNinja(arma, base = "") {
  const a = armaConhecida(base, arma.xarma_nome), instrumento = INSTRUMENTOS.includes(a?.nome);
  return { nome: a?.nome ?? "", instrumento, simples: instrumento || a?.categoria === "Simples" };
}

/** Ids das armas da ficha que são Shuriken (a mágica conta pela arma base). */
export const armasDeShuriken = (system) => Object.entries(system.rep_arma ?? {}).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0))
  .filter(([, a]) => armaDoNinja(a, ataqueMagico(system, a)?.base).nome === "Shuriken").map(([id]) => id);

/**
 * O que a classe muda numa arma.
 * mais: rajada (ataque da Rajada de Shuriken), reacao (ataque de oportunidade ou a mais: não é a ação padrão do Golpe Ninja).
 * int: habilidade que pode entrar no ataque, { ref, valor, nome }; usa: o que este ataque gasta.
 */
export function efeitosDoNinja(system, arma, { base = "", dado = "", distancia = false, semGolpe = false, magico = null, mod = null, rajada = false, reacao = false } = {}) {
  const s = { somas: [], extras: [], danos: [], fontes: [], texto: "", dado: "", int: null, usa: {} }, nivel = nivelDeNinja(system), e = estadoDoNinja(system);
  const daMesa = magiasAtivasDe(system).find((a) => a.mim && a.base === "Kyudan");
  if (!nivel && !daMesa) return s;
  const a = armaDoNinja(arma, base), corpo = !distancia && a.nome !== "Shuriken";
  if (a.simples) {
    const minha = nivel ? { ref: "@{int_mod}", valor: mod?.("int") ?? 0, nome: "INT" } : null, dele = daMesa ? { ref: String(inteiro(daMesa.mdi)), valor: inteiro(daMesa.mdi), nome: `INT de ${daMesa.de?.nome ?? "Kyudan"}` } : null;
    s.int = [minha, dele].filter(Boolean).sort((x, y) => y.valor - x.valor)[0];
  }
  if (!nivel) return s;
  if (a.instrumento && tem(system, "simbolos-da-morte")) {
    const maior = umaCategoriaAcima(dado);
    if (maior !== dado) { s.dado = maior; s.fontes.push("Símbolos da Morte"); }
  }
  if (["Shuriken", "Arco Curto"].includes(a.nome) && tem(system, "truque-das-facas")) {
    // Mesmo bônus de um item mágico: com arma mágica, vale o maior
    const [x, y] = [magico?.ataque, magico?.dano].map((v) => Math.max(0, 1 - Math.max(0, v ?? 0)));
    if (x || y) s.somas.push(["Item", x, y, "Truque das Facas"]);
  }
  if (rajada) s.danos.push(["Rajada de Shuriken", 3]);
  if (semGolpe) return s;
  if (e.go && !rajada && !reacao) { s.somas.push(["Classe", 4, nivel, "Golpe Ninja"]); s.usa.golpe = true; s.texto += "{{Golpe Ninja=se o alvo cair a 0 PV ou menos, recupera um uso de Truque Ninja}}"; }
  if (corpo && e.pre && tem(system, "premeditado")) { const n = a.instrumento ? 4 : 2; s.somas.push(["Talento de Classe", n, n, `Premeditado +${n}`]); s.usa.premeditado = true; }
  if (corpo && e.fq === "s") { s.usa.fraqueza = true; s.fontes.push("Encontrar Fraqueza: crítico garantido"); }
  if (corpo && inteiro(e.toq)) { s.usa.toque = true; s.fontes.push("Toque da Morte: não causa dano em PV"); }
  if (e.des && a.instrumento && tem(system, "mestre-das-sombras")) s.extras.push(["Mestre das Sombras", "5d6"]);
  return s;
}

/** Estado depois de atacar: sai o que valeu neste ataque. */
export function depoisDoAtaqueNinja(system, usa) {
  const e = { ...estadoDoNinja(system) };
  if (usa.golpe) e.go = false;
  if (usa.premeditado) e.pre = false;
  if (usa.fraqueza) e.fq = "";
  if (usa.toque) e.toq = 0;
  return e;
}

/* ---------- Rodadas ---------- */

const CONTADAS = { toq: "Toque da Morte", cl: "Dança das Sombras", fra: "Atacar os Fracos", cli: "Mudar o Clima" };
/** Início do turno: { estado, terminou }. */
export function rodadaDoNinja(system) {
  const e = estadoDoNinja(system), terminou = [], estado = { ...e, pre: false, tec: false, des: false, tem: false, dem: 0, du: "" };
  for (const [k, nome] of Object.entries(CONTADAS)) if (inteiro(e[k])) { estado[k] = inteiro(e[k]) - 1; if (!estado[k]) terminou.push(nome); }
  return { estado, terminou };
}
/** Fim do combate: { estado, terminou }. */
export function fimDoCombateNinja(system) {
  const e = estadoDoNinja(system);
  return { estado: { ...e, tro: 0, esp: 0 }, terminou: inteiro(e.esp) ? ["Ilusão dos Espelhos"] : [] };
}

/* ---------- Usos por dia ---------- */

const UM = { nome: "Usos por dia", porDia: true, regra: () => ({ maximo: "1", inicial: 1 }) };
export const RESERVAS_DO_NINJA = {
  [TRUQUES_NINJA]: { nome: "Usos por dia", porDia: true, regra: (c) => {
    const base = c.tem("mestre-arsenal") ? 10 + Math.floor(c.nivelClasse / 2) : 1;
    return { maximo: `max(0, ${base}+@{int_permanente})`, inicial: Math.max(0, base + (c.mods.int ?? 0)) };
  } },
  [DEMONIO]: UM,
  ...Object.fromEntries(["manto-das-sombras", "taticas-do-cla", "kyudan", "espelhos-e-fumaca"].map((k) => [`talento:${k}`, UM]))
};
export const troncosPorCombate = (system) => 1 + marcos(nivelDeNinja(system), [8, 16]);
export const CONDICOES_DO_MANTO = ["abalado", "apavorado", "cego", "confuso", "enredado", "fascinado", "ofuscado", "pasmo", "surdo"];
export const quantasDoManto = (system) => { const n = nivelDeNinja(system); return n >= 20 ? CONDICOES_DO_MANTO.length : n >= 12 ? 2 : 1; };

/** Hierarquia do Clã: "pode utilizar seu bônus de inteligência no lugar de Carisma para perícias". */
export const intNasPericias = (system) => tem(system, "hierarquia-do-cla");

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não tem truques. */
export function quadroDoNinja(system, { maximo = 0, armas = [] } = {}) {
  const linha = linhaDosTruques(system);
  if (!linha) return null;
  const e = estadoDoNinja(system), acao = acaoDoTruque(system), usos = inteiro(linha[1].usos_atual), caido = inteiro(system.pv) <= 0;
  const uso = (x) => { const t = x?.[1]; return t?.xtal_reserva ? { resta: String(inteiro(t.usos_atual)), falta: inteiro(t.usos_atual) <= 0 } : {}; };
  const truques = truquesDisponiveis(system).map((k) => { const motivo = impedeTruque(system, k); return { nome: TRUQUES[k].nome, acao: `truque:${k}`, falta: Boolean(motivo), dica: `${TRUQUES[k].dica}. ${TRUQUES[k].umDia ? "Um dia de trabalho" : acao[0].toUpperCase() + acao.slice(1)}` }; });
  const habilidades = [], por = (l, nome, acaoDoBotao, dica, mais = {}) => { if (l) habilidades.push({ nome, acao: acaoDoBotao, dica, ...uso(l), ...mais }); };
  const troncos = troncosPorCombate(system) - inteiro(e.tro);
  por(daClasse(system, GOLPE_NINJA), "Golpe Ninja", "golpe", `Ação padrão: +4 no ataque e +${nivelDeNinja(system)} de dano no próximo Atacar`, { ativo: Boolean(e.go) });
  por(daClasse(system, GOLPE_NINJA), "Derrubei: +1 truque", "derrubou", "O Golpe Ninja deixou o alvo com 0 PV ou menos: recupera um uso de Truque Ninja", { falta: usos >= maximo });
  por(doTalento(system, "encontrar-fraqueza"), "Encontrar Fraqueza", "fraqueza", "Ação de movimento contra quem não o percebeu: Percepção CD 10 + nível da criatura; se passar, o próximo ataque corpo a corpo é crítico");
  por(doTalento(system, "tempestade-de-shurikens"), "Shuriken a mais", "tempestade", "Acertou dois ataques de Shuriken no mesmo alvo: arremessa outra agora, uma vez por rodada", { falta: Boolean(e.tem) });
  por(doTalento(system, "truque-do-tronco"), "Truque do Tronco", "tronco", "Reação a um ataque que acertou: Furtividade contra a jogada de ataque para evitar", { resta: String(Math.max(0, troncos)), falta: troncos <= 0 });
  por(doTalento(system, "manto-das-sombras"), "Manto das Sombras", "manto", `Reação, e gasta um uso de truque: livra-se de ${quantasDoManto(system) > 2 ? "todas as condições" : quantasDoManto(system) === 2 ? "até duas condições" : "uma condição"} da lista`);
  por(doTalento(system, "taticas-do-cla"), "Táticas do Clã", "taticas", "Ação padrão: os aliados marcados no mapa recebem Passo Ninja de 2º nível por 1 minuto");
  por(doTalento(system, "kyudan"), "Kyudan", "kyudan", "Ação padrão: os aliados marcados no mapa atacam com a sua Inteligência, com armas simples, por 3 rodadas");
  por(doTalento(system, "espelhos-e-fumaca"), "Espelhos e Fumaça", "fumaca", "Ação completa: porta dimensional para você e aliados a até 6m, e Furtividade");
  por(doTalento(system, "mestre-das-sombras"), "Salto nas sombras", "sombras", "Ação livre: de uma área de sombras para outra a até 30m, e Furtividade");
  if (tem(system, "mestre-das-sombras")) habilidades.push({ nome: "Alvo desprevenido", acao: "desprevenido", ativo: Boolean(e.des), dica: "Mestre das Sombras: +5d6 com Instrumentos Mortais. Desliga no próximo turno" });
  const ativos = [], poe = (vale, k, nome, resumo, mais = {}) => { if (vale) ativos.push({ acao: `fim:${k}`, nome, resumo, ...mais }); };
  poe(e.go, "go", "Golpe Ninja", `+4 no ataque e +${nivelDeNinja(system)} de dano no próximo Atacar`);
  poe(inteiro(e.toq), "toq", "Toque da Morte", "o próximo ataque corpo a corpo não causa dano em PV");
  poe(e.fq === "s", "fq", "Encontrar Fraqueza", "o próximo ataque corpo a corpo é crítico");
  poe(e.pre, "pre", "Premeditado", "+2 no próximo ataque corpo a corpo, +4 com Instrumento Mortal, nesta rodada");
  poe(e.tec, "tec", "Técnicas Sombrias", "Furtividade +4, mesmo sendo observado, nesta rodada");
  poe(inteiro(e.esp), "esp", "Ilusão dos Espelhos", `CA +8; ${inteiro(e.esp) === 1 ? "resta 1 erro" : `restam ${inteiro(e.esp)} erros`}`, { outro: { acao: "errou", nome: "Um ataque errou" } });
  poe(e.inv, "inv", "Invisibilidade Ninja", "enquanto houver parede ou objeto do seu tamanho junto de você");
  poe(inteiro(e.cl), "cl", "Dança das Sombras", "o clone tem 1 PV, faz um truque ou golpe por turno e gasta os seus usos", { rodadas: inteiro(e.cl) });
  poe(inteiro(e.fra), "fra", "Atacar os Fracos", "um aliado derrubou alguém a até 3m: use a reação", { rodadas: inteiro(e.fra), outro: { acao: "fraco", nome: "Atacar" } });
  poe(inteiro(e.cli), "cli", "Mudar o Clima", "camuflagem (20%) e Furtividade mesmo observado, dentro da área", { rodadas: inteiro(e.cli) });
  const demonio = daClasse(system, DEMONIO);
  return { id: linha[0], truques, vazio: truques.length ? "" : "Escolha os truques do dia na aba Habilidades, em Truques Ninja.", usos, maximo, acao, semUsos: usos <= 0, habilidades, ativos, 
    demonio: caido && demonio && inteiro(demonio[1].usos_atual) > 0, demonioResta: inteiro(e.dem), semShuriken: truquesDisponiveis(system).includes("rajada-de-shuriken") && !armas.length,
    conta: Boolean(e.pre || e.tec || e.des || e.tem || inteiro(e.dem) || Object.keys(CONTADAS).some((k) => inteiro(e[k]))), emCombate: Boolean(inteiro(e.tro) || inteiro(e.esp)) };
}
