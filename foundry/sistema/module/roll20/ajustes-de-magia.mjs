/**
 * O que talentos e habilidades de classe mudam ao lançar uma magia: custo em PM, CD, dano, cura e ataque de toque.
 * - automáticos: sempre valem para aquela magia (Foco em Magia, Dominar Magia, MdC no dano a partir do 10º nível...);
 * - opções da janela Lançar: metamágicos (custo lido do texto do site) e o que depende da situação (em Forma Selvagem,
 *   terceira magia da rodada, alvo morto-vivo...);
 * - sem gastar PM: Item de Poder, Símbolo Sagrado, Domínio da Magia (descontam o uso do dia) e Desejos.
 * Bônus da mesma fonte no mesmo valor não somam (regra da mesa). Modificador de habilidade não tem fonte: soma sempre.
 * Puro (testável em Node).
 */
import { ajustesDoGeomante } from "./geomante.mjs";
import { comJuros, custoDeGerminar, dividirFormula, forcaEmNumeros, opcoesDoNumeromante, sonoComNiveis } from "./numeromante.mjs";
import { ajustesDoClerigo } from "./clerigo.mjs";
import { ajustesDoDruida } from "./druida.mjs";
import { lerDuracao } from "./magias-ativas.mjs";
import { opcaoDaRegraDeTres, opcaoDeAdiar, opcaoDeRoubar, reducaoDeAcelerar, tempoFixo } from "./cronomante.mjs";
import { temHorda } from "./necromante.mjs";
import { escolhasDaLinhaEmSlug, identificarTalento, maiorAtivo } from "./bonus-talentos.mjs";
import { classeDaMagia } from "./conjuracao.mjs";
import { escolasDaLinha } from "./forja.mjs";
import { itensDePoderEmUso } from "./itens-de-poder.mjs";
import { curaAcelerada, reservaDaMagia } from "./magias.mjs";
import { classesDoPersonagem } from "./progressao.mjs";
import { slug } from "./texto.mjs";
import { alvoDoRanger, custoMenorNoTerreno, metamagicosDoGrifo } from "./ranger.mjs";
import { comNome } from "./conta.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;
const sinal = (n) => (n >= 0 ? `+${n}` : `−${-n}`);
const MAGIA = "Talento de Magia";

/** "Execução: Ação Padrão · Alcance: 9 metros · Duração: 1 minuto" → { execucao, alcance, duracao, ... } */
const lerDetalhes = (texto) => Object.fromEntries(String(texto ?? "").split(/\s*·\s*/).map((p) => /^([^:]+):\s*(.*)$/s.exec(p)).filter(Boolean)
  .map(([, k, v]) => [slug(k), v.trim()]));

/** O que se sabe da linha da magia ("" = não se sabe: não esconde nada). */
export function dadosDaMagia(linha, nivel) {
  const d = lerDetalhes(linha.xmagias_detalhes);
  const ou = (a, b) => a || (["Nenhum", "Nenhuma", "0"].includes(String(b ?? "")) ? "" : String(b ?? ""));
  const alcance = ou(d.alcance, linha.xmagias_alcance);
  return { nome: String(linha.xmagias_nome ?? ""), nivel, tempo: ou(d.execucao, linha.xmagias_tempo_execucao), alcance, alvo: d["alvo-area"] ?? "", duracao: d.duracao ?? "",
    // A regra de Concentração do 1.3 mudou a duração: Estender Magia e o Artífice olham a original
    duracaoOriginal: d["duracao-original"] || (d.duracao ?? ""),
    resistencia: ou(d.resistencia, linha.xmagias_resistencia), escola: String(linha.xmagias_descritor ?? ""), cura: Boolean(linha.xmagias_cura),
    tradicao: String(linha.xmagias_procedencia ?? ""), dados: /\d+d\d+/.test(String(linha.xmagias_dano ?? "")), numeros: !["", "0"].includes(String(linha.xmagias_dano ?? "").trim()),
    toque: /^toque/i.test(alcance) || /ataques? de toque/i.test(String(linha.xmagias_descricao ?? "")) };
}

const AREA = /cone|cilindro|esfera|linha|explos|dispers|emana|nuvem|quadrado|cubo|raio de|metros/i;
const pessoalPadrao = (m) => (!m.alcance || /pessoal/i.test(m.alcance)) && (!m.tempo || /padr[ãa]o/i.test(m.tempo));
const causaDano = (m) => !m.cura && m.numeros;

