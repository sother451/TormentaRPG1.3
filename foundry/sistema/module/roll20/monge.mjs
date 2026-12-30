/**
 * Monge: ataque desarmado, Chi, Ensinamentos do Monastério e talentos da classe (site, classe Monge; regras confirmadas pelo
 * usuário em 29/12/2026).
 *
 * - Ataque desarmado: linha de Ataques com xarma_origem "desarmado", com o dado do nível. Entra para quem tem o talento, a classe ou o cinto.
 * - Ensinamentos: linhas automáticas (o Monge conhece todos os do nível dele), com xtal_opcao e xtal_concedido iguais.
 *   xtal_estado: "1/<paga>/<curou>/<sol>/<rodada>" (sol = gastou o desconto do Chute do Sol Nascente) = vale no próximo ataque desarmado que causar dano; "?/..." = já atacou com ele, e vale até usar o efeito ou acabar a rodada;
 *   xtal_ativa = efeito ligado (até o fim do combate, ou o desconto do Chute do Sol Nascente).
 * - A linha da habilidade Ensinamentos guarda o Chi (usos_atual) e o combate em xtal_estado: "<Chi gasto>|<combate>|<ensinamento>,<ensinamento>".
 * Puro (testável em Node).
 */
import { umaCategoriaAcima } from "./barbaro.mjs";
import { linhaDeItem } from "./do-item.mjs";
import { armaConhecida } from "./guerreiro.mjs";
import { itemAtivo } from "./itens-magicos.mjs";
import { manobraNaForma } from "./druida.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const linhas = (system) => Object.entries(system.rep_talento ?? {}).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0));
const semParenteses = (nome) => slug(String(nome ?? "").replace(/\([^)]*\)/g, " "));
const vale = (t) => !t.xtal_opcao && !String(t.xtal_semprereq ?? "").trim();
const doTalento = (system, chave) => linhas(system).find(([, t]) => vale(t) && semParenteses(t.nome) === chave) ?? null;
export const temTalento = (system, chave) => Boolean(doTalento(system, chave));
const daClasse = (system, concedido) => linhas(system).find(([, t]) => t.xtal_concedido === concedido && !t.xtal_opcao) ?? null;

export const CHI = "monge:ensinamento-monasterio", FOCO = "monge:foco-espiritual", SENTIR = "monge:sentir-chi", INTEGRIDADE = "monge:integridade-corporal",
  MEDITACAO = "monge:meditacao-guiada", FORCA_INTERIOR = "monge:forca-interior", LISTA = "monge:ensinamentos-do-monasterio:";
const MINUTO = 10;

export const nivelDeMonge = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "monge")?.xclasse_nivel);
export const temCinto = (system) => Boolean(itemAtivo(system, "cinto-do-monge"));
/** O personagem está com a ação Defender? (a linha que ela põe em Modificadores) */
export const defendendo = (system) => Object.values(system.rep_mods ?? {}).some((m) => String(m.xmod_origem ?? "").startsWith("cond:defendendo#"));

/* -------------------------------------------------------------------------------------------- */
/*  Ataque desarmado e armas naturais                                                             */
/* -------------------------------------------------------------------------------------------- */

const ORDEM = ["1", "1d4", "1d6", "1d8", "1d10", "1d12", "2d8", "2d10", "2d12", "4d8"];
/** Dado do ataque desarmado; "" = sem o talento, a classe nem o cinto (dano 1). Cinto do monge: cinco níveis acima, ou 5º para os outros. */
export function dadoDesarmado(system) {
  const nivel = nivelDeMonge(system) + (temCinto(system) ? 5 : 0);
  if (nivel >= 5) return nivel >= 20 ? "2d8" : nivel >= 15 ? "1d12" : nivel >= 10 ? "1d10" : "1d8";
  return nivel || temTalento(system, "ataque-desarmado-aprimorado") ? "1d6" : "";
}
export const ehDesarmado = (arma, base = "") => arma?.xarma_origem === "desarmado" || /(^|-)ataque-desarmado(-|$)/.test(`${slug(base)}-${slug(arma?.xarma_nome)}`);
const NATURAIS = /(^|-)(garras?|mordida|chifres?|cauda|pancada|ferrao|bico|cascos?|presas?|tentaculos?|arma-natural)(-|$)/;
/** Arma natural: a da raça, a da Forma Selvagem, ou pelo nome; "Garra Feroz" é arma da tabela. */
export const ehNatural = (arma) => /^(raca|forma):/.test(arma?.xarma_origem ?? "") || (!arma?.xarma_peca && !armaConhecida(arma?.xarma_nome) && NATURAIS.test(slug(arma?.xarma_nome)));

