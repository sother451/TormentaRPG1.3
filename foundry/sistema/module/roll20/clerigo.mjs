/**
 * Clérigo: Canalizar Energia, Divina Comédia, Símbolo Sagrado e talentos da classe (site, classe Clérigo; dúvidas respondidas pelo
 * usuário em 30/12/2026).
 *
 * - O reino escolhido em Devoto diz a energia: Bondosa = positiva, Maligna = negativa, Neutra = as duas (reinos.mjs).
 * - Dados pelo nível de Clérigo; usos e CD pela metade do nível do personagem.
 * - De Corpo e Alma gasta outro uso; o Canalizar que Os Infernos de Dante gera, não.
 * - Infusão de Glória soma também nos 10 dados de Banhado na Glória.
 * - A última ceia é uma magia criada pelo jogador na aba Magias, com o mestre; aqui ficam o uso do dia e o botão.
 * - Nada pergunta se deu certo: o jogador liga o botão.
 * O que está em andamento fica em xtal_estado da linha Canalizar Energia (JSON, só o que não está vazio):
 *   sem = lança sem o Símbolo; can = canalizou nesta rodada; dup = já usou De Corpo e Alma nela; inf = dados a mais da Infusão;
 *   nd = ND do morto-vivo; gra = Graças de Dante na próxima CD; apa = Apatia para os Mortos; apo = rodadas da Apostolização;
 *   vid = Palavras da Vida neste combate; ult = escola da última magia da rodada (cura, necro); luz = "corrupcao" ou "salvacao";
 *   lz = Luz e Trevas já valeu na rodada; pie, inl = usados hoje (Piedade dos Anjos com PV cheios, Infernos sem limite de nível);
 *   ceia = id da magia da última ceia.
 * Puro (testável em Node).
 */
