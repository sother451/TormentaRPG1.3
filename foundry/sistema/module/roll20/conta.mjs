/**
 * "Como foi calculado": cada parcela de uma rolagem (dado, metade do nível, atributo, treino, cada modificador...) e de
 * onde ela veio, para o jogador e o mestre conferirem a conta na mensagem do chat.
 *
 * A macro é expandida com marcas invisíveis em volta do valor de cada campo (FichaRoll20.expandir com `marcar`): a conta
 * sai da mesma fórmula que foi rolada, e não de uma segunda conta à parte. Se a soma das parcelas não bater com o total
 * (sintaxe que este leitor não entende), aparece só a fórmula. Puro (testável em Node).
 */
const INICIO = "\u0002", MEIO = "\u0003", FIM = "\u0004";
const ATRIBUTOS = { for: "Força", des: "Destreza", con: "Constituição", int: "Inteligência", sab: "Sabedoria", car: "Carisma" };
const NOMES = {
  meio_nivel: "Metade do nível", magia_cd_nivel: "Metade do nível", dano_magia_nivel: "Metade do nível", nivel: "Nível", bba: "BBA", tamanho: "Tamanho",
  furtividade_tamanho: "Tamanho", pericia_treinada: "Perícia treinada", armadura_penalidade_total: "Penalidade de armadura e escudo", conhecimento_geral: "Conhecimento como treinado (nível inteiro)", magia_cd: "Base",
  xarma_dano: "Dano da arma", xarma_ataque: "Ataque da arma", xarma_extra: "Extra da arma", xmagias_dano: "Dano da magia",
  xatuacao_valor: "Bônus da especialidade", xconhecimento_valor: "Bônus da especialidade", xoficio_valor: "Bônus da especialidade",
  ...Object.fromEntries(Object.entries(ATRIBUTOS).map(([a, nome]) => [`${a}_mod`, nome]))
};
/** Aparecem mesmo quando valem 0: ajudam a ver que entraram na conta. */
const SEMPRE = new Set(["Metade do nível", "Nível", ...Object.values(ATRIBUTOS)]);

const escapar = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const chave = (nome) => String(nome).toLowerCase().replace(/-/g, "_");
const sinal = (n) => (n < 0 ? `−${numero(-n)}` : `+${numero(n)}`);
const numero = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

/** Marca o valor de um campo da ficha. */
export const marcarCampo = (nome, valor) => `${INICIO}${chave(nome)}${MEIO}${valor}${FIM}`;
/** Dá nome a um pedaço da fórmula que não vem de um campo (bônus de talento somado na hora). */
export const comNome = (nome, valor) => `${INICIO}=${String(nome).replace(/[\u0000-\u0006{}[\]@]/g, " ")}${MEIO}${valor}${FIM}`;
export const semMarcas = (texto) => String(texto).replace(/\u0002[^\u0003]*\u0003|\u0004/g, "");

/** Texto sem as marcas e, para cada letra, os campos em volta dela (do mais de fora ao mais de dentro). */
function lerMarcas(marcado) {
  let texto = "";
  const pilhas = [];
  let pilha = [];
  for (let i = 0; i < marcado.length; i++) {
    const c = marcado[i];
    if (c === INICIO) {
      const fim = marcado.indexOf(MEIO, i);
      pilha = [...pilha, marcado.slice(i + 1, fim)];
      i = fim;
    } else if (c === FIM) pilha = pilha.slice(0, -1);
    else { texto += c; pilhas.push(pilha); }
  }
  return { texto, pilhas };
}

/* -------------------------------------------------------------------------------------------- */
/*  Leitura da fórmula: { t: num | dado | rolagem | soma | prod | func, i, f, ... }               */
/* -------------------------------------------------------------------------------------------- */

const FUNCOES = { floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs, min: Math.min, max: Math.max };

