/**
 * Bárbaro: Fúria (entrar, passar a rodada, sair), gritos de poder e talentos da classe (site, classe Bárbaro; regras confirmadas
 * pelo usuário em 29/12/2026).
 *
 * A linha da habilidade Fúria guarda tudo: usos_atual = usos do dia, xtal_ativa = em fúria, xtal_estado = rodadas que restam
 * ("5"; "1/livre" = a fúria de Mão dos Titãs, que não cansa). Os gritos gastam dessas rodadas e terminam com a fúria.
 * Puro (testável em Node).
 */
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const linhas = (system) => Object.entries(system.rep_talento ?? {});
const semParenteses = (nome) => slug(String(nome ?? "").replace(/\([^)]*\)/g, " "));
const doTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && semParenteses(t.nome) === chave && !String(t.xtal_semprereq ?? "").trim()) ?? null;
const tem = (system, chave) => Boolean(doTalento(system, chave));
const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;

export const FURIA = "barbaro:furia";
const GRITO = "barbaro:gritos-de-poder:";
const doGrito = (opcao) => (String(opcao ?? "").startsWith(GRITO) ? String(opcao).slice(GRITO.length) : "");

export const nivelDeBarbaro = (system) => inteiro(Object.values(system.rep_class ?? {}).find((c) => slug(c.xclass_nome) === "barbaro")?.xclasse_nivel);

/* -------------------------------------------------------------------------------------------- */
/*  Fúria                                                                                         */
/* -------------------------------------------------------------------------------------------- */

/** Linha da Fúria: { id, ativa, rodadas, livre (termina sem fadiga), usos } ou null. */
export function furiaDe(system) {
  const [id, t] = linhas(system).find(([, x]) => x.xtal_concedido === FURIA) ?? [];
  if (!id) return null;
  const [rodadas, livre] = String(t.xtal_estado ?? "").split("/");
  return { id, ativa: Boolean(t.xtal_ativa), rodadas: Math.max(0, inteiro(rodadas)), livre: Boolean(livre), usos: inteiro(t.usos_atual), porDia: Boolean(t.xtal_reserva) };
}
export const emFuria = (system) => Boolean(furiaDe(system)?.ativa);
export const estadoDaFuria = (rodadas, livre = false) => `${Math.max(0, rodadas)}${livre ? "/livre" : ""}`;

/** Bônus de Força e Constituição: +4, +6 (Fúria Maior), +8 (Fúria Poderosa) ou +16 (Superar Limites). */
export const bonusDaFuria = (c) => (c.tem?.("superar-limites") ? 16 : 4 + 2 * marcos(c.nivelClasse, [11, 20]));
/** Usos por dia. */
export const usosDaFuria = (c) => marcos(c.nivelClasse, [1, 4, 8, 12, 16, 20]) + (c.tem?.("controle-de-raiva") ? 4 : 0);
/** Duração em rodadas; `con` já com o bônus da fúria. */
export function duracaoDaFuria(system, con) {
  const nivel = nivelDeBarbaro(system);
  return Math.max(1, con + (tem(system, "superar-limites") ? 1 : nivel >= 20 ? 10 : nivel >= 11 ? 5 : 3));
}
/** A partir do 17º nível: sem fadiga e quantas vezes quiser no mesmo encontro. */
export const incansavel = (system) => nivelDeBarbaro(system) >= 17;

/** Cura no fim de cada rodada em fúria: Regeneração Raivosa e Cicatrizar somam. */
export function curaDaRodada(system) {
  const partes = [];
  if (tem(system, "regeneracao-raivosa")) partes.push(["Regeneração Raivosa", [5, 10, 20][Math.max(0, marcos(nivelDeBarbaro(system), [4, 12, 20]) - 1)]]);
  if (linhas(system).some(([, t]) => doGrito(t.xtal_opcao) === "cicatrizar" && t.xtal_ativa)) partes.push(["Cicatrizar", 5]);
  return { total: partes.reduce((s, [, n]) => s + n, 0), partes };
}

/** PV temporários se acumulam até metade dos PV máximos (site, Combate); o que já passava disso não diminui. */
export const somarPvTemporarios = (tinha, ganha, pvMax) => Math.max(tinha, Math.min(Math.floor(pvMax / 2), tinha + Math.max(0, ganha)));

