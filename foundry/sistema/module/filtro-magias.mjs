/**
 * Filtro nos compêndios de magias: tradição (arcana, divina) e escola ou descritor, como no site.
 * Soma-se à busca por nome do Foundry. A escolha vale enquanto a janela existir.
 */
import { PACOTE_ANTIGO } from "./limpeza-magias.mjs";
import { escolasDaMagia, passaNoFiltro } from "./roll20/magias.mjs";

const PACOTES = new Set(["tormenta13.magias", PACOTE_ANTIGO]);
const CAMPOS = ["system.procedencia", "system.escola"];
const escolhas = new WeakMap();

function criarBarra(escolas, filtro, aoMudar) {
  const barra = document.createElement("div");
  barra.className = "t13-filtro-magias";
  const grupo = document.createElement("div");
  grupo.className = "t13-filtro-tradicao";
  grupo.setAttribute("role", "group");
  grupo.setAttribute("aria-label", "Tipo de magia");
  for (const [valor, rotulo] of [["", "Todas"], ["Arcana", "Arcanas"], ["Divina", "Divinas"]]) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = rotulo;
    botao.setAttribute("aria-pressed", String(filtro.tradicao === valor));
    botao.addEventListener("click", () => {
      filtro.tradicao = valor;
      for (const b of grupo.children) b.setAttribute("aria-pressed", String(b === botao));
      aoMudar();
    });
    grupo.append(botao);
  }
  const escola = document.createElement("select");
  escola.setAttribute("aria-label", "Escola ou descritor");
  escola.append(new Option("Todas as escolas", ""), ...escolas.map((e) => new Option(e, e)));
  escola.value = filtro.escola;
  escola.addEventListener("change", () => { filtro.escola = escola.value; aoMudar(); });
  const total = document.createElement("output");
  barra.append(grupo, escola, total);
  return barra;
}

function aplicar(element, magias, filtro) {
  const ativo = Boolean(filtro.tradicao || filtro.escola);
  let total = 0;
  for (const linha of element.querySelectorAll("[data-entry-id]")) {
    const magia = magias.get(linha.dataset.entryId);
    const passa = !ativo || Boolean(magia && passaNoFiltro(magia, filtro));
    linha.classList.toggle("t13-fora-do-filtro", !passa);
    if (passa) total += 1;
  }
  // Nível sem nenhuma magia do filtro some.
  for (const pasta of element.querySelectorAll(".directory-item.folder")) {
    pasta.classList.toggle("t13-fora-do-filtro", ativo && !pasta.querySelector("[data-entry-id]:not(.t13-fora-do-filtro)"));
  }
  const saida = element.querySelector(".t13-filtro-magias output");
  if (saida) saida.textContent = `${total} ${total === 1 ? "magia" : "magias"}`;
}

/** Hook renderCompendium. */
export async function filtroDeMagias(app, element) {
  const pacote = app.collection;
  if (!PACOTES.has(pacote?.collection)) return;
  try {
    const magias = new Map(Array.from(await pacote.getIndex({ fields: CAMPOS }), (e) => [e._id, e]));
    if (!escolhas.has(app)) escolhas.set(app, { tradicao: "", escola: "" });
    const filtro = escolhas.get(app);
    if (!element.querySelector(".t13-filtro-magias")) {
      const escolas = [...new Set([...magias.values()].flatMap(escolasDaMagia))].sort((a, b) => a.localeCompare(b, "pt-BR"));
      const barra = criarBarra(escolas, filtro, () => aplicar(element, new Map(Array.from(pacote.index, (e) => [e._id, e])), filtro));
      const cabecalho = element.querySelector('[data-application-part="header"], .directory-header');
      if (cabecalho) cabecalho.append(barra);
      else element.querySelector(".directory-list")?.before(barra);
    }
    aplicar(element, magias, filtro);
  } catch (erro) {
    console.error("tormenta13 | filtro de magias", erro);
  }
}
