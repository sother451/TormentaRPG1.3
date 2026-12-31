/**
 * Companheiro Autômato do Artífice, na aba Companheiro (wiki, fim da página do Artífice: Núcleo, Chassi e Modificações).
 * Respostas do usuário em 31/12/2026: qualquer tamanho da tabela; 2 pancadas e os ataques extras do BBA (1 por nível); a Blindagem soma com o +2
 * natural; não ganha pontos de atributo; itens mágicos são campos simples.
 * - Modo Escudo: você recebe a armadura natural, a Blindagem, o Corpo Maciço, o Escudo Arcano e o Escudo Áureo. Modo Armadura: todas as melhorias (sem a armadura
 *   natural), cobertura total e as armas naturais dele. Os dois entram na sua ficha enquanto ligados.
 * - Ataque = nível + atributo + tamanho; ½ nível em CA, dano e resistências, como os outros companheiros.
 * Estado em xtal_estado da linha (JSON): nome, pv, pv2 (Ele Vive!), per, pos ("b" ou "q"), tam ("p", "m", "g", "e"), mod { id: valor }, det, tal, ata, dan, cai, res (itens),
 *   u { modificação: usos gastos }, modo ("armadura", "escudo", "veiculo"), mr = rodadas da armadura, sen = rodadas do Sentinela, ato = rodadas atordoado.
 * Puro (testável em Node).
 */
