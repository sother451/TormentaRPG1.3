/**
 * Perícias que se usa sem ser treinado, por habilidade de classe ou talento.
 * - Chave sônica (Artífice): Ladinagem e Ofício; a ficha ganha a linha de Ofício "Chave sônica", que não é treinada;
 * - Conhecimentos de Bardo e Domínio do Conhecimento: qualquer Conhecimento, com nível + Inteligência (o treinado soma
 *   nível + 3); a ficha ganha a linha "Qualquer outro", para os que não são treinados;
 * - Jack of All Trades (Bardo 4), Maestria em Perícia (Ladino 4) e Homem dos Sete Instrumentos: todas as que exigem treino.
 *   Jack of All Trades e Homem dos Sete Instrumentos somam +1 nas não treinadas (fontes diferentes: somam entre si).
 * Puro (testável em Node), sem depender do motor.
 */
import { slug } from "./texto.mjs";

const TODAS = ["adestrar_animais", "conhecimento", "identificar_magia", "ladinagem"];
/** Começo da origem das linhas que a ficha põe para uma perícia usada sem treino (as dadas pela classe são treinadas). */
export const USAR = "usar:";

const nivelEm = (system, classe) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === classe)
  .reduce((s, c) => s + (parseInt(c.xclasse_nivel, 10) || 0), 0);
const temTalento = (system, chave) => Object.values(system.rep_talento ?? {})
  .some((t) => !t.xtal_opcao && !t.xtal_concedido && slug(t.nome) === chave && !String(t.xtal_semprereq ?? "").trim());

/** De onde vem o "qualquer Conhecimento como se fosse treinado" ("" = não tem). */
export function conhecimentoGeral(system) {
  if (temTalento(system, "o-mestre-de-tudo")) return ""; // já é treinado em todas
  if (nivelEm(system, "bardo") >= 1) return "Conhecimentos de Bardo";
  return temTalento(system, "dominio-do-conhecimento") ? "Domínio do Conhecimento" : "";
}

/** Perícias que exigem treino e este personagem usa sem ele: { campo: de onde vem }. */
export function periciasLiberadas(system) {
  const livres = {};
  const todas = temTalento(system, "o-mestre-de-tudo") ? "O Mestre de Tudo" : nivelEm(system, "bardo") >= 4 ? "Jack of All Trades" : nivelEm(system, "ladino") >= 4 ? "Maestria em Perícia"
    : temTalento(system, "homem-dos-sete-instrumentos") ? "Homem dos Sete Instrumentos" : "";
  if (todas) for (const p of TODAS) livres[p] = todas;
  if (conhecimentoGeral(system)) livres.conhecimento = conhecimentoGeral(system);
  if (nivelEm(system, "artifice") >= 1) livres.ladinagem = "Chave sônica";
  return livres;
}

/** +1 "em testes de perícias nas quais não é treinado". Já somado à mão em Modificadores, com o mesmo nome, não conta de novo. */
export function bonusSemTreino(system) {
  // O Mestre de Tudo (Ladino 20): "treinado em todas as perícias"; os +1 de quem não é treinado deixam de valer
  if (temTalento(system, "o-mestre-de-tudo")) {
    const nivel = Object.values(system.rep_class ?? {}).reduce((s, c) => s + (parseInt(c.xclasse_nivel, 10) || 0), 0);
    return [{ nome: "O Mestre de Tudo (treinado em todas)", fonte: "", valor: 3 + Math.ceil(nivel / 2) }];
  }
  return [
    ...(nivelEm(system, "bardo") >= 4 ? [{ nome: "Jack of All Trades", fonte: "Classe", valor: 1 }] : []),
    ...(temTalento(system, "homem-dos-sete-instrumentos") ? [{ nome: "Homem dos Sete Instrumentos", fonte: "Talento de Perícia", valor: 1 }] : [])
  ].filter((b) => !Object.values(system.rep_mods ?? {}).some((m) => !m.xmod_origem && slug(m.xmod_nome).includes(slug(b.nome).replace(/s$/, ""))));
}

/** Linhas de especialidade usadas sem treino que a ficha deve ter. */
export function especialidadesSemTreino(system) {
  return [
    ...(nivelEm(system, "artifice") >= 1 ? [{ campo: "oficio", nome: "Chave sônica", origem: `${USAR}chave-sonica` }] : []),
    ...(conhecimentoGeral(system) ? [{ campo: "conhecimento", nome: "Qualquer outro", origem: `${USAR}conhecimento` }] : [])
  ];
}

/** Update que põe e tira essas linhas. A que o jogador já escreveu com o mesmo nome fica como está. */
export function sincronizacaoSemTreino(system, { novoId, apagar }) {
  const update = {};
  const devidas = especialidadesSemTreino(system);
  for (const p of ["conhecimento", "oficio"]) {
    const linhas = Object.entries(system[`rep_${p}`] ?? {});
    const achadas = new Set();
    for (const [id, l] of linhas) {
      const origem = String(l[`x${p}_origem`] ?? "");
      if (!origem.startsWith(USAR)) continue;
      if (achadas.has(origem) || !devidas.some((d) => d.campo === p && d.origem === origem)) Object.assign(update, apagar(`system.rep_${p}`, id));
      else {
        achadas.add(origem);
        if (l[`x${p}_treinada`] !== false) update[`system.rep_${p}.${id}.x${p}_treinada`] = false;
      }
    }
    for (const d of devidas) {
      if (d.campo !== p || achadas.has(d.origem) || linhas.some(([, l]) => slug(l[`x${p}_nome`]) === slug(d.nome))) continue;
      update[`system.rep_${p}.${novoId()}`] = { ordem: 900, [`x${p}_nome`]: d.nome, [`x${p}_treinada`]: false, [`x${p}_origem`]: d.origem };
    }
  }
  return update;
}
