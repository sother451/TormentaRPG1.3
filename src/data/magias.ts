import catalog from './spells-base.json';
import concentration from './magias-concentracao.json';
import { newSpells, spellAlterations, type NewSpell } from './magias-t13';
import { negativeLevelSpells, negativeLevelText, removedSpells, spellFamilies, spellPatches, tableSpells } from './magias-familias';

export interface BaseSpell {
  id: string;
  name: string;
  tags: string[];
  url: string;
  fields: Record<string,string>;
  description: string;
  source: string;
  subtitle: string;
  levels: number[];
  /** Tipo da magia. Não dá para deduzir pelas classes: bardos conjuram dos dois tipos. */
  lists: ('arcana' | 'divina')[];
  /** Só nas magias cujo nível muda conforme a lista. */
  listLevels?: { arcana?: number; divina?: number };
}

/** A mesa não usa XP: 1 XP de custo vale 5 TO. spells-base.json mantém os custos em XP, como na fonte. */
const goldPerXp = 5;
const toGold = (amount: string) => (Number(amount.replace(/\./g, '')) * goldPerXp).toLocaleString('pt-BR', { useGrouping: 'always' } as Intl.NumberFormatOptions) + ' TO';
const costsInGold = (text: string) =>
  text.replace(/(\d[\d.]*)\s*XP\b/g, (_, amount) => toGold(amount)).replace(/custo (?:de|em) XP/g, 'custo em ouro');

const baseCatalog = catalog as {
  meta: Record<string, unknown>;
  filters: Array<{id:string;options:Array<{value:string;label:string}>}>;
  spells: BaseSpell[];
};

/** Catálogo da fonte com as trocas da mesa: magias retiradas, textos novos e versões criadas. */
const patched = baseCatalog.spells.filter((spell) => !removedSpells[spell.id]).map((spell): BaseSpell => {
  if (!spellPatches[spell.id]) return spell;
  const { replaceFields, fields, addTags = [], ...patch } = spellPatches[spell.id];
  return { ...spell, ...patch, tags: [...spell.tags, ...addTags], fields: replaceFields ? fields! : { ...spell.fields, ...fields } };
});
const created = tableSpells.map(({ like, fields, ...spell }): BaseSpell => {
  const model = patched.find((other) => other.id === like)!;
  return { ...model, ...spell, listLevels: undefined, fields: { ...model.fields, ...fields }, source: 'Tormenta 1.3' };
});

const oldNegativeLevels = /[Cc]ada nível negativo impõe uma penalidade[^]*?magia de mais alto nível que pode lançar\./;
const withNegativeLevels = ({ id, description }: BaseSpell) => {
  if (!negativeLevelSpells.has(id)) return description;
  if (!oldNegativeLevels.test(description)) throw new Error(`Trecho de níveis negativos não encontrado em ${id}`);
  // Em Toque do Inumano o trecho vem depois de "duram por uma hora, e".
  return description.replace(/, e (?=cada nível negativo impõe)/, '. ').replace(oldNegativeLevels, negativeLevelText);
};

/** 1.3: magias que passaram a ser de concentração. A duração do livro continua visível, porque talentos e classes olham para ela. */
const concentrationSpells: Record<string, { original: string; nova: string }> = concentration;
export function withConcentration(id: string, facts: [string, string][]): [string, string][] {
  const change = concentrationSpells[id];
  if (!change) return facts;
  if (!facts.some(([name, value]) => name === 'Duração' && value === change.original)) throw new Error(`Duração original não confere em ${id}`);
  return facts.flatMap((fact): [string, string][] => fact[0] === 'Duração' ? [['Duração', change.nova], ['Duração original', change.original]] : [fact]);
}

export const baseSpellCatalog = {
  ...baseCatalog,
  spells: [...patched, ...created].map((spell) => ({
    ...spell,
    description: costsInGold(withNegativeLevels(spell)),
    fields: Object.fromEntries(withConcentration(spell.id, Object.entries(spell.fields)).map(([name, value]) =>
      /^Custo (de|em) XP$/.test(name)
        ? ['Custo em ouro', /^\d+$/.test(value) ? toGold(value) : costsInGold(value)]
        : [name, value]
    ))
  }))
};

