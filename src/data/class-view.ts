import type { ClassDetail, ClassSection } from './class-details/schema';

/** Prepara os dados de uma classe para a página: liga a tabela de níveis às habilidades e separa as listas de escolha. */

const plain = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const slugify = (text: string) => plain(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const cleanTitle = (title: string | null) => (title ?? '').replace(/\s*:\s*$/, '');

const smallWords = new Set(['de', 'do', 'da', 'dos', 'das']);
const words = (text: string) =>
  plain(text)
    .replace(/\(.*?\)/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !smallWords.has(word))
    .map((word) => word.replace(/s$/, ''));

// A tabela da fonte escreve estes nomes de outro jeito.
const tableAliases: Record<string, string> = {
  'Ativação Metamagia': 'Ativação Matemágica',
  'Controlar Construtos': 'Controlar Constructo',
  'Fabricar Itens': 'Fabricar Item',
  'O Rei da Morte': 'Rei da Morte'
};

// Ganhos que apontam direto para uma lista da classe.
const listAliases: Record<string, string> = {
  'Habilidade de Companheiro': 'companheiros-animais',
  'Habilidade de Familiar': 'familiares'
};

export interface ClassAbility {
  id: string;
  title: string;
  levels: string[];
  section: ClassSection;
  lists: ClassSystem[];
}

export interface ClassOption {
  id: string;
  title: string;
  meta: string[];
  paragraphs: string[];
  tables: ClassSection['tables'];
}

export interface ClassSystem {
  id: string;
  title: string;
  intro: ClassSection;
  options: ClassOption[];
}

export interface FeaturePiece {
  text: string;
  id: string | null;
}

/** Linhas curtas de custo, ação e pré-requisito sobem para o título da opção. */
const metaLine = /^(Custo|Pré-requisitos?|Requisito|Ação Necessária|Duração)\s*:\s*(.*)$/i;

export const toOption = (title: string | null, prefix: string, paragraphs: string[], tables: ClassSection['tables'] = []): ClassOption => {
  const meta: string[] = [];
  const name = cleanTitle(title);
  const style = name.match(/^(.*?)\s*\((Estilo [^)]+)\)$/);
  if (style) meta.push(style[2]);
  let start = 0;
  for (const paragraph of paragraphs) {
    const match = paragraph.match(metaLine);
    if (!match || match[2].length > 60) break;
    if (match[2]) meta.push(/requisito/i.test(match[1]) ? match[2] : `${match[1].replace(/ Necessária/i, '')}: ${match[2]}`);
    start += 1;
  }
  const label = style ? style[1] : name;
  return { id: `${prefix}-${slugify(label)}`, title: label, meta: meta.map((item) => item.replace(/\.$/, '')), paragraphs: paragraphs.slice(start), tables };
};

export const buildClassView = (detail: ClassDetail) => {
  const systems: ClassSystem[] = [];
  const abilities: ClassAbility[] = [];

  for (const section of detail.sections) {
    const title = cleanTitle(section.title);
    if (section.level === 1) {
      systems.push({ id: slugify(title), title, intro: section, options: [] });
    } else if (systems.length) {
      const system = systems[systems.length - 1];
      system.options.push(toOption(section.title, system.id, section.paragraphs, section.tables));
    } else {
      abilities.push({ id: `hab-${slugify(title)}`, title, levels: [], section, lists: [] });
    }
  }

  const find = (piece: string) => {
    const target = words(tableAliases[piece.replace(/\s*\(.*$/, '')] ?? piece);
    let best: ClassAbility | null = null;
    for (const ability of abilities) {
      const own = words(ability.title);
      if (own.length && own.every((word, i) => word === target[i]) && (!best || own.length > words(best.title).length)) best = ability;
    }
    return best;
  };

  const rows = detail.progression.rows.map((row) => ({
    level: row[0],
    bba: row[1],
    features: (row[2] ?? '')
      .split(/,(?!\d)(?![^(]*\))/)
      .map((text) => text.trim())
      .filter((text) => text && !/^[-–—]$/.test(text))
      .map((text): FeaturePiece => {
        const ability = find(text);
        if (ability && !ability.levels.includes(row[0])) ability.levels.push(row[0]);
        return { text, id: ability?.id ?? systems.find((system) => system.id === listAliases[text])?.id ?? null };
      }),
    extra: row.slice(3)
  }));

  // Colunas próprias (Magias, Truques...) apontam para a habilidade ou lista de mesmo nome.
  const columns = detail.progression.headers.slice(3).map((label, index) => {
    const ability = find(label);
    if (ability && !ability.levels.length) {
      const first = detail.progression.rows.find((row) => row[index + 3]?.trim());
      if (first) ability.levels.push(first[0]);
    }
    const id = ability?.id ?? systems.find((system) => words(system.title)[0] === words(label)[0])?.id ?? null;
    return { label, id };
  });

  for (const ability of abilities) {
    const text = plain(ability.section.paragraphs.join(' '));
    ability.lists = systems.filter((system) => text.includes(plain(system.title)) || system.title === ability.title);
  }

  const last = detail.progression.rows.at(-1);
  const ratio = last ? Number(last[1].replace('+', '')) / detail.progression.rows.length : 0;
  const bba = ratio >= 1 ? 'Completo' : ratio >= 0.7 ? 'Intermediário' : 'Baixo';

  const hp = detail.basics.hitPoints?.match(/(?:começa com (\d+)[\s\S]*?)?ganha (\d+)/);
  return { abilities, systems, rows, columns, bba, hpStart: hp?.[1] ?? null, hpLevel: hp?.[2] ?? null };
};
