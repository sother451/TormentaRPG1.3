/**
 * Druida: Forma Selvagem, Sítio Sagrado e talentos da classe (site, classe Druida; dúvidas respondidas pelo usuário em 30/12/2026).
 *
 * - As formas marcadas ficam em xtal_escolhas da linha Forma Selvagem; Assumir a forma gasta um uso e liga todas de uma vez.
 * - Trocar as formas é outra ativação: gasta outro uso. Voltar ao normal não gasta.
 * - Armadura Natural e Guerreiro: SAB ou o nível de Druida, o menor. Guerreiro não vale no dano das magias.
 * - Planta e Forma Elemental juntas: só dois ataques de pancada, com o dano maior.
 * - SAB da Astúcia sobe CD e dano, não PM nem usos por dia (motor.mjs, passageiros).
 * - Regeneração Selvagem não acumula com ela mesma, e soma com as outras curas aceleradas do próprio Druida.
 * - Coração Selvagem não acumula com Perfeição dos Animais: os dois são da mesma fonte.
 * O que está em andamento fica em xtal_estado da linha Forma Selvagem (JSON, só o que não está vazio):
 *   on = transformado; f = [formas ativas]; v = escolhas das formas ativas; ast, res, tam, el = escolhas para a próxima vez (DES/SAB,
 *   FOR/CON, ±1 e ±2, agua/ar/fogo/terra); cmp = o companheiro também se transforma (Avatar dos Deuses); rg = rodadas da Regeneração;
 *   past, pres, ptam = escolhas das formas permanentes (Forma Fluida, do Metamorfo); rf = rodadas da Resiliência Feral; esp = id da magia de Convocar Espíritos.
 * O Metamorfo usa o mesmo motor, com a lista, o nível e os pré-requisitos dele; o que é só dele está em metamorfo.mjs.
 * Puro (testável em Node).
 */
import { ehForma, emForma, estadoDoDruida, FORMA, FORMA_DO_METAMORFO, formaDeMetamorfo, linhaDaForma } from "./forma.mjs";
import { slug } from "./texto.mjs";

export { ehForma, emForma, estadoDoDruida, FORMA, formaDeMetamorfo, linhaDaForma };
const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
export const SITIO = "druida:sitio-sagrado", ESPIRITO = "druida:convocar-espirito";
export const temTalentoDeDruida = (system, chave) => linhas(system).some(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave);
const tem = temTalentoDeDruida;
const temHabilidade = (system, concedido) => linhas(system).some(([, t]) => t.xtal_concedido === concedido);
const nivelEm = (system, classe) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === classe)?.xclasse_nivel);
export const nivelDeDruida = (system) => nivelEm(system, "druida");
/** Nível na classe dona da Forma Selvagem. */
export const nivelDaForma = (system) => nivelEm(system, formaDeMetamorfo(system) ? "metamorfo" : "druida");
/** "natureza", "divindade" ou "" (sem a habilidade, ou falta escolher). */
export function vinculoDoDruida(system) {
  const l = linhas(system).find(([, t]) => t.xtal_concedido === SITIO)?.[1];
  return ["natureza", "divindade"].find((v) => String(l?.xtal_escolhas ?? "").split("|").map(slug).includes(v)) ?? "";
}

/* ---------- Formas ---------- */

