/**
 * Progressão do personagem (aba Progressão): vagas de talento por nível e habilidades de classe.
 *
 * Regras (compêndio original, página Personagem):
 * - um talento no 1º nível e em todo nível ímpar; no 1º nível, mais um talento qualquer;
 * - 4º e 12º: talento de combate, magia, Tormenta ou poder concedido;
 * - 6º e 14º: talento de perícia;
 * - 4º, 8º, 12º e 16º: talento de destino ou de classe;
 * - níveis pares: +1 em um atributo (não o mesmo do nível par anterior);
 * - talentos de classe têm faixas (4º, 8º, 12º, 16º e 20º nível NA CLASSE);
 * - no 20º nível da classe, um talento entre os três da faixa do 20º daquela classe: só um dos três;
 * - multiclasse: ao entrar numa nova classe básica, um dos talentos adicionais dela (Usar Armas Marciais,
 *   Resistência Aprimorada (Reflexo)...); a primeira classe dá todos;
 * - pré-requisitos (module/roll20/prerequisitos.mjs, recebido como `conferir`): talento sem o pré-requisito fica
 *   bloqueado na lista da vaga (com o que falta) para o jogador; o mestre pode escolhê-lo mesmo assim. Os que dependem
 *   do mestre ficam liberados com "confira".
 * As habilidades da tabela da classe entram sozinhas na ficha conforme o nível da classe.
 *
 * Puro (testável em Node).
 */

export const slug = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/\(.*?\)/g, (m) => m.slice(1, -1)).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const CATEGORIAS = {
  "Talentos de Combate": "combate", "Talentos de Perícia": "pericia", "Talentos de Magia": "magia",
  "Metamágicos": "magia", "Talentos de Destino": "destino", "Talentos de Poder Concedido": "poder",
  "Talentos da Tormenta": "tormenta", "Talentos Raciais": "racial", "Talentos Moreau": "racial"
};
export const ATRIBUTOS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];

/** Catálogo a partir de data/talentos.json (formato de item) e data/classes-progressao.json. */
export function montarCatalogo(talentosItens, classes) {
  const talentos = talentosItens.map((t) => ({
    id: `geral:${slug(t.name)}`,
    nome: t.name,
    grupo: t.system?.grupo ?? "",
    categoria: CATEGORIAS[t.system?.grupo] ?? "outros",
    prerequisito: t.system?.prerequisitos ?? "",
    descricao: t.system?.descricao ?? ""
  }));
  for (const c of classes) {
    for (const t of c.talentos) {
      talentos.push({
        id: `classe:${c.id}:${slug(t.nome)}`, nome: t.nome, grupo: `Talentos de ${c.nome}`, categoria: "classe",
        classe: c.id, faixa: t.nivel, prerequisito: t.prerequisito, descricao: t.descricao
      });
    }
  }
  return { talentos, classes, porId: new Map(talentos.map((t) => [t.id, t])) };
}

