/**
 * Quadro "Outras Estatísticas" da aba Parâmetros: deslocamentos, redução de dano (RD), resistência a energia (RE)
 * e imunidades que raça, classe e talentos dão, com a origem de cada uma.
 * - A ficha só mostra: quem desconta o dano é a mesa (não há botão de aplicar dano).
 * - Mesma regra dos bônus: fontes diferentes somam; da mesma fonte vale a maior. Classe, raça, item, magia e cada grupo de
 *   talentos são fontes. O que o texto chama de "cumulativa" (soma: true) fica sem fonte e soma sempre.
 * - "quando": só vale numa situação (habilidade ativada). Aparece à parte e não entra na conta.
 * - O jogador adiciona as suas (item, magia, bênção...) nas linhas rep_rds, rep_res e rep_imunidades: entram na mesma conta.
 * - rds, res e imunidades (texto livre do Roll20) só aparecem quando já têm algo escrito.
 * Puro (testável em Node).
 */
import { descritorDe } from "./geomante.mjs";
import { FICHA } from "./campos.mjs";
import { armaduraEmUso, defesaDaFicha, escudoEmUso } from "./armadura.mjs";
import { contextoDaLinha, escolhasDaLinhaEmSlug, FONTE_DO_GRUPO, identificarTalento } from "./bonus-talentos.mjs";
import { defesasDosItens, itensDeEscalada } from "./itens-magicos.mjs";
import { defesasDasMagias, deslocamentosDasMagias } from "./bonus-de-magias.mjs";
import { bonusDoEscudo } from "./pecas-magicas.mjs";
import { bonusAncestral, ehAncestral } from "./samurai.mjs";
import { armaduraSagradaEmUso } from "./cruzado.mjs";
import { comHomunculo } from "./artifice.mjs";
import { modoNoArtifice } from "./automato.mjs";
import { campeaoAtivo, imuneAEncantamento, serafimAtivo } from "./paladino.mjs";
import { defendendo, FORCA_INTERIOR } from "./monge.mjs";
import { deslocamentosDaForma, defesasDaForma, passoFeral } from "./druida.mjs";
import { defesasDaFera } from "./metamorfo.mjs";
import { slug } from "./texto.mjs";
import { alvoDoRanger, estadoDoRanger, IMUNIDADES_DA_FORMA } from "./ranger.mjs";
import { racaDoIndice } from "./racas.mjs";
import { aprimorada, opcoesMarcadas, tracosDaRaca } from "./tracos-raciais.mjs";

const rd = (valor, mais = {}) => ({ grupo: "rd", valor, tipo: "mágica", ...mais });
const re = (valor, ...energias) => energias.map((tipo) => ({ grupo: "re", valor, tipo }));
const imune = (...tipos) => tipos.map((tipo) => ({ grupo: "imune", tipo }));
const quando = (nota, ...efeitos) => efeitos.flat().map((e) => ({ ...e, quando: nota }));
const TODAS = "todas";
const ACO_RUBI = "aço rubi";
const HUMANOIDES = "efeitos que só afetam humanoides";

const ENERGIA = { acido: "ácido", eletricidade: "eletricidade", fogo: "fogo", frio: "frio", sonico: "sônico", essencia: "essência" };
const energiasDe = (slugs) => slugs.map((s) => ENERGIA[s]).filter(Boolean);

