/**
 * Descanso (Tormenta 1.3, "Cura natural"):
 * - Descanso rápido (pelo menos 1 hora): teste de Constituição; recupera o resultado em PV. A partir do 5º nível,
 *   o dobro; do 10º, o triplo; do 15º, o quádruplo.
 * - Descanso longo (pelo menos 8 horas): recupera todos os PV e PM e 1 ponto de dano de habilidade temporário.
 *   Os usos diários das habilidades e talentos também voltam.
 * Nunca recupera acima do máximo. Puro (testável em Node): recebe a FichaRoll20 para ler os valores calculados.
 */
import { depoisDoDescansoGeomante, linhaDoServo } from "./geomante.mjs";
import { fimDoCombateNumeromante, linhaDoItemDosNumeros } from "./numeromante.mjs";
import { viraLich } from "./atributos-nulos.mjs";
import { fimDoCombateCronomante, linhaDoItemDoTempo } from "./cronomante.mjs";
import { linhaDoItem, novoDiaDoNecromante, TUMULOS } from "./necromante.mjs";
import { USOS_DO_DEVOTO } from "./conjuracao.mjs";
import { BASE_HEROICA, passoHeroico } from "./guerreiro.mjs";
import { inteiro } from "./motor.mjs";
import { linhasDosCompanheiros, MONTARIA, SAGRADA, mudarCompanheiro } from "./companheiro.mjs";
import { escreverEstado } from "./ladino.mjs";
import { estadoDoCavaleiro, linhaDoOrgulho } from "./cavaleiro.mjs";
import { estadoDoCruzado, linhaDoCruzado, novoDiaDoCruzado } from "./cruzado.mjs";
import { AUTOMATO, estadoDoArtifice, linhaDoArtifice, novoDiaDoArtifice } from "./artifice.mjs";
import { linhaDoAutomato, novoDiaDoAutomato } from "./automato.mjs";
import { estadoDoPaladino, linhaDoGolpe, novoDiaDoPaladino } from "./paladino.mjs";
import { estadoDoClerigo, linhaDeCanalizar, novoDiaDoClerigo } from "./clerigo.mjs";
import { estadoDoRanger, linhaDasPresas } from "./ranger.mjs";

const ATRIBUTOS = ["for", "des", "con", "int", "sab", "car"];
const NOMES = { for: "For", des: "Des", con: "Con", int: "Int", sab: "Sab", car: "Car" };

/** Multiplicador do descanso rápido pelo nível do personagem. */
export const multiplicadorDeDescanso = (nivel) => Math.min(4, 1 + Math.floor(Math.max(0, nivel) / 5));

/**
 * Descanso rápido: PV recuperados a partir do resultado do teste de Constituição.
 * @returns {{update, cura, multiplicador}}
 */
export function descansoRapido(system, ficha, resultado) {
  const multiplicador = multiplicadorDeDescanso(ficha.numero("nivel"));
  const atual = inteiro(system.pv);
  const max = ficha.numero("pv_max");
  // Mortos-vivos "não recuperam pontos de vida normalmente"
  const cura = viraLich(system) ? 0 : Math.max(0, Math.min(Math.max(0, resultado) * multiplicador, max - atual));
  return { update: cura ? { "system.pv": atual + cura } : {}, cura, multiplicador };
}

/**
 * Descanso longo.
 * @returns {{update, partes: string[]}} partes = o que foi recuperado (para o chat)
 */
