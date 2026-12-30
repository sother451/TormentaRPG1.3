/**
 * Gera module/roll20/pecas-base.mjs: armas, armaduras e escudos do compêndio (data/armas.json e data/armaduras.json) com só o que as
 * peças mágicas precisam. Roda no fim de importar-site.mjs, ou sozinho: node ferramentas/pecas-base.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(import.meta.dirname, "..");
const DESTINO = path.join(RAIZ, "module", "roll20", "pecas-base.mjs");
const ler = (nome) => JSON.parse(fs.readFileSync(path.join(RAIZ, "data", `${nome}.json`), "utf8"));

/** "1.000 TO (35 TO)" → 1000; "---" → null (sem preço no 1.3). */
const preco_ = (t) => { const n = /\d[\d.]*/.exec(String(t ?? ""))?.[0]; return n ? Number(n.replace(/\./g, "")) : null; };

export function textoDasBases() {
  const linhas = (lista, dados) => lista.map((i) => `  ${JSON.stringify(i.name)}: ${JSON.stringify(dados(i.system))}`).join(",\n");
  const armas = ler("armas").filter((i) => /\d/.test(i.system.dano) && i.name !== "Ataque Desarmado" && !/Alquímicas|Cerco/.test(i.system.categoria));
  return `/** Gerado por ferramentas/pecas-base.mjs a partir de data/armas.json e data/armaduras.json. Não editar à mão. */\n`
    + `export const ARMAS_BASE = {\n${linhas(armas, ({ tipoAtaque, tipoDano, dano, critico, propriedades, categoria, preco, peso }) => ({ tipoAtaque, tipoDano, dano, critico, propriedades, categoria, preco: preco_(preco), peso }))}\n};\n`
    + `export const ARMADURAS_BASE = {\n${linhas(ler("armaduras"), ({ categoria, ca, maxDex, penalidade, escudo, preco, peso }) => ({ categoria, ca, maxDex, penalidade, escudo, preco: preco_(preco), peso }))}\n};\n`;
}
export const gravarBases = () => fs.writeFileSync(DESTINO, textoDasBases(), "utf8");
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) gravarBases();
