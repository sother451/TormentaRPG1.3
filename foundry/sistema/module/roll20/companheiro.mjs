/**
 * Companheiro Animal (site, fim da página do Ranger e do Druida; o Senhor das Feras tem quase o mesmo texto).
 * O do Druida difere em: arma natural como adaga (1d4), uma ação padrão por rodada, e a de movimento só se o Druida gastar a dele.
 * É como subir de nível um personagem, sem classe e sem talentos (usuário, 30/12/2026): BBA 1 por nível, ½ nível em CA, resistências e dano, um
 * ponto de habilidade em cada nível par (nunca no mesmo atributo duas vezes seguidas). Tem as ações de um personagem e age no turno do dono.
 * As contas são as da ficha: ataque = nível + atributo + tamanho (usuário, 31/12/2026); perícia treinada = ½ nível + 3 + metade do nível para cima.
 * As escolhas ficam em xtal_estado da linha da habilidade (JSON): nome, especie, pv (vazio = cheio), atr [atributos dos níveis pares], hab [habilidades],
 *   Do lacaio morto-vivo: ca, esc (armadura e escudo), arma, dado, cri, mag (a arma) e adj (outros mortos-vivos adjacentes).
 *   per [perícias], mon (atributo da Monstruosidade), ast (o da Astúcia), man (manobra do Sagaz), tam e tam2 ("+" ou "-": Crescimento e Regras de Combate).
 * Puro (testável em Node).
 */
import { linhaDoServo, nivelDeGeomante, SERVO } from "./geomante.mjs";
import { servoDe, telaDoServo } from "./servo.mjs";
import { alvoDoRanger, BENCAO, caminhoDoCacador, nivelDeRanger, noTerreno, sentidosAgucados, temTalentoDeRanger } from "./ranger.mjs";
import { emForma, estadoDoDruida, formasAtivas, nivelDeDruida, SITIO, temTalentoDeDruida, vinculoDoDruida } from "./druida.mjs";
import { caminhoDosTumulos, nivelDeNecromante, temTalentoDeNecromante, TUMULOS } from "./necromante.mjs";
import { nivelDeCavaleiro, temTalentoDeCavaleiro } from "./cavaleiro.mjs";
import { nivelDePaladino } from "./paladino.mjs";
import { AUTOMATO } from "./artifice.mjs";
import { automatoDe, linhaDoAutomato, telaDoAutomato } from "./automato.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
export const ATRIBUTOS = [["for", "Força"], ["des", "Destreza"], ["con", "Constituição"], ["int", "Inteligência"], ["sab", "Sabedoria"], ["car", "Carisma"]];
const FISICOS = ATRIBUTOS.slice(0, 3), MENTAIS = ATRIBUTOS.slice(3);
const BASE = { for: 18, des: 16, con: 16, int: 3, sab: 10, car: 3 };
/** Habilidades da lista, com o que a ficha mostra. */
export const HABILIDADES = {
  "resiliencia": ["Resiliência", "16 PV no 1º nível e 4 por nível"], "armadura": ["Armadura", "RD 1 + sua SAB"], "runas": ["Runas", "sua SAB na CA"],
  "garras-e-presas": ["Garras e Presas", "metade da sua SAB no ataque e no dano"], "brutalidade": ["Brutalidade", "dano 1d8"], "veneno": ["Veneno", "Fortitude ou dano extra"],
  "inseparaveis": ["Inseparáveis", "flanqueia com você em qualquer posição"], "sagaz": ["Sagaz", "+4 em uma manobra"], "instinto": ["Instinto", "faro, visão na penumbra e +4 em Percepção"],
  "voo": ["Vôo", "voo 12m"], "corrida": ["Corrida", "deslocamento 18m"], "teia": ["Teia", "imobiliza a até 18m"], "monstruosidade": ["Monstruosidade", "um atributo físico +4, +6 ou +8"],
  "astucia": ["Astúcia", "um atributo mental +4, +6 ou +8; usa armas simples"], "crescimento": ["Crescimento", "um tamanho maior ou menor"]
};
/** Perícias que não usam Inteligência nem Carisma. */
export const PERICIAS = { "Acrobacia": "des", "Atletismo": "for", "Cavalgar": "des", "Curar": "sab", "Furtividade": "des", "Iniciativa": "des", "Intuição": "sab", "Ladinagem": "des", "Percepção": "sab", "Sobrevivência": "sab" };
const TAMANHOS = [["Mínimo", 2, 8], ["Pequeno", 1, 4], ["Médio", 0, 0], ["Grande", -1, -4], ["Enorme", -2, -8]];
/** Tabela de dano por tamanho da Wiki (aba Armas). */
const DADOS = ["1", "1d4", "1d6", "1d8", "1d10", "1d12", "2d8"];

