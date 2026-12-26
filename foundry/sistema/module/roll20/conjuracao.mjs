/**
 * Classes conjuradoras (seção "Magias" de cada classe no site): PM, habilidade-chave, CD e magias conhecidas.
 * - PM: uma reserva por classe (na multiclasse os PM não se somam): base + modificador + PM por nível seguinte;
 * - magias conhecidas: truques (nível 0), as de 1º ciclo no 1º nível e as de cada nível seguinte, "de qualquer nível que
 *   possa lançar". Conta pelo nível na classe; Bruxa da Tormenta e Mestre das Bonecas somam na classe arcana;
 * - magia que já está na ficha ocupa sozinha um lugar que combine; a marcada "Fora das conhecidas" não conta.
 * Puro (testável em Node).
 */
import { escolhasDaLinhaEmSlug, identificarTalento } from "./bonus-talentos.mjs";
import { escolasDaMagia, tradicoesDaMagia } from "./magias.mjs";
import { classesDoPersonagem } from "./progressao.mjs";
import { REINOS, reinoDe } from "./reinos.mjs";
import { slug } from "./texto.mjs";

const MAGO = { tradicao: "Arcana", hab: "int", base: 3, pm: 3, truques: 5, primeiro: 3, porNivel: 2, passo: 2, maximo: 9 };
const CLERIGO = { tradicao: "Divina", hab: "sab", base: 1, pm: 3, truques: 5, primeiro: 3, porNivel: 2, passo: 2, maximo: 9 };
const MEIO = { tradicao: "Divina", hab: "sab", base: 1, pm: 2, truques: 4, primeiro: 1, porNivel: 2, passo: 3, maximo: 6 };

/** Tabela das classes. proibidas/escolas: descritores que a classe não pode ou só pode aprender. */
export const CONJURACAO = {
  "clerigo": CLERIGO,
  "druida": CLERIGO,
  "cruzado": { ...MEIO, proibidas: ["Cura", "Necromancia"] },
  "senhor-das-feras": MEIO,
  "ranger": { ...MEIO, proibidas: ["Invocação", "Necromancia"] },
  "cronomante": MAGO,
  "numeromante": MAGO,
  "necromante": { ...MAGO, base: 1, primeiro: 1, proibidas: ["Encantamento"] },
  "geomante-naturalista": { ...MAGO, base: 1, primeiro: 1, porNivel: 1 },
  // Infunde magias das duas listas; a conta de preparar usa o nível inteiro
  "artifice": { tradicao: "", hab: "int", base: 1, pm: 3, truques: 0, primeiro: 1, porNivel: 1, passo: 3, maximo: 6, minimo: 1, preparaNivel: true,
    escolas: ["Abjuração", "Transmutação"], duracao: /instant|permanente|concentra/i,
    nota: "Só magias que tenham como alvo você, um objeto ou uma criatura voluntária (confira o alvo no texto)" },
  // Não aprendem magias do compêndio: só a reserva e a CD
  "cavaleiro-arcano": { tradicao: "Arcana", hab: "int", base: 3, pm: 3, semLista: true, titulo: "Zauber" },
  "usurpador": { tradicao: "Divina", hab: "sab", base: 3, pm: 2, semLista: true, titulo: "Essência" }
};
/** Níveis destas classes de prestígio somam numa classe conjuradora arcana que o personagem já tenha. */
const SOMAM_NA_ARCANA = ["bruxa-da-tormenta", "mestre-das-bonecas-wip", "mestre-das-bonecas"];

const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";
const num = (v) => Number(v) || 0;
const temTalento = (system, nome) => Object.values(system.rep_talento ?? {}).some((t) => slug(t.nome) === nome && !String(t.xtal_semprereq ?? "").trim());

/** Tradição Perdida: a habilidade escolhida vira a habilidade-chave de conjuração ("" = a da classe). */
function habilidadeTrocada(system) {
  const t = Object.values(system.rep_talento ?? {}).find((x) => !x.xtal_concedido && identificarTalento(x.nome).chave === "tradicao-perdida" && !String(x.xtal_semprereq ?? "").trim());
  return escolhasDaLinhaEmSlug(t ?? {}).map((e) => ({ forca: "for", destreza: "des", inteligencia: "int", sabedoria: "sab", carisma: "car" })[e]).find(Boolean) ?? "";
}

