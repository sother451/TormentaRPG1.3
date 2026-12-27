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
    niveis: cada([3, 6, 9, 12, 15, 18], 2), reserva: "barbaro:grito-poder" },
  { id: "tecnicas", classe: "samurai", lista: "tecnicas-do-bushido", titulo: "Técnicas do Bushido", um: "técnica", varios: "técnicas",
    niveis: [...cada([1, 5, 9, 13, 17], 2), [20, 1]], final: 20, reserva: "samurai:mente-sobre-corpo", custo: 1 },
  { id: "musicas", classe: "bardo", lista: "musicas-de-bardo", titulo: "Músicas de Bardo", um: "música", varios: "músicas",
    niveis: [[1, 2], ...cada(impares.slice(1), 1)], extras: [[9, 4, NOVE_E_DEZESSEIS], [16, 4, NOVE_E_DEZESSEIS]], reserva: "bardo:musica-bardo", custo: 1 },
  { id: "orgulhos", classe: "cavaleiro-nobre-vassalo", lista: "orgulho-do-cavaleiro", titulo: "Orgulho do Cavaleiro", um: "efeito", varios: "efeitos",
    niveis: cada(impares, 1), reserva: "cavaleiro-nobre-vassalo:orgulho-cavaleiro", custo: 1 }
];

const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;
const conta = (n) => ({ maximo: String(n), inicial: n });

/**
 * Máximo da reserva de cada habilidade: maximo (fórmula da ficha) e inicial (valor de uma linha nova).
 * c = { nivelClasse, nivel, mods: {con, car}, tem(slug do talento) }.
 */
export const RESERVAS = {
  "guerreiro:conhecimento-golpe": { nome: "Energia", recupera: 3, regra: (c) => conta(3 * marcos(c.nivelClasse, [1, 5, 9, 13, 17])) },
  "samurai:mente-sobre-corpo": { nome: "Energia", recupera: 3,
    regra: (c) => conta(c.tem("uniao-do-corpo-e-espada") ? 2 * c.nivel : 3 * marcos(c.nivelClasse, [1, 5, 9, 13, 17])) },
  "barbaro:grito-poder": { nome: "Rodadas de fúria", furia: true, regra: (c) => ({ maximo: "max(0, 3+@{con_mod})", inicial: Math.max(0, 3 + c.mods.con) }) },
  "bardo:musica-bardo": { nome: "Músicas por dia", regra: (c) => {
    const base = c.tem("deus-grego") ? 20 : 10;
    return { maximo: `${base}+@{nivel}+@{car_mod}`, inicial: base + c.nivel + c.mods.car };
  } },
  "cavaleiro-nobre-vassalo:orgulho-cavaleiro": { nome: "Usos por dia",
    regra: (c) => ({ maximo: "max(1, @{meio_nivel}+@{car_mod})", inicial: Math.max(1, Math.floor(c.nivel / 2) + c.mods.car) }) },
  // porDia: só a conta de usos por dia (a janela Lançar desconta; ajustes-de-magia.mjs)
  ...Object.fromEntries(["clerigo:simbolo-sagrado", "cronomante:item-poder", "necromante:item-poder", "numeromante:item-poder"]
    .map((k) => [k, { nome: "Usos por dia", porDia: true, regra: () => conta(1) }])),
  "numeromante:dado-numeromantico": { nome: "Usos por dia", porDia: true, regra: (c) => conta(c.nivelClasse >= 5 ? 2 : 1) },
  "talento:dominio-da-magia": { nome: "Usos por dia", porDia: true, regra: (c) => conta(c.nivel >= 12 ? 2 : 1) }
};

/** O jogador montou a fórmula de usos à mão: a ficha não mexe. */
const usosManuais = (l) => [l.usos_nivel, l.usos_habilidade].some((v) => v && String(v) !== "0") || inteiro(l.usos_temp) !== 0;