/** Montaria Real (Cavaleiro). */
export const MONTARIA = "cavaleiro-nobre-vassalo:montaria-real";
/** Montaria Sagrada (Paladino, Vínculo Divino). */
export const SAGRADA = "paladino:vinculo-divino";
/** Linhas que dão companheiro nesta ficha: [[id, linha]]. */
export const linhasDosCompanheiros = (system) => [linhaDoCompanheiro(system), linhaDoAnimalDoDruida(system), ...[MONTARIA, SAGRADA].map((k) => Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === k)), linhaDoLacaio(system), linhaDoAutomato(system), nivelDeGeomante(system) ? linhaDoServo(system) : null].filter(Boolean);
/** Ritual dos Túmulos com o caminho do Comandante (Necromante); null = não tem. */
export const linhaDoLacaio = (system) => (caminhoDosTumulos(system) === "comandante" ? Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === TUMULOS) : null) ?? null;

/** Linha da habilidade que dá o companheiro animal do Ranger; null = não tem. */
export function linhaDoCompanheiro(system) {
  const l = Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === BENCAO);
  return l && String(l[1].xtal_escolhas ?? "").split("|").map(slug).includes("vinculo-com-a-natureza") ? l : null;
}
/** Sítio Sagrado com o vínculo da Natureza (Druida); null = não tem. */
export const linhaDoAnimalDoDruida = (system) => (vinculoDoDruida(system) === "natureza" ? Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === SITIO) : null) ?? null;
export function escolhasDoCompanheiro(system, id = null) {
  const linha = id ? system.rep_talento?.[id] : linhaDoCompanheiro(system)?.[1];
  try { return JSON.parse(linha?.xtal_estado || "{}") ?? {}; } catch { return {}; }
}

/** Parcelas que somam: { total, dica, partes }. */
const conta = (partes) => { const l = partes.filter(([, v]) => v); return { total: l.reduce((s, [, v]) => s + v, 0), dica: l.map(([nome, v]) => `${nome} ${sinal(v)}`).join("\n"), partes: l.map(([nome, v]) => ({ nome, valor: sinal(v), perda: v < 0 })) }; };
/** Um ponto de habilidade em cada nível par, nunca no mesmo atributo duas vezes seguidas: [atributo por nível par]; soma em valores. */
function pontosPorNivel(c, meio, valores) {
  const atr = Array.from({ length: meio }, (_, n) => c.atr?.[n] ?? "");
  atr.forEach((a, n) => { if (a in valores && a !== atr[n - 1]) valores[a]++; });
  return atr;
}
const modificadores = (valores) => Object.fromEntries(Object.entries(valores).map(([a, v]) => [a, Math.floor((v - 10) / 2)]));

/** Quantas habilidades da lista: 2 no 1º nível, mais uma no 5º e a cada 5; Tocado pela Caça (Ranger) e Equilíbrio (Druida) dão mais duas. */
export const quantasHabilidades = (system, nivel, druida = false) => 2 + Math.floor(nivel / 5) + ((druida ? temTalentoDeDruida(system, "equilibrio") : temTalentoDeRanger(system, "tocado-pela-caca")) ? 2 : 0);

