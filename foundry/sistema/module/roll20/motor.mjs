/**
 * Motor da ficha do Roll20 dentro do Foundry, sem depender do Foundry (testável em Node).
 *
 * Funciona como o Roll20:
 * - cada campo tem um valor "bruto" (texto). @{nome} é trocado pelo valor bruto do campo,
 *   recursivamente; campos calculados guardam a fórmula original da ficha;
 * - os scripts da ficha (sheet workers) foram portados para JavaScript em `rodarScripts`;
 * - dentro de uma linha de seção repetível, @{campo} procura primeiro na própria linha.
 *
 * A tabela de campos (FICHA) é gerada pelo conversor a partir do HTML do Roll20.
 */
import { FICHA } from "./campos.mjs";
import { bonusDaRaca } from "./racas.mjs";
import { marcarCampo } from "./conta.mjs";
import { atributoNaCa, defesaDaFicha, resumoDaDefesa } from "./armadura.mjs";
import { intNasPericias } from "./ninja.mjs";
import { temMenteSelvagem } from "./forma.mjs";
import { bonusSemTreino, conhecimentoGeral } from "./sem-treino.mjs";
import { atributosNulos, temAnticarisma, viraLich } from "./atributos-nulos.mjs";

export const norm = (nome) => String(nome).toLowerCase().replace(/-/g, "_").replace(/\$/g, "s");
const ATRIBUTOS = ["for", "des", "con", "int", "sab", "car"];
const PERICIAS = ["acrobacia", "adestrar_animais", "atletismo", "atuacao", "cavalgar", "conhecimento", "curar",
  "diplomacia", "enganacao", "furtividade", "identificar_magia", "iniciativa", "intimidacao", "intuicao",
  "ladinagem", "jogatina", "meditacao", "obter_informacao", "oficio", "percepcao", "sobrevivencia"];
const REF = /@\{([^}]+)\}/g;
const MAX_PROFUNDIDADE = 40;

/* ------------------------------------------------------------------------------------------ */
/*  Aritmética segura (sem eval): números, + - * / %, parênteses, floor ceil round abs min max */
/* ------------------------------------------------------------------------------------------ */

const FUNCOES = { floor: Math.floor, ceil: Math.ceil, round: Math.round, abs: Math.abs, min: Math.min, max: Math.max };

export function avaliarAritmetica(expr) {
  const s = String(expr);
  let i = 0;
  const espacos = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const erro = () => { throw new Error(`Expressão inválida: ${s}`); };

  function primario() {
    espacos();
    const c = s[i];
    if (c === "(") { i++; const v = soma(); espacos(); if (s[i] !== ")") erro(); i++; return v; }
    if (c === "-") { i++; return -primario(); }
    if (c === "+") { i++; return primario(); }
    const num = /^\d*\.?\d+(?:e[+-]?\d+)?/i.exec(s.slice(i));
    if (num) { i += num[0].length; return Number(num[0]); }
    const nome = /^[a-z]+/i.exec(s.slice(i));
    if (nome && FUNCOES[nome[0].toLowerCase()]) {
      i += nome[0].length; espacos();
      if (s[i] !== "(") erro();
      i++;
      const args = [soma()];
      espacos();
      while (s[i] === ",") { i++; args.push(soma()); espacos(); }
      if (s[i] !== ")") erro();
      i++;
      return FUNCOES[nome[0].toLowerCase()](...args);
    }
    erro();
  }
  function produto() {
    let v = primario();
    for (;;) {
      espacos();
      const c = s[i];
      if (c === "*") { i++; v *= primario(); } else if (c === "/") { i++; v /= primario(); }
      else if (c === "%") { i++; v %= primario(); } else return v;
    }
  }
  function soma() {
    let v = produto();
    for (;;) {
      espacos();
      const c = s[i];
      if (c === "+") { i++; v += produto(); } else if (c === "-") { i++; v -= produto(); } else return v;
    }
  }
  const v = soma();
  espacos();
  if (i < s.length) erro();
  return v;
}

