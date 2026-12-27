/**
 * Janela de escolha de uma vaga da aba Progressão: busca, filtro por grupo e o texto completo ao lado da lista.
 * `itensDaVaga` e `htmlDaEscolha` são puros (testáveis em Node); `ligarEscolha` cuida dos cliques e não depende do
 * Foundry (a prévia usa a mesma função).
 */
import { talentoPorId, regraDaLinha } from "./progressao.mjs";

const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/** Para a busca: sem acento e em minúsculas. */
export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ENTIDADES = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", "#39": "'" };

/** Descrição do compêndio (HTML) em texto corrido, sem o parágrafo do pré-requisito (aparece à parte). */
export function textoCorrido(html) {
  return String(html ?? "").replace(/<li[^>]*>/gi, "\n• ").replace(/<\/?(p|div|ul|ol|br|h\d|tr|table)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e) => ENTIDADES[e])
    .split("\n").map((l) => l.trim()).filter((l) => l && !/^pr[ée]-?requisitos?:/i.test(l)).join("\n");
}

/** Todas as vagas da Progressão montada (progressao.mjs). */
export const vagasDaProgressao = (prog) => [...(prog.racial ?? []), ...(prog.devoto ?? []),
  ...(prog.classes ?? []).flatMap((c) => [...c.vagas, ...(c.opcoes ?? []).flatMap((o) => o.vagas)]), ...(prog.niveis ?? []).flatMap((n) => n.vagas)];

/** @returns {{id, nome, grupo, prerequisito, falta, confira, bloqueado, travado, texto}[]} */
export function itensDaVaga(vaga, catalogo, linhas = {}) {
  return vaga.grupos.flatMap((g) => g.opcoes.map((o) => {
    const linha = o.id.startsWith("linha:") ? linhas[o.id.slice(6)] : null;
    const regra = linha ? regraDaLinha(catalogo, linha) : talentoPorId(catalogo, o.id);
    return { id: o.id, nome: o.nome, grupo: (regra?.categoria === "classe" && regra.faixa && !linha ? o.grupo?.replace(/^Talentos de /, "Talentos de classe: ") ?? g.grupo : g.bloqueadas ? o.grupo : g.grupo) || "Outros", prerequisito: o.prerequisito ?? "", falta: o.falta ?? "",
      confira: o.confira ?? "", bloqueado: Boolean(o.bloqueado), travado: Boolean(o.travado), texto: textoCorrido(regra?.descricao ?? linha?.descricao) };
  }));
}

