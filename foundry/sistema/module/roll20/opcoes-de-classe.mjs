/**
 * Listas de opções das classes (data/opcoes-de-classe.json): golpes, posturas, escolas, gritos, técnicas, músicas e
 * orgulhos. Cada escolha é uma vaga na aba Progressão e vira uma linha em Habilidades, marcada com
 * xtal_opcao = "<classe>:<lista>:<opção>".
 *
 * Reservas: a linha da habilidade guarda a energia (golpes, técnicas), as rodadas de fúria (gritos) ou os usos por
 * dia (músicas, orgulho) nos campos de usos; xtal_reserva é a parte do máximo que a regra dá. Usar uma opção desconta
 * o custo dela (xtal_custo) da reserva da mesma classe.
 * Puro (testável em Node).
 */
import { RESERVAS_DO_USURPADOR } from "./essencias.mjs";
import { RESERVAS_DO_GEOMANTE } from "./geomante.mjs";
import { RESERVAS_DO_NUMEROMANTE } from "./numeromante.mjs";
import { RESERVAS_DO_LADINO } from "./ladino.mjs";
import { bonusDaIntegridade, bonusDoDuelo, RESERVAS_DO_CAVALEIRO } from "./cavaleiro.mjs";
import { RESERVAS_DO_CLERIGO } from "./clerigo.mjs";
import { RESERVAS_DO_CRUZADO } from "./cruzado.mjs";
import { RESERVAS_DO_ARTIFICE } from "./artifice.mjs";
import { RESERVAS_DO_PALADINO } from "./paladino.mjs";
import { RESERVAS_DO_DRUIDA } from "./druida.mjs";
import { RESERVAS_DO_CRONOMANTE } from "./cronomante.mjs";
import { RESERVAS_DO_NECROMANTE } from "./necromante.mjs";
import { RESERVAS_DO_NINJA } from "./ninja.mjs";
import { RESERVAS_DO_RANGER } from "./ranger.mjs";
import { FURIA, furiaDe, gritoDa, usosDaFuria } from "./barbaro.mjs";
import { BASE_HEROICA, ehInvestida, ESPIRITO_TENAZ, mantido, preparavel } from "./guerreiro.mjs";
import { ANCESTRAIS, ANDORINHA, DECISAO, KIAI, SOMBRA, TEMPO_PARADO, tecnicaDa, usosDeRefletir } from "./samurai.mjs";
import { CHI, custoDoEnsinamento, ensinamentoDa, INTEGRIDADE, MEDITACAO, TALENTOS_DO_DIA } from "./monge.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const impares = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
const cada = (niveis, n) => niveis.map((nivel) => [nivel, n]);
const NOVE_E_DEZESSEIS = "vida-arte";

/**
 * concedido: habilidade da tabela da classe que dá as escolhas; niveis: [nível na classe, quantas].
 * final: nível que dá uma opção só dele (Vidência dos Ancestrais: uma técnica de 20º nível); as outras vagas não a oferecem.
 * reserva: habilidade de onde sai o custo; custo fixo quando o texto da opção não traz um.
 */