/** Linhas que terminam com a fúria (gritos ativos ou preparados, contador do Transe de Batalha) e os PV temporários que os gritos deram. */
export function terminamComAFuria(system) {
  const saida = { ids: [], pvTemp: 0 };
  for (const [id, t] of linhas(system)) {
    const grito = doGrito(t.xtal_opcao);
    if (grito && (t.xtal_ativa || String(t.xtal_estado ?? ""))) { saida.ids.push(id); if (GRITOS[grito]?.pvTemp) saida.pvTemp += inteiro(t.xtal_estado); }
  }
  const transe = doTalento(system, "transe-de-batalha");
  if (transe && String(transe[1].xtal_estado ?? "")) saida.ids.push(transe[0]);
  return saida;
}

/* -------------------------------------------------------------------------------------------- */
/*  Gritos                                                                                        */
/* -------------------------------------------------------------------------------------------- */

const cd = (teste, c) => `{{${teste}=CD [[10 + @{meio_nivel} + @{con_mod}]]${c ? ` ${c}` : ""}}}`;
/**
 * liga: fica "Em uso" até a fúria terminar; prepara: vale no próximo ataque; reacao: não conta no limite de um por rodada;
 * arma: "ataca" (rola o ataque) ou "secundaria" (rola o dano); pvTemp(con); chat: linhas a mais na mensagem; faz: resumo.
 */
const GRITOS = {
  "alcancar-os-ceus": { liga: true, faz: "+8 em Atletismo" },
  "amuleto": { liga: true, faz: "+2 nas resistências contra magias (linha em Modificadores, para ligar na hora)" },
  "berro-doloroso": { faz: "cone de 9m, 4d6 + metade do nível + CON", chat: `{{Dano sônico=[[4d6 + @{meio_nivel} + @{con_mod}]]}}${cd("Fortitude", "reduz à metade")}` },
  "chefe-de-guerra": { faz: "aliados a 9m: +1 nos ataques e PV temporários", chat: "{{Aliados a 9m=+1 nos ataques e [[5 + @{con_mod}]] PV temporários}}" },
  "cicatrizar": { liga: true, faz: "cura 5 PV por rodada" },
  "desdem": { reacao: true, faz: "ignora o dano de um ataque que não seja crítico" },
  "dilacerar": { arma: "secundaria", faz: "mais o dano da arma secundária" },
  "finalizar": { prepara: true, margem: 2, faz: "margem de ameaça +2 no próximo ataque" },
  "imposicao": { faz: "adjacentes: Vontade ou fatigados", chat: cd("Vontade", "ou fica fatigada") },
  "quebrar": { liga: true, faz: "+8 contra objetos (linha em Modificadores, para ligar na hora)" },
  "sanguinolencia": { critico: true, faz: "multiplicador do crítico +1" },
  "suplica-de-protecao": { liga: true, faz: "+4 na CA" },
  "uivo-dos-mortos": { faz: "criaturas a 6m: Vontade ou abaladas", chat: cd("Vontade", "ou fica abalada") },
  "urro-da-vida": { pvTemp: (con) => 10 + con, faz: "10 + CON de PV temporários" },
  "vinganca": { reacao: true, arma: "ataca", faz: "ataca de volta quem acertou você corpo a corpo" }
};
/** Regra do grito de uma linha; null = não é grito. */
export const gritoDa = (opcao) => (doGrito(opcao) ? GRITOS[doGrito(opcao)] ?? { faz: "" } : null);

/** Finalizar esperando o próximo ataque: { id, nome, paga, margem } ou null. */
export function gritoPreparado(system) {
  const [id, t] = linhas(system).find(([, x]) => gritoDa(x.xtal_opcao)?.prepara && String(x.xtal_estado ?? "")) ?? [];
  return id ? { id, nome: String(t.nome ?? ""), paga: inteiro(String(t.xtal_estado).split("/")[1]), margem: gritoDa(t.xtal_opcao).margem } : null;
}

/* -------------------------------------------------------------------------------------------- */
/*  Armas                                                                                         */
/* -------------------------------------------------------------------------------------------- */

/** Tabela de dano por tamanho da Wiki (aba Armas): cada passo para a direita é uma categoria. */
const POR_TAMANHO = ["1", "1d4", "1d6", "1d8", "1d10", "1d12", "2d8", "2d10", "2d12", "4d8"];
/** Dano uma categoria de tamanho acima ("1d6+1" → "1d8+1"); dado fora da tabela (2d4, 2d6...) fica igual. */
export function umaCategoriaAcima(dano) {
  const texto = String(dano ?? "").replace(/\s+/g, ""), dado = /^\d*d\d+/i.exec(texto)?.[0] ?? (texto === "1" ? "1" : ""), n = POR_TAMANHO.indexOf(dado.toLowerCase().replace(/^d/, "1d"));
  return n < 0 || n === POR_TAMANHO.length - 1 ? texto : POR_TAMANHO[n + 1] + texto.slice(dado.length);
}

