# Identidade visual: vinho, sangue e dourado

A wiki é consultada no meio da sessão, muitas vezes no celular. Primeiro se acha a regra; depois vem o enfeite. A personalidade fica na capa, no menu, nas faixas de título e nos botões. O texto das regras fica limpo.

O tema escuro é o padrão. O claro existe para quem preferir, no botão do menu.

## Cores

Todas ficam em `src/styles/base.css`, com versão clara e escura via `light-dark()`. A paleta é só vinho profundo, vermelho sangue e o dourado do olho; não acrescente outros tons.

| Token | Uso |
|---|---|
| `--bg`, `--surface`, `--surface2`, `--field` | fundo, cartão, destaque de fundo, campo de formulário |
| `--text`, `--text-2`, `--muted` | título e texto forte, corpo da regra, apoio |
| `--accent` | vermelho: seleção, borda ao passar o mouse |
| `--gold` | título de cartão e números |
| `--accent2` | links e rótulos |
| `--warn`, `--danger` | aviso e erro |
| `--brand-1..3`, `--brand-gold` | menu, faixa de título e capa |

Tons translúcidos: `color-mix(in srgb,var(--token) N%,transparent)`.

`.section-hero` e `.poster` redefinem os tokens para fundo escuro. Componentes dentro deles se adaptam sozinhos.

## Artes (`src/assets/marca`)

| Arquivo | Uso |
|---|---|
| `emblema.webp` | olho com carapaça; só sobre fundo escuro |
| `letreiro.webp` | "TORMENTA"; só sobre fundo escuro |
| `criar.webp`, `jogar.webp`, `mestrar.webp` | molduras dos três grupos da navegação; servem nos dois temas |
| `dragao.webp` | capa. O texto fica à esquerda, protegido por gradiente; no celular, a arte vai para baixo do texto |
| `textura.webp` | menu e faixa de título, sempre discreta |
| `public/favicon.png` | só o olho |

O símbolo fica ao lado do letreiro, nunca no lugar do O, para não repetir o logo oficial. Não use artes dos livros da Jambô.

## Botões

`.button` é o secundário (vinho com fio dourado) e `.button.primary` é o principal (dourado). No máximo um principal por grupo. A moldura é SVG no CSS; o texto é sempre texto, nunca imagem.

## Letras

- Títulos: Grenze Gotisch (`--font-title`), peso 600, a partir de 1.2rem. Nunca em parágrafo, tabela ou número de regra.
- Botões: Grenze (`--font-button`).
- Todo o resto: Alegreya Sans (`--font-body`). Mínimo de .88rem.
- Rótulos em caixa normal, sem maiúsculas espaçadas.

## Forma

- Raio único `--radius` (6px); botões usam 8px e pílulas (999px) são só para etiquetas e filtros.
- Colunas sempre `minmax(0,1fr)`, para tabelas largas não estourarem a página.
- Tabela larga fica dentro de `.table-wrap`.
- Cartão é para itens comparáveis (raças, talentos, magias). Texto corrido não precisa de cartão.
- Menu lateral a partir de 1180px; abaixo disso, barra superior de 62px. Elementos fixos usam `--site-header-height`, que vale 0 no desktop.
