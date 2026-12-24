import type { BaseSpell } from './magias';

/**
 * Magias que são a mesma magia em ciclos diferentes: a primeira é a base, as outras são versões mais fortes.
 * Conjura-se a versão pagando os PM do ciclo dela (Aprimorar). As versões saem da lista do Grimório.
 */
export const spellFamilyGroups: { title: string; families: string[][] }[] = [
  {
    title: 'Já tinham Aprimorar no 1.3',
    families: [
      ['curar-ferimentos-leves', 'curar-ferimentos-leves-em-massa', 'curar-ferimentos-moderados-em-massa', 'curar-ferimentos-graves-em-massa', 'curar-ferimentos-criticos-em-massa'],
      ['infligir-ferimentos-leves', 'infligir-ferimentos-leves-em-massa', 'infigir-ferimentos-moderados-em-massa', 'infligir-ferimentos-graves-em-massa', 'infligir-ferimentos-criticos-em-massa'],
      ['toque-chocante', 'toque-chocante-maior'],
      ['determinacao', 'determinacao-em-massa'],
      ['aumentar-pessoa', 'aumentar-pessoa-em-massa'],
      ['reduzir-pessoa', 'reduzir-pessoa-em-massa'],
    ]
  },
  {
    title: 'Mais alvos ou alvos mais fortes',
    families: [
      ['aprimorar-atributo', 'aprimorar-atributo-em-massa'],
      ['fisico-do-leao', 'fisico-do-leao-em-massa'],
      ['mente-do-golfinho', 'mente-do-golfinho-em-massa'],
      ['imobilizar-pessoa', 'imobilizar-monstro', 'imobilizar-pessoa-em-massa', 'imobilizar-monstro-em-massa'],
      ['enfeiticar-pessoa', 'enfeiticar-monstro', 'enfeiticar-monstro-em-massa'],
      ['sugestao', 'sugestao-em-massa'],
      ['coordenar-batalha', 'coordenar-batalha-em-massa'],
      ['comandar', 'comandar-maior'],
      ['levitacao', 'levitacao-em-massa'],
      ['visao-no-escuro', 'visao-no-escuro-em-massa'],
      ['lamina-afiada', 'lamina-afiada-em-massa', 'lamina-afiada-suprema'],
      ['envenenamento', 'envenenamento-em-massa'],
      ['rogar-maldicao', 'rogar-maldicao-em-massa'],
      ['cura-completa', 'cura-completa-em-massa'],
      ['expulsao', 'banimento'],
      ['causar-medo', 'aterrorizar', 'medo'],
      ['pasmar', 'pasmar-monstro'],
      ['protecao-contra-o-malbemcaosordem', 'circulo-magico-contra-o-mal-bem-caos-ordem'],
    ]
  },
  {
    title: 'Mais dano ou efeito de ataque',
    families: [
      ['abraco-gelido', 'abraco-gelido-maior'],
      ['arma-espinhenta', 'arma-espinhenta-maior', 'arma-espinhenta-suprema'],
      ['aziago', 'aziago-maior'],
      ['caveiras-teneborsas', 'caveiras-tenebrosas-aprimoradas', 'caveiras-tenebrosas-maior'],
      ['chamas-de-tauron', 'chamas-de-tauron-maior'],
      ['convocar-relampagos', 'convocar-tempestade-de-relampagos'],
      ['drenar-temporario', 'drenar-energia'],
      ['esfera-flamejante', 'esfera-flamejante-maior'],
      ['estrepes-magicos', 'estrepes-magicos-maior'],
      ['flecha-acida', 'flecha-acida-maior'],
      ['grito', 'grito-maior'],
      ['lamina-invisivel-menor', 'lamina-invisivel', 'lamina-invisivel-maior'],
      ['luz-cegante', 'luz-cegante-maior'],
      ['raio-de-acido', 'raio-de-acido-maior', 'raio-de-acido-supremo'],
      ['simbolo-de-protecao', 'simbolo-de-protecao-maior'],
    ]
  },
  {
    title: 'Mais proteção ou bônus',
    families: [
      ['campo-de-energia', 'campo-de-energia-normal', 'campo-de-energia-em-massa'],
      ['dano-ao-contrario', 'dano-ao-contrario-a-distancia'],
      ['dissipar-magia', 'dissipar-magia-maior'],
      ['globo-de-invulnerabilidade-menor', 'globo-de-invulnerabilidade'],
      ['heroismo', 'heroismo-maior'],
      ['imunidade-a-magia', 'imunidade-a-magia-maior'],
      ['protecao-contra-flechas', 'protecao-contra-flechas-maior'],
      ['reduzir-defesas', 'dizimar-defesas'],
      ['resistencia-a-magia', 'resistencia-a-magia-maior'],
      ['reverter-magia-menor', 'reverter-magia'],
      ['megalon', 'megalon-maior'],
      ['cupula-de-protecao-contra-vegetais', 'cupula-de-protecao-contra-a-vida', 'cupula-de-protecao-contra-a-morte'],
    ]
  },
  {
    title: 'Cura',
    families: [
      ['cura-arcana-menor', 'cura-arcana', 'cura-arcana-maior'],
      ['imbuir-cura-acelerada', 'imbuir-cura-acelerada-maior', 'imbuir-cura-acelerada-suprema'],
      ['restauracao-menor', 'restauracao', 'restauracao-maior'],
      ['reviver-os-mortos', 'ressurreicao', 'ressurreicao-verdadeira'],
    ]
  },
  {
    title: 'Invocação e criação',
    families: [
      ['aliado-extraplanar-menor', 'aliado-extraplanar', 'aliado-extraplanar-maior'],
      ['ancora-planar-menor', 'ancora-planar', 'ancora-planar-maior'],
      ['criar-esqueletos-arcanos', 'criar-esqueletos-arcanos-maior'],
      ['criar-mortos-vivos-menor', 'criar-mortos-vivos', 'criar-mortos-vivos-maior'],
      ['servo-invisivel', 'servo-invisivel-maior'],
      ['mao-interposta-de-talude', 'mao-vigorosa-de-talude', 'mao-poderosa-de-talude', 'punho-cerrado-de-talude', 'mao-esmagadora-de-talude'],
      ['montaria-arcana', 'montaria-fantasmagorica', 'montaria-celestial', 'montaria-fantasmagorica-maior'],
    ]
  },
  {
    title: 'Ilusão, névoa e controle',
    families: [
      ['invisibilidade', 'esfera-de-invisibilidade', 'invisibilidade-maior', 'invisibilidade-em-massa', 'invisibilidade-suprema'],
      ['imagem-silenciosa', 'imagem-menor', 'imagem-maior', 'imagem-persistente', 'imagem-permanente', 'imagem-programada'],
      ['conjuracao-de-sombras', 'conjuracao-de-sombras-maior', 'sombras'],
      ['nevoa', 'nevoa-solida', 'nevoa-acida'],
      ['nevoa-obscurecente', 'nevoa-fetida'],
      ['escuridao', 'escuridao-profunda'],
      ['padrao-hipnotico', 'padrao-prismatico'],
      ['terreno-ilusorio', 'miragem-arcana'],
      ['sono', 'sono-profundo'],
      ['onda-da-fadiga', 'onda-da-exaustao'],
    ]
  },
  {
    title: 'Utilidade',
    families: [
      ['alarme', 'alarme-maior'],
      ['desejo-restrito', 'desejo'],
      ['estase-parcial', 'estase'],
      ['esfera-resiliente', 'esfera-telecinetica'],
      ['missao-menor', 'missao'],
      ['olhos-observadores', 'olhos-observadores-maior'],
      ['passeio-etereo', 'forma-eterea'],
      ['porta-dimensional-menor', 'porta-dimensional'],
      ['teletransporte', 'teletransporte-maior'],
      ['transmutar-metais', 'transmutar-metais-maior'],
      ['videncia', 'videncia-maior'],
      ['visao-arcana', 'visao-arcana-maior'],
      ['voltar-no-tempo', 'voltar-no-tempo-maior'],
      ['consertar', 'tornar-inteiro', 'reparar-objetos', 'reparar-objetos-maior'],
    ]
  },
  {
    title: 'Parecidas que o grupo decidiu juntar',
    families: [
      ['dominar-pessoa', 'dominacao-total', 'dominar-monstro'],
      ['bola-de-fogo', 'bola-de-fogo-controlavel'],
      ['toque-da-fadiga', 'raio-da-exaustao'],
      ['raio-de-frio', 'raio-polar'],
      ['raio-de-fogo', 'raio-ardente', 'raio-ardente-maior'],
      ['relampago', 'corrente-de-relampagos'],
      ['lufada-de-vento', 'vento-dilacerador'],
      ['despedacar', 'estilhacar'],
      ['invocar-enxame', 'praga-de-insetos', 'destruicao-rastejante'],
      ['limpar-a-mente', 'contra-ataque-mental'],
      ['sangria-mistica', 'sangria-mistica-ofensiva'],
      ['lendas-e-historias', 'visao'],
      ['localizar-objeto', 'localizar-criatura'],
      ['compreender-idiomas', 'idiomas'],
      ['criar-itens-efemeros', 'criar-itens-temporarios'],
      ['voo', 'voo-dez-minutos', 'voo-uma-hora', 'voo-prolongado'],
      ['pequeno-refugio', 'refugio-seguro', 'mansao-magnifca-de-vectorius'],
    ]
  },
];