/** slug → [nome, nível de Druida]. */
const FORMAS_DO_DRUIDA = {
  "armadura-natural": ["Armadura Natural", 3], "agarrar-instantaneo": ["Agarrar Instantâneo", 3], "bote": ["Bote", 3], "guerreiro": ["Guerreiro", 3], "garras-e-presas": ["Garras e Presas", 3],
  "mobilidade-ambiental": ["Mobilidade Ambiental", 3], "instintos-apurados": ["Instintos Apurados", 3], "mudanca-de-tamanho": ["Mudança de Tamanho", 3],
  "astucia": ["Astúcia", 7], "feerico": ["Feérico", 7], "planta": ["Planta", 7], "teia": ["Teia", 7], "veneno": ["Veneno", 7], "resiliencia": ["Resiliência", 7], "voar": ["Voar", 7],
  "forma-elemental": ["Forma Elemental", 20]
};
/** slug → [nome, nível de Metamorfo, forma que precisa estar ativa]. */
const FORMAS_DO_METAMORFO = {
  "armadura-natural": ["Armadura Natural", 1], "regeneracao": ["Regeneração", 1, "armadura-natural"], "espinhos": ["Espinhos", 1, "armadura-natural"],
  "bote": ["Bote", 1], "dilacerar": ["Dilacerar", 1, "bote"], "pernas-poderosas": ["Pernas Poderosas", 1, "bote"], "guerreiro": ["Guerreiro", 1],
  "garras-e-presas": ["Garras e Presas", 1], "presas-perfurantes": ["Presas Perfurantes", 1, "garras-e-presas"], "tirar-bocados": ["Tirar Bocados", 1],
  "mobilidade-ambiental": ["Mobilidade Ambiental", 1], "perseguidor": ["Perseguidor", 1, "mobilidade-ambiental"],
  "instintos-apurados": ["Instintos Apurados", 1], "instintos-sobrenaturais": ["Instintos Sobrenaturais", 1, "instintos-apurados"], "mudanca-de-tamanho": ["Mudança de Tamanho", 1],
  "agarrar-instantaneo": ["Agarrar Instantâneo", 7], "constricao": ["Constrição", 7, "agarrar-instantaneo"], "titanico": ["Titânico", 7, "constricao"],
  "ferrao": ["Ferrão", 7], "bico": ["Bico", 7], "astucia": ["Astúcia", 7], "evasao-da-floresta": ["Evasão da Floresta", 7, "astucia"], "planta": ["Planta", 7], "esporos": ["Esporos", 7, "planta"],
  "teia": ["Teia", 7], "veneno": ["Veneno", 7], "resiliencia": ["Resiliência", 7], "voar": ["Voar", 7], "investida-aerea": ["Investida Aérea", 7, "voar"], "pisotear": ["Pisotear", 7], "lebre": ["Lebre", 7],
  "forma-elemental": ["Forma Elemental", 20]
};
/** Os nomes são os mesmos nas duas classes. */
export const FORMAS = { ...FORMAS_DO_METAMORFO, ...FORMAS_DO_DRUIDA };
const formasDaClasse = (system) => (formaDeMetamorfo(system) ? FORMAS_DO_METAMORFO : FORMAS_DO_DRUIDA);
/** Forma que precisa estar junto com esta, ou "". */
export const formaExigida = (system, forma) => formasDaClasse(system)[forma]?.[2] ?? "";
/** Tira as formas que ficaram sem a que elas pedem. */
function comExigidas(system, lista, junto = []) {
  const fica = lista.filter((k) => { const pede = formaExigida(system, k); return !pede || lista.includes(pede) || junto.includes(pede); });
  return fica.length === lista.length ? fica : comExigidas(system, fica, junto);
}
/** Forma Fluida (Metamorfo): duas formas sempre ativas, fora do limite, mesmo sem se transformar. */
export function formasPermanentes(system) {
  const linha = formaDeMetamorfo(system) && tem(system, "forma-fluida") ? linhas(system).find(([, t]) => !t.xtal_concedido && slug(t.nome) === "forma-fluida")?.[1] : null;
  return linha ? comExigidas(system, [...new Set(String(linha.xtal_escolhas ?? "").split("|").map(slug))].filter((k) => k !== "forma-elemental" && FORMAS_DO_METAMORFO[k]).slice(0, 2)) : [];
}
export const semLimiteDeFormas = (system) => tem(system, "elementalista");
export const quantasFormas = (system) => (formaDeMetamorfo(system) ? (semLimiteDeFormas(system) ? 15 : Math.min(10, Math.ceil(nivelDaForma(system) / 2))) : semLimiteDeFormas(system) ? 8 : nivelDeDruida(system) < 3 ? 0 : 1 + marcos(nivelDeDruida(system), [7, 11, 15, 19]));
export const formasPossiveis = (system) => Object.entries(formasDaClasse(system)).filter(([k, [, nivel]]) => (k === "forma-elemental" ? semLimiteDeFormas(system) : nivelDaForma(system) >= nivel) && !formasPermanentes(system).includes(k)).map(([k]) => k);
/** Formas marcadas para a próxima transformação. */
export function formasMarcadas(system) {
  const pode = formasPossiveis(system);
  const marcadas = [...new Set(String(linhaDaForma(system)?.[1].xtal_escolhas ?? "").split("|").map(slug))].filter((k) => pode.includes(k));
  return comExigidas(system, marcadas.slice(0, quantasFormas(system)), formasPermanentes(system));
}
export const formasAtivas = (system) => [...new Set([...formasPermanentes(system), ...(emForma(system) ? estadoDoDruida(system).f ?? [] : [])])];
export const formaAtiva = (system, forma) => formasAtivas(system).includes(forma);
const ativa = (system, forma) => formasAtivas(system).includes(forma);
export const superior = (system) => nivelDaForma(system) >= 11;

