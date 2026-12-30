/**
 * Cavaleiro: Orgulho do Cavaleiro, flanquear, aliados, Entre a Cruz e a Espada e talentos da classe (site, classe Cavaleiro; regra
 * de Aliados na página Combate; dúvidas respondidas pelo usuário em 30/12/2026).
 *
 * - O quadro da aba Ataques diz se está montado, flanqueando e com 2 aliados adjacentes; tudo se ajusta por aí.
 * - Sem Trégua: o +4 e os d6 valem flanqueando; os d6 têm botão próprio e valem no primeiro acerto da rodada. O aliado soma os dele por conta própria.
 * - Em Formação: só o efeito "Orgulho" vira ação livre.
 * - Integridade soma com Autoconfiança e com o Lorde Guerreiro, mesmo sendo todas da classe.
 * - Proteção do Cavaleiro: a velocidade é um efeito mágico, não uma magia: soma com os outros bônus, menos com a própria magia Velocidade.
 * - Formação Inquebrável: a ficha conta o uso do dia; a soma dos PV fica com os jogadores.
 * A montaria está em companheiro.mjs. O que está em andamento fica em xtal_estado da linha Orgulho do Cavaleiro (JSON, só o que não está vazio):
 *   mon, fla, adj = botões; tre = dados da Sem Trégua ligados; ali = aliados no combate; due = rodadas do Duelo;
 *   int = Integridade; ald = tipos dos aliados (os 5 Veteranos e, com Grupo de Apoio, o Mestre no sexto lugar); ala = quais ajudam agora;
 *   res = quem já usou Resolução hoje; mag = magia do Lorde Governante; u = usos do dia (rep = repetir perícia, mag = magia).
 * Puro (testável em Node).
 */
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
const CLASSE = "cavaleiro-nobre-vassalo";
export const ORGULHO = `${CLASSE}:orgulho-cavaleiro`, CRUZ = `${CLASSE}:entre-cruz-espada`, EFEITOS_DO_ORGULHO = `${CLASSE}:orgulho-do-cavaleiro:`, MINUTO = 10;
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido) ?? null;
const doTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave) ?? null;
export const temTalentoDeCavaleiro = (system, chave) => Boolean(doTalento(system, chave));
const tem = temTalentoDeCavaleiro;
const classeDe = (system) => Object.entries(system.rep_class ?? {}).find(([, c]) => /^cavaleiro(-nobre.*)?$/.test(slug(c.xclass_nome)))?.[1] ?? null;
export const nivelDeCavaleiro = (system) => inteiro(classeDe(system)?.xclasse_nivel);
export const linhaDoOrgulho = (system) => daClasse(system, ORGULHO);
export function estadoDoCavaleiro(system) {
  try { return JSON.parse(linhaDoOrgulho(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Entre a Cruz e a Espada ---------- */

/** "guerreiro", "governante" ou "" (ainda não escolheu). */
export const lordeDe = (system) => { const e = String(daClasse(system, CRUZ)?.[1].xtal_escolhas ?? "").split("|").map(slug); return nivelDeCavaleiro(system) < 8 ? "" : e.includes("lorde-guerreiro") ? "guerreiro" : e.includes("lorde-governante") ? "governante" : ""; };
/** Lorde Guerreiro: "pontos de vida de um Guerreiro de mesmo nível", desde o 1º (20 e 5 por nível): o que falta para isso. */
export function pvDeGuerreiro(system) {
  const c = classeDe(system), porNivel = inteiro(c?.xclasse_pv);
  if (lordeDe(system) !== "guerreiro" || porNivel >= 5) return 0;
  // A primeira classe da ficha tem os PV do 1º nível: o valor por nível três vezes a mais (motor.mjs, scriptClasses)
  const primeira = Object.values(system.rep_class ?? {}).sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0))[0] === c;
  return (5 - porNivel) * (nivelDeCavaleiro(system) + (primeira ? 3 : 0));
}
/** Quantos dos 6 pontos do 20º nível foram para este atributo ("Força"...). */
export const pontosDoLorde = (system, atributo) => (nivelDeCavaleiro(system) >= 20 && lordeDe(system) ? String(daClasse(system, CRUZ)?.[1].xtal_textos ?? "").split("|").slice(0, 6).filter((x) => x.trim() === atributo).length : 0);
/** A Onda do Imperador: o benefício de 12º nível do outro caminho; aqui, as resistências do Lorde Guerreiro. */
export const resistenciaDaOnda = (system) => (tem(system, "a-onda-do-imperador") && lordeDe(system) === "governante" ? Math.floor(nivelDeCavaleiro(system) / 4) : 0);

/* ---------- Bônus ligados ao quadro ---------- */

const bonusDoOrgulho = (system) => 1 + marcos(nivelDeCavaleiro(system), [6, 12, 18]);
export const bonusDoDuelo = (system) => (inteiro(estadoDoCavaleiro(system).due) ? bonusDoOrgulho(system) : 0);
export const bonusDaIntegridade = (system) => (estadoDoCavaleiro(system).int ? bonusDoOrgulho(system) : 0);
export const bonusDoCapitao = (system) => (estadoDoCavaleiro(system).adj ? 3 : 0);
export const aliadosNoCombate = (system) => Math.max(0, inteiro(estadoDoCavaleiro(system).ali));
export const comAliadosAdjacentes = (system) => Boolean(estadoDoCavaleiro(system).adj);
/** Proteção do Cavaleiro: vale, a não ser que a própria magia Velocidade esteja em você. */
export function comVelocidade(system) {
  if (!tem(system, "protecao-do-cavaleiro")) return false;
  let ativas = [];
  try { ativas = JSON.parse(system.magias_ativas || "[]"); } catch { /* texto quebrado: nenhuma */ }
  return !(Array.isArray(ativas) && ativas.some((a) => a.mim && slug(a.base) === "velocidade"));
}

/* ---------- Aliados (site, Combate) ---------- */

/** Tipo: { nome, veterano, mestre }: ataque, ca, corpo e distancia (dado a mais), flanqueia, cura, dano (Destruidor), texto. */
export const ALIADOS = {
  assassino: { nome: "Assassino", veterano: { furtivo: "2d6", texto: "furtivo +2d6 e fornece flanquear" }, mestre: { furtivo: "3d6", texto: "furtivo +3d6 e fornece flanquear" } },
  atirador: { nome: "Atirador", veterano: { distancia: "1d6", texto: "+1d6 no dano à distância" }, mestre: { distancia: "1d10", texto: "+1d10 no dano à distância" } },
  curandeiro: { nome: "Curandeiro", veterano: { cura: 5, texto: "cura acelerada 5, ou remove uma condição por turno" }, mestre: { cura: 10, texto: "cura acelerada 10, ou remove uma condição por turno" } },
  destruidor: { nome: "Destruidor", veterano: { dano: "4d6", texto: "4d6 de energia num alvo a até 9m" }, mestre: { dano: "8d6", texto: "8d6 de energia num alvo a até 9m, ou 6d6 em área de 6m a até 18m" } },
  fortao: { nome: "Fortão", veterano: { corpo: "1d8", texto: "+1d8 no dano corpo a corpo" }, mestre: { corpo: "1d12", texto: "+1d12 no dano corpo a corpo" } },
  guardiao: { nome: "Guardião", veterano: { ca: 3, texto: "+3 na CA" }, mestre: { ca: 5, texto: "+5 na CA, ou RD 10" } },
  soldado: { nome: "Soldado", veterano: { ataque: 3, texto: "+3 no ataque" }, mestre: { ataque: 5, texto: "+5 no ataque, ou um ataque extra por turno" } }
};
export const vagasDeAliados = (system) => (nivelDeCavaleiro(system) < 14 ? 0 : tem(system, "grupo-de-apoio") ? 6 : 5);
/** Aliados que estão ajudando: [{ tipo, nome, mestre, ...efeito }]; bônus do mesmo tipo não se acumulam. */
export function aliadosAtivos(system) {
  const e = estadoDoCavaleiro(system), saida = new Map();
  for (const i of [...(e.ala ?? [])].filter((x) => x < vagasDeAliados(system)).sort((a, b) => b - a)) {
    const tipo = e.ald?.[i], def = ALIADOS[tipo], grau = i === 5 ? "mestre" : "veterano";
    if (def && !saida.has(tipo)) saida.set(tipo, { tipo, nome: def.nome, mestre: i === 5, ...def[grau] });
  }
  return [...saida.values()];
}
const doAliado = (system, campo) => aliadosAtivos(system).find((a) => a[campo])?.[campo] ?? 0;
export const ataqueDoAliado = (system) => doAliado(system, "ataque");
export const caDoAliado = (system) => doAliado(system, "ca");
export const curaDoAliado = (system) => { const a = aliadosAtivos(system).find((x) => x.cura); return a ? { nome: "Aliado Curandeiro", valor: a.cura } : null; };
/** Aliados ao mesmo tempo, pelo Carisma (a regra da mesa). */
export const limiteDeAliados = (carisma) => (carisma >= 20 ? 3 : carisma >= 16 ? 2 : carisma >= 10 ? 1 : 0);

/* ---------- Armas ---------- */

export const dadosDaTregua = (system) => marcos(nivelDeCavaleiro(system), [4, 11, 18]);
/** Alguém te dá o flanco: o botão do quadro ou o aliado Assassino. */
export const flanqueando = (system) => Boolean(estadoDoCavaleiro(system).fla) || aliadosAtivos(system).some((a) => a.furtivo);

/** O que a classe muda num ataque. sobeDado: uma categoria de tamanho acima (Morte Montada). */
export function efeitosDoCavaleiro(system, { distancia = false, semGolpe = false } = {}) {
  const s = { ataque: 0, margem: 0, mult: 0, sobeDado: false, extras: [], partes: [], fontes: [], texto: "" }, e = estadoDoCavaleiro(system);
  if (!nivelDeCavaleiro(system)) return s;
  const aliados = aliadosAtivos(system);
  if (distancia) { for (const a of aliados) if (a.distancia) s.extras.push([`Aliado ${a.nome}`, a.distancia]); return s; }
  const dados = dadosDaTregua(system);
  if (flanqueando(system)) {
    s.ataque = dados ? 4 : 2;
    s.partes.push({ nome: dados ? "Flanqueando (Sem Trégua)" : "Flanqueando", ataque: s.ataque, dano: 0 });
    if (dados && e.tre && !semGolpe) { s.extras.push(["Sem Trégua", `${dados}d6`]); s.texto = `{{Sem Trégua=os ${dados}d6 do Extra valem no primeiro acerto da rodada, seu e de cada aliado que flanqueia com você}}`; }
  }
  for (const a of aliados) if (a.corpo || a.furtivo) s.extras.push([`Aliado ${a.nome}`, a.corpo ?? a.furtivo]);
  if (e.mon && tem(system, "morte-montada")) { s.sobeDado = true; s.fontes.push("Morte Montada: dado uma categoria acima"); }
  if (tem(system, "lamina-da-guarda")) { s.margem = 1; s.mult = 1; s.fontes.push("Lâmina da Guarda: margem e multiplicador +1"); }
  return s;
}

/* ---------- Usos do dia, rodadas ---------- */

export const usosDoLorde = { rep: (car) => Math.max(0, 1 + car), mag: () => 1 };
export const restamAoLorde = (system, qual, car = 0) => Math.max(0, usosDoLorde[qual](car) - inteiro(estadoDoCavaleiro(system).u?.[qual]));
export const gastarDoLorde = (system, qual) => { const e = estadoDoCavaleiro(system); return { ...e, u: { ...e.u, [qual]: inteiro(e.u?.[qual]) + 1 } }; };

/** Início do turno: o Duelo conta. */
export function rodadaDoCavaleiro(system) {
  const e = estadoDoCavaleiro(system), estado = { ...e }, terminou = [];
  if (inteiro(e.due)) { estado.due = inteiro(e.due) - 1; if (!estado.due) terminou.push("Duelo"); }
  return { estado, terminou };
}
export function fimDoCombateCavaleiro(system) {
  const e = estadoDoCavaleiro(system);
  return { estado: { ...e, tre: false, due: 0, int: false, fla: false, adj: false, ali: 0 }, terminou: [...(inteiro(e.due) ? ["Duelo"] : []), ...(e.int ? ["Integridade"] : [])] };
}

const porDia = (regra) => ({ nome: "Usos por dia", porDia: true, regra });
const vezes = (n) => ({ maximo: String(n), inicial: n }), peloCarisma = (c) => ({ maximo: "max(0, @{car_permanente})", inicial: Math.max(0, c.mods?.car ?? 0) });
export const RESERVAS_DO_CAVALEIRO = {
  "talento:vida-longa-ao-rei": porDia(() => vezes(1)), "talento:me-protejam": porDia((c) => vezes(1 + marcos(c.nivelEm?.(CLASSE) ?? c.nivel, [8, 16]))),
  "talento:comandar-o-fluxo": porDia(peloCarisma), "talento:liderar-pelo-exemplo": porDia(peloCarisma),
  "talento:protecao-do-cavaleiro": porDia(() => vezes(1)), "talento:formacao-inquebravel": porDia(() => vezes(1))
};
export const CONDICOES_DO_CAVALEIRO = ["atordoado", "cego", "confuso", "enjoado", "enredado", "ofuscado", "paralisado", "surdo"];
export const quantasDoCavaleiro = (system) => { const n = nivelDeCavaleiro(system); return n >= 20 ? CONDICOES_DO_CAVALEIRO.length : n >= 12 ? 2 : 1; };
/** Sangue Azul: 1d8+1; no 6º, 12º e 18º "aumenta em 2d8+2". */
export const curaDoSangueAzul = (system) => { const n = 1 + 2 * marcos(nivelDeCavaleiro(system), [6, 12, 18]); return `${n}d8 + ${n}`; };
/** Confiança e Glória. */
export const bonusParaAliados = (system) => 1 + marcos(nivelDeCavaleiro(system), [8, 16]);

/* ---------- Quadro da aba Ataques ---------- */

const DICAS = {
  altivez: "Vontade, ou fica fascinada", duelo: "Bônus no ataque e no dano contra um inimigo só, por 1 minuto", integridade: "Bônus na CA e nas resistências enquanto o inimigo escolhido viver", opressao: "Vontade, ou fica abalada",
  orgulho: "Vontade, ou são obrigadas a atacar você", resolucao: "Reação: refaz uma resistência que falhou, com +4", confianca: "Aliados marcados no mapa, a até 6m: ataque e dano", gloria: "Aliados marcados no mapa, a até 6m: CA e resistências",
  "sangue-azul": "Recupera PV", nobreza: "Quem tentar machucar você faz Vontade antes"
};

/** Contexto do template ataques.hbs; null = não é Cavaleiro. */
export function quadroDoCavaleiro(system, { car = 0, carisma = 10 } = {}) {
  const linha = linhaDoOrgulho(system);
  if (!linha) return null;
  const e = estadoDoCavaleiro(system), n = nivelDeCavaleiro(system), usos = inteiro(linha[1].usos_atual), dados = dadosDaTregua(system), lorde = lordeDe(system), flanco = flanqueando(system), notas = [];
  if (flanco) notas.push(`corpo a corpo +${dados ? 4 : 2}${n >= 10 ? ", até contra imunes" : ""}${dados && e.tre ? `; ${dados}d6 no primeiro acerto da rodada, e o aliado soma os dele` : ""}`);
  if (e.mon) notas.push(n >= 12 ? "você e a montaria agem, cada um com suas ações" : "você e a montaria dividem as ações");
  if (e.mon && tem(system, "assalto-da-cavalaria")) notas.push("ninguém derruba você da montaria");
  if (e.adj) {
    if (n >= 10) notas.push("efeito Orgulho como ação livre");
    if (tem(system, "costas-a-costas")) notas.push("ninguém do grupo é flanqueado nem fica desprevenido");
    if (tem(system, "capitao-do-reinado")) notas.push("manobras +6");
  }
  const botoes = [["mon", "Montado", "Está em cima da montaria"], ["fla", "Flanqueando", n >= 2 ? "Lado a Lado: basta o aliado estar adjacente ao mesmo inimigo" : "Um aliado está do lado oposto do inimigo"], ...(dados ? [["tre", `Sem Trégua +${dados}d6`, "Soma os dados no dano corpo a corpo e liga Flanqueando junto. Valem no primeiro acerto da rodada: desligue quando já usou"]] : []), ["adj", "2 aliados adjacentes", "Pelo menos dois aliados do seu lado"]]
    .map(([k, nome, dica]) => ({ nome, dica, acao: `botao:${k}`, ativo: Boolean(e[k]) }));
  const orgulhos = linhas(system).filter(([, t]) => String(t.xtal_opcao ?? "").startsWith(EFEITOS_DO_ORGULHO)).map(([, t]) => { const chave = t.xtal_opcao.slice(EFEITOS_DO_ORGULHO.length);
    return { nome: t.nome, acao: `orgulho:${chave}`, dica: DICAS[chave] ?? "", falta: usos <= 0, ativo: (chave === "duelo" && Boolean(inteiro(e.due))) || (chave === "integridade" && Boolean(e.int)) }; });
  const habilidades = [], por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); };
  const uso = (x) => (x?.[1].xtal_reserva ? { resta: String(inteiro(x[1].usos_atual)), falta: inteiro(x[1].usos_atual) <= 0 } : {}), hoje = (qual) => { const r = restamAoLorde(system, qual, car); return { resta: String(r), falta: !r }; };
  const talento = (chave, nome, acao, dica) => { const t = doTalento(system, chave); por(t, nome, acao, dica, uso(t)); };
  por(lorde === "governante", "Repetir perícia", "repetir", "Repete o último teste de perícia e fica com o melhor", hoje("rep"));
  por(lorde === "governante" && n >= 16, e.mag ? `Magia: ${e.mag}` : "Escolher magia divina", "magia-lorde", "Uma magia divina de até 5º ciclo, uma vez por dia, sem gastar PM", hoje("mag"));
  por(lorde === "governante" && n >= 16 && e.mag, "Trocar magia", "trocar-magia", "Escolheu errado? Escolha de novo");
  talento("vida-longa-ao-rei", "Vida Longa ao Rei", "vida", `Reação, com um aliado adjacente: livra-se de ${n >= 20 ? "todas as condições" : n >= 12 ? "até duas condições" : "uma condição"} da lista`);
  talento("me-protejam", "Me Protejam!", "protejam", "Reação: o dano que derrubaria você vai para um aliado adjacente");
  talento("comandar-o-fluxo", "Comandar o Fluxo", "fluxo", "Reação: um aliado repete o ataque ou a perícia que errou");
  talento("liderar-pelo-exemplo", "Liderar pelo Exemplo", "liderar", "Reação: rola a perícia no lugar do aliado que falhou");
  talento("protecao-do-cavaleiro", "Sacrifício da montaria", "sacrificio", "Reação da montaria: perde metade dos PV máximos e cura você na mesma quantia");
  talento("formacao-inquebravel", "Formação Inquebrável", "formacao", "Você e os aliados somam os PV; a conta fica com vocês");
  const destruidor = aliadosAtivos(system).find((a) => a.dano);
  por(destruidor, "Aliado Destruidor", "destruidor", destruidor?.texto ?? "");
  const ativos = [], bonus = bonusDoOrgulho(system);
  if (inteiro(e.due)) ativos.push({ nome: "Duelo", resumo: `+${bonus} no ataque e no dano, só contra o inimigo escolhido`, rodadas: inteiro(e.due), acao: "fim-duelo", rotulo: "Encerrar" });
  if (e.int) ativos.push({ nome: "Integridade", resumo: `+${bonus} na CA e nas resistências`, acao: "fim-integridade", rotulo: "Encerrar" });
  const vagas = vagasDeAliados(system), escolhidos = e.ald ?? [];
  const aliados = Array.from({ length: vagas }, (_, i) => { const atual = escolhidos[i] ?? "", mestre = i === 5; return { chave: `ald:${i}`, rotulo: mestre ? "Mestre" : `Veterano ${i + 1}`, acao: `aliado:${i}`, escolhido: Boolean(atual), ativo: Boolean(atual) && (e.ala ?? []).includes(i),
    texto: atual ? ALIADOS[atual]?.[mestre ? "mestre" : "veterano"].texto ?? "" : "", opcoes: Object.entries(ALIADOS).filter(([k]) => mestre || k === atual || !escolhidos.slice(0, 5).includes(k)).map(([v, x]) => ({ v, t: x.nome, sel: v === atual })) }; });
  return { id: linha[0], botoes, iniciativa: n >= 3 ? { valor: aliadosNoCombate(system), bonus: Math.max(0, Math.min(aliadosNoCombate(system), car)) } : null, notas: notas.join("; "), usos, orgulhos, habilidades, ativos, aliados, ajudando: aliados.filter((a) => a.ativo).length,
    limite: limiteDeAliados(carisma), conta: Boolean(inteiro(e.due) || curaDoAliado(system)), emCombate: Boolean(e.int) };
}
