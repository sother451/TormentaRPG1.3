/**
 * Ficha do Servo Elemental (Geomante), na aba Companheiro com o nome "Servo". Site: BBA 3/4, nível do dono e o que um personagem ganha por nível,
 * menos talentos: nível no ataque (usuário, 31/12/2026), ½ nível em dano, CA, resistências e perícias, e um ponto de atributo em cada nível par.
 * - Não tem PV: o dano que passa ao dono fica com o jogador (usuário, 30/12/2026).
 * - Recebe tudo o que o dono tem equipado, menos a arma (usuário, 30/12/2026), e as magias lançadas nele. Da mesma fonte vale o maior.
 * - Ataques por turno: 1, mais 1 a cada 6 de BBA, mais 1 com a arma natural (site, Combate).
 * Puro (testável em Node).
 */
import { defesaDaFicha } from "./armadura.mjs";
import { efeitoDaMagia, magiasAtivasDe } from "./bonus-de-magias.mjs";
import { ambienteDe, AMBIENTES, camadasDePedra, curaDivina, dadoPorTamanho, descritorDe, elementosPossiveis, ELEMENTOS, ESFERA, ESFERAS_DO_GEOMANTE, estadoDoGeomante, evolucaoDoServo, formaPuraDe, FORMAS, IMUNIDADES_DO_SERVO, linhaDoServo,
  magiasNoServo, monstruosaAtiva, nivelDeGeomante, temTalentoDeGeomante, CUIDADO } from "./geomante.mjs";
import { categoriaDoItem, defesasDosItens, modificadoresDosItens } from "./itens-magicos.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
/** Todas, menos as de Inteligência (site). */
export const PERICIAS_DO_SERVO = { "Acrobacia": "des", "Adestrar Animais": "car", "Atletismo": "for", "Atuação": "car", "Cavalgar": "des", "Curar": "sab", "Diplomacia": "car", "Enganação": "car", "Furtividade": "des", "Iniciativa": "des",
  "Intimidação": "car", "Intuição": "sab", "Ladinagem": "des", "Obter Informação": "car", "Percepção": "sab", "Sobrevivência": "sab" };
const SO_COM_TREINO = new Set(["Adestrar Animais", "Ladinagem"]);
const TAMANHO = { "+": ["Grande", -1, -4], "-": ["Pequeno", 1, 4], "": ["Médio", 0, 0] };

