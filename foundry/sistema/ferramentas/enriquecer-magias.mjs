/**
 * O que dá para tirar do texto das magias (usado por importar-site.mjs, que grava data/magias.json e magias-indice.json):
 * - dano: o primeiro dano citado ("sofre 4d6 pontos de dano", "1d4 de dano sônico");
 * - cura: magias que recuperam PV ("recupera 1d8+1 pontos de vida") rolam como Cura, com a mesma regra;
 * - aprimorar: PM de cada "Aprimorar (+X PM)".
 */
const texto = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/[−–]/g, "-").replace(/\s+/g, " ");

const DADO = String.raw`\d+d\d+(?:\s*\+\s*\d+)?`;
// "4d6 pontos de dano", "1d4 de dano sônico", "2d6 de dano de fogo"; dano temporário/permanente/de habilidade é de atributo.
const RE_DANO = new RegExp(String.raw`(${DADO})\s+(?:pontos?\s+)?(?:de\s+)?dano(?!\s+(?:tempor|perman|de\s+habilidade))`, "i");
// "inflige 1d8+9 pontos de vida"
const RE_INFLIGE = new RegExp(String.raw`inflige\s+(${DADO})\s+pontos\s+de\s+vida`, "i");
// "recupera 1d8+1 pontos de vida", "cura 2d8 PV", "recupera 100 pontos de vida", "cura 4d8+13 pontos de dano"
const RE_CURA = new RegExp(String.raw`(?:recupera|cura|restaura)\w*\s+(?:at[eé]\s+)?(${DADO}|\d+)\s+(?:pontos\s+de\s+(?:vida|dano(?!\s+(?:tempor|perman|de\s+habilidade)))|PV)`, "i");
const RE_APRIMORAR = /Aprimorar\s*\(\s*\+\s*(\d+)\s*PM\s*\)/i;

const limpar = (f) => f.replace(/\s+/g, "");

/** Dano ou cura de uma magia: o que aparece primeiro no texto. */
export function danoDaMagia(descricao) {
  // "Por exemplo, ... o ladino cura 50 PV" (Dano ao Contrário) é exemplo, não o efeito da magia.
  const t = texto(descricao).replace(/Por exemplo, um devoto lança esta magia.*?cura 50 PV\./gs, "");
  const dano = RE_DANO.exec(t) ?? RE_INFLIGE.exec(t);
  const cura = RE_CURA.exec(t);
  if (cura && (!dano || cura.index < dano.index)) return { dano: limpar(cura[1]), cura: true };
  if (dano) return { dano: limpar(dano[1]), cura: false };
  return { dano: "", cura: false };
}

export function aprimorarDaMagia(descricao) {
  const m = RE_APRIMORAR.exec(texto(descricao));
  return m ? Number(m[1]) : 0;
}
