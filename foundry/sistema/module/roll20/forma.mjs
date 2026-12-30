/**
 * Forma Selvagem do Druida: a leitura que as outras partes da ficha precisam (armadura, itens, armas), sem depender delas.
 * "Qualquer roupa ou equipamento que você esteja usando é absorvido": armas, armaduras, escudos, cajados e varinhas deixam de valer;
 * os acessórios mágicos continuam (usuário, 30/12/2026).
 * Puro (testável em Node).
 */
export const FORMA = "druida:forma-selvagem";
export const linhaDaForma = (system) => Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === FORMA) ?? null;
export function estadoDoDruida(system) {
  try { return JSON.parse(linhaDaForma(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; }
}
/** Está transformado? */
export const emForma = (system) => Boolean(estadoDoDruida(system).on);
