/**
 * Artífice: quadro da aba Ataques, talentos, fabricação e os números que o Companheiro Autômato (automato.mjs) usa.
 * Tabela em revisao-classes/artifice.md; respostas do usuário em 31/12/2026:
 * - O +4 do Homúnculo soma com a Chave Sônica (ele é um aliado: fonte Aliado).
 * - Agite Antes de Usar e Eu Testo Minhas Armas trocam por INT os atributos que a arma já usa; onde ela não soma atributo, nada entra.
 * - Afie Antes de Usar: o máximo é INT − 3; se der 0, não há bônus.
 * - Oficina de Campo: +1 fixo no ataque, soma com o bônus de arma mágica.
 * - Frasco Escarlate: uma poção por dia, com uma magia de cura do ciclo que o nível permite; sem PM.
 * Estado em xtal_estado da linha Chave Sônica (JSON): sem = sem o Homúnculo; aco = 3 ou 6 (A Fraqueza do Aço); afi e afa = bônus de Afie e a arma;
 *   ofi = Oficina de Campo (id da arma, "armadura" ou "escudo"); fra = magia do Frasco; cp e ct = preço e tipo da calculadora.
 * Puro (testável em Node), sem depender das outras partes da ficha.
 */
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const marcado = (v) => v === true || v === 1 || v === "1" || v === "on";
export const CHAVE = "artifice:chave-sonica", AUTOMATO = "artifice:companheiro-automato", HOMUNCULO = "artifice:homunculo", IMPROVISO = "artifice:improviso-magico", CONSTRUTOS = "artifice:controlar-construto", FRASCO = "talento:frasco-escarlate";

