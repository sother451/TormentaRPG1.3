/**
 * Progressão do personagem (aba Progressão): vagas de talento por nível e habilidades de classe.
 *
 * Regras (compêndio original, página Personagem):
 * - um talento no 1º nível e em todo nível ímpar; no 1º nível, mais um talento qualquer. Podem ser de classe, com o
 *   pré-requisito; o talento da raça não;
 * - 4º e 12º: talento de combate, magia, Tormenta ou poder concedido;
 * - 6º e 14º: talento de perícia;
 * - 4º, 8º, 12º e 16º: talento de destino ou de classe;
 * - níveis pares: +1 em um atributo (não o mesmo do nível par anterior);
 * - talentos de classe têm faixas (4º, 8º, 12º, 16º e 20º nível NA CLASSE);
 * - no 20º nível da classe, um talento entre os três da faixa do 20º daquela classe: só um dos três;
 * - multiclasse: ao entrar numa nova classe básica, um dos talentos adicionais dela (Usar Armas Marciais,
 *   Resistência Aprimorada (Reflexo)...) ou uma perícia treinada da lista dela; a primeira classe dá tudo;
 * - raça: talentos da raça (tracos-raciais.mjs); Devoto (Destino) seguindo as obrigações: mais um de magia ou poder;
 * - pré-requisitos (module/roll20/prerequisitos.mjs, recebido como `conferir`): talento sem o pré-requisito fica
 *   bloqueado na lista da vaga (com o que falta) para o jogador; o mestre pode escolhê-lo mesmo assim. Os que dependem
 *   do mestre ficam liberados com "confira". Cada vaga confere como a ficha era no nível em que ela foi ganha.
 * Golpes, posturas, gritos, técnicas, músicas e orgulhos (opcoes-de-classe.mjs) são vagas da classe, por nível nela.
 * As habilidades da tabela da classe entram sozinhas na ficha conforme o nível da classe.
 *
 * Puro (testável em Node).
 */

import { cabeNaVaga, camposDaOpcao, camposDaReserva, LISTAS, opcaoPorId, opcoesDaLista, vagasDeOpcoes } from "./opcoes-de-classe.mjs";
import { periciasDeClasse } from "./pericias.mjs";
import { chaveDaRaca, racaDoIndice } from "./racas.mjs";
import { devotosComObrigacoes } from "./reinos.mjs";
import { slug } from "./texto.mjs";
import { vagasDaRaca } from "./tracos-raciais.mjs";

export { slug };

const CATEGORIAS = {
  "Talentos de Combate": "combate", "Talentos de Perícia": "pericia", "Talentos de Magia": "magia",
  "Metamágicos": "magia", "Talentos de Destino": "destino", "Talentos de Poder Concedido": "poder",
  "Talentos da Tormenta": "tormenta", "Talentos Raciais": "racial", "Talentos Moreau": "racial"
};
const MOREAU = "Talentos Moreau";
export const ATRIBUTOS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];

/** Catálogo a partir de data/talentos.json (formato de item) e data/classes-progressao.json. */
export function montarCatalogo(talentosItens, classes, reinos = [], opcoes = {}) {
  const talentos = talentosItens.map((t) => ({
    id: `geral:${slug(t.name)}`,
    nome: t.name,
    grupo: t.system?.grupo ?? "",
    categoria: CATEGORIAS[t.system?.grupo] ?? "outros",
    // Heranças Moreau: só da raça (o site não escreve o pré-requisito)
    prerequisito: t.system?.prerequisitos || (t.system?.grupo === MOREAU ? "Moreau" : ""),
    descricao: t.system?.descricao ?? "",
    // "Este talento pode ser adquirido várias vezes"
    repetivel: /(?:adquirid|escolhe|escolhid)[^.]{0,40}(?:v[áa]rias|diversas|m[úu]ltiplas) vezes/i.test(t.system?.descricao ?? "")
  }));
  for (const c of classes) {
    for (const t of c.talentos) {
      talentos.push({
        id: `classe:${c.id}:${slug(t.nome)}`, nome: t.nome, grupo: `Talentos de ${c.nome}`, categoria: "classe",
        classe: c.id, faixa: t.nivel, prerequisito: t.prerequisito, descricao: t.descricao
      });
    }
  }
  return { talentos, classes, reinos, opcoes, porId: new Map(talentos.map((t) => [t.id, t])) };
}

/** Classe do catálogo para uma linha de "Informação de Classe" (pelo nome). */
export function classeDaLinha(catalogo, nome) {
  const s = slug(nome);
  if (!s || !catalogo) return null;
  return catalogo.classes.find((c) => c.id === s || slug(c.nome) === s)
    ?? catalogo.classes.find((c) => c.id.startsWith(`${s}-`) || s.startsWith(`${c.id}-`)) ?? null;
}

/** Vagas de talento ganhas no nível de personagem `n` (sem as de classe do 20º). */
export function vagasDoNivel(n) {
  const v = [];
  if (n === 1) v.push({ id: "n1-extra", tipo: "geral", rotulo: "Talento extra do 1º nível (qualquer)" });
  if (n % 2 === 1) v.push({ id: `n${n}-geral`, tipo: "geral", rotulo: "Talento" });
  if (n === 4 || n === 12) v.push({ id: `n${n}-combate`, tipo: "combate", rotulo: "Talento de combate, magia, Tormenta ou poder concedido" });
  if (n === 6 || n === 14) v.push({ id: `n${n}-pericia`, tipo: "pericia", rotulo: "Talento de perícia" });
  if ([4, 8, 12, 16].includes(n)) v.push({ id: `n${n}-classe`, tipo: "classe", rotulo: "Talento de destino ou de classe" });
  return v;
}

/** Vaga ganha ao subir de nível (e não pela raça). */
const ehDeNivel = (vaga) => /^n\d+-/.test(vaga.id);

