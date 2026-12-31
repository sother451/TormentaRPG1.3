/**
 * Bardo: músicas, estilos e talentos (respostas do usuário em 30/12/2026; tabela em revisao-classes/bardo.md).
 *
 * - CD das músicas: 10 + metade do nível + CAR, a não ser que o texto diga outra. Usos e CD pelo nível do personagem; os valores, pelo nível de Bardo.
 * - Bônus de música é uma fonte própria: soma com os da classe; duas músicas no mesmo valor não somam entre si.
 * - Nascido nas Ruas é o Escudo Arcano: com a magia ativa, vale o maior dos dois.
 * - Cada música gasta 1. Palavras da Criação junta duas em uma (gasta 1); no Abre Alas são duas músicas (gasta 2).
 * - Música Persistente: as que valem para o "próximo" ataque ou dano continuam valendo uma vez só.
 * - Músicas de descanso longo gastam do dia que acabou: usadas antes do Descanso longo, passam por ele e saem no seguinte.
 * - Deus Grego: o estilo escolhido troca o benefício antigo pelo novo.
 * "Em mim" vale só nesta ficha; o que os aliados recebem sai escrito no chat. A música em você entra em magias_ativas, com `musica` e `efeitos`.
 * O estado fica em xtal_estado da linha Música de Bardo (JSON): mim = músicas com "Em mim" marcado; voz = Ao Alcance da Voz espera o próximo ataque.
 * Puro (testável em Node).
 */
import { inteiro } from "./motor.mjs";
import { slug } from "./texto.mjs";

export const MUSICA = "bardo:musica-bardo", LISTA = "bardo:musicas-de-bardo:", FONTE = "Música";
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const linhas = (system) => Object.entries(system.rep_talento ?? {});
const lerJson = (texto, padrao) => { try { return JSON.parse(texto || "") ?? padrao; } catch { return padrao; } };
const ativasDe = (system) => { const l = lerJson(system.magias_ativas, []); return Array.isArray(l) ? l : []; };
const semParenteses = (nome) => slug(String(nome ?? "").replace(/\([^)]*\)/g, " "));

export const nivelDeBardo = (system) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "bardo").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
export const linhaDaMusica = (system) => linhas(system).find(([, t]) => t.xtal_concedido === MUSICA) ?? null;
const linhaDoTalento = (system, chave) => linhas(system).find(([, t]) => !t.xtal_opcao && !t.xtal_concedido && !String(t.xtal_semprereq ?? "").trim() && semParenteses(t.nome) === chave)?.[1] ?? null;
export const temTalentoDeBardo = (system, chave) => Boolean(linhaDoTalento(system, chave));
const tem = temTalentoDeBardo;
export const estadoDoBardo = (system) => lerJson(linhaDaMusica(system)?.[1].xtal_estado, {});

/* ---------- Estilos ---------- */

export const ESTILOS = { diva: "Diva", metal: "Metal", classico: "Clássico", "velha-guarda": "Velha Guarda", freestyle: "Freestyle" };
const escolhidos = (linha) => String(linha?.xtal_escolhas ?? "").split("|").map((x) => slug(x)).filter(Boolean);
/** O estilo que Deus Grego mudou; "" = não tem ou ainda não escolheu. */
export const estiloGrego = (system) => { const l = linhaDoTalento(system, "deus-grego"), e = l ? escolhidos(l)[0] : ""; return ESTILOS[e] ? e : ""; };
export function estilosDoBardo(system) {
  if (tem(system, "mestre-da-arte")) return new Set(Object.keys(ESTILOS));
  return new Set(escolhidos(linhas(system).find(([, t]) => t.xtal_concedido === "bardo:estilo-musical")?.[1]).filter((e) => ESTILOS[e]));
}

/* ---------- Músicas ---------- */

const quatro = (n) => 1 + marcos(n, [4, 8, 12, 16, 20]), oito = (n, base, mais) => base + mais * marcos(n, [8, 16]), seis = (n) => 1 + marcos(n, [6, 12, 18]);
const FISICOS = [["FOR", "Força"], ["DES", "Destreza"], ["CON", "Constituição"]], MENTAIS = [["INT", "Inteligência"], ["SAB", "Sabedoria"], ["CAR", "Carisma"]];
const UM_MINUTO = { rodadas: 10, duracao: "1 minuto" }, DIA = { rodadas: null, duracao: "até o fim do dia" };
const mods = (alvos, valor) => alvos.map((alvo) => ({ alvo, valor }));