/** Transe de Batalha: { id, bonus (0 a 4), errou (atacou outra criatura: −2) } ou null. */
export function transeDeBatalha(system) {
  const [id, t] = doTalento(system, "transe-de-batalha") ?? [];
  if (!id || !emFuria(system)) return null;
  const errou = t.xtal_estado === "outra";
  return { id, errou, bonus: errou ? 0 : Math.min(4, Math.max(0, inteiro(t.xtal_estado))) };
}

/** Pode marcar "Arma secundária"? */
export const usaSecundaria = (system) => tem(system, "voracidade") || linhas(system).some(([, t]) => doGrito(t.xtal_opcao) === "dilacerar");

/** O que a classe muda numa arma: { margem, mult, dado, rerola, transe, fontes }. */
export function efeitosDoBarbaro(system, arma, { distancia, grito = null }) {
  const s = { margem: 0, mult: 0, dado: "", rerola: false, transe: null, fontes: [] };
  if (!distancia && tem(system, "frenesi")) { s.margem++; s.mult++; s.fontes.push("Frenesi"); }
  if (!distancia && tem(system, "massacrar")) { s.rerola = true; s.fontes.push("Massacrar (rola de novo os 1 do dano)"); }
  if (arma.xarma_secundaria && tem(system, "voracidade")) {
    const dado = umaCategoriaAcima(arma.xarma_dano);
    if (dado !== String(arma.xarma_dano ?? "").replace(/\s+/g, "")) { s.dado = dado; s.fontes.push("Voracidade (uma categoria de tamanho acima)"); }
    else s.fontes.push("Voracidade: este dado não está na tabela de tamanhos");
  }
  if (grito) { s.margem += grito.margem; s.fontes.push(`grito ${grito.nome}`); }
  const transe = transeDeBatalha(system);
  if (transe && (transe.errou || (transe.bonus && !distancia))) s.transe = transe;
  return s;
}

/* -------------------------------------------------------------------------------------------- */
/*  Talentos com um uso por dia                                                                   */
/* -------------------------------------------------------------------------------------------- */

/** Condições de que Imparável livra (texto do talento). */
export const CONDICOES_DO_IMPARAVEL = ["abalado", "apavorado", "atordoado", "cego", "confuso", "enjoado", "enredado", "fascinado", "ofuscado", "paralisado", "pasmo", "surdo"];
/** Quantas de uma vez: uma, duas no 12º nível, todas no 20º. */
export const quantasDoImparavel = (system) => { const n = nivelDeBarbaro(system); return n >= 20 ? CONDICOES_DO_IMPARAVEL.length : n >= 12 ? 2 : 1; };

const ALIADOS = "{{Aliados=até [[1 + @{con_mod}]]}}";
/** Linhas a mais na mensagem do talento, com os números já calculados. */
export const CHAT_DO_TALENTO = {
  "banner-do-conquistador": "{{Duração=[[1 + @{con_mod}]] rodadas}}{{Aliados=+3m de deslocamento e 1 dado a mais no dano de magias}}",
  "brado-de-batalha": `${ALIADOS}{{Pele de Aço=RD/Aço Rubi e RE (todas) [[@{con_mod}]] por 3 rodadas}}`,
  "liderar-o-bando": `${ALIADOS}{{Fúria=+4 de Força e Constituição, −2 na CA, por [[3 + @{con_mod}]] rodadas}}`
};

/* -------------------------------------------------------------------------------------------- */
/*  Quadro da aba Ataques                                                                         */
/* -------------------------------------------------------------------------------------------- */

/** Fúria, gritos e Transe de Batalha para o template ataques.hbs; null = não é Bárbaro. */
export function quadroDaFuria(system, usoDe) {
  const furia = furiaDe(system);
  if (!furia) return null;
  const preparado = gritoPreparado(system), cura = curaDaRodada(system);
  const gritos = linhas(system).filter(([, t]) => doGrito(t.xtal_opcao)).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0)).map(([id, t]) => {
    const custo = usoDe(id)?.custo ?? 0;
    return { id, nome: t.nome, custo, falta: !furia.ativa || furia.rodadas < custo, ativo: Boolean(t.xtal_ativa) || preparado?.id === id,
      dica: `${furia.ativa ? "" : "Só em fúria. "}${gritoDa(t.xtal_opcao).faz || String(t.descricao ?? "")}` };
  });
  const transe = transeDeBatalha(system);
  return { ...furia, uma: furia.rodadas === 1, semUsos: furia.porDia && furia.usos <= 0, cura: cura.total, gritos, preparado, titas: tem(system, "mao-dos-titas"), transe: transe && { ...transe, cheio: transe.bonus >= 4 } };
}