/** Nível de personagem em que a vaga foi ganha (raça = 1º; a do Devoto, o do talento); 0 = vale o nível atual. */
function nivelDaVaga(id, system) {
  const texto = String(id ?? "");
  if (texto.startsWith("raca-")) return 1;
  if (texto.startsWith("devoto-")) return nivelDaVaga(system.rep_talento?.[texto.slice(7)]?.xtal_vaga, system);
  return Number(/^n(\d+)-/.exec(texto)?.[1]) || 0;
}

/** Talentos que podem ocupar uma vaga. */
function opcoesDaVaga(vaga, catalogo, classesDoPersonagem) {
  // Talento Moreau só na vaga da raça (um por personagem)
  const gerais = catalogo.talentos.filter((t) => t.categoria !== "classe" && t.grupo !== MOREAU);
  if (vaga.opcoes) return vaga.opcoes;
  const deClasse = () => catalogo.talentos.filter((t) => t.categoria === "classe" && t.faixa < 20
    && classesDoPersonagem.some((c) => c.id === t.classe && c.nivel >= t.faixa));
  switch (vaga.tipo) {
    case "geral": return ehDeNivel(vaga) ? [...deClasse(), ...gerais] : gerais;
    case "combate": return gerais.filter((t) => ["combate", "magia", "tormenta", "poder"].includes(t.categoria));
    case "pericia": return gerais.filter((t) => t.categoria === "pericia");
    case "classe": return [
      ...deClasse(),
      ...gerais.filter((t) => t.categoria === "destino")
    ];
    case "vigesimo": return talentosDoVigesimo(catalogo, vaga.classe);
    case "so-combate": return gerais.filter((t) => t.categoria === "combate");
    case "tormenta": return gerais.filter((t) => t.categoria === "tormenta");
    case "moreau": return catalogo.talentos.filter((t) => t.grupo === MOREAU);
    case "magia-poder": return gerais.filter((t) => ["magia", "poder"].includes(t.categoria));
    default: return [];
  }
}

/** Os três talentos da faixa do 20º nível de uma classe. */
export const talentosDoVigesimo = (catalogo, classeId) =>
  catalogo.talentos.filter((t) => t.categoria === "classe" && t.classe === classeId && t.faixa === 20);

/** Chave de nome tolerante a gênero/plural ("Fintar Aprimorado" = "Fintar Aprimorada"). */
const solta = (nome) => slug(String(nome ?? "").replace(/\(.*?\)/g, " ")).split("-")
  .map((w) => (w.length > 4 ? w.replace(/[ao]s?$/, "") : w)).join("-");

/** Talentos do catálogo com este nome; mais de um só quando várias classes têm o mesmo (Resiliência Feral, Estudos Arcanos...). */
function talentosComONome(catalogo, nome) {
  const s = solta(nome), iguais = s && nome ? catalogo.talentos.filter((t) => solta(t.nome) === s) : [];
  return iguais[0]?.categoria === "classe" ? iguais : iguais.slice(0, 1);
}
/** Talento do catálogo pelo nome de uma linha da ficha (sem o que está entre parênteses). Com system, o da classe que o personagem tem. */
export function talentoDoCatalogo(catalogo, nome, system = null) {
  const iguais = talentosComONome(catalogo, nome);
  if (iguais.length < 2 || !system) return iguais[0] ?? null;
  const minhas = new Set(Object.values(system.rep_class ?? {}).map((l) => classeDaLinha(catalogo, l.xclass_nome)?.id));
  return iguais.find((t) => minhas.has(t.classe)) ?? iguais[0];
}

/**
 * Pode adicionar este talento à ficha? (arrastar do compêndio, vaga da Progressão)
 * - só um dos três talentos do 20º nível de cada classe; só um talento Moreau;
 * - pré-requisitos (conferir → module/roll20/prerequisitos.mjs).
 * @returns {{ok: boolean, motivo: string, confira: string[]}}
 */
export function podeAdicionarTalento(system, catalogo, nome, conferir = null) {
  const talento = talentoDoCatalogo(catalogo, nome, system);
  if (!talento) return { ok: true, motivo: "", confira: [] };
  if (talento.categoria === "classe" && talento.faixa === 20) {
    const tidos = new Set(Object.values(system.rep_talento ?? {}).map((t) => solta(t.nome)));
    const outro = talentosDoVigesimo(catalogo, talento.classe).find((t) => t.id !== talento.id && tidos.has(solta(t.nome)));
    if (outro) return { ok: false, motivo: `só um talento do 20º nível por classe (já tem ${outro.nome})`, confira: [] };
  }
  if (talento.grupo === MOREAU) {
    const outro = Object.values(system.rep_talento ?? {}).find((t) => !t.xtal_opcao && talentoDoCatalogo(catalogo, t.nome)?.grupo === MOREAU);
    if (outro) return { ok: false, motivo: `só um talento Moreau por personagem (já tem ${outro.nome})`, confira: [] };
  }
  if (!conferir || !talento.prerequisito) return { ok: true, motivo: "", confira: [] };
  const r = conferir(talento.prerequisito, { daTormenta: talento.categoria === "tormenta" });
  return { ok: r.ok !== false, motivo: r.falta.length ? `falta: ${r.falta.join(", ")}` : "", confira: r.confira };
}

/* -------------------------------------------------------------------------------------------- */
/*  Talentos adicionais das classes (multiclasse)                                                 */
/* -------------------------------------------------------------------------------------------- */

const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const RESISTENCIA = { fortitude: "Fortitude", reflexo: "Reflexo", reflexos: "Reflexo", vontade: "Vontade" };

/**
 * "Usar Armaduras (leves e médias), Usar Armas (simples e marciais), Usar Escudos, Resistência Aprimorada (Fortitude)"
 * → ["Usar Armaduras Leves", "Usar Armaduras Médias", "Usar Armas Simples", "Usar Armas Marciais", "Usar Escudos",
 *    "Resistência Aprimorada (Fortitude)"].
 */