export const spellFamilies = new Map(spellFamilyGroups.flatMap((group) => group.families).map(([base, ...versions]) => [base, versions]));

/** Magias retiradas pela mesa; quem tinha o endereço vai para a que ficou no lugar. */
export const removedSpells: Record<string, string> = {
  'resistencia-a-energia': 'campo-de-energia',
  'protecao-contra-energia': 'campo-de-energia',
  // As seis magias de +4 em um atributo viraram Aprimorar Atributo.
  'astucia-da-raposa': 'aprimorar-atributo',
  'astucia-da-raposa-em-massa': 'aprimorar-atributo-em-massa',
  'esplendor-da-aguia': 'aprimorar-atributo',
  'esplendor-da-aguia-em-massa': 'aprimorar-atributo-em-massa',
  'forca-do-touro': 'aprimorar-atributo',
  'forca-do-touro-em-massa': 'aprimorar-atributo-em-massa',
  'sabedoria-da-coruja': 'aprimorar-atributo',
  'sabedoria-da-coruja-em-massa': 'aprimorar-atributo-em-massa',
  'vigor-do-urso': 'aprimorar-atributo',
  'vigor-do-urso-em-massa': 'aprimorar-atributo-em-massa'
};

/** Endereços que mudaram de nome. */
export const renamedSpells: Record<string, string> = {
  'agilidade-do-gato': 'aprimorar-atributo',
  'agilidade-do-gato-em-massa': 'aprimorar-atributo-em-massa',
  'campo-de-forca-menor': 'campo-de-energia',
  'campo-de-forca': 'campo-de-energia-normal',
  'campo-de-forca-maior': 'campo-de-energia-em-massa'
};

