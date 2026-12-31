/**
 * Pré-requisitos de talentos: o texto do compêndio ("4º nível, Destreza 14, Ataque Poderoso") vira condições
 * conferidas na ficha.
 *
 * Cada condição dá:
 * - true: cumprida;
 * - false: não cumprida (o talento fica bloqueado);
 * - null: a ficha não tem como saber ("Autorização do Narrador", "saber usar a arma escolhida"...): o talento
 *   fica liberado, com o aviso "confira".
 * O talento está liberado se nenhuma condição deu false.
 *
 * O que é conferido: nível de personagem e de classe, atributos (total), BBA (na 1.3, é o nível de personagem),
 * perícias treinadas, talentos e habilidades de classe da ficha (com a escolha entre parênteses), raça, tamanho,
 * tendência, reino da divindade (Devoto da Justiça),
 * proficiências (Usar Armas/Armaduras/Escudos: talentos adicionais das classes ou linhas de talento), conjuração
 * (reservas de PM e magias da ficha), contagem de talentos da Tormenta e metamágicos.
 *
 * Particularidade dos dados: alguns pré-requisitos têm um trecho depois de ";" que veio do talento vizinho na
 * extração (ex.: Mestre em Arma "…; 10º Nível, Pisotear"). Só o trecho antes do ";" vale; o resto vira "confira".
 * Puro (testável em Node).
 */
import { escolhasDaLinhaEmSlug, identificarTalento } from "./bonus-talentos.mjs";
import { proficienciasDoTalento, proficienciasDoTexto } from "./armadura.mjs";
import { especialidadesTreinadas } from "./pericias.mjs";
import { chaveDaRaca } from "./racas.mjs";
import { maiorNivelDeMagia } from "./magias.mjs";
import { devotosComObrigacoes, reinoDe, REINOS, tendenciaDoReino } from "./reinos.mjs";

const sem = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const slug = (t) => sem(t).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** "Elfos do Mar" e "Elfo-do-Mar" ficam iguais: palavras sem o "s" do plural. */
const raiz = (t) => slug(t).split("-").map((p) => (p.length > 3 ? p.replace(/s$/, "") : p)).join("-");

const ATRIBUTOS = { forca: "for", destreza: "des", constituicao: "con", inteligencia: "int", sabedoria: "sab", carisma: "car" };
const PERICIAS = ["acrobacia", "adestrar-animais", "atletismo", "atuacao", "cavalgar", "conhecimento", "curar", "diplomacia",
  "enganacao", "furtividade", "identificar-magia", "iniciativa", "intimidacao", "intuicao", "ladinagem", "jogatina",
  "meditacao", "obter-informacao", "oficio", "percepcao", "sobrevivencia"];
const ALIAS_PERICIA = { cura: "curar", "identificar-magias": "identificar-magia", "obter-informacoes": "obter-informacao" };
/** Chave de talento tolerante a gênero/plural ("Fintar Aprimorado" = "Fintar Aprimorada"). */
const solta = (chave) => chave.split("-").map((w) => (w.length > 4 ? w.replace(/[ao]s?$/, "") : w)).join("-");
const NUMEROS = { um: 1, uma: 1, outro: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5 };