export function talentosAdicionaisDaClasse(texto) {
  // Separa por vírgula (ou " e " antes de maiúscula) fora de parênteses; parêntese sem fechar vai até o fim.
  const itens = [];
  let atual = "", nivel = 0;
  const t = String(texto ?? "").replace(/\.\s*$/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "(") nivel++;
    if (ch === ")") nivel = Math.max(0, nivel - 1);
    if (nivel === 0 && ch === ",") { itens.push(atual); atual = ""; continue; }
    if (nivel === 0 && / e [A-ZÁÉÍÓÚ]/.test(t.slice(i, i + 4))) { itens.push(atual); atual = ""; i += 2; continue; }
    atual += ch;
  }
  itens.push(atual);
  const saida = [];
  for (const item of itens.map((x) => x.trim()).filter(Boolean)) {
    const m = /^([^(]*?)\s*\(([^)]*)\)?\s*$/.exec(item);
    if (!m) { saida.push(item.replace(/\.$/, "")); continue; }
    const base = m[1].trim();
    const dentro = m[2].split(/,|\be\b/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);
    if (/^usar (armaduras?|armas?)$/i.test(base)) {
      for (const q of dentro) saida.push(`${base} ${maiuscula(q.toLowerCase())}`);
    } else if (/^resist[êe]ncia aprimorada$/i.test(base)) {
      for (const q of dentro) {
        const r = RESISTENCIA[slug(q)];
        saida.push(r ? `${base} (${r})` : q);
      }
    } else saida.push(item);
  }
  return [...new Set(saida)];
}

/** Chave para comparar talentos adicionais ("Usar Escudo" = "Usar Escudos"; "(Reflexos)" = "(Reflexo)"). */
function chaveAdicional(nome, escolha = null) {
  const e = escolha ?? (/\(([^)]*)\)/.exec(nome) ?? [])[1] ?? "";
  const r = RESISTENCIA[slug(e)] ?? e;
  return `${solta(nome)}|${slug(r)}`;
}

/** Chaves dos talentos adicionais que o personagem já tem (primeira classe e linhas de talento). */
function adicionaisTidos(system, classes) {
  const tidos = new Set();
  for (const n of talentosAdicionaisDaClasse(classes[0]?.dados?.talentosAdicionais)) tidos.add(chaveAdicional(n));
  for (const t of Object.values(system.rep_talento ?? {})) {
    const escolhas = ((/\(([^)]*)\)/.exec(t.nome ?? "") ?? [])[1] ?? "").split(/,|\be\b/).map((x) => x.trim()).filter(Boolean);
    if (!escolhas.length) tidos.add(chaveAdicional(t.nome, ""));
    for (const e of escolhas) tidos.add(chaveAdicional(t.nome, e));
  }
  return tidos;
}

/**
 * Talentos bônus da primeira classe (os "talentos adicionais" do site), um por linha da ficha. O que o jogador já
 * escreveu na ficha fora de uma vaga não se repete.
 * @returns {{chave: string, nome: string, texto: string}[]}
 */
function talentosBonus(system, catalogo, classe) {
  if (!classe?.talentosAdicionais) return [];
  const escritos = new Set(Object.values(system.rep_talento ?? {}).filter((t) => !t.xtal_concedido && !t.xtal_vaga && !t.xtal_opcao)
    .flatMap((t) => talentosAdicionaisDaClasse(t.nome)).map((n) => chaveAdicional(n)));
  return talentosAdicionaisDaClasse(classe.talentosAdicionais).filter((n) => !escritos.has(chaveAdicional(n))).map((n) => {
    const base = talentoDoCatalogo(catalogo, n);
    const nome = base && !n.includes("(") ? base.nome : n;
    const texto = String(base?.descricao ?? "").replace(/<p><strong>Pré-requisitos:.*?<\/p>/, "").replace(/<[^>]+>/g, "\n").replace(/\n{2,}/g, "\n").trim();
    return { chave: `bonus:${classe.id}:${slug(nome)}`, nome, texto: `Talento bônus de ${classe.nome}.\n${texto}` };
  });
}

/** Talento adicional como opção de vaga (descrição e pré-requisito do talento do compêndio com o mesmo nome). */
function talentoAdicional(catalogo, classe, nome) {
  const base = talentoDoCatalogo(catalogo, nome);
  return {
    id: `adicional:${classe.id}:${slug(nome)}`, nome, grupo: `Talentos adicionais de ${classe.nome}`,
    categoria: base?.categoria ?? "outros", prerequisito: base?.prerequisito ?? "", descricao: base?.descricao ?? ""
  };
}

/** Perícia treinada da multiclasse: entra como uma linha em Habilidades e conta nas perícias treinadas. */
function periciaDaMulticlasse(classe, { chave, nome }) {
  return {
    id: `pericia:${classe.id}:${chave}`, nome: `Perícia treinada (${nome})`, grupo: `Uma perícia treinada de ${classe.nome}`,
    categoria: "classe", prerequisito: "", descricao: `Multiclasse: uma perícia da lista de ${classe.nome}. Marque ${nome} como treinada na aba Parametros.`
  };
}

/** Talento com a escolha já feita ("Foco em Perícia (Iniciativa)"): texto e pré-requisito do talento do compêndio. */
function talentoNomeado(catalogo, nome) {
  const base = talentoDoCatalogo(catalogo, nome);
  return { ...(base ?? { grupo: "Talentos", categoria: "outros", prerequisito: "", descricao: "" }), id: `nomeado:${nome}`, nome };
}

/** O que a linha é no catálogo: a opção de classe (golpe, postura...) ou o talento com o mesmo nome. */
export const regraDaLinha = (catalogo, linha, system = null) => (linha.xtal_opcao ? opcaoPorId(catalogo, linha.xtal_opcao) : talentoDoCatalogo(catalogo, linha.nome, system));

