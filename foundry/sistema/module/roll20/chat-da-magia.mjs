/**
 * Mensagem da magia no chat: só o que se rola (ataque, dano ou cura, CD com o teste de resistência) e os lembretes.
 * O texto da magia fica recolhido no fim da mensagem e tem um botão próprio na ficha.
 *
 * Só a macro padrão da ficha vira a mensagem curta: a que o jogador reescreveu continua como ele escreveu.
 */
import { FICHA } from "./campos.mjs";
import { dadosDaMagia } from "./ajustes-de-magia.mjs";
import { slug } from "./progressao.mjs";

const escapar = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const semEspacos = (t) => String(t ?? "").replace(/\s+/g, "");
const PADRAO = semEspacos(FICHA.repetiveis.magias1.salvos.macro_texto.inicial);

/** A linha ainda usa a macro padrão da ficha (ou nenhuma)? */
export const macroPadrao = (linha) => ["", PADRAO].includes(semEspacos(linha.macro_texto));

/** Partes do texto: a magia base e cada versão de Aprimorar ({ nome, texto }). */
export function partesDoTexto(linha) {
  const [base, ...resto] = String(linha.xmagias_descricao ?? "").split(/(?:^|\n+)(?=Aprimorar: )/);
  return { base: base.trim(), versoes: resto.map((texto) => ({ nome: /^Aprimorar: (.*?)(?: \([^()]*\))?(?:\n|$)/.exec(texto)?.[1]?.trim() ?? "", texto: texto.trim() })) };
}

/** Texto da versão escolhida ("" = nenhuma). O nome pode vir com a lista: "Nome (Arcana)". */
function textoDaVersao(linha, versao) {
  if (!versao) return "";
  const nome = String(versao.nome ?? "").replace(/ \((?:Arcana|Divina)\)$/i, "");
  return partesDoTexto(linha).versoes.find((v) => v.nome === nome)?.texto ?? "";
}

/** Frases que falam de ataque de toque sem pedir um a quem conjura (proteções e efeitos sobre as armas de outros). */
const NAO_PEDE = /imunidade|prote[çg]|realizam|tornam-se/i;

/** Toques ofensivos cujo texto não cita o ataque: rolam ataque de toque mesmo assim (regra confirmada pela mesa). */
const TOQUE_OFENSIVO = new Set(["amor-incontestavel-de-raviollius", "aprisionamento", "danca-irresistivel", "doenca-plena", "drenar-forca-vital", "envenenamento",
  "infligir-ferimentos-leves", "lagrimas-de-wynna", "magia-perdida", "malogro", "modificar-memoria", "praga", "rogar-maldicao", "teletransporte-ilusorio",
  "toque-do-nada", "toque-enferrujante", "vazio"]);

/** A versão deixa de ser um toque? ("em Massa" ou alcance próprio) */
const perdeOToque = (versao, texto) => /em massa/i.test(versao?.nome ?? "") || /^Alcance: (?!toque)/im.test(texto);

function ataquesDoTexto(texto) {
  const achados = new Set();
  for (const frase of String(texto).split(/(?<=[.!?])\s+|\n/)) {
    if (!/ataques? de toque/i.test(frase) || NAO_PEDE.test(frase)) continue;
    const distancia = /[àa] dist[âa]ncia/i.test(frase);
    if (!distancia || /corpo.a.corpo|desarmad/i.test(frase)) achados.add("cac");
    if (distancia) achados.add("dis");
  }
  return [...achados];
}

/**
 * Ataques que a magia pede: "cac" (toque corpo a corpo) e/ou "dis" (toque à distância).
 * Vale a escolha do jogador na linha (xmagias_ataque); no automático, o texto da versão lançada e, sem ela, o da magia base.
 */
export function ataquesDaMagia(linha, versao = null) {
  const escolha = String(linha.xmagias_ataque ?? "");
  if (escolha === "nao") return [];
  if (escolha === "cac" || escolha === "dis") return [escolha];
  const texto = textoDaVersao(linha, versao);
  const daVersao = ataquesDoTexto(texto);
  if (daVersao.length) return daVersao;
  const daBase = ataquesDoTexto(partesDoTexto(linha).base);
  if (!daBase.length && TOQUE_OFENSIVO.has(slug(linha.xmagias_nome))) daBase.push("cac");
  return perdeOToque(versao, texto) ? daBase.filter((a) => a !== "cac") : daBase;
}

