/** Roteiro de criação. Só resume e aponta para as páginas de regra. */
export const creationSteps = [
  {
    title: 'Defina as habilidades',
    text: 'Combine com o mestre qual método usar para definir Força, Destreza, Constituição, Inteligência, Sabedoria e Carisma. Depois, anote o modificador de cada uma.',
    links: [{ label: 'Habilidades e modificadores', href: '/personagem/#habilidades' }]
  },
  {
    title: 'Escolha a raça',
    text: 'Ela ajusta as habilidades e define tamanho, deslocamento, visão e características próprias. Refaça os modificadores depois do ajuste.',
    links: [{ label: 'Ver raças', href: '/racas/' }]
  },
  {
    title: 'Escolha a classe',
    text: 'Anote os PV iniciais, somados ao modificador de Constituição, os talentos adicionais e as habilidades do 1º nível. Se a classe conjura, veja também seus PM e magias.',
    links: [{ label: 'Ver classes', href: '/classes/' }, { label: 'Regras de magia', href: '/magias/regras/' }]
  },
  {
    title: 'Treine as perícias',
    text: 'Você treina a perícia fixa da classe e mais 4 + modificador de Inteligência, escolhidas na lista dela (mínimo de 1 no total). No 1º nível, perícia treinada começa com +4 e as outras com +0, mais o modificador da habilidade.',
    links: [{ label: 'Ver perícias', href: '/pericias/' }]
  },
  {
    title: 'Pegue os talentos',
    text: 'São dois à escolha no 1º nível, além dos que a classe já dá. Confira os pré-requisitos antes de decidir.',
    links: [{ label: 'Ver talentos', href: '/talentos/' }]
  },
  {
    title: 'Compre o equipamento',
    text: 'Escolha armas, armadura e itens que a classe sabe usar. Cuide do peso: a carga depende da Força.',
    links: [
      { label: 'Armas', href: '/equipamentos/armas/' },
      { label: 'Armaduras', href: '/equipamentos/armaduras/' },
      { label: 'Carga e moedas', href: '/equipamentos/geral/' }
    ]
  },
  {
    title: 'Feche as contas',
    text: 'Preencha os valores que você mais vai usar na mesa. MdN é metade do nível: no 1º nível, vale 0.',
    links: [{ label: 'Ataques e defesas', href: '/combate/#defesas' }]
  }
];

export const finalValues = [
  { name: 'Classe de Armadura', formula: '10 + MdN + Mod. Des + armadura + escudo' },
  { name: 'Ataque corpo-a-corpo', formula: '1d20 + MdN + BBA + Mod. For (ou Des, com acuidade)' },
  { name: 'Ataque à distância', formula: '1d20 + MdN + BBA + Mod. Des' },
  { name: 'Teste de Resistência', formula: '1d20 + MdN + Mod. de Habilidade' },
  { name: 'Dano corpo-a-corpo', formula: 'Arma + MdN + Mod. For' },
  { name: 'Dano com arma de disparo', formula: 'Arma + MdN + Mod. Des' },
  { name: 'Dano de magia', formula: 'Dados da magia + MdN' },
  { name: 'Perícia treinada', formula: '1d20 + nível + 3 + Mod. de Habilidade' },
  { name: 'Outras perícias', formula: '1d20 + MdN + Mod. de Habilidade' }
];

/** Métodos usados pela mesa para definir os valores de habilidade. */
export const abilityMethods = [
  { name: 'Padrão', rule: '4d6, descarta o menor', range: '3 a 18' },
  { name: 'Clássica', rule: '3d6', range: '3 a 18' },
  { name: 'Heroica', rule: '2d6 + 6', range: '8 a 18' },
  { name: 'Audaciosa', rule: '1d20', range: '1 a 20' },
  { name: 'Compra de pontos', rule: '20 pontos, tudo começa em 10', range: '7 a 18' }
];

/** Custo de cada valor na compra de pontos. Fonte: trpg.orcnroll.com/habilidadeporpontos */
export const pointBudget = 20;
export const pointCosts: Record<number, number> = {
  7: -4, 8: -2, 9: -1, 10: 0, 11: 1, 12: 2, 13: 3, 14: 4, 15: 6, 16: 8, 17: 11, 18: 14
};
