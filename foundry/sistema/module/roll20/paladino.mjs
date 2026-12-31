/**
 * Paladino: Golpe Divino, Impor de Mãos, Armamentos da Fé, auras e talentos (respostas do usuário em 30/12/2026; tabela em revisao-classes/paladino.md).
 *
 * - O reino diz o caminho: Bondosa ou Maligna. Com Paladino Entre Paladinos, o jogador troca no quadro.
 * - Golpe Divino: o dano igual ao nível multiplica no crítico. Soma com Poder Sagrado e Soar de Sinos. Nada pergunta se o alvo era o certo.
 * - Impor de Mãos não tem crítico; em aliado não há rolagem de toque. Intervenção Divina dobra só os dados (3d8+3 → 6d10+3).
 * - Queimar os Infiéis usa os dados e o bônus fixo da cura; Julgamento e Intervenção não entram.
 * - O Paladino conta como aliado na própria Aura de Coragem.
 * - Golpes Purificadores: teste de Vontade do Paladino contra quem lançou a magia, com bônus máximo de +20.
 * - Usos, dados e bônus pelo nível de Paladino; CD pelo nível do personagem.
 * Estado em xtal_estado da linha Golpe Divino (JSON): gol = vale no próximo ataque; sin, pod, cam = rodadas de Soar de Sinos, Poder Sagrado e
 * Campeão dos Deuses; lado = caminho escolhido (Entre Paladinos); u = usados hoje ({ pod, cam, des, int }).
 * Puro (testável em Node).
 */
import { reinoDe, tendenciaDoReino } from "./reinos.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const GOLPE = "paladino:golpe-divino", IMPOR = "paladino:impor-mao", IMPOSICAO = "paladino:imposicao-celestial", MINUTO = 10;

