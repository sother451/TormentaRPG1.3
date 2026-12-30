/**
 * Ranger: Lista de Presas, terreno, escolas, técnicas e talentos da classe (site, classe Ranger; regras confirmadas pelo usuário em 30/12/2026).
 *
 * - A lista tem sempre 10 presas. Riscar uma abre a vaga para outra criatura, e a riscada continua dando os bônus maiores, também nos outros dias.
 * - O quadro da aba Ataques diz contra quem é (fora da lista, presa, presa riscada) e se está no terreno; tudo se ajusta por aí.
 * - Escola do Grifo: os três metamágicos não custam PM, 2 vezes por dia; quantos na mesma magia, o jogador decide.
 * - Forma de Sangue: 10 rodadas, todos contam como riscados, Anti-Criatura V; no fim, inconsciente por uma rodada.
 * - Caçada Incansável: efeito sempre ativo, não é magia; Caminhar no Vento liga e desliga quando quiser. O +10 toma o lugar do bônus do terreno.
 * - Mordida do Mangusto: uma vez por combate, no primeiro ataque que acertar uma presa.
 * O que está em andamento fica em xtal_estado da linha Lista de Presas (JSON, só o que não está vazio):
 *   al = alvo ("p" presa, "r" riscada); ter = no terreno; ris = nomes riscados; gat = rodadas da Escola do Gato (3 = estudando); 
 *   man "s" = Mordida do Mangusto ativa, "f" = já usada; san = rodadas da Forma de Sangue; inc = inconsciente até o
 *   próximo turno; ven = Caminhar no Vento; tro = tipo do Troféu; trv = enfrentando esse tipo; u = usos do dia de escolas e técnicas.
 * Puro (testável em Node).
 */
import { armaduraEmUso } from "./armadura.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
const doTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave) ?? null;
export const temTalentoDeRanger = (system, chave) => Boolean(doTalento(system, chave));
const tem = temTalentoDeRanger;
const escolheu = (system, concedido, opcao) => String(daClasse(system, concedido)?.[1].xtal_escolhas ?? "").split("|").map(slug).includes(opcao);

