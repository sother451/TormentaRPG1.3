import { baseSpellCatalog, baseSpells, consolidatedSpellVariants, getSpellAlteration, spellBaseOf, getSpellLevels, withConcentration, type BaseSpell } from './magias';
import { newSpells, spellAlterations, type NewSpell } from './magias-t13';
import { spellFamilies, tableChangedSpells } from './magias-familias';
import { spellVersions, type SpellVersions } from './magias-versoes';

export type Tradition = 'arcana' | 'divina';
/** Uma versão mais forte da magia, conjurada com Aprimorar. */
export interface SpellUpgrade {
  id: string;
  name: string;
  levels: Partial<Record<Tradition, number>>;
  cost: string;
  /** Só o que muda em relação à magia-base. */
  facts: [string, string][];
  paragraphs: string[];
}
export interface SpellView {
  id: string;
  name: string;
  status: 'nova' | 'alterada' | 'base';
  /** Uma entrada por nível; quando o nível depende da lista, `list` diz qual. */
  levels: { level: number; list?: Tradition }[];
  levelText: string;
  traditions: Tradition[];
  classes: string[];
  descriptors: { slug: string; label: string }[];
  icon: string;
  /** Escolas e descritores por extenso; algumas magias não têm nenhum na fonte. */
  schoolText: string;
  facts: [string, string][];
  paragraphs: string[];
  /** Regra extra do 1.3, exibida junto do texto. */
  note?: string;
  upgrade?: { cost: string; text: string };
  /** O texto da magia foi trocado pelo do 1.3. */
  rewritten: boolean;
  versions?: SpellVersions;
  upgrades: SpellUpgrade[];
  source: string;
  search: string;
}

const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const options = (id: string) => baseSpellCatalog.filters.find((filter) => filter.id === id)?.options ?? [];
const descriptorOptions = options('descritor').filter((option) => option.value);
export const spellClasses = options('classes').map((option) => ({ ...option, label: option.label === 'Druída' ? 'Druida' : option.label }));
const deities = options('deuses');

/** 1.3: magias elementais passam a ser da escola de Evocação. */
const evocation = { slug: 'evocacao', label: 'Evocação' };
const elemental = new Set(['fogo', 'ar', 'terra', 'agua', 'sonico', 'acido', 'eletricidade', 'frio']);
export const spellDescriptors = [...descriptorOptions.map((option) => ({ slug: option.value, label: option.label })), evocation]
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

/** Magias sem escola na fonte: escolas definidas pela mesa. Milagre continua sem. */
const tableSchools: Record<string, string> = {
  'espirito-animal-i': 'invocacao', 'portal-para-o-saber': 'invocacao', 'buraco-negro': 'invocacao',
  'dano-ao-contrario': 'cura', 'dano-ao-contrario-a-distancia': 'cura',
  'barreira-de-laminas': 'evocacao', 'expandir-dominio': 'transmutacao'
};

function descriptorsOf(subtitle: string, tags: string[]) {
  const words = fold(subtitle.replace(/ de N[ií]vel.*/, '')).split(/[^a-z]+/);
  // O subtítulo da fonte tem erros de digitação; as quatro primeiras letras bastam para reconhecer.
  const fromTitle = words.flatMap((word) => descriptorOptions.filter((option) =>
    option.value === word || (word.length > 4 && option.value.length > 4 && option.value.slice(0, 4) === word.slice(0, 4))));
  const fromTags = descriptorOptions.filter((option) => tags.includes(option.value));
  const found = [...new Map([...fromTitle, ...fromTags].map((option) => [option.value, { slug: option.value, label: option.label }])).values()];
  return found.some((item) => elemental.has(item.slug)) ? [evocation, ...found] : found;
}

const levelLine = (levels: SpellView['levels'], traditions: Tradition[]) => {
  const names = { arcana: 'Arcana', divina: 'Divina' };
  if (levels.some((item) => item.list)) return levels.map((item) => `${names[item.list!]} ${item.level}`).join(' · ');
  return `Nível ${levels.map((item) => item.level).join(' ou ')} · ${traditions.map((item, index) => (index ? names[item].toLowerCase() : names[item])).join(' e ')}`;
};
const sourceLine = (source: string) => source === 'Tormenta 1.3' ? source : source.trim().replace(/\.?\s*(\d+)[,.]*$/, ', p. $1').replace('Triloga', 'Trilogia');

const rewrittenIds = new Set(['reduzir-pessoa', 'determinacao', 'vitalidade-ilusoria', 'ataque-certeiro']);

