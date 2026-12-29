/**
 * Ajustes do cardápio às regras do 1.3. A chave é o nome do item na fonte.
 * Encantamentos antigos viram o equivalente do 1.3; os que não têm equivalente saem do texto.
 * O build falha se um trecho de `replace` não for encontrado.
 */
export interface CatalogPatch {
  name?: string;
  replace?: Array<[from: string, to: string]>;
  price?: string;
  priceValue?: number | null;
}

export const catalogPatches: Record<string, CatalogPatch> = {
  // Nomes e preços
  'Cajado da Fogo': { name: 'Cajado do Fogo' },
  'Cajado da Frio': { name: 'Cajado do Frio' },
  'Cajado da Enxame': { name: 'Cajado do Enxame' },
  'Cajado da Florestas': { name: 'Cajado das Florestas' },
  'Cajado da Enfeitiçar': { name: 'Cajado de Enfeitiçar' },
  'Manual do de atributos': { name: 'Manual de Atributos' },
  'Itens de Atributo(força,destreza,constituição,inteligência,sabedoria,carisma) +2/+4/+6': { name: 'Itens de Atributo +2/+4/+6', replace: [['no atributo do usuário', 'em um atributo do usuário (Força, Destreza, Constituição, Inteligência, Sabedoria ou Carisma)']] },
  'Nota Promissória do Poder': { replace: [['mais 1 TO para cada 1 XP', 'mais 5 TO para cada 1 XP']], price: 'Variável', priceValue: null },
  'Cápsula da Sinergia': { price: '200 TO por PM, até 2.000 TO', priceValue: 200 },
  'Pedra Infectada': { price: '5.000 TO ou mais, só em mercados ilegais', priceValue: 5000 },
  'Cruz dos Caçadores': { price: '20.000 TO ou mais, só em mercados ilegais', priceValue: 20000 },
  'Amuleto dos punhos poderosos': { price: '6.000, 24.000, 54.000, 96.000, 150.000 TO', replace: [['150,000', '150.000']] },
  'Arma do Plebeu': { price: '2.000 TO (encantamento +1)' },
  'Lâmina Élfica': { price: '1.315 TO' },
  'Flecha do sono': { replace: [['aBo ser', 'a ser']] },
  'Máscara de Prata': { replace: [['cando imune', 'ficando imune']] },

  // Magia Silenciosa saiu do sistema; entra Magia Camuflada
  'Bastão do Favor de Wynna': { replace: [['Magia Silenciosa.', 'Magia Camuflada (o usuário escolhe um dos efeitos do talento).']] },
  'Bastões metamágicos': {
    price: '3.000 a 170.000 TO, conforme o talento', priceValue: 3000,
    replace: [
      ['nível. Preço:', 'nível. Com Magia Camuflada, o usuário escolhe um dos efeitos do talento a cada uso. Preço:'],
      ['3.000(Aumentar, Estender, Silencioso)', '3.000 (Aumentar, Estender, Camuflada)'],
      ['Silencioso apr.', 'Camuflada apr.'],
      ['Silencioso maior', 'Camuflada maior']
    ]
  },

  // Níveis negativos pela regra atual
  'Sorvedouro de vidas': { replace: [['Um dia após sofrer os níveis negativos, a criatura deve ser bem-sucedida em um teste de Fortitude (CD 16) para cada nível negativo, ou perderá um nível permanentemente.', 'Cada nível negativo impõe –1 em ataque, dano, perícias e testes de resistência.']] },

  // Materiais do 1.3
  'Espada de Cavaleiro': { replace: [['dano de 2d8', 'dano de 1d10 + 1d4'], ['1.835 TO', '2.335 TO']] },
  'Machado Glorioso (Tauron)': { replace: [['o machado causa 2d8 pontos de dano em vez de 1d12', 'o machado causa 1d12 + 1d4 pontos de dano']] },
  'Espada de Aço-Rubi': { replace: [['e a capacidade de ultrapassar qualquer tipo de redução de dano', 'e conta como uma arma mágica maior para fins de ultrapassar redução de dano']] },
  'Nevasca': { replace: [['redução de dano 10/adamante', 'redução de dano 10/Mágica']] },
  'Arco de Tollon': { replace: [['contando como uma arma mágica para fins', 'contando como uma arma mágica menor para fins']] },

  // Encantamentos do 1.3
  'Flecha assassina': { replace: [['uma arma anti criatura', 'no encantamento Anti-Criatura']] },
  'Cospe-Chamas': { replace: [['arco longo flamejante +1', 'arco longo +1 com Elemental II (fogo)']] },
  'Língua flamejante': { replace: [['uma espada longa da explosão flamejante +1', 'uma espada longa +1 com Elemental II (fogo)']] },
  'Estigma do gelo': { replace: [['espada grande congelante +3', 'espada grande +3 com Elemental II (frio)']] },
  'Espada Sagrada': { replace: [['espada longa sagrada +1', 'espada longa +1 com Divino II'], ['Também causa 2d6 pontos de dano extra contra criaturas Malignas e conta como uma arma Bondosa para fins de ultrapassar redução de dano.', 'Também causa 3d6 pontos de dano Sagrado nas mãos de um portador bondoso.']] },
  'Vingadora sagrada': { replace: [['espada longa sagrada +5', 'espada longa +5 com Divino II']] },
  'Martelo de arremesso anão': { replace: [['ela adquire o poder retorno', 'ele adquire Disparo II']] },
  'Espada Vorpal': { replace: [['espada longa vorpal +5', 'espada longa +5 com Afiado V']] },
  'O Escudo do Amor de Vallen': { replace: [['escudo pesado apanhador de flechas da fortificação leve +3', 'escudo pesado +3 com Apanhador de Flechas e Fortificação'], ['escudo pesado da fortificação moderada +5', 'escudo pesado +5 com Fortificação'], ['O efeito apanhador de flechas', 'O efeito de Apanhador de Flechas']] },
  'Armadura de Crânio Negro': { replace: [['armadura completa da fortificação moderada +5', 'armadura completa +5 com Fortificação']] },
  'Espada-Deus': { replace: [['como se possuísse o poder toque espectral', 'como no encantamento Disparo III']] },
  'O Desbravador': { replace: [
    ['mangual do toque espectral +6', 'mangual +6 com Disparo III'],
    ['espada longa flamejante +6, machado de batalha afiado +6, martelo de guerra congelante +6 ou lança defensora +6', 'espada longa +6 com Elemental II (fogo), machado de batalha +6 com Afiado II, martelo de guerra +6 com Elemental II (frio) ou lança +6 com Defensora I'],
    ['é considerado uma arma anticriaturas contra', 'tem Anti-Criatura II contra']
  ] },
  'Kailash': { replace: [
    ['os poderes explosão flamejante e retorno', 'os encantamentos Elemental II (fogo) e Disparo II'],
    ['uma maça antimortos-vivos +3', 'uma maça +3 com Anti-Criatura II (morto-vivo)'],
    ['uma picareta anti-humanoides +3', 'uma picareta +3 com Anti-Criatura II (humanoide)'],
    ['uma lança antimonstros +3', 'uma lança +3 com Anti-Criatura II (monstro)']
  ] },
  'Slash Calliber': { replace: [['espada longa anárquica da velocidade +3', 'espada longa +3 com Dançarina V']] },
  'Ledd - A Lança Rubra': { replace: [['lança de aço-rubi anti-monstros do retorno +3.', 'lança de aço-rubi +3 com Anti-Criatura II (monstro) e Disparo II. ']] },
  'Ruína da Civilização': { replace: [['À Ruína', 'A Ruína'], ['foice Enorme afiada anárquica de trespassar poderoso +4, com o poder anti criatura contra seres racionais (ou seja, seu bônus mágico aumenta em +2, e ela causa +2d6 de dano, contra criaturas com Int 3 ou maior)', 'foice Enorme +4 com Afiado II e Anti-Criatura II contra seres racionais (ou seja, +2 em jogadas de ataque e +2d6 de dano contra criaturas com Int 3 ou maior)']] },
  'Cimitarra Solar (Azgher)': { replace: [['ganha o poder explosão flamejante (+1d6 de dano de fogo por acerto, +1d10 de dano de fogo adicional com um acerto crítico)', 'ganha Elemental II (+1d6 de dano de fogo por acerto)'], ['cimitarra da explosão flamejante +3 (ou +4 após uma doação de 1.000 TO)', 'cimitarra +3 (ou +4 após uma doação de 1.000 TO) com Elemental II (fogo)']] },
  'Espada da Justiça (Khalmyr)': { replace: [['torna se axiomática (+2d6 pontos de dano contra criaturas Caóticas) e sagrada (+2d6 pontos de dano contra criaturas Malignas)', 'ganha Divino II (3d6 pontos de dano Sagrado)'], ['espada longa axiomática sagrada +3', 'espada longa +3 com Divino II']] },
  'Alguma Coisa de Nimb…': { replace: [['uma arma anárquica +2 (+2d6 pontos de dano contra criaturas Leais)', 'uma arma +2'], ['uma arma anárquica +5', 'uma arma +5']] },
  'Tridente Aquoso (Oceano)': { replace: [['o encantamento explosão congelante (+1d6 de pontos de dano de frio por acerto, +1d10 pontos de dano de frio adicional com um acerto crítico)', 'o encantamento Elemental II (+1d6 pontos de dano de frio por acerto)'], ['tridente da explosão congelante +4', 'tridente +4 com Elemental II (frio)']] },
  'Foice das Almas (Ragnar)': { replace: [['foice do toque espectral +2', 'foice +2 com Disparo III'], ['foice do toque espectral +3', 'foice +3 com Disparo III']] },
  'Bordão Sabichão (Tanna-Toh)': { replace: [['bordão misericordioso +2 (causa +1d6 pontos de dano, e todo dano causado é não letal)', 'bordão +2 com Divino I (todo dano causado é não letal)'], ['aumente torna-se um bordão misericordioso +4', 'torna-se um bordão +4 com Divino I']] },
  'Shuriken Noturno (Tenebra)': { replace: [['shuriken +2 do arremesso e retorno', 'shuriken +2 com Disparo II'], ['shuriken +5 do arremesso e retorno com alcance de 9m', 'shuriken +5 com Disparo II e alcance de 9m']] },
  'Espada Imaculada (Thyatis)': { replace: [
    [' e uma vez por dia, como uma ação livre, o usuário pode transformá-la em uma espada de energia brilhante +2 por um minuto — a lâmina torna-se luz. Armas de energia brilhante fazem ataques de toque (em vez de ataques normais) e emanam luz como uma tocha.', '.'],
    [' e uma vez por dia o usuário pode transformá-la em uma espada longa de energia brilhante trovejante por um minuto', '']
  ] },
  'Mangual Aventureiro (Valkaria)': { replace: [['mangual +2 dançarino —', 'mangual +2 com Dançarina III —'], ['mangual +3 dançarino, e luta', 'mangual +3 com Dançarina III, e luta']] }
};