const ler = (t) => { try { return JSON.parse(t || "null"); } catch { return null; } };
/** Põe e atualiza a linha do ataque desarmado; o que o jogador mudou nela fica. mods: { for, des } escolhem o atributo do ataque (Acuidade). */
export function sincronizacaoDoDesarmado(system, { novoId, apagar }, mods = {}) {
  const update = {}, dado = dadoDesarmado(system), armas = Object.entries(system.rep_arma ?? {});
  const daFicha = armas.filter(([, a]) => a.xarma_origem === "desarmado");
  if (!dado) { for (const [id] of daFicha) Object.assign(update, apagar("system.rep_arma", id)); return update; }
  const agora = { ...linhaDeItem({ type: "arma", name: "Ataque Desarmado", system: { tipoAtaque: "corpo", tipoDano: "Esmagamento", dano: dado, critico: "x2", propriedades: "Leve, Acuidade, Ágil", municao: null } }).dados,
    xarma_hab_ataque: (mods.des ?? 0) > (mods.for ?? 0) ? "@{des_mod}" : "" };
  // Quem já tinha criado a linha à mão: a ficha passa a cuidar dela
  const [id, arma] = daFicha[0] ?? armas.find(([, a]) => !a.xarma_origem && slug(a.xarma_nome) === "ataque-desarmado") ?? [];
  for (const [outra] of daFicha.slice(1)) Object.assign(update, apagar("system.rep_arma", outra));
  if (!id) {
    const ordem = 1 + Math.max(0, ...armas.map(([, a]) => Number(a.ordem) || 0));
    return { ...update, [`system.rep_arma.${novoId()}`]: { ...agora, xarma_origem: "desarmado", xarma_aplicado: JSON.stringify(agora), ordem } };
  }
  const antes = ler(arma.xarma_aplicado), caminho = `system.rep_arma.${id}`;
  if (!antes) {
    // Só o dado da linha antiga muda, e só para melhor
    const maior = ORDEM.indexOf(dado) > ORDEM.indexOf(String(arma.xarma_dano ?? "").trim());
    return { ...update, [`${caminho}.xarma_origem`]: "desarmado", [`${caminho}.xarma_aplicado`]: JSON.stringify(agora), ...(maior ? { [`${caminho}.xarma_dano`]: dado } : {}) };
  }
  if (JSON.stringify(antes) === JSON.stringify(agora)) return update;
  for (const [k, v] of Object.entries(agora)) if (String(arma[k] ?? "") === String(antes[k] ?? "") && String(v) !== String(arma[k] ?? "")) update[`${caminho}.${k}`] = v;
  update[`${caminho}.xarma_aplicado`] = JSON.stringify(agora);
  return update;
}

/* -------------------------------------------------------------------------------------------- */
/*  Ensinamentos do Monastério                                                                    */
/* -------------------------------------------------------------------------------------------- */

/**
 * prepara: vale no próximo ataque desarmado; causou: continua valendo na rodada, e o efeito tem botão; liga: até o fim do combate, uma vez por combate;
 * ataca: rola o ataque na hora; margem, mult; chat: linhas no ataque; faz: resumo.
 */
const ENSINAMENTOS = {
  "investida-do-touro": { prepara: true, causou: "derruba", faz: "se causar dano, começa a manobra de derrubar como ação livre" },
  "chute-do-sol-nascente": { prepara: true, causou: "desconto", faz: "se causar dano, o próximo Ensinamento custa 1 a menos" },
  "rajada-de-golpes": { ataca: true, faz: "um ataque desarmado adicional, agora" },
  "rastejar-da-serpente": { faz: "uma ação de movimento a mais, só para se mover" },
  "danca-da-garca": { prepara: true, faz: "o ataque vale contra todas as criaturas adjacentes" },
  "punho-do-tigre-branco": { prepara: true, causou: "cura", faz: "se causar dano, cura metade do nível + SAB" },
  "pontos-de-pressao": { prepara: true, causou: "nada", margem: 2, mult: 2, faz: "margem de ameaça e multiplicador +2" },
  "olho-do-tigre": { prepara: true, causou: "habilidade", faz: "se causar dano, cura 1d6 pontos de uma habilidade" },
  "garras-do-dragao": { liga: true, faz: "ataques desarmados duas categorias de tamanho acima" },
  "explosao-de-chi": { liga: true, faz: "+6 em todas as habilidades básicas" }
};
const chaveDo = (opcao) => (String(opcao ?? "").startsWith(LISTA) ? String(opcao).slice(LISTA.length) : "");
/** Regra do ensinamento de uma linha; null = não é ensinamento. */
export const ensinamentoDa = (opcao) => (chaveDo(opcao) ? ENSINAMENTOS[chaveDo(opcao)] ?? { faz: "" } : null);
const ligado = (system, chave) => linhas(system).some(([, t]) => t.xtal_opcao === `${LISTA}${chave}` && t.xtal_ativa);

