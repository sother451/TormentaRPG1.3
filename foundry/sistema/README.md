# Tormenta RPG 1.3 para Foundry VTT (v14) — versão 0.8.15

Sistema com **a ficha do Roll20 do grupo** (mesmo visual, mesmos campos, mesmas fórmulas e scripts),
**compêndios prontos** (1.805 itens, com os textos do site do Tormenta 1.3) e **importação de personagens do Roll20**.

> **Versão 0.8.15: para testes.** As novidades (jogada de ataque com o nível do personagem no lugar do BBA; Bardo e Paladino revisados inteiros)
> só passaram nos testes automáticos e na prévia, ainda não dentro do Foundry. Faça uma cópia do mundo antes de atualizar, abra o console (F12) e envie os erros que aparecerem.
>
> O que mudou em cada versão está no [log de atualizações](CHANGELOG.md).

## Como instalar

Quem administra o servidor (tela inicial do Foundry, com a senha de administrador):
**Game Systems → Install System** → cole no campo **Manifest URL**:

```
https://github.com/sother451/TormentaRPG1.3/releases/latest/download/system.json
```

Depois crie um mundo novo escolhendo "Tormenta RPG 1.3" (não dá para trocar o sistema de um mundo existente).
Novas versões aparecem na mesma tela com o botão **Update**.

## Como usar

- **Ficha:** crie um ator do tipo Personagem (ou NPC). A ficha é a do Roll20: abas no topo, botões de rolagem,
  seções com "+ Adicionar" e ✕ para apagar linhas. Os campos cinzas são calculados.
- **Compêndios:** aba Compêndios → pasta "Tormenta RPG 1.3". Arraste para a ficha:
  - arma → linha em Ataques; talento → Habilidades; magia → Magias (no nível do círculo);
  - equipamento e item mágico → Inventário; classe → Classes, na aba Personagem;
  - raça → campo Raça;
  - armas, armaduras, escudos, equipamentos e itens mágicos → **Inventário**. Marque **Equipar** na linha para a arma
    ir para Ataques, a armadura/escudo para "Armadura e escudo" e o item mágico para "Itens mágicos", na aba Personagem.
- **Perícias:** todas rolam sem treino, menos Adestrar Animais, Conhecimento, Identificar Magia e Ladinagem
  (só treinadas). Atuação, Conhecimento e Ofício só deixam adicionar especialidades com a perícia treinada.
- **Importar do Roll20:** no topo da ficha, menu da janela (⋮) → **Importar do Roll20**. Escolha o `.json`
  exportado pelo VTT Enhancement Suite (botão Export do personagem no Roll20). Os dados atuais da ficha são substituídos.
- **Chat:** os botões rolam as mesmas macros do Roll20, inclusive as que o jogador escreveu em "Mostrar Texto do Macro".
  O resultado aparece como no template padrão do Roll20; passe o mouse no número para ver a fórmula.
  Crítico fica verde, 1 natural no d20 fica vermelho.
- **Habilidades:** duas listas, Em jogo (o que se usa na mesa) e Todas, com busca e filtros; clicar no nome abre o texto.
- **Progressão (aba nova):** vagas de talento por nível de personagem (talento nos níveis ímpares e um extra no 1º;
  combate/magia/Tormenta/poder no 4º e 12º; perícia no 6º e 14º; destino ou classe no 4º, 8º, 12º e 16º), o talento do
  20º da classe e o +1 de atributo nos níveis pares (soma em Outros do atributo). Cada vaga lista só os talentos que cabem nela. As habilidades da tabela da classe entram e saem sozinhas em Habilidades conforme o nível da classe.
- **Golpes, posturas, escolas, gritos, técnicas, músicas e orgulhos:** vagas na aba Progressão, com aviso no topo e o texto de
  todas as opções. Cada escolha vira uma linha em Habilidades; "Usar" desconta o custo (energia, rodadas de fúria, usos por dia) e
  "Em uso" liga os bônus da postura (uma por vez). Guerreiro e Samurai ganham 3 de energia a cada vez que aprendem golpes ou técnicas,
  em reservas separadas.
