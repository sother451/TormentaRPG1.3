/**
 * Quantas perícias o personagem pode escolher e quantas já escolheu.
 * - Perícia dada pela classe (a fixa da primeira classe: Conhecimento (Estratégia) do Guerreiro, três Atuações do
 *   Bardo; e a escolhida na multiclasse) entra marcada sozinha e não conta (periciasDadas, sincronizacaoDePericias);
 * - escolhas da primeira classe: 4 + modificador de Inteligência (com a fixa, no mínimo 1 perícia). Inteligência
 *   temporária não conta;
 * - raça, Treino em Perícia (1 + mod. Int, qualquer perícia) e Força da Personalidade (Bardo 6) somam;
 * - perícia fora da lista da classe gasta duas escolhas, menos as livres (as duas do Humano, Treino em Perícia, Força da Personalidade);
 * - cada especialidade de Atuação, Conhecimento e Ofício é uma perícia.
 * Puro (testável em Node).
 */
import { classesDoPersonagem } from "./progressao.mjs";
import { sincronizacaoSemTreino, USAR } from "./sem-treino.mjs";
import { slug } from "./texto.mjs";
import { PERICIAS, periciasDaRaca } from "./tracos-raciais.mjs";

const ALIAS = { cura: "curar", "obter-informacoes": "obter-informacao" };
/** "Obter Informações" → "obter-informacao" (o nome do campo da ficha, com hífen). */
export const chaveDaPericia = (nome) => { const s = slug(nome); return ALIAS[s] ?? s; };
export const NOMES = Object.fromEntries(Object.values(PERICIAS).map(([nome]) => [chaveDaPericia(nome), nome]));
export const ESPECIALIZAVEIS = ["atuacao", "conhecimento", "oficio"];
const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3 };
const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";

/** Perícias da lista de uma classe ("Acrobacia (Des), Cura (Sab)...") → [{ chave, nome }]. */
export function periciasDeClasse(dados) {
  const achadas = [...String(dados?.periciasDeClasse ?? "").matchAll(/([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ ]*?)\s*\([^)]*\)/g)].map((m) => chaveDaPericia(m[1]));
  return [...new Set(achadas)].filter((c) => NOMES[c]).map((chave) => ({ chave, nome: NOMES[chave] }));
}

/** "Conhecimento (Estratégia) e outras 4 + mod. Inteligência" → { fixa, quantas, base }. */
export function periciasTreinadas(dados) {
  const t = String(dados?.periciasTreinadas ?? "");
  const m = /^(.*?)\s+e outras\s+(\d+)/i.exec(t);
  if (!m) return null;
  const n = NUMEROS[slug((/\(\s*(\S+)/.exec(m[1]) ?? [])[1] ?? "")] ?? 1;
  return { fixa: m[1].replace(/(\S)\(/, "$1 ("), quantas: n, base: Number(m[2]) };
}

/** "Conhecimento (Estratégia); Multiclasse: Furtividade" */
function textoDasDadas(dadas, regra) {
  return [regra.fixa, ...dadas.filter((d) => d.de === "Multiclasse").map((d) => `${NOMES[d.campo.replace(/_/g, "-")]} (multiclasse)`)].join(", ");
}

/** Linhas de especialidade treinadas (a caixa da linha; sem a perícia base treinada nenhuma conta). */
export function especialidadesTreinadas(system, pericia) {
  if (!marcado(system[`${pericia}_treinada`])) return [];
  return Object.values(system[`rep_${pericia}`] ?? {}).filter((l) => l[`x${pericia}_treinada`] === undefined || marcado(l[`x${pericia}_treinada`]))
    .map((l) => String(l[`x${pericia}_nome`] ?? "").trim());
}

/**
 * Perícias que a classe dá, sem gastar escolha.
 * @returns {{campo: string, nome: string, origem: string, de: string}[]}  nome = especialidade ("" = o jogador escreve qual)
 */
export function periciasDadas(system, catalogo) {
  const primeira = classesDoPersonagem(system, catalogo)[0]?.dados;
  const regra = periciasTreinadas(primeira);
  const dadas = [];
  if (regra) {
    const [, base, especialidade] = /^(.*?)\s*(?:\(([^)]*)\))?$/.exec(regra.fixa);
    for (let i = 0; i < regra.quantas; i++) {
      dadas.push({ campo: chaveDaPericia(base).replace(/-/g, "_"), nome: regra.quantas > 1 ? "" : (especialidade ?? "").trim(), origem: `${primeira.id}:${i}`, de: primeira.nome });
    }
  }
  for (const t of Object.values(system.rep_talento ?? {})) {
    const m = /^Perícia treinada \(([^)]*)\)/.exec(String(t.nome ?? ""));
    if (m && /^c-.+-adicional$/.test(String(t.xtal_vaga ?? ""))) dadas.push({ campo: chaveDaPericia(m[1]).replace(/-/g, "_"), nome: "", origem: t.xtal_vaga, de: "Multiclasse" });
  }
  return dadas.filter((d) => NOMES[d.campo.replace(/_/g, "-")]);
}