export const ELEMENTOS = {
  agua: { nome: "Água", imune: "frio", desloca: { nado: 27 }, notas: ["Corpo Amorfo: atravessa qualquer barreira que não seja hermeticamente fechada.", "Quem começa o seu turno agarrado por você pode ser engolido: sufoca, sofre o dano de pancada em cada turno e escapa com um teste de manobra.", "Vórtice, na água: Reflexos contra a CD das suas magias, ou fica agarrado e sofre a pancada em cada turno. Nele você não ataca."] },
  ar: { nome: "Ar", imune: "sônico", desloca: { voo: 30 }, notas: ["Controle do ar: aura de 9m com cobertura total contra projéteis; inimigos nela têm −2 em ataque e dano.", "Muralha de vento: cria uma, como a magia de mesmo nome.", "Vendaval: derruba todos a até 3m e causa o dano de uma pancada; Reflexos reduz à metade e evita a queda."] },
  fogo: { nome: "Fogo", imune: "fogo", terra: 18, notas: ["Calor Vulcânico: inimigos a até 9m têm −4 em testes de resistência.", "Aura de Calor: quem usa armadura de metal a até 9m tem −2 na CA."] },
  terra: { nome: "Terra", terra: 18, notas: ["Tremores: inimigos a até 9m têm −1 na CA e nos ataques."] }
};
/** Escolha que cada forma pede: campo do estado, rótulo e opções. */
const ESCOLHA = {
  "astucia": () => ["ast", "Astúcia", [["DES", "Destreza"], ["SAB", "Sabedoria"]]],
  "resiliencia": () => ["res", "Resiliência", [["FOR", "Força"], ["CON", "Constituição"]]],
  "mudanca-de-tamanho": (s) => ["tam", "Tamanho", [["1", "um maior"], ...(superior(s) ? [["2", "dois maiores"]] : []), ["-1", "um menor"], ...(superior(s) ? [["-2", "dois menores"]] : [])]],
  "forma-elemental": () => ["el", "Elemento", Object.entries(ELEMENTOS).map(([k, e]) => [k, e.nome])]
};
const CAMPOS = ["ast", "res", "tam", "el"], FORMA_DO_CAMPO = { ast: "astucia", res: "resiliencia", tam: "mudanca-de-tamanho", el: "forma-elemental" };
/** Campos dos menus; com "p" na frente, os das formas permanentes. */
export const CAMPOS_DO_DRUIDA = [...CAMPOS, "past", "pres", "ptam"];
/** Escolhas das formas marcadas: { valores: { ast: "DES" }, faltam: ["Astúcia"] }. */
export function escolhasDasFormas(system) {
  const e = estadoDoDruida(system), valores = {}, faltam = [];
  for (const k of formasMarcadas(system)) {
    if (!ESCOLHA[k]) continue;
    const [campo, rotulo, opcoes] = ESCOLHA[k](system), valor = String(e[campo] ?? "");
    if (opcoes.some(([v]) => v === valor)) valores[campo] = valor; else faltam.push(rotulo);
  }
  return { valores, faltam };
}
export const escolhida = (system, campo) => (formasPermanentes(system).includes(FORMA_DO_CAMPO[campo]) ? String(estadoDoDruida(system)[`p${campo}`] ?? "") : emForma(system) ? estadoDoDruida(system).v?.[campo] ?? "" : "");
export const elemento = (system) => (ativa(system, "forma-elemental") ? ELEMENTOS[escolhida(system, "el")] ?? null : null);
/** As formas marcadas são as que já estão ativas? */
export function mesmasFormas(system) {
  const e = estadoDoDruida(system), marcadas = formasMarcadas(system), { valores } = escolhasDasFormas(system);
  return Boolean(e.on) && [...marcadas].sort().join() === [...(e.f ?? [])].sort().join() && CAMPOS.every((c) => (valores[c] ?? "") === (e.v?.[c] ?? ""));
}

/* ---------- Tamanho ---------- */

/** Do Mínimo ao maior: o ajuste do campo Tamanho da ficha (CA e ataque). */
const AJUSTES = [8, 4, 2, 1, 0, -1, -2, -4, -8], NOMES = ["Ínfimo", "Diminuto", "Mínimo", "Pequeno", "Médio", "Grande", "Enorme", "Descomunal", "Colossal"], FURTIVIDADE = [16, 12, 8, 4, 0, -4, -8, -12, -16];
const DADOS = ["1", "1d4", "1d6", "1d8", "1d10", "1d12", "2d8", "2d10", "2d12", "4d8"];
export const passosDeTamanho = (system) => (ativa(system, "mudanca-de-tamanho") ? inteiro(escolhida(system, "tam")) : 0);
/** Aspecto da Natureza (Metamorfo, 14º): uma categoria para sempre; com Forma Fluida, três, que ligam e desligam (ff). */
export function passosDoAspecto(system) {
  const linha = linhas(system).find(([, t]) => t.xtal_concedido === "metamorfo:aspecto-natureza")?.[1];
  if (tem(system, "forma-fluida")) return Math.sign(inteiro(estadoDoDruida(system).ff)) * 3;
  return /Aumentar/.test(linha?.xtal_escolhas ?? "") ? 1 : /Diminuir/.test(linha?.xtal_escolhas ?? "") ? -1 : 0;
}
/** passos: o que vale para dados de dano e manobras. O Aspecto muda o tamanho normal só com a parte boa; a forma muda a partir dele, com tudo. */
export function tamanhoDaForma(system) {
  const cabe = (n) => Math.max(0, Math.min(AJUSTES.length - 1, n)), antes = Math.max(0, AJUSTES.indexOf(inteiro(system.tamanho))), normal = cabe(antes + passosDoAspecto(system)), agora = cabe(normal + passosDeTamanho(system));
  const muda = (tabela) => Math.max(0, tabela[normal] - tabela[antes]) + tabela[agora] - tabela[normal], passos = Math.max(0, normal - antes) + agora - normal;
  return { nome: NOMES[agora], normal: NOMES[normal], mudou: agora !== antes, categorias: antes - 4 + passos, passos, ajuste: muda(AJUSTES), furtividade: muda(FURTIVIDADE) };
}
/** Tabela de dano por tamanho da Wiki; dado fora dela fica igual. */
export function dadoPorTamanho(dado, passos) {
  const n = DADOS.indexOf(String(dado ?? "").replace(/\s+/g, "").replace(/^d/i, "1d").toLowerCase());
  return n < 0 ? String(dado ?? "") : DADOS[Math.max(0, Math.min(DADOS.length - 1, n + passos))];
}