export const consolidatedSpellVariants = [
  // A alteração 1.3 transforma versões antigas em aprimoramentos/versões da magia-base.
  { id:'arma-elemental-em-massa', baseId:'arma-elemental' },
  { id:'arma-magica-maior', baseId:'arma-magica' },
  { id:'arma-magica-suprema', baseId:'arma-magica' },
  { id:'armadura-arcana-maior', baseId:'armadura-arcana' },
  { id:'armadura-arcana-suprema', baseId:'armadura-arcana' },
  { id:'ataque-certeiro-maior', baseId:'ataque-certeiro' },
  { id:'curar-ferimentos-moderados', baseId:'curar-ferimentos-leves' },
  { id:'curar-ferimentos-graves', baseId:'curar-ferimentos-leves' },
  { id:'curar-ferimentos-criticos', baseId:'curar-ferimentos-leves' },
  { id:'escudo-arcano-maior', baseId:'escudo-arcano' },
  { id:'escudo-arcano-supremo', baseId:'escudo-arcano' },
  { id:'espirito-animal-ii', baseId:'espirito-animal-i' },
  { id:'espirito-animal-iii', baseId:'espirito-animal-i' },
  { id:'espirito-animal-iv', baseId:'espirito-animal-i' },
  { id:'espirito-animal-v', baseId:'espirito-animal-i' },
  { id:'invocar-monstro-ii', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-iii', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-iv', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-v', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-vi', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-vii', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-viii', baseId:'invocar-monstro-i' },
  { id:'invocar-monstro-ix', baseId:'invocar-monstro-i' },
  { id:'magia-curinga-ii', baseId:'magia-curinga-i' },
  { id:'magia-curinga-iii', baseId:'magia-curinga-i' },
  { id:'magia-curinga-iv', baseId:'magia-curinga-i' },
  { id:'magia-curinga-v', baseId:'magia-curinga-i' },
  { id:'magia-curinga-vi', baseId:'magia-curinga-i' },
  { id:'magia-curinga-vii', baseId:'magia-curinga-i' },
  { id:'magia-curinga-viii', baseId:'magia-curinga-i' },
  { id:'infligir-ferimentos-moderados', baseId:'infligir-ferimentos-leves' },
  { id:'infligir-ferimentos-graves', baseId:'infligir-ferimentos-leves' },
  { id:'infligir-ferimentos-criticos', baseId:'infligir-ferimentos-leves' },
  { id:'pedra-encantada-maior', baseId:'pedra-encantada' },
  { id:'presa-magica-maior', baseId:'presa-magica' },
  { id:'presa-magica-suprema', baseId:'presa-magica' },
  { id:'choque-estatico-maior', baseId:'choque-estatico' },
  { id:'combustao-em-massa', baseId:'combustao' },
  { id:'misseis-magicos-maior', baseId:'misseis-magicos' },
  { id:'misseis-magicos-supremo', baseId:'misseis-magicos' }
];

/** Todas as magias que viraram versão de outra: id antigo → magia-base. */
export const spellBaseOf = new Map([
  ...consolidatedSpellVariants.map((entry) => [entry.id, entry.baseId] as const),
  ...[...spellFamilies].flatMap(([base, versions]) => versions.map((id) => [id, base] as const))
]);
for (const id of [...spellFamilies.keys(), ...spellBaseOf.keys()]) {
  if (!baseSpellCatalog.spells.some((spell) => spell.id === id)) throw new Error(`Família com magia desconhecida: ${id}`);
}

for (const id of Object.keys(concentrationSpells)) {
  if (![...baseSpellCatalog.spells, ...newSpells].some((spell) => spell.id === id)) throw new Error(`Concentração em magia desconhecida: ${id}`);
}

export const rawBaseSpellCount = baseSpellCatalog.spells.length;
export const consolidatedSpellVariantCount = spellBaseOf.size;
export const baseSpells = baseSpellCatalog.spells.filter((spell) => !spellBaseOf.has(spell.id));

const normalizeSpellName = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const alterationsBySpellName = new Map(
  spellAlterations.map((entry) => [normalizeSpellName(entry.name), entry])
);

const alterationAliases: Record<string,string> = {
  'detectar o mal bem caos ordem': 'detectar mal bem caos ordem',
  'espirito animal i': 'espirito animal',
  'invocar monstro i': 'invocar monstro',
  'magia curinga i': 'magia curinga'
};

export const newSpellById = new Map(newSpells.map((spell) => [spell.id, spell]));

export const allSpellCount = baseSpells.length + newSpells.length;

export function getSpellAlteration(name: string) {
  const normalized = normalizeSpellName(name);
  return alterationsBySpellName.get(normalized)
    ?? alterationsBySpellName.get(alterationAliases[normalized] ?? '');
}

export function getSpellLevels(spell: BaseSpell) {
  const alteration = getSpellAlteration(spell.name);
  return alteration?.levels?.length ? alteration.levels : spell.levels;
}

export function isNewSpell(value: BaseSpell | NewSpell): value is NewSpell {
  return 'lists' in value;
}