/** Converte como o parseInt/parseFloat do Roll20 (texto vazio ou inválido = 0). */
export const inteiro = (v) => parseInt(v, 10) || 0;
export const decimal = (v) => parseFloat(v) || 0;

/* ------------------------------------------------------------------------------------------ */
/*  Contexto: valores de um personagem                                                          */
/* ------------------------------------------------------------------------------------------ */

export class FichaRoll20 {
  /**
   * @param {object} fonte   system do ator (campos salvos e rep_<seção>)
   * @param {object} [opcoes]
   * @param {string} [opcoes.nome]        nome do personagem (@{character_name})
   * @param {boolean} [opcoes.filtrando]  filtro de magias ligado
   */
  constructor(fonte = {}, { nome = "", filtrando = false } = {}) {
    this.nome = nome;
    this.filtrando = filtrando;
    this.salvos = {};
    this.script = {};
    for (const [k, def] of Object.entries(FICHA.salvos)) this.salvos[k] = paraBruto(fonte[k], def);
    this.reps = {};
    for (const [secao, defs] of Object.entries(FICHA.repetiveis)) {
      const linhas = Object.entries(fonte[`rep_${secao}`] ?? {})
        .map(([id, dados]) => ({ id, secao, ordem: Number(dados?.ordem) || 0, dados: dados ?? {} }))
        .sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
      for (const l of linhas) {
        l.salvos = {};
        l.script = {};
        for (const [k, def] of Object.entries(defs.salvos)) l.salvos[k] = paraBruto(l.dados[k], def);
      }
      this.reps[secao] = linhas;
    }
    // Foundry: atributos nulos (contam como 10) e Anticarisma
    this.nulos = atributosNulos(fonte);
    this.lich = viraLich(fonte);
    this.anticarisma = temAnticarisma(fonte);
    this.defesa = defesaDaFicha(fonte);
    this.bonusSemTreino = bonusSemTreino(fonte);
    this.intNasPericias = intNasPericias(fonte);
    this.menteSelvagem = temMenteSelvagem(fonte) && !this.anticarisma;
    this.conhecimentoGeral = conhecimentoGeral(fonte);
    this._cache = new Map();
    this.rodarScripts();
  }

  /** Valor bruto (texto, como o Roll20 guarda) de um campo; undefined se não existe. */
  bruto(nome, linha = null) {
    const k = norm(nome);
    if (k === "character_name") return this.nome;
    if (linha) {
      if (k in linha.script) return linha.script[k];
      if (k in linha.salvos) return linha.salvos[k];
      const calc = FICHA.repetiveis[linha.secao]?.calculados;
      if (calc && k in calc) return calc[k];
    }
    if (k in this.script) return this.script[k];
    if (k in this.salvos) return this.salvos[k];
    if (k in FICHA.calculados) return FICHA.calculados[k];
    return undefined;
  }

  /**
   * Troca @{nome} pelo valor bruto, recursivamente (como o Roll20 faz ao rolar).
   * Dentro de rolagens [[ ]] (ou com `numerico`), campo vazio ou inexistente vira 0.
   * `marcar`: põe em volta de cada valor a marca do campo de onde ele veio (conta.mjs).
   */
  expandir(texto, linha = null, { numerico = false, marcar = false } = {}, profundidade = 0) {
    if (profundidade > MAX_PROFUNDIDADE) throw new Error("Referência circular entre campos da ficha");
    const s = String(texto ?? "");
    if (!s.includes("@{")) return s;
    let saida = "";
    let ultimo = 0;
    for (const m of s.matchAll(REF)) {
      const antes = s.slice(0, m.index);
      const dentroDeRolagem = numerico || contar(antes, "[[") > contar(antes, "]]");
      let v = this.bruto(m[1], linha);
      if (v === undefined || v === null || String(v).trim() === "") v = dentroDeRolagem ? "0" : "";
      v = this.expandir(String(v), linha, { numerico: dentroDeRolagem, marcar }, profundidade + 1);
      if (marcar) v = marcarCampo(m[1], v);
      saida += s.slice(ultimo, m.index) + v;
      ultimo = m.index + m[0].length;
    }
    return saida + s.slice(ultimo);
  }