import { AUTOMATO, bonusDoAco, nivelDeArtifice, temTalentoDeArtifice } from "./artifice.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const to = (n) => `${n.toLocaleString("pt-BR")} TO`;
/** [nome, ajuste na CA e no ataque, Furtividade, PV extra, dado, custo, bípede [FOR, DES, desl.], quadrúpede [...]]. */
const CHASSI = {
  p: ["Pequeno", 1, 4, 12, "1d4", 2000, [10, 16, 6], [6, 18, 9]], m: ["Médio", 0, 0, 24, "1d6", 4500, [16, 14, 9], [12, 16, 12]],
  g: ["Grande", -1, -4, 36, "1d8", 12500, [24, 12, 12], [22, 14, 15]], e: ["Enorme", -2, -8, 48, "2d6", 25000, [30, 10, 12], [28, 12, 15]]
};
const DADOS = ["1d4", "1d6", "1d8", "2d6"];
const vezes = (custo) => [[1, custo, "1 vez"], [2, 2 * custo, "2 vezes"]];
/** niveis: [valor, custo, rótulo]; vezes: cada compra ocupa uma vaga; nucleo e bipede = pré-requisitos; ativa: gasta usos do dia. */
export const MODIFICACOES = {
  ascensao: { nome: "Ascensão", custo: 11250, nucleo: 9, texto: "voo e natação 12m" },
  blindagem: { nome: "Blindagem", niveis: [[3, 1000, "CA +3"], [4, 4000, "CA +4"], [5, 9000, "CA +5"], [6, 16000, "CA +6"]], texto: "soma com a armadura natural" },
  combatente: { nome: "Combatente", custo: 750, bipede: true, texto: "sabe usar armas simples e marciais" },
  carga: { nome: "Compartimento de Carga", custo: 2500, texto: "mochila de carga de até 250kg" },
  macico: { nome: "Corpo Maciço", custo: 9000, texto: "RD 10/mágica" },
  resiliente: { nome: "Corpo Resiliente", niveis: vezes(4000), vezes: true, texto: "+2 PV por nível" },
  disparador: { nome: "Disparador", custo: 750, texto: "arma à distância como uma besta leve, até 20 virotes. Recarregar: ação completa" },
  arcano: { nome: "Escudo Arcano", custo: 3750, nucleo: 5, texto: "CA +4 e imunidade a mísseis mágicos" },
  aureo: { nome: "Escudo Áureo", niveis: [[10, 4000, "RE 10"], [20, 9000, "RE 20"], [30, 25000, "RE 30"]], texto: "ácido, fogo, frio, elétrico e sônico" },
  esmagador: { nome: "Esmagador", niveis: vezes(250), vezes: true, texto: "dano das armas naturais uma categoria acima" },
  iluminacao: { nome: "Iluminação", custo: 250, texto: "faróis de 18m, ou um holofote até 120m" },
  viva: { nome: "Máquina Viva", custo: 16500, texto: "recupera PV com magias de cura e descanso; perde as imunidades a doença, enjoo, fadiga, necromancia, sono e veneno" },
  rodas: { nome: "Rodas", custo: 3750, texto: "deslocamento +9m" },
  runas: { nome: "Runas Defensivas", niveis: [[2, 4000, "+2"], [4, 9000, "+4"], [6, 25000, "+6"]], texto: "testes de resistência" },
  talentoso: { nome: "Talentoso", niveis: vezes(12000), vezes: true, nucleo: 6, texto: "um talento de combate" },
  canhao: { nome: "Canhão Arcano", custo: 11350, nucleo: 9, ativa: true, texto: "ação completa: 8d10 de essência em linha de 30m, Reflexos" },
  deteccao: { nome: "Detecção Mágica", custo: 1250, ativa: true, texto: "a magia de detecção escolhida na instalação" },
  eletrificar: { nome: "Eletrificar", custo: 1500, nucleo: 3, ativa: true, texto: "reação: 3d8 + nível de eletricidade em quem o tocar" },
  garra: { nome: "Garra Extensora", custo: 750, ativa: true, texto: "agarra a distância, como uma rede. Recarregar: ação completa" },
  armadura: { nome: "Modo Armadura", porTamanho: { m: 4000, g: 8000, e: 12000 }, bipede: true, medio: true, ativa: true, modo: true, texto: "1 minuto: você o veste, com cobertura total, as melhorias e as armas naturais dele" },
  escudo: { nome: "Modo Escudo", custo: 1000, ativa: true, modo: true, texto: "vira um escudo: você recebe a armadura natural, a Blindagem, o Corpo Maciço, o Escudo Arcano e o Escudo Áureo" },
  veiculo: { nome: "Modo Veículo", custo: 3750, ativa: true, modo: true, texto: "leva passageiros, só com as modificações passivas" },
  varinhas: { nome: "Porta-Varinhas", custo: 3750, nucleo: 5, ativa: true, texto: "ação livre sua, uma vez por rodada: usa a varinha guardada nele. Gasta 1 uso por ciclo da magia" },
  pulso: { nome: "Pulso Estridente", custo: 1500, nucleo: 3, ativa: true, texto: "criaturas vivas a até 6m: Fortitude ou atordoadas" },
  punho: { nome: "Punho Voador", custo: 750, bipede: true, ativa: true, texto: "a arma natural à distância, até 9m" },
  raio: { nome: "Raio Inferno", custo: 1500, nucleo: 3, ativa: true, texto: "toque à distância, até 30m: 4d6 + nível de fogo" }
};
export const DETECTAR = ["Detectar Animais", "Detectar Armadilhas", "Detectar Magia", "Detectar Mortos-Vivos", "Detectar Portas Secretas"];
const ENERGIAS = ["ácido", "eletricidade", "fogo", "frio", "sônico"];
const IMUNE = ["atordoamento", "dano de habilidade", "dano não-letal", "doenças", "encantamento", "enjoo", "fadiga", "paralisia", "necromancia", "sono", "venenos"], VIVAS = ["doenças", "enjoo", "fadiga", "necromancia", "sono", "venenos"];

export const linhaDoAutomato = (system) => (nivelDeArtifice(system) >= 3 ? Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === AUTOMATO) : null) ?? null;
export function estadoDoAutomato(system) { try { return JSON.parse(linhaDoAutomato(system)?.[1].xtal_estado || "{}") ?? {}; } catch { return {}; } }
const tamanhoDe = (e) => (CHASSI[e.tam] ? e.tam : "m"), bipede = (e) => e.pos !== "q";

