/**
 * Forma Selvagem do Druida e do Metamorfo (classes da mesma família: ninguém tem as duas): a leitura que as outras partes da ficha precisam (armadura, itens, armas), sem depender delas.
 * "Qualquer roupa ou equipamento que você esteja usando é absorvido": armas, armaduras, escudos, cajados e varinhas deixam de valer;
 * os acessórios mágicos continuam (usuário, 30/12/2026).
 * Puro (testável em Node).
 */
export const FORMA = "druida:forma-selvagem", FORMA_DO_METAMORFO = "metamorfo:forma-selvagem";
export const ehForma = (concedido) => concedido === FORMA || concedido === FORMA_DO_METAMORFO;
export const linhaDaForma = (system) => Object.entries(system.rep_talento ?? {}).find(([, t]) => ehForma(t.xtal_concedido)) ?? null;
/** A Forma Selvagem é a do Metamorfo? */
export const formaDeMetamorfo = (system) => linhaDaForma(system)?.[1].xtal_concedido === FORMA_DO_METAMORFO;
/** Mente Selvagem: Intimidação com Força, e nada de armas, armaduras e magias (a ficha só avisa). */
export const temMenteSelvagem = (system) => Object.values(system.rep_talento ?? {}).some((t) => t.xtal_concedido === "metamorfo:mente-selvagem");
export function estadoDoDruida(system) {
  try { return JSON.parse(linhaDaForma(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}
/** Está transformado? */
export const emForma = (system) => Boolean(estadoDoDruida(system).on);
