/**
 * Guerreiro: o que os golpes fazem na rolagem, grupos de armas e talentos que mudam a arma (site, classe Guerreiro; regras
 * confirmadas pelo usuário em 29/12/2026).
 *
 * Golpe preparado: usar um golpe de "próximo ataque" gasta a energia e guarda "efetiva/paga" em xtal_estado da linha dele; o Atacar
 * seguinte aplica o efeito e limpa. Quantos golpes a energia pagar no mesmo ataque, desde que a arma sirva para cada um (mestre,
 * 29/12/2026); o mesmo golpe, uma vez por rodada. Arma que não serve não gasta o golpe: ele continua preparado.
 * Investida do Touro fica à parte e soma com o golpe: xtal_ativa enquanto dura, xtal_estado quando o próximo ataque é uma investida.
 * Dado a mais da arma multiplica no crítico; dado à parte (Finalizar, Investida, Hálito Elemental) não.
 * Puro (testável em Node).
 */
import { ARMAS_BASE } from "./pecas-base.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const linhas = (system) => Object.entries(system.rep_talento ?? {});
const valida = (t) => !String(t.xtal_semprereq ?? "").trim();
const GOLPE = "guerreiro:golpes-marciais:", POSTURA = "guerreiro:posturas:", ESCOLA = "guerreiro:escolas-de-combate:";

/** Metade dos PV ou menos? null = a ficha não sabe o máximo. */
export const ferido = (system, pvMax) => (pvMax > 0 ? inteiro(system.pv) * 2 <= pvMax : null);

/* -------------------------------------------------------------------------------------------- */
/*  Grupos de armas (Treinamento de Armas, Irmão das Armas)                                       */
/* -------------------------------------------------------------------------------------------- */

const ARMAS_DO_GRUPO = {
  "Machados": ["Machado", "Machadinha"],
  "Armas de haste": ["Azagaia", "Lança", "Pique", "Tridente", "Alabarda"],
  "Espadas de uma mão": ["Espada Curta", "Espada Longa", "Cimitarra", "Florete", "Gládio", "Wakizashi", "Espada Bastarda", "Katana"],
  "Espadas de duas mãos": ["Espada Grande", "Alfange", "Espada Táurica"],
  "Maças": ["Maça", "Clava", "Tacape", "Mangual", "Martelo", "Marreta"],
  "Duplas": ["Bordão", "Cajado de Batalha", "Espada de duas lâminas", "Kusari-gama", "Túnica Calamarina"],
  "Bestas": ["Besta", "Balestra"],
  "Arcos": ["Arco"]
};
export const GRUPOS_DE_ARMAS = Object.keys(ARMAS_DO_GRUPO);
const SEM_GRUPO = /(^|-)lanca-foguete(-|$)/;

/** Grupo de uma arma pelo nome ("" = nenhum; o jogador marca a caixa da arma). */
export function grupoDaArma(...nomes) {
  for (const nome of nomes.filter(Boolean).map(slug)) {
    if (SEM_GRUPO.test(nome)) return "";
    for (const [grupo, armas] of Object.entries(ARMAS_DO_GRUPO)) if (armas.some((a) => `-${nome}-`.includes(`-${slug(a)}-`))) return grupo;
  }
  return "";
}

/* -------------------------------------------------------------------------------------------- */
/*  Golpes                                                                                        */
/* -------------------------------------------------------------------------------------------- */

/**
 * Golpes de "próximo ataque". bonus(energia): ataque e dano; margem, mult; dados: dados a mais da arma; dado: no lugar do da arma;
 * extras: dados à parte; com: arma que o texto do golpe pede (SERVE); cd: o que acontece se o alvo falha em Fortitude; repete: dano da arma na rodada seguinte.
 */