/** Magias com regra nova da mesa: ganham a marca de alterada. */
/** Magias que ainda descreviam os níveis negativos pela regra antiga; magias.ts troca o trecho por negativeLevelText. */
export const negativeLevelSpells = new Set(['drenar-temporario', 'drenar-energia', 'muralha-das-trevas', 'toque-do-inumano']);
export const negativeLevelText = 'Cada nível negativo impõe –1 em ataque, dano, perícias e testes de resistência.';

export const tableChangedSpells = new Set(['raio-de-acido', 'raio-de-fogo', 'raio-de-frio', 'drenar-temporario', 'muralha-das-trevas', 'toque-do-inumano', 'conspurcar', 'santificar', 'aprimorar-atributo', 'campo-de-energia', 'cupula-de-protecao-contra-vegetais', 'montaria-arcana', 'voo']);

type Patch = Partial<Pick<BaseSpell, 'id' | 'name' | 'description' | 'fields' | 'levels' | 'subtitle' | 'source' | 'lists'>> & { addTags?: string[] };
const reaction = { 'Tempo de Execução': 'Reação', 'Alcance': 'Pessoal', 'Alvo': 'Você', 'Duração': '1 turno', 'Teste de Resistência': 'Nenhum' };

/** Trocas sobre spells-base.json. `fields` só substitui os campos citados, exceto quando `replaceFields` pede a troca toda. */
export const spellPatches: Record<string, Patch & { replaceFields?: true }> = {
  // Regra da mesa.
  'agilidade-do-gato': {
    id: 'aprimorar-atributo', name: 'Aprimorar Atributo', source: 'Tormenta 1.3',
    description: [
      'Ao conjurar esta magia, escolha um atributo. O alvo recebe +4 nele até a magia acabar.',
      '* Força (Força do Touro): aumenta a massa muscular do alvo.',
      '* Destreza (Agilidade do Gato): torna o alvo mais gracioso, coordenado e ágil.',
      '* Constituição (Vigor do Urso): torna o alvo mais resistente.',
      '* Inteligência (Astúcia da Raposa): acelera o raciocínio do alvo. Não concede perícias ou PM adicionais, mas aumenta a CD para resistir a magias.',
      '* Sabedoria (Sabedoria da Coruja): torna o alvo mais atento e ponderado. Não concede PM adicionais, mas aumenta a CD para resistir a magias.',
      '* Carisma (Esplendor da Águia): torna o alvo mais belo, articulado e imponente. Não concede PM adicionais, mas aumenta a CD para resistir a magias.'
    ].join('\n')
  },
  'agilidade-do-gato-em-massa': {
    id: 'aprimorar-atributo-em-massa', name: 'Aprimorar Atributo em Massa',
    description: 'Como aprimorar atributo, mas afeta até 5 criaturas. O atributo escolhido é o mesmo para todas.'
  },
  'campo-de-forca-menor': {
    id: 'campo-de-energia', name: 'Campo de Energia', source: 'Tormenta 1.3', lists: ['arcana', 'divina'], addTags: ['clerigo', 'abencoado', 'druida', 'paladino', 'ranger'], replaceFields: true, fields: reaction,
    description: 'Uma película de energia protege você. Na versão menor, de 3º nível, você recebe 30 pontos de vida temporários durante 1 turno.'
  },
  'campo-de-forca': {
    id: 'campo-de-energia-normal', name: 'Campo de Energia, versão normal', lists: ['arcana', 'divina'], addTags: ['clerigo', 'abencoado', 'druida'], replaceFields: true, fields: reaction,
    description: 'Como campo de energia, mas você recebe 50 pontos de vida temporários durante 1 turno.'
  },
  'campo-de-forca-maior': {
    id: 'campo-de-energia-em-massa', name: 'Campo de Energia em Massa', lists: ['arcana', 'divina'], addTags: ['clerigo', 'abencoado', 'druida'], replaceFields: true,
    fields: { 'Tempo de Execução': 'Reação', 'Alcance': 'Pessoal', 'Área': '6 metros em volta de você', 'Duração': '1 turno', 'Teste de Resistência': 'Nenhum' },
    description: 'Como campo de energia, mas você e todos os aliados na área recebem o efeito: 70 pontos de vida temporários durante 1 turno.'
  },
  'raio-polar': { description: 'Você dispara um raio azul esbranquiçado de ar congelante e gelo. Faça um ataque de toque à distância. Se acertar, o alvo sofre 15d6 pontos de dano e penalidade de –4 nas jogadas de ataque na rodada seguinte.' },
  'raio-ardente': { description: 'Você dispara um raio de calor. Faça um ataque de toque à distância. Se acertar, o alvo sofre 4d8 pontos de dano e penalidade de –2 nos testes de resistência na rodada seguinte.' },
  'raio-de-acido-maior': { description: 'Você dispara um raio de ácido. Faça um ataque de toque à distância. Se acertar, o alvo sofre 2d8 pontos de dano, mais 1d8 ponto de dano na rodada seguinte. Se o alvo usa uma armadura, esta magia danifica-a, reduzindo seu bônus de CA em 2 pontos.' },
  'raio-de-acido-supremo': { description: 'Como raio de ácido, mas o alvo sofre 4d8 pontos de dano, mais 2d8 pontos de dano na rodada seguinte. Se o alvo usa uma armadura, esta magia danifica-a, reduzindo seu bônus de CA em 4 pontos.' },
  'voo-prolongado': {
    name: 'Voo Prolongado', levels: [6], subtitle: 'Transmutação de Nível 6', fields: { 'Alcance': 'Toque', 'Alvo': '1 criatura' },
    description: 'Como voo, mas dura 1 dia.'
  },
  // As versões em massa acompanham o texto que o 1.3 deu à magia-base.
  'determinacao-em-massa': { fields: { 'Alvo': 'Até 5 criaturas' }, description: 'Como determinação, mas afeta até 5 criaturas. Pode ser somada ao Aprimorar da magia: +2 PM dão 5 PV temporários e +1 de cura acelerada a cada alvo.' },
  'reduzir-pessoa-em-massa': { description: 'Como reduzir pessoa, mas afeta até 5 humanoides. Pode ser somada ao Aprimorar da magia: com 8 PM, todos os alvos diminuem uma categoria adicional.' },
  'aumentar-pessoa-em-massa': { description: 'Como aumentar pessoa, mas afeta até 5 humanoides. Pode ser somada ao Aprimorar da magia: com 8 PM, todos os alvos aumentam uma categoria adicional.' },
  // Texto completo na base, que agora vem antes da versão que ela citava.
  'reverter-magia-menor': { description: "Qualquer magia ou habilidade mágica mirada em você é refletida de volta a quem lançou.\nReverter magia só funciona contra magias que tenham você como alvo, não contra magias de área ou efeito. Assim, um dominar pessoa lançado contra você é refletido (possivelmente fazendo com que você domine a criatura que lançou a magia), mas um raio ardente ou bola de fogo, não.\nVocê pode reverter até 1d4+2 níveis de magia. Caso seja alvo de uma magia com nível mais alto que os níveis que sobraram, todos os níveis restantes são gastos, e a magia é parcialmente refletida — tanto você quanto o conjurador original sofrem metade dos efeitos. Se a magia causa dano, vocês sofrem metade do dano normal.\nSe a magia causa outro efeito, cada um de vocês tem 50% de chance de sofrer seu efeito.\nSe tanto você quanto o conjurador estiverem protegidos por reverter magia, um campo de ressonância é criado.\n\nRole 1d% para determinar o que acontece.\n01-70) A magia é anulada.\n71-80) A magia afeta você e o conjurador original com força total.\n81-97) A magia e os dois reverter magia são anulados.\n98-100) Você e o conjurador original são transportados para outro plano." },
  'toque-chocante-maior': { description: 'Como toque chocante, mas o alvo sofre 4d8 pontos de dano. Se o alvo usa armadura de metal ou carrega muito metal, de acordo com o mestre, você recebe +6 na jogada de ataque.' },
  // Erros de digitação da fonte, conferidos no manual.
  'aterrorizar': { fields: { 'Teste de Resistência': 'Vontade parcial' }, description: 'Como causar medo, mas afeta qualquer criatura, independente do nível.' },
  'raio-da-exaustao': { subtitle: 'Necromancia de Nível 3', fields: { 'Teste de Resistência': 'Fortitude parcial' } },
  'enfeiticar-pessoa': { fields: { 'Alvo': '1 humanoide' } },
  'criar-itens-temporarios': {
    replaceFields: true,
    fields: { 'Tempo de Execução': '1 minuto', 'Alcance': '9 metros', 'Efeito': '1 objeto mundano de tamanho Enorme ou menor', 'Duração': '1 dia', 'Teste de Resistência': 'Nenhum' },
    description: 'Como criar itens efêmeros, mas você também cria objetos de matéria mineral, como pedra, metal, etc. Você deve ser bem-sucedido em um teste de Ofício correspondente para criar qualquer objeto complexo.'
  },
  'criar-mortos-vivos': {
    fields: { 'Tempo de Execução': '1 hora', 'Teste de Resistência': 'Nenhum' },
    description: 'Como criar mortos-vivos menor, mas você pode criar um carniçal, lívido ou múmia. Veja o Capítulo 11: Bestiário, ou o Bestiário de Arton, Vol. 1, para as estatísticas dessas criaturas.'
  },
  'visao': { replaceFields: true, fields: { 'Tempo de Execução': 'Ação Padrão', 'Custo de XP': '100 XP' } },
  'estase': { fields: { 'Alvo': '1 criatura em repouso ou você', 'Duração': 'Permanente' } },
  'reviver-os-mortos': { fields: { 'Duração': 'Instantânea', 'Teste de Resistência': 'Nenhum' } }
};

