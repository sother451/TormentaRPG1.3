/**
 * Samurai: Armas Ancestrais, Grito de Kiai, Técnicas do Bushido e talentos da classe (site, classe Samurai; regras confirmadas pelo
 * usuário em 29/12/2026).
 *
 * - Armas Ancestrais: as três escolhidas na linha da habilidade viram linhas de Ataques (xarma_origem "ancestral:<n>"), mágicas, com o
 *   bônus do nível. A ficha as cria, atualiza e repõe.
 * - Estados em xtal_estado: "1/<paga>/<curou>" = técnica preparada, espera o próximo ataque; "?" = atacou, falta dizer se acertou;
 *   com xtal_ativa, as rodadas que restam. Golpe Racha-Pedra guarda o resultado do teste de Força.
 * - Uma técnica por rodada, contando a reação (cinco diferentes com União do Corpo e Espada).
 * Puro (testável em Node).
 */
import { umaCategoriaAcima } from "./barbaro.mjs";
import { linhaDeItem } from "./do-item.mjs";
import { ARMAS_BASE } from "./pecas-base.mjs";
import { armaConhecida } from "./guerreiro.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const linhas = (system) => Object.entries(system.rep_talento ?? {}).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0));
const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;
const semParenteses = (nome) => slug(String(nome ?? "").replace(/\([^)]*\)/g, " "));
const doTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && semParenteses(t.nome) === chave && !String(t.xtal_semprereq ?? "").trim()) ?? null;
const tem = (system, chave) => Boolean(doTalento(system, chave));
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);

export const ANCESTRAIS = "samurai:arma-ancestrai", ENERGIA = "samurai:mente-sobre-corpo", KIAI = "samurai:grito-kiai", DECISAO = "samurai:decisao-ancestrai",
  OLHAR = "samurai:olhar-assustador", SOMBRA = "samurai:sombra-relampago";
const TECNICA = "samurai:tecnicas-do-bushido:";
export const ANDORINHA = `${TECNICA}andorinha-reversa`, TEMPO_PARADO = `${TECNICA}o-tempo-fica-parado`;

export const nivelDeSamurai = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "samurai")?.xclasse_nivel);

/* -------------------------------------------------------------------------------------------- */
/*  Armas Ancestrais                                                                              */
/* -------------------------------------------------------------------------------------------- */

/** Bônus mágico: +1, +2 no 5º... +5 no 20º; Um com os Ancestrais: +10. */
export const bonusAncestral = (system) => (tem(system, "um-com-os-ancestrais") ? 10 : Math.max(1, marcos(nivelDeSamurai(system), [1, 5, 10, 15, 20])));
/** Usos por dia de "refletir sobre os ensinamentos". */
export const usosDeRefletir = (nivelClasse) => marcos(nivelClasse, [1, 5, 10, 15, 20]);
export const ehAncestral = (arma) => String(arma?.xarma_origem ?? "").startsWith("ancestral:");
export const NOMES_DE_ARMAS = Object.keys(ARMAS_BASE).sort((a, b) => a.localeCompare(b, "pt"));

/** Nome da tabela de armas de uma escolha ("" = ainda não escolheu). Fichas antigas tinham texto livre. */
const baseDaEscolha = (texto) => { const x = String(texto ?? "").trim(); return ARMAS_BASE[x] ? x : armaConhecida(x)?.nome ?? ""; };
/** Arma da tabela de uma linha ancestral, mesmo com nome próprio; "" nas outras. */
export const baseAncestral = (arma) => (ehAncestral(arma) ? ler(arma.xarma_aplicado)?.xarma_nome ?? "" : "");
const camposDaArma = (base) => linhaDeItem({ type: "arma", name: base, system: { ...ARMAS_BASE[base], municao: null } }).dados;
const ler = (t) => { try { return JSON.parse(t || "null"); } catch { return null; } };

