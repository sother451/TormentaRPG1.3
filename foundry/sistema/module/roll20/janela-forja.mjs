/**
 * Janela "Forjar item": os passos da Forja do site (base, material, aprimoramentos, bônus mágico e encantamentos) com o resultado ao lado.
 * `htmlDaForja` é puro (testável em Node); `ligarForja` cuida dos cliques e não depende do Foundry (a prévia usa a mesma função).
 */
import { alternarMelhoria, avisos, basesDaForja, categoriaMagica, CICLO_MAXIMO, comSinal, emTo, encantosDaForja, ESCOLHAS, FEITORES, foraDoLimite, lerReceita, magiaDaForja, magiasDaVarinha, materiaisDaForja, melhoriasDaForja, nomeSugerido, pecaForjada,
  poderesDaForja, precoDaReceita, problemas, receitaVazia, reserva, ROMANOS, TAMANHOS, TIPOS_DA_FORJA, tipoDaMelhoria, tipoDoEncanto, tipoDoPoder } from "./forja.mjs";
import { NOME_DO_ALVO } from "./itens-magicos.mjs";
import { camposDaProtecao, camposDoAtaque, defesaDaPeca } from "./pecas-magicas.mjs";

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ETIQUETA = { auto: ["automático", "A ficha soma sozinha"], situacao: ["marcar na hora", "Uma caixa para ligar quando a situação acontece"], lembrete: ["lembrete", "Fica escrito no item; resolvido na mesa"],
  nada: ["sem efeito em escudo", "Escudo não tem limite de Destreza"] };
const etiqueta = (tipo) => (tipo ? `<i class="t13-forja-tipo ${tipo}" title="${ETIQUETA[tipo][1]}">${ETIQUETA[tipo][0]}</i>` : "");
const opcoes = (lista, atual) => lista.map(([valor, texto]) => `<option value="${esc(valor)}"${valor === atual ? " selected" : ""}>${esc(texto)}</option>`).join("");

/** Menus de escolha de um encantamento (elemento, tipo de criatura, energia). */
const escolhas = (r, de) => Object.entries(ESCOLHAS).filter(([, e]) => e.de === de && e.quando(r)).map(([campo, e]) => `<label class="t13-forja-escolha${r.escolhas[campo] ? "" : " falta"}">${e.rotulo}
  <select data-forja-escolha="${campo}">${opcoes([["", "Escolha"], ...e.opcoes.map((o) => [o, o])], r.escolhas[campo] ?? "")}</select></label>`).join("");

function encanto(r, e, abertos) {
  const nivel = r.encantos[e.id] ?? 0;
  return `<div class="t13-forja-carta${nivel ? " ativo" : ""}"><div class="t13-forja-linha"><b>${esc(e.nome)}</b>
    <span class="t13-forja-niveis" role="group" aria-label="Nível de ${esc(e.nome)}">${ROMANOS.map((n, i) => `<button type="button" data-forja-encanto="${e.id}" data-nivel="${i}" aria-pressed="${i === nivel}" class="${i && i <= nivel ? "cheio" : ""}">${n || "0"}</button>`).join("")}</span></div>
    ${escolhas(r, e.id)}
    <details data-forja-detalhe="${e.id}"${abertos.has(e.id) ? " open" : ""}><summary>Efeitos por nível</summary>${e.intro ? `<p>${esc(e.intro)}</p>` : ""}
    <ol>${e.niveis.map((t, i) => `<li class="${i < nivel ? "vale" : ""}"><b>${ROMANOS[i + 1]}</b> ${esc(t)} ${etiqueta(tipoDoEncanto(e.id, i + 1))}</li>`).join("")}</ol></details></div>`;
}
const caixa = (atributo, id, marcada, nome, custo, texto, tipo, mais = "") => `<div class="t13-forja-carta${marcada ? " ativo" : ""}"><label class="t13-forja-linha"><span><input type="checkbox" ${atributo}="${id}"${marcada ? " checked" : ""}> <b>${esc(nome)}</b></span>
  <small>${esc(custo)}</small></label><p>${esc(texto)} ${etiqueta(tipo)}</p>${mais}</div>`;

/** Magias da varinha: as que cabem no limite de quem faz e as outras. */
function gruposDeMagia(r) {
  const texto = (m) => m.nome + (m.versao && m.versao !== m.base ? `, versão de ${m.base}` : ""), todas = magiasDaVarinha(r);
  return [["Dentro do limite", todas.filter((m) => !foraDoLimite(r, m))], ["Fora do limite", todas.filter((m) => foraDoLimite(r, m))]].filter(([, l]) => l.length)
    .map(([g, l]) => `<optgroup label="${g}">${opcoes(l.map((m) => [m.id, texto(m)]), r.magia)}</optgroup>`).join("");
}