/** Versões criadas pela mesa. `like` diz de qual magia vêm classes, lista e escola. */
export const tableSpells: (Required<Pick<BaseSpell, 'id' | 'name' | 'description' | 'levels'>> & { like: string; fields: Record<string, string> })[] = [
  {
    id: 'raio-ardente-maior', name: 'Raio Ardente Maior', like: 'raio-ardente', levels: [6], fields: {},
    description: 'Você dispara um raio de calor. Faça um ataque de toque à distância. Se acertar, o alvo sofre 12d8 pontos de dano e penalidade de –4 nos testes de resistência na rodada seguinte.'
  },
  {
    id: 'voo-dez-minutos', name: 'Voo por 10 minutos', like: 'voo', levels: [4], fields: { 'Duração': '10 minutos' },
    description: 'Como voo, mas dura 10 minutos.'
  },
  {
    id: 'voo-uma-hora', name: 'Voo por 1 hora', like: 'voo', levels: [5], fields: { 'Duração': '1 hora' },
    description: 'Como voo, mas dura 1 hora.'
  },
  {
    id: 'cupula-de-protecao-contra-a-morte', name: 'Cúpula de Proteção contra a Morte', like: 'cupula-de-protecao-contra-a-vida', levels: [6], fields: {},
    description: 'Como cúpula de proteção contra vegetais, mas impede a aproximação do que a cúpula contra a vida deixa passar: construtos, espíritos e mortos-vivos.'
  },
  {
    id: 'montaria-celestial', name: 'Montaria Celestial', like: 'montaria-fantasmagorica', levels: [5], fields: {},
    description: 'Como montaria fantasmagórica, mas a criatura é parecida com um pégaso e também pode voar, com deslocamento 18m. Você pode dar a ela a aparência que desejar.'
  }
];
