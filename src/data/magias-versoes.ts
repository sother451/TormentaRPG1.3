/** Versões de uma mesma magia, que no sistema original eram magias separadas. */
export interface SpellVersions {
  /** `escolha`: o 1.3 manda escolher a versão. `aprimorar`: o mesmo efeito vem gastando PM em Aprimorar. */
  kind: 'escolha' | 'aprimorar';
  headers: string[];
  rows: string[][];
  notes?: string[];
  /** Tabela por PM gasto, que não tem uma linha para cada versão antiga. */
  title?: string;
  intro?: string;
}

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

export const spellVersions: Record<string, SpellVersions> = {
  'invocar-monstro-i': {
    kind: 'escolha',
    headers: ['Versão', 'Nível', 'Monstro', 'Tamanho', 'Desl.', 'PV', 'CA', 'Pancada', 'Fort / Ref / Von', 'For', 'Des', 'Iniciativa'],
    rows: [
      ['I', '1', 'Construto 1', 'Pequeno', '9m', '15', '16', '+3 (1d4+1)', '+0 / +3 / +0', '13', '17', '+5'],
      ['II', '2', 'Construto 2', 'Pequeno', '9m', '20', '17', '+5 (1d4+3)', '+1 / +4 / +1', '15', '17', '+5'],
      ['III', '3', 'Construto 3', 'Médio', '12m', '35', '17', '+7 (1d6+5)', '+1 / +3 / +1', '19', '15', '+5'],
      ['IV', '4', 'Construto 5', 'Médio', '12m', '45', '18', '+9 (1d6+7)', '+2 / +4 / +2', '21', '15', '+6'],
      ['V', '5', 'Construto 7', 'Grande', '12m', '65', '19', '+12 (1d8+10)', '+3 / +4 / +3', '25', '13', '+6'],
      ['VI', '6', 'Construto 10', 'Grande', '12m', '80', '21', '+15 (1d8+13)', '+5 / +6 / +5', '27', '13', '+7'],
      ['VII', '7', 'Construto 13', 'Enorme', '15m', '105', '22', '+18 (2d6+16)', '+6 / +6 / +6', '31', '11', '+8'],
      ['VIII', '8', 'Construto 16', 'Enorme', '15m', '120', '24', '+22 (2d6+19)', '+8 / +8 / +8', '33', '11', '+9'],
      ['IX', '9', 'Construto 20', 'Descomunal', '18m', '160', '26', '+25 (3d6+23)', '+10 / +10 / +10', '37', '11', '+11']
    ],
    notes: ['Da versão II em diante, a duração é Concentração + 1 rodada, até 1 minuto.']
  },
  'espirito-animal-i': {
    kind: 'escolha',
    headers: ['Versão', 'Nível', 'Custo', 'Ataque', 'Dano', 'Crítico'],
    rows: [
      ['I', '1', '1 PM', '+5', '1d6+1', '20/x2'],
      ['II', '3', '3 PM', '+10', '1d8+3', '19-20/x2'],
      ['III', '5', '5 PM', '+15', '1d10+5', '18-20/x2'],
      ['IV', '7', '7 PM', '+20', '1d12+7', '17-20/x2'],
      ['V', '9', '9 PM', '+25', '3d6+9', '16-20/x2']
    ]
  },
  'magia-curinga-i': {
    kind: 'escolha',
    headers: ['Versão', 'Nível', 'Magia que pode imitar'],
    rows: roman.slice(0, 8).map((version, index) => [version, String(index + 1), `Qualquer magia de ${index + 1}º nível`])
  },
  'arma-elemental': {
    kind: 'escolha',
    headers: ['Versão', 'Nível', 'Custo', 'Alvo', 'Efeito'],
    rows: [
      ['Arma Elemental', '1', '1 PM', '1 arma', 'Congelante, elétrica ou flamejante (+1d6 de dano)'],
      ['Em Massa', '5', '5 PM', 'Até 5 armas', 'Explosão congelante, elétrica ou flamejante (+1d6 de dano)']
    ],
    notes: [
      'Em Massa: em caso de acerto crítico, armas de explosão causam +1d10 pontos de dano do descritor escolhido quando o multiplicador da arma é x2; +2d10 quando é x3, e +3d10 quando é x4 ou mais.',
      'Em Massa: em armas que já possuem o poder escolhido, os efeitos se acumulam (para um total de +2d6 pontos de dano) em acertos normais, e o dano em acertos críticos aumenta em +1d10.'
    ]
  },
  'pedra-encantada': {
    kind: 'escolha',
    headers: ['Versão', 'Nível', 'Custo', 'Dano', 'Ataque', 'Como bala de funda'],
    rows: [
      ['Pedra Encantada', '1', '1 PM', '1d6+1', '+1', 'Dano aumenta em uma categoria'],
      ['Maior', '4', '4 PM', '3d6+5', '+3', 'Dano aumenta em três categorias']
    ],
    notes: [
      'Maior: as pedras emitem uma luz equivalente a uma tocha. Como alternativa, você pode encantar até 20 pedras, mas o encantamento será mais fraco: utilize a versão comum de pedra encantada para estas.'
    ]
  },
  'arma-magica': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Bônus', 'Duração'],
    rows: [['Arma Mágica', '1', '+1', '@arma-magica'], ['Maior', '3 arcana, 4 divina', '+2', '1 hora'], ['Suprema', '5 arcana, 6 divina', '+3', '@arma-magica-suprema']]
  },
  'armadura-arcana': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Bônus na CA'],
    rows: [['Armadura Arcana', '1', '+4'], ['Maior', '3', '+5'], ['Suprema', '5', '+6']]
  },
  'escudo-arcano': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Bônus na CA'],
    rows: [['Escudo Arcano', '1', '+4'], ['Maior', '3', '+5'], ['Supremo', '5', '+6']],
    notes: ['A imunidade vale para mísseis mágicos conjurados com até os mesmos PM do escudo.']
  },
  'ataque-certeiro': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Ataques'],
    rows: [['Ataque Certeiro', '1', 'O próximo ataque'], ['Maior', '4', 'Três ataques (ou até um minuto se passar, o que acontecer primeiro)']]
  },
  'misseis-magicos': {
    kind: 'aprimorar',
    title: 'Dardos por PM',
    intro: 'Cada PM a mais dispara um dardo adicional. Com 3 PM os dardos passam a causar o dano de Mísseis Mágicos Maior, e com 5 PM o de Mísseis Mágicos Supremo.',
    headers: ['PM', 'Dardos', 'Dano de cada um', 'Todos no mesmo alvo'],
    rows: Array.from({ length: 9 }, (_, index) => {
      const pm = index + 1;
      const [die, bonus] = pm >= 5 ? [8, 3] : pm >= 3 ? [6, 2] : [4, 1];
      return [String(pm), String(pm + 1), `1d${die}+${bonus}`, `${pm + 1}d${die}+${(pm + 1) * bonus}`];
    })
  },
  'curar-ferimentos-leves': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'PV recuperados'],
    rows: [['Leves', '1', '1d8+1'], ['Moderados', '2', '2d8+3'], ['Graves', '3', '3d8+5'], ['Críticos', '4', '4d8+7']]
  },
  'infligir-ferimentos-leves': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Dano'],
    rows: [['Leves', '1', '1d8+1'], ['Moderados', '2', '2d8+3'], ['Graves', '3', '3d8+5'], ['Críticos', '4', '4d8+7']]
  },
  'presa-magica': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Bônus', 'Duração'],
    rows: [['Presa Mágica', '1', '+1', '@presa-magica'], ['Maior', '3', '+2', '1 hora'], ['Suprema', '5', '+3', '1 hora']]
  },
  'choque-estatico': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Dano', 'Anéis metálicos'],
    rows: [['Choque Estático', '2', '2d8', '20 TO'], ['Maior', '6', '8d8', '200 TO']]
  },
  'combustao': {
    kind: 'aprimorar',
    headers: ['Versão', 'Nível', 'Alvo'],
    rows: [['Combustão', '2', '1 criatura ou objeto'], ['Em Massa', '3', 'Até 5 criaturas ou objetos']]
  }
};
