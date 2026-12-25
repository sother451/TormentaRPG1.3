/**
 * Gera data/racas-indice.json (nome → pacotes de atributo, tamanhos com deslocamento, voo, natação, escalada)
 * o texto sem HTML (traços raciais nos pré-requisitos) e a lista de traços (linha da aba Habilidades) a partir do texto das raças (data/racas.json), com module/roll20/racas.mjs → regraDaRaca.
 * A ficha usa o índice no bloco Raça da aba Progressão.
 *
 *   node ferramentas/enriquecer-racas.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { regraDaRaca } from "../module/roll20/racas.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const racas = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "racas.json"), "utf8"));
// texto: descrição sem HTML (traços como Faro, Asas, Arma natural, para os pré-requisitos de talentos)
const semHtml = (h) => String(h ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const tracos = (h) => [...String(h ?? "").matchAll(/<li>(.*?)<\/li>/gs)].map((m) => semHtml(m[1]).replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#39;/g, "'"));
const indice = Object.fromEntries(racas.map((r) => [r.name, { ...regraDaRaca(r.system.descricao), texto: semHtml(r.system.descricao), tracos: tracos(r.system.descricao) }]));
fs.writeFileSync(path.join(RAIZ, "data", "racas-indice.json"), JSON.stringify(indice) + "\n", "utf8");
console.log(`${racas.length} raças no índice`);
