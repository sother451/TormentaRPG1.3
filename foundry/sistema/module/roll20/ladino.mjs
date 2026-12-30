/**
 * Ladino: Ataque Furtivo, Golpe Incapacitante, finta, Negócios do Submundo e talentos da classe (site, classe Ladino; dúvidas
 * confirmadas pelo usuário em 30/12/2026).
 *
 * - O nível somado ao furtivo (11º) é bônus fixo de classe: multiplica no crítico. Os dados não multiplicam.
 * - Furtivo Improvisado conta no limite de furtivos da rodada; o uso do dia se gasta ao atacar, acertando ou não.
 * - Golpe Incapacitante: um efeito por furtivo.
 * - Negócios do Submundo: só a versão básica da magia, sem concentração e com a duração original.
 * O que está em andamento fica em xtal_estado da linha Ataque Furtivo (JSON, só o que não está vazio):
 *   m "n"/"i" = marcado, comum ou improvisado; ef = efeito do Golpe Incapacitante; ven = arma envenenada (o comum fica ligado até desligar);
 *   imp = improvisados desta rodada; op = Oportunista; fin = rodadas que faltam da finta (vale assim que rola; se falhou, encerra-se);
 *   vis "atk"/"eu" = Sobre o véu da Noite suprimido por atacar (volta no turno seguinte) ou por vontade;
 *   des = o alvo da finta ainda está desprevenido; som = Sombra já valeu neste combate; dm = Dados Marcados no próximo teste de resistência.
 * Puro (testável em Node).
 */
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const linhas = (system) => Object.entries(system.rep_talento ?? {}).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0));
const semParenteses = (nome) => slug(String(nome ?? "").replace(/\([^)]*\)/g, " "));
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
export const doTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && semParenteses(t.nome) === chave) ?? null;
export const temTalentoDeLadino = (system, chave) => Boolean(doTalento(system, chave));

export const FURTIVO = "ladino:ataque-furtivo", IMPROVISADO = "ladino:ataque-furtivo-improvisado", SUBMUNDO = "ladino:negocio-submundo", DADOS = "ladino:rolar-o-dado", MAESTRIA = "ladino:maestria-em-pericia";
export const nivelDeLadino = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "ladino")?.xclasse_nivel);