const DE_RACA = {
  "Aggelus": [...re(5, "ácido", "frio", "eletricidade"), ...imune(HUMANOIDES)],
  "Elfos": imune("magia Sono"), "Elfos-do-Céu": imune("magia Sono"),
  "Feithnari": re(5, "fogo"),
  "Finntroll": imune("atordoamento", "metamorfose"),
  "Hengeyokais": imune(HUMANOIDES), "Lefou": imune(HUMANOIDES), "Trogloditas": imune(HUMANOIDES),
  "Nimbus": imune("pontos de insanidade", "dano de Sabedoria", "confusão"),
  "Sulfure": [...re(5, "fogo", "frio", "eletricidade"), ...imune(HUMANOIDES)]
};
/** Escolhas da raça: "Raça:escolha" → efeitos pela opção (em slug). */
const DE_ESCOLHA_DA_RACA = {
  "Nimbus:energia": (o) => re(10, ...energiasDe([o])),
  "Qareen:descendencia": (o) => ({ agua: re(5, "frio", "ácido"), ar: re(5, "eletricidade", "sônico"), fogo: re(5, "fogo"),
    terra: [rd(3)], luz: re(10, "eletricidade"), trevas: re(5, "ácido", "energia negativa") })[o],
  "Meio-Elfos:variante": (o) => (o.endsWith("imune-a-sono") ? imune("magia Sono") : []),
  "Lefou:deformidade": (o, c) => (o === "pele-rigida" && c.aprimorada ? [rd(2, { soma: true })] : [])
};

const IMUNE_A = { acido: "ácido", "dano-de-habilidade": "dano de habilidade", doenca: "doenças", "energia-negativa": "energia negativa", eletricidade: "eletricidade",
  fogo: "fogo", frio: "frio", metamorfose: "metamorfose", paralisia: "paralisia", petrificacao: "petrificação", sono: "sono", veneno: "venenos" };
const aspectoDaCorrupcao = (c) => imune(...c.escolhas.map((e) => IMUNE_A[e.replace(/^imune-a-/, "")]).filter(Boolean));
const aPartir = (nivel, ...efeitos) => (c) => (c.nivelClasse >= nivel ? efeitos.flat() : []);

