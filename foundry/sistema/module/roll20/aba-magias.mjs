/**
 * Aba Magias: reservas de PM no topo, a lista das preparadas (a que se usa em jogo) e a das conhecidas.
 *
 * Custo, CD, ataque e dano de cada magia saem das mesmas contas do botão Lançar (actor.usarLinha): o que a lista mostra é
 * o que o chat rola, com o que já vem marcado na janela de lançar.
 */
import { desalmadoAtivo, painelDasEssencias } from "./essencias.mjs";
import { quadroDeMagiasAtivas } from "./magias-ativas.mjs";
import { FICHA } from "./campos.mjs";
import { avaliarAritmetica } from "./motor.mjs";
import { ajustesDaMagia, cdDaRaca, contaDoLancamento, dadosDaMagia, macroAjustada, modNoDano } from "./ajustes-de-magia.mjs";
import { ataquesDaMagia, macroCurta, partesDoTexto, resistenciaDaMagia, textoDaMagia } from "./chat-da-magia.mjs";
import { atributoDoConjurador, cdDaMagia, magiasConhecidas, modsPermanentes, resumoDasReservas, USOS_DO_DEVOTO } from "./conjuracao.mjs";
import { curaAcelerada, custoDoLancamento, dadosDoNivelZero, macroDeMagia, maiorNivelDeMagia, reservaDaMagia, semDano } from "./magias.mjs";

const num = (v) => Number(v) || 0;
const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";
const sinal = (n) => (n >= 0 ? `+${n}` : `−${-n}`);
const semAcento = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const nomeDoCiclo = (n) => (n ? `${n}º ciclo` : "Truques (nível 0)");

/** Parcelas de uma soma, sem entrar nos parênteses: "2d4+2 + (3 - 1)" → [[1, "2d4"], [1, "2"], [1, "(3-1)"]]. */
function parcelas(formula) {
  const lista = [];
  let sinalAtual = 1, texto = "", nivel = 0;
  for (const letra of formula.replace(/\s+/g, "")) {
    if (letra === "(") nivel++;
    if (letra === ")") nivel--;
    // Sinal logo depois de outra conta ("*-2") faz parte dela
    if (!nivel && (letra === "+" || letra === "-") && !/[*/]$/.test(texto)) {
      if (texto) lista.push([sinalAtual, texto]);
      [sinalAtual, texto] = [texto ? (letra === "-" ? -1 : 1) : sinalAtual * (letra === "-" ? -1 : 1), ""];
    } else texto += letra;
  }
  if (texto) lista.push([sinalAtual, texto]);
  return lista;
}

/** Fórmula com as partes sem dado já somadas: "2d4+2 + (floor(7/2) + 0)" → "2d4 + 5". */
export function formulaCurta(formula) {
  const dados = [];
  let fixo = 0;
  const abrir = (lista, vezes = 1) => {
    for (const [s, parte] of lista) {
      if (!/d\d/.test(parte)) fixo += s * vezes * avaliarAritmetica(parte);
      else if (/^\([^()]*\)$/.test(parte)) abrir(parcelas(parte.slice(1, -1)), s * vezes);
      else dados.push([s * vezes, parte]);
    }
  };
  try { abrir(parcelas(String(formula ?? ""))); } catch { return String(formula ?? "").replace(/\s+/g, " ").trim(); }
  if (!Number.isFinite(fixo)) return String(formula ?? "").replace(/\s+/g, " ").trim();
  if (!dados.length) return String(fixo);
  return dados.map(([s, d], i) => (i ? (s < 0 ? " - " : " + ") : s < 0 ? "-" : "") + d).join("") + (fixo ? ` ${fixo > 0 ? "+" : "-"} ${Math.abs(fixo)}` : "");
}

/** Versões de Aprimorar que o texto da magia traz: [{ nome, custo }]. */
function versoesNoTexto(linha) {
  const { base, versoes } = partesDoTexto(linha);
  return [
    ...[...base.matchAll(/^Aprimorar \(([^)]*PM[^)]*)\)/gm)].map(([, custo]) => ({ nome: "", custo })),
    ...versoes.map((v) => ({ nome: v.nome, custo: /^Aprimorar: .*\(([^()]*)\)\s*(?:\n|$)/.exec(v.texto)?.[1] ?? "" }))
  ];
}

