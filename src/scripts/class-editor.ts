import { emptyDraft, featuresAt, fromDetail, levelCount, missing, readDraft, talentLevels, toDetail, type ClassDraft } from '../data/class-draft';
import type { ClassDetail } from '../data/class-details/schema';
import { h } from './dom';
import { renderClass } from './class-page';
import { loadClass, publishClass } from './wiki';

/** Com ?editar=<id>, a página abre uma classe da comunidade. Cada classe tem o seu rascunho. */
const editing = new URLSearchParams(location.search).get('editar');
const KEY = `tormenta13-classe-rascunho${editing ? `:${editing}` : ''}`;
const NAME_KEY = 'tormenta13-wiki-nome';
const OLD_KEY = 'tormenta13-homebrew-class-draft';
const root = document.getElementById('class-editor')!;
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const skillLabels: Record<string, string> = JSON.parse(root.dataset.skills!);
const skillLabel = (name: string) => skillLabels[name] ?? name;
const ready = byId('class-ready');
const saved = byId('draft-saved');
const bbaTable = { full: 1, 'three-quarters': 3 / 4, half: 1 / 2 };

const parse = (text: string | null): ClassDraft | null => {
  try {
    const raw = JSON.parse(text ?? 'null');
    if (!raw || typeof raw !== 'object') return null;
    if (raw.progression && raw.basics && raw.sections) return fromDetail(raw as ClassDetail, Object.keys(skillLabels));
    return Array.isArray(raw.abilities) ? readDraft(raw) : null;
  } catch { return null; }
};

let draft = emptyDraft();
let version = 0;
const taken: string[] = JSON.parse(root.dataset.taken!);

/* ---------- salvar ---------- */
let timer = 0;
const save = () => {
  clearTimeout(timer);
  timer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(editing ? { ...draft, version } : draft));
    saved.textContent = 'Salvo neste navegador.';
  } catch { saved.textContent = 'Não foi possível salvar. Baixe uma cópia.'; }
};
const changed = () => {
  saved.textContent = 'Salvando...';
  clearTimeout(timer);
  timer = window.setTimeout(save, 400);
  refresh();
};
window.addEventListener('pagehide', () => { if (timer) save(); });

/* ---------- peças ---------- */
type Write = (value: string) => void;
const input = (id: string, label: string, value: string, write: Write, props: Record<string, unknown> = {}) =>
  h('label', { class: 'draft-field' }, h('span', {}, label), h('input', {
    id, value, autocomplete: 'off', maxlength: 120, ...props,
    oninput: (event: Event) => { write((event.target as HTMLInputElement).value); changed(); }
  }));
const area = (id: string, label: string, value: string, write: Write, placeholder: string) =>
  h('label', { class: 'draft-field' }, h('span', {}, label), h('textarea', {
    id, value, placeholder, rows: 4, maxlength: 12000,
    oninput: (event: Event) => { write((event.target as HTMLTextAreaElement).value); changed(); }
  }));

/** Botão que pede um segundo toque quando há algo a perder. */
const twice = (button: HTMLElement, risky: () => boolean, run: () => void) => {
  const text = button.textContent!;
  const calm = () => { button.textContent = text; delete button.dataset.sure; };
  button.addEventListener('blur', calm);
  button.addEventListener('click', () => {
    if (risky() && !button.dataset.sure) {
      button.dataset.sure = 'sim';
      button.textContent = button.dataset.confirm ?? 'Tocar de novo para apagar';
      return;
    }
    calm();
    run();
  });
};
const remover = (name: string, risky: () => boolean, run: () => void) => {
  const button = h('button', { type: 'button', class: 'draft-remove', 'aria-label': `Remover ${name}` }, 'Remover');
  twice(button, risky, () => { run(); changed(); });
  return button;
};
const adder = (id: string, text: string, run: () => string) =>
  h('button', { type: 'button', class: 'draft-add', id, onclick: () => { const focus = run(); changed(); byId(focus)?.focus(); } }, text);