/**
 * estilo, acao; valor(n, x) = o que o cartão mostra; dados(n) = quantos dados (d6, ou o do estilo Metal); cura/dano = o que os dados fazem;
 * teste = resistência; mim(n, x) = o que entra na ficha de quem recebe; atributo = pergunta qual; so = "aliado": em você só com o estilo Velha Guarda.
 * x = { grego } (o estilo de Deus Grego).
 */
export const MUSICAS = {
  "melodia-revigorante": { nome: "Melodia Revigorante", estilo: "diva", acao: "Padrão", dados: (n) => 2 * quatro(n), cura: true, mim: () => ({ cura: true }) },
  "cantico-de-resiliencia": { nome: "Cântico de Resiliência", estilo: "diva", acao: "Padrão", ...UM_MINUTO, valor: (n, x) => `Cura Acelerada ${curaDoCantico(n, x)}`, mim: (n, x) => ({ efeitos: [{ alvo: "cura", valor: curaDoCantico(n, x) }] }) },
  "inspirar-grandeza": { nome: "Inspirar Grandeza", estilo: "diva", acao: "Movimento", valor: (n) => `${oito(n, 10, 10)} PV temporários`, mim: (n) => ({ pv: oito(n, 10, 10) }) },
  "reaja": { nome: "Reaja!", estilo: "diva", acao: "Reação", valor: (n) => `próximo dano −${oito(n, 5, 10)}`, mim: (n) => ({ nota: `próximo dano −${oito(n, 5, 10)}; encerre depois de usar` }) },
  "hinos-noturnos": { nome: "Hinos Noturnos", estilo: "diva", acao: "Descanso longo", valor: (n) => `${oito(n, 2, 4)} PM no dia seguinte` },
  "ruido-da-mandragora": { nome: "Ruído da Mandrágora", estilo: "metal", acao: "Padrão", dados: (n) => 2 * quatro(n), dano: "sônico", teste: "Fortitude", passou: "metade do dano", semInt: true },
  "rachar-o-aco": { nome: "Rachar o Aço", estilo: "metal", acao: "Padrão", dados: (n) => 3 * quatro(n), dano: "sônico", nota: "Só em metal e construtos", semInt: true, semOuvir: true },
  "inspiracao-do-coracao-draconico": { nome: "Inspiração do Coração Dracônico", estilo: "metal", acao: "Movimento", valor: (n, x) => `+${oito(n, 1, 1)}${x.dado} de fogo, ácido, frio ou eletricidade nos ataques do aliado` },
  "metal-e-pesado": { nome: "Metal! E Pesado!", estilo: "metal", acao: "Reação", dados: (n) => oito(n, 1, 1), semCar: true, dano: "sônico", nota: "Em quem acertou um golpe corpo a corpo em você ou num aliado" },
  "roda-punk": { nome: "Roda Punk", estilo: "metal", acao: "Descanso longo", ...DIA, atributo: FISICOS, valor: (n) => `+${oito(n, 2, 2)} em FOR, DES ou CON`, mim: (n, x) => ({ efeitos: mods([x.atributo], oito(n, 2, 2)) }) },
  "cancao-apavorante": { nome: "Canção Apavorante", estilo: "classico", acao: "Padrão", teste: "Vontade", falhou: (n) => (n >= 8 ? "Apavorada" : "Abalada"), passou: "imune a esta música por um dia" },
  "staggering-tempo": { nome: "Staggering Tempo", estilo: "classico", acao: "Padrão", teste: "Vontade", falhou: (n) => (n >= 12 ? "Lenta e Enjoada" : "Lenta"), passou: "imune a esta música por um dia" },
  "9-sinfonia": { nome: "9ª Sinfonia", estilo: "classico", acao: "Movimento", valor: (n) => `−${seis(n)} no próximo ataque da criatura` },
  "contra-som": { nome: "Contra Som", estilo: "classico", acao: "Reação", valor: () => "anula um efeito de som" },
  "audiencia-cativa": { nome: "Audiência Cativa", estilo: "classico", acao: "1 minuto", duracao: "enquanto você tocar, até 10 minutos", teste: "Vontade", falhou: () => "Fascinada", passou: "imune a esta música por um dia" },
  "liberdade-pra-viver": { nome: "Liberdade pra Viver", estilo: "velha-guarda", acao: "Padrão", valor: (n) => ["Remover Paralisia", "Remover Maldição", "Remover Encantamento"].slice(0, oito(n, 1, 1)).join(", ") },
  "inspirar-coragem": { nome: "Inspirar Coragem", estilo: "velha-guarda", acao: "Padrão", valor: (n) => `+${oito(n, 2, 2)} na CA e nas resistências`, mim: (n) => ({ efeitos: mods(["CA", "Resistencias"], oito(n, 2, 2)) }) },
  "inspirar-competencia": { nome: "Inspirar Competência", estilo: "velha-guarda", acao: "Movimento", valor: (n) => `+${2 * seis(n)} em perícias, em você e nos aliados`, mim: (n) => ({ efeitos: mods(["Pericias"], 2 * seis(n)) }) },
  "para-a-lua": { nome: "Para a Lua", estilo: "velha-guarda", acao: "Reação", so: "aliado", valor: (n) => `+${quatro(n)} no próximo ataque e no dano de um aliado`, mim: (n) => ({ efeitos: mods(["Ataques", "Toques", "Dano CaC", "Dano Dis"], quatro(n)), nota: "só no próximo ataque; encerre depois de usar" }) },
  "preparar-o-clima": { nome: "Preparar o Clima", estilo: "velha-guarda", acao: "Descanso longo", ...DIA, atributo: MENTAIS, valor: (n) => `+${oito(n, 2, 2)} em INT, SAB ou CAR`, mim: (n, x) => ({ efeitos: mods([x.atributo], oito(n, 2, 2)) }) },
  "truques-do-oficio": { nome: "Truques do Ofício", estilo: "freestyle", acao: "Padrão", truque: true, valor: (n) => `um truque à escolha${n >= 16 ? ", com 6 dados a mais" : ""}` },
  "espiritos-da-musica": { nome: "Espíritos da Música", estilo: "freestyle", acao: "Padrão", ...UM_MINUTO, valor: (n) => `Invocar Monstro ${ESPIRITOS[quatro(n) - 1].grau}`, sempre: true, mim: (n) => ({ nota: fichaDoEspirito(n) }) },
  "no-ritmo-da-danca": { nome: "No Ritmo da Dança", estilo: "freestyle", acao: "Movimento", valor: (n) => (n >= 8 ? "Idiomas" : "Compreender Idiomas") },
  "nascido-nas-ruas": { nome: "Nascido nas Ruas", estilo: "freestyle", acao: "Reação", sempre: true, valor: (n) => `Escudo Arcano: +${oito(n, 4, 1)} na CA`, mim: (n) => ({ efeitos: [...mods(["CA"], oito(n, 4, 1)), { alvo: "imune", quais: "mísseis mágicos" }] }) },
  "canticos-da-colheita": { nome: "Cânticos da Colheita", estilo: "freestyle", acao: "Descanso longo", valor: (n) => (n >= 16 ? "4 frutos de 20 PV, ou Banquete de Heróis" : `4 frutos de ${n >= 8 ? 20 : 4} PV`) }
};
function curaDoCantico(n, x) { return oito(n, 3, 6) * (x?.grego === "diva" ? 2 : 1); }