export function descansoLongo(system, ficha) {
  const update = {};
  const partes = [];

  const pv = inteiro(system.pv);
  const pvMax = ficha.numero("pv_max");
  if (pv < pvMax && !viraLich(system)) { update["system.pv"] = pvMax; partes.push(`PV ${pv} → ${pvMax}`); }

  for (const [id, linha] of Object.entries(system.rep_pms ?? {})) {
    const total = ficha.numero("xpm_total", ficha.linha("pms", id));
    const atual = inteiro(linha.xpm_atual);
    if (atual < total) { update[`system.rep_pms.${id}.xpm_atual`] = total; partes.push(`PM ${atual} → ${total}`); }
  }

  let usos = 0, magias = 0;
  for (const [id, linha] of Object.entries(system.rep_talento ?? {})) {
    const max = ficha.numero("max_usos", ficha.linha("talento", id));
    // Base Heroica: o dado diminui uma categoria
    if (linha.xtal_opcao === BASE_HEROICA && inteiro(linha.xtal_estado) > 0) { update[`system.rep_talento.${id}.xtal_estado`] = passoHeroico(linha, -1); partes.push("dado da Base Heroica uma categoria menor"); }
    // Campeão do Submundo: "uma vez por dia por aliado" recomeça
    if (linha.xtal_concedido === "ladino:negocio-submundo" && linha.xtal_estado) update[`system.rep_talento.${id}.xtal_estado`] = "";
    if (max > 0 && inteiro(linha.usos_atual) < max) { update[`system.rep_talento.${id}.usos_atual`] = max; usos++; }
  }
  // Ranger: escolas e técnicas do dia; o companheiro animal descansa junto
  if (estadoDoRanger(system).u) { update[`system.rep_talento.${linhaDasPresas(system)[0]}.xtal_estado`] = escreverEstado({ ...estadoDoRanger(system), u: null }); usos++; }
  for (const [id, animal] of linhasDosCompanheiros(system)) if (![TUMULOS, AUTOMATO].includes(animal.xtal_concedido) && /"pv2?"/.test(animal.xtal_estado ?? "")) {
    const { pv, pv2, ...resto } = mudarCompanheiro(system, "pv", "", id);
    update[`system.rep_talento.${id}.xtal_estado`] = JSON.stringify(resto); partes.push([MONTARIA, SAGRADA].includes(animal.xtal_concedido) ? "PV da montaria" : "PV do companheiro animal");
  }
  if (estadoDoCavaleiro(system).u || estadoDoCavaleiro(system).res) { update[`system.rep_talento.${linhaDoOrgulho(system)[0]}.xtal_estado`] = escreverEstado({ ...estadoDoCavaleiro(system), u: null, res: null }); usos++; }
  if (linhaDoCruzado(system)?.[1].xtal_estado) { const novo = escreverEstado(novoDiaDoCruzado(system)); if (novo !== escreverEstado(estadoDoCruzado(system))) { update[`system.rep_talento.${linhaDoCruzado(system)[0]}.xtal_estado`] = novo; usos++; } }
  // Artífice: Afie e Oficina acabam; o autômato recupera os usos das modificações, e os PV só com Máquina Viva
  if (linhaDoArtifice(system)?.[1].xtal_estado) { const novo = escreverEstado(novoDiaDoArtifice(system)); if (novo !== escreverEstado(estadoDoArtifice(system))) update[`system.rep_talento.${linhaDoArtifice(system)[0]}.xtal_estado`] = novo; }
  const automato = linhaDoAutomato(system);
  if (automato?.[1].xtal_estado) { const novo = JSON.stringify(novoDiaDoAutomato(system)); if (novo !== automato[1].xtal_estado) { update[`system.rep_talento.${automato[0]}.xtal_estado`] = novo; partes.push("usos das modificações do autômato"); } }
  if (linhaDoGolpe(system)?.[1].xtal_estado) { const novo = escreverEstado(novoDiaDoPaladino(system)); if (novo !== escreverEstado(estadoDoPaladino(system))) { update[`system.rep_talento.${linhaDoGolpe(system)[0]}.xtal_estado`] = novo; usos++; } }
  if (estadoDoClerigo(system).pie || estadoDoClerigo(system).inl || estadoDoClerigo(system).luz) { update[`system.rep_talento.${linhaDeCanalizar(system)[0]}.xtal_estado`] = escreverEstado(novoDiaDoClerigo(system)); usos++; }
  if (linhaDoItem(system)?.[1].xtal_estado) { const novo = escreverEstado(novoDiaDoNecromante(system)); if (novo !== linhaDoItem(system)[1].xtal_estado) update[`system.rep_talento.${linhaDoItem(system)[0]}.xtal_estado`] = novo; }
  const dosNumeros = linhaDoItemDosNumeros(system);
  if (dosNumeros?.[1].xtal_estado) { const novo = escreverEstado(fimDoCombateNumeromante(system)); if (novo !== dosNumeros[1].xtal_estado) update[`system.rep_talento.${dosNumeros[0]}.xtal_estado`] = novo; }
  const doServo = linhaDoServo(system);
  if (doServo?.[1].xtal_estado) { const novo = escreverEstado(depoisDoDescansoGeomante(system)); if (novo !== doServo[1].xtal_estado) update[`system.rep_talento.${doServo[0]}.xtal_estado`] = novo; }
  const doTempo = linhaDoItemDoTempo(system);
  if (doTempo?.[1].xtal_estado) { const novo = escreverEstado(fimDoCombateCronomante(system)); if (novo !== doTempo[1].xtal_estado) update[`system.rep_talento.${doTempo[0]}.xtal_estado`] = novo; }
  // Magias do talento Devoto: três usos por dia cada
  for (const [id, linha] of Object.entries(system.rep_magias0 ?? {})) {
    if (inteiro(linha.xmagias_usos ?? USOS_DO_DEVOTO) < USOS_DO_DEVOTO) { update[`system.rep_magias0.${id}.xmagias_usos`] = USOS_DO_DEVOTO; magias++; }
  }
  // Usos por dia dos itens de poder (Arcano I e Focalizador I)
  const deItens = Object.entries(system.rep_itens ?? {}).filter(([, l]) => l.xitem_usos);
  for (const [id] of deItens) update[`system.rep_itens.${id}.xitem_usos`] = "";
  if (deItens.length) partes.push("usos diários dos itens de poder");
  if (magias) partes.push(`usos de ${magias} magia(s) do Devoto`);
  if (usos) partes.push(`usos diários de ${usos} habilidade(s)/talento(s)`);

  // Dano de habilidade: Temp negativo volta 1 ponto.
  for (const a of ATRIBUTOS) {
    const temp = inteiro(system[`${a}_temp`]);
    if (temp < 0) { update[`system.${a}_temp`] = temp + 1; partes.push(`${NOMES[a]} temp ${temp} → ${temp + 1}`); }
  }
  return { update, partes };
}