/* ---------- habilidades ---------- */
const abilityCard = (index: number) => {
  const ability = draft.abilities[index];
  const id = `ed-ability-${index}`;
  const details = h('div', { class: 'draft-level-notes' });
  const levels = h('div', { class: 'draft-levels', id: `${id}-levels`, role: 'group', 'aria-label': 'Níveis em que a habilidade aparece', tabindex: '-1' });
  const drawNotes = () => {
    const chosen = Object.keys(ability.levels).map(Number).filter((level) => level <= levelCount(draft));
    details.replaceChildren(...(chosen.length > 1 ? [
      h('p', { class: 'draft-help' }, 'Muda em cada nível? Escreva o que muda, e isso aparece entre parênteses na tabela. Ex.: 2d6.'),
      ...chosen.map((level) => input(`${id}-note-${level}`, `${level}º nível`, ability.levels[level], (value) => { ability.levels[level] = value; }, { maxlength: 60 }))
    ] : []));
  };
  for (let level = 1; level <= levelCount(draft); level += 1) {
    levels.append(h('button', {
      type: 'button', 'aria-pressed': String(ability.levels[level] !== undefined), 'aria-label': `${level}º nível`,
      onclick: (event: Event) => {
        const on = ability.levels[level] === undefined;
        if (on) ability.levels[level] = ''; else delete ability.levels[level];
        (event.currentTarget as HTMLElement).setAttribute('aria-pressed', String(on));
        drawNotes();
        changed();
      }
    }, `${level}º`));
  }
  drawNotes();
  return h('article', { class: 'draft-card' },
    h('div', { class: 'draft-card-head' },
      input(`${id}-title`, 'Nome da habilidade', ability.title, (value) => { ability.title = value; }, { placeholder: 'Ex.: Fúria' }),
      remover('habilidade', () => Boolean(ability.title || ability.text), () => { draft.abilities.splice(index, 1); drawAbilities(); })),
    h('div', { class: 'draft-field' }, h('span', {}, 'Em quais níveis aparece'), levels), details,
    area(`${id}-text`, 'O que ela faz', ability.text, (value) => { ability.text = value; }, 'Escreva a regra completa. Para fazer uma lista, comece a linha com um traço.'));
};
const drawAbilities = () => byId('ed-abilities').replaceChildren(
  ...draft.abilities.map((_, index) => abilityCard(index)),
  adder('ed-add-ability', '+ Habilidade', () => {
    draft.abilities.push({ title: '', text: '', levels: {} });
    drawAbilities();
    return `ed-ability-${draft.abilities.length - 1}-title`;
  }));

/* ---------- progressão ---------- */
const drawTable = () => {
  const levels = Array.from({ length: levelCount(draft) }, (_, index) => index + 1);
  byId('ed-progression').replaceChildren(
    h('div', { class: 'table-wrap' }, h('table', { class: 'rules-table class-levels draft-table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Nível'), h('th', {}, 'BBA'), h('th', {}, 'Habilidades'),
        draft.columns.map((column, index) => h('th', {},
          h('input', { id: `ed-column-${index}`, value: column.label, 'aria-label': 'Nome da coluna', placeholder: 'Ex.: Magias', maxlength: 40, oninput: (event: Event) => { column.label = (event.target as HTMLInputElement).value; changed(); } }),
          remover('coluna', () => Boolean(column.label || Object.values(column.values).some(Boolean)), () => { draft.columns.splice(index, 1); drawTable(); }))))),
      h('tbody', {}, levels.map((level) => h('tr', { 'data-level': level }, h('td', {}, `${level}º`), h('td', { 'data-bba': true }), h('td', { 'data-features': true }),
        draft.columns.map((column) => h('td', {}, h('input', { value: column.values[level] ?? '', 'aria-label': `${column.label || 'Coluna'}, ${level}º nível`, maxlength: 40, oninput: (event: Event) => { column.values[level] = (event.target as HTMLInputElement).value; changed(); } })))))))),
    draft.columns.length < 4 ? adder('ed-add-column', '+ Coluna extra', () => {
      draft.columns.push({ label: '', values: {} });
      drawTable();
      return `ed-column-${draft.columns.length - 1}`;
    }) : '');
};