/* ---------- O que as formas dão ---------- */

/** Linhas de Modificadores (o mesmo formato de modificadoresDosItens). */
export function modificadoresDaForma(system) {
  const saida = new Map(), e = estadoDoDruida(system), nivel = nivelDaForma(system), alto = superior(system) ? 6 : 4;
  if (!linhaDaForma(system)) return saida;
  const por = (forma, nome, tipo, extra, mais = {}) => { if (tipo && (extra || mais.hab)) { const origem = `forma:${forma}#${slug(tipo)}`; saida.set(origem, { origem, nome, tipo, hab: "0", extra, situacional: false, escolha: null, fonte: "Classe", ...mais }); } };
  if (ativa(system, "armadura-natural")) por("armadura-natural", "Forma Selvagem: Armadura Natural", "CA", 0, { hab: "@{sab_mod}", teto: nivel });
  if (ativa(system, "guerreiro")) for (const alvo of ["Ataques", "Dano CaC", "Dano Dis"]) por("guerreiro", "Forma Selvagem: Guerreiro", alvo, 0, { hab: "@{sab_mod}", teto: nivel });
  if (ativa(system, "instintos-apurados")) por("instintos-apurados", "Forma Selvagem: Instintos Apurados", "Percepçao", 4);
  if (ativa(system, "astucia")) por("astucia", "Forma Selvagem: Astúcia", escolhida(system, "ast"), alto);
  if (ativa(system, "resiliencia")) por("resiliencia", "Forma Selvagem: Resiliência", escolhida(system, "res"), alto);
  // "+6 de Constituição independente de seu nível", por uma rodada, com ou sem a forma
  if (inteiro(e.rf)) por("resiliencia-feral", "Resiliência Feral", "CON", 6);
  const t = tamanhoDaForma(system);
  if (t.mudou) {
    for (const alvo of ["CA", "Ataques", "Toques"]) por("tamanho", `${formaDeMetamorfo(system) ? "Metamorfo" : "Forma Selvagem"}: tamanho ${t.nome}`, alvo, t.ajuste, { fonte: "" });
    por("tamanho", `${formaDeMetamorfo(system) ? "Metamorfo" : "Forma Selvagem"}: tamanho ${t.nome}`, "Furtividade", t.furtividade, { fonte: "" });
  }
  const el = elemento(system), base = parseFloat(String(system.deslocamento_valor ?? "0").replace(",", ".")) || 0;
  if (el?.terra > base) por("elemental", `Forma Elemental: ${el.nome}`, "Deslocamento", el.terra - base, { fonte: "" });
  if (tem(system, "coracao-selvagem")) {
    for (const a of ["FOR", "DES", "CON", "INT", "SAB", "CAR"]) por("coracao-selvagem", "Coração Selvagem: Perfeição dos Animais", a, 4, { fonte: "Magia" });
    por("coracao-selvagem", "Coração Selvagem: Resistência a Magia Maior (situacional: contra magia)", "Resistencias", 8, { fonte: "Magia", situacional: true });
  }
  return saida;
}

/** RD e imunidades: [{ nome, efeitos }]. */
export function defesasDaForma(system) {
  const imune = (...tipos) => tipos.map((tipo) => ({ grupo: "imune", tipo })), saida = [], el = elemento(system);
  if (ativa(system, "planta")) saida.push({ nome: "Planta", efeitos: imune("sono", "paralisia", "atordoamento") });
  // Terra: "RD igual ao dobro do seu nível", no lugar da 10 (vale a maior)
  if (el) saida.push({ nome: `Forma Elemental: ${el.nome}`, efeitos: [{ grupo: "rd", tipo: "mágica", valor: el === ELEMENTOS.terra ? 2 * nivelDaForma(system) : 10 }, ...imune("atordoamento", "paralisia", "sono", "venenos", ...(el.imune ? [el.imune] : []))] });
  return saida;
}

