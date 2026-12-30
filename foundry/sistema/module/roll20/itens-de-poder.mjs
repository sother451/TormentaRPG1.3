/**
 * Itens de poder, varinhas e cajados.
 * - Item de poder (Forja): bônus e encantamentos nas magias do portador. CD e dano são linhas de Modificadores (itens-magicos.mjs); ataque,
 *   Arcano e Focalizador entram ao lançar (ajustes-de-magia.mjs), porque dependem da magia.
 * - Varinha (Forja) e cajado (do compêndio): guardam 50 PM (mesa, 29/12/2026) e lançam as magias deles gastando esses PM.
 *   Só o Artífice recarrega (Transfusão de Cargas) e só ele põe metamágicos, com os PM do item (Ativação Metamagia). A varinha também pode ser item de poder: o bônus vale na magia
 *   dela e, equipada, nas outras do portador.
 *   CD da varinha: 15 + nível da magia + metade do nível; a do cajado é a de quem o usa (site).
 * - Cada magia do item é uma versão fixa: não se aprimora ao lançar.
 * Puro (testável em Node).
 */
import { achadaNaForja, magiaDaForja, pecaForjada, receitaDaLinha } from "./forja.mjs";
import { emForma } from "./forma.mjs";
import { slug } from "./texto.mjs";

export const PM_DO_ITEM = 50;
const USOS_POR_DIA = 3;
const inteiro = (v) => parseInt(v, 10) || 0;

/** Magias dos cajados prontos, com os nomes de hoje (Remover Doença, Onda da Fadiga). d: vale a versão divina quando há as duas. */
const CAJADOS = {
  "cajado-de-enfeiticar": ["Enfeitiçar Monstro", "Enfeitiçar Pessoa"],
  "cajado-do-fogo": ["Bola de Fogo", "Mãos Flamejantes", "Muralha de Fogo"],
  "cajado-do-enxame": ["Invocar Enxame", "Praga de Insetos"],
  "cajado-da-cura": ["Curar Ferimentos Graves", "Restauração Menor", "Remover Cegueira/Surdez", "Remover Doença"],
  "cajado-do-frio": ["Cone Glacial", "Muralha de Gelo", "Tempestade Glacial"],
  "cajado-da-iluminacao": ["Brilho", "Globos de Luz", "Explosão Solar", "Luz do Dia"],
  "cajado-da-transmutacao": ["Alterar-se", "Desintegrar", "Metamorfose", "Metamorfose Tórrida", "Piscar", "Recuo Acelerado"],
  "cajado-da-necromancia": ["Causar Medo", "Círculo da Morte", "Drenar Temporário", "Imobilizar Mortos-vivos", "Onda da Fadiga", "Toque do Carniçal"],
  // Resistência a Energia saiu do jogo (o site leva a Campo de Energia); Transformação Momentânea é Disfarce Ilusório (mesa, 29/12/2026)
  "cajado-da-abjuracao": ["Dissipar Magia", "Escudo Arcano", "Expulsão", "Globo de Invulnerabilidade Menor", "Repulsão", "Campo de Energia"],
  "cajado-da-ilusao": ["Despistar", "Imagem Maior", "Imagem Persistente", "Padrão Prismático", "Reflexos", "Disfarce Ilusório"],
  "cajado-da-adivinhacao": ["Detectar Portas Secretas", "Idiomas", "Localizar Criatura", "Localizar Objeto", "Olhos Observadores", "Visão da Verdade"],
  "cajado-da-evocacao": ["Bola de Fogo", "Corrente de Relâmpagos", "Despedaçar", "Mísseis Mágicos", "Muralha de Energia", "Tempestade Glacial"],
  "cajado-do-encantamento": ["Desespero Esmagador", "Névoa Mental", "Riso Histérico", "Sono", "Sugestão", "Sugestão em Massa"],
  "cajado-das-florestas": ["Animar Plantas", "Enfeitiçar Animal", "Falar com Animais", "Invocar Monstro VI", "Muralha de Espinhos", "Pele de Árvore"],
  "cajado-da-passagem": ["Criar Passagens", "Passagem Invisível", "Porta Dimensional", "Projeção Astral", "Teletransporte Maior"],
  "cajado-do-poder": ["Bola de Fogo", "Chama Contínua", "Cone Glacial", "Globo de Invulnerabilidade", "Imobilizar Monstro", "Levitação", "Mísseis Mágicos", "Muralha de Energia",
    "Raio do Enfraquecimento", "Relâmpago"],
  "cajado-da-vida": ["Cura Completa", "Reviver os Mortos"]
};
const DIVINOS = new Set(["cajado-da-cura", "cajado-das-florestas", "cajado-do-enxame", "cajado-da-vida"]);
export const NOMES_DOS_CAJADOS = Object.keys(CAJADOS);

/** "varinha", "cajado" ou "" (não guarda PM). */
export function tipoDeCarga(linha) {
  const r = receitaDaLinha(linha);
  if (r) return r.tipo === "varinha" ? "varinha" : "";
  return CAJADOS[slug(linha?.xitem_nome)] ? "cajado" : "";
}
export const pmDoItem = (linha) => (String(linha?.xitem_pm ?? "").trim() === "" ? PM_DO_ITEM : Math.min(PM_DO_ITEM, Math.max(0, inteiro(linha.xitem_pm))));

