/**
 * Quantas perícias treinadas o personagem pode ter e quantas estão marcadas. Nada é marcado sozinho.
 * - Primeira classe: perícia fixa da classe (o Bardo tem três Atuações) + 4 + modificador de Inteligência, no
 *   mínimo 1 no total. Inteligência temporária não conta;
 * - raça, Treino em Perícia (1 + mod. Int, qualquer perícia) e a perícia da multiclasse somam;
 * - perícia fora da lista da classe gasta duas escolhas, menos as livres (as duas do Humano, Treino em Perícia);
 * - cada especialidade de Atuação, Conhecimento e Ofício é uma perícia.
 * Puro (testável em Node).
 */
import { classesDoPersonagem } from "./progressao.mjs";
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

/** Linhas de especialidade treinadas (a caixa da linha; sem a perícia base treinada nenhuma conta). */
export function especialidadesTreinadas(system, pericia) {
  if (!marcado(system[`${pericia}_treinada`])) return [];
  return Object.values(system[`rep_${pericia}`] ?? {}).filter((l) => l[`x${pericia}_treinada`] === undefined || marcado(l[`x${pericia}_treinada`]))
    .map((l) => String(l[`x${pericia}_nome`] ?? "").trim());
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
  const daClasse = Math.max(1, regra.quantas + regra.base + mod);
  partes.push({ rotulo: `${primeira.nome}: ${regra.fixa} e outras ${regra.base} ${sinal(mod)} de Inteligência${daClasse === 1 ? " (mínimo 1)" : ""}`, valor: daClasse });
  let livres = 0;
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
      partes.push({ rotulo: `Multiclasse: ${m[1]}`, valor: 1 });
      lista.add(chaveDaPericia(m[1]));
    }
  }
  const total = partes.reduce((s, p) => s + p.valor, 0);
  let dentro = 0;
  const fora = [];
  for (const [chave, nome] of Object.entries(NOMES)) {
    const campo = chave.replace(/-/g, "_");
    if (!marcado(system[`${campo}_treinada`])) continue;
    const quantas = ESPECIALIZAVEIS.includes(campo) ? Math.max(1, especialidadesTreinadas(system, campo).length) : 1;
    if (lista.has(chave)) dentro += quantas;
    else for (let i = 0; i < quantas; i++) fora.push(nome);
  }
  const emDobro = Math.max(0, fora.length - livres);
  const gasto = dentro + fora.length + emDobro;
  const aviso = emDobro ? `${emDobro} fora da lista da classe (${fora.join(", ")}): cada uma gasta duas escolhas` : "";
  return { total, gasto, excedeu: gasto > total, sobra: Math.max(0, total - gasto), fixa: regra.fixa, partes, fora, aviso,
    texto: [...partes.map((p) => `${sinal(p.valor)} ${p.rotulo}`), aviso].filter(Boolean).join("\n") };
}
