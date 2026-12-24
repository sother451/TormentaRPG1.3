import type { ClassDetail, ClassSection } from './class-details/schema';
import { buildClassView, slugify } from './class-view';

/** Classe em construção na página Criar classe: o que a pessoa escreve, e a conversão para o formato das páginas do site. */

export interface DraftAbility { title: string; text: string; levels: Record<string, string> }
export interface DraftOption { title: string; text: string }
export interface DraftList { title: string; text: string; options: DraftOption[] }
export interface DraftColumn { label: string; values: Record<string, string> }
export interface DraftTalent { name: string; extra: string; text: string }

export interface ClassDraft {
  kind: 'basic' | 'prestige';
  family: string;
  prestigeFamily: string;
  name: string;
  author: string;
  pitch: string;
  hpStart: string;
  hpLevel: string;
  bba: 'full' | 'three-quarters' | 'half';
  trainedSkills: string;
  skills: string[];
  skillsNote: string;
  bonusTalents: string;
  requirements: string;
  abilities: DraftAbility[];
  columns: DraftColumn[];
  lists: DraftList[];
  talents: DraftTalent[];
}

export const talentLevels = [4, 8, 12, 16, 20];
export const prestigeFamilies = ['Homebrew de Prestígio', 'Classes de Prestígio'];
export const levelCount = (draft: ClassDraft) => (draft.kind === 'prestige' ? 10 : 20);

export const emptyDraft = (): ClassDraft => ({
  kind: 'basic', family: 'Homebrew', prestigeFamily: prestigeFamilies[0], name: '', author: '', pitch: '',
  hpStart: '', hpLevel: '', bba: 'full', trainedSkills: '', skills: [], skillsNote: '', bonusTalents: '', requirements: '',
  abilities: [{ title: '', text: '', levels: {} }], columns: [], lists: [],
  talents: Array.from({ length: 15 }, () => ({ name: '', extra: '', text: '' }))
});

type Raw = Record<string, unknown>;
const str = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
const arr = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []);
const texts = (value: unknown) => {
  const levels: Record<string, string> = {};
  if (value && typeof value === 'object') {
    for (const [key, text] of Object.entries(value)) if (Number(key) >= 1 && Number(key) <= 20) levels[Number(key)] = str(text);
  }
  return levels;
};

/** Aceita um rascunho ou arquivo salvo, mesmo incompleto, e devolve sempre o formato certo. */
export const readDraft = (raw: Raw): ClassDraft => {
  const base = emptyDraft();
  const field = <K extends keyof ClassDraft>(key: K) => str(raw[key]) || (base[key] as string);
  const talents = arr(raw.talents);
  return {
    kind: raw.kind === 'prestige' ? 'prestige' : 'basic',
    family: field('family'),
    prestigeFamily: prestigeFamilies.includes(str(raw.prestigeFamily)) ? str(raw.prestigeFamily) : base.prestigeFamily,
    name: field('name'), author: field('author'), pitch: field('pitch'),
    hpStart: field('hpStart'), hpLevel: field('hpLevel'),
    bba: raw.bba === 'half' || raw.bba === 'three-quarters' ? raw.bba : 'full',
    trainedSkills: field('trainedSkills'),
    skills: Array.isArray(raw.skills) ? raw.skills.map(str).filter(Boolean) : [],
    skillsNote: field('skillsNote'), bonusTalents: field('bonusTalents'), requirements: field('requirements'),
    abilities: arr(raw.abilities).map((item) => ({ title: str(item.title), text: str(item.text), levels: texts(item.levels) })),
    columns: arr(raw.columns).map((item) => ({ label: str(item.label), values: texts(item.values) })),
    lists: arr(raw.lists).map((item) => ({
      title: str(item.title), text: str(item.text),
      options: arr(item.options).map((option) => ({ title: str(option.title), text: str(option.text) }))
    })),
    talents: base.talents.map((empty, index) => talents[index]
      ? { name: str(talents[index].name), extra: str(talents[index].extra), text: str(talents[index].text) }
      : empty)
  };
};

const bbaAt = (level: number, type: ClassDraft['bba']) =>
  `+${type === 'half' ? Math.floor(level / 2) : type === 'three-quarters' ? Math.floor((level * 3) / 4) : level}`;

/** Quem digita usa "-" ou "•" nos tópicos; o site usa "*". */
const body = (text: string) => (text.trim() ? [text.trim().replace(/^[ \t]*[-–•][ \t]+/gm, '* ')] : []);

export const featuresAt = (draft: ClassDraft, level: number) =>
  draft.abilities
    .filter((ability) => ability.title.trim() && ability.levels[level] !== undefined)
    .map((ability) => ability.title.trim() + (ability.levels[level].trim() ? ` (${ability.levels[level].trim()})` : ''));