function ler({ texto: s, pilhas }) {
  let p = 0, dados = 0;
  const erro = () => { throw new Error(`Fórmula não lida: ${s}`); };
  const espacos = () => { while (/\s/.test(s[p] ?? "")) p++; };
  const casa = (re) => re.exec(s.slice(p))?.[0];
  function primario() {
    espacos();
    const i = p;
    // "-1" que é o valor de um campo: número negativo, e não uma subtração
    const negativo = casa(/^-\d*\.?\d+(?![\d.]*d\d)/);
    if (negativo && pilhas[p] === pilhas[p + 1]) { p += negativo.length; return { t: "num", v: Number(negativo), i, f: p }; }
    if (s[p] === "-") { p++; const no = primario(); return { t: "soma", itens: [{ s: -1, no }], i, f: p }; }
    if (s[p] === "+") { p++; return primario(); }
    if (s[p] === "(") { p++; const no = soma(); espacos(); if (s[p] !== ")") erro(); p++; return no; }
    const interna = casa(/^\u0000\d+\u0000/);
    if (interna) { p += interna.length; return { t: "rolagem", n: Number(interna.slice(1, -1)), i, f: p }; }
    const dado = casa(/^\d*d\d+(?:(?:cs|cf|min|max|kh|kl|dh|dl|[krdx])[<>=]*-?\d*)*/i);
    if (dado) { p += dado.length; return { t: "dado", texto: dado.replace(/c[sf][<>=]*-?\d+/gi, ""), n: dados++, i, f: p }; }
    const num = casa(/^\d*\.?\d+/);
    if (num) { p += num.length; return { t: "num", v: Number(num), i, f: p }; }
    const nome = casa(/^[a-z]+/i)?.toLowerCase();
    if (!FUNCOES[nome]) erro();
    p += nome.length; espacos();
    if (s[p] !== "(") erro();
    const args = [];
    do { p++; args.push(soma()); espacos(); } while (s[p] === ",");
    if (s[p] !== ")") erro();
    p++;
    return { t: "func", nome, args, i, f: p };
  }
  const lista = (t, ops, proximo) => () => {
    espacos();
    const i = p, itens = [{ op: ops[0], no: proximo() }];
    for (espacos(); ops.includes(s[p] ?? " "); espacos()) { const op = s[p++]; itens.push({ op, no: proximo() }); }
    if (itens.length === 1) return itens[0].no;
    return { t, itens: t === "soma" ? itens.map(({ op, no }) => ({ s: op === "-" ? -1 : 1, no })) : itens, i, f: itens.at(-1).no.f };
  };
  const produto = lista("prod", ["*", "/", "%"], primario);
  const soma = lista("soma", ["+", "-"], produto);
  const no = soma();
  espacos();
  if (p < s.length) erro();
  return { no, dados };
}

const filhos = (no) => no.args ?? no.itens?.map((x) => x.no) ?? [];
const temDado = (no) => no.t === "dado" || filhos(no).some(temDado);

function valorDe(no, ctx) {
  if (no.t === "num") return no.v;
  if (no.t === "dado") return ctx.dados[no.n].total;
  if (no.t === "rolagem") return ctx.anteriores[no.n].total;
  if (no.t === "func") return FUNCOES[no.nome](...no.args.map((a) => valorDe(a, ctx)));
  if (no.t === "soma") return no.itens.reduce((t, x) => t + x.s * valorDe(x.no, ctx), 0);
  return no.itens.slice(1).reduce((t, x) => { const v = valorDe(x.no, ctx); return x.op === "*" ? t * v : x.op === "/" ? t / v : t % v; }, valorDe(no.itens[0].no, ctx));
}

/* -------------------------------------------------------------------------------------------- */
/*  Parcelas                                                                                      */
/* -------------------------------------------------------------------------------------------- */

const doTemporario = (c) => /_temp$/.test(c);
const rotuloDoCampo = (c) => (c.startsWith("=") ? c.slice(1) : NOMES[c] ?? (doTemporario(c) ? "Temporário" : ""));

/** Nome da parcela: o campo mais de dentro que a envolve inteira; senão, um campo conhecido de algum pedaço dela. */
function nomear(no, { texto, pilhas }) {
  const letras = [];
  for (let k = no.i; k < no.f; k++) if (/[^\s()]/.test(texto[k])) letras.push(pilhas[k]);
  const comum = letras.length ? letras[0].filter((c, k) => letras.every((x) => x[k] === c)) : [];
  const outros = comum.findLast((c) => c.endsWith("_outros"));
  if (outros) return { outros };
  const inteiro = [...comum].reverse().map((c) => (c === "magia_cd" && no.t !== "num" ? "" : rotuloDoCampo(c))).find(Boolean);
  if (inteiro) return { nome: inteiro };
  const todos = [...new Set(letras.flat())];
  if (todos.some((c) => c.endsWith("_sem_treino"))) return { nome: "Bônus de perícia não treinada" };
  if (todos.includes("pericia_treinada") && todos.some((c) => /^x\w+_treinada$/.test(c))) return { nome: "Sem treino nesta especialidade" };
  return { nome: ["conhecimento_geral", "pericia_treinada", "armadura_penalidade_total"].filter((c) => todos.includes(c)).map((c) => NOMES[c])[0] ?? (no.t === "num" ? "Valor fixo" : "") };
}