/** Invocar Monstro I a VI (site), com o tipo espírito. */
const ESPIRITOS = [["I", "Pequeno", 9, 15, 16, 3, "1d4+1", "+0/+3/+0"], ["II", "Pequeno", 9, 20, 17, 5, "1d4+3", "+1/+4/+1"], ["III", "Médio", 12, 35, 17, 7, "1d6+5", "+1/+3/+1"],
  ["IV", "Médio", 12, 45, 18, 9, "1d6+7", "+2/+4/+2"], ["V", "Grande", 12, 65, 19, 12, "1d8+10", "+3/+4/+3"], ["VI", "Grande", 12, 80, 21, 15, "1d8+13", "+5/+6/+5"]]
  .map(([grau, tamanho, desl, pv, ca, ataque, dano, res]) => ({ grau, tamanho, desl, pv, ca, ataque, dano, res }));
export const espiritoDoBardo = (n) => ESPIRITOS[quatro(n) - 1];
function fichaDoEspirito(n) { const e = espiritoDoBardo(n); return `${e.tamanho}, desl. ${e.desl}m, PV ${e.pv}, CA ${e.ca}, pancada +${e.ataque} (${e.dano}), Fort/Ref/Von ${e.res}`; }

/** "bardo:musicas-de-bardo:reaja-estilo-diva" → "reaja"; "" = não é música. */
export function chaveDaMusica(opcao) {
  const texto = String(opcao ?? "");
  if (!texto.startsWith(LISTA)) return "";
  const nome = texto.slice(LISTA.length);
  return Object.keys(MUSICAS).find((k) => nome === k || nome.startsWith(`${k}-estilo-`) || nome === `${k}-freestyle`) ?? "";
}
/** Dadas pelos talentos de 16º nível, fora da conta das conhecidas. */
const DADAS = { "minueto-do-viajante": "9-sinfonia", trovador: "inspiracao-do-coracao-draconico" };
const dadaPor = (system, chave) => { const t = Object.keys(DADAS).find((k) => DADAS[k] === chave && tem(system, k)); return t === "trovador" ? "Trovador" : t ? "Minueto do Viajante" : ""; };
/** As músicas da ficha, na ordem das escolhas, e as dos talentos: [{ chave, id }]. */
export function musicasConhecidas(system) {
  const vistas = new Map();
  for (const [id, t] of linhas(system).sort(([, a], [, b]) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0))) { const chave = chaveDaMusica(t.xtal_opcao); if (chave && !vistas.has(chave)) vistas.set(chave, id); }
  for (const chave of Object.values(DADAS)) if (!vistas.has(chave) && dadaPor(system, chave)) vistas.set(chave, "");
  return [...vistas].map(([chave, id]) => ({ chave, id }));
}