export const nivelDeArtifice = (system) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "artifice").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
const daClasse = (system, id) => Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === id) ?? null;
export const linhaDoArtifice = (system) => daClasse(system, CHAVE);
export const temTalentoDeArtifice = (system, chave) => nivelDeArtifice(system) > 0 && Object.values(system.rep_talento ?? {}).some((t) => !t.xtal_concedido && !t.xtal_opcao && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
export function estadoDoArtifice(system) { try { return JSON.parse(linhaDoArtifice(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; } }

/* ---------- Bônus ---------- */

export const comHomunculo = (system) => nivelDeArtifice(system) >= 11 && Boolean(daClasse(system, HOMUNCULO)) && !estadoDoArtifice(system).sem;
export const bonusDoAco = (system) => (temTalentoDeArtifice(system, "a-fraqueza-do-aco") ? [0, 3, 6].find((n) => n === inteiro(estadoDoArtifice(system).aco)) ?? 0 : 0);
export const maximoDeAfiar = (int) => Math.max(0, int - 3);
/** Oficina de Campo na armadura ou no escudo: a penalidade cai 1. */
export const oficinaEm = (system, peca) => (temTalentoDeArtifice(system, "oficina-de-campo") && estadoDoArtifice(system).ofi === peca ? 1 : 0);

const DIS = "@{ataque_dis}", CAC = "@{ataque_cac}";
const talentoDaInteligencia = (arma) => (arma?.xarma_tipo === DIS ? "agite-antes-de-usar" : arma?.xarma_tipo === CAC ? "eu-testo-minhas-armas" : "");
/** Caixinhas do cartão da arma: [{ campo, rotulo, dica }]. */
export function caixasDoArtifice(system, arma) {
  const saida = [], talento = talentoDaInteligencia(arma);
  if (talento && temTalentoDeArtifice(system, talento)) saida.push({ campo: "xarma_int", rotulo: "Usar INT", dica: "Inteligência no lugar dos atributos que esta arma já usa no ataque e no dano" });
  if (arma?.xarma_tipo === DIS && temTalentoDeArtifice(system, "cano-raiado")) saida.push({ campo: "xarma_minha", rotulo: "Feita por mim", dica: "Cano Raiado: +1 na margem de ameaça e no multiplicador" });
  return saida.map((c) => ({ ...c, marcada: marcado(arma[c.campo]) }));
}
const mesma = (a, b) => Boolean(a && b) && a.xarma_nome === b.xarma_nome && Number(a.ordem ?? 0) === Number(b.ordem ?? 0);
/** O que muda no ataque com esta arma: { int, margem, mult, partes: [{ nome, ataque, dano }], fontes }. */
export function efeitosDoArtifice(system, arma, { mod } = {}) {
  const s = { int: null, margem: 0, mult: 0, partes: [], fontes: [] };
  if (!nivelDeArtifice(system)) return s;
  const e = estadoDoArtifice(system), caixas = caixasDoArtifice(system, arma).filter((c) => c.marcada).map((c) => c.campo), por = (nome, ataque, dano) => { s.partes.push({ nome, ataque, dano }); s.fontes.push(nome); };
  if (mod && caixas.includes("xarma_int")) { s.int = { ref: "@{int_mod}", valor: mod("int"), nome: "INT" }; s.fontes.push(arma.xarma_tipo === DIS ? "Agite Antes de Usar: INT" : "Eu Testo Minhas Armas: INT"); }
  if (caixas.includes("xarma_minha")) { s.margem = s.mult = 1; s.fontes.push("Cano Raiado: margem e multiplicador +1"); }
  if (inteiro(e.afi) > 0 && temTalentoDeArtifice(system, "afie-antes-de-usar") && mesma(system.rep_arma?.[e.afa], arma)) por("Afie Antes de Usar", 0, inteiro(e.afi));
  if (temTalentoDeArtifice(system, "oficina-de-campo") && mesma(system.rep_arma?.[e.ofi], arma)) por("Oficina de Campo", 1, 0);
  return s;
}

/* ---------- Fabricação ---------- */

export const temExercito = (system) => temTalentoDeArtifice(system, "para-armar-um-exercito");
/** Bônus máximo de armas, armaduras e escudos mágicos; null = não fabrica itens mágicos. */
export const bonusMaximo = (system) => (nivelDeArtifice(system) < 8 ? null : temExercito(system) ? 10 : Math.floor(nivelDeArtifice(system) / 2 - 2));
/** Divisor do preço em matérias-primas: { comum, magico }; null = não fabrica. */
export function divisores(system) {
  const n = nivelDeArtifice(system);
  return n < 2 ? null : { comum: n >= 10 ? 8 : 6, magico: n < 8 ? 0 : temExercito(system) ? 4 : 2 };
}
/** Dias para um item mágico: a fórmula do nível. */
export const diasDoItemMagico = (system) => { const n = nivelDeArtifice(system); return n >= 20 ? "1" : n >= 16 ? "1d4+1" : n >= 12 ? "1d8+1" : n >= 8 ? "2d6+1" : ""; };
/** Calculadora do Inventário; null = o nível não fabrica. */
export function calculadora(system) {
  const linha = linhaDoArtifice(system), d = divisores(system);
  if (!linha || !d) return null;
  const e = estadoDoArtifice(system), magico = e.ct === "m" && d.magico > 0, preco = Math.max(0, Number(String(e.cp ?? "").replace(",", ".")) || 0), n = nivelDeArtifice(system), divisor = magico ? d.magico : d.comum;
  const dias = magico ? diasDoItemMagico(system) : String(Math.max(1, Math.ceil(preco / 300)));
  return { id: linha[0], preco: preco || "", magico, podeMagico: d.magico > 0, material: preco ? (Math.round((preco / divisor) * 100) / 100).toLocaleString("pt-BR") : "", fracao: `1/${divisor}`, dias: preco ? `${dias} ${dias === "1" ? "dia" : "dias"}` : "", rola: magico && /d/.test(dias),
    nota: magico ? (bonusMaximo(system) >= 10 ? "Armas, armaduras e escudos: até +10." : `Armas, armaduras e escudos: até +${bonusMaximo(system)}. Acessórios: até ${n >= 16 ? "qualquer preço" : n >= 12 ? "29.000 TO" : "9.000 TO"}.`) : n >= 20 ? "Artesão Lendário: não precisa do teste de Ofício." : "No fim, faça o teste de Ofício. Se falhar, gaste mais um dia e tente de novo." };
}

/* ---------- Frasco Escarlate ---------- */

export const cicloDoFrasco = (system) => { const n = nivelDeArtifice(system); return temTalentoDeArtifice(system, "frasco-escarlate") ? 2 * marcos(n, [4, 8, 12, 16]) : 0; };

/* ---------- Dia e rodadas ---------- */

/** Descanso longo: Afie e Oficina de Campo acabam. */
export const novoDiaDoArtifice = (system) => { const { afi, afa, ofi, ...resto } = estadoDoArtifice(system); return resto; };

const porDia = (regra) => ({ nome: "Usos por dia", porDia: true, regra }), comInt = (n) => porDia((c) => ({ maximo: `max(0, ${n}+@{int_permanente})`, inicial: Math.max(0, n + (c.mods.int ?? 0)) }));
export const RESERVAS_DO_ARTIFICE = { [IMPROVISO]: comInt(3), [CONSTRUTOS]: comInt(1), [FRASCO]: porDia(() => ({ maximo: "1", inicial: 1 })) };

/* ---------- Quadro da aba Ataques ---------- */

/** Contexto do template ataques.hbs; null = não é Artífice. curas = magias que cabem no Frasco: [{ id, nome, ciclo }]. */
export function quadroDoArtifice(system, { int = 0, curas = [], vestido = false } = {}) {
  const linha = linhaDoArtifice(system), n = nivelDeArtifice(system);
  if (!linha || !n) return null;
  const e = estadoDoArtifice(system), botoes = [], ativos = [], tem = (x) => temTalentoDeArtifice(system, x), uso = (chave) => inteiro((chave.startsWith("talento:") ? Object.values(system.rep_talento).find((t) => !t.xtal_concedido && slug(t.nome) === chave.slice(8)) : daClasse(system, chave)?.[1])?.usos_atual);
  const por = (vale, nome, acao, dica, mais = {}) => { if (vale) botoes.push({ nome, acao, dica, ...mais }); }, gasta = (chave) => ({ resta: String(uso(chave)), falta: uso(chave) <= 0 });
  por(n >= 11 && Boolean(daClasse(system, HOMUNCULO)), "Homúnculo", "homunculo", "Com ele por perto: +4 em Ofício e RD 5. Clique para ligar e desligar", { ativo: comHomunculo(system) });
  por(tem("a-fraqueza-do-aco"), "A Fraqueza do Aço", "aco", "Ataque e dano, seus e do autômato. Cada clique troca: +3 contra armadura média ou pesada, +6 contra construto, desligado", { ativo: bonusDoAco(system) > 0, resta: bonusDoAco(system) ? `+${bonusDoAco(system)}` : "" });
  por(vestido, "Pancada do Autômato", "pancada", "Modo Armadura: ataque e dano com os números dele");
  por(tem("afie-antes-de-usar"), "Afie Antes de Usar", "afie", maximoDeAfiar(int) ? `Ação de movimento: até ${maximoDeAfiar(int)} PM. Cada um dá +1 no dano de uma arma corpo a corpo até o fim da cena` : "O máximo é INT − 3: com a sua Inteligência, não há bônus", { falta: !maximoDeAfiar(int) });
  por(tem("oficina-de-campo"), "Oficina de Campo", "oficina", "Num descanso curto: +1 no ataque de uma arma, ou penalidade 1 menor na armadura ou no escudo, por um dia. Cada aliado também escolhe uma peça e anota na ficha dele");
  por(n >= 17 && Boolean(daClasse(system, IMPROVISO)), "Improviso Mágico", "improviso", "Ação livre: fabrica um item alquímico ou poção na hora, por metade do custo e sem teste. Dura até o fim da cena", gasta(IMPROVISO));
  por(n >= 18 && Boolean(daClasse(system, CONSTRUTOS)), "Controlar Construtos", "construtos", "Dominação Total num construto, sem gastar PM", gasta(CONSTRUTOS));
  if (inteiro(e.afi) > 0) ativos.push({ acao: "fim:afi", nome: "Afie Antes de Usar", resumo: `+${inteiro(e.afi)} de dano em ${system.rep_arma?.[e.afa]?.xarma_nome || "uma arma"}, até o fim da cena` });
  if (e.ofi && tem("oficina-de-campo")) ativos.push({ acao: "fim:ofi", nome: "Oficina de Campo", resumo: ["armadura", "escudo"].includes(e.ofi) ? `penalidade 1 menor: ${e.ofi}` : `+1 no ataque com ${system.rep_arma?.[e.ofi]?.xarma_nome || "uma arma"}` });
  const ciclo = cicloDoFrasco(system), escolhida = curas.find((c) => c.id === e.fra);
  return { id: linha[0], botoes, ativos, infusoes: Math.max(0, n + int),
    frasco: ciclo ? { ciclo, opcoes: curas.map((c) => ({ v: c.id, t: `${c.nome} (${c.ciclo}º)`, sel: c.id === e.fra })), falta: !escolhida || uso(FRASCO) <= 0, resta: String(uso(FRASCO)), semEscolha: !escolhida } : null };
}
