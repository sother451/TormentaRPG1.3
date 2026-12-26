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

/** Influências de cada reino (tabela do mestre, 26/12/2026). */
export const INFLUENCIAS = {
  "Ambição": ["Bem", "Guerra", "Sorte", "Viagem"], "Caos": ["Caos", "Sorte"], "Conhecimento": ["Conhecimento", "Ordem", "Proteção", "Viagem"],
  "Dragões": ["Conhecimento", "Destruição", "Magia", "Mal"], "Força": ["Mal", "Morte", "Proteção", "Terra"], "Guerra": ["Destruição", "Força", "Guerra", "Mal"],
  "Honra": ["Guerra", "Ordem", "Proteção", "Sol"], "Justiça": ["Bem", "Guerra", "Ordem", "Proteção", "Terra"], "Magia": ["Água", "Ar", "Fogo", "Magia", "Sorte", "Terra"],
  "Mares": ["Água", "Ar", "Animais", "Plantas"], "Monstros": ["Animais", "Destruição", "Mal", "Plantas"], "Morte": ["Destruição", "Guerra", "Mal", "Morte"],
  "Natureza": ["Animais", "Bem", "Cura", "Plantas"], "Paz": ["Bem", "Cura", "Proteção", "Sorte"], "Ressurreição": ["Conhecimento", "Cura", "Fogo", "Viagem"],
  "Sol": ["Bem", "Fogo", "Sol", "Viagem"], "Traição": ["Conhecimento", "Enganação", "Mal", "Morte"], "Trapaça": ["Caos", "Enganação", "Sorte", "Viagem"],
  "Trevas": ["Mal", "Morte", "Proteção", "Terra"], "Vida": ["Bem", "Cura", "Plantas", "Proteção"]
};

/** Divindade do reino: influência Bem = Bondosa, Mal = Maligna, nenhuma das duas = Neutra. */
export const tendenciaDoReino = (reino) => !INFLUENCIAS[reino] ? "" : INFLUENCIAS[reino].includes("Bem") ? "Bondosa" : INFLUENCIAS[reino].includes("Mal") ? "Maligna" : "Neutra";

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

/** Reinos citados no texto de Devoto da classe: "(Natureza, Monstros, Mares, Dragões ou Caos)"; [] = qualquer um. */
export function reinosDoTexto(texto) {
  const citados = /reinos dispon[íi]veis[^(]*\(([^)]*)\)/i.exec(String(texto ?? ""))?.[1] ?? "";
  return citados.split(/,|\bou\b|\be\b/).map(reinoDe).filter(Boolean);
}

/**
 * Escolha do reino na aba Progressão, para quem tem Devoto (da classe ou o talento).
 * - Classe que limita os reinos (Druida, Senhor das Feras): só os dela (com duas, os que servem às duas);
 * - Paladino: só divindade Bondosa ou Maligna;
 * - classe sem lista, ou Devoto comprado como talento por outra classe: qualquer um.
 * @returns {{escolhido, opcoes: {nome, escolhido}[], de, nota, regras: string[], pendente, aviso}|null}  null = sem Devoto
 */
export function escolhaDoReino(system, { classes = [], reinos = [] } = {}) {
  const ativos = Object.values(system.rep_talento ?? {}).filter((t) => !String(t.xtal_semprereq ?? "").trim() && !t.xtal_opcao);
  const ids = [...new Set(ativos.map((t) => /^(.+):devoto$/.exec(String(t.xtal_concedido ?? ""))?.[1]).filter((id) => id && !id.includes(":")))];
  const talento = ativos.some((t) => !t.xtal_concedido && slug(t.nome) === "devoto");
  if (!ids.length && !talento) return null;
  let lista = REINOS;
  const donas = [], notas = [];
  for (const c of ids.map((id) => classes.find((x) => x.id === id)).filter(Boolean)) {
    const texto = c.habilidades.find((h) => slug(h.nome) === "devoto")?.descricao;
    const dela = reinosDoTexto(texto);
    donas.push(c.nome);
    if (dela.length) { lista = lista.filter((r) => dela.includes(r)); notas.push(`${c.nome}: só ${dela.join(", ")}`); }
    if (/divindade padroeira Bondosa ou Maligna/i.test(texto ?? "")) {
      lista = lista.filter((r) => tendenciaDoReino(r) !== "Neutra");
      notas.push(`${c.nome}: só divindade Bondosa ou Maligna`);
    }
  }
  // Especial da classe: "Não pode ser devoto de nenhum deus." Só avisa: quem decide é o mestre
  if (Object.values(system.rep_class ?? {}).some((c) => slug(c.xclass_nome) === "medico-de-salistick")) notas.push("Médico de Salistick não pode ser devoto de nenhum deus");
  const escrito = String(system.divindade ?? "").trim();
  const escolhido = reinoDe(escrito);
  const servem = !escolhido || lista.includes(escolhido);
  const opcoes = [...lista, ...(servem ? [] : [escolhido])].map((nome) => ({ nome, tendencia: tendenciaDoReino(nome), escolhido: nome === escolhido, fora: !lista.includes(nome) }));
  return { escolhido, tendencia: tendenciaDoReino(escolhido), influencias: (INFLUENCIAS[escolhido] ?? []).join(", "), opcoes, de: donas.length ? donas.join(" e ") : "talento", nota: notas.join(". "),
    regras: donas.length ? [] : reinos.find((r) => r.nome === escolhido)?.regras ?? [], pendente: !escolhido || !servem,
    aviso: !servem ? `${escolhido} não é um reino permitido para ${donas.join(" e ")}` : escrito && !escolhido ? `"${escrito}" não é um dos 20 reinos` : "" };
}