/* ---------- Contas ---------- */

/** Tudo o que o cartão e o chat mostram de uma música. mods: { meio, car }. */
export function contaDaMusica(system, chave, { meio = 0, car = 0 } = {}) {
  const m = MUSICAS[chave];
  if (!m) return null;
  const n = nivelDeBardo(system), grego = estiloGrego(system), meu = estilosDoBardo(system).has(m.estilo), novo = grego === m.estilo, deus = tem(system, "deus-grego"), notas = [];
  const dado = m.estilo === "metal" ? (novo ? "d12" : meu ? "d8" : "d6") : "d6", x = { grego, dado };
  const alcance = (meu && m.estilo === "velha-guarda" ? 18 : 9) * (deus ? 2 : 1), dobro = Boolean(m.cura && novo);
  const dados = m.dados ? `${m.dados(n)}${dado}${m.semCar || !car ? "" : car > 0 ? `+${car}` : `−${-car}`}` : "";
  const formula = !dados ? "" : dobro ? `2 * (${dados.replace("−", "-")})` : dados.replace("−", "-");
  // Truques do Ofício: 10 + CAR; metade do nível de Bardo a partir do 8º
  const cd = m.truque ? 10 + car + (n >= 8 ? Math.floor(n / 2) : 0) : m.teste ? 10 + meio + car + (m.estilo === "classico" ? (novo ? car : meu ? 2 : 0) : 0) : 0;
  const talento = dadaPor(system, chave), minima = nivelDeBardo(system) >= 12 ? 3 : 1, dura = "duracao" in m ? { rodadas: m.rodadas ?? null, duracao: m.duracao } : { rodadas: minima, duracao: `${minima} rodada${minima > 1 ? "s" : ""}` };
  let acao = m.acao;
  if (novo && m.estilo === "freestyle" && acao === "Padrão") acao = "Movimento";
  if (talento) { acao = "Movimento ou reação"; notas.push(`${talento}: pega ${chave === "9-sinfonia" ? "dois inimigos" : "dois aliados"}`); }
  if (m.nota) notas.push(m.nota);
  if (m.semOuvir) notas.push("Vale até para quem não pensa ou não ouve"); else if (m.semInt) notas.push("Vale até para quem não pensa");
  if (chave === "espiritos-da-musica") notas.push(fichaDoEspirito(n));
  // Quantos recebem
  const longo = m.acao === "Descanso longo";
  if (m.estilo === "diva" && (novo || meu)) notas.push(`Até ${novo ? 10 : 5} criaturas`);
  if (m.estilo === "metal" && novo) notas.push("Até 5 criaturas");
  if (m.estilo === "velha-guarda" && novo) notas.push("Todos os aliados no alcance"); else if (m.estilo === "velha-guarda" && meu) notas.push("Você e mais um alvo");
  if (longo) notas.push("Use antes de clicar em Descanso longo: vale para o dia seguinte");
  if (longo && tem(system, "atencao-por-favor")) notas.push(`Atenção por Favor: até ${n} criaturas`);
  if (acao === "Padrão" && tem(system, "danca-de-guerra")) notas.push("Dança de Guerra: um ataque corpo a corpo na mesma ação");
  const valor = m.dados ? `${dados}${dobro ? " ×2" : ""} ${m.cura ? "de cura" : `de dano ${m.dano}`}` : m.valor?.(n, x) ?? "", metros = m.estilo === "freestyle" ? (novo ? 18 : meu ? 9 : 0) : 0;
  const podeEmMim = Boolean(m.mim) && !m.sempre && (m.so !== "aliado" || (m.estilo === "velha-guarda" && meu));
  return { chave, nome: m.nome, estilo: ESTILOS[m.estilo], acao, alcance, ...dura, cd, teste: m.teste ?? "", falhou: m.falhou?.(n) ?? "", passou: m.passou ?? "", valor, formula, cura: Boolean(m.cura), dano: m.dano ?? "", notas, metros, podeEmMim, sempre: Boolean(m.sempre),
    atributo: m.atributo ?? null, truque: Boolean(m.truque), vespera: longo, instantanea: Boolean(m.dados), mim: (atributo = "") => m.mim?.(n, { ...x, atributo }) ?? null };
}