/** Classes conjuradoras do personagem, com o nível que vale para PM e magias. */
export function conjuradoras(system, catalogo) {
  const classes = classesDoPersonagem(system, catalogo).filter((c) => c.dados && c.nivel > 0);
  const trocada = habilidadeTrocada(system);
  const lista = classes.filter((c) => CONJURACAO[c.id]).map((c) => ({ id: c.id, nome: c.dados.nome, dados: c.dados, nivel: c.nivel,
    regra: trocada ? { ...CONJURACAO[c.id], hab: trocada } : CONJURACAO[c.id] }));
  const arcanas = lista.filter((c) => c.regra.tradicao === "Arcana");
  const alvo = arcanas.find((c) => !c.regra.semLista) ?? arcanas[0];
  if (alvo) alvo.nivel += classes.filter((c) => SOMAM_NA_ARCANA.includes(c.id)).reduce((s, c) => s + c.nivel, 0);
  return lista;
}

/** Maior ciclo que a classe lança neste nível. */
export const cicloNoNivel = (regra, nivel) => regra.semLista || nivel < 1 ? 0 : Math.min(regra.maximo, 1 + Math.floor((nivel - 1) / regra.passo));

/** Modificadores sem os pontos temporários (não dão magias a mais). */
export function modsPermanentes(system, ficha) {
  return Object.fromEntries(["for", "des", "int", "sab", "car"].map((a) => [a, Math.floor((ficha.numero(a) - (ficha.nulos?.[a] ? 0 : num(system[`${a}_temp`]))) / 2) - 5]));
}

/** Lugares para magias conhecidas da classe: { id, rotulo, nivel, quantas, min, max, tradicao, proibidas, escolas }. */
export function lugaresDeMagia(system, c, mods, principal = true) {
  const { regra, nivel } = c;
  if (regra.semLista) return [];
  const comum = { classe: c.id, tradicao: regra.tradicao, proibidas: regra.proibidas ?? [], escolas: regra.escolas ?? null, duracao: regra.duracao ?? null };
  const lugares = [];
  const por = (id, rotulo, n, quantas, min, max, mais = {}) => quantas > 0 && lugares.push({ ...comum, id: `${c.id}:${id}`, rotulo, nivel: n, quantas, min, max, ...mais });
  por("truques", "Nível 0 (truques)", 1, regra.truques, 0, 0);
  por("n1", "1º nível: 1º ciclo", 1, regra.primeiro + (mods[regra.hab] ?? 0), 1, 1);
  // Estudos Diletantes: uma magia a mais ao subir de nível
  const extra = principal && temTalento(system, "estudos-diletantes") ? 1 : 0;
  for (let n = 2; n <= nivel; n++) {
    const max = cicloNoNivel(regra, n);
    por(`n${n}`, `${n}º nível: até o ${max}º ciclo`, n, regra.porNivel + extra, regra.minimo ?? 0, max);
  }
  const necronomicon = c.dados.tabela?.find((l) => l.habilidades.some((h) => /Necronomicon/i.test(h)))?.nivel;
  if (necronomicon && nivel >= necronomicon) {
    por("necronomicon", "Necronomicon: divinas de Necromancia até o 6º ciclo", necronomicon, 5, 0, 6, { tradicao: "Divina", viram: "Arcana", proibidas: [], escolas: ["Necromancia"] });
  }
  // Expansão de Grimório (Necromante e Numeromante, 20º nível): +4 em cada ciclo que possa conjurar
  if (["necromante", "numeromante"].includes(c.id) && nivel >= 20 && temTalento(system, "expansao-de-grimorio")) {
    for (let i = 0; i <= cicloNoNivel(regra, nivel); i++) por(`grimorio-${i}`, `Expansão de Grimório: ${i ? `${i}º ciclo` : "nível 0"}`, 20, 4, i, i);
  }
  return lugares;
}

/** Magias da ficha: { id, ciclo, nome, ... } na ordem da ficha. */
export function magiasDaFicha(system) {
  return Array.from({ length: 10 }, (_, ciclo) => Object.entries(system[`rep_magias${ciclo}`] ?? {}).sort(([, a], [, b]) => num(a.ordem) - num(b.ordem))
    .map(([id, l]) => ({ id, ciclo, nome: String(l.xmagias_nome ?? "").trim(), vaga: String(l.xmagias_vaga ?? ""), fora: marcado(l.xmagias_fora),
      procedencia: ["Arcana", "Divina"].includes(l.xmagias_procedencia) ? l.xmagias_procedencia : "", escola: String(l.xmagias_descritor ?? "") }))).flat().filter((m) => m.nome);
}