/** Os números da magia como o botão Lançar os rolaria agora. */
function numerosDaMagia(fonte, ficha, linha, ciclo, { catalogo, reserva, maximo }) {
  const ajustes = ajustesDaMagia(fonte, linha, { catalogo, reserva, nivel: ciclo, numero: (c) => ficha.numero(c) });
  const custo = custoDoLancamento(linha);
  const conta = { ...contaDoLancamento(custo, ajustes, null, { system: fonte }), notas: [] };
  const macro = macroAjustada(macroDeMagia(macroCurta(linha), {
    cura: marcado(linha.xmagias_cura), acelerada: curaAcelerada(linha), semDano: semDano(linha), dano: linha.xmagias_dano,
    dadosExtras: ciclo === 0 && custo === 0 ? dadosDoNivelZero(maximo) : 0
  }), conta, { dano: somenteFormula(linha.xmagias_dano), cd: catalogo ? cdDaMagia(fonte, linha, reserva, catalogo) : "", atributo: catalogo ? atributoDoConjurador(fonte, linha, reserva, catalogo) : "" });
  const expandir = (rotulo) => {
    const f = new RegExp(`\\{\\{${rotulo}: \\[\\[((?:(?!\\]\\]).)+)\\]\\]`, "s").exec(macro)?.[1];
    return f === undefined ? null : ficha.expandir(f.replaceAll("@{xmagias_dano}", somenteFormula(linha.xmagias_dano)), null, { numerico: true });
  };
  const conta1 = (expressao) => { try { return Math.floor(avaliarAritmetica(expressao)); } catch { return null; } };
  const ataque = (rotulo, nome) => {
    const f = expandir(rotulo);
    const bonus = f === null ? null : conta1(f.replace(/^\s*1d20\s*\+/, ""));
    return bonus === null ? [] : [{ nome, bonus: sinal(bonus) }];
  };
  const cd = expandir("CD"), dano = expandir("Dano"), cura = expandir("Cura");
  return { gasto: conta.gasto, cd: cd === null ? null : conta1(cd), dano: dano === null ? "" : formulaCurta(dano), cura: cura === null ? "" : formulaCurta(cura),
    ataques: [...(ataquesDaMagia(linha).includes("cac") ? ataque("Ataque de toque", "Toque") : []),
      ...(ataquesDaMagia(linha).includes("dis") ? ataque("Ataque de toque à distância", "Toque à distância") : [])] };
}
const somenteFormula = (dano) => String(dano ?? "").trim() || "0";

/** Campos do bloco "Editar" da magia: { nome, rotulo, valor, tipo, opcoes }. */
function camposDaMagia(secao, id, linha) {
  const defs = FICHA.repetiveis[secao].salvos;
  const campo = (chave, rotulo, tipo, extra = {}) => {
    const valor = linha[chave] ?? defs[chave]?.inicial ?? "";
    return { nome: `system.rep_${secao}.${id}.${chave}`, rotulo, valor, tipo, [tipo]: true, ...extra };
  };
  const menu = (chave, rotulo, opcoes = defs[chave].opcoes.map((o) => [o, o])) => {
    const c = campo(chave, rotulo, "menu");
    return { ...c, opcoes: opcoes.map(([v, t]) => ({ v, t, sel: String(c.valor) === v })) };
  };
  const caixa = (chave, rotulo, dica) => { const c = campo(chave, rotulo, "caixa", { dica }); return { ...c, valor: marcado(c.valor) }; };
  return {
    curtos: [campo("xmagias_nome", "Nome", "texto", { largo: true }), campo("xmagias_pm", "PM", "numero"),
      campo("xmagias_dano", "Dano ou cura", "texto"), menu("xmagias_procedencia", "Procedência"), menu("xmagias_descritor", "Descritor"),
      menu("xmagias_tempo_execucao", "Tempo de execução"), menu("xmagias_alcance", "Alcance"), menu("xmagias_efeito", "Efeito"),
      menu("xmagias_resistencia", "Resistência"),
      menu("xmagias_ataque", "Ataque", [["", "Automático"], ["nao", "Não rola"], ["cac", "Toque"], ["dis", "Toque à distância"]]),
      campo("xmagias_detalhes", "Execução, alcance, alvo e duração por extenso", "texto", { inteiro: true })],
    caixas: [caixa("xmagias_cura", "Cura", "Rola Cura no lugar de Dano"), caixa("xmagias_aprimora", "Aprimorar", "Ao lançar, a ficha pergunta se quer aprimorar e quantos PM gastar"),
      caixa("xmagias_fora", "Fora das conhecidas", "Dada pela raça, por talento ou por item: não conta nas magias conhecidas da classe")],
    textos: [campo("xmagias_descricao", "Texto da magia", "area"), campo("macro_texto", "Macro do botão Lançar", "area")]
  };
}

