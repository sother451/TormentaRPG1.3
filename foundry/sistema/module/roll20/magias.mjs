/**
 * Lançar magias (regras da mesa, 1.3):
 * - custo em PM = círculo, gasto ao lançar (círculo 0 custa 0);
 * - multiclasse: os PM não se somam; a magia gasta da reserva da sua tradição (linha de PM com Arcanas/Divinas).
 *   Magia das duas listas (procedência "Nenhum") ou sem reserva da tradição gasta da reserva marcada "Uso";
 * - Aprimorar: ao lançar, o jogador marca "Aprimorar" e escolhe quantos PM gastar. As opções (cada custo total, com o
 *   nome, o dano e o efeito daquela versão) vêm do índice do compêndio, pelo nome da magia; o máximo é o maior nível de
 *   magia que o personagem usa. Magia que não está no compêndio: PM a mais livre;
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
export const custoDoLancamento = (linha, versao = null, extra = 0) => versao ? versao.pm :
  Math.max(0, inteiro(linha.xmagias_pm)) + Math.max(0, inteiro(extra));

/** Níveis de classe por nível de magia (tabelas das classes do site) e o maior nível de magia da classe. */
const CONJURADORES = {
  druida: [2, 9], clerigo: [2, 9], usurpador: [2, 9], necromante: [2, 9], cronomante: [2, 9], "geomante naturalista": [2, 9],
  geomante: [2, 9], naturalista: [2, 9], numeromante: [2, 9], ranger: [3, 6], "senhor das feras": [3, 6], cruzado: [3, 6], artifice: [3, 6]
};

/** Maior nível de magia que o personagem usa (é o máximo de PM num Aprimorar); null se nenhuma classe dele tem tabela. */
export function maiorNivelDeMagia(system) {
  const niveis = Object.values(system.rep_class ?? {}).flatMap((c) => {
    const [passo, maximo] = CONJURADORES[chaveDaMagia(c.xclass_nome)] ?? [];
    const nivel = inteiro(c.xclasse_nivel);
    return passo && nivel > 0 ? [Math.min(maximo, 1 + Math.floor((nivel - 1) / passo))] : [];
  });
  return niveis.length ? Math.max(...niveis) : null;
}

/** Magia de nível 0: dados de dano a mais = maior nível de magia que o personagem usa − 2 (nunca negativo). */
export const dadosDoNivelZero = (maximo) => Math.max(0, (maximo ?? 0) - 2);

/** "1d3+1" com 3 dados a mais → "4d3+1". */
export const somarDadosDeDano = (dano, mais) => String(dano ?? "").replace(/(\d+)d(\d+)/, (_, n, faces) => `${Number(n) + mais}d${faces}`);

const LINHA_DANO = "{{Dano: [[@{xmagias_dano} + @{dano_magia} ]]}}";

/**
 * Macro da magia com Cura no lugar de Dano, sem a linha de dano quando a magia não tem dano, e com o gasto de PM.
 * Macros que o jogador reescreveu (sem a linha de dano padrão) só ganham a linha de PM.
 * @param {{cura?: boolean, acelerada?: boolean, semDano?: boolean, gasto?: number, extra?: number, restante?: number|null, versao?: object|null}} info
 */