const cabe = (g, m) => m.ciclo >= g.min && m.ciclo <= g.max && g.escolhidas.length < g.quantas;
const serve = (g, m) => cabe(g, m) && (!g.tradicao || !m.procedencia || m.procedencia === g.tradicao) && !g.proibidas.includes(m.escola)
  && (!g.escolas || g.escolas.includes(m.escola));

/**
 * Magias conhecidas de cada classe conjuradora.
 * @returns {{classes: {id, nome, nivel, regra, ciclo, grupos, feitas, total, faltam}[], amais: object[]}}
 */
export function magiasConhecidas(system, catalogo, mods) {
  const lista = conjuradoras(system, catalogo);
  const comLista = lista.filter((c) => !c.regra.semLista);
  const classes = lista.map((c) => ({ ...c, ciclo: cicloNoNivel(c.regra, c.nivel),
    grupos: lugaresDeMagia(system, c, mods, c === comLista[0]).map((g) => ({ ...g, escolhidas: [] })) }));
  const grupos = classes.flatMap((c) => c.grupos);
  const soltas = [];
  for (const m of magiasDaFicha(system).filter((x) => !x.fora)) {
    const g = grupos.find((x) => x.id === m.vaga);
    if (g && cabe(g, m)) g.escolhidas.push(m);
    else soltas.push(m);
  }
  // As sem lugar marcado (arrastadas, digitadas): das mais altas para as mais baixas, no lugar mais apertado que sirva
  const amais = [];
  const porAperto = [...grupos].sort((a, b) => a.max - b.max || a.nivel - b.nivel);
  for (const m of soltas.sort((a, b) => b.ciclo - a.ciclo)) {
    const g = porAperto.find((x) => serve(x, m));
    if (g) g.escolhidas.push(m);
    else amais.push(m);
  }
  for (const c of classes) {
    for (const g of c.grupos) g.faltam = g.quantas - g.escolhidas.length;
    c.total = c.grupos.reduce((s, g) => s + g.quantas, 0);
    c.faltam = c.grupos.reduce((s, g) => s + g.faltam, 0);
    c.feitas = c.total - c.faltam;
  }
  return { classes, amais };
}

