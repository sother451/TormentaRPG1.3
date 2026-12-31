/**
 * Geomante (Naturalista): ambiente, 1001 Formas, Forma Pura, 10ª Esfera e talentos da classe (site, classe Geomante; dúvidas respondidas pelo
 * usuário em 30/12/2026, tabela em revisao-classes/geomante.md). A ficha do Servo Elemental é montada em servo.mjs.
 *
 * - O dano que passa pelo vínculo fica com o jogador. Generosidade Divina é só lembrete: depende da posição no mapa.
 * - Magia de toque pelo ataque do Servo não dobra no crítico. A RD da Forma Pura não soma com a do Durão: vale a maior.
 * - Elemental Gêmeo dá os benefícios do Servo como bônus de magia, com a regra normal de acumular.
 * O que se escolhe e o que está em uso fica em xtal_estado da linha Servo Elemental (JSON, junto de nome, atr e per, de companheiro.mjs):
 *   fora = desfeito; amb = ambiente; forma = 1001 Formas; tam = "+" Grande, "-" Pequeno; rev = descritor reverso (Per Aspera Ad Astra);
 *   sur = Surto da Natureza nesta rodada; el e pr = elemento e rodadas da Forma Pura; dr e ant = rodadas do Domínio dos Elementos e o ambiente de antes;
 *   esf = id da 10ª Esfera; sop = sopro da Forma Monstruosa já usado hoje.
 * Puro (testável em Node). Não importar bonus-de-magias.mjs aqui: ele importa este arquivo.
 */
