import classIcons from './class-icons.json';
import { classDetails } from './class-details/index';

/** Símbolos de classes da comunidade, pelo id na wiki. Sem símbolo, o site mostra a primeira letra do nome. */
const own = new Set(classDetails.map((detail) => detail.slug));
export const communityIcons = Object.fromEntries(Object.entries(classIcons).filter(([slug]) => !own.has(slug)).map(([slug, icon]) => [slug, icon.path]));