const GOLPES = {
  "tudo-ou-nada": { bonus: (energia) => 4 + Math.max(0, Math.floor((energia - 3) / 2)) },
  "degolar": { margem: 1, mult: 1 },
  "ataque-pesado": { dados: 1, com: "arma de esmagamento" },
  "finalizar": { extras: "6d6", nota: "só se o alvo estiver com ¼ dos PV" },
  "investida-do-touro": { extras: "2d6", nota: "só numa investida; não gera ataques de oportunidade" },
  "golpe-em-v": { repete: true },
  "pancada-com-o-pomo": { dado: "1d4", cd: "ou é derrubado", com: "arma corpo a corpo de duas mãos" },
  "pancada-pesada": { cd: "ou é empurrado 4,5m", com: "arma corpo a corpo de duas mãos" },
  "racha-cranio": { cd: "ou sofre −2 nos ataques e na CA por um minuto", com: "escudo" },
  "golpe-baixo": { cd: "ou fica enjoado", rodadas: "1d3" },
  "ataque-em-arco": { nota: "a mesma jogada vale contra duas criaturas", com: "arma corpo a corpo" },
  "ataque-giratorio": { nota: "a mesma jogada vale contra até quatro criaturas", com: "arma corpo a corpo" },
  "estocada-penetrante": { nota: "ignora até 10 de RD", com: "arma de perfuração" },
  "estocada-no-abdomen": { nota: "causa 1 de dano de Constituição", com: "arma de perfuração" },
  "ferir-o-braco": { nota: "−1 nos ataques do alvo por um minuto (acumula 2 vezes)", com: "arma de corte" },
  "ferir-a-perna": { nota: "deslocamento do alvo cai à metade por um minuto", com: "arma de corte" },
  "batida-destruidora": { nota: "armadura do alvo −2 de CA; sem armadura, −1 na CA e na Fortitude", com: "arma de esmagamento" },
  "sobrepujar": { nota: "inicia uma manobra de derrubar como ação livre", com: "escudo" }
};
const NOMES_DAS_ARMAS = Object.keys(ARMAS_BASE).sort((a, b) => b.length - a.length);
/** Arma do compêndio pelo nome da peça base ou da linha ("Martelo de Guerra +2" → Martelo de Guerra); null = a ficha não conhece. */
export function armaConhecida(...nomes) {
  for (const nome of nomes.filter(Boolean).map(slug)) {
    const base = NOMES_DAS_ARMAS.find((n) => `-${nome}-`.includes(`-${slug(n)}-`));
    if (base) return { nome: base, ...ARMAS_BASE[base] };
  }
  return null;
}
const doTipo = (tipo) => (a) => String(a.tipoDano).includes(tipo);
/** Exigência do golpe → a arma serve? Versátil conta como de duas mãos: o jogador decide como empunha. */
const SERVE = {
  "arma de esmagamento": doTipo("Esmagamento"), "arma de perfuração": doTipo("Perfuração"), "arma de corte": doTipo("Corte"),
  "arma corpo a corpo de duas mãos": (a) => /duas m[ãa]os|vers[áa]til/i.test(a.propriedades), "escudo": (a) => /^escudo/i.test(a.nome)
};
/** A arma serve para o golpe? Arma que a ficha não conhece serve: quem decide é o jogador. */
export function serveParaOGolpe(d, arma, base = "") {
  if (!d?.com) return true;
  if (d.com.startsWith("arma corpo a corpo") && arma.xarma_tipo === "@{ataque_dis}") return false;
  if (!SERVE[d.com]) return true;
  const conhecida = armaConhecida(base, arma.xarma_nome);
  return !conhecida || SERVE[d.com](conhecida);
}
/** Regra do golpe pela opção da linha; null = não é de "próximo ataque". */
export const regraDoGolpe = (opcao) => GOLPES[doGolpe(opcao)] ?? null;
const doGolpe = (opcao) => (String(opcao ?? "").startsWith(GOLPE) ? String(opcao).slice(GOLPE.length) : "");
export const ehInvestida = (opcao) => doGolpe(opcao) === "investida-do-touro";
/** Espera o próximo ataque? */
export const preparavel = (opcao) => Boolean(GOLPES[doGolpe(opcao)]);
/** Reações que são uma jogada de ataque. */
export const rolaAtaque = (opcao) => ["aparar", "ripostar"].includes(doGolpe(opcao));
/** Golpe que dura até a próxima rodada ("Em uso"). */
export const mantido = (opcao) => doGolpe(opcao) === "bloqueio-de-escudo";
/** xtal_estado do golpe preparado: energia que conta para o efeito e a que foi paga. */
export const estadoDoGolpe = (efetiva, paga) => `${efetiva}/${paga}`;

/** O que o golpe faz, em poucas palavras. */
function resumo(d, energia) {
  const n = d.bonus?.(energia);
  return [n && `+${n} no ataque e no dano`, d.margem && `margem de ameaça e multiplicador +1`, d.dados && "um dado da arma a mais", d.dado && `a arma causa ${d.dado}`,
    d.extras && `mais ${d.extras}`, d.repete && "o dano da arma se repete na próxima rodada", d.cd && `Fortitude ${d.cd}`, d.nota].filter(Boolean).join("; ");
}