const DA_FICHA = "+"; // fim da origem quando a linha já existia: ao perder a classe, ela fica na ficha
const semDaFicha = (origem) => String(origem ?? "").replace(/\+$/, "");
/** "Arcano" = "Arcana", "Religiao" = "Religião". */
const igual = (a, b) => slug(a).replace(/[ao]$/, "") === slug(b).replace(/[ao]$/, "");

/**
 * Marca na ficha as perícias dadas pela classe (com a linha da especialidade) e tira as da classe que saiu.
 * Uma linha que o jogador já tinha com a mesma especialidade é aproveitada. Devolve o update.
 */
export function sincronizacaoDePericias(system, catalogo, { novoId, apagar }) {
  const update = {};
  const dadas = periciasDadas(system, catalogo);
  let antes = [];
  try { antes = JSON.parse(system.xprog_pericias || "[]") ?? []; } catch { antes = []; }
  const sozinhas = new Set(antes); // perícias marcadas pela ficha, não pelo jogador
  for (const { campo } of dadas) {
    if (marcado(system[`${campo}_treinada`]) || update[`system.${campo}_treinada`]) continue;
    update[`system.${campo}_treinada`] = true;
    sozinhas.add(campo);
  }
  for (const p of ESPECIALIZAVEIS) {
    const daqui = dadas.filter((d) => d.campo === p);
    const origem = `x${p}_origem`, treinada = `x${p}_treinada`, nome = `x${p}_nome`;
    const linhas = Object.entries(system[`rep_${p}`] ?? {}).filter(([, l]) => !String(l[origem] ?? "").startsWith(USAR)).sort((a, b) => (Number(a[1].ordem) || 0) - (Number(b[1].ordem) || 0));
    const base = marcado(system[`${p}_treinada`]);
    const livre = new Map(linhas);
    const usadas = new Set();
    const por = (id, campos) => { for (const [c, v] of Object.entries(campos)) if (livre.get(id)?.[c] !== v) update[`system.rep_${p}.${id}.${c}`] = v; usadas.add(id); };
    const faltam = daqui.filter((d) => {
      const achada = linhas.find(([id, l]) => !usadas.has(id) && semDaFicha(l[origem]) === d.origem);
      if (achada) por(achada[0], { [treinada]: true });
      return !achada;
    });
    let ordem = Math.max(0, ...linhas.map(([, l]) => Number(l.ordem) || 0));
    for (const d of faltam) {
      const treinadaAntes = (l) => base && (l[treinada] === undefined || marcado(l[treinada]));
      const serve = ([id, l]) => !usadas.has(id) && (d.nome ? igual(l[nome] ?? "", d.nome) : !l[origem] && treinadaAntes(l));
      const achada = linhas.find(serve);
      if (achada) {
        const criada = achada[1][origem] && !String(achada[1][origem]).endsWith(DA_FICHA);
        por(achada[0], { [origem]: d.origem + (criada ? "" : DA_FICHA), [treinada]: true });
      } else update[`system.rep_${p}.${novoId()}`] = { ordem: ++ordem, [nome]: d.nome, [treinada]: true, [origem]: d.origem };
    }
    let restam = daqui.length;
    for (const [id, l] of linhas) {
      if (usadas.has(id)) continue;
      if (l[origem] && !String(l[origem]).endsWith(DA_FICHA)) { Object.assign(update, apagar(`system.rep_${p}`, id)); continue; }
      if (l[origem]) update[`system.rep_${p}.${id}.${origem}`] = "";
      // Perícia que não estava treinada: as outras linhas não viram treinadas junto
      if (!base && daqui.length && l[treinada] !== false) update[`system.rep_${p}.${id}.${treinada}`] = false;
      if (base && (l[treinada] === undefined || marcado(l[treinada]))) restam++;
    }
    if (restam && !daqui.length) sozinhas.delete(p); // o jogador treinou outras especialidades: a perícia é dele
  }
  for (const campo of [...sozinhas]) {
    if (dadas.some((d) => d.campo === campo)) continue;
    sozinhas.delete(campo);
    if (marcado(system[`${campo}_treinada`])) update[`system.${campo}_treinada`] = false;
  }
  Object.assign(update, sincronizacaoSemTreino(system, { novoId, apagar }));
  const depois = sozinhas.size ? JSON.stringify([...sozinhas]) : "";
  if (depois !== (antes.length ? JSON.stringify(antes) : "")) update["system.xprog_pericias"] = depois;
  return update;
}