import { reinoDe, tendenciaDoReino } from "./reinos.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const CANALIZAR = "clerigo:canalizar-energia", COMEDIA = "clerigo:divina-comedia", FE = "clerigo:fe-move-montanha", APOSTOLIZACAO = "clerigo:apostolizacao", CEIA = "clerigo:ultima-ceia";
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
export const temTalentoDeClerigo = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDeClerigo;
export const nivelDeClerigo = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "clerigo")?.xclasse_nivel);
export const linhaDeCanalizar = (system) => daClasse(system, CANALIZAR);
export function estadoDoClerigo(system) {
  try { return JSON.parse(linhaDeCanalizar(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Canalizar Energia ---------- */

/** "Bondosa", "Maligna", "Neutra" ou "" (falta escolher o reino). */
export const tendenciaDaFe = (system) => tendenciaDoReino(reinoDe(system.divindade));
export const ENERGIA = { Bondosa: "positiva", Maligna: "negativa", Neutra: "positiva e negativa" };
export const semLimiteDeUsos = (system) => tem(system, "banhado-na-gloria");
export const alcanceDeCanalizar = (system) => (semLimiteDeUsos(system) ? 18 : 9);
/** Dados de agora. metade = De Corpo e Alma ("metade dos dados originais"); puro = o que Os Infernos de Dante gera. */
export function dadosDeCanalizar(system, { metade = false, puro = false } = {}) {
  const banhado = semLimiteDeUsos(system), base = banhado ? 10 : Math.ceil(nivelDeClerigo(system) / 2), neutra = tendenciaDaFe(system) === "Neutra";
  const n = metade ? Math.max(1, Math.floor(base / 2)) : base + (puro || !tem(system, "infusao-de-gloria") ? 0 : inteiro(estadoDoClerigo(system).inf));
  return `${n}d${banhado ? (neutra ? 8 : 12) : neutra ? 4 : 6}`;
}
/** Quem se cura e quem sofre, para a dica do botão. */
export function efeitoDeCanalizar(system, sab) {
  const banhado = semLimiteDeUsos(system);
  return {
    Bondosa: { cura: banhado ? "as criaturas aliadas" : "todas as criaturas, menos mortos-vivos", dano: banhado ? "mortos-vivos escolhidos" : "mortos-vivos", tipo: "sagrado" },
    Maligna: { cura: banhado ? "mortos-vivos escolhidos" : "mortos-vivos", dano: banhado ? "criaturas escolhidas" : "todas as outras criaturas", tipo: "profano" },
    Neutra: { cura: banhado ? "quantas criaturas você escolher" : `até ${Math.max(0, sab)} criaturas escolhidas`, dano: "todas as outras criaturas", tipo: "sagrado" }
  }[tendenciaDaFe(system)] ?? null;
}

/* ---------- Divina Comédia ---------- */

export const COMEDIAS = {
  exorcismo: { nome: "Exorcismo Final", falha: "é exorcizado (destruído na hora)" },
  baixa: { nome: "Baixa do Soldado", falha: "vira seu servo e não pode desobedecer" }
};
export const comediasDaFe = (system) => ({ Bondosa: ["exorcismo"], Maligna: ["baixa"], Neutra: ["exorcismo", "baixa"] })[tendenciaDaFe(system)] ?? [];
export const nivelDoAlvo = (system) => Math.max(0, nivelDeClerigo(system) - (tendenciaDaFe(system) === "Neutra" ? 4 : 0));

/* ---------- Magias ---------- */

export const escolaDaFe = (escola) => (/cura/i.test(escola) ? "cura" : /necromancia/i.test(escola) ? "necro" : "");
export const deAlvoUnico = (alvo) => /^\s*(1|uma?|voc[êe])\b/i.test(String(alvo ?? ""));
/** A magia lançada antes, nesta rodada, foi da escola oposta? (Roda do Destino e Evangelismo) */
const depoisDaOposta = (system, escola) => ({ cura: "necro", necro: "cura" })[escolaDaFe(escola)] === (estadoDoClerigo(system).ult || null);

/** Ajustes da janela Lançar (ajustes-de-magia.mjs): { autos, opcoes }. m = dados da magia; car = modificador de Carisma. */
export function ajustesDoClerigo(system, m, { car = 0 } = {}) {
  const autos = [], opcoes = [], e = estadoDoClerigo(system);
  if (m.cura && car > 0 && tem(system, "cura-gentil")) autos.push({ id: "cura-gentil", nome: "Cura Gentil", cura: car });
  if (!linhaDeCanalizar(system)) return { autos, opcoes };
  if (depoisDaOposta(system, m.escola)) {
    if (tem(system, "roda-do-destino")) opcoes.push({ id: "roda", nome: "Roda do Destino", reduz: 1, marcado: true, nota: `depois de uma magia de ${e.ult === "cura" ? "Cura" : "Necromancia"} nesta rodada` });
    if (tem(system, "evangelismo") && (!m.alvo || deAlvoUnico(m.alvo))) opcoes.push({ id: "evangelismo", nome: "Evangelismo", maximizar: true, nota: `Maximizada e Acelerada sem custo, se a magia anterior ${e.ult === "cura" ? "ergueu alguém acima de 0 PV" : "derrubou um inimigo"}` });
  }
  if (m.cura && tem(system, "piedade-dos-anjos")) opcoes.push({ id: "piedade", nome: "Piedade dos Anjos", nota: "em você: metade vira PV temporários por 1 minuto, no lugar da cura",
    niveis: { 1: "metade do que você recuperaria", ...(nivelDeClerigo(system) >= 12 && !e.pie ? { 2: "mesmo com os PV cheios, 1 por dia" } : {}) } });
  return { autos, opcoes };
}
/** PV temporários da Piedade dos Anjos. */
export const temporariosDaPiedade = (total, falta, cheios) => Math.floor((cheios ? total : Math.min(total, Math.max(0, falta))) / 2);
/** Luz e Trevas nesta magia: { nome, valor, texto } ou null. */
export function luzETrevas(system, { total, cura, alvo }) {
  const e = estadoDoClerigo(system), valor = Math.floor(total / 2);
  if (!tem(system, "luz-e-trevas") || e.lz || !deAlvoUnico(alvo) || valor <= 0) return null;
  if (e.luz === "corrupcao" && cura) return { nome: "Corrupção", valor, resiste: true, texto: `Um inimigo a até 3m do alvo sofre <strong>${valor}</strong> de dano.` };
  if (e.luz === "salvacao" && !cura) return { nome: "Salvação", valor, resiste: false, texto: `Um aliado a até 3m do alvo recupera <strong>${valor}</strong> PV.` };
  return null;
}
/** Estado depois de lançar uma magia. */
export const depoisDaMagiaDoClerigo = (system, escola, mais = {}) => ({ ...estadoDoClerigo(system), ult: escolaDaFe(escola), ...mais });
/** Sem o Símbolo Sagrado: CD do teste de Religião (0 = está com ele). */
export const cdSemSimbolo = (system, ciclo) => (linhaDeCanalizar(system) && estadoDoClerigo(system).sem ? 15 + inteiro(ciclo) : 0);
/** Mover-se com Fé: metros depois de recuperar PV (0 = não tem o talento). */
export const passoDaFe = (system) => (tem(system, "mover-se-com-fe") ? 1.5 * (1 + marcos(nivelDeClerigo(system), [6, 12, 18])) : 0);

/* ---------- Bônus, rodadas e dia ---------- */

export const bonusDaApatia = (system) => (tem(system, "apatia-para-os-mortos") ? inteiro(estadoDoClerigo(system).apa) : 0);

/** Início do turno: { estado, terminou }. Infusão: rodada seguida soma 1 (até 3); rodada sem canalizar tira 1. */
export function rodadaDoClerigo(system) {
  const e = estadoDoClerigo(system), apo = Math.max(0, inteiro(e.apo) - 1);
  const inf = tem(system, "infusao-de-gloria") ? Math.max(0, Math.min(3, inteiro(e.inf) + (e.can ? 1 : -1))) : 0;
  return { estado: { ...e, apo, inf, can: false, dup: false, ult: "", lz: false }, terminou: inteiro(e.apo) && !apo ? ["Apostolização"] : [] };
}
export function fimDoCombateClerigo(system) {
  const e = estadoDoClerigo(system);
  return { estado: { ...e, inf: 0, can: false, dup: false, ult: "", lz: false, apa: 0, vid: false }, terminou: inteiro(e.apa) ? ["Apatia para os Mortos"] : [] };
}
/** Descanso longo: recomeçam os usos do dia, e Corrupção ou Salvação se escolhe de novo. */
export const novoDiaDoClerigo = (system) => ({ ...estadoDoClerigo(system), pie: false, inl: false, luz: "" });

const fixa = (n) => ({ nome: "Usos por dia", porDia: true, regra: () => ({ maximo: String(n), inicial: n }) });
export const RESERVAS_DO_CLERIGO = {
  [CANALIZAR]: { nome: "Usos por dia", porDia: true, regra: (c) => ({ maximo: "max(0, @{meio_nivel}+@{sab_permanente})", inicial: Math.max(0, Math.floor(c.nivel / 2) + (c.mods.sab ?? 0)) }) },
  [FE]: fixa(3), [APOSTOLIZACAO]: fixa(3), [CEIA]: fixa(1)
};

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Clérigo. */
export function quadroDoClerigo(system, { sab = 0, meioNivel = 0, pvMax = 0 } = {}) {
  const linha = linhaDeCanalizar(system);
  if (!linha) return null;
  const e = estadoDoClerigo(system), fe = tendenciaDaFe(system), livre = semLimiteDeUsos(system), usos = inteiro(linha[1].usos_atual), falta = !livre && usos <= 0, comedia = daClasse(system, COMEDIA);
  const habilidades = [], ativos = [], doDia = (l) => ({ resta: String(inteiro(l[1].usos_atual)), falta: inteiro(l[1].usos_atual) <= 0 });
  const por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); };
  const infernos = tem(system, "os-infernos-de-dante"), gasta = livre ? "" : ", e gasta um uso de Canalizar";
  if (comedia) {
    for (const k of comediasDaFe(system)) por(true, COMEDIAS[k].nome, `comedia:${k}`, `Divina Comédia, ação ${infernos ? "de movimento" : "padrão"}${gasta}. Morto-vivo${infernos ? " ou espírito" : ""} de até ${nivelDoAlvo(system)}º nível, a até ${infernos ? 18 : 9}m`, { falta });
    if (infernos) por(true, "Sem limite de nível", `comedia:${comediasDaFe(system)[0] ?? ""}:livre`, "Os Infernos de Dante: Divina Comédia num morto-vivo de qualquer nível, uma vez por dia", { resta: e.inl ? "0" : "1", falta: falta || Boolean(e.inl) });
    por(true, "Detectar Mortos-Vivos", "detectar", "Ação de movimento, à vontade e sem gastar PM");
  }
  const de = daClasse(system, FE), apo = daClasse(system, APOSTOLIZACAO);
  if (de) por(true, "A Fé move Montanhas", "fe", "Ação de movimento: puxa um aliado a até 30m para junto de você", doDia(de));
  if (apo) por(true, "Apostolização", "apostolizar", `Ação livre: magias de toque a partir de até ${Math.max(0, sab)} aliados a até 30m, por 1 minuto`, doDia(apo));
  por(tem(system, "palavras-da-vida"), "Palavras da Vida", "vida", "Primeiro ataque corpo a corpo que atinge você no combate: lance na hora uma cura só em você", { falta: Boolean(e.vid) });
  por(tem(system, "contra-o-mesmo-inimigo"), "Contra o mesmo Inimigo", "inimigo", "Os aliados marcados no mapa recebem +4 no ataque e no dano contra mortos-vivos");
  por(tem(system, "expulsar-fascinar-mortos-vivos"), fe === "Maligna" ? "Fascinar Mortos-Vivos" : "Expulsar Mortos-Vivos", "expulsar", `Ação padrão${gasta}: mortos-vivos a até 9m`, { falta });
  por(tem(system, "luz-da-alvorada-ocaso"), fe === "Maligna" ? "Luz do Ocaso" : "Luz da Alvorada", "luz-da-arma", `Ação padrão${gasta}: luz de 9m por 1 hora`, { falta });
  const trevas = tem(system, "luz-e-trevas") ? [["corrupcao", "Corrupção", "A primeira cura de alvo único da rodada fere um inimigo perto do alvo com a metade"], ["salvacao", "Salvação", "A primeira magia de dano de alvo único da rodada cura um aliado perto do alvo com a metade"]].map(([k, nome, dica]) => ({ nome, dica, acao: `dia:${k}`, ativo: e.luz === k })) : [];
  const nd = Math.max(0, inteiro(e.nd)), mortos = [["gra", "gracas-de-dante", "Graças de Dante", sab, "na CD da próxima Divina Comédia"], ["apa", "apatia-para-os-mortos", "Apatia para os Mortos", Math.floor(sab / 2), "em resistências, ataque e dano, até o fim do combate"]]
    .filter(([, talento]) => tem(system, talento)).map(([k, , nome, teto, onde]) => { const valor = inteiro(e[k]) || Math.max(0, Math.min(nd, teto)); return { acao: `nd:${k}`, nome: `${nome}${valor ? ` +${valor}` : ""}`, ativo: Boolean(inteiro(e[k])), falta: !valor, dica: valor ? `+${valor} ${onde}` : "Escreva antes o ND do morto-vivo" }; });
  if (inteiro(e.apo)) ativos.push({ acao: "fim-apostolizacao", nome: "Apostolização", rodadas: inteiro(e.apo), resumo: `magias de toque a partir de até ${Math.max(0, sab)} aliados${tem(system, "a-luz-alcanca-a-todos") ? "; Canalizar e Divina Comédia também, em quem o aliado tocar" : ""}` });
  const ceia = daClasse(system, CEIA), daCeia = String(system.rep_magias9?.[e.ceia]?.xmagias_nome ?? "");
  if (ceia) por(true, daCeia || "Criar A última ceia", "ceia", daCeia ? "A última ceia: lança a sua magia, uma vez por dia e sem preparar" : "Cria a linha da sua magia de 10º ciclo na aba Magias", daCeia ? doDia(ceia) : {});
  return { id: linha[0], fe, energia: ENERGIA[fe] ?? "", dados: dadosDeCanalizar(system), usos: livre ? "sem limite" : String(usos), umUso: usos === 1 && !livre, falta: falta || !fe, livre, cd: 10 + meioNivel + sab, alcance: alcanceDeCanalizar(system), efeito: efeitoDeCanalizar(system, sab),
    infusao: tem(system, "infusao-de-gloria") ? inteiro(e.inf) : 0, denovo: tem(system, "de-corpo-e-alma") ? { dados: dadosDeCanalizar(system, { metade: true }), falta: !e.can || Boolean(e.dup) || falta } : null,
    simbolo: { com: !e.sem, pv: Math.floor(pvMax / 2) }, habilidades, trevas, nd: mortos.length ? { valor: nd || "", mortos } : null, ativos,
    conta: Boolean(inteiro(e.apo) || inteiro(e.inf) || e.can || e.ult || e.lz), emCombate: Boolean(inteiro(e.apa) || e.vid) };
}