export const LISTAS = [
  { id: "golpes", classe: "guerreiro", lista: "golpes-marciais", titulo: "Golpes Marciais", um: "golpe", varios: "golpes",
    niveis: cada([1, 5, 9, 13, 17], 2), reserva: "guerreiro:conhecimento-golpe" },
  { id: "posturas", classe: "guerreiro", lista: "posturas", titulo: "Posturas", um: "postura", varios: "posturas", niveis: cada([2, 6, 10, 14, 18], 2), postura: true },
  // "Tantas escolas quanto quiser, desde que cumpra os pré-requisitos": uma vaga opcional sempre aberta
  { id: "escolas", classe: "guerreiro", lista: "escolas-de-combate", titulo: "Escolas de Combate", um: "escola", varios: "escolas", livre: 12, niveis: [] },
  { id: "gritos", classe: "barbaro", lista: "gritos-de-poder", titulo: "Gritos de Poder", um: "grito", varios: "gritos",
    niveis: cada([3, 6, 9, 12, 15, 18], 2), reserva: FURIA },
  { id: "tecnicas", classe: "samurai", lista: "tecnicas-do-bushido", titulo: "Técnicas do Bushido", um: "técnica", varios: "técnicas",
    niveis: [...cada([1, 5, 9, 13, 17], 2), [20, 1]], final: 20, reserva: "samurai:mente-sobre-corpo", custo: 1 },
  // O Monge conhece todos: as linhas entram pelo nível (sincronizacaoDeHabilidades), sem vaga na Progressão
  { id: "ensinamentos", classe: "monge", lista: "ensinamentos-do-monasterio", titulo: "Ensinamentos do Monastério", um: "ensinamento", varios: "ensinamentos", niveis: [], reserva: CHI },
  { id: "musicas", classe: "bardo", lista: "musicas-de-bardo", titulo: "Músicas de Bardo", um: "música", varios: "músicas",
    niveis: [[1, 2], ...cada(impares.slice(1), 1)], extras: [[9, 4, NOVE_E_DEZESSEIS], [16, 4, NOVE_E_DEZESSEIS]], reserva: "bardo:musica-bardo", custo: 1 },
  { id: "orgulhos", classe: "cavaleiro-nobre-vassalo", lista: "orgulho-do-cavaleiro", titulo: "Orgulho do Cavaleiro", um: "efeito", varios: "efeitos",
    niveis: cada(impares, 1), reserva: "cavaleiro-nobre-vassalo:orgulho-cavaleiro", custo: 1 }
];

const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;
const conta = (n) => ({ maximo: String(n), inicial: n });

/**
 * Bônus de magia, de item e temporários no atributo não dão mais usos por dia (usuário, 30/12/2026): as fórmulas usam @{sab_permanente} e afins.
 * Máximo da reserva de cada habilidade: maximo (fórmula da ficha) e inicial (valor de uma linha nova).
 * c = { nivelClasse, nivel, mods: {con, car}, tem(slug do talento) }.
 */
