/**
 * Lançar magias (regras da mesa, 1.3):
 * - custo em PM = círculo, gasto ao lançar (círculo 0 custa 0);
 * - multiclasse: os PM não se somam; a magia gasta da reserva da sua tradição (linha de PM com Arcanas/Divinas).
 *   Magia das duas listas (procedência "Nenhum") ou sem reserva da tradição gasta da reserva marcada "Uso";
 * - "Aprimorar (+X PM)": a ficha pergunta quantas vezes e soma o PM extra;
 * - versões mais fortes ("Aprimorar" com custo fechado: Curar Ferimentos Leves em Massa, 5 PM) vêm do índice do
 *   compêndio, pelo nome da magia; a ficha pergunta qual e cobra o custo dela;
 * - magia de cura rola "Cura" no lugar de "Dano": soma metade do nível (não os outros bônus de dano mágico);
 *   cura acelerada não soma nada.
 * Puro (testável em Node).
 */
import { inteiro } from "./motor.mjs";

const ordenadas = (secao) => Object.entries(secao ?? {}).sort(([, a], [, b]) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";

/**
 * Linha de PM que paga a magia.
 * @param {object} system
 * @param {string} procedencia  "Arcana" | "Divina" | "Nenhum"
 * @returns {string|null} id da linha em rep_pms
 */
export function reservaDaMagia(system, procedencia) {
  const linhas = ordenadas(system.rep_pms);
  if (!linhas.length) return null;
  if (procedencia === "Arcana" || procedencia === "Divina") {
    const daTradicao = linhas.filter(([, l]) => l.xpm_tradicao === procedencia);
    if (daTradicao.length) return (daTradicao.find(([, l]) => marcado(l.xpm_uso)) ?? daTradicao[0])[0];
  }
  return (linhas.find(([, l]) => marcado(l.xpm_uso)) ?? linhas.find(([, l]) => !l.xpm_tradicao) ?? linhas[0])[0];
}

const chaveDaMagia = (nome) => String(nome ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\(absoluta\)/, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/ i$/, "");

/** Magia do índice pelo nome da ficha (tolera acento, maiúscula e "(Absoluta)" dos nomes antigos). */
export function magiaDoIndice(indice, nome) {
  const exata = indice?.[String(nome ?? "").trim()];
  if (exata) return exata;
  const s = chaveDaMagia(nome);
  const achado = s && Object.keys(indice ?? {}).find((n) => chaveDaMagia(n) === s);
  return achado ? indice[achado] : null;
}

/** Versões que a magia da ficha pode usar, com o custo da tradição dela. */
export function versoesDaMagia(linha, indice) {
  const versoes = magiaDoIndice(indice, linha.xmagias_nome)?.versoes ?? [];
  const tradicao = linha.xmagias_procedencia;
  return versoes.flatMap((v) => {
    if (!v.listas) return [v];
    if (tradicao !== "Arcana" && tradicao !== "Divina") {
      return Object.entries(v.listas).map(([lista, pm]) => ({ ...v, pm, nome: `${v.nome} (${lista})` }));
    }
    return v.listas[tradicao] === undefined ? [] : [{ ...v, pm: v.listas[tradicao] }];
  });
}

/** PM total de um lançamento. A versão tem o seu próprio custo, no lugar do custo da magia base. */
export const custoDoLancamento = (linha, vezes = 0, versao = null) => versao ? versao.pm :
  Math.max(0, inteiro(linha.xmagias_pm)) + Math.max(0, inteiro(vezes)) * Math.max(0, inteiro(linha.xmagias_aprimorar));

const LINHA_DANO = "{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}";

/**
 * Macro da magia com Cura no lugar de Dano, sem a linha de dano quando a magia não tem dano, e com o gasto de PM.
 * Macros que o jogador reescreveu (sem a linha de dano padrão) só ganham a linha de PM.
 * @param {{cura?: boolean, acelerada?: boolean, semDano?: boolean, gasto?: number, vezes?: number, restante?: number|null, versao?: object|null}} info
 */
export function macroDeMagia(macro, { cura = false, acelerada = false, semDano = false, gasto = 0, vezes = 0, restante = null, versao = null } = {}) {
  let texto = String(macro ?? "");
  // Versão com dano ou cura próprios: rola os dela.
  if (versao?.dano) {
    texto = texto.replaceAll("@{xmagias_dano}", versao.dano);
    [cura, semDano] = [versao.cura, false];
  }
  const linhaDano = versao?.dano ? LINHA_DANO.replace("@{xmagias_dano}", versao.dano) : LINHA_DANO;
  if (texto.includes(linhaDano)) {
    if (semDano) texto = texto.replace(linhaDano, "");
    else if (cura) texto = texto.replace(linhaDano, `{{Cura: [[${versao?.dano || "@{xmagias_dano}"}${acelerada ? "" : " + @{meio_nivel}"}]]}}`);
  }
  if (versao) texto += `{{Versão: ${versao.nome}}}`;
  if (gasto > 0 || vezes > 0) {
    const partes = [`${gasto} PM`];
    if (vezes > 0) partes.push(`aprimorada ${vezes}×`);
    if (restante !== null) partes.push(`restam ${restante}`);
    texto += `{{PM: ${partes.join(", ")}}}`;
  }
  return texto;
}

/** Magia que concede cura acelerada (Imbuir Cura Acelerada e versões): o valor é fixo, sem metade do nível. */
export const curaAcelerada = (linha) => /cura acelerada/i.test(String(linha.xmagias_nome ?? ""))
  || /recebe cura acelerada/i.test(String(linha.xmagias_descricao ?? ""));

/** A linha não tem rolagem de dano (campo vazio ou "0"). */
export const semDano = (linha) => ["", "0"].includes(String(linha.xmagias_dano ?? "").trim());

/**
 * Fichas criadas antes do custo em PM: magias com PM 0 (ou sem dano) recebem custo, dano, cura e Aprimorar do
 * compêndio, pelo nome. O que o jogador já preencheu (PM diferente de 0, dano escrito) fica.
 * @param {Record<string, {pm, dano, cura, aprimorar}>} indice  data/magias-indice.json
 */
export function atualizacaoDeMagias(system, indice) {
  const update = {};
  for (let ciclo = 0; ciclo <= 9; ciclo++) {
    for (const [id, linha] of Object.entries(system[`rep_magias${ciclo}`] ?? {})) {
      const ref = magiaDoIndice(indice, linha.xmagias_nome);
      if (!ref) continue;
      const caminho = `system.rep_magias${ciclo}.${id}`;
      if (!inteiro(linha.xmagias_pm) && ref.pm) update[`${caminho}.xmagias_pm`] = ref.pm;
      if (semDano(linha) && ref.dano) {
        update[`${caminho}.xmagias_dano`] = ref.dano;
        if (ref.cura && !marcado(linha.xmagias_cura)) update[`${caminho}.xmagias_cura`] = true;
      }
      if (!inteiro(linha.xmagias_aprimorar) && ref.aprimorar) update[`${caminho}.xmagias_aprimorar`] = ref.aprimorar;
    }
  }
  return update;
}

const escapar = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Conteúdo da janela "Lançar": versão (se houver) e quantas vezes Aprimorar (se houver). */
export function conteudoDoLancamento(nome, base, porVez, versoes = []) {
  const partes = [];
  if (versoes.length) {
    const opcoes = [`<option value="">${escapar(nome)} (${base} PM)</option>`,
      ...versoes.map((v, i) => `<option value="${i}">${escapar(v.nome)} (${v.pm} PM)</option>`)];
    partes.push(`<p><label>Versão: <select name="versao">${opcoes.join("")}</select></label></p>`);
  }
  if (porVez > 0) {
    partes.push(`<p>${versoes.length ? "Na magia base, cada" : `Custo: ${base} PM. Cada`} Aprimorar soma +${porVez} PM.</p>
      <label>Aprimorar quantas vezes? <input type="number" name="vezes" value="0" min="0" step="1" style="width:5em"></label>`);
  }
  return partes.join("");
}