/** Voo, natação e escalada das formas: [{ nome, desloca }]. */
export function deslocamentosDaForma(system) {
  const saida = [], el = elemento(system);
  if (ativa(system, "mobilidade-ambiental")) saida.push({ nome: "Mobilidade Ambiental", desloca: { nado: superior(system) ? 18 : 12, escalada: superior(system) ? 18 : 12 } });
  if (ativa(system, "voar")) saida.push({ nome: "Voar", desloca: { voo: superior(system) ? 12 : 9 } });
  if (el?.desloca) saida.push({ nome: `Forma Elemental: ${el.nome}`, desloca: el.desloca });
  return saida;
}
/** Instinto Feral: 3m em todo deslocamento que o personagem tem (o de terra já é uma linha de Modificadores). */
export const passoFeral = (system) => (temHabilidade(system, "druida:instinto-feral") && nivelDeDruida(system) >= 10 ? 3 : 0);

/** Armas naturais das formas, com o dado do tamanho Médio: [chave, nome, dado, margem, multiplicador]. */
export function naturaisDasFormas(system) {
  const alto = superior(system), saida = [];
  if (ativa(system, "garras-e-presas")) saida.push(["garras", "Garras", alto ? "1d8" : "1d4"], ["mordida", "Mordida", alto ? "1d10" : "1d6"]);
  if (ativa(system, "ferrao")) saida.push(["ferrao", "Ferrão", "1d8"]);
  if (ativa(system, "bico")) saida.push(["bico", "Bico", "1d8", 19, 3]);
  if (ativa(system, "planta") || elemento(system)) saida.push(["pancada", "Pancada", ativa(system, "planta") && alto ? "1d10" : "1d6"]);
  return saida;
}
/** Põe e tira da aba Ataques as armas naturais das formas ativas. */
export function sincronizacaoDasFormas(system, { novoId, apagar }) {
  const update = {}, { categorias } = tamanhoDaForma(system), desejadas = new Map(naturaisDasFormas(system).map(([k, nome, dado, critico = 20, mult = 2]) => [`forma:${k}`, { nome, dado: dadoPorTamanho(dado, categorias), critico, mult }]));
  let ordem = Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0));
  for (const [id, a] of Object.entries(system.rep_arma ?? {})) {
    const origem = String(a.xarma_origem ?? "");
    if (!origem.startsWith("forma:")) continue;
    const quer = desejadas.get(origem);
    if (!quer) { Object.assign(update, apagar("system.rep_arma", id)); continue; }
    if (a.xarma_dano !== quer.dado) update[`system.rep_arma.${id}.xarma_dano`] = quer.dado;
    desejadas.delete(origem);
  }
  for (const [origem, { nome, dado, critico, mult }] of desejadas) update[`system.rep_arma.${novoId()}`] = { xarma_origem: origem, xarma_nome: nome, xarma_tipo: "@{ataque_cac}", xarma_dano: dado, xarma_habilidade: "@{for_mod}", xarma_critico: critico, xarma_multiplicador: mult, xarma_municao: "0", ordem: ++ordem };
  return update;
}

/** O que as formas somam no ataque com esta arma: { dado, somas: [[fonte, ataque, dano, nome]], texto }. */
export function efeitosDoDruida(system, arma, { natural = false, desarmado = false, cac = true, dado = "" } = {}) {
  const s = { dado: "", somas: [], texto: "" };
  if (!emForma(system) && !formaDeMetamorfo(system)) return s;
  const cd = formaDeMetamorfo(system) ? " CD [[10 + @{meio_nivel} + @{sab_mod}]]" : "", instantaneo = formaDeMetamorfo(system) ? "no primeiro acerto da rodada" : "se acertar";
  const daForma = String(arma?.xarma_origem ?? "").startsWith("forma:"), pancada = arma?.xarma_origem === "forma:pancada", { passos } = tamanhoDaForma(system), el = elemento(system);
  // As da forma já entram com o dado do tamanho novo
  if (natural && !daForma && passos) s.dado = dadoPorTamanho(dado, passos);
  if (natural && tem(system, "selvageria")) s.somas.push(["Talento de Classe", 3, 3, "Selvageria +3"]);
  if (natural && ativa(system, "veneno")) s.texto += `{{Veneno=se acertar, Fortitude CD [[10 + @{meio_nivel} + @{con_mod}]] ou ${superior(system) ? "2d2" : "1d2"} de dano em Constituição}}`;
  if (cac && (natural || desarmado) && ativa(system, "agarrar-instantaneo")) s.texto += `{{Agarrar Instantâneo=${instantaneo}, pode começar a agarrar como ação livre${superior(system) && !cd ? ", com +4" : ""}}}`;
  if (pancada && el === ELEMENTOS.agua) s.texto += "{{Água=se acertar, pode começar a agarrar como ação livre}}";
  if (pancada && el === ELEMENTOS.terra) s.texto += `{{Terra=se acertar, pode começar a derrubar como ação livre. Quem já está caído: Fortitude${cd} ou atordoado por 1d4 rodadas}}`;
  if (el === ELEMENTOS.fogo) s.texto += `{{Fogo=no fim do seu turno, quem foi atingido testa Destreza${cd} (CD +1 por golpe a mais) ou fica em chamas: 1d6 por rodada. Quem já está em chamas explode: 6d6 de fogo em 6m, Reflexos${cd} reduz à metade}}`;
  return s;
}
/** Manobras: categorias que a forma muda, e o +4 de Agarrar Instantâneo. */
export const manobraNaForma = (system, manobra) => ({ passos: tamanhoDaForma(system).passos, agarrar: manobra === "Agarrar" && !formaDeMetamorfo(system) && superior(system) && ativa(system, "agarrar-instantaneo") ? 4 : 0 });