/** Chute do Sol Nascente que causou dano: a linha dele, à espera do próximo ensinamento; null = não há desconto. */
export const descontoDoSol = (system) => linhas(system).find(([, t]) => t.xtal_opcao === `${LISTA}chute-do-sol-nascente` && t.xtal_ativa)?.[0] ?? null;
/** Custo agora: menos 1 por vez que foi escolhido no Foco Espiritual e menos 1 do Chute do Sol Nascente (mínimo 0). */
export function custoDoEnsinamento(system, linha) {
  const foco = daClasse(system, FOCO)?.[1], escolhidos = [foco?.xtal_textos, foco?.xtal_escolhas].flatMap((x) => String(x ?? "").split("|")).map(slug);
  return Math.max(0, inteiro(linha.xtal_custo) - escolhidos.filter((x) => x === chaveDo(linha.xtal_opcao)).length - (descontoDoSol(system) ? 1 : 0));
}
/** Ensinamentos por rodada: um; dois diferentes com Armamentos da Ordem em uso. */
export const ensinamentosPorRodada = (system) => (doTalento(system, "armamentos-da-ordem")?.[1].xtal_ativa ? 2 : 1);

/** O que já aconteceu neste combate: { gasto, combate, usados: [chave, ...] }. */
export function combateDoMonge(system) {
  const [gasto, combate = "", usados = ""] = String(daClasse(system, CHI)?.[1].xtal_estado ?? "").split("|");
  return { gasto: inteiro(gasto), combate, usados: usados.split(",").filter(Boolean) };
}
export const anotarCombate = ({ gasto, combate, usados }) => (gasto || usados.length ? `${gasto}|${combate}|${usados.join(",")}` : "");
/** Movimentos Contínuos: vale enquanto nenhum ensinamento se repetir no combate. */
export const semRepetir = (system) => { const { usados } = combateDoMonge(system); return new Set(usados).size === usados.length; };
/** Expelir a Dor: PV de cada 3 de Chi gastos em combate (0 = não tem o talento). */
export function curaDaDor(system, antes, gasta, { sab, metade }) {
  if (!temTalento(system, "expelir-a-dor")) return 0;
  return (Math.floor((antes + gasta) / 3) - Math.floor(antes / 3)) * Math.max(0, sab + (nivelDeMonge(system) >= 8 ? metade : 0));
}

const partesDoEstado = (t) => { const [fase = "", paga, curou, sol, ...rodada] = String(t.xtal_estado ?? "").split("/"); return { fase, paga: inteiro(paga), curou: inteiro(curou), sol: inteiro(sol), rodada: rodada.join("/") }; };
export const estadoPreparado = ({ fase = "1", paga = 0, curou = 0, sol = 0, rodada = "" }) => [fase, paga, curou, Number(sol), rodada].join("/");
/** Preparados: [{ id, nome, chave, paga, curou, sol, rodada, esperando (já atacou; o efeito está à mão), resumo, regra }]. Ataque Atordoante entra com regra.atordoa. */
export function ensinamentosPreparados(system) {
  return linhas(system).flatMap(([id, t]) => {
    const atordoa = vale(t) && semParenteses(t.nome) === "ataque-atordoante", regra = atordoa ? { atordoa: true, faz: "se acertar, Fortitude ou atordoado" } : ensinamentoDa(t.xtal_opcao);
    const { fase, ...resto } = partesDoEstado(t);
    if (!(atordoa || regra?.prepara) || !fase) return [];
    return [{ id, nome: String(t.nome ?? ""), chave: chaveDo(t.xtal_opcao), ...resto, esperando: fase === "?", resumo: regra.faz, regra }];
  });
}
/** Perdem-se com a rodada: os preparados de uma rodada que já passou (rodada = "<combate>:<rodada>" de agora). */
export const vencidos = (system, rodada) => ensinamentosPreparados(system).filter((p) => p.rodada && p.rodada !== rodada);

