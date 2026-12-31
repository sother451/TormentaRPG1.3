/**
 * Numeromante: Item de Poder, dados das magias, Geometria da Magia, 10ª Esfera e talentos da classe (site, classe Numeromante; dúvidas
 * respondidas pelo usuário em 30/12/2026, tabela em revisao-classes/numeromante.md).
 *
 * - Germinar Magia rola o dano duas vezes; Dividir para Conquistar, 4 (6 com Germinar). Tudo aparece no chat.
 * - "Dado maximizado" é o que caiu no máximo ao rolar; com Maximizar Magia não vale. Aplicar Constante: vale o maior da rodada.
 * - Geometria da Magia divide tudo: dados, bônus, alcance, área, duração e o que a magia ativa soma (campo div).
 * - Equações Taumatológicas só em magias; com Fora da Curva, o dado baixo só sobe à média. Força em Números não dá desconto extra com Juros Compostos.
 * - Ângulo Crescente espera a próxima magia que rolar dados, sem Maximizar. Multiplicar Metamagia não é metamágico (Juros Compostos não reduz).
 * O que está em andamento fica em xtal_estado da linha Item de Poder (JSON, só o que não está vazio):
 *   sem = lança sem o item; ca = Aplicar Constante; des = Dados do Destino; ang = Ângulo Crescente espera a próxima magia; esf = id da 10ª Esfera.
 * Puro (testável em Node).
 */
