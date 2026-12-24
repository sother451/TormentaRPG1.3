import { weaponProperties } from './armas';

/** Quebra o texto de propriedades da planilha em itens com nome padronizado e explicação. */
const spelling: Record<string, string> = { Arremeso: 'Arremesso', Agil: 'Ágil', Versartil: 'Versátil', Camuflavel: 'Camuflável' };
const meanings = new Map(weaponProperties.map((item) => [item.name, item.text]));

export const parseProperties = (value: string) => [...value.matchAll(/([^,(]+)(\([^)]*\))?/g)]
  .map(([, rawName, rawDetail]) => {
    const written = rawName.trim();
    const name = spelling[written] ?? written;
    const detail = rawDetail?.slice(1, -1).trim();
    return { name, label: detail ? `${name} (${detail})` : name, meaning: meanings.get(name) ?? '' };
  })
  .filter((item) => item.name && !/^-+$/.test(item.name));