/**
 * Início do turno: o que acaba e o que conta uma rodada.
 * @returns {{limpar: string[], desligar: [string, string][], mudar: Record<string, object>, terminou: string[]}}
 */
export function rodadaDoMonge(system) {
  const s = { limpar: ensinamentosPreparados(system).map((p) => p.id), desligar: [], mudar: {}, terminou: ensinamentosPreparados(system).filter((p) => !p.esperando).map((p) => `${p.nome} (não usado)`) };
  for (const [id, t] of linhas(system)) {
    if (!t.xtal_ativa) continue;
    if (t.xtal_concedido === FORCA_INTERIOR) s.desligar.push([id, t.nome]);
    // Rodadas do dia: ficam nos usos
    else if (t.xtal_concedido === MEDITACAO) { const resta = Math.max(0, inteiro(t.usos_atual) - 1); s.mudar[id] = { usos_atual: resta }; if (!resta) s.desligar.push([id, t.nome]); }
    else if (vale(t) && semParenteses(t.nome) === "armamentos-da-ordem") { const resta = inteiro(t.xtal_estado) - 1; if (resta > 0) s.mudar[id] = { xtal_estado: String(resta) }; else s.desligar.push([id, t.nome]); }
  }
  s.terminou.push(...s.desligar.map(([, nome]) => nome));
  return s;
}
/** Fim do combate: Garras do Dragão e Explosão de Chi terminam. */
export const terminamComOCombate = (system) => linhas(system).filter(([, t]) => ensinamentoDa(t.xtal_opcao)?.liga && t.xtal_ativa).map(([id, t]) => [id, String(t.nome ?? "")]);

/* -------------------------------------------------------------------------------------------- */
/*  Armas                                                                                         */
/* -------------------------------------------------------------------------------------------- */

/**
 * O que muda num ataque desarmado (ou, só o Amuleto, numa arma natural).
 * @returns {{dado, margem, mult, somas: [fonte, ataque, dano, nome][], fontes: string[], preparados, texto}}
 */
export function efeitosDoMonge(system, arma, { base = "", dado = "", semGolpe = false }) {
  const s = { dado: "", margem: 0, mult: 0, somas: [], fontes: [], preparados: [], texto: "" }, desarmado = ehDesarmado(arma, base);
  if (!desarmado && !ehNatural(arma)) return s;
  const amuleto = itemAtivo(system, "amuleto-dos-punhos-poderosos");
  if (amuleto?.valor) s.somas.push(["Item", amuleto.valor, amuleto.valor, "Amuleto dos punhos poderosos"]);
  if (!desarmado) return s;
  const limpo = String(dado).replace(/\s+/g, ""), doNivel = dadoDesarmado(system);
  let atual = ORDEM.includes(limpo) && ORDEM.indexOf(doNivel) > ORDEM.indexOf(limpo) ? doNivel : limpo;
  if (ligado(system, "garras-do-dragao")) {
    const maior = umaCategoriaAcima(umaCategoriaAcima(atual));
    s.fontes.push(maior === atual ? "Garras do Dragão: este dado não está na tabela de tamanhos" : "Garras do Dragão (duas categorias de tamanho acima)");
    atual = maior;
  }
  if (atual !== limpo) s.dado = atual;
  if (temTalento(system, "movimentos-continuos")) {
    if (semRepetir(system)) s.somas.push(["Talento de Classe", 3, 3, "Movimentos Contínuos"]);
    else s.fontes.push("sem Movimentos Contínuos (repetiu um Ensinamento neste combate)");
  }
  if (temTalento(system, "toque-mistico")) s.texto += "{{Toque Místico=a RE do alvo diminui [[@{sab_mod}]] por 1 rodada}}";
  if (ensinamentosPorRodada(system) > 1) s.texto += "{{Armamentos da Ordem=o alvo pode estar a até 9m}}";
  if (semGolpe) return s;
  s.preparados = ensinamentosPreparados(system);
  for (const p of s.preparados) {
    s.margem += p.regra.margem ?? 0; s.mult += p.regra.mult ?? 0;
    s.fontes.push(p.nome);
    s.texto += p.regra.atordoa ? "{{Ataque Atordoante=se acertar, Fortitude CD [[10 + @{meio_nivel} + @{sab_mod}]] ou fica atordoado até o fim da sua próxima rodada}}" : `{{${p.nome}=${p.resumo}}}`;
  }
  return s;
}