const ordenadas = (secao) => Object.entries(secao ?? {}).sort(([, a], [, b]) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";

/**
 * O que a ficha tem, para conferir pré-requisitos.
 * @param {object} system  system._source
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {{talentos: object[], classes: object[]}} catalogo  montarCatalogo
 * @param {Record<string, object>} [racas]  data/racas-indice.json (nomes e texto das raças)
 * @param {boolean} [opcoes.mestre]  quem confere é o mestre ("Autorização do Narrador" fica liberada)
 */
export function contextoDaFicha(system, ficha, catalogo, racas = {}, { mestre = false } = {}) {
  const talentos = ordenadas(system.rep_talento).filter(([, t]) => !t.xtal_opcao).map(([, t]) => ({ ...identificarTalento(t.nome), escolhas: escolhasDaLinhaEmSlug(t), nome: String(t.nome ?? ""),
    concedido: String(t.xtal_concedido ?? "") }));
  const classes = ordenadas(system.rep_class).map(([, l]) => {
    const s = slug(l.xclass_nome);
    const dados = catalogo.classes.find((c) => c.id === s || slug(c.nome) === s)
      ?? catalogo.classes.find((c) => s && (c.id.startsWith(`${s}-`) || s.startsWith(`${c.id}-`))) ?? null;
    return { id: dados?.id ?? s, nome: dados?.nome ?? String(l.xclass_nome ?? ""), nivel: Number(l.xclasse_nivel) || 0, dados };
  });
  // Proficiências: talentos adicionais da primeira classe (na multiclasse, o talento adicional escolhido da classe
  // nova vira uma linha de talento: "Usar Armas Marciais") e linhas de talento.
  const proficiencias = new Set();
  for (const p of proficienciasDoTexto(classes[0]?.dados?.talentosAdicionais ?? "")) proficiencias.add(p);
  for (const t of talentos) for (const p of [...proficienciasDoTexto(t.nome), ...proficienciasDoTalento(t.nome)]) proficiencias.add(p);
  const grupoDe = new Map(catalogo.talentos.map((t) => [slug(t.nome), t]));
  const magias = [];
  for (let c = 0; c <= 9; c++) for (const m of Object.values(system[`rep_magias${c}`] ?? {})) magias.push({ ciclo: c, procedencia: m.xmagias_procedencia });
  const pms = Object.values(system.rep_pms ?? {});
  return {
    nivel: ficha.numero("nivel"),
    atributos: Object.fromEntries(Object.values(ATRIBUTOS).map((a) => [a, ficha.numero(a)])),
    // Atributo nulo: não compra mais talento que peça esse atributo, mas não perde os que já tem (naFicha) e
    // ainda compra os da Tormenta com Carisma nulo (daTormenta: Identidade Fraca faz parte da progressão do Algoz e da Bruxa)
    nulos: new Set(Object.keys(ficha.nulos ?? {})),
    treinadas: new Set(PERICIAS.filter((p) => marcado(system[`${p.replace(/-/g, "_")}_treinada`]))),
    especialidades: Object.fromEntries(["atuacao", "conhecimento", "oficio"].map((p) => [p, especialidadesTreinadas(system, p).map(slug).filter(Boolean)])),
    talentos,
    classes,
    proficiencias,
    tormenta: talentos.filter((t) => grupoDe.get(t.chave)?.categoria === "tormenta").length,
    metamagicos: talentos.filter((t) => grupoDe.get(t.chave)?.grupo === "Metamágicos").length,
    raca: chaveDaRaca(system.raca),
    // Traços (Faro, Asas, Arma natural...): texto da raça, nomes e descrições das linhas de talento/habilidade
    tracos: slug([
      Object.entries(racas).find(([nome]) => chaveDaRaca(nome) === chaveDaRaca(system.raca))?.[1]?.texto ?? "",
      ...Object.values(system.rep_talento ?? {}).flatMap((t) => [t.nome, t.descricao])
    ].join(" ")),
    mestre,
    racas: new Set(Object.keys(racas).map(chaveDaRaca)),
    tamanho: Number(system.tamanho) || 0,
    tendencia: String(system.tendencia ?? "N"),
    reino: slug(reinoDe(system.divindade) || system.divindade),
    // Golpes, posturas, gritos... (opcoes-de-classe.mjs): os da ficha e todos os que existem
    opcoes: new Set(Object.values(system.rep_talento ?? {}).filter((t) => t.xtal_opcao).map((t) => slug(t.nome))),
    opcoesCatalogo: new Set(Object.values(catalogo.opcoes ?? {}).flatMap((listas) => Object.values(listas).flat()).map((o) => slug(o.nome))),
    segueObrigacoes: devotosComObrigacoes(system).length > 0,
    conjurador: {
      algum: pms.length > 0 || magias.length > 0,
      arcana: pms.some((p) => p.xpm_tradicao === "Arcana") || magias.some((m) => m.procedencia === "Arcana"),
      divina: pms.some((p) => p.xpm_tradicao === "Divina") || magias.some((m) => m.procedencia === "Divina"),
      maxCiclo: Math.max(maiorNivelDeMagia(system) ?? -1, ...magias.map((m) => m.ciclo))
    },
    catalogo: new Set(catalogo.talentos.map((t) => solta(slug(t.nome))))
  };
}

/**
 * A ficha como era no nível de personagem `n`, para as escolhas daquele nível: níveis de classe, talentos ganhos depois,
 * habilidades de classe e ciclos de magia que ainda não existiam. Na multiclasse a ficha não guarda a ordem dos níveis:
 * vale o máximo que cada classe podia ter (a primeira desde o 1º nível, as outras a partir do 2º).
 */
function sistemaNoNivel(system, catalogo, n) {
  const linhas = ordenadas(system.rep_class);
  const niveis = linhas.map(([id, l], i) => [id, { ...l, xclasse_nivel: Math.min(Number(l.xclasse_nivel) || 0, i ? n - 1 : n) }]).filter(([, l]) => l.xclasse_nivel > 0);
  const classes = niveis.map(([, l]) => ({ s: slug(l.xclass_nome), nivel: l.xclasse_nivel }))
    .map((c) => ({ ...c, dados: catalogo.classes.find((x) => x.id === c.s || slug(x.nome) === c.s) })).map((c) => ({ ...c, id: c.dados?.id ?? c.s }));
  const daClasse = (id) => classes.find((c) => c.id === id);
  const todas = new Set(catalogo.classes.map((c) => c.id));
  const jaTinha = (t) => {
    const doNivel = Number(/^n(\d+)-/.exec(t.xtal_vaga ?? "")?.[1]) || 0;
    if (doNivel) return doNivel <= n;
    const [classe, hab] = String(t.xtal_concedido || t.xtal_opcao || "").split(":");
    if (!todas.has(classe)) return true;
    const c = daClasse(classe);
    if (!c) return false;
    if (t.xtal_opcao) return (Number(/-(\d+)(?:-[a-z][a-z-]*)?-\d+$/.exec(t.xtal_vaga ?? "")?.[1]) || 0) <= c.nivel;
    const h = c.dados?.habilidades.find((x) => x.id === hab);
    const desde = h && c.dados.tabela.find((l) => l.habilidades.some((x) => slug(x).startsWith(slug(h.nome))))?.nivel;
    return !desde || desde <= c.nivel;
  };
  const antes = { ...system, rep_class: Object.fromEntries(niveis),
    rep_talento: Object.fromEntries(Object.entries(system.rep_talento ?? {}).filter(([, t]) => jaTinha(t))),
    rep_pms: Object.fromEntries(Object.entries(system.rep_pms ?? {}).filter(([, l]) => !todas.has(l.xpm_classe) || daClasse(l.xpm_classe))) };
  // Magias que só vieram com os níveis de depois
  if (maiorNivelDeMagia(system) !== null) for (let c = (maiorNivelDeMagia(antes) ?? -1) + 1; c <= 9; c++) antes[`rep_magias${c}`] = {};
  return antes;
}

/**
 * Conferência de pré-requisitos da ficha: (texto, { naFicha, daTormenta, noNivel }) => conferirPrerequisitos(...).
 * noNivel: confere como no nível em que a escolha foi ganha (o talento do 1º nível não pode exigir o 4º).
 */
export function conferenciaDaFicha(system, ficha, catalogo, racas = {}, { mestre = false } = {}) {
  const agora = contextoDaFicha(system, ficha, catalogo, racas, { mestre });
  const porNivel = new Map();
  const noNivel = (n) => {
    if (!n || n >= agora.nivel) return agora;
    if (!porNivel.has(n)) {
      const ctx = contextoDaFicha(sistemaNoNivel(system, catalogo, n), ficha, catalogo, racas, { mestre });
      let ganhos = {};
      try { ganhos = JSON.parse(system.xprog_atributos || "{}") ?? {}; } catch { ganhos = {}; }
      const atributos = { ...ctx.atributos };
      for (const [nivel, a] of Object.entries(ganhos)) { const k = String(a).toLowerCase(); if (Number(nivel) > n && k in atributos) atributos[k]--; }
      porNivel.set(n, { ...ctx, nivel: n, atributos });
    }
    return porNivel.get(n);
  };
  return (texto, opcoes = {}) => conferirPrerequisitos(texto, noNivel(opcoes.noNivel), opcoes);
}

/* -------------------------------------------------------------------------------------------- */

const ou = (resultados) => (resultados.some((r) => r === true) ? true : resultados.some((r) => r === null) ? null : false);
const todos = (resultados) => (resultados.some((r) => r === false) ? false : resultados.some((r) => r === null) ? null : true);

function temTalento(ctx, texto) {
  const { chave, escolhas } = identificarTalento(texto);
  const linhas = ctx.talentos.filter((t) => solta(t.chave) === solta(chave) || (t.concedido && solta(t.concedido.split(":").pop()) === solta(chave)));
  if (!linhas.length) return false;
  const pedidas = escolhas.filter((e) => !/^qualquer|^arma-escolhida|^a-escolhida/.test(e));
  if (!pedidas.length) return true;
  // Escolha pedida ("Foco em Perícia (Percepção)"): alguma linha com a mesma escolha.
  const escolhidas = linhas.flatMap((l) => l.escolhas); // o mesmo talento adquirido mais de uma vez soma as escolhas
  if (pedidas.every((p) => escolhidas.some((e) => raiz(e).startsWith(raiz(p)) || raiz(p).startsWith(raiz(e))))) return true;
  return linhas.some((l) => !l.escolhas.length) ? null : false;
}

function pericia(ctx, nome) {
  const s = slug(nome.replace(/\(.*?\)/g, ""));
  const p = ALIAS_PERICIA[s] ?? s;
  if (!PERICIAS.includes(p)) return null;
  if (!ctx.treinadas.has(p)) return false;
  const sub = slug((/\(([^)]*)\)/.exec(nome) ?? [])[1] ?? "");
  if (sub && ctx.especialidades[p]?.length) return ctx.especialidades[p].some((o) => o.includes(sub) || sub.includes(o)) ? true : null;
  return true;
}