export const RESERVAS = {
  "guerreiro:conhecimento-golpe": { nome: "Energia", recupera: 3, regra: (c) => conta(3 * marcos(c.nivelClasse, [1, 5, 9, 13, 17])) },
  "samurai:mente-sobre-corpo": { nome: "Energia", recupera: 3,
    regra: (c) => conta(c.tem("uniao-do-corpo-e-espada") ? 2 * c.nivel : 3 * marcos(c.nivelClasse, [1, 5, 9, 13, 17])) },
  // Os gritos gastam as rodadas da fúria em andamento (barbaro.mjs), não os usos por dia
  [FURIA]: { nome: "Usos por dia", porDia: true, regra: (c) => conta(usosDaFuria(c)) },
  "bardo:musica-bardo": { nome: "Músicas por dia", regra: (c) => {
    const base = c.tem("deus-grego") ? 20 : 10;
    return { maximo: `${base}+@{nivel}+@{car_permanente}`, inicial: base + c.nivel + c.mods.car };
  } },
  "cavaleiro-nobre-vassalo:orgulho-cavaleiro": { nome: "Usos por dia",
    regra: (c) => ({ maximo: "max(1, @{meio_nivel}+@{car_permanente})", inicial: Math.max(1, Math.floor(c.nivel / 2) + c.mods.car) }) },
  "guerreiro:morrer-pela-lamina": { nome: "Usos por dia", porDia: true, regra: () => conta(1) },
  // Postura com rodadas por dia (chave = xtal_opcao)
  [ESPIRITO_TENAZ]: { nome: "Rodadas por dia", porDia: true, regra: (c) => conta(c.nivel) },
  // porDia: só a conta de usos por dia (a janela Lançar desconta; ajustes-de-magia.mjs)
  ...Object.fromEntries(["clerigo:simbolo-sagrado", "cronomante:item-poder", "necromante:item-poder", "numeromante:item-poder"]
    .map((k) => [k, { nome: "Usos por dia", porDia: true, regra: () => conta(1) }])),
  "numeromante:dado-numeromantico": { nome: "Usos por dia", porDia: true, regra: (c) => conta(c.nivelClasse >= 5 ? 2 : 1) },
  // Samurai (as duas técnicas de 20º nível: chave = xtal_opcao)
  [ANCESTRAIS]: { nome: "Usos por dia", porDia: true, regra: (c) => conta(usosDeRefletir(c.nivelClasse)) },
  [KIAI]: { nome: "Usos por dia", porDia: true, regra: (c) => ({ maximo: "max(0, 1+@{sab_permanente})", inicial: Math.max(0, 1 + (c.mods.sab ?? 0)) }) },
  ...Object.fromEntries([DECISAO, SOMBRA].map((k) => [k, { nome: "Usos por dia", porDia: true, regra: () => conta(3) }])),
  ...Object.fromEntries([ANDORINHA, TEMPO_PARADO, "talento:fluir-as-emocoes"].map((k) => [k, { nome: "Usos por dia", porDia: true, regra: () => conta(1) }])),
  // Monge: o Chi dura até o fim do dia; Meditação Guiada, um minuto (10 rodadas) por dia
  [CHI]: { nome: "Chi", regra: (c) => conta(c.nivelClasse * (c.tem("ascencao") ? 2 : 1)) },
  [INTEGRIDADE]: { nome: "Usos por dia", porDia: true, regra: () => conta(1) },
  [MEDITACAO]: { nome: "Rodadas por dia", porDia: true, regra: () => conta(10) },
  ...Object.fromEntries(TALENTOS_DO_DIA.map((k) => [`talento:${k}`, { nome: "Usos por dia", porDia: true, regra: () => conta(1) }])),
  "talento:ataque-atordoante": { nome: "Usos por dia", porDia: true, regra: (c) => ({ maximo: "max(0, 1+@{sab_permanente})", inicial: Math.max(0, 1 + (c.mods.sab ?? 0)) }) },
  ...RESERVAS_DO_LADINO,
  ...RESERVAS_DO_NINJA,
  ...RESERVAS_DO_RANGER,
  ...RESERVAS_DO_CAVALEIRO,
  ...RESERVAS_DO_CLERIGO,
  ...RESERVAS_DO_PALADINO,
  ...RESERVAS_DO_CRUZADO,
  ...RESERVAS_DO_ARTIFICE,
  ...RESERVAS_DO_DRUIDA,
  ...RESERVAS_DO_NECROMANTE,
  ...RESERVAS_DO_CRONOMANTE,
  ...RESERVAS_DO_GEOMANTE,
  ...RESERVAS_DO_USURPADOR,
  ...RESERVAS_DO_NUMEROMANTE,
  // Bárbaro
  ...Object.fromEntries(["imparavel", "banner-do-conquistador", "brado-de-batalha", "liderar-o-bando"].map((k) => [`talento:${k}`, { nome: "Usos por dia", porDia: true, regra: () => conta(1) }])),
  "talento:dominio-da-magia": { nome: "Usos por dia", porDia: true, regra: (c) => conta(c.nivel >= 12 ? 2 : 1) }
};

/** O jogador montou a fórmula de usos à mão: a ficha não mexe. */
const usosManuais = (l) => [l.usos_nivel, l.usos_habilidade].some((v) => v && String(v) !== "0") || inteiro(l.usos_temp) !== 0;

/** Campos novos (xtal_reserva, usos_atual) da linha de uma habilidade com reserva; {} = nada muda. */
export function camposDaReserva(concedido, linha, ctx) {
  // Até a 0.8.8 as rodadas de fúria ficavam nesta linha
  if (concedido === "barbaro:grito-poder" && linha.xtal_reserva) return { xtal_reserva: "", usos_atual: 0 };
  const def = RESERVAS[concedido];
  if (!def || usosManuais(linha)) return {};
  const { maximo, inicial } = def.regra(ctx);
  const antes = String(linha.xtal_reserva ?? "");
  if (antes === maximo) return {};
  const campos = { xtal_reserva: maximo };
  // Linha nova começa cheia; energia ganha ao subir de nível já vem disponível
  if (!antes) campos.usos_atual = inteiro(linha.usos_atual) || inicial;
  else if (/^\d+$/.test(antes) && /^\d+$/.test(maximo)) campos.usos_atual = Math.max(0, inteiro(linha.usos_atual) + Number(maximo) - Number(antes));
  return campos;
}

/* -------------------------------------------------------------------------------------------- */
/*  Opções e vagas                                                                                */
/* -------------------------------------------------------------------------------------------- */

