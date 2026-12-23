import { classDetails } from './class-details/index';
import { generalSkillRules } from './pericias';

/** Frase de cada cartão. Só apresenta a perícia; nenhuma regra nasce aqui. */
export const skillPitch: Record<string, string> = {
  acrobacia: 'Cair bem, equilibrar-se e escapar de amarras.',
  'adestrar-animais': 'Treinar e comandar animais.',
  atletismo: 'Correr, escalar, nadar e saltar.',
  atuacao: 'Impressionar uma plateia com arte.',
  cavalgar: 'Controlar a montaria no perigo.',
  conhecimento: 'Lembrar o que você estudou sobre o mundo.',
  cura: 'Tratar feridos, doentes e envenenados.',
  diplomacia: 'Negociar e mudar a atitude dos outros.',
  enganacao: 'Blefar, disfarçar-se, falsificar e fintar.',
  furtividade: 'Agir sem ser percebido.',
  'identificar-magia': 'Reconhecer magias, poções e itens mágicos.',
  iniciativa: 'Agir primeiro e não cair em fintas.',
  intimidacao: 'Conseguir o que quer pelo medo.',
  intuicao: 'Perceber mentiras e o que está errado.',
  jogatina: 'Ganhar dinheiro em jogos de azar.',
  ladinagem: 'Abrir trancas, sabotar e bater carteiras.',
  meditacao: 'Dominar o corpo pela força da mente.',
  'obter-informacao': 'Fazer contatos e descobrir segredos.',
  oficio: 'Fabricar, consertar e avaliar itens.',
  percepcao: 'Ver, ouvir e encontrar o que se esconde.',
  sobrevivencia: 'Viver na natureza e seguir rastros.'
};

export interface SkillCheck {
  /** Dificuldade única, mostrada ao lado do nome do uso. */
  test?: string;
  /** Várias dificuldades. A última coluna é sempre a resposta. */
  headers?: string[];
  rows?: string[][];
}

/**
 * Dificuldades tiradas do texto de `pericias.ts`, para aparecerem antes dele.
 * A chave é o título do uso; '' é o texto sem título. Ao mudar uma CD no texto, mude aqui também.
 */