/** "(5 + 3) * 2" com os resultados já no lugar dos dados. */
const porExtenso = (no, ctx) => ctx.texto.slice(no.i, no.f).replace(/\u0000(\d+)\u0000/g, (_, n) => ctx.anteriores[n].total).replace(/floor/g, "").replace(/\*/g, "×").replace(/\//g, "÷").trim();

/**
 * Parcelas de uma rolagem.
 * @param {string} marcado       fórmula com as marcas (rolagens internas como \u0000n\u0000)
 * @param {{total, formula, naturais?, dados?: {total, resultados}[]}} rolagem
 * @param {{anteriores?: object[], origens?: (campo: string) => {nome, valor}[], arma?: boolean}} opcoes
 * @returns {{parcelas: {nome, valor, dado?: boolean}[], passos: string[], total}|{formula, total}}
 */
export function contaDaRolagem(marcado, rolagem, { anteriores = [], origens = () => [], arma = false } = {}) {
  const soFormula = { formula: rolagem.formula, total: rolagem.total };
  try {
    const lido = lerMarcas(marcado);
    let { no, dados: quantos } = ler(lido);
    const naturais = rolagem.naturais ?? [];
    // Sem o detalhe de cada dado: só dá para saber quando há um dado só
    const dados = rolagem.dados ?? (quantos === 1 ? [{ total: naturais.reduce((s, n) => s + n, 0), resultados: naturais }] : []);
    if (dados.length !== quantos) return soFormula;
    const ctx = { ...lido, dados, anteriores };
    if (Math.abs(valorDe(no, ctx) - rolagem.total) > 0.001) return soFormula;
    // O que muda a soma inteira (crítico, Potencializar) vai para o fim: "× 2"
    const passos = [];
    for (;;) {
      if (no.t === "func" && no.nome === "floor" && temDado(no)) { passos.unshift("arredonda para baixo"); [no] = no.args; continue; }
      if (no.t !== "prod" || no.itens.some((x) => x.op === "%")) break;
      const grandes = no.itens.filter((x) => temDado(x.no) || x.no.t === "soma");
      if (grandes.length !== 1 || grandes[0].op !== "*" || !(temDado(grandes[0].no) || arma)) break;
      const fatores = no.itens.filter((x) => x !== grandes[0]).map((x) => ({ op: x.op, v: valorDe(x.no, ctx), critico: arma || x.no.t === "rolagem" })).filter((x) => x.v !== 1);
      passos.unshift(...fatores.map((x) => `${x.op === "/" ? "÷" : "×"} ${numero(x.v)}${x.critico ? " (acerto crítico)" : ""}`));
      no = grandes[0].no;
    }
    const linhas = [];
    const somar = (nome, valor) => {
      const ja = linhas.find((l) => l.nome === nome && !l.dado);
      if (ja) { ja.valor += valor; ja.vezes++; } else linhas.push({ nome, valor, vezes: 1 });
    };
    const andar = (x, s) => {
      if (x.t === "soma") return x.itens.forEach((y) => andar(y.no, s * y.s));
      // Só uma parte multiplica no crítico (dados extras ficam de fora): cada parcela já aparece multiplicada
      if (x.t === "prod" && x.itens.length === 2 && x.itens.every((y) => y.op === "*") && x.itens.filter((y) => y.no.t === "rolagem").length === 1) {
        const [vezes, resto] = x.itens[0].no.t === "rolagem" ? x.itens : [x.itens[1], x.itens[0]], v = valorDe(vezes.no, ctx);
        if (v !== 1) passos.unshift(`acerto crítico × ${numero(v)}, já nas parcelas (menos nos dados extras)`);
        return andar(resto.no, s * v);
      }
      const valor = s * valorDe(x, ctx);
      if (x.t === "dado") {
        const { resultados = [] } = dados[x.n];
        // Dado de material ou encantamento da arma: "Fogo 1d6"
        const dono = arma ? ctx.pilhas[x.i].findLast((c) => c.startsWith("="))?.slice(1) : "";
        return linhas.push({ nome: `${dono ? `${dono} ` : ""}${x.texto}${resultados.length > 1 ? ` (${resultados.join(", ")})` : ""}`, valor, dado: true });
      }
      const { nome, outros } = nomear(x, ctx);
      if (outros) {
        const partes = origens(outros);
        for (const o of partes) somar(o.nome, s * o.valor);
        return somar("Outros", valor - s * partes.reduce((t, o) => t + o.valor, 0));
      }
      return somar(nome || (x.t === "rolagem" ? "Outra rolagem" : porExtenso(x, ctx)), valor);
    };
    andar(no, 1);
    return { total: rolagem.total, passos,
      parcelas: linhas.filter((l) => l.dado || l.valor !== 0 || (l.vezes === 1 && SEMPRE.has(l.nome))).map(({ nome, valor, dado }) => ({ nome, valor, ...(dado ? { dado } : {}) })) };
  } catch {
    return soFormula;
  }
}

/** Vale mostrar? Um número solto (usos restantes, Extra 0) não tem conta. */
const temConta = (c) => (c.formula !== undefined ? /d\d/i.test(c.formula) : c.parcelas.some((p) => p.dado) || c.parcelas.length > 1);

/** Bloco recolhido do fim da mensagem. contas: [{ rotulo, ...contaDaRolagem }] ("" = nada para mostrar). */
export function htmlDaConta(contas) {
  const boas = contas.filter(temConta);
  if (!boas.length) return "";
  const daParcela = (p) => linha(p.nome, p.dado && p.valor >= 0 ? numero(p.valor) : sinal(p.valor));
  const linha = (nome, valor, classe = "") => `<tr${classe ? ` class="${classe}"` : ""}><td>${escapar(nome)}</td><td>${escapar(valor)}</td></tr>`;
  return `<details class="t13-conta"><summary>Como foi calculado</summary><table>${boas.map((c) => `<tr><th colspan="2">${escapar(c.rotulo || "Resultado")}</th></tr>`
    + (c.formula !== undefined ? linha(c.formula, "") : c.parcelas.map(daParcela).join("") + c.passos.map((p) => linha(p, "")).join("")) + linha("Total", numero(c.total), "t13-conta-total")).join("")}</table></details>`;
}