export function macroDeMagia(macro, { cura = false, acelerada = false, semDano = false, gasto = 0, extra = 0, restante = null, versao = null, efeito = "", detalhes = "", dano = "", dadosExtras = 0 } = {}) {
  let texto = String(macro ?? "");
  // Versão com dano ou cura próprios: rola os dela.
  if (versao?.dano) {
    texto = texto.replaceAll("@{xmagias_dano}", versao.dano);
    [cura, semDano] = [versao.cura, false];
  }
  const linhaDano = versao?.dano ? LINHA_DANO.replace("@{xmagias_dano}", versao.dano) : LINHA_DANO;
  if (dadosExtras > 0 && !versao && !cura && !semDano && /\d+d\d+/.test(dano) && texto.includes(linhaDano)) {
    texto = texto.replace(linhaDano, linhaDano.replace("@{xmagias_dano}", somarDadosDeDano(dano, dadosExtras)));
    texto += `{{Nível 0: +${dadosExtras} dado${dadosExtras > 1 ? "s" : ""} de dano (maior nível de magia − 2)}}`;
  } else if (texto.includes(linhaDano)) {
    if (semDano) texto = texto.replace(linhaDano, "");
    else if (cura) texto = texto.replace(linhaDano, `{{Cura: [[${versao?.dano || "@{xmagias_dano}"}${acelerada ? "" : " + @{meio_nivel}"}]]}}`);
  }
  if (detalhes) texto = texto.replace("{{@{xmagias_descricao}}}", "{{@{xmagias_detalhes}}}{{@{xmagias_descricao}}}");
  const daVersao = versao ? [versao.nome, versao.efeito].filter(Boolean).join(": ") : efeito;
  if (daVersao) texto += `{{Versão: ${daVersao}}}`;
  if (gasto > 0) {
    const partes = [`${gasto} PM`];
    if (extra > 0) partes.push(`${extra} a mais em Aprimorar`);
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
 * Texto que as versões antigas do sistema punham na caixa da magia: começava com "Procedência: ..." (o que as caixas da
 * linha já mostram) e terminava com "Listas/Classes" e "Fonte".
 */
const CABECALHO = /^(?:(?:Procedência|Escola|Execução|Alcance|Alvo\/Área|Duração|Resistência): [^\n]*\n+)+/;
const RODAPE = /\n*(?:Listas|Classes): [^\n]*(?:\n+Fonte: [^\n]*)?|\n+Fonte: [^\n]*/;
export const textoAntigo = (texto) => /^Procedência: /.test(String(texto ?? "").trim());

/** Sem o cabeçalho e o rodapé antigos, e com as linhas partidas no meio da frase juntas de novo. */
export function limparTextoAntigo(texto) {
  return String(texto).replace(/\r/g, "").trim().replace(CABECALHO, "").replace(RODAPE, "")
    .replace(/([^\n.!?:;])\n(?=[^\n•*-])/g, "$1 ").trim();
}

/** Alguma magia da ficha ainda tem o texto antigo? (só então vale carregar data/magias-textos.json) */
export const temTextoAntigo = (system) => Array.from({ length: 10 }, (_, n) => Object.values(system[`rep_magias${n}`] ?? {})).flat()
  .some((l) => textoAntigo(l.xmagias_descricao));

/**
 * Fichas antigas: magias com PM 0 (ou sem dano) recebem custo, dano e cura do compêndio, pelo nome, e o texto antigo vira
 * o do site. O que o jogador preencheu (PM diferente de 0, dano escrito, anotação depois da Fonte) fica.
 * @param {Record<string, {pm, dano, cura}>} indice  data/magias-indice.json
 * @param {Record<string, {texto, detalhes}>} textos  data/magias-textos.json
 */
export function atualizacaoDeMagias(system, indice, textos = {}) {
  const update = {};
  for (let ciclo = 0; ciclo <= 9; ciclo++) {
    for (const [id, linha] of Object.entries(system[`rep_magias${ciclo}`] ?? {})) {
      const caminho = `system.rep_magias${ciclo}.${id}`;
      if (textoAntigo(linha.xmagias_descricao)) {
        const novo = magiaDoIndice(textos, linha.xmagias_nome);
        const anotacao = String(linha.xmagias_descricao).split(/\nFonte: [^\n]*/)[1]?.trim() ?? "";
        update[`${caminho}.xmagias_descricao`] = novo ? [novo.texto, anotacao].filter(Boolean).join("\n\n") : limparTextoAntigo(linha.xmagias_descricao);
        if (novo && !linha.xmagias_detalhes) update[`${caminho}.xmagias_detalhes`] = novo.detalhes;
      }
      const ref = magiaDoIndice(indice, linha.xmagias_nome);
      if (!ref) continue;
      if (!inteiro(linha.xmagias_pm) && ref.pm) update[`${caminho}.xmagias_pm`] = ref.pm;
      if ((semDano(linha) || (ref.danoAntigo && linha.xmagias_dano === ref.danoAntigo)) && ref.dano) {
        update[`${caminho}.xmagias_dano`] = ref.dano;
        if (ref.cura && !marcado(linha.xmagias_cura)) update[`${caminho}.xmagias_cura`] = true;
      }
    }
  }
  return update;
}

const escapar = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Conteúdo da janela "Lançar": caixa Aprimorar e quantos PM gastar. Os campos só aparecem com a caixa marcada (CSS).
 * @param {{nome, base, opcoes: object[], regra?: string, maximo?: number|null, disponivel?: number|null}} info
 *   opcoes vazio = magia fora do compêndio: PM a mais livre
 */
export function conteudoDoLancamento({ nome, base, opcoes = [], regra = "", maximo = null, disponivel = null }) {
  const aviso = (pm) => [maximo !== null && pm > maximo ? `acima do seu máximo, ${maximo} PM` : "",
    disponivel !== null && pm > disponivel ? "faltam PM" : ""].filter(Boolean).join("; ");
  const rotulo = (v) => {
    const resumo = [v.efeito, v.dano && !v.efeito?.includes(" cada") ? v.dano : ""].filter(Boolean).join(", ");
    return `${v.pm} PM — ${v.nome}${resumo ? `: ${resumo}` : ""}${aviso(v.pm) ? ` (${aviso(v.pm)})` : ""}`;
  };
  const campo = opcoes.length
    ? `<label>Gastar: <select name="versao">${opcoes.map((v, i) => `<option value="${i}">${escapar(rotulo(v))}</option>`).join("")}</select></label>`
    : `<label>PM a mais: <input type="number" name="extra" value="1" min="1" step="1" style="width:5em"></label>`;
  return `<div class="t13-lancar">
    <p><strong>${escapar(nome)}</strong>: ${base} PM${disponivel !== null ? ` (você tem ${disponivel} PM)` : ""}</p>
    <label class="t13-lancar-caixa"><input type="checkbox" name="aprimorar"> Aprimorar (gastar mais PM)</label>
    <div class="t13-lancar-opcoes">${regra ? `<p class="hint">${escapar(regra)}</p>` : ""}${campo}
    ${maximo !== null ? `<p class="hint">Máximo de PM: ${maximo} (o maior nível de magia que você usa).</p>` : ""}</div>
  </div>`;
}
