/**
 * Resumo de cada raça para comparar na lista. Só condensa o que está em racas.ts;
 * a regra completa continua lá. Ao mudar uma raça, confira também esta linha.
 */
export const raceTags = {
  talento: 'Talento ou perícia extra',
  magia: 'Magia',
  voo: 'Voo',
  arma: 'Arma natural',
  armadura: 'Bônus na CA',
  resistencia: 'Resistências',
  faro: 'Faro'
} as const;

/** Regra de habilidade usada por quase todas as raças; a lista mostra uma vez só. */
export const commonAbilityRule = 'Escolha entre: +4,+2 e -2, ou, +2 e +2. Distribua em habilidades a sua escolha. Você não pode escolher a mesma habilidade duas vezes.';

export type RaceTag = keyof typeof raceTags;

export interface RaceSummary {
  size: string;
  move: string;
  highlights: string[];
  weakness?: string;
  tags: RaceTag[];
}

export const raceSummaries: Record<string, RaceSummary> = {
  aggelus: { size: 'Médio ou Pequeno', move: '9m (Pequeno: 6m)', highlights: ['Luz do Dia 1 vez por dia', 'Resistência a ácido, frio e eletricidade 5', 'Espírito'], tags: ['magia', 'resistencia'] },
  anao: { size: 'Médio', move: '6m, nunca reduzido', highlights: ['+4 contra venenos e magias', 'CA +4 contra Grandes ou maiores', 'Machados e martelos são armas simples'], tags: ['resistencia', 'armadura'] },
  bugbear: { size: 'Grande', move: '9m', highlights: ['Faro', '+4 em Furtividade e Intimidação'], tags: ['faro'] },
  cacadoras: { size: 'Médio', move: '9m, escalada 6m', highlights: ['Garras 1d4 e mordida 1d6', 'Faro', '+4 em Atletismo e Sobrevivência'], tags: ['arma', 'faro'] },
  centauro: { size: 'Grande', move: '12m', highlights: ['Cascos 1d6', 'Vale como montado para talentos', 'Usa armas e armaduras médias ou grandes'], weakness: 'Medo de altura', tags: ['arma'] },
  ceratops: { size: 'Grande', move: '9m', highlights: ['Chifres 1d6', 'CA +2', 'Bônus em perícias conforme o sexo'], weakness: 'Medo de altura', tags: ['arma', 'armadura'] },
  elfos: { size: 'Médio', move: '9m', highlights: ['CD das magias arcanas +2', '+4 em Identificar Magia e Percepção', '+4 em Vontade contra Encantamentos', '+1 de ataque com uma arma élfica'], tags: ['magia', 'resistencia'] },
  'elfos-do-ceu': { size: 'Médio', move: '9m, voo 18m', highlights: ['+4 em Percepção', '+4 em Vontade contra Encantamentos', 'Movimento extra na 1ª rodada'], tags: ['voo', 'resistencia'] },
  'elfos-do-mar': { size: 'Médio', move: '9m, natação 9m', highlights: ['CA +2 e perícias embaixo d’água', 'Percepção às cegas na água', 'Enfeitiçar animais aquáticos'], weakness: 'Depende de água', tags: ['magia', 'armadura'] },
  'elfos-sombrios': { size: 'Médio', move: '9m', highlights: ['CD das magias arcanas +2', '+4 contra venenos e magias', '+4 em Identificar Magia e Percepção'], weakness: 'Ofuscado pela luz do sol', tags: ['magia', 'resistencia'] },
  feithnari: { size: 'Médio', move: '6m, voo 18m', highlights: ['Resistência a fogo 5', '+4 em Percepção', 'Conhecimento sem treinamento'], tags: ['voo', 'resistencia'] },
  finntroll: { size: 'Médio', move: '9m', highlights: ['Regeneração', '+4 contra magias', '+4 em Identificar Magia e Intimidação', 'Imune a atordoamento e metamorfose'], weakness: 'Ofuscado pela luz do sol', tags: ['resistencia'] },
  gnoll: { size: 'Médio', move: '9m', highlights: ['Mordida 1d6', 'Faro', 'CA +1'], tags: ['arma', 'faro', 'armadura'] },
  gnomos: { size: 'Pequeno', move: '6m', highlights: ['Truques com Carisma 10', 'Fala com animais', 'CA +4 contra Grandes ou maiores', '+4 em Intuição e Ofício (alquimia)'], tags: ['magia', 'armadura'] },
  goblin: { size: 'Pequeno', move: '9m', highlights: ['+4 contra doenças e venenos', '+4 em Ladinagem e um Ofício'], tags: ['resistencia'] },
  halfling: { size: 'Pequeno', move: '6m', highlights: ['+2 em todas as resistências', '+1 com arremesso e fundas', '+4 em Enganação'], tags: ['resistencia'] },
  hengeyokai: { size: 'Médio ou Pequeno', move: '9m (Pequeno: 6m)', highlights: ['Forma animal com habilidade de druida', 'Alterar-se sem gastar PM', 'Espírito'], tags: ['magia'] },
  hobgoblin: { size: 'Médio', move: '9m', highlights: ['1 talento de combate', '+4 em Furtividade e Ofício (metalurgia)'], tags: ['talento'] },
  humano: { size: 'Médio', move: '9m', highlights: ['1 talento à escolha', '2 perícias treinadas, de qualquer classe'], tags: ['talento'] },
  kobold: { size: 'Pequeno', move: '9m', highlights: ['+1 por dado em magias elementais', 'Ataque melhor em grupo', 'CA +1'], weakness: 'Ofuscado pela luz do sol', tags: ['magia', 'armadura'] },
  lefou: { size: 'Médio', move: '9m', highlights: ['1 talento da Tormenta', '1 deformidade à escolha', 'Imune a efeitos contra humanoides'], tags: ['talento'] },
  medusa: { size: 'Médio', move: '9m', highlights: ['Olhar atordoante 1 vez por dia', 'Serpentes 1d4 com veneno', '+1 com arco curto'], tags: ['arma'] },
  'meio-driade': { size: 'Médio', move: '9m', highlights: ['Magias de plantas sem gastar PM', 'Empatia selvagem', '+4 em Percepção e Sobrevivência'], tags: ['magia'] },
  'meio-elfo': { size: 'Médio', move: '9m', highlights: ['1 talento e 1 perícia de classe', '1 habilidade de qualquer elfo', '+2 em Identificar Magia e Percepção'], tags: ['talento', 'resistencia'] },
  'meio-elfo-do-mar': { size: 'Médio', move: '9m', highlights: ['1 talento e 1 perícia de classe', 'Respira na água', '+2 em Percepção e Sobrevivência'], tags: ['talento'] },
  'meio-orc': { size: 'Médio', move: '9m', highlights: ['1 talento de combate', '+4 em Intimidação', 'Conta como orc'], tags: ['talento'] },
  minauro: { size: 'Médio', move: '9m', highlights: ['Escolhe 3 de 4: +2 em habilidade, talento, perícia ou +4 sociais'], tags: ['talento'] },
  minaques: { size: 'Médio', move: '9m', highlights: ['+4 em Atletismo e Sobrevivência', 'CA +1', 'Ignora ambientes frios'], tags: ['armadura', 'resistencia'] },
  minotauros: { size: 'Médio', move: '9m', highlights: ['Chifres 1d6', 'Faro', 'CA +1', 'Nunca se perde: +8 em Sobrevivência'], weakness: 'Medo de altura', tags: ['arma', 'faro', 'armadura'] },
  moreaus: { size: 'Médio', move: '9m', highlights: ['1 talento de Moreau e 1 à escolha', '1 perícia de classe'], tags: ['talento'] },
  nagah: { size: 'Grande (comprida)', move: '9m', highlights: ['Alcance de 3m', 'Cauda 1d6', 'CA +2', '+4 em Enganação e contra venenos', 'Imune a petrificação'], weakness: 'Fraca contra frio e música', tags: ['arma', 'armadura', 'resistencia'] },
  nimbus: { size: 'Médio ou Pequeno', move: '9m (Pequeno: 6m)', highlights: ['Resistência a uma energia 10', '+4 em 2 perícias', 'Sorte Súbita ou Azar Atípico 1 vez por dia'], weakness: '–2 em Diplomacia', tags: ['magia', 'resistencia'] },
  orc: { size: 'Médio', move: '9m', highlights: ['1 talento de combate', '+1 de dano corpo-a-corpo', '+4 em Intimidação e Ofício (minerador)'], weakness: 'Ofuscado pela luz do sol', tags: ['talento'] },
  pteros: { size: 'Médio', move: '9m, voo 15m', highlights: ['Garras 1d6 ao voar', '+4 em Percepção para observar', 'Ligação mental com parceiro'], weakness: 'Mãos rudimentares; não voa de armadura', tags: ['voo', 'arma'] },
  qareen: { size: 'Médio', move: '9m', highlights: ['1 magia sem gastar PM por dia, se pedida', 'Voo como magia 1 vez por dia', 'Resistência conforme a descendência'], tags: ['magia', 'voo', 'resistencia'] },
  sklirynei: { size: 'Médio', move: '9m', highlights: ['Pistolas e mosquetes são armas simples', 'Truques com Carisma 10', '1 perícia de classe'], weakness: 'Sofre mais com esmagamento', tags: ['talento', 'magia'] },
  sprite: { size: 'Mínimo', move: '3m, voo 12m', highlights: ['CA +2 e ataque +2', '+8 em Furtividade', 'Truques com Carisma 10', 'Muda para Pequeno e volta'], tags: ['voo', 'magia', 'armadura'] },
  sulfure: { size: 'Médio ou Pequeno', move: '9m (Pequeno: 6m)', highlights: ['Escuridão 1 vez por dia', 'Resistência a fogo, frio e eletricidade 5', '+2 em Enganação e Furtividade'], tags: ['magia', 'resistencia'] },
  troglodita: { size: 'Médio', move: '9m', highlights: ['Mau cheiro 1 vez por dia', 'Mordida 1d6', 'CA +2', '+4 em Furtividade'], weakness: 'Fraco contra frio', tags: ['arma', 'armadura'] },
  velocis: { size: 'Médio', move: '12m', highlights: ['2 talentos de uma lista', 'Faro', '+8 em Atletismo para saltar'], tags: ['talento', 'faro'] }
};
