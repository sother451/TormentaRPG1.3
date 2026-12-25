export interface AbilityModifierRow {
  value: string;
  modifier: string;
}

export interface AbilityInfo {
  key: string;
  name: string;
  abbreviation: string;
  text: string;
}

export interface RuleBlock {
  title: string;
  paragraphs: string[];
}

export const abilityModifierTable: AbilityModifierRow[] = [
  { value: '1', modifier: '-5' },
  { value: '2-3', modifier: '-4' },
  { value: '4-5', modifier: '-3' },
  { value: '6-7', modifier: '-2' },
  { value: '8-9', modifier: '-1' },
  { value: '10-11', modifier: '0' },
  { value: '12-13', modifier: '+1' },
  { value: '14-15', modifier: '+2' },
  { value: '16-17', modifier: '+3' },
  { value: '18-19', modifier: '+4' },
  { value: '20-21', modifier: '+5' },
  { value: '22-23', modifier: '+6' },
  { value: '24-25', modifier: '+7' }
];

export const abilities: AbilityInfo[] = [
  {
    key: 'forca',
    name: 'Força',
    abbreviation: 'For',
    text: 'A Força mede seu poder muscular, sua força física. O modificador de Força será aplicado nas rolagens de ataque corpo-a-corpo; dano de ataque corpo-a-corpo ou com armas de arremesso; testes de Atletismo; testes de Força para levantar peso, quebrar objetos e atos similares.'
  },
  {
    key: 'destreza',
    name: 'Destreza',
    abbreviation: 'Des',
    text: 'A Destreza mede agilidade, reflexos, equilíbrio e coordenação motora. O modificador de Destreza será aplicado nas rolagens de ataque à distância; classe de armadura; testes de Reflexos; testes de Acrobacia, Cavalgar, Iniciativa, Furtividade e Ladinagem.'
  },
  {
    key: 'constituicao',
    name: 'Constituição',
    abbreviation: 'Con',
    text: 'A saúde e vigor físico do herói são representados pela Constituição. Seu modificador será aplicado em seus pontos de vida iniciais (que dependem de sua classe), e também aos PV que você ganha quando sobe de nível (mas mesmo com um modificador negativo, um personagem sempre ganha pelo menos 1 PV quando sobe de nível). Se a Constituição muda o suficiente para alterar seu modificador de habilidade, seus pontos de vida máximos também aumentam ou diminuem de acordo.'
  },
  {
    key: 'inteligencia',
    name: 'Inteligência',
    abbreviation: 'Int',
    text: 'A capacidade de pensar, raciocinar e resolver problemas é medida pela Inteligência. Você usará seu modificador de Inteligência para determinar seu número de perícias treinadas e idiomas conhecidos, e aplicará o modificador de Inteligência a testes de Conhecimento, Identificar Magia e Ofício.'
  },
  {
    key: 'sabedoria',
    name: 'Sabedoria',
    abbreviation: 'Sab',
    text: 'A Sabedoria representa a percepção e a força de vontade, além de seu bom senso, intuição e sentidos. Não é a mesma coisa que Inteligência: enquanto a Inteligência determina a capacidade de aprendizado e raciocínio, a Sabedoria diz como você percebe o mundo e a si mesmo. Um monge isolado nas montanhas que não sabe ler e nunca teve contato com qualquer cultura, pode ter alta Sab e baixa Int, enquanto um pesquisador arcano muito distraído teria alta Int e baixa Sab.'
  },
  {
    key: 'carisma',
    name: 'Carisma',
    abbreviation: 'Car',
    text: 'Carisma mede sua força de personalidade, magnetismo pessoal, charme, simpatia, capacidade de persuasão e beleza física. Seu modificador de Carisma será aplicado em testes de Adestrar Animais, Atuação, Diplomacia, Enganação, Intimidação e Obter Informação; qualquer teste envolvendo influenciar outras pessoas ou criaturas.'
  }
];