const levelIn = (spell: BaseSpell, list: Tradition) => (spell.lists.includes(list) ? spell.listLevels?.[list] ?? spell.levels[0] : undefined);
const toParagraphs = (text: string) => text.replace(/;\n+(?=(?:Fort|Ref|For|CA|PV|Foco|hab\.) )/g, '; ').split(/\n+/).filter(Boolean);
const classesOf = (spell: BaseSpell) => spellClasses.filter((option) => spell.tags.includes(option.value));
/** Classes que chegam ao 9º nível: se uma delas falta numa versão, é porque a magia não é dela. */
const fullCasters = ['mago', 'feiticeiro', 'clerigo', 'abencoado', 'druida'];

function toUpgrade(version: BaseSpell, spell: BaseSpell, traditions: Tradition[]): SpellUpgrade {
  const levels = Object.fromEntries(version.lists.map((list) => [list, levelIn(version, list)])) as SpellUpgrade['levels'];
  const values = Object.entries(levels);
  const cost = new Set(Object.values(levels)).size > 1
    ? values.map(([list, level]) => `${list} ${level} PM`).join(' · ').replace(/^a/, 'A')
    : `${values[0][1]} PM${version.lists.length < traditions.length ? ` · só ${version.lists[0]}` : ''}`;
  const plain = (value = '') => fold(value).replace(/[^a-z0-9]+/g, '');
  const facts = Object.entries(version.fields).filter(([name, value]) => {
    const before = spell.fields[name] ?? (/^(Alvo|Área|Efeito)$/.test(name) ? spell.fields['Alvo'] ?? spell.fields['Efeito'] ?? spell.fields['Área'] : undefined);
    return plain(before) !== plain(value);
  }) as [string, string][];
  const own = classesOf(version);
  const known = classesOf(spell).map((option) => option.value);
  if (own.some((option) => !known.includes(option.value)) || fullCasters.some((item) => known.includes(item) && !own.some((option) => option.value === item))) {
    facts.push(['Quem conjura', own.map((option) => option.label).join(', ')]);
  }
  return { id: version.id, name: version.name, levels, cost, facts, paragraphs: toParagraphs(version.description) };
}

function fromBase(spell: BaseSpell): SpellView {
  const alteration = getSpellAlteration(spell.name);
  let levels: SpellView['levels'] = spell.listLevels
    ? (Object.entries(spell.listLevels) as [Tradition, number][]).map(([list, level]) => ({ level, list }))
    : getSpellLevels(spell).map((level) => ({ level }));
  const family = (spellFamilies.get(spell.id) ?? []).map((id) => baseSpellCatalog.spells.find((other) => other.id === id)!);
  const traditions: Tradition[] = [...new Set([spell, ...family].flatMap((item) => item.lists))].sort();
  if (family.length) {
    // Cada lista começa na versão mais fraca que ela tem.
    const lowest = traditions.map((list) => ({ level: Math.min(...[spell, ...family].flatMap((item) => levelIn(item, list) ?? [])), list }));
    levels = new Set(lowest.map((item) => item.level)).size > 1 ? lowest : [{ level: lowest[0].level }];
  }
  const descriptors = tableSchools[spell.id]
    ? spellDescriptors.filter((item) => item.slug === tableSchools[spell.id])
    : descriptorsOf(spell.subtitle, spell.tags);
  // Fichas de criatura vêm quebradas em linhas: juntas, ficam legíveis.
  let paragraphs = toParagraphs(spell.description);
  let note: string | undefined;
  let upgrade: SpellView['upgrade'];
  if (alteration) {
    const [, before, cost, text] = alteration.text.match(/^(.*?)\s*(?:Aprimorar \((.+?)\):\s*(.+))?$/s)!;
    if (cost) upgrade = { cost, text };
    if (spell.id === 'ataque-certeiro') {
      // O 1.3 troca o bônus de +20; camuflagem, prazo e fim da magia foram confirmados pelo mestre.
      paragraphs = [before, 'Ele também ignora a chance de falha de alvos camuflados.',
        'A magia vale para 1 ataque, ou 2 se for aprimorada, e acaba assim que eles forem feitos. Os ataques devem ser feitos até o fim do seu próximo turno.'];
    } else if (rewrittenIds.has(spell.id)) paragraphs = before.split(/(?<=\.)\s{2,}/);
    else note = before || undefined;
  }
  const variants = consolidatedSpellVariants.filter((item) => item.baseId === spell.id)
    .map((item) => baseSpellCatalog.spells.find((other) => other.id === item.id)!);
  const versions = spellVersions[spell.id] && {
    ...spellVersions[spell.id],
    rows: spellVersions[spell.id].rows.map((row) => row.map((cell) => cell.startsWith('@')
      ? baseSpellCatalog.spells.find((other) => other.id === cell.slice(1))!.fields['Duração']
      : cell))
  };
  if (variants.length && !versions?.title && versions?.rows.length !== variants.length + 1) throw new Error(`Versões de ${spell.name} não conferem`);
  return {
    id: spell.id,
    name: spell.name.replace(/ I$/, ''),
    status: alteration || tableChangedSpells.has(spell.id) ? 'alterada' : 'base',
    levels,
    levelText: levelLine(levels, traditions),
    traditions,
    classes: spellClasses.map((option) => option.value).filter((item) => [spell, ...family].some((version) => version.tags.includes(item))),
    descriptors,
    icon: `magia-${(descriptors.find((item) => item.slug !== 'evocacao') ?? descriptors[0])?.slug ?? 'sem-escola'}`,
    schoolText: descriptors.map((item) => item.label).join(', ') || (spell.id === 'magia-curinga-i' ? 'Escola da magia imitada' : 'Sem escola'),
    facts: [...(!spell.fields['Tempo de Execução'] && spell.tags.includes('completa') ? [['Tempo de Execução', 'Ação Completa'] as [string, string]] : []), ...Object.entries(spell.fields)],
    paragraphs,
    note,
    upgrade,
    rewritten: rewrittenIds.has(spell.id),
    versions,
    upgrades: family.map((version) => toUpgrade(version, spell, traditions)),
    source: sourceLine(spell.source),
    search: fold([spell.name, ...[...variants, ...family].map((item) => item.name), ...family.map((item) => item.description), ...descriptors.map((item) => item.label),
      ...deities.filter((option) => spell.tags.includes(option.value)).map((option) => option.label), spell.source, ...paragraphs, note ?? '', upgrade?.text ?? ''].join(' '))
  };
}