function ehRaca(ctx, token) {
  const r = chaveDaRaca(token);
  return [...ctx.racas].some((x) => x === r || x.startsWith(`${r}-`) && r.split("-").length > 1)
    ? r : null;
}

/**
 * Uma condição do texto.
 * @returns {{texto, ok: boolean|null, nota?: string}}
 */
function condicao(ctx, original) {
  const texto = original.trim().replace(/\.+$/, "").trim();
  const t = sem(texto);
  const r = (ok, nota) => ({ texto, ok, ...(nota ? { nota } : {}) });
  if (!t || t === "nenhum" || t === "nenhuma") return null;
  if (/\(opcional\)/.test(t)) return null;

  // Escolas de Combate: "Golpe Degolar", "Postura Passo do Touro", "Ataque em Arco"
  const opcao = [t, t.replace(/^(golpe|postura)\s+/, "")].map(slug).find((x) => ctx.opcoesCatalogo?.has(x));
  if (opcao && (/^(golpe|postura)\s/.test(t) || !ctx.catalogo.has(solta(opcao)))) return r(ctx.opcoes.has(opcao));
  // Nível de personagem / de classe
  let m = /^(\d+)\s*[ºo°]?\s*nivel(?: de personagem)?$/.exec(t);
  if (m) return r(ctx.nivel >= Number(m[1]));
  m = /^(\d+)\s*[ºo°]?\s*nivel (?:de|na classe) (.+)$/.exec(t);
  if (m) {
    const c = ctx.classes.find((x) => slug(x.nome) === slug(m[2]) || x.id === slug(m[2]) || slug(x.nome).startsWith(slug(m[2]))
      // "Geomante (Naturalista)": os talentos dela pedem nível de Naturalista
      || [x.nome, x.dados?.nome].some((nome) => slug(/\(([^)]*)\)/.exec(nome ?? "")?.[1]) === slug(m[2])));
    return r(Boolean(c) && c.nivel >= Number(m[1]));
  }
  // BBA
  m = /^(?:bba|bonus base de ataque)\s*:?\s*\+?(\d+)$/.exec(t);
  if (m) return r(ctx.nivel >= Number(m[1]));
  // Atributos: "Destreza 14", "Inteligência ou Sabedoria 16", "Carisma 7 ou menos"
  m = /^((?:forca|destreza|constituicao|inteligencia|sabedoria|carisma)(?:\s+ou\s+(?:forca|destreza|constituicao|inteligencia|sabedoria|carisma))*)\s+(\d+)(\s+ou menos)?$/.exec(t);
  if (m) {
    const pedidos = m[1].split(/\s+ou\s+/).map((a) => ATRIBUTOS[a]);
    if (pedidos.some((a) => ctx.nulos?.has(a) && (ctx.naFicha || (ctx.daTormenta && a === "car")))) return r(true);
    const valores = pedidos.filter((a) => !ctx.nulos?.has(a)).map((a) => ctx.atributos[a]);
    return r(m[3] ? valores.some((v) => v <= Number(m[2])) : valores.some((v) => v >= Number(m[2])));
  }
  // Perícias treinadas: "Treinado em Cura e Iniciativa", "Treinado em Ofício ou Sobrevivência"
  m = /^(?:treinado|treino|treinamento)\s+(?:em|na pericia)\s+(.+)$/.exec(texto.toLowerCase());
  if (m) {
    const resto = original.trim().replace(/^\S+\s+\S+\s+/, "").replace(/\.+$/, "");
    if (/\bou\b/i.test(resto)) return r(ou(resto.split(/\s+ou\s+/i).map((p) => pericia(ctx, p))));
    return r(todos(resto.split(/\s*,\s*|\s+e\s+/i).map((p) => pericia(ctx, p))));
  }
  // Reino da divindade: "Devoto da Justiça"
  m = /^devoto d(?:e|a|o|as|os) (.+)$/.exec(t);
  if (m) return r(Boolean(ctx.reino) && ctx.reino === slug(reinoDe(m[1]) || m[1]));
  // Tendência
  m = /^tendencia (nao )?(leal|caotica|bondosa|boa|maligna|maldosa|ma|neutra)$/.exec(t);
  if (m) {
    const tend = ctx.tendencia;
    const tem = { leal: tend[0] === "L", caotica: tend[0] === "C", bondosa: tend.endsWith("B"), boa: tend.endsWith("B"),
      maligna: tend.endsWith("M"), maldosa: tend.endsWith("M"), ma: tend.endsWith("M"), neutra: tend.includes("N") }[m[2]];
    return r(m[1] ? !tem : tem);
  }
  // Tamanho
  if (/^tamanho pequeno ou menor$/.test(t)) return r(ctx.tamanho >= 1);
  m = /^tamanho (minimo|pequeno|medio|grande|enorme)$/.exec(t);
  if (m) return r(ctx.tamanho === { minimo: 2, pequeno: 1, medio: 0, grande: -1, enorme: -2 }[m[1]]);
  // "Não Humano"
  m = /^nao (.+)$/.exec(t);
  if (m && ehRaca(ctx, m[1])) return r(ctx.raca !== chaveDaRaca(m[1]));
  // Classe conjuradora / que prepare magias
  if (/^(classe conjuradora|possuir uma classe que (prepare|lance|conjure) magias)$/.test(t)) return r(ctx.conjurador.algum ? true : false);
  // Talentos da Tormenta / metamágicos
  m = /^(um|uma|outro|dois|duas|tres|quatro|cinco)\s+(?:outros?\s+)?talentos? da tormenta(?: quaisquer)?$/.exec(t);
  if (m) return r(ctx.tormenta >= NUMEROS[m[1]]);
  if (/^qualquer talento metamagico$/.test(t)) return r(ctx.metamagicos > 0);
  // Conjuração
  m = /^capacidade de (?:lancar|conjurar) (?:pelo menos uma )?magias?(?: (arcanas?|divinas?))?(?: de (\d+)\s*[ºo°]? nivel)?$/.exec(t);
  if (m) {
    const c = ctx.conjurador;
    if (!c.algum) return r(false);
    if (m[1] && !(m[1].startsWith("arcan") ? c.arcana : c.divina)) return r(c.arcana || c.divina ? false : null);
    if (m[2] && c.maxCiclo < Number(m[2])) return r(c.maxCiclo < 0 ? null : false);
    return r(true);
  }
  // Positiva é de divindade Bondosa e negativa, de Maligna: Neutra fica de fora (mesa, 30/12/2026)
  if (/^habilidade de classe canalizar energia positiva\b.*negativa/.test(t)) {
    if (!ctx.talentos.some((tl) => slug(tl.nome).startsWith("canalizar-energia"))) return r(false);
    const fe = tendenciaDoReino(REINOS.find((x) => slug(x) === ctx.reino));
    return fe ? r(fe !== "Neutra", fe === "Neutra" ? "só divindade Bondosa ou Maligna" : undefined) : r(null, "escolha o reino em Devoto");
  }
  // Habilidade de classe
  m = /^habilidade de classe (.+)$/.exec(texto.toLowerCase());
  if (m) {
    const nomes = original.trim().replace(/^habilidade de classe\s+/i, "").replace(/\.+$/, "").split(/\s+ou\s+|\//i);
    return r(ou(nomes.map((n) => ctx.talentos.some((tl) => slug(tl.nome).startsWith(slug(n.replace(/\(.*?\)/g, "")))))));
  }
  // Proficiências: "Usar Escudo", "Usar Armas Marciais", "Usar Armaduras Leves"
  if (/^usar\s+(armaduras?|armas?|escudos?|venenos?)\b/.test(t)) {
    const pedidas = [...proficienciasDoTexto(texto)];
    if (!pedidas.length) return r(null, "confira");
    const tem = (p) => ctx.proficiencias.has(p) || (p.startsWith("armadura-") && ctx.proficiencias.has("armadura"))
      || (p.startsWith("arma-") && ctx.proficiencias.has("arma"));
    return r(pedidas.every(tem) ? true : ctx.classes.some((c) => c.dados) ? false : null);
  }
  if (/^(saber usar|saber utilizar|proficiencia)/.test(t)) return r(null, "confira");
  if (/^treinado na pericia escolhida$/.test(t)) return r(ctx.treinadas.size ? null : false, "confira");
  // Autorização do Narrador: só o mestre adiciona (para o mestre, fica "confira")
  if (/autorizacao do (narrador|mestre)/.test(t)) return ctx.mestre ? r(null, "com o mestre") : r(false, "só o mestre adiciona");
  if (/cumpridor|obrigacoes/.test(t)) return ctx.segueObrigacoes ? r(true) : r(null, "com o mestre");
  // Raça (uma ou várias: "Gnoll, Lefou, Orc ou Trog")
  const opcoesRaca = texto.split(/\s+ou\s+/i).map((x) => ehRaca(ctx, x));
  if (opcoesRaca.length && opcoesRaca.every(Boolean)) return r(opcoesRaca.some((x) => x === ctx.raca || ctx.raca.startsWith(`${x}-`) && x.split("-").length > 1));
  // Talento (ou habilidade de classe) pelo nome
  const nomes = texto.split(/\s+ou\s+/i);
  if (nomes.every((n) => ctx.catalogo.has(solta(slug(n.replace(/\(.*?\)/g, "")))))) return r(ou(nomes.map((n) => temTalento(ctx, n))));
  if (ctx.catalogo.has(solta(identificarTalento(texto).chave))) return r(temTalento(ctx, texto));
  // Alternativas de tipos diferentes: "Minotauro ou Força 18"
  if (/\s+ou\s+/i.test(texto) && !/\(/.test(texto)) {
    const partes = texto.split(/\s+ou\s+/i).map((x) => condicao(ctx, x)).filter(Boolean);
    if (partes.length > 1) return r(ou(partes.map((x) => x.ok)));
  }
  // Traço racial ou de talento ("Faro", "Asas", "Arma Natural (Chifres)"): achado no texto da raça ou das linhas
  // de talento → cumprido; não achado → "confira" (pode vir de outra fonte).
  if (traco(ctx, texto)) return r(true);
  return r(null, "confira");
}

/** O traço aparece no texto da raça ou das linhas de talento? (com a escolha: "Arma Natural (Chifres)") */
function traco(ctx, texto) {
  if (!ctx.tracos || texto.length > 40) return false;
  const base = slug(texto.replace(/\(.*?\)/g, " "));
  const escolha = slug((/\(([^)]*)\)/.exec(texto) ?? [])[1] ?? "");
  if (base.length < 3) return false;
  const tem = (p) => new RegExp(`(^|-)${p}(-|$)`).test(ctx.tracos);
  // "Arma natural" também aparece como "ataque natural" nas raças (Minotauro: "ataque natural de chifres")
  const achou = tem(base) || (base === "arma-natural" && tem("ataque-natural"));
  return achou && (!escolha || tem(escolha.replace(/s$/, "")) || tem(escolha));
}

