import { defineMiddleware } from 'astro:middleware';
import { glossary } from './data/glossario';

/** Marca as siglas do glossário no texto das páginas, para o site explicá-las em qualquer lugar. */
const meanings = new Map<string, string>(glossary.map((item) => [item.abbreviation, item.meaning]));
const names = [...meanings.keys()].sort((a, b) => b.length - a.length).join('|');
const sigla = new RegExp(`(?<![\\p{L}\\d])(${names})(s|\\(s\\))?(?![\\p{L}\\d])`, 'gu');
// Ficam de fora: código, títulos, links, controles e a própria legenda.
const pieces = /<!--[\s\S]*?-->|<(script|style|svg|h[1-6]|a|button|select|textarea|label|summary|dfn)\b[\s\S]*?<\/\1>|<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g;

const mark = (html: string) =>
  html.replace(pieces, (piece) =>
    piece.startsWith('<') ? piece : piece.replace(sigla, (text, name) => `<abbr class="sigla" title="${meanings.get(name)}">${text}</abbr>`)
  );

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  const html = await response.text();
  const start = html.indexOf('<main');
  const end = html.lastIndexOf('</main>');
  const body = start < 0 || end < 0 ? html : html.slice(0, start) + mark(html.slice(start, end)) + html.slice(end);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(body, { status: response.status, headers });
});