import { conferirMagiasDadas, linhaDaEsfera as linhaDeEsfera } from "./necromante.mjs";
import { semMarcas } from "./conta.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const ITEM = "numeromante:item-poder", ESFERA = "numeromante:10-esfera", ANGULO = "talento:angulo-crescente";
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
export const temTalentoDeNumeromante = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDeNumeromante;
export const nivelDeNumeromante = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "numeromante")?.xclasse_nivel);
export const linhaDoItemDosNumeros = (system) => daClasse(system, ITEM);
export function estadoDoNumeromante(system) {
  try { return JSON.parse(linhaDoItemDosNumeros(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Dados ---------- */

/** Modificador "eq3" dos dados do Foundry: resultado até 3 vira o máximo (Equações Taumatológicas). O natural continua em result, como no "min". */
export function modificadorEquacoes(comando) {
  const ate = inteiro(/\d+/.exec(comando)?.[0]);
  for (const r of this.results) if (r.active !== false && r.result <= ate) r.count = this.faces;
}
/** Confere os dados de uma magia: [{ faces, resultados, total }] → { maximos, total, media }. total já vem com Dentro da Curva. */
export function conferirDados(dados) {
  const validos = dados.filter((d) => d.faces > 1);
  return { maximos: validos.reduce((s, d) => s + d.resultados.filter((r) => r === d.faces).length, 0), quantos: validos.reduce((s, d) => s + d.resultados.length, 0),
    total: validos.reduce((s, d) => s + d.total, 0), media: validos.reduce((s, d) => s + (d.resultados.length * (d.faces + 1)) / 2, 0) };
}

/* ---------- Geometria da Magia ---------- */

/** Fórmula com os dados e os bônus divididos, para baixo: "6d6 + 4" por 3 → "2d6 + floor((4)/3)". */
export function dividirFormula(formula, n) {
  if (!(n > 1)) return formula;
  const DADO = /(\d+)d(\d+)/g, semDados = formula.replace(DADO, "0");
  const limpa = semMarcas(formula);
  if (!/\d+d\d+/.test(limpa) || /[*/]/.test(limpa) || /-\s*\d+d\d+/.test(limpa)) return `floor((${formula})/${n})`;
  const partes = [...formula.matchAll(DADO)].map(([, q, f]) => [Math.floor(q / n), f]).filter(([q]) => q).map(([q, f]) => `${q}d${f}`);
  return [...partes, `floor((${semDados})/${n})`].join(" + ");
}
const MENOR = { ano: ["mes", 12], mes: ["dia", 30], semana: ["dia", 7], dia: ["hora", 24], hora: ["minuto", 60], minuto: ["rodada", 10] };
const PLURAL = { mes: "meses" }, NOME = { mes: "mês" };
/** Distâncias e durações de um texto, divididas para baixo: "1 minuto" por 3 → "3 rodadas". Dados ("1d4+1 rodadas") ficam como estão. */
export function dividirTexto(texto, n) {
  if (!(n > 1)) return String(texto ?? "");
  return String(texto ?? "").replace(/(?<!d\d+\s*\+\s*)(?<![\dd,])(\d+(?:,\d+)?)\s*(metros?|km|m(?![\wêé])|rodadas?|turnos?|minutos?|horas?|dias?|semanas?|m[êe]s(?:es)?|anos?)/gi, (_, numero, unidade) => {
    let valor = Number(numero.replace(",", ".")), u = slug(unidade);
    if (/^(m|metros?|km)$/.test(u)) return u === "km" && valor % n ? `${Math.floor((valor * 1000) / n)} metros` : `${Math.floor(valor / n)}${u === "m" ? "m" : ` ${u === "km" ? "km" : Math.floor(valor / n) === 1 ? "metro" : "metros"}`}`;
    u = u.startsWith("mes") ? "mes" : u.replace(/s$/, "");
    while (valor % n && MENOR[u]) { const [menor, vezes] = MENOR[u]; valor *= vezes; u = menor; }
    valor = Math.floor(valor / n);
    return `${valor} ${valor === 1 ? NOME[u] ?? u : PLURAL[u] ?? `${u}s`}`;
  });
}
/** O chat da magia dividida: alcance, área e duração novos. */
export const chatDaGeometria = (magia, n) => {
  const mudou = [["alcance", magia.alcance], ["área", magia.alvo], ["duração", magia.duracao]].map(([k, v]) => [k, String(v ?? ""), dividirTexto(v, n)]).filter(([, a, b]) => a !== b).map(([k, , b]) => `${k}: ${b}`);
  return `{{Geometria da Magia=dividida em ${n}${mudou.length ? `. ${mudou.join("; ")}` : ""}}}`;
};
const cortar = (v, n) => Math.trunc(v / n) || 0;
/** O que a magia ativa soma, dividido (bonus-de-magias.mjs). */
export function dividirEfeito(e, n) {
  if (!(n > 1)) return e;
  const arma = (x) => (x ? { ...x, ...Object.fromEntries(["ataque", "dano", "margem"].filter((k) => typeof x[k] === "number").map((k) => [k, cortar(x[k], n)])),
    ...(x.extra ? { extra: String(x.extra).replace(/(\d+)d(\d+)/g, (_, q, f) => (Math.floor(q / n) ? `${Math.floor(q / n)}d${f}` : "")) } : {}) } : x);
  return { ...e, ...(e.mods ? { mods: e.mods.map((m) => ({ ...m, valor: cortar(m.valor, n) })) } : {}),
    ...(e.defesa ? { defesa: e.defesa.map((d) => (typeof d.valor === "number" ? { ...d, valor: cortar(d.valor, n) } : d)).filter((d) => d.valor !== 0) } : {}),
    ...(e.desloca ? { desloca: Object.fromEntries(Object.entries(e.desloca).map(([k, v]) => [k, cortar(v, n)]).filter(([, v]) => v)) } : {}),
    ...(typeof e.cura === "number" ? { cura: cortar(e.cura, n) } : {}), ...(e.pv ? { pv: dividirFormula(String(e.pv), n) } : {}), ...(e.arma ? { arma: arma(e.arma) } : {}), ...(e.natural ? { natural: arma(e.natural) } : {}) };
}

/* ---------- Janela de Lançar ---------- */

const ativasDe = (system) => { try { const l = JSON.parse(system.magias_ativas || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
export const DIVIDIR = "Dividir para Conquistar";
const DE_AREA = /cone|cilindro|esfera|linha|explos|dispers|emana|nuvem|quadrado|cubo|raio/i;
/** Força em Números: Mísseis Mágicos e Sono já saem potencializadas e multiplicadas. */
export const forcaEmNumeros = (system, nome) => tem(system, "forca-em-numeros") && ["misseis-magicos", "sono"].includes(slug(nome));
export const sonoComNiveis = (system, nome) => slug(nome) === "sono" && forcaEmNumeros(system, nome);
export function opcoesDoNumeromante(system, m, int) {
  const opcoes = [];
  if (tem(system, "geometria-da-magia") && int >= 2) opcoes.push({ id: "geometria", nome: "Geometria da Magia: dividir em", divide: true, niveis: Object.fromEntries(Array.from({ length: int - 1 }, (_, i) => [i + 2, `${i + 2}`])) });
  if (ativasDe(system).some((a) => a.base === DIVIDIR) && m.nome !== DIVIDIR) opcoes.push({ id: "dividir", nome: DIVIDIR, repete: 4, marcado: !DE_AREA.test(m.alvo), nota: "em um alvo: o efeito acontece 4 vezes, ou 6 com Germinar Magia" });
  return opcoes;
}
/** Cálculos Rápidos: Germinar Magia custa 2 PM a menos. */
export const custoDeGerminar = (system) => 3 - (tem(system, "calculos-rapidos") ? 2 : 0);
/** Juros Compostos: 1 PM a menos em cada metamágico, por último, até 0. Multiplicar Metamagia e Matemática Teórica são habilidades: não entram. */
export const comJuros = (system, metamagicos) => (!tem(system, "juros-compostos") ? metamagicos
  : metamagicos.map((o) => (o.id === "multiplicar" ? o : o.pmPorNivel ? { ...o, desconto: 1 } : { ...o, pm: Math.max(0, (o.pm ?? 0) - 1) })));
export const cdSemItemDosNumeros = (system, ciclo) => (linhaDoItemDosNumeros(system) && estadoDoNumeromante(system).sem ? 15 + inteiro(ciclo) : 0);
export const VAGA_DA_FORCA = "numeromante:forca";
export const magiasDoNumeromante = (system) => [{ vaga: VAGA_DA_FORCA, ...conferirMagiasDadas(system, tem(system, "forca-em-numeros"), VAGA_DA_FORCA, [["Mísseis Mágicos", 1], ["Sono", 1]]) }];

/** 10ª Esfera: as três do site. "" = a criada com o mestre. */
export const ESFERAS_DOS_NUMEROS = {
  milagre: { nome: "O “Milagre” da Multiplicação", alcance: "Pessoal", alvo: "Você", duracao: "1 rodada", tempo: "Ação livre", resistencia: "", descritor: "Tempo" },
  dividir: { nome: DIVIDIR, alcance: "Pessoal", alvo: "Você", duracao: "1 rodada", tempo: "Ação livre", resistencia: "", descritor: "Tempo" },
  contagem: { nome: "Contagem para o fim do Mundo", alcance: "90 metros", alvo: "Explosão com 30 metros de raio", duracao: "Instantânea", tempo: "3 rodadas", resistencia: "Fortitude reduz à metade", descritor: "Fogo", dano: "40d20+20" }
};
export function linhaDaEsferaDosNumeros(qual, descricao = "") {
  const d = ESFERAS_DOS_NUMEROS[qual], linha = linhaDeEsfera(qual, descricao, { esferas: ESFERAS_DOS_NUMEROS, descritor: d?.descritor ?? "", classe: "numeromante" });
  return d?.dano ? { ...linha, xmagias_dano: d.dano } : linha;
}

/* ---------- Rodadas, dia e usos ---------- */

const semRodada = (e) => ({ ...e, ca: 0, des: 0 });
export const rodadaDoNumeromante = (system) => semRodada(estadoDoNumeromante(system));
export const fimDoCombateNumeromante = (system) => ({ ...semRodada(estadoDoNumeromante(system)), ang: false });
export const constanteDe = (system) => (tem(system, "aplicar-constante") ? inteiro(estadoDoNumeromante(system).ca) : 0);
export const destinoDe = (system) => (tem(system, "dados-do-destino") ? inteiro(estadoDoNumeromante(system).des) : 0);

/**
 * Depois de lançar: { estado, pv, pm, texto }.
 * @param {{dados: Array, maximizada: boolean, ciclo: number, destino: number}} como  dados = os do dano, da cura ou dos níveis, de todas as rolagens
 */
export function depoisDaMagiaDoNumeromante(system, { dados = [], maximizada = false, ciclo = 0, destino = 0 }) {
  const e = estadoDoNumeromante(system), estado = { ...e }, texto = [];
  let pv = 0, pm = 0;
  if (destino && tem(system, "dados-do-destino")) { estado.des = Math.max(inteiro(e.des), destino); texto.push(`Dados do Destino: +${estado.des} nas resistências até o início do seu próximo turno.`); }
  const d = conferirDados(dados), plural = (n) => `${n} ${n === 1 ? "dado" : "dados"} no máximo`;
  if (!d.quantos || maximizada) return { estado, pv, pm, texto };
  if (tem(system, "aplicar-constante") && d.maximos) {
    estado.ca = Math.max(inteiro(e.ca), Math.min(d.maximos, Math.floor(nivelDeNumeromante(system) / 2)));
    if (estado.ca) texto.push(`Aplicar Constante: ${plural(d.maximos)}, CA +${estado.ca} até o seu próximo turno.`);
  }
  if (e.ang && tem(system, "angulo-crescente")) {
    estado.ang = false; pv = 2 * d.maximos;
    texto.push(`Ângulo Crescente: ${d.maximos ? `${plural(d.maximos)}, ${pv} PV temporários por 3 rodadas.` : "nenhum dado no máximo."}`);
  }
  // Magia que rola várias vezes: soma tudo, compara com a média de tudo e devolve 1 PM só
  if (ciclo >= 1 && tem(system, "truque-das-equacoes") && d.total <= d.media) {
    pm = 1; texto.push(`Truque das Equações: os dados somaram ${d.total}, na média (${String(d.media).replace(".", ",")}) ou abaixo.`);
  }
  return { estado, pv, pm, texto };
}

const peloNivel = (c) => { const n = Math.max(1, marcos(c.nivelEm?.("numeromante") ?? 0, [4, 8, 16])); return { maximo: String(n), inicial: n }; };
export const RESERVAS_DO_NUMEROMANTE = { [ANGULO]: { nome: "Usos por dia", porDia: true, regra: peloNivel }, [ESFERA]: { nome: "Usos por dia", porDia: true, regra: () => ({ maximo: "1", inicial: 1 }) } };

/* ---------- Quadro da aba Ataques ---------- */

export function quadroDoNumeromante(system, { pvMax = 0 } = {}) {
  const linha = linhaDoItemDosNumeros(system);
  if (!linha) return null;
  const e = estadoDoNumeromante(system), habilidades = [], ativos = [], ca = constanteDe(system), des = destinoDe(system);
  const doDia = (chave) => { const l = linhas(system).find(([, t]) => (t.xtal_concedido || `talento:${slug(t.nome)}`) === chave), n = inteiro(l?.[1].usos_atual); return { resta: String(n), falta: n <= 0 }; };
  if (tem(system, "angulo-crescente")) habilidades.push({ nome: "Ângulo Crescente", acao: "angulo", dica: "Ação livre: na próxima magia, 2 PV temporários por dado que cair no máximo, por 3 rodadas", ...doDia(ANGULO), ...(e.ang ? { falta: true } : {}) });
  if (daClasse(system, ESFERA)) { const magia = String(system.rep_magias9?.[e.esf]?.xmagias_nome ?? ""); habilidades.push({ nome: magia || "Escolher a 10ª Esfera", acao: "esfera", dica: magia ? "10ª Esfera: lança a sua magia, uma vez por dia e sem preparar" : "Cria a linha da sua magia de 10º ciclo na aba Magias", ...(magia ? doDia(ESFERA) : {}) }); }
  if (e.ang) ativos.push({ nome: "Ângulo Crescente", resumo: "vale na próxima magia que rolar dados" });
  if (ca) ativos.push({ nome: "Aplicar Constante", resumo: `CA +${ca} até o seu próximo turno` });
  if (des) ativos.push({ nome: "Dados do Destino", resumo: `+${des} nas resistências até o seu próximo turno` });
  return { id: linha[0], item: { com: !e.sem, pv: Math.floor(pvMax / 2) }, habilidades, ativos, conta: tem(system, "aplicar-constante") || tem(system, "dados-do-destino") || Boolean(e.ang), emCombate: Boolean(ca || des || e.ang) };
}