  /** Valor final de um campo: número quando a fórmula é aritmética; senão o texto expandido. */
  valor(nome, linha = null) {
    const k = norm(nome);
    const chave = `${linha?.secao ?? ""}|${linha?.id ?? ""}|${k}`;
    if (this._cache.has(chave)) return this._cache.get(chave);
    const bruto = this.bruto(k, linha);
    let v;
    if (bruto === undefined) v = undefined;
    else {
      const texto = String(bruto);
      const ehFormula = texto.includes("@{") || /^[\s\d.+\-*/%()]*(?:(?:floor|ceil|round|abs|min|max)\(.*)?$/i.test(texto);
      if (ehFormula && texto.trim() !== "") {
        const expandido = this.expandir(texto, linha, { numerico: true });
        try { v = avaliarAritmetica(expandido); } catch { v = texto.includes("@{") ? this.expandir(texto, linha) : texto; }
      } else v = bruto;
    }
    this._cache.set(chave, v);
    return v;
  }

  /** Número de um campo (0 se não for numérico). */
  numero(nome, linha = null) {
    const v = this.valor(nome, linha);
    return typeof v === "number" && Number.isFinite(v) ? v : decimal(v);
  }

  /* ---------------------------------------------------------------------------------------- */
  /*  Scripts da ficha (sheet workers), na ordem em que dependem uns dos outros                 */
  /* ---------------------------------------------------------------------------------------- */

  rodarScripts() {
    this.scriptClasses();
    // Atributos e modificadores dependem um do outro ("Habilidades", "FOR"... somam em *_outros,
    // e um modificador pode usar o mod. de um atributo): repete até estabilizar.
    for (const alvo of FICHA.alvosDeModificador) this.script[alvo] = 0;
    for (let i = 0; i < 4; i++) {
      this.scriptAtributos();
      this.scriptModificadores();
    }
    this.scriptAtributos();
    this.scriptPm();
    // Conhecimento sem treino com nível + Inteligência: a fórmula já soma metade do nível, falta a outra
    this.script.conhecimento_geral = this.conhecimentoGeral ? Math.ceil(inteiro(this.script.nivel) / 2) : 0;
    this.scriptArmadura();
    this.scriptTamanho();
    this.scriptPeso();
    this.scriptFiltroDeMagias();
    this._cache.clear();
  }

  /** on("change:repeating_class"): nível, BBA e PV das classes. */
  scriptClasses() {
    let nivelTotal = 0, bbaTotal = 0, pvTotal = 0, multiclasse = 0;
    for (const l of this.reps.class ?? []) {
      multiclasse += 1;
      const nivel = inteiro(l.salvos.xclasse_nivel);
      const bba = decimal(l.salvos.xclasse_bba);
      const pv = inteiro(l.salvos.xclasse_pv);
      let pvClasse = 0;
      if (multiclasse === 1 && nivel !== 0) { pvTotal = pv * 3; pvClasse = pv * 3; }
      nivelTotal += nivel;
      bbaTotal += Math.floor(nivel * bba);
      pvTotal += nivel * pv;
      pvClasse += nivel * pv;
      l.script.xclasse_pvclasse = pvClasse;
    }
    // Ritual do Lich: 24 PV e mais 6 por nível seguinte, no lugar dos da classe
    if (this.lich) {
      pvTotal = nivelTotal ? 24 + 6 * (nivelTotal - 1) : 0;
      (this.reps.class ?? []).forEach((l, i) => { l.script.xclasse_pvclasse = 6 * inteiro(l.salvos.xclasse_nivel) + (i ? 0 : 18); });
    }
    Object.assign(this.script, { nivel: nivelTotal, bba: bbaTotal, pv_classes: pvTotal });
    this._cache.clear();
  }

  /** on("change:FOR_valor ..."): total e modificador = floor(total/2) - 5. */
  scriptAtributos() {
    for (const a of ATRIBUTOS) {
      const total = inteiro(this.salvos[`${a}_valor`]) + inteiro(this.script[`${a}_outros`]) + inteiro(this.salvos[`${a}_temp`]);
      this.script[a] = this.nulos[a] ? 10 : total;
      this.script[`${a}_mod`] = this.nulos[a] ? 0 : Math.floor(total / 2) - 5;
    }
    this._cache.clear();
  }

  /**
   * on("change:repeating_mods"): cada modificador equipado soma (mod. de atributo + extra) no alvo escolhido;
   * os alvos gerais ("Testes", "Habilidades", "Ataques", "Danos", "Resistências", "Perícias"...)
   * se espalham para os específicos.
   * Regra da mesa: bônus da mesma fonte (xmod_fonte) no mesmo valor não somam, vale o maior; penalidades também.
   * Fontes diferentes somam, e a linha sem fonte soma sempre. As linhas de um mesmo talento contam juntas.
   * Diferença do original: lá a soma podia concatenar texto ("0" + "2"); aqui é sempre numérica.
   */
  scriptModificadores() {
    const lista = Object.fromEntries(FICHA.alvosDeModificador.map((k) => [k, 0]));
    const comFonte = [];
    // De onde veio cada valor de *_outros (origensDe)
    this.origens = { direto: {}, porValor: {} };
    const nomeDaLinha = (l) => String(l.salvos.xmod_nome || "Modificador sem nome");
    // PM "por nível nesta classe": só na reserva da classe
    const pmDaClasse = {};
    const comReserva = new Set((this.reps.pms ?? []).map((l) => l.salvos.xpm_classe).filter(Boolean));
    for (const l of this.reps.mods ?? []) {
      const hab = String(l.salvos.xmod_habilidade ?? "0").replace("@", "").replace("{", "").replace("}", "");
      // Decimal: deslocamento anda de 1,5 em 1,5 m (Movimento Rápido). No Roll20 era parseInt.
      const extra = decimal(l.salvos.xmod_extra);
      const tipo = String(l.salvos.xmod_tipo ?? "").toLowerCase();
      const habMod = inteiro(this.bruto(hab) ?? 0);
      // Teto: "seu modificador ou seu nível nesta classe, o que for menor"; modificador negativo não tira nada
      const teto = inteiro(l.salvos.xmod_teto);
      let total = teto ? Math.max(0, Math.min(habMod, teto)) + extra : habMod + extra;
      if (tipo === hab.replace("_mod", "")) total = 0;
      if (tipo === "habilidades" && hab.includes("_mod")) total = 0;
      l.script.xmod_total = total;
      if (String(l.salvos.xmod_equip) === "1") {
        const alvo = `${tipo.replace("ç", "c").replace(" ", "_").replace("/", "")}_outros`;
        const fonte = String(l.salvos.xmod_fonte ?? "");
        l.script.xmod_coberto = "";
        const classe = tipo === "pm" ? String(l.salvos.xmod_classe ?? "") : "";
        if (comReserva.has(classe)) pmDaClasse[classe] = (pmDaClasse[classe] ?? 0) + total;
        else if (fonte && total) comFonte.push({ linha: l, fonte, alvo, total, grupo: String(l.salvos.xmod_origem || l.id).split("#")[0] });
        else {
          lista[alvo] = (lista[alvo] ?? 0) + total;
          (this.origens.direto[alvo] ??= []).push({ nome: `${nomeDaLinha(l)}${fonte ? ` (${fonte})` : ""}`, valor: total });
        }
      }
    }
    // Jack of All Trades e Homem dos Sete Instrumentos: +1 em cada perícia não treinada
    for (const p of PERICIAS) {
      const treinada = String(this.salvos[`${p}_treinada`]) === "1";
      let naLinha = 0;
      for (const b of this.bonusSemTreino) {
        if (!treinada) comFonte.push({ linha: { salvos: { xmod_nome: b.nome }, script: {} }, fonte: b.fonte, alvo: `${p}_outros`, total: b.valor, grupo: b.nome });
        else naLinha += Math.max(0, b.valor - maiorDaFonte(comFonte, b.fonte, `${p}_outros`));
      }
      // Perícia treinada, mas não nesta especialidade: a linha soma o bônus (macro da especialidade)
      this.script[`${p}_sem_treino`] = naLinha;
    }
    const { testes_outros: testes, habilidades_outros: habilidades, ataques_outros: ataques,
      toques_outros: toques, danos_outros: danos, resistencias_outros: resistencias, pericias_outros: pericias } = lista;
    const progressao = this.atributosDaProgressao();
    const raca = bonusDaRaca({ raca: this.salvos.raca, xprog_raca: this.salvos.xprog_raca });
    for (const a of ATRIBUTOS) lista[`${a}_outros`] += habilidades + (progressao[a] ?? 0) + (raca[a] ?? 0);
    lista.ataque_cac_outros += ataques + testes;
    lista.ataque_dis_outros += ataques + testes;
    lista.toque_cac_outros += toques + testes;
    lista.toque_dis_outros += toques + testes;
    lista.dano_cac_outros += danos;
    lista.dano_dis_outros += danos;
    lista.dano_magia_outros += danos;
    for (const r of ["fortitude", "reflexo", "vontade"]) lista[`${r}_outros`] += resistencias + testes;
    for (const p of PERICIAS) {
      lista[`${p}_outros`] += pericias + testes;
    }
    this.passageiros = {};
    maioresPorFonte(comFonte, lista, (valor, item) => {
      (this.origens.porValor[valor] ??= []).push({ nome: `${nomeDaLinha(item.linha)} (${item.fonte})`, valor: item.total });
      const a = valor.replace(/_outros$/, "");
      const passa = ["Item", "Magia"].includes(item.fonte) || String(item.linha.salvos.xmod_origem ?? "").startsWith("forma:");
      if (passa && item.total > 0 && ATRIBUTOS.includes(a)) this.passageiros[a] = (this.passageiros[a] ?? 0) + item.total;
    });
    // Anticarisma: Intimidação usa For e Con no lugar do Carisma (a que já estiver escolhida na perícia não conta de novo)
    if (this.anticarisma) {
      const escolhida = String(this.salvos.intimidacao_hab ?? "");
      const usa = escolhida === "@{car_mod}" ? ["for", "con"] : escolhida === "@{for_mod}" ? ["con"] : escolhida === "@{con_mod}" ? ["for"] : [];
      for (const a of usa) {
        const valor = inteiro(this.script[`${a}_mod`]);
        lista.intimidacao_outros += valor;
        (this.origens.porValor.intimidacao_outros ??= []).push({ nome: `${a === "for" ? "Força" : "Constituição"} (Anticarisma)`, valor });
      }
    }
    // Hierarquia do Clã (Ninja): Inteligência no lugar de Carisma nas perícias, quando for maior
    const troca = this.intNasPericias ? inteiro(this.script.int_mod) - inteiro(this.script.car_mod) : 0;
    if (troca > 0) for (const p of PERICIAS) if (this.salvos[`${p}_hab`] === "@{car_mod}" && !(p === "intimidacao" && this.menteSelvagem)) {
      lista[`${p}_outros`] += troca;
      (this.origens.porValor[`${p}_outros`] ??= []).push({ nome: "INT no lugar de CAR (Hierarquia do Clã)", valor: troca });
    }
    // Mente Selvagem (Metamorfo): Intimidação com Força no lugar de Carisma, seja maior ou menor
    const daForca = this.menteSelvagem && this.salvos.intimidacao_hab === "@{car_mod}" ? inteiro(this.script.for_mod) - inteiro(this.script.car_mod) : 0;
    if (daForca) {
      lista.intimidacao_outros += daForca;
      (this.origens.porValor.intimidacao_outros ??= []).push({ nome: "FOR no lugar de CAR (Mente Selvagem)", valor: daForca });
    }
    Object.assign(this.script, lista);
    for (const l of this.reps.pms ?? []) l.script.xpm_outros = lista.pm_outros + (pmDaClasse[l.salvos.xpm_classe] ?? 0);
    // Foundry: deslocamento base + Modificadores (aparece em "Com bônus", Outras Estatísticas)
    this.script.deslocamento_total = decimal(this.salvos.deslocamento_valor) + lista.deslocamento_outros;
    this._cache.clear();
  }

  /**
   * Modificador sem os bônus de item, de magia, de Forma Selvagem e temporários: eles não dão perícias treinadas, PM nem magias conhecidas, só
   * mudam testes e CD (texto de Aprimorar Atributo; para itens, regra da mesa). `perda`: a perda temporária conta?
   */
  modPermanente(a, { perda = false } = {}) {
    if (this.nulos[a]) return 0;
    const temp = inteiro(this.salvos[`${a}_temp`]);
    return Math.floor((inteiro(this.script[a]) - (perda ? Math.max(0, temp) : temp) - (this.passageiros[a] ?? 0)) / 2) - 5;
  }

  /** Modificador que entra no total de PM de cada reserva. */
  scriptPm() {
    // Usos por dia não mudam com bônus de magia, de item, de Forma Selvagem nem temporários (opcoes-de-classe.mjs)
    for (const a of ATRIBUTOS) this.script[`${a}_permanente`] = this.modPermanente(a);
    for (const l of this.reps.pms ?? []) {
      const a = /^@\{(\w+)_mod\}$/.exec(String(l.salvos.xpm_habilidade ?? ""))?.[1];
      l.script.xpm_hab_mod = ATRIBUTOS.includes(a) ? this.modPermanente(a, { perda: true }) : inteiro(l.salvos.xpm_habilidade);
    }
    this._cache.clear();
  }

  /** Modificadores que formam um valor "*_outros": [{ nome, valor }], os gerais ("Testes", "Ataques"...) incluídos. */
  origensDe(campo) {
    const k = norm(campo);
    return [...Object.entries(this.origens.direto).filter(([alvo]) => alcanceDoAlvo(alvo).includes(k)).flatMap(([, l]) => l), ...(this.origens.porValor[k] ?? [])]
      .filter((o) => o.valor);
  }

  /** Anticarisma: perícias que falham sozinhas (usam Carisma, menos Intimidação). */
  periciasQueFalham() {
    return this.anticarisma ? PERICIAS.filter((p) => p !== "intimidacao" && this.salvos[`${p}_hab`] === "@{car_mod}") : [];
  }

  /**
   * Foundry (aba Progressão): +1 no atributo escolhido em cada nível par já alcançado.
   * @returns {Record<string, number>} chave = atributo em minúsculas ("for")
   */
  atributosDaProgressao() {
    let escolhas = {};
    try { escolhas = JSON.parse(this.salvos.xprog_atributos || "{}") ?? {}; } catch { escolhas = {}; }
    const nivel = inteiro(this.script.nivel);
    const soma = {};
    for (const [n, atributo] of Object.entries(escolhas)) {
      const a = String(atributo ?? "").toLowerCase();
      if (ATRIBUTOS.includes(a) && Number(n) <= nivel) soma[a] = (soma[a] ?? 0) + 1;
    }
    return soma;
  }

  /** on("change:armadura_max_des ..."): armadura, escudo, Des na CA e penalidade, com os talentos (armadura.mjs). */
  scriptArmadura() {
    const mods = { des: inteiro(this.script.des_mod), con: inteiro(this.script.con_mod) };
    Object.assign(this.script, { ca_des: atributoNaCa(this.defesa, mods), ca_armadura: this.defesa.ca, ca_escudo: this.defesa.escudo,
      armadura_penalidade_total: this.defesa.penalidadePericias, ca_com_con: this.defesa.casca && !this.defesa.armadura ? "1" : "",
      armadura_resumo: resumoDaDefesa(this.defesa, mods) });
  }

  /** on("change:tamanho"): modificador de tamanho em Furtividade. */
  scriptTamanho() {
    const t = inteiro(this.salvos.tamanho);
    const a = Math.abs(t);
    let furt = 0;
    if (a === 0) furt = t;
    if (a === 1 || a === 2) furt = t * 4;
    if (a === 4) furt = t * 3;
    if (a === 8) furt = t * 2;
    this.script.furtividade_tamanho = furt;
  }

  /** Peso do dinheiro (moedas × 0,01) e do inventário (quantidade × peso). */
  scriptPeso() {
    const moedas = ["ts", "tp", "to", "tl"].reduce((s, k) => s + inteiro(this.salvos[k]), 0);
    this.script.peso_dinheiro = Math.round(moedas * 0.01 * 100) / 100;
    this.script.peso_inventario = (this.reps.itens ?? [])
      .reduce((s, l) => s + inteiro(l.salvos.xitem_qtd) * decimal(l.salvos.xitem_peso), 0);
  }

  /** on("clicked:filtrar"): esconde as magias que não batem com o filtro. */
  scriptFiltroDeMagias() {
    const filtros = ["procedencia", "descritor", "tempo_execucao", "alcance", "efeito", "resistencia"];
    for (let n = 0; n <= 9; n++) {
      for (const l of this.reps[`magias${n}`] ?? []) {
        const passa = filtros.every((f) => {
          const filtro = this.salvos[`filtro_${f}`];
          return filtro === "Nenhum" || l.salvos[`xmagias_${f}`] === filtro;
        });
        l.script.xmagias_show = passa || !this.filtrando ? 1 : 0;
      }
    }
  }

  /* ---------------------------------------------------------------------------------------- */
  /*  Saída para a ficha e para as rolagens                                                     */
  /* ---------------------------------------------------------------------------------------- */

  /** Valores para o template: salvos como estão (marcados = true/false) e calculados avaliados. */
  paraTemplate(fonte = {}) {
    const v = {};
    // b: valor bruto, como o Roll20 guarda (usado nos campos escondidos que o CSS consulta).
    const b = { ...this.salvos, ...this.script };
    for (const [k, def] of Object.entries(FICHA.salvos)) v[k] = paraExibir(fonte[k], def);
    for (const k of Object.keys(FICHA.calculados)) v[k] = exibirNumero(this.valor(k));
    for (const k of Object.keys(FICHA.calculados)) if (!(k in b)) b[k] = String(this.bruto(k) ?? "");
    const reps = {};
    for (const [secao, linhas] of Object.entries(this.reps)) {
      const defs = FICHA.repetiveis[secao];
      reps[secao] = linhas.map((l) => {
        const lv = {};
        for (const [k, def] of Object.entries(defs.salvos)) lv[k] = paraExibir(l.dados[k], def);
        for (const k of Object.keys(defs.calculados)) lv[k] = exibirNumero(this.valor(k, l));
        const lb = { ...l.salvos, ...l.script };
        for (const k of Object.keys(defs.calculados)) if (!(k in lb)) lb[k] = String(this.bruto(k, l) ?? "");
        return { id: l.id, v: lv, b: lb };
      });
    }
    return { v, b, reps };
  }

  /** Dados de rolagem do Foundry (@nome): todos os campos com valor numérico. */
  dadosDeRolagem() {
    const d = {};
    for (const k of [...Object.keys(FICHA.salvos), ...Object.keys(FICHA.calculados)]) {
      const v = this.valor(k);
      const n = typeof v === "number" ? v : Number(v);
      if (Number.isFinite(n) && String(v).trim() !== "") d[k] = n;
    }
    return d;
  }

  linha(secao, id) {
    return (this.reps[secao] ?? []).find((l) => l.id === id) ?? null;
  }
}

/* ------------------------------------------------------------------------------------------ */

/** Os valores que um parâmetro geral alcança ("Ataques" → ataque corpo a corpo e à distância), além dele mesmo. */
function alcanceDoAlvo(alvo) {
  const resistencias = ["fortitude", "reflexo", "vontade"];
  const especificos = {
    habilidades: ATRIBUTOS, ataques: ["ataque_cac", "ataque_dis"], toques: ["toque_cac", "toque_dis"],
    danos: ["dano_cac", "dano_dis", "dano_magia"], resistencias, pericias: PERICIAS,
    testes: ["ataque_cac", "ataque_dis", "toque_cac", "toque_dis", ...resistencias, ...PERICIAS]
  }[alvo.replace(/_outros$/, "")] ?? [];
  return [alvo, ...especificos.map((e) => `${e}_outros`)];
}

/** Maior bônus de uma fonte num valor da ficha (as linhas de um mesmo talento contam juntas). */
function maiorDaFonte(itens, fonte, valor) {
  const grupos = {};
  for (const i of itens) if (i.fonte === fonte && alcanceDoAlvo(i.alvo).includes(valor)) grupos[i.grupo] = (grupos[i.grupo] ?? 0) + i.total;
  return Math.max(0, ...Object.values(grupos));
}

/**
 * Soma em `lista` o maior bônus e a pior penalidade de cada fonte, valor por valor da ficha. A linha que não conta
 * em nenhum valor guarda em xmod_coberto o nome da que vale no lugar dela.
 */
function maioresPorFonte(itens, lista, anotar = () => {}) {
  const porValor = new Map();
  for (const item of itens) {
    for (const valor of alcanceDoAlvo(item.alvo)) {
      const chave = `${valor}|${item.fonte}`;
      if (!porValor.has(chave)) porValor.set(chave, { valor, grupos: new Map() });
      const { grupos } = porValor.get(chave);
      const g = grupos.get(item.grupo) ?? { total: 0, itens: [] };
      g.total += item.total;
      g.itens.push(item);
      grupos.set(item.grupo, g);
    }
  }
  const contam = new Set();
  const melhor = new Map();
  for (const { valor, grupos } of porValor.values()) {
    const todos = [...grupos.values()];
    const bonus = todos.filter((g) => g.total > 0).reduce((m, g) => (g.total > (m?.total ?? 0) ? g : m), null);
    const penalidade = todos.filter((g) => g.total < 0).reduce((m, g) => (g.total < (m?.total ?? 0) ? g : m), null);
    for (const vale of [bonus, penalidade]) {
      if (!vale) continue;
      lista[valor] = (lista[valor] ?? 0) + vale.total;
      for (const i of vale.itens) { contam.add(i); anotar(valor, i); }
      for (const g of todos) if (g !== vale && g.total * vale.total > 0) for (const i of g.itens) melhor.set(i, vale.itens[0]);
    }
  }
  for (const i of itens) {
    if (!contam.has(i) && melhor.has(i)) i.linha.script.xmod_coberto = String(melhor.get(i).linha.salvos.xmod_nome || "outro bônus");
  }
}

function contar(texto, trecho) {
  let n = 0;
  for (let i = texto.indexOf(trecho); i !== -1; i = texto.indexOf(trecho, i + trecho.length)) n++;
  return n;
}

/** Valor salvo → texto como o Roll20 guarda (caixa marcada = valor da caixa; desmarcada = "0"). */
function paraBruto(valor, def) {
  if (def.tipo === "marcado") {
    const marcado = valor === undefined ? def.inicial : Boolean(valor);
    return marcado ? String(def.valorMarcado ?? "1") : "0";
  }
  if (valor === undefined || valor === null) return String(def.inicial ?? "");
  return String(valor);
}

function paraExibir(valor, def) {
  if (def.tipo === "marcado") return valor === undefined ? Boolean(def.inicial) : Boolean(valor);
  return valor === undefined || valor === null ? def.inicial : valor;
}

function exibirNumero(v) {
  return typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v;
}
