/**
 * Quantos ataques cabem no turno (só informação, na aba Ataques) e os atalhos para as regras de combate da Wiki.
 *
 * Site, Combate: um ataque adicional a cada 6 de BBA; com arma natural, mais um com todos os bônus; com Combater com Duas Armas, mais um
 * com arma Leve, só com os dados dela (dano completo com o talento Aprimorado). Os dois últimos não valem na mesma rodada.
 * Puro (testável em Node).
 */
import { CONDICOES } from "./condicoes.mjs";
import { armaConhecida } from "./guerreiro.mjs";
import { ehDesarmado, ehNatural, temTalento } from "./monge.mjs";
import { ataqueMagico } from "./pecas-magicas.mjs";
import { emForma } from "./forma.mjs";
import { baseAncestral } from "./samurai.mjs";

const WIKI = "https://sother451.github.io/TormentaRPG1.3/";
/** [título, [[id da regra na Wiki, rótulo]]] */
export const REGRAS_DA_WIKI = [
  ["Ataques", [["ataques-adicionais", "Ataques adicionais"], ["combater-com-duas-armas", "Duas armas"], ["armas-naturais", "Armas naturais"], ["investida", "Investida"], ["oportunidade", "Oportunidade"], ["golpe-de-misericordia", "Misericórdia"]]],
  ["Ações", [["defender", "Defender"], ["fintar", "Fintar"], ["preparar", "Preparar"], ["levantar-se", "Levantar-se"], ["sacar-ou-guardar-arma", "Sacar arma"]]],
  ["Manobras", [["agarrar", "Agarrar"], ["atropelar", "Atropelar"], ["derrubar", "Derrubar"], ["desarmar", "Desarmar"], ["empurrar", "Empurrar"], ["separar", "Separar"]]],
  ["Situações", [["flanquear", "Flanquear"], ["cobertura", "Cobertura"], ["camuflagem", "Camuflagem"], ["acerto-critico", "Crítico"]]]
];

/** Contexto da aba Regras: [{ titulo, largo, links: [{ nome, url, dica }] }]. */
export const regrasDaWiki = () => [
  ...REGRAS_DA_WIKI.map(([titulo, links]) => ({ titulo, links: links.map(([id, nome]) => ({ nome, url: `${WIKI}combate/#${id}` })) })),
  { titulo: "Condições", largo: true, links: Object.entries(CONDICOES).map(([id, c]) => ({ nome: c.nome, url: `${WIKI}condicoes/#${id}`, dica: c.resumo })) }
];

const daTabela = (system, arma) => armaConhecida(ehDesarmado(arma) ? "" : ataqueMagico(system, arma)?.base || baseAncestral(arma) || arma.xarma_nome);
const tem = (arma, propriedade) => new RegExp(`(^|,)\\s*${propriedade}\\s*(,|$)`, "i").test(arma?.propriedades ?? "");

/** Em Forma Selvagem as armas foram absorvidas: só as naturais e o ataque desarmado. */
export const podeUsarNaForma = (system, arma) => !emForma(system) || ehNatural(arma) || ehDesarmado(arma);

/** A arma serve na outra mão? (Leve, corpo a corpo) */
export const serveNaOutraMao = (system, arma) => ehDesarmado(arma) || (!ehNatural(arma) && arma.xarma_tipo !== "@{ataque_dis}" && tem(daTabela(system, arma), "Leve"));

/** @returns {{base: number, conta: string, variantes: {nome, total, dica, soDado?}[]}} */
export function ataquesPorTurno(system, bba) {
  const adicionais = Math.floor(Math.max(0, bba) / 6), base = 1 + adicionais, armas = Object.values(system.rep_arma ?? {}).filter((a) => podeUsarNaForma(system, a)), variantes = [];
  const naturais = armas.some(ehNatural), selvagem = temTalento(system, "rasgar-a-carne");
  if (naturais || selvagem) {
    variantes.push({ nome: "com arma natural", total: base + 1 + (selvagem ? 1 : 0),
      dica: `Quem tem arma natural faz mais um ataque por turno, com todos os bônus${selvagem ? "; Rasgar a Carne dá mais um, só com arma natural" : ""}. Não vale na mesma rodada que Duas Armas` });
  }
  // Outra mão: uma arma Leve da tabela ou o punho (o ataque desarmado é Leve; dois punhos também servem, usuário 29/12/2026)
  const deUmaMao = armas.filter((a) => !ehNatural(a) && a.xarma_tipo !== "@{ataque_dis}").map((a) => daTabela(system, a)).filter((a) => a && a.tipoAtaque === "corpo" && !tem(a, "Duas mãos"));
  // Escola de Duas Armas (Guerreiro): "você pode utilizar duas Armas de Uma Mão"
  const escola = Object.values(system.rep_talento ?? {}).some((t) => /^guerreiro:escolas-de-combate:escola-de-duas-armas/.test(t.xtal_opcao ?? "") && !String(t.xtal_semprereq ?? "").trim());
  if (deUmaMao.some((a) => tem(a, "Leve")) || armas.some((a) => ehDesarmado(a)) || (escola && deUmaMao.length > 1)) {
    const completo = temTalento(system, "combater-com-duas-armas-aprimorado");
    variantes.push({ nome: "com duas armas", total: base + 1, soDado: !completo,
      dica: `${escola ? "Escola de Duas Armas: valem duas armas de uma mão" : "A arma da outra mão precisa ser Leve"}. ${completo ? "Combater com Duas Armas Aprimorado: o dano dela é completo, use o botão Atacar normal" : "O dano dela é só o dado da arma, sem bônus: use o botão 2ª mão na arma"}. Não vale na mesma rodada que Armas Naturais` });
  }
  return { base, variantes, conta: `1 da ação de atacar${adicionais ? ` + ${adicionais} pelo BBA ${bba}` : ""}. A cada 6 de BBA, mais um: o próximo vem no BBA ${6 * (adicionais + 1)}.\nÀ distância, só com arma que recarrega com ação livre` };
}
