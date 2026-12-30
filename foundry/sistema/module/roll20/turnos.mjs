/**
 * Contagem de turnos. O Foundry só avisa que o turno mudou (combatTurnChange); quem conta é o sistema.
 * Tudo o que dura rodadas conta no começo do turno do personagem (site: cura acelerada "no início de cada turno").
 * Puro (testável em Node); os ganchos ficam em tormenta13.mjs e o efeito em TormentaActor.comecarTurno.
 */

/**
 * Turnos que começaram entre dois momentos do combate, na ordem. Voltar um turno não conta nada; pular a rodada conta quem foi pulado.
 * A 1ª rodada fica de fora: o que foi ligado antes do combate ou como reação dura até o segundo turno do personagem.
 * @param {{round: number, turn: number|null}} antes
 * @param {{round: number, turn: number|null}} agora
 * @param {number} total  combatentes na ordem
 * @returns {{round: number, turn: number}[]}
 */
export function turnosQueComecaram(antes, agora, total) {
  const saida = [];
  if (!total || !agora?.round) return saida;
  let round = antes?.round ?? 0, turn = antes?.turn ?? -1;
  const fim = agora.turn ?? 0;
  if (round > agora.round || (round === agora.round && turn >= fim)) return saida;
  if (agora.round - round > 20) { round = agora.round - 1; turn = fim; } // rodada escrita à mão: não repete dezenas de vezes
  while (round < agora.round || turn < fim) {
    if (++turn >= total) { turn = 0; round++; }
    if (round > agora.round) break;
    if (round >= 2) saida.push({ round, turn });
  }
  return saida;
}

/** Este turno já foi contado? (o mestre voltou e avançou de novo) guardado e chave: "<combate>:<rodada>". */
export function jaContado(guardado, chave) {
  const [c, r] = String(guardado ?? "").split(":"), [combate, rodada] = String(chave).split(":");
  return c === combate && Number(r) >= Number(rodada);
}