/** Habilidades de classe (chave = xtal_concedido). c: nivelClasse, nivel, tormenta, escolhas (slugs), mod(hab), armadura, tem(chave). */
const DE_CLASSE = {
  // "Só pode ser vencida por Aço-rubi" (usuário, 29/12/2026). Alma de Bronze: também com armadura leve ou média
  "barbaro:pele-aco": (c) => (c.nivelClasse >= 6 && (!c.armadura || (c.armadura.tipo !== "pesada" && c.tem("alma-de-bronze"))) ? [rd(c.mod("con"), { tipo: ACO_RUBI }), ...re(c.mod("con"), TODAS)] : []),
  "barbaro:vontade-inabalavel": aPartir(14, imune("medo", "encantamento")),
  "cavaleiro-nobre-vassalo:entre-cruz-espada": (c) => (c.nivelClasse >= 16 && c.escolhas.includes("lorde-guerreiro") ? [rd(10), ...imune("venenos")] : []),
  "cruzado:passo-vanguarda": (c) => { const e = imune("Lento", "Enjoado", "Fascinado"); return armaduraSagradaEmUso(c.system) ? e : quando("com a Armadura Sagrada", e); },
  "artifice:homunculo": (c) => (comHomunculo(c.system) ? [rd(5, { categoria: "Aliado" })] : []),
  "artifice:companheiro-automato": (c) => { const m = modoNoArtifice(c.system); return m ? [...(m.rd ? [rd(m.rd)] : []), ...(m.re ? re(m.re, ...m.energias) : []), ...imune(...m.imune)].map((e) => ({ ...e, categoria: "" })) : []; },
  "druida:estado-natural": () => imune("doenças", "venenos"),
  "metamorfo:estado-natural": () => imune("doenças", "venenos"),
  "senhor-das-feras:guia-mata": (c) => [...(c.nivelClasse >= 7 ? imune("venenos") : []), ...(c.nivelClasse >= 17 ? imune("envelhecimento mágico") : [])],
  "samurai:espirito-impassivo": () => imune("medo"),
  "ladino:sempre-pronto-para-fugir": aPartir(10, imune("Lento")),
  "ninja:destemido": aPartir(6, imune("medo")),
  // O tipo do ambiente escolhido na aba Servo
  "geomante-naturalista:camaleao-natural": (c) => descritorDe(c.system) ? re(15, descritorDe(c.system)) : quando("energia conforme a região", re(15, "região")),
  "monge:corpo-diamante": aPartir(11, imune("doenças", "venenos", "confusão")),
  "monge:forca-interior": (c) => {
    if (c.nivelClasse < 18) return [];
    const efeito = re(c.mod("sab") * (c.tem("ascencao") ? 3 : 1), TODAS), ativa = Object.values(c.system.rep_talento ?? {}).some((t) => t.xtal_concedido === FORCA_INTERIOR && t.xtal_ativa);
    return ativa ? efeito : quando("depois de um Ensinamento, até a próxima rodada", efeito);
  },
  "paladino:presenca-deuse": (c) => (c.nivelClasse >= 3 ? imune("medo", ...(imuneAEncantamento(c.system) ? ["encantamento"] : [])) : []),
  "paladino:saude-divina": aPartir(3, imune("doenças mundanas")),
  "paladino:armamento-fe": (c) => (campeaoAtivo(c.system) ? [rd(20)] : []),
  "ranger:escola-ranger": (c) => (c.escolhas.includes("escola-do-urso") && c.armadura?.tipo === "pesada" ? [rd(c.mod("sab"))] : []),
  // Marcado no quadro da aba Ataques; contra presa riscada o bônus dobra
  "ranger:trofeu-cacador": (c) => { const e = estadoDoRanger(c.system), riscada = alvoDoRanger(c.system) === "r", n = riscada ? 10 : 5; return !e.tro || !e.trv ? [] : [rd(n), ...re(n, TODAS), ...imune(`encantamento (${e.tro})`, ...(riscada ? [`ilusão (${e.tro})`] : []))]; },
  "algoz-da-tormenta:aspecto-corrupcao": aspectoDaCorrupcao,
  "bruxa-da-tormenta:aspecto-corrupcao": aspectoDaCorrupcao,
  "bruxa-da-tormenta:lar-rubro": aPartir(10, imune("dano de matéria vermelha", "fenômenos da Tormenta")),
  "alquimista-drogadora:sangue-rosa": (c) => [
    ...(c.escolhas.includes("imunidade-a-doencas") ? imune("doenças") : []), ...(c.escolhas.includes("imunidade-a-venenos") ? imune("venenos") : []),
    ...(c.escolhas.includes("re-acido") ? re(2 * c.nivelClasse, "ácido") : []),
    ...(c.escolhas.some((e) => e.startsWith("imunidade-a-paralisia")) ? imune("paralisia", "petrificação", "sono") : [])],
  "cavaleiro-da-morte:reerguido": () => imune("dano não-letal", "doenças mundanas", "sono", "venenos"),
  "cavaleiro-da-morte:protecao-anti-magia": () => quando("com a barreira, 3 rodadas ou 75 de dano", imune("danos mágicos")),
  "cavaleiro-do-corvo:nao-tenho-nome": (c) => [...(c.nivelClasse >= 2 ? imune("medo", "sono", "venenos") : []),
    ...(c.nivelClasse >= 8 ? imune("doenças", "encantamento", "dano não-letal") : [])]
};