/** Quando cada metamágico serve e o que lembrar no chat (chave = slug do nome). O custo vem do texto do talento. */
const METAMAGICOS = {
  "acelerar-magia": { serve: (m) => !/minuto|hora|dia|semana|2 rodadas/i.test(m.tempo), nota: "ação livre, uma vez por rodada" },
  "ampliar-magia": { serve: (m) => !m.alvo || AREA.test(m.alvo), nota: "área dobrada" },
  "aumentar-magia": { serve: (m) => !m.alcance || /metro|\dm\b|km/i.test(m.alcance), nota: "alcance dobrado" },
  "esculpir-magia": { serve: (m) => !m.alvo || AREA.test(m.alvo), nota: "área trocada" },
  "estender-magia": { serve: (m) => !/instant|permanente|concentra/i.test(m.duracaoOriginal), nota: "duração dobrada" },
  "invocacao-aberrante": { serve: (m) => !m.escola || /invoca/i.test(m.escola), nota: "invocados com o modelo criatura da Tormenta" },
  "magia-camuflada": { serve: () => true, niveis: { 1: "sem gestos", 2: "sem gestos nem palavras", 3: "difícil saber quem conjurou" } },
  "magia-celestial": { serve: causaDano, nota: "dano sagrado" },
  "magia-mortificada": { serve: causaDano, nota: "energia negativa; cura mortos-vivos" },
  "magia-piedosa": { serve: causaDano, nota: "dano não letal" },
  "maximizar-magia": { serve: (m) => m.dados, maximizar: true, nota: "dados no máximo" },
  "potencializar-magia": { serve: (m) => m.numeros, potencializar: true, nota: "efeitos numéricos +50%" },
  "substituicao-elemental": { serve: causaDano, nota: "troca o elemento" },
  "substituicao-elemental-aprimorada": { serve: (m) => causaDano(m) && !/^(nenhum|n[ãa]o)/i.test(m.resistencia), nota: "efeito adicional do elemento se falhar no teste" },
  "toque-longinquo": { serve: (m) => m.toque, nota: "alcance de 12m" }
};

/** Habilidades de 10º nível: somam o modificador da habilidade-chave às magias da classe. cura: também na cura. */
const MOD_NO_DANO = {
  "clerigo:palavra-divino": true, "druida:rito-primordiai": true, "cronomante:expansao-arcana": false, "numeromante:expansao-arcana": false, "necromante:necropotencia": false
};
const DADO_NUMEROMANTICO = ["1d4", "1d6", "1d8", "1d12", "1d20"];

/** +CD que a raça dá às magias arcanas (linha situacional de Modificadores; ligada, já entra na conta geral). */
export const cdDaRaca = (system, tradicao) => (tradicao !== "Arcana" ? 0 : Math.max(0, ...Object.values(system.rep_mods ?? {})
  .filter((m) => m.xmod_origem && !m.xmod_equip && m.xmod_tipo === "Magia CD" && /situacional: magias arcanas/.test(String(m.xmod_nome ?? ""))).map((m) => inteiro(m.xmod_extra))));

/** Bônus de modificador que a classe soma ao dano (e à cura) das magias dela: { nome, cura } ou null. */
export function modNoDano(system, classe) {
  const linhas = Object.values(system.rep_talento ?? {});
  for (const [chave, cura] of Object.entries(MOD_NO_DANO)) {
    const l = chave.startsWith(`${classe}:`) && linhas.find((t) => t.xtal_concedido === chave);
    if (l) return { nome: l.nome, cura };
  }
  const dragoes = classe === "senhor-das-feras" && linhas.find((t) => identificarTalento(t.nome).chave === "tatica-dos-dragoes" && !String(t.xtal_semprereq ?? "").trim());
  return dragoes ? { nome: dragoes.nome, cura: true } : null;
}

/** Itens de poder equipados (Forja). CD e dano do bônus já estão em Modificadores; entre itens vale o maior. */
function ajustesDosItensDePoder(system, linha, m, itens = itensDePoderEmUso(system)) {
  const escolas = escolasDaLinha(linha), saida = [];
  if (!itens.length) return saida;
  const maior = (lista, valor) => lista.reduce((a, x) => (valor(x) > (a ? valor(a) : 0) ? x : a), null);
  const ataque = maior(itens, (i) => i.ataque), ja = maiorAtivo(system, "Item", ["Ataques", "Toques", "Testes"]);
  if (m.toque && ataque && ataque.ataque > ja) saida.push({ id: "item-de-poder", nome: ataque.nome, ataque: ataque.ataque - ja });
  const arcano = maior(itens.filter((i) => i.arcano && escolas.includes(i.arcano.escola)), (i) => i.arcano.valor);
  if (arcano && (m.toque || causaDano(m))) saida.push({ id: "arcano", nome: `Arcano, ${arcano.arcano.escola}`, ataque: m.toque ? arcano.arcano.valor : 0, dano: causaDano(m) ? arcano.arcano.valor : 0 });
  const focal = maior(itens.filter((i) => i.focal && escolas.includes(i.focal.escola)), (i) => i.focal.reduz);
  if (focal) saida.push({ id: "focalizador", nome: `Focalizador, ${focal.focal.escola}`, reduz: focal.focal.reduz });
  if (m.toque && causaDano(m) && itens.some((i) => i.critico)) saida.push({ id: "arcano", nome: "Arcano III", margem: 1, mult: 1, nota: "margem de ameaça e multiplicador +1" });
  if (m.toque && itens.some((i) => i.ignoraRE)) saida.push({ id: "arcano", nome: "Arcano V", nota: "ignora até 20 de RE" });
  if (/pessoal/i.test(m.alcance) && itens.some((i) => i.pessoal)) saida.push({ id: "focalizador", nome: "Focalizador V", nota: "dura 24 horas" });
  return saida;
}

/**
 * Bônus e encantamentos da varinha na magia guardada nela (mesa, 29/12/2026), esteja equipada ou não.
 * A CD da varinha é fixa e soma tudo; dano e ataque já contam os itens equipados, e entre itens vale o maior.
 */
