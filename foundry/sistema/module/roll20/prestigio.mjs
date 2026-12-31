/**
 * Classes de prestígio: pré-requisitos de entrada (texto "Requisitos" da classe no site) e a janela da aba Progressão.
 * - "8 Graduações em Cura": perícia treinada tem nível + 3 graduações, então é treinada e 5º nível;
 * - "Bônus Base de Ataque: +5": para pré-requisito o BBA conta completo (= nível de personagem), como nos talentos;
 * - classe que já está na ficha: confere sem os níveis dela e o que ela deu, que não servem para entrar nela mesma.
 * - talento que está na ficha sem o próprio pré-requisito (xtal_semprereq) não conta, como já não dá bônus.
 * Puro (testável em Node).
 */
import { identificarTalento } from "./bonus-talentos.mjs";
import { cicloNoNivel, conjuradoras } from "./conjuracao.mjs";
import { conferirPrerequisitos, contextoDaFicha } from "./prerequisitos.mjs";
import { classeDaLinha, classesDoPersonagem } from "./progressao.mjs";
import { slug } from "./texto.mjs";

export const NIVEL_MAXIMO = 20;
const NUMEROS = { um: 1, dois: 2, tres: 3, quatro: 4, cinco: 5 };
const nomeDaClasse = (dados) => dados.nome.replace(/\s*-\s*WIP$/i, "");
const nivelTotal = (classes) => classes.reduce((s, c) => s + c.nivel, 0);

/** Condições do texto "* Rótulo: a e b * Rótulo: c": [{ tipo, texto }]. */
export function requisitosDaClasse(dados) {
  return String(dados.requisitos ?? "").split(/(?:^|\s)\*\s+/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean).flatMap((x) => {
    const [, rotulo, valor] = /^([^:]+):\s*(.+)$/.exec(x) ?? [null, "", x];
    const tipo = slug(rotulo);
    if (tipo === "talentos") return valor.split(/\s*,\s*|\s+e\s+/).map((texto) => ({ tipo, texto }));
    if (tipo === "pericias") return valor.split(/\s*,\s*/).map((texto) => ({ tipo, texto }));
    return [{ tipo, texto: valor }];
  });
}

/** Uma condição: { ok, falta, confira } no formato de conferirPrerequisitos. */
function condicao({ tipo, texto }, todas, { ctx, system, catalogo }) {
  const r = (ok, como = texto) => ({ falta: ok === false ? [como] : [], confira: ok === null ? [como] : [] });
  if (tipo === "bonus-base-de-ataque") return conferirPrerequisitos(`Bônus Base de Ataque: ${texto}`, ctx);
  let m = /^(\d+) gradua[çc][õo]es em (.+)$/i.exec(texto);
  if (m) {
    const nivel = Number(m[1]) - 3;
    const treino = conferirPrerequisitos(`Treinado em ${m[2]}`, ctx);
    const como = `${texto} (treinada e ${nivel}º nível)`;
    return r(treino.falta.length || ctx.nivel < nivel ? false : treino.confira.length ? null : true, como);
  }
  // "Armamento da Tormenta e outros dois talentos da tormenta": os outros, além do que já foi pedido pelo nome
  m = /^outros (\w+) talentos da tormenta$/i.exec(texto);
  if (m) {
    const pedidos = todas.filter((x) => x.tipo === "talentos" && catalogo.talentos.some((t) => t.categoria === "tormenta" && slug(t.nome) === slug(x.texto)));
    return r(ctx.tormenta >= NUMEROS[slug(m[1])] + pedidos.length);
  }
  m = /^capacidade de lan[çc]ar magias arcanas de (\d+)º n[íi]vel$/i.exec(texto);
  if (m) {
    const arcanas = conjuradoras(system, catalogo).filter((c) => c.regra.tradicao === "Arcana");
    if (arcanas.some((c) => cicloNoNivel(c.regra, c.nivel) >= Number(m[1]))) return r(true);
    // Cavaleiro Arcano lança Zauber, e não magias do compêndio: o mestre decide
    return r(arcanas.some((c) => c.regra.semLista) || classesDoPersonagem(system, catalogo).some((c) => !c.dados) ? null : false);
  }
  if (/^n[ãa]o pode ser devoto de nenhum deus$/i.test(texto)) {
    const reino = String(system.divindade ?? "").trim();
    return r(!(reino && !/^nenhum/i.test(reino)) && !ctx.talentos.some((t) => identificarTalento(t.nome).chave === "devoto"), "não ser devoto de nenhum deus");
  }
  return conferirPrerequisitos(texto, ctx);
}