/* ---------- Magias ---------- */

/** Antes do 5º nível (Magia Natural), nada de magias na forma. */
export const semMagiaNaForma = (system) => emForma(system) && !formaDeMetamorfo(system) && !temHabilidade(system, "druida:magia-natural");
/** Ajustes da janela Lançar: { autos, opcoes }. m = dados da magia; druida = é magia da classe. */
export function ajustesDoDruida(system, m, { druida = false, dano = false, fixa = false, estende = false, pessoal = false } = {}) {
  const autos = [], opcoes = [], forma = emForma(system), divindade = vinculoDoDruida(system) === "divindade";
  if (!linhaDaForma(system) && !nivelDeDruida(system)) return { autos, opcoes };
  if (forma && divindade && druida) autos.push({ id: "sitio", nome: "Sítio Sagrado, na forma", cd: 2, fonte: "Classe" });
  if (druida && temHabilidade(system, "druida:balanca-natural")) {
    if (!forma) autos.push({ id: "balanca", nome: "Balança Natural", reduz: 1 });
    else if (estende) opcoes.push({ id: "balanca", nome: "Balança Natural", marcado: pessoal, nota: "magia em você: duração dobrada" });
  }
  if (forma && divindade && dano && druida) opcoes.push({ id: "fisico", nome: "Dano físico (Sítio Sagrado)", nota: "corte, esmagamento ou perfuração: sofre RD, mas não RE nem resistência à magia" });
  if (divindade && dano && tem(system, "equilibrio")) autos.push({ id: "equilibrio", nome: "Equilíbrio", nota: "se o dano for físico, ignora até 10 de RD" });
  if (m.cura && !fixa) {
    if (!forma && tem(system, "recomposicao")) autos.push({ id: "recomposicao", nome: "Recomposição", maximizar: true, nota: "cura no máximo" });
    if (ativa(system, "feerico") && superior(system)) opcoes.push({ id: "feerico", nome: "Feérico", maximizar: true, nota: "cura em você: no máximo" });
  }
  return { autos, opcoes };
}
/** O que o Druida soma ao chat da magia de cura. */
export const chatDaCura = (system, ciclo) => (tem(system, "crescimento-excessivo") && ciclo > 0 ? `{{Crescimento Excessivo=o aliado curado ganha cura acelerada ${ciclo} por uma rodada (não soma com outra igual, vale a maior)}}` : "");
/** Feérico: metade do que curou em outra criatura. */
export const curaDoFeerico = (system, total) => (ativa(system, "feerico") ? Math.floor(total / 2) : 0);

/* ---------- Cura acelerada, rodadas e dia ---------- */

export const valorDaRegeneracao = (system) => (tem(system, "regeneracao-selvagem") ? [3, 6, 10][marcos(nivelDeDruida(system), [12, 20])] : 0);
export const curaDaRegeneracao = (system) => (inteiro(estadoDoDruida(system).rg) ? { nome: "Regeneração Selvagem", valor: valorDaRegeneracao(system) } : null);
/** Recomposição: na forma (ou na da Resiliência Feral), a cura acelerada entra toda de uma vez. */
export const curaNaHora = (system) => tem(system, "recomposicao") && (emForma(system) || inteiro(estadoDoDruida(system).rf) > 0);

