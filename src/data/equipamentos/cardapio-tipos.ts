/** Tipo de cada item do cardápio, para o filtro. Primeiro as exceções por nome; depois, a primeira regra que combinar. */
export const magicItemTypes = {
  arma: 'Armas e munições',
  protecao: 'Armaduras e escudos',
  cajado: 'Cajados, bastões e varinhas',
  vestivel: 'Anéis, joias e roupas',
  consumivel: 'Poções e itens de uso único',
  outro: 'Outros'
} as const;
export type MagicItemType = keyof typeof magicItemTypes;

const exceptions: Record<string, MagicItemType> = {
  'Escudo do conjurador': 'protecao',
  'Mangual Aventureiro (Valkaria)': 'arma',
  'Instrumento da Alegria (Marah)': 'outro',
  'Bainha das lâminas afiadas': 'outro',
  'Amuleto dos Sussurros': 'consumivel',
  'Braçadeiras da armadura': 'vestivel',
  'Cajado das Matas (Allihanna)': 'arma',
  'Alguma Coisa de Nimb…': 'arma',
  'Manual de Atributos': 'consumivel',
  'Lanterna da revelação': 'outro',
  'Itens de Atributo +2/+4/+6': 'vestivel',
  'O Desbravador': 'arma', 'Holy Avenger': 'arma', 'Kailash': 'arma', 'Lanceiro': 'arma', 'Estilhaçadora': 'arma',
  'Cospe-Chamas': 'arma', 'Língua flamejante': 'arma', 'Ladra das nove vidas': 'arma', 'Sorvedouro de vidas': 'arma',
  'Estigma do gelo': 'arma', 'Vingadora sagrada': 'arma', 'Slash Calliber': 'arma', 'Ruína da Civilização': 'arma',
  'Vingança de Khinlanas': 'arma', 'Fúria dos Céus': 'arma', 'Língua do Dragão': 'arma', 'Nevasca': 'arma',
  'Shorder': 'protecao', 'Couro de rinoceronte': 'protecao'
};

const rules: Array<[RegExp, MagicItemType]> = [
  [/^(o )?escudo|^armadura|^coura[çc]a|^cota|^loriga/i, 'protecao'],
  [/^(cajado|bast[ãa]o|bast[õo]es|varinha)/i, 'cajado'],
  [/^(elixir|p[óo] |incenso|b[áa]lsamo|nota|ar engarrafado|gema elemental|c[áa]psula)/i, 'consumivel'],
  [/^(anel|amuleto|manto|capa |colar|cinto|cintur|botas|bra[çc]adeiras|brincos|chap[ée]u|elmo|m[áa]scara|mon[óo]culo|periapto|medalh|robe|toga|venda|indument|a manopla|distintivo|cruz|filact)/i, 'vestivel'],
  [/^(flecha|virote|arma |arco|azagaia|espada|l[âa]mina|a? ?adaga|bord[ãa]o|machado|martelo|tridente|florete|sabre|chicote|foice|cimitarra|katana|lan[çc]a|shuriken|ma[çc]a|wakizashi|ledd|masakk|rhumnam)/i, 'arma']
];

export const magicItemType = (name: string): MagicItemType =>
  exceptions[name] ?? rules.find(([pattern]) => pattern.test(name))?.[1] ?? 'outro';

export const checkTypeExceptions = (names: string[]) => {
  const missing = Object.keys(exceptions).filter((name) => !names.includes(name));
  if (missing.length) throw new Error(`Tipo definido para item que não existe: ${missing.join(', ')}`);
};