export const PRESAS = "ranger:lista-presa", ESCOLA = "ranger:escola-ranger", TECNICA = "ranger:tecnica-ranger", RISCAR = "ranger:riscar-a-presa", BENCAO = "ranger:bencao-caca", TROFEU = "ranger:trofeu-cacador";
export const QUANTAS_PRESAS = 10, MINUTO = 10;
export const nivelDeRanger = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "ranger")?.xclasse_nivel);
export const linhaDasPresas = (system) => daClasse(system, PRESAS);
export function estadoDoRanger(system) {
  try { return JSON.parse(linhaDasPresas(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Alvo e terreno ---------- */

/** "" = fora da lista, "p" = presa, "r" = presa riscada. Na Forma de Sangue todos contam como riscados. */
export const alvoDoRanger = (system) => { const e = estadoDoRanger(system); return inteiro(e.san) ? "r" : e.al ?? ""; };
/** Caçada Incansável: todos os terrenos são seu domínio. */
export const noTerreno = (system) => nivelDeRanger(system) >= 4 && (tem(system, "cacada-incansavel") || Boolean(estadoDoRanger(system).ter));
/** Sentidos Aguçados contra o alvo marcado. */
export function sentidosAgucados(system, alvo = alvoDoRanger(system)) {
  return alvo ? 1 + marcos(nivelDeRanger(system), [6, 12, 20]) + (alvo === "r" ? 2 : 0) : 0;
}
/** Caminho do Caçador: CA e resistências no terreno; com a Caçada Incansável, os +10 são do talento. */
export const caminhoDoCacador = (system) => (noTerreno(system) && !tem(system, "cacada-incansavel") ? 2 + 2 * marcos(nivelDeRanger(system), [10, 16]) : 0);
const focaNasPresas = (system) => escolheu(system, BENCAO, "focar-nas-presas");
const temRegras = (system) => tem(system, "regras-de-combate");
/** Penalidade que as presas à vista sofrem em todos os testes (número positivo). */
export function penalidadeDasPresas(system, alvo = alvoDoRanger(system)) {
  return !alvo || !focaNasPresas(system) ? 0 : (alvo === "r" ? 2 : 1) * (temRegras(system) ? 4 : 1);
}

/** Presas da lista: { ativas: [{ indice, nome }], riscadas: [nome], vagas }. */
export function presasDo(system) {
  const nomes = String(linhaDasPresas(system)?.[1].xtal_textos ?? "").split("|").slice(0, QUANTAS_PRESAS).map((x) => x.trim());
  const ativas = nomes.map((nome, indice) => ({ indice, nome })).filter((p) => p.nome), riscadas = Array.isArray(estadoDoRanger(system).ris) ? estadoDoRanger(system).ris : [];
  return { ativas, riscadas, vagas: QUANTAS_PRESAS - ativas.length };
}

/** Cura acelerada da Provisão: { nome, valor } ou null. */
export function curaDaProvisao(system) {
  const n = nivelDeRanger(system);
  return tem(system, "provisao") && noTerreno(system) && n >= 4 ? { nome: "Provisão", valor: 3 * marcos(n, [4, 8, 12, 16, 20]) } : null;
}
export const custoMenorNoTerreno = (system) => tem(system, "revisar-recursos") && noTerreno(system);

/* ---------- Armas ---------- */

/** O que a classe muda num ataque. magica: a arma mágica (extras), para não contar duas vezes o Anti-Criatura. usa: o que falta perguntar. */
export function efeitosDoRanger(system, { semGolpe = false, magica = null } = {}) {
  const s = { ataque: 0, margem: 0, mult: 0, extras: [], partes: [], fontes: [], texto: "", usa: {} }, alvo = alvoDoRanger(system), e = estadoDoRanger(system);
  if (!nivelDeRanger(system)) return s;
  if (alvo && focaNasPresas(system)) {
    // Regras de Combate: "o bônus em margem [...] dobram"
    const n = (alvo === "r" ? 2 : 1) * (temRegras(system) ? 2 : 1);
    s.margem += n; s.fontes.push(`Benção da Caça: margem +${n}`);
  }
  if (alvo && tem(system, "temido")) {
    // Confirmado pelo usuário: em Regras de Combate, o Temido também dobra
    const n = temRegras(system) && focaNasPresas(system) ? 2 : 1;
    s.margem += n;
    if (alvo === "r") s.mult += n;
    s.fontes.push(`Temido: margem${alvo === "r" ? " e multiplicador" : ""} +${n}`);
  }
  if (inteiro(e.san)) {
    const ja = magica?.extras?.find(([nome]) => nome === "Anti-Criatura")?.[1] ?? "", falta = ja === "4d6" ? 0 : ja ? 2 : 4;
    if (falta) { s.ataque += falta; s.partes.push({ nome: "Forma de Sangue: Anti-Criatura V", ataque: falta, dano: 0 }); s.extras.push(["Anti-Criatura", `${falta}d6`]); }
  }
  if (alvo && tem(system, "tocado-pela-caca") && focaNasPresas(system)) s.texto += "{{Tocado pela Caça=ignora cobertura e camuflagem, menos as totais}}";
  if (alvo === "r" && temRegras(system) && focaNasPresas(system)) s.texto += "{{Regras de Combate=ignora a imunidade a críticos}}";
  if (semGolpe) return s;
  if (inteiro(e.gat)) { s.usa.gato = true; s.fontes.push("Escola do Gato: crítico se acertar o alvo estudado"); }
  if (alvo && !e.man && tem(system, "mordida-do-mangusto")) { s.usa.mangusto = true; s.extras.push(["Mordida do Mangusto", "1d8"]); s.texto += "{{Mordida do Mangusto=mais 1d8 no início de cada turno da criatura. Para parar: ação completa e Fortitude CD [[10 + @{meio_nivel} + @{sab_mod}]]}}"; }
  return s;
}
/** Estado depois de atacar: as perguntas que faltam. */
export const depoisDoAtaqueRanger = (system, usa) => ({ ...estadoDoRanger(system), ...(usa.mangusto ? { man: "s" } : {}) });

/* ---------- Usos do dia, rodadas ---------- */

/** Escolas e técnicas moram em duas linhas só: a conta do dia fica no estado. */
export const USOS_DO_DIA = { lobo: () => 2, gato: () => 2, grifo: () => 2, armadilha: (sab) => Math.max(0, 1 + sab), ervas: () => 1 };
export const restamHoje = (system, qual, sab = 0) => Math.max(0, USOS_DO_DIA[qual](sab) - inteiro(estadoDoRanger(system).u?.[qual]));
export const gastarHoje = (system, qual) => { const e = estadoDoRanger(system); return { ...e, u: { ...e.u, [qual]: inteiro(e.u?.[qual]) + 1 } }; };

/** Por que a escola não vale agora ("" = vale): cada uma pede um tipo de armadura. */
export function impedeEscola(system, escola) {
  const tipo = armaduraEmUso(system)?.tipo ?? "";
  if (!escolheu(system, ESCOLA, `escola-do-${escola}`)) return "não é a sua escola.";
  if (escola === "lobo" && tipo === "pesada") return "pede armadura média ou leve.";
  if (escola === "gato" && ["media", "pesada"].includes(tipo)) return "pede armadura leve.";
  return escola === "grifo" && tipo !== "media" ? "pede armadura média." : "";
}
const METAMAGICOS_DO_GRIFO = { "aumentar-magia": "Aumentar Magia", "ampliar-magia": "Ampliar Magia", "estender-magia": "Estender Magia" };
/** Metamágicos da Escola do Grifo para a janela de Lançar ([] = não vale agora). */
export const metamagicosDoGrifo = (system) => (impedeEscola(system, "grifo") ? []
  : Object.entries(METAMAGICOS_DO_GRIFO).map(([chave, nome]) => ({ chave, id: `grifo-${chave}`, nome: `${nome} (Escola do Grifo)`, restam: restamHoje(system, "grifo") })));

/** Início do turno: { estado, terminou, mordida (rola 1d8), desmaia, acorda }. */
export function rodadaDoRanger(system) {
  const e = estadoDoRanger(system), estado = { ...e }, terminou = [];
  if (inteiro(e.gat)) { estado.gat = inteiro(e.gat) - 1; if (!estado.gat) terminou.push("Escola do Gato"); }
  if (inteiro(e.san)) { estado.san = inteiro(e.san) - 1; if (!estado.san) { estado.inc = true; terminou.push("Forma de Sangue"); } }
  else estado.inc = false;
  return { estado, terminou, mordida: e.man === "s", desmaia: Boolean(estado.inc), acorda: Boolean(e.inc && !estado.inc) };
}
export function fimDoCombateRanger(system) {
  const e = estadoDoRanger(system);
  return { estado: { ...e, man: "", gat: 0, al: "", trv: false }, terminou: [...(e.man === "s" ? ["Mordida do Mangusto"] : []), ...(inteiro(e.gat) ? ["Escola do Gato"] : [])] };
}

const UM = { nome: "Usos por dia", porDia: true, regra: () => ({ maximo: "1", inicial: 1 }) };
export const RESERVAS_DO_RANGER = { [RISCAR]: UM, "talento:resistencia-natural": UM, "talento:forma-de-sangue": UM };
export const CONDICOES_DO_RANGER = ["abalado", "apavorado", "cego", "confuso", "enredado", "fatigado", "ofuscado", "pasmo", "surdo"];
export const quantasDoRanger = (system) => { const n = nivelDeRanger(system); return n >= 20 ? CONDICOES_DO_RANGER.length : n >= 12 ? 2 : 1; };

/** Tipos do Troféu do Caçador. */
export const TIPOS_DE_CRIATURA = ["animal", "construto", "espírito", "humanoide", "monstro", "morto-vivo"];
export const IMUNIDADES_DA_FORMA = ["atordoamento", "dano de habilidade", "dano não-letal", "doenças", "encantamento", "fadiga", "paralisia", "necromancia", "sono", "venenos"];

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Ranger. */
export function quadroDoRanger(system, { sab = 0 } = {}) {
  const linha = linhaDasPresas(system);
  if (!linha) return null;
  const e = estadoDoRanger(system), alvo = alvoDoRanger(system), sangue = inteiro(e.san), nivel = nivelDeRanger(system), textos = String(linha[1].xtal_textos ?? "").split("|");
  const { ativas, riscadas } = presasDo(system), bonus = sentidosAgucados(system), penal = penalidadeDasPresas(system), armas = efeitosDoRanger(system, { semGolpe: true });
  const efeitos = [];
  if (bonus) efeitos.push(`+${bonus} no ataque, no dano, em Percepção, Intuição e Sobrevivência`);
  if (armas.margem) efeitos.push(`margem de ameaça +${armas.margem}${armas.mult ? `, multiplicador +${armas.mult}` : ""}`);
  if (penal) efeitos.push(`ela sofre −${penal} em todos os testes`);
  const habilidades = [], por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); };
  const uso = (x) => (x?.[1].xtal_reserva ? { resta: String(inteiro(x[1].usos_atual)), falta: inteiro(x[1].usos_atual) <= 0 } : {});
  const hoje = (qual, impede = "") => { const n = restamHoje(system, qual, sab); return { resta: String(n), falta: n <= 0 || Boolean(impede) }; };
  const escola = (qual, nome, dica) => { if (!escolheu(system, ESCOLA, `escola-do-${qual}`)) return; const impede = impedeEscola(system, qual); por(true, nome, qual, impede ? `${nome}: ${impede}` : dica, hoje(qual, impede)); };
  escola("lobo", "Escola do Lobo", "Ação livre, como parte de um ataque: lança uma magia sem ataque de oportunidade");
  escola("gato", "Escola do Gato", "Rodada inteira estudando um alvo: nas duas rodadas seguintes, o ataque que acertar é crítico");
  const tecnica = (qual) => escolheu(system, TECNICA, qual);
  por(tecnica("armadilhas"), "Armadilha", "armadilha", "Dez minutos: Reflexos, ou 6d6 + ½ nível + SAB de dano, ou imobilizada", hoje("armadilha"));
  por(tecnica("uso-de-ervas"), "Uso de Ervas", "ervas", "Ação padrão: cura dano de habilidade, venenos e doenças em você ou num aliado adjacente", hoje("ervas"));
  const riscar = daClasse(system, RISCAR), natural = doTalento(system, "resistencia-natural"), forma = doTalento(system, "forma-de-sangue");
  por(riscar, "Trocar presa", "trocar", "Riscar as Presas, ação de movimento: tira uma presa da lista e escreve outra", uso(riscar));
  por(tem(system, "lista-de-vitimas"), "Matei a presa", "vitima", "Lista de Vítimas: cura o dobro do nível da criatura");
  por(natural, "Resistência Natural", "natural", `Reação, contra uma presa: livra-se de ${quantasDoRanger(system) > 2 ? "todas as condições" : quantasDoRanger(system) === 2 ? "até duas condições" : "uma condição"} da lista`, uso(natural));
  por(tem(system, "grupo-de-caca"), "Grupo de Caça", "grupo", "Os aliados marcados no mapa, a até 18m, recebem Sentidos Aguçados de 1º nível contra a sua lista");
  por(forma, "Forma de Sangue", "sangue", "Ação de movimento, 1 minuto: FOR, DES e CON +8, deslocamento +6m, RE 20, imunidades e Anti-Criatura V. No fim, inconsciente por uma rodada", { ...uso(forma), ativo: Boolean(sangue) });
  por(tem(system, "cacada-incansavel"), "Caminhar no Vento", "vento", "Vira vapor; a céu aberto, desloca-se 180m. Liga e desliga quando quiser. A Visão da Verdade está sempre ativa", { ativo: Boolean(e.ven) });
  const trofeu = daClasse(system, TROFEU);
  por(trofeu, e.tro ? `Troféu: ${e.tro}` : "Fazer troféu", "trofeu", e.tro ? "Marque enquanto enfrenta esse tipo de criatura" : "Um dia de trabalho: escolha o tipo de criatura", { ativo: Boolean(e.trv) });
  por(trofeu && e.tro, "Trocar troféu", "outro-trofeu", "Um dia de trabalho: descarta o anterior");
  const ativos = [], poe = (vale, nome, resumo, mais = {}) => { if (vale) ativos.push({ nome, resumo, ...mais }); };
  poe(sangue, "Forma de Sangue", "todos contam como presa riscada; vantagem nas resistências", { rodadas: sangue, acao: "fim-sangue", outro: { acao: "abatida", nome: "Matei uma criatura" } });
  poe(inteiro(e.gat), "Escola do Gato", inteiro(e.gat) > 2 ? "estudando o alvo; vale a partir do próximo turno" : "o ataque que acertar o alvo estudado é crítico; depois disso, encerre", { rodadas: inteiro(e.gat) > 2 ? 0 : inteiro(e.gat), acao: "fim-gato" });
  poe(e.man === "s", "Mordida do Mangusto", "1d8 de dano no início de cada turno, até o alvo gastar uma ação completa e passar em Fortitude", { acao: "parou", rotulo: "Ele parou", outro: { acao: "nao-mordeu", nome: "Vale no próximo acerto" } });
  poe(e.ven, "Caminhar no Vento", "em forma de vapor", { acao: "vento" });
  poe(e.trv, `Troféu: ${e.tro}`, `RD e RE ${alvo === "r" ? 10 : 5} contra ela; ignora a imunidade a medo${alvo === "r" ? ", +10 em Intimidação" : ""}`, { acao: "trofeu" });
  return { id: linha[0], alvos: [["", "Fora da lista"], ["p", "Presa"], ["r", "Presa riscada"]].map(([k, nome]) => ({ nome, acao: `alvo:${k}`, ativo: alvo === k })), travado: Boolean(sangue), resumo: efeitos.join("; "),
    terreno: nivel >= 4 ? { ativo: noTerreno(system), fixo: tem(system, "cacada-incansavel"), dica: `CA e resistências +${tem(system, "cacada-incansavel") ? 10 : 2 + 2 * marcos(nivel, [10, 16])}${tem(system, "provisao") ? "; cura acelerada da Provisão" : ""}${tem(system, "revisar-recursos") ? "; magias custam 1 PM a menos" : ""}` } : null,
    campos: Array.from({ length: QUANTAS_PRESAS }, (_, indice) => ({ indice, valor: (textos[indice] ?? "").trim() })), quantas: ativas.length, riscadas: riscadas.map((nome, n) => ({ nome, n })), quantasRiscadas: riscadas.length,
    habilidades, ativos, conta: Boolean(sangue || e.inc || inteiro(e.gat) || e.man === "s" || curaDaProvisao(system)), emCombate: Boolean(e.man) };
}