/** Estado depois de Assumir a forma (ou de trocar as formas). */
export const assumirForma = (system) => ({ ...estadoDoDruida(system), on: true, f: formasMarcadas(system), v: escolhasDasFormas(system).valores });
export const voltarAoNormal = (system) => ({ ...estadoDoDruida(system), on: false, f: null, v: null });
/** Início do turno, depois da cura: { estado, terminou }. */
export function rodadaDoDruida(system) {
  const e = estadoDoDruida(system), rg = Math.max(0, inteiro(e.rg) - 1), rf = Math.max(0, inteiro(e.rf) - 1);
  return { estado: { ...e, rg, rf }, terminou: [...(inteiro(e.rg) && !rg ? ["Regeneração Selvagem"] : []), ...(inteiro(e.rf) && !rf ? ["Resiliência Feral"] : [])] };
}
export const RESERVAS_DO_DRUIDA = {
  [FORMA]: { nome: "Usos por dia", porDia: true, regra: (c) => ({ maximo: "max(0, 1+@{sab_permanente})", inicial: Math.max(0, 1 + (c.mods.sab ?? 0)) }) },
  [FORMA_DO_METAMORFO]: { nome: "Usos por dia", porDia: true, regra: (c) => ({ maximo: "max(0, 1+@{sab_permanente})", inicial: Math.max(0, 1 + (c.mods.sab ?? 0)) }) },
  [ESPIRITO]: { nome: "Usos por dia", porDia: true, regra: () => ({ maximo: "1", inicial: 1 }) },
  "talento:recomposicao-rapida": { nome: "Usos por dia", porDia: true, regra: () => ({ maximo: "1", inicial: 1 }) },
  "talento:resiliencia-feral": { nome: "Usos por dia", porDia: true, regra: () => ({ maximo: "3", inicial: 3 }) }
};
export const quantasDaRecomposicao = (system) => [1, 2, Infinity][marcos(nivelDaForma(system), [12, 20])];

/* ---------- Quadro da aba Ataques ---------- */