/** Talento do catálogo pelo id (inclui os talentos adicionais de classe, "adicional:<classe>:<nome>"). */
export function talentoPorId(catalogo, id) {
  if (catalogo.porId.has(id)) return catalogo.porId.get(id);
  if (String(id ?? "").startsWith("opcao:")) return opcaoPorId(catalogo, id);
  if (String(id ?? "").startsWith("nomeado:")) return talentoNomeado(catalogo, id.slice(8));
  const m = /^(adicional|pericia):([^:]+):(.+)$/.exec(String(id ?? ""))?.toSpliced(1, 1);
  const classe = m && catalogo.classes.find((c) => c.id === m[1]);
  if (!classe) return null;
  if (id.startsWith("pericia:")) {
    const p = periciasDeClasse(classe).find((x) => x.chave === m[2]);
    return p ? periciaDaMulticlasse(classe, p) : null;
  }
  const nome = talentosAdicionaisDaClasse(classe.talentosAdicionais).find((n) => slug(n) === m[2]);
  return nome ? talentoAdicional(catalogo, classe, nome) : null;
}

const linhasOrdenadas = (obj) => Object.entries(obj ?? {}).sort(([, a], [, b]) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
const lerJSON = (t, padrao) => { try { return JSON.parse(t || "") ?? padrao; } catch { return padrao; } };

/** Classes do personagem (linhas de "Informação de Classe" que existem no catálogo). */
export function classesDoPersonagem(system, catalogo) {
  return linhasOrdenadas(system.rep_class).map(([id, l]) => {
    const dados = classeDaLinha(catalogo, l.xclass_nome);
    return { linha: id, nomeNaFicha: l.xclass_nome, nivel: Math.max(0, Math.min(20, Number(l.xclasse_nivel) || 0)), dados, id: dados?.id };
  });
}

/**
 * Monta a aba Progressão.
 * @param {(prerequisito: string) => {ok, falta, confira}} [opcoes.conferir]  pré-requisitos (prerequisitos.mjs)
 * @returns {{nivel, classes, niveis: Array, pendentes: number, avisos: {nome, falta}[]}}
 */
export function montarProgressao(system, catalogo, { conferir = null, mestre = false } = {}) {
  const classes = classesDoPersonagem(system, catalogo);
  const nivel = classes.reduce((s, c) => s + c.nivel, 0);
  const conhecidas = classes.filter((c) => c.dados);
  const talentos = linhasOrdenadas(system.rep_talento);
  const porVaga = new Map(talentos.filter(([, t]) => t.xtal_vaga).map(([id, t]) => [t.xtal_vaga, { linha: id, nome: t.nome }]));
  const soTalentos = talentos.filter(([, t]) => !t.xtal_opcao);
  const nomesTidos = new Set(soTalentos.map(([, t]) => slug(t.nome)));
  const soltosTidos = new Set(soTalentos.map(([, t]) => solta(t.nome)));
  // Pré-requisito de cada talento, conferido uma vez
  const cache = new Map();
  const conferido = (t, naFicha = false, noNivel = 0) => {
    if (!conferir || !t.prerequisito) return { ok: true, falta: [], confira: [] };
    if (naFicha) return conferir(t.prerequisito, { naFicha, noNivel });
    if (t.categoria === "tormenta") return conferir(t.prerequisito, { daTormenta: true, noNivel });
    const chave = `${noNivel}|${t.prerequisito}`;
    if (!cache.has(chave)) cache.set(chave, conferir(t.prerequisito, { noNivel }));
    return cache.get(chave);
  };
  /** Confere como no nível em que a vaga foi ganha; `cedo`: hoje cumpre, naquele nível não. */
  const naVaga = (t, n, naFicha = false) => {
    const agora = conferido(t, naFicha);
    if (!n || n >= nivel) return { ...agora, cedo: false };
    const r = conferido(t, naFicha, n);
    return { ...r, cedo: r.ok === false && agora.ok !== false };
  };
  const atributos = lerJSON(system.xprog_atributos, {});
  let pendentes = 0;
  const vagasAbertas = [];
  const idsDasVagas = new Set();
  // Vagas que existem agora (raça trocada, nível menor: o talento fica na ficha, mas sem vaga)
  const deRaca = vagasDaRaca(system).map((v) => ({ ...v, opcoes: v.nomes?.map((n) => talentoNomeado(catalogo, n)).filter((t) => !nomesTidos.has(slug(t.nome))) }));
  const doDevoto = devotosComObrigacoes(system).map((id) => ({ id: `devoto-${id}`, tipo: "magia-poder",
    rotulo: "Devoto, obrigações do reino: talento de magia ou poder concedido" }));
  for (const v of [...deRaca, ...doDevoto]) idsDasVagas.add(v.id);
  for (let n = 1; n <= nivel; n++) for (const v of vagasDoNivel(n)) idsDasVagas.add(v.id);
  classes.forEach((c, i) => {
    if (i > 0 && c.dados?.categoria === "basica" && c.nivel >= 1) idsDasVagas.add(`c-${c.id}-adicional`);
    if (c.dados && c.nivel >= 20) idsDasVagas.add(`c-${c.id}-20`);
    c.opcoes = c.dados ? vagasDeOpcoes(catalogo, c.id, c.nivel, system.rep_talento) : [];
    for (const g of c.opcoes) for (const v of g.vagas) idsDasVagas.add(v.id);
  });
  // Talentos na ficha sem vaga (arrastados, digitados, dados pelo mestre): podem ocupar uma vaga que combine.
  const semVaga = talentos.filter(([, t]) => !t.xtal_concedido && String(t.nome ?? "").trim() && !idsDasVagas.has(t.xtal_vaga))
    .map(([linha, t]) => ({ linha, nome: t.nome, opcao: t.xtal_opcao || "", talento: t.xtal_opcao ? null : talentoDoCatalogo(catalogo, t.nome, system) }));

  const vaga = (v) => {
    let escolhido = porVaga.get(v.id) ?? null;
    // 20º nível: um dos três talentos da classe já na ficha (por qualquer caminho) ocupa a vaga.
    if (!escolhido && v.tipo === "vigesimo") {
      const ja = talentosDoVigesimo(catalogo, v.classe).find((t) => soltosTidos.has(solta(t.nome)));
      if (ja) {
        const [linha] = talentos.find(([, t]) => solta(t.nome) === solta(ja.nome));
        escolhido = { linha, nome: ja.nome };
      }
    }
    if (!escolhido && !v.opcional) { pendentes++; vagasAbertas.push(v); }
    const n = nivelDaVaga(v.id, system);
    const quando = (r) => `${r.falta.join(", ")}${r.cedo ? ` (este talento é do ${n}º nível)` : ""}`;
    const todas = escolhido ? [] : opcoesDaVaga(v, catalogo, conhecidas);
    const opcoes = todas
      .filter((t) => v.opcoes || t.repetivel || (!nomesTidos.has(slug(t.nome)) && !soltosTidos.has(solta(t.nome))))
      .map((t) => {
        const r = naVaga(t, n);
        return { id: t.id, nome: t.custo && v.lista?.reserva && !v.lista.custo ? `${t.nome} — custo ${t.custo}${t.variavel ? " ou mais" : ""}` : t.nome, grupo: t.grupo, prerequisito: t.prerequisito, bloqueado: r.ok === false,
          travado: r.ok === false && !mestre, falta: quando(r), confira: r.confira.join(", ") };
      });
    // Agrupadas para o <select> (optgroup); as bloqueadas por pré-requisito vão juntas no fim.
    const grupos = [];
    const bloqueadas = [];
    for (const o of opcoes) {
      if (o.bloqueado) { bloqueadas.push(o); continue; }
      let g = grupos.find((x) => x.grupo === o.grupo);
      if (!g) grupos.push(g = { grupo: o.grupo, opcoes: [] });
      g.opcoes.push(o);
    }
    // Já na ficha sem vaga: passa a ocupar esta
    const naFicha = escolhido ? [] : v.tipo === "opcao" ? semVaga.filter((x) => x.opcao.startsWith(`${v.lista.classe}:${v.lista.lista}:`) && cabeNaVaga(v.lista, v.nivel, opcaoPorId(catalogo, `opcao:${x.opcao}`))) : semVaga.filter((x) => !x.opcao && (v.opcoes && !v.nomes ? todas.some((t) => chaveAdicional(t.nome) === chaveAdicional(x.nome))
      : v.nomes ? v.nomes.some((n) => slug(n) === slug(x.nome)) : x.talento && todas.some((t) => t.id === x.talento.id)));
    const livres = [];
    for (const x of naFicha) {
      const r = x.talento ? naVaga(x.talento, n, true) : { cedo: false };
      const o = { id: `linha:${x.linha}`, nome: x.nome };
      if (r.cedo) bloqueadas.push({ ...o, grupo: "Já na ficha, sem vaga", prerequisito: x.talento.prerequisito, bloqueado: true, travado: !mestre, falta: quando(r) });
      else livres.push(o);
    }
    if (livres.length) grupos.unshift({ grupo: "Já na ficha, sem vaga", opcoes: livres });
    if (bloqueadas.length) grupos.push({ grupo: `Sem o pré-requisito (${bloqueadas.length})`, bloqueadas: true, opcoes: bloqueadas });
    const { opcoes: _prontas, lista: _lista, ...resto } = v;
    const disponiveis = livres.length + opcoes.filter((o) => !o.bloqueado).length;
    return { ...resto, escolhido, grupos, disponiveis, semOpcoes: !escolhido && !grupos.length };
  };

  const racial = deRaca.map(vaga);
  const devoto = doDevoto.map(vaga);
  const niveis = [];
  for (let n = 1; n <= nivel; n++) {
    const item = { nivel: n, vagas: vagasDoNivel(n).map(vaga), atributo: null };
    if (n % 2 === 0) {
      const escolhido = atributos[n] ?? "";
      if (!escolhido) pendentes++;
      const anterior = atributos[n - 2] ?? "";
      item.atributo = { escolhido, opcoes: ATRIBUTOS.map((a) => ({ id: a, bloqueado: a === anterior && n > 2 })) };
    }
    niveis.push(item);
  }

  const tidos = adicionaisTidos(system, classes);
  const resumoClasses = classes.map((c, indice) => {
    const vagas = [];
    // Multiclasse: classe básica que não é a primeira dá um dos seus talentos adicionais.
    if (indice > 0 && c.dados?.categoria === "basica" && c.nivel >= 1) {
      const todas = talentosAdicionaisDaClasse(c.dados.talentosAdicionais);
      const id = `c-${c.id}-adicional`;
      const treinada = (p) => !["atuacao", "conhecimento", "oficio"].includes(p.chave) && marcado(system[`${p.chave.replace(/-/g, "_")}_treinada`]);
      const opcoes = porVaga.has(id) ? [] : [...todas.filter((n) => !tidos.has(chaveAdicional(n))).map((n) => talentoAdicional(catalogo, c.dados, n)),
        ...periciasDeClasse(c.dados).filter((p) => !treinada(p)).map((p) => periciaDaMulticlasse(c.dados, p))];
      if (todas.length) {
        vagas.push(vaga({ id, tipo: "adicional", classe: c.id, opcoes,
          rotulo: `Multiclasse: um talento adicional ou uma perícia de ${c.dados.nome}` }));
      }
    }
    if (c.dados && c.nivel >= 20 && talentosDoVigesimo(catalogo, c.id).length) {
      const h = c.dados.habilidades.find((x) => x.talentoDoVigesimo);
      const nomes = talentosDoVigesimo(catalogo, c.id).map((t) => t.nome).join(", ");
      vagas.push(vaga({ id: `c-${c.id}-20`, tipo: "vigesimo", classe: c.id,
        rotulo: `${h ? `${h.nome}: t` : "T"}alento do 20º nível de ${c.dados.nome} (só um: ${nomes})` }));
    }
    // Golpes, posturas, gritos...: uma lista por tipo, com o texto de todas as opções para consulta
    const opcoes = c.opcoes.map(({ def, vagas: abertas }) => {
      const prontas = abertas.map(vaga);
      return { chave: `opcoes:${c.id}:${def.id}`, titulo: def.titulo, feitas: prontas.filter((v) => v.escolhido).length, total: def.livre ? 0 : prontas.length, vagas: prontas,
        textos: opcoesParaLer(catalogo, def) };
    });
    const ganhos = c.dados ? c.dados.tabela.filter((l) => l.nivel <= c.nivel && l.habilidades.length)
      .map((l) => ({ nivel: l.nivel, habilidades: l.habilidades.join(", "), extra: l.extra ?? "" })) : [];
    return { id: c.dados?.id ?? slug(c.nomeNaFicha), nome: c.dados?.nome ?? c.nomeNaFicha, nivel: c.nivel, conhecida: Boolean(c.dados), ganhos, vagas, opcoes,
      colunaExtra: c.dados?.colunaExtra ?? null };
  });

  // Talentos já na ficha que não cumprem o pré-requisito (ex.: atributo baixou, talento exigido saiu).
  // Vale o que a sincronização gravou (xtal_semprereq, conferido como mestre); linha que ainda não passou por ela
  // é conferida aqui.
  const avisos = [];
  if (conferir) {
    for (const [, t] of talentos) {
      if (t.xtal_concedido) continue;
      if (t.xtal_semprereq !== undefined) {
        if (String(t.xtal_semprereq).trim()) avisos.push({ nome: t.nome, falta: String(t.xtal_semprereq) });
        continue;
      }
      const c = regraDaLinha(catalogo, t, system);
      if (!c?.prerequisito) continue;
      const r = conferido(c, true);
      if (r.ok === false) avisos.push({ nome: t.nome, falta: r.falta.join(", ") });
    }
  }

  // Escolhidos numa vaga de nível baixo demais: só avisa, o talento continua valendo
  const cedoDemais = !conferir ? [] : talentos.flatMap(([, t]) => {
    const n = t.xtal_opcao || String(t.xtal_semprereq ?? "").trim() || !idsDasVagas.has(t.xtal_vaga) ? 0 : nivelDaVaga(t.xtal_vaga, system);
    const regra = n && regraDaLinha(catalogo, t, system);
    const r = regra?.prerequisito ? naVaga(regra, n, true) : null;
    return r?.cedo ? [{ nome: t.nome, nivel: n, falta: r.falta.join(", ") }] : [];
  });

  return { nivel, classes: resumoClasses, niveis: niveis.reverse(), pendentes, avisos, cedoDemais, racial, devoto,
    semVaga: semVaga.map((x) => x.nome), ganhos: nivel ? avisosDeGanho(vagasAbertas) : [] };
}

const opcoesParaLer = (catalogo, def) => (catalogo.opcoes?.[def.classe]?.[def.lista] ?? []).map((o) => ({ nome: o.nome,
  custo: o.custo ? `custo ${o.custo}${o.variavel ? " ou mais" : ""}` : "", prerequisito: o.prerequisito, texto: o.texto }));

const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";

/** O que o jogador ganhou e ainda não escolheu, para a faixa do topo da ficha: [{ onde, texto, passo }]; passo = o da aba Progressão (do 1º nível em diante). */
function avisosDeGanho(vagas) {
  const TEXTO = { geral: "talento (qualquer um)", "geral-raca": "talento (qualquer um, menos de classe)", combate: "talento de combate, magia, Tormenta ou poder concedido", pericia: "talento de perícia",
    classe: "talento de destino ou de classe", "so-combate": "talento de combate", tormenta: "talento da Tormenta", moreau: "talento Moreau",
    lista: "talento da lista da raça", "magia-poder": "talento de magia ou poder concedido", vigesimo: "talento do 20º nível", adicional: "talento adicional ou perícia" };
  const juntos = new Map();
  for (const v of vagas) {
    if (v.tipo === "opcao") {
      const chave = `${v.nivel}|${v.lista.classe}|${v.lista.id}`;
      if (!juntos.has(chave)) juntos.set(chave, { onde: `${v.nivel}º nível`, nivel: v.nivel, lista: v.lista, n: 0, passo: `classe:${v.lista.classe}` });
      juntos.get(chave).n++;
      continue;
    }
    const nivel = Number(/^n(\d+)-/.exec(v.id)?.[1]) || 0;
    const onde = nivel ? `${nivel}º nível` : v.id.startsWith("raca-") ? "Raça" : v.id.startsWith("devoto-") ? "Devoto" : v.tipo === "adicional" ? "Multiclasse" : "20º nível da classe";
    const tipo = v.tipo === "geral" && !ehDeNivel(v) ? "geral-raca" : v.tipo;
    const chave = `${onde}|${tipo}`;
    if (!juntos.has(chave)) juntos.set(chave, { onde, nivel, tipo, n: 0, passo: nivel ? "niveis" : v.classe ? `classe:${v.classe}` : v.id.startsWith("devoto-") ? "devoto" : "raca" });
    juntos.get(chave).n++;
  }
  return [...juntos.values()].sort((a, b) => a.nivel - b.nivel)
    .map(({ onde, tipo, n, lista, passo }) => ({ passo, ...(lista ? { onde: `${lista.titulo}, ${onde}`, texto: `escolha ${n} ${n > 1 ? lista.varios : lista.um}` } : ({ onde, texto: `escolha ${n} ${n > 1 ? TEXTO[tipo].replace(/^talento/, "talentos").replace("qualquer um", "quaisquer") : TEXTO[tipo]}` })) }));
}

/**
 * Vaga aberta que um talento arrastado para a ficha pode ocupar: primeiro as mais restritas (raça, multiclasse,
 * classe, perícia, combate) e só depois a de talento qualquer, da mais antiga para a mais nova. "" = nenhuma.
 */
export function vagaParaTalento(prog, catalogo, nome) {
  const alvos = new Set(talentosComONome(catalogo, nome).map((t) => t.id));
  const serve = (v) => !v.escolhido && v.grupos.some((g) => g.opcoes.some((o) => !o.travado && !String(o.id).startsWith("linha:")
    && (v.tipo === "lista" || v.tipo === "adicional" ? chaveAdicional(o.nome) === chaveAdicional(nome) : alvos.has(o.id))));
  const todas = [...(prog.racial ?? []), ...(prog.devoto ?? []), ...prog.classes.flatMap((c) => c.vagas), ...[...prog.niveis].reverse().flatMap((n) => n.vagas)];
  const abertas = todas.filter(serve);
  return (abertas.find((v) => v.tipo !== "geral") ?? abertas[0])?.id ?? "";
}

/** Linha de "Talentos & Habilidades" para um talento escolhido numa vaga. */
export function linhaDeTalento(talento, vagaId) {
  if (talento.categoria === "opcao") {
    return { nome: talento.nome, descricao: (talento.prerequisito ? `Pré-requisito: ${talento.prerequisito}\n` : "") + talento.descricao, xtal_vaga: vagaId, ...camposDaOpcao(talento) };
  }
  const pre = talento.prerequisito ? `Pré-requisito: ${talento.prerequisito}\n` : "";
  return {
    nome: talento.nome,
    tipo: talento.categoria === "classe" ? "Classe" : talento.categoria === "racial" ? "Racial" : "Talento",
    descricao: pre + String(talento.descricao ?? "").replace(/<[^>]+>/g, "\n").replace(/\n{2,}/g, "\n").trim(),
    xtal_vaga: vagaId
  };
}

const TEXTO_DAS_MAGIAS = /\n+Magias\n\* Tipo e níveis de magia:[\s\S]*?\* Preparação de Magia:[^\n]*/;

/**
 * Habilidades da tabela de cada classe até o nível atual: entram como linhas de "Talentos & Habilidades"
 * (tipo Classe, marcadas com xtal_concedido); as que passaram do nível saem. Os talentos bônus da primeira classe entram
 * do mesmo jeito ("bonus:<classe>:<talento>"). Com o índice das raças, entra também
 * uma linha com os traços da raça (visão, imunidades, magias... em texto). Devolve o update.
 */
export function sincronizacaoDeHabilidades(system, catalogo, { novoId, apagar }, { racas = null, mods = { con: 0, car: 0 } } = {}) {
  const desejadas = new Map();
  const raca = racas && racaDoIndice(racas, system.raca);
  if (raca?.tracos?.length) {
    desejadas.set(`raca:${chaveDaRaca(raca.nome)}:tracos`, { nome: `Traços de ${raca.nome}`, tipo: "Racial", texto: raca.tracos.map((t) => `• ${t}`).join("\n") });
  }
  for (const { chave, nome, texto } of talentosBonus(system, catalogo, classesDoPersonagem(system, catalogo)[0]?.dados)) {
    desejadas.set(chave, { nome, tipo: "Talento", texto });
  }
  for (const c of classesDoPersonagem(system, catalogo)) {
    if (!c.dados) continue;
    for (const l of c.dados.tabela) {
      if (l.nivel > c.nivel) continue;
      for (const nomeNaTabela of l.habilidades) {
        // "Ataque Furtivo Improvisado" também começa com "Ataque Furtivo": vale o nome mais comprido
        const maior = (serve) => c.dados.habilidades.filter((x) => x.nome && serve(x.nome)).sort((x, y) => y.nome.length - x.nome.length)[0];
        const h = maior((n) => nomeNaTabela.startsWith(n)) ?? maior((n) => slug(nomeNaTabela).startsWith(slug(n)));
        if (!h) continue;
        // Fica o nome da tabela do nível mais alto já alcançado ("Fúria 3/dia"); o nível é o primeiro em que veio.
        const chaveHab = `${c.id}:${h.id}`;
        const primeiro = desejadas.get(chaveHab)?.nivel ?? l.nivel;
        desejadas.set(chaveHab, { nome: nomeNaTabela, descricao: h.descricao, nivel: primeiro, classe: c.dados.nome });
      }
    }
  }
  // Ensinamentos do Monastério: o Monge conhece todos os que o nível permite
  const monge = classesDoPersonagem(system, catalogo).find((c) => c.id === "monge" && c.dados);
  for (const o of monge ? opcoesDaLista(catalogo, LISTAS.find((l) => l.id === "ensinamentos")) : []) {
    const desde = Number(/^(\d+)/.exec(o.prerequisito)?.[1]) || 1;
    if (monge.nivel >= desde) desejadas.set(o.id.slice(6), { nome: o.nome, descricao: o.descricao, nivel: desde, classe: monge.dados.nome, campos: { xtal_opcao: o.id.slice(6), xtal_custo: o.custo } });
  }
  const update = {};
  // Energia, rodadas de fúria e usos por dia: o máximo acompanha o nível (opcoes-de-classe.mjs)
  const classes = classesDoPersonagem(system, catalogo);
  const tidos = new Set(Object.values(system.rep_talento ?? {}).filter((t) => !t.xtal_opcao).map((t) => slug(t.nome)));
  const reserva = (chave, linha) => camposDaReserva(chave, linha, { nivel: classes.reduce((s, c) => s + c.nivel, 0), nivelClasse: classes.find((c) => c.id === chave.split(":")[0])?.nivel ?? 0,
    mods, tem: (t) => tidos.has(t), nivelEm: (id) => classes.find((c) => c.id === id)?.nivel ?? 0 });
  const existentes = new Map();
  // Técnica de 20º nível do Samurai escolhida numa vaga antiga: vai para a vaga do 20º nível
  const daVidencia = "op-samurai-tecnicas-20-1";
  let videnciaLivre = !Object.values(system.rep_talento ?? {}).some((t) => t.xtal_vaga === daVidencia);
  for (const [id, t] of Object.entries(system.rep_talento ?? {})) {
    if (videnciaLivre && /^op-samurai-tecnicas-/.test(t.xtal_vaga ?? "") && /^20º/.test(opcaoPorId(catalogo, t.xtal_opcao)?.prerequisito ?? "")) {
      update[`system.rep_talento.${id}.xtal_vaga`] = daVidencia;
      videnciaLivre = false;
    }
    // Talento com usos por dia que a janela Lançar desconta
    if (!t.xtal_concedido && !t.xtal_opcao) {
      for (const [campo, valor] of Object.entries(reserva(`talento:${slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " "))}`, t))) update[`system.rep_talento.${id}.${campo}`] = valor;
    }
    // Postura com rodadas por dia (Espírito Tenaz)
    if (t.xtal_opcao) for (const [campo, valor] of Object.entries(reserva(t.xtal_opcao, t))) update[`system.rep_talento.${id}.${campo}`] = valor;
    // Técnicas do Samurai escolhidas antes de terem custo: todas custam 1
    if (/^samurai:tecnicas-do-bushido:/.test(t.xtal_opcao ?? "") && !Number(t.xtal_custo)) update[`system.rep_talento.${id}.xtal_custo`] = 1;
    if (!t.xtal_concedido || (!racas && t.xtal_concedido.startsWith("raca:"))) continue;
    if (!desejadas.has(t.xtal_concedido) || existentes.has(t.xtal_concedido)) Object.assign(update, apagar("system.rep_talento", id));
    else {
      existentes.set(t.xtal_concedido, id);
      const d = desejadas.get(t.xtal_concedido);
      if (t.nome !== d.nome) update[`system.rep_talento.${id}.nome`] = d.nome;
      // Entrou sem texto (o compêndio ainda não tinha): recebe o de agora
      if (d.descricao && String(t.descricao ?? "").trim() === `${d.classe}, ${d.nivel}º nível.`) update[`system.rep_talento.${id}.descricao`] = `${d.classe}, ${d.nivel}º nível.\n${d.descricao}`;
      // Cruzado e Ranger: o texto das magias vinha dentro desta habilidade; agora é a habilidade Magias
      if (/^(cruzado:devoto|ranger:sentido-agucado)$/.test(t.xtal_concedido) && TEXTO_DAS_MAGIAS.test(t.descricao ?? "")) {
        update[`system.rep_talento.${id}.descricao`] = t.descricao.replace(TEXTO_DAS_MAGIAS, "");
      }
      for (const [campo, valor] of Object.entries(reserva(t.xtal_concedido, t))) update[`system.rep_talento.${id}.${campo}`] = valor;
    }
  }
  let ordem = Math.max(0, ...Object.values(system.rep_talento ?? {}).map((t) => Number(t.ordem) || 0));
  for (const [chave, d] of desejadas) {
    if (existentes.has(chave)) continue;
    update[`system.rep_talento.${novoId()}`] = {
      nome: d.nome, tipo: d.tipo ?? "Classe", descricao: d.texto ?? `${d.classe}, ${d.nivel}º nível.\n${d.descricao}`,
      xtal_concedido: chave, ordem: ++ordem, ...d.campos, ...reserva(chave, {})
    };
  }
  return update;
}

/**
 * Aba Habilidades em quatro grupos: traços da raça, habilidades de classe (concedidas pelo nível), talentos de classe
 * (tipo "Classe" escolhidos) e os demais talentos (gerais, raciais, outros).
 * @param {Array<{id, v}>} linhas  reps.talento de FichaRoll20.paraTemplate
 */
export function gruposDeTalentos(linhas = [], { catalogo = null, avisos = [] } = {}) {
  const grupos = { raca: [], bonus: [], habilidades: [], opcoes: [], classe: [], gerais: [] };
  const semPre = new Map(avisos.map((x) => [x.nome, x.falta]));
  for (const l of linhas) {
    const item = { ...l, aviso: semPre.get(l.v.nome) ?? "" };
    if (String(l.v.xtal_concedido ?? "").startsWith("raca:")) grupos.raca.push(item);
    else if (/^bonus:/.test(l.v.xtal_concedido ?? "") || /^c-.+-adicional$/.test(l.v.xtal_vaga ?? "")) grupos.bonus.push(item);
    else if (l.v.xtal_opcao) grupos.opcoes.push(item);
    else if (l.v.xtal_concedido) grupos.habilidades.push(item);
    else if (l.v.tipo === "Classe") grupos.classe.push(item);
    else grupos.gerais.push(item);
  }
  // Golpes, posturas, gritos...: juntos por lista, com o título dela
  const listaDe = (l) => LISTAS.findIndex((d) => String(l.v.xtal_opcao).startsWith(`${d.classe}:${d.lista}:`));
  grupos.opcoes = grupos.opcoes.map((l, i) => ({ l, i, k: listaDe(l) })).sort((x, y) => x.k - y.k || x.i - y.i)
    .map(({ l, k }, i, todas) => ({ ...l, cabecalho: k !== todas[i - 1]?.k ? LISTAS[k]?.titulo ?? "Outras" : "" }));
  // Talentos gerais por família (Combate, Perícia, Magia...), na ordem do compêndio; os de fora do compêndio no fim.
  if (catalogo) {
    const ordem = FAMILIAS.map(([, rotulo]) => rotulo);
    const familia = (l) => {
      const t = talentoDoCatalogo(catalogo, l.v.nome);
      return t ? (FAMILIAS.find(([g]) => g === t.grupo)?.[1] ?? t.grupo) : "Outros";
    };
    const comFamilia = grupos.gerais.map((l, i) => ({ l, f: familia(l), i }));
    comFamilia.sort((x, y) => (ordem.indexOf(x.f) + 1 || 99) - (ordem.indexOf(y.f) + 1 || 99) || x.i - y.i);
    let anterior = null;
    grupos.gerais = comFamilia.map(({ l, f }) => {
      const cabecalho = f !== anterior ? f : "";
      anterior = f;
      return { ...l, cabecalho };
    });
  }
  return grupos;
}

/** Famílias de talentos (grupo do compêndio → subtítulo na aba Habilidades), na ordem em que aparecem. */
const FAMILIAS = [
  ["Talentos de Combate", "Combate"], ["Talentos de Perícia", "Perícia"], ["Talentos de Magia", "Magia"],
  ["Metamágicos", "Metamágicos"], ["Talentos de Destino", "Destino"], ["Talentos de Poder Concedido", "Poder Concedido"],
  ["Talentos da Tormenta", "Tormenta"], ["Talentos Raciais", "Raciais"], ["Talentos Moreau", "Moreau"]
];