export const linhaDoFurtivo = (system) => daClasse(system, FURTIVO);
export function estadoDoLadino(system) {
  try { return JSON.parse(linhaDoFurtivo(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}
/** Texto do estado, sem o que está vazio ("" = nada em andamento). */
export function escreverEstado(e) {
  const cheio = Object.fromEntries(Object.entries(e).filter(([, v]) => v));
  return Object.keys(cheio).length ? JSON.stringify(cheio) : "";
}

/** Usos do dia de uma habilidade ("ladino:...") ou talento ("talento:..."): { id, linha, atual }; null = não tem. */
export function usosDe(system, chave) {
  const achada = chave.startsWith("talento:") ? doTalento(system, chave.slice(8)) : daClasse(system, chave);
  return achada ? { id: achada[0], linha: achada[1], atual: inteiro(achada[1].usos_atual) } : null;
}

/* ---------- Ataque Furtivo ---------- */

/** "6d6" (d8 com Assassino Frontal); com Sanguinário, cada 1 rola de novo, uma vez. */
export const dadosDoFurtivo = (system) => `${Math.ceil(nivelDeLadino(system) / 2)}d${temTalentoDeLadino(system, "assassino-frontal") ? 8 : 6}`;
export const nivelNoDano = (system) => (nivelDeLadino(system) >= 11 ? nivelDeLadino(system) : 0);
export const furtivosPorRodada = (system) => (temTalentoDeLadino(system, "assassino-frontal") ? 4 : nivelDeLadino(system) >= 11 ? 2 : 1);

export const EFEITOS = {
  testes: { nome: "−2 em jogadas e testes", texto: "−2 em jogadas e testes" },
  ca: { nome: "−2 na CA", texto: "−2 na CA" },
  desloca: { nome: "−3m de deslocamento", texto: "deslocamento 3m menor" }
};
export const temIncapacitante = (system) => Boolean(daClasse(system, "ladino:golpe-incapacitante"));

/** Por que não dá para marcar um furtivo agora ("" = dá). */
export function impedeFurtivo(system, improvisado = false) {
  const e = estadoDoLadino(system);
  if (!improvisado) return "";
  const linha = daClasse(system, IMPROVISADO)?.[1];
  if (!linha) return "só a partir do 12º nível.";
  if (inteiro(linha.usos_atual) <= 0) return "os usos de hoje acabaram. Voltam no descanso longo.";
  return inteiro(e.imp) && !temTalentoDeLadino(system, "assassino-frontal") ? "só uma vez por rodada." : "";
}

/** O que entra num ataque com arma. semGolpe: jogada que não gasta o que está marcado. */
export function efeitosDoLadino(system, { semGolpe = false } = {}) {
  const s = { somas: [], margem: 0, mult: 0, extras: [], danos: [], fontes: [], texto: "", furtivo: null }, e = estadoDoLadino(system);
  if (!linhaDoFurtivo(system)) return s;
  if (e.op && temTalentoDeLadino(system, "oportunista")) s.somas.push(["Talento de Classe", 3, 3, "Oportunista"]);
  if (inteiro(e.fin) && temTalentoDeLadino(system, "faca-sua-sorte")) { s.margem = 1; s.mult = 1; s.fontes.push("Faça sua Sorte"); }
  if (semGolpe) return s;
  if (invisivelPeloVeu(system)) s.texto += "{{Sobre o véu da Noite=atacar deixa você visível até o fim da rodada}}";
  if (!e.m) return s;
  const nivel = nivelNoDano(system), nome = e.m === "i" ? "Furtivo Improvisado" : "Ataque Furtivo";
  s.furtivo = { nome: e.m === "i" ? "furtivo improvisado" : "furtivo", tipo: e.m };
  s.extras.push([nome, `${dadosDoFurtivo(system)}${temTalentoDeLadino(system, "sanguinario") ? "r1" : ""}`]);
  if (nivel) s.danos.push([`${nome} (nível)`, nivel]);
  s.fontes.push(nome);
  s.texto += `{{${nome}=${e.m === "i" ? "contra qualquer criatura" : "alvo desprevenido ou flanqueado"}, corpo a corpo ou a até 9m. Os dados estão no Extra e valem em ${furtivosPorRodada(system) === 1 ? "um acerto" : `até ${furtivosPorRodada(system)} acertos`} por rodada}}`;
  if (EFEITOS[e.ef]) s.texto += `{{Golpe Incapacitante=se acertar, ${EFEITOS[e.ef].texto} por 1 minuto. Depois, o alvo fica imune a este efeito por 1 hora}}`;
  if (e.ven && temTalentoDeLadino(system, "acido-como-meu-humor")) s.texto += "{{Ácido como meu Humor=a CD do veneno aumenta em 4}}";
  return s;
}

/** Sobre o véu da Noite: invisível agora? */
export const invisivelPeloVeu = (system) => temTalentoDeLadino(system, "sobre-o-veu-da-noite") && !estadoDoLadino(system).vis;

/** Depois de atacar: o furtivo comum continua ligado, o improvisado sai e, sem Sorria, o alvo da finta deixa de estar desprevenido. */
export function depoisDeAtacar(system) {
  const e = estadoDoLadino(system), novo = { ...e };
  if (invisivelPeloVeu(system)) novo.vis = "atk";
  if (e.m === "i") Object.assign(novo, { m: "", ef: "", ven: false, imp: inteiro(e.imp) + 1 });
  if (e.des && !temTalentoDeLadino(system, "sorria")) { novo.des = false; if (!temTalentoDeLadino(system, "faca-sua-sorte")) novo.fin = 0; }
  return novo;
}

/** Início do turno: { estado, terminou }. A finta vale até o fim da próxima rodada. */
export function rodadaDoLadino(system) {
  const e = estadoDoLadino(system), fin = Math.max(0, inteiro(e.fin) - 1);
  return { estado: { ...(e.m === "n" ? { m: "n", ef: e.ef, ven: e.ven } : {}), vis: e.vis === "eu" ? "eu" : "", som: e.som, dm: e.dm, fin, des: fin ? e.des : false }, terminou: inteiro(e.fin) && !fin ? ["finta"] : [] };
}

/* ---------- Usos por dia ---------- */

const POR_INT = { nome: "Usos por dia", porDia: true, regra: (c) => ({ maximo: "max(1, @{int_permanente})", inicial: Math.max(1, c.mods.int ?? 0) }) };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const porNivel = (conta) => ({ nome: "Usos por dia", porDia: true, regra: (c) => { const n = conta(c.nivelEm?.("ladino") ?? 0, c); return { maximo: String(n), inicial: n }; } });
export const RESERVAS_DO_LADINO = {
  [IMPROVISADO]: porNivel((_n, c) => (c.tem("assassino-frontal") ? 6 : 3)),
  [SUBMUNDO]: POR_INT, [DADOS]: POR_INT,
  "talento:rolamento-defensivo": porNivel((n) => 1 + marcos(n, [8, 16])),
  "talento:dados-marcados": porNivel((n) => 1 + 2 * marcos(n, [8, 16]))
};
export const dadoMarcado = (system) => ["1d4", "1d8", "1d12"][marcos(nivelDeLadino(system), [8, 16])];

/* ---------- Perícias ---------- */

/** Escolher 10 (Maestria em Perícia) ou 15 (O Mestre de Tudo): { valor, vale(nome da perícia) }; null = não tem. */
export function escolherSemPressao(system) {
  if (temTalentoDeLadino(system, "o-mestre-de-tudo")) return { valor: 15, vale: () => true };
  const m = daClasse(system, MAESTRIA)?.[1], nomes = new Set([m?.xtal_escolhas, m?.xtal_textos].flatMap((x) => String(x ?? "").split("|")).map(slug).filter(Boolean));
  return m && nomes.size ? { valor: 10, vale: (nome) => nomes.has(slug(nome)) } : null;
}

/** Evasão (Ladino, Ninja e Monge): vale agora? A armadura média ou pesada impede. */
export const temEvasao = (system) => linhas(system).some(([, t]) => /:evasao$/.test(t.xtal_concedido ?? ""));

/* ---------- Negócios do Submundo ---------- */

/** Magias que servem: até o 3º ciclo; pessoais e não instantâneas ou, com Trapaceiro Arcano, das escolas de Ilusão, Escuridão e Encantamento. */
export function serveNoSubmundo(system, magia) {
  if (inteiro(magia.ciclo) > 3) return false;
  if (temTalentoDeLadino(system, "trapaceiro-arcano")) return String(magia.escola ?? "").split(",").some((x) => ["ilusao", "escuridao", "encantamento"].includes(slug(x)));
  return slug(magia.alcance) === "pessoal" && !/^instant/i.test(String(magia.duracao ?? "").trim());
}

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Ladino. */
export function quadroDoLadino(system) {
  const furtivo = linhaDoFurtivo(system);
  if (!furtivo) return null;
  const e = estadoDoLadino(system), limite = furtivosPorRodada(system), nivel = nivelNoDano(system), impede = impedeFurtivo(system), impro = daClasse(system, IMPROVISADO)?.[1];
  const usos = (x) => { const t = x?.[1]; return t ? { resta: String(inteiro(t.usos_atual)), falta: inteiro(t.usos_atual) <= 0 } : null; };
  const habilidades = [{ nome: "Fintar", acao: "fintar", dica: "Enganação contra a Iniciativa do alvo. O efeito já entra; se falhou, encerre" }];
  const por = (linha, acao, dica, mais = {}) => { if (linha) habilidades.push({ nome: String(linha[1].nome ?? "").replace(/\s*\([^)]*\)$/, ""), acao, dica, ...(linha[1].xtal_reserva ? usos(linha) : {}), ...mais }); };
  por(doTalento(system, "truque-do-chapeu"), "fintar:chapeu", "Finta com o chapéu, a até 9m: se der certo, o ataque pode ser furtivo. Uma vez por oponente por combate");
  por(daClasse(system, SUBMUNDO), "submundo", temTalentoDeLadino(system, "trapaceiro-arcano") ? "Efeito de uma magia de Ilusão, Escuridão ou Encantamento até o 3º ciclo" : "Efeito de uma magia pessoal até o 3º ciclo, sem concentração");
  por(daClasse(system, DADOS), "dados", "Rola de novo o último teste de ataque, perícia ou resistência; você fica com o que preferir. Uma vez por rodada");
  por(doTalento(system, "rolamento-defensivo"), "rolamento", "Sofreu dano de ataque: Reflexos contra metade do dano; se passar, sofre metade");
  por(doTalento(system, "dados-marcados"), "marcados", `Soma ${dadoMarcado(system)} no próximo teste de resistência`, { ativo: Boolean(e.dm) });
  por(doTalento(system, "sombra"), "sombra", e.som ? "Já ignorou um efeito neste combate" : "Foi atingido: 1d6, e com 1 ignora o efeito", { falta: Boolean(e.som) });
  if (temTalentoDeLadino(system, "sobre-o-veu-da-noite")) habilidades.push({ nome: invisivelPeloVeu(system) ? "Invisível" : "Visível", acao: "veu", ativo: invisivelPeloVeu(system),
    dica: e.vis === "atk" ? "Você atacou: volta a ficar invisível no seu próximo turno" : "Sobre o véu da Noite: Furtividade +10 e alvos desprevenidos. Clique para suprimir ou voltar" });
  const opcoes = temIncapacitante(system) ? Object.entries(EFEITOS).map(([k, x]) => ({ acao: `furtivo:${k}`, nome: x.nome, ativo: Boolean(e.m) && e.ef === k })) : [{ acao: "furtivo:", nome: "Ligar furtivo", ativo: Boolean(e.m) }];
  const ativos = [];
  if (inteiro(e.fin)) ativos.push({ acao: "fim-finta", nome: "Finta", rodadas: inteiro(e.fin), resumo: [e.des ? `alvo desprevenido ${temTalentoDeLadino(system, "sorria") ? "contra todos os seus ataques" : "no seu próximo ataque"}` : "", temTalentoDeLadino(system, "faca-sua-sorte") ? "margem e multiplicador +1 contra ele" : ""].filter(Boolean).join("; ") });
  if (e.dm) ativos.push({ acao: "marcados", nome: "Dados Marcados", resumo: `${dadoMarcado(system)} no próximo teste de resistência`, devolve: true });
  return { id: furtivo[0], dano: `${dadosDoFurtivo(system)}${nivel ? `+${nivel}` : ""}`, limite, impede, opcoes, incapacita: opcoes.length > 1, habilidades, ativos,
    marcado: e.m ? { improvisado: e.m === "i", efeito: EFEITOS[e.ef]?.nome ?? "", podeImprovisar: Boolean(impro), usos: inteiro(impro?.usos_atual), veneno: temTalentoDeLadino(system, "acido-como-meu-humor") ? { ligado: Boolean(e.ven) } : null } : null,
    oportunista: temTalentoDeLadino(system, "oportunista") ? { ligado: Boolean(e.op) } : null, invisivel: invisivelPeloVeu(system),
    conta: Boolean(e.vis === "atk" || e.imp || e.op || inteiro(e.fin)), emCombate: Boolean(e.som) };
}
