/**
 * Aba Personagem: identidade, experiência, atributos (com a origem de cada bônus), classes e itens mágicos em uso.
 * Só leitura dos dados; os campos editáveis são os mesmos da ficha do Roll20.
 */
import { VAGAS_MAGICAS, limiteDeItens } from "./itens-magicos.mjs";
import { bonusDaRaca } from "./racas.mjs";

const numero = (v) => { const n = Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const emOrdem = (secao) => Object.entries(secao ?? {}).sort(([, x], [, y]) => (x.ordem ?? 0) - (y.ordem ?? 0));
const opcoes = (pares, atual) => pares.map(([v, t]) => ({ v, t, marcada: String(atual) === v }));

const ATRIBUTOS = [["for", "Força", "forcheck"], ["des", "Destreza", "des_check"], ["con", "Constituição", "concheck"], ["int", "Inteligência", "intcheck"], ["sab", "Sabedoria", "sabcheck"], ["car", "Carisma", "carcheck"]];
const TENDENCIAS = [["LB", "Leal e Bom"], ["NB", "Neutro e Bom"], ["CB", "Caótico e Bom"], ["LN", "Leal e Neutro"], ["N", "Neutro"], ["CN", "Caótico e Neutro"], ["LM", "Leal e Mau"], ["NM", "Neutro e Mau"], ["CM", "Caótico e Mau"]];
const TAMANHOS = [["-8", "Colossal"], ["-4", "Descomunal"], ["-2", "Enorme"], ["-1", "Grande"], ["0", "Médio"], ["1", "Pequeno"], ["2", "Mínimo"], ["4", "Diminuto"], ["8", "Ínfimo"]];
const BBA = [["0", "0"], ["1", "1"], ["0.75", "3/4"], ["0.5", "1/2"]];
const PV = ["0", "2", "3", "4", "5", "6"].map((v) => [v, v]);

/**
 * Contexto do template personagem.hbs.
 * @param {object} fonte  system do ator
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {{nulos?: object, reinos?: string[]}} opcoesDaAba  nulos: com a dica (contexto.mjs)
 */
export function abaDePersonagem(fonte, ficha, { nulos = {}, reinos = [] } = {}) {
  const nivel = ficha.numero("nivel"), raca = bonusDaRaca(fonte), niveis = ficha.atributosDaProgressao();
  const atributos = ATRIBUTOS.map(([a, nome, macro]) => {
    // Raça e níveis pares entram direto na soma; o resto vem da tabela Modificadores
    const origens = [{ nome: "Raça", valor: raca[a] ?? 0 }, { nome: "Níveis pares", valor: niveis[a] ?? 0 }, ...ficha.origensDe(`${a}_outros`)]
      .filter((o) => o.valor).map((o) => ({ nome: o.nome, valor: sinal(o.valor), perda: o.valor < 0 }));
    const nulo = nulos[a] ?? null;
    return { id: a, sigla: a.toUpperCase(), nome, macro: `:${macro}`, total: ficha.numero(a), mod: sinal(ficha.numero(`${a}_mod`)), valor: fonte[`${a}_valor`] ?? "", temp: fonte[`${a}_temp`] ?? "",
      outros: sinal(ficha.numero(`${a}_outros`)), temOutros: ficha.numero(`${a}_outros`) !== 0, origens, nulo, marcado: Boolean(fonte[`${a}_nulo`]) };
  });
  const classes = emOrdem(fonte.rep_class).map(([id, l]) => {
    const campo = (c) => `system.rep_class.${id}.${c}`;
    return { id, nome: String(l.xclass_nome ?? "").trim(), nivel: numero(l.xclasse_nivel), campos: { nivel: campo("xclasse_nivel"), nome: campo("xclass_nome"), bba: campo("xclasse_bba"), pv: campo("xclasse_pv") },
      bba: opcoes(BBA, l.xclasse_bba ?? "1"), pv: opcoes(PV, l.xclasse_pv ?? "0"), total: ficha.reps.class?.find((x) => x.id === id)?.script.xclasse_pvclasse ?? 0 };
  });
  const xp = numero(fonte.experiencia), meta = ficha.numero("experiencia_max");
  const vagas = VAGAS_MAGICAS.map((v, i) => ({ campo: `system.${v}`, rotulo: `Item ${i + 1}`, valor: String(fonte[v] ?? "") }));
  const extras = emOrdem(fonte.rep_item_magico).map(([id, l]) => ({ id, campo: `system.rep_item_magico.${id}.itemextra`, valor: String(l.itemextra ?? "") }));
  const usadas = [...vagas, ...extras].filter((x) => x.valor.trim()).length, limite = limiteDeItens(fonte);
  return {
    resumo: [String(fonte.raca ?? "").trim(), classes.filter((c) => c.nome).map((c) => `${c.nome} ${c.nivel}`).join(" / ")].filter(Boolean).join(" · "),
    nivel, tendencia: opcoes(TENDENCIAS, fonte.tendencia ?? "N"), tamanho: opcoes(TAMANHOS, fonte.tamanho ?? "0"), reinos,
    xp: { meta: meta.toLocaleString("pt-BR"), parte: meta > 0 ? Math.max(0, Math.min(100, Math.round((xp / meta) * 100))) : 0, chegou: meta > 0 && xp >= meta },
    atributos, classes, bba: sinal(ficha.numero("bba")), pv: ficha.numero("pv_classes"),
    itens: { vagas, extras, usadas, limite, passou: usadas > limite }
  };
}
