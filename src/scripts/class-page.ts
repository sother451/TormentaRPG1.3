import type { ClassDetail } from '../data/class-details/schema';
import { buildClassView } from '../data/class-view';
import { ruleLines } from '../data/rule-text';
import { h } from './dom';

/** Desenha no navegador a mesma página que src/pages/classes/[slug].astro gera na publicação. Mudou lá, mude aqui. */

const ruleText = (paragraphs: string[]) => paragraphs.map((text) => h('div', { class: 'rule-text' }, ruleLines(text).map((line) =>
  h('p', { class: line.bullet && 'rule-text-bullet' }, line.label && h('strong', {}, `${line.label}:`), line.label ? ` ${line.body}` : line.body))));

const option = (id: string, title: string, meta: string[], paragraphs: string[]) =>
  h('details', { class: 'class-option', id },
    h('summary', {}, h('strong', {}, title), meta.length > 0 && h('span', {}, meta.join(' · '))),
    h('div', { class: 'class-option-body' }, ruleText(paragraphs)));

const section = (id: string, title: string, ...children: (Node | Node[] | false)[]) =>
  h('section', { id, class: 'rule-section' }, h('div', { class: 'section-heading' }, h('h2', {}, title)), ...children);

export const renderClass = (detail: ClassDetail) => {
  const { abilities, systems, rows, columns, bba, hpStart, hpLevel } = buildClassView(detail);
  const prestige = detail.kind === 'prestige';
  const homebrew = detail.origin === 'homebrew';
  const fact = (label: string, value: string, note: string) => h('div', {}, h('dt', {}, label), h('dd', {}, `${value} `, h('small', {}, note)));
  const basic = (label: string, values: (string | null)[]) => h('div', {}, h('dt', {}, label), values.map((value) => h('dd', {}, value || 'Falta escrever.')));
  const link = (id: string | null | undefined, text: string) => (id ? h('a', { href: `#${id}` }, text) : text);
  const levels = [...new Set(detail.classTalents.map((talent) => talent.prerequisiteLevel))];

  const page = h('div', { class: 'class-ready' },
    h('section', { class: 'section-hero class-hero' },
      h('p', { class: 'eyebrow' }, homebrew ? 'Homebrew' : `Comunidade · ${prestige ? 'Classe de prestígio' : `Família ${detail.family}`}`),
      h('h1', {}, detail.name),
      h('p', { class: 'lede' }, `Criada pela comunidade, por ${detail.author || 'autor não informado'}. Não faz parte das classes originais do Tormenta 1.3.`)),
    h('section', { id: 'resumo', class: 'rule-section', 'aria-label': 'Resumo' },
      h('dl', { class: 'class-facts' },
        hpStart && fact('PV no 1º nível', hpStart, '+ mod. Con'),
        hpLevel && fact('PV por nível', hpLevel, '+ mod. Con'),
        fact('BBA', bba, `${rows.at(-1)?.bba} no ${rows.length}º nível`)),
      h('dl', { class: 'class-basics' }, prestige
        ? basic('Requisitos', detail.requirements?.length ? detail.requirements : [null])
        : [basic('Perícias treinadas', [detail.basics.trainedSkills]), basic('Perícias de classe', [detail.basics.classSkills]), basic('Talentos adicionais', [detail.basics.bonusTalents])])),
    section('progressao', 'Progressão',
      h('p', { class: 'class-hint' }, 'Toque em uma habilidade para ler o que ela faz.'),
      h('div', { class: 'table-wrap' }, h('table', { class: 'rules-table class-levels' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Nível'), h('th', {}, 'BBA'), h('th', {}, 'Habilidades'), columns.map((column) => h('th', {}, link(column.id, column.label))))),
        h('tbody', {}, rows.map((row) => h('tr', {}, h('td', {}, row.level), h('td', {}, row.bba),
          h('td', {}, row.features.length ? row.features.flatMap((piece, index) => [index > 0 && ', ', link(piece.id, piece.text)]) : h('span', { class: 'class-empty' }, '—')),
          row.extra.map((cell) => h('td', {}, cell)))))))),
    section('habilidades', 'Habilidades', h('div', { class: 'class-abilities' }, abilities.map((ability) => h('article', { id: ability.id },
      h('p', { class: 'class-ability-level' },
        ability.levels.length > 0 && h('strong', {}, `${ability.levels[0]} nível`),
        ability.levels.length > 1 && h('span', {}, `e ${ability.levels.slice(1).join(', ')}`)),
      h('div', {}, h('h3', {}, ability.title), ruleText(ability.section.paragraphs),
        ability.lists.map((list) => h('a', { class: 'class-list-link', href: `#${list.id}` }, `Ver ${list.title}`))))))),
    systems.map((system) => section(system.id, system.title,
      h('div', { class: 'class-intro' }, ruleText(system.intro.paragraphs)),
      h('div', { class: 'class-options' }, system.options.map((item) => option(item.id, item.title, item.meta, item.paragraphs))))),
    levels.length > 0 && section('talentos', 'Talentos de classe',
      h('p', { class: 'class-hint' }, `Só quem tem níveis de ${detail.name} pode escolher estes talentos.`),
      levels.map((level) => h('div', { class: 'class-talent-group' }, h('h3', {}, `${level}º nível`),
        h('div', { class: 'class-options' }, detail.classTalents.filter((talent) => talent.prerequisiteLevel === level)
          .map((talent) => option(talent.id, talent.name, talent.prerequisite ? [talent.prerequisite] : [], talent.paragraphs)))))));

  // Os links andam dentro da página sem mexer no endereço, e abrem o item fechado.
  page.addEventListener('click', (event) => {
    const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor) return;
    event.preventDefault();
    const target = page.querySelector(`#${CSS.escape(anchor.hash.slice(1))}`);
    if (target instanceof HTMLDetailsElement) target.open = true;
    target?.scrollIntoView();
  });
  return page;
};