export function ajustesDaVarinha(system, linha, m, poder) {
  if (!poder) return [];
  const ja = maiorAtivo(system, "Item", ["Ataques", "Toques", "Testes"]);
  const direto = { id: "item-de-poder", nome: poder.nome, cd: poder.cd, dano: causaDano(m) ? poder.dano : 0, ataque: m.toque ? Math.max(0, poder.ataque - ja) : 0, fonte: "Item", semFonteNaCd: true };
  return [...(direto.cd || direto.dano || direto.ataque ? [direto] : []), ...ajustesDosItensDePoder(system, linha, m, [{ ...poder, ataque: 0 }])];
}

/**
 * Ajustes possíveis para lançar uma magia.
 * Ajuste: { id, nome, nota, pm, reduz, cd, dano, cura, ataque, fonte, marcado, niveis (menu), uso (linha do talento), ... }
 * @param {object} linha  linha da magia (rep_magiasN)
 * @param {{catalogo, reserva: string|null, nivel: number, numero: (campo: string) => number}} ctx
 * @returns {{autos: object[], opcoes: object[], metamagicos: object[], gratis: object[], magia: object}}
 */
export function ajustesDaMagia(system, linha, { catalogo, reserva = null, nivel = 0, numero = () => 0 }) {
  const m = dadosDaMagia(linha, nivel), forca = forcaEmNumeros(system, linha.xmagias_nome);
  if (sonoComNiveis(system, linha.xmagias_nome)) m.dados = true; // rola quantos níveis dormem
  const talentos = Object.entries(system.rep_talento ?? {}).map(([id, t]) => ({ id, t, chave: t.xtal_opcao ? "" : identificarTalento(t.nome).chave }));
  const validos = talentos.filter((x) => !String(x.t.xtal_semprereq ?? "").trim());
  const talento = (chave) => validos.find((x) => !x.t.xtal_concedido && x.chave === chave) ?? null;
  const daClasse = (chave) => validos.find((x) => x.t.xtal_concedido === chave) ?? null;
  const { id: classe, hab } = classeDaMagia(system, linha, reserva);
  const nivelClasse = classesDoPersonagem(system, catalogo).find((c) => c.id === classe)?.nivel ?? 0;
  const mod = hab ? numero(`${hab}_mod`) : 0;
  const minha = (chave) => (chave.startsWith(`${classe}:`) ? daClasse(chave) : null);
  const autos = [], opcoes = [], metamagicos = [], gratis = [];
  const escolheu = (chave) => validos.some((x) => !x.t.xtal_concedido && x.chave === chave && escolhasDaLinhaEmSlug(x.t).includes(slug(m.nome)));

  /* Automáticos */
  const foco = escolheu("foco-em-magia-aprimorado") ? 4 : escolheu("foco-em-magia") ? 2 : 0;
  if (foco) autos.push({ id: "foco", nome: foco === 4 ? "Foco em Magia Aprimorado" : "Foco em Magia", cd: foco, fonte: MAGIA, nota: foco === 4 ? "atravessa qualquer RD/RE" : "" });
  if (escolheu("dominar-magia")) autos.push({ id: "dominar", nome: "Dominar Magia", reduz: 1 });
  const raca = cdDaRaca(system, m.tradicao);
  if (raca) autos.push({ id: "raca", nome: "Raça (magias arcanas)", cd: raca, fonte: "Raça" });
  const soma = modNoDano(system, classe);
  if (soma && mod) {
    // Habilidade já escolhida à mão na tabela de dano mágico: não soma de novo
    const jaTem = system.dano_magia_mod === `@{${hab}_mod}`;
    autos.push({ id: "mod", nome: soma.nome, dano: jaTem ? 0 : mod, cura: soma.cura ? mod : 0 });
  }
  if (m.cura && talento("dominio-da-cura")) autos.push({ id: "dominio-da-cura", nome: "Domínio da Cura", curaPorPm: 1 });

  autos.push(...ajustesDosItensDePoder(system, linha, m));

  /* Dependem da situação */
  const op = (o) => opcoes.push(o);
  const druida = ajustesDoDruida(system, m, { druida: classe === "druida", dano: causaDano(m), fixa: curaAcelerada(linha), estende: METAMAGICOS["estender-magia"].serve(m), pessoal: /pessoal/i.test(m.alcance) || /^\s*voc[êe]\b/i.test(m.alvo ?? "") });
  autos.push(...druida.autos); druida.opcoes.forEach(op);
  if (classe === "necromante" && /necromancia/i.test(m.escola)) {
    if (talento("ritual-macabro")) {
      op({ id: "macabro", nome: "Ritual Macabro", niveis: { 1: "alvo único: 1 PM a menos", 2: "alvo único morto-vivo: 2 PM a menos" }, reduzPorNivel: true,
        marcado: /^(1|uma?) (criatura|humanoide|animal|morto|cad[áa]ver)/i.test(m.alvo), valor: 1 });
    }
    if (minha("necromante:epidemia")) op({ id: "epidemia", nome: "Epidemia", dobra: true, nota: "o dobro dos PM, o dobro dos alvos" });
  }
  if (temHorda(system) && !/pessoal/i.test(m.alcance)) op({ id: "horda", nome: "Comandar a Horda: em um lacaio", estende: METAMAGICOS["estender-magia"].serve(m), nota: `a mesma magia em todos os seus lacaios e invocações a até 36m dele${METAMAGICOS["estender-magia"].serve(m) ? ", com a duração dobrada" : ""}` });
  const geomante = classe === "geomante-naturalista" ? ajustesDoGeomante(system, m, { dura: Boolean(lerDuracao(m.duracao)) }) : null;
  if (geomante) { autos.push(...geomante.autos); geomante.opcoes.forEach(op); }
  const adiar = classe === "cronomante" ? opcaoDeAdiar(system) : null;
  if (adiar) op(adiar);
  for (const o of opcoesDoNumeromante(system, m, numero("int_mod"))) op(o);
  for (const o of [opcaoDaRegraDeTres(system), opcaoDeRoubar(system, m, Boolean(lerDuracao(m.duracao)))]) if (o) op(o);
  if (minha("cruzado:prece-combate") && pessoalPadrao(m)) {
    op({ id: "prece", nome: "Prece de Combate", pm: 2, nota: nivelClasse >= 12 ? "ação livre" : "ação de movimento" });
    if (talento("resolucao-do-cruzado")) op({ id: "resolucao", nome: "Resolução do Cruzado", exige: "prece", pm: -1, nota: "com a Armadura Sagrada, a Prece custa 1 a menos" });
  }
  if (minha("senhor-das-feras:tatica-matilha") && pessoalPadrao(m)) {
    op({ id: "matilha", nome: "Táticas da Matilha", pm: 2, nota: nivelClasse >= 12 ? "também em todos os companheiros" : "também em um companheiro" });
  }
  if (classe === "ranger" && talento("conjurador-selvagem") && causaDano(m)) {
    op({ id: "selvagem", nome: "Conjurador Selvagem", niveis: { 2: "alvo na Lista de Presas: +2d6", 4: "presa já derrotada antes: +4d6" }, dadosPorNivel: "d6", marcado: Boolean(alvoDoRanger(system)), valor: alvoDoRanger(system) === "r" ? 4 : 2 });
  }
  if (classe === "ranger" && custoMenorNoTerreno(system)) autos.push({ id: "recursos", nome: "Revisar Recursos", reduz: 1 });
  const clerigo = ajustesDoClerigo(system, m, { car: numero("car_mod") });
  autos.push(...clerigo.autos); clerigo.opcoes.forEach(op);
  if (talento("canto-monastico")) {
    const car = numero("car_mod");
    op({ id: "canto", nome: "Canto Monástico", cd: 2, fonte: MAGIA, dano: car, cura: car, semFonteNoDano: true, nota: "gasta uma ação de movimento" });
  }
  const dado = minha("numeromante:dado-numeromantico");
  if (dado) {
    op({ id: "dado", nome: "Dado Numeromântico", rola: DADO_NUMEROMANTICO[marcos(nivelClasse, [5, 10, 15, 20])], fonte: "Classe", uso: dado.id, restam: inteiro(dado.t.usos_atual),
      nota: "soma na CD e no dano" });
  }
  if (talento("especializacao-em-raio") && causaDano(m)) op({ id: "raio", nome: "Especialização em Raio", dano: 4, fonte: MAGIA, marcado: m.toque, nota: "magia de toque" });
  const catalisador = talento("expert-em-catalisador") ? escolhasDaLinhaEmSlug(talento("expert-em-catalisador").t) : [];
  if ((catalisador.includes("cajado") || catalisador.includes("varinha")) && m.toque) {
    op({ id: "catalisador", nome: "Expert em Catalisador", ataque: 2, nota: catalisador.includes("cajado") ? "usando o cajado" : "usando a varinha, toque à distância" });
  }
  if (catalisador.includes("orbe") && causaDano(m) && /explos|esfera/i.test(m.alvo)) op({ id: "catalisador", nome: "Expert em Catalisador", dano: 2, fonte: MAGIA, nota: "usando o orbe" });
  if (daClasse("bruxa-da-tormenta:convite-rubro") && talento("identidade-fraca") && slug(m.nome) === "momento-de-tormenta") {
    op({ id: "convite", nome: "Convite Rubro", reduz: 2, nota: "companheiro a até 18m" });
  }
  if (classe === "numeromante" && m.dados) {
    if (minha("numeromante:dentro-curva")) op({ id: "dentro", nome: "Dentro da Curva", minimo: true, equacoes: Boolean(talento("equacoes-taumatologicas")), marcado: true, nota: talento("equacoes-taumatologicas") ? "Equações Taumatológicas: dados na média ou abaixo viram o máximo" : "dados abaixo da média viram a média" });
    if (minha("numeromante:fora-curva")) op({ id: "fora", nome: "Fora da Curva", umDado: true, nota: "rola um dado e multiplica" });
  }
  if (talento("magia-oculta") && m.numeros) op({ id: "oculta", nome: "Magia Oculta", potencializar: true, nota: "passou no teste de Vontade: Potencializar sem custo" });

  /* Metamágicos: o custo está no texto do talento ("Custo: +4 PM", "Custo: De +1 PM a +3 PM") */
  const menos = { "acelerar-magia": minha("cronomante:celeridade-arcana") ? reducaoDeAcelerar(system) : 0, "potencializar-magia": minha("numeromante:alterar-equacao") ? 1 : 0 };
  const vistos = new Set();
  for (const { chave, t } of validos) {
    if (!chave || t.xtal_concedido || vistos.has(chave)) continue;
    const doCatalogo = (catalogo?.talentos ?? []).find((x) => slug(x.nome) === chave);
    if (!METAMAGICOS[chave] && !/^Metam/i.test(doCatalogo?.grupo ?? "")) continue;
    vistos.add(chave);
    const def = METAMAGICOS[chave] ?? { serve: () => true };
    if (!def.serve(m) || (forca && chave === "potencializar-magia") || geomante?.gratis.includes(chave) || (chave === "estender-magia" && tempoFixo(system, m.nome))) continue;
    const custo = /Custo:\s*(?:De\s*)?\+\s*(\d+)/i.exec(String(doCatalogo?.descricao ?? t.descricao ?? "").replace(/<[^>]+>/g, " "));
    const elementos = chave === "substituicao-elemental" ? validos.filter((x) => x.chave === chave).flatMap((x) => String(x.t.xtal_escolhas || (/\(([^)]*)\)/.exec(x.t.nome) ?? [])[1] || "").split("|")).filter(Boolean) : [];
    metamagicos.push({ ...def, serve: undefined, id: chave, nome: doCatalogo?.nome ?? t.nome, pm: def.niveis ? 0 : Math.max(0, inteiro(custo?.[1]) - (menos[chave] ?? 0)), pmPorNivel: Boolean(def.niveis),
      nota: elementos.length ? elementos.join(", ").toLowerCase() : def.nota ?? "" });
  }
  // Escola do Grifo: sem custo, 2 vezes por dia; quantos na mesma magia, o jogador decide
  if (classe === "ranger") for (const g of metamagicosDoGrifo(system)) if (METAMAGICOS[g.chave].serve(m)) metamagicos.push({ id: g.id, nome: g.nome, pm: 0, restam: g.restam, nota: METAMAGICOS[g.chave].nota });
  // Exclusivos de classe, que funcionam como metamágicos
  if (classe === "cronomante" && talento("ecos")) metamagicos.push({ id: "ecos", nome: "Ecos", pm: Math.max(0, nivel - 1), nota: "o mesmo dano ou efeito se repete na rodada seguinte ao efeito, com outro teste de resistência" });
  if (minha("numeromante:germinar-magia")) metamagicos.push({ id: "germinar", nome: "Germinar Magia", pm: custoDeGerminar(system), repete: 2, nota: "o alvo sofre o efeito duas vezes, com um teste para cada. Não acelere magias na mesma rodada" });
  if (forca) autos.push({ id: "forca", nome: "Força em Números", potencializar: true, nota: `+50% e alcance ou área ×${talento("matematica-teorica") ? 4 : 3}, sem custo` });
  if (!forca && minha("numeromante:multiplicar-metamagia")) {
    if (talento("matematica-teorica")) metamagicos.push({ id: "multiplicar", nome: "Matemática Teórica", pm: 1, nota: "alcance ou área ×4" });
    else if (vistos.has("potencializar-magia") && m.numeros) metamagicos.push({ id: "multiplicar", nome: "Multiplicar Metamagia", pm: 1, exige: "potencializar-magia", nota: "alcance ou área ×3" });
  }

  /* Sem gastar PM */
  const objeto = minha("clerigo:simbolo-sagrado") ?? minha(`${classe}:item-poder`);
  if (objeto) gratis.push({ id: "objeto", nome: objeto.t.nome, uso: objeto.id, restam: inteiro(objeto.t.usos_atual) });
  const dominio = talento("dominio-da-magia");
  if (dominio) gratis.push({ id: "dominio", nome: dominio.t.nome, uso: dominio.id, restam: inteiro(dominio.t.usos_atual) });
  if (slug(system.raca) === "qareen") gratis.push({ id: "desejo", nome: "Desejos (uma vez por dia, a pedido de alguém)", restam: null });
  return { autos, opcoes, metamagicos: comJuros(system, metamagicos), gratis, magia: m, classe };
}

