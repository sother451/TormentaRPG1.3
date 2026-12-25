/**
 * Catálogo da progressão no Foundry: talentos (data/talentos.json) e classes do compêndio original
 * (data/classes-progressao.json), carregados uma vez por sessão.
 */
import { montarCatalogo } from "./progressao.mjs";

let promessa = null;

export function carregarCatalogo() {
  promessa ??= (async () => {
    const ler = async (arquivo) => {
      const r = await fetch(`systems/tormenta13/data/${arquivo}.json`);
      if (!r.ok) throw new Error(`Não foi possível ler data/${arquivo}.json (${r.status})`);
      return r.json();
    };
    const [talentos, classes] = await Promise.all([ler("talentos"), ler("classes-progressao")]);
    return montarCatalogo(talentos, classes);
  })().catch((erro) => {
    promessa = null;
    throw erro;
  });
  return promessa;
}

let indiceDeRacas = null;

/** Pacotes de atributo, tamanhos e deslocamentos das raças (data/racas-indice.json). */
export function carregarIndiceDeRacas() {
  indiceDeRacas ??= fetch("systems/tormenta13/data/racas-indice.json")
    .then((r) => {
      if (!r.ok) throw new Error(`Não foi possível ler data/racas-indice.json (${r.status})`);
      return r.json();
    })
    .catch((erro) => {
      indiceDeRacas = null;
      throw erro;
    });
  return indiceDeRacas;
}

let indiceDeMagias = null;

/** Custo, dano, cura e Aprimorar das magias do compêndio, por nome (data/magias-indice.json). */
export function carregarIndiceDeMagias() {
  indiceDeMagias ??= fetch("systems/tormenta13/data/magias-indice.json")
    .then((r) => {
      if (!r.ok) throw new Error(`Não foi possível ler data/magias-indice.json (${r.status})`);
      return r.json();
    })
    .catch((erro) => {
      indiceDeMagias = null;
      throw erro;
    });
  return indiceDeMagias;
}