/** Usos diários gastos: { arcano: 1 }. */
const gastos = (linha) => { try { return JSON.parse(linha?.xitem_usos || "{}") ?? {}; } catch { return {}; } };
const DIARIAS = { arcano: "Bala de Força", focalizador: "Detectar Magia" };

/** Magias que o item lança: [{ id, nome, base, versao, ciclo, tradicao, pm, diaria?, restam? }]. */
export function magiasDoItem(linha) {
  const r = receitaDaLinha(linha);
  const diarias = !r ? [] : Object.entries(DIARIAS).filter(([id]) => r.encantos[id]).map(([id, nome]) => ({ ...achadaNaForja(nome), id, pm: 0, diaria: id, restam: Math.max(0, USOS_POR_DIA - inteiro(gastos(linha)[id])) }));
  if (r) { const m = r.tipo === "varinha" && magiaDaForja(r.magia); return [...(m ? [{ ...m, pm: m.ciclo }] : []), ...diarias]; }
  const chave = slug(linha?.xitem_nome);
  return (CAJADOS[chave] ?? []).map((nome) => achadaNaForja(nome, DIVINOS.has(chave) ? "Divina" : "Arcana")).filter(Boolean).map((m) => ({ ...m, pm: m.ciclo }));
}

/** Update de lançar uma magia do item: PM do item ou uso do dia. */
export function gastoDoItem(linha, id, magia, pm) {
  if (magia.diaria) { const g = gastos(linha); return { [`system.rep_itens.${id}.xitem_usos`]: JSON.stringify({ ...g, [magia.diaria]: inteiro(g[magia.diaria]) + 1 }) }; }
  return pm > 0 ? { [`system.rep_itens.${id}.xitem_pm`]: String(Math.max(0, pmDoItem(linha) - pm)) } : {};
}

const concedida = (system, chave) => Object.values(system.rep_talento ?? {}).some((t) => t.xtal_concedido === chave);
export const temAtivacaoMatematica = (system) => concedida(system, "artifice:ativacao-metamagia");
const nivelDeArtifice = (system) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "artifice").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);

/**
 * De onde o Artífice tira PM para o item (Transfusão de Cargas): a reserva de Artífice e, a partir do 14º nível, outra varinha ou
 * cajado do inventário (até 20 PM por vez). [{ id, nome, max }]; vazio = não pode recarregar.
 */
export function fontesDeRecarga(system, id) {
  const linha = system.rep_itens?.[id], falta = PM_DO_ITEM - pmDoItem(linha);
  if (!tipoDeCarga(linha) || falta <= 0 || !concedida(system, "artifice:transfusao-carga")) return [];
  const fontes = Object.entries(system.rep_pms ?? {}).filter(([, p]) => p.xpm_classe === "artifice").map(([k, p]) => ({ id: `pm:${k}`, nome: "Seus PM de Artífice", max: Math.min(falta, inteiro(p.xpm_atual)) }));
  if (nivelDeArtifice(system) >= 14) {
    for (const [k, l] of Object.entries(system.rep_itens)) if (k !== id && tipoDeCarga(l)) fontes.push({ id: `item:${k}`, nome: l.xitem_nome, max: Math.min(falta, 20, pmDoItem(l)) });
  }
  return fontes.filter((f) => f.max > 0);
}
export function atualizacaoDeRecarga(system, id, fonteId, quanto) {
  const fonte = fontesDeRecarga(system, id).find((f) => f.id === fonteId), pm = Math.min(fonte?.max ?? 0, Math.max(0, inteiro(quanto)));
  if (!pm) return {};
  const [tipo, k] = fonteId.split(":");
  return { [`system.rep_itens.${id}.xitem_pm`]: String(pmDoItem(system.rep_itens[id]) + pm),
    ...(tipo === "pm" ? { [`system.rep_pms.${k}.xpm_atual`]: inteiro(system.rep_pms[k].xpm_atual) - pm } : { [`system.rep_itens.${k}.xitem_pm`]: String(pmDoItem(system.rep_itens[k]) - pm) }) };
}

/** Bônus e encantamentos de um item de poder ou varinha: { nome, cd, dano, ataque, arcano, focal, ... } (o campo `poder` de pecaForjada) ou null. */
export function poderDaLinha(linha) {
  const r = receitaDaLinha(linha), poder = ["poder", "varinha"].includes(r?.tipo) ? pecaForjada(r).poder : null;
  return poder ? { nome: String(linha.xitem_nome ?? ""), ...poder } : null;
}
/** Os equipados. */
export const itensDePoderEmUso = (system) => (emForma(system) ? [] : Object.values(system.rep_itens ?? {})).filter((l) => l.xitem_tipo === "itemMagico" && l.xitem_equipado && l.xitem_forja).map(poderDaLinha).filter(Boolean);

/** Dos ajustes de uma magia comum, o que vale quando ela sai de um item. proprios: os da varinha (ajustesDaVarinha). */
const NO_CAJADO = new Set(["foco", "raca", "item-de-poder", "arcano"]);
export function ajustesNoItem(ajustes, { cajado = false, metamagia = false, proprios = [] } = {}) {
  return { ...ajustes, autos: cajado ? ajustes.autos.filter((a) => NO_CAJADO.has(a.id)) : proprios, opcoes: [], gratis: [], metamagicos: metamagia ? ajustes.metamagicos : [] };
}
/** CD fixa da varinha ("" = a CD de quem lança). */
export const cdDoItem = (tipo, magia) => (tipo === "varinha" ? `(15 + ${magia.ciclo} + @{meio_nivel})` : "");