/**
 * Conta do lançamento.
 * @param {number} base  PM da magia ou da versão (Aprimorar)
 * @param {object} ajustes  de ajustesDaMagia
 * @param {{marcados: Record<string, number>, gratis?: string}|null} escolha  id → 1 ou o valor do menu; null = os pré-marcados
 * @param {{dado?: number, system?: object}} extra  resultado do Dado Numeromântico e a ficha (bônus já ligados da mesma fonte)
 */
export function contaDoLancamento(base, ajustes, escolha = null, { dado = 0, system = {} } = {}) {
  const todas = [...ajustes.opcoes, ...ajustes.metamagicos];
  const marcados = escolha?.marcados ?? Object.fromEntries(ajustes.opcoes.filter((o) => o.marcado).map((o) => [o.id, o.valor ?? 1]));
  const usados = [...ajustes.autos];
  for (const o of todas) {
    const valor = inteiro(marcados[o.id]);
    if (valor && (!o.exige || marcados[o.exige]) && o.restam !== 0) usados.push({ ...o, valor });
    else if (!valor && o.senao) usados.push(o.senao);
  }
  const conta = { cd: 0, dano: 0, cura: 0, ataque: 0, dados: [], usos: [], notas: [], margem: 0, mult: 0, potencializar: false, maximizar: false, minimo: false, umDado: false, semAtaque: false, equacoes: false, vezes: 1, divide: 1, curaPorPm: 0,
    // De onde veio cada número, para "Como foi calculado"
    partes: { cd: [], dano: [], cura: [], ataque: [] } };
  const porFonte = { cd: new Map(), dano: new Map() };
  const anotar = (campo, nome, valor) => valor && conta.partes[campo].push({ nome, valor });
  const somar = (campo, valor, fonte, tipos, nome) => {
    if (!valor) return;
    if (!fonte) { conta[campo] += valor; anotar(campo, nome, valor); return; }
    const ja = porFonte[campo].get(fonte) ?? maiorAtivo(system, fonte, tipos);
    conta[campo] += Math.max(0, valor - ja);
    anotar(campo, nome, Math.max(0, valor - ja));
    porFonte[campo].set(fonte, Math.max(ja, valor));
  };
  let pm = base, reduz = 0, dobra = false;
  for (const a of usados) {
    const partes = [];
    const custo = (a.pm ?? 0) + (a.pmPorNivel ? Math.max(0, a.valor - (a.desconto ?? 0)) : 0);
    const menos = (a.reduz ?? 0) + (a.reduzPorNivel ? a.valor : 0);
    pm += custo; reduz += menos; dobra ||= Boolean(a.dobra);
    if (custo || menos) partes.push(`${sinal(custo - menos)} PM`);
    const cd = (a.cd ?? 0) + (a.rola ? dado : 0), dano = (a.dano ?? 0) + (a.rola ? dado : 0);
    somar("cd", cd, a.semFonteNaCd ? "" : a.fonte, ["Magia CD"], a.nome);
    somar("dano", dano, a.semFonteNoDano ? "" : a.fonte, ["Dano Magia", "Danos"], a.nome);
    anotar("cura", a.nome, a.cura); anotar("ataque", a.nome, a.ataque);
    conta.cura += a.cura ?? 0; conta.ataque += a.ataque ?? 0; conta.curaPorPm += a.curaPorPm ?? 0;
    conta.margem += a.margem ?? 0; conta.mult += a.mult ?? 0;
    if (a.rola) partes.push(`${a.rola}: ${dado}`);
    if (cd) partes.push(`CD ${sinal(cd)}`);
    if (ajustes.magia.cura ? a.cura : dano && ajustes.magia.numeros) partes.push(`${ajustes.magia.cura ? `cura ${sinal(a.cura)}` : `dano ${sinal(dano)}`}`);
    if (a.dadosPorNivel) { conta.dados.push(`${a.valor}${a.dadosPorNivel}`); partes.push(`dano +${a.valor}${a.dadosPorNivel}`); }
    if (a.ataque) partes.push(`ataque ${sinal(a.ataque)}`);
    for (const k of ["potencializar", "maximizar", "minimo", "umDado", "semAtaque", "equacoes"]) conta[k] ||= Boolean(a[k]);
    if (a.repete) conta.vezes = conta.vezes > 1 ? 6 : a.repete; // Germinar 2, Dividir para Conquistar 4, os dois 6
    if (a.divide) conta.divide = a.valor;
    if (a.uso) conta.usos.push(a.uso);
    const nota = a.niveis ? (a.pmPorNivel ? a.niveis[a.valor] : "") : a.rola ? "" : a.nota;
    const texto = [partes.join(", "), nota].filter(Boolean).join("; ");
    if (texto) conta.notas.push(`${a.nome}${texto ? ` (${texto})` : ""}`);
  }
  if (dobra) pm *= 2;
  // As reduções nunca deixam uma magia paga abaixo de 1 PM
  conta.gasto = pm <= 0 ? 0 : reduz ? Math.max(1, pm - reduz) : pm;
  const gratis = escolha?.gratis ? ajustes.gratis.find((g) => g.id === escolha.gratis && g.restam !== 0) : null;
  if (gratis) {
    conta.gasto = 0;
    if (gratis.uso) conta.usos.push(gratis.uso);
    conta.notas.push(`${gratis.nome}: sem gastar PM`);
  }
  conta.cura += conta.curaPorPm * conta.gasto;
  anotar("cura", "Pelos PM gastos", conta.curaPorPm * conta.gasto);
  return conta;
}

