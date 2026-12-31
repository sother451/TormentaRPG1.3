/**
 * Armadura e escudo na CA e nas perícias (site: Armaduras, "Bônus Máximo de Destreza" e "Penalidade de Armadura").
 * - Máx DES é um limite: quanto do modificador de Destreza entra na CA, nunca um bônus;
 * - penalidade em Acrobacia, Atletismo, Furtividade e Ladinagem; quem não sabe usar a armadura a sofre também nos
 *   ataques e nas outras perícias de Força e Destreza (linhas de Modificadores, bonus-talentos.mjs);
 * - a penalidade do escudo soma com a da armadura (site: "Penalidades por armaduras e escudos são cumulativas");
 * - Treinamento de Armaduras, Especialização em Armadura e em Escudo mudam a peça; Conforto do Aço tira o limite e a
 *   penalidade; Reconhecimento e Infiltração tira a penalidade das perícias;
 * - Casca Grossa: Constituição no lugar da Destreza, só sem armadura.
 * A linha "Armadura" que toda ficha nova traz (equipada, sem CA, tipo nem penalidade) não é uma armadura.
 * Puro (testável em Node), sem depender do motor.
 */
import { aprimoramentoDaArmadura, armaduraSagradaEmUso, nivelDeCruzado, tabelaDaArmadura } from "./cruzado.mjs";
import { oficinaEm } from "./artifice.mjs";
import { modoNoArtifice } from "./automato.mjs";
import { emForma } from "./forma.mjs";
import { slug } from "./texto.mjs";

export const PERICIAS_COM_PENALIDADE = ["acrobacia", "atletismo", "furtividade", "ladinagem"];
const inteiro = (v) => parseInt(v, 10) || 0;
const marcado = (v) => v === true || v === 1 || v === "1" || v === "on";
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const sem = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const TIPOS = { leve: "leve", media: "media", pesada: "pesada" };

/** Proficiências escritas como "Usar Armaduras (leves, médias e pesadas), Usar Armas (simples e marciais), Usar Escudos". */
export function proficienciasDoTexto(texto) {
  const p = new Set();
  for (const m of sem(texto).matchAll(/usar\s+(armaduras?|armas?|escudos?|venenos?)\s*(?:\(([^)]*)\)|((?:leves?|medias?|pesadas?|simples|marciais|exoticas?)(?:\s*(?:,|e)\s*(?:leves?|medias?|pesadas?|simples|marciais|exoticas?))*))?/g)) {
    const tipo = m[1].replace(/s$/, "");
    const qual = m[2] ?? m[3] ?? "";
    if (tipo === "escudo" || tipo === "veneno") { p.add(tipo); continue; }
    const partes = qual.split(/,|\be\b/).map((s) => s.trim().replace(/s$/, "")).filter(Boolean);
    if (!partes.length) p.add(tipo);
    for (const q of partes) p.add(`${tipo}-${q.replace(/^marciai$/, "marcial").replace(/^simple$/, "simples").replace(/^exotica$/, "exotica")}`);
  }
  return p;
}

/** Talento de classe que ensina a usar armaduras: Golpe do Flagelo (Necromante). As armas marciais corpo a corpo dele não contam nos pré-requisitos (usuário, 30/12/2026). */
export const proficienciasDoTalento = (nome) => (slug(nome) === "golpe-do-flagelo" ? ["armadura-leve"] : []);

/** Armadura mágica cujo usuário "conta como se estivesse sem armadura" (pecas-magicas.mjs grava o Máx DES 20). */
const LIVRES = ["armadura-de-cranio-negro", "armadura-risonha"];
export const armaduraLivre = (system) => !emForma(system) && marcado(system.armadura_equipado) && LIVRES.includes(slug(system.armadura)) && inteiro(system.armadura_max_des) >= 20;

/** Modo Armadura e Modo Escudo (Artífice): o autômato ocupa o lugar da peça; não soma com outra (usuário, 31/12/2026). modo: "armadura" | "escudo". */
const automatoComo = (system, modo) => modoNoArtifice(system)?.modo === modo;
const armaduraPropria = (system) => marcado(system.armadura_equipado) && Boolean(TIPOS[slug(system.armadura_type)] || inteiro(system.armadura_ca) || inteiro(system.armadura_penalidade));
const escudoProprio = (system) => marcado(system.escudo_equip) && Boolean(inteiro(system.escudo_ca) || inteiro(system.escudo_penalidade));
/** Nome da peça que já ocupa o lugar do autômato nesse modo; "" = livre. */
export const pecaNoLugar = (system, modo) => (modo === "armadura" && armaduraPropria(system) ? String(system.armadura || "").trim() || "uma armadura" : modo === "escudo" && escudoProprio(system) ? String(system.escudo || "").trim() || "um escudo" : "");