/** Cria, troca e repõe as linhas de Ataques das Armas Ancestrais; o que o jogador mudou na linha (nome, por exemplo) fica. */
export function sincronizacaoDasAncestrais(system, { novoId, apagar }) {
  const update = {}, linha = daClasse(system, ANCESTRAIS)?.[1];
  const escolhidas = linha ? String(linha.xtal_textos ?? "").split("|").slice(0, tem(system, "um-com-os-ancestrais") ? 5 : 3) : [];
  const desejadas = new Map(escolhidas.map((x, n) => [`ancestral:${n}`, baseDaEscolha(x)]).filter(([, base]) => base));
  const naFicha = new Set();
  for (const [id, arma] of Object.entries(system.rep_arma ?? {})) {
    if (!ehAncestral(arma)) continue;
    const base = desejadas.get(arma.xarma_origem);
    if (!base || naFicha.has(arma.xarma_origem)) { Object.assign(update, apagar("system.rep_arma", id)); continue; }
    naFicha.add(arma.xarma_origem);
    const antes = ler(arma.xarma_aplicado) ?? {}, agora = camposDaArma(base);
    if (JSON.stringify(antes) === JSON.stringify(agora)) continue;
    for (const [k, v] of Object.entries(agora)) if (String(arma[k] ?? "") === String(antes[k] ?? "")) update[`system.rep_arma.${id}.${k}`] = v;
    update[`system.rep_arma.${id}.xarma_aplicado`] = JSON.stringify(agora);
  }
  let ordem = Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0));
  for (const [origem, base] of desejadas) {
    if (naFicha.has(origem)) continue;
    const agora = camposDaArma(base);
    update[`system.rep_arma.${novoId()}`] = { ...agora, xarma_origem: origem, xarma_aplicado: JSON.stringify(agora), ordem: ++ordem };
  }
  return update;
}

/* -------------------------------------------------------------------------------------------- */
/*  Técnicas do Bushido                                                                           */
/* -------------------------------------------------------------------------------------------- */

const MINUTO = 10;
/**
 * prepara: vale no próximo ataque; acertar: rodadas que o efeito dura se ele acertar; dura: rodadas ligada; ataca: rola um ataque com ela;
 * alvo: pergunta se o alvo está abaixo de 50% dos PV; intimida: rola Intimidação; especial: quadro próprio, uma vez por dia;
 * chat: linhas a mais na mensagem; faz: resumo.
 */
const TECNICAS = {
  "ossos-da-montanha": { prepara: true, acertar: 3, faz: "se acertar, RD igual à SAB por 3 rodadas" },
  "sabedoria-das-eras": { prepara: true, acertar: 3, faz: "se acertar, SAB na CA por 3 rodadas" },
  "ventos-de-aco": { prepara: true, faz: "a mesma jogada vale contra duas criaturas ao alcance" },
  "raizes-da-montanha": { dura: MINUTO, faz: "+10 para resistir a manobras; criaturas a 1,5m perdem 3m de deslocamento. Termina se você se mover" },
  "fluir-dos-rios": { dura: MINUTO, faz: "+6m de deslocamento" },
  "instancia-do-gigante": { dura: MINUTO, faz: "dano das armas uma categoria de tamanho acima" },
  "ouvir-o-ar": { dura: MINUTO, faz: "+4 em Percepção e sentido sísmico 9m" },
  "forma-da-lamina": { dura: MINUTO, faz: "alcance das armas +3m no seu turno" },
  "passos-de-prata": { dura: MINUTO, faz: "não gera ataques de oportunidade ao se mover e ignora terreno difícil" },
  "sem-mente": { dura: 3, faz: "margem de ameaça e multiplicador +1" },
  "golpe-do-desarme": { ataca: true, faz: "ataca e, se causar dano, desarma com a mesma jogada", chat: "{{Golpe do Desarme=se acertar e causar dano, a mesma jogada de ataque vale para a manobra de desarmar}}" },
  "ataque-do-vacuo": { ataca: true, alvo: true, faz: "ataca; contra alvo abaixo de 50% dos PV, acertar é crítico" },
  "garra-do-dragao": { ataca: true, faz: "ataca; Fortitude ou atordoado", chat: "{{Fortitude do alvo=CD [[10 + @{meio_nivel} + @{sab_mod}]] ou fica atordoado}}" },
  "olhar-do-vulcao": { intimida: true, faz: "Intimidação: se o alvo falhar, fica desprevenido contra você até o fim da rodada", chat: "{{Se o alvo falhar=desprevenido contra os seus ataques até o fim da rodada}}" },
  "aperfeicoar-a-mente": { faz: "reação: role de novo uma resistência que falhou" },
  "andorinha-reversa": { especial: true, vezes: 3, faz: "o próximo ataque que acertar causa o dano três vezes, depois do crítico" },
  "o-tempo-fica-parado": { especial: true, ataques: 6, faz: "6 ataques contra uma criatura e mais 6 contra ela ou outra" }
};
/** Regra da técnica de uma linha; null = não é técnica. */
export const tecnicaDa = (opcao) => (String(opcao ?? "").startsWith(TECNICA) ? TECNICAS[String(opcao).slice(TECNICA.length)] ?? { faz: "" } : null);
export const INTIMIDAR = "{{Intimidação=[[1d20 + @{intimidacao}]]}}";