- **Tema escuro (padrão) ou claro:** cada jogador escolhe na aba Progressão, no menu da janela da ficha ou nas configurações do Foundry; vale para todas as fichas.
- **Classes conjuradoras:** a reserva de PM e a habilidade da CD entram sozinhas na aba Magias; na Progressão, escolha das magias conhecidas com busca e filtros por ciclo e escola.
- **Talentos e habilidades de magia**: a janela Lançar soma metamágicos e o que depende da situação; Foco em Magia, Dominar Magia e o modificador no dano do 10º nível entram sozinhos (`module/roll20/ajustes-de-magia.mjs`).
- **Magia no chat**: só ataque (se a magia pede), dano ou cura, CD com o teste de resistência, PM e ajustes; o texto fica recolhido na mensagem ou vai inteiro pelo botão do livro (`module/roll20/chat-da-magia.mjs`).
- **Reino do Devoto:** quem tem Devoto escolhe o reino na aba Progressão, entre os que a classe permite (Devoto comprado como talento: qualquer um).
- **Progressão em passos:** Raça, cada classe, Perícias, Devoto e níveis, com o que falta em cada um; só o passo aberto aparece, e os avisos do topo da ficha abrem o passo certo.
- **Talentos bônus da classe:** os da primeira classe entram sozinhos na aba Habilidades, num grupo próprio, com o texto de cada um.
- **Perícias da classe:** a perícia fixa da primeira classe e a escolhida na multiclasse entram marcadas sozinhas e não contam no limite.
- **Atributos nulos:** Anticarisma, Ritual do Lich e Fantasma Santo travam o atributo em 10 (modificador +0), sem perder os talentos que já tem, mas sem poder pegar outros desse atributo (os da Tormenta continuam liberados); a caixa "Nulo" serve para
  raças e efeitos benéficos. Com Anticarisma, as perícias de Carisma falham sozinhas e Intimidação usa Força e Constituição. Atributo em 0 que
  não é nulo mostra no topo o efeito (Paralisado, Morte ou Inconsciente).
- **Janela de escolha:** cada vaga abre uma janela com busca (nome ou texto), filtros por grupo e o texto completo; os itens sem o
  pré-requisito ficam escondidos até marcar a caixa.
- **Escolhas na linha:** caminhos, terrenos, formas, truques e talentos que pedem uma escolha têm caixas, menus ou campos na própria linha.
- **Bônus de talentos:** talentos com bônus numérico simples (Vitalidade, Resistência Aprimorada, Foco em Perícia,
  Poder Mágico, Heranças Moreau, Carapaça…) criam sozinhos uma linha em Modificadores, que acompanha o
  nível e some se o talento sair. Os situacionais (Torcida, Fúria Guerreira…) entram desmarcados. Talentos de escolha
  usam o que está entre parênteses no nome — "Foco em Perícia (Percepção)" — ou ficam "Nenhum" para escolher na tabela.
  No cartão da arma (aba Ataques, em Editar), as caixas Especialização / Mestre / Arma racial aplicam ataque, dano e margem de ameaça na rolagem.
  Em Modificadores, linhas com o mesmo nome (as três de Torcida) ligam e desligam juntas.
- **Condições:** colocar uma condição no token cria as penalidades em Modificadores, que saem
  junto com ela; uma faixa abaixo das abas lembra o que cada condição ativa faz. Cego, Agarrado, Atordoado e
  Surpreendido trazem Desprevenido; Inconsciente e Paralisado, Indefeso; Apavorado substitui Abalado e Exausto, Fatigado.
- **Metade do nível:** toda rolagem soma, menos a de ataque, que usa o nível inteiro no lugar do BBA: dano, perícias, resistências, testes de habilidade e magias de
  cura (cura acelerada não). Na aba Ataques, abra as contas para ver cada parcela.
- **Fonte do bônus:** em Modificadores, bônus da mesma Fonte (Magia, Item, Classe, cada grupo de talentos) no mesmo valor
  não somam: vale o maior, e a linha que não conta fica apagada. "Outra" soma sempre; condições também.
- **Lançar magias:** gasta o PM da reserva da tradição. Se a magia tem Aprimorar, a janela tem a caixa **Aprimorar** e a
  lista de quantos PM gastar, com o nome, o dano e o efeito de cada custo. A caixa Aprimorar na linha da magia desliga a pergunta.
  Magias de nível 0 rolam dados de dano a mais: o maior nível de magia do personagem menos 2.
  Magias copiadas para o mundo numa versão antiga: o compêndio "Tormenta 1.3 · Magias" da v0.2.0 fica igual à lista
  do site quando o mestre abre o mundo. Os compêndios de magias têm filtro de arcanas/divinas e de escola.
- **Descanso:** botões abaixo do PV (e no menu ⋮). Rápido: teste de Constituição, recupera o resultado em PV (×2 no
  5º nível, ×3 no 10º, ×4 no 15º). Longo: todos os PV e PM, usos diários e 1 ponto de dano de habilidade (Temp negativo).
