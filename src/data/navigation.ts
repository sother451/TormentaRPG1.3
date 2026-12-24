/** Única fonte da navegação: alimenta o menu lateral e a página inicial. */
export const navigationGroups = [
  {
    title: 'Criar personagem',
    icon: 'criar',
    items: [
      { label: 'Passo a passo', href: '/criar-personagem/', description: 'Comece aqui: sete etapas até o 1º nível.' },
      { label: 'Personagem', href: '/personagem/', description: 'Habilidades, progressão por nível e multiclasse.' },
      { label: 'Raças', href: '/racas/', description: '40 raças, com busca por característica e visão.' },
      { label: 'Classes', href: '/classes/', description: 'Classes básicas, de prestígio e variantes da casa.' },
      { label: 'Perícias', href: '/pericias/', description: '21 perícias, seus usos e dificuldades.' },
      { label: 'Talentos', href: '/talentos/', description: '352 talentos gerais, com custo e pré-requisitos.' }
    ]
  },
  {
    title: 'Jogar',
    icon: 'jogar',
    items: [
      { label: 'Combate', href: '/combate/', description: 'Ataques, ações, manobras, ferimentos e movimentação.' },
      { label: 'Magias', href: '/magias/', description: 'Grimório arcano e divino e as regras de magia do 1.3.' },
      { label: 'Condições', href: '/condicoes/', description: 'O que cada condição faz com o personagem.' },
      { label: 'Bônus e Níveis', href: '/bonus-e-niveis/', description: 'O que soma, níveis negativos e como recuperar.' },
      { label: 'Equipamentos', href: '/equipamentos/', description: 'Armas, armaduras, itens mágicos, navios e a Forja.' }
    ]
  },
  {
    title: 'Mestrar',
    icon: 'mestrar',
    items: [
      { label: 'Escudo do Mestre', href: '/escudo-do-mestre/', description: 'Consulta rápida e calculadoras para a mesa.' },
      { label: 'Criar classe', href: '/criar-classe/', description: 'Escreva a sua classe em uma página em branco.' }
    ]
  }
] as const;