const listaPorChave = (classe, lista) => LISTAS.find((l) => l.classe === classe && l.lista === lista) ?? null;

/** Opções de uma lista, no formato de talento do catálogo (id "opcao:<classe>:<lista>:<slug>"). */
export function opcoesDaLista(catalogo, { classe, lista, titulo, custo: fixo = 0 }) {
  return (catalogo?.opcoes?.[classe]?.[lista] ?? []).map((o) => ({
    id: `opcao:${classe}:${lista}:${slug(o.nome)}`, nome: o.nome, grupo: titulo, categoria: "opcao", prerequisito: o.prerequisito ?? "",
    descricao: o.texto, custo: o.custo || fixo, variavel: Boolean(o.variavel)
  }));
}

/** Opção pelo id ("opcao:...") ou pelo xtal_opcao da linha; null se não existe. */
export function opcaoPorId(catalogo, id) {
  const [classe, lista, nome] = String(id ?? "").replace(/^opcao:/, "").split(":");
  const def = listaPorChave(classe, lista);
  return def ? opcoesDaLista(catalogo, def).find((o) => o.id === `opcao:${classe}:${lista}:${nome}`) ?? null : null;
}

/** Estilo de uma música: "Metal! E Pesado! (Estilo Metal)" → "metal". */
const estilo = (nome) => slug((/\(Estilo ([^)]*)\)/i.exec(nome) ?? [])[1] ?? "");

/**
 * Vagas de uma classe: [{ def, vagas: [{ id, tipo: "opcao", rotulo, nivel, opcoes, opcional? }] }].
 * @param {Record<string, object>} linhas  rep_talento
 */
export function vagasDeOpcoes(catalogo, classe, nivel, linhas = {}) {
  const todas = Object.values(linhas);
  const porVaga = new Map(todas.filter((t) => t.xtal_opcao && t.xtal_vaga).map((t) => [t.xtal_vaga, t]));
  const tidas = new Set(todas.map((t) => t.xtal_opcao).filter(Boolean));
  return LISTAS.filter((d) => d.classe === classe).map((def) => {
    const livres = opcoesDaLista(catalogo, def).filter((o) => !tidas.has(o.id.slice(6)));
    const vagas = [];
    const criar = (n, k, extra = "") => {
      const id = `op-${classe}-${def.id}-${n}${extra ? `-${extra}` : ""}-${k}`;
      vagas.push({ id, tipo: "opcao", nivel: n, lista: def, opcoes: livres.filter((o) => cabeNaVaga(def, n, o)), rotulo: `${n}º nível: ${def.um}${n === def.final ? ` de ${n}º nível` : ""}` });
      return vagas.at(-1);
    };
    for (const [n, quantas] of def.niveis) if (nivel >= n) for (let k = 1; k <= quantas; k++) criar(n, k);
    for (const [n, quantas, extra] of def.extras ?? []) {
      if (nivel < n) continue;
      const grupo = Array.from({ length: quantas }, (_, i) => criar(n, i + 1, extra));
      for (const v of grupo) v.rotulo = `${n}º nível, Vida da Arte: ${def.um}`;
      // Vida da Arte, 9º nível: as quatro músicas são de estilos diferentes
      if (n === 9) {
        for (const v of grupo) {
          const usados = new Set(grupo.filter((x) => x !== v).map((x) => estilo(porVaga.get(x.id)?.nome ?? "")).filter(Boolean));
          v.opcoes = livres.filter((o) => !usados.has(estilo(o.nome)));
        }
      }
    }
    if (def.livre && nivel >= def.livre) {
      let aberta = false;
      for (let k = 1; k <= opcoesDaLista(catalogo, def).length; k++) {
        const ocupada = porVaga.has(`op-${classe}-${def.id}-${def.livre}-${k}`);
        if (!ocupada && aberta) continue;
        const v = criar(def.livre, k);
        v.opcional = true;
        v.rotulo = ocupada ? "Escola" : "Escola (opcional, quantas quiser)";
        if (!ocupada) aberta = true;
      }
    }
    return { def, vagas };
  }).filter((g) => g.vagas.length);
}