/** Talentos (chave = nome em slug). */
const DE_TALENTO = {
  // Metade da CA do escudo (para baixo); escudo mágico de aura média (+3 ou mais): toda
  "vanguarda": (c) => { const ca = escudoEmUso(c.system) ? defesaDaFicha(c.system).escudo : 0;
    return ca > 0 ? [{ ...rd(bonusDoEscudo(c.system) >= 3 ? ca : Math.floor(ca / 2)), categoria: "Talento de Classe" }] : []; },
  "ignorar-a-dor": (c) => quando("por ataque; o dano reduzido volta na rodada seguinte", { ...rd(Math.max(0, c.mod("for")) * (c.nivelClasse >= 16 ? 5 : 1)), rotulo: "do dano" }),
  "voe-como-uma-borboleta": (c) => { const efeito = re(Math.floor(c.nivelClasse / 2), TODAS); return defendendo(c.system) ? efeito : quando("ao usar Defender, até o próximo turno", efeito); },
  "virtude-de-honra": (c) => (Object.values(c.system.rep_arma ?? {}).some(ehAncestral) ? re(bonusAncestral(c.system), TODAS) : []),
  "guardiao-celestial": (c) => { const e = imune("venenos", "paralisia", "metamorfose"); return escudoEmUso(c.system) ? e : quando("com um escudo", e); },
  "seraphim": (c) => { const e = imune("dano de habilidade", "acertos críticos", "golpes de misericórdia"); return serafimAtivo(c.system) ? e : quando("com Poder Sagrado", e); },
  "musa-inspiradora": () => imune("encantamento"),
  "coracao-de-cavaleiro": () => imune("medo", "Fascinado"),
  "protecao-do-cavaleiro": () => imune("dano de habilidade", "acertos críticos", "golpes de misericórdia", "dominação", "possessão"),
  "forma-de-sangue": (c) => { const efeitos = [...re(20, TODAS), ...imune(...IMUNIDADES_DA_FORMA)].map((e) => ({ ...e, categoria: "Talento de Classe" })); return estadoDoRanger(c.system).san ? efeitos : quando("Forma de Sangue, 1 minuto", efeitos); },
  "coragem-total": () => imune("medo"),
  "protecao-positiva": () => imune("níveis negativos"),
  "ritual-do-lich": () => [rd(15, { tipo: "mágica" }), ...imune("eletricidade", "frio", "metamorfose", "atordoamento", "dano de habilidade (FOR, DES e CON)", "dano não-letal", "acertos críticos", "doenças", "encantamento", "fadiga", "paralisia", "necromancia", "sono", "venenos")],
  "alma-do-dragao": (c) => (c.nivel >= 4 ? re(2, TODAS) : []),
  "imunidade-contra-ilusoes": () => imune("magias de ilusão"),
  "imunidade-contra-veneno": () => imune("venenos", "doenças"),
  "dom-da-fenix": () => imune("fogo"),
  "dominio-da-viagem": () => quando("uma vez por dia", imune("efeitos que restringem o movimento")),
  "sangue-de-ferro": (c) => quando(`ação livre, ${c.nivel} rodadas`, rd(10)),
  "rigidez-raivosa": (c) => (c.armadura ? [] : quando(`1 a cada dano físico sofrido, até ${c.nivel}; soma com as outras`, rd(1))),
  "corpo-aberrante": (c) => { const n = 1 + Math.floor(Math.max(0, c.tormenta - 1) / 2); return [rd(n), ...re(n, TODAS)]; },
  "forma-aberrante": () => quando("na forma aberrante", imune("doenças", "metamorfose", "paralisia", "petrificação", "venenos")),
  "insanidade-da-tormenta": (c) => imune(`insanidade da Tormenta (criaturas até o nível ${c.nivel})`),
  "manto-mucoso": (c) => re(c.tormenta, ...energiasDe(c.escolhas)),
  "moldar-alma": () => imune("efeitos negativos contra tendências"),
  "parodia-elfica": () => imune("encantamento"), "doutrina-implacavel": () => imune("encantamento"),
  "filho-das-trevas": (c) => imune(...energiasDe(c.escolhas)), "filho-da-luz": (c) => imune(...energiasDe(c.escolhas)),
  // "aumenta para 10": toma o lugar da resistência da raça, não soma com ela
  "heranca-extraplanar": (c) => re(10, ...energiasDe(c.escolhas)).map((e) => ({ ...e, categoria: "Raça" }))
};

