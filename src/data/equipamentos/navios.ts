import { ships, shipUpgrades } from './geral';

/** Separa o texto corrido dos navios em campos de ficha. */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const sizeModifier: Record<string, number> = { Grande: -1, Enorme: -2, Descomunal: -4, Colossal: -8 };

export const shipSheets = ships.map(({ name, text }) => {
  const find = (pattern: RegExp) => {
    const match = text.match(pattern);
    if (!match) throw new Error(`Ficha de navio incompleta: ${name} (${pattern})`);
    return match;
  };
  const size = find(/Embarcação (Grande|Enorme|Descomunal|Colossal)[;:]/);
  const crew = find(/Tripulação mínima (\d+), total ([^;]+);/);
  const ca = find(/CA (\d+) \(([^)]+)\)/);
  const cost = find(/Custo ([\d.]+) TO\.?/);
  const rd = text.match(/redução de dano (\d+)/)?.[1];
  return {
    name,
    id: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
    size: size[1],
    intro: sentence(text.slice(0, size.index).trim()),
    crewMin: crew[1],
    crewTotal: crew[2],
    speed: find(/Desl\. ([\d,]+m)/)[1],
    ca: ca[1],
    caDetail: ca[2],
    pv: find(/PV (\d+)|(\d+) PV/).slice(1).find(Boolean)!,
    // Quatro fichas não citam a RD. A regra da CA (10 + RD + tamanho) dá o valor.
    rd: rd ?? String(Number(ca[1]) - 10 - sizeModifier[size[1]]),
    rdFromCa: !rd,
    weapons: find(/armamento: (.+?)[;.] Custo/)[1],
    pilot: text.match(/piloto (James K\. \(.+?\+21\))/)?.[1],
    cost: `${cost[1]} TO`,
    special: text.slice(cost.index! + cost[0].length).trim()
  };
});

export const shipUpgradeSheets = shipUpgrades.map(({ name, text }) => {
  const match = text.match(/^(.*?)\s*Custo: (.+)\.$/s);
  if (!match) throw new Error(`Melhoria sem custo: ${name}`);
  return { name, text: sentence(match[1]), cost: match[2] };
});