/** Quantas técnicas por rodada. */
export const tecnicasPorRodada = (system) => (tem(system, "uniao-do-corpo-e-espada") ? 5 : 1);
/** Repouso da Lâmina: PV que cada técnica recupera (0 = ainda não tem). */
export const repousoDaLamina = (system) => (daClasse(system, "samurai:repouso-lamina") ? nivelDeSamurai(system) : 0);

/** Técnicas (e o Golpe Racha-Pedra) esperando o próximo ataque: [{ id, nome, paga, curou, resumo, acertar }]. */
export function tecnicasPreparadas(system) {
  return linhas(system).flatMap(([id, t]) => {
    const d = tecnicaDa(t.xtal_opcao), estado = String(t.xtal_estado ?? "");
    if (!d?.prepara || t.xtal_ativa || !estado || estado === "?") return [];
    const [, paga, curou] = estado.split("/").map(inteiro);
    return [{ id, nome: String(t.nome ?? ""), paga: paga || 0, curou: curou || 0, resumo: d.faz, acertar: d.acertar ?? 0 }];
  });
}
/** Resultado guardado do Golpe Racha-Pedra: { id, nome, dano } ou null. */
export function rachaPedra(system) {
  const [id, t] = doTalento(system, "golpe-racha-pedra") ?? [];
  return id && String(t.xtal_estado ?? "") ? { id, nome: String(t.nome ?? ""), dano: Math.max(0, inteiro(t.xtal_estado)) } : null;
}

/** Kiai ligado? */
export const emKiai = (system) => Boolean(daClasse(system, KIAI)?.[1].xtal_ativa);
/** RD que o Grito de Kiai ignora. */
const rdIgnorada = (system) => [0, 10, 20][marcos(nivelDeSamurai(system), [10, 18])];

/** Uma rodada a menos em tudo o que está ligado e conta rodadas: { mudar: {id: rodadas}, terminam: [[id, nome]] }. */
export function rodadaDoSamurai(system) {
  const saida = { mudar: {}, terminam: [] };
  for (const [id, t] of linhas(system)) {
    if (!t.xtal_ativa || !(t.xtal_concedido === KIAI || tecnicaDa(t.xtal_opcao))) continue;
    const resta = inteiro(t.xtal_estado) - 1;
    if (tecnicaDa(t.xtal_opcao)?.especial) continue;
    if (resta > 0) saida.mudar[id] = String(resta); else saida.terminam.push([id, String(t.nome ?? "")]);
  }
  return saida;
}

/* -------------------------------------------------------------------------------------------- */
/*  Armas                                                                                         */
/* -------------------------------------------------------------------------------------------- */

/**
 * O que a classe muda numa arma.
 * @param {{distancia: boolean, grupo: string, dado: string, semGolpe: boolean, mod: Function}} c  dado: o dano da arma até aqui
 * @returns {{margem, mult, dado, danos: [string, number][], fontes: string[], ancestral, foco, cega, preparadas, texto}}
 */
export function efeitosDoSamurai(system, arma, { distancia, grupo = "", dado = "", semGolpe = false, mod }) {
  const s = { margem: 0, mult: 0, dado: "", danos: [], fontes: [], ancestral: 0, foco: false, cega: false, preparadas: [], texto: "" };
  const ativa = (nome) => linhas(system).some(([, t]) => t.xtal_opcao === `${TECNICA}${nome}` && t.xtal_ativa);
  if (ehAncestral(arma)) {
    s.ancestral = bonusAncestral(system);
    if (tem(system, "agua-sob-a-ponte")) { s.margem++; s.mult++; s.fontes.push("Água sob a Ponte"); }
  }
  if (grupo === "Arcos" && tem(system, "movimentos-lentos")) { s.margem += 3; s.fontes.push("Movimentos Lentos"); }
  if (ativa("sem-mente")) { s.margem++; s.mult++; s.fontes.push("Sem Mente"); }
  if (ativa("instancia-do-gigante")) {
    const maior = umaCategoriaAcima(dado);
    if (maior !== String(dado).replace(/\s+/g, "")) { s.dado = maior; s.fontes.push("Instância do Gigante (uma categoria de tamanho acima)"); }
    else s.fontes.push("Instância do Gigante: este dado não está na tabela de tamanhos");
  }
  if (tem(system, "lamina-cega")) { s.cega = true; s.fontes.push("Lâmina Cega (1 e 2 naturais contam como 20)"); }
  if (distancia && tem(system, "foco") && mod && mod("sab") > mod("des")) { s.foco = true; s.fontes.push("Foco (SAB no lugar de DES)"); }
  if (emKiai(system) && rdIgnorada(system)) s.texto += `{{Grito de Kiai=ignora até ${rdIgnorada(system)} de RD}}`;
  if (semGolpe) return s;
  s.preparadas = tecnicasPreparadas(system);
  for (const t of s.preparadas) s.texto += `{{Técnica=${t.nome}: ${t.resumo}}}`;
  const pedra = distancia ? null : rachaPedra(system);
  if (pedra) { s.preparadas.push(pedra); s.danos.push([pedra.nome, pedra.dano]); }
  s.fontes.push(...s.preparadas.map((t) => t.nome));
  return s;
}

