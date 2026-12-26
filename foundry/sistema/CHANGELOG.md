# Log de atualizações — Tormenta RPG 1.3 para Foundry VTT

Da versão mais nova para a mais antiga. Cada versão traz o que mudou para quem joga; no fim ficam as
[regras decididas pela mesa](#regras-decididas-pela-mesa) e o que [ainda está na mão ou em aberto](#ainda-na-mão-ou-em-aberto).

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

**Rolagens e bônus**
- Toda rolagem soma metade do nível, inclusive a cura. Cura acelerada não soma.
- Bônus da mesma fonte não somam: vale o maior. O modificador de habilidade não tem fonte e soma sempre.

**Magias**
- O custo da magia é o nível dela. A versão mais forte custa o próprio nível, sem somar o da base.
- O modificador de conjuração só entra no dano ou na cura a partir do 10º nível da própria classe, nas classes que têm essa
  habilidade. O Senhor das Feras depende do talento Tática dos Dragões (12º nível).
- Na multiclasse, Poder Mágico soma em todas as reservas de PM.
- Potencializar: rola normalmente, soma os bônus e multiplica o total por 1,5.
- Níveis de Bruxa da Tormenta e Mestre das Bonecas somam na classe arcana do personagem.
- Estudos Diletantes dá 1 magia a mais por nível, a partir do 2º. Expansão de Grimório inclui magias de nível 0.
- Toques ofensivos rolam ataque de toque mesmo quando o texto não cita. As versões "em Massa" não rolam.

**Personagem**
- Perícias treinadas: a fixa da classe + 4 + modificador de Inteligência, no mínimo 1. Fora da lista da classe, custa 2 escolhas.
- Talento "à escolha" nunca é talento de classe.
- Multiclasse: um talento adicional da nova classe ou uma perícia da lista dela.
- Cada talento da Tormenta tira 2 de Carisma. O Lefou não perde pelo talento da raça e perde 1 por cada outro.
- Atributo nulo vale 10 (modificador +0).
- Para pré-requisitos, o bônus base de ataque conta como igual ao nível.

## Ainda na mão ou em aberto

- **Só no texto, a mesa aplica:** Equações Taumatológicas, Truque das Equações, Autofagia, Peste Sanguínea, Luz e Trevas,
  Transfusão Mágica, os metamágicos grátis de Contos da Floresta e da Escola do Grifo, os PV do Lich e os custos de Zauber e
  Essência.
- **Metamágicos de lembrete:** área, alcance e duração não são reescritos na magia, e Germinar rola o dano uma vez só.
- **Aguardando decisão:** custo de energia das técnicas do Samurai; voo de 18 m para o Meio-Elfo; Druida com 5 formas no
  19º ou no 20º nível; se Chuva Restauradora e Reparar Objetos somam metade do nível.
- **Para depois:** ficha simples de NPC; fichas de companheiro animal, autômato e montaria; peso e preço de itens.