/** Teste de resistência da magia ou da versão; null = não há teste (não mostra CD). */
export function resistenciaDaMagia(linha, versao = null, conhecida = true) {
  const daVersao = /^Teste de Resistência: (.*)$/m.exec(textoDaVersao(linha, versao))?.[1]?.trim();
  const texto = daVersao || dadosDaMagia(linha, 0).resistencia;
  // Magia escrita à mão, sem resistência preenchida: não se sabe, então mostra a CD
  if (!texto) return conhecida ? null : "";
  return /^(nenhuma?|ca)\.?(\s*\(.*\))?$/i.test(texto) ? null : texto.replace(/^Reflexo\b(?!s)/, "Reflexos").replace("reduz a metade", "reduz à metade").replace(/[{}=]/g, "");
}

const NOME_DO_ATAQUE = { cac: "Ataque de toque", dis: "Ataque de toque à distância" };

/** Macro curta, no lugar da padrão. macroDeMagia e macroAjustada continuam o trabalho (cura, PM, versão, ajustes). */
export function macroCurta(linha, { versao = null, conhecida = true } = {}) {
  const resistencia = resistenciaDaMagia(linha, versao, conhecida);
  return "&{template:default} {{name=@{xmagias_nome}}}"
    + ataquesDaMagia(linha, versao).map((a) => `{{${NOME_DO_ATAQUE[a]}: [[1d20+@{toque_${a}}]]}}`).join("")
    + "{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}"
    + (resistencia === null ? "" : `{{CD: [[@{magia_cd}]]${resistencia ? ` ${resistencia}` : ""}}}`);
}

/** Rótulo e valor em duas colunas ("Dano: 12" → "Dano | 12"). Só para a macro curta. */
export const emColunas = (macro) => macro.replace(/\{\{(Ataque de toque(?: à distância)?|Dano(?: \d+)?|Crítico|Cura(?: \d+)?|Níveis afetados(?: \d+)?|CD|PM|Versão|Ajustes|Nível 0): /g, "{{$1=");

/**
 * Texto da magia em HTML: características e descrição.
 * @param {object|null|"todas"} versao  versão lançada, null = só a magia base, "todas" = o texto inteiro
 */
export function textoDaMagia(linha, versao = null) {
  const d = dadosDaMagia(linha, 0);
  const vale = (v) => v && !/^nenhuma?$/i.test(v);
  const linhas = [["Execução", d.tempo], ["Alcance", d.alcance], ["Alvo/Área", d.alvo || linha.xmagias_efeito], ["Duração", d.duracao], ["Resistência", d.resistencia]].filter(([, v]) => vale(v));
  const { base, versoes } = partesDoTexto(linha);
  const textos = versao === "todas" ? [base, ...versoes.map((v) => v.texto)] : [textoDaVersao(linha, versao), base];
  const paragrafos = textos.filter(Boolean).flatMap((t) => t.split(/\n+/)).map((p) => p.trim()).filter(Boolean)
    .map((p) => (p.startsWith("Aprimorar: ") ? `<p><strong>${escapar(p)}</strong></p>` : `<p>${escapar(p)}</p>`));
  if (!linhas.length && !paragrafos.length) return "";
  const tipo = [linha.xmagias_procedencia, linha.xmagias_descritor].filter(vale).map(escapar).join(" · ");
  return (tipo ? `<p><em>${tipo}</em></p>` : "")
    + (linhas.length ? `<p>${linhas.map(([r, v]) => `<strong>${r}:</strong> ${escapar(v)}`).join("<br>")}</p>` : "") + paragrafos.join("");
}

/** O texto recolhido no fim da mensagem: cada um abre para si, sem encher o chat dos outros. */
export function textoRecolhido(linha, versao = null) {
  const texto = textoDaMagia(linha, versao);
  return texto ? `<details class="t13-texto-magia"><summary>Texto da magia</summary>${texto}</details>` : "";
}