export const characterLevelBenefits: RuleBlock[] = [
  {
    title: 'Nível de Personagem',
    paragraphs: ['Este é o nível do personagem, às vezes chamado de "nível de experiência".']
  },
  {
    title: 'Subir de Nível',
    paragraphs: ['O grupo sobe de nível quando o mestre decide. A mesa não usa pontos de experiência.']
  },
  {
    title: 'Graduação em Perícias',
    paragraphs: ['O personagem usa o número antes da barra em testes de perícias nas quais é treinado, e o número depois da barra para perícias nas quais não é treinado. Por exemplo, no 3º nível (+6/+1), você recebe + 6 em perícias treinadas e +1 em todas as outras. Para maiores detalhes veja Perícias.']
  },
  {
    title: 'Talentos',
    paragraphs: ['Todo personagem recebe um talento no 1º nível e a cada dois níveis seguintes (ou seja, todos os níveis ímpares). Para maiores detalhes veja Talentos. Além destes, no 1º nível todo personagem recebe um talento qualquer a escolha. No 4º, 12º nível o personagem recebe um talento de combate, magia, tormenta ou poder concedido. No 6º e 14º Recebe um talento de perícia. No 4º, 8º, 12º e 16º Recebe um talento de destino ou de classe. Você deve cumprir todos os pré-requisitos de qualquer talento que escolha. Um talento à escolha não pode ser um talento de classe. Talentos de classe só entram nas escolhas de destino ou de classe (4º, 8º, 12º e 16º níveis) ou quando uma habilidade os concede.']
  },
  {
    title: 'Aumento de Habilidade',
    paragraphs: ['No 2º nível, e a cada dois níveis seguintes (ou seja, todos os níveis pares), um personagem ganha um ponto de habilidade. Um personagem nunca pode aumentar o mesmo atributo duas vezes consecutivas, ou seja, Um Bárbaro que aumentou sua força no 2º nível não pode aumentá-la novamente no 4º nível, deverá aumentar outro atributo para apenas no 6º poder aumentar novamente sua força.']
  },
  {
    title: 'Bônus na CA, Resistência e Dano',
    paragraphs: ['Todo personagem soma metade de seu nível (arredondado para baixo) à sua classe de armadura, testes de resistência, e jogadas de dano seja com armas, magias, ou qualquer habilidade especial.']
  }
];

export const multiclassRules: RuleBlock[] = [
  {
    title: 'Pontos de Vida',
    paragraphs: [
      'Os PVs dos personagens multiclasses somam os da classe inicial com os PVs por nível da nova classe.',
      'Ex: Um Bárbaro de 1° nível (24 + mod. Constituição PVs) que atinja o 2° nível e quer ao invés de adquirir um novo nível de Bárbaro decide adquirir o 1° nível de Ladino, nesse 2° nível, como decidiu ganhar um nível de Ladino invés de um nível de Bárbaro ele ganhará 3 + mod. Constituição PVs (Ladino) invés de 6 + mod. de Constituição PVs (Bárbaro).'
    ]
  },
  {
    title: 'Perícias e Talentos',
    paragraphs: [
      'Sempre que adquirir uma nova classe básica, o jogador escolhe uma opção: um dos talentos adicionais que a classe dá no 1º nível, ou uma perícia treinada da lista de perícias de classe dela. Não é um talento de combate, magia ou outro grupo à escolha.',
      'Ex: Um Guerreiro que adquire um nível de Ladino pode receber Resistência Aprimorada (Reflexo), Usar Venenos ou uma perícia da lista do Ladino.'
    ]
  },
  {
    title: 'Bônus Base de Ataque',
    paragraphs: [
      'O Bônus Base de Ataque de um personagem deve ser visto pela soma dos Bônus Base de Ataque de todas as classes desse mesmo personagem.',
      'Ex: Esse mesmo Bárbaro que adquiriu um nível de Ladino, o Bônus Base de Ataque dele é igual a soma do BBA de suas duas classes juntas: 1 de Bárbaro de 1° nível + 0 de Ladino 1° nível, totalizando uma BBA de +1.'
    ]
  },
  {
    title: 'Pontos de Magia',
    paragraphs: ['PMs de um personagem multiclasse não são somados, ou seja, um personagem Mago e Clérigo terá PMs próprios para decorar magias Arcanas e uma outra quantidade de PMs para decorar magias Divinas.']
  },
  {
    title: 'Nível de Personagem',
    paragraphs: [
      'O nível de um personagem multiclasse é igual a soma de todos os níveis das Classes.',
      'Ex: O Bárbaro de 1° nível / Ladino de 1° nível é um personagem de 2° nível e só poderá atingir um novo nível em Bárbaro, Ladino ou outra classe quando atingir o 3° nível de personagem.'
    ]
  }
];

export const abilityRules: RuleBlock[] = [
  {
    title: 'Temporários',
    paragraphs: ['Pontos temporários provenientes de Magias(Perfeição dos Animais), Itens(Periapto da Sabedoria +6) ou outras fontes não garantem Usos adicionais de Habilidades, Talentos, Magias Adicionais, Pontos de Magia, Perícias Extras ou Magias Preparadas Extras.']
  },
  {
    title: 'Em parâmetros',
    paragraphs: [
      'Uma habilidade pode ser aplicada em um parâmetro (resistência, ataque, dano, etc) apenas uma vez, exceto em casos que a fonte diga explicitamente o contrário.',
      'Toda habilidade de classe que adiciona um modificador de habilidade a um parâmetro, como Autoconfiança (Car na CA), por exemplo, passa a ser limitada ao nível de classe caso o personagem faça multiclasse com outras classes básicas antes do 20º nível da classe em questão.',
      'Esta limitação também se aplica a habilidades concedidas por classes de prestígio caso o personagem tenha mais de uma classe de prestígio.'
    ]
  }
];