const semParenteses = (nome) => String(nome ?? "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
const linhasValidas = (system) => Object.values(system.rep_talento ?? {}).filter((t) => !String(t.xtal_semprereq ?? "").trim());

/** O que o jogador adicionou (linhas ligadas e preenchidas). */
function adicionadas(system) {
  const lista = [];
  for (const [secao, grupo] of [["rds", "rd"], ["res", "re"], ["imunidades", "imune"]]) {
    for (const l of linhasDe(system, secao)) {
      const tipo = String(l.xdef_tipo ?? "").trim(), valor = parseInt(l.xdef_valor, 10) || 0;
      if (l.xdef_ativo === false || (grupo === "imune" ? !tipo : valor <= 0)) continue;
      lista.push({ grupo, tipo, fonte: String(l.xdef_nome ?? "").trim() || "Adicionada à mão", ...(grupo === "imune" ? {} : { valor, categoria: l.xdef_fonte ?? "" }) });
    }
  }
  return lista;
}
const linhasDe = (system, secao) => Object.entries(system[`rep_${secao}`] ?? {}).map(([id, l]) => ({ id, ...l })).sort((x, y) => (x.ordem ?? 0) - (y.ordem ?? 0));

/** Tudo o que a ficha dá de RD, RE e imunidade: [{ grupo, valor, tipo, fonte (nome), categoria (fonte do bônus), quando? }]. */
export function efeitosDeDefesa(system, mod, { classes = [], opcoes = {}, talentos = [] } = {}) {
  const lista = [];
  const grupoDoTalento = new Map(talentos.map((t) => [slug(semParenteses(t.nome)), FONTE_DO_GRUPO[t.grupo]]));
  const por = (fonte, efeitos, categoria) => { for (const e of efeitos ?? []) if (e.grupo === "imune" || e.valor > 0) lista.push({ categoria, ...e, ...(e.soma ? { categoria: "" } : {}), fonte }); };
  const deRaca = racaDoIndice(DE_RACA, system.raca)?.nome;
  if (deRaca) por(deRaca, DE_RACA[deRaca], "Raça");
  const raca = tracosDaRaca(system);
  if (raca) {
    for (const o of opcoesMarcadas(system)) por(raca.nome, DE_ESCOLHA_DA_RACA[`${raca.nome}:${o.escolha}`]?.(slug(o.nome), { aprimorada: aprimorada(system) }), "Raça");
  }
  const armadura = armaduraEmUso(system);
  const linhas = linhasValidas(system);
  const sanguineo = linhas.some((t) => t.xtal_concedido === "cavaleiro-da-morte:disciplina-necropole" && escolhasDaLinhaEmSlug(t).includes("sanguineo"));
  for (const t of linhas) {
    const concedido = String(t.xtal_concedido ?? "");
    const regra = t.xtal_opcao ? null : concedido ? DE_CLASSE[concedido] : DE_TALENTO[identificarTalento(t.nome).chave];
    const c = () => ({ ...contextoDaLinha(system, t, classes, opcoes), escolhas: escolhasDaLinhaEmSlug(t), mod, armadura });
    if (regra) por(semParenteses(t.nome), regra(c()), concedido || t.xtal_opcao ? "Classe" : grupoDoTalento.get(identificarTalento(t.nome).chave) ?? "");
    else if (sanguineo && concedido === "cavaleiro-da-morte:rei-morte") {
      const n = c().nivelClasse;
      por("Escudo de Sangue", quando("ao se curar com habilidade da classe, até o próximo turno", rd(n), re(n, TODAS)), "Classe");
    } else if (t.xtal_opcao && slug(semParenteses(t.nome)) === "ossos-da-montanha") por("Ossos da Montanha", t.xtal_ativa ? [rd(mod("sab"), { soma: true })] : quando("se o ataque acertar, 3 rodadas", rd(mod("sab"))), "Classe");
  }
  for (const { nome, efeitos } of defesasDosItens(system)) por(nome, efeitos, "Item");
  for (const { nome, efeitos } of defesasDasMagias(system)) por(nome, efeitos, "Magia");
  for (const { nome, efeitos } of [...defesasDaForma(system), ...defesasDaFera(system)]) por(nome, efeitos, "Classe");
  return [...lista, ...adicionadas(system)].map((e) => (e.grupo === "rd" && e.tipo !== ACO_RUBI ? { ...e, tipo: "mágica" } : e));
}

const maiuscula = (s) => `${s[0]?.toUpperCase() ?? ""}${s.slice(1)}`;
const emLista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0] ?? "");
/** "Venenos" e "veneno" são a mesma imunidade. */
const chaveDoTipo = (t) => slug(t).replace(/s$/, "");
/** "Todas" são estas cinco (texto da propriedade Absorção, no site). */
const ENERGIAS = ["ácido", "eletricidade", "fogo", "frio", "sônico"];
const ICONE = { "ácido": "fa-flask", eletricidade: "fa-bolt", fogo: "fa-fire", frio: "fa-snowflake", "sônico": "fa-volume-high" };

