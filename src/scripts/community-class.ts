import { readDraft, toDetail } from '../data/class-draft';
import { renderClass } from './class-page';
import { classIcon, h } from './dom';
import { loadClass, loadHistory } from './wiki';

const root = document.getElementById('community-class')!;
const status = document.getElementById('community-status')!;
const id = new URLSearchParams(location.search).get('id') ?? '';
const skillLabels: Record<string, string> = JSON.parse(root.dataset.skills!);

const history = () => {
  const list = h('ul', {}, h('li', {}, 'Buscando...'));
  const box = h('details', { class: 'community-history' }, h('summary', {}, 'Histórico de mudanças'), list);
  let asked = false;
  box.addEventListener('toggle', async () => {
    if (asked) return;
    asked = true;
    try {
      const versions = await loadHistory(id);
      list.replaceChildren(...versions.map((item) => h('li', {},
        h('strong', {}, `Versão ${item.versao}`), ` · ${new Date(item.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · ${item.editor || 'Sem nome'}`,
        item.mudanca && h('span', {}, item.mudanca))));
    } catch (error) {
      asked = false;
      list.replaceChildren(h('li', {}, (error as Error).message));
    }
  });
  return box;
};

const start = async () => {
  if (!id) throw new Error('O endereço não diz qual classe abrir.');
  const { rascunho, versao } = await loadClass(id);
  const detail = toDetail(readDraft(rascunho), (name) => skillLabels[name] ?? name);
  const page = renderClass(detail);
  const icon = JSON.parse(root.dataset.icons!)[id];
  if (icon) page.querySelector('.section-hero')!.prepend(classIcon(icon));
  page.querySelector('.section-hero')!.append(h('p', { class: 'community-actions' },
    h('a', { class: 'button', href: `${root.dataset.editor}?editar=${encodeURIComponent(id)}` }, 'Editar classe'), h('span', {}, `Versão ${versao}`)));
  page.append(history());
  document.title = document.title.replace(/^[^·]+/, `${detail.name} `);
  document.querySelector('.breadcrumbs [aria-current]')!.textContent = detail.name;
  status.hidden = true;
  root.append(page);
};
start().catch((error: Error) => { status.textContent = error.message; });