/** A opção cabe na vaga? Só separa as listas com opções do último nível (Samurai, 20º). */
export const cabeNaVaga = (def, nivelDaVaga, opcao) => !def.final || (nivelDaVaga === def.final) === new RegExp(`^${def.final}º`).test(opcao?.prerequisito ?? "");

/** Campos a mais da linha de uma opção escolhida. */
export const camposDaOpcao = (opcao) => ({ tipo: "Classe", xtal_opcao: opcao.id.slice(6), xtal_custo: opcao.custo });

/* -------------------------------------------------------------------------------------------- */
/*  Uso: custo e reserva                                                                          */
/* -------------------------------------------------------------------------------------------- */

const temTalento = (system, chave) => Object.values(system.rep_talento ?? {})
  .some((t) => !t.xtal_opcao && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === chave && !String(t.xtal_semprereq ?? "").trim());
const linhaConcedida = (system, concedido) => Object.entries(system.rep_talento ?? {}).find(([, t]) => t.xtal_concedido === concedido) ?? null;
const nivelNoNome = (nome) => inteiro((/\((?:-|−)(\d+)\)/.exec(nome ?? "") ?? [])[1]);

/**
 * Linha de uma opção: o que mostrar e quanto custa agora.
 * @returns {{def, custo, variavel, reserva: {id, nome, atual}|null, postura, ativa, texto}|null}
 */
export function usoDaOpcao(system, id, catalogo = null) {
  const linha = system.rep_talento?.[id];
  const [classe, lista] = String(linha?.xtal_opcao ?? "").split(":");
  const def = listaPorChave(classe, lista);
  if (!def) return null;
  let custo = Math.max(0, inteiro(linha.xtal_custo));
  // Morrer pela Lâmina em uso: golpes custam 1 ou 2 a menos (mínimo 1)
  const lamina = def.id === "golpes" ? linhaConcedida(system, "guerreiro:morrer-pela-lamina")?.[1] : null;
  if (lamina?.xtal_ativa && custo > 0) custo = Math.max(1, custo - (nivelNoNome(lamina.nome) || 1));
  if (def.id === "gritos" && temTalento(system, "gritar-aos-ceus")) custo = 0;
  const ensinamento = ensinamentoDa(linha.xtal_opcao);
  if (ensinamento) custo = custoDoEnsinamento(system, linha);
  const grito = gritoDa(linha.xtal_opcao), furia = grito ? furiaDe(system) : null;
  const reserva = def.reserva ? linhaConcedida(system, def.reserva) : null;
  const nome = grito ? "Rodadas de fúria" : RESERVAS[def.reserva]?.nome ?? "";
  return { def, grito, ensinamento, tecnica: tecnicaDa(linha.xtal_opcao), custo, custoBase: inteiro(linha.xtal_custo), variavel: Boolean(opcaoPorId(catalogo, linha.xtal_opcao)?.variavel), postura: Boolean(def.postura), mantem: mantido(linha.xtal_opcao), prepara: preparavel(linha.xtal_opcao) && !ehInvestida(linha.xtal_opcao), investida: ehInvestida(linha.xtal_opcao), heroica: linha.xtal_opcao === BASE_HEROICA, tenaz: linha.xtal_opcao === ESPIRITO_TENAZ, ativa: Boolean(linha.xtal_ativa),
    usavel: Boolean(def.reserva), nomeDaReserva: nome, reserva: reserva ? { id: reserva[0], nome, atual: furia ? (furia.ativa ? furia.rodadas : 0) : inteiro(reserva[1].usos_atual) } : null };
}

/** Pontos que uma ação completa recupera (Fôlego de Tauron em uso: o dobro). */
export function recuperacao(system, concedido) {
  const def = RESERVAS[concedido];
  if (!def?.recupera) return 0;
  const tauron = concedido === "guerreiro:conhecimento-golpe"
    && Object.values(system.rep_talento ?? {}).some((t) => t.xtal_opcao === "guerreiro:posturas:folego-de-tauron" && t.xtal_ativa);
  return def.recupera * (tauron ? 2 : 1);
}

