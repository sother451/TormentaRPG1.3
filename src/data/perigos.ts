/**
 * Perigos do ambiente. O documento 1.3 não trata deles; os números vêm do Manual Revisado
 * (capítulo "O Mestre", Desafios), resumidos. O nível de desafio ficou de fora a pedido da mesa.
 */
export interface Hazard { name: string; hint: string; lines: string[] }

export const hazards: Hazard[] = [
  { name: 'Queda', hint: '1d6 a cada 1,5m', lines: [
    'O máximo é 40d6, para 60m ou mais.',
    'Cair na água reduz a queda em 6m (–4d6).',
    'Um objeto pesado que caia sobre alguém causa 1d6 a cada 1,5m. Um muito pesado, como uma carroça, causa 2d6.',
    'Amortecer Queda (Acrobacia, CD 15) e Saltar (Atletismo, CD 15) reduzem o dano.'
  ] },
  { name: 'Fogo', hint: 'Reflexos CD 15 ou 1d6 por rodada', lines: [
    'Quem fica exposto às chamas faz o teste. Se falhar, pega fogo.',
    'Apagar exige uma ação completa e Reflexos CD 15, ou um mergulho na água.',
    'Magias instantâneas, como Bola de Fogo, não duram o bastante para incendiar alguém.'
  ] },
  { name: 'Fumaça', hint: 'Fortitude CD 10, +1 por teste', lines: [
    'O teste é feito a cada rodada. Quem falha perde a rodada tossindo.',
    'Duas falhas seguidas causam 1d6 de dano.',
    'Quem está dentro da fumaça recebe camuflagem.'
  ] },
  { name: 'Sufocamento', hint: 'Fôlego por rodadas iguais à Constituição', lines: [
    'Depois disso, Fortitude a cada rodada (CD 10, +1 por teste anterior) ou fica inconsciente.',
    'Inconsciente por falta de ar, perde 1 ponto de Constituição por rodada até respirar ou morrer.'
  ] },
  { name: 'Calor e frio', hint: 'Fortitude CD 15, +1 por teste', lines: [
    'Acima de 50 ºC ou abaixo de –10 ºC: um teste por hora.',
    'Acima de 60 ºC ou abaixo de –20 ºC: um teste por minuto.',
    'Cada falha causa 1d6 de dano.'
  ] },
  { name: 'Fome e sede', hint: 'Fortitude CD 10, +1 por teste', lines: [
    'O primeiro dia não exige teste.',
    'Depois, um teste por hora sem água ou por dia sem comida.',
    'Cada falha causa 1 ponto de dano de Constituição.'
  ] },
  { name: 'Ácido', hint: '1d6 por rodada', lines: ['Imersão total causa 10d6 por rodada.'] },
  { name: 'Lava', hint: '2d6 de fogo por rodada', lines: [
    'Imersão total causa 20d6 por rodada.',
    'O dano continua por mais uma rodada depois de sair.'
  ] }
];

export const trapHeaders = ['Armadilha', 'Resistência', 'Efeito', 'Percepção', 'Ladinagem'];
/** Em ordem crescente de perigo. */
export const traps: string[][] = [
  ['Agulha envenenada', 'Reflexos CD 20 evita', '1 de dano e veneno de cascavel', '25', '20'],
  ['Arame farpado', 'Fortitude CD 20 reduz à metade', '1d6+2', '20', '20'],
  ['Fosso', 'Reflexos CD 15 evita', 'Queda de 3m, 2d6', '22', '20'],
  ['Rede', 'Reflexos CD 15 evita', 'Preso; escapa com ação completa e Acrobacia CD 20', '20', '20'],
  ['Virote', 'Reflexos CD 20 evita', '1d10+2', '22', '20'],
  ['Bloco de pedra', 'Reflexos CD 15 evita', '4d6', '20', '20'],
  ['Fosso camuflado', 'Reflexos CD 20 evita', 'Queda de 3m, 2d6', '25', '20'],
  ['Fosso profundo', 'Reflexos CD 20 evita', 'Queda de 6m, 4d6', '25', '20'],
  ['Lâmina na parede', 'Reflexos CD 20 evita', '2d6+5', '22', '20'],
  ['Armadilha de fogo', 'Reflexos CD 16 reduz à metade', '4d6+3 de fogo', '29', '29'],
  ['Pêndulo de teto', 'Reflexos CD 25 evita', '1d12+10', '22', '20'],
  ['Fosso com estacas', 'Reflexos CD 20 evita', 'Queda de 9m, 6d6, mais 2d4+5 das estacas', '25', '20'],
  ['Gás venenoso', 'Fortitude CD 17 reduz à metade', '1d12 por rodada, durante 4 rodadas', '25', '25'],
  ['Estátua executora', 'Dois Reflexos CD 25 evitam', '1d12+10 por teste falho', '22', '20'],
  ['Parede instável', 'Reflexos CD 25 reduz à metade', '8d6 em uma área de 3m de lado', '20', '20'],
  ['Sala inundada', '—', '5 rodadas para sair; depois, prender a respiração', '25', '25'],
  ['Bruma da insanidade', 'Fortitude CD 20 evita', 'Magia Confusão em uma área de 6m de lado', '25', '25'],
  ['Desabamento do teto', 'Reflexos CD 30 reduz à metade', '15d6 em uma área de 6m de lado', '20', '20'],
  ['Abismo da morte', 'Reflexos CD 30 evita', 'Área de 6m de lado: queda de 30m, 20d6, mais 2d8+10 das estacas', '25', '25'],
  ['Sala esmagadora', '—', '2 rodadas para sair; depois, 10d6 por rodada', '25', '25']
];