/** @param {string} [semLivres]  aviso quando nenhum item cumpre o pré-requisito (os bloqueados só aparecem marcando a caixa) */
export function htmlDaEscolha(itens, { semLivres = "" } = {}) {
  const grupos = [...new Set(itens.map((i) => i.grupo))];
  // Segundo filtro (escola e descritores das magias)
  const marcas = [...new Set(itens.flatMap((i) => i.marcas ?? []))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const presos = itens.filter((i) => i.bloqueado).length;
  const livres = itens.length - presos;
  const lista = grupos.map((g, n) => `<div class="t13-escolha-grupo" data-grupo="${n}"><h4>${escapar(g)}</h4>${itens.map((i, k) => (i.grupo !== g ? ""
    : `<button type="button" class="t13-escolha-item${i.bloqueado ? " bloqueado" : ""}" data-item="${k}"><b>${escapar(i.nome)}</b>${i.falta ? `<span class="falta">Falta: ${escapar(i.falta)}</span>`
      : i.prerequisito ? `<span>Pré-requisito: ${escapar(i.prerequisito)}</span>` : i.info ? `<span>${escapar(i.info)}</span>` : ""}</button>`)).join("")}</div>`).join("");
  return `<div class="t13-escolha">
    <div class="t13-escolha-topo"><input type="search" class="t13-escolha-busca" placeholder="Buscar pelo nome ou pelo texto" aria-label="Buscar">
      ${presos ? `<label><input type="checkbox" class="t13-escolha-presos" ${livres || semLivres ? "" : "checked"}> Mostrar também os que não cumpro o pré-requisito (${presos})</label>` : ""}</div>
    ${grupos.length > 1 ? `<div class="t13-escolha-filtros"><button type="button" class="ativo" data-filtro="">Todos</button>${grupos.map((g, n) =>
    `<button type="button" data-filtro="${n}">${escapar(g.replace(/^Talentos de classe:/, "Classe:").replace(/^Talentos (de |da |do )?/i, ""))}</button>`).join("")}</div>` : ""}
    ${marcas.length > 1 ? `<div class="t13-escolha-filtros"><button type="button" class="ativo" data-marca="">Todas as escolas</button>${marcas.map((m) =>
    `<button type="button" data-marca="${escapar(m)}">${escapar(m)}</button>`).join("")}</div>` : ""}
    <p class="t13-escolha-aviso" hidden></p>
    <div class="t13-escolha-corpo"><div class="t13-escolha-lista">${lista}<p class="t13-escolha-vazio" hidden>${escapar((!livres && semLivres) || "Nada encontrado.")}</p></div>
      <div class="t13-escolha-texto"><p class="t13-escolha-vazio">Clique num item da lista para ler o texto.</p></div></div>
  </div>`;
}

export const htmlDoTexto = (i) => `<h3>${escapar(i.nome)}</h3><p class="grupo">${escapar(i.grupo)}${i.info ? ` — ${escapar(i.info)}` : ""}</p>${i.detalhes ? `<p>${escapar(i.detalhes)}</p>` : ""}
  ${i.prerequisito ? `<p><b>Pré-requisito:</b> ${escapar(i.prerequisito)}</p>` : ""}${i.falta ? `<p class="falta"><b>Falta:</b> ${escapar(i.falta)}</p>` : ""}
  ${i.confira ? `<p class="confira"><b>Confira com o mestre:</b> ${escapar(i.confira)}</p>` : ""}
  <div class="descricao">${escapar(i.texto) || "Sem descrição."}</div>
  <button type="button" class="t13-escolha-ok" ${i.travado ? "disabled" : ""}>${i.travado ? "Falta o pré-requisito" : `${i.acao ?? "Escolher"} ${escapar(i.nome)}`}</button>`;

/**
 * Liga a busca, os filtros e os cliques. `escolher(id)` recebe a opção confirmada (botão ou duplo clique); se devolver
 * { aviso }, a janela continua aberta para a próxima escolha (várias magias de uma vez) e a escolhida sai da lista.
 */
export function ligarEscolha(raiz, itens, escolher) {
  const um = (s) => raiz.querySelector(s);
  const busca = um(".t13-escolha-busca");
  const presos = um(".t13-escolha-presos");
  const textos = itens.map((i) => normalizar(`${i.nome} ${i.prerequisito} ${i.texto}`));
  const nomes = itens.map((i) => normalizar(i.nome));
  let filtro = "";
  let marca = "";
  let atual = null;
  let ocupado = false;
  const filtrar = () => {
    const palavras = normalizar(busca.value).split(/\s+/).filter(Boolean);
    let algum = false;
    for (const grupo of raiz.querySelectorAll(".t13-escolha-grupo")) {
      let visiveis = 0;
      for (const b of grupo.querySelectorAll("[data-item]")) {
        const k = Number(b.dataset.item);
        const mostra = (!filtro || filtro === grupo.dataset.grupo) && (!marca || itens[k].marcas.includes(marca)) && !itens[k].usado && (!itens[k].bloqueado || presos?.checked) && palavras.every((p) => textos[k].includes(p));
        b.hidden = !mostra;
        // Quem tem a busca no nome vem antes de quem só tem no texto
        b.style.order = palavras.length && !palavras.every((p) => nomes[k].includes(p)) ? 1 : 0;
        if (mostra) visiveis++;
      }
      grupo.hidden = !visiveis;
      algum ||= visiveis > 0;
    }
    um(".t13-escolha-lista > .t13-escolha-vazio").hidden = algum;
  };
  const abrir = (k) => {
    atual = itens[k];
    for (const b of raiz.querySelectorAll("[data-item]")) b.classList.toggle("ativo", Number(b.dataset.item) === k);
    um(".t13-escolha-texto").innerHTML = htmlDoTexto(atual);
    um(".t13-escolha-texto").scrollTop = 0;
  };
  const confirmar = async (i) => {
    if (i.travado || i.usado || ocupado) return;
    ocupado = true;
    try {
      const r = await escolher(i.id);
      if (!r?.aviso) return;
      i.usado = true;
      atual = null;
      um(".t13-escolha-aviso").textContent = r.aviso;
      um(".t13-escolha-aviso").hidden = false;
      um(".t13-escolha-texto").innerHTML = '<p class="t13-escolha-vazio">Clique num item da lista para ler o texto.</p>';
      filtrar();
    } finally {
      ocupado = false;
    }
  };
  busca.addEventListener("input", filtrar);
  // Enter na busca não fecha a janela: abre o primeiro resultado
  busca.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    const visiveis = [...raiz.querySelectorAll(".t13-escolha-grupo:not([hidden]) [data-item]:not([hidden])")];
    const primeiro = visiveis.find((b) => b.style.order !== "1") ?? visiveis[0];
    if (primeiro) abrir(Number(primeiro.dataset.item));
  });
  presos?.addEventListener("change", filtrar);
  raiz.addEventListener("click", (e) => {
    const item = e.target.closest("[data-item]");
    if (item) return abrir(Number(item.dataset.item));
    const f = e.target.closest("[data-filtro]");
    if (f) {
      filtro = f.dataset.filtro;
      for (const b of raiz.querySelectorAll("[data-filtro]")) b.classList.toggle("ativo", b === f);
      um(".t13-escolha-lista").scrollTop = 0;
      return filtrar();
    }
    const m = e.target.closest("[data-marca]");
    if (m) {
      marca = m.dataset.marca;
      for (const b of raiz.querySelectorAll("[data-marca]")) b.classList.toggle("ativo", b === m);
      um(".t13-escolha-lista").scrollTop = 0;
      return filtrar();
    }
    if (e.target.closest(".t13-escolha-ok") && atual) confirmar(atual);
  });
  raiz.addEventListener("dblclick", (e) => {
    const i = itens[Number(e.target.closest("[data-item]")?.dataset.item)];
    if (i) confirmar(i);
  });
  filtrar();
  busca.focus();
}
