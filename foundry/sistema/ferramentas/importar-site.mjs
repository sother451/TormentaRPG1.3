/**
 * Traz os dados do site (a wiki, fonte mais correta das regras) para os compêndios do Foundry (data/*.json).
 *
 *   node ferramentas/importar-site.mjs [ref]      ref do git; padrão origin/main (a versão publicada)
 *
 * Lê src/data do site nesse ref, sem usar a pasta de trabalho. Os sourceId são os ids do site: enquanto não mudam lá, os _id dos compêndios
 * e os links continuam valendo. O que só existe no Foundry (tipo de ataque, BBA, PV, PM) fica como está.
 * Depois: node ferramentas/montar-pacotes.mjs
 *
 * Magias: as versões mais fortes (Aprimorar) ficam dentro da magia base, no texto e em data/magias-indice.json
 * (campo "versoes"), de onde a ficha tira a escolha ao lançar. Como no site, magia com círculo diferente em cada
 * lista aparece nos dois níveis com o mesmo nome (Antipatia, 8º e 9º); no índice, "Antipatia (Arcana)" e "Antipatia (Divina)".
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import module from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { aprimorarDaMagia, danoDaMagia } from "./enriquecer-magias.mjs";
import { linhaDeItem, textoDaMagia } from "../module/roll20/do-item.mjs";

const RAIZ = path.resolve(import.meta.dirname, "..");
const ref = process.argv[2] ?? "origin/main";

/* -------------------------------------------------------------------------------------------- */
/*  Leitura do site                                                                               */
/* -------------------------------------------------------------------------------------------- */

