import { skills } from './pericias';

const short: Record<string, string> = { Força: 'For', Destreza: 'Des', Constituição: 'Con', Inteligência: 'Int', Sabedoria: 'Sab', Carisma: 'Car' };
/** "Atletismo" vira "Atletismo (For)". As páginas passam isto pronto, para o navegador não baixar todas as perícias. */
export const skillLabels = Object.fromEntries(skills.map((skill) => [skill.name, skill.ability && short[skill.ability] ? `${skill.name} (${short[skill.ability]})` : skill.name]));
