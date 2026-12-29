/**
 * Inventário: itens físicos do compêndio entram no Inventário e são equipados de lá.
 * - arma: equipar cria a linha em Ataques (ligada à linha do inventário); desequipar apaga;
 * - armadura / escudo: equipar preenche "Armadura e escudo" (só uma armadura e um escudo por vez);
 * - item mágico: armaduras e acessórios ocupam uma vaga de "Equipamento Mágico" (Item 1 a 4, depois Item Extra) e o efeito entra
 *   na ficha (itens-magicos.mjs). Arma, armadura e escudo mágicos também preenchem Ataques e "Armadura e escudo" (pecas-magicas.mjs);
 * - equipamento comum: só fica no inventário.
 * Puro (testável em Node): devolve os updates; quem grava é o ator.
 */
import { linhaDeItem, textoDeHtml } from "./do-item.mjs";
import { atualizacaoDeVaga, trocarDeVaga } from "./itens-magicos.mjs";
import { pecaMagica, removerPeca } from "./pecas-magicas.mjs";

export const TIPOS_DE_INVENTARIO = ["arma", "armadura", "equipamento", "itemMagico"];

const ARMADURA_VAZIA = { armadura: "", armadura_ca: 0, armadura_max_des: 0, armadura_penalidade: 0, armadura_type: "None", armadura_equipado: false };
const ESCUDO_VAZIO = { escudo: "", escudo_ca: 0, escudo_penalidade: 0, escudo_equip: false };

/** Item do compêndio → linha do inventário (com os dados para equipar depois). */
export function linhaDeInventario(item) {
  const s = item.system ?? {};
  const tipo = item.type === "armadura" && s.escudo ? "escudo" : item.type;
  const destino = linhaDeItem(item);
  return {
    xitem_nome: item.name,
    xitem_qtd: Number(s.quantidade) || 1,
    xitem_peso: Number(s.peso) || 0,
    xitem_descricao: textoDeHtml(s.descricao),
    xitem_tipo: tipo,
    xitem_dados: JSON.stringify(destino?.dados ?? destino?.campos ?? {}),
    xitem_equipado: false
  };
}

/**
 * Fichas até a 0.8.7 guardavam só a primeira linha da descrição, cortada em 250 letras: volta o texto inteiro do compêndio.
 * Só mexe em item com o nome do compêndio e o texto cortado intacto; o que o jogador escreveu fica.
 * @param {{name: string, system: {descricao: string}}[]} itens  itens dos compêndios
 */
export function sincronizacaoDasDescricoes(system, itens) {
  const update = {}, inteiros = new Map();
  for (const i of itens) {
    const texto = textoDeHtml(i.system?.descricao), corte = texto.split("\n")[0].slice(0, 250).trim();
    if (corte && corte !== texto) inteiros.set(`${i.name}\n${corte}`, texto);
  }
  for (const [id, linha] of Object.entries(system.rep_itens ?? {})) {
    const texto = inteiros.get(`${linha.xitem_nome}\n${String(linha.xitem_descricao ?? "").trim()}`);
    if (texto) update[`system.rep_itens.${id}.xitem_descricao`] = texto;
  }
  return update;
}

/** "armadura" ou "escudo", comum ou mágico; "" para o resto. */
function protecaoDaLinha(system, linha) {
  const tipo = linha.xitem_tipo === "itemMagico" ? pecaMagica(system, linha)?.tipo : linha.xitem_tipo;
  return ["armadura", "escudo"].includes(tipo) ? tipo : "";
}