/** O que entra em magias_ativas quando a música vale para você; null = nada que dure. */
export function novaMusicaAtiva(conta, atributo = "") {
  const e = conta.mim(atributo);
  if (!e || e.cura) return null;
  return { linha: `musica:${conta.chave}`, musica: conta.chave, ...(conta.vespera ? { vespera: true } : {}), base: conta.nome, nome: conta.nome, ciclo: 0, duracao: conta.duracao.replace(/^./, (l) => l.toUpperCase()), rodadas: conta.rodadas, conc: false, vaga: "", pessoal: true, mim: true,
    efeitos: e.efeitos ?? [], ...(e.pv ? { pv: e.pv } : {}), ...(e.nota ? { nota: e.nota } : {}) };
}
/** Freestyle: o deslocamento até o começo da próxima rodada. É da classe. */
export const passosDoFreestyle = (metros) => ({ linha: "musica:freestyle", musica: "freestyle", base: "Freestyle", nome: "Freestyle", ciclo: 0, duracao: "1 rodada", rodadas: 1, conc: false, vaga: "", pessoal: true, mim: true, efeitos: [{ alvo: "Deslocamento", valor: metros }], fonte: "Classe" });
export const musicasAtivas = (system) => ativasDe(system).filter((a) => a.musica);

/** Acerta a fonte e, em Nascido nas Ruas, desconta o que a magia Escudo Arcano já dá. e = efeitos lidos (bonus-de-magias.mjs). */
export function efeitoDaMusica(a, e, caDoEscudo = 0) {
  const lista = e.mods.map((x) => ({ ...x, fonte: a.fonte ?? FONTE, ...(a.musica === "nascido-nas-ruas" && x.alvo === "CA" ? { valor: Math.max(0, x.valor - caDoEscudo) } : {}) }));
  return { ...e, mods: lista, ...(a.nota ? { nota: a.nota } : {}) };
}

/* ---------- Talentos e armas ---------- */

/** Vontade soma SAB e CAR: a habilidade que o campo da ficha ainda não usa. */
export const outraDaVontade = (system) => (system.vontade_mod === "@{car_mod}" ? "@{sab_mod}" : "@{car_mod}");
export const bonusDaCelebridade = (system) => (tem(system, "mestre-da-arte") ? 8 : 4);

/** Total de Atuação para Musa Inspiradora: a melhor especialidade treinada. ficha: FichaRoll20. */
export function totalDeAtuacao(system, ficha) {
  const base = ficha.numero("atuacao"), treinadas = Object.values(system.rep_atuacao ?? {}).filter((l) => l.xatuacao_treinada !== false).map((l) => inteiro(l.xatuacao_valor));
  return base + Math.max(0, ...treinadas);
}
/** O que o Bardo muda num ataque. arco: a arma dispara flechas. */
export function efeitosDoBardo(system, arma, { distancia = false, arco = false, semGolpe = false } = {}) {
  const s = { somas: [], margem: 0, mult: 0, fontes: [], voz: false, atuacao: false };
  if (!nivelDeBardo(system)) return s;
  if (arco && tem(system, "corda-sublime")) s.somas.push(["Item", 1, 1, "Corda Sublime"]);
  if (!distancia && !semGolpe && estadoDoBardo(system).voz && tem(system, "ao-alcance-da-voz")) {
    s.voz = true; s.margem = 1; s.mult = 1;
    s.somas.push(["Talento de Classe", 2, 2, "Ao Alcance da Voz"]);
    s.fontes.push("Ao Alcance da Voz: margem e multiplicador +1");
  }
  s.atuacao = Boolean(arma.xarma_atuacao) && tem(system, "musa-inspiradora");
  if (s.atuacao) s.fontes.push("Musa Inspiradora: Atuação no lugar do ataque");
  return s;
}