/* -------------------------------------------------------------------------------------------- */
/*  Talentos e habilidades                                                                        */
/* -------------------------------------------------------------------------------------------- */

/** Quantas condições Fluir as Emoções tira: uma, duas no 12º nível, todas no 20º (a lista é a do Imparável). */
export const quantasDoFluir = (system) => { const n = nivelDeSamurai(system); return n >= 20 ? Infinity : n >= 12 ? 2 : 1; };
/** Condições de que a Sombra do Relâmpago livra. */
export const CONDICOES_DA_SOMBRA = ["agarrado", "enredado"];
/** Lâmina Cega: no ataque, 1 e 2 naturais valem um 20 natural. Envolve a função que rola os dados. */
export const comLaminaCega = (system, rolar) => (!tem(system, "lamina-cega") ? rolar : async (formula) => {
  const r = await rolar(formula), natural = r.naturais?.[0];
  if (!/^\s*1d20(?!\d)/.test(formula) || r.naturais?.length !== 1 || natural > 2) return r;
  return { ...r, total: r.total + 20 - natural, naturais: [20], dados: [{ total: 20, resultados: [20] }], formula: `${r.formula} (natural ${natural}, vale 20: Lâmina Cega)` };
});

/** Seis ataques numa mensagem só (O Tempo Fica Parado): cada um com o ataque, o dano e o crítico da macro da arma. `conta`: a macro já com os bônus. */
export function macroDeSeisAtaques(conta, nome, arma, { vezes = 6, extraDaArma = "0" } = {}) {
  const golpe = /^&\{template:default\}\s*(\[\[.*\]\])\s*\{\{name=/s.exec(conta)?.[1], extra = /\{\{Extra=\s*(\[\[.*?\]\])\s*\}\}/s.exec(conta)?.[1];
  if (!golpe || !extra) return "";
  // Cada ataque tem seis rolagens (a jogada é a primeira e o dano, a última) e mais a do Extra
  const temExtra = !(/^\[\[\s*@\{xarma_extra\}\s*\]\]$/.test(extra) && /^0?$/.test(String(extraDaArma ?? "").trim())), passo = temExtra ? 7 : 6;
  return `&{template:default} ${`${golpe}${temExtra ? extra : ""} `.repeat(vezes)}{{name=${nome}: ${arma}}} ${Array.from({ length: vezes }, (_, n) =>
    `{{**Ataque ${n + 1}:** $[[${n * passo}]], **Dano ${n + 1}:** $[[${n * passo + 5}]]${temExtra ? `, **Extra ${n + 1}:** $[[${n * passo + 6}]]` : ""}}}`).join(" ")}`;
}

/** Olhar Assustador: linhas do chat. */
export const chatDoOlhar = (system) => `${INTIMIDAR}{{Alvo=${nivelDeSamurai(system) >= 14 ? "quantas criaturas quiser, a até 9m" : "uma criatura a até 9m"}: Vontade contra a sua Intimidação}}{{Se o alvo falhar=abalado por 1 minuto}}{{Se passar=imune a esta habilidade por um dia}}`;

/* -------------------------------------------------------------------------------------------- */
/*  Quadro da aba Ataques                                                                         */
/* -------------------------------------------------------------------------------------------- */

const FAZ = { [ANCESTRAIS]: "SAB nas resistências e perícias contra uma criatura do combate, até o fim dele", [KIAI]: "ataque e dano por uma rodada", [DECISAO]: "SAB no próximo teste de perícia",
  [OLHAR]: "rola Intimidação contra a Vontade do alvo", [SOMBRA]: "move 9m como ação livre e se solta" };
const NOME_CURTO = { [ANCESTRAIS]: "Refletir" };
const DOS_TALENTOS = { "fluir-as-emocoes": "livra de condições, uma vez por dia", "respingos-no-lago": "rola o ataque para refletir um projétil, uma vez por rodada", "golpe-racha-pedra": "ação completa: rola Força e soma o resultado no próximo dano corpo a corpo" };

/** Contexto do template ataques.hbs; null = não é Samurai. `armas`: os cartões das armas (aba-ataques.mjs). */
export function quadroDoSamurai(system, usoDe, armas = []) {
  const energia = daClasse(system, ENERGIA);
  if (!energia) return null;
  const atual = inteiro(energia[1].usos_atual), ancestrais = daClasse(system, ANCESTRAIS);
  const textos = String(ancestrais?.[1].xtal_textos ?? "").split("|").map(baseDaEscolha), quantas = tem(system, "um-com-os-ancestrais") ? 5 : 3;
  const faltam = Array.from({ length: quantas }, (_, n) => n).filter((n) => !textos[n]);
  const tecnicas = [], ativos = [], especiais = [], acertou = [];
  for (const [id, t] of linhas(system)) {
    const d = tecnicaDa(t.xtal_opcao);
    if (!d) continue;
    const custo = usoDe(id)?.custo ?? 1, estado = String(t.xtal_estado ?? ""), usos = t.xtal_reserva ? inteiro(t.usos_atual) : 1;
    if (d.especial) {
      const vale = Boolean(t.xtal_ativa);
      especiais.push({ id, nome: t.nome, resumo: d.faz, custo, vale, andorinha: Boolean(d.vezes), falta: !vale && (usos <= 0 || atual < custo), usado: !vale && usos <= 0,
        armas: armas.map((a) => ({ id: a.id, nome: a.nome, numeros: d.vezes ? `${a.ataque}, dano ${d.vezes} × (${a.dano}${a.extras ? ` + ${a.extras}` : ""})` : `${vale ? "mais " : ""}${d.ataques} ataques` })) });
      continue;
    }
    tecnicas.push({ id, nome: t.nome, custo, ativo: Boolean(t.xtal_ativa || estado), falta: atual < custo, dica: `${d.prepara ? "Prepara para o próximo ataque: " : ""}${d.faz}` });
    if (estado === "?") acertou.push({ id, nome: t.nome, resumo: d.faz });
    else if (t.xtal_ativa) ativos.push({ id, nome: t.nome, resumo: d.acertar ? d.faz.replace("se acertar, ", "").replace(" por 3 rodadas", "") : d.faz, rodadas: inteiro(estado) });
  }
  const habilidades = [];
  // Primeiro as habilidades da classe, depois os talentos
  for (const [id, t] of linhas(system).sort(([, a], [, b]) => Number(!a.xtal_concedido) - Number(!b.xtal_concedido))) {
    const chave = t.xtal_concedido || (t.xtal_opcao || String(t.xtal_semprereq ?? "").trim() ? "" : semParenteses(t.nome)), faz = FAZ[chave] ?? DOS_TALENTOS[chave];
    if (!faz) continue;
    const porDia = Boolean(t.xtal_reserva), usos = inteiro(t.usos_atual);
    habilidades.push({ id, nome: NOME_CURTO[chave] ?? String(t.nome ?? "").replace(/\s*\([^)]*\)$/, ""), resta: porDia ? String(usos) : "", ativo: Boolean(t.xtal_ativa), falta: porDia && usos <= 0 && !t.xtal_ativa, dica: `${faz}${porDia ? `. ${usos === 1 ? "Resta 1 uso" : `Restam ${usos} usos`} hoje` : ""}` });
    if (t.xtal_ativa) ativos.push({ id, devolve: chave === DECISAO, nome: NOME_CURTO[chave] ?? t.nome, rodadas: chave === KIAI ? 1 : 0, resumo: chave === KIAI ? `${sinal(2 + 2 * marcos(nivelDeSamurai(system), [10, 18]))} no ataque e no dano${rdIgnorada(system) ? `, ignora até ${rdIgnorada(system)} de RD` : ""}` : faz });
  }
  const pedra = rachaPedra(system), honra = emKiai(system) ? doTalento(system, "julgamento-de-honra") : null;
  return { energia: String(atual), reserva: energia[0], tecnicas, habilidades, ativos, especiais, acertou,
    preparadas: [...tecnicasPreparadas(system), ...(pedra ? [{ ...pedra, resumo: `${sinal(pedra.dano)} no dano do próximo ataque corpo a corpo` }] : [])],
    contam: ativos.some((a) => a.rodadas), honra: honra ? { id: honra[0] } : null,
    escolher: ancestrais && faltam.length ? { id: ancestrais[0], bonus: bonusAncestral(system), campos: faltam.map((indice) => ({ indice, numero: indice + 1, opcoes: NOMES_DE_ARMAS })) } : null };
}
