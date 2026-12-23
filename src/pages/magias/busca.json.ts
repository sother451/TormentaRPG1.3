import { spellViews } from '../../data/magias-view';

/** Texto de busca das magias, carregado só quando alguém usa a busca. */
export const GET = () => new Response(JSON.stringify(Object.fromEntries(spellViews.map((spell) => [spell.id, spell.search]))), {
  headers: { 'Content-Type': 'application/json' }
});