import { linhaDaEsfera as linhaDeEsfera } from "./necromante.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const CLASSE = "geomante-naturalista", SERVO = `${CLASSE}:servo-elemental`, ESFERA = `${CLASSE}:10-esfera`, CUIDADO = "talento:cuidado-da-natureza", FORMA_PURA = `${CLASSE}:forma-pura`, SURTO = `${CLASSE}:surto-natureza`;
export const GEMEO = "geomante:gemeo", MINUTO = 10;
export const temTalentoDeGeomante = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDeGeomante;
export const nivelDeGeomante = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => /^(geomante|naturalista)/.test(slug(c.xclass_nome)))?.xclasse_nivel);
export const linhaDoServo = (system) => linhas(system).find(([, t]) => t.xtal_concedido === SERVO) ?? null;
export function estadoDoGeomante(system) {
  try { return JSON.parse(linhaDoServo(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/* ---------- Ambiente (tabela do site) ---------- */

/** normal e reverso: descritores do dano. */
export const AMBIENTES = {
  floresta: { nome: "Floresta", normal: "corte", reverso: "sônico", aparencia: "Terra com raízes" },
  montanha: { nome: "Montanha", normal: "frio", reverso: "fogo", aparencia: "Pedras empilhadas" },
  pantano: { nome: "Pântano", normal: "ácido", reverso: "esmagamento", aparencia: "Lama" },
  planicie: { nome: "Planície", normal: "sônico", reverso: "corte", aparencia: "Ar" },
  tundra: { nome: "Tundra", normal: "frio", reverso: "fogo", aparencia: "Gelo" },
  aquatico: { nome: "Aquático", normal: "eletricidade", reverso: "corte", aparencia: "Água" },
  subterraneo: { nome: "Subterrâneo", normal: "esmagamento", reverso: "ácido", aparencia: "Bloco maciço de rocha" }
};
export const ambienteDe = (system) => AMBIENTES[estadoDoGeomante(system).amb] ?? null;
/** O tipo de dano e de resistência de agora; "" = falta escolher o ambiente. */
export function descritorDe(system) {
  const a = ambienteDe(system);
  return a ? (estadoDoGeomante(system).rev && tem(system, "per-aspera-ad-astra") ? a.reverso : a.normal) : "";
}

/* ---------- Tamanho ---------- */

const ESCALA = ["1", "1d4", "1d6", "1d8", "1d10", "1d12", "2d8", "2d10", "2d12", "4d8"];
/**
 * Dado em outro tamanho, pela tabela da Wiki lida como o usuário explicou (30/12/2026): acha a linha do dado e mantém a quantidade
 * (2d6 → Grande 2d8, Enorme 2d10, Descomunal 2d12). Quando a tabela passa a dois dados, entra um a mais: Colossal 1d6 = 2d8, então 2d6 = 3d8.
 */
export function dadoPorTamanho(dado, passos) {
  const [, n = 1, faces] = /^(\d+)d(\d+)$/.exec(dado) ?? [], i = ESCALA.indexOf(`1d${faces}`);
  if (i < 0 || !passos) return dado;
  const [, q, f] = /^(\d+)d(\d+)$/.exec(ESCALA[Math.max(0, Math.min(ESCALA.length - 1, i + passos))]) ?? [];
  return f ? `${Number(q) - 1 + Number(n)}d${f}` : String(n);
}

/* ---------- Servo: tabela e formas ---------- */

export const FORMAS = { atirador: "Atirador", durao: "Durão", lutador: "Lutador" };
/** Tabela de evolução do Servo (site): dado, deslocamento, Força, Destreza, CA e voo no nível. */
export const evolucaoDoServo = (nivel) => ({ dado: ["1d4", "1d6", "1d8", "2d6", "3d6"][marcos(nivel, [5, 9, 13, 17])], terra: [9, 12, 15][marcos(nivel, [9, 17])],
  for: nivel >= 5 ? 4 : 0, des: nivel >= 9 ? 4 : 0, ca: nivel >= 13 ? 8 : 0, voo: nivel >= 17 ? 18 : 0 });
const ativasDe = (system) => { try { const l = JSON.parse(system.magias_ativas || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
export const magiasNoServo = (system) => ativasDe(system).filter((a) => a.servo);
/** Duro como Pedra: magias pessoais ativas no Servo, até 3, só no Durão. */
export const camadasDePedra = (system) => (estadoDoGeomante(system).forma === "durao" && tem(system, "duro-como-pedra") ? Math.min(3, magiasNoServo(system).filter((a) => a.pessoal).length) : 0);
export const partirMontanhas = (system) => (estadoDoGeomante(system).forma === "lutador" && tem(system, "partir-montanhas") ? Math.floor(nivelDeGeomante(system) / 4) : 0);

/* ---------- Forma Pura ---------- */

export const ELEMENTOS = { agua: "Água", ar: "Ar", fogo: "Fogo", terra: "Terra", luz: "Luz", trevas: "Trevas" };
/** Elementos que o jogador pode escolher (usuário, 30/12/2026): os quatro; com Forma Pura Ascendida, também Luz e Trevas. */
export const elementosPossiveis = (system) => (tem(system, "forma-pura-ascendida") ? Object.keys(ELEMENTOS) : ["agua", "ar", "fogo", "terra"]);
export function formaPuraDe(system, { cd = 0 } = {}) {
  const e = estadoDoGeomante(system), nivel = nivelDeGeomante(system);
  if (!ELEMENTOS[e.el] || !(inteiro(e.pr) > 0)) return null;
  const regras = {
    agua: { imune: "fogo", vulneravel: "frio", nado: 27, notas: ["Agarrar Aprimorado: acertou a pancada, agarra como ação livre. Se começar o turno agarrando, pode engolir: o alvo sufoca e sofre o dano da pancada no começo de cada turno; escapa com um teste de manobra",
      `Vórtice (na água): não ataca, mas passa por criaturas do tamanho dele ou menores. Reflexos CD ${cd} ou ficam agarradas e sofrem o dano da pancada a cada turno`] },
    ar: { imune: "sônico", vulneravel: "fogo", voo: 30, notas: ["Controle do Ar (9m): cobertura total contra projéteis; inimigos têm −2 nos ataques", "Muralha de Vento: cria uma, como a magia",
      `Vendaval (3m ao redor): derruba e causa o dano da pancada. Reflexos CD ${cd} reduz à metade e evita a queda`] },
    fogo: { imune: "fogo", vulneravel: "frio", terra: 18, notas: ["Aura de Calor (9m): quem usa armadura de metal tem −2 na CA",
      `Ataques Incendiários: no fim do turno, quem foi atingido testa Destreza CD ${cd} (+1 por golpe a mais) ou fica em chamas, 1d6 por rodada. Quem já estava explode: 6d6 de fogo em 6m, Reflexos CD ${cd} reduz à metade`] },
    terra: { rd: 2 * nivel, terra: 18, notas: ["Tremores (9m): inimigos têm −1 na CA e nos ataques", `Derrubar Aprimorado: acertou a pancada, derruba como ação livre. Quem já estava caído: Fortitude CD ${cd} ou fica atordoado por 1d4 rodadas`] },
    luz: { imune: "energia negativa", terra: 18, voo: 18, notas: ["Restauração (9m): aliados têm Cura Acelerada 10", "Carrasco da Morte: o primeiro ataque da rodada cura em vez de ferir"] },
    trevas: { terra: 18, voo: 18, notas: ["Cura-se com energia negativa e com positiva", "Sentença (9m): inimigos têm −4 nas resistências", "Fome de Vida: o primeiro ataque da rodada causa mais 5d8+15 de dano profano"] }
  };
  return { el: e.el, nome: ELEMENTOS[e.el], rodadas: inteiro(e.pr), ...regras[e.el] };
}

/* ---------- 10ª Esfera ---------- */

export const ESFERAS_DO_GEOMANTE = {
  gemeo: { nome: "Elemental Gêmeo", alcance: "Pessoal", alvo: "Você", duracao: "3 rodadas", tempo: "Ação padrão", resistencia: "" },
  monstruosa: { nome: "Forma Monstruosa", alcance: "Pessoal", alvo: "Você ou o seu Servo", duracao: "3 rodadas", tempo: "Ação padrão", resistencia: "" },
  genesis: { nome: "Genesis", alcance: "180 metros (1 quilômetro)", alvo: "Um local centrado em você", duracao: "Permanente (D)", tempo: "1 semana (8 horas por dia)", resistencia: "" }
};
export const linhaDaEsferaDoGeomante = (qual, descricao = "") => linhaDeEsfera(qual, descricao, { esferas: ESFERAS_DO_GEOMANTE, descritor: "Transmutação", classe: CLASSE });
const ligada = (system, base) => ativasDe(system).find((a) => a.base === base) ?? null;
export const gemeoAtivo = (system) => Boolean(ligada(system, "Elemental Gêmeo")?.mim);
export const monstruosaAtiva = (system) => ligada(system, "Forma Monstruosa");
export const IMUNIDADES_DO_SERVO = ["atordoamento", "dano de habilidade", "doenças", "enjoo", "paralisia", "sono", "venenos"];
const m = (alvo, valor) => ({ alvo, valor });

/** O que o Elemental Gêmeo dá a você: os benefícios do Servo, como bônus de magia. A resistência do Camaleão Natural você já tem. */
export function efeitoDoGemeo(system) {
  const n = nivelDeGeomante(system), v = evolucaoDoServo(n), e = estadoDoGeomante(system), pura = formaPuraDe(system), camadas = camadasDePedra(system), lutador = e.forma === "lutador" ? 2 : 0, durao = e.forma === "durao";
  const rd = Math.max(durao ? 5 + 3 * camadas : 0, pura?.rd ?? 0), terra = Math.max(v.terra, pura?.terra ?? 0) + (e.sur ? 9 : 0), voo = Math.max(v.voo, pura?.voo ?? 0);
  const mais = terra - (parseFloat(String(system.deslocamento_valor ?? "9").replace(",", ".")) || 9);
  return { mods: [m("FOR", v.for), m("DES", v.des), m("CA", v.ca), m("Resistencias", durao ? 2 + 2 * camadas : 0), m("Ataques", lutador), m("Toques", lutador), m("Dano CaC", lutador), m("Dano Dis", lutador), m("Deslocamento", Math.max(0, mais))].filter((x) => x.valor),
    defesa: [...(rd ? [{ grupo: "rd", valor: rd, tipo: "mágica" }] : []), ...[...IMUNIDADES_DO_SERVO, ...(pura?.imune ? [pura.imune] : [])].map((tipo) => ({ grupo: "imune", tipo }))],
    desloca: { ...(voo ? { voo } : {}), ...(pura?.nado ? { nado: pura.nado } : {}) }, nota: "a arma natural do Servo está na aba Ataques",
    ...(e.tam && n >= 5 ? { aviso: `Tamanho ${e.tam === "+" ? "Grande" : "Pequeno"}, como o Servo: mude na aba Personagem.` } : {}) };
}
/** Forma Monstruosa em você ou no Servo. terra: o deslocamento de quem recebe (o Servo passa o dele). */
export function efeitoDaMonstruosa(a, system) {
  const terra = a.terra ?? (parseFloat(String(system.deslocamento_valor ?? "9").replace(",", ".")) || 9);
  return { escolha: { rotulo: "Sopro", opcoes: ["fogo", "frio", "ácido", "eletricidade", "energia negativa"].map((x) => [x, x[0].toUpperCase() + x.slice(1)]) },
    mods: [m("CA", 4), m("FOR", 8), m("DES", 6), m("INT", 2), m("CAR", 2)], desloca: { voo: 2 * terra },
    defesa: ["sono", "paralisia", ...(a.escolha ? [a.escolha] : [])].map((tipo) => ({ grupo: "imune", tipo })), nota: "sopro uma vez por dia, na aba Servo" };
}

/** Arma natural do Servo na sua aba Ataques, enquanto o Elemental Gêmeo durar. */
export function sincronizacaoDoGemeo(system, { novoId, apagar }) {
  const update = {}, quer = gemeoAtivo(system), tidas = Object.entries(system.rep_arma ?? {}).filter(([, a]) => a.xarma_origem === GEMEO), e = estadoDoGeomante(system), n = nivelDeGeomante(system), mais = tem(system, "forcas-da-natureza") ? 1 : 0;
  const passos = n >= 5 ? (e.tam === "+" ? 1 : e.tam === "-" ? -1 : 0) : 0, dado = dadoPorTamanho(evolucaoDoServo(n).dado, passos);
  for (const [id] of tidas.slice(quer ? 1 : 0)) Object.assign(update, apagar("system.rep_arma", id));
  if (quer && tidas.length && tidas[0][1].xarma_dano !== dado) update[`system.rep_arma.${tidas[0][0]}.xarma_dano`] = dado;
  if (quer && !tidas.length) update[`system.rep_arma.${novoId()}`] = { xarma_origem: GEMEO, xarma_nome: "Pancada (Elemental Gêmeo)", xarma_tipo: "@{ataque_cac}", xarma_dano: dado, xarma_habilidade: "@{for_mod}",
    xarma_critico: 20 - mais, xarma_multiplicador: 2 + mais, xarma_municao: "0", ordem: Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0)) + 1 };
  return update;
}
/** Natureza da Magia na pancada do Gêmeo: INT no dano. */
export const somasDoGemeo = (system, arma, mod) => (arma?.xarma_origem === GEMEO && nivelDeGeomante(system) >= 10 && mod ? [["", 0, mod("int"), "Natureza da Magia"]] : []);

/* ---------- Janela de Lançar ---------- */

const daEscola = (escola, descritor) => ` ${slug(escola).replace(/-/g, " ")} `.includes(` ${slug(descritor)} `);
/** { autos, opcoes, gratis }: gratis = metamágicos que já saem de graça e somem da lista. */
export function ajustesDoGeomante(system, magia, { dura = false } = {}) {
  const s = { autos: [], opcoes: [], gratis: [] }, e = estadoDoGeomante(system), a = ambienteDe(system);
  if (!linhaDoServo(system)) return s;
  if (!e.fora && dura && /pessoal/i.test(magia.alcance)) s.opcoes.push({ id: "servo", nome: "No Servo Elemental", nota: "vale para ele, não para você" });
  if (!e.fora && magia.toque) {
    const n = partirMontanhas(system);
    s.opcoes.push({ id: "pelo-servo", nome: "Pelo ataque do Servo", semAtaque: true, cd: n, dano: magia.numeros ? n : 0, nota: `${n ? "Partir Montanhas; " : ""}vai junto do golpe${e.forma === "atirador" && tem(system, "ao-alcance-da-mao") ? " ou do tiro, até 9m" : ""}: sem outro ataque e sem dobrar no crítico` });
  }
  if (a && tem(system, "per-aspera-ad-astra")) {
    if (daEscola(magia.escola, a.normal) && magia.numeros) { s.autos.push({ id: "per-aspera", nome: "Per Aspera Ad Astra", maximizar: true, nota: `${a.normal}: maximizada sem custo` }); s.gratis.push("maximizar-magia"); }
    if (daEscola(magia.escola, a.reverso)) { s.autos.push({ id: "ad-astra", nome: "Per Aspera Ad Astra", nota: `${a.reverso}: acelerada sem custo, ação livre` }); s.gratis.push("acelerar-magia"); }
  }
  return s;
}

/* ---------- Rodadas, dia e usos ---------- */

const sem = (e, ...chaves) => Object.fromEntries(Object.entries(e).filter(([k]) => !chaves.includes(k)));
/** Acaba o Domínio dos Elementos: volta ao ambiente de antes. */
const fimDoDominio = (e) => { const { ant, ...resto } = sem(e, "dr"); return ant ? { ...resto, amb: ant } : resto; };
export function rodadaDoGeomante(system) {
  let e = sem(estadoDoGeomante(system), "sur");
  const terminou = [];
  if (e.pr > 1) e.pr--; else if (e.pr) { e = sem(e, "pr", "el"); terminou.push("Forma Pura"); }
  if (e.dr > 1) e.dr--; else if (e.dr) { e = fimDoDominio(e); terminou.push("Domínio dos Elementos"); }
  return { estado: e, terminou };
}
export function fimDoCombateGeomante(system) {
  const e = estadoDoGeomante(system), base = sem(e, "sur", "pr", "el");
  return { estado: e.dr ? fimDoDominio(base) : base, terminou: [...(e.pr ? ["Forma Pura"] : []), ...(e.dr ? ["Domínio dos Elementos"] : [])] };
}
export const depoisDoDescansoGeomante = (system) => sem(fimDoCombateGeomante(system).estado, "sop");
/** Está contando rodadas? (botões Passar turno e Fim do combate) */
export const contaDoGeomante = (system) => { const e = estadoDoGeomante(system); return Boolean(e.sur || e.pr || e.dr); };
/** Generosidade Arcana: quanto o dano do vínculo diminui, antes de dividir. */
export const generosidade = (pm) => 5 * Math.max(0, inteiro(pm));
export const curaDivina = (system) => (tem(system, "generosidade-divina") ? 3 * marcos(nivelDeGeomante(system), [4, 8, 12, 16]) : 0);

const umPorDia = () => ({ maximo: "1", inicial: 1 });
export const RESERVAS_DO_GEOMANTE = { [CUIDADO]: { nome: "Usos por dia", porDia: true, regra: umPorDia }, [ESFERA]: { nome: "Usos por dia", porDia: true, regra: umPorDia } };