/** Confere a entrada em várias classes de uma vez: (dados) => { ok, falta, confira }. */
function conferencia(system, ficha, catalogo, racas, { mestre = false } = {}) {
  const valem = (sys) => ({ ...sys, rep_talento: Object.fromEntries(Object.entries(sys.rep_talento ?? {}).filter(([, t]) => !String(t.xtal_semprereq ?? "").trim())) });
  const montar = (completo, sys = valem(completo)) => ({ system: sys, catalogo, ctx: { ...contextoDaFicha(sys, ficha, catalogo, racas, { mestre }), nivel: nivelTotal(classesDoPersonagem(sys, catalogo)) } });
  const agora = montar(system);
  return (dados) => {
    const daClasse = Object.entries(system.rep_class ?? {}).filter(([, l]) => classeDaLinha(catalogo, l.xclass_nome)?.id === dados.id).map(([id]) => id);
    const base = !daClasse.length ? agora : montar({ ...system,
      rep_class: Object.fromEntries(Object.entries(system.rep_class).filter(([id]) => !daClasse.includes(id))),
      rep_talento: Object.fromEntries(Object.entries(system.rep_talento ?? {}).filter(([, t]) => !String(t.xtal_concedido || t.xtal_opcao || "").startsWith(`${dados.id}:`))) });
    const todas = requisitosDaClasse(dados);
    const partes = todas.map((c) => condicao(c, todas, base));
    const falta = partes.flatMap((p) => p.falta), confira = partes.flatMap((p) => p.confira);
    return { ok: falta.length ? false : confira.length ? null : true, falta, confira };
  };
}

/** Pode entrar na classe (nome da linha ou do compêndio)? Só confere as de prestígio. */
export function podeEntrarNaClasse(system, ficha, catalogo, racas, nome, opcoes) {
  const dados = classeDaLinha(catalogo, nome);
  return dados?.categoria === "prestigio" ? conferencia(system, ficha, catalogo, racas, opcoes)(dados) : { ok: true, falta: [], confira: [] };
}

/** Texto da classe para a janela: PV, tabela e habilidades. */
const textoDaClasse = (dados) => [`Pontos de vida: ${dados.pvPorNivel} + Mod. de Constituição por nível.`, "",
  ...dados.tabela.map((l) => `${l.nivel}º nível: ${l.habilidades.join(", ") || "—"}`), "",
  ...dados.habilidades.flatMap((h) => [`${h.nome}: ${h.descricao}`, ""])].join("\n").trim();

/** Classes de prestígio que ainda não estão na ficha, no formato da janela de escolha (janela-escolha.mjs). */
export function itensDePrestigio(system, ficha, catalogo, racas, { mestre = false } = {}) {
  const classes = classesDoPersonagem(system, catalogo);
  const total = nivelTotal(classes);
  if (total < 1 || total >= NIVEL_MAXIMO) return [];
  const tidas = new Set(classes.map((c) => c.id));
  const conferir = conferencia(system, ficha, catalogo, racas, { mestre });
  return catalogo.classes.filter((c) => c.categoria === "prestigio" && !tidas.has(c.id)).map((c) => {
    const { ok, falta, confira } = conferir(c);
    return { id: c.id, nome: nomeDaClasse(c), grupo: "Classes de prestígio", info: `${c.tabela.length} níveis, ${c.pvPorNivel} PV por nível${/WIP$/i.test(c.nome) ? ", em construção" : ""}`,
      prerequisito: requisitosDaClasse(c).map((x) => (x.tipo === "bonus-base-de-ataque" ? `BBA ${x.texto}` : x.texto)).join(", "),
      falta: falta.join(", "), confira: confira.join(", "), bloqueado: ok === false, travado: ok === false && !mestre, acao: "Entrar em", texto: textoDaClasse(c) };
  }).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** "Classes da mesma família não podem fazer multiclasse com elas mesmas" (usuário, 31/12/2026): [{ familia, classes }]. */
export function classesDaMesmaFamilia(system, catalogo) {
  const familias = new Map();
  for (const c of classesDoPersonagem(system, catalogo)) if (c.dados?.grupo && c.dados.categoria !== "prestigio" && c.nivel > 0) familias.set(c.dados.grupo, new Set([...(familias.get(c.dados.grupo) ?? []), c.dados.nome]));
  return [...familias].filter(([, nomes]) => nomes.size > 1).map(([familia, nomes]) => ({ familia, classes: [...nomes].join(" e ") }));
}

/** Classes de prestígio da ficha sem o pré-requisito: [{ nome, falta }]. */
export function prestigioSemRequisito(system, ficha, catalogo, racas) {
  const conferir = conferencia(system, ficha, catalogo, racas, { mestre: true });
  return classesDoPersonagem(system, catalogo).filter((c) => c.dados?.categoria === "prestigio" && c.nivel > 0)
    .map((c) => ({ nome: nomeDaClasse(c.dados), falta: conferir(c.dados).falta.join(", ") })).filter((c) => c.falta);
}