/* ---------- listas de escolha ---------- */
const listCard = (index: number) => {
  const list = draft.lists[index];
  const id = `ed-list-${index}`;
  return h('article', { class: 'draft-card' },
    h('div', { class: 'draft-card-head' },
      input(`${id}-title`, 'Nome da lista', list.title, (value) => { list.title = value; }, { placeholder: 'Ex.: Estilos de Luta' }),
      remover('lista', () => Boolean(list.title || list.text || list.options.length), () => { draft.lists.splice(index, 1); drawLists(); })),
    area(`${id}-text`, 'Como funciona (opcional)', list.text, (value) => { list.text = value; }, 'Ex.: escolha uma opção no 1º nível e outra a cada quatro níveis.'),
    list.options.map((option, at) => h('div', { class: 'draft-option' },
      h('div', { class: 'draft-card-head' },
        input(`${id}-${at}-title`, `Opção ${at + 1}`, option.title, (value) => { option.title = value; }, { placeholder: 'Nome da opção' }),
        remover('opção', () => Boolean(option.title || option.text), () => { list.options.splice(at, 1); drawLists(); })),
      area(`${id}-${at}-text`, 'O que ela faz', option.text, (value) => { option.text = value; }, 'Se tiver custo, comece com ele em uma linha própria. Ex.: Custo: 1 PM'))),
    adder(`${id}-add`, '+ Opção', () => {
      list.options.push({ title: '', text: '' });
      drawLists();
      return `${id}-${list.options.length - 1}-title`;
    }));
};
const drawLists = () => byId('ed-lists').replaceChildren(
  ...draft.lists.map((_, index) => listCard(index)),
  adder('ed-add-list', '+ Lista de escolha', () => {
    draft.lists.push({ title: '', text: '', options: [{ title: '', text: '' }] });
    drawLists();
    return `ed-list-${draft.lists.length - 1}-title`;
  }));

/* ---------- talentos ---------- */
const drawTalents = () => byId('ed-talents').replaceChildren(...talentLevels.map((level, group) =>
  h('div', { class: 'class-talent-group' }, h('h3', {}, `${level}º nível`), h('div', { class: 'class-options' },
    draft.talents.slice(group * 3, group * 3 + 3).map((talent, position) => {
      const index = group * 3 + position;
      const id = `ed-talent-${index}`;
      return h('details', { class: 'class-option', 'data-talent': index },
        h('summary', {}, h('strong', {}), h('span', {})),
        h('div', { class: 'class-option-body draft-talent' },
          input(`${id}-name`, 'Nome do talento', talent.name, (value) => { talent.name = value; }),
          input(`${id}-extra`, 'Outros pré-requisitos (opcional)', talent.extra, (value) => { talent.extra = value; }, { placeholder: 'Ex.: Constituição 15', maxlength: 200 }),
          area(`${id}-text`, 'O que ele faz', talent.text, (value) => { talent.text = value; }, 'Escreva a regra completa.')));
    })))));

/* ---------- partes fixas ---------- */
const fields = [...root.querySelectorAll<HTMLInputElement>('[data-field]')];
const skillButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-skill]')];
type TextField = 'name' | 'author' | 'pitch' | 'hpStart' | 'hpLevel' | 'trainedSkills' | 'skillsNote' | 'bonusTalents' | 'requirements' | 'family' | 'prestigeFamily';
fields.forEach((field) => field.addEventListener('input', () => {
  (draft as unknown as Record<string, string>)[field.dataset.field!] = field.value;
  if (field.dataset.field === 'kind') { drawAbilities(); drawTable(); }
  changed();
}));
skillButtons.forEach((button) => button.addEventListener('click', () => {
  const name = button.dataset.skill!;
  // A ordem é a da lista, não a dos toques.
  const chosen = new Set(draft.skills);
  if (!chosen.delete(name)) chosen.add(name);
  draft.skills = skillButtons.map((item) => item.dataset.skill!).filter((item) => chosen.has(item));
  changed();
}));