export const personagemIntro = [
  'Todo personagem tem seis números que indicam seus valores de habilidades: Força (For), Destreza (des), Constituição (Con), Inteligência (Int), Sabedoria (Sab) e Carisma (Car).',
  'Um modificador de habilidade é o número que você soma ou subtrai de uma jogada de dado quando seu personagem tenta fazer algo ligado àquela habilidade. Por exemplo, você usará o modificador de Destreza para atingir um alvo com um ataque à distância. Algumas vezes um modificador também será aplicado a algo que não depende de rolar dados seu modificador de Destreza também será somado à classe de armadura para determinar sua CA final.',
  'Cada habilidade tem seu modificador, de acordo com a tabela a seguir. Ele será positivo quando a habilidade é alta (12 ou mais), negativo quando a habilidade é baixa (9 ou menos), ou zero (+0) quando a habilidade é mediana (10 ou 11).',
  'Um modificador positivo é chamado de bônus, enquanto um modificador negativo é chamado de penalidade.'
];

/** Atributo em 0 ou nulo. Efeito padrão definido pelo usuário; as caixinhas vêm do Manual Revisado, Criação de Monstros e Bestiário 1. */
export const nullAbilityNote = 'Por padrão, um atributo que chega a 0 ou se torna nulo causa o efeito da tabela.';
export const nullAbilityTable = {
  headers: ['Atributo em 0 ou nulo', 'Efeito imediato', 'Consequências'],
  rows: [
    { name: 'Força', effect: 'Paralisado', condition: 'paralisado', text: 'Fica indefeso e não se move, mas pode realizar ações puramente mentais, como lançar magias sem gestos nem palavras.' },
    { name: 'Destreza', effect: 'Paralisado', condition: 'paralisado', text: 'Fica indefeso e não se move, mas continua consciente e pode realizar ações puramente mentais.' },
    { name: 'Constituição', effect: 'Morte', condition: null, text: 'Morre imediatamente. Não recupera mais pontos naturalmente: só volta com magia de ressurreição.' },
    { name: 'Inteligência', effect: 'Inconsciente', condition: 'inconsciente', text: 'Fica indefeso e não realiza nenhuma ação, nem as mentais.' },
    { name: 'Sabedoria', effect: 'Inconsciente', condition: 'inconsciente', text: 'Fica indefeso e não pode agir.' },
    { name: 'Carisma', effect: 'Inconsciente', condition: 'inconsciente', text: 'Fica indefeso e não pode agir.' }
  ]
};
export const nullAbilityException = 'Nesses casos, os efeitos da tabela não se aplicam. O modificador do atributo nulo conta como +0, e vale o que a raça, a classe ou o efeito disser. As criaturas abaixo já são assim por natureza.';
export const nullAbilities = [
  { title: 'Força nula', hint: 'Criaturas incorpóreas', lines: [
    'Atravessa objetos sólidos, mas não pode manipulá-los.',
    'Usa o modificador de Destreza no bônus de ataque, e seus ataques são sempre de toque.',
    'É imune a manobras de combate, como agarrar e empurrar.'
  ] },
  { title: 'Constituição nula', hint: 'Construtos e mortos-vivos', lines: [
    'Não soma Constituição nos pontos de vida nem em Fortitude.',
    'É destruída quando seus PV chegam a 0.',
    'Não recupera pontos de vida normalmente. Mortos-vivos sofrem dano com magias de cura e recuperam PV com magias de necromancia.',
    'Não precisa respirar, se alimentar nem dormir.',
    'É imune a atordoamento, dano não letal, doença, encantamento, fadiga, paralisia, necromancia, sono e veneno.',
    'Dano de habilidade: construtos são imunes a todos. Mortos-vivos são imunes só em Força, Destreza e Constituição.',
    'Construtos só fazem testes de Fortitude contra efeitos que também afetem objetos.'
  ] },
  { title: 'Inteligência nula', hint: 'Criaturas sem mente', lines: [
    'Não tem pensamento próprio: só segue ordens ou a própria programação.',
    'Não é afetada por encantamentos nem ilusões, a menos que a magia diga o contrário.'
  ] }
];

/** Progressão do 1º ao 20º nível, calculada pelas regras de characterLevelBenefits. */
export const levelProgression = Array.from({ length: 20 }, (_, i) => {
  const level = i + 1;
  const half = Math.floor(level / 2);
  const talents: string[] = [];
  if (level % 2 === 1) talents.push(level === 1 ? '2 talentos à escolha' : '1 talento à escolha');
  if (level === 4 || level === 12) talents.push('1 de combate, magia, Tormenta ou poder concedido');
  if (level === 6 || level === 14) talents.push('1 de perícia');
  if ([4, 8, 12, 16].includes(level)) talents.push('1 de destino ou de classe');
  return {
    level: `${level}º`,
    trained: `+${level + 3}`,
    untrained: `+${half}`,
    half: `+${half}`,
    ability: level % 2 === 0 ? '+1' : '',
    talents
  };
});