/** A conta: a maior de cada fonte, somadas (sem fonte soma sempre). As outras ficam em `fora`, com a que as cobre. */
function somar(efeitos) {
  const maiores = new Map();
  for (const e of efeitos) if (e.categoria && !(maiores.get(e.categoria)?.valor >= e.valor)) maiores.set(e.categoria, e);
  const contam = efeitos.filter((e) => !e.categoria || maiores.get(e.categoria) === e).sort((x, y) => y.valor - x.valor);
  return { valor: contam.reduce((s, e) => s + e.valor, 0), contam,
    fora: efeitos.filter((e) => !contam.includes(e)).map((e) => ({ ...e, coberta: maiores.get(e.categoria).fonte })) };
}

/** Linha do quadro: valor, tipo e a composição (o que conta à vista; as fontes e o que não conta, num clique). */
function linha(grupo, nome, { valor, contam, fora = [] }, mais = {}) {
  const parte = (e) => `${e.fonte}${e.valor ? ` ${e.valor}` : ""}`;
  return {
    chave: `est-${grupo}-${slug(nome)}`, valor, nome, icone: "",
    conta: contam.length > 1 ? contam.map(parte).join(" + ") : contam[0]?.fonte ?? "",
    partes: contam.length + fora.length > 1 ? [...contam.map((e) => ({ texto: parte(e), porque: valor === "Imune" ? "imunidade" : e.categoria || "soma sempre" })),
      ...fora.map((e) => ({ texto: parte(e), porque: valor === "Imune" ? "não precisa, já é imune" : `${e.categoria}: vale a de ${e.coberta}`, fora: true }))] : [],
    quantasFora: fora.length, ...mais
  };
}

/**
 * RD dos jogadores: toda ela é RD/Mágica (usuário, 29/12/2026), seja qual for a exceção escrita no texto de origem. Arma mágica menor
 * (e madeira Tollon, a mesma Madeira Negra) ou média (e adamante) passa metade; maior (e aço rubi) passa toda.
 * Só a Pele de Aço do Bárbaro fica numa linha própria, RD/Aço Rubi.
 */
const linhasDeRd = (efeitos) => [["RD/Mágica", (e) => e.tipo !== ACO_RUBI, "Arma mágica menor ou média passa metade; maior passa toda"], ["RD/Aço Rubi", (e) => e.tipo === ACO_RUBI, "Só arma de aço rubi passa"]]
  .map(([nome, vale, dica]) => [nome, efeitos.filter(vale), dica]).filter(([, l]) => l.length).map(([nome, l, dica]) => linha("rd", nome, somar(l), { dica }));

/** RE: uma linha por energia; "todas" entra na conta de cada uma. Quem é imune à energia vê "Imune". */
function linhasDeRe(efeitos, imunes) {
  const todas = efeitos.filter((e) => e.tipo === TODAS);
  const saida = [], restam = [];
  const tipos = [...ENERGIAS, ...new Set(efeitos.map((e) => e.tipo).filter((t) => t !== TODAS && !ENERGIAS.includes(t)))];
  for (const tipo of tipos) {
    const comum = ENERGIAS.includes(tipo);
    const proprias = efeitos.filter((e) => e.tipo === tipo);
    const valem = [...proprias, ...(comum ? todas : [])];
    const imune = imunes.filter((e) => chaveDoTipo(e.tipo) === chaveDoTipo(tipo));
    const icone = ICONE[tipo] ?? "";
    if (imune.length) saida.push(linha("re", maiuscula(tipo), { valor: "Imune", contam: imune, fora: valem }, { icone }));
    else if (proprias.length) saida.push(linha("re", maiuscula(tipo), somar(valem), { icone }));
    else if (comum) restam.push(tipo);
  }
  if (todas.length && restam.length) {
    saida.push(linha("re", restam.length === ENERGIAS.length ? "Todas as energias" : maiuscula(emLista(restam)), somar(todas)));
  }
  return saida;
}