/** Só uma armadura (e um escudo) por vez: a anterior volta a ficar só no inventário. */
function tirarAsOutras(system, id, op) {
  const update = {}, protecao = protecaoDaLinha(system, system.rep_itens[id]);
  if (!protecao) return update;
  for (const [outroId, outro] of Object.entries(system.rep_itens)) {
    if (outroId === id || !outro.xitem_equipado || protecaoDaLinha(system, outro) !== protecao) continue;
    update[`system.rep_itens.${outroId}.xitem_equipado`] = false;
    if (outro.xitem_tipo !== "itemMagico") continue;
    Object.assign(update, removerPeca(system, outroId, op.apagar, { armadura: ARMADURA_VAZIA, escudo: ESCUDO_VAZIO }));
    // Armadura mágica no lugar de outra: fica com a mesma vaga
    if (protecao === "armadura" && system.rep_itens[id].xitem_tipo === "itemMagico") Object.assign(update, trocarDeVaga(system, outroId, id));
    else Object.assign(update, atualizacaoDeVaga(system, outroId, false, op));
  }
  return update;
}

const lerDados = (linha) => {
  try { return JSON.parse(linha?.xitem_dados || "{}"); } catch { return {}; }
};
const comPrefixo = (campos) => Object.fromEntries(Object.entries(campos).map(([k, v]) => [`system.${k}`, v]));

/**
 * Update para equipar/desequipar a linha `id` do inventário.
 * @param {object} system  dados salvos do ator (system._source)
 * @param {string} id
 * @param {boolean} equipar
 * @param {object} op
 * @param {() => string} op.novoId                 gera ids de linha
 * @param {(caminho: string, chave: string) => object} op.apagar   operação de remover chave
 * @returns {object} update plano (chaves "system.x")
 */
export function atualizacaoDeEquipar(system, id, equipar, { novoId, apagar }) {
  const itens = system.rep_itens ?? {};
  const linha = itens[id];
  if (!linha) return {};
  const dados = lerDados(linha);
  const update = { [`system.rep_itens.${id}.xitem_equipado`]: equipar };

  switch (linha.xitem_tipo) {
    case "arma": {
      const ligadas = Object.entries(system.rep_arma ?? {}).filter(([, a]) => a.xarma_origem === id);
      if (equipar && !ligadas.length) {
        const ordem = Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0)) + 1;
        update[`system.rep_arma.${novoId()}`] = { ...dados, xarma_origem: id, ordem };
      }
      if (!equipar) for (const [rid] of ligadas) Object.assign(update, apagar("system.rep_arma", rid));
      break;
    }
    case "armadura":
    case "escudo": {
      const ehEscudo = linha.xitem_tipo === "escudo";
      if (equipar) {
        Object.assign(update, tirarAsOutras(system, id, { novoId, apagar }));
        Object.assign(update, comPrefixo(ehEscudo ? { ...ESCUDO_VAZIO, ...dados, escudo_equip: true }
          : { ...ARMADURA_VAZIA, ...dados, armadura_equipado: true }));
      } else {
        const nomeAtual = ehEscudo ? system.escudo : system.armadura;
        const nomeItem = ehEscudo ? dados.escudo : dados.armadura;
        if (!nomeAtual || nomeAtual === nomeItem) Object.assign(update, comPrefixo(ehEscudo ? ESCUDO_VAZIO : ARMADURA_VAZIA));
      }
      break;
    }
    case "itemMagico": {
      if (!equipar) {
        Object.assign(update, removerPeca(system, id, apagar, { armadura: ARMADURA_VAZIA, escudo: ESCUDO_VAZIO }), atualizacaoDeVaga(system, id, false, { novoId, apagar }));
        break;
      }
      // Os números entram na sincronização (sincronizacaoDePecas); aqui o lugar fica vazio para ela
      const outras = tirarAsOutras(system, id, { novoId, apagar }), protecao = protecaoDaLinha(system, linha);
      if (protecao) Object.assign(update, comPrefixo(protecao === "escudo" ? ESCUDO_VAZIO : ARMADURA_VAZIA));
      Object.assign(update, outras, outras[`system.rep_itens.${id}.xitem_vaga`] ? {} : atualizacaoDeVaga(system, id, true, { novoId, apagar }));
      break;
    }
    default:
      break;
  }
  return update;
}