export const toDetail = (draft: ClassDraft, skillLabel: (name: string) => string): ClassDetail => {
  const prestige = draft.kind === 'prestige';
  const name = draft.name.trim() || 'Classe sem nome';
  const levels = Array.from({ length: levelCount(draft) }, (_, index) => index + 1);
  const columns = draft.columns.filter((column) => column.label.trim());
  const section = (title: string, text: string, level?: number): ClassSection => ({ title: title.trim() || 'Sem nome', level, paragraphs: body(text), tables: [] });
  const family = prestige ? draft.prestigeFamily : draft.family;
  return {
    kind: draft.kind,
    origin: family.startsWith('Homebrew') ? 'homebrew' : 'tormenta-1.3',
    author: draft.author.trim(),
    bbaType: draft.bba,
    slug: slugify(name),
    name,
    family,
    sourceDocId: '',
    sourceTitle: 'Classe da comunidade',
    status: 'complete',
    editorialNotes: [],
    requirements: prestige ? draft.requirements.split('\n').map((line) => line.replace(/^\s*[-–•*]\s+/, '').trim()).filter(Boolean) : undefined,
    basics: {
      hitPoints: !draft.hpLevel ? null : prestige
        ? `ganha ${draft.hpLevel} PV (+mod. Con) por nível.`
        : `começa com ${draft.hpStart || 0} pontos de vida (+ Mod. de Con) e ganha ${draft.hpLevel} PV (+mod. Con) por nível seguinte.`,
      trainedSkills: draft.trainedSkills.trim() || null,
      classSkills: [draft.skills.map(skillLabel).join(', '), draft.skillsNote.trim()].filter(Boolean).join('. ') || null,
      bonusTalents: draft.bonusTalents.trim() || null
    },
    progression: {
      headers: ['Nível', 'BBA', 'Habilidades', ...columns.map((column) => column.label.trim())],
      rows: levels.map((level) => [`${level}º`, bbaAt(level, draft.bba), featuresAt(draft, level).join(', '), ...columns.map((column) => column.values[level]?.trim() || '—')])
    },
    sections: [
      ...draft.abilities.filter((ability) => ability.title.trim() || ability.text.trim()).map((ability) => section(ability.title, ability.text)),
      ...draft.lists.flatMap((list) => [section(list.title, list.text, 1), ...list.options.map((option) => section(option.title, option.text, 2))])
    ],
    classTalents: prestige ? [] : draft.talents.flatMap((talent, index) => (talent.name.trim() || talent.text.trim() ? [{
      id: `talento-${slugify(talent.name)}-${index + 1}`,
      name: talent.name.trim() || 'Sem nome',
      prerequisite: talent.extra.trim() || null,
      prerequisiteLevel: talentLevels[Math.floor(index / 3)],
      paragraphs: body(talent.text)
    }] : []))
  };
};

/** Abre uma classe pronta (ou um arquivo do editor antigo) para continuar escrevendo. */
export const fromDetail = (detail: ClassDetail, skillNames: string[]): ClassDraft => {
  const view = buildClassView(detail);
  const join = (section: ClassSection) => [
    ...section.paragraphs,
    ...(section.tables ?? []).flatMap((table) => [table.headers.join(' | '), ...table.rows.map((row) => row.join(' | '))])
  ].join('\n');
  const abilities: DraftAbility[] = view.abilities.map((ability) => ({ title: ability.title, text: join(ability.section), levels: {} }));
  const loose = new Map<string, DraftAbility>();
  view.rows.forEach((row, index) => row.features.forEach((piece) => {
    const at = view.abilities.findIndex((ability) => ability.id === piece.id);
    const detailText = piece.text.match(/\((.*)\)\s*$/)?.[1] ?? '';
    if (at >= 0) { abilities[at].levels[index + 1] = detailText; return; }
    const title = piece.text.replace(/\s*\(.*\)\s*$/, '');
    if (!loose.has(title)) loose.set(title, { title, text: '', levels: {} });
    loose.get(title)!.levels[index + 1] = detailText;
  }));
  const classSkills = detail.basics.classSkills ?? '';
  const last = Number(detail.progression.rows.at(-1)?.[1]?.replace('+', '')) / detail.progression.rows.length;
  const prestige = detail.kind === 'prestige';
  const draft = emptyDraft();
  talentLevels.forEach((level, group) => {
    detail.classTalents.filter((talent) => talent.prerequisiteLevel === level).slice(0, 3).forEach((talent, position) => {
      draft.talents[group * 3 + position] = {
        name: talent.name,
        extra: (talent.prerequisite ?? '').replace(/^\d+º\s+n[ií]vel\s+d[eoa]s?\s+[^.;]+(\.\s*|$)/i, ''),
        text: talent.paragraphs.join('\n')
      };
    });
  });
  return {
    ...draft,
    kind: prestige ? 'prestige' : 'basic',
    family: prestige ? draft.family : detail.family,
    prestigeFamily: prestige && prestigeFamilies.includes(detail.family) ? detail.family : draft.prestigeFamily,
    name: detail.name,
    author: detail.author ?? '',
    hpStart: view.hpStart ?? '',
    hpLevel: view.hpLevel ?? '',
    bba: detail.bbaType ?? (last >= 1 ? 'full' : last >= 0.7 ? 'three-quarters' : 'half'),
    trainedSkills: detail.basics.trainedSkills ?? '',
    skills: skillNames.filter((name) => classSkills.includes(name)),
    bonusTalents: detail.basics.bonusTalents ?? '',
    requirements: (detail.requirements ?? []).join('\n'),
    abilities: [...abilities, ...loose.values()],
    columns: view.columns.map((column, index) => ({ label: column.label, values: Object.fromEntries(view.rows.map((row, level) => [level + 1, row.extra[index] ?? ''])) })),
    lists: view.systems.map((system) => ({
      title: system.title,
      text: join(system.intro),
      options: system.options.map((option) => ({ title: option.title, text: [...option.meta, join({ title: null, paragraphs: option.paragraphs, tables: option.tables })].join('\n') }))
    }))
  };
};

