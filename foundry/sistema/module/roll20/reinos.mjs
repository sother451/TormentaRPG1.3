/**
 * Reinos das divindades. O 1.3 usa só o reino ("Devoto da Justiça"), nunca o nome do deus: o nome que ainda
 * estiver no campo Divindade vira o reino sozinho. As obrigações de cada reino ficam em data/reinos.json.
 * Puro (testável em Node).
 */
const slug = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Reino → nomes que o campo Divindade pode ter nas fichas antigas. */
const DEUSES = {
  "Ambição": ["valkaria"], "Caos": ["nimb"], "Conhecimento": ["tanna-toh"], "Dragões": ["kallyadranoch"], "Força": ["tauron"],
  "Guerra": ["keen", "keenn"], "Honra": ["lin-wu"], "Justiça": ["khalmyr"], "Magia": ["wynna"], "Mares": ["oceano", "grande-oceano", "o-grande-oceano"],
  "Monstros": ["megalokk"], "Morte": ["ragnar"], "Natureza": ["allihanna"], "Paz": ["marah"], "Ressurreição": ["thyatis"], "Sol": ["azgher"],
  "Traição": ["sszzaas"], "Trapaça": ["hyninn"], "Trevas": ["tenebra"], "Vida": ["lena"]
};
export const REINOS = Object.keys(DEUSES);

/** Reino a partir do texto do campo ("Khalmyr", "Justiça", "Reino da Justiça"); "" se não reconhecer. */
export function reinoDe(texto) {
  const s = slug(texto).replace(/^(?:devoto-|reino-)?(?:d[eao]s?-)?/, "");
  if (!s) return "";
  return REINOS.find((r) => slug(r) === s || DEUSES[r].includes(s)) ?? "";
}

/** A classe já dá Devoto? (Clérigo, Cruzado, Druida...: a linha entrou pelo nível da classe) */
export const devotoDeClasse = (system) =>
  Object.values(system.rep_talento ?? {}).some((t) => /:devoto$/.test(String(t.xtal_concedido ?? "")));

export const SIGO_AS_OBRIGACOES = "Sigo as obrigações do reino";

/** Linhas do talento Devoto (Destino) de quem segue as obrigações do reino: cada uma dá um talento a mais. */
export function devotosComObrigacoes(system) {
  if (devotoDeClasse(system)) return [];
  return Object.entries(system.rep_talento ?? {})
    .filter(([, t]) => !t.xtal_concedido && slug(t.nome) === "devoto" && String(t.xtal_escolhas ?? "").split("|").includes(SIGO_AS_OBRIGACOES))
    .map(([id]) => id);
}
