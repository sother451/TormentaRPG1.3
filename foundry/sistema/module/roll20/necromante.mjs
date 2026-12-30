/**
 * Necromante: Item de Poder, foice negra, Colheita Sombria, 10ª Esfera e talentos da classe (site, classe Necromante; dúvidas respondidas
 * pelo usuário em 30/12/2026). O ajudante morto-vivo do Comandante fica em companheiro.mjs.
 *
 * - Foice: INT no ataque e no dano, bônus mágico pelo nível de Necromante. O dano rolado vai para o campo Valor, que o jogador corrige antes de curar.
 * - 10ª Esfera: 10 PM, uma vez por dia e sem preparar.
 * - Armadura de Ossos: 1 PM; +4 no 1º nível de Necromante e +1 a cada 3 (+5 no 4º, +10 no 19º). Não soma com armadura nem com Armadura Arcana.
 * - Horda Cinzenta: o limite de mortos-vivos é o dobro do triplo do nível de personagem.
 * - Peste Sanguínea: a magia funciona, e o teste (ou Fortitude, se ela não tem um) decide só a Peste.
 * - Lich e morto-vivo não recuperam PV no descanso.
 * O que está em andamento fica em xtal_estado da linha Item de Poder (JSON, só o que não está vazio):
 *   sem = lança sem o item; val = campo Valor; us = [botões já usados com este valor]; oss = Armadura de Ossos ligada; lam, lar = arma e rodadas da
 *   Lâmina Profana; pes, per = criaturas e rodadas da Peste; esf = id da magia da 10ª Esfera; fog = nomes do Fogo Amigo Maior.
 * Puro (testável em Node).
 */