/** Bônus de um teste de manobra: tamanho (4 por categoria), Ao Chão e Manobra Aprimorada. [[nome, valor]] */
export function bonusDaManobra(system, manobra) {
  const categorias = { "-8": 4, "-4": 3, "-2": 2, "-1": 1, 1: -1, 2: -2, 4: -3, 8: -4 }[inteiro(system.tamanho)] ?? 0, saida = [], forma = manobraNaForma(system, manobra);
  if (categorias + forma.passos) saida.push(["Tamanho (manobra)", 4 * (categorias + forma.passos)]);
  if (forma.agarrar) saida.push(["Agarrar Instantâneo", forma.agarrar]);
  if (temTalento(system, "ao-chao") && ["Agarrar", "Derrubar"].includes(manobra)) saida.push(["Ao Chão", 4]);
  if (linhas(system).some(([, t]) => vale(t) && semParenteses(t.nome) === "manobra-aprimorada" && `-${slug([t.nome, t.xtal_escolhas, t.xtal_textos].join(" "))}-`.includes(`-${slug(manobra)}-`))) saida.push(["Manobra Aprimorada", 4]);
  return saida;
}

/* -------------------------------------------------------------------------------------------- */
/*  Habilidades e talentos                                                                        */
/* -------------------------------------------------------------------------------------------- */

/** Alta Tolerância: a lista do talento (sem atordoado, enjoado e paralisado). */
export const CONDICOES_DA_TOLERANCIA = ["abalado", "apavorado", "cego", "confuso", "enredado", "fascinado", "ofuscado", "pasmo", "surdo"];
export const quantasDaTolerancia = (system) => { const n = nivelDeMonge(system); return n >= 20 ? Infinity : n >= 12 ? 2 : 1; };
/** Sentir o Chi: penalidades que o nível permite, com o que cada uma mostra. */
export const alcancesDoSentir = (system) => [[10, "presença das criaturas"], [15, "e o estado de saúde delas"], [20, "e as condições que as afetam"]].slice(0, 1 + [6, 11].filter((n) => nivelDeMonge(system) >= n).length);
/** Atributos com dano (Temp negativo): Olho do Tigre cura um deles. */
export const atributosFeridos = (system) => [["for", "Força"], ["des", "Destreza"], ["con", "Constituição"], ["int", "Inteligência"], ["sab", "Sabedoria"], ["car", "Carisma"]]
  .map(([a, nome]) => ({ a, nome, perda: -Math.min(0, inteiro(system[`${a}_temp`])) })).filter((x) => x.perda);

/** Usos por dia fixos dos talentos (opcoes-de-classe.mjs). */
export const TALENTOS_DO_DIA = ["alta-tolerancia", "karma-bom", "guia-das-nuvens", "ponte-espiritual", "armamentos-da-ordem"];
const BOTOES = {
  [SENTIR]: "Percepção com penalidade: criaturas a até 18m", [INTEGRIDADE]: "ação padrão: cura SAB (mínimo 1) vezes o nível", [MEDITACAO]: "ação completa: forma etérea, até 10 rodadas por dia",
  "karma-bom": "ação de movimento: recupera 5 de Chi", "alta-tolerancia": "reação e 1 de Chi: livra de condições", "armamentos-da-ordem": "1 minuto: dois Ensinamentos diferentes por rodada e ataques desarmados a até 9m",
  "guia-das-nuvens": "ação de movimento: até 3 aliados", "ponte-espiritual": "ação completa: até 2 aliados", "ataque-atordoante": "prepara para o próximo ataque desarmado: Fortitude ou atordoado",
  "imobilizacao": "ação padrão: manobra contra quem você agarra; se vencer, fica indefeso"
};

/* -------------------------------------------------------------------------------------------- */
/*  Quadro da aba Ataques                                                                         */
/* -------------------------------------------------------------------------------------------- */

const RESPOSTAS = { derruba: "Derrubar", cura: "Curar PV", habilidade: "Curar habilidade" };