const repositorio = execFileSync("git", ["-C", RAIZ, "rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const git = (...args) => execFileSync("git", ["-C", repositorio, ...args], { maxBuffer: 1 << 28 });
const versao = git("rev-parse", "--short", ref).toString().trim();
const temporaria = fs.mkdtempSync(path.join(os.tmpdir(), "tormenta-site-"));
for (const arquivo of git("ls-tree", "-r", "-z", "--name-only", ref, "src/data").toString().split("\0").filter(Boolean)) {
  const destino = path.join(temporaria, arquivo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, git("show", `${ref}:${arquivo}`));
}

// O site é montado pelo Vite: imports sem extensão, "?raw", JSON e import.meta.glob.
module.registerHooks({
  resolve(especificador, contexto, seguinte) {
    if (especificador.startsWith(".") && contexto.parentURL?.includes("tormenta-site-")) {
      const [caminho, consulta] = especificador.split("?");
      const base = fileURLToPath(new URL(caminho, contexto.parentURL));
      const achado = [base, `${base}.ts`, path.join(base, "index.ts")].find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
      if (achado) return { url: pathToFileURL(achado).href + (consulta ? `?${consulta}` : ""), format: "module", shortCircuit: true };
    }
    return seguinte(especificador, contexto);
  },
  load(url, contexto, seguinte) {
    if (!url.includes("tormenta-site-")) return seguinte(url, contexto);
    const texto = fs.readFileSync(fileURLToPath(url.split("?")[0]), "utf8");
    if (url.endsWith("?raw")) return { format: "module", shortCircuit: true, source: `export default ${JSON.stringify(texto)}` };
    if (url.endsWith(".json")) return { format: "module", shortCircuit: true, source: `export default ${texto}` };
    const js = module.stripTypeScriptTypes(texto, { mode: "transform" });
    return { format: "module", shortCircuit: true, source: js.replace(/import\.meta\.glob/g, "(() => ({}))") };
  }
});
const doSite = (arquivo) => import(pathToFileURL(path.join(temporaria, "src", "data", `${arquivo}.ts`)).href);

const { spellViews, spellClasses } = await doSite("magias-view");
const { talents } = await doSite("talentos");
const { races } = await doSite("racas");
const { conditions } = await doSite("condicoes");
const { devoteeRealms } = await doSite("devoto-reinos");
const { classDetails } = await doSite("class-details/index");
const { weapons, technologicalWeapons, ammunition } = await doSite("equipamentos/armas");
const { armors, specialMaterials } = await doSite("equipamentos/armaduras");
const { armorNotes, weaponNotes, technologicalNotes } = await doSite("equipamentos/notas");
const { magicItemsCatalog } = await doSite("equipamentos/cardapio-itens-magicos");
const forja = { ...await doSite("equipamentos/forja"), ...await doSite("equipamentos/itens-magicos") };
fs.rmSync(temporaria, { recursive: true, force: true });

/* -------------------------------------------------------------------------------------------- */
/*  Ajuda                                                                                         */
/* -------------------------------------------------------------------------------------------- */

const ler = (nome) => JSON.parse(fs.readFileSync(path.join(RAIZ, "data", `${nome}.json`), "utf8"));
const gravar = (nome, dados, fim = "") => fs.writeFileSync(path.join(RAIZ, "data", `${nome}.json`), JSON.stringify(dados) + fim, "utf8");
const slug = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const p = (t) => `<p>${esc(String(t).trim())}</p>`;
const campo = (rotulo, valor) => (valor === undefined || valor === null || valor === "" ? "" : `<p><strong>${esc(rotulo)}:</strong> ${esc(valor)}</p>`);

/** Parágrafos do site: linhas com "* " viram lista. */
function paragrafos(linhas) {
  let html = "", lista = [];
  const fechar = () => { if (lista.length) html += `<ul>${lista.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`; lista = []; };
  for (const linha of linhas.map((l) => String(l).trim()).filter(Boolean)) {
    if (/^\*\s/.test(linha)) lista.push(linha.replace(/^\*\s+/, ""));
    else { fechar(); html += p(linha); }
  }
  fechar();
  return html;
}
const tabela = (cabecalhos, linhas) =>
  `<table>${cabecalhos?.length ? `<thead><tr>${cabecalhos.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>` : ""}`
  + `<tbody>${linhas.map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

const flagsDe = (sourceId, extra = {}) => ({ tormenta13: { source: "tormenta-1.3", sourceId, rulesVersion: "1.3", ...extra } });
const porSourceId = (nome) => new Map(ler(nome).map((i) => [i.flags.tormenta13.sourceId, i]));
const resumo = [];
function salvar(nome, itens) {
  const antes = new Set(ler(nome).map((i) => i.flags.tormenta13.sourceId));
  const depois = new Set(itens.map((i) => i.flags.tormenta13.sourceId));
  resumo.push(`${nome}: ${itens.length} (${[...depois].filter((i) => !antes.has(i)).length} novos, ${[...antes].filter((i) => !depois.has(i)).length} retirados)`);
  gravar(nome, itens);
}
/** Peso em kg: "0,5Kg" → 0.5; "250g (2 Kg)" → 0.25. */
function quilos(texto) {
  const m = /(\d+(?:[.,]\d+)?)\s*(k?g)?/i.exec(String(texto ?? ""));
  if (!m) return 0;
  const valor = Number(m[1].replace(",", "."));
  return (m[2] ?? "").toLowerCase() === "g" ? valor / 1000 : valor;
}
const inteiro = (t, padrao) => (/^[+-]?\d+$/.test(String(t ?? "").trim()) ? Number(t) : padrao);

/* -------------------------------------------------------------------------------------------- */
/*  Magias                                                                                        */
/* -------------------------------------------------------------------------------------------- */

const NOME_DA_LISTA = { arcana: "Arcana", divina: "Divina" };
const rotuloDaClasse = new Map(spellClasses.map((c) => [c.value, c.label]));
const DE_UMA_LISTA = { arcana: ["mago", "feiticeiro"], divina: ["clerigo", "abencoado", "druida", "paladino", "ranger"] };
const NO_CAMPO = new Set(["Tempo de Execução", "Alcance", "Duração", "Duração original", "Teste de Resistência"]);
const ehAlvo = (nome) => /^(Alvo|Área|Efeito)/.test(nome);

/**
 * Versões da magia que se lança pagando mais PM: { nome, pm, dano, cura, listas? }.
 * "listas" ({ Arcana: 3, Divina: 4 }) só quando o custo muda, ou a versão só existe, em uma das listas da magia.
 */
function versoesDaMagia(m, listas, circulo) {
  const versoes = m.upgrades.filter((u) => listas.some((l) => u.levels[l] !== undefined)).map((u) => {
    const custos = listas.filter((l) => u.levels[l] !== undefined).map((l) => [NOME_DA_LISTA[l], u.levels[l]]);
    const pm = Math.min(...custos.map(([, n]) => n));
    const iguais = custos.length === listas.length && custos.every(([, n]) => n === pm);
    return { nome: u.name, pm, ...danoDaMagia(u.paragraphs.join(" ")), ...(iguais ? {} : { listas: Object.fromEntries(custos) }) };
  });
  // Tabela "escolha a versão" (Invocar Monstro I a IX, Espírito Animal...)
  if (m.versions?.kind === "escolha") {
    const coluna = (nome) => m.versions.headers.indexOf(nome);
    for (const linha of m.versions.rows) {
      const pm = Number(linha[coluna("Nível")]);
      if (pm === circulo) continue;
      const formula = coluna("Dano") >= 0 ? /\d+d\d+(?:\+\d+)?/.exec(linha[coluna("Dano")])?.[0] : "";
      versoes.push({ nome: `${m.name} ${linha[0].replace(/^Em /, "em ")}`, pm, dano: formula ?? "", cura: false });
    }
  }
  versoes.push(...passosDoAprimorar(m, circulo, listas));
  return versoes.sort((a, b) => a.pm - b.pm);
}

/** Tabela "Dardos por PM" (Mísseis Mágicos): PM | Dardos | Dano de cada um | Todos no mesmo alvo. */
const tabelaPorPM = (m) => (m.versions?.headers[0] === "PM" ? m.versions.rows.map(([pm, dardos, cada, todos]) => ({
  nome: `${m.name}${Number(pm) >= 5 ? " Supremo" : Number(pm) >= 3 ? " Maior" : ""}`,
  pm: Number(pm), dano: todos, cura: false, efeito: `${dardos} dardos de ${cada} cada`
})) : null);

/** Tabela "Versão | Nível | ..." de magias que eram separadas (Combustão, 2; Combustão em Massa, 3). */
const temTabelaDeVersoes = (m) => m.versions?.kind === "aprimorar" && m.versions.headers[1] === "Nível";

/**
 * Regra da mesa: a versão mais forte custa o nível dela em PM, sem somar ao custo da magia base (Combustão 2 PM,
 * Combustão em Massa 3 PM). "3 arcana, 4 divina" vira { Arcana: 3, Divina: 4 }.
 */
function versoesDaTabela(m, listas) {
  const [, , ...colunas] = m.versions.headers;
  return m.versions.rows.slice(1).flatMap(([rotulo, nivel, ...valores]) => {
    const porLista = Object.fromEntries([...nivel.matchAll(/(\d+)\s*(arcana|divina)/g)]
      .filter(([, , l]) => listas.includes(l)).map(([, n, l]) => [NOME_DA_LISTA[l], Number(n)]));
    const temLista = /arcana|divina/.test(nivel);
    if (temLista && !Object.keys(porLista).length) return [];
    const nome = / Leves$/.test(m.name) ? m.name.replace(/Leves$/, rotulo) : `${m.name} ${rotulo.replace(/^Em /, "em ")}`;
    const ehDano = (c) => /^(Dano|PV recuperados)$/.test(c);
    const dano = valores[colunas.findIndex(ehDano)] ?? "";
    const efeito = colunas.map((c, n) => (ehDano(c) ? "" : `${c}: ${valores[n]}`)).filter(Boolean).join(", ");
    return [{ nome, pm: temLista ? Math.min(...Object.values(porLista)) : Number(nivel), dano, cura: colunas.includes("PV recuperados"),
      ...(efeito ? { efeito } : {}), ...(temLista ? { listas: porLista } : {}) }];
  });
}

/**
 * Opções de Aprimorar que não são versões com nome próprio: { nome, pm (total), dano, cura, efeito }.
 * Só somam PM as magias sem tabela de versões ("+2 PM: o bônus aumenta em +1") e os Mísseis Mágicos (tabela por PM).
 * Versão em massa soma o Aprimorar da magia (Aumentar Pessoa em Massa, 4 + 4 PM).
 */
function passosDoAprimorar(m, circulo, listas) {
  const porPM = tabelaPorPM(m);
  if (porPM) return porPM.filter((o) => o.pm !== circulo);
  if (temTabelaDeVersoes(m)) return versoesDaTabela(m, listas);
  const passo = m.upgrade && m.versions?.kind !== "escolha" ? aprimorarDaMagia(`Aprimorar (${m.upgrade.cost})`) : 0;
  // O Aprimorar já é uma versão com nome (Toque Chocante +2 PM = Toque Chocante Maior, 3 PM).
  if (!passo || m.upgrades.some((u) => !/em massa$/i.test(u.name) && Object.values(u.levels).includes(circulo + passo))) return [];
  const gerar = (nome, base) => {
    const saida = [];
    for (let n = 1; base + n * passo <= 9; n++) saida.push({ nome, pm: base + n * passo, dano: "", cura: false, efeito: `aprimorada ${n}×` });
    return saida;
  };
  return [...gerar(m.name, circulo), ...m.upgrades.filter((u) => /em massa$/i.test(u.name)).flatMap((u) => gerar(u.name, Math.min(...Object.values(u.levels))))];
}

/** Parágrafos que o site partiu no meio da frase ("... pontos de dano de" / "Constituição por rodada") viram um só. */
function juntarPartidos(linhas) {
  const saida = [];
  for (const linha of linhas) {
    const antes = saida.at(-1);
    const continua = antes && !/^\*\s/.test(linha) && !/[.!?:;…]["”)]?$/.test(antes.trim())
      && (/\s(?:de|do|da|um|uma|o|a|e|ou|em|com|para|por)$/i.test(antes.trim()) || /^[—a-zà-ú]/.test(linha.trim()));
    if (continua) saida[saida.length - 1] = `${antes.trim()} ${linha.trim()}`;
    else saida.push(linha);
  }
  return saida;
}

function descricaoDaMagia(m, listas) {
  const u = m.upgrade;
  const v = m.versions;
  return [
    paragrafos(juntarPartidos(m.paragraphs)),
    ...m.facts.filter(([nome]) => !NO_CAMPO.has(nome) && !ehAlvo(nome)).map(([nome, valor]) => campo(nome, valor)),
    m.note ? campo("Regra do 1.3", m.note) : "",
    // Com tabela de versões, o custo é o nível de cada uma: o "+X PM" do texto não se aplica.
    u && !temTabelaDeVersoes(m) ? p(`Aprimorar (${u.cost}): ${u.text}`) : "",
    v ? `<h4>${esc(v.title ?? "Versões")}</h4>${v.intro ? p(v.intro) : ""}${tabela(temTabelaDeVersoes(m) ? v.headers.map((c) => (c === "Nível" ? "PM" : c)) : v.headers, v.rows)}${paragrafos(v.notes ?? [])}` : "",
    ...m.upgrades.filter((x) => listas.some((l) => x.levels[l] !== undefined)).map((x) =>
      `<h4>Aprimorar: ${esc(x.name)} (${esc(x.cost)})</h4>${x.facts.map(([n, valor]) => campo(n, valor)).join("")}${paragrafos(juntarPartidos(x.paragraphs))}`)
  ].join("");
}

/**
 * O que a versão 0.8.8 punha na linha da ficha, nas magias que o site corrigiu depois: { sourceId: { campo: valor } }.
 * O índice leva [antes, agora], e a ficha troca só o que o jogador não editou (atualizacaoDeMagias).
 */
const linhasDa088 = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "magias-0.8.8.json"), "utf8"));
function trocasDaMagia(item) {
  const antes = linhasDa088[item.flags.tormenta13.sourceId];
  if (!antes) return {};
  const agora = linhaDeItem(item).dados;
  const trocas = Object.entries(antes).filter(([campo, v]) => v !== agora[campo]).map(([campo, v]) => [campo, [v, agora[campo]]]);
  return trocas.length ? { trocas: Object.fromEntries(trocas) } : {};
}

const magias = [];
const textosDeMagias = {};
const indiceDeMagias = {};
for (const m of spellViews) {
  const porLista = m.levels.some((n) => n.list);
  const grupos = porLista ? m.levels.map((n) => ({ circulo: n.level, listas: [n.list] })) : [{ circulo: m.levels[0].level, listas: m.traditions }];
  const fato = Object.fromEntries(m.facts);
  const texto = m.paragraphs.join(" ");
  grupos.forEach(({ circulo, listas }, i) => {
    const nome = porLista ? `${m.name} (${NOME_DA_LISTA[listas[0]]})` : m.name;
    const classes = m.classes.filter((c) => listas.length > 1 || !Object.entries(DE_UMA_LISTA).some(([l, cs]) => l !== listas[0] && cs.includes(c)));
    // Mísseis Mágicos: o dano é o de todos os dardos.
    const porPM = tabelaPorPM(m)?.find((o) => o.pm === circulo);
    const lido = danoDaMagia(texto);
    const { dano, cura } = porPM ?? lido;
    const aprimorar = m.upgrade && m.versions?.kind !== "escolha" && !temTabelaDeVersoes(m) ? aprimorarDaMagia(`Aprimorar (${m.upgrade.cost})`) : 0;
    const lista = listas.map((l, n) => (n ? l : NOME_DA_LISTA[l])).join(" e ");
    magias.push({
      name: m.name, type: "magia", img: "icons/svg/explosion.svg",
      system: {
        descricao: descricaoDaMagia(m, listas), ciclo: circulo,
        procedencia: classes.length ? `${lista} (${classes.map((c) => rotuloDaClasse.get(c)).join(", ")})` : lista,
        escola: m.schoolText, tempo: fato["Tempo de Execução"] ?? "", alcance: fato.Alcance ?? "",
        alvo: m.facts.filter(([n]) => ehAlvo(n)).map(([, valor]) => valor).join("; "),
        duracao: fato["Duração"] ?? "", duracaoOriginal: fato["Duração original"] ?? "", resistencia: fato["Teste de Resistência"] ?? "",
        custoPM: circulo, dano, reserva: "", preparada: false, cura, aprimorar
      },
      pasta: `${circulo}º ciclo`,
      flags: flagsDe(i ? `${m.id}:${listas[0]}` : m.id, { ciclos: [circulo], ...(m.status === "nova" ? { nova13: true } : {}) })
    });
    const versoes = versoesDaMagia(m, listas, circulo);
    const entrada = { pm: circulo, dano, cura, ...(porPM ? { efeito: porPM.efeito, danoAntigo: lido.dano } : {}),
      ...(m.upgrade && !temTabelaDeVersoes(m) ? { regra: `Aprimorar (${m.upgrade.cost}): ${m.upgrade.text}` } : {}), ...(versoes.length ? { versoes } : {}), ...trocasDaMagia(magias.at(-1)) };
    textosDeMagias[nome] = textoDaMagia(magias.at(-1).system);
    textosDeMagias[m.name] ??= textosDeMagias[nome];
    for (const u of m.upgrades) textosDeMagias[u.name] ??= { ...textosDeMagias[nome], texto: juntarPartidos(u.paragraphs).join("\n"), detalhes: u.facts.map(([n, valor]) => `${n}: ${valor}`).join(" · ") };
    indiceDeMagias[nome] = entrada;
    // Fichas antigas: a magia sem o nome da lista vale pelo menor círculo.
    if (porLista && !(indiceDeMagias[m.name]?.pm <= circulo)) indiceDeMagias[m.name] = entrada;
  });
}
// Fichas antigas também têm as versões como magias separadas ("Raio Ardente"): custo e dano pelo nome delas.
for (const { versoes = [] } of Object.values(indiceDeMagias)) {
  for (const v of versoes) indiceDeMagias[v.nome] ??= { pm: v.pm, dano: v.dano, cura: v.cura };
}
salvar("magias", magias);
gravar("magias-indice", indiceDeMagias, "\n");
gravar("magias-textos", textosDeMagias, "\n");

/* -------------------------------------------------------------------------------------------- */
/*  Talentos                                                                                      */
/* -------------------------------------------------------------------------------------------- */

const talentosAntes = porSourceId("talentos");
const pastaDoGrupo = new Map([...talentosAntes.values()].map((t) => [t.flags.tormenta13.grupo, { grupo: t.system.grupo, pasta: t.pasta }]));
salvar("talentos", talents.map((t) => {
  const g = pastaDoGrupo.get(t.groupSlug) ?? { grupo: t.group, pasta: t.group };
  const pre = t.prerequisites.join("; ");
  return {
    name: t.name, type: "talento", img: "icons/svg/upgrade.svg",
    system: {
      descricao: campo("Pré-requisitos", pre) + campo("Custo", t.costs.join("; "))
        + t.blocks.map((b) => (b.kind === "subheading" ? `<h4>${esc(b.text)}</h4>` : p(b.text))).join(""),
      grupo: g.grupo, prerequisitos: pre, beneficio: "", usos: { atual: 0, max: 0 }
    },
    pasta: g.pasta, flags: flagsDe(t.id, { grupo: t.groupSlug })
  };
}));

/* -------------------------------------------------------------------------------------------- */
/*  Classes                                                                                       */
/* -------------------------------------------------------------------------------------------- */

/** Regras confirmadas pelo mestre que o site ainda não traz (quando o texto do site mudar, a troca não acha nada). */
const CONFIRMADAS = [["por esta habilidade como uma Ação Livre. A partir do 9º", "por esta habilidade como uma Ação Livre uma vez por rodada. A partir do 9º"],
  // Druida: a tabela dá a quinta forma no 19º nível (confirmado pela mesa); o texto dizia 20º
  ["quatro no 15 ,e para cinco no 20º nível", "quatro no 15º e para cinco no 19º nível"]];
const manter = (texto) => CONFIRMADAS.reduce((t, [de, para]) => t.replace(de, para), String(texto));

const classesAntes = porSourceId("classes");
const tituloLimpo = (t) => String(t ?? "").replace(/\s*:\s*$/, "").trim();
const secaoEmHtml = (s) => {
  const h = s.level === 1 ? "h2" : s.level >= 4 ? "h4" : "h3";
  return (s.title ? `<${h}>${esc(tituloLimpo(s.title))}</${h}>` : "") + paragrafos(s.paragraphs.map(manter))
    + (s.tables ?? []).map((t) => (Array.isArray(t) ? tabela(null, t) : tabela(t.headers, t.rows))).join("");
};
salvar("classes", classDetails.map((c) => {
  const antes = classesAntes.get(c.slug);
  if (!antes) throw new Error(`Classe nova no site, sem PV/BBA no Foundry: ${c.name}`);
  const b = c.basics;
  return {
    ...antes, name: c.name,
    system: {
      ...antes.system,
      descricao: campo("Pontos de vida", b.hitPoints) + campo("Perícias treinadas", b.trainedSkills) + campo("Perícias de classe", b.classSkills)
        + campo("Talentos de bônus", b.bonusTalents) + `<h3>Progressão</h3>${tabela(c.progression.headers, c.progression.rows)}`
        + c.sections.map(secaoEmHtml).join("")
    }
  };
}));

const formaEmHtml = (f) => `<h4>${esc(f.name)}</h4>${paragrafos(f.traits.map((t) => `* ${t}`))}`;
salvar("talentos-de-classe", classDetails.flatMap((c) => c.classTalents.map((t) => ({
  name: t.name, type: "talento", img: "icons/svg/upgrade.svg",
  system: {
    descricao: `<p><em>Talento de classe.</em></p>${paragrafos(t.paragraphs)}${(t.forms ?? []).map(formaEmHtml).join("")}`,
    grupo: `Talentos de ${c.name}`, prerequisitos: t.prerequisite, beneficio: "", usos: { atual: 0, max: 0 }
  },
  pasta: c.name, flags: flagsDe(`${c.slug}:${t.id}`, { classe: c.slug, nivelMinimo: t.prerequisiteLevel })
}))));

/** Mesmo texto com correções (acento, digitação, frase nova): semelhança de palavras. */
function parecido(a, b) {
  const palavras = (t) => new Set(slug(t).split("-").filter((w) => w.length > 2));
  const x = palavras(a), y = palavras(b);
  if (!x.size || !y.size) return 0;
  return [...x].filter((w) => y.has(w)).length / Math.max(x.size, y.size);
}
const ID_NO_SITE = { "cavaleiro-nobre-vassalo": "cavaleiro", "mestre-das-bonecas-wip": "mestre-das-bonecas" };
const progressao = ler("classes-progressao");
// Habilidade da tabela com outro nome no texto do site
const TITULO_NO_SITE = { "ativacao-metamagia": "ativacao-matemagica", "controlar-construtos": "controlar-constructo", "fabricar-itens": "fabricar-item",
  "habilidade-de-companheiro": "companheiros-animais", "habilidade-de-familiar": "familiares" };
/** Seção "Magias" que não está na tabela da classe: entra como habilidade do 1º nível (antes, em duas classes, o texto vinha dentro de outra). */
function habilidadeMagias(c, secoes) {
  const s = secoes.get("magias");
  if (!s || c.habilidades.some((h) => ["magia", "magias"].includes(h.id))) return;
  for (const h of c.habilidades) h.descricao = h.descricao.replace(/\n+Magias\n[\s\S]*$/, "");
  c.habilidades.push({ id: "magias", nome: "Magias", descricao: s.paragraphs.map((p) => `* ${manter(p)}`).join("\n"), talentoDoVigesimo: false });
  c.tabela[0].habilidades.push("Magias");
}
/**
 * Quadro de várias colunas dentro da descrição: título das colunas e uma célula por linha. As células seguem o site
 * quando a primeira coluna (o nível) é a mesma.
 */
function corrigirQuadros(texto, quadros) {
  const linhas = texto.split("\n");
  for (const q of quadros) {
    const titulo = slug(q.headers.join(" ")), celulas = q.rows.flat().map(manter), n = q.headers.length;
    for (let i = 0; i < linhas.length; i++) {
      let j = i, junto = "";
      while (j < linhas.length && junto.length < titulo.length) junto = slug(`${junto} ${linhas[j++]}`);
      if (junto !== titulo || j + celulas.length > linhas.length) continue;
      if (q.rows.some((r, k) => slug(linhas[j + k * n]) !== slug(r[0]))) continue;
      celulas.forEach((v, k) => { if (slug(linhas[j + k]) !== slug(v)) { quadrosCorrigidos.push(`${linhas[j + k]} → ${v}`); linhas[j + k] = v; } });
      break;
    }
  }
  return linhas.join("\n");
}
const quadrosCorrigidos = [];
const semPar = [];
const acrescimos = [];
let corrigidos = 0;
/**
 * Corrige linha por linha, pelo trecho igual do site: a descrição do Foundry pode reunir várias seções e guarda
 * marcadores de lista e tabelas, que continuam.
 */
function corrigirLinhas(texto, trechos) {
  return texto.split("\n").map((linha) => {
    const puro = linha.replace(/^\*\s*/, "").trim();
    if (!puro || trechos.includes(puro)) return linha;
    const igual = trechos.find((t) => slug(t) === slug(puro));
    if (igual) return linha.replace(puro, () => igual);
    if (slug(puro).split("-").length < 6) return linha;
    const [nota, achado] = trechos.reduce((m, t) => { const n = parecido(puro, t); return n > m[0] ? [n, t] : m; }, [0, ""]);
    return nota >= 0.8 ? linha.replace(puro, () => achado) : linha;
  }).join("\n");
}
for (const c of progressao) {
  const site = classDetails.find((x) => x.slug === (ID_NO_SITE[c.id] ?? c.id));
  if (!site) continue;
  c.periciasTreinadas = site.basics.trainedSkills || c.periciasTreinadas;
  c.periciasDeClasse = site.basics.classSkills || c.periciasDeClasse;
  c.talentosAdicionais = site.basics.bonusTalents || c.talentosAdicionais;
  // O título que se repete (a habilidade e a lista dela): vale o primeiro com texto.
  const secoes = new Map(site.sections.filter((s) => s.paragraphs.length).reverse().map((s) => [slug(s.title), s]));
  // Quadro de uma coluna só (as formas da Forma Pura) é texto corrido na descrição do Foundry
  const trechos = [...site.sections.flatMap((s) => [...s.paragraphs, ...(s.tables ?? []).filter((q) => q.headers.length === 1).flatMap((q) => q.rows.flat())]), ...site.classTalents.flatMap((t) => [...t.paragraphs, ...(t.forms ?? []).flatMap((f) => f.traits)])].flatMap((t) => t.split("\n"))
    .map((t) => manter(t).replace(/^\*\s*/, "").trim()).filter(Boolean);
  const talentos = new Map(site.classTalents.map((t) => [slug(t.name), t]));
  const trocar = (alvo, linhas) => {
    const antes = alvo.descricao;
    let texto = corrigirLinhas(antes, trechos);
    // Parágrafos que só o site tem entram depois do anterior deles.
    let anterior = "";
    for (const linha of linhas.flatMap((l) => l.split("\n")).map((l) => manter(l).replace(/^\*\s*/, "").trim()).filter(Boolean)) {
      if (!slug(texto).includes(slug(linha))) {
        texto = !texto ? linha : anterior && texto.includes(anterior) ? texto.replace(anterior, () => `${anterior}\n${linha}`) : `${texto}\n${linha}`;
        acrescimos.push(`${c.id}, ${alvo.nome}: ${linha.slice(0, 80)}`);
      }
      anterior = linha;
    }
    // Mesma frase com a lista entre parênteses trocada no site (deuses por reinos): sai a versão antiga
    const semLista = (l) => slug(l.replace(/\([^)]*\)/g, "").replace(/entre (aquelas|os reinos) dispon[íi]ve(is|l)/i, "entre"));
    const doSite = new Set(trechos);
    const linhasAgora = texto.split("\n");
    texto = linhasAgora.filter((l, i) => doSite.has(l.replace(/^\*\s*/, "").trim()) || !/entre aquelas dispon/i.test(l)
      || !linhasAgora.some((x, j) => j !== i && semLista(x) === semLista(l))).join("\n");
    if (texto !== antes) { alvo.descricao = texto; corrigidos++; }
  };
  habilidadeMagias(c, secoes);
  // "Movimento Rápido 1,5m" vinha cortado na vírgula
  for (const l of c.tabela) l.habilidades = l.habilidades.reduce((r, h) => (/^\d+m$/.test(h) && /\d$/.test(r.at(-1) ?? "") ? [...r.slice(0, -1), `${r.at(-1)},${h}`] : [...r, h]), []);
  for (const h of c.habilidades) {
    const secao = secoes.get(slug(h.nome)) ?? secoes.get(TITULO_NO_SITE[slug(h.nome)]);
    if (secao) trocar(h, secao.paragraphs);
    h.descricao = corrigirQuadros(h.descricao, (secao?.tables ?? []).filter((q) => q.headers.length > 1));
    // O começo da lista de Formas Selvagens vinha grudado no fim de Convocar Espíritos (Druida)
    if (h.id === "convocar-espirito") h.descricao = h.descricao.split("\nFormas Selvagens\n")[0];
  }
  for (const t of c.talentos) {
    const igual = talentos.get(slug(t.nome));
    if (!igual) { semPar.push(`${c.id}: ${t.nome}`); continue; }
    t.nome = igual.name; t.prerequisito = igual.prerequisite;
    trocar(t, [...igual.paragraphs, ...(igual.forms ?? []).flatMap((f) => [`${f.name}:`, ...f.traits])]);
  }
}
gravar("classes-progressao", progressao);
if (quadrosCorrigidos.length) console.log(`- quadros das classes: ${quadrosCorrigidos.join("; ")}`);

// Listas de opções das classes (golpes, posturas, gritos, músicas...): seções de nível 1 com itens de nível 4
const idNoFoundry = Object.fromEntries(Object.entries(ID_NO_SITE).map(([foundry, site]) => [site, foundry]));
const opcoesDeClasse = {};
for (const c of classDetails) {
  let lista = null;
  for (const s of c.sections) {
    if (s.level === 1) { lista = slug(s.title); continue; }
    if (s.level !== 4 || !lista) continue;
    const linhas = s.paragraphs.flatMap((p) => p.split("\n")).map((p) => manter(p).trim()).filter(Boolean);
    const tirar = (re) => { const i = linhas.findIndex((l) => re.test(l)); return i < 0 ? "" : linhas.splice(i, 1)[0].replace(re, "").replace(/\.$/, "").trim(); };
    const custo = tirar(/^Custo:\s*/i);
    ((opcoesDeClasse[idNoFoundry[c.slug] ?? c.slug] ??= {})[lista] ??= []).push({ nome: s.title.replace(/:\s*$/, "").trim(), custo: Number(/\d+/.exec(custo)?.[0]) || 0,
      variavel: /m[íi]nimo/i.test(custo), prerequisito: tirar(/^(Pr[ée]-?requisitos?|Requisitos?):\s*/i), texto: linhas.join("\n") });
  }
}
gravar("opcoes-de-classe", opcoesDeClasse);

/* -------------------------------------------------------------------------------------------- */
/*  Raças e condições                                                                             */
/* -------------------------------------------------------------------------------------------- */

const ID_DA_RACA = { lefou: "lefeu" };  // sourceId antigo, para o _id não mudar
const racasAntes = porSourceId("racas");
salvar("racas", races.map((r) => {
  const id = racasAntes.has(r.slug) ? r.slug : ID_DA_RACA[r.slug] ?? r.slug;
  return {
    name: r.name, type: "raca", img: "icons/svg/mystery-man.svg",
    system: { descricao: campo("Habilidades", r.abilityRule) + campo("Tamanho", r.size) + campo("Deslocamento", r.movement) + campo("Visão", r.vision)
      + `<ul>${r.traits.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` },
    pasta: "", flags: flagsDe(id)
  };
}));
// Obrigações do talento Devoto por reino (caixa na linha do talento)
gravar("reinos", devoteeRealms.map(({ name, rules }) => ({ nome: name, regras: rules })));
gravar("condicoes", conditions.map(({ id, name, description }) => ({ id, name, description })));

/* -------------------------------------------------------------------------------------------- */
/*  Armas, armaduras, materiais, munição                                                          */
/* -------------------------------------------------------------------------------------------- */

const armasAntes = porSourceId("armas");
const nota = (texto) => (texto ? `<p><strong>Especial:</strong> ${esc(texto).replace(/\n+/g, "<br>")}</p>` : "");
const arma = (a, sourceId, pasta, { propriedades, alcance, especial }) => {
  const antes = armasAntes.get(sourceId)?.system;
  return {
    name: a.name, type: "arma", img: "icons/svg/sword.svg",
    system: {
      descricao: campo("Categoria", a.category) + campo("Alcance", alcance) + campo("Propriedades", alcance === undefined ? propriedades : "")
        + campo("Tipo de dano", a.type) + campo("Preço", a.price) + campo("Peso", a.weight) + nota(especial),
      categoria: a.category, propriedades, tipoDano: a.type,
      tipoAtaque: antes?.tipoAtaque ?? (/^Alcance|, *Alcance/.test(propriedades) ? "distancia" : "corpo"),
      habilidadeAtaque: antes?.habilidadeAtaque ?? "", dano: a.damage, critico: a.critical, bonusAtaque: "", bonusDano: "",
      municao: antes?.municao ?? null, peso: quilos(a.weight), quantidade: 1, preco: a.price, equipada: false
    },
    pasta, flags: flagsDe(sourceId)
  };
};
salvar("armas", [
  ...weapons.map((a) => arma(a, `arma:${slug(a.name)}`, a.category, { propriedades: a.properties, especial: weaponNotes[a.name] })),
  ...technologicalWeapons.map((a) => arma(a, `arma-tec:${slug(a.name)}`, "Armas tecnológicas",
    { propriedades: a.range && a.range !== "---" ? `Alcance: ${a.range}` : "", alcance: a.range, especial: technologicalNotes[a.name] }))
]);
salvar("armaduras", armors.map((a) => ({
  name: a.name, type: "armadura", img: "icons/svg/shield.svg",
  system: {
    descricao: campo("Categoria", a.category) + campo("Bônus na CA", a.ca) + campo("Bônus máximo de Des", a.maxDex)
      + campo("Penalidade de armadura", a.armorPenalty) + campo("Preço", a.price) + campo("Peso", a.weight) + nota(armorNotes[a.name]),
    escudo: /escudo/i.test(a.category), categoria: a.category, ca: inteiro(a.ca, 0), maxDex: inteiro(a.maxDex, null),
    penalidade: inteiro(a.armorPenalty, 0), peso: quilos(a.weight), quantidade: 1, preco: a.price, equipada: false
  },
  pasta: a.category, flags: flagsDe(`armadura:${slug(a.name)}`)
})));

const CUSTOS = [["weapon", "Arma"], ["lightArmor", "Armadura leve"], ["mediumArmor", "Armadura média"], ["heavyArmor", "Armadura pesada"],
  ["lightShield", "Escudo leve"], ["heavyShield", "Escudo pesado"], ["bodyShield", "Escudo de corpo"]];
const equipamento = (name, sourceId, pasta, descricao, preco) => ({
  name, type: "equipamento", img: "icons/svg/chest.svg",
  system: { descricao, peso: 0, quantidade: 1, preco }, pasta, flags: flagsDe(sourceId)
});
salvar("equipamentos", [
  ...specialMaterials.map((m) => {
    const nome = m.description.split(".")[0].trim();
    return equipamento(nome, `material:${slug(nome)}`, "Materiais especiais",
      `${p(m.description)}<p><strong>Custos:</strong></p><ul>${CUSTOS.map(([k, r]) => `<li>${r}: ${esc(m.costs[k] || "-")}</li>`).join("")}</ul>`, m.costs.weapon);
  }),
  ...ammunition.map((a) => equipamento(a.name, `municao:${slug(a.name)}`, "Munição",
    campo("Dano", a.damage) + campo("Crítico", a.critical) + campo("Propriedades", a.properties) + campo("Preço", a.price), a.price))
]);

/* -------------------------------------------------------------------------------------------- */
/*  Itens mágicos                                                                                 */
/* -------------------------------------------------------------------------------------------- */

salvar("itens-magicos", magicItemsCatalog.map((i) => {
  const aura = i.aura === "Sem Aura" ? "Sem aura (únicos)" : `Aura ${i.aura}`;
  return {
    name: i.name, type: "itemMagico", img: "icons/svg/item-bag.svg",
    system: { descricao: i.paragraphs.map(p).join(""), peso: quilos(i.weight), quantidade: 1, preco: i.price ?? "", equipado: false },
    pasta: aura, flags: flagsDe(`cardapio:${i.id}`, { aura })
  };
}));

/* -------------------------------------------------------------------------------------------- */
/*  Forja (module/roll20/forja.mjs): materiais, aprimoramentos, encantamentos e preços            */
/* -------------------------------------------------------------------------------------------- */

{
  const preco = (t) => Number(/\d[\d.]*/.exec(t ?? "")?.[0].replace(/\./g, "")) || null;
  const melhoria = (m) => ({ id: m.id, nome: m.name, efeito: m.effect, preco: m.price, para: { weapon: "arma", armor: "armadura", shield: "escudo", protection: "protecao" }[m.appliesTo] });
  const dados = {
    materiais: specialMaterials.map((m) => {
      const [nome, ...resto] = m.description.split("."), c = m.costs;
      return { id: slug(nome), nome: nome.trim(), efeito: resto.join(".").trim(), precos: { arma: preco(c.weapon), leve: preco(c.lightArmor), media: preco(c.mediumArmor), pesada: preco(c.heavyArmor),
        escudoLeve: preco(c.lightShield), escudoPesado: preco(c.heavyShield), escudoCorpo: preco(c.bodyShield) } };
    }),
    melhorias: [...forja.weaponForgeImprovements, ...forja.armorForgeImprovements].map(melhoria),
    encantos: forja.progressiveEnchantments.map((e) => ({ id: e.id, nome: e.name, para: e.appliesTo === "Item de Poder" ? "poder" : "arma", intro: e.intro ?? "", niveis: e.levels.map((n) => n.effect) })),
    poderes: forja.fixedMagicPowers.map((e) => ({ id: e.id, nome: e.name, custo: e.cost, para: { Armadura: "armadura", Escudo: "escudo", "Item de Poder": "poder" }[e.appliesTo] ?? "protecao",
      efeito: e.effect, medio: e.mediumEffect ?? "", maior: e.majorEffect ?? "" })),
    regra: { slots: forja.enchantmentSlotRule.maxSlots, bonus: forja.enchantmentSlotRule.maxBonus, direto: forja.enchantmentSlotRule.maxDirect },
    precoArma: [...forja.weaponMagicBonusPrices], precoProtecao: [...forja.armorMagicBonusPrices]
  };
  fs.writeFileSync(path.join(RAIZ, "module", "roll20", "forja-dados.mjs"),
    `/** Gerado por ferramentas/importar-site.mjs a partir da Forja do site. Não editar à mão. */\nexport const FORJA = ${JSON.stringify(dados, null, 1)};\n`, "utf8");
}

console.log(`Site ${ref} (${versao})`);
for (const linha of resumo) console.log(`- ${linha}`);
console.log(`- classes-progressao: ${corrigidos} textos corrigidos`);
if (acrescimos.length) console.log(`  trechos acrescentados:\n  ${acrescimos.join("\n  ")}`);
if (semPar.length) console.log(`  talentos sem par no site: ${semPar.join("; ")}`);

await import("./enriquecer-racas.mjs");
(await import("./pecas-base.mjs")).gravarBases();
(await import("./magias-da-forja.mjs")).gravarMagias();