- **Token:** a barra mostra PV atual / PV máximo; mudar a barra muda o PV da ficha. Iniciativa = `1d20 + @iniciativa`.
  Personagens novos já vêm com o token vinculado à ficha; nos antigos, marque "Vincular dados do ator" no Token
  Protótipo (senão as condições do token ficam só na cópia do token, não na ficha da barra lateral).
- **Fórmulas do Foundry:** todos os campos da ficha valem como `@nome` (minúsculas, `-` vira `_`): `@for_mod`, `@ca`,
  `@acrobacia`, `@ataque_cac`...

## Diferenças em relação ao Roll20

- Os modificadores (aba Parâmetros) somam sempre como número. No script original, dois modificadores no mesmo alvo
  podiam virar texto concatenado ("1" + "2" = "12").
- BBA: a classe arrastada do compêndio vem com o BBA da tabela dela (1, 3/4 ou 1/2). A linha criada com "+ Adicionar"
  começa com 1; ajuste na coluna BBA. Fichas anteriores à 0.7.0 não mudam sozinhas.
- Ataques e toques usam o nível do personagem; o BBA só conta os ataques extras. Metade do nível entra também nos testes de habilidade.
- O botão de dado usa o ícone d20 do Foundry no lugar da fonte de dados do Roll20.

## Para desenvolver

Requer Node 22+ e Python 3 (só para o conversor).

```
npm install
npm test                 # regras, compêndios, motor da ficha, importação
npm run pacotes          # monta os compêndios em packs/ (LevelDB, com o CLI oficial do Foundry)
npm run converter        # regera ficha, CSS e campos a partir da ficha do Roll20
python ferramentas/extrair_classes_drive.py   # relê as classes do compêndio original (Drive) -> data/classes-progressao.json
node ferramentas/importar-site.mjs   # relê os textos do site (git origin/main) -> data/*.json
node ferramentas/roll20/previa.mjs previa.html ataque   # prévia da ficha no navegador, sem Foundry
```

**Publicar uma versão:** suba `version` no `system.json` e crie a tag `foundry-vX.Y.Z`. O GitHub Actions
(`.github/workflows/foundry-release.yml`) roda os testes, monta os compêndios e publica `system.json` + `system.zip`.

### Como a ficha é feita

A ficha **não é escrita à mão**: `ferramentas/roll20/converter.py` lê `ferramentas/roll20/original/fichaTormenta.html`
e `.css` (a ficha do Roll20) e gera:

| Arquivo gerado | O quê |
|---|---|
| `templates/actor/ficha-roll20.hbs` | O HTML do Roll20 com os campos ligados ao Foundry (`attr_x` → `system.x`) |
| `styles/ficha-roll20.css` | O CSS do Roll20, restrito à ficha |
| `module/roll20/campos.mjs` | Campos salvos, campos calculados (com a fórmula original), seções e macros |

Para mudar a ficha, mude o HTML/CSS original (ou o conversor) e rode `npm run converter`.

| Código | O quê |
|---|---|
| `module/roll20/motor.mjs` | Avalia as fórmulas `@{campo}` como o Roll20 e roda os scripts da ficha (sheet workers) portados |
| `module/roll20/macro.mjs` | Interpreta as macros do Roll20: `[[ ]]` aninhados, `$[[n]]`, `&{template:default}`, `/em` |
| `module/roll20/importar.mjs` | Lê o JSON exportado do Roll20 |
| `module/roll20/do-item.mjs` | Converte item do compêndio em linha da ficha |
| `module/data/personagem.mjs` | Modelo de dados (gerado a partir de `campos.mjs`) |
| `module/sheets/ficha-roll20.mjs` | A ficha no Foundry: abas, botões, seções, arrastar e soltar |
| `module/documents/actor.mjs` | Rolagens no chat, gastos de munição/usos/PM, barra do token |
| `ferramentas/montar-pacotes.mjs` | `data/*.json` → compêndios LevelDB (`_id` fixo por item) |
| `data/*.json` | Itens dos compêndios (gerados do site) |

## O que os compêndios têm e não têm

- **Magias:** textos do site, com custo em PM, dano, cura e versões lidos do texto; confira as que não têm dano preenchido.
- **Classes:** PV/nível lido do texto da classe.
- **Armas:** corpo a corpo ou à distância deduzido das propriedades; confira as de arremesso.
- **Itens mágicos:** vêm do "cardápio" em texto; o preço pode faltar em alguns.
- **Não incluídos:** regras longas (diário), navios, encantamentos e o homebrew do compendium.