export const nivelDePaladino = (system) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "paladino").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
const daClasse = (system, id) => linhas(system).find(([, t]) => t.xtal_concedido === id) ?? null;
export const linhaDoGolpe = (system) => daClasse(system, GOLPE);
export const linhaDeImpor = (system) => daClasse(system, IMPOR);
export const temTalentoDePaladino = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDePaladino;
export function estadoDoPaladino(system) { try { return JSON.parse(linhaDoGolpe(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; } }

/** "Bondosa", "Maligna" ou "" (falta escolher o reino). */
export function caminhoDoPaladino(system) {
  const { lado } = estadoDoPaladino(system);
  if (["Bondosa", "Maligna"].includes(lado) && tem(system, "paladino-entre-paladinos")) return lado;
  const t = tendenciaDoReino(reinoDe(system.divindade));
  return ["Bondosa", "Maligna"].includes(t) ? t : "";
}

/* ---------- Contas ---------- */

export const usosDoGolpe = (n) => (n < 1 ? 0 : 3 + 2 * Math.floor((n - 1) / 3));
const passoDeImpor = (system) => 1 + marcos(nivelDePaladino(system), [6, 10, 14, 18]);
/** Fórmula de Impor de Mãos. intervencao: em si mesmo, ou o uso do dia num aliado. ferir: caminho Maligna, que com Julgamento usa d10. puro: Queimar os Infiéis. */
export function formulaDeImpor(system, { car = 0, intervencao = false, ferir = false, puro = false } = {}) {
  const n = passoDeImpor(system), julga = !puro && tem(system, "julgamento"), dobra = !puro && intervencao && tem(system, "intervencao-divina");
  const mais = n + (julga ? Math.max(0, car) : 0);
  return `${dobra ? 2 * n : n}d${dobra || (julga && ferir) ? 10 : 8}+${mais}`;
}
export const usosDaIntervencao = (system) => (tem(system, "intervencao-divina") ? 1 + marcos(nivelDePaladino(system), [8, 16]) : 0);
export function pvDaBencao(system, car) {
  const n = nivelDePaladino(system), bonus = Math.max(0, car);
  return n >= 16 ? 5 + 2 * n + 2 * bonus : n + bonus + (n >= 8 ? 5 : 0);
}
/** null = sem teste de resistência (18º). */
export const cdDoDesespero = (system, { meio = 0, car = 0 } = {}) => { const n = nivelDePaladino(system); return n >= 18 ? null : (n >= 10 ? 15 : 10) + meio + car; };
/** Condições escolhidas em Imposição de Celestial que servem ao caminho de agora. */
const SO_BONDOSA = ["doente", "envenenado"], SO_MALIGNA = ["ofuscado", "enredado"];
export function condicoesDaImposicao(system, caminho = caminhoDoPaladino(system)) {
  const fora = caminho === "Maligna" ? SO_BONDOSA : SO_MALIGNA;
  return String(daClasse(system, IMPOSICAO)?.[1].xtal_escolhas ?? "").split("|").map((x) => x.trim()).filter((x) => x && !fora.includes(slug(x)));
}
/** O que fica no lugar da condição curada. */
export const DEPOIS_DA_CURA = { apavorado: "abalado", exausto: "fatigado" };
export const SO_SE_JA_ESTIVER = { apavorado: "Abalado", exausto: "Fatigado" };

/* ---------- Bônus ---------- */

const seraphim = (system) => tem(system, "seraphim");
export const poderAtivo = (system) => inteiro(estadoDoPaladino(system).pod) > 0;
export const bonusDoPoder = (system) => (poderAtivo(system) ? (seraphim(system) ? 8 : 4) : 0);
export const campeaoAtivo = (system) => inteiro(estadoDoPaladino(system).cam) > 0;
export const serafimAtivo = (system) => poderAtivo(system) && seraphim(system);
/** Aura de Coragem contra encantamento, no próprio Paladino: 6 do 10º ao 17º; no 18º ele é imune (estatisticas.mjs). */
export const auraContraEncantamento = (system) => { const n = nivelDePaladino(system); return caminhoDoPaladino(system) === "Bondosa" && n >= 10 && n < 18 ? 6 : 0; };
export const imuneAEncantamento = (system) => caminhoDoPaladino(system) === "Bondosa" && nivelDePaladino(system) >= 18;

/** O que o Paladino muda num ataque. mod(hab) = modificador da ficha. */
export function efeitosDoPaladino(system, { distancia = false, semGolpe = false, mod = () => 0 } = {}) {
  const s = { somas: [], golpe: null, sinos: 0, margem: 0, mult: 0, fontes: [] }, n = nivelDePaladino(system);
  if (!n) return s;
  const e = estadoDoPaladino(system);
  if (!distancia && n >= 4) s.fontes.push("Arma da Fé: conta como arma mágica menor");
  if (inteiro(e.sin)) s.sinos = 3;
  if (serafimAtivo(system)) { s.margem = 2; s.mult = 2; s.fontes.push("Seraphim: margem e multiplicador +2"); }
  if (!distancia && !semGolpe && e.gol) s.golpe = { ataque: Math.max(0, mod("car")), dano: n };
  return s;
}
const TIPO = { Bondosa: "sagrado", Maligna: "profano" }, ALVO = { Bondosa: "Maligno", Maligna: "Bondoso" };
export const tipoDoDano = (system) => TIPO[caminhoDoPaladino(system)] ?? "sagrado ou profano";
export const alvoDoGolpe = (system) => ALVO[caminhoDoPaladino(system)] ?? "do alinhamento oposto";

/* ---------- Rodadas e dia ---------- */

export const depoisDoGolpe = (system) => ({ ...estadoDoPaladino(system), gol: false });
export function rodadaDoPaladino(system) {
  const e = { ...estadoDoPaladino(system) }, terminou = [];
  for (const [k, nome] of [["sin", "Soar de Sinos"], ["pod", "Poder Sagrado"], ["cam", "Campeão dos Deuses"]]) {
    if (!inteiro(e[k])) continue;
    e[k] = inteiro(e[k]) - 1;
    if (!e[k]) terminou.push(nome);
  }
  return { estado: e, terminou };
}
/** Descanso longo: voltam os usos do dia, e o que durava já acabou. */
export const novoDiaDoPaladino = (system) => { const { lado } = estadoDoPaladino(system); return { lado }; };

const porDia = (regra) => ({ nome: "Usos por dia", porDia: true, regra });
export const RESERVAS_DO_PALADINO = {
  [GOLPE]: porDia((c) => ({ maximo: String(usosDoGolpe(c.nivelClasse)), inicial: usosDoGolpe(c.nivelClasse) })),
  [IMPOR]: porDia((c) => ({ maximo: "max(0, 3+@{car_permanente})", inicial: Math.max(0, 3 + (c.mods.car ?? 0)) }))
};

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Paladino. */
export function quadroDoPaladino(system, { car = 0, meio = 0, guarda = false } = {}) {
  const linha = linhaDoGolpe(system), n = nivelDePaladino(system);
  if (!linha || !n) return null;
  const e = estadoDoPaladino(system), u = e.u ?? {}, caminho = caminhoDoPaladino(system), mal = caminho === "Maligna", golpes = inteiro(linha[1].usos_atual), maos = linhaDeImpor(system), impor = inteiro(maos?.[1].usos_atual);
  const semMaos = impor <= 0, longe = tem(system, "julgamento") ? "a até 9m" : "com o toque", cond = condicoesDaImposicao(system);
  const botoes = [], habilidades = [], ativos = [], notas = [], hoje = (k, max = 1) => ({ resta: String(Math.max(0, max - inteiro(u[k]))), falta: inteiro(u[k]) >= max });
  const em = (lista) => (vale, nome, acao, dica, mais = {}) => { if (vale) lista.push({ nome, acao, dica, ...mais }); }, mao = em(botoes), por = em(habilidades);
  const f = (o) => formulaDeImpor(system, { car, ferir: mal, ...o }), quem = mal ? "mortos-vivos" : "criaturas vivas";
  if (maos) {
    mao(true, "Em mim", "impor:mim", mal ? "Só se você for morto-vivo: cura a sua ficha" : `Cura a sua ficha${cond.length ? " e remove uma condição escolhida" : ""}`, { valor: f({ intervencao: true }), falta: semMaos });
    mao(true, "Curar outro", "impor:outro", `Ação ${mal && tem(system, "julgamento") ? "de movimento" : "padrão"}, ${longe}: cura ${quem}. Não precisa rolar`, { valor: f(), falta: semMaos });
    mao(true, "Causar dano", "impor:dano", `Ação padrão, jogada de toque, sem crítico: fere ${mal ? "criaturas vivas" : "mortos-vivos"}`, { valor: f(), falta: semMaos });
    mao(tem(system, "intervencao-divina"), "Intervenção num aliado", "impor:aliado", "Dobra os dados e usa d10 num aliado", { valor: f({ intervencao: true }), falta: semMaos || inteiro(u.int) >= usosDaIntervencao(system), hoje: Math.max(0, usosDaIntervencao(system) - inteiro(u.int)) });
  }
  por(true, mal ? "Detectar o Bem" : "Detectar o Mal", "detectar", "Encontrar o Inimigo: ação de movimento, à vontade e sem gastar PM");
  por(n >= 3 && mal, "Aura do Desespero", "desespero", `Ação livre: inimigos a até 3m ficam Abalados por 1 minuto${n >= 18 ? ", sem teste" : `. Vontade CD ${cdDoDesespero(system, { meio, car })}`}`, hoje("des"));
  por(n >= 12, "Poder Sagrado", "poder", `Ação padrão: +${seraphim(system) ? 8 : 4} no ataque e no dano por 1 minuto${seraphim(system) ? ", margem e multiplicador +2" : ""}`, hoje("pod"));
  por(n >= 18, "Campeão dos Deuses", "campeao", "Ação de movimento: RD 20 por 1 minuto", hoje("cam"));
  por(tem(system, "bencao-da-protecao"), "Benção da Proteção", "bencao", `Ação padrão, gasta 1 Impor de Mãos: ${pvDaBencao(system, car)} PV temporários por 1 minuto`, { falta: semMaos });
  por(tem(system, "soar-de-sinos"), "Soar de Sinos", "sinos", "Ação livre, gasta 1 Golpe Divino: +3 no ataque e no dano contra uma criatura a até 18m, até o fim da próxima rodada", { falta: golpes <= 0 });
  por(tem(system, "golpes-purificadores"), "Dissipar magia", "dissipar", "Golpes Purificadores: rola a sua Vontade contra cada magia do alvo. O primeiro teste já sai com o Golpe Divino");
  por(tem(system, "defensor-ardente"), "Defensor Ardente", "ardente", "Atacaram você enquanto Defende: 2d6 + CAR de volta ao atacante", { falta: !guarda });
  por(tem(system, "queimar-os-infieis"), "Queimar os Infiéis", "queimar", "Ação padrão, gasta 1 Impor de Mãos: Vontade contra a de um conjurador arcano a até 9m", { falta: semMaos });
  por(tem(system, "aura-de-devocao"), "Aura de Devoção", "impor:devocao", "Reação, gasta 1 Impor de Mãos: um aliado a até 3m caiu a 0 PV. Sempre cura", { falta: semMaos });
  por(tem(system, "fantasma-santo"), "Drenar Energia", "drenar", "Primeiro dano corpo a corpo numa criatura viva: dois níveis negativos nela e 10 PV temporários em você");
  if (inteiro(e.sin)) ativos.push({ acao: "fim:sin", nome: "Soar de Sinos", rodadas: inteiro(e.sin), resumo: "+3 no ataque e no dano contra a criatura escolhida" });
  if (inteiro(e.pod)) ativos.push({ acao: "fim:pod", nome: "Poder Sagrado", rodadas: inteiro(e.pod), resumo: `+${bonusDoPoder(system)} no ataque e no dano` });
  if (inteiro(e.cam)) ativos.push({ acao: "fim:cam", nome: "Campeão dos Deuses", rodadas: inteiro(e.cam), resumo: "RD 20" });
  if (n >= 3 && caminho === "Bondosa") notas.push(`<b>Aura de Coragem</b>, ${n >= 10 ? 9 : 3}m: ${n >= 18 ? "todos no alcance ficam imunes a medo e encantamento" : `aliados com +${n >= 10 ? "6 contra medo e encantamento" : "4 contra medo"}`}.`);
  if (tem(system, "julgamento") && !mal) notas.push("<b>Julgamento:</b> uma segunda criatura recupera os mesmos PV.");
  if (tem(system, "aura-de-sacrificio")) notas.push("<b>Aura de Sacrifício</b>, 3m, reação: o dano de um aliado passa para você.");
  if (tem(system, "aura-de-retribuicao")) notas.push("<b>Aura de Retribuição</b>, 1,5m, reação: um aliado sofreu um crítico, e o próximo ataque dele é um crítico garantido.");
  if (tem(system, "fantasma-santo")) notas.push("<b>Fantasma Santo:</b> seus ataques são de toque. Só arma mágica, magia ou incorpóreo atinge você, e a arma mágica falha 50% das vezes.");
  return { id: linha[0], caminho, golpes, umGolpe: golpes === 1, semGolpes: golpes <= 0 && !e.gol, armado: Boolean(e.gol), alvo: alvoDoGolpe(system), tipo: tipoDoDano(system), bonus: { ataque: Math.max(0, car), dano: n }, impor: maos ? { usos: impor, um: impor === 1 } : null, botoes,
    lados: tem(system, "paladino-entre-paladinos") ? ["Bondosa", "Maligna"].map((l) => ({ nome: l, acao: `lado:${l}`, ativo: l === caminho })) : [], habilidades, ativos, notas, conta: Boolean(ativos.length) };
}