/** Uma linha curta do que cada forma ativa dá. */
function resumoDaForma(system, k, { sab, con, meioNivel }) {
  const alto = superior(system), n = Math.max(0, Math.min(sab, nivelDaForma(system))), el = elemento(system), t = tamanhoDaForma(system), fera = formaDeMetamorfo(system);
  return {
    "armadura-natural": `CA +${n}`, "guerreiro": `ataque e dano com armas +${n}`, "agarrar-instantaneo": `ao acertar, pode agarrar como ação livre${fera ? ", uma vez por rodada" : alto ? " com +4" : ""}`, "bote": "na investida, ataca com todas as armas naturais",
    "garras-e-presas": "duas garras e uma mordida, em Armas", "mobilidade-ambiental": `natação e escalada ${alto ? 18 : 12}m`, "instintos-apurados": `Percepção +4, faro e visão na penumbra${alto ? ", no escuro e térmica" : ""}`,
    "mudanca-de-tamanho": `tamanho ${t.nome}`, "astucia": `${escolhida(system, "ast")} +${alto ? 6 : 4}`, "resiliencia": `${escolhida(system, "res")} +${alto ? 6 : 4}`, "voar": `voo ${alto ? 12 : 9}m`,
    "feerico": `curar outra criatura devolve metade a você${alto ? "; cura em você sai no máximo" : ""}`, "planta": "duas pancadas, em Armas; imune a sono, paralisia e atordoamento", "teia": "botão Teia, até 18m",
    "veneno": `ataque natural: Fortitude CD ${10 + meioNivel + con} ou ${alto ? "2d2" : "1d2"} em CON`, "forma-elemental": el ? `${el.nome}, RD ${el === ELEMENTOS.terra ? 2 * nivelDaForma(system) : 10}, duas pancadas` : "",
    "regeneracao": `cura acelerada ${Math.max(0, sab)}, no começo do seu turno`, "espinhos": `quem acerta você corpo a corpo sofre ${n} de dano`, "dilacerar": "duas garras no mesmo alvo na rodada: botão Dilacerar", "pernas-poderosas": "deslocamento +6m",
    "presas-perfurantes": `ataque natural: Fortitude CD ${10 + meioNivel + con} ou ${alto ? "2d2" : "1d2"} em FOR`, "tirar-bocados": "ataques naturais: margem de ameaça e multiplicador +1", "perseguidor": "respira embaixo d'água e tem percepção às cegas 18m",
    "instintos-sobrenaturais": "não pode ser surpreendido", "constricao": "no início do seu turno, fere quem você agarra: botão Constrição", "titanico": "agarra e mantém duas criaturas ao mesmo tempo", "ferrao": "ferrão, em Armas", "bico": "bico, em Armas",
    "evasao-da-floresta": "passou em Reflexos que reduz à metade: não sofre dano", "esporos": "criaturas adjacentes têm 20% de chance de errar os ataques, menos as que não dependem da visão", "investida-aerea": "voando, na investida: botão Investida Aérea",
    "pisotear": "passa por cima de criaturas duas ou mais categorias menores: botão Pisotear", "lebre": "Atletismo e Acrobacia +10; passa por criaturas de uma ou mais categorias acima"
  }[k] ?? "";
}
/** Contexto do template ataques.hbs; null = não tem Forma Selvagem nem companheiro. */
export function quadroDoDruida(system, { sab = 0, con = 0, meioNivel = 0 } = {}) {
  const linha = linhaDaForma(system);
  if (!linha) return null;
  const e = estadoDoDruida(system), livre = semLimiteDeFormas(system), usos = inteiro(linha[1].usos_atual), on = emForma(system), marcadas = formasMarcadas(system), vagas = quantasFormas(system), { valores, faltam } = escolhasDasFormas(system);
  const doDia = (chave) => { const l = linhas(system).find(([, t]) => (t.xtal_concedido ? t.xtal_concedido === chave : `talento:${slug(t.nome)}` === chave)); const n = inteiro(l?.[1].usos_atual); return { resta: String(n), falta: n <= 0 }; };
  const habilidades = [], por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); }, natureza = vinculoDoDruida(system) === "natureza";
  por(on, "Passar por animal", "enganar", "Enganação +10, contra a Percepção de quem olha");
  por(ativa(system, "teia"), "Teia", "teia", "Ação padrão: toque à distância a até 18m; imobiliza");
  por(!formaDeMetamorfo(system), "Empatia Selvagem", "empatia", "Diplomacia + SAB com animais");
  por(natureza, "Empatia, mesma espécie", "empatia:especie", "Diplomacia + SAB, e +4 por ser da espécie do seu companheiro");
  por(tem(system, "recomposicao-rapida"), "Recomposição Rápida", "recompor", "Reação, só na forma: livra de condições", { ...doDia("talento:recomposicao-rapida"), ...(on ? {} : { falta: true }) });
  por(tem(system, "resiliencia-feral"), "Resiliência Feral", "feral", "Reação a um ataque: CON +6 por uma rodada, com ou sem a forma", doDia("talento:resiliencia-feral"));
  por(tem(system, "lider-da-matilha"), "Líder da Matilha", "lider", "Aliados marcados no mapa, a até 6m, recebem o Instinto Feral");
  const magia = String(system.rep_magias9?.[e.esp]?.xmagias_nome ?? "");
  if (temHabilidade(system, ESPIRITO)) por(true, magia || "Criar Convocar Espíritos", "espirito", magia ? "Convocar Espíritos: lança a sua magia, uma vez por dia e sem preparar" : "Cria a linha da sua magia de 10º ciclo na aba Magias", magia ? doDia(ESPIRITO) : {});
  const menus = marcadas.filter((k) => ESCOLHA[k]).map((k) => { const [campo, rotulo, opcoes] = ESCOLHA[k](system); return { campo, rotulo, falta: !valores[campo], opcoes: opcoes.map(([v, t]) => ({ v, t, sel: v === valores[campo] })) }; });
  for (const k of formasPermanentes(system).filter((x) => ESCOLHA[x])) { const [campo, rotulo, opcoes] = ESCOLHA[k](system), valor = String(e[`p${campo}`] ?? ""); menus.push({ campo: `p${campo}`, rotulo: `${rotulo} (permanente)`, falta: !opcoes.some(([v]) => v === valor), opcoes: opcoes.map(([v, t]) => ({ v, t, sel: v === valor })) }); }
  const el = elemento(system), feral = inteiro(e.rf), rg = inteiro(e.rg), ativos = [];
  if (rg) ativos.push({ nome: "Regeneração Selvagem", resumo: `cura acelerada ${valorDaRegeneracao(system)}`, rodadas: rg });
  if (feral) ativos.push({ nome: "Resiliência Feral", resumo: "CON +6", rodadas: feral });
  const muda = on && !mesmasFormas(system);
  return { id: linha[0], on, livre, usos: String(usos), umUso: usos === 1, falta: !livre && usos <= 0, feitas: marcadas.length, vagas, faltam: faltam.join(", "), semForma: !marcadas.length, muda,
    formas: formasPossiveis(system).map((k) => ({ acao: `forma:${k}`, nome: FORMAS[k][0], marcada: marcadas.includes(k), ativa: ativa(system, k), trava: !marcadas.includes(k) && formaExigida(system, k) && !marcadas.includes(formaExigida(system, k)) && !formasPermanentes(system).includes(formaExigida(system, k)) ? FORMAS[formaExigida(system, k)][0] : "" })), menus,
    resumo: formasAtivas(system).map((k) => ({ nome: FORMAS[k]?.[0] ?? k, texto: resumoDaForma(system, k, { sab, con, meioNivel }) })), elemento: el ? { nome: el.nome, notas: el.notas } : null,
    coracao: tem(system, "coracao-selvagem") ? { magias: String(linhas(system).find(([, t]) => slug(t.nome) === "coracao-selvagem")?.[1].xtal_textos ?? "").split("|").filter(Boolean) } : null,
    feral: nivelDeDruida(system) >= 10, companheiro: natureza && tem(system, "avatar-dos-deuses") ? { ativo: Boolean(e.cmp) } : null, semMagia: semMagiaNaForma(system), habilidades, ativos, conta: Boolean(rg || feral) };
}