/** Preço da modificação; metade do 13º nível em diante. valor = o nível escolhido. */
export function custoDaModificacao(id, valor, e, nivel) {
  const m = MODIFICACOES[id], cheio = m.porTamanho ? m.porTamanho[tamanhoDe(e)] ?? 0 : m.niveis ? m.niveis.find(([v]) => v === valor)?.[1] ?? 0 : m.custo;
  return nivel >= 13 ? cheio / 2 : cheio;
}
/** O que falta para ela funcionar ("" = nada). */
export function faltaPara(id, e, nivel) {
  const m = MODIFICACOES[id];
  return [m.nucleo && nivel < m.nucleo ? `núcleo de nível ${m.nucleo}` : "", m.bipede && !bipede(e) ? "chassi bípede" : "", m.medio && tamanhoDe(e) === "p" ? "tamanho Médio ou maior" : ""].filter(Boolean).join(", ");
}
export const limiteDeModificacoes = (nivel) => 1 + Math.floor(nivel / 2);
export const vagasUsadas = (e) => Object.entries(e.mod ?? {}).reduce((s, [k, v]) => s + (!v || !MODIFICACOES[k] ? 0 : MODIFICACOES[k].vezes ? inteiro(v) : 1), 0);
/** Valor da modificação que vale agora (0 = não tem, ou falta o pré-requisito). */
const vale = (e, nivel) => (id) => (e.mod?.[id] && !faltaPara(id, e, nivel) ? inteiro(e.mod[id]) || 1 : 0);
/** Instala, troca ou tira: { mod } novo, ou { aviso }. */
export function instalar(system, id, valor) {
  const e = estadoDoAutomato(system), nivel = nivelDeArtifice(system), m = MODIFICACOES[id], { [id]: antes, ...resto } = e.mod ?? {}, novo = m?.niveis ? m.niveis.find(([v]) => v === inteiro(valor))?.[0] ?? 0 : valor ? 1 : 0;
  if (!m) return { aviso: "Modificação desconhecida." };
  if (!novo) return { mod: resto };
  const falta = faltaPara(id, e, nivel), mod = { ...resto, [id]: novo };
  if (falta) return { aviso: `${m.nome}: precisa de ${falta}.` };
  if (vagasUsadas({ mod }) > limiteDeModificacoes(nivel) && vagasUsadas({ mod }) > vagasUsadas(e)) return { aviso: `O autômato só comporta ${limiteDeModificacoes(nivel)} modificações neste nível.` };
  return { mod };
}
export const usosDaModificacao = (nivel, e, id) => Math.max(0, 2 + nivel - inteiro(e.u?.[id]));

/** PV máximos e o limite em que ele é destruído (Matriz de Proteção: metade dos PV negativos). */
function vidaDe(system, e = estadoDoAutomato(system)) {
  const nivel = nivelDeArtifice(system), max = 6 * nivel + CHASSI[tamanhoDe(e)][3] + 2 * nivel * vale(e, nivel)("resiliente"), pv = (v) => (v === undefined || v === "" ? max : Math.min(max, inteiro(v)));
  const limite = temTalentoDeArtifice(system, "matriz-de-protecao") ? -Math.floor(max / 2) : 0;
  return { max, pv: pv(e.pv), pv2: temTalentoDeArtifice(system, "ele-vive") ? pv(e.pv2) : null, limite };
}
/** Todos os autômatos foram destruídos? (é quando o Artífice fica atordoado) */
export const automatosDestruidos = (system) => { const v = vidaDe(system); return v.pv <= v.limite && (v.pv2 === null || v.pv2 <= v.limite); };

const dePe = (v) => v.pv > 0 || (v.pv2 ?? 0) > 0;
/** Caiu a 0 PV: os modos e o Sentinela Blindado acabam (com Ele Vive!, só quando os dois caem). */
export function aoCair(system, e) {
  if (dePe(vidaDe(system, e))) return e;
  const { modo, mr, sen, ...resto } = e;
  return resto;
}

