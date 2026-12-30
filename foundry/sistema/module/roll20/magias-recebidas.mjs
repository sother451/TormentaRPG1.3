/**
 * Magias recebidas de aliados. Quem lança guarda os alvos na própria magia ativa (alvos: [{ uuid, nome }]); a ficha de cada alvo ganha uma
 * cópia com `de` (quem lançou). Concentração, rodadas e escolhas são de quem lançou: a cópia só acompanha. Quando a magia sai da ficha de
 * quem lançou, ou o alvo deixa de ser alvo, a cópia sai também.
 * Tudo parte do estado das fichas: conferir de novo não repete nada, e quem estava desconectado se acerta ao entrar.
 * A primeira parte é pura (testável em Node); conferirMagiasRecebidas usa o Foundry.
 */
import { magiasAtivasDe, podeIrParaOutros, resumoDaMagia } from "./bonus-de-magias.mjs";

/** Cópia que entra na ficha do alvo. */
export function copiaParaAlvo(a, quem) {
  const { alvos, linha, vaga, sobra, arma, perdeu, pvTemp, pvDado, ...resto } = a;
  return { ...resto, linha: "", de: { uuid: quem.uuid, nome: quem.nome }, conc: false, rodadas: null, mim: true };
}

/** O que cada ficha deveria ter recebido: Map uuid do alvo → [cópias]. fichas: [{ uuid, nome, system }]. */
export function magiasEnviadas(fichas) {
  const saida = new Map(), vistas = new Set();
  for (const f of fichas) for (const a of magiasAtivasDe(f.system)) {
    // Ficha duplicada leva os mesmos ids: vale a primeira
    if (a.de || !a.alvos?.length || !podeIrParaOutros(a) || vistas.has(a.id)) continue;
    vistas.add(a.id);
    for (const alvo of a.alvos) if (alvo.uuid !== f.uuid) saida.set(alvo.uuid, [...(saida.get(alvo.uuid) ?? []), copiaParaAlvo(a, f)]);
  }
  return saida;
}

/** Acerta a lista de uma ficha. recusadas: ids que o jogador tirou da própria ficha. */
export function acertarRecebidas(ativas, enviadas = [], { recusadas = [], armas = [] } = {}) {
  const devem = new Map(enviadas.filter((e) => !recusadas.includes(e.id)).map((e) => [e.id, e])), sairam = [];
  let mudou = false;
  const lista = ativas.flatMap((a) => {
    if (!a.de) return [a];
    const nova = devem.get(a.id);
    devem.delete(a.id);
    if (!nova) { sairam.push(a); mudou = true; return []; }
    if ((nova.escolha ?? "") === (a.escolha ?? "")) return [a];
    mudou = true;
    return [{ ...a, escolha: nova.escolha }];
  });
  const entraram = [...devem.values()].map((e) => ({ ...e, ...(armas.length === 1 ? { arma: armas[0] } : {}) }));
  return { lista: [...lista, ...entraram], entraram, sairam, mudou: mudou || entraram.length > 0 };
}

/** Só um cliente mexe em cada ficha: o mestre ou, sem ele, um dono conectado. */
function souResponsavel(ator) {
  const mestre = game.users.activeGM;
  if (mestre) return mestre.isSelf;
  const donos = game.users.filter((u) => u.active && ator.testUserPermission(u, "OWNER")).sort((x, y) => x.id.localeCompare(y.id));
  return Boolean(donos[0]?.isSelf);
}

/** Confere todas as fichas do mundo e avisa no chat o que entrou. */
export async function conferirMagiasRecebidas() {
  const atores = game.actors.filter((a) => a.receberMagias), avisos = new Map();
  const enviadas = magiasEnviadas(atores.map((a) => ({ uuid: a.uuid, nome: a.name, system: a.system._source })));
  for (const ator of atores) {
    const minhas = enviadas.get(ator.uuid) ?? [];
    if ((!minhas.length && !ator.magiasAtivas.some((a) => a.de)) || !souResponsavel(ator)) continue;
    for (const a of await ator.receberMagias(minhas)) {
      const r = resumoDaMagia(a, ator.system._source), falta = r?.escolhas.some((e) => e.falta) ? "escolha a arma na aba Magias" : "";
      const aviso = avisos.get(a.id) ?? { magia: a, linhas: [] };
      aviso.linhas.push([ator.name, [r?.texto, falta].filter(Boolean).join("; ")]);
      avisos.set(a.id, aviso);
    }
  }
  const e = foundry.utils.escapeHTML;
  for (const { magia, linhas } of avisos.values()) {
    await ChatMessage.implementation.create({ speaker: { alias: magia.de.nome },
      content: `<div class="tormenta13-chat"><div class="t13-template"><div class="t13-titulo">${e(magia.nome)}: entrou na ficha</div><table>${
        linhas.map(([nome, texto]) => `<tr><td colspan="2"><strong>${e(nome)}</strong>${texto ? `: ${e(texto)}` : ""}</td></tr>`).join("")}</table></div></div>` });
  }
}