/**
 * @param {object} system  system._source
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @returns {{total, gasto, excedeu, sobra, fixa, partes: {rotulo, valor}[], fora: string[], texto}|null}  null = sem classe conhecida
 */
export function contagemDePericias(system, ficha, catalogo) {
  const classes = classesDoPersonagem(system, catalogo);
  const primeira = classes[0]?.dados;
  const regra = periciasTreinadas(primeira);
  if (!regra) return null;
  const mod = Math.floor((ficha.numero("int") - (ficha.nulos?.int ? 0 : Number(system.int_temp) || 0)) / 2) - 5;
  const raca = periciasDaRaca(system);
  const sinal = (n) => (n >= 0 ? `+${n}` : String(n));
  const partes = [];
  const dadas = periciasDadas(system, catalogo);
  const daClasse = Math.max(0, regra.base + mod);
  partes.push({ rotulo: `${primeira.nome}: ${regra.base} ${sinal(mod)} de Inteligência`, valor: daClasse });
  let livres = 0;
  if (classes.some((c) => c.id === "bardo" && c.nivel >= 6)) { partes.push({ rotulo: "Força da Personalidade (qualquer perícia)", valor: 1 }); livres += 1; }
  if (raca.livres) { partes.push({ rotulo: "Raça (qualquer perícia)", valor: raca.livres }); livres += raca.livres; }
  if (raca.classe) partes.push({ rotulo: "Raça (da lista da classe)", valor: raca.classe });
  const lista = new Set([...periciasDeClasse(primeira).map((p) => p.chave), chaveDaPericia(regra.fixa.replace(/\(.*/, "")), ...raca.daClasse.map(chaveDaPericia)]);
  for (const t of Object.values(system.rep_talento ?? {})) {
    if (/^treino em per[íi]cia/i.test(String(t.nome ?? "")) && !String(t.xtal_semprereq ?? "").trim() && 1 + mod > 0) {
      partes.push({ rotulo: "Treino em Perícia (qualquer perícia)", valor: 1 + mod });
      livres += 1 + mod;
    }
    const m = /^Perícia treinada \(([^)]*)\)/.exec(String(t.nome ?? ""));
    if (m && /^c-.+-adicional$/.test(String(t.xtal_vaga ?? ""))) {
      lista.add(chaveDaPericia(m[1]));
    }
  }
  const total = partes.reduce((s, p) => s + p.valor, 0);
  let dentro = 0;
  const fora = [];
  for (const [chave, nome] of Object.entries(NOMES)) {
    const campo = chave.replace(/-/g, "_");
    if (!marcado(system[`${campo}_treinada`])) continue;
    const todas = ESPECIALIZAVEIS.includes(campo) ? Math.max(1, especialidadesTreinadas(system, campo).length) : 1;
    const quantas = Math.max(0, todas - dadas.filter((d) => d.campo === campo).length); // as dadas pela classe não contam
    if (lista.has(chave)) dentro += quantas;
    else for (let i = 0; i < quantas; i++) fora.push(nome);
  }
  const emDobro = Math.max(0, fora.length - livres);
  const gasto = dentro + fora.length + emDobro;
  const aviso = emDobro ? `${emDobro} fora da lista da classe (${fora.join(", ")}): cada uma gasta duas escolhas` : "";
  return { total, gasto, excedeu: gasto > total, sobra: Math.max(0, total - gasto), fixa: textoDasDadas(dadas, regra), partes, fora, aviso,
    texto: [...partes.map((p) => `${sinal(p.valor)} ${p.rotulo}`), aviso].filter(Boolean).join("\n") };
}