/** Avatar dos Deuses: as formas do Druida, também no companheiro. { ca, dano, voo, passos, atr, pericia, rd, nada, ataques, notas } */
function formasNoCompanheiro(system, sab) {
  const s = { ca: 0, ataque: 0, voo: 0, passos: 0, atr: {}, percepcao: 0, rd: 0, terra: 0, ataques: [], notas: [] }, e = estadoDoDruida(system), nivel = nivelDeDruida(system);
  if (!emForma(system) || !e.cmp || !temTalentoDeDruida(system, "avatar-dos-deuses")) return s;
  const tem = (k) => formasAtivas(system).includes(k), n = Math.max(0, Math.min(sab, nivel)), v = e.v ?? {};
  if (tem("armadura-natural")) s.ca = n;
  if (tem("guerreiro")) s.ataque = n;
  if (tem("voar")) s.voo = 12;
  if (tem("mudanca-de-tamanho")) s.passos = inteiro(v.tam);
  if (tem("instintos-apurados")) { s.percepcao = 4; s.notas.push("Instintos Apurados: faro, visão na penumbra, no escuro e térmica"); }
  if (tem("astucia") && v.ast) s.atr[v.ast.toLowerCase()] = 6;
  if (tem("resiliencia") && v.res) s.atr[v.res.toLowerCase()] = 6;
  if (tem("garras-e-presas")) s.ataques.push(["Garras", 3], ["Mordida", 4]);
  if (tem("planta") || tem("forma-elemental")) s.ataques.push(["Pancada", tem("planta") ? 4 : 2]);
  if (tem("planta")) s.notas.push("Planta: imune a sono, paralisia e atordoamento");
  if (tem("mobilidade-ambiental")) s.notas.push("Mobilidade Ambiental: natação e escalada 18m");
  if (tem("bote")) s.notas.push("Bote: na investida, ataca com todas as armas naturais");
  if (tem("agarrar-instantaneo")) s.notas.push("Agarrar Instantâneo: ao acertar, pode agarrar como ação livre, com +4");
  if (tem("veneno")) s.notas.push("Veneno: ao acertar, Fortitude (CD 10 + ½ nível + CON) ou 2d2 de dano em Constituição");
  if (tem("teia")) s.notas.push("Teia: toque à distância a até 18m; escapar CD 25");
  if (tem("forma-elemental")) {
    s.rd = v.el === "terra" ? 2 * nivel : 10;
    if (v.el === "ar") s.voo = 30;
    if (["fogo", "terra"].includes(v.el)) s.terra = 18;
    s.notas.push(`Forma Elemental: imune a atordoamento, paralisia, sono e venenos${{ agua: ", e a frio; natação 27m", ar: ", e a sônico", fogo: ", e a fogo" }[v.el] ?? ""}. Os outros efeitos do elemento, como no seu quadro`);
  }
  return s;
}