/** Ficha do autômato; null = não tem. */
export function automatoDe(system, { conta, modificadores, PERICIAS }) {
  const linha = linhaDoAutomato(system), nivel = nivelDeArtifice(system);
  if (!linha) return null;
  const e = estadoDoAutomato(system), meio = Math.floor(nivel / 2), tem = vale(e, nivel), [tamanho, porTamanho, furtivo, , dadoDoChassi, , bi, quad] = CHASSI[tamanhoDe(e)], [forca, des, anda] = bipede(e) ? bi : quad;
  const valores = { for: forca, des, int: 3, sab: 10, car: 3 }, mod = { ...modificadores(valores), con: 0 }, aco = bonusDoAco(system), vida = vidaDe(system, e), modo = tem(e.modo ?? "") && dePe(vida) ? e.modo : "";
  const ca = conta([["Base", 10], ["½ nível", meio], ["DES", mod.des], ["Tamanho", porTamanho], ["Armadura natural", 2], ["Blindagem", tem("blindagem")], ["Escudo Arcano", tem("arcano") ? 4 : 0], ["Itens", inteiro(e.cai)]]);
  const golpe = (hab, comDano, itens = true) => ({ ataque: conta([["Nível", nivel], [hab.toUpperCase(), mod[hab]], ["Tamanho", porTamanho], ["Itens", itens ? inteiro(e.ata) : 0], ["A Fraqueza do Aço", aco]]),
    dano: conta([["½ nível", meio], ["FOR", comDano ? mod.for : 0], ["Itens", inteiro(e.dan)], ["A Fraqueza do Aço", aco]]) });
  const dado = DADOS[Math.min(DADOS.length - 1, DADOS.indexOf(dadoDoChassi) + tem("esmagador"))], resistencia = (nome, a) => ({ nome, ...conta([["½ nível", meio], [a.toUpperCase(), mod[a]], ["Runas Defensivas", tem("runas")], ["Itens", inteiro(e.res)]]) });
  const treinadas = new Set((e.per ?? []).slice(0, 2).filter((p) => PERICIAS[p]));
  const pericias = Object.keys(PERICIAS).filter((p) => p !== "Ladinagem" || treinadas.has(p)).map((nome) => ({ nome, treinada: treinadas.has(nome),
    ...conta([["½ nível", meio], [PERICIAS[nome].toUpperCase(), mod[PERICIAS[nome]]], ["Treinada", treinadas.has(nome) ? 3 + Math.ceil(nivel / 2) : 0], ["Tamanho", nome === "Furtividade" ? furtivo : 0]]) }));
  const voa = tem("ascensao") ? 12 : 0, viva = Boolean(tem("viva")), imunes = [...IMUNE.filter((x) => !viva || !VIVAS.includes(x)), ...(tem("arcano") ? ["mísseis mágicos"] : [])];
  return { id: linha[0], tipo: "automato", nome: e.nome || "Companheiro Autômato", nivel, meio, valores, mod, tamanho, pv: vida.pv, pvMax: vida.max, limite: vida.limite, ca, ...golpe("for", true), dado, ataquesPorTurno: 2 + Math.floor(nivel / 6),
    tiro: tem("disparador") ? { dado: "1d8", critico: "19-20/x2", alcance: 18, ...golpe("des", false) } : null, punho: golpe("des", true), raio: conta([["Nível", nivel], ["DES", mod.des], ["Tamanho", porTamanho], ["A Fraqueza do Aço", aco]]),
    deslocamento: anda + (tem("rodas") ? 9 : 0), voo: voa, nado: voa, resistencias: [resistencia("Fortitude", "con"), resistencia("Reflexos", "des"), resistencia("Vontade", "sab")], pericias, vagasDePericia: 2, rd: tem("macico") ? 10 : 0, re: tem("aureo"),
    cd: 10 + nivel, aco, chassi: `${bipede(e) ? "Bípede" : "Quadrúpede"} ${tamanho}`, hab: [], vagas: 0, atr: [], regras: false, veneno: "", teia: null, escolhas: e, viva, modo, segunda: vida.pv2 === null ? null : { pv: vida.pv2 },
    imunidades: `Imune a ${imunes.join(", ")}. Não respira, não come e não dorme.${viva ? "" : " Não recupera PV com descanso nem com magias de cura."}` };
}

/** Vestiu uma armadura ou pegou um escudo: o autômato sai do lugar dela. */
export function sairDoModo(e) { const { modo, mr, ...resto } = e; return resto; }