/** Classe do catálogo para uma linha de "Informação de Classe" (pelo nome). */
export function classeDaLinha(catalogo, nome) {
  const s = slug(nome);
  if (!s) return null;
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

/** Talentos que podem ocupar uma vaga. */
function opcoesDaVaga(vaga, catalogo, classesDoPersonagem) {
  const gerais = catalogo.talentos.filter((t) => t.categoria !== "classe");
  if (vaga.opcoes) return vaga.opcoes;
  switch (vaga.tipo) {
    case "geral": return gerais;
    case "combate": return gerais.filter((t) => ["combate", "magia", "tormenta", "poder"].includes(t.categoria));
    case "pericia": return gerais.filter((t) => t.categoria === "pericia");
    case "classe": return [
      ...gerais.filter((t) => t.categoria === "destino"),
      ...catalogo.talentos.filter((t) => t.categoria === "classe" && t.faixa < 20
        && classesDoPersonagem.some((c) => c.id === t.classe && c.nivel >= t.faixa))
    ];
    case "vigesimo": return talentosDoVigesimo(catalogo, vaga.classe);
    default: return [];
  }
}

/** Os três talentos da faixa do 20º nível de uma classe. */
export const talentosDoVigesimo = (catalogo, classeId) =>
  catalogo.talentos.filter((t) => t.categoria === "classe" && t.classe === classeId && t.faixa === 20);

/** Chave de nome tolerante a gênero/plural ("Fintar Aprimorado" = "Fintar Aprimorada"). */
const solta = (nome) => slug(String(nome ?? "").replace(/\(.*?\)/g, " ")).split("-")
  .map((w) => (w.length > 4 ? w.replace(/[ao]s?$/, "") : w)).join("-");

/** Talento do catálogo pelo nome de uma linha da ficha (sem o que está entre parênteses). */
export function talentoDoCatalogo(catalogo, nome) {
  const s = solta(nome);
  return s ? catalogo.talentos.find((t) => solta(t.nome) === s) ?? null : null;
}

/**
 * Pode adicionar este talento à ficha? (arrastar do compêndio, vaga da Progressão)
 * - só um dos três talentos do 20º nível de cada classe;
 * - pré-requisitos (conferir → module/roll20/prerequisitos.mjs).
 * @returns {{ok: boolean, motivo: string, confira: string[]}}
 */
export function podeAdicionarTalento(system, catalogo, nome, conferir = null) {
  const talento = talentoDoCatalogo(catalogo, nome);
  if (!talento) return { ok: true, motivo: "", confira: [] };
  if (talento.categoria === "classe" && talento.faixa === 20) {
    const tidos = new Set(Object.values(system.rep_talento ?? {}).map((t) => solta(t.nome)));
    const outro = talentosDoVigesimo(catalogo, talento.classe).find((t) => t.id !== talento.id && tidos.has(solta(t.nome)));
    if (outro) return { ok: false, motivo: `só um talento do 20º nível por classe (já tem ${outro.nome})`, confira: [] };
  }
  if (!conferir || !talento.prerequisito) return { ok: true, motivo: "", confira: [] };
  const r = conferir(talento.prerequisito);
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

/** Talento adicional como opção de vaga (descrição e pré-requisito do talento do compêndio com o mesmo nome). */
function talentoAdicional(catalogo, classe, nome) {
  const base = talentoDoCatalogo(catalogo, nome);
  return {
    id: `adicional:${classe.id}:${slug(nome)}`, nome, grupo: `Talentos adicionais de ${classe.nome}`,
    categoria: base?.categoria ?? "outros", prerequisito: base?.prerequisito ?? "", descricao: base?.descricao ?? ""
  };
}

/** Talento do catálogo pelo id (inclui os talentos adicionais de classe, "adicional:<classe>:<nome>"). */
export function talentoPorId(catalogo, id) {
  if (catalogo.porId.has(id)) return catalogo.porId.get(id);
  const m = /^adicional:([^:]+):(.+)$/.exec(String(id ?? ""));
  const classe = m && catalogo.classes.find((c) => c.id === m[1]);
  if (!classe) return null;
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
  const nomesTidos = new Set(talentos.map(([, t]) => slug(t.nome)));
  const soltosTidos = new Set(talentos.map(([, t]) => solta(t.nome)));
  // Pré-requisito de cada talento, conferido uma vez
  const cache = new Map();
  const conferido = (t) => {
    if (!conferir || !t.prerequisito) return { ok: true, falta: [], confira: [] };
    if (!cache.has(t.prerequisito)) cache.set(t.prerequisito, conferir(t.prerequisito));
    return cache.get(t.prerequisito);
  };
  const atributos = lerJSON(system.xprog_atributos, {});
  let pendentes = 0;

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
    if (!escolhido) pendentes++;
    const opcoes = escolhido ? [] : opcoesDaVaga(v, catalogo, conhecidas)
      .filter((t) => v.opcoes || (!nomesTidos.has(slug(t.nome)) && !soltosTidos.has(solta(t.nome))))
      .map((t) => {
        const r = conferido(t);
        return { id: t.id, nome: t.nome, grupo: t.grupo, prerequisito: t.prerequisito, bloqueado: r.ok === false,
          travado: r.ok === false && !mestre, falta: r.falta.join(", "), confira: r.confira.join(", ") };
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
    if (bloqueadas.length) grupos.push({ grupo: `Sem o pré-requisito (${bloqueadas.length})`, bloqueadas: true, opcoes: bloqueadas });
    const { opcoes: _prontas, ...resto } = v;
    return { ...resto, escolhido, grupos, semOpcoes: !escolhido && !opcoes.some((o) => !o.travado) };
  };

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
      const opcoes = porVaga.has(id) ? [] : todas.filter((n) => !tidos.has(chaveAdicional(n))).map((n) => talentoAdicional(catalogo, c.dados, n));
      if (todas.length) {
        vagas.push(vaga({ id, tipo: "adicional", classe: c.id, opcoes,
          rotulo: `Multiclasse: um talento adicional de ${c.dados.nome}` }));
      }
    }
    if (c.dados && c.nivel >= 20 && talentosDoVigesimo(catalogo, c.id).length) {
      const h = c.dados.habilidades.find((x) => x.talentoDoVigesimo);
      const nomes = talentosDoVigesimo(catalogo, c.id).map((t) => t.nome).join(", ");
      vagas.push(vaga({ id: `c-${c.id}-20`, tipo: "vigesimo", classe: c.id,
        rotulo: `${h ? `${h.nome}: t` : "T"}alento do 20º nível de ${c.dados.nome} (só um: ${nomes})` }));
    }
    const ganhos = c.dados ? c.dados.tabela.filter((l) => l.nivel <= c.nivel && l.habilidades.length)
      .map((l) => ({ nivel: l.nivel, habilidades: l.habilidades.join(", "), extra: l.extra ?? "" })) : [];
    return { nome: c.dados?.nome ?? c.nomeNaFicha, nivel: c.nivel, conhecida: Boolean(c.dados), ganhos, vagas,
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
      const c = talentoDoCatalogo(catalogo, t.nome);
      if (!c?.prerequisito) continue;
      const r = conferido(c);
      if (r.ok === false) avisos.push({ nome: t.nome, falta: r.falta.join(", ") });
    }
  }

  return { nivel, classes: resumoClasses, niveis: niveis.reverse(), pendentes, avisos };
}

/** Linha de "Talentos & Habilidades" para um talento escolhido numa vaga. */
export function linhaDeTalento(talento, vagaId) {
  const pre = talento.prerequisito ? `Pré-requisito: ${talento.prerequisito}\n` : "";
  return {
    nome: talento.nome,
    tipo: talento.categoria === "classe" ? "Classe" : talento.categoria === "racial" ? "Racial" : "Talento",
    descricao: pre + String(talento.descricao ?? "").replace(/<[^>]+>/g, "\n").replace(/\n{2,}/g, "\n").trim(),
    xtal_vaga: vagaId
  };
}

/**
 * Habilidades da tabela de cada classe até o nível atual: entram como linhas de "Talentos & Habilidades"
 * (tipo Classe, marcadas com xtal_concedido); as que passaram do nível saem. Devolve o update.
 */
export function sincronizacaoDeHabilidades(system, catalogo, { novoId, apagar }) {
  const desejadas = new Map();
  for (const c of classesDoPersonagem(system, catalogo)) {
    if (!c.dados) continue;
    for (const l of c.dados.tabela) {
      if (l.nivel > c.nivel) continue;
      for (const nomeNaTabela of l.habilidades) {
        const h = c.dados.habilidades.find((x) => x.nome && nomeNaTabela.startsWith(x.nome))
          ?? c.dados.habilidades.find((x) => slug(nomeNaTabela).startsWith(slug(x.nome)));
        if (!h) continue;
        // Fica o nome da tabela do nível mais alto já alcançado ("Fúria 3/dia"); o nível é o primeiro em que veio.
        const chaveHab = `${c.id}:${h.id}`;
        const primeiro = desejadas.get(chaveHab)?.nivel ?? l.nivel;
        desejadas.set(chaveHab, { nome: nomeNaTabela, descricao: h.descricao, nivel: primeiro, classe: c.dados.nome });
      }
    }
  }
  const update = {};
  const existentes = new Map();
  for (const [id, t] of Object.entries(system.rep_talento ?? {})) {
    if (!t.xtal_concedido) continue;
    if (!desejadas.has(t.xtal_concedido) || existentes.has(t.xtal_concedido)) Object.assign(update, apagar("system.rep_talento", id));
    else {
      existentes.set(t.xtal_concedido, id);
      const d = desejadas.get(t.xtal_concedido);
      if (t.nome !== d.nome) update[`system.rep_talento.${id}.nome`] = d.nome;
    }
  }
  let ordem = Math.max(0, ...Object.values(system.rep_talento ?? {}).map((t) => Number(t.ordem) || 0));
  for (const [chave, d] of desejadas) {
    if (existentes.has(chave)) continue;
    update[`system.rep_talento.${novoId()}`] = {
      nome: d.nome, tipo: "Classe", descricao: `${d.classe}, ${d.nivel}º nível.\n${d.descricao}`,
      xtal_concedido: chave, ordem: ++ordem
    };
  }
  return update;
}

/**
 * Aba Habilidades em três grupos: habilidades de classe (concedidas pelo nível), talentos de classe
 * (tipo "Classe" escolhidos) e os demais talentos (gerais, raciais, outros).
 * @param {Array<{id, v}>} linhas  reps.talento de FichaRoll20.paraTemplate
 */
export function gruposDeTalentos(linhas = [], { catalogo = null, avisos = [] } = {}) {
  const grupos = { habilidades: [], classe: [], gerais: [] };
  const semPre = new Map(avisos.map((x) => [x.nome, x.falta]));
  for (const l of linhas) {
    const item = { ...l, aviso: semPre.get(l.v.nome) ?? "" };
    if (l.v.xtal_concedido) grupos.habilidades.push(item);
    else if (l.v.tipo === "Classe") grupos.classe.push(item);
    else grupos.gerais.push(item);
  }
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