/** Ficha do companheiro calculada; sab = modificador de Sabedoria do dono; druida: o do Sítio Sagrado, não o do Ranger. null = não tem. */
export function companheiroDe(system, sab = 0, druida = false) {
  const linha = druida ? linhaDoAnimalDoDruida(system) : linhaDoCompanheiro(system), nivel = druida ? nivelDeDruida(system) : nivelDeRanger(system);
  if (!linha || nivel < 5) return null;
  // Avatar dos Deuses (Druida) dá ao companheiro os mesmos bônus das Regras de Combate (Ranger); só o tamanho, que lá se escolhe, aqui sempre aumenta
  const c = escolhasDoCompanheiro(system, linha[0]), meio = Math.floor(nivel / 2), avatar = druida && temTalentoDeDruida(system, "avatar-dos-deuses"), deRanger = !druida && temTalentoDeRanger(system, "regras-de-combate"), regras = avatar || deRanger, vagas = quantasHabilidades(system, nivel, druida);
  const forma = druida ? formasNoCompanheiro(system, sab) : formasNoCompanheiro({}, 0), santuario = druida && temTalentoDeDruida(system, "santuario-ancestral"), porRegras = avatar ? "Avatar dos Deuses" : "Regras de Combate";
  const hab = [...new Set((c.hab ?? []).slice(0, vagas).filter((x) => HABILIDADES[x]))], tem = (x) => hab.includes(x), sobe = 4 + 2 * [8, 16].filter((n) => nivel >= n).length;
  const valores = { ...BASE }, atr = pontosPorNivel(c, meio, valores);
  if (tem("monstruosidade") && FISICOS.some(([k]) => k === c.mon)) valores[c.mon] += sobe;
  if (tem("astucia") && MENTAIS.some(([k]) => k === c.ast)) valores[c.ast] += sobe;
  if (regras) for (const [a, v] of Object.entries({ for: 8, des: 2, con: 4, int: 4, sab: 2, car: 2 })) valores[a] += v;
  for (const [a, v] of Object.entries(forma.atr)) valores[a] += v;
  const mod = modificadores(valores);
  const passo = (x) => (x === "+" ? 1 : x === "-" ? -1 : 0), passos = (tem("crescimento") ? passo(c.tam) : 0) + (avatar ? 1 : regras ? passo(c.tam2) : 0) + forma.passos, [tamanho, porTamanho, furtivo] = TAMANHOS[Math.max(0, Math.min(TAMANHOS.length - 1, 2 + passos))];
  // Regras de Combate: Sentidos Aguçados e Caminho do Caçador valem também para ele
  const sentidos = deRanger ? sentidosAgucados(system) : 0, terreno = deRanger && noTerreno(system) ? caminhoDoCacador(system) || 10 : 0, garras = tem("garras-e-presas") ? Math.floor(sab / 2) : 0;
  const ca = conta([["Base", 10], ["½ nível", meio], ["DES", mod.des], ["Tamanho", porTamanho], ["Runas", tem("runas") ? sab : 0], [porRegras, regras ? 4 : 0], ["Caminho do Caçador", terreno], ["Armadura Natural", forma.ca]]);
  const ataque = conta([["Nível", nivel], ["FOR", mod.for], ["Tamanho", porTamanho], ["Garras e Presas", garras], ["Sentidos Aguçados", sentidos], ["Guerreiro", forma.ataque]]);
  const dano = conta([["½ nível", meio], ["FOR", mod.for], ["Garras e Presas", garras], ["Sentidos Aguçados", sentidos], ["Guerreiro", forma.ataque]]);
  const resistencia = (nome, a) => ({ nome, ...conta([["½ nível", meio], [a.toUpperCase(), mod[a]], ["Caminho do Caçador", terreno]]) });
  const inicio = tem("resiliencia") ? 16 : 12, porNivel = tem("resiliencia") ? 4 : 3, pvMax = Math.max(nivel, inicio + mod.con + (nivel - 1) * (porNivel + mod.con) + (regras ? 2 * nivel : 0));
  const treinadas = new Set([...(c.per ?? []).slice(0, 2).filter((p) => PERICIAS[p]), ...(regras ? ["Iniciativa", "Percepção"] : [])]);
  // Ladinagem só com treino; as outras, qualquer um tenta
  const pericias = Object.keys(PERICIAS).filter((nome) => nome !== "Ladinagem" || treinadas.has(nome)).map((nome) => ({ nome, treinada: treinadas.has(nome), ...conta([["½ nível", meio], [PERICIAS[nome].toUpperCase(), mod[PERICIAS[nome]]], ["Treinada", treinadas.has(nome) ? 3 + Math.ceil(nivel / 2) : 0],
    ["Instinto", nome === "Percepção" && tem("instinto") ? 4 : 0], ["Instintos Apurados", nome === "Percepção" ? forma.percepcao : 0], ["Tamanho", nome === "Furtividade" ? furtivo : 0], ["Sentidos Aguçados", ["Percepção", "Intuição", "Sobrevivência"].includes(nome) ? sentidos : 0]]) }));
  const cd = 10 + meio + sab, dadoDe = (n) => DADOS[Math.max(0, Math.min(DADOS.length - 1, n + passos))], dado = dadoDe(tem("brutalidade") ? 3 : druida ? 1 : 2);
  const rd = (tem("armadura") ? 1 + sab : 0) + (regras ? 5 : 0) + forma.rd;
  const pv = c.pv === undefined || c.pv === "" ? pvMax : Math.min(pvMax, inteiro(c.pv));
  return { id: linha[0], tipo: "animal", druida, avatar, formas: { ataques: forma.ataques.map(([nome, n]) => ({ nome, dado: dadoDe(n), acao: `comp-atacar:${slug(nome)}` })), notas: forma.notas }, critico: santuario ? "19-20/x3" : "", nome: c.nome || "Companheiro animal", nivel, vagasDePericia: 2, meio, valores, mod, tamanho, pv, pvMax, ca, ataque, dano, dado, deslocamento: Math.max(tem("corrida") ? 18 : 9, forma.terra), resistencias: [resistencia("Fortitude", "con"), resistencia("Reflexos", "des"), resistencia("Vontade", "sab")],
    pericias, rd: Math.max(0, rd), voo: Math.max(tem("voo") ? 12 : 0, forma.voo), cd, hab, vagas, atr, regras, veneno: tem("veneno") ? `${2 * (1 + [8, 16].filter((n) => nivel >= n).length)}d12` : "", teia: tem("teia") ? meio + nivel + mod.des + porTamanho + sentidos : null, alvo: alvoDoRanger(system), escolhas: c };
}

/**
 * Montaria Real do Cavaleiro (site): mesmo nível dele e, no que o texto não diz, a regra da Montaria Sagrada do Paladino (usuário, 30/12/2026):
 * o tamanho é o do dono. Perícias: 2 + INT, no mínimo 1 (site, Perícias). dono: { pvMax }. null = não tem.
 */