/** O que itens e magias somam: soma(alvos...) → [[nome, valor]], com o maior de cada fonte. */
function bonusRecebidos(system, terra) {
  const lista = [], defesa = [], desloca = { voo: 0, nado: 0, escalada: 0 }, natural = [], ehArma = (id) => categoriaDoItem(system.rep_itens?.[id] ?? {}) === "arma";
  for (const x of modificadoresDosItens(system).values()) if (!x.situacional && !x.desligado && !x.classe && !ehArma(/^item:([^#]+)/.exec(x.origem)?.[1])) lista.push({ alvo: x.tipo, valor: Number(x.extra) || 0, fonte: x.fonte, nome: x.nome });
  const armas = new Set(Object.values(system.rep_itens ?? {}).filter((l) => categoriaDoItem(l) === "arma").map((l) => String(l.xitem_nome ?? "")));
  for (const { nome, efeitos } of defesasDosItens(system)) if (![...armas].some((a) => a && nome.startsWith(a))) defesa.push(...efeitos.map((e) => ({ ...e, nome, fonte: "Item" })));
  // Bordão do Geomante: "+1 em ataques, dano, CA e testes de resistência ao servo elemental"
  if (Object.values(system.rep_itens ?? {}).some((l) => slug(l.xitem_nome) === "bordao-do-geomante" && l.xitem_equipado)) for (const alvo of ["Ataques", "Danos", "CA", "Resistencias"]) lista.push({ alvo, valor: 1, fonte: "Item", nome: "Bordão do Geomante" });
  const ativas = magiasAtivasDe(system);
  for (const a of magiasNoServo(system)) {
    const e = efeitoDaMagia({ ...a, terra }, system, ativas);
    for (const x of e.mods ?? []) if (x.valor && !x.quando) lista.push({ ...x, fonte: x.fonte ?? "Magia", nome: a.nome });
    for (const x of e.defesa ?? []) defesa.push({ ...x, nome: a.nome, fonte: "Magia" });
    for (const [k, v] of Object.entries(e.desloca ?? {})) desloca[k] = Math.max(desloca[k] ?? 0, v);
    if (e.natural) natural.push([a.nome, e.natural.ataque ?? 0, e.natural.dano ?? 0]);
  }
  const soma = (...alvos) => {
    const maior = new Map(), saida = [];
    for (const x of lista.filter((y) => alvos.includes(y.alvo))) { if (!x.fonte) saida.push([x.nome, x.valor]); else if (!(maior.get(x.fonte)?.valor >= x.valor)) maior.set(x.fonte, x); }
    return [...saida, ...[...maior.values()].map((x) => [x.nome, x.valor])];
  };
  return { soma, defesa, desloca, natural };
}

/** RD, RE e imunidades dele, prontas para a tela: o maior de cada fonte, somadas. */
function defesasDoServo(efeitos) {
  const imunes = [...new Set(efeitos.filter((e) => e.grupo === "imune").map((e) => e.tipo))], grupos = new Map();
  for (const e of efeitos.filter((x) => x.grupo !== "imune" && x.valor > 0 && !x.quando)) {
    const chave = e.grupo === "rd" ? "RD" : e.tipo, g = grupos.get(chave) ?? new Map(), fonte = e.fonte;
    if (!(g.get(fonte) >= e.valor)) g.set(fonte, e.valor);
    grupos.set(chave, g);
  }
  const total = (g) => [...g.values()].reduce((s, v) => s + v, 0);
  return { imunes, rd: grupos.has("RD") ? total(grupos.get("RD")) : 0, re: [...grupos].filter(([k]) => k !== "RD" && !imunes.includes(k)).map(([tipo, g]) => ({ tipo, valor: total(g) })) };
}

/** Ficha do Servo; dono: { int, cd } (modificador de INT e CD de magia). null = não tem. Os textos de tela saem em telaDoServo. */
export function servoDe(system, { int = 0, cd = 0 } = {}, { conta, pontosPorNivel, modificadores } = {}) {
  const linha = linhaDoServo(system), nivel = nivelDeGeomante(system);
  if (!linha || nivel < 1) return null;
  const e = estadoDoGeomante(system), meio = Math.floor(nivel / 2), bba = Math.floor((nivel * 3) / 4), v = evolucaoDoServo(nivel), pura = formaPuraDe(system, { cd }), tem = (x) => temTalentoDeGeomante(system, x);
  const tamanhoAtual = nivel >= 5 ? e.tam ?? "" : "", [tamanho, porTamanho, furtivo] = TAMANHO[tamanhoAtual] ?? TAMANHO[""], passos = tamanhoAtual === "+" ? 1 : tamanhoAtual === "-" ? -1 : 0;
  const surto = e.sur ? 9 : 0, base = Math.max(v.terra, pura?.terra ?? 0), b = bonusRecebidos(system, base), camadas = camadasDePedra(system), lutador = e.forma === "lutador" ? 2 : 0, durao = e.forma === "durao";
  const valores = { for: 16, des: 16, int: 14, sab: 10, car: 10 }, atr = pontosPorNivel(e, meio, valores);
  valores.for += v.for; valores.des += v.des;
  for (const a of Object.keys(valores)) valores[a] += b.soma(a.toUpperCase()).reduce((s, [, x]) => s + x, 0);
  const mod = { ...modificadores(valores), con: 0 }, defesa = defesaDaFicha(system), natureza = nivel >= 10 ? int : 0, juntos = (...partes) => conta(partes.flat(1).length ? partes : []);
  const ca = juntos(["Base", 10], ["½ nível", meio], ["DES", mod.des], ["Tamanho", porTamanho], ["Evolução", v.ca], ["Sua armadura", defesa.ca], ["Seu escudo", defesa.escudo], ...b.soma("CA"));
  const golpe = (hab, alvo, natural) => ({ ataque: juntos(["Nível", nivel], [hab.toUpperCase(), mod[hab]], ["Tamanho", porTamanho], ["Lutador", lutador], ...b.soma("Testes", "Ataques", `Ataque ${alvo}`), ...(natural ? b.natural.map(([n, x]) => [n, x]) : [])),
    dano: juntos(["½ nível", meio], ...(natural ? [["FOR", mod.for]] : []), ["Lutador", lutador], ["Natureza da Magia", natureza], ...b.soma("Danos", `Dano ${alvo}`), ...(natural ? b.natural.map(([n, , x]) => [n, x]) : [])) });
  const pancada = golpe("for", "CaC", true), tiro = e.forma === "atirador" ? { ...golpe("des", "Dis", false), alcance: tem("ao-alcance-da-mao") ? 9 : 30 } : null;
  const resistencia = (nome, a, alvo) => ({ nome, ...juntos(["½ nível", meio], [a.toUpperCase(), mod[a]], ["Durão", durao ? 2 : 0], ["Duro como Pedra", 2 * camadas], ...b.soma("Testes", "Resistencias", alvo)) });
  const vagasDePericia = Math.max(1, 2 + mod.int), treinadas = new Set((e.per ?? []).slice(0, vagasDePericia).filter((p) => PERICIAS_DO_SERVO[p]));
  const pericias = Object.keys(PERICIAS_DO_SERVO).filter((n) => !SO_COM_TREINO.has(n) || treinadas.has(n)).map((nome) => ({ nome, treinada: treinadas.has(nome),
    ...juntos(["½ nível", meio], [PERICIAS_DO_SERVO[nome].toUpperCase(), mod[PERICIAS_DO_SERVO[nome]]], ["Treinada", treinadas.has(nome) ? 3 + Math.ceil(nivel / 2) : 0], ["Tamanho", nome === "Furtividade" ? furtivo : 0],
      ...b.soma(...["Testes", "Pericias", "Adestrar Animais", "Atuaçao", "Enganaçao", "Intimidaçao", "Intuiçao", "Obter Informaçao", "Percepçao", "Sobrevivencia", nome].filter((x) => ["Testes", "Pericias"].includes(x) || slug(x) === slug(nome)))) }));
  const descritor = descritorDe(system), proprias = [...(durao ? [{ grupo: "rd", valor: 5 + 3 * camadas, fonte: "Classe" }] : []), ...(pura?.rd ? [{ grupo: "rd", valor: pura.rd, fonte: "Classe" }] : []),
    ...(nivel >= 10 && descritor ? [{ grupo: "re", valor: 15, tipo: descritor, fonte: "Classe" }] : []), ...[...IMUNIDADES_DO_SERVO, ...(pura?.imune ? [pura.imune] : [])].map((tipo) => ({ grupo: "imune", tipo }))];
  const d = defesasDoServo([...proprias, ...b.defesa]), anda = b.soma("Deslocamento").reduce((s, [, x]) => s + x, 0), mais = tem("forcas-da-natureza") ? 1 : 0, voo = Math.max(v.voo, pura?.voo ?? 0, b.desloca.voo);
  return { id: linha[0], tipo: "servo", nome: e.nome || "Servo Elemental", nivel, meio, valores, mod, tamanho, pv: 1, pvMax: 0, ca, ...pancada, dado: dadoPorTamanho(v.dado, passos), tiro, critico: mais ? "19-20/x3" : "20/x2", descritor,
    ataquesPorTurno: 2 + Math.floor(bba / 6) + (e.sur ? 1 : 0), deslocamento: base + anda + surto, voo: voo ? voo + surto : 0, nado: Math.max(pura?.nado ?? 0, b.desloca.nado ?? 0), resistencias: [resistencia("Fortitude", "con", "Fortitude"), resistencia("Reflexos", "des", "Reflexo"), resistencia("Vontade", "sab", "Vontade")],
    pericias, vagasDePericia, listaDePericias: PERICIAS_DO_SERVO, rd: d.rd, re: d.re, cd, hab: [], vagas: 0, atr, regras: false, veneno: "", teia: null, escolhas: e, pura, camadas, fora: Boolean(e.fora), int: mod.int,
    imunidades: `Imune a ${d.imunes.join(", ")}.${pura?.vulneravel ? ` Vulnerável a ${pura.vulneravel}.` : ""} Não respira, não come e não dorme.` };
}

/** O que só o Servo tem na tela: menus, botões, efeitos em uso e lembretes. */
export function telaDoServo(system, c) {
  const e = c.escolhas, nivel = c.nivel, tem = (x) => temTalentoDeGeomante(system, x), menu = (chave, rotulo, pares, atual, dica = "") => ({ chave, rotulo, dica, falta: !atual, opcoes: pares.map(([v, t]) => ({ v, t, sel: v === atual })) });
  const uso = (chave) => { const l = Object.values(system.rep_talento ?? {}).find((t) => (t.xtal_concedido || `talento:${slug(t.nome)}`) === chave), n = inteiro(l?.usos_atual); return { resta: String(n), falta: n <= 0 }; };
  const botoes = [], notas = [], por = (acao, nome, dica, mais = {}) => botoes.push({ acao: `servo:${acao}`, nome, dica, ...mais });
  if (nivel >= 5) por("surto", "Surto da Natureza", `Ação ${tem("furia-das-estacoes") ? "de movimento" : "padrão"} sua: +9m e um ataque a mais nesta rodada`, { ativo: Boolean(e.sur) });
  const puras = nivel >= 15 ? elementosPossiveis(system).map((k) => ({ acao: `servo:pura:${k}`, nome: ELEMENTOS[k], ativo: c.pura?.el === k, resta: c.pura?.el === k ? String(c.pura.rodadas) : "", dica: "Forma Pura: ação padrão, 5 PM. O Servo vira um elemental por 1 minuto e mantém a forma das 1001 Formas" })) : [];
  if (tem("dominio-dos-elementos")) por("dominio", "Domínio dos Elementos", "Ação padrão, 5 PM: um ambiente à sua escolha em 18m do Servo, por 1 minuto. Trocar no menu gasta uma ação de movimento", { ativo: Boolean(e.dr), resta: e.dr ? String(e.dr) : "" });
  if (tem("per-aspera-ad-astra")) por("reverso", e.rev ? "Descritor reverso" : "Descritor normal", "Per Aspera Ad Astra: troca entre o descritor normal e o reverso do ambiente", { ativo: Boolean(e.rev) });
  if (tem("cuidado-da-natureza")) por("cuidado", "Cuidado da Natureza", "Reação: desfaz o Servo e ignora o dano que derrubaria você", uso(CUIDADO));
  if (nivel >= 20) { const magia = String(system.rep_magias9?.[e.esf]?.xmagias_nome ?? ""); por("esfera", magia || "Escolher a 10ª Esfera", magia ? "10ª Esfera: uma vez por dia, sem preparar" : "Cria a linha da sua magia de 10º ciclo na aba Magias", magia ? uso(ESFERA) : {}); }
  const monstro = monstruosaAtiva(system);
  if (monstro) por("sopro", "Sopro", "Forma Monstruosa: cone de 9m, uma vez por dia", { falta: Boolean(e.sop) });
  const ambiente = ambienteDe(system), n = c.pura ? c.pura.notas : [];
  if (e.dr) notas.push(`<b>Domínio dos Elementos:</b> ${e.dr} ${e.dr === 1 ? "rodada" : "rodadas"}. Depois, volta a ${AMBIENTES[e.ant]?.nome ?? "ficar sem ambiente"}.`);
  if (c.pura) notas.push(`<b>Forma Pura, ${c.pura.nome}:</b> ${n.join(". ")}.`);
  if (curaDivina(system)) notas.push(`<b>Generosidade Divina:</b> com o Servo a até 3m, você tem Cura Acelerada ${curaDivina(system)}.`);
  if (tem("sobrevivencia-do-mais-adaptado") && c.descritor) notas.push(`<b>Sobrevivência do Mais Adaptado:</b> aliados a até 6m de vocês têm resistência a ${c.descritor} 15.`);
  if (tem("bencao-das-formas")) notas.push(`<b>Benção das Formas:</b> aliados a até 3m do Servo causam mais 1d6 de ${c.descritor || "dano do ambiente"}${FORMAS[e.forma] ? ` e recebem ${FORMAS[e.forma]}: ${{ atirador: "a Arma Elemental", durao: `RD ${5 + 3 * c.camadas} e +${2 + 2 * c.camadas} nas resistências`, lutador: "+2 no ataque e no dano" }[e.forma]}` : ""}.`);
  if (tem("redistribuicao-de-magia")) notas.push("<b>Redistribuição de Magia:</b> aliados a até 3m do Servo lançam magias de toque a até 12m, sem pagar mais.");
  const noServo = magiasNoServo(system).map((a) => a.nome);
  if (noServo.length) notas.push(`<b>Magias no Servo:</b> ${noServo.map((x) => String(x).replace(/[<>&]/g, "")).join(", ")}.${c.camadas ? ` Duro como Pedra: ${c.camadas} de 3.` : ""}`);
  return { fora: c.fora, menus: [menu("amb", "Ambiente", Object.entries(AMBIENTES).map(([k, a]) => [k, a.nome]), e.amb ?? ""), menu("forma", "1001 Formas", Object.entries(FORMAS), e.forma ?? ""),
    ...(nivel >= 5 ? [{ ...menu("tam", "Molde de Argila", [["+", "Grande"], ["-", "Pequeno"]], e.tam ?? ""), falta: false, vazio: "Médio" }] : [])], botoes, puras, notas, primeiro: { luz: "1º ataque: cura", trevas: "1º ataque: +5d8+15" }[c.pura?.el] ?? "",
  aparencia: ambiente ? `${c.descritor[0].toUpperCase()}${c.descritor.slice(1)} · ${ambiente.aparencia}` : "escolha o ambiente", re: c.re.map((x) => `${x.tipo} ${x.valor}`).join(", "),
  tiro: c.tiro ? { ataque: sinal(c.tiro.ataque.total), dano: `${c.dado}${c.tiro.dano.total ? sinal(c.tiro.dano.total) : ""}`, alcance: c.tiro.alcance, dicaAtaque: c.tiro.ataque.dica, dicaDano: c.tiro.dano.dica } : null };
}
export { elementosPossiveis, ELEMENTOS, ESFERAS_DO_GEOMANTE };