/** Golpes esperando o próximo ataque: [{ id, nome, energia, paga, resumo, com, efeito }]. */
export function golpesPreparados(system) {
  return linhas(system).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0)).flatMap(([id, t]) => {
    const d = GOLPES[doGolpe(t.xtal_opcao)];
    if (!d || ehInvestida(t.xtal_opcao) || !String(t.xtal_estado ?? "")) return [];
    const [energia, paga] = String(t.xtal_estado).split("/").map(inteiro);
    return [{ id, nome: String(t.nome ?? ""), energia, paga: paga || 0, resumo: resumo(d, energia), com: d.com ?? "", efeito: d }];
  });
}

/** Investida do Touro em uso: { id, nome, marcada (o próximo ataque é investida), paga (ainda dá para devolver), efeito } ou null. */
export function investidaDoTouro(system) {
  const [id, t] = linhas(system).find(([, x]) => ehInvestida(x.xtal_opcao) && x.xtal_ativa) ?? [];
  if (!id) return null;
  const estado = String(t.xtal_estado ?? "");
  return { id, nome: String(t.nome ?? ""), marcada: Boolean(estado), paga: inteiro(estado.split("/")[1]), efeito: GOLPES["investida-do-touro"] };
}

/** "1d8" com n dados a mais → "2d8"; sem dado, fica como está. */
export const maisDados = (dado, n) => String(dado ?? "").replace(/(\d*)d(\d+)/i, (_, q, f) => `${(Number(q) || 1) + n}d${f}`);
/** Um dado do mesmo tipo: "2d6+1" → "1d6"; "" sem dado. */
export const umDado = (dado) => { const m = /d(\d+)/i.exec(String(dado ?? "")); return m ? `1d${m[1]}` : ""; };

/** Linhas do golpe na mensagem do ataque. */
export function textoDoGolpe(golpe, arma) {
  if (!golpe) return "";
  const { efeito: d, nome } = golpe;
  const dado = /\d*d\d+/i.exec(String(arma.xarma_dano ?? ""))?.[0];
  return [`{{Golpe=${nome}${d.nota ? `: ${d.nota}` : ""}}}`,
    d.cd ? `{{Fortitude do alvo=CD [[10 + @{meio_nivel} + @{for_mod}]] ${d.cd}${d.rodadas ? ` por [[${d.rodadas}]] rodada(s)` : ""}}}` : "",
    d.repete ? `{{Próxima rodada=[[${dado ?? arma.xarma_dano ?? 0}]] de dano da arma}}` : ""].join("");
}

/* -------------------------------------------------------------------------------------------- */
/*  O que a classe muda numa arma                                                                 */
/* -------------------------------------------------------------------------------------------- */

const emPostura = (system, nome) => linhas(system).some(([, t]) => t.xtal_opcao === `${POSTURA}${nome}` && t.xtal_ativa);
const escolhas = (t) => String(t?.xtal_escolhas ?? "").split("|").map((x) => x.trim()).filter(Boolean);

/** Grupos escolhidos no Treinamento de Armas (os `quantos` que o nível dá) e no Irmão das Armas. */
export function gruposEscolhidos(system, quantos) {
  const treino = linhas(system).find(([, t]) => t.xtal_concedido === "guerreiro:treinamento-arma")?.[1];
  const irmao = linhas(system).find(([, t]) => !t.xtal_opcao && valida(t) && slug(t.nome) === "irmao-das-armas")?.[1];
  return { treino: escolhas(treino).filter((g) => GRUPOS_DE_ARMAS.includes(g)).slice(0, quantos), irmao: escolhas(irmao).filter((g) => GRUPOS_DE_ARMAS.includes(g)).slice(0, 1) };
}

/** Contador da Máquina de Guerra: { id, trocas, bonus } ou null. */
export function maquinaDeGuerra(system) {
  const [id, t] = linhas(system).find(([, x]) => !x.xtal_opcao && valida(x) && slug(x.nome) === "maquina-de-guerra") ?? [];
  if (!id) return null;
  const trocas = Math.max(0, inteiro(t.xtal_estado));
  return { id, trocas, bonus: 2 * trocas };
}

/**
 * Efeitos da classe na rolagem de uma arma, fora Treinamento e Especialização.
 * @param {{distancia: boolean, especializada: boolean, mod: Function, ferido: boolean|null, golpes: object[]}} c
 * @returns {{margem, mult, dados: [string, number][], dado: string, extras: [string, string][], danos: [string, number][], fontes: string[]}}
 */
