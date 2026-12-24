import { classIcon, h } from './dom';
import { loadClasses, rememberedClasses, type WikiSummary } from './wiki';

/** Põe as classes da comunidade na lista de Classes, junto da família de cada uma. */
const status = document.getElementById('wiki-status')!;
const page = status.dataset.page!;
const icons: Record<string, string> = JSON.parse(status.dataset.icons!);
const bba = { full: 'Completo', 'three-quarters': 'Intermediário', half: 'Baixo' };

const card = (item: WikiSummary) => {
  const homebrew = item.familia.startsWith('Homebrew');
  const kind = homebrew ? (item.tipo === 'Prestígio' ? 'Prestígio' : 'Classe básica') : item.tipo === 'Prestígio' ? null : `Família ${item.familia}`;
  return h('a', {
    class: 'class-card', href: `${page}?id=${encodeURIComponent(item.id)}`, 'data-community': true,
    'data-bba': bba[item.bba] ?? '', 'data-tags': '', 'data-family': item.familia,
    'data-search': [item.nome, item.familia, item.frase, item.autor, 'comunidade'].join(' ')
  },
  icons[item.id] ? classIcon(icons[item.id]) : h('span', { class: 'class-letter', 'aria-hidden': 'true' }, item.nome.charAt(0)),
  h('div', {}, h('small', {}, [homebrew ? null : 'Comunidade', kind].filter(Boolean).join(' · ')), h('h3', {}, item.nome),
    h('p', {}, item.frase || `Criada por ${item.autor}.`)));
};

const draw = (list: WikiSummary[]) => {
  document.querySelectorAll('[data-community]').forEach((el) => el.remove());
  for (const item of [...list].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))) {
    const group = item.familia.startsWith('Homebrew') ? 'homebrew' : item.tipo === 'Prestígio' ? 'prestigio' : 'basicas';
    const grid = document.querySelector(`#${group} .class-grid`)!;
    const family = group === 'basicas' ? [...grid.querySelectorAll<HTMLElement>('.class-card')].filter((el) => el.dataset.family === item.familia) : [];
    if (family.length) family.at(-1)!.after(card(item));
    else grid.append(card(item));
  }
  document.dispatchEvent(new Event('classes-changed'));
};

const remembered = rememberedClasses();
if (remembered.length) draw(remembered);
else status.textContent = 'Buscando as classes da comunidade...';
loadClasses().then((list) => {
  draw(list);
  status.textContent = '';
}).catch(() => { status.textContent = 'As classes da comunidade não abriram agora. Recarregue a página para tentar de novo.'; });