const MODELO = "&{template:default}";
const ATAQUE_DE_TOQUE = /\{\{(Ataque de toque(?: à distância)?): \[\[1d20\+((?:(?!\]\]).)+)\]\]\}\}/gs;

/** " + 2 + 1", cada número com o nome de quem o deu. */
const comPartes = (conta, campo) => conta.partes[campo].map((p) => ` + ${comNome(p.nome, p.valor)}`).join("");

/** Fórmula de dano ou cura com os ajustes: "6d6 + 5" potencializada → "floor((6d6 + 5)*1.5)". vezes: multiplicador do crítico, que não pega os dados extras. */
export function formulaAjustada(formula, conta, cura = false, nomes = false, vezes = "") {
  const mais = cura ? conta.cura : conta.dano, extras = cura ? "" : conta.dados.map((d) => ` + ${d}`).join("");
  let f = formula.trim();
  if (!vezes) f += extras;
  if (mais && nomes) f += comPartes(conta, cura ? "cura" : "dano");
  else if (mais) f += ` ${mais > 0 ? "+" : "-"} ${Math.abs(mais)}`;
  f = dividirFormula(f, conta.divide);
  if (vezes) f = `(${f})*${vezes}${extras}`;
  const maximo = f.replace(/(\d+)d(\d+)/g, (_, n, faces) => String(n * faces));
  const jogada = f.replace(/(\d+)d(\d+)/g, (_, n, faces) => {
    const min = conta.minimo ? `${conta.equacoes && !conta.umDado ? "eq" : "min"}${Math.floor(faces / 2)}` : "";
    return conta.umDado && Number(n) > 1 ? `(${n}*1d${faces}${min})` : `${n}d${faces}${min}`;
  });
  if (conta.maximizar && conta.potencializar) return `${maximo} + floor((${jogada})/2)`;
  if (conta.potencializar) return `floor((${jogada})*1.5)`;
  return conta.maximizar ? maximo : jogada;
}