/** O que a peça dá: { numeros: [rótulo, valor][], fixos, situacoes, lembretes }. */
export function resultadoDaForja(r, c) {
  const nome = r.nome.trim() || nomeSugerido(r), linha = { xitem_nome: nome }, peca = pecaForjada(r, c), numeros = [];
  const doPoder = peca.poder ? [...(r.encantos.arcano ? ["Bala de Força três vezes por dia, ação de movimento"] : []), ...(r.encantos.focalizador ? ["Detectar Magia três vezes por dia, ação de movimento"] : []),
    ...(peca.poder.arcano ? [`magias de ${peca.poder.arcano.escola ?? "(escolha a escola)"}: ataque e dano ${comSinal(peca.poder.arcano.valor)}`] : []),
    ...(peca.poder.critico ? ["magias com ataque: margem de ameaça e multiplicador +1"] : []),
    ...(peca.poder.focal ? [`magias de ${peca.poder.focal.escola ?? "(escolha a escola)"}: ${peca.poder.focal.reduz} PM a menos (mínimo 1)`] : [])] : [];
  const doTexto = peca.nota ? peca.nota.split("; ") : [];
  if (r.tipo === "varinha") {
    const m = magiaDaForja(r.magia), p = peca.poder;
    if (!m) return { nome, numeros, fixos: [], situacoes: [], lembretes: [] };
    return { nome, numeros: [["Magia", `${m.ciclo}º ciclo`], ["PM guardados", "50"], ["Cada uso", `${m.ciclo} PM`], ["CD", String(15 + m.ciclo + Math.floor((c.nivel ?? 0) / 2) + (p?.cd ?? 0))], ...(p ? [["Ataque de magias", comSinal(p.ataque)], ["Dano das magias", comSinal(p.dano)]] : [])],
      fixos: ["o botão da magia, no Inventário, lança e desconta os PM da varinha", ...(p ? ["o bônus vale na magia da varinha e, equipada, nas suas outras magias"] : []), ...doPoder], situacoes: [],
      lembretes: ["lançar com a varinha é ação padrão", "só um Artífice recarrega", "se a magia tem componente material ou custo em ouro, pague também para criar", ...doTexto] };
  }
  if (r.tipo === "poder") {
    const cd = peca.itens.find((e) => e.alvo === "Magia CD")?.valor ?? 0, { ataque } = peca.poder;
    return { nome, numeros: [["CD das magias", comSinal(cd)], ["Ataque de magias", comSinal(ataque)], ["Dano das magias", comSinal(peca.bonus)]],
      fixos: doPoder, situacoes: [], lembretes: doTexto };
  }
  const golpe = peca.tipo === "arma" ? peca : peca.armas?.golpe;
  if (peca.tipo !== "arma") {
    const p = camposDaProtecao(linha, peca);
    numeros.push(["CA", comSinal(p.escudo_ca ?? p.armadura_ca)]);
    if (peca.tipo === "armadura") numeros.push(["Máx DES", comSinal(p.armadura_max_des)], ["Penalidade", p.armadura_penalidade ? comSinal(p.armadura_penalidade) : "0"], ["Tipo", p.armadura_type]);
  }
  const fixos = [], situacoes = [];
  if (golpe) {
    const a = camposDoAtaque(linha, golpe), margem = a.xarma_critico < 20 ? `${a.xarma_critico}-20` : "20";
    numeros.push([peca.tipo === "arma" ? "Dano" : "Golpe", a.xarma_dano], ["Crítico", `${margem}/x${a.xarma_multiplicador}`]);
    numeros.push(["Ataque", comSinal(golpe.ataque)]);
    numeros.push(["Bônus no dano", comSinal(golpe.dano + golpe.mods.reduce((s, [, v]) => s + v, 0))]);
    fixos.push(...golpe.extras.map(([n, v]) => `mais ${v} de dano: ${n} (não multiplica no crítico)`));
    if (golpe.formas?.duas) situacoes.push(`com as duas mãos: ${golpe.formas.duas.dado}`);
    for (const s of golpe.situacoes) situacoes.push([s.rotulo, s.ataque ? `ataque ${comSinal(s.ataque)}` : "", ...(s.extras ?? []).map(([, v]) => `mais ${v}`)].filter(Boolean).join(", "));
  }
  for (const e of peca.itens) {
    const valor = typeof e.valor === "function" ? e.valor({ escudo: 0 }) : e.valor, texto = `${NOME_DO_ALVO[e.alvo] ?? e.alvo} ${comSinal(valor)}`;
    if (e.situacional) situacoes.push(`${texto} (${e.nota})`); else fixos.push(texto);
  }
  for (const d of defesaDaPeca(linha, peca)) fixos.push(d.grupo === "rd" ? `RD/Mágica ${d.valor}` : d.grupo === "imune" ? `imune a ${d.tipo}` : `RE ${d.valor} ${d.tipo === "todas" ? "a todas as energias" : `a ${d.tipo}`}`);
  const notas = [peca.nota, peca.tipo === "escudo" ? "atacar com o escudo tira a CA dele nesta rodada" : ""].filter(Boolean).join("; ");
  return { nome, numeros, fixos, situacoes, lembretes: notas ? notas.split("; ") : [] };
}