export function montariaDe(system, { pvMax: pvDono = 0 } = {}, qual = MONTARIA) {
  const sagrada = qual === SAGRADA;
  const linha = Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === qual), nivel = sagrada ? nivelDePaladino(system) : nivelDeCavaleiro(system);
  if (!linha || nivel < 5) return null;
  const c = escolhasDoCompanheiro(system, linha[0]), meio = Math.floor(nivel / 2), valores = { ...BASE }, atr = pontosPorNivel(c, meio, valores), mod = modificadores(valores), tem = (x) => !sagrada && temTalentoDeCavaleiro(system, x);
  // O campo Tamanho da ficha é o ajuste na CA: +1 Pequeno, 0 Médio, −1 Grande
  const indice = Math.max(0, TAMANHOS.findIndex(([, ajuste]) => ajuste === inteiro(system.tamanho))), [tamanho, porTamanho, furtivo] = TAMANHOS[indice], veloz = tem("protecao-do-cavaleiro") ? 2 : 0;
  const ca = conta([["Base", 10], ["½ nível", meio], ["DES", mod.des], ["Tamanho", porTamanho], ["Couro ou escamas", 2], ["Velocidade", veloz]]);
  const ataque = conta([["Nível", nivel], ["FOR", mod.for], ["Tamanho", porTamanho], ["Velocidade", veloz]]), dano = conta([["½ nível", meio], ["FOR", mod.for]]);
  const resistencia = (nome, a, mais = 0) => ({ nome, ...conta([["½ nível", meio], [a.toUpperCase(), mod[a]], ["Velocidade", mais]]) });
  const vagasDePericia = Math.max(1, 2 + mod.int), treinadas = new Set((c.per ?? []).slice(0, vagasDePericia).filter((p) => PERICIAS[p]));
  const pericias = Object.keys(PERICIAS).filter((nome) => nome !== "Ladinagem" || treinadas.has(nome)).map((nome) => ({ nome, treinada: treinadas.has(nome),
    ...conta([["½ nível", meio], [PERICIAS[nome].toUpperCase(), mod[PERICIAS[nome]]], ["Treinada", treinadas.has(nome) ? 3 + Math.ceil(nivel / 2) : 0], ["Tamanho", nome === "Furtividade" ? furtivo : 0]]) }));
  const pvMax = Math.max(nivel, 20 + mod.con + (nivel - 1) * (4 + mod.con)) + (nivel >= 10 ? Math.floor(pvDono / 2) : 0), pvDe = (v) => (v === undefined || v === "" ? pvMax : Math.min(pvMax, inteiro(v)));
  return { id: linha[0], tipo: "montaria", nome: c.nome || "Montaria", nivel, meio, valores, mod, tamanho, pv: pvDe(c.pv), pvMax, ca, ataque, dano, dado: DADOS[Math.max(0, indice - 1 + (tem("assalto-da-cavalaria") ? 1 : 0))],
    deslocamento: 18 + (tem("morte-montada") ? 3 : 0) + (veloz ? 9 : 0), resistencias: [resistencia("Fortitude", "con"), resistencia("Reflexos", "des", veloz), resistencia("Vontade", "sab")], pericias, vagasDePericia, rd: 0, voo: 0, cd: 0,
    hab: [], vagas: 0, atr, regras: false, veneno: "", teia: null, escolhas: c, segunda: tem("campeao-equestre") ? { pv: pvDe(c.pv2) } : null,
    imunidades: veloz ? "Imune a dano de habilidade, acertos críticos, golpes de misericórdia, dominação e possessão." : "", acoesProprias: sagrada || nivel >= 12, sagrada };
}

/**
 * Ajudante morto-vivo do Comandante (site, Ritual dos Túmulos): 24 PV e 6 por nível seguinte, BBA 1 por nível, CON nula; INT do Necromante ou o nível
 * dele na classe, o menor, em CA, resistências, ataque e dano. O equipamento são campos simples (usuário, 30/12/2026). dono: { int }. null = não tem.
 */