/* ---------- Quadro da aba Habilidades ---------- */

/** Contexto do template habilidades.hbs; null = não é Bardo. */
export function quadroDoBardo(system, { meio = 0, car = 0, detalhes = {}, catalogo = null } = {}) {
  const linha = linhaDaMusica(system);
  if (!linha || !nivelDeBardo(system)) return null;
  const e = estadoDoBardo(system), n = nivelDeBardo(system), usos = inteiro(linha[1].usos_atual), ativas = musicasAtivas(system), textos = catalogo?.opcoes?.bardo?.["musicas-de-bardo"] ?? [];
  const cartoes = musicasConhecidas(system).map(({ chave }) => {
    const c = contaDaMusica(system, chave, { meio, car }), ativa = ativas.find((a) => a.musica === chave);
    const detalhe = [c.acao, `${c.alcance}m`, c.instantanea ? "" : c.duracao].filter(Boolean).join(" · ");
    return { chave, nome: c.nome, estilo: c.estilo, detalhe, valor: c.valor.replace(/^./, (l) => l.toUpperCase()), cd: c.cd, teste: c.teste, falhou: c.falhou, passou: c.passou, notas: c.notas.join(". "), falta: usos <= 0, truque: c.truque,
      emMim: c.podeEmMim, marcado: (e.mim ?? []).includes(chave), ativa: ativa ? { id: ativa.id, falta: ativa.vespera ? "continua depois do descanso longo" : ativa.rodadas === null ? ativa.duracao : `${ativa.rodadas} rodada${ativa.rodadas === 1 ? "" : "s"}`, espirito: chave === "espiritos-da-musica" } : null,
      texto: textos.find((o) => chaveDaMusica(`${LISTA}${slug(o.nome)}`) === chave)?.texto ?? "", aberto: Boolean(detalhes[`mus-${chave}`]), id: `mus-${chave}` };
  });
  const botoes = [], notas = [];
  const por = (vale, acao, nome, dica, ativo = null) => { if (vale) botoes.push({ acao: `mus:${acao}`, nome, dica, liga: ativo !== null, ativo: Boolean(ativo) }); };
  por(n >= 20 && cartoes.length > 1, "combinar", "Palavras da Criação", "Junta duas músicas diferentes em uma: gasta 1 uso e a maior das duas ações");
  por(tem(system, "ao-alcance-da-voz"), "voz", "Ao Alcance da Voz", "Próximo ataque corpo a corpo: +2 no ataque e no dano, +1 na margem e no multiplicador. Liga ao usar uma música e sai ao atacar", Boolean(e.voz));
  por(tem(system, "bring-me-to-life"), "vida", "Bring me to Life", "Uma música sua derrubou uma criatura: PV temporários iguais ao nível dela");
  if (n >= 10) notas.push("<b>Abre Alas:</b> no início do combate, como reação, use duas músicas de ação padrão ou menos. Cada uma gasta 1.");
  if (tem(system, "encantar-flecha")) notas.push("<b>Encantar Flecha:</b> ação completa; a música vai no alcance da flecha, que causa o dano normal.");
  notas.push(tem(system, "musica-sem-fronteiras") ? "<b>Música sem Fronteiras:</b> afeta até quem tem INT menor que 3." : "Só afeta quem tem INT 3 ou mais.");
  notas.push(tem(system, "aumenta-o-volume") ? "<b>Aumenta o Volume:</b> afeta até quem não ouve." : "Quem recebe precisa ouvir.");
  if (tem(system, "musa-inspiradora")) notas.push("<b>Musa Inspiradora:</b> sua ajuda dá pelo menos +10. Você sempre passa em resistências contra transmutação.");
  const estilos = [...estilosDoBardo(system)].map((k) => ESTILOS[k]), vagas = tem(system, "mestre-da-arte") ? 5 : marcos(n, [2, 9, 16]), grego = tem(system, "deus-grego");
  return { id: linha[0], cartoes, botoes, notas, estilos: estilos.join(", "), faltaEstilo: Math.max(0, vagas - estilos.length), grego: grego ? ESTILOS[estiloGrego(system)] || "escolha o estilo em Todas" : "", passos: ativas.find((a) => a.musica === "freestyle") ? `+${inteiro(ativas.find((a) => a.musica === "freestyle").efeitos[0].valor)}m até o seu próximo turno` : "" };
}
