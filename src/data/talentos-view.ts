import { talents, type TalentEntry } from './talentos';

/** O que a página mostra a partir do texto dos pré-requisitos. Nenhuma regra nasce aqui. */
export interface TalentView extends TalentEntry {
  level: number;
  deity: string | null;
  races: string[];
  /** Pré-requisitos cortados em pedaços; os que são outro talento levam o id dele. */
  requires: { text: string; id?: string }[][];
  opens: { id: string; name: string }[];
}

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Só letras que não mudam de tamanho ao perder o acento, para os cortes caírem no lugar certo.
const flat = (text: string) => [...text].map((char) => plain(char)[0] ?? char).join('');

const raceNames = ['Aggelus', 'Anão', 'Bugbear', 'Centauro', 'Elfo', 'Elfo-do-Céu', 'Elfo-do-Mar', 'Elfo Sombrio', 'Gnoll', 'Goblin', 'Halfling', 'Hobgoblin', 'Humano', 'Lefou', 'Medusa', 'Meio-Dríade', 'Meio-Elfo', 'Minotauro', 'Nagah', 'Orc', 'Qareen', 'Sprite', 'Sulfure', 'Trog', 'Velocis'];

// O documento escreve estes nomes de outro jeito nos pré-requisitos.
const aliases: Record<string, string> = { 'usar escudo': 'Usar Escudos' };
const targets = [
  ...talents.map((talent) => [flat(talent.name), talent] as const),
  ...Object.entries(aliases).map(([text, name]) => [text, talents.find((talent) => talent.name === name)!] as const)
].sort((a, b) => b[0].length - a[0].length);
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const finder = new RegExp(`(?<![\\p{L}\\d-])(${targets.map(([name]) => escape(name)).join('|')})(?![\\p{L}\\d-])`, 'gu');

const link = (text: string, owner: TalentEntry) => {
  const pieces: { text: string; id?: string }[] = [];
  let last = 0;
  for (const match of flat(text).matchAll(finder)) {
    const before = flat(text).slice(0, match.index);
    const after = flat(text).slice(match.index + match[0].length);
    // "Devoto do Caos" é o reino da divindade; "Treinado em..." é perícia; "talento da Tormenta" é o grupo.
    if (/^ d(e|as?|os?) /.test(after) && match[0] === 'devoto') continue;
    if (/treinado em [^,;]*$/.test(before)) continue;
    const target = targets.find(([name]) => name === match[0])![1];
    if (target.id === owner.id) continue;
    // Nos raciais, "Visão no Escuro" é a característica da raça, não o talento da Tormenta.
    if (match[0] === 'visao no escuro' && target.groupSlug !== owner.groupSlug) continue;
    if (match.index > last) pieces.push({ text: text.slice(last, match.index) });
    pieces.push({ text: text.slice(match.index, match.index + match[0].length), id: target.id });
    last = match.index + match[0].length;
  }
  if (last < text.length) pieces.push({ text: text.slice(last) });
  return pieces;
};

const levelOf = (text: string) => {
  const found = [...text.matchAll(/(magias? de )?(\d+)\s*[º°]\s*n[ií]vel/gi)].filter((match) => !match[1]).map((match) => Number(match[2]));
  return Math.max(1, ...found);
};

const views: TalentView[] = talents.map((talent) => {
  const text = talent.prerequisites.join(', ');
  const words = text.split(/[,.]| ou | e /).map((word) => word.trim());
  return {
    ...talent,
    level: levelOf(text),
    deity: text.match(/^Devoto d(?:as?|os?) ([^,.]+)/)?.[1].trim() ?? null,
    races: raceNames.filter((race) => words.includes(race)),
    requires: talent.prerequisites.map((item) => link(item, talent)),
    opens: []
  };
});
const byId = new Map(views.map((view) => [view.id, view]));
for (const view of views) {
  for (const id of new Set(view.requires.flat().flatMap((piece) => piece.id ?? []))) {
    byId.get(id)!.opens.push({ id: view.id, name: view.name });
  }
}

const sort = (items: string[]) => [...new Set(items)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
export const talentViews = views;
export const talentDeities = sort(views.flatMap((view) => view.deity ?? []));
export const talentRaces = sort(views.flatMap((view) => view.races));
export const talentLevels = [...new Set(views.map((view) => view.level))].sort((a, b) => a - b);