/** Tipo da armadura equipada ("leve", "media", "pesada"; "" = não informado) ou null sem armadura. */
export function armaduraEmUso(system) {
  // Forma Selvagem: "equipamento [...] é absorvido"
  if (!emForma(system) && automatoComo(system, "armadura")) return { tipo: "" };
  if (!armaduraPropria(system) || emForma(system) || armaduraLivre(system)) return null;
  return { tipo: TIPOS[slug(system.armadura_type)] ?? "" };
}
export const escudoEmUso = (system) => !emForma(system) && (escudoProprio(system) || automatoComo(system, "escudo"));

/** "leve", "pesado" ou "corpo", pelo nome do escudo. */
const tipoDoEscudo = (system) => ["leve", "pesado", "corpo"].find((t) => slug(system.escudo).split("-").includes(t));

/**
 * Por que a armadura ou o escudo desliga uma habilidade ("" = não desliga).
 * @param {"tudo"|"media"} regra  tudo: qualquer armadura ou escudo; media: armadura média ou pesada, ou escudo
 */
export function impedidaPelaArmadura(system, regra) {
  const armadura = armaduraEmUso(system);
  if (armadura && (regra === "tudo" || ["media", "pesada"].includes(armadura.tipo))) return "usando armadura";
  return escudoEmUso(system) ? "usando escudo" : "";
}

/**
 * Valores da peça já com talentos e habilidades.
 * penalidade: armadura e escudo somados; penalidades: cada peça
 * @returns {{armadura: {tipo}|null, ca, maxDes: number|null, penalidade, penalidades: {armadura, escudo}, penalidadePericias, escudo, casca: boolean, notas: string[]}}
 */
export function defesaDaFicha(system) {
  const linhas = Object.values(system.rep_talento ?? {}).filter((t) => !t.xtal_opcao && !String(t.xtal_semprereq ?? "").trim());
  const chave = (t) => slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " "));
  const tem = (nome) => linhas.some((t) => !t.xtal_concedido && chave(t) === nome);
  const concedida = (id) => linhas.some((t) => t.xtal_concedido === id);
  // Tipo escolhido no nome da linha ("Especialização em Armadura (Leve)") ou nas caixas
  const escolheu = (nome, tipo) => Boolean(tipo) && linhas.some((t) => chave(t) === nome
    && `${slug((/\(([^)]*)\)/.exec(t.nome) ?? [])[1])}-${slug(t.xtal_escolhas)}`.split("-").includes(tipo));
  const livre = armaduraLivre(system);
  const armadura = armaduraEmUso(system), escudo = escudoEmUso(system), casca = tem("casca-grossa");
  const doAutomato = emForma(system) ? null : modoNoArtifice(system), deMetal = doAutomato?.modo === "armadura", noBraco = doAutomato?.modo === "escudo";
  const notas = [];
  const penalidades = { armadura: 0, escudo: escudo && !noBraco ? Math.min(0, inteiro(system.escudo_penalidade)) : 0 };
  const nivel = Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "guerreiro").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
  let ca = 0, maxDes = null, reduz = 0, caEscudo = noBraco ? doAutomato.ca : escudo ? inteiro(system.escudo_ca) : 0;
  if (doAutomato) notas.push(`${doAutomato.nome}: +${doAutomato.ca} na CA, no lugar ${deMetal ? "da armadura" : "do escudo"}`);
  if (deMetal) ca = doAutomato.ca;
  if ((armadura || livre) && !deMetal) {
    ca = inteiro(system.armadura_ca);
    maxDes = inteiro(system.armadura_max_des);
    // Armadura Sagrada (Cruzado): os números da tabela no lugar dos da armadura; o aprimoramento dela continua
    const sagrada = armaduraSagradaEmUso(system) ? tabelaDaArmadura(nivelDeCruzado(system)) : null, daPeca = sagrada ? 0 : inteiro(system.armadura_penalidade);
    if (sagrada) {
      const mais = aprimoramentoDaArmadura(system);
      ca = sagrada.ca + mais; maxDes = 0;
      notas.push(`Armadura Sagrada: CA ${sagrada.ca}${mais ? ` e aprimoramento +${mais}` : ""}, Máx DES 0, sem penalidade`);
    }
    const treino = concedida("guerreiro:treinamento-armadura") ? [3, 7, 11, 15, 19].filter((n) => nivel >= n).length : 0;
    if (treino) {
      ca += treino; maxDes += treino; reduz += treino;
      notas.push(`Treinamento de Armaduras: +${treino} na CA e no Máx DES, penalidade ${treino} menor`);
    }
    if (escolheu("especializacao-em-armadura", livre ? TIPOS[slug(system.armadura_type)] : armadura.tipo)) {
      ca += 1; reduz += 1;
      notas.push("Especialização em Armadura: +1 na CA, penalidade 1 menor");
    }
    penalidades.armadura = Math.min(0, daPeca + reduz);
    if (tem("conforto-do-aco")) {
      maxDes = null; penalidades.armadura = penalidades.escudo = 0;
      notas.push("Conforto do Aço: sem limite de Destreza nem penalidade");
    }
    if (livre) {
      maxDes = null; penalidades.armadura = 0;
      notas.push(`${system.armadura}: conta como sem armadura, sem limite de Destreza nem penalidade`);
    }
  }
  // Oficina de Campo (Artífice): uma peça, por um dia
  for (const peca of ["armadura", "escudo"]) if (penalidades[peca] < 0 && oficinaEm(system, peca)) { penalidades[peca] += 1; notas.push(`Oficina de Campo: penalidade ${peca === "escudo" ? "do escudo" : "da armadura"} 1 menor`); }
  const penalidade = penalidades.armadura + penalidades.escudo;
  let penalidadePericias = penalidade;
  if (penalidade && concedida("cavaleiro-do-corvo:reconhecimento-infiltracao")) {
    penalidadePericias = 0;
    notas.push("Reconhecimento e Infiltração: sem penalidade nas perícias");
  }
  if (escudo && escolheu("especializacao-em-escudo", tipoDoEscudo(system))) {
    caEscudo += 2;
    notas.push("Especialização em Escudo: +2 na CA do escudo");
  }
  if (escudo && nivel >= 16 && tem("vanguarda")) {
    caEscudo += 2;
    notas.push("Vanguarda: +2 na CA do escudo");
  }
  return { armadura, ca, maxDes, penalidade, penalidades, penalidadePericias, escudo: caEscudo, casca, notas };
}