export function efeitosNaArma(system, arma, c) {
  const s = { margem: 0, mult: 0, dados: [], dado: "", extras: [], danos: [], fontes: [] };
  const tem = (nome) => linhas(system).some(([, t]) => !t.xtal_opcao && valida(t) && slug(t.nome) === nome);
  const escola = (nome, postura) => emPostura(system, postura) && linhas(system).some(([, t]) => t.xtal_opcao === `${ESCOLA}${nome}` && valida(t));
  if (c.especializada && tem("equipamento-padronizado")) { s.dados.push(["Equipamento Padronizado", 1]); s.fontes.push("Equipamento Padronizado"); }
  if (tem("vitoria-absoluta") && c.ferido === false) { s.margem++; s.mult++; s.fontes.push("Vitória Absoluta (acima da metade dos PV)"); }
  if (c.distancia && escola("escola-a-distancia", "passo-do-touro")) { s.margem += 2; s.fontes.push("Escola a Distância"); }
  const forca = c.mod?.("for") ?? 0;
  if (!c.distancia && arma.xarma_habilidade === "@{for_mod}" && forca > 0 && escola("escola-das-duas-maos", "abraco-da-montanha")) {
    s.danos.push(["Escola das Duas Mãos", forca]); s.fontes.push("Escola das Duas Mãos (dobro da Força)");
  }
  const golpes = c.golpes ?? [];
  for (const { nome, efeito: g } of golpes) {
    s.margem += g.margem ?? 0; s.mult += g.mult ?? 0; s.dado ||= g.dado ?? "";
    if (g.dados) s.dados.push([nome, g.dados]);
    if (g.extras) s.extras.push([nome, g.extras]);
  }
  if (golpes.length) {
    const halito = linhas(system).find(([, t]) => t.xtal_opcao === `${POSTURA}halito-elemental` && t.xtal_ativa)?.[1];
    if (halito) s.extras.push([escolhas(halito)[0]?.toLowerCase() || "Hálito Elemental", "1d6"]);
  }
  return s;
}

/* -------------------------------------------------------------------------------------------- */
/*  Posturas com dado ou rodadas                                                                  */
/* -------------------------------------------------------------------------------------------- */

export const ESPIRITO_TENAZ = `${POSTURA}espirito-tenaz`, BASE_HEROICA = `${POSTURA}base-heroica`;
const DADOS = [4, 6, 8, 10, 12, 20];
/** Dado atual da Base Heroica (xtal_estado = quantas vezes aumentou). */
export const dadoHeroico = (t) => DADOS[Math.max(0, Math.min(DADOS.length - 1, inteiro(t?.xtal_estado)))];
export const passoHeroico = (t, d) => String(Math.max(0, Math.min(DADOS.length - 1, inteiro(t?.xtal_estado) + d)));
/** Cura acelerada do Espírito Tenaz. */
export const curaTenaz = (con) => Math.max(1, con);

/** Quadro da aba Ataques: golpes à mão, golpes preparados, bloqueio e Máquina de Guerra (null = nada disso). */
export function quadroDeCombate(system, usoDe) {
  const preparados = golpesPreparados(system), maquina = maquinaDeGuerra(system);
  const golpes = linhas(system).filter(([, t]) => doGolpe(t.xtal_opcao)).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0)).map(([id, t]) => {
    const uso = usoDe(id), atual = uso?.reserva?.atual ?? null, d = GOLPES[doGolpe(t.xtal_opcao)];
    return { id, nome: t.nome, custo: `${uso?.custo ?? 0}${uso?.variavel ? "+" : ""}`, falta: atual !== null && atual < (uso?.custo ?? 0), atual,
      ativo: preparados.some((g) => g.id === id) || Boolean(t.xtal_ativa), dica: ehInvestida(t.xtal_opcao) ? "Dura até o fim da próxima rodada: mais 2d6 na investida, sem ataques de oportunidade. Soma com outro golpe" : d ? `Prepara para o próximo ataque: ${resumo(d, inteiro(t.xtal_custo))}${d.com ? ` (${d.com})` : ""}` : String(t.descricao ?? "") };
  });
  if (!golpes.length && !maquina) return null;
  const bloqueio = linhas(system).find(([, t]) => mantido(t.xtal_opcao) && t.xtal_ativa);
  return { golpes, energia: String(golpes.find((g) => g.atual !== null)?.atual ?? ""), preparados, bloqueio: bloqueio ? { id: bloqueio[0], nome: bloqueio[1].nome } : null, investida: investidaDoTouro(system), maquina };
}