/** O que ainda falta, com o id da caixa para onde o aviso leva. */
export const missing = (draft: ClassDraft, taken: string[] = []) => {
  const list: { text: string; target: string }[] = [];
  const need = (value: string, text: string, target: string) => { if (!value.trim()) list.push({ text, target }); };
  const prestige = draft.kind === 'prestige';
  need(draft.name, 'Nome da classe', 'ed-name');
  if (taken.includes(slugify(draft.name))) list.push({ text: 'Outro nome: já existe uma classe assim no site', target: 'ed-name' });
  need(draft.author, 'Seu nome', 'ed-author');
  if (!prestige) need(draft.hpStart, 'PV no 1º nível', 'ed-hpStart');
  need(draft.hpLevel, 'PV por nível', 'ed-hpLevel');
  if (prestige) need(draft.requirements, 'Requisitos', 'ed-requirements');
  else {
    need(draft.trainedSkills, 'Perícias treinadas', 'ed-trainedSkills');
    if (!draft.skills.length) list.push({ text: 'Perícias de classe', target: 'ed-skills' });
    need(draft.bonusTalents, 'Talentos adicionais', 'ed-bonusTalents');
  }
  if (!draft.abilities.length) list.push({ text: 'Pelo menos uma habilidade', target: 'ed-add-ability' });
  const seen = new Set<string>();
  draft.abilities.forEach((ability, index) => {
    const label = ability.title.trim() || `Habilidade ${index + 1}`;
    const id = `ed-ability-${index}`;
    need(ability.title, `${label}: nome`, `${id}-title`);
    if (ability.title.includes(',')) list.push({ text: `${label}: tire a vírgula do nome`, target: `${id}-title` });
    if (ability.title.trim() && seen.has(slugify(ability.title))) list.push({ text: `${label}: nome repetido`, target: `${id}-title` });
    seen.add(slugify(ability.title));
    if (!Object.keys(ability.levels).some((level) => Number(level) <= levelCount(draft))) list.push({ text: `${label}: nível`, target: `${id}-levels` });
    need(ability.text, `${label}: descrição`, `${id}-text`);
  });
  draft.columns.forEach((column, index) => need(column.label, `Coluna extra ${index + 1}: nome`, `ed-column-${index}`));
  draft.lists.forEach((item, index) => {
    const label = item.title.trim() || `Lista ${index + 1}`;
    need(item.title, `${label}: nome`, `ed-list-${index}-title`);
    if (!item.options.length) list.push({ text: `${label}: pelo menos uma opção`, target: `ed-list-${index}-add` });
    item.options.forEach((option, at) => {
      const name = option.title.trim() || `opção ${at + 1}`;
      need(option.title, `${label}, ${name}: nome`, `ed-list-${index}-${at}-title`);
      need(option.text, `${label}, ${name}: descrição`, `ed-list-${index}-${at}-text`);
    });
  });
  if (!prestige) draft.talents.forEach((talent, index) => {
    const label = talent.name.trim() || `Talento ${index % 3 + 1} do ${talentLevels[Math.floor(index / 3)]}º nível`;
    need(talent.name, `${label}: nome`, `ed-talent-${index}-name`);
    need(talent.text, `${label}: descrição`, `ed-talent-${index}-text`);
  });
  return list;
};