/** Destreza (ou Constituição, com Casca Grossa sem armadura) que entra na CA. */
export function atributoNaCa(defesa, mods) {
  if (defesa.casca && !defesa.armadura) return mods.con;
  return defesa.maxDes === null ? mods.des : Math.min(mods.des, defesa.maxDes);
}

/** Linha abaixo de "Armadura e escudo": o que entrou na conta ("" = nada a explicar). */
export function resumoDaDefesa(defesa, mods) {
  const partes = [];
  if (defesa.armadura) {
    const valor = atributoNaCa(defesa, mods);
    partes.push(`Destreza na CA: ${sinal(valor)}${valor < mods.des ? ` de ${sinal(mods.des)} (limite da armadura: ${defesa.maxDes})` : defesa.maxDes === null ? "" : ` (a armadura deixa até ${sinal(defesa.maxDes)})`}`);
    if (defesa.casca) partes.push("Casca Grossa desligada enquanto usa armadura");
  } else if (defesa.casca) partes.push(`Casca Grossa: Constituição (${sinal(mods.con)}) na CA no lugar da Destreza`);
  if (defesa.penalidadePericias) {
    const { armadura, escudo } = defesa.penalidades;
    partes.push(`Penalidade ${sinal(defesa.penalidadePericias)} em Acrobacia, Atletismo, Furtividade e Ladinagem${armadura && escudo ? ` (armadura ${sinal(armadura)}, escudo ${sinal(escudo)})` : ""}`);
  }
  return [...partes, ...defesa.notas].join(". ");
}

/**
 * Sabe usar a armadura equipada? Talentos adicionais da primeira classe e linhas "Usar Armaduras...".
 * null = a ficha não tem como saber (sem armadura, tipo não informado ou classe fora do catálogo).
 */
export function sabeUsarArmadura(system, primeiraClasse) {
  const tipo = armaduraEmUso(system)?.tipo;
  if (!tipo || !primeiraClasse) return null;
  const sabe = proficiencias(system, primeiraClasse);
  return sabe.has("armadura") || sabe.has(`armadura-${tipo}`);
}

/** Sabe usar o escudo? Usar Escudos vale para o leve; o pesado pede também armaduras médias e o de corpo, pesadas. */
export function sabeUsarEscudo(system, primeiraClasse) {
  if (!escudoEmUso(system) || !primeiraClasse) return null;
  const sabe = proficiencias(system, primeiraClasse);
  if (!sabe.has("escudo")) return false;
  const pede = { pesado: "media", corpo: "pesada" }[tipoDoEscudo(system)];
  return !pede || sabe.has("armadura") || sabe.has(`armadura-${pede}`);
}

function proficiencias(system, primeiraClasse) {
  const textos = [primeiraClasse.talentosAdicionais, ...Object.values(system.rep_talento ?? {}).filter((t) => !t.xtal_opcao).map((t) => t.nome)];
  return new Set(textos.flatMap((t) => [...proficienciasDoTexto(t), ...proficienciasDoTalento(t)]));
}