/** O documento do 1.3 abrevia as ações; aqui ficam como nas outras magias. */
const actionNames: Record<string, string> = { 'Padrão': 'Ação Padrão', 'Completa': 'Ação Completa', 'Movimento': 'Ação de Movimento' };

function fromNew(spell: NewSpell): SpellView {
  const [description, upgradeText] = spell.description.split(/\s*Aprimorar \(\+1 PM\):\s*/);
  const traditions = [...new Set(spell.lists.map((list) => (list.tradition === 'Arcano' ? 'arcana' : 'divina') as Tradition))].sort();
  const slug = fold(spell.school);
  const levels = [...new Set(spell.lists.map((list) => list.level))].map((level) => ({ level }));
  return {
    id: spell.id,
    name: spell.name,
    status: 'nova',
    levels,
    levelText: levelLine(levels, traditions),
    traditions,
    classes: [],
    descriptors: [{ slug, label: spell.school }],
    icon: `magia-${slug}`,
    schoolText: spell.school,
    facts: withConcentration(spell.id, [['Tempo de Execução', actionNames[spell.action] ?? spell.action], ['Alcance', spell.range], ['Alvo ou Efeito', spell.effect], ['Duração', spell.duration], ['Teste de Resistência', spell.resistance]]),
    paragraphs: [description],
    upgrade: upgradeText ? { cost: '+1 PM', text: upgradeText } : undefined,
    rewritten: false,
    upgrades: [],
    source: 'Tormenta 1.3',
    search: fold([spell.name, spell.school, spell.description].join(' '))
  };
}

export const spellViews = [...newSpells.map(fromNew), ...baseSpells.map(fromBase)].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

// Toda alteração do documento precisa ter a sua magia.
for (const alteration of spellAlterations) {
  if (!spellViews.some((spell) => spell.status === 'alterada' && getSpellAlteration(spell.name) === alteration)) throw new Error(`Alteração sem magia: ${alteration.name}`);
}

/** "Como bola de fogo, mas...": acha a magia citada no começo do texto. */
const byLength = [
  ...spellViews.map((spell) => ({ id: spell.id, name: spell.name, path: `${spell.id}/` })),
  ...[...spellBaseOf].map(([id, base]) => ({ id: base, name: baseSpellCatalog.spells.find((spell) => spell.id === id)!.name, path: spellFamilies.get(base)?.includes(id) ? `${base}/#${id}` : `${base}/` }))
].map((item) => ({ ...item, key: fold(item.name) })).sort((a, b) => b.key.length - a.key.length);
export function splitReference(text: string, selfId: string) {
  const start = text.match(/^Como (?:a magia )?/)?.[0];
  if (!start) return null;
  const rest = fold(text.slice(start.length));
  const found = byLength.find((item) => rest.startsWith(item.key) && !/^[a-z]/.test(rest.slice(item.key.length)));
  if (!found || found.path === `${selfId}/`) return null;
  const end = start.length + found.key.length;
  return { before: start, label: text.slice(start.length, end), after: text.slice(end), path: found.path };
}