export const poisonNotes = [
  'Quem é exposto faz Fortitude contra a CD. O efeito entre parênteses vale mesmo com sucesso no teste.',
  'Aplicar veneno na arma é uma ação padrão, com 10% de chance de se envenenar. O talento Usar Venenos elimina esse risco. Só a primeira criatura atingida é afetada.',
  'Contato: por toque ou arma, mesmo sem causar dano. Ferimento: exige pelo menos 1 de dano. Inalação: frasco arremessado até 3m, que enche um cubo de 3m. Ingestão: em comida ou bebida.',
  'Remover Veneno cura os efeitos e encerra os testes.'
];
export const poisonHeaders = ['Veneno', 'Tipo', 'CD', 'Efeito', 'Preço'];
export const poisons: string[][] = [
  ['Arsênico', 'Ingestão', '15', '1d6 Con', '50 TO'],
  ['Bile de dragão', 'Contato', '27', '3d6 For', '2.400 TO'],
  ['Erva azul', 'Ferimento', '15', '1d6 Con', '100 TO'],
  ['Essência de sombra', 'Ferimento', '17', '2d6 For (1d6 For)', '375 TO'],
  ['Extrato de lótus negra', 'Contato', '23', '3d6 Con (1d6 Con) por minuto, durante 2 minutos', '4.500 TO'],
  ['Gás da sonolência', 'Inalação', '15', 'Inconsciência por 1d4 horas', '1.000 TO'],
  ['Névoa da insanidade', 'Inalação', '17', '2d6 Sab (1d6 Sab)', '750 TO'],
  ['Óleo ocre', 'Ingestão', '19', 'Após 1 hora, 2d6 Con (1d6 Con) por hora, durante 2 horas', '1.350 TO'],
  ['Pó de lich', 'Ingestão', '19', '2d6 For (1d6 For)', '850 TO'],
  ['Pomada bege', 'Contato', '18', '2d6 Des (1d6 Des)', '625 TO'],
  ['Raiz paralisante', 'Ferimento', '18', 'Paralisia por 1 hora', '1.000 TO'],
  ['Sonífero', 'Ingestão', '17', 'Inconsciência por 1d4 horas', '625 TO'],
  ['Veneno de cascavel', 'Ferimento', '15', '1d12 PV', '50 TO']
];

export const diseaseNotes = [
  'Quem é exposto faz Fortitude contra a CD para não pegar a doença. O doente repete o teste todo dia; se falhar, sofre o efeito de novo.',
  'Dois sucessos seguidos curam.'
];
export const diseaseHeaders = ['Doença', 'Tipo', 'CD', 'Efeito', 'Observação'];
export const diseases: string[][] = [
  ['Calafrios diabólicos', 'Ferimento', '16', '1d4 For', 'Exige três sucessos seguidos.'],
  ['Enjoo cegante', 'Ingestão', '18', '1d4 For', 'Ao perder 2 ou mais de Força, novo teste ou cegueira permanente.'],
  ['Febre demoníaca', 'Ferimento', '20', '1d6 Con', 'Ao sofrer dano, novo teste ou perde 1 Con permanente.'],
  ['Febre do esgoto', 'Ferimento', '14', '1d3 Des e 1d3 Con', 'Ratos gigantes, otyughs e lugares imundos.'],
  ['Febre do riso', 'Inalação', '18', '1d6 Sab', 'Agitação e, em casos graves, loucura.'],
  ['Febre escarlate', 'Ferimento', '17', '1d6 For', 'Enfraquece os músculos.'],
  ['Febre mental', 'Inalação', '14', '1d4 Int', 'Enxaqueca e torpor.'],
  ['Maldição pegajosa', 'Contato', '16', '1d4 Con', 'Exige três sucessos seguidos.'],
  ['Podridão da múmia', 'Contato', '20', '1d6 Con', 'Só magia cura.'],
  ['Tremores', 'Contato', '15', '1d8 Des', 'Convulsões.']
];