/** Imunidades: não têm valor; a mesma, de duas origens, aparece uma vez com as duas. */
function linhasDeImunidade(efeitos) {
  const grupos = new Map();
  for (const e of efeitos) grupos.set(chaveDoTipo(e.tipo), [...(grupos.get(chaveDoTipo(e.tipo)) ?? []), e]);
  return [...grupos.values()].map((g) => ({ nome: maiuscula(g[0].tipo), conta: [...new Set(g.map((e) => e.fonte))].join(" + ") }));
}

/** Só valem numa situação: não entram na conta. */
const situacionais = (efeitos) => efeitos.map((e) => ({ valor: e.valor ?? "", fonte: e.fonte, quando: e.quando,
  nome: e.rotulo ? e.rotulo : e.grupo === "rd" ? (e.tipo === ACO_RUBI ? "RD/Aço Rubi" : "RD/Mágica") : e.tipo === TODAS ? "Todas as energias" : e.tipo === "região" ? "Energia da região" : maiuscula(e.tipo) }));

/** Opções das linhas que o jogador adiciona: os tipos que aparecem nos textos do site. A RD é sempre a mesma. */
const TIPOS_DE_RE = [[TODAS, "Todas"], ...[...ENERGIAS, "essência", "energia negativa", "energia positiva", "sagrado", "profano"].map((t) => [t, maiuscula(t)])];
/** As fontes de Modificadores (xmod_fonte), com o rótulo curto. */
const CURTO = { "": "Outra (soma sempre)", "Talento de Combate": "T. de Combate", "Talento de Perícia": "T. de Perícia", "Talento de Magia": "T. de Magia", "Talento de Destino": "T. de Destino" };
const FONTES = FICHA.repetiveis.mods.salvos.xmod_fonte.opcoes.map((f) => [f, CURTO[f] ?? f]);
const SUGESTOES = ["Ácido", "Atordoamento", "Confusão", "Crítico", "Dano de habilidade", "Doenças", "Eletricidade", "Encantamento", "Energia negativa", "Fogo", "Frio", "Medo",
  "Metamorfose", "Paralisia", "Petrificação", "Sônico", "Sono", "Venenos"];

const decimal = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const metros = (n) => `${String(n).replace(".", ",")}m`;