/** Contexto do template ataques.hbs; null = não é Monge nem tem Ataque Atordoante. */
export function quadroDoMonge(system) {
  const chi = daClasse(system, CHI);
  if (!chi && !temTalento(system, "ataque-atordoante")) return null;
  const atual = inteiro(chi?.[1].usos_atual), maximo = inteiro(chi?.[1].xtal_reserva), combate = combateDoMonge(system), guarda = defendendo(system);
  const ensinamentos = [], habilidades = [], ativos = [], reacoes = [], preparados = ensinamentosPreparados(system);
  for (const [id, t] of linhas(system)) {
    const d = ensinamentoDa(t.xtal_opcao);
    if (d) {
      const custo = custoDoEnsinamento(system, t), chave = chaveDo(t.xtal_opcao), jaFoi = d.liga && combate.usados.includes(chave);
      ensinamentos.push({ id, nome: t.nome, custo, ativo: Boolean(t.xtal_ativa || t.xtal_estado), falta: atual < custo || (jaFoi && !t.xtal_ativa),
        dica: `${d.prepara ? "Prepara para o próximo ataque desarmado: " : ""}${d.faz}${d.liga ? ". Uma vez por combate" : ""}${jaFoi && !t.xtal_ativa ? " (já usado neste)" : ""}` });
      if (t.xtal_ativa) ativos.push({ id, nome: t.nome, resumo: d.liga ? `${d.faz}, até o fim do combate` : "o próximo Ensinamento custa 1 a menos" });
      continue;
    }
    const chave = t.xtal_concedido || (vale(t) ? semParenteses(t.nome) : "");
    if (chave === "ao-chao" && vale(t)) for (const m of ["Agarrar", "Derrubar"]) habilidades.push({ id, nome: m, acao: `manobra:${m}`, dica: `Rola a manobra de ${m.toLowerCase()} com +4 (Ao Chão)` });
    if (chave === "lutador-elusivo") reacoes.push({ id, nome: "Contra-atacar", acao: "contra", dica: "Reação contra quem atacou você corpo a corpo: ataque desarmado, e pode usar um Ensinamento se ainda não usou na rodada" });
    if (chave === "ferroe-como-abelha") reacoes.push({ id, nome: "Fui atingido: +1 de Chi", acao: "atingido", falta: atual >= maximo, dica: atual >= maximo ? "O Chi já está no máximo" : "Cada ataque que atingir você devolve 1 de Chi, até o máximo" });
    if (chave === "auto-perfeicao") for (const [r, nome] of [["fortitude", "Fortitude"], ["reflexo", "Reflexos"], ["vontade", "Vontade"]]) habilidades.push({ id, nome: `${nome} com 15`, acao: `quinze:${r}`, dica: "Auto-Perfeição: 15 no lugar do dado" });
    const faz = BOTOES[chave];
    if (!faz) continue;
    const porDia = Boolean(t.xtal_reserva), usos = inteiro(t.usos_atual);
    habilidades.push({ id, nome: String(t.nome ?? "").replace(/\s*\([^)]*\)$/, ""), resta: porDia ? String(usos) : "", ativo: Boolean(t.xtal_ativa || t.xtal_estado), falta: porDia && usos <= 0 && !t.xtal_ativa && !t.xtal_estado, dica: faz });
    if (t.xtal_ativa) ativos.push({ id, nome: t.nome, resumo: faz.replace(/^[^:]*: /, ""), rodadas: chave === MEDITACAO ? usos : inteiro(t.xtal_estado) });
  }
  const forca = daClasse(system, FORCA_INTERIOR);
  if (forca?.[1].xtal_ativa) ativos.push({ id: forca[0], nome: forca[1].nome, resumo: "RE em Parâmetros, até o início do seu próximo turno" });
  const movimentos = doTalento(system, "movimentos-continuos");
  return { id: chi?.[0] ?? doTalento(system, "ataque-atordoante")[0], monge: Boolean(chi), chi: atual, maximo, ensinamentos, habilidades: habilidades.filter((h) => !h.acao).concat(habilidades.filter((h) => h.acao)), ativos, reacoes: guarda ? reacoes : [],
    preparados: preparados.filter((p) => !p.esperando), causou: preparados.filter((p) => p.esperando).map((p) => ({ ...p, sim: RESPOSTAS[p.regra.causou] ?? "" })),
    movimentos: movimentos ? { perdido: !semRepetir(system) } : null, conta: Boolean(ativos.length || preparados.length), emCombate: Boolean(combate.usados.length || combate.gasto) };
}