export function lacaioDe(system, { int = 0 } = {}) {
  const linha = linhaDoLacaio(system), nivel = nivelDeNecromante(system);
  if (!linha || nivel < 1) return null;
  const c = escolhasDoCompanheiro(system, linha[0]), meio = Math.floor(nivel / 2), valores = { for: 18, des: 18, int: 10, sab: 10, car: 10 }, atr = pontosPorNivel(c, meio, valores), mod = { ...modificadores(valores), con: 0 };
  const dom = Math.min(int, nivel), exercito = temTalentoDeNecromante(system, "exercito-dos-mortos") ? 1 + Math.max(0, inteiro(c.adj)) : 0, nome = c.nome || "Lacaio morto-vivo";
  const golpe = (magico = 0) => ({ ataque: conta([["Nível", nivel], ["FOR", mod.for], ["Seu comando", dom], ["Bônus mágico", magico], ["Exército dos Mortos", exercito]]), dano: conta([["½ nível", meio], ["FOR", mod.for], ["Seu comando", dom], ["Bônus mágico", magico], ["Exército dos Mortos", exercito]]) });
  const resistencia = (rotulo, a) => ({ nome: rotulo, ...conta([["½ nível", meio], [a.toUpperCase(), mod[a]], ["Seu comando", dom]]) });
  const treinadas = new Set((c.per ?? []).slice(0, 2).filter((p) => PERICIAS[p]));
  const pericias = Object.keys(PERICIAS).sort((a, b) => a.localeCompare(b, "pt")).filter((p) => p !== "Ladinagem" || treinadas.has(p)).map((p) => ({ nome: p, treinada: treinadas.has(p),
    ...conta([["½ nível", meio], [PERICIAS[p].toUpperCase(), mod[PERICIAS[p]]], ["Treinada", treinadas.has(p) ? 3 + Math.ceil(nivel / 2) : 0]]) }));
  const pvMax = 24 + 6 * (nivel - 1), pv = c.pv === undefined || c.pv === "" ? pvMax : Math.min(pvMax, inteiro(c.pv));
  const dado = /^\d*d\d+$/i.test(String(c.dado ?? "").trim()) ? String(c.dado).trim() : "", arma = c.arma && dado ? { nome: c.arma, dado, critico: c.cri ?? "", ...golpe(inteiro(c.mag)) } : null;
  return { id: linha[0], tipo: "lacaio", nome, nivel, meio, valores, mod, tamanho: "Médio", pv, pvMax, ca: conta([["Base", 10], ["½ nível", meio], ["DES", mod.des], ["Seu comando", dom], ["Armadura", inteiro(c.ca)], ["Escudo", inteiro(c.esc)]]), ...golpe(), dado: "1d6", arma, exercito,
    deslocamento: 9, resistencias: [resistencia("Fortitude", "con"), resistencia("Reflexos", "des"), resistencia("Vontade", "sab")], pericias, vagasDePericia: 2, rd: 0, voo: 0, cd: 0, hab: [], vagas: 0, atr, regras: false, veneno: "", teia: null, escolhas: c,
    imunidades: "Imune a atordoamento, dano de habilidade (FOR, DES e CON), dano não-letal, acertos críticos, doenças, encantamento, fadiga, paralisia, necromancia, sono e venenos. Magia de cura causa dano nele, e magia de Necromancia recupera os PV: digite no campo PV. O descanso não o cura, e ele é destruído com 0 PV." };
}

/** A ficha do companheiro desta linha. dono: { sab, pvMax, int }. */
const doServo = (system, dono) => servoDe(system, dono, { conta, pontosPorNivel, modificadores });
const doArtifice = (system) => automatoDe(system, { conta, modificadores, PERICIAS });
export const fichaDoCompanheiro = (system, id, dono = {}) => (system.rep_talento?.[id]?.xtal_concedido === AUTOMATO ? doArtifice(system) : system.rep_talento?.[id]?.xtal_concedido === SERVO ? doServo(system, dono) : system.rep_talento?.[id]?.xtal_concedido === TUMULOS ? lacaioDe(system, dono) : system.rep_talento?.[id]?.xtal_concedido === MONTARIA ? montariaDe(system, dono) : system.rep_talento?.[id]?.xtal_concedido === SAGRADA ? montariaDe(system, dono, SAGRADA) : companheiroDe(system, dono.sab ?? 0, system.rep_talento?.[id]?.xtal_concedido === SITIO));