/** Modo Armadura ou Modo Escudo: o que entra na ficha do Artífice. null = nenhum dos dois ligado. */
export function modoNoArtifice(system) {
  const e = estadoDoAutomato(system), nivel = nivelDeArtifice(system), tem = linhaDoAutomato(system) ? vale(e, nivel) : () => 0, vida = linhaDoAutomato(system) ? vidaDe(system, e) : null;
  if (!["armadura", "escudo"].includes(e.modo) || !tem(e.modo) || !dePe(vida)) return null;
  const veste = e.modo === "armadura", arcano = tem("arcano") ? 4 : 0;
  return { modo: e.modo, nome: MODIFICACOES[e.modo].nome, ca: 2 + tem("blindagem") + arcano, rd: tem("macico") ? 10 : 0, imune: arcano ? ["mísseis mágicos"] : [], res: veste ? tem("runas") : 0, re: tem("aureo"),
    desloca: veste && tem("rodas") ? 9 : 0, voo: veste && tem("ascensao") ? 12 : 0, energias: ENERGIAS };
}
/** Começo do turno: { estado, terminou, livre (deixou de estar atordoado) }. */
export function rodadaDoAutomato(system) {
  const e = { ...estadoDoAutomato(system) }, terminou = [], conta = (k, fim) => { if (!inteiro(e[k])) return; e[k] = inteiro(e[k]) - 1; if (!e[k]) { delete e[k]; fim(); } };
  let livre = false;
  conta("mr", () => { if (e.modo === "armadura") delete e.modo; terminou.push("Modo Armadura"); });
  conta("sen", () => terminou.push("Sentinela Blindado"));
  conta("ato", () => { livre = true; terminou.push("Atordoado (autômato destruído)"); });
  return { estado: e, terminou, livre };
}
/** Descanso longo: voltam os usos; os PV, só com Máquina Viva. */
export function novoDiaDoAutomato(system) {
  const { u, mr, sen, ato, ...e } = estadoDoAutomato(system);
  if (e.modo === "armadura") delete e.modo;
  if (vale(e, nivelDeArtifice(system))("viva")) { delete e.pv; delete e.pv2; }
  return e;
}
export const contaDoAutomato = (system) => { const e = estadoDoAutomato(system); return Boolean(inteiro(e.mr) || inteiro(e.sen) || inteiro(e.ato)); };

/** Conserto: PV por hora de trabalho (Matriz de Proteção: 10, 20 ou 50). */
export const consertoPorHora = (system) => { const n = nivelDeArtifice(system); return temTalentoDeArtifice(system, "matriz-de-protecao") ? (n >= 16 ? 50 : n >= 8 ? 20 : 10) : 5; };

