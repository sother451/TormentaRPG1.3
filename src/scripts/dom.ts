type Child = Node | string | null | false | undefined;

/** O mesmo desenho de ClassIcon.astro. */
export const classIcon = (path: string) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'class-icon');
  svg.setAttribute('viewBox', '0 0 512 512');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(document.createElementNS('http://www.w3.org/2000/svg', 'path'));
  svg.firstElementChild!.setAttribute('d', path);
  return svg;
};

/** Cria um elemento. Todo texto entra como texto puro, nunca como HTML. */
export const h = (tag: string, props: Record<string, unknown> = {}, ...children: (Child | Child[])[]): HTMLElement => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'value') (el as HTMLInputElement).value = String(value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  el.append(...children.flat().filter((child): child is Node | string => child !== null && child !== undefined && child !== false));
  return el;
};