/** Escolhas depois de mudar um campo do quadro ("nome", "pv", "hab:0", "atr:2", "per:1", "mon"...). */
export function mudarCompanheiro(system, chave, valor, id = null) {
  const c = { ...escolhasDoCompanheiro(system, id) }, [campo, n] = String(chave).split(":"), v = String(valor ?? "").trim();
  if (n !== undefined) { const l = Array.from({ length: Math.max(inteiro(n) + 1, c[campo]?.length ?? 0) }, (_, i) => c[campo]?.[i] ?? ""); l[inteiro(n)] = v; c[campo] = l; }
  else if (v === "") delete c[campo];
  else c[campo] = campo.startsWith("pv") || ["ca", "esc", "mag", "adj", "ata", "dan", "cai", "res"].includes(campo) ? inteiro(v) : v;
  return c;
}

/** Regra de cada habilidade, como está no site ("* Runas - ...", "* Veneno, ..."). */
export function textosDasHabilidades(catalogo) {
  const texto = catalogo?.classes?.find((c) => c.id === "ranger")?.habilidades?.find((h) => h.id === "caca-selvagem")?.descricao ?? "", regras = {};
  for (const l of texto.split("\n")) {
    const [, nome, regra] = /^\*\s*([^,:-]+?)\s*(?:,|-)\s*(.+)$/.exec(l) ?? [];
    if (nome && HABILIDADES[slug(nome)]) regras[slug(nome)] = regra[0].toUpperCase() + regra.slice(1);
  }
  return regras;
}

/** Contexto da aba (companheiro.hbs): { lista, rotulo, faltam }; null = não tem companheiro nem montaria, e a aba nem aparece. */
export function abaDosCompanheiros(system, { sab = 0, pvMax = 0, int = 0, cd = 0 } = {}, opcoes = {}) {
  const servo = doServo(system, { int, cd }), automato = doArtifice(system);
  const lista = [abaDoCompanheiro(system, sab, opcoes), telaDe(companheiroDe(system, sab, true), opcoes), telaDe(montariaDe(system, { pvMax }), opcoes), telaDe(montariaDe(system, { pvMax }, SAGRADA), opcoes), telaDe(lacaioDe(system, { int }), opcoes), automato && { ...telaDe(automato, opcoes), automato: telaDoAutomato(system, automato) }, servo && { ...telaDe(servo, opcoes), servo: telaDoServo(system, servo) }].filter(Boolean);
  return lista.length ? { lista, faltam: lista.reduce((s, x) => s + x.faltam, 0), rotulo: lista.every((x) => x.montaria) ? "Montaria" : lista.every((x) => x.lacaio) ? "Lacaio" : lista.every((x) => x.servo) ? "Servo" : lista.every((x) => x.automato) ? "Autômato" : "Companheiro" } : null;
}
export const abaDoCompanheiro = (system, sab = 0, opcoes = {}) => telaDe(companheiroDe(system, sab), opcoes);