/** O que só o autômato tem na tela. */
export function telaDoAutomato(system, c) {
  const e = c.escolhas, nivel = c.nivel, tem = vale(e, nivel), talento = (x) => temTalentoDeArtifice(system, x), notas = [], menu = (chave, rotulo, pares, atual, falta = !atual) => ({ chave, rotulo, falta, opcoes: pares.map(([v, t]) => ({ v: String(v), t, sel: String(v) === String(atual) })) });
  const menus = [menu("pos", "Postura", [["b", "Bípede"], ["q", "Quadrúpede"]], e.pos ?? ""), menu("tam", "Tamanho", Object.entries(CHASSI).map(([k, x]) => [k, `${x[0]} (${to(x[5])})`]), e.tam ?? ""), ...(tem("deteccao") ? [menu("det", "Detecção Mágica", DETECTAR.map((x) => [x, x]), e.det ?? "")] : [])];
  const mods = Object.entries(MODIFICACOES).map(([id, m]) => {
    const valor = inteiro(e.mod?.[id]) || (e.mod?.[id] ? 1 : 0), falta = faltaPara(id, e, nivel), precos = m.niveis ? m.niveis.map(([v]) => custoDaModificacao(id, v, e, nivel)) : [custoDaModificacao(id, 1, e, nivel)];
    return { id, nome: m.nome, texto: m.texto, ativa: Boolean(m.ativa), tem: Boolean(valor), falta, preco: valor ? to(custoDaModificacao(id, valor, e, nivel)) : m.porTamanho && !precos[0] ? "" : precos.length > 1 ? `${to(precos[0])} a ${to(precos.at(-1))}` : to(precos[0]), acao: `comp-mod:${id}`,
      niveis: m.niveis ? menu(`mod:${id}`, m.nome, m.niveis.map(([v, , r]) => [v, `${r} (${to(custoDaModificacao(id, v, e, nivel))})`]), valor || "") : null };
  });
  const usar = Object.entries(MODIFICACOES).filter(([id, m]) => m.ativa && tem(id)).map(([id, m]) => { const resta = usosDaModificacao(nivel, e, id), ativo = c.modo === id; return { nome: m.nome, acao: `comp-usar:${id}`, resta: String(resta), ativo, falta: !ativo && resta <= 0, dica: `${m.texto[0].toUpperCase()}${m.texto.slice(1)}${id === "deteccao" && e.det ? `: ${e.det}` : ""}` }; });
  if (talento("sentinela-blindado")) usar.push({ nome: "Sentinela Blindado", acao: "comp-usar:sentinela", ativo: inteiro(e.sen) > 0, resta: inteiro(e.sen) ? String(inteiro(e.sen)) : "", dica: "Ação completa dele: barreira de 3m, até 3 rodadas, gastando a ação de movimento dele. O dano dos aliados dentro dela vai para o autômato. Clique de novo para encerrar" });
  if (c.modo) notas.push(`<b>${MODIFICACOES[c.modo].nome}:</b> ${{ armadura: `ele não age. Você tem cobertura total, as melhorias e a pancada dele, no botão Atacar (com os números dele) (${inteiro(e.mr) === 1 ? "última rodada" : `restam ${inteiro(e.mr)} rodadas`}).`, escudo: "ele não age. Os bônus já estão na sua CA, na sua RD e na sua RE.", veiculo: "só as modificações passivas funcionam." }[c.modo]}`);
  if (inteiro(e.sen)) notas.push("<b>Sentinela Blindado:</b> o dano dos aliados dentro da barreira vai para o autômato.");
  if (talento("gigante-de-ferro")) notas.push("<b>Gigante de Ferro:</b> com ele a pelo menos 3m de você, use a sua reação para ele sofrer o dano de um ataque no seu lugar.");
  if (talento("todos-se-amarram-em-robos-gigantes")) notas.push("<b>Todos se Amarram em Robôs Gigantes:</b> ceda a ele a sua ação padrão ou de movimento.");
  if (tem("talentoso")) notas.push("<b>Talentoso:</b> escreva o talento no campo Talentos. O efeito é na mão.");
  const inativo = c.pv <= 0 && c.pv > c.limite, destruido = c.pv <= c.limite, custo = Object.entries(e.mod ?? {}).reduce((s, [k, v]) => s + (v && MODIFICACOES[k] ? custoDaModificacao(k, inteiro(v) || 1, e, nivel) : 0), 0);
  return { menus, passivas: mods.filter((m) => !m.ativa), ativas: mods.filter((m) => m.ativa), usadas: vagasUsadas(e), limite: limiteDeModificacoes(nivel), passou: vagasUsadas(e) > limiteDeModificacoes(nivel), custo: custo ? to(custo) : "", metade: nivel >= 13, usar, notas, inativo, destruido, limitePv: c.limite,
    atordoa: automatosDestruidos(system) && !inteiro(e.ato), atordoado: inteiro(e.ato), re: c.re ? `RE ${c.re} às energias` : "", talentos: tem("talentoso") ? { valor: e.tal ?? "" } : null,
    itens: [["ata", "Ataque"], ["dan", "Dano"], ["cai", "CA"], ["res", "Resistências"]].map(([k, rotulo]) => ({ chave: k, rotulo, valor: e[k] ?? "" })), vagasDeItens: 4 + [3, 9, 15].filter((n) => nivel >= n).length,
    conserto: `Conhecimento (engenharia) CD ${15 + nivel}: ${consertoPorHora(system)} PV por hora de trabalho`, dias: nivel,
    ataques: [...(c.tiro ? [{ nome: "Disparador", detalhe: `à distância, até ${c.tiro.alcance}m`, acao: "comp-tiro", ataque: sinal(c.tiro.ataque.total), dano: `${c.tiro.dado}${c.tiro.dano.total ? sinal(c.tiro.dano.total) : ""}`, dicaAtaque: c.tiro.ataque.dica, dicaDano: c.tiro.dano.dica, critico: c.tiro.critico }] : [])] };
}