/**
 * Macro da magia (depois de macroDeMagia) com a CD, o ataque, o dano ou a cura ajustados e a lista do que valeu.
 * @param {string} dano  dano da linha (entra no lugar de @{xmagias_dano})
 * @param {string} cd    expressão da CD da classe ("" = a da ficha)
 * @param {boolean} nomes  põe em cada número o nome de quem o deu, para "Como foi calculado" (conta.mjs)
 * @param {string} atributo  atributo do conjurador, "@{int_mod}": o ataque da magia usa ele no lugar de Força ou Destreza ("" = o da ficha)
 * @param {boolean} critico  o ataque de toque dá crítico (20/x2, e o que o Arcano III soma) e multiplica o dano, como nas armas
 */
export function macroAjustada(macro, conta, { dano = "", cd = "", atributo = "", nomes = false, critico = false, niveis = "" } = {}) {
  let texto = String(macro ?? "");
  if (cd || conta.cd) texto = texto.replaceAll("@{magia_cd}", `(${cd || "@{magia_cd}"}${conta.cd ? (nomes ? comPartes(conta, "cd") : ` + ${conta.cd}`) : ""})`);
  if (conta.ataque || atributo) {
    texto = texto.replace(/@\{toque_(cac|dis)\}/g, (campo, tipo) =>
      `(${campo}${atributo ? ` - @{toque_${tipo}_mod} + ${atributo}` : ""}${conta.ataque ? (nomes ? comPartes(conta, "ataque") : ` + ${conta.ataque}`) : ""})`);
  }
  // Pelo ataque do Servo Elemental: sem outra jogada e sem crítico
  if (conta.semAtaque) texto = texto.replace(ATAQUE_DE_TOQUE, "");
  let vezes = "";
  const ataques = critico && /\{\{Dano: \[\[/.test(texto) ? [...texto.matchAll(ATAQUE_DE_TOQUE)] : [];
  if (ataques.length) {
    const margem = 20 - (conta.margem ?? 0), mult = 2 + (conta.mult ?? 0), rotulo = `crítico ${margem < 20 ? `${margem}-20` : "20"}/x${mult}`;
    if (ataques.length === 1 && texto.startsWith(MODELO)) {
      // A mesma conta da macro das armas: $[[0]] é o ataque e $[[3]] o multiplicador (1 sem crítico)
      const [linha, nome, bonus] = ataques[0];
      texto = `${MODELO} [[ {[[ {[[1d20cs>${margem} + ${bonus}]], -9999}>[[${margem} + ${bonus}]] ]]*${mult}, 1}dl1 ]]${texto.slice(MODELO.length).replace(linha, () => `{{${nome}: $[[0]] (${rotulo})}}`)}`;
      vezes = "$[[3]]";
    } else texto += `{{Crítico: ${rotulo}, multiplique o dano na mesa}}`; // dois ataques possíveis e um dano só
  }
  const muda = vezes || conta.potencializar || conta.maximizar || conta.minimo || conta.umDado || conta.dano || conta.cura || conta.dados.length || conta.vezes > 1 || conta.divide > 1;
  // Germinar e Dividir para Conquistar rolam de novo; cada parte da Geometria da Magia tem a sua linha
  const linhasDe = (rotulo, formula) => { const partes = conta.divide ?? 1, rola = Array(conta.vezes ?? 1).fill(`[[${formula}]]`).join(" e "); return Array.from({ length: partes }, (_, i) => `{{${rotulo}${partes > 1 ? ` ${i + 1}` : ""}: ${rola}}}`).join(""); };
  if (muda) {
    texto = texto.replace(/\{\{(Dano|Cura): \[\[((?:(?!\]\]).)+)\]\]\}\}/s, (_, rotulo, formula) =>
      linhasDe(rotulo, formulaAjustada(formula.replace("@{xmagias_dano}", nomes ? comNome(rotulo === "Cura" ? "Cura da magia" : "Dano da magia", dano || "0") : dano || "0"), conta, rotulo === "Cura", nomes, rotulo === "Dano" ? vezes : "")));
  }
  if (niveis) texto += linhasDe("Níveis afetados", formulaAjustada(niveis, { ...conta, dano: 0, dados: [] }));
  if (conta.notas.length) texto += `{{Ajustes: ${conta.notas.join("; ")}}}`;
  return texto;
}

/* -------------------------------------------------------------------------------------------- */
/*  Habilidades e talentos que gastam PM ao serem usados (botão de rolar da linha)                 */
/* -------------------------------------------------------------------------------------------- */

const ateTres = (c) => 1 + marcos(c.nivelClasse, [8, 16]);
/** Chave: xtal_concedido ou slug do talento. classe: de quem é a reserva; minimo/maximo: número ou função. */
export const CUSTOS_EM_PM = {
  "cronomante:piscadela": { minimo: 1 }, "geomante-naturalista:forma-pura": { minimo: 5 },
  "dominio-dos-elementos": { classe: "geomante-naturalista", minimo: 5 }, "lamina-profana": { classe: "necromante", minimo: 1 },
  "instinto-de-sobrevivencia": { classe: "senhor-das-feras", minimo: 1, maximo: ateTres }, "generosidade-arcana": { classe: "geomante-naturalista", minimo: 1, maximo: ateTres },
  "afie-antes-de-usar": { classe: "artifice", minimo: 1, maximo: (c) => Math.max(1, c.numero("int_mod") - 3) },
  // 2 PM por +1 da arma, até metade do nível (máximo +5); sem PM, a arma é comum
  "conjurar-arma": { minimo: 0, passo: 2, maximo: (c) => 2 * Math.min(5, c.numero("meio_nivel")) }
};

/** Quanto PM a linha gasta ao ser usada: { minimo, maximo, passo, reserva } ou null. */
export function custoEmPm(system, linha, { catalogo, numero = () => 0 }) {
  const chave = String(linha?.xtal_concedido ?? "") || identificarTalento(linha?.nome).chave;
  const def = linha?.xtal_opcao ? null : CUSTOS_EM_PM[chave];
  if (!def) return null;
  const classe = def.classe ?? (chave.includes(":") ? chave.split(":")[0] : "");
  const c = { numero, nivelClasse: classesDoPersonagem(system, catalogo).find((x) => x.id === classe)?.nivel ?? 0 };
  const reserva = reservaDaMagia(system, "", classe);
  return reserva ? { minimo: def.minimo, maximo: def.maximo ? Math.max(def.minimo, def.maximo(c)) : def.minimo, passo: def.passo ?? 1, reserva } : null;
}

/* -------------------------------------------------------------------------------------------- */
/*  Janela Lançar                                                                                 */
/* -------------------------------------------------------------------------------------------- */

const escapar = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Há o que perguntar? */
export const temOpcoes = (ajustes) => Boolean(ajustes.opcoes.length || ajustes.metamagicos.length || ajustes.gratis.length);

/** Campos dos ajustes na janela Lançar. */
export function conteudoDosAjustes(ajustes) {
  const linha = (o) => {
    const custo = (o.pm ?? 0) - (o.reduz ?? 0);
    const resumo = [custo || o.pm === 0 ? `${sinal(custo)} PM` : "", o.cd && o.id !== "forma" ? `CD ${sinal(o.cd)}` : "", o.dano && !ajustes.magia.cura ? `dano ${sinal(o.dano)}` : "",
      o.cura && ajustes.magia.cura ? `cura ${sinal(o.cura)}` : "", o.ataque ? `ataque ${sinal(o.ataque)}` : "", o.rola ?? "", o.nota,
      o.restam === undefined || o.restam === null ? "" : `${o.restam === 1 ? "resta" : "restam"} ${o.restam} hoje`].filter(Boolean).join("; ");
    if (o.niveis) {
      const itens = Object.entries(o.niveis).map(([v, texto]) => `<option value="${v}"${o.marcado && Number(v) === (o.valor ?? 1) ? " selected" : ""}>${o.pmPorNivel ? `+${Math.max(0, v - (o.desconto ?? 0))} PM: ` : ""}${escapar(texto)}</option>`).join("");
      return `<label class="t13-ajuste menu"><b>${escapar(o.nome)}</b> <select name="aj-${o.id}"><option value="0">não</option>${itens}</select></label>`;
    }
    return `<label class="t13-ajuste"><input type="checkbox" name="aj-${o.id}" value="1"${o.marcado ? " checked" : ""}${o.restam === 0 ? " disabled" : ""}> <span><b>${escapar(o.nome)}</b>${resumo ? ` <small>${escapar(resumo)}</small>` : ""}</span></label>`;
  };
  const bloco = (titulo, itens) => (itens.length ? `<fieldset class="t13-ajustes"><legend>${titulo}</legend>${itens.map(linha).join("")}</fieldset>` : "");
  const autos = ajustes.autos.length ? `<p class="hint">Já entram sozinhos: ${escapar(ajustes.autos.map((a) => a.nome).join(", "))}.</p>` : "";
  const gratis = ajustes.gratis.length ? `<label class="t13-gratis">Sem gastar PM: <select name="gratis"><option value="">não</option>${ajustes.gratis
    .map((g) => `<option value="${g.id}"${g.restam === 0 ? " disabled" : ""}>${escapar(g.nome)}${g.restam === null ? "" : g.restam ? ` (${g.restam} hoje)` : " (já usado hoje)"}</option>`).join("")}</select></label>` : "";
  return `${bloco("Talentos e habilidades", ajustes.opcoes)}${bloco("Metamágicos", ajustes.metamagicos)}${gratis}${autos}`;
}

/** Lê o formulário da janela: { versao, extra, marcados, gratis }. */
export function lerLancamento(campos, { opcoes = [], ajustes = null } = {}) {
  const aprimorar = Boolean(campos.aprimorar?.checked);
  const marcados = {};
  for (const o of ajustes ? [...ajustes.opcoes, ...ajustes.metamagicos] : []) {
    const campo = campos[`aj-${o.id}`];
    if (campo) marcados[o.id] = o.niveis ? inteiro(campo.value) : campo.checked ? 1 : 0;
  }
  return { versao: aprimorar ? opcoes[campos.versao?.value] ?? null : null, extra: aprimorar ? Math.max(0, inteiro(campos.extra?.value)) : 0,
    marcados, gratis: String(campos.gratis?.value ?? "") };
}