/** Liga ou desliga uma opção "Em uso" e os bônus dela em Modificadores (os situacionais só desligam). */
export function ligarOpcao(system, id, ativa) {
  const update = { [`system.rep_talento.${id}.xtal_ativa`]: ativa };
  for (const [m, mod] of Object.entries(system.rep_mods ?? {})) {
    if (!String(mod.xmod_origem ?? "").startsWith(`${id}#`) || (ativa && String(mod.xmod_nome ?? "").includes("(situacional:"))) continue;
    if (Boolean(mod.xmod_equip) !== ativa) update[`system.rep_mods.${m}.xmod_equip`] = ativa;
  }
  return update;
}

/** Entra numa postura (ou sai): só uma por vez; os bônus dela em Modificadores ligam e desligam junto. */
export function atualizacaoDePostura(system, id, ativar) {
  const update = {};
  const mudar = (linha, ativa) => Object.assign(update, ligarOpcao(system, linha, ativa));
  for (const [linha, t] of Object.entries(system.rep_talento ?? {})) {
    if (linha !== id && t.xtal_ativa && String(t.xtal_opcao ?? "").startsWith("guerreiro:posturas:")) mudar(linha, false);
  }
  mudar(id, ativar);
  return update;
}

/* -------------------------------------------------------------------------------------------- */
/*  Bônus simples                                                                                 */
/* -------------------------------------------------------------------------------------------- */

const p = (alvo, valor) => ({ alvo, valor, postura: true });
/** Liga e desliga com a linha (xtal_ativa). */
const ligada = (alvo, valor, mais = {}) => ({ alvo, valor, emUso: true, situacional: true, nota: "em uso", ...mais });
const s = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });

/** Posturas ligam com a caixa "Em uso"; os demais entram desligados em Modificadores. */
export const BONUS_DE_OPCOES = {
  "guerreiro:posturas:abraco-da-montanha": [p("Ataques", 2), p("CA", -2)],
  "guerreiro:posturas:aposta-de-hyninn": [p("CA", 4)],
  "guerreiro:posturas:corrida-selvagem": [p("Deslocamento", 3), p("CA", -2)],
  "guerreiro:posturas:halito-elemental": [p("Dano CaC", 1)],
  "guerreiro:posturas:passo-do-touro": [p("Ataques", 1), p("CA", 1), p("Deslocamento", -3)],
  "guerreiro:posturas:pata-do-leopardo": [p("Ataques", 2), p("Resistencias", -2)],
  "guerreiro:posturas:base-selvagem": [s("Dano CaC", 2, "Base Selvagem e arma natural, contra quem feriu você na rodada anterior")],
  "guerreiro:golpes-marciais:bloqueio-de-escudo": [p("CA", 4)],
  "barbaro:gritos-de-poder:alcancar-os-ceus": [p("Atletismo", 8)],
  "barbaro:gritos-de-poder:suplica-de-protecao": [p("CA", 4)],
  "barbaro:gritos-de-poder:amuleto": [s("Resistencias", 2, "contra magias, com o grito ativo")],
  "barbaro:gritos-de-poder:quebrar": [s("Ataques", 8, "para destruir objetos, com o grito ativo")],
  "samurai:tecnicas-do-bushido:fluir-dos-rios": [ligada("Deslocamento", 6)],
  "samurai:tecnicas-do-bushido:ouvir-o-ar": [ligada("Percepçao", 4)],
  "samurai:tecnicas-do-bushido:sabedoria-das-eras": [ligada("CA", 0, { hab: "@{sab_mod}", teto: () => 99, fonte: "" })],
  "monge:ensinamentos-do-monasterio:explosao-de-chi": ["FOR", "DES", "CON", "INT", "SAB", "CAR"].map((a) => ligada(a, 6)),
  // Ligam pelo botão do quadro (cavaleiro.mjs). Integridade soma com as outras da classe (usuário, 30/12/2026)
  "cavaleiro-nobre-vassalo:orgulho-do-cavaleiro:duelo": ["Ataques", "Toques", "Dano CaC", "Dano Dis"].map((alvo) => ({ alvo, valor: (c) => bonusDoDuelo(c.system) })),
  "cavaleiro-nobre-vassalo:orgulho-do-cavaleiro:integridade": ["CA", "Resistencias"].map((alvo) => ({ alvo, valor: (c) => bonusDaIntegridade(c.system), fonte: "" }))
};
