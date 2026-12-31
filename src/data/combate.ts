/** Uma regra de combate. `id` é o endereço dela na página; `meta` é o resumo que aparece com a regra fechada. */
export interface CombatRule {
  id: string;
  title: string;
  meta?: string;
  paragraphs: string[];
}

export interface CombatTable {
  headers: string[];
  rows: string[][];
}

type RuleKey = 'roundIntro' | 'actionTypes' | 'initiative' | 'attack' | 'damage' | 'critical' | 'abilityDamage' | 'armorClass' | 'hitPoints' | 'fastHealing' | 'saves' | 'reductionResistance' | 'vulnerability' | 'sacrifice' | 'specialConditions' | 'standardActions' | 'maneuvers' | 'moveActions' | 'fullActions' | 'freeActions' | 'reactions' | 'opportunity' | 'wounds' | 'healing' | 'nonlethal' | 'movement';

export const combat: Record<RuleKey, CombatRule[]> & {
  overviewIntro: string;
  overviewSteps: string[];
  maneuversIntro: CombatRule;
  mercyBlow: CombatRule;
  attackerTable: CombatTable;
  targetTable: CombatTable;
  sizes: CombatTable & { intro: string[]; footer: string[] };
  mounted: string[];
  /** Regra da Dragão Brasil 126. Várias classes a citam (Alta Ordem, Hierarquia do Clã). */
  allies: { intro: string[]; table: CombatTable; notes: string[]; limitIntro: string[]; limitTable: CombatTable; limitNote: string; source: { label: string; href: string } };
} = {
  "overviewIntro": "Um combate obedece os seguintes passos:",
  "overviewSteps": [
    "Cada personagem faz um teste de Iniciativa.",
    "O mestre determina quais personagens estão cientes de seus inimigos. Aqueles que não percebem a presença de inimigos começam o combate surpreendidos. Um personagem surpreendido não age na primeira rodada, e está desprevenido.",
    "Todos os personagens têm seu turno na ordem da Iniciativa (com exceção daqueles que estiverem surpreendidos, que não agem na primeira rodada).",
    "Quando todos os personagens tiverem seu turno, a rodada termina. Uma outra rodada se inicia, com todos os personagens agindo novamente, na mesma ordem. Mesmo aqueles que estavam surpresos agora podem agir."
  ],
  "roundIntro": [
    {
      "id": "rodada",
      "title": "A rodada de combate",
      "paragraphs": [
        "Uma rodada representa cerca de seis segundos no mundo do jogo. Em sua Iniciativa, cada jogador tem a chance de executar uma ou mais ações.",
        "Assim, a rodada começa quando o primeiro jogador (aquele que teve Iniciativa mais alta) vai agir, e termina após o último (aquele com Iniciativa mais baixa) fazê-lo. Mas a rodada também é o tempo entre uma Iniciativa e a mesma Iniciativa na rodada seguinte. Efeitos que duram certo número de rodadas terminam imediatamente antes do mesmo resultado de Iniciativa quando se iniciaram, após o número apropriado de rodadas."
      ]
    }
  ],
  "actionTypes": [
    {
      "id": "trocar-e-juntar-acoes",
      "title": "Trocar e juntar ações",
      "paragraphs": [
        "A cada rodada, no seu turno, você pode fazer uma ação padrão e uma ação de movimento (ou o contrário).",
        "Você pode trocar sua ação padrão por uma ação de movimento, para fazer duas ações de movimento. Mas não pode fazer o inverso (trocar sua ação de movimento para uma ação padrão).",
        "Você também pode abrir mão das duas ações (padrão e de movimento) para fazer uma ação completa.",
        "Portanto, em um turno você pode executar:",
        "* Uma ação padrão e uma ação de movimento (ou vice-versa).",
        "* Duas ações de movimento.",
        "* Uma ação completa.",
        "Você também pode executar qualquer quantidade de ações livres. E uma reação por Rodada."
      ]
    },
    {
      "id": "acao-padrao",
      "title": "Ação padrão",
      "paragraphs": [
        "Basicamente, uma ação padrão permite que você execute uma tarefa. Fazer um ataque ou conjurar uma magia são as ações padrão mais comuns."
      ]
    },
    {
      "id": "acao-de-movimento",
      "title": "Ação de movimento",
      "paragraphs": [
        "Esta ação representa algum tipo de movimento físico. Seu uso mais comum é percorrer uma distância igual a seu deslocamento. Levantar-se, sacar uma arma, abrir uma porta, beber uma poção e montar num cavalo também são ações de movimento."
      ]
    },
    {
      "id": "acao-livre",
      "title": "Ação livre",
      "paragraphs": [
        "Esta ação não exige quase nenhum tempo e esforço. Lançar um objeto no chão, ou gritar uma ordem simples, são exemplos de ações livres, mas o mestre sempre pode decidir que uma ação é complicada demais para ser livre. Por exemplo, dizer uma frase curta é uma ação livre, mas recitar todo o mito da criação leva várias rodadas!"
      ]
    },
    {
      "id": "reacao",
      "title": "Reação",
      "paragraphs": [
        "Reação é um reflexo ou resposta automática, que pode ocorrer mesmo quando não é seu turno."
      ]
    },
    {
      "id": "acao-completa",
      "title": "Ação completa",
      "paragraphs": [
        "Este tipo de ação exige todo o seu tempo e esforço durante uma rodada. Para uma ação completa, você deve abrir mão de sua ação padrão e sua ação de movimento mas, normalmente, você ainda pode realizar ações livres e reações."
      ]
    }
  ],
  "initiative": [
    {
      "id": "ordem-de-acao",
      "title": "Ordem de ação",
      "paragraphs": [
        "Em cada rodada, todo personagem tem sua vez, sua chance de agir. Este é seu turno. A Iniciativa determina quais personagens recebem seus turnos primeiro."
      ]
    },
    {
      "id": "teste-de-iniciativa",
      "title": "Teste de Iniciativa",
      "paragraphs": [
        "No início de um combate, cada jogador faz um teste de Iniciativa para seu personagem. O mestre faz testes de Iniciativa para os inimigos. Aqueles com os resultados mais altos agem primeiro. Não é preciso fazer novos testes de Iniciativa; a ordem se mantém igual durante todo o combate."
      ]
    },
    {
      "id": "empate-na-iniciativa",
      "title": "Empate na Iniciativa",
      "paragraphs": [
        "Quando dois participantes têm os resultados iguais em seus testes de Iniciativa, aquele com o maior bônus de Iniciativa age primeiro. Em caso de empate, aquele com maior modificador de Destreza age primeiro. Se mesmo assim o empate persistir, eles fazem um novo teste de Iniciativa apenas entre si, para decidir quem age primeiro."
      ]
    },
    {
      "id": "entrando-na-batalha",
      "title": "Entrando na batalha",
      "paragraphs": [
        "Se um personagem entra na batalha depois que ela começou, faz um teste de Iniciativa e age quando seu turno chegar, na rodada seguinte."
      ]
    },
    {
      "id": "surpresa",
      "title": "Surpresa",
      "paragraphs": [
        "Quando o combate começa, se você não percebeu seus inimigos, está surpreendido. Se você está ciente de seus inimigos, mas eles não estão cientes de você, eles é que estão surpreendidos. Caso os dois lados tenham se percebido, ninguém está surpreendido. E se nenhum lado percebe o outro... Bem, nenhum combate acontece!"
      ]
    },
    {
      "id": "percebendo-os-inimigos",
      "title": "Percebendo os inimigos",
      "paragraphs": [
        "O mestre determina quem está ciente de seus inimigos no começo do combate. Em geral ele diz aos jogadores para fazer testes de Percepção contra uma Classe de Dificuldade, ou resistidos contra os testes de Furtividade dos inimigos (caso estes estejam sendo cautelosos)."
      ]
    }
  ],
  "attack": [
    {
      "id": "jogada-de-ataque",
      "title": "Jogada de ataque",
      "paragraphs": [
        "Quando você ataca, faz uma jogada de ataque, isto é, rola um d20 e soma seu bônus de ataque. Se o resultado é igual ou maior que a classe de armadura do alvo, você acerta e causa dano.",
        "* Jogada de ataque corpo-a-corpo ou arremesso: 1d20 + nível do personagem + modificador de Força.",
        "* Jogada de ataque à distância: 1d20 + nível do personagem + modificador de Destreza.",
        "* Jogadas de ataque de toque: 1d20 + nível do personagem + modificador de Conjuração.",
        "Por exemplo, um ladino de 5º nível (+5) com Força 12 (+1) e Destreza 16 (+3) tem bônus de ataque corpo-a-corpo +6 e a distância +8. Ele rolará 1d20 e somará 6 ao resultado para atacar corpo-a-corpo, ou 8 para atacar à distância."
      ]
    },
    {
      "id": "bba",
      "title": "Bônus Base de Ataque (BBA)",
      "meta": "Define os ataques adicionais",
      "paragraphs": [
        "O BBA serve para calcular quantos ataques adicionais você pode fazer: um a cada 6 de BBA. Ele muda conforme a classe, e a tabela de cada classe mostra o valor por nível.",
        "O BBA não entra na jogada de ataque, que usa o nível do personagem, nem no dano, seja de arma, de magia ou de outro efeito.",
        "Para cumprir pré-requisitos de talentos e outras opções, considere o BBA completo (igual ao nível), qualquer que seja a classe."
      ]
    },
    {
      "id": "outros-modificadores-do-ataque",
      "title": "Outros modificadores do ataque",
      "paragraphs": [
        "Pode haver ainda outros modificadores, oferecidos por bônus raciais (como o bônus dos halflings para atacar à distância), talentos (como Especialização em Arma), magias, armas mágicas e etc."
      ]
    },
    {
      "id": "ataques-que-nao-podem-ser-aparados",
      "title": "Ataques que não podem ser aparados",
      "paragraphs": [
        "Ataques de toque e toque a distância não podem ser impedidos por habilidades como aparar, ripostar e desviar objetos."
      ]
    },
    {
      "id": "atacar-usando-destreza",
      "title": "Atacar usando Destreza",
      "meta": "Armas com acuidade",
      "paragraphs": [
        "Armas com a propriedade Acuidade podem usar Destreza no lugar de Força nas jogadas de ataque corpo-a-corpo ou de arremesso. O dano continua usando Força.",
        "Com o talento Ataque Sagaz, o dano dessas armas troca Força por Destreza, Inteligência, Carisma ou Sabedoria, à sua escolha."
      ]
    },
    {
      "id": "dados-escolhidos",
      "title": "Dados escolhidos",
      "paragraphs": [
        "Dados escolhidos não geram efeitos dependente de rolagem, como, por exemplo, acertos críticos."
      ]
    }
  ],
  "damage": [
    {
      "id": "dano",
      "title": "Dano",
      "paragraphs": [
        "Quando você acerta um ataque, causa dano. Esse dano reduz os pontos de vida do inimigo (veja adiante em \"Pontos de Vida\").",
        "Você rola outros dados para descobrir quanto dano causou. O tipo de dano depende da arma ou ataque utilizado por exemplo, 1d4 para uma adaga ou 2d6 para uma espada grande. O dano de cada arma é descrito na página Equipamento.",
        "* Dano com arma de corpo-a-corpo ou de arremesso: Dano da arma + metade do nível do atacante + modificador de Força do atacante.",
        "* Dano com arma de disparo: dano da arma + metade do nível do atacante + modificador de Destreza do atacante.",
        "* Dano de magia: dados da magia + metade do nível do conjurador. O modificador de conjuração só entra se um talento ou habilidade permitir.",
        "O BBA não entra em nenhuma jogada de dano.",
        "Então um personagem de 5º nível, com Força 16 e usando uma espada longa causa 1d8+5 pontos de dano (1d8 da espada longa, +2 por metade do nível, +3 pelo modificador de Força).",
        "Aqui também pode haver outros modificadores, oferecidos por talentos (como Especialização em Arma), magias, armas mágicas e outras condições."
      ]
    },
    {
      "id": "dano-minimo",
      "title": "Dano mínimo",
      "paragraphs": [
        "Um acerto bem-sucedido sempre causa pelo menos 1 ponto de dano, mesmo que quaisquer penalidades reduzam o dano a menos que 1."
      ]
    },
    {
      "id": "dano-de-arremesso-com-outra-habilidade",
      "title": "Dano de arremesso com outra habilidade",
      "paragraphs": [
        "O talento Ataque Sagaz também vale para o dano de arremesso com armas com acuidade: o modificador escolhido substitui o de Força."
      ]
    },
    {
      "id": "dano-em-estruturas",
      "title": "Dano em estruturas",
      "paragraphs": [
        "Apenas criaturas do mesmo tamanho ou maior que a estrutura conseguem causar dano a mesma. Não se aplica a armas de cerco."
      ]
    }
  ],
  "critical": [
    {
      "id": "acerto-critico",
      "title": "Acerto crítico",
      "paragraphs": [
        "Consulte a página de Equipamentos. Você verá, na tabela de armas, uma coluna onde diz \"Crítico\". Cada arma tem uma margem de ameaça (que pode ser 20, 19-20, ou 18-20) e um multiplicador (que pode ser x2, x3 ou x4).",
        "Ao fazer sua jogada de ataque, quando você rola um valor dentro da margem de ameaça da arma e o ataque acerta, é um acerto crítico. Um acerto crítico multiplica o dano do golpe por 2, 3 ou 4, conforme o multiplicador da arma.",
        "Então se você ataca com uma espada longa (1d8, margem 19-20, multiplicador x2), rola 19 ou 20 do dado da jogada de ataque e acerta, causa dano crítico.",
        "Role o dano normalmente, uma única vez, some todos os bônus e multiplique o total. Entram na multiplicação o dado da arma, a metade do nível, o modificador de habilidade e os bônus fixos de talentos, habilidades de classe e do bônus mágico da arma. Por exemplo, um personagem de 10º nível com Força +4, Especialização em Arma (+2 de dano) e uma espada longa +1 que tira 6 no dado causa (6 + 5 + 4 + 2 + 1) x 2 = 36 pontos de dano. Dados de dano extra, como os do ataque furtivo, de encantamentos elementais e de materiais especiais, não são multiplicados: some-os depois."
      ]
    },
    {
      "id": "quem-sofre-acertos-criticos",
      "title": "Quem sofre acertos críticos",
      "paragraphs": [
        "Mesmo criaturas sem pontos vitais, como mortos-vivos e construtos, sofrem acertos críticos. No entanto, certos tipos de criaturas disformes (aberrações, gosmas, enxames) são imunes a acertos críticos.",
        "Seres resistentes ou imunes a acertos críticos, sofrem metade do dano de Ataques Furtivos."
      ]
    }
  ],
  "abilityDamage": [
    {
      "id": "dano-de-habilidade",
      "title": "Dano de habilidade",
      "paragraphs": [
        "Pontos de habilidades perdidos voltam à taxa de 1 por dia. Um personagem com Força ou Destreza 0 cai paralisado. Um personagem com Inteligência, Sabedoria ou Carisma 0 cai inconsciente. Um personagem com Constituição 0 morre.",
        "Uma criatura só pode receber Dano de Habilidade em cada atributo uma vez por rodada."
      ]
    }
  ],
  "armorClass": [
    {
      "id": "classe-de-armadura",
      "title": "Classe de Armadura (CA)",
      "paragraphs": [
        "A classe de armadura representa a dificuldade de acertar o alvo. Esse é o número-alvo que o atacante precisa obter em sua jogada de ataque para ser bem-sucedido.",
        "* Classe de armadura: 10 + metade do nível do personagem + modificador de Destreza + bônus de armadura e escudo.",
        "Por exemplo, um personagem de 5º nível com Destreza 12 tem CA 13 (10 +2 por metade do nível +1 por modificador de Destreza). Se estiver vestindo uma cota de malha (bônus de armadura +5) e usando um escudo pesado (bônus de escudo +2), sua CA aumenta para 20."
      ]
    }
  ],
  "hitPoints": [
    {
      "id": "pontos-de-vida",
      "title": "Pontos de Vida (PV)",
      "paragraphs": [
        "Pontos de vida indicam a quantidade de dano que alguém pode sofrer antes de cair inconsciente. Enquanto tiver pelo menos 1 PV, você pode agir e lutar normalmente. Se ficar com 0 ou menos pontos de vida, você fica inconsciente."
      ]
    },
    {
      "id": "pv-temporarios",
      "title": "PV temporários",
      "paragraphs": [
        "PV temporários são os primeiros a serem perdidos quando você sofre dano, e desaparecem quando o efeito que os concedeu termina.",
        "PV temporários se acumulam, mas o total nunca passa da metade dos seus PV máximos.",
        "Por exemplo, um personagem com 40 PV máximos pode ter até 20 PV temporários. Se já tem 15 e recebe mais 10, fica com 20. Se então sofrer 25 pontos de dano, perde os 20 temporários e 5 dos seus PV.",
        "A perda de eficiência das magias de cura sucessivas na mesma rodada não se aplica a PV temporários."
      ]
    },
    {
      "id": "morte",
      "title": "Morte",
      "paragraphs": [
        "Você morre quando seus PV chegam a um número negativo igual à metade de seus pontos de vida totais. Por exemplo, um personagem com 30 PV morre se chegar a -15PV."
      ]
    }
  ],
  "fastHealing": [
    {
      "id": "cura-acelerada",
      "title": "Cura acelerada",
      "paragraphs": [
        "No início de cada turno, a criatura recupera certa quantidade de PV (por exemplo, 5 PV com cura acelerada 5). Cura acelerada não recupera PV perdidos por inanição, desidratação ou asfixia. Em alguns casos, a cura acelerada não pode recuperar certos tipos de dano - que será listado após uma barra. Por exemplo, uma criatura com cura acelerada 5/ácido ou fogo recupera 5 PV no início de cada turno, a menos que o dano tenha sido causado por ácido ou fogo."
      ]
    }
  ],
  "saves": [
    {
      "id": "testes-de-resistencia",
      "title": "Testes de resistência",
      "paragraphs": [
        "Alguns tipos de ataque não são realizados contra a classe de armadura do alvo, porque não envolvem um golpe direto. Em geral estes ataques não precisam de jogadas para acertar, mas o alvo tem direito a um teste para reduzir ou evitar o efeito.",
        "Cada ataque tem sua classe de dificuldade para resistir. Quando você faz um teste de resistência, essa CD é seu número-alvo: se conseguir um resultado igual ou maior, você consegue evitar ou reduzir seus efeitos, conforme o caso.",
        "Teste de resistência: 1d20 + metade do nível do personagem + modificador de habilidade.",
        "Bônus por raça, classe, talentos, magia e itens mágicos também podem afetar esse teste.",
        "* Fortitude. Esta é a sua resistência a ataques que afetam a sua saúde ou vitalidade, como venenos e doenças. Usa o modificador de Força ou Constituição.",
        "* Reflexos. Sua capacidade de esquiva contra ataques de área, como jatos, explosões ou certas armadilhas. Usa o modificador de Destreza ou Inteligência.",
        "* Vontade. Sua capacidade de concentração e resistência a ataques mentais. Usa o modificador de Sabedoria ou Carisma."
      ]
    },
    {
      "id": "sucessos-e-falhas-automaticas",
      "title": "Sucessos e falhas automáticas",
      "paragraphs": [
        "Um 1 natural (o resultado do d20 é 1) no teste de resistência sempre é uma falha. Um 20 natural (o resultado do d20 é 20) é um sucesso, não importa seu bônus de resistência ou a classe de dificuldade do ataque."
      ]
    },
    {
      "id": "somar-outro-atributo-na-resistencia",
      "title": "Somar outro atributo na resistência",
      "paragraphs": [
        "Caso o personagem venha adquirir habilidades que permitam adicionar um atributo nas suas resistências novamente ele deve trocar o atributo chave para seu teste. Por exemplo, um personagem que já adicione Car na Vontade e venha a receber a habilidade ‘Graça Divina’ não adiciona Carisma duas vezes na vontade, ele deve trocar o atributo chave da resistência para Sab."
      ]
    },
    {
      "id": "cd-igual-ao-dano",
      "title": "CD igual ao dano",
      "paragraphs": [
        "10 + MdN + Mod. For (ou qualquer Mod. utilizado para causar dano no ataque, apenas um modificador é aplicado aqui e apenas uma vez)"
      ]
    },
    {
      "id": "cd-de-habilidades-e-talentos",
      "title": "CD de habilidades e talentos",
      "paragraphs": [
        "Todas as habilidades de classe, talentos ou habilidades raciais seguem a mesma fórmula para cálculos.",
        "10 + Metade do Nível de personagem + Modificador de Habilidade relevante."
      ]
    }
  ],
  "reductionResistance": [
    {
      "id": "reducao-de-dano",
      "title": "Redução de dano (RD)",
      "paragraphs": [
        "A criatura ignora parte do dano de ataques físicos (corte, esmagamento ou perfuração). Então, se uma criatura com redução de dano 5 recebe um ataque que causa 8 pontos de dano de corte, vai perder apenas 3 PV. Em alguns casos, certo tipo de dano é capaz de ultrapassar a RD; nesse caso, ele estará descrito após uma barra. Redução de dano afeta somente os danos do tipo cortante, perfuração e esmagamento."
      ]
    },
    {
      "id": "rd-magica",
      "title": "RD/Mágica",
      "paragraphs": [
        "Toda RD de personagens jogadores é RD/Mágica, assim como toda RD que não possuir condição para ser atravessada. Itens mágicos menores e médios passam apenas metade da RD. Talentos e itens mágicos maiores passam completamente. Armas de madeira Tollon contam como itens mágicos menores, armas de adamante como médios e armas de aço rubi como maiores."
      ]
    },
    {
      "id": "resistencia-a-energia",
      "title": "Resistência a energia",
      "paragraphs": [
        "A criatura ignora parte do dano causado por um tipo de energia. Por exemplo, uma criatura com resistência a fogo 10 que sofra um ataque que cause 15 pontos de dano de fogo perde apenas 5 PV."
      ]
    },
    {
      "id": "resistencia-a-magia",
      "title": "Resistência à magia",
      "paragraphs": [
        "A criatura recebe um bônus em todos os testes de resistência contra magia. Por exemplo, uma criatura com resistência à magia +4 recebe um bônus de +4 em testes de Fortitude, Reflexos ou Vontade contra magias."
      ]
    },
    {
      "id": "imunidade",
      "title": "Imunidade",
      "paragraphs": [
        "A criatura é imune a alguma coisa, como um tipo de ataque, um tipo de energia ou magia. Uma criatura imune à paralisia, por exemplo, não pode ser paralisada por nenhum efeito, seja ele normal ou mágico. Uma criatura imune ao fogo ignora todo o dano causado por fogo, seja ele normal ou mágico. Uma criatura imune à magia ignora todos os efeitos mágicos que a afetem diretamente. Ela não sofre dano de magias que causem dano, não é enganada por ilusões, etc. Ela ainda pode ser afetada indiretamente, por exemplo, ainda pode cair num buraco causado por uma magia terremoto.",
        "Quando uma imunidade é ignorada, o alvo recebe metade do dano que teria sido causado, independente de qualquer habilidade.",
        "Caso seja um efeito que permita testes de resistência, também recebe +4 de bônus nos testes relacionados a sua imunidade.",
        "Por exemplo, uma criatura imune a fogo que seja alvo da magia Bola de Fogo, teria +4 em seu teste de Reflexos para resistir a magia, e caso receba dano, recebe apenas metade dele."
      ]
    }
  ],
  "vulnerability": [
    {
      "id": "vulnerabilidade-a-energia",
      "title": "Vulnerabilidade a energia",
      "paragraphs": [
        "A criatura sofre 1,5 vezes (+50%) o dano causado por um tipo de energia. Por exemplo, uma criatura com vulnerabilidade a frio sofrendo um ataque que cause 20 pontos de dano de frio perde 30 PV."
      ]
    }
  ],
  "sacrifice": [
    {
      "id": "sacrificio",
      "title": "Sacrifício e custo",
      "paragraphs": [
        "Quando uma habilidade exige o sacrifício de pontos de vida (PV) ou Componente Material como parte de seu custo de ativação, a criatura ou personagem que a utiliza deve pagar esse custo integralmente no momento em que a habilidade é ativada:",
        "* O sacrifício de PV ocorre antes de qualquer efeito da habilidade se manifestar.",
        "* Se a habilidade for interrompida, anulada ou falhar por qualquer motivo, o material consumido não é recuperado. Uma vez pago, o custo é considerado consumido.",
        "* O sacrifício de PV ignora resistências, redução de dano, imunidades ou habilidades que previnam dano. Esses pontos são removidos diretamente da vida atual da criatura e não podem ser evitados, a menos que uma habilidade especificamente diga que substitui ou reduz custos de ativação.",
        "* Uma criatura não pode ativar uma habilidade cujo custo de PV seja maior que sua vida atual, mas pode ativá-la se isso a reduzir a 0 PVs (ficando inconsciente ou morrendo, conforme o caso)."
      ]
    }
  ],
  "attackerTable": {
    "headers": [
      "O atacante está...",
      "Modificador na jogada de ataque"
    ],
    "rows": [
      [
        "Abalado",
        "-2"
      ],
      [
        "Caído",
        "-4"
      ],
      [
        "Cego",
        "50% de chance de falha"
      ],
      [
        "Em posição mais alta",
        "+1"
      ],
      [
        "Flanqueando o alvo",
        "+2 (apenas para ataques corpo-a-corpo)"
      ],
      [
        "Invisível",
        "Alvo desprevenido: -4 na CA dele, também à distância"
      ],
      [
        "Ofuscado",
        "-1"
      ]
    ]
  },
  "targetTable": {
    "headers": [
      "O alvo está...",
      "Modificador na CA"
    ],
    "rows": [
      [
        "Caído",
        "-4 contra ataques corpo-a-corpo, +4 contra ataques à distância"
      ],
      [
        "Cego",
        "-8"
      ],
      [
        "Desprevenido",
        "-4"
      ],
      [
        "Sob Camuflagem",
        "20% de chance de falha"
      ],
      [
        "Sob Camuflagem Total",
        "50% de chance de falha"
      ],
      [
        "Sob Cobertura",
        "+4"
      ],
      [
        "Sob Cobertura Total",
        "O alvo não pode ser atacado"
      ]
    ]
  },
  "specialConditions": [
    {
      "id": "camuflagem",
      "title": "Camuflagem",
      "paragraphs": [
        "Você recebe camuflagem quando algum efeito atrapalha a visão dos inimigos. Ataques contra você têm 20% de chance de falha, não importa se a jogada de ataque acerta ou não. Você recebe camuflagem total quando seus inimigos não podem vê-lo. A chance de falha em camuflagem total é 50%.",
        "Personagens com visão na penumbra (como elfos) ignoram camuflagem normal por escuridão. Personagens com visão no escuro (anões, goblins e lefou) ignoram a camuflagem total por escuridão."
      ]
    },
    {
      "id": "cobertura",
      "title": "Cobertura",
      "paragraphs": [
        "Você recebe cobertura quando está atrás de algo que bloqueia o ataque dos inimigos, como uma árvore, uma muralha de castelo, a lateral de uma carroça ou uma criatura maior. A cobertura fornece +4 na classe de armadura. Trace uma linha reta entre os cantos. Se a linha é interrompida por um obstáculo ou criatura, o alvo tem cobertura. O alvo não recebe cobertura se a linha seguir ao longo de um obstáculo, ou apenas tocar a ponta de um obstáculo.",
        "Você recebe cobertura total quando seus inimigos não puderem alcançá-lo, por exemplo, atrás de uma parede. A cobertura total impede que você seja atacado."
      ]
    },
    {
      "id": "flanquear",
      "title": "Flanquear",
      "paragraphs": [
        "Quando você luta corpo-a-corpo com um oponente, e um aliado faz o mesmo no lado oposto ou seja, o inimigo está exatamente entre vocês, então vocês estão flanqueando o alvo. Ambos recebem +2 em suas jogadas de ataque contra o alvo flanqueado. Não se pode flanquear à distância."
      ]
    },
    {
      "id": "lento",
      "title": "Lento",
      "paragraphs": [
        "O personagem só pode realizar uma ação padrão ou de movimento, mas não ambas por rodada. Além disso sofre -2 nas jogadas de ataque, CA e testes de Reflexos. Move-se metade do deslocamento."
      ]
    },
    {
      "id": "acoes-adicionais",
      "title": "Ações Adicionais",
      "paragraphs": [
        "Independente de sua fonte, ações adicionais nunca se acumulam. Por exemplo, um Elfo montado não receberia duas ações de movimento adicionais (Uma por Vigilância e Uma por Combate Montado) ele receberia apenas uma."
      ]
    }
  ],
  "standardActions": [
    {
      "id": "ataque-corpo-a-corpo",
      "title": "Ataque corpo-a-corpo",
      "paragraphs": [
        "Com uma arma corpo-a-corpo, você pode atacar qualquer inimigo dentro de seu alcance natural (1,5m para criaturas Pequenas e Médias; ou um inimigo adjacente, no mapa). Personagens maiores, ou usando certas armas, podem atacar mais longe (e também executar outras manobras que exigem uma jogada de ataque, como agarrar, derrubar...). Caso realize um ataque com um Escudo, perde os benefícios de CA até o começo do seu próximo turno."
      ]
    },
    {
      "id": "ataques-a-distancia",
      "title": "Ataques à distância",
      "paragraphs": [
        "Com uma arma de ataque à distância, você pode atacar qualquer inimigo que consiga ver e que esteja dentro do alcance da arma. Além do alcance, não é possível atacar."
      ]
    },
    {
      "id": "atirando-em-combate-corpo-a-corpo",
      "title": "Atirando em Combate Corpo-a-Corpo",
      "meta": "-4 no ataque",
      "paragraphs": [
        "Quando faz um ataque à distância contra um alvo envolvido em combate corpo-a-corpo, você sofre uma penalidade de -4 na rolagem de ataque. Um personagem está em combate corpo-a-corpo se estiver a 1,5m (ou adjacente, no tabuleiro) de qualquer inimigo."
      ]
    },
    {
      "id": "ataques-adicionais",
      "title": "Ataques Adicionais",
      "meta": "1 a cada 6 de BBA",
      "paragraphs": [
        "A cada 6 de BBA um personagem recebe um ataque adicional com uma de suas armas ou armas naturais, estes ataques adicionais devem ser feitos na mesma ação padrão de um Ataque Corpo-a-corpo ou a distância. Ataques extras com armas de ataque a distância não podem ser realizados com armas que possuam tempo de recarga maior que ação livre."
      ]
    },
    {
      "id": "combater-com-duas-armas",
      "title": "Combater com Duas Armas",
      "paragraphs": [
        "Um personagem pode realizar um ataque extra por turno com uma arma que possua a propriedade Leve, porém, este ataque causa apenas os dados da arma em dano, sem receber nenhum bônus extra por nível ou habilidade. Um personagem não pode realizar este ataque adicional na mesma rodada que utilizou de Armas Naturais."
      ]
    },
    {
      "id": "armas-naturais",
      "title": "Armas Naturais",
      "paragraphs": [
        "Um personagem que possua pelo menos uma arma natural pode realizar um ataque extra por turno com todos os bônus relevantes. Um personagem não pode realizar este ataque adicional na mesma rodada que utilizou de Combater com Duas Armas."
      ]
    },
    {
      "id": "ataques-de-toque",
      "title": "Ataques de Toque",
      "paragraphs": [
        "Às vezes você precisa apenas tocar o alvo, nesses casos, faça uma jogada de ataque normal contra o CA do alvo. Se você for bem-sucedido, acertou o ataque de toque."
      ]
    },
    {
      "id": "defender",
      "title": "Defender",
      "meta": "+4 de CA e Reflexos",
      "paragraphs": [
        "Você se prepara e fortalece suas defesas. Você recebe +4 de CA e Reflexos até o início do seu próximo turno. Você não pode realizar Ataques de Oportunidades enquanto estiver usando Defender."
      ]
    },
    {
      "id": "fintar",
      "title": "Fintar",
      "meta": "Enganação contra Iniciativa",
      "paragraphs": [
        "Para confundir um inimigo, faça um teste de enganação oposto a um teste de Iniciativa do alvo. Em caso de sucesso, o oponente estará desprevenido quando você fizer seu próximo ataque contra ele, mas apenas até o fim da próxima rodada."
      ]
    },
    {
      "id": "lancar-uma-magia",
      "title": "Lançar uma magia",
      "paragraphs": [
        "Quase todas as magias exigem uma ação padrão para serem conjuradas."
      ]
    },
    {
      "id": "preparar",
      "title": "Preparar",
      "paragraphs": [
        "Esta ação permite que você fique pronto para realizar uma ação (padrão ou de movimento) mais tarde, depois da sua Iniciativa, mas antes da sua Iniciativa na próxima rodada. Para isso, diga a ação que você vai tentar, e em quais circunstâncias. Então, a qualquer momento antes de seu próximo turno, você pode fazer a ação preparada como uma reação a essas circunstâncias. Se, no seu próximo turno, você ainda não tiver realizado sua ação preparada, você não tem mais direito a realizá-la (embora possa preparar a mesma ação de novo)."
      ]
    },
    {
      "id": "usar-um-talento",
      "title": "Usar um talento",
      "paragraphs": [
        "Alguns talentos, como Comandar, exigem uma ação padrão para serem usados."
      ]
    },
    {
      "id": "usar-uma-pericia",
      "title": "Usar uma perícia",
      "paragraphs": [
        "Algumas perícias, como Conhecimentos, exigem uma ação padrão para serem usados."
      ]
    }
  ],
  "maneuversIntro": {
    "id": "manobras-de-combate",
    "title": "Manobras de Combate",
    "paragraphs": [
      "Uma manobra é um ataque corpo-a-corpo para fazer algo diferente de causar dano como arrancar a arma do oponente ou empurrá-lo para um abismo. Faça um teste de manobra (uma jogada de ataque corpo-a-corpo) oposto com a criatura. Esse teste recebe +4 para cada categoria acima de Médio, ou -4 para cada categoria abaixo de Médio. Mesmo possuindo múltiplos ataques, uma manobra sempre toma uma ação padrão."
    ]
  },
  "maneuvers": [
    {
      "id": "agarrar",
      "title": "Agarrar",
      "paragraphs": [
        "Caso você consiga agarrar um inimigo duas ou mais categorias de tamanho maior que você, o inimigo agarrado fica apenas desprevenido e você não pode arrastá-lo. Um personagem fazendo um ataque à distância contra um alvo envolvido na manobra de agarrar determina aleatoriamente qual alvo é acertado (50% de chance para cada).",
        "Enquanto agarra uma criatura, você fica com uma mão ocupada e move-se metade do deslocamento normal (mas arrastando a criatura que estiver agarrando). Você pode soltá-la com uma ação livre.",
        "Enquanto agarra uma criatura, você pode com uma ação padrão e vencendo um teste de manobra oposto causar dano igual a um Ataque desarmado a criatura que estiver agarrando, se estiver utilizando uma arma para agarrar pode utilizar os dados dela no lugar."
      ]
    },
    {
      "id": "atropelar",
      "title": "Atropelar",
      "paragraphs": [
        "Esta manobra serve para derrubar o alvo e/ou avançar sem que ele consiga ficar no caminho. O alvo pode escolher resistir ou dar-lhe espaço. Se o alvo decide sair do caminho, nenhum teste é necessário. Se o alvo resiste, faça o teste de manobra oposto; se você vencer, consegue derrubar o alvo e também avançar. Se o alvo vence, continua de pé e detém seu avanço. Atropelar é uma ação padrão, ou uma ação livre se tentado durante uma investida."
      ]
    },
    {
      "id": "derrubar",
      "title": "Derrubar",
      "paragraphs": [
        "Você derruba o alvo. Esta queda normalmente não causa dano, mas pode exigir um teste de Acrobacia para evitar uma queda de grande altura."
      ]
    },
    {
      "id": "desarmar",
      "title": "Desarmar",
      "paragraphs": [
        "Você derruba um item que a criatura esteja segurando. Normalmente o item cai no mesmo lugar em que o alvo está (a menos que o alvo esteja voando, ou sobre uma ponte, etc)."
      ]
    },
    {
      "id": "empurrar",
      "title": "Empurrar",
      "paragraphs": [
        "Você empurra a criatura 1,5m. Para cada 5 pontos de diferença entre os testes, você empurra o alvo mais 1,5m. Você deve avançar junto com o alvo para empurrá-lo, e pode avançar até o limite do seu deslocamento."
      ]
    },
    {
      "id": "separar",
      "title": "Separar",
      "paragraphs": [
        "Você atinge um item que a criatura esteja segurando, com a intenção de quebrá-lo. Caso falhe na manobra, o item usado na manobra recebe metade do dano que deveria ser causado. Caso um Ataque Desarmado tenha sido usado, você sofre esse dano."
      ]
    }
  ],
  "moveActions": [
    {
      "id": "levantar-se",
      "title": "Levantar-se",
      "paragraphs": [
        "Levantar do chão exige uma ação de movimento."
      ]
    },
    {
      "id": "movimentar-se",
      "title": "Movimentar-se",
      "paragraphs": [
        "Você pode percorrer uma distância igual a seu deslocamento (tipicamente 9m para raças de tamanho Médio, ou 6m para Pequeno). Outros tipos de movimento, como nadar, escalar ou cavalgar, também usam essa ação."
      ]
    },
    {
      "id": "manipular-item",
      "title": "Manipular item",
      "paragraphs": [
        "Muitas vezes, manipular um item exige uma ação de movimento. Pegar um objeto em uma mochila, abrir ou fechar uma porta, beber uma poção e atirar uma corda para alguém são ações de movimento."
      ]
    },
    {
      "id": "sacar-ou-guardar-arma",
      "title": "Sacar ou guardar arma",
      "paragraphs": [
        "Sacar ou guardar uma arma exige uma ação de movimento. Com um teste da perícia Iniciativa (CD 20), você pode sacar ou guardar uma arma por rodada como uma ação livre."
      ]
    }
  ],
  "fullActions": [
    {
      "id": "corrida",
      "title": "Corrida",
      "paragraphs": [
        "Você pode correr mais rapidamente que seu deslocamento normal. Veja a perícia Atletismo para detalhes."
      ]
    },
    {
      "id": "investida",
      "title": "Investida",
      "meta": "+2 no ataque, -2 na CA",
      "paragraphs": [
        "Também conhecida como \"carga\". Você pode avançar até o dobro de seu deslocamento (e no mínimo 3m) em linha reta e, no fim do movimento, fazer um ataque corpo-a-corpo. Você recebe +2 na jogada de ataque, devido ao impulso, mas sofre penalidade de -2 na classe de armadura até o início de seu próximo turno, porque sua guarda fica aberta. Você não pode fazer uma investida em terreno difícil. Em uma investida, você pode usar a manobra atropelar como uma ação livre."
      ]
    },
    {
      "id": "usar-um-talento-completa",
      "title": "Usar um talento",
      "paragraphs": [
        "Alguns talentos, exigem uma ação completa para serem usados."
      ]
    }
  ],
  "mercyBlow": {
    "id": "golpe-de-misericordia",
    "title": "Golpe de misericórdia",
    "meta": "Fortitude, CD 10 + dano",
    "paragraphs": [
      "Você desfere um golpe letal em um oponente adjacente e indefeso. Um golpe de misericórdia é uma ação completa e um acerto crítico automático. Além de sofrer o dano, a vítima deve ser bem-sucedida em um teste de Fortitude (CD 10 + dano sofrido) ou morrerá."
    ]
  },
  "freeActions": [
    {
      "id": "atrasar",
      "title": "Atrasar",
      "paragraphs": [
        "Escolhendo atrasar sua ação, você age mais tarde na ordem de Iniciativa voluntariamente pelo resto do combate. Quando sua nova (e menor) Iniciativa chegar, você age normalmente. Você pode especificar este novo valor de Iniciativa, ou apenas esperar até algum momento para agir, visando sua nova Iniciativa neste ponto. Atrasar é útil para ver o que seus amigos ou inimigos farão, antes de decidir o que você mesmo fará."
      ]
    },
    {
      "id": "limites-para-atrasar",
      "title": "Limites para atrasar",
      "paragraphs": [
        "Você pode atrasar sua Iniciativa até -10 menos seu bônus total de Iniciativa. Quando a contagem de Iniciativa chega a esse ponto, você deve agir, ou abrir mão de qualquer ação na rodada. Por exemplo, um personagem com um bônus de Iniciativa +3 pode esperar até a contagem de Iniciativa chegar até -13. Nesse ponto, ele deve agir ou desistir de seu turno."
      ]
    },
    {
      "id": "varios-atrasos",
      "title": "Vários atrasos",
      "paragraphs": [
        "Se vários personagens estão atrasando suas ações, aquele com o maior bônus de Iniciativa (ou a maior Destreza, em caso de empate) tem a vantagem. Se dois ou mais personagens que estejam atrasando quiserem agir na mesma contagem de Iniciativa, aquele com maior bônus age primeiro. Se dois ou mais personagens estão tentando agir um depois do outro, aquele com o maior bônus de Iniciativa tem direito de agir depois."
      ]
    },
    {
      "id": "falar",
      "title": "Falar",
      "paragraphs": [
        "Em geral, falar é uma ação livre. Conjurar magias, ou usar habilidades de classe que dependem da voz (como música de bardo), não são ações livres. O mestre também pode limitar aquilo que você consegue falar durante uma rodada (vinte palavras são o limite padrão)."
      ]
    },
    {
      "id": "jogar-se-no-chao",
      "title": "Jogar-se no chão",
      "paragraphs": [
        "Jogar-se no chão é uma ação livre (embora se levantar seja uma ação de movimento)."
      ]
    },
    {
      "id": "largar-um-item",
      "title": "Largar um item",
      "paragraphs": [
        "Deixar cair um item que esteja segurando é uma ação livre. Mas deixar cair (ou jogar) um item com a intenção de acertar algo é uma ação padrão. E deixar cair (ou jogar) um item para que outra pessoa agarre é uma ação de movimento."
      ]
    }
  ],
  "reactions": [
    {
      "id": "ataque-de-oportunidade-reacao",
      "title": "Ataque de Oportunidade",
      "paragraphs": [
        "Com uma arma corpo-a-corpo, você pode atacar qualquer inimigo dentro de seu alcance natural que fique desprevenido fora de seu turno."
      ]
    },
    {
      "id": "percepcao-reacao",
      "title": "Percepção",
      "paragraphs": [
        "Quando um inimigo se esconde em combate ou você se aproxima de uma armadilha pode utilizar sua reação para fazer um teste de percepção para notar algo escondido."
      ]
    },
    {
      "id": "preparar-reacao",
      "title": "Preparar",
      "paragraphs": [
        "Caso a condição de sua ação preparada ocorra, você pode utilizar sua reação para executá-la."
      ]
    },
    {
      "id": "lancar-uma-magia-reacao",
      "title": "Lançar uma magia",
      "paragraphs": [
        "Algumas magias utilizam da sua reação para serem conjuradas ou ativarem seus efeitos como contingência."
      ]
    },
    {
      "id": "usar-um-talento-reacao",
      "title": "Usar um talento",
      "paragraphs": [
        "Alguns talentos, como Poder Latente, exigem uma reação para serem usados."
      ]
    }
  ],
  "opportunity": [
    {
      "id": "o-que-e-oportunidade",
      "title": "O que é",
      "paragraphs": [
        "Em combate, às vezes você acaba fazendo algo que o distrai e deixa vulnerável. Quando isso acontece, inimigos que estejam perto podem aproveitar essa brecha e atacar."
      ]
    },
    {
      "id": "area-de-ameaca",
      "title": "Área de ameaça",
      "paragraphs": [
        "Você ameaça qualquer lugar que consiga alcançar com um ataque corpo-a-corpo. Normalmente isso significa até 1,5m de você, mas pode ser mais que isso para personagens maiores que Médio, ou usando certas armas (como a alabarda). Um personagem só pode fazer ataques de oportunidade contra alvos que estejam nessa área."
      ]
    },
    {
      "id": "o-que-provoca",
      "title": "O que provoca",
      "paragraphs": [
        "Duas coisas provocam ataques de oportunidade: quando o alvo abaixa sua guarda, ou quando sai de uma área ameaçada.",
        "* Abaixar a guarda: algumas ações complicadas, e que não tenham ligação direta com o oponente ameaçando sua área, distraem você e provocam ataques de oportunidade. Coisas como fazer um ataque à distância (contra outro alvo), lançar uma magia, levantar-se do chão, recarregar uma arma de disparo, prestar primeiros-socorros, abrir uma fechadura ou beber uma poção. Atacar desarmado também provoca ataques de oportunidade, pois você está colocando partes do corpo intencionalmente ao alcance das armas do oponente. Tentar manobras especiais de combate (agarrar, atropelar, derrubar, desarmar, empurrar, separar) também provoca ataques de oportunidade. Ações livres nunca provocam ataques de oportunidade.",
        "* Sair de uma área ameaçada: quando você dá as costas ao oponente, também dá a ele uma ótima chance para atacá-lo. Sair de uma área ameaçada provoca um ataque de oportunidade. Para afastar-se de um oponente sem dar-lhe a chance de atacar, use a manobra recuar ou a perícia Acrobacia."
      ]
    },
    {
      "id": "fazendo-o-ataque",
      "title": "Fazendo o ataque",
      "paragraphs": [
        "Se um oponente que esteja na área ameaçada faz algo que provoca ataques de oportunidade, você pode imediatamente fazer um ataque corpo-a-corpo (nunca à distância) contra ele, mesmo que não seja sua vez de agir. Esse ataque é a sua reação da rodada, não uma ação, e acontece antes da ação que o provocou: por exemplo, se uma clériga nagah em sua área ameaçada tenta conjurar uma magia, você pode fazer um ataque contra ela antes que a magia seja executada (e com boas chances de impedir a conjuração).",
        "Você não precisa fazer um ataque de oportunidade se não quiser. Cada personagem pode fazer apenas um ataque de oportunidade por turno, a menos que algo diga que pode fazer mais."
      ]
    },
    {
      "id": "recuar",
      "title": "Recuar",
      "paragraphs": [
        "Você pode afastar-se do oponente de maneira cautelosa, sem dar-lhe a chance de atacá-lo pelas costas. Fazer isso exige uma ação padrão (além da ação de movimento necessária para deslocar-se). Note que você só pode precaver-se desta forma contra um único oponente por vez: caso esteja sendo ameaçado por mais de um inimigo, só poderá evitar o ataque de um deles."
      ]
    },
    {
      "id": "conjurar-defensivamente",
      "title": "Conjurar defensivamente",
      "paragraphs": [
        "Um conjurador pode executar uma magia sem provocar ataques de oportunidade, com um teste bem-sucedido de Vontade (CD 15 + nível da magia)."
      ]
    },
    {
      "id": "talentos-que-mudam-a-regra",
      "title": "Talentos que mudam a regra",
      "paragraphs": [
        "Alguns talentos têm certos efeitos sobre ataques de oportunidade:",
        "* Um personagem desarmado não tem uma área de ameaça, e provoca ataques de oportunidade quando ataca desarmado, a menos que tenha o talento Ataque Desarmado Aprimorado ou uma arma natural.",
        "* Se você tem o talento correspondente a uma manobra de combate aprimorada, então pode executar essa manobra sem provocar ataques de oportunidade.",
        "* O talento Magias em Combate oferece +4 em testes de Vontade para conjurar defensivamente.",
        "* O talento Reflexos de Combate permite fazer mais ataques de oportunidade por rodada, até um limite igual a seu bônus de Destreza + 1."
      ]
    }
  ],
  "wounds": [
    {
      "id": "inconsciente-e-sangrando",
      "title": "Inconsciente e sangrando",
      "paragraphs": [
        "Se ficar com 0 PV ou menos, você cai inconsciente e começa a sangrar. No início de seu turno, faça um teste de Constituição (CD 15) para estabilizar e parar de sangrar. Se falhar, você perde 1d4 pontos de vida e continua sangrando. Você deve repetir o teste a cada rodada, até estabilizar ou morrer."
      ]
    },
    {
      "id": "estabilizar",
      "title": "Estabilizar",
      "paragraphs": [
        "Um personagem sangrando pode ser estabilizado com um teste de Cura (CD 15), ou com qualquer magia ou efeito que cure pelo menos 1 PV. Se restaurar seus pontos de vida para 1 ou mais, você recobra a consciência e pode agir normalmente."
      ]
    },
    {
      "id": "morrer",
      "title": "Morrer",
      "paragraphs": [
        "Quando seus pontos de vida chegam a um número negativo igual à metade de seus PV totais, você morre. Então, um personagem com 30 PV ainda estará vivo com -14 PV, mas morre quando chega em -15 PV."
      ]
    }
  ],
  "healing": [
    {
      "id": "cura",
      "title": "Cura",
      "paragraphs": [
        "Depois de sofrer dano, você pode recuperar seus pontos de vida naturalmente, com descanso, ou com magia de cura."
      ]
    },
    {
      "id": "descanso-rapido",
      "title": "Descanso rápido",
      "paragraphs": [
        "Com um descanso rápido (pelo menos uma hora) você pode realizar um Teste de Constituição e recuperar o resultado em vida. A partir do nível 5, passa a recuperar o dobro do resultado, no nível 10 e em diante, o triplo, e a partir do nível 15, o quádruplo."
      ]
    },
    {
      "id": "descanso-longo",
      "title": "Descanso longo",
      "paragraphs": [
        "Com um descanso longo (pelo menos oito horas) você recupera todos os seus PVs e PMs, 1 ponto de dano de Habilidade temporária e pode realizar testes para resistir a doenças."
      ]
    },
    {
      "id": "cura-magica",
      "title": "Cura mágica",
      "paragraphs": [
        "Certas habilidades, magias e itens mágicos podem recuperar pontos de vida. O efeito normalmente é instantâneo."
      ]
    },
    {
      "id": "limite-de-cura",
      "title": "Limite de cura",
      "paragraphs": [
        "Você nunca pode recuperar mais pontos de vida do que perdeu. Mesmo a cura mágica não pode elevar seus PV acima do seu total original."
      ]
    }
  ],
  "nonlethal": [
    {
      "id": "dano-nao-letal",
      "title": "Dano não-letal",
      "paragraphs": [
        "Quase todo o dano causado em condições normais (armas, armadilhas, magias de ataque...) é letal.",
        "Dano não-letal funciona como dano letal, mas não conta para determinar quando você vai morrer. Por exemplo, se você sofrer dano não-letal suficiente para levar seus PV a 0 ou menos, vai cair inconsciente. No entanto, mesmo que esse dano não-letal seja suficiente para levar seus PV a um número negativo igual a metade de seus pontos de vida, você não morrerá.",
        "Normalmente, armas causam dano letal. Você pode usar uma arma para causar dano não-letal batendo com as partes não afiadas da arma, controlando a força dos golpes ou evitando pontos vitais, mas sofre uma penalidade de -4 na jogada de ataque.",
        "Ataques desarmados e certas armas específicas causam dano não-letal. Você pode usar um ataque desarmado ou uma arma que causa dano não-letal para causar dano letal, mas sofre a mesma penalidade de -4 na jogada de ataque."
      ]
    }
  ],
  "movement": [
    {
      "id": "deslocamento",
      "title": "Deslocamento",
      "paragraphs": [
        "Esta é a medida de quantos metros você pode percorrer com uma ação de movimento. O deslocamento depende de sua raça, sendo normalmente 9m para raças Médias e 6m para Pequenas, mas há exceções (anões são Médios e têm deslocamento 6m, enquanto Goblins são Pequenos e têm deslocamento 9m)."
      ]
    },
    {
      "id": "atravessar-um-espaco-ocupado",
      "title": "Atravessar um espaço ocupado",
      "paragraphs": [
        "Você pode se mover livremente através de um espaço ocupado por um aliado. No entanto, não pode atravessar um quadrado ocupado por um inimigo, a menos que ele esteja indefeso (inconsciente, paralisado), ou seja pelo menos três categorias de tamanho maior ou menor que você. Você pode atravessar um espaço ocupado por um inimigo usando a perícia Acrobacia ou a manobra atropelar."
      ]
    },
    {
      "id": "carga",
      "title": "Carga",
      "paragraphs": [
        "Se você estiver carregando uma carga pesada (veja em Equipamento), seu deslocamento diminui em 3m."
      ]
    },
    {
      "id": "diagonais",
      "title": "Diagonais",
      "paragraphs": [
        "Em um mapa, mover-se na diagonal custa o dobro. Ou seja, andar 1,5m na diagonal conta como 3m."
      ]
    },
    {
      "id": "outros-tipos-de-movimento",
      "title": "Outros tipos de movimento",
      "paragraphs": [
        "Além de apenas andar, você pode usar uma ação de movimento para se mover de outras maneiras. Consulte as perícias Acrobacia e Atletismo."
      ]
    },
    {
      "id": "terreno-dificil",
      "title": "Terreno difícil",
      "paragraphs": [
        "Lugares acidentados, como um pântano lamacento, neve profunda, florestas cheias de raízes ou ruínas com destroços, são terreno difícil. Mover-se em terreno difícil custa o dobro. Ou seja, você se move metade do deslocamento normal ou gasta 3m de deslocamento por quadrado, em vez de 1,5m. Atravessar um lugar muito apertado também conta como terreno difícil."
      ]
    }
  ],
  "sizes": {
    "intro": [
      "Assim como raças pequenas sofrem ajustes em suas jogadas de ataque, CA e Furtividade, o mesmo vale para seres de outros tamanhos é mais fácil acertar ou perceber um gigante do que um inseto!",
      "Criaturas de tamanho Grande ou maior também usam regras um pouco diferentes. Primeiro, elas ocupam mais lugar no tabuleiro (uma criatura Grande ocupa um espaço de 3m). Segundo, elas têm alcance natural superior a 1,5m, sendo capazes de fazer ataques corpo-a-corpo contra alvos mais distantes. Se você usa ataques de oportunidade, criaturas com mais alcance também tem uma área de ameaça maior; uma criatura enorme pode atacar corpo-a-corpo criaturas a até 4,5m de distância."
    ],
    "headers": [
      "Categoria",
      "Exemplo",
      "Espaço",
      "Alcance",
      "CA e Ataque",
      "Furtividade"
    ],
    "rows": [
      [
        "Ínfimo",
        "Mosca",
        "15 cm",
        "1,5 m",
        "+8",
        "+16"
      ],
      [
        "Diminuto",
        "Sapo",
        "30 cm",
        "1,5 m",
        "+4",
        "+12"
      ],
      [
        "Mínimo",
        "Gato, sprite",
        "75 cm",
        "1,5 m",
        "+2",
        "+8"
      ],
      [
        "Pequeno",
        "Halfling",
        "1,5 m",
        "1,5 m",
        "+1",
        "+4"
      ],
      [
        "Médio",
        "Humano",
        "1,5 m",
        "1,5 m",
        "+0",
        "+0"
      ],
      [
        "Grande",
        "Bugbear",
        "3 m",
        "3 m",
        "-1",
        "-4"
      ],
      [
        "Enorme",
        "Ente",
        "4,5 m",
        "4,5 m",
        "-2",
        "-8"
      ],
      [
        "Descomunal",
        "Dragão venerável",
        "6 m",
        "6 m",
        "-4",
        "-12"
      ],
      [
        "Colossal",
        "Senhor das Profundezas",
        "9 m",
        "9 m",
        "-8",
        "-16"
      ]
    ],
    "footer": [
      "Aumentos de categoria não são cumulativos, independente da fonte. Ex: Um personagem com Grandão(+1) e Aumentar pessoa(+1) aumentará a categoria de dano em 1 invés de 2."
    ]
  },
  "allies": {
    "intro": [
      "Um aliado é um PdM que ajuda um personagem em combate. Ele não tem turno na Iniciativa nem realiza ações: apenas concede um bônus ao personagem que acompanha.",
      "O bônus depende do tipo e do nível de poder do aliado. O mestre define os dois. O tipo segue o conceito do PdM: um guerreiro pode ser Fortão, Atirador ou Soldado, por exemplo.",
      "* Iniciante: até o 5º nível.",
      "* Veterano: do 6º ao 11º nível.",
      "* Mestre: do 12º nível em diante.",
      "O mestre pode mudar essa classificação por causa do equipamento ou de outras características do PdM."
    ],
    "table": {
      "headers": ["Tipo", "Iniciante", "Veterano", "Mestre"],
      "rows": [
        ["Assassino", "Ataque furtivo +1d6", "Ataque furtivo +2d6 e fornece flanquear", "Ataque furtivo +3d6 e fornece flanquear"],
        ["Atirador", "+1d4 no dano à distância", "+1d6 no dano à distância", "+1d10 no dano à distância"],
        ["Curandeiro", "Cura acelerada 2", "Cura acelerada 5 ou remove uma condição negativa por turno", "Cura acelerada 10 ou remove uma condição negativa por turno"],
        ["Destruidor", "2d6 de dano de energia em um alvo a até 9m", "4d6 de dano de energia em um alvo a até 9m", "8d6 de dano de energia em um alvo a até 9m, ou 6d6 em uma área de 6m de raio a até 18m"],
        ["Fortão", "+1d6 no dano corpo-a-corpo", "+1d8 no dano corpo-a-corpo", "+1d12 no dano corpo-a-corpo"],
        ["Guardião", "+1 na CA", "+3 na CA", "+5 na CA ou redução de dano 10"],
        ["Soldado", "+1 nas jogadas de ataque", "+3 nas jogadas de ataque", "+5 nas jogadas de ataque ou um ataque extra por turno"]
      ]
    },
    "notes": [
      "* Assassino: o ataque furtivo se acumula com o do personagem. Fornecer flanquear significa +2 nas jogadas de ataque corpo-a-corpo e poder sempre usar ataque furtivo, mas não funciona contra todos os inimigos.",
      "* Curandeiro: condições negativas são, por exemplo, abalado e fatigado.",
      "* Destruidor: o personagem causa o dano uma vez por turno, como ação livre. O dano em área atinge todos que estiverem nela, incluindo o personagem e seus companheiros.",
      "* Outros tipos: o mestre pode criar tipos novos ou misturar bônus. Um capitão cavaleiro, por exemplo, pode conceder +3 nas jogadas de ataque e +2 na CA e nos testes de resistência."
    ],
    "limitIntro": [
      "Cada personagem pode ter apenas um aliado por vez.",
      "Se o mestre preferir, o limite pode depender do Carisma do personagem:"
    ],
    "limitTable": {
      "headers": ["Carisma", "Aliados ao mesmo tempo"],
      "rows": [["9 ou menor", "Nenhum"], ["10 a 15", "1"], ["16 a 19", "2"], ["20 ou maior", "3"]]
    },
    "limitNote": "Com mais de um aliado, o personagem recebe os bônus de todos, mas bônus do mesmo tipo não se acumulam.",
    "source": { "label": "Dragão Brasil 126, pela Tormenta RPG Wiki", "href": "https://tsrd.fandom.com/pt-br/wiki/Aliados_TRPG" }
  },
  "mounted": [
    "Sua montaria não rola Iniciativa. Ela age junto com você (ou seja, em sua Iniciativa). Você usa o valor de deslocamento da montaria e não o seu.",
    "Se você não é treinado em Cavalgar, precisa gastar uma ação de movimento e fazer um teste de Cavalgar (CD 10) por rodada para guiar a montaria. Mas um personagem treinado em Cavalgar não precisa gastar uma ação para guiar a montaria; então ele poderia percorrer o deslocamento da montaria e então atacar um inimigo, por exemplo.",
    "Montar ou desmontar é uma ação de movimento.",
    "Se uma única habilidade atingir tanto você quanto sua montaria vocês realizam apenas um teste para ambos utilizando o maior valor entre os dois. Além disso, você e sua montaria compartilham ações, enquanto estiver montado você e sua montaria tem direito a uma ação padrão e uma de movimento por rodada. Por fim, enquanto você está montado, você e sua montaria passam a contar como uma única criatura uma categoria de tamanho acima da montaria para efeitos de tamanhos de passagens e corredores.",
    "O balanço da montaria em movimento torna mais difícil atacar a distância (-2 na jogada de ataque) e conjurar magias: se falhar em um teste de Vontade (CD 15 + nível da magia), a magia não funciona, mas os PM são gastos mesmo assim."
  ]
};