const NOME_DA_TRADICAO = { Arcana: "Magias arcanas", Divina: "Magias divinas" };

/**
 * Contexto do template magias.hbs.
 * @param {object} fonte  system do ator
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {{catalogo?: object|null, ui?: {lista?: string}, detalhes?: object}} opcoes
 */
export function abaDeMagias(fonte, ficha, { catalogo = null, ui = {}, detalhes = {}, ativas = [], emCombate = false } = {}) {
  const conhecidas = catalogo ? magiasConhecidas(fonte, catalogo, modsPermanentes(fonte, ficha)) : { classes: [], devoto: null, amais: [] };
  const doDevoto = new Set((conhecidas.devoto?.escolhidas ?? []).map((m) => m.id));
  const classePorLugar = new Map(conhecidas.classes.flatMap((c) => c.grupos.flatMap((g) => g.escolhidas.map((m) => [m.id, c.id]))));
  const resumos = resumoDasReservas(fonte, ficha, conhecidas, { cdDaRaca, modNoDano });
  const maximo = maiorNivelDeMagia(fonte);

  const magias = [];
  for (let ciclo = 0; ciclo <= 9; ciclo++) {
    const secao = `magias${ciclo}`;
    for (const [id, linha] of Object.entries(fonte[`rep_${secao}`] ?? {})) {
      const nome = String(linha.xmagias_nome ?? "").trim();
      const reserva = reservaDaMagia(fonte, linha.xmagias_procedencia, String(linha.xmagias_vaga ?? "").split(":")[0]);
      const d = dadosDaMagia(linha, ciclo);
      // Dano digitado à mão pode ser qualquer coisa: uma conta que falhe não pode impedir a ficha de abrir
      let numeros = { gasto: num(linha.xmagias_pm), cd: null, dano: String(linha.xmagias_dano ?? ""), cura: "", ataques: [] };
      try { numeros = numerosDaMagia(fonte, ficha, linha, ciclo, { catalogo, reserva, maximo }); } catch (erro) { console.warn(`tormenta13 | ${nome}`, erro); }
      const atual = reserva ? num(fonte.rep_pms[reserva].xpm_atual) : null;
      const usos = doDevoto.has(id) ? num(linha.xmagias_usos ?? USOS_DO_DEVOTO) : null;
      const vale = (v) => (v && !/^nenhuma?$/i.test(v) ? v : "");
      const [descritor, tradicao] = [vale(linha.xmagias_descritor), vale(linha.xmagias_procedencia)];
      magias.push({
        id, secao, ciclo, nome: nome || "Magia sem nome", semNome: !nome, preparada: marcado(linha.xmagias_info), ...numeros,
        semPm: atual !== null && numeros.gasto > atual, faltaPm: atual !== null && numeros.gasto > atual ? `Faltam PM: custa ${numeros.gasto} e restam ${atual}` : "",
        classe: marcado(linha.xmagias_fora) || usos !== null ? "" : classePorLugar.get(id) ?? String(fonte.rep_pms?.[reserva]?.xpm_classe ?? ""),
        usos: usos === null ? null : { restam: usos, total: USOS_DO_DEVOTO, campo: `system.rep_${secao}.${id}.xmagias_usos`, acabou: usos <= 0 },
        tipo: [tradicao, descritor].filter(Boolean).join(" · "), rotuloDoCiclo: ciclo ? `${ciclo}º ciclo` : "Truque",
        resistencia: numeros.cd === null ? "" : resistenciaDaMagia(linha) ?? "",
        dados: [["Execução", d.tempo], ["Alcance", d.alcance], ["Alvo/Área", d.alvo || vale(linha.xmagias_efeito)], ["Duração", d.duracao], ["Duração original", d.duracaoOriginal === d.duracao ? "" : d.duracaoOriginal]]
          .filter(([, v]) => v).map(([rotulo, valor]) => ({ rotulo, valor })),
        tempo: d.tempo.replace(/^ação /i, "").replace(/^./, (l) => l.toUpperCase()), alcance: d.alcance,
        versoes: versoesNoTexto(linha), texto: textoDaMagia(linha, "todas"), editar: camposDaMagia(secao, id, linha),
        lendo: Boolean(detalhes[`preparada-${id}`]), aberta: Boolean(detalhes[`magia-${id}`] ?? !nome), editando: Boolean(detalhes[`magia-ed-${id}`] ?? !nome),
        busca: semAcento([nome, descritor, tradicao, linha.xmagias_descricao].join(" ")),
        filtros: { ciclo: String(ciclo), procedencia: tradicao, descritor, tempo_execucao: vale(linha.xmagias_tempo_execucao), alcance: vale(linha.xmagias_alcance),
          efeito: vale(linha.xmagias_efeito), resistencia: vale(linha.xmagias_resistencia) }
      });
    }
  }
  magias.sort((a, b) => a.ciclo - b.ciclo || a.semNome - b.semNome || a.nome.localeCompare(b.nome, "pt-BR"));
  const porCiclo = (lista) => Array.from({ length: 10 }, (_, ciclo) => ({ ciclo, secao: `magias${ciclo}`, rotulo: nomeDoCiclo(ciclo), magias: lista.filter((m) => m.ciclo === ciclo) }))
    .filter((g) => g.magias.length);
  const preparadas = magias.filter((m) => m.preparada);

  // Uma linha por reserva de PM; sem classe, a que o jogador criou à mão
  const linhasDePm = Object.entries(fonte.rep_pms ?? {}).sort(([, a], [, b]) => num(a.ordem) - num(b.ordem));
  const reservas = linhasDePm.map(([id, l]) => {
    const r = resumos[id] ?? { nome: NOME_DA_TRADICAO[l.xpm_tradicao] ?? "Pontos de magia", cd: ficha.numero("magia_cd") };
    const linha = ficha.linha("pms", id);
    const total = linha ? ficha.numero("xpm_total", linha) : 0, atual = num(l.xpm_atual);
    // Truques não contam no limite do dia (regra da mesa)
    const feitas = r.total ? preparadas.filter((m) => m.ciclo > 0 && m.classe === l.xpm_classe).length : 0;
    const essencia = l.xpm_classe === "usurpador";
    return { ...r, id, sigla: essencia ? "PE" : "PM", cd: r.cd + (essencia && desalmadoAtivo(fonte) ? 3 : 0), pm: { atual, total, campo: `system.rep_pms.${id}.xpm_atual`, parte: total > 0 ? Math.max(0, Math.min(100, Math.round((atual / total) * 100))) : 0,
      pouco: total > 0 && atual <= total / 4 },
    preparadas: r.total ? { feitas, limite: r.prepara, passou: feitas > r.prepara, livres: Math.max(0, r.prepara - feitas) } : null, faltam: r.total ? r.total - r.feitas : 0 };
  });

  const ROTULOS = { ciclo: "Ciclo", procedencia: "Tradição", descritor: "Descritor", tempo_execucao: "Execução", alcance: "Alcance", efeito: "Efeito", resistencia: "Resistência" };
  const filtros = Object.entries(ROTULOS).map(([chave, rotulo]) => {
    const valores = [...new Set(magias.map((m) => m.filtros[chave]).filter(Boolean))];
    if (chave !== "ciclo") valores.sort((a, b) => a.localeCompare(b, "pt-BR"));
    return { chave, rotulo, opcoes: valores.map((v) => ({ v, t: chave === "ciclo" ? nomeDoCiclo(Number(v)) : v })) };
  }).filter((f) => f.opcoes.length > 1);

  const essencias = painelDasEssencias(fonte, ficha, { detalhes });
  return { lista: ui.lista ?? (essencias && !magias.length ? "essencias" : "preparadas"), essencias, soEssencias: Boolean(essencias) && !magias.length && reservas.length === 1, ativas: quadroDeMagiasAtivas(fonte, ativas, { emCombate }), reservas, filtros, ciclos: Array.from({ length: 10 }, (_, n) => ({ secao: `magias${n}`, n, rotulo: n ? `${n}º ciclo` : "Truque" })),
    preparadas: { total: preparadas.length, magias: preparadas }, conhecidas: { total: magias.length, grupos: porCiclo(magias) } };
}

