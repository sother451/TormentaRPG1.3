import type { ClassDraft } from '../data/class-draft';

/** Conversa com a planilha das classes da comunidade. O outro lado está em apps-script/wiki-classes.gs. */
const URL_WIKI = 'https://script.google.com/macros/s/AKfycbxQkiGAb9oHvuckD1fT_zmgIMeea4PfjMCYq1MEYJjaoepYPJOEv_LD9VrkmsXwm2bD/exec';
const LIST_KEY = 'tormenta13-wiki-lista';

export interface WikiSummary { id: string; nome: string; familia: string; tipo: 'Básica' | 'Prestígio'; autor: string; frase: string; bba: ClassDraft['bba']; versao: number }
export interface WikiVersion { versao: number; data: string; editor: string; mudanca: string }
export interface WikiClass { id: string; versao: number; rascunho: Record<string, unknown> }

const ask = async <T>(query: Record<string, string>, body?: unknown): Promise<T> => {
  let answer;
  try {
    // Sem cabeçalho próprio: o Google só aceita pedidos simples vindos de outro site.
    const response = await fetch(`${URL_WIKI}?${new URLSearchParams(query)}`, {
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30000)
    });
    answer = await response.json();
  } catch { throw new Error('Não foi possível falar com a planilha. Confira a internet e tente de novo.'); }
  if (answer.codigo === 'conflito') throw new Error('Alguém publicou outra versão enquanto você escrevia. Em Opções, baixe uma cópia do seu texto e depois use “Descartar mudanças” para abrir a versão nova.');
  if (!answer.ok) throw new Error(answer.mensagem);
  return answer;
};

const store = (list: WikiSummary[]) => { try { localStorage.setItem(LIST_KEY, JSON.stringify(list)); } catch { /* Só acelera a próxima visita. */ } };
export const rememberedClasses = (): WikiSummary[] => {
  try {
    const list = JSON.parse(localStorage.getItem(LIST_KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
};
export const loadClasses = async () => {
  const { classes } = await ask<{ classes: WikiSummary[] }>({});
  store(classes);
  return classes;
};
export const loadClass = (id: string) => ask<WikiClass>({ acao: 'classe', id });
export const loadHistory = async (id: string) => (await ask<{ historico: WikiVersion[] }>({ acao: 'historico', id })).historico;
export const publishClass = (data: { id?: string; versao?: number; editor?: string; mudanca?: string; rascunho: ClassDraft }) =>
  ask<{ id: string; versao: number }>({}, data);
