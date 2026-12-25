/**
 * Magias copiadas de uma versão antiga do sistema. A v0.2.0 criava no mundo o compêndio "Tormenta 1.3 · Magias"; atualizar
 * o sistema troca só os compêndios dele, e esse ficava com o texto velho e com as versões ("Misseis Mágicos Maior")
 * separadas. Ao abrir o mundo, ele é deixado igual à lista do site, sem perguntar (pedido da mesa).
 * Cópias que alguém pôs em outro lugar (aba Itens...) não são mexidas: a troca é feita ao arrastar para a ficha.
 * As regras ficam em module/roll20/magias.mjs (planoDeLimpeza).
 */
import { anotacaoDoItem, atualDaCopia, itemAntigo, planoDeLimpeza } from "./roll20/magias.mjs";
import { carregarIndiceDeMagias } from "./roll20/catalogo.mjs";

const PACOTE = "tormenta13.magias";
export const PACOTE_ANTIGO = "world.tormenta13-magias";
const CAMPOS = ["type", "flags.tormenta13.source", "system.descricao", "system.procedencia", "system.ciclo"];

/** Magias do compêndio do sistema (só nome, procedência e círculo). */
const lerCompendio = async () => Array.from(await game.packs.get(PACOTE)?.getIndex({ fields: ["system.procedencia", "system.ciclo"] }) ?? []);

/** Item a usar na ficha no lugar de uma cópia antiga. O que não é cópia antiga volta como veio. */
export async function magiaAtual(item) {
  if (!itemAntigo(item)) return { item, versao: false };
  try {
    const { atual, versao } = atualDaCopia(item, await carregarIndiceDeMagias(), await lerCompendio());
    if (atual) return { item: await game.packs.get(PACOTE).getDocument(atual._id), versao };
  } catch (erro) {
    console.error("tormenta13 | magia do compêndio", erro);
  }
  return { item, versao: false };
}

const emPartes = (lista, n = 100) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, (i + 1) * n));

async function limpar(pacote, { copias, faltam }) {
  const Item = foundry.documents.Item.implementation;
  const pack = pacote.collection;
  const atuais = new Map((await game.packs.get(PACOTE).getDocuments()).map((d) => [d.id, d.toObject()]));
  // As pastas da cópia têm os nomes das do compêndio ("4º ciclo").
  const pastas = new Map(Array.from(pacote.folders, (f) => [f.name, f.id]));
  const naPasta = (ciclo) => (pastas.has(`${ciclo}º ciclo`) ? { folder: pastas.get(`${ciclo}º ciclo`) } : {});
  const novas = faltam.map((m) => {
    const { name, type, img, system, flags } = atuais.get(m._id);
    return { name, type, img, system, flags, ...naPasta(system.ciclo) };
  });
  const mudancas = copias.filter((p) => p.acao !== "apagar").map((p) => {
    if (p.acao === "limpar") return { _id: p.item._id, "system.descricao": p.descricao };
    const { name, system, flags } = atuais.get(p.atual._id);
    return { _id: p.item._id, name, "flags.tormenta13": flags.tormenta13, ...naPasta(system.ciclo),
      system: { ...system, descricao: system.descricao + anotacaoDoItem(p.item.system.descricao) } };
  });
  const apagar = copias.filter((p) => p.acao === "apagar").map((p) => p.item._id);
  // Primeiro as que faltam: se parar no meio, na próxima vez o resto ainda é reconhecido como lista inteira.
  for (const parte of emPartes(novas)) await Item.createDocuments(parte, { pack });
  for (const parte of emPartes(apagar)) await Item.deleteDocuments(parte, { pack });
  for (const parte of emPartes(mudancas)) await Item.updateDocuments(parte, { pack });
}

/** Ao abrir o mundo (só no cliente do mestre): acerta o compêndio que a v0.2.0 criou. Sem cópias antigas, não faz nada. */
export async function limparMagiasAntigas() {
  if (game.users.activeGM !== game.user) return;
  const pacote = game.packs.get(PACOTE_ANTIGO);
  if (!pacote) return;
  const trancado = pacote.locked;
  try {
    const compendio = await lerCompendio();
    if (!compendio.length) return;
    const itens = Array.from(await pacote.getIndex({ fields: CAMPOS }));
    const plano = planoDeLimpeza(itens, await carregarIndiceDeMagias(), compendio);
    if (!plano.copias.length) return;
    ui.notifications.info("Atualizando a lista de magias deste mundo. Não feche o Foundry.");
    if (trancado) await pacote.configure({ locked: false });
    await limpar(pacote, plano);
    ui.notifications.info("Lista de magias pronta, igual à do site.");
  } catch (erro) {
    console.error("tormenta13 | limpeza de magias", erro);
    ui.notifications.error("Não foi possível atualizar a lista de magias (veja o console, F12).");
  } finally {
    if (trancado && !pacote.locked) await pacote.configure({ locked: true });
  }
}