/** Campos novos (xtal_reserva, usos_atual) da linha de uma habilidade com reserva; {} = nada muda. */
export function camposDaReserva(concedido, linha, ctx) {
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
  const reserva = def.reserva ? linhaConcedida(system, def.reserva) : null;
  const nome = RESERVAS[def.reserva]?.nome ?? "";
  return { def, custo, custoBase: inteiro(linha.xtal_custo), variavel: Boolean(opcaoPorId(catalogo, linha.xtal_opcao)?.variavel), postura: Boolean(def.postura), ativa: Boolean(linha.xtal_ativa),
    usavel: Boolean(def.reserva), nomeDaReserva: nome, reserva: reserva ? { id: reserva[0], nome, atual: inteiro(reserva[1].usos_atual) } : null };
}

/** Pontos que uma ação completa recupera (Fôlego de Tauron em uso: o dobro). */
export function recuperacao(system, concedido) {
  const def = RESERVAS[concedido];
  if (!def?.recupera) return 0;
  const tauron = concedido === "guerreiro:conhecimento-golpe"
    && Object.values(system.rep_talento ?? {}).some((t) => t.xtal_opcao === "guerreiro:posturas:folego-de-tauron" && t.xtal_ativa);
  return def.recupera * (tauron ? 2 : 1);
}

/** Entra numa postura (ou sai): só uma por vez; os bônus dela em Modificadores ligam e desligam junto. */
export function atualizacaoDePostura(system, id, ativar) {
  const update = {};
  const mudar = (linha, ativa) => {
    update[`system.rep_talento.${linha}.xtal_ativa`] = ativa;
    for (const [m, mod] of Object.entries(system.rep_mods ?? {})) {
      if (String(mod.xmod_origem ?? "").startsWith(`${linha}#`) && Boolean(mod.xmod_equip) !== ativa) update[`system.rep_mods.${m}.xmod_equip`] = ativa;
    }
  };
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
const s = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });
const orgulho = (c) => 1 + marcos(c.nivelClasse, [6, 12, 18]);

/** Posturas ligam com a caixa "Em uso"; os demais entram desligados em Modificadores. */
export const BONUS_DE_OPCOES = {
  "guerreiro:posturas:abraco-da-montanha": [p("Ataques", 2), p("CA", -2)],
  "guerreiro:posturas:aposta-de-hyninn": [p("CA", 4)],
  "guerreiro:posturas:corrida-selvagem": [p("Deslocamento", 3), p("CA", -2)],
  "guerreiro:posturas:halito-elemental": [p("Dano CaC", 1)],
  "guerreiro:posturas:passo-do-touro": [p("Ataques", 1), p("CA", 1), p("Deslocamento", -3)],
  "guerreiro:posturas:pata-do-leopardo": [p("Ataques", 2), p("Resistencias", -2)],
  "guerreiro:golpes-marciais:bloqueio-de-escudo": [s("CA", 4, "usando escudo, até a próxima rodada")],
  "barbaro:gritos-de-poder:alcancar-os-ceus": [s("Atletismo", 8, "com o grito ativo")],
  "barbaro:gritos-de-poder:suplica-de-protecao": [s("CA", 4, "com o grito ativo")],
  "samurai:tecnicas-do-bushido:fluir-dos-rios": [s("Deslocamento", 6, "por um minuto")],
  "samurai:tecnicas-do-bushido:ouvir-o-ar": [s("Percepçao", 4, "por um minuto")],
  "cavaleiro-nobre-vassalo:orgulho-do-cavaleiro:duelo": [s("Ataques", orgulho, "contra o inimigo escolhido"), s("Dano CaC", orgulho, "contra o inimigo escolhido"),
    s("Dano Dis", orgulho, "contra o inimigo escolhido")],
  "cavaleiro-nobre-vassalo:orgulho-do-cavaleiro:integridade": [s("CA", orgulho, "enquanto o inimigo escolhido viver"), s("Resistencias", orgulho, "enquanto o inimigo escolhido viver")]
};
