import type { ClassDetail } from './class-details/schema';

/**
 * Uma frase de identidade por classe, para o cartão da lista.
 * Só diz quem é a classe: números e regras ficam na página dela.
 */
export const classPitch: Record<string, string> = {
  artifice: 'Inventor que põe magia nos itens e constrói o próprio autômato.',
  barbaro: 'Combatente selvagem, movido pela fúria.',
  bardo: 'Artista que transforma música e histórias em poder.',
  cavaleiro: 'Líder honrado, mais forte ao lado dos aliados.',
  clerigo: 'Voz de um deus, que canaliza o poder divino.',
  cruzado: 'Soldado da fé, com arma e armadura abençoadas.',
  usurpador: 'Ladrão de poderes, que aprende observando o inimigo.',
  druida: 'Guardião da natureza, que assume formas selvagens.',
  metamorfo: 'Predador que trocou as armas pelo corpo de uma fera.',
  'senhor-das-feras': 'Líder de uma matilha que luta ao seu lado.',
  guerreiro: 'Mestre das armas, treinado em golpes e posturas.',
  samurai: 'Seguidor do Bushido, ligado às armas dos ancestrais.',
  ladino: 'Especialista em armadilhas e golpes traiçoeiros.',
  ninja: 'Sombra silenciosa, cheia de truques.',
  'cavaleiro-arcano': 'Combatente que cria armas de energia mágica.',
  cronomante: 'Mago que dobra o tempo a seu favor.',
  'geomante-naturalista': 'Mago dos elementos, unido a um servo elemental.',
  necromante: 'Mago da morte, que fala com os mortos-vivos.',
  numeromante: 'Mago que trata a magia como uma equação.',
  monge: 'Artista marcial que luta com o corpo e o chi.',
  paladino: 'Campeão de um deus, que cura e pune pelas mãos.',
  ranger: 'Caçador que estuda e persegue suas presas.',
  'algoz-da-tormenta': 'Combatente corrompido, com armas que brotam do corpo.',
  'alquimista-drogadora': 'Criadora de poções, transformada pela própria alquimia.',
  'bruxa-da-tormenta': 'Conjuradora entregue à corrupção da Tormenta.',
  'cavaleiro-da-morte': 'Guerreiro reerguido, montado em um corcel morto-vivo.',
  'cavaleiro-do-corvo': 'Batedor que age atrás das linhas inimigas.',
  'mestre-das-bonecas': 'Conjuradora que luta por meio de bonecas arcanas.',
  'medico-de-salistick': 'Cirurgião que dispensa os deuses para salvar vidas.',
  'herdeiro-draconico': 'Portador do sangue de um dragão, que desperta no corpo.'
};

export const classTags = {
  magia: 'Lança magias',
  pesada: 'Armadura pesada',
  companheiro: 'Companheiro ou montaria'
};

const withCompanion = new Set([
  'artifice', 'cavaleiro', 'cavaleiro-da-morte', 'druida', 'geomante-naturalista',
  'mestre-das-bonecas', 'necromante', 'paladino', 'ranger', 'senhor-das-feras'
]);

export const tagsOf = (detail: ClassDetail) => [
  (detail.progression.headers.includes('Magias') || detail.sections.some((section) => section.title === 'Magias')) && 'magia',
  /pesadas/.test(detail.basics.bonusTalents ?? '') && 'pesada',
  withCompanion.has(detail.slug) && 'companheiro'
].filter((tag): tag is keyof typeof classTags => !!tag);
