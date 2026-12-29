/**
 * Gera module/roll20/magias-da-forja.mjs: cada magia do compêndio e cada versão dela (Aprimorar), com só o que varinhas, cajados e
 * itens de poder precisam. Roda no fim de importar-site.mjs, ou sozinho: node ferramentas/magias-da-forja.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { tradicoesDaMagia, versoesDaMagia } from "../module/roll20/magias.mjs";
import { partesDoTexto } from "../module/roll20/chat-da-magia.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const ler = (nome) => JSON.parse(fs.readFileSync(path.join(RAIZ, "data", `${nome}.json`), "utf8"));

/** "Varinhas (...) com uma ou mais criaturas como alvo": o site não diz o alvo de algumas magias, e essas passam. */
const AREA = /^(explos|emana|dispers|c[íi]rculo|cone|nuvem|cubo|quadrado|cilindro|esfera|linha|raio de|\d+ (cubo|quadrado))/i;
const CRIATURA = /criatura|humanoide|anima(l|is)\b|mortos?-vivos?|pessoa|aliado|inimigo|conjurador|esp[íi]rito|familiar|voc[êe]|^raio$/i;
export const temCriaturaComoAlvo = (alvo) => !alvo || (!AREA.test(alvo) && CRIATURA.test(alvo));

export function textoDasMagias() {
  const indice = ler("magias-indice"), linhas = [];
  for (const m of ler("magias")) {
    const { dados } = linhaDeItem(m), t = tradicoesDaMagia(m), tradicao = t.length === 1 ? t[0] : "", { versoes } = partesDoTexto(dados);
    linhas.push([m.name, "", Number(m.system.ciclo) || 0, temCriaturaComoAlvo(m.system.alvo) ? 1 : 0, m.system.escola, tradicao]);
    for (const v of versoesDaMagia(dados, indice)) {
      const texto = versoes.find((x) => x.nome === v.nome.replace(/ \((?:Arcana|Divina)\)$/, ""))?.texto ?? "";
      const area = /^Área: (.*)$/m.exec(texto)?.[1], alvo = /^(?:Alvo|Alvo\/Área): (.*)$/m.exec(texto)?.[1] ?? (area ? `Emanação ${area}` : m.system.alvo);
      linhas.push([m.name, v.nome, v.pm, temCriaturaComoAlvo(alvo) ? 1 : 0, m.system.escola, tradicao]);
    }
  }
  return `/** Gerado por ferramentas/magias-da-forja.mjs a partir de data/magias.json e data/magias-indice.json. Não editar à mão. */\n`
    + `/** [magia, versão ("" = a base), ciclo (= PM), tem criatura como alvo, escolas, tradição ("" = as duas)] */\n`
    + `export const MAGIAS = [\n${linhas.map((l) => `  ${JSON.stringify(l)}`).join(",\n")}\n];\n`;
}
export const gravarMagias = () => fs.writeFileSync(path.join(RAIZ, "module", "roll20", "magias-da-forja.mjs"), textoDasMagias(), "utf8");
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) gravarMagias();