/** "Só pode ser aprendida e lançada por ...": o que falta ao personagem ("" = pode). */
export function restricaoDaMagia(texto, { classes = [], reino = "" } = {}) {
  const quem = /s[óo] pode ser aprendida e lan[çc]ada por ([^.(]+)/i.exec(String(texto ?? "").replace(/<[^>]+>/g, " "))?.[1]?.trim();
  if (!quem) return "";
  if (/^devotos/i.test(quem)) {
    const reinos = REINOS.filter((r) => new RegExp(`(^|[^A-Za-zÀ-ÿ])${r}([^A-Za-zÀ-ÿ]|$)`).test(quem));
    return reinos.includes(reino) ? "" : `ser devoto (${reinos.join(", ")})`;
  }
  const classe = slug(quem).replace(/s$/, "");
  return classes.some((c) => c === classe) ? "" : `ser ${quem.replace(/s$/i, "")}`;
}

const nomeDoCiclo = (n) => (n ? `${n}º ciclo` : "Nível 0 (truques)");

/**
 * Opções da janela de escolha para um lugar (janela-escolha.mjs): só as magias que a classe pode aprender e que ainda
 * não estão na ficha, das do maior ciclo para as do menor.
 * @param {{_id?, id?, name, system}[]} compendio
 */
export function itensDeMagia(lugar, compendio, system, catalogo, { mestre = false, texto = (t) => t } = {}) {
  const tenho = new Set(magiasDaFicha(system).map((m) => slug(m.nome)));
  const quem = { classes: classesDoPersonagem(system, catalogo).map((c) => c.id), reino: reinoDe(system.divindade) };
  return compendio.flatMap((m) => {
    const s = m.system, escolas = escolasDaMagia(m);
    if (s.ciclo < lugar.min || s.ciclo > lugar.max || tenho.has(slug(m.name))) return [];
    if (lugar.tradicao && !tradicoesDaMagia(m).includes(lugar.tradicao)) return [];
    if (escolas.some((e) => lugar.proibidas.includes(e)) || (lugar.escolas && !escolas.some((e) => lugar.escolas.includes(e)))) return [];
    if (lugar.duracao?.test(s.duracao ?? "")) return [];
    const falta = restricaoDaMagia(s.descricao, quem);
    const detalhes = [["PM", s.custoPM], ["Execução", s.tempo], ["Alcance", s.alcance], ["Alvo/Área", s.alvo], ["Duração", s.duracao], ["Resistência", s.resistencia]];
    return [{ id: m._id ?? m.id ?? m.flags?.tormenta13?.sourceId, nome: m.name, grupo: nomeDoCiclo(s.ciclo), ciclo: s.ciclo, marcas: escolas, info: escolas.join(", "),
      detalhes: detalhes.filter(([, v]) => v !== "" && v !== null && v !== undefined).map(([k, v]) => `${k}: ${v}`).join(" · "),
      prerequisito: "", falta, confira: "", bloqueado: Boolean(falta), travado: Boolean(falta) && !mestre, texto: texto(s.descricao) }];
  }).sort((a, b) => b.ciclo - a.ciclo || a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Dados da linha de magia escolhida num lugar: guarda o lugar e a tradição da classe (é ela que paga os PM). */
export function camposDoLugar(lugar) {
  const tradicao = lugar.viram ?? lugar.tradicao;
  return { xmagias_vaga: lugar.id, ...(tradicao ? { xmagias_procedencia: tradicao } : {}) };
}

/**
 * Reserva de PM de cada classe conjuradora e a habilidade da CD (aba Magias).
 * A linha criada à mão é aproveitada (só completa o que está vazio); o nível acompanha a classe e o que o jogador mudar
 * depois na linha fica. Atual acompanha o máximo em ajusteDePmAtual.
 * @param {{novoId: () => string, apagar: Function}} ops
 * @param {(campo: string) => number} numero  valor atual de um campo da ficha (sab_mod, pm_outros)
 */
export function sincronizacaoDePm(system, catalogo, { novoId, apagar }, numero = () => 0) {
  const update = {};
  const lista = conjuradoras(system, catalogo);
  const linhas = Object.entries(system.rep_pms ?? {}).sort(([, a], [, b]) => num(a.ordem) - num(b.ordem));
  let ordem = Math.max(0, ...linhas.map(([, l]) => num(l.ordem)));
  let algumUso = linhas.some(([, l]) => marcado(l.xpm_uso));
  const usadas = new Set();
  const vazio = (v) => ["", "0", "undefined", "null"].includes(String(v));
  for (const c of lista) {
    const { regra } = c;
    const padrao = { xpm_base: regra.base, xpm_habilidade: `@{${regra.hab}_mod}`, xpm_pmnivel: String(regra.pm) };
    const minha = linhas.find(([id, l]) => l.xpm_classe === c.id && !usadas.has(id));
    if (minha) {
      const [id, l] = minha;
      usadas.add(id);
      if (c.nivel !== num(l.xpm_nivel)) update[`system.rep_pms.${id}.xpm_nivel`] = c.nivel;
      // Habilidade-chave trocada (Tradição Perdida) ou de volta à da classe, se o jogador não mexeu
      const antes = l.xpm_hab_auto || `@{${CONJURACAO[c.id].hab}_mod}`;
      if (l.xpm_habilidade === antes && antes !== padrao.xpm_habilidade) {
        update[`system.rep_pms.${id}.xpm_habilidade`] = padrao.xpm_habilidade;
        update[`system.rep_pms.${id}.xpm_hab_auto`] = padrao.xpm_habilidade;
      }
      continue;
    }
    const livres = linhas.filter(([id, l]) => !l.xpm_classe && !usadas.has(id) && (l.xpm_tradicao ?? "") !== (regra.tradicao === "Arcana" ? "Divina" : regra.tradicao === "Divina" ? "Arcana" : "-"));
    const feita = livres.find(([, l]) => l.xpm_tradicao === regra.tradicao) ?? livres[0];
    if (feita) {
      const [id, l] = feita;
      usadas.add(id);
      const campos = { xpm_classe: c.id, xpm_nivel: c.nivel, xpm_tradicao: regra.tradicao };
      for (const [k, v] of Object.entries(padrao)) if (vazio(l[k])) campos[k] = v;
      for (const [k, v] of Object.entries(campos)) if (l[k] !== v) update[`system.rep_pms.${id}.${k}`] = v;
      continue;
    }
    const total = regra.base + numero(`${regra.hab}_mod`) + (c.nivel - 1) * regra.pm + numero("pm_outros");
    update[`system.rep_pms.${novoId()}`] = { ordem: ++ordem, xpm_classe: c.id, xpm_nivel: c.nivel, xpm_tradicao: regra.tradicao, ...padrao, xpm_hab_auto: padrao.xpm_habilidade, xpm_uso: !algumUso,
      xpm_atual: Math.max(0, total), xpm_max: String(total) };
    algumUso = true;
  }
  for (const [id, l] of linhas) if (l.xpm_classe && !usadas.has(id)) Object.assign(update, apagar("system.rep_pms", id));
  // CD: a habilidade da primeira classe conjuradora, enquanto o jogador não escolher outra
  const cd = lista[0] ? `@{${lista[0].regra.hab}_mod}` : "0";
  const atual = String(system.magia_cd_mod ?? "0"), auto = String(system.xcd_auto ?? "");
  if (cd !== atual && (atual === "0" || atual === auto)) update["system.magia_cd_mod"] = cd;
  if ((cd === "0" ? "" : cd) !== auto && (atual === "0" || atual === auto || atual === cd)) update["system.xcd_auto"] = cd === "0" ? "" : cd;
  return update;
}

/**
 * Atual acompanha o máximo: o que sobe (nível, Poder Mágico, habilidade-chave, item) já entra disponível; o que desce sai.
 * xpm_max guarda o último máximo visto (vazio nas fichas antigas: só anota).
 * @param {(id: string) => number} total  máximo de cada reserva agora
 */
export function ajusteDePmAtual(system, total) {
  const update = {};
  for (const [id, l] of Object.entries(system.rep_pms ?? {})) {
    const max = total(id), antes = String(l.xpm_max ?? "");
    if (antes === String(max)) continue;
    update[`system.rep_pms.${id}.xpm_max`] = String(max);
    if (antes !== "") update[`system.rep_pms.${id}.xpm_atual`] = Math.max(0, num(l.xpm_atual) + max - num(antes));
  }
  return update;
}

/** Classe de quem é a magia: a do lugar escolhido; sem lugar, a da reserva que paga. { id, hab } ("" = nenhuma) */
export function classeDaMagia(system, linha, reserva) {
  const id = [String(linha.xmagias_vaga ?? "").split(":")[0], system.rep_pms?.[reserva]?.xpm_classe].find((c) => CONJURACAO[c]) ?? "";
  return { id, hab: id ? habilidadeTrocada(system) || CONJURACAO[id].hab : "" };
}

/** Multiclasse com habilidades-chave diferentes: a CD da magia usa a da classe dela ("" = a CD da ficha serve). */
export function cdDaMagia(system, linha, reserva, catalogo) {
  const habs = new Set(conjuradoras(system, catalogo).map((c) => `@{${c.regra.hab}_mod}`));
  const classe = classeDaMagia(system, linha, reserva);
  const hab = `@{${classe.hab}_mod}`;
  return classe.id && habs.size > 1 && habs.has(system.magia_cd_mod) && hab !== system.magia_cd_mod ? `(@{magia_cd} - @{magia_cd_mod} + ${hab})` : "";
}

/** Resumo de cada reserva de classe para a aba Magias: { [idDaLinha]: { nome, cd, ciclo, prepara, feitas, total } }. */
export function resumoDasReservas(system, ficha, conhecidas, { cdDaRaca = () => 0, modNoDano = () => null } = {}) {
  const semMod = ficha.numero("magia_cd") - ficha.numero("magia_cd_hab");
  return Object.fromEntries(Object.entries(system.rep_pms ?? {}).flatMap(([id, l]) => {
    const c = conhecidas.classes.find((x) => x.id === l.xpm_classe);
    if (!c) return [];
    const mod = ficha.numero(`${c.regra.hab}_mod`);
    const soma = mod ? modNoDano(system, c.id) : null;
    return [[id, { nome: c.nome, titulo: c.regra.titulo ?? "", cd: semMod + mod + (c.regra.semLista ? 0 : cdDaRaca(system, c.regra.tradicao)),
      dano: soma ? `${mod > 0 ? "+" : ""}${mod} no dano${soma.cura ? " e na cura" : ""}` : "", danoDe: soma?.nome ?? "", ciclo: c.ciclo, feitas: c.feitas, total: c.total,
      prepara: c.regra.semLista ? 0 : Math.max(0, (c.regra.preparaNivel ? c.nivel : ficha.numero("meio_nivel")) + mod) }]];
  }));
}