/** Deslocamentos: o que está escrito na ficha e o que talentos dão (vale o maior). */
export function deslocamentos(system, terraTotal) {
  const base = decimal(system.deslocamento_valor);
  const ganhos = { voo: [], nado: [], escalada: [] };
  const nivel = Object.values(system.rep_class ?? {}).reduce((s, c) => s + (parseInt(c.xclasse_nivel, 10) || 0), 0);
  for (const t of linhasValidas(system)) {
    if (t.xtal_concedido || t.xtal_opcao) continue;
    const { chave } = identificarTalento(t.nome);
    const ganha = (tipo, valor) => { if (valor > 0) ganhos[tipo].push({ valor, fonte: semParenteses(t.nome) }); };
    if (chave === "cacada-incansavel" && estadoDoRanger(system).ven) ganha("voo", 180);
    if (chave === "heranca-extraplanar" && nivel >= 10) ganha("voo", 2 * base);
    if (chave === "alma-do-dragao" && nivel >= 16) ganha("voo", 18);
    if (chave === "ritual-do-lich") ganha("voo", 18);
    if (chave === "dominio-do-ar" && nivel >= 16) ganha("voo", terraTotal);
    for (const e of escolhasDaLinhaEmSlug(t)) {
      const m = /^deslocamento-de-(natacao|escalada)-(\d+)m$/.exec(e);
      if (m) ganha(m[1] === "natacao" ? "nado" : "escalada", Number(m[2]));
    }
  }
  for (const fonte of itensDeEscalada(system)) ganhos.escalada.push({ valor: terraTotal, fonte });
  for (const { nome, desloca } of deslocamentosDasMagias(system)) for (const [tipo, valor] of Object.entries(desloca)) ganhos[tipo].push({ valor, fonte: nome });
  for (const { nome, desloca } of deslocamentosDaForma(system)) for (const [tipo, valor] of Object.entries(desloca)) ganhos[tipo].push({ valor, fonte: nome });
  const feral = passoFeral(system);
  const bonus = Object.values(system.rep_mods ?? {}).filter((m) => m.xmod_tipo === "Deslocamento" && m.xmod_equip).map((m) => String(m.xmod_nome ?? "").trim()).filter(Boolean);
  const outro = (id, rotulo, icone) => {
    const campo = `deslocamento_${id}`, escrito = decimal(system[campo]);
    const ganho = ganhos[id].sort((x, y) => y.valor - x.valor)[0];
    const vale = ganho && ganho.valor > escrito;
    const antes = vale ? ganho.valor : escrito, total = antes && antes + feral;
    return { campo, rotulo, icone, valor: system[campo] ?? 0, total: total ? metros(total) : "—", tem: total > 0, nota: [vale && ganho.fonte, total && feral && `Instinto Feral +${feral}m`].filter(Boolean).join(", ") };
  };
  return [
    { campo: "deslocamento_valor", rotulo: "Terra", icone: "fa-person-running", valor: system.deslocamento_valor ?? 0, total: metros(terraTotal), tem: terraTotal > 0,
      nota: terraTotal === base ? "" : `${terraTotal > base ? "+" : "−"}${metros(Math.abs(terraTotal - base))}`, titulo: terraTotal === base ? "" : bonus.join("; ") },
    outro("voo", "Voo", "fa-feather"), outro("nado", "Natação", "fa-person-swimming"), outro("escalada", "Escalada", "fa-mountain")
  ];
}

/** Contexto do template estatisticas.hbs. */
export function outrasEstatisticas(system, ficha, catalogo = null) {
  const efeitos = efeitosDeDefesa(system, (hab) => ficha.numero(`${hab}_mod`), { classes: catalogo?.classes, opcoes: catalogo?.opcoes, talentos: catalogo?.talentos });
  const de = (grupo) => efeitos.filter((e) => e.grupo === grupo && !e.quando);
  const grupo = (secao, tipo, rotulo, dica, linhas, opcoes) => ({
    secao, rotulo, dica, linhas, situacionais: situacionais(efeitos.filter((e) => e.grupo === tipo && e.quando)), imunidade: tipo === "imune", rd: tipo === "rd",
    vazio: !linhas.length && !efeitos.some((e) => e.grupo === tipo),
    minhas: linhasDe(system, secao).map((l) => ({ id: l.id, ativo: l.xdef_ativo !== false, valor: l.xdef_valor ?? 0, tipo: l.xdef_tipo ?? "", nome: l.xdef_nome ?? "", fontes: FONTES.map(([valor, texto]) => ({ valor, texto, marcada: valor === (l.xdef_fonte ?? "") })),
      opcoes: opcoes?.map(([valor, texto]) => ({ valor, texto, marcada: valor === (l.xdef_tipo ?? "") })) })),
    antiga: system[secao] ?? ""
  });
  return {
    sugestoes: SUGESTOES,
    deslocamentos: deslocamentos(system, ficha.numero("deslocamento_total")),
    grupos: [
      grupo("rds", "rd", "Redução de dano", "Desconta de cada ataque físico: corte, perfuração e esmagamento. Arma mágica menor (e madeira Tollon, a Madeira Negra) ou média (e adamante) passa metade da RD; maior (e aço rubi) passa toda.", linhasDeRd(de("rd"))),
      grupo("res", "re", "Resistência a energia", "Desconta do dano daquele tipo de energia.", linhasDeRe(de("re"), de("imune")), TIPOS_DE_RE),
      grupo("imunidades", "imune", "Imunidades", "Não sofre o efeito. Se algo ignorar a imunidade: metade do dano e +4 no teste de resistência.", linhasDeImunidade(de("imune")))
    ]
  };
}