export const skillChecks: Record<string, Record<string, SkillCheck>> = {
  acrobacia: {
    'Arte da Fuga': { rows: [['Cordas', 'Oposto à Destreza de quem amarrou, que recebe +10'], ['Redes', 'CD 20'], ['Algemas', 'CD 30']] },
    Cambalhota: { test: 'Oposto a Iniciativa' },
    'Equilíbrio': { rows: [['Piso escorregadio', 'CD 10'], ['Alto de um muro estreito', 'CD 15'], ['Corda esticada', 'CD 20']] }
  },
  atletismo: {
    Escalada: { rows: [['Encosta íngreme', 'CD 5'], ['Muro com ajuda de uma corda', 'CD 10'], ['Árvore', 'CD 15'], ['Muro com algumas reentrâncias', 'CD 20'], ['Parede muito lisa, quase sem apoios', 'CD 25']] },
    'Natação': { rows: [['Água calma', 'CD 10'], ['Água agitada', 'CD 15'], ['Água tempestuosa', 'CD 20']] },
    Saltar: {
      headers: ['CD', 'Salto longo', 'Salto em altura'],
      rows: [['10', '1,5m', '50cm'], ['15', '3m', '—'], ['20', '4,5m', '1m'], ['25', '6m', '—'], ['30', '—', '1,5m']]
    }
  },
  atuacao: { '': { rows: [['Performance rotineira', 'CD 15'], ['Grande atuação', 'CD 25'], ['Espetáculo inesquecível', 'CD 35']] } },
  conhecimento: {
    'Decifrar escritas': { rows: [['Mensagens e avisos simples', 'CD 20'], ['Textos comuns', 'CD 25'], ['Escritos intrincados, exóticos ou arcaicos', 'CD 30']] },
    'Entender mistérios': { rows: [['Assuntos simples', 'CD 10'], ['Assuntos normais', 'CD 15'], ['Assuntos difíceis', 'CD 20 a 30']] },
    'Identificar criatura': { test: 'CD 10 + nível da criatura' },
    'Analisar batalha': { test: 'Oposto ao líder inimigo' },
    Despistar: { test: 'CD 15' },
    Astrologia: { rows: [['Preparar um horóscopo', 'CD 30'], ['Montar um mapa astral', 'CD 35']] }
  },
  cura: { 'Tratar doenças': { test: 'CD da doença' }, 'Tratar venenos': { test: 'CD do veneno' } },
  diplomacia: { Barganha: { test: 'Oposto a Diplomacia' }, 'Mudar atitude': { test: 'Oposto a Intuição' } },
  enganacao: {
    Blefar: { test: 'Oposto a Intuição' },
    Disfarce: { test: 'Oposto a Percepção' },
    'Falsificação': { test: 'Oposto a Percepção' },
    Fintar: { test: 'Oposto a Iniciativa' },
    Golpe: { rows: [['Ganhar dinheiro', 'CD 15'], ['Favores simples', 'CD 20'], ['Favores complicados, custosos ou arriscados', 'CD 25'], ['Favores ilegais ou muito arriscados', 'CD 30']] }
  },
  furtividade: { '': { test: 'Oposto a Percepção' } },
  'identificar-magia': {
    'Identificar magia': { rows: [['Magia sendo lançada', 'CD 15 + nível da magia'], ['Magia já em funcionamento', 'CD 20 + nível da magia']] },
    'Lançar magia de armadura': { test: 'CD 25 + nível da magia' }
  },
  iniciativa: { 'Evitar finta': { test: 'Oposto a Enganação' } },
  intimidacao: { Assustar: { test: 'Oposto a Intuição' }, Coagir: { test: 'Oposto a Intuição' } },
  intuicao: { 'Sentir motivação': { rows: [['Perceber um blefe', 'Oposto a Enganação'], ['Palpite sobre a confiabilidade de alguém', 'CD 20']] } },
  jogatina: { Blefe: { test: 'Enganação, CD 20' }, 'Trapaça': { test: 'Ladinagem, CD 20' } },
  ladinagem: {
    'Abrir fechaduras': { rows: [['Fechadura simples', 'CD 20'], ['Fechadura média', 'CD 25'], ['Fechadura superior', 'CD 30']] },
    'Ocultar item': {
      test: 'Oposto a Percepção',
      headers: ['Tamanho do objeto', 'Seu teste'],
      rows: [['Uma categoria menor que você', '-5'], ['Duas categorias menor', '0'], ['Três categorias menor', '+5'], ['Quatro ou mais categorias menor', '+10']]
    },
    'Operar mecanismos': { rows: [['Ação simples', 'CD 10'], ['Ação média', 'CD 15'], ['Ação difícil', 'CD 20'], ['Ação muito complexa', 'CD 25']] },
    'Prestidigitação (CD 20)': { rows: [['Com uma ação padrão', 'CD 20'], ['Com uma ação livre', 'CD 30']] }
  },
  meditacao: { 'Resistir a venenos': { test: 'No lugar de Fortitude' } },
  'obter-informacao': {
    '': {
      headers: ['Informação', 'Custo', 'Dificuldade'],
      rows: [['Geral', '1d6 PO', 'CD 10'], ['Específica', '1d10 PO', 'CD 15'], ['Restrita', '3d6 PO', 'CD 20'], ['Protegida', '3d10 PO', 'CD 25']]
    }
  },
  oficio: {
    'Avaliação': { rows: [['Item comum ou conhecido', 'CD 10'], ['Item raro ou exótico', 'CD 20']] },
    'Fabricar itens': { rows: [['Item muito simples', 'CD 10'], ['Item típico', 'CD 15'], ['Item complexo', 'CD 20'], ['Item de qualidade superior', 'CD 25']] },
    Consertar: { test: 'Em geral, a CD de fabricar' }
  },
  percepcao: {
    Observar: { rows: [['Alguém tentando não ser visto', 'Oposto a Furtividade'], ['Pessoa em uma praça com pouco movimento', 'CD 5'], ['Ler lábios', 'CD 20'], ['Soldado específico em uma grande batalha', 'CD 30']] },
    Ouvir: { rows: [['Conversa casual próxima', 'CD 0'], ['Pessoas sussurrando', 'CD 15'], ['Do outro lado de uma porta', '+5 na CD'], ['Alguém se aproximando sorrateiramente', 'Oposto a Furtividade'], ['Criatura invisível', 'CD 20, ou +10 na Furtividade dela, o que for maior']] },
    Procurar: { rows: [['Item em um baú cheio de objetos', 'CD 10'], ['Porta secreta', 'CD 20'], ['Porta secreta muito bem escondida', 'CD 30'], ['Armadilha', 'CD 20 ou maior'], ['Armadilha mágica', 'CD 25 + nível da magia']] }
  },
  sobrevivencia: {
    '': { rows: [['Planícies e áreas costeiras', 'CD 15'], ['Florestas ou pântanos', 'CD 20'], ['Desertos ou montanhas', 'CD 25']] },
    Rastrear: { rows: [['Solo macio (neve, lama)', 'CD 10'], ['Solo padrão (grama, terra)', 'CD 15'], ['Solo duro (rocha ou piso de interiores)', 'CD 20']] },
    'Pilhar Presa': { test: 'CD 10 + nível da criatura' }
  }
};

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/coes\b/g, 'cao');

/** Classes que têm a perícia na lista delas. As de prestígio não têm lista na fonte. */
export const classesWith = (skill: string) =>
  classDetails.flatMap((detail) => {
    const list = detail.basics.classSkills ?? '';
    const found = plain(list).indexOf(plain(skill));
    if (found < 0) return [];
    // "Conhecimento (Arcano)" limita a escolha; "(Int)" é só a habilidade.
    const only = plain(list).slice(found + skill.length).match(/^\s*\(([^)]+)\)/)?.[1].trim();
    const note = only && !/^(for|des|con|int|sab|car)$/.test(only) ? only : null;
    return [{ slug: detail.slug, name: detail.name, note }];
  }).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

const ruleGroups = [
  { id: 'treinamento', title: 'Treinamento', rules: ['Tipos de Perícias', 'Graduações', 'Escolhendo as Perícias', 'Testes sem Treinamento'] },
  { id: 'como-testar', title: 'Como testar', rules: ['Usando as Perícias', 'Testes Contra uma Classe de Dificuldade (CD)', 'Testes Opostos', 'Testes sem Rolagens', 'Prestar Ajuda', 'Testes de Habilidades'] },
  { id: 'situacoes-especiais', title: 'Situações especiais', rules: ['Penalidade de Armadura', 'Novas Tentativas', 'Condições Favoráveis e Desfavoráveis'] }
];
const placed = ruleGroups.flatMap((group) => group.rules);
if (placed.length !== generalSkillRules.length || generalSkillRules.some((rule) => !placed.includes(rule.title))) {
  throw new Error('Regra geral de perícia sem grupo em pericias-resumo.ts');
}
export const groupedRules = ruleGroups.map((group) => ({
  ...group,
  rules: group.rules.map((title) => generalSkillRules.find((rule) => rule.title === title)!)
}));