/**
 * Botões das listas, busca e filtros: só mostram e escondem, sem salvar nada. Usada também na prévia (sem imports).
 * A aba Habilidades usa a mesma função, com o seletor dela.
 * @param {HTMLElement} raiz  elemento da ficha
 * @param {{lista?: string, busca?: string, filtros?: object}} ui  estado que sobrevive ao redesenho
 */
export function ligarAbaDeMagias(raiz, ui, seletor = ".t13-mag:not(.t13-hab, .t13-pes, .t13-par)") {
  const aba = raiz.querySelector(seletor);
  if (!aba) return;
  ui.filtros ??= {};
  const busca = aba.querySelector("[data-mag-busca]");
  const menus = [...aba.querySelectorAll("[data-mag-filtro]")];
  const limpar = aba.querySelector("[data-mag-limpar]");
  const nada = aba.querySelector("[data-mag-nada]");
  const normal = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const mostrar = (lista) => {
    ui.lista = aba.dataset.lista = lista;
    for (const b of aba.querySelectorAll(".t13-mag-abas [data-mag-lista]")) b.setAttribute("aria-pressed", String(b.dataset.magLista === lista));
  };
  const filtrar = () => {
    const palavras = normal(ui.busca ?? "").split(/\s+/).filter(Boolean);
    const usados = Object.entries(ui.filtros).filter(([chave, v]) => v && menus.some((m) => m.dataset.magFiltro === chave));
    let total = 0;
    for (const grupo of aba.querySelectorAll(".t13-mag-conhecidas .t13-mag-grupo")) {
      let vistas = 0;
      for (const linha of grupo.querySelectorAll(".t13-mag-linha")) {
        const passa = palavras.every((p) => linha.dataset.busca.includes(p)) && usados.every(([chave, v]) => linha.getAttribute(`data-f-${chave}`) === v);
        linha.hidden = !passa;
        if (passa) vistas++;
      }
      grupo.hidden = !vistas;
      total += vistas;
    }
    const filtrando = Boolean(palavras.length || usados.length);
    if (limpar) limpar.hidden = !filtrando;
    if (nada) nada.hidden = !filtrando || total > 0;
  };
  // Quem só pode ver a ficha também troca de lista e busca
  for (const b of aba.querySelectorAll("[data-mag-lista]")) {
    b.disabled = false;
    b.addEventListener("click", () => mostrar(b.dataset.magLista));
  }
  if (busca) {
    busca.disabled = false;
    busca.value = ui.busca ?? "";
    busca.addEventListener("input", () => { ui.busca = busca.value; filtrar(); });
    busca.addEventListener("change", (e) => e.stopPropagation());
    busca.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  }
  for (const m of menus) {
    m.disabled = false;
    const v = ui.filtros[m.dataset.magFiltro] ?? "";
    m.value = [...m.options].some((o) => o.value === v) ? v : "";
    ui.filtros[m.dataset.magFiltro] = m.value;
    m.addEventListener("change", (e) => { e.stopPropagation(); ui.filtros[m.dataset.magFiltro] = m.value; filtrar(); });
  }
  if (limpar) {
    limpar.disabled = false;
    limpar.addEventListener("click", () => {
      ui.busca = "";
      ui.filtros = {};
      if (busca) busca.value = "";
      for (const m of menus) m.value = "";
      filtrar();
    });
  }
  // Magia própria: o menu diz em que ciclo o botão Criar põe a linha
  const criar = aba.querySelector("[data-mag-criar]");
  if (criar) {
    const apontar = () => { criar.parentElement.querySelector("[data-action=repAdicionar]").dataset.secao = ui.criar = criar.value; };
    if (ui.criar) criar.value = ui.criar;
    criar.addEventListener("change", (e) => { e.stopPropagation(); apontar(); });
    apontar();
  }
  mostrar(ui.lista ?? aba.dataset.lista);
  filtrar();
}
