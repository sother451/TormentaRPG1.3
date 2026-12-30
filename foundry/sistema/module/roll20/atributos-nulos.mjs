/**
 * Atributos nulos e atributos em 0 (site, "Atributos nulos").
 * - Nulo por raça, classe ou efeito benéfico: conta como 10 (modificador +0), sem somar nem perder nada, e o efeito
 *   padrão não se aplica. Vem sozinho das habilidades abaixo ou da caixa "Nulo" ao lado do atributo.
 * - Atributo que chega a 0: Paralisado, Morte ou Inconsciente (lembrete na faixa do topo).
 * Puro (testável em Node), sem depender do motor.
 */
import { slug } from "./texto.mjs";

export const NOMES_DOS_ATRIBUTOS = { for: "Força", des: "Destreza", con: "Constituição", int: "Inteligência", sab: "Sabedoria", car: "Carisma" };

/** Habilidade de classe (xtal_concedido) ou talento (nome em slug) → atributo que ela torna nulo. */
export const TORNA_NULO = {
  "algoz-da-tormenta:anticarisma": "car", "bruxa-da-tormenta:anticarisma": "car", anticarisma: "car",
  "ritual-do-lich": "con", "fantasma-santo": "for"
};

const EM_ZERO = {
  for: ["Paralisado", "não se move, só ações puramente mentais"], des: ["Paralisado", "não se move, só ações puramente mentais"],
  con: ["Morte", "só volta com magia de ressurreição"],
  int: ["Inconsciente", "não age, nem com ações mentais"], sab: ["Inconsciente", "não age"], car: ["Inconsciente", "não age"]
};
const marcado = (v) => v === true || v === 1 || v === "1" || v === "on";
const ativas = (system) => Object.values(system?.rep_talento ?? {}).filter((t) => !t.xtal_opcao && !String(t.xtal_semprereq ?? "").trim());

/** Tem o Ritual do Lich (Necromante, 20º nível)? */
export const viraLich = (system) => ativas(system).some((t) => !t.xtal_concedido && slug(t.nome) === "ritual-do-lich");

/** @returns {Record<string, {via: string, automatico: boolean}>} chave = atributo ("car") */
export function atributosNulos(system) {
  const nulos = {};
  for (const t of ativas(system)) {
    const a = TORNA_NULO[String(t.xtal_concedido || slug(t.nome))];
    if (a && !nulos[a]) nulos[a] = { via: String(t.nome ?? "").trim(), automatico: true };
  }
  for (const a of Object.keys(NOMES_DOS_ATRIBUTOS)) if (!nulos[a] && marcado(system?.[`${a}_nulo`])) nulos[a] = { via: "", automatico: false };
  return nulos;
}

/** Anticarisma: perícias de Carisma falham sozinhas, e Intimidação usa For e Con. */
export const temAnticarisma = (system) => ativas(system).some((t) => /(^|:)anticarisma$/.test(String(t.xtal_concedido || slug(t.nome))));

/** Faixa do topo: atributos nulos (neutros) e atributos em 0 (com o efeito). */
export function faixaDeAtributos(system, ficha) {
  const nulos = atributosNulos(system);
  const faixa = Object.entries(nulos).map(([a, n]) => ({ id: `nulo-${a}`, nome: `${NOMES_DOS_ATRIBUTOS[a]} nul${a === "car" ? "o" : "a"}`,
    via: n.via || null, neutra: true, texto: `conta como 10 (modificador +0)${a === "car" && temAnticarisma(system) ? "; perícias de Carisma falham, menos Intimidação (For e Con)" : ""}` }));
  if (ficha.numero("nivel") < 1) return faixa; // ficha ainda em branco
  for (const [a, [nome, texto]] of Object.entries(EM_ZERO)) {
    const total = ficha.numero(a);
    if (nulos[a] || total > 0) continue;
    faixa.push({ id: `zero-${a}`, nome, via: `${NOMES_DOS_ATRIBUTOS[a]} em ${total}`,
      texto: a === "con" ? texto : `indefeso (CA ${5 + ficha.numero("tamanho")}, pode sofrer golpe de misericórdia), ${texto}` });
  }
  return faixa;
}