const lista = (titulo, itens) => (itens.length ? `<h4>${titulo}</h4><ul>${itens.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "");

/** Artífice: o bônus passa do que o nível dele permite. */
function avisosDoArtifice(r, { fabrica } = {}) {
  if (!fabrica || !["arma", "armadura", "escudo"].includes(r.tipo) || !r.bonus) return [];
  return fabrica.maximo === null ? ["Você só fabrica itens mágicos a partir do 8º nível de Artífice."] : r.bonus > fabrica.maximo ? [`Seu nível de Artífice só permite itens de até +${fabrica.maximo}.`] : [];
}
/** Artífice: matérias-primas e dias. */
function fabricacao(r, preco, { fabrica } = {}) {
  if (!fabrica || !preco.total || preco.base === null) return "";
  const magico = Boolean(r.bonus) || r.tipo === "varinha";
  if (magico && !fabrica.magico) return "";
  const dias = magico ? fabrica.dias : String(Math.max(1, Math.ceil(preco.total / 300)));
  return `<p class="t13-forja-sub">Você fabrica por <b>${emTo(Math.round(preco.total / (magico ? fabrica.magico : fabrica.comum)))}</b> em matérias-primas, em ${dias} ${dias === "1" ? "dia" : "dias"}.</p>`;
}

export function htmlDoResultado(r, c, edicao = false) {
  const res = resultadoDaForja(r, c), erros = problemas(r), alertas = [...avisos(r), ...avisosDoArtifice(r, c)], preco = precoDaReceita(r);
  const item = r.tipo === "varinha" ? "Não ocupa vaga de item mágico" : r.bonus ? `Item ${["Menor", "Médio", "Maior"][categoriaMagica(r.bonus)]}${r.tipo === "armadura" ? ", ocupa uma das vagas de item mágico" : ""}` : "Item comum";
  const linhaDePreco = (rotulo, valor) => (valor ? `<span>${rotulo}</span><span>${emTo(valor)}</span>` : "");
  return `<h3>${esc(res.nome)}</h3><p class="t13-forja-sub">${item}</p>
    ${alertas.length ? `<ul class="t13-forja-avisos">${alertas.map((e) => `<li>${esc(e)} Dá para forjar assim mesmo.</li>`).join("")}</ul>` : ""}
    <div class="t13-forja-numeros">${res.numeros.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join("")}</div>
    ${lista("A ficha soma sozinha", res.fixos)}${lista("Para marcar na hora", res.situacoes)}${lista("Lembretes", res.lembretes)}
    <h4>Preço</h4><div class="t13-forja-preco">${preco.base === null ? "<span>Peça base</span><span>sem preço no 1.3</span>" : linhaDePreco("Peça base", preco.base)}${linhaDePreco("Magia da varinha", preco.guardada)}${linhaDePreco("Material", preco.material)}
    ${linhaDePreco("Aprimoramentos", preco.melhorias)}${linhaDePreco(r.tipo === "varinha" ? "Bônus mágico" : "Magia", preco.magia)}<b>Total</b><b>${emTo(preco.total)}</b></div>
    ${fabricacao(r, preco, c)}<p class="t13-forja-sub">Só informa: o dinheiro da ficha não muda.</p>
    ${erros.length ? `<ul class="t13-forja-erros">${erros.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
    <button type="button" class="t13-forja-ok" data-forja-salvar${erros.length ? " disabled" : ""}>${edicao ? "Salvar receita" : "Forjar item"}</button>`;
}

/** @param {{edicao: boolean, contexto: object, abertos: Set<string>}} op */
export function htmlDaForja(r, { edicao = false, contexto = {}, abertos = new Set() } = {}) {
  const materiais = materiaisDaForja(r), melhorias = melhoriasDaForja(r), encantos = encantosDaForja(r), poderes = poderesDaForja(r), { slots, max, direto, sobra } = reserva(r);
  const material = materiais.find((m) => m.id === r.material), t = categoriaMagica(r.bonus);
  const varinha = r.tipo === "varinha";
  let passo = varinha ? 2 : 1;
  const feitor = FEITORES[r.feitor];
  const textoDoPoder = (p) => [p.efeito, t >= 1 && p.medio ? `Item Médio: ${p.medio}` : "", t === 2 && p.maior ? `Item Maior: ${p.maior}` : ""].filter(Boolean).join(" ");
  return `<div class="t13-forja"><div class="t13-forja-passos">
    <div class="t13-forja-tipos" role="group" aria-label="Tipo de item">${TIPOS_DA_FORJA.map(([k, n]) => `<button type="button" data-forja-tipo="${k}" aria-pressed="${k === r.tipo}"${edicao && k !== r.tipo ? " disabled" : ""}>${n}</button>`).join("")}</div>
    <section><h4>1. ${varinha ? "Varinha" : "Peça base"}</h4><div class="t13-forja-campos"><label>Nome do item <input type="text" data-forja-nome value="${esc(r.nome)}" placeholder="${esc(nomeSugerido(r))}" maxlength="80"></label>
      ${varinha ? "" : `<label>Peça <select data-forja-campo="base">${basesDaForja(r.tipo).map(([g, nomes]) => `<optgroup label="${esc(g)}">${opcoes(nomes.map((n) => [n, n]), r.base)}</optgroup>`).join("")}</select></label>`}</div></section>
    ${varinha ? `<section><h4>2. Magia</h4><p>Limite de ${feitor.nome}: até o ${feitor.ciclo}º ciclo${feitor.criatura ? ", com uma ou mais criaturas como alvo (inclui você e raios)" : ", com qualquer alvo"}. Passar dele só mostra um aviso. A magia fica nesta versão: a varinha não aprimora.</p>
      <div class="t13-forja-campos"><label>Ciclo <select data-forja-campo="ciclo">${opcoes(Array.from({ length: CICLO_MAXIMO + 1 }, (_, i) => [i, `${i}º ciclo`]), r.ciclo)}</select></label>
      <label>Magia <select data-forja-campo="magia">${opcoes([["", "Escolha"]], r.magia)}${gruposDeMagia(r)}</select></label></div></section>` : ""}
    ${materiais.length ? `<section><h4>${++passo}. Material</h4><div class="t13-forja-campos"><label>Material <select data-forja-campo="material">${opcoes([["", "Padrão"], ...materiais.map((m) => [m.id, `${m.nome} (${emTo(m.preco)})`])], r.material)}</select></label>
      ${r.tipo === "arma" && r.material === "adamante" ? `<label>Tamanho da arma <select data-forja-campo="tamanho">${opcoes(TAMANHOS.map(([k, n, d]) => [k, `${n} (+${d})`]), r.tamanho)}</select></label>` : ""}</div>${material ? `<p>${esc(material.efeito)}</p>` : ""}</section>` : ""}
    ${melhorias.length ? `<section><h4>${++passo}. Aprimoramentos</h4><p>Quantos quiser, sem repetir.</p><div class="t13-forja-cartas">${melhorias.map((m) => caixa("data-forja-melhoria", m.id, r.melhorias.includes(m.id), m.nome, emTo(m.preco), m.efeito, tipoDaMelhoria(m.id, r.tipo))).join("")}</div></section>` : ""}
    ${`<section><h4>${++passo}. Bônus mágico e encantamentos${varinha ? " (opcional)" : ""}</h4>
      <div class="t13-forja-bonus" role="group" aria-label="Bônus mágico total">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-forja-bonus="${i}" aria-pressed="${i === r.bonus}">${i ? `+${i}` : "0"}</button>`).join("")}</div>
      <div class="t13-forja-reserva${slots > max ? " erro" : ""}"><span class="t13-forja-slots" aria-hidden="true">${Array.from({ length: Math.max(5, slots) }, (_, i) => `<i class="${i < slots ? "usado" : i < max ? "livre" : ""}"></i>`).join("")}</span>
        <span><b>${slots}</b> de ${max} slots usados</span><span>bônus direto <b>+${direto}</b></span>${sobra ? `<span>${sobra} sem uso: o direto vai só até +5</span>` : ""}</div>
      ${encantos.length ? `${r.tipo === "escudo" ? "<h5>De arma, no ataque com o escudo</h5>" : ""}<div class="t13-forja-cartas uma">${encantos.map((e) => encanto(r, e, abertos)).join("")}</div>` : ""}
      ${poderes.length ? `${r.tipo === "escudo" ? "<h5>De escudo</h5>" : ""}<div class="t13-forja-cartas">${poderes.map((p) => caixa("data-forja-poder", p.id, r.poderes.includes(p.id), p.nome, `${p.custo} ${p.custo > 1 ? "slots" : "slot"}`, textoDoPoder(p), tipoDoPoder(p.id), escolhas(r, p.id))).join("")}</div>` : ""}
    </section>`}</div><aside class="t13-forja-resultado">${htmlDoResultado(r, contexto, edicao)}</aside></div>`;
}

/**
 * Desenha a Forja em `alvo` e liga os cliques.
 * @param {HTMLElement} alvo
 * @param {{receita?: object, contexto: object, salvar: (receita: object) => any}} op  receita = edição de um item que já existe
 */
export function ligarForja(alvo, { receita = null, contexto, salvar }) {
  const edicao = Boolean(receita), abertos = new Set();
  const nova = (tipo) => ({ ...receitaVazia(tipo), ...(tipo === "varinha" ? { feitor: contexto.feitor } : {}) });
  let r = lerReceita(receita ?? nova("arma")), ocupado = false;
  const desenhar = () => {
    const rolagem = [".t13-forja-passos", ".t13-forja-resultado"].map((s) => [s, alvo.querySelector(s)?.scrollTop ?? 0]);
    // O foco volta para o mesmo controle depois de redesenhar (teclado)
    const foco = alvo.contains(alvo.ownerDocument.activeElement) ? [...alvo.ownerDocument.activeElement.attributes].filter((a) => /^data-/.test(a.name)).map((a) => `[${a.name}="${a.value}"]`).join("") : "";
    alvo.innerHTML = htmlDaForja(r, { edicao, contexto, abertos });
    for (const [s, y] of rolagem) alvo.querySelector(s).scrollTop = y;
    if (foco) alvo.querySelector(foco)?.focus({ preventScroll: true });
  };
  const mudar = (nova) => { r = lerReceita(nova) ?? r; desenhar(); };
  alvo.addEventListener("toggle", (e) => { const id = e.target.dataset?.forjaDetalhe; if (id) abertos[e.target.open ? "add" : "delete"](id); }, true);
  alvo.addEventListener("click", async (e) => {
    const botao = e.target.closest("button");
    if (!botao || botao.disabled) return;
    const { forjaTipo, forjaBonus, forjaEncanto, nivel } = botao.dataset;
    if (forjaTipo && forjaTipo !== r.tipo) mudar({ ...nova(forjaTipo), nome: r.nome, bonus: r.bonus });
    else if (forjaBonus !== undefined) mudar({ ...r, bonus: Number(forjaBonus) });
    else if (forjaEncanto) mudar({ ...r, encantos: { ...r.encantos, [forjaEncanto]: Number(nivel) } });
    else if ("forjaSalvar" in botao.dataset && !ocupado && !problemas(r).length) {
      ocupado = true;
      try { await salvar(r); } finally { ocupado = false; }
    }
  });
  alvo.addEventListener("change", (e) => {
    e.stopPropagation();
    const { forjaCampo, forjaEscolha, forjaMelhoria, forjaPoder } = e.target.dataset, valor = e.target.value;
    if (forjaCampo) mudar({ ...r, [forjaCampo]: valor });
    else if (forjaEscolha) mudar({ ...r, escolhas: { ...r.escolhas, [forjaEscolha]: valor } });
    else if (forjaMelhoria) mudar(alternarMelhoria(r, forjaMelhoria));
    else if (forjaPoder) mudar({ ...r, poderes: e.target.checked ? [...r.poderes, forjaPoder] : r.poderes.filter((p) => p !== forjaPoder) });
  });
  // O nome não redesenha os passos (o cursor sairia do campo)
  alvo.addEventListener("input", (e) => {
    if (!("forjaNome" in e.target.dataset)) return;
    r.nome = e.target.value;
    alvo.querySelector(".t13-forja-resultado h3").textContent = r.nome.trim() || nomeSugerido(r);
  });
  alvo.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) e.preventDefault(); });
  desenhar();
}
