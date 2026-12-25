/**
 * Obrigações e restrições do talento Devoto, resumidas do Manual do Devoto (Tormenta RPG).
 * O 1.3 usa o reino de cada divindade no lugar do nome dela.
 */
export interface DevoteeRealm {
  name: string;
  rules: string[];
}

const ritualVictim = 'Para saber se a vítima serve, faça um teste de Conhecimento (Religião) contra CD 15. O teste não revela a tendência nem o nível dela.';
const ritualLimits = 'A vítima precisa estar indefesa e morrer na cerimônia; morte em combate não conta. Se ela for ressuscitada, você perde o nível ganho.';

export const devoteeRealms: DevoteeRealm[] = [
  { name: 'Ambição', rules: [
    'Você perde as habilidades de classe e os poderes concedidos se ficar mais de 2d10+10 dias na mesma cidade, vila ou povoado, ou mais de 1d4+2 meses no mesmo reino.',
    'Os poderes voltam 24 horas depois de começar uma nova jornada.'
  ] },
  { name: 'Caos', rules: [
    'Cada magia que você lança tem 50% de chance de sair muito bem, como se tivesse Maximizar Magia, e 50% de sair muito mal, com efeito mínimo.',
    'Nunca pode desistir de uma missão.',
    'Ninguém confia em você: –2 em testes de perícias baseadas em Carisma.'
  ] },
  { name: 'Conhecimento', rules: [
    'Nunca pode recusar uma missão em busca de um novo conhecimento ou informação.',
    'Sempre diz a verdade e nunca se recusa a responder uma pergunta, mesmo que isso custe a sua vida.',
    'É proibido esconder qualquer conhecimento.'
  ] },
  { name: 'Dragões', rules: [
    'Para subir de nível, você precisa fazer uma cerimônia. A cada nível, escolha entre tesouro e sacrifício.',
    'Tesouro: ofereça moedas, gemas, obras de arte ou itens mágicos no valor de metade do dinheiro inicial do nível que vai alcançar. Para chegar ao 4º nível, por exemplo, são 500 TO. O tesouro é consumido. Só desejo ou milagre o recupera, e nesse caso você perde o nível ganho.',
    'Sacrifício: mate em ritual um humanoide não Maligno com nível igual ou maior que metade do nível que você vai alcançar.',
    ritualVictim,
    ritualLimits
  ] },
  { name: 'Força', rules: [
    'Nunca luta contra um oponente em desvantagem numérica, a menos que ele seja claramente muito mais poderoso que todos os inimigos juntos, a critério do mestre.',
    'Não pode usar armas de arremesso ou disparo, nem outro ataque à distância. Em casos extremos, pode arremessar uma arma que não seja feita para isso, mas depois precisa se redimir.',
    'Pode usar magias, mas não pode ficar escondido nem fora do alcance dos oponentes.'
  ] },
  { name: 'Guerra', rules: ['Nunca recua diante de uma oportunidade de combate.'] },
  { name: 'Honra', rules: [
    'Apenas humanos do sexo masculino podem ser devotos.',
    'Não pode lutar contra mulheres nem contra fêmeas humanoides.',
    'Só pode usar katana, wakizashi, daikyu (arco longo) e armas de monge: bordão, nunchaku, sai e shuriken.'
  ] },
  { name: 'Justiça', rules: [
    'Nunca pode desobedecer à ordem de um superior nem ignorar um pedido de socorro.',
    'Não pode possuir itens mágicos arcanos, ou seja, feitos por conjuradores arcanos.'
  ] },
  { name: 'Magia', rules: ['Só pode ser devoto quem lança magia arcana ou tem alguma habilidade similar a magia, pela classe ou pela raça.'] },
  { name: 'Mares', rules: [
    'As únicas armas permitidas são o tridente, o arpão e a rede.',
    'Só pode usar armaduras de couro e não pode usar escudos.',
    'Se ficar longe do mar por mais de uma semana, perde as habilidades de classe e os poderes concedidos até voltar.'
  ] },
  { name: 'Monstros', rules: [
    'Escolha uma espécie de monstro. Você deve protegê-la, lutar pela supremacia dela e evitar que tenha contato com outras criaturas.',
    'Humanos e outros seres civilizados precisam abandonar o antigo modo de vida e adotar a cultura dessa espécie.',
    'Só pode usar as armas e armaduras que essa espécie usa. Se ela não usa nenhuma, você também não usa.'
  ] },
  { name: 'Morte', rules: [
    'Para subir de nível, você precisa sacrificar, em ritual, um humanoide não Maligno com nível igual ou maior que metade do nível que vai alcançar.',
    ritualVictim,
    ritualLimits
  ] },
  { name: 'Natureza', rules: [
    'Não pode usar armaduras nem escudos de metal. Armadura de couro, só se o animal teve morte natural.',
    'Só pode matar animais selvagens em defesa própria.',
    'Não recupera PV nem PM ao descansar em cidades, exceto na aldeia pela qual é responsável.'
  ] },
  { name: 'Paz', rules: [
    'Deve buscar uma solução pacífica para qualquer conflito, mesmo que passe por provações ou humilhações.',
    'Não pode causar dano com armas nem magias, nem para salvar a própria vida ou a de um companheiro.',
    'Em combate, só pode proteger, ajudar ou curar a si mesmo e aos companheiros. Se a luta for inevitável, só pode fugir, render-se ou aceitar a morte.'
  ] },
  { name: 'Ressurreição', rules: [
    'Não pode matar seres inteligentes (Int 3 ou mais). Pode combatê-los e feri-los.',
    'Ao ressuscitar alguém, você pode receber uma visão com uma missão para essa pessoa. Deve estar presente quando ela despertar e transmitir a mensagem.',
    'Se a pessoa recusar ou abandonar a missão, sofre uma maldição severa. A mais comum é perder 1 PV por hora até virar cinzas, sem poder voltar à vida. Ela interrompe a maldição confessando e pedindo perdão a um clérigo deste reino.'
  ] },
  { name: 'Sol', rules: [
    'Deve cobrir o rosto com máscara, capuz ou trapos. Só pode mostrá-lo ao sumo-sacerdote.',
    'Se outra pessoa vir o seu rosto, você perde as habilidades de classe e os poderes concedidos por 1d6 dias.',
    'Deve doar ao templo metade de todo o ouro que conseguir, em moedas ou objetos.'
  ] },
  { name: 'Traição', rules: [
    'Para subir de nível, você precisa fazer uma cerimônia. A cada nível, escolha entre sacrifício e corrupção do bem.',
    'Sacrifício: mate em ritual um humanoide não Maligno com nível igual ou maior que metade do nível que você vai alcançar. A mesma cerimônia vale para todos os devotos presentes.',
    ritualVictim,
    ritualLimits,
    'Corrupção do bem: faça um ato maligno, julgado pelo mestre. Exemplos: levar uma criatura Bondosa a cometer um ato maligno, fazer uma causa do bem fracassar, fazer um inocente ser condenado por um crime grave ou destruir um item mágico ligado a um reino Bondoso.'
  ] },
  { name: 'Trapaça', rules: [
    'Nunca pode se recusar a participar de um golpe, trapaça ou artimanha. Ainda pode recusar o que contraria a sua tendência.',
    'Todos os dias, deve ter sucesso em um ato furtivo: qualquer coisa que exija um teste de Enganação ou Furtividade.'
  ] },
  { name: 'Trevas', rules: [
    'Durante o dia, deve cobrir o corpo inteiro, sem deixar a pele exposta ao sol.',
    'Se a luz do sol tocar você, mesmo sem querer, perde as habilidades de classe e os poderes concedidos até o próximo anoitecer.'
  ] },
  { name: 'Vida', rules: [
    'Apenas mulheres podem ser devotas, com exceção dos paladinos. A devota precisa ter dado à luz pelo menos uma vez antes de receber os poderes.',
    'Não pode causar nenhum tipo de dano, com armas ou magias.',
    'Em combate, só pode proteger, ajudar ou curar a si mesma e aos companheiros. Diante de um inimigo superior, só pode fugir, render-se ou aceitar a morte.'
  ] }
];
