# Log de atualizações — Tormenta RPG 1.3 para Foundry VTT

Da versão mais nova para a mais antiga. Cada versão traz o que mudou para quem joga; no fim ficam as
[regras decididas pela mesa](#regras-decididas-pela-mesa) e o que [ainda está na mão ou em aberto](#ainda-na-mão-ou-em-aberto).

## 0.8.16 — 31/12/2026

- **Cruzado revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Arma Sagrada:** uma caixinha no cartão de cada arma. Marcada, o dano, a margem e o multiplicador são os da tabela do seu nível; Força, aprimoramentos, encantamentos e talentos continuam. Uma arma por vez, ou duas com Arte da Guerra.
  - **Canalizar Destruição:** o botão ativa, e clicar de novo cancela de graça. O próximo ataque com a Arma Sagrada na mesma rodada soma os dados e gasta o uso. Sem ataque, ele apaga no seu próximo turno e o uso não é gasto. Vale em um ataque por rodada: depois de usar, só volta no próximo turno. Com Força da Convicção, você se cura no mesmo valor.
  - **Armadura Sagrada:** liga e desliga. Ligada, a CA é a da tabela mais o aprimoramento, com Máx DES 0 e sem penalidade. O botão Recuperar PV vale 1 vez por dia, com 0 PV ou menos.
  - **Consagração:** conta as rodadas. No começo de cada turno seu, o chat mostra o dano nos inimigos e a cura dos aliados. Barricada da Fé e os +3m do Passo da Vanguarda entram sozinhos.
  - **Santificação:** ao lançar uma magia pessoal, os PV temporários entram sozinhos. Força na Adversidade guarda o dano do próximo ataque.
  - **Botões:** Decreto Sagrado, Aspecto da Guerra, Inquisidor Incansável, Comando Virtuoso, Barricada Sagrada, Das Cinzas às Cinzas, Momento de Glória e Veredito Final.
  - **Resolução do Cruzado** entra sozinha na Prece de Combate, com a Armadura Sagrada ligada.
- **Metamorfo revisado inteiro**, com o quadro **Forma Selvagem** na aba Ataques.
  - **31 formas:** marque as formas e clique em **Assumir a forma**. CA, ataque, dano, deslocamento, sentidos e armas naturais entram de uma vez e saem ao voltar ao normal. Assumir ou trocar gasta 1 uso; cair inconsciente desfaz. As formas que dependem de outra ficam apagadas até você marcar a outra.
  - **Armas naturais:** Garras, Mordida, Ferrão, Bico e Pancada aparecem em Armas, já com o dano do nível e do tamanho. O chat lembra Veneno, Presas Perfurantes, Ferrão, Peso Pesado e a Fúria Primal.
  - **Botões:** Dilacerar, Constrição, Pisotear, Teia, Investida Aérea, Passar por animal, Instinto Carnívoro, Selvageria do Tigre e Dano da manobra (Selvageria do Touro).
  - **Acerto crítico:** um botão que liga a cura da Regeneração Frenética por 3 rodadas e devolve 1 uso com Garra Atroz.
  - **Selvageria do Lobo** liga sozinha ao assumir, trocar ou ativar uma forma, e conta as rodadas.
  - **Aspecto da Natureza:** o tamanho escolhido agora muda a ficha, só com a parte boa. **Forma Fluida** tem botões para três tamanhos maior ou menor, RD 10/mágica e duas formas permanentes, escolhidas na aba Habilidades.
  - **Instintos Afiados:** Perfeição dos Animais sempre ativa, e um menu para dividir o +5 entre bônus e encantamentos da Forja.
  - **Mente Selvagem:** Intimidação usa Força. A ficha avisa quando há armas, armadura ou magias, mas não bloqueia.
- **Artífice revisado inteiro**, com um quadro próprio na aba Ataques e a aba **Autômato**.
  - **Companheiro Autômato:** escolha a postura e o tamanho, e a ficha calcula PV, CA, ataque, dano, resistências e perícias. Ele tem duas pancadas e ganha ataques extras pelo BBA.
  - **Modificações:** as 26 estão na lista, com preço e pré-requisito. A ficha conta as vagas e corta o preço pela metade a partir do 13º nível. As passivas somam sozinhas; as ativas viram botões, que rolam e contam os usos do dia.
  - **Modo Escudo e Modo Armadura:** ligados, os bônus do autômato entram na sua ficha, no lugar da armadura ou do escudo. Se você já usa uma dessas peças, a ficha pede para tirar antes; equipar outra encerra o modo. O Modo Armadura conta 10 rodadas e mostra o botão **Pancada do Autômato**, com o ataque e o dano dele.
  - **Destruído:** um botão rola 1d4 e deixa você atordoado por essas rodadas. Matriz de Proteção deixa o autômato inativo em vez de destruído, e Ele Vive! dá um segundo contador de PV.
  - **Fabricação:** no Inventário, digite o preço do item e veja o custo em matérias-primas e o tempo. A Forja também mostra isso e avisa quando o bônus passa do que o seu nível permite.
  - **Frasco Escarlate:** escolha a magia de cura e beba, uma vez por dia, sem gastar PM.
  - **Agite Antes de Usar e Eu Testo Minhas Armas:** a caixinha "Usar INT", no cartão da arma, troca os atributos que ela já usa. **Cano Raiado** tem a caixinha "Feita por mim".
  - **Afie Antes de Usar:** gasta os PM e soma o dano na arma até você encerrar. Com INT +3 ou menos, não há bônus. **Oficina de Campo** dá +1 no ataque de uma arma, ou penalidade 1 menor na armadura ou no escudo, por um dia.
  - **A Fraqueza do Aço** virou um botão: +3, +6 ou desligado. Vale também para o autômato e não aparece mais como linha para ligar em Modificadores.
  - **Botões com usos do dia:** Improviso Mágico e Controlar Construtos. O **Homúnculo** dá +4 em Ofício e RD 5, e desliga quando ele não está por perto.
- **Forma Bestial (Metamorfo)** é atributo permanente: agora soma com Astúcia e Resiliência no mesmo atributo.
- **Classes da mesma família:** a aba Progressão avisa quando o personagem mistura classes que não fazem multiclasse entre si, como Druida e Metamorfo.
- **Corrigido:** talentos com o mesmo nome em várias classes eram conferidos pela classe errada e ficavam desligados. Valia para Resiliência Feral, Recomposição Rápida, A Natureza Provê e Elementalista (Metamorfo), Estudos Arcanos (Necromante e Numeromante) e Expansão de Grimório (Numeromante).
- **Corrigido:** a tabela da Arma Sagrada, no texto da habilidade dentro da ficha, ainda mostrava o dano antigo.
- **Textos corrigidos na wiki e no compêndio (Cruzado):** Momento de Glória e Veredito Final dizem que valem uma vez por dia; Solo Santificado cita Consagração; e Das Cinzas às Cinzas diz "de nível 15 ou acima".

## 0.8.15 — 31/12/2026

- **Jogada de ataque nova:** 1d20 + nível do personagem + atributo + os bônus da ficha. O nível entra no lugar de metade do nível e do BBA.
  - Vale para corpo a corpo, à distância e toque, inclusive os das magias, e também para companheiro animal, montaria, lacaio e Servo Elemental, com o nível deles.
  - O BBA agora só conta os ataques extras: um a cada 6. Dano, CA, resistências e CDs não mudaram.
  - A mudança entra sozinha nas fichas prontas. O número fica diferente do que o Roll20 mostra.
- **Arma Sagrada (Cruzado)** com o dano novo no texto do compêndio: 1d8, 1d10, 1d12, 2d8 e 2d10.
- **Textos corrigidos na wiki e no compêndio:** no Paladino, "Imposição de Celestial" tem o mesmo nome em todo lugar, e Queimar os Infiéis cita Curar Pelas Mãos.

## 0.8.14 — 30/12/2026

- **Bardo revisado inteiro**, com o quadro **Músicas** na aba Habilidades.
  - **Cartões:** cada música mostra a ação, o alcance, a duração, a CD e o valor já prontos para o seu nível e o seu estilo.
  - **Usar:** gasta 1 música, rola o dano ou a cura e manda tudo ao chat. A mesma música não sai duas vezes na mesma rodada de combate.
  - **Em mim:** marcado, o efeito também entra na sua ficha, conta as rodadas e sai sozinho, ou no botão Encerrar. Os aliados anotam o deles.
  - **Estilos:** Diva, Metal, Clássico, Velha Guarda e Freestyle mudam os cartões. Vêm no 2º, 9º e 16º nível.
  - **Espíritos da Música:** mostra a ficha do monstro e tem botão Atacar. **Truques do Ofício** abre a lista de truques, arcanos e divinos.
  - **Botões:** Palavras da Criação (junta duas músicas e gasta 1), Ao Alcance da Voz e Bring me to Life.
  - **Somados sozinhos:** Força da Personalidade, Celebridade (+8 com Mestre da Arte), Corda Sublime, Deus Grego e a Iniciativa de Musa Inspiradora. O +5 da Celebridade liga em Modificadores.
  - **Musa Inspiradora:** a caixinha "Atacar com Atuação", na arma, troca o ataque pela Atuação.
  - **Minueto do Viajante e Trovador** dão a música deles fora da conta.
- **Paladino revisado inteiro**, com um quadro próprio na aba Ataques. O reino da divindade já mostra a versão Bondosa ou Maligna.
  - **Golpe Divino:** o botão gasta 1 e vale no próximo ataque corpo a corpo, com Carisma no ataque e o nível de Paladino no dano. Clicar de novo cancela e devolve o uso. O chat mostra quanto veio dele.
  - **Impor de Mãos:** botões para curar você, curar outro e causar dano, com os dados já prontos. Intervenção Divina e Julgamento entram sozinhos.
  - **Imposição de Celestial:** ao usar Impor de Mãos, escolha a condição a remover ou a causar. Em você, ela sai da ficha.
  - **Graça Divina** agora entra nas resistências: Carisma ou o nível de Paladino, o menor.
  - **Poder Sagrado e Campeão dos Deuses:** 1 vez por dia cada, contam 10 rodadas e saem sozinhos. A RD 20 só aparece enquanto dura.
  - **Montaria Sagrada** na aba Montaria, do 5º nível em diante, com o seu nível de Paladino.
  - **Talentos com botão:** Benção da Proteção, Soar de Sinos, Golpes Purificadores, Defensor Ardente, Queimar os Infiéis, Aura de Devoção, Fantasma Santo e Paladino Entre Paladinos.
  - **Somados sozinhos:** Seraphim, durante o Poder Sagrado, e Guardião Celestial, com o escudo equipado.
- **Textos corrigidos na wiki e no compêndio:** Desalmado (Usurpador) cita Absorção; Generosidade Divina e o sopro da Forma Monstruosa (Geomante); a RD em dobro do nível no Geomante, no Druida e no Metamorfo; e, no Bardo, a tabela de Estilo Musical (2º, 9º e 16º), Audiência Cativa (quem passa no teste fica imune) e Panic at the Disco (1,5 metro).

## 0.8.13 — 30/12/2026
- **Numeromante revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Com o item:** já vem ligado. Se desligar, cada magia de Numeromante rola Identificar Magia (CD 15 + nível da magia); se falhar, os PM são gastos mesmo assim.
  - **Germinar Magia** rola o dano duas vezes na mesma mensagem.
  - **Geometria da Magia:** na janela de Lançar, escolha em quantas partes dividir, até o seu modificador de Inteligência. A ficha divide os dados e os bônus, rola cada parte e mostra o alcance, a área e a duração novos. Numa magia que fica ativa, o que ela soma (CA, atributos, resistências, RD, PV temporários) também entra dividido.
  - **Aplicar Constante:** a ficha conta os dados que caíram no máximo e soma na CA até o seu próximo turno, até metade do nível de Numeromante. Com duas magias na rodada, vale o maior.
  - **Ângulo Crescente:** botão com 1, 2 ou 3 usos por dia. Na próxima magia, cada dado no máximo dá 2 PV temporários por 3 rodadas.
  - **Dados do Destino:** o valor do Dado Numeromântico entra nas resistências e sai no seu próximo turno.
  - **Truque das Equações:** se os dados somarem a média ou menos (6d6 = 21), a ficha devolve 1 PM. Se a magia rolar várias vezes, soma tudo e devolve 1 PM só.
  - **Força em Números:** Mísseis Mágicos e Sono entram sozinhas em Conhecidas, sempre prontas e fora da conta, já potencializadas e com alcance ou área ×3 (×4 com Matemática Teórica). O Sono rola quantos níveis dormem.
  - **Equações Taumatológicas:** com Dentro da Curva, todo dado na média ou abaixo vira o máximo.
  - **A 10ª Esfera:** escolha uma das três magias prontas (10 PM) ou crie a sua. Com Dividir para Conquistar ativa, a magia rola 4 vezes, ou 6 com Germinar.
- **Revanche** não liga mais sozinha pelos PV: o jogador liga e desliga em Modificadores.
- **Usurpador revisado inteiro**, com a lista **Essências** na aba Magias.
  - **Criador:** não há compêndio. Você anota o que aprendeu do monstro, com quantos ataques e efeitos quiser. Três começos prontos: ataque, sopro ou área, e passivo ou transformação.
  - **PE** é o PM da classe. O ciclo e o custo saem do ND que você escolher.
  - **Ativar, Usar e Dispensar:** ativar paga os PE e conta a duração. Usar rola o ataque com SAB, o crítico, o dano e a CD.
  - **Efeitos:** o que você anotar (CA, atributos, RD, voo, cura acelerada...) entra na ficha enquanto a essência estiver ativa.
  - **Essência da Metamagia, Surto de Essência e Sifão de Poder** são escolhidos na hora de ativar.
  - **Botões:** Observando, Absorção, Devorar, Desalmado, Conduite, Autofagia e Resistência Lendária.
  - **Somados sozinhos:** Chama Interior, Colheita Sombria, Evolução Essencial, Forma da Alma, Tempos de Mudança e Anátema.
- **Geomante revisado inteiro**, com a **aba Servo** para o Servo Elemental.
  - **Ficha do Servo:** ataque, dano, CA, resistências, perícias, deslocamento e ataques por turno sobem sozinhos com o seu nível de Geomante. Ele recebe tudo o que você tiver equipado, menos a arma. O Bordão do Geomante também entra sozinho.
  - **PV:** o Servo não tem. Metade do dano que ele sofre sai dos seus PV, e quem desconta é você. O botão "Servo invocado" desfaz e invoca.
  - **Ambiente:** escolha num menu. Ele muda o tipo de dano do Servo e a resistência 15 do Camaleão Natural, em você e nele.
  - **1001 Formas e Molde de Argila:** menus com os bônus já somados. O Atirador ganha o botão Atirar.
  - **Magias no Servo:** ao lançar uma magia pessoal, marque "No Servo Elemental" e o bônus vai para ele. Numa magia de toque, marque "Pelo ataque do Servo": ela vai junto do golpe, sem outra jogada de ataque.
  - **Surto da Natureza, Forma Pura e Domínio dos Elementos** têm botões, gastam os PM e contam as rodadas. Na Forma Pura há um botão para cada elemento.
  - **Talentos somados sozinhos:** Forças da Natureza, Duro como Pedra, Partir Montanhas, Ao Alcance da Mão, Fúria das Estações, Per Aspera Ad Astra e Forma Pura Ascendida. Generosidade Arcana diz no chat quanto o dano diminui, e Cuidado da Natureza desfaz o Servo uma vez por dia.
  - **Benção da Natureza:** 5 lugares na aba Progressão, só com magias divinas pessoais até o 6º ciclo. Entram como Arcanas, fora da sua conta.
  - **A 10ª Esfera:** Elemental Gêmeo põe a pancada do Servo na sua aba Ataques, e Forma Monstruosa vale em você ou nele, com o botão Sopro.
- **Corrigido:** os talentos do Geomante apareciam como "sem o pré-requisito" e ficavam desligados, porque pedem nível de Naturalista.
- **Corrigido:** Cálculos Rápidos não baixava o custo de Germinar Magia, e Juros Compostos não baixava o dos metamágicos.

## 0.8.12 — 30/12/2026
- **Clérigo revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Canalizar Energia:** o botão rola os dados do seu nível e conta os usos do dia. O chat mostra uma rolagem só, que vale para a cura e para o dano, e a CD de Vontade. Cada um soma na própria ficha. A energia segue o reino da sua divindade.
  - **Divina Comédia:** Exorcismo Final, Baixa do Soldado ou os dois, conforme a divindade, com CD e nível máximo do alvo. Gasta um uso de Canalizar. Detectar Mortos-Vivos fica à vontade.
  - **Com o símbolo:** já vem ligado. Se desligar, cada magia de Clérigo rola Religião (CD 15 + nível da magia) no chat; se falhar, os PM são gastos mesmo assim.
  - **A Fé move Montanhas** e **Apostolização** têm botão e 3 usos por dia. A Apostolização conta as 10 rodadas.
  - **A última ceia:** o botão cria a linha da magia na aba Magias. Você monta com o mestre, e ela sai uma vez por dia, sem preparar.
  - **De Corpo e Alma:** segundo Canalizar na rodada, com metade dos dados. Gasta outro uso.
  - **Infusão de Glória** sobe um dado por rodada seguida, até 3, e desce um por rodada parada. **Banhado na Glória** não gasta uso e vai a 18m.
  - **Graças de Dante** e **Apatia para os Mortos:** escreva o ND do morto-vivo e ligue o botão.
  - **Os Infernos de Dante:** cada Divina Comédia já solta um Canalizar de 9m, sem gastar outro uso.
  - **Na janela de Lançar:** Roda do Destino, Evangelismo, Piedade dos Anjos (os PV temporários entram e saem sozinhos) e Cura Gentil.
  - **Luz e Trevas:** escolha Corrupção ou Salvação no quadro; a metade do valor aparece no chat, uma vez por rodada.
  - **Contra o mesmo Inimigo:** o +4 também vai para a ficha dos aliados marcados no mapa.
  - **Outros com botão:** Palavras da Vida, Expulsar/Fascinar Mortos-Vivos e Luz da Alvorada/Ocaso.
- **Druida revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Forma Selvagem:** marque as formas, até o limite do nível, e clique em Assumir a forma. Gasta um uso e liga tudo de uma vez. Trocar as formas gasta outro uso; voltar ao normal não gasta. Ficar inconsciente desfaz a forma.
  - **Equipamento na forma:** armas, armadura, escudo, cajados e varinhas são absorvidos e param de valer. Os acessórios mágicos continuam.
  - **Armas naturais:** garras, mordida e pancada entram sozinhas em Armas, com o dado do nível e do tamanho, e saem com a forma.
  - **Astúcia em Sabedoria** sobe a CD e o dano, mas não os PM nem os usos por dia.
  - **Magias na forma:** antes do 5º nível a ficha avisa que você não pode. Depois, a CD +2 do Sítio Sagrado e a Balança Natural entram sozinhas, e o dano pode virar físico na janela de Lançar.
  - **Forma Elemental** (Elementalista): Água, Ar, Fogo ou Terra, com RD, imunidades, deslocamento e os efeitos escritos no quadro. Junto com Planta, ficam as duas pancadas de dano maior.
  - **Regeneração Selvagem** cura no começo do seu turno por 3 rodadas e soma com a cura acelerada que você lançou em si. Com **Recomposição**, na forma, a cura entra toda de uma vez.
  - **Companheiro animal:** o vínculo com a Natureza abre a aba Companheiro, com o dano, as ações e os talentos do Druida. Com Avatar dos Deuses, um botão leva as suas formas para ele.
  - **Convocar Espíritos** cria a linha da magia na aba Magias, como A última ceia.
  - **Com botão:** Recomposição Rápida, Resiliência Feral, Líder da Matilha, Teia, Empatia Selvagem e Enganação para passar por animal.
  - **Sempre ligado:** os três efeitos do Coração Selvagem. Não somam com Perfeição dos Animais.
- **Necromante revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Foice Negra** (Guerreiro): entra sozinha em Armas, com INT no ataque e no dano e bônus mágico de +1 a +5 pelo nível de Necromante.
  - **Campo Valor:** guarda o dano do seu último ataque ou magia, e você pode corrigir. Ao lado, os botões **Cura da foice**, **Colheita Sombria** (vira PV temporários) e **Purgatório** (vira cura e gasta o uso do dia).
  - **Lacaio morto-vivo** (Comandante): ganha a aba Lacaio, com PV, ataques, perícias, evolução e equipamento simples: CA da armadura e do escudo e uma arma. O dano dele também vai para o campo Valor.
  - **Com o item:** já vem ligado. Se desligar, cada magia de Necromante rola Identificar Magia (CD 15 + nível da magia); se falhar, os PM são gastos mesmo assim.
  - **Armadura de Ossos** e **Lâmina Profana** têm botão e custam 1 PM. **Duro de Matar** conta 1, 2 ou 3 usos por dia.
  - **Peste Sanguínea:** o chat das magias de Necromancia mostra o teste. Escreva quantas criaturas falharam e clique em Começar: a ficha rola o dano de todas no começo dos seus turnos, por 10 rodadas, e soma em PV temporários.
  - **Horda Cinzenta:** as três magias entram sozinhas em Conhecidas, sempre prontas e fora da conta. O quadro mostra o limite de mortos-vivos.
  - **Exército dos Mortos** soma no lacaio, com um campo para quantos mortos-vivos estão adjacentes a ele.
  - **Golpe do Flagelo** libera armadura leve. **Proteção Positiva** dá imunidade a níveis negativos.
  - **Fogo Amigo Maior:** mostra quantas criaturas cabem e guarda os nomes.
  - **A 10ª Esfera:** escolha uma das três magias prontas (10 PM) ou crie a sua. Sai uma vez por dia, sem preparar.
  - **Lich:** voo 18m, RD 15/mágica, imunidades, toque paralisante, aura de medo e +1d8+5 nos ataques naturais.
  - **Comandar a Horda:** opção "em um lacaio" na janela de Lançar, com a duração dobrada de graça.
- **Cronomante revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Roubar Segundos:** na janela de Lançar, escolha quantas criaturas a magia afeta, sem contar você nem quem já está com outra magia sua. Cada uma dá +1 em CA e +2 em Iniciativa, até metade do seu nível de Cronomante em cada bônus. Entra e sai sozinho, junto com a magia. Antes era um +1 e +2 fixo, ligado à mão.
  - **Regra de Três:** a ficha conta as magias da rodada e já marca o desconto na terceira. Passar turno ou o combate do Foundry recomeça a conta.
  - **Com o item:** já vem ligado. Se desligar, cada magia de Cronomante rola Identificar Magia (CD 15 + nível da magia); se falhar, os PM são gastos mesmo assim.
  - **Piscadela:** o botão gasta 1 PM e rola a Iniciativa, para comparar com a jogada de ataque.
  - **Inversão** e **Mais uma Vez** contam 1, 2 ou 3 usos por dia. Do 12º nível em diante, a ficha anota os seus PV no começo do turno e a Inversão devolve o que você perdeu. Os PV temporários de Mais uma Vez entram no seu próximo turno e saem no seguinte.
  - **Paradoxos:** rola de novo a última magia que você lançou, sem gastar PM. Vale o segundo resultado.
  - **Congelamento Atemporal** e **Explosão Controlada:** opção na janela de Lançar. Os dados rolam na hora, e o chat lembra que o efeito vem depois.
  - **Controle de Grupo** e **Colapso Temporal:** Lentidão, Velocidade e Parar o Tempo entram sozinhas em Conhecidas, sempre prontas e fora da conta. Com o Colapso, Parar o Tempo dura 5 rodadas e não aceita Estender Magia.
  - **Exílio Cósmico** enche os PV. **Renascimento Regenerativo** enche PV, PM e usos do dia. Os dois voltam no descanso longo, com o aviso de que só valem uma vez por semana.
  - **A 10ª Esfera:** escolha uma das três magias prontas (10 PM) ou crie a sua. Sai uma vez por dia, sem preparar.
- **Corrigido:** Velocidade do Pensamento não somava na Iniciativa, e Pense Rápido não baixava o custo de Acelerar Magia.
- **Usos por dia, em todas as classes:** bônus de magia, de item ou temporário no atributo não dão mais usos. Antes, só o Druida seguia essa regra.
- **Corrigido:** o Ritual do Lich derrubava os PV. Agora são 24 + 6 por nível seguinte, no lugar dos da classe.
- **Corrigido:** o Necronomicon pedia as cinco magias em dois lugares. Ficou só a lista de magias conhecidas; o que estava escrito nos campos antigos deixa de aparecer.
- **Curar na aba Parâmetros:** escreva quantos PV recuperou e clique em Curar. Soma nos PV e para no máximo.
- **PV temporário** ganhou uma linha própria debaixo dos PV, com barra e o limite (metade dos PV máximos).
- **Barra do token:** o dano (por exemplo, -10) gasta primeiro os PV temporários, e a cura (+10) para no máximo.
- **Corrigido:** Expulsar/Fascinar Mortos-Vivos e Luz da Alvorada/Ocaso ficavam bloqueados para todo Clérigo.
- **Corrigido:** Santuário Ancestral dava a segunda concentração também a quem tem vínculo com a Natureza, e Convocar Espíritos mostrava um pedaço da lista de formas.

## 0.8.11 — 30/12/2026
- **A ficha não pergunta mais se o ataque acertou**, em nenhuma classe. Você liga um botão, os bônus entram e ficam até você desligar.
  - **Samurai:** Ossos da Montanha e Sabedoria das Eras já entram em uso por 3 rodadas depois do ataque. Errou? Clique em Encerrar.
  - **Monge:** os Ensinamentos que valem "se causar dano" ficam à mão até o fim da rodada, com um botão para o efeito (Derrubar, Curar PV, Curar habilidade). O desconto do Chute do Sol Nascente já entra.
- **Ladino revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Ataque Furtivo:** ligue no quadro e ataque. Continua ligado até você desligar ou o combate acabar. Os dados entram no Extra e não multiplicam no crítico; o nível somado a partir do 11º entra no golpe e multiplica.
  - **Limite por rodada:** um furtivo, dois no 11º, quatro com Assassino Frontal. O quadro e o chat mostram o limite; quem conta é você.
  - **Golpe Incapacitante:** você escolhe o efeito ao ligar o furtivo e o chat mostra a penalidade e a duração.
  - **Furtivo Improvisado:** 3 por dia (6 com Assassino Frontal). O uso se gasta ao atacar.
  - **Negócios do Submundo:** escolha a magia numa lista com busca. Ela entra em Magias ativas com os bônus, na versão básica, sem concentração e com a duração original. Trapaceiro Arcano troca a lista e mostra a CD; Campeão do Submundo leva o efeito aos aliados marcados no mapa, uma vez por dia para cada um.
  - **Rolar os Dados:** rola de novo o último ataque, perícia ou resistência e mostra os dois. Se o crítico mudar, mostra também o novo dano do golpe.
  - **Fintar** e **Truque do Chapéu** têm botão, e o efeito já entra; se falhar, clique em Encerrar. Sorria e Faça sua Sorte valem até o fim da próxima rodada.
  - **Perícias:** botão **10** ao lado das 6 perícias da Maestria. O Mestre de Tudo dá INT +4, treino em todas, o nível inteiro e o botão **15**.
  - **Sentir Armadilhas** entra desligado em Modificadores (+2 até +10, como na tabela da classe).
  - **Outros talentos que passaram a funcionar:** Rolamento Defensivo, Dados Marcados, Sombra, Ácido como meu Humor, Sanguinário e Sobre o véu da Noite. Oportunista virou um botão só no quadro, no lugar das três linhas em Modificadores.
  - **Espada da Sutileza:** o +1 vira +4 sozinho no ataque furtivo.
- **Ninja revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Instrumentos Mortais:** com arma simples e com as nove da lista, a Inteligência entra sozinha no ataque quando for maior. O dano não muda.
  - **Esquiva Engenhosa** soma na CA (Inteligência ou nível, o menor) e desliga com armadura média ou pesada.
  - **Truques:** escolha os do dia na aba Habilidades e use no quadro. A ficha conta os usos, mostra a ação que gastam e, no combate do Foundry, só deixa usar um por rodada. Os 15 truques têm rolagem ou efeito: a Rajada faz os três ataques, a Ilusão dos Espelhos dá CA +8 até três erros, a Pipa dá voo, e assim por diante.
  - **Golpe Ninja:** marque e ataque: +4 no ataque e +1 de dano por nível. Derrubou o inimigo? O botão Derrubei devolve um uso de truque.
  - **Demônio Ninja:** com 0 PV ou menos aparece o botão: fica com 1 PV e libera dois truques diferentes, que gastam usos.
  - **Sentir Armadilhas** entra desligado em Modificadores: +2 no 7º, +4 no 11º, +6 no 15º e +8 no 19º, como no texto.
  - **Premeditado** liga sozinho depois de um truque, no lugar das linhas em Modificadores: +2, ou +4 com Instrumento Mortal, no próximo ataque corpo a corpo da rodada.
  - **Táticas do Clã** e **Kyudan** entram na ficha dos aliados marcados no mapa.
  - **Outros talentos que passaram a funcionar:** Truque do Tronco, Manto das Sombras, Elusivo, Técnicas Sombrias, Símbolos da Morte, Tempestade de Shurikens, Encontrar Fraqueza, Truque das Facas, Espelhos e Fumaça, Mestre Arsenal, Mestre das Sombras e Hierarquia do Clã.
- **Ranger revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Alvo:** marque Fora da lista, Presa ou Presa riscada. Sentidos Aguçados, Benção da Caça, Temido, Conjurador Selvagem e o Troféu se ajustam sozinhos.
  - **No meu terreno:** liga o Caminho do Caçador na CA e nas resistências, a cura da Provisão e o desconto de Revisar Recursos.
  - **Lista de Presas:** dez vagas. Riscar uma presa abre a vaga para outra criatura, e a riscada continua valendo para sempre.
  - **Escolas:** Lobo e Gato têm botão com 2 usos por dia; no Gato, o ataque que acertar o alvo estudado é crítico. Os três metamágicos do Grifo aparecem na janela de Lançar, sem custo de PM, 2 vezes por dia. A ficha confere a armadura que cada escola pede.
  - **Armadilhas** e **Uso de Ervas** têm botão, com os usos do dia.
  - **Mordida do Mangusto:** 1d8 no primeiro ataque do combate contra uma presa. Depois rola 1d8 a cada turno até você marcar que ela parou. Se errou o ataque, o botão Vale no próximo acerto recomeça.
  - **Forma de Sangue:** um botão liga tudo por 1 minuto, com Anti-Criatura V. Quando acaba, você fica inconsciente até o seu próximo turno.
  - **Caçada Incansável:** +10 na CA e nas resistências em qualquer terreno. Caminhar no Vento liga e desliga quando quiser.
  - **Regras de Combate**, para quem focou nas presas: a margem da Benção da Caça dobra, e a margem e o multiplicador do Temido também.
  - **Outros que passaram a funcionar:** Lista de Vítimas, Resistência Natural, Grupo de Caça (entra na ficha dos aliados marcados no mapa), Tocado pela Caça, Riscar as Presas e Troféu do Caçador.
- **Aba Companheiro**, entre Ataques e Habilidades, só para quem tem um companheiro. O número ao lado do nome da aba mostra quantas escolhas faltam. Por enquanto serve ao Ranger com o vínculo com a natureza: PV, CA, ataques, atributos, resistências, perícias, habilidades com o texto da regra e a evolução nível a nível. Ele sobe junto com você e volta com todos os PV no descanso longo.
- **Cavaleiro revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Montado, Flanqueando e 2 aliados adjacentes:** marque o que está valendo e os bônus se ajustam. Flanquear dá +2 corpo a corpo, ou +4 com Sem Trégua.
  - **Sem Trégua:** um botão soma 1d6, 2d6 ou 3d6 ao seu dano corpo a corpo enquanto estiver ligado. Valem no primeiro acerto da rodada. Avise o aliado que flanqueia com você: ele rola os dados dele.
  - **Orgulho do Cavaleiro:** cada efeito tem botão, gasta o uso do dia e mostra a CD. Duelo e Integridade somam sozinhos; Confiança e Glória entram na ficha dos aliados marcados no mapa; Sangue Azul cura; Resolução rola de novo a resistência que falhou, com +4, uma vez por dia para cada um.
  - **Em Formação:** só o efeito chamado Orgulho vira ação livre, uma vez por rodada.
  - **Debaixo da mesma Bandeira:** a Iniciativa soma os aliados no combate, até o seu bônus de Carisma. No combate do Foundry a ficha conta sozinha, e você pode corrigir.
  - **Entre a Cruz e a Espada:** o Lorde Guerreiro recebe os PV de Guerreiro desde o 1º nível. O Lorde Governante repete a perícia e lança a magia divina escolhida sem gastar PM. Os 6 pontos do 20º nível são escolhidos na aba Habilidades.
  - **Aliados** (Alta Ordem e Grupo de Apoio): escolha os cinco Veteranos e o Mestre, e chame quem está ajudando. O limite é pelo Carisma: 1 aliado com 10 a 15, 2 com 16 a 19 e 3 com 20 ou mais. Com 9 ou menos, nenhum.
  - **Talentos que passaram a funcionar:** todos os 15. Formação Inquebrável conta o uso do dia; a soma dos PV fica com vocês.
- **Aba Montaria**, a mesma da aba Companheiro, para a Montaria Real do Cavaleiro. Ela tem o seu nível de Cavaleiro e o seu tamanho, como a do Paladino, e ganha metade dos seus PV a partir do 10º nível. A segunda montaria do Campeão Equestre tem os PV à parte.
- **Corrigido:** arma com dois dados na tabela, como a Kusari-gama (1d6/1d4), dividia um dado pelo outro. Agora rola o primeiro.
- **Evasão** (Ladino, Ninja e Monge): o teste de Reflexos lembra dela no chat, menos com armadura média ou pesada.
- **Duas armas:** com a Escola de Duas Armas, do Guerreiro, a conta de ataques por turno aceita duas armas de uma mão. A outra mão, sem o talento Aprimorado, não leva o furtivo.
- **Corrigido:** habilidades com o nome parecido tomavam o lugar uma da outra. O Ladino perdia a linha Ataque Furtivo ou a do Improvisado do 12º nível em diante; o Bárbaro perdia Fúria e Esquiva Sobrenatural em alguns níveis.

## 0.8.10 — 30/12/2026
- **Magias em aliados:** marque os personagens no mapa (tecla T) e lance. A magia entra sozinha na ficha deles, com os bônus, e o chat avisa quem recebeu.
  - A concentração, o teste para manter e as rodadas ficam só com quem lançou. Quando a magia acaba ou é encerrada, sai de todas as fichas.
  - Quem recebeu vê "de Fulano" e as rodadas que faltam, e pode clicar em **Tirar** para remover só da própria ficha.
  - Para valer também em você, marque o seu token junto. Bênção, Oração e Campo de Energia em Massa já incluem você.
  - Esqueceu de marcar? O botão **Usar alvos do mapa**, no quadro Magias ativas, troca os alvos depois.
  - O atributo de Aprimorar Atributo e o elemento de Arma Elemental são escolhidos por quem lançou; a arma, por quem recebeu.
  - Vale para fichas de personagem. A ficha não confere distância nem número de alvos. Quem mexe nas fichas é o mestre conectado ou, sem ele, o dono de cada uma; quem estava fora recebe ao entrar.
- **Mais magias com efeito automático:** Campo de Energia (30, 50 ou 70 PV temporários), Voo, Forma Gasosa e Patas de Aranha (deslocamento em Parâmetros), Levitação (−2 no ataque), Proteção contra a Morte e Proteção Contra Raios (imunidades), Elmo Glorioso (com a escolha da habilidade).
  - Orientação, Instante de Presciência e os +15 de Visão Suprema entram desligados em Modificadores, para ligar na hora da rolagem.
  - Nublar, Deslocamento, Escudo Entrópico e Imunidade a Magia mostram o efeito no quadro, como lembrete.
- **Artífice:** o texto de Infundir Magias agora diz que infusões não são magias de concentração, como no site. A ficha já funcionava assim.

## 0.8.9 — 29/12/2026
- **Monge revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Ataque Desarmado** entra sozinho em Ataques, com o dado do nível (1d6 até 2d8), e usa Destreza para acertar quando ela é melhor. Quem tem só o talento Ataque Desarmado Aprimorado também recebe a linha.
  - **Chi e Ensinamentos:** todos os Ensinamentos do seu nível já aparecem, com o custo. Foco Espiritual desconta 1 por vez que o Ensinamento foi escolhido.
  - **Um Ensinamento por rodada** (dois diferentes com Armamentos da Ordem). O que vale "se causar dano" fica preparado; depois do ataque a ficha pergunta se causou. Se não, ele serve para os outros ataques da mesma rodada.
  - **Efeitos prontos:** Investida do Touro rola a manobra de derrubar, Chute do Sol Nascente desconta 1 do próximo, Rajada de Golpes já ataca, Punho do Tigre Branco cura, Olho do Tigre cura 1d6 de uma habilidade, Garras do Dragão e Explosão de Chi duram até o fim do combate.
  - **Força Interior** liga a RE sozinha depois de um Ensinamento. Integridade Corporal, Meditação Guiada e Sentir o Chi têm botão.
  - **Talentos que passaram a funcionar:** Expelir a Dor, Alta Tolerância, Voe como uma Borboleta, Karma Bom, Ao Chão, Ferroe como Abelha, Movimentos Contínuos, Imobilização, Lutador Elusivo, Toque Místico, Ascenção, Armamentos da Ordem, Auto-Perfeição, Golpes da Tempestade e Ataque Atordoante. Guia das Nuvens e Ponte Espiritual contam o uso do dia.
  - **Amuleto dos punhos poderosos** soma sozinho no ataque desarmado e nas armas naturais. **Cinto do monge** vale sozinho no dano e na CA, também para quem não é Monge.
- **Magias conferidas com os livros.** 98 correções de duração, alcance, alvo, escola, resistência e texto em 80 magias, já no site e nos compêndios.
- **Concentração.** 170 magias passaram a ser de concentração. A ficha mostra a duração nova e a **Duração original**, que é a que vale para Estender Magia e para as magias que o Artífice pode aprender. Voo continua com 1 minuto, sem concentração.
  - As magias que já estão na sua ficha se atualizam sozinhas; o que você editou à mão fica como está.
- **Magias ativas**, no alto da aba Magias: ao lançar, a magia que dura entra na lista com as rodadas que faltam e conta no começo do seu turno.
  - **Uma concentração por vez.** Se já houver outra, a ficha pergunta antes de gastar os PM. O talento Dupla Concentração permite duas ao mesmo tempo, com um teste para cada; Controle de Grupo, Santuário Ancestral e Dualidade dos Elementos também dão a vaga a mais.
  - **Sofreu dano:** ao lado da magia fica escrito o teste para manter, por exemplo "Vontade CD 12 para manter" (10 + 2 × o ciclo). Se falhar, clique em Encerrar.
  - **Artífice:** infusões usam a duração original e não ocupam a concentração.
  - Magias de 1 hora ou mais ficam na lista sem contar rodadas. O descanso longo encerra as que não duram dias.
  - **Os bônus entram e saem com a magia:** CA, ataque, dano, resistências, atributos, perícias, deslocamento, RD, RE, imunidades, PV temporários e cura acelerada. Entre magias vale o maior bônus; Armadura Arcana soma com as outras.
  - **Em mim:** desmarque quando lançar em outra pessoa. Você conta como seu próprio aliado (Bênção, Oração). Magias de vários alvos entram desmarcadas: marque se você for um deles. Magias de arma pedem a arma; Aprimorar Atributo, o atributo; Arma Elemental, o elemento.
  - O que só vale numa situação (contra medo, para saltar) entra desligado em Modificadores.
- **Turnos contados sozinhos.** Com o combate iniciado no Foundry, a ficha conta uma rodada no começo do turno do personagem: fúria e a cura dela, Kiai, técnicas, Bloqueio de Escudo, Investida do Touro, Força Interior, Meditação Guiada, Armamentos da Ordem e Defender.
  - Precisa do mestre conectado. Voltar um turno não conta de novo, e quem foi pulado também conta.
  - Ao encerrar o combate, termina o que durava até o fim dele.
  - Sem combate no Foundry, o botão **Passar turno** aparece na aba Ataques quando há algo contando.
- **Aba Ataques mais limpa.** Golpes, gritos, técnicas, Ensinamentos e habilidades ficam recolhidos numa linha, com a quantidade e a reserva: clique para abrir. Nas armas, o que já foi somado está em Conta, e um "!" em Editar avisa do talento de arma sem marcar.
- **Aba Regras**, nova: atalhos para a Wiki com ataques, ações, manobras, situações e todas as condições.
- **Condições na aba Parâmetros:** todas numa lista no fim da aba. Clique para marcar: soma as penalidades e aparece no token, e vice-versa.
- **Ataques por turno** na aba Ataques: quantos o BBA dá, com arma natural e com duas armas. Pare o mouse para ver a conta.
- **Botão 2ª mão** nas armas leves e no ataque desarmado: o ataque extra de Combater com Duas Armas, só com o dado da arma. Com o talento Aprimorado ele some, porque o ataque normal já vale.
- **Defender** virou botão na aba Ataques, para qualquer personagem: +4 na CA e em Reflexos, com um escudo no token. Em combate, sai quando chega a sua vez.
- **Samurai revisado inteiro**, com um quadro próprio na aba Ataques.
  - **Armas Ancestrais:** escolha as três num menu e elas entram na ficha, mágicas. O bônus sobe sozinho de +1 a +5 (+10 e cinco armas com Um com os Ancestrais). Dá para mudar o nome delas.
  - **Técnicas do Bushido:** cada botão gasta a energia e faz o efeito. Ossos da Montanha, Sabedoria das Eras e Ventos de Aço ficam preparadas para o próximo ataque; Golpe do Desarme, Ataque do Vácuo e Garra do Dragão já atacam com a arma escolhida.
  - **Uma técnica por rodada** em combate (cinco diferentes com União do Corpo e Espada). Repouso da Lâmina cura sozinho.
  - A duração do Kiai e das técnicas conta por turno e desliga o que acabou.
  - **Andorinha Reversa** tem uma caixa de ataque só dela: um clique na arma e o dano final já sai três vezes, depois do crítico. Se errar, ataca de novo sem gastar. **O Tempo Fica Parado** rola os seis ataques numa mensagem só, e depois os outros seis.
  - **Usos por dia contados:** Refletir, Grito de Kiai, Decisão dos Ancestrais, Sombra do Relâmpago e Fluir as Emoções. Decisão soma no próximo teste de perícia e desliga sozinha.
  - **Sabedoria** soma sozinha em Intimidação (Olhar Assustador) e na Iniciativa (Clareza de Batalha).
  - **Talentos que passaram a funcionar:** Julgamento de Honra, Virtude de Honra, Foco, Respingos no Lago, Movimentos Lentos, Água sob a Ponte, Golpe Racha-Pedra, Um com os Ancestrais e Lâmina Cega.
- **Bárbaro revisado inteiro.**
  - **Entrar em fúria** é um botão só, na aba Ataques: gasta o uso do dia, liga Força, Constituição e CA e conta as rodadas. Fúria Maior, Fúria Poderosa e Superar Limites entram no bônus e na duração, e Controle de Raiva nos usos por dia.
  - Cada turno conta a duração e aplica a cura de Regeneração Raivosa e Cicatrizar. No fim, a fúria desliga tudo e deixa Fatigado (até o 16º nível).
  - **Gritos** na aba Ataques: só funcionam em fúria e gastam rodadas dela. Finalizar fica preparado; Súplica de Proteção e Alcançar os Céus ligam e desligam sozinhos; Urro da Vida soma os PV temporários (acumulam até metade dos PV máximos, como no site); Vingança ataca; Dilacerar rola a arma secundária; Sanguinolência soma o dano do último crítico; os outros saem com CD e valores prontos.
  - **Passaram a funcionar:** Alma de Bronze, Frenesi, Massacrar, Transe de Batalha (sobe a cada ataque), Mão dos Titãs, Imparável (tira as condições do personagem), Voracidade (marque "Arma secundária" em Editar) e o uso diário de Banner do Conquistador, Brado de Batalha e Liderar o Bando.
  - **Pele de Aço** aparece como RD/Aço Rubi, numa linha própria.
- **Machado Glorioso (Tauron)** causa 1d12 + 1d4 (adamante), como no site; antes rolava 2d8.
- **Quem nunca fica desprevenido** (Bárbaro, Ladino e Samurai, com a habilidade) não perde mais 4 de CA com essa condição.
- Habilidades com uso por dia avisam quando o uso acabou, em vez de sair no chat assim mesmo.
- **Guerreiro revisado inteiro**, o primeiro da revisão classe por classe. Cada classe revisada ganha um teste próprio, do 1º ao 20º nível.
- **Golpe preparado.** Usar um golpe de "próximo ataque" gasta a energia e o deixa preparado; o próximo Atacar já sai com o bônus, os dados, a margem ou a CD dele. Dá para cancelar e receber a energia de volta.
  - Os golpes aparecem na aba Ataques, com o custo e a energia que resta. Dá para juntar quantos golpes quiser no mesmo ataque, enquanto houver energia; o mesmo golpe, uma vez por rodada.
  - A ficha confere o tipo da arma: um golpe de esmagamento não entra na espada e continua preparado para a arma certa. Arma com nome próprio, que a ficha não conhece, aceita qualquer golpe.
  - Investida do Touro fica à parte e soma com o golpe: dura até você encerrar, e um botão diz se o próximo ataque é uma investida.
  - Aparar e Ripostar já rolam a jogada de ataque com a arma escolhida.
  - Bloqueio de Escudo liga os +4 de CA; Encerrar desliga.
- **Posturas e golpes somam com o Treinamento de Armas e entre si.** Antes o bônus de ataque da postura sumia.
- **Posturas:** Espírito Tenaz conta as rodadas do dia e cura; Base Heroica rola o dado e guarda o tamanho dele; Hálito Elemental tem escolha de elemento e dá 1d6 nos golpes; Base Selvagem tem linha para ligar em Modificadores.
- **Grupos de armas:** as armas dos grupos escolhidos no Treinamento de Armas e no Irmão das Armas recebem o bônus sozinhas. Arma com nome próprio ou sem grupo continua com a caixa em Editar.
- **Passaram a funcionar:** Soldado Veterano, Vanguarda, Equipamento Padronizado, Irmão das Armas, Vitória Absoluta, Máquina de Guerra (contador na aba Ataques), Ignorar a Dor (mostra o valor), Escola a Distância e Escola das Duas Mãos.
- **Revanche e Vitória Absoluta** ligam e desligam sozinhas conforme os PV.
- **Morrer pela Lâmina** conta o uso por dia.

## 0.8.8 — 29/12/2026
- **Descrição dos itens inteira no Inventário.** Antes entrava só a primeira linha, cortada em 250 letras. Armas e armaduras agora trazem também propriedades, tipo de dano e preço.
  - Itens que já estão na ficha são corrigidos ao abri-la. Descrição que você escreveu ou mudou fica como está.
  - Em "À mão" o texto aparece resumido: clique para ler tudo. Ao usar um item com texto longo, ele vai recolhido para o chat.

## 0.8.7 — 29/12/2026
- **Aba Ataques refeita.** No topo ficam corpo a corpo, à distância, toque e toque à distância: clique para rolar. "Contas, atributos e bônus temporários" abre o que entrou em cada um.
  - Quem tem magia de toque vê também o bônus dela no quadro ("magias +13"), que usa o atributo do conjurador. Pare o mouse para ver magia por magia.
  - Cada arma tem um cartão com ataque, dano e crítico já somados, iguais aos da rolagem, e o botão Atacar. "Conta" mostra de onde vem cada número.
  - Munição, dano extra, forma e situações de arma mágica ficam à vista. Talentos da arma, Acuidade, dados da arma e texto da macro ficam em Editar.
  - O cartão avisa quando você tem talento de arma e nenhum está marcado nela.

## 0.8.6 — 29/12/2026
- **Aba Progressão refeita, em passos.** À esquerda ficam Raça, cada classe, Perícias, Devoto e Níveis, com o número do que falta em cada um. À direita aparece só o passo aberto, e um botão leva ao próximo com escolha a fazer.
  - No topo: nível, classes, quanto já foi escolhido, classe de prestígio, "Só o que falta" e o tema.
  - Os talentos e o +1 em atributo de todos os níveis ficam numa lista única, do 1º nível ao atual.
  - Avisos de pré-requisito e talentos sem vaga foram para o passo Conferir.
  - Os avisos do topo da ficha abrem direto o passo certo. As perícias que ainda dá para treinar agora entram na conta do que falta.
- **Aba Parâmetros refeita.** PV, CA, Fortitude, Reflexo e Vontade ficam numa faixa no topo. Clique na resistência para rolar; "Contas, atributos e bônus temporários" abre o que entrou em cada valor.
  - **Perícias e defesa:** numa tela só. Perícias à esquerda, com o total no botão que rola (pare o mouse nela para ver a conta). À direita, armadura e escudo, deslocamentos, RD, RE, imunidades e as especialidades de Atuação, Conhecimento e Ofício, já com o bônus de cada uma.
  - **Modificadores:** separados pelo que mudam (atributos, ataque e dano, defesa, PV e PM, perícias), com busca e filtros. Os que vêm de talento, raça, item ou condição aparecem como texto: o valor deles acompanha a ficha.
- **Aba Personagem refeita.** Nome, nível, experiência e pontos de ação no topo; dados pessoais logo abaixo.
  - Cada atributo tem um quadro: clique nele para rolar o teste. Embaixo aparece de onde vem cada bônus (raça, níveis pares, itens, talentos).
  - Classes mostram os PV de cada uma e o total. Itens mágicos mostram quantos estão em uso e o seu limite.
- **A aba Configurações saiu.** O tema claro ou escuro agora fica no topo da aba Progressão. A opção antiga "Tema cinza" foi retirada.
- **Aba Inventário refeita**, no mesmo visual das abas Magias e Habilidades.
  - No topo: dinheiro, carga com barra (avisa quando fica pesada ou passa do máximo) e quantos itens mágicos você está usando.
  - **À mão** mostra o que se usa na mesa: itens equipados, varinhas, cajados e consumíveis. **Tudo** é a lista completa por tipo, com busca e filtros.
  - Arma equipada tem botão Atacar ali mesmo. Quantidade muda com − e +, e Usar desconta um.
  - O balão mostra o item no chat sem gastar. Nome, peso e descrição ficam em Editar.
- **Forja de itens de poder**: varinha, cajado, orbe, cetro ou símbolo sagrado, com bônus mágico, Arcano, Focalizador e Magia Poderosa.
  - Equipado, o bônus direto soma na CD, no ataque e no dano das magias. Não ocupa vaga de item mágico, e entre itens vale o maior.
  - Arcano e Focalizador valem sozinhos na escola escolhida: ataque e dano a mais, ou PM a menos (mínimo 1).
  - Bala de Força (Arcano) e Detectar Magia (Focalizador) têm botão no Inventário, três vezes por dia. Voltam no descanso longo.
- **Varinhas com magia**: a Forja cria a varinha com uma magia do compêndio e mostra o preço.
  - Pode ter também bônus mágico e encantamentos de item de poder. O bônus vale na magia da varinha e, com ela equipada, nas suas outras magias.
  - O limite de quem faz só avisa, e a Forja deixa criar assim mesmo. Criar Consumíveis vai até o 5º ciclo, com criatura como alvo. O Artífice, a partir de Criar Itens Mágicos, vai até o 6º, ou 7º com Para Armar um
    Exército, com qualquer alvo.
- **Varinhas e cajados guardam 50 PM** e têm um botão para cada magia no Inventário. O custo sai do item, e não do personagem.
  - CD da varinha: 15 + nível da magia + metade do seu nível + o bônus dela. CD do cajado: a sua.
  - Só o Artífice usa metamágicos com eles, pagando com os PM do item (Ativação Metamagia), e só ele recarrega (Transfusão de Cargas). O mestre pode corrigir os PM à mão.
- **Crítico nas magias com ataque de toque**: 20/x2, igual às armas. No 20 natural o dano já sai multiplicado, e os dados extras ficam de fora.
  - Arcano III soma 1 na margem e no multiplicador: 19-20/x3.
  - Criar Chama pode ser usada com dois ataques diferentes: nela o chat só lembra de multiplicar.
- Os 17 cajados com magias do compêndio já funcionam assim. No Cajado da Abjuração, Resistência a Energia virou Campo de Energia; no da
  Ilusão, Transformação Momentânea é Disfarce Ilusório.
- O Cajado do Poder também cria o ataque de bordão +2 e dá +2 em CA e resistências. O Cajado das Matas e a Varinha da Generosidade criam o ataque deles.

## 0.8.5 — 29/12/2026
- **Forja**: o botão "Forjar item", no Inventário, cria armas, armaduras e escudos com as regras e os textos da Forja do site.
  - Escolha a peça base, o material, os aprimoramentos, o bônus mágico e os encantamentos. O resultado, os slots e o preço aparecem ao lado
    na hora, e a ficha não deixa forjar o que passa da regra. O preço só informa: o dinheiro da ficha não muda.
  - Ao marcar Equipar, o item preenche Ataques ou "Armadura e escudo", com margem, multiplicador, dados extras, RD, RE e bônus em perícias.
  - Cada efeito traz uma etiqueta: automático, marcar na hora (como o bônus contra um tipo de criatura) ou lembrete.
  - O botão Receita, embaixo do item, abre a Forja de novo para melhorar ou corrigir o item.
  - Escudo forjado cria também o ataque com o escudo. O bônus mágico que sobra vale na CA e, nesse ataque, em
    acerto e dano.
  - Armadura forjada sem bônus mágico não ocupa vaga de item mágico.
- **Acerto Crítico Aprimorado** (+2 na margem) não soma com o encantamento Afiado: vale o maior. Vale também para a Espada Vorpal, a
  Ruína da Civilização e o machado do Desbravador. Com mitral, Precisa e Mestre em Arma, soma.
- **Aba Habilidades refeita**, no mesmo estilo da aba Magias, com duas listas:
  - **Em jogo**: o que se usa na mesa, em cartões com o começo do texto, o botão Usar com o custo, os usos que restam e a caixa "Em uso"
    das posturas. Golpes, gritos, músicas, técnicas e tudo o que tem usos ou custo em PM entram sozinhos.
  - **Todas**: a lista inteira em duas colunas, uma linha por habilidade. Clicar no nome abre o texto, as escolhas e o Editar.
- A estrela de cada habilidade põe ou tira ela de Em jogo.
- Energia, rodadas de fúria e usos por dia da classe ficam no topo da aba, com os botões de recuperar, entrar em fúria e passar a rodada.
- Busca por nome ou texto e filtros por origem, por uso e por aviso (falta escolher, sem o pré-requisito).
- As escolhas já feitas aparecem ao lado do nome. O que falta escolher e o talento sem o pré-requisito ficam marcados na própria linha.
- Clicar no aviso "falta escolher" do topo da ficha abre a lista já nas habilidades com escolha pendente.
- Nome, tipo, custo, conta de usos, texto, macro e apagar ficam em Editar, dentro de cada habilidade.

## 0.8.4 — 29/12/2026
- Os acessórios mágicos agora valem na ficha: ao marcar Equipar no Inventário o bônus entra, e ao desmarcar ele sai. São 37
  acessórios, entre eles Anel de Proteção, Manto da Resistência, Itens de Atributo, Botas de Caminhar e Saltar, Capa de Thyatis e as
  Togas. RD, resistência a energia e imunidades dos itens aparecem em Outras Estatísticas.
- Itens com mais de uma versão pedem o valor (+1 a +5, por exemplo) ali mesmo, na linha do Inventário. Os Itens de Atributo pedem
  também o atributo.
- Embaixo de cada item mágico aparece o que ele dá, e o que fica para o jogador resolver à mão.
- Bônus de itens não somam entre si: vale o maior. Com talentos, magias e raça, somam. Braçadeiras da Armadura não somam com a armadura.
- Atributo aumentado por item ou magia muda testes e CD, mas não dá perícias treinadas, PM nem magias conhecidas a mais.
- O que depende de situação (Manto Élfico com o capuz, Robe das Estrelas à noite) entra desligado em Modificadores, para marcar na hora.
- Limite de quatro itens mágicos, entre armaduras e acessórios: o quinto fica sem efeito, com aviso, até liberar uma vaga. O Artífice
  usa cinco, seis e sete (3º, 9º e 15º nível). Armas, escudos e cajados não ocupam mais vaga, e consumíveis não se equipam.
- **Acerto crítico das armas**, como na ficha do Roll20: rola o dano uma vez e multiplica o golpe inteiro, com metade do nível, atributo,
  talentos, Modificadores e o bônus da arma mágica. Só o campo Extra fica de fora (fogo, sagrado, adamante, ataque furtivo).
- **Toda RD virou RD/Mágica**, numa linha só em Outras Estatísticas (Pele de Aço, Sangue de Ferro, Qareen da terra e as adicionadas à mão
  também). Saíram a escolha do tipo e a linha "Golpe comum". Quanto cada arma passa aparece ao parar o mouse no nome.
  Os textos de classes, raças, talentos, magias, itens e materiais vieram do site já com a regra nova.
- Quem já tinha um item somado à mão em Modificadores, com o nome dele, não ganha o bônus duas vezes: a ficha avisa.
- Armas, armaduras e escudos mágicos prontos do compêndio também valem ao equipar (69 armas, 13 armaduras e 9 escudos):
  - Armadura e escudo preenchem CA, Máx DES, penalidade e tipo, já com o bônus mágico e o material. Os outros efeitos entram juntos: a
    Força e as resistências de Shorder, o Carisma da Couraça do Comando, a resistência a fogo do Escudo do Sol.
  - Armadura mágica dá RD/Mágica igual à metade do bônus dela na CA, como no site.
  - A CA da armadura mágica soma com a do Anel de Proteção. As Braçadeiras da Armadura não somam com armadura.
  - O Sabre da Perfuração usa os números do Flagelo Encadeado, que entrou no lugar do sabre serrilhado.
  - Arma cria a linha em Ataques com dado, crítico e margem. O bônus e os dados a mais (fogo, sagrado, adamante) entram na rolagem e
    aparecem em "Como foi calculado". Armaduras e escudos que atacam (garras, mordida, espinho) criam os ataques deles.
  - O que depende de quem usa é conferido sozinho: devoto do reino e 11º nível nas armas dos deuses, paladino na Vingadora Sagrada, anão no
    Martelo de Arremesso, tendência Bondosa na Espada Sagrada e em Rhumnam.
  - O que depende do alvo ou da hora fica na linha da arma: as formas do Desbravador e do Kailash, o alvo jurado do Arco do Juramento, o
    ataque furtivo da Espada da Sutileza (o +1 vira +4).
  - Arma do Plebeu, Arma dos Becos, Arma Ocultável, Alguma Coisa de Nimb e Armadura de Treinamento pedem a peça base.
  - Contra RD, madeira Tollon (a Madeira Negra) conta como arma mágica menor, adamante como média e aço rubi como maior.
  - Quem já tinha os números ou o ataque feitos à mão fica com eles, com um aviso de como passar para os automáticos.

## 0.8.3 — 27/12/2026
- Aba Magias refeita. No topo ficam os PM de cada classe (o número é editável ali mesmo), a CD, quantas magias estão preparadas e
  quantas a classe prepara por dia, as conhecidas e o ciclo máximo. Embaixo, três listas:
  - Preparadas, a que abre primeiro: um cartão por magia com execução, alcance, alvo, duração, ataque, dano ou cura, CD, o que dá
    para aprimorar, o texto e o botão Lançar com o custo. Os números já contam talentos e habilidades, como na rolagem do chat.
  - Conhecidas: todas as magias por ciclo, com busca por nome ou texto e filtros. A estrela prepara ou tira a magia com um clique;
    clicar na linha abre o texto e a edição de todos os campos. "Criar magia própria", no fim da lista, serve para as que não
    estão no compêndio.
  - PM e contas: as tabelas de PM, toque, CD e dano mágico, que antes ficavam escondidas no botão de filtro.
- Quem já marcava magias como preparadas continua com elas marcadas. Preparar além do limite só avisa, não impede. Truques
  não contam no limite.
- O talento Devoto agora abre, na aba Progressão, a escolha das duas magias divinas de nível 0. Elas vão para a aba Magias e a
  CD usa a Sabedoria, como a do Clérigo. Antes era só um campo de texto na aba Habilidades; o que já estava anotado lá aparece
  na Progressão, para consulta.
- As magias do Devoto contam os três usos por dia: o número aparece ao lado do nome, desce ao lançar e volta no descanso longo.
  Sem usos, a ficha avisa e não lança.
- Samurai: toda Técnica do Bushido custa 1 de energia, e usar uma delas desconta sozinho. As já escolhidas também passam a custar 1.
- Samurai de 20º nível: Vidência dos Ancestrais agora abre também a vaga da técnica de 20º nível (Andorinha Reversa ou O Tempo
  Fica Parado), além da vaga do talento de 20º nível. As outras vagas de técnica não oferecem mais essas duas.
- As nove classes que aprendem magias (Clérigo, Cruzado, Druida, Senhor das Feras, Ranger, Cronomante, Geomante, Necromante e
  Numeromante) agora têm a habilidade Magias na aba Habilidades, com o texto do site. No Cruzado e no Ranger esse texto estava
  misturado em Devoto e em Sentidos Aguçados.
- Cinco habilidades que apareciam sem texto agora têm: Ativação Metamagia, Controlar Construtos e Fabricar Itens (Artífice),
  Habilidade de Companheiro e Habilidade de Familiar (Senhor das Feras).
- Toda rolagem mostra no chat "Como foi calculado": um clique ali, ou no número rolado, abre a conta inteira, com o dado, metade
  do nível, BBA, atributo, perícia treinada e cada modificador com o nome e a fonte. Vale para perícias, resistências, ataques,
  armas (com os talentos da arma e o crítico), magias (ataque, dano, cura e CD, com metamágicos e talentos), iniciativa e
  descanso rápido.
- Artífice: a Chave Sônica libera Ladinagem sem treino e põe em Ofícios a linha "Chave sônica", que não é treinada nem gasta
  escolha. O bônus vale em todo Ofício; na Ladinagem fica em Modificadores, para ligar ao abrir fechaduras e operar mecanismos.
- Bardo: Conhecimentos de Bardo libera qualquer Conhecimento sem treino, com nível + Inteligência. A linha "Qualquer outro" serve
  para os que ele não tem treinados. O talento Domínio do Conhecimento faz o mesmo.
- Jack of All Trades (Bardo), Maestria em Perícia (Ladino) e Homem dos Sete Instrumentos liberam a rolagem das perícias que exigem treino
  e somam sozinhos: +1 nas não treinadas (Bardo e talento) e metade do nível de Ladino em todas (Maestria).
- Corrigido: Máx DES parecia dar bônus de CA. Toda ficha nova vinha com uma armadura vazia equipada, com limite 0, que cortava a
  Destreza inteira. Agora o limite só vale com uma armadura de verdade: com Máx DES 4 e Destreza +5 entram 4, e sem ela entram 5.
- Armaduras e escudos: Treinamento de Armaduras, Especialização em Armadura, Especialização em Escudo, Conforto do Aço e
  Reconhecimento e Infiltração entram sozinhos na CA, no limite de Destreza e na penalidade. Uma linha abaixo do escudo explica a
  conta. Quem já tinha somado esses bônus nos números da armadura precisa voltar aos valores da tabela.
- Casca Grossa troca a Destreza pela Constituição na CA. Ao equipar uma armadura ela desliga, e volta quando a armadura sai.
- Armadura que o personagem não sabe usar: a penalidade vale também nos ataques e nas outras perícias de Força e Destreza.
- Escudo também tem a caixa de penalidade. Ela soma com a da armadura nas mesmas perícias (cota −3 e escudo −2 dão −5) e, para quem
  não sabe usar o escudo, vale também nos ataques e nas outras perícias de Força e Destreza.
- Quadro Outras Estatísticas (aba Parâmetros) refeito. Em cima, os quatro deslocamentos com o valor que vale e a base para
  editar; o voo, a natação e a escalada que vêm de talentos também entram. Embaixo, redução de dano, resistência a energia e
  imunidades: cada linha mostra o valor final, o tipo e a composição ("Anel 10 + Sulfure 5"). Um clique abre a fonte de cada parte e
  o que não conta, com o motivo.
- RD e RE seguem a regra dos bônus: fontes diferentes somam, da mesma fonte vale a maior. O que o texto chama de cumulativo soma
  sempre. Herança Extraplanar aumenta a resistência da raça para 10, então não soma com ela.
- As RDs usam os tipos e o sentido do site: "RD/Mágica 10" desconta de qualquer golpe, menos os de arma mágica. Com mais de um tipo, a
  linha "Golpe comum" junta tudo e diz também quanto sai contra cada exceção.
- Resistência a todas as energias entra na conta de cada uma, e quem é imune a uma energia vê "Imune" na linha dela.
- Botão "+ Adicionar" em cada um dos três: RD, RE ou imunidade que veio de item, magia ou bênção, com valor, tipo, origem e fonte. Ela
  entra na mesma conta, e a caixa da esquerda desliga a linha quando o efeito acaba. O que estava escrito nos campos antigos
  aparece como "Anotação antiga", para passar para as linhas.
- RD, RE e imunidades de raça, classe e talentos agora aparecem sozinhas, no nível certo e com as escolhas feitas (Pele de Aço some
  com armadura, por exemplo). As que dependem de uma ativação ficam tracejadas, com a condição ao lado, e
  ficam fora da conta. Corpo Aberrante dá RD 1 e RE 1 a todas as energias, e as duas crescem juntas.
  O desconto no dano sofrido é feito pela mesa.
- Saiu a coluna F. Arcana da armadura, que não entrava em nenhuma conta.
- Ficha nova começa com armadura e escudo desmarcados em Equipado. As fichas que já existem ficam como estão.
- Autoconfiança, Sexto Sentido e Sétimo Sentido entram sozinhos (o modificador ou o nível na classe, o que for menor) e desligam com
  a armadura ou o escudo que o texto proíbe. Quem já os somava em Modificadores com o mesmo nome fica como está.
- Classes de prestígio respeitam os pré-requisitos: arrastar uma sem cumpri-los não funciona mais, só o mestre pode passar por
  cima. A Progressão tem o botão "Classe de prestígio", que abre a janela só com as que o personagem pode escolher; uma caixa
  mostra também as outras e o que falta em cada uma. Quem já tem uma sem o pré-requisito vê um aviso, e nada sai da ficha.
- Substituir Magias: em cada nível que dá magia nova, a Progressão permite trocar uma magia de ciclo menor que o personagem já
  tinha por uma nova do maior ciclo que ele podia conjurar naquele nível. É opcional, uma troca por nível, e a ficha mostra o
  que saiu e o que entrou. Truques (nível 0) não entram na troca.
- Talentos de classe também podem ocupar os talentos dos níveis ímpares, além da vaga de destino ou de classe (4º, 8º, 12º e
  16º níveis), desde que a ficha cumpra o pré-requisito. Eles vêm primeiro na lista e têm um filtro próprio, "Classe: Ranger",
  por exemplo.
- Cada talento respeita o nível em que foi ganho: o do 1º nível só aceita o que o personagem já podia pegar no 1º nível, mesmo
  que ele hoje esteja no 12º. Vale para nível de personagem e de classe, atributos ganhos ao subir, talentos e habilidades que
  vieram depois. Escolhas antigas que não respeitam isso recebem um aviso na Progressão, mas continuam valendo.
- Talentos Moreau só aparecem na vaga da raça Moreau, e cada personagem tem só um.
- Ataque de toque das magias, corpo a corpo ou à distância, usa o atributo do conjurador no lugar de Força ou Destreza.
- Corrigido: Elfo-do-Céu e Feithnari estavam sem o voo de 18 m. Fichas que já existem se acertam sozinhas; um voo maior posto
  à mão fica como está.
- Meio-Elfo pode escolher o voo de 18 m do Elfo-do-Céu.
- Druida: o texto da Forma Selvagem diz 19º nível para a quinta forma, como a tabela.

## 0.8.2 — 26/12/2026

Feita a partir dos testes da 0.8.1 no Foundry. As novidades desta versão passaram nos testes automáticos, mas ainda não
foram testadas dentro do Foundry.

### Perícias e talentos da classe
- As perícias que a classe dá entram marcadas sozinhas e não gastam as escolhas: a fixa da primeira classe e as três
  Atuações do Bardo.
- Os talentos adicionais da primeira classe entram sozinhos na aba Habilidades, em um grupo próprio. Na multiclasse entra só
  o que foi escolhido.

### Progressão
- A aba fica em blocos que abrem e fecham: o que já foi escolhido aparece recolhido, com um resumo, e o que falta escolher
  aparece aberto.
- Quem tem Devoto escolhe o reino na própria aba. Druida e Senhor das Feras veem só os cinco reinos deles. A versão
  Bondosa, Maligna ou Neutra vem da influência do reino, e o Paladino escolhe entre Bondosa e Maligna.

### PM, CD e magias conhecidas
- Classe conjuradora cria sozinha a reserva de PM e a habilidade da CD na aba Magias, com um resumo: CD, ciclo máximo,
  magias conhecidas e quantas prepara por dia.
- As magias conhecidas são escolhidas na Progressão, em uma janela com busca e filtros por ciclo e escola.
- O PM atual acompanha o máximo: o que sobe já entra disponível e o que desce sai.

### Talentos e habilidades que mexem com PM, CD e dano de magia
- Corrigido, porque não tinha efeito ou tinha o efeito errado:
  - Poder Mágico subia o máximo, mas não o PM atual;
  - Expansão de Grimório, Avatar dos Deuses e Contos da Floresta não davam os bônus;
  - Velho como o Mundo somava PM em todas as reservas, e não só na do Cronomante;
  - Tradição Perdida não trocava a habilidade dos PM e da CD;
  - Foco em Magia e Dominar Magia não valiam na magia escolhida;
  - o modificador no dano do 10º nível não entrava. Agora entra só nas magias da própria classe; Clérigo e Druida somam
    também na cura.
- Também entram na conta Domínio da Cura, o +2 na CD arcana dos elfos e os bônus numéricos do Ritual do Lich (menos os PV).
- Item de Poder, Símbolo Sagrado, Dado Numeromântico e Domínio da Magia têm contador de usos por dia.
- Piscadela, Forma Pura, Domínio dos Elementos, Lâmina Profana, Instinto de Sobrevivência, Generosidade Arcana, Afie antes
  de Usar e Conjurar Arma descontam os PM ao serem usadas.

### Janela Lançar
- Mostra só os metamágicos que a ficha tem e que servem naquela magia, com o custo somado em "Custo total".
- Tem também o que depende da situação (Em Forma Selvagem, Prece de Combate, Dado Numeromântico...) e as formas de lançar sem
  gastar PM.
- Potencializar e Maximizar mudam a rolagem. Os outros metamágicos cobram os PM e viram lembrete no chat.

### Magia no chat
- A mensagem traz só o que importa na hora: ataque, dano ou cura, CD com o teste que o alvo faz, PM e ajustes ativos.
- O texto da magia fica recolhido no fim da mensagem. Na ficha, o botão do livro manda o texto inteiro ao chat, sem rolar nem
  gastar PM.
- Corrigido: toda magia rolava ataque de toque corpo a corpo, até Bola de Fogo, e os raios usavam o bônus errado. Agora
  o ataque só aparece quando a magia pede, corpo a corpo ou à distância. O seletor "Ataque", na descrição da magia, troca isso.
- Uma macro que o jogador reescreveu continua como ele deixou.

## 0.8.1 — 25/12/2026
- Tema escuro (padrão) ou claro, escolhido por cada jogador em Configurações.
- Atributo nulo trava em 10 (modificador +0): Anticarisma, Ritual do Lich, Fantasma Santo e a caixa "Nulo".
- Anticarisma: perícias de Carisma falham sozinhas e Intimidação usa Força e Constituição.
- Atributo nulo não tira talentos já escolhidos, mas impede comprar outros que peçam aquele atributo (menos os da Tormenta).
- Atributo em 0 mostra o efeito no topo da ficha.
- Corrigido: Lefou perde 1 de Carisma, e não 2, por talento da Tormenta além do da raça.

## 0.8.0 — 25/12/2026
- Golpes, posturas, escolas, gritos, técnicas, músicas e orgulhos são escolhidos na Progressão, e o custo sai sozinho no uso.
- Janela de escolha com busca, filtros e texto completo, no lugar da lista suspensa.
- Caminhos, terrenos, formas, truques e outras escolhas ficam na linha da própria habilidade.
- Traços e escolhas de raça na ficha, Devoto por reino no lugar dos deuses, contagem de perícias treinadas, multiclasse e
  avisos de talentos pendentes.
- Penalidade de Carisma dos talentos da Tormenta, Acuidade por arma e Ataque Sagaz.
- Textos e regras atualizados pelo site.

## 0.7.3 — 25/12/2026
- Compêndio de magias igual à lista do site: magia de nível diferente em cada lista aparece nos dois níveis.
- O compêndio antigo "Tormenta 1.3 · Magias", criado no mundo pela 0.2.0, se acerta sozinho ao abrir o mundo.
- Filtro de arcanas, divinas e escola nos compêndios de magias.

## 0.7.2 — 25/12/2026
- Magias de nível 0 rolam dados de dano a mais: o maior nível de magia do personagem menos 2.

## 0.7.1 — 25/12/2026
- A caixa da magia mostra só a regra, em texto corrido; alcance e duração ficam em um campo à parte.
- Aprimorar com caixa de marcar e escolha do total de PM. A versão mais forte custa o próprio nível, sem somar.
- Mísseis Mágicos: dardos e dano conforme os PM.

## 0.7.0 — 25/12/2026
- Compêndios com os textos do site.
- Lançar magia gasta PM da reserva da tradição, com Aprimorar e versões; magias de cura rolam Cura no lugar de Dano.
- Raça preenche atributos, tamanho e deslocamento.
- Pré-requisitos conferidos: talento sem pré-requisito fica bloqueado ou desligado.
- Toda rolagem soma metade do nível, inclusive a cura (menos cura acelerada).
- Bônus da mesma fonte não somam: vale o maior.
- Classe arrastada do compêndio já vem com o bônus base de ataque da tabela dela.

## 0.6.1 — 27/11/2026
Ajustes do primeiro teste em mesa.
- Modificadores com o mesmo nome ligam e desligam juntos (Torcida).
- Botão "Detalhes" visível na aba Habilidades.
- Personagem novo já vem com o token vinculado, então as condições chegam à ficha.
- O +1 de atributo dos níveis pares soma em Outros.

## 0.6.0 — 27/11/2026
- Condições do token aplicam as penalidades na ficha, saem junto com ela e explicam o efeito em uma faixa no topo.
- Botões de descanso rápido e descanso longo.

## 0.5.0 — 26/11/2026
- Bônus numéricos dos talentos entram sozinhos em Modificadores e acompanham o nível.
- Caixas Especialização, Mestre e Arma racial na linha da arma.

## 0.4.1 — 26/11/2026
- Aba Habilidades separada em Habilidades de Classe, Talentos de Classe e Talentos, com linhas que recolhem.

## 0.4.0 — 26/11/2026
- Aba Progressão: escolhas de talento por nível e +1 de atributo nos níveis pares.
- Habilidades da tabela da classe entram e saem sozinhas conforme o nível.

## 0.3.1 — 26/11/2026
- Ajustes de aparência da ficha e das abas Anotações e Configurações, que apareciam vazias.
- Regras de perícias com e sem treino.
- Itens do compêndio vão para o Inventário, e a caixa Equipar leva cada um ao lugar certo.

## 0.3.0 — 26/11/2026
- A ficha do Roll20 do grupo no Foundry: mesmo visual, campos, fórmulas e macros.
- Compêndios dentro do sistema, com arrastar e soltar na ficha.
- Importação de personagens do Roll20.

## 0.2.0 — 15/11/2026
- Primeira versão do sistema, com os compêndios.

---

## Regras decididas pela mesa

**Metamorfo**

- Forma Bestial é atributo permanente e acumula com os bônus das formas.
- Mente Selvagem só avisa: a ficha não bloqueia armas, armaduras nem magias.
- Aspecto da Natureza não tira nada. Maior: dado de dano e manobras melhores. Menor: CA, ataque e Furtividade melhores. Mudança de Tamanho soma a partir dele, com as penalidades normais dela.
- Dilacerar soma os bônus de dano da garra. Presas Perfurantes e Veneno valem em todos os ataques naturais, com um teste para cada.
- Tirar Bocados e Selvageria do Tigre somam. Regeneração e Regeneração Frenética também.
- Garra Atroz devolve 1 uso por crítico, até o máximo do dia.
- Resiliência Feral e Instinto Carnívoro também ligam a Selvageria do Lobo.
- Forma Fluida: a RD vale sempre, e as duas formas permanentes não se trocam.
- Instintos Afiados é como uma arma +5: bônus puro ou encantamentos, em todas as armas naturais das formas.
- Forma Elemental do Metamorfo: CD 10 + metade do nível + Sabedoria.

**Artífice**

- O Companheiro Autômato pode ser de qualquer tamanho da tabela, tem duas pancadas e ganha ataques extras pelo BBA (1 por nível). Não ganha pontos de atributo.
- A Blindagem soma com a armadura natural de +2. Os itens mágicos dele são campos simples de bônus.
- O +4 em Ofício do Homúnculo soma com a Chave Sônica.
- Modo Escudo: você recebe a armadura natural, a Blindagem, o Corpo Maciço, o Escudo Arcano e o Escudo Áureo. Modo Armadura: cobertura total, a armadura natural e todas as melhorias dele. O autômato vira o equipamento: ocupa o lugar da armadura ou do escudo e não soma com outra peça do mesmo tipo.
- No Modo Armadura, o autômato só funciona como armadura: as modificações ativas não podem ser usadas. A pancada é dele: usa o nível, a Força e os bônus dele.
- A Fraqueza do Aço: soma no ataque e no dano enquanto o jogador deixa ligada.
- Frasco Escarlate: uma poção por dia, com magia de cura do ciclo que o nível permite. A cura soma metade do nível e não tem CD.
- Agite Antes de Usar e Eu Testo Minhas Armas: Inteligência substitui os atributos que a arma usa; não soma.
- Afie Antes de Usar: o máximo é INT − 3. Se der 0, não há bônus.
- Oficina de Campo: +1 fixo, que soma com o bônus de arma mágica.

**Multiclasse**

- Classes da mesma família não fazem multiclasse entre si. Famílias: Clérigo, Cruzado e Usurpador; Druida, Metamorfo e Senhor das Feras; Guerreiro e Samurai; Ladino e Ninja; Cavaleiro Arcano, Cronomante, Geomante, Necromante e Numeromante.

**Cruzado**

- A tabela da Arma Sagrada e a da Armadura Sagrada sempre substituem, mesmo quando são piores. A Arma Sagrada vale também à distância.
- O dano da arma vira sagrado, para qualquer divindade. O dano elemental de outro benefício fica separado.
- Canalizar Destruição vale só na rodada em que foi ativado e se gasta na rolagem do ataque, acertando ou não. No Decreto Sagrado, 1 uso por ataque.
- A perda de deslocamento e o tipo da armadura continuam com a Armadura Sagrada.
- Aspecto da Guerra: os PV temporários gastam antes dos PM, e não há limite por dia. Com PM de mais de uma classe, os de Cruzado saem primeiro.
- Força na Adversidade vale no próximo ataque com qualquer arma e multiplica no crítico. Uma magia nova substitui a antiga.
- Momento de Glória e Veredito Final: 1 vez por dia cada um.

**Paladino**

- O dano do Golpe Divino multiplica no crítico. Golpe Divino, Poder Sagrado e Soar de Sinos somam entre si.
- Intervenção Divina dobra só os dados: 3d8+3 vira 6d10+3.
- Impor de Mãos não tem crítico. Em aliado, só se rola a cura.
- O Paladino conta como aliado na própria Aura de Coragem.
- Golpes Purificadores é um teste de Vontade contra quem lançou a magia, com bônus máximo de +20.
- Queimar os Infiéis usa os dados e o bônus fixo da cura, sem Julgamento nem Intervenção Divina.
- A Montaria Sagrada tem o nível de Paladino.

**Músicas de Bardo**

- A CD é 10 + metade do nível + Carisma, a não ser que o texto diga outra.
- O bônus de música soma com os da classe, mas duas músicas no mesmo valor não somam entre si.
- Nascido nas Ruas não soma com a magia Escudo Arcano.
- Com Música Persistente, o efeito que vale para o "próximo" ataque ou dano espera até 3 rodadas e continua valendo uma vez só.
- Em Deus Grego, o efeito novo substitui o antigo.
- As músicas de descanso longo gastam do dia que acabou: use antes de clicar em Descanso longo. O efeito continua depois dele e sai no descanso seguinte.

**Custo em PM e PE**

- Truques custam 0. Um desconto em algo que custa PM ou PE nunca deixa por menos de 1.
- Quando o texto diz "sem pagar" ou "sem gastar PM", vale o texto.

**Usurpador**

- PE é o PM da classe, e o ciclo é o ND do monstro: 0 e ½ são ciclo 0, 1 e 2 são ciclo 1, até 19 e 20, que são ciclo 10. O custo é o ciclo, como nas magias, então ciclo 0 custa 0, como um truque. Metade de custo ímpar arredonda para baixo.
- Paga ao ativar e usa à vontade enquanto a essência estiver ativa.
- O dano da essência é o do monstro. Só a partir do 10º nível soma SAB (Chama Interior).
- Essência não ocupa concentração, a não ser que a habilidade copiada exija. Marque a caixinha nela.
- Desalmado vale com a Absorção. O texto cita Glutão por engano.

**Geomante**

- O Servo Elemental recebe tudo o que o dono tiver equipado, menos a arma.
- O dano que passa do Servo para o dono fica na mão do jogador, e a Cura Acelerada da Generosidade Divina também, porque depende da posição no mapa.
- Magia de toque lançada pelo ataque do Servo não dobra no crítico. Partir Montanhas vale só para magias de toque.
- Dado por tamanho: acha a linha do dado na tabela da Wiki e mantém a quantidade. 2d6 vira 2d8 em Grande, 2d10 em Enorme, 2d12 em Descomunal e 3d8 em Colossal.
- Camaleão Natural dá resistência ao tipo da região.
- Na Forma Pura, o jogador escolhe Água, Ar, Fogo ou Terra. 1001 Formas continua valendo junto: são habilidades diferentes. O tamanho também fica. A RD da Terra não soma com a do Durão: vale a maior. A CD dos efeitos é a sua CD de magia.
- Elemental Gêmeo dá os bônus que o Servo ganha com a classe, não os atributos básicos dele. São bônus de magia: seguem a regra normal de acumular.
- Duro como Pedra vale enquanto a magia pessoal estiver ativa no Servo.

**Numeromante**

- Germinar Magia rola o dano duas vezes. As vezes de Dividir para Conquistar aparecem no chat.
- "Dado maximizado" é só o que caiu no máximo ao rolar. Não vale junto com Maximizar Magia.
- Aplicar Constante: com duas magias na rodada, vale o maior bônus.
- Truque das Equações usa a média dos dados: 6d6 = 21.
- Geometria da Magia divide tudo o que a magia tiver: dados, bônus, CA, atributos, alcance, área e duração.
- Multiplicar Metamagia e Matemática Teórica são habilidades, não metamágicos: Juros Compostos não reduz o custo delas.
- Equações Taumatológicas vale só para magias. Com Fora da Curva, o dado baixo sobe só até a média.
- Juros Compostos não barateia ainda mais as magias da Força em Números.
- Ângulo Crescente espera a próxima magia que rolar dados, sem Maximizar Magia.

**Cronomante**

- Roubar Segundos conta por criatura afetada, não por magia: a mesma criatura com duas magias suas conta uma vez só. Vale pela duração original: Estender Magia não estica o bônus.
- Regra de Três: truques e a magia grátis do Item de Poder contam.
- Mais uma Vez: não dá para ativar de novo antes do próximo turno. Se o combate acabar antes, o uso fica gasto.
- Exílio Cósmico e Renascimento só lembram das condições; quem desmarca é o jogador.
- Magia adiada: os dados podem rolar ao lançar, e o efeito acontece depois. Quem controla é o jogador.
- Exílio Cósmico e Renascimento Regenerativo voltam no descanso longo; contar a semana é com o jogador.
- Magia de 10º ciclo custa 10 PM. A magia a mais do Transe Temporal paga o custo normal dela.
- Ecos custa o ciclo da magia menos 1, e a segunda vez repete o mesmo dano ou efeito. Junto com uma magia adiada: no turno 1 você lança, no 2 ela acontece e no 3 vem o eco.
- Com Colapso Temporal, Parar o Tempo dura sempre 5 rodadas e não pode receber Estender Magia.

**Necromante**

- A cura da foice vem com o dano rolado, e o jogador corrige se o inimigo tinha redução de dano.
- O lacaio e o Lich não recuperam PV no descanso.
- As três magias prontas da 10ª Esfera custam 10 PM.
- Armadura de Ossos custa 1 PM e dá +4 no 1º nível de Necromante, mais 1 a cada 3 níveis: +5 no 4º, +10 no 19º.
- Horda Cinzenta: o limite é o dobro do triplo do nível, e Servos de Tenebra vale mesmo para quem não é devoto das Trevas.
- Peste Sanguínea em magia sem teste: a magia funciona, e o alvo faz Fortitude só contra a Peste.

**Druida**

- Na Forma Selvagem, armas e armaduras deixam de estar ativas. Só os acessórios mágicos continuam.
- Guerreiro vale para todo ataque e dano com arma na forma, não para o dano das magias.
- Atributo que sobe com a forma muda CD e dano, mas não PM nem usos por dia.
- Regeneração Selvagem não soma com ela mesma, soma com as outras curas aceleradas da classe, e não tem limite fora de combate. Resiliência Feral também a ativa.
- Forma Elemental da Terra dá RD igual ao dobro do nível, no lugar da RD 10. Soma só com RD de fonte diferente, como magia.
- Planta e Forma Elemental juntas: só duas pancadas, com o dano maior.
- Coração Selvagem não soma com Perfeição dos Animais.

**Clérigo**
- De Corpo e Alma gasta outro uso de Canalizar Energia. O Canalizar que Os Infernos de Dante gera não gasta.
- Infusão de Glória soma nos dados de Banhado na Glória: de 10d12 até 13d12.
- Em multiclasse, "metade do nível" é a do personagem (usos e CD). Os dados usam só o nível de Clérigo.
- Contra o mesmo Inimigo vale também para o próprio Clérigo.
- A última ceia é uma magia criada pelo jogador, com a aprovação do mestre.
- Divindade Neutra não pega Expulsar/Fascinar Mortos-Vivos nem Luz da Alvorada/Ocaso.

**Cavaleiro**
- A montaria segue a regra da Montaria Sagrada do Paladino: mesmo tamanho do dono. O nível dela é o nível de Cavaleiro.
- Sem Trégua só vale flanqueando, para o Cavaleiro e para quem flanqueia com ele.
- Nenhuma classe pergunta se o ataque acertou: o jogador liga e desliga o bônus, e avisa o aliado quando o efeito vale para ele também.
- O limite de aliados é pelo Carisma: 1 com 10 a 15, 2 com 16 a 19, 3 com 20 ou mais; nenhum com 9 ou menos.
- Em Formação vale só para o efeito Orgulho. Integridade soma com Autoconfiança e com o Lorde Guerreiro.
- Confiança (ataque e dano) e Glória são só para os aliados.
- A velocidade da Proteção do Cavaleiro é efeito mágico, não magia: soma com outros bônus, menos com a própria magia Velocidade.
- Formação Inquebrável: uma vez por dia, sem gastar ação, e pode começar fora de combate.

**Bárbaro**
- A duração da Fúria usa a Constituição já aumentada por ela. Fúria Guerreira não acumula: fica desligada enquanto a Fúria do Bárbaro durar.
- Frenesi vale sempre, dentro ou fora da fúria. Um grito por rodada; Desdém e Vingança, por serem reações, não contam.
- Dilacerar usa o dano da arma secundária com os bônus. Massacrar rola os 1 de novo uma vez só.
- Voracidade segue a tabela de dano por tamanho da aba Armas da Wiki.

**Monge**
- Ensinamento preparado vale para os outros ataques desarmados da rodada até um causar dano. Se nenhum causar, perde.
- Expelir a Dor cura a cada 3 de Chi gastos em combate, somando os gastos.
- Cura de pontos de habilidade é sempre numa habilidade só, nunca dividida.
- Karma Bom e Ferroe como Abelha não passam do máximo de Chi.
- Dois punhos valem para Combater com Duas Armas: sem o talento Aprimorado, o segundo soco causa só o dado.

**Samurai**
- As Armas Ancestrais são fixas e sobem com o nível. Uma técnica por rodada, contando Aperfeiçoar a Mente.
- O Grito de Kiai vale para tudo o que for feito na rodada. Repouso da Lâmina só cura em combate.
- A RD de Ossos da Montanha e a CA de Sabedoria das Eras somam com as que o personagem já tem.
- Virtude de Honra vale para todas as energias; só essência passa.
- Golpe Racha-Pedra rola 1d20 + Força, como na ficha do Roll20, e o resultado entra no próximo ataque corpo a corpo.

**Guerreiro**
- Quantos golpes quiser no mesmo ataque, desde que a arma sirva para cada um e haja energia. Cada golpe, uma vez por turno, sem repetir.
- Pancada Pesada e Pancada com o Pomo só valem com arma corpo a corpo de duas mãos (ou versátil): arcos e bestas não contam.
- Postura e Golpe são fontes de bônus próprias: somam entre si e com o Treinamento de Armas. Revanche, Sentença de Morte e Máquina de Guerra são talentos de classe: entre elas vale a maior.
- Equipamento Padronizado e Ataque Pesado dão um único dado a mais (2d6 vira 3d6), que multiplica no crítico. Os dados de Finalizar, Investida do Touro e Hálito Elemental não multiplicam.
- Vanguarda: aura média é escudo +3 ou maior; a metade é arredondada para baixo.
- Vitória Absoluta soma com Acerto Crítico Aprimorado, Mestre em Arma e Degolar.
- Martelos e marretas contam no grupo Maças. Adaga, picareta, foice, chicote, escudos e armas de fogo ficam sem grupo.
- Escola de Escudos pede Ataque com Escudo.

**Rolagens e bônus**
- Bônus de magia, de item ou temporário num atributo não aumentam usos por dia, PM nem magias conhecidas.
- Acerto crítico, como na ficha do Roll20: multiplica o golpe inteiro (dado, número escrito no Dano, metade do nível, atributo, talentos,
  Modificadores e bônus da arma mágica). O que está em Extra não multiplica. O Flagelo Encadeado não multiplica: ele prende.
- Toda RD dos personagens é RD/Mágica. Arma mágica menor (e madeira Tollon, que é a Madeira Negra) ou média (e adamante) passa
  metade; maior (e aço rubi) passa toda.
- CA de armadura mágica soma com a de anel. Braçadeiras da Armadura e armadura não somam: vale a maior.
- A RD da armadura mágica (metade do bônus dela na CA) é RD/Mágica.
- Jogada de ataque, desde 31/12/2026: 1d20 + nível do personagem + atributo + bônus, em qualquer ataque. O BBA só conta os ataques extras e soma entre as classes.
- Toda rolagem, menos a de ataque, soma metade do nível, inclusive a cura (também Chuva Restauradora e Reparar Objetos). Cura acelerada
  não soma.
- Máx DES é o limite de Destreza que entra na CA, nunca um bônus. Casca Grossa usa Constituição no lugar da Destreza, só sem
  armadura; escudo pode.
- Bônus da mesma fonte não somam: vale o maior. O modificador de habilidade não tem fonte e soma sempre.
- Aumento de atributo por item ou magia não dá perícias treinadas, PM nem magias conhecidas.

**Magias**
- Truques (nível 0) não contam no limite de magias preparadas por dia.
- O custo da magia é o nível dela. A versão mais forte custa o próprio nível, sem somar o da base.
- O modificador de conjuração só entra no dano ou na cura a partir do 10º nível da própria classe, nas classes que têm essa
  habilidade. O Senhor das Feras depende do talento Tática dos Dragões (12º nível).
- Na multiclasse, Poder Mágico soma em todas as reservas de PM.
- Potencializar: rola normalmente, soma os bônus e multiplica o total por 1,5.
- Níveis de Bruxa da Tormenta e Mestre das Bonecas somam na classe arcana do personagem.
- Estudos Diletantes dá 1 magia a mais por nível, a partir do 2º. Expansão de Grimório inclui magias de nível 0.
- Ataque de magia: d20 + nível do personagem + atributo do conjurador (o mesmo da CD). Tamanho, bônus e penalidades de ataque
  da ficha continuam somando.
- Toques ofensivos rolam ataque de toque mesmo quando o texto não cita. As versões "em Massa" não rolam.

**Personagem**
- Perícias treinadas: a fixa da classe + 4 + modificador de Inteligência, no mínimo 1. Fora da lista da classe, custa 2 escolhas.
- O pré-requisito vale para o nível em que o talento foi ganho, e não para o nível atual. Talento nenhum fica vazio para ser
  comprado depois.
- O talento dos níveis ímpares pode ser de classe, com o pré-requisito cumprido. O talento que vem da raça não pode.
- Multiclasse: um talento adicional da nova classe ou uma perícia da lista dela.
- Cada talento da Tormenta tira 2 de Carisma. O Lefou não perde pelo talento da raça e perde 1 por cada outro.
- Atributo nulo vale 10 (modificador +0).
- Para pré-requisitos, o bônus base de ataque conta como igual ao nível.
- Pré-requisito de classe de prestígio: 8 graduações numa perícia são treinada e 5º nível (nível + 3, como no site), e o BBA
  conta completo, igual ao nível de personagem.
- Toda Técnica do Bushido custa 1 de energia.
- Talento Moreau: só para a raça Moreau e só um, o da raça.
- A energia do Samurai funciona como a do Guerreiro: 3 pontos cada vez que aprende técnicas (1º, 5º, 9º, 13º e 17º níveis) e
  recupera 3 com uma ação completa.
- Meio-Elfo pode pegar o voo de 18 m do Elfo-do-Céu.
- Druida mantém 5 formas ativas a partir do 19º nível.

## Ainda na mão ou em aberto

- **Só no texto, a mesa aplica:** os metamágicos grátis de Contos da Floresta e os custos de Zauber.
- **Magias em aliados:** só para fichas de personagem ligadas ao token. Camuflagem (Nublar, Deslocamento, Escudo Entrópico) e as duas magias de Imunidade a Magia aparecem só como lembrete. Com outras magias gloriosas ativas, Elmo Glorioso guarda só a primeira habilidade.
- **Duração de magias:** magias em massa de arma valem para uma arma da ficha por vez. As rodadas do Espírito Tenaz também se gastam pelo botão.
- **Monge:** Dança da Garça vale contra todos os adjacentes, mas a ficha faz uma rolagem só. Expelir a Dor e o limite por rodada precisam do combate iniciado no Foundry.
- **Ladino:** a ficha não confere se o alvo está desprevenido, flanqueado, a até 9m ou imune. Linguagem das Ruas, Esquadrão de Fuga, Mimetismo, Encontrar Armadilhas e Ladinagem a Distância são só texto. Rolar os Dados esquece o último teste se a página for recarregada.
- **Ninja:** a ficha não confere sombras, paredes, céu aberto nem se o alvo está desprevenido. O clone da Dança das Sombras e os seguidores da Hierarquia do Clã não têm ficha. A Shuriken continua como corpo a corpo porque arremesso usa Força, mas não vale no que pede ataque corpo a corpo. Na arma dupla, a segunda ponta fica no texto.
- **Ranger:** a ficha não confere se a criatura está na lista: quem marca o alvo é você. Os aliados do Grupo de Caça ligam o bônus em Modificadores. Terreno difícil, rastreio, Marca do Caçador, Alquimia Secreta, Guia das Matas e Meditação em Grupo são só texto.
- **Clérigo:** a ficha não confere distância, quem é morto-vivo nem se o alvo passou em Vontade. O Símbolo Sagrado mostra os PV, mas não conta o dano nele. Irmãos da Fé é só texto.
- **Cavaleiro:** a ficha não confere distância, quem está adjacente nem se o inimigo falhou em Vontade: Altivez, Opressão, Orgulho e Nobreza mostram a CD, e a condição do inimigo é na mão. Escolher aliados novos, idiomas, o Feudo e o Carisma emprestado do Grupo de Apoio são só texto. A soma dos PV da Formação Inquebrável é na mão.
- **Metamorfo:** a ficha não confere se você está voando, com menos da metade dos PV, agarrando ou se o crítico foi com arma natural: quem liga é você. Espinhos, Esporos, Evasão da Floresta, a CA que o Ferrão tira do alvo, Corpo Atemporal, Cheiro da Presa e A Natureza Provê são lembretes ou texto. As formas permanentes da Forma Fluida podem ser desmarcadas na aba Habilidades, para corrigir um engano.
- **Artífice:** Transfusão Mágica, Todos se Amarram em Robôs Gigantes, Minha Maior Criação!, Gigante de Ferro e o dano que o Sentinela Blindado desvia são texto ou lembrete. No autômato, Combatente, Compartimento de Carga, Iluminação e Talentoso também. A ficha não conta o tempo de recarga do Canhão Arcano nem a munição do Disparador. O dinheiro gasto é na mão.
- **Cruzado:** a ficha não confere distância nem quem está na Consagração. O dano da aura, a cura dos aliados, o que Comando Virtuoso e Barricada Sagrada dão a eles, o teleporte e o Passo da Vanguarda contra desarmar e separar são lembretes.
- **Paladino:** a ficha não confere distância, se o alvo do Golpe Divino era o certo, se a arma é de duas mãos nem se o alvo passou no teste. A Aura de Coragem nos aliados, a segunda criatura do Julgamento, as Auras de Sacrifício e de Retribuição e os 50% do Fantasma Santo são lembretes.
- **Bardo:** a ficha não confere distância, quantas criaturas recebem nem se o alvo passou no teste. Os PM de Hinos Noturnos, os frutos de Cânticos da Colheita e as magias de Liberdade pra Viver e No Ritmo da Dança são na mão. Panic at the Disco, Dança de Guerra, Encantar Flecha e Abre Alas são lembretes.
- **Montaria:** fica na aba Montaria, sem token próprio. Equipamento, condições e magias dela são na mão.
- **Druida:** a ficha não confere distância nem se o alvo falhou no teste. Os efeitos dos elementos nos inimigos, Bote, Teia e os sentidos dos Instintos Apurados são lembretes. Congregação da Selva, A Natureza Provê e Corpo Atemporal são só texto.
- **Necromante:** a ficha não confere distância, quem falhou na Peste, quem é morto-vivo nem a falha arcana. O item mostra RD e PV, mas não conta o dano nele. As armas marciais do Golpe do Flagelo não contam nos pré-requisitos de talentos. Comandar a Horda lança uma vez; as cópias para os outros lacaios são na mão. Carisma Mortal, Estudos Arcanos, Língua dos Mortos e a filacteria são só texto.
- **Roubar Segundos:** a conta vem da janela de Lançar. Se você desligou a pergunta na linha da magia, o bônus não entra.
- **Usurpador:** a ficha não confere se você sofreu dano nem se o inimigo é humanoide: quem anota a essência é você. Glutão mostra o valor, mas não desconta. Partilha de Almas, Fome de Alma e "Professor" de Monstros são na mão, na ficha de cada um.
- **Geomante:** os bônus que os aliados recebem do Servo ficam escritos na aba Servo.
- **Numeromante:** com Geometria da Magia, a CD e o ataque de toque são um só para todas as partes, e durações em dados ("1d4+1 rodadas") são divididas depois de rolar. O item mostra RD e PV, mas não conta o dano nele. O Milagre da Multiplicação, Teorema da Magia, Resometria, Estudos Arcanos e Matemática Básica são só texto.
- **Cronomante:** a ficha não confere se você está desprevenido nem guarda a lista das magias adiadas. O item mostra RD e PV, mas não conta o dano nele. Paradoxos esquece a última magia se a página for recarregada. Mestre do Tempo, Planos Futuros, Estudos Arcanos e Ajuda de outros Tempos são só texto.
- **Lacaio morto-vivo:** fica na aba Lacaio, sem token próprio. Condições, crítico e magias dele são na mão.
- **Companheiro animal:** fica na aba Companheiro da ficha do Ranger ou do Druida, sem ficha nem token próprios. Condições, magias e manobras dele são na mão.
- **Samurai, só no texto:** Princípios do Bushido, Faça o seu Pior, Vigia Serena, Aliança dos Clãs e Conhecimento do Clã. A Sombra do Relâmpago tira Agarrado e Enredado; a ficha não tem a condição Imobilizado.
- **Armadura à mão:** Armadura Sagrada do Cruzado e as melhorias das armaduras comuns do compêndio mudam os números na própria linha da armadura. As
  armaduras da Forja (obra-prima, mitral e as outras) são automáticas.
- **Itens mágicos criados pela mesa:** a Forja faz armas, armaduras, escudos, itens de poder e varinhas. Cajado com magias, só os do compêndio: o site não tem preço para os outros.
- **Escudos mágicos prontos do compêndio:** dão a CA, mas não criam o ataque com o escudo; os da Forja criam.
- **Poderes ativados dos itens** (voo uma vez por dia, medo, desintegrar): a ficha mostra o lembrete, mas não conta os usos nem rola o efeito.
- **Metamágicos de lembrete:** área, alcance e duração não são reescritos na magia.
- **Para depois:** ficha simples de NPC; fichas próprias de companheiro animal, autômato e montaria; peso e preço dos itens do compêndio.