import { armaduraEmUso, defesaDaFicha } from "./armadura.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const ITEM = "necromante:item-poder", TUMULOS = "necromante:ritual-tumulo", PURGATORIO = "necromante:purgatorio", ESFERA = "necromante:10-esfera", COLHEITA = "necromante:colheita-sombria";
export const FOICE = "tumulo:foice", MINUTO = 10;
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
export const temTalentoDeNecromante = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDeNecromante;
export const nivelDeNecromante = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "necromante")?.xclasse_nivel);
const nivelTotal = (system) => Object.values(system.rep_class ?? {}).reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
export const linhaDoItem = (system) => daClasse(system, ITEM);
export function estadoDoNecromante(system) {
  try { return JSON.parse(linhaDoItem(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}
/** "guerreiro", "comandante" ou "" (falta escolher, ou não tem a habilidade). */
export function caminhoDosTumulos(system) {
  const feitas = String(daClasse(system, TUMULOS)?.[1].xtal_escolhas ?? "").split("|").map(slug);
  return ["guerreiro", "comandante"].find((x) => feitas.includes(x)) ?? "";
}

/* ---------- Foice negra e ataques ---------- */

export const bonusDaFoice = (system) => marcos(nivelDeNecromante(system), [1, 5, 10, 15, 20]);
export const ehFoice = (arma) => arma?.xarma_origem === FOICE;
/** Põe e tira a foice da aba Ataques. */
export function sincronizacaoDaFoice(system, { novoId, apagar }) {
  const update = {}, quer = caminhoDosTumulos(system) === "guerreiro", tidas = Object.entries(system.rep_arma ?? {}).filter(([, a]) => ehFoice(a));
  for (const [id] of tidas.slice(quer ? 1 : 0)) Object.assign(update, apagar("system.rep_arma", id));
  if (quer && !tidas.length) {
    const ordem = Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0)) + 1;
    update[`system.rep_arma.${novoId()}`] = { xarma_origem: FOICE, xarma_nome: "Foice Negra", xarma_tipo: "@{ataque_cac}", xarma_dano: "2d6", xarma_habilidade: "@{int_mod}", xarma_critico: 19, xarma_multiplicador: 4, xarma_municao: "0", ordem };
  }
  return update;
}
const mesma = (a, b) => Boolean(a && b) && a.xarma_nome === b.xarma_nome && Number(a.ordem ?? 0) === Number(b.ordem ?? 0);
/** O que entra no ataque com esta arma: { somas: [[fonte, ataque, dano, nome]], int, texto }. */
export function efeitosDoNecromante(system, arma, { natural = false, mod } = {}) {
  const s = { somas: [], int: null, texto: "" }, e = estadoDoNecromante(system);
  if (ehFoice(arma)) {
    const n = bonusDaFoice(system);
    if (n) s.somas.push(["Item", n, n, `Foice Negra +${n}`]);
    if (mod) s.int = { ref: "@{int_mod}", valor: mod("int"), nome: "INT" };
  }
  if (inteiro(e.lar) && mesma(system.rep_arma?.[e.lam], arma)) s.texto += "{{Lâmina Profana=o dano é de energia negativa, ignora a imunidade a ela e não afeta mortos-vivos. Quem for atingido não pode ser curado até o fim da rodada}}";
  if (natural && tem(system, "ritual-do-lich")) s.texto += "{{Lich=mais [[1d8 + 5]] de energia negativa}}";
  return s;
}

/* ---------- Armadura de Ossos ---------- */

export const valorDosOssos = (system) => (nivelDeNecromante(system) ? Math.min(10, 4 + Math.floor((nivelDeNecromante(system) - 1) / 3)) : 0);
/** Linhas de Modificadores. arcana: o que as magias do tipo Armadura Arcana já somam na CA além da armadura. */
export function modificadoresDoNecromante(system, arcana = 0) {
  const saida = new Map();
  if (!estadoDoNecromante(system).oss || !tem(system, "armadura-de-ossos")) return saida;
  const extra = Math.max(0, valorDosOssos(system) - (armaduraEmUso(system) ? defesaDaFicha(system).ca : 0) - arcana), origem = "necromante:ossos#ca";
  if (extra) saida.set(origem, { origem, nome: "Armadura de Ossos", tipo: "CA", hab: "0", extra, situacional: false, escolha: null, fonte: "" });
  return saida;
}

/* ---------- Magias ---------- */

const semTeste = (resistencia) => !String(resistencia ?? "").trim() || /^(nenhum|n[ãa]o)/i.test(String(resistencia).trim());
/** Sem o Item de Poder: CD do teste de Identificar Magia (0 = está com ele). */
export const cdSemItem = (system, ciclo) => (linhaDoItem(system) && estadoDoNecromante(system).sem ? 15 + inteiro(ciclo) : 0);
/** Peste Sanguínea no chat da magia. cd: 10 + ½ nível + INT. */
export const chatDaPeste = (system, magia, classe, cd) => (classe !== "necromante" || !/necromancia/i.test(magia.escola) || !tem(system, "peste-sanguinea") ? ""
  : `{{Peste Sanguínea=${semTeste(magia.resistencia) ? `a magia funciona, e cada alvo faz Fortitude CD ${cd} só contra a Peste` : "quem falhar no teste também pega a Peste"}. Imune por um dia depois de afetado}}`);
export const temHorda = (system) => tem(system, "comandar-a-horda");
/** As três magias da Horda Cinzenta: sempre prontas e fora da conta das conhecidas. [nome, ciclo] */
export const DA_HORDA = [["Criar Mortos-Vivos Menor", 4], ["Criar Esqueletos Arcanos", 5], ["Servos de Tenebra", 5]];
export const VAGA_DA_HORDA = "necromante:horda";
export const magiasDaHorda = (system) => conferirMagiasDadas(system, tem(system, "horda-cinzenta"), VAGA_DA_HORDA, DA_HORDA);
/** Magias que um talento dá (serve às outras classes): { faltam: [[nome, ciclo]], sobram: [[seção, id]] } */
export function conferirMagiasDadas(system, quer, vaga, magias) {
  const tidas = [];
  for (let c = 0; c <= 9; c++) for (const [id, l] of Object.entries(system[`rep_magias${c}`] ?? {})) if (l.xmagias_vaga === vaga) tidas.push([`magias${c}`, id, l.xmagias_nome]);
  return { faltam: quer ? magias.filter(([nome]) => !tidas.some(([, , n]) => slug(n) === slug(nome))) : [], sobram: quer ? [] : tidas.map(([secao, id]) => [secao, id]) };
}
export const limiteDaHorda = (system) => 2 * 3 * nivelTotal(system);

/** 10ª Esfera: as três prontas do site, com 10 PM (usuário, 30/12/2026). "" = a criada com o mestre. */
export const ESFERAS = {
  contagio: { nome: "Contágio Torpe", alcance: "18 metros", alvo: "1 criatura", duracao: "1 semana", tempo: "Ação padrão", resistencia: "Fortitude parcial" },
  bracos: { nome: "Braços da Abominação", alcance: "18 metros", alvo: "Você", duracao: "1 minuto", tempo: "Ação padrão", resistencia: "" },
  banquete: { nome: "Banquete dos Mortos", alcance: "9 metros", alvo: "", duracao: "1 hora", tempo: "10 minutos", resistencia: "" }
};
/** Linha da aba Magias. descricao: texto da habilidade no catálogo, de onde sai o de cada magia. */
export function linhaDaEsfera(qual, descricao = "", { esferas = ESFERAS, descritor = "Necromancia", classe = "necromante" } = {}) {
  const d = esferas[qual], comum = { xmagias_procedencia: "Arcana", xmagias_descritor: descritor, xmagias_vaga: `${classe}:esfera`, xmagias_fora: true, xmagias_info: true };
  if (!d) return { ...comum, xmagias_nome: "10ª Esfera" };
  const texto = String(descricao).split(`${d.nome}\n`)[1]?.split("\nDescritor:")[0]?.trim() ?? "";
  return { ...comum, xmagias_nome: d.nome, xmagias_pm: 10, xmagias_descricao: texto, ...(/^Fortitude/.test(d.resistencia) ? { xmagias_resistencia: "Fortitude" } : {}),
    xmagias_detalhes: [["Execução", d.tempo], ["Alcance", d.alcance], ["Alvo/Área", d.alvo], ["Duração", d.duracao], ["Resistência", d.resistencia]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(" · ") };
}

/* ---------- Rodadas, dia e usos ---------- */

export const temPeste = (system) => tem(system, "peste-sanguinea");
export const criaturasDaPeste = (system) => Math.max(0, Math.min(30, inteiro(estadoDoNecromante(system).pes)));
/** Início do turno (a Peste já rolou): { estado, terminou }. */
export function rodadaDoNecromante(system) {
  const e = estadoDoNecromante(system), lar = Math.max(0, inteiro(e.lar) - 1), per = Math.max(0, inteiro(e.per) - 1);
  return { estado: { ...e, lar, per, ...(lar ? {} : { lam: "" }) }, terminou: [...(inteiro(e.lar) && !lar ? ["Lâmina Profana"] : []), ...(inteiro(e.per) && !per ? ["Peste Sanguínea"] : [])] };
}
export function fimDoCombateNecromante(system) {
  const e = estadoDoNecromante(system);
  return { estado: { ...e, lam: "", lar: 0, per: 0, val: 0, us: null }, terminou: [...(inteiro(e.lar) ? ["Lâmina Profana"] : []), ...(inteiro(e.per) ? ["Peste Sanguínea"] : [])] };
}
export const novoDiaDoNecromante = (system) => ({ ...fimDoCombateNecromante(system).estado, oss: false });

const fixa = (n) => ({ nome: "Usos por dia", porDia: true, regra: () => ({ maximo: String(n), inicial: n }) });
export const RESERVAS_DO_NECROMANTE = {
  [PURGATORIO]: fixa(1), [ESFERA]: fixa(1),
  "talento:duro-de-matar": { nome: "Usos por dia", porDia: true, regra: (c) => { const n = Math.max(1, marcos(c.nivelEm?.("necromante") ?? 0, [4, 8, 16])); return { maximo: String(n), inicial: n }; } }
};
/** Os botões que usam o campo Valor. */
export const usosDoValor = (system) => estadoDoNecromante(system).us ?? [];
export const CAMPOS_DO_NECROMANTE = ["val", "pes", "fog"];

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Necromante. */
export function quadroDoNecromante(system, { int = 0, meioNivel = 0, pvMax = 0 } = {}) {
  const linha = linhaDoItem(system);
  if (!linha) return null;
  const e = estadoDoNecromante(system), val = Math.max(0, inteiro(e.val)), us = usosDoValor(system), cd = 10 + meioNivel + int, valores = [], habilidades = [], ativos = [];
  const doDia = (chave) => { const l = linhas(system).find(([, t]) => (t.xtal_concedido ? t.xtal_concedido === chave : `talento:${slug(t.nome)}` === chave)), n = inteiro(l?.[1].usos_atual); return { resta: String(n), falta: n <= 0 }; };
  const valor = (vale, nome, acao, dica, mais = {}) => { if (vale) valores.push({ nome, acao, dica, falta: !val || us.includes(acao), ...mais }); };
  const por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); };
  valor(caminhoDosTumulos(system) === "guerreiro", "Cura da foice", "foice", "Recupera PV iguais ao dano que a foice causou");
  valor(daClasse(system, COLHEITA), "Colheita Sombria", "colheita", "Você ou o seu lacaio deixou um inimigo com 0 PV ou menos: o dano vira PV temporários, até metade dos seus PV máximos");
  if (daClasse(system, PURGATORIO)) { const dia = doDia(PURGATORIO); valor(true, "Purgatório", "purgatorio", "O dano que levaria você a 0 PV é ignorado e vira cura", { resta: dia.resta, falta: !val || dia.falta }); }
  por(tem(system, "duro-de-matar"), "Duro de Matar", "duro", "Ignora completamente um dano que mataria você", doDia("talento:duro-de-matar"));
  por(tem(system, "armadura-de-ossos") && !e.oss, "Armadura de Ossos", "ossos", `Ação padrão, 1 PM: CA +${valorDosOssos(system)} por 1 hora. Não soma com armadura nem com Armadura Arcana`);
  por(tem(system, "lamina-profana") && !inteiro(e.lar), "Lâmina Profana", "lamina", "Ação livre, 1 PM: uma arma sua, por 1 minuto");
  por(tem(system, "ritual-do-lich"), "Toque paralisante", "toque", `Toque: 1d8+5 de energia negativa. Fortitude CD ${cd} ou paralisia permanente`);
  por(tem(system, "ritual-do-lich"), "Aura de medo", "aura", `A até 18m: Vontade CD ${cd} ou abalado por 1 minuto`);
  if (daClasse(system, ESFERA)) { const magia = String(system.rep_magias9?.[e.esf]?.xmagias_nome ?? ""); por(true, magia || "Escolher a 10ª Esfera", "esfera", magia ? "10ª Esfera: lança a sua magia, uma vez por dia e sem preparar" : "Cria a linha da sua magia de 10º ciclo na aba Magias", magia ? doDia(ESFERA) : {}); }
  if (e.oss && tem(system, "armadura-de-ossos")) ativos.push({ acao: "fim-ossos", nome: "Armadura de Ossos", resumo: `CA +${valorDosOssos(system)} por 1 hora, sem somar com armadura` });
  if (inteiro(e.lar)) ativos.push({ acao: "fim-lamina", nome: "Lâmina Profana", resumo: String(system.rep_arma?.[e.lam]?.xarma_nome ?? "arma"), rodadas: inteiro(e.lar) });
  if (inteiro(e.per)) ativos.push({ acao: "fim-peste", nome: "Peste Sanguínea", resumo: `1d6+${int} em cada criatura no começo do seu turno`, rodadas: inteiro(e.per) });
  const foice = caminhoDosTumulos(system);
  return { id: linha[0], item: { com: !e.sem, pv: Math.floor(pvMax / 2) }, falta: !foice && daClasse(system, TUMULOS) ? "Ritual dos Túmulos: escolha Guerreiro ou Comandante na aba Habilidades." : "",
    valor: val || "", valores, habilidades, ativos, peste: temPeste(system) ? { quantas: criaturasDaPeste(system) || "", ligada: Boolean(inteiro(e.per)), falta: !criaturasDaPeste(system), cd } : null,
    horda: tem(system, "horda-cinzenta") ? limiteDaHorda(system) : 0, fogo: tem(system, "fogo-amigo-maior") ? { quantas: Math.max(0, meioNivel + int), nomes: String(e.fog ?? "") } : null, conta: Boolean(inteiro(e.lar) || inteiro(e.per)) };
}