/** Junta raças separadas por vírgula ("Elfo, Elfo-do-Mar, Elfo-do-Céu ou Meio-Elfo") num grupo "ou". */
function separar(ctx, trecho) {
  // Vírgulas fora de parênteses ("Especialização em Arma (Pistola, mosquete...)" fica inteiro)
  const partes = [];
  let atual = "", nivel = 0;
  for (const ch of trecho) {
    if (ch === "(") nivel++;
    if (ch === ")") nivel = Math.max(0, nivel - 1);
    if (ch === "," && nivel === 0) { partes.push(atual); atual = ""; } else atual += ch;
  }
  partes.push(atual);
  const saida = [];
  for (let p of partes.map((x) => x.trim()).filter(Boolean)) {
    const anterior = saida.at(-1);
    const todasRacas = (x) => x.split(/\s+ou\s+/i).every((y) => ehRaca(ctx, y));
    // ", ou X" continua a alternativa anterior
    if (anterior && /^ou\s+/i.test(p)) { saida[saida.length - 1] = `${anterior} ou ${p.replace(/^ou\s+/i, "")}`; continue; }
    if (anterior && todasRacas(p) && todasRacas(anterior)) saida[saida.length - 1] = `${anterior} ou ${p}`;
    else saida.push(p);
  }
  return saida;
}

/**
 * Confere o texto de pré-requisito.
 * @returns {{ok: boolean|null, itens: {texto, ok, nota?}[], falta: string[], confira: string[]}}
 */
export function conferirPrerequisitos(texto, contexto, { naFicha = false, daTormenta = false } = {}) {
  const ctx = { ...contexto, naFicha, daTormenta };
  const [principal, ...extra] = String(texto ?? "").split(";");
  const itens = separar(ctx, principal).map((p) => condicao(ctx, p)).filter(Boolean);
  for (const e of extra) if (e.trim()) itens.push({ texto: e.trim().replace(/\.+$/, ""), ok: null, nota: "confira" });
  const falta = itens.filter((i) => i.ok === false).map((i) => i.texto);
  const confira = itens.filter((i) => i.ok === null).map((i) => i.texto);
  return { ok: falta.length ? false : confira.length ? null : true, itens, falta, confira };
}
