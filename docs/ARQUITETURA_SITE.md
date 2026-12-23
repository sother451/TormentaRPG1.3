# Arquitetura do site — Tormenta RPG 1.3

## Objetivo

A wiki é um único site Astro com várias rotas. Cada seção continua tendo sua própria página, mas estrutura, navegação e padrões visuais devem vir de componentes globais compartilhados.

## Camada global

- `src/layouts/BaseLayout.astro`: shell obrigatório das páginas públicas.
- `src/components/SiteHeader.astro`: marca, menu lateral (barra superior abaixo de 1180px) e botão de tema.
- `src/components/SiteFooter.astro`: rodapé global.
- `src/data/navigation.ts`: única fonte dos itens da navegação principal.
- `src/styles/base.css`: tokens, letras, menu, faixa de título e página inicial. Ver `docs/IDENTIDADE_VISUAL.md`.
- `src/styles/global.css`: componentes visuais comuns (importa `base.css`).
- `src/components/Breadcrumbs.astro`: breadcrumb compartilhado.
- `src/components/RuleText.astro`: renderização compartilhada de texto de regra.

## Regras estruturais

1. Nenhuma página deve recriar manualmente o cabeçalho, a marca, a navegação principal ou o rodapé.
2. Todo item novo da navegação deve ser adicionado somente em `navigation.ts`.
3. `navigation.ts` agrupa os itens por momento de uso e alimenta tanto o menu quanto a página inicial.
4. Estilos específicos de uma seção não devem sobrescrever `.site-header`, `.header-inner`, `.top-nav`, `.brand`, `.shell` ou `.site-footer`.
5. Elementos sticky abaixo do cabeçalho devem usar `--site-header-height`, nunca um valor fixo em pixels.
6. Breadcrumbs de páginas de detalhe devem usar `Breadcrumbs.astro`.
7. CSS local deve ficar prefixado pelo domínio da página sempre que possível (ex.: `.combat-*`, `.class-*`, `.spell-*`, `.gm-*`).

## Rotas auditadas

Usam `BaseLayout` e, portanto, recebem a mesma estrutura global:

- Início
- Personagem
- Raças e páginas individuais
- Perícias e páginas individuais
- Combate
- Equipamentos
- Equipamentos — Regras Gerais
- Equipamentos — Armas e Munições
- Equipamentos — Armaduras e Materiais
- Equipamentos — Navios
- Equipamentos — Itens Mágicos
- Classes e páginas individuais
- Criar Classe Homebrew
- Talentos
- Magias e páginas individuais
- Condições
- Escudo do Mestre
- Sobre

## Navegação local

Páginas longas usam `PageGuide.astro`: envolve o conteúdo, fica fixo à direita, marca a seção atual e vira barra no topo em telas estreitas. Já está em Personagem; as demais ainda usam `.local-nav`.

Menus internos de uma seção, como os de Combate, Classes e Magias, continuam sendo conteúdo local. Quando forem sticky, sua posição deve ser calculada a partir de `--site-header-height`.

## Separação de responsabilidades

**Global:** identidade do site, navegação principal, rodapé, shell, tokens de tema, breadcrumbs e comportamento de altura do cabeçalho.

**Local:** conteúdo da regra, filtros exclusivos, tabelas específicas, cards exclusivos e navegação interna da própria seção.

Ao criar uma nova página, a primeira decisão deve ser: isto pertence ao site inteiro ou somente a esta seção? Se pertencer ao site inteiro, deve virar componente ou estilo global antes de ser repetido.

## Siglas, criação e regras de mesa

- `src/data/glossario.ts` é a única lista de siglas. `src/middleware.ts` marca as siglas no HTML de todas as páginas (fora de títulos, links e controles) e `SiglaTip.astro` mostra o significado. Para explicar uma sigla nova, basta incluí-la no glossário.
- `/criar-personagem/` é só roteiro: resume e aponta para as páginas de regra (`src/data/criar-personagem.ts`).
- `/bonus-e-niveis/` reúne acúmulo de bônus e níveis temporários, que antes ficavam em Personagem.
- A tabela de progressão é calculada em `levelProgression` (`src/data/personagem.ts`). A mesa não usa XP: custos em XP viram ouro (1 XP = 5 TO). Nas magias, a conversão acontece em `src/data/magias.ts`; `spells-base.json` guarda a extração original.
- `PointBuy.astro` é a calculadora de compra de pontos; métodos e custos ficam em `src/data/criar-personagem.ts`.
- `/racas/` compara as raças pelo resumo em `src/data/racas-resumo.ts`. A regra completa fica em `racas.ts`; ao mudar uma, confira a outra.

## Classes

- `src/pages/classes/index.astro`: cartões só com nome, família e símbolo (`class-icons.json`) e uma frase de identidade (`src/data/classes-resumo.ts`). Números e regras não entram no cartão. Blocos: básicas, prestígio e homebrew.
- `src/pages/classes/[slug].astro`: página única para todas as classes. `src/data/class-view.ts` liga a tabela de níveis às habilidades e separa as listas de escolha.
- Fonte dos textos: documentos do Google Docs indicados em `sourceDocId`.

## Perícias

- `src/data/pericias.ts`: texto das regras. Fonte: documento oficial de Perícias; Jogatina é mantida pelo site, por decisão do autor. Lacunas do documento foram completadas pelo Manual Revisado (algemas CD 30, porta muito bem escondida CD 30, mistérios difíceis CD 20 a 30); onde os dois divergem, vale o 1.3.
- `src/data/pericias-resumo.ts`: frase dos cartões, grupos das regras gerais e dificuldades em destaque. As dificuldades são cópia do texto: mude os dois juntos.
- `src/pages/pericias/index.astro`: lista primeiro, regras gerais depois. `[slug].astro`: dificuldade antes do texto de cada uso e classes que têm a perícia, lidas de `class-details`.

## Talentos

- `src/data/talentos.ts`: texto dos 352 talentos gerais, do documento oficial. O `count` de cada grupo é conferido na compilação.
- `src/data/talentos-view.ts`: lê dos pré-requisitos o nível, a divindade, a raça e os links entre talentos.
- `src/pages/talentos/index.astro`: página única; cada talento tem endereço próprio (`#id`) e o link o abre mesmo com filtro ativo.

## Combate

- `src/data/combate.ts`: uma entrada por regra, com `id` (endereço na página), `title`, `meta` e `paragraphs`. O Escudo do Mestre usa os mesmos dados.
- `CombatRules.astro` mostra as regras abertas ou em lista que abre; `CombatText.astro` cria os links para perícias, talentos e condições.
