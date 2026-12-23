/** Siglas do sistema. Alimenta a Legenda e a explicação que aparece sobre as siglas no site todo. */
export const glossary = [
  { abbreviation: 'BBA', meaning: 'Bônus Base de Ataque' },
  { abbreviation: 'CA', meaning: 'Classe de Armadura' },
  { abbreviation: 'CD', meaning: 'Classe de Dificuldade' },
  { abbreviation: 'DdH', meaning: 'Dano de Habilidade' },
  { abbreviation: 'JdA', meaning: 'Jogada de Ataque' },
  { abbreviation: 'JeT', meaning: 'Jogadas e Testes' },
  { abbreviation: 'MdC', meaning: 'Modificador de Conjuração' },
  { abbreviation: 'MdN', meaning: 'Metade do Nível' },
  { abbreviation: 'MdNdC', meaning: 'Metade do Nível de Conjurador' },
  { abbreviation: 'ND', meaning: 'Nível de Desafio' },
  { abbreviation: 'NdM', meaning: 'Nível da Magia' },
  { abbreviation: 'PM', meaning: 'Pontos de Magia' },
  { abbreviation: 'PV', meaning: 'Pontos de Vida' },
  { abbreviation: 'RD', meaning: 'Redução de Dano' },
  { abbreviation: 'RE', meaning: 'Resistência à Energia' },
  { abbreviation: 'TdR', meaning: 'Teste de Resistência' },
  { abbreviation: 'TO', meaning: 'Tibar de ouro' }
] as const;

export const classTalentRules = [
  'Ao receber Talentos de Habilidades de Classe, ainda é necessário que o personagem atenda aos pré-requisitos do talento(exceto quando a habilidade diz o contrário) para poder utilizar do talento.',
  'Se você já possuir o talento recebido pela Habilidade de Classe, pode substituí-lo por outro do mesmo grupo(Talento de Combate por outro Talento de Combate).'
] as const;