const drawAll = () => {
  fields.forEach((field) => { field.value = draft[field.dataset.field as TextField]; });
  // Família que não existe mais volta para Homebrew.
  if (!byId<HTMLSelectElement>('ed-family').value) byId<HTMLSelectElement>('ed-family').value = draft.family = 'Homebrew';
  drawAbilities();
  drawTable();
  drawLists();
  drawTalents();
  refresh();
};

/** Atualiza o que depende do que foi escrito, sem recriar as caixas. */
const refresh = () => {
  const prestige = draft.kind === 'prestige';
  root.querySelectorAll<HTMLElement>('[data-only]').forEach((el) => { el.hidden = (el.dataset.only === 'prestige') !== prestige; });
  const guideTalents = document.querySelector<HTMLElement>('.page-guide a[href="#talentos-de-classe"]')?.parentElement;
  if (guideTalents) guideTalents.hidden = prestige;
  skillButtons.forEach((button) => {
    const on = draft.skills.includes(button.dataset.skill!);
    button.setAttribute('aria-pressed', String(on));
    button.classList.toggle('is-selected', on);
  });
  root.querySelectorAll<HTMLElement>('[data-level]').forEach((row) => {
    const level = Number(row.dataset.level);
    row.querySelector('[data-bba]')!.textContent = `+${Math.floor(level * bbaTable[draft.bba])}`;
    row.querySelector('[data-features]')!.textContent = featuresAt(draft, level).join(', ') || '—';
  });
  root.querySelectorAll<HTMLElement>('[data-talent]').forEach((el) => {
    const index = Number(el.dataset.talent);
    const talent = draft.talents[index];
    el.querySelector('summary strong')!.textContent = talent.name.trim() || `Talento ${index % 3 + 1}`;
    const done = talent.name.trim() && talent.text.trim();
    el.querySelector('summary span')!.textContent = done ? 'Pronto' : 'Falta escrever';
    el.classList.toggle('is-done', Boolean(done));
  });
  const list = missing(draft, taken);
  byId('draft-missing-count').textContent = list.length === 0 ? 'Tudo preenchido' : list.length === 1 ? 'Falta 1 item' : `Faltam ${list.length} itens`;
  byId('draft-missing').classList.toggle('is-done', list.length === 0);
  byId('draft-missing-list').replaceChildren(...list.map((item) => h('li', {}, h('button', { type: 'button', onclick: () => goTo(item.target) }, item.text))));
};