/** Um companheiro pronto para a tela. */
function telaDe(c, { catalogo = null, detalhes = {} } = {}) {
  if (!c) return null;
  const e = c.escolhas, textos = textosDasHabilidades(catalogo), menu = (chave, rotulo, pares, atual, falta = !atual) => ({ chave, rotulo, falta, opcoes: pares.map(([v, t]) => ({ v, t, sel: v === atual })) });
  const TAMANHO = [["+", "um tamanho maior"], ["-", "um tamanho menor"]];
  const EXTRA = { monstruosidade: () => menu("mon", "Atributo da Monstruosidade", FISICOS, e.mon ?? ""), astucia: () => menu("ast", "Atributo da Astúcia", MENTAIS, e.ast ?? ""), crescimento: () => menu("tam", "Tamanho do Crescimento", TAMANHO, e.tam ?? ""),
    sagaz: () => ({ chave: "man", rotulo: "Manobra do Sagaz", livre: true, valor: e.man ?? "", falta: !e.man }) };
  const habilidades = Array.from({ length: c.vagas }, (_, n) => {
    const atual = e.hab?.[n] ?? "", extra = EXTRA[atual]?.() ?? null;
    return { ...menu(`hab:${n}`, `Habilidade ${n + 1}`, Object.entries(HABILIDADES).filter(([k]) => k === atual || !(e.hab ?? []).includes(k)).map(([k, [nome]]) => [k, nome]), atual, !atual || Boolean(extra?.falta)), extra, texto: atual ? textos[atual] ?? HABILIDADES[atual]?.[1] ?? "" : "" };
  });
  const lacaio = c.tipo === "lacaio", semCon = lacaio || ["servo", "automato"].includes(c.tipo), PER = c.listaDePericias ?? PERICIAS, atributos = semCon ? ATRIBUTOS.filter(([k]) => k !== "con") : ATRIBUTOS;
  const chave = c.tipo === "automato" ? "cmp-evolucao-automato" : c.tipo === "servo" ? "cmp-evolucao-servo" : lacaio ? "cmp-evolucao-lacaio" : c.sagrada ? "cmp-evolucao-sagrada" : c.tipo === "montaria" ? "cmp-evolucao-montaria" : c.druida ? "cmp-evolucao-druida" : "cmp-evolucao";
  const evolucao = [...Array.from({ length: c.vagasDePericia }, (_, n) => n).map((n) => menu(`per:${n}`, `Perícia ${n + 1}`, Object.keys(PER).filter((p) => p === e.per?.[n] || !(e.per ?? []).includes(p)).map((p) => [p, p]), e.per?.[n] ?? "")),
    ...c.atr.map((a, n) => menu(`atr:${n}`, `${2 * (n + 1)}º nível`, atributos.filter(([k]) => (k !== c.atr[n - 1] && k !== c.atr[n + 1]) || k === a), a, !a || a === c.atr[n - 1]))];
  const tamanhoDasRegras = c.regras && !c.avatar ? menu("tam2", "Tamanho", TAMANHO, e.tam2 ?? "") : null, faltamPontos = evolucao.filter((m) => m.falta).length;
  const testes = (lista) => lista.map((t) => ({ ...t, valor: sinal(t.total), acao: `comp-teste:${slug(t.nome)}` }));
  c.formas?.ataques.forEach((a) => { a.texto = `${a.dado}${c.dano.total ? sinal(c.dano.total) : ""}`; });
  return { ...c, especie: e.especie ?? "", nomeEscrito: e.nome ?? "", atributos: ATRIBUTOS.map(([k, nome]) => ({ nome, valor: c.valores[k] ?? "nula", mod: c.valores[k] === undefined ? "—" : sinal(c.mod[k]) })),
    lacaio, equipamento: lacaio ? { ca: e.ca ?? "", esc: e.esc ?? "", arma: e.arma ?? "", dado: e.dado ?? "", cri: e.cri ?? "", mag: e.mag ?? "", adj: c.exercito ? { valor: e.adj ?? "" } : null, falta: Boolean(e.arma) !== Boolean(c.arma) } : null,
    armaTexto: c.arma ? { ataque: sinal(c.arma.ataque.total), dano: `${c.arma.dado}${c.arma.dano.total ? sinal(c.arma.dano.total) : ""}` } : null,
    ataqueTexto: sinal(c.ataque.total), danoTexto: `${c.dado}${c.dano.total ? sinal(c.dano.total) : ""}`, teiaTexto: c.teia === null ? "" : sinal(c.teia), resistencias: testes(c.resistencias), pericias: testes(c.pericias),
    habilidades, feitas: c.hab.length, evolucao, faltamPontos, evolucaoAberta: detalhes[chave] ?? faltamPontos > 0, tamanhoDasRegras, caido: c.pv <= 0,
    montaria: c.tipo === "montaria", dono: c.tipo === "automato" ? "Artífice" : c.tipo === "servo" ? "Geomante" : lacaio ? "Necromante" : c.sagrada ? "Paladino" : c.tipo === "montaria" ? "Cavaleiro" : c.druida ? "Druida" : "Ranger", chaveEvolucao: chave,
    volta: lacaio ? (c.nivel >= 15 ? "Volta depois de 1 hora em meditação." : "Você invoca um novo com um dia de trabalho (8 horas).") : c.sagrada ? (c.nivel >= 15 ? "Volta à vida depois de 1 hora em oração e meditação, sem gastar PM." : "Você invoca uma nova com um dia de trabalho (8 horas).") : c.tipo === "montaria" ? (c.nivel >= 15 ? "Seus contatos conseguem outra em 1 hora, sem custos, se você tiver acesso à civilização." : "Você consegue outra com um dia de trabalho (8 horas).") : c.nivel >= 15 ? "Volta à vida depois de 1 hora em meditação, sem gastar PM." : "Pode ser invocado de novo com um dia de trabalho (8 horas) em um ambiente selvagem.",
    faltam: habilidades.filter((h) => h.falta).length + faltamPontos + (tamanhoDasRegras?.falta ? 1 : 0) };
}
