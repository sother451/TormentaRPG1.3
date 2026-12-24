/** Bônus e Níveis: acúmulo, níveis temporários e perda de níveis. Links com `[texto](caminho)`, a partir da raiz do site. */
export const stackingBasics = [
  '**Fontes diferentes somam.** Magia soma com item, que soma com talento, e assim por diante.',
  '**Mesma fonte, mesma coisa melhorada: vale o maior.** Dois bônus de magia em Destreza não somam.',
  '**Mesma fonte, coisas diferentes: os dois valem.** Um bônus em Força e outro em ataque somam, mesmo que a Força também melhore o ataque.',
  '**Habilidades iguais não somam**, mesmo de classes diferentes, a menos que o texto diga o contrário.',
  '**Penalidades da mesma fonte também não somam.**'
];

export interface StackingSource {
  id: string;
  title: string;
  summary: string;
  rules?: string[];
  yes?: string;
  no?: string;
}

export const stackingSources: StackingSource[] = [
  {
    id: 'classe', title: 'Habilidades de classe', summary: 'Entre si, vale o maior',
    yes: '[Fúria](classes/barbaro/#hab-furia) (+4 em Força) e [Grito de Kiai](classes/samurai/#hab-grito-de-kiai) (+2 em ataque e dano). Uma melhora a Força, a outra melhora o ataque e o dano.',
    no: '[Grito de Kiai](classes/samurai/#hab-grito-de-kiai) (+2 em ataque e dano) e [Para a Lua](classes/bardo/#musicas-de-bardo-para-a-lua) (+1 em ataque e dano). Vale só o +2.'
  },
  {
    id: 'raca', title: 'Habilidades de raça', summary: 'Entre si, vale o maior',
    rules: ['Quando a raça dá uma magia ou uma habilidade de classe, como os hengeyokai, ela conta como magia ou habilidade de classe.'],
    no: 'Forma Selvagem de hengeyokai e Forma Selvagem de druida.'
  },
  {
    id: 'magia', title: 'Magias', summary: 'Entre si, vale o maior',
    yes: '[Escudo Arcano](magias/escudo-arcano/) (+4 na CA) e [Aprimorar Atributo](magias/aprimorar-atributo/) em Destreza (+2 na CA pelo +4 de Des).',
    no: '[Aprimorar Atributo](magias/aprimorar-atributo/) em Destreza (+4 de Des) e [Físico do Leão](magias/fisico-do-leao/) (+4 de For, Con e Des). O bônus em Des não soma, mas os outros bônus de Físico do Leão continuam valendo.'
  },
  {
    id: 'item', title: 'Itens mundanos e mágicos', summary: 'Entre si, vale o maior; armadura e escudo somam',
    rules: ['O bônus na CA da armadura e o do escudo somam normalmente.'],
    yes: 'Luvas da Destreza +4 (+4 de Des) e Manto Cinzento (+10 em Furtividade).',
    no: 'Cinto da Força +6 (+6 de For) e Cinto do Campeão (+4 de For, +2 em manobras). Vale o +6 de For, e o +2 em manobras continua valendo.'
  },
  {
    id: 'talento', title: 'Talentos', summary: 'Grupos diferentes somam; no mesmo grupo, vale o maior',
    rules: ['Cada grupo de talentos conta como uma fonte. Alguns talentos dizem no texto que somam com outros do mesmo grupo.'],
    yes: '[Especialização em Arma](talentos/#combate-especializacao-em-arma) (+1 em ataque e +2 em dano) e [Dom dos Justos](talentos/#poder-concedido-dom-dos-justos) (+1 em ataque e dano contra criaturas Malignas). O primeiro é de combate, o segundo é poder concedido.',
    no: '[Especialização em Arma](talentos/#combate-especializacao-em-arma) (+1 em ataque e +2 em dano) e [Exterminador de Monstros](talentos/#combate-exterminador-de-monstros) (+2 em ataque e dano contra criaturas Grandes ou maiores). Os dois são de combate.'
  },
  {
    id: 'modelo', title: 'Modelos', summary: 'Sempre somam',
    rules: [
      'Um personagem pode ter quantos modelos conseguir, mas os níveis de ajuste também somam.',
      'Um guerreiro 3 com o modelo Meio-Dragão (ND +2) é considerado um personagem de nível 5 para o cálculo de ND.'
    ]
  }
];

export const positiveLevels = 'Cada nível positivo dá +1 em ataque, dano, perícias e testes de resistência. O bônus é cumulativo: três níveis positivos dão +3.';

export const negativeLevels = [
  '**Penalidade:** –1 em ataque, dano, perícias e testes de resistência por nível negativo.',
  '**Morte:** o personagem morre quando tem tantos níveis negativos quanto o próprio nível.',
  '**Duração:** cada dia de descanso remove 1 nível negativo, a menos que o efeito defina outra duração ou diga que a perda é permanente.'
];

export const lostLevels = [
  'Só acontece quando o efeito diz que a perda é permanente. O personagem volta para o nível anterior.',
  'Alguns efeitos, como [Drenar Energia](magias/drenar-temporario/#drenar-energia), pedem um teste de Fortitude para cada nível negativo quando a duração acaba. O sucesso elimina o nível negativo, e a falha vira perda permanente.',
  'Quando o efeito diz que nada restaura a perda, como em [Reviver os Mortos](magias/reviver-os-mortos/), [Reencarnação](magias/reencarnacao/) e [Ressurreição](magias/ressurreicao/), o nível não volta nem com treinamento.'
];

export const recovery = {
  headers: ['Como', 'Níveis negativos', 'Nível perdido'],
  rows: [
    ['Descanso', '1 por dia', 'Não recupera'],
    ['[Restauração](magias/restauracao-menor/#restauracao) (4 PM e 100 TO)', 'Remove todos', 'Recupera 1, perdido há até uma semana'],
    ['[Restauração Maior](magias/restauracao-menor/#restauracao-maior) (7 PM e 2.500 TO)', 'Remove todos', 'Recupera 1, perdido há até um ano'],
    ['[Cirurgia](classes/medico-de-salistick/#hab-cirurgia) do Médico de Salistick (Cura CD 30)', 'Remove todos', 'Não recupera'],
    ['Arma com [Divino](equipamentos/itens-magicos/encantamentos/#divino) de 5 slots', 'O texto não cita', 'Restaura 1 nível'],
    ['Treinamento', 'Não se aplica', '1 semana × o nível perdido. Um guerreiro 10 que caiu para o 9º treina 10 semanas']
  ]
};