/* ---------- barra ---------- */
const box = byId<HTMLDetailsElement>('draft-missing');
const more = byId<HTMLDetailsElement>('draft-more');
const goTo = (id: string) => {
  box.open = false;
  show(false);
  const target = byId(id);
  target.closest('details')?.setAttribute('open', '');
  target.scrollIntoView({ block: 'center', behavior: 'instant' });
  target.focus({ preventScroll: true });
};
const toggle = byId('draft-view');
const show = (on: boolean) => {
  if (on === !ready.hidden) return;
  if (on) ready.replaceChildren(renderClass(toDetail(draft, skillLabel)));
  else ready.replaceChildren();
  ready.hidden = !on;
  root.hidden = on;
  toggle.textContent = on ? 'Voltar a escrever' : 'Ver como fica';
  window.scrollTo({ top: 0, behavior: 'instant' });
};
toggle.addEventListener('click', () => { box.open = more.open = false; show(ready.hidden); });
document.addEventListener('click', (event) => {
  for (const item of [box, more]) if (!item.contains(event.target as Node)) item.open = false;
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') box.open = more.open = false; });

byId('draft-download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
  h('a', { href: url, download: `${toDetail(draft, skillLabel).slug}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  more.open = false;
});
const replace = (next: ClassDraft) => {
  draft = next;
  show(false);
  drawAll();
  save();
  more.open = false;
};
/** Traz do site a versão atual da classe em edição. */
const fetchCurrent = async () => {
  const current = await loadClass(editing!);
  version = current.versao;
  draft = readDraft(current.rascunho);
};
const file = byId<HTMLInputElement>('draft-file');
twice(byId('draft-open'), () => JSON.stringify(draft) !== JSON.stringify(emptyDraft()), () => file.click());
file.addEventListener('change', async () => {
  const next = parse(await file.files?.[0]?.text() ?? null);
  file.value = '';
  if (next) replace(next);
  else saved.textContent = 'Este arquivo não é uma classe do site.';
});
if (editing) {
  byId('draft-reset').textContent = 'Descartar mudanças';
  byId('draft-reset').dataset.confirm = 'Descartar mesmo?';
}
twice(byId('draft-reset'), () => true, async () => {
  if (editing) {
    try { await fetchCurrent(); } catch (error) { saved.textContent = (error as Error).message; return; }
    clearTimeout(timer);
    timer = 0;
    localStorage.removeItem(KEY);
    more.open = false;
    show(false);
    drawAll();
    saved.textContent = `Versão ${version}, sem mudanças suas.`;
    return;
  }
  localStorage.removeItem(OLD_KEY);
  replace(emptyDraft());
  window.scrollTo({ top: 0, behavior: 'instant' });
});

/* ---------- publicar ---------- */
const dialog = byId<HTMLDialogElement>('publish-dialog');
const send = byId<HTMLButtonElement>('publish-send');
const problem = byId('publish-error');
const editor = byId<HTMLInputElement>('publish-editor');
let sending = false;
byId('draft-publish').addEventListener('click', (event) => {
  event.stopPropagation();
  more.open = false;
  if (missing(draft, taken).length) {
    box.open = true;
    saved.textContent = 'Complete o que falta para publicar.';
    return;
  }
  problem.textContent = '';
  dialog.querySelector<HTMLElement>('[data-editing]')!.hidden = !editing;
  if (editing) {
    byId('publish-title').textContent = 'Publicar mudanças';
    editor.required = true;
    editor.value ||= localStorage.getItem(NAME_KEY) ?? '';
  }
  dialog.showModal();
});
byId('publish-cancel').addEventListener('click', () => dialog.close());
// Fechar no meio do envio deixaria a pessoa sem saber se publicou.
dialog.addEventListener('cancel', (event) => { if (sending) event.preventDefault(); });
byId('publish-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (sending) return;
  sending = true;
  const name = editing ? editor.value.trim() : draft.author.trim();
  problem.textContent = '';
  send.textContent = 'Publicando...';
  send.disabled = byId<HTMLButtonElement>('publish-cancel').disabled = true;
  try {
    const result = await publishClass({
      ...(editing ? { id: editing, versao: version } : {}),
      editor: name, mudanca: editing ? byId<HTMLInputElement>('publish-change').value : '', rascunho: draft
    });
    clearTimeout(timer);
    timer = 0;
    localStorage.setItem(NAME_KEY, name);
    localStorage.removeItem(KEY);
    if (!editing) localStorage.removeItem(OLD_KEY);
    location.href = `${root.dataset.page}?id=${encodeURIComponent(result.id)}`;
  } catch (error) {
    problem.textContent = (error as Error).message;
    sending = false;
    send.textContent = 'Publicar';
    send.disabled = byId<HTMLButtonElement>('publish-cancel').disabled = false;
  }
});

/* ---------- abrir ---------- */
const start = async () => {
  const local = localStorage.getItem(KEY);
  if (!editing) {
    draft = parse(local) ?? parse(localStorage.getItem(OLD_KEY)) ?? emptyDraft();
    drawAll();
    return;
  }
  const loading = byId('draft-loading');
  const bar = document.querySelector<HTMLElement>('.draft-bar')!;
  loading.hidden = false;
  root.hidden = bar.hidden = true;
  const mine = parse(local);
  try {
    if (mine) {
      draft = mine;
      version = Number(JSON.parse(local!).version) || 0;
      saved.textContent = 'Suas mudanças ainda não publicadas foram recuperadas.';
    } else {
      await fetchCurrent();
      saved.textContent = `Versão ${version}. As mudanças se salvam sozinhas.`;
    }
  } catch (error) {
    loading.textContent = (error as Error).message;
    return;
  }
  byId('draft-eyebrow').textContent = 'Editar classe';
  loading.hidden = true;
  root.hidden = bar.hidden = false;
  drawAll();
};
start();
