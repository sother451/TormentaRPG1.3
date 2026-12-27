/**
 * O que cada raça dá na ficha, além de atributos, tamanho e deslocamento (racas.mjs):
 * - bonus: linhas em Modificadores. Os fixos entram ligados; os que dependem da situação entram desligados e o
 *   jogador liga quando vale. Cada traço conta como um bônus da fonte "Raça": no mesmo valor, só o maior soma;
 * - naturais: armas naturais, que vão para Ataques;
 * - armas: +1 de ataque com uma arma da raça (entra na rolagem dela);
 * - vagas: talentos da raça, escolhidos na aba Progressão;
 * - pericias: perícias treinadas a mais (pericias.mjs);
 * - habs: perícia que troca de habilidade-chave;
 * - escolhas: o que o jogador escolhe na aba Progressão (guardado em system.xprog_raca, "tracos").
 * O resto (visão, imunidades, magias) fica no texto da linha "Traços" da aba Habilidades.
 * Puro (testável em Node).
 */
import { chaveDaRaca, lerEscolhaDaRaca, racaDoIndice } from "./racas.mjs";

const b = (alvo, valor) => ({ alvo, valor });
const varios = (alvos, valor) => alvos.map((a) => b(a, valor));
const sit = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });
const sitVarios = (alvos, valor, nota) => alvos.map((a) => sit(a, valor, nota));

const FARO = sit("Sobrevivencia", 4, "rastrear pelo faro");
const LUZ = sit("Ataques", -1, "sob a luz do sol ou da magia luz do dia");
const ALTURA = sit("Testes", -4, "medo de altura: acima de 3m ou a até 3m de uma queda");
const ESQUIVA = sit("CA", 4, "contra tamanho Grande ou maior");
const garras = (dano, mais = {}) => ({ nome: "Garras (duas)", dano, ...mais });
const chifres = { nome: "Chifres", dano: "1d6" };
const mordida = { nome: "Mordida", dano: "1d6" };

const TALENTO = { tipo: "geral", rotulo: "Talento da raça" };
const COMBATE = { tipo: "so-combate", rotulo: "Talento de combate da raça" };
const ATRIBUTOS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];
/** Perícias da ficha (nome na tabela Modificadores → nome escrito certo e habilidade-chave). */
export const PERICIAS = {
  "Acrobacia": ["Acrobacia", "DES"], "Adestrar Animais": ["Adestrar Animais", "CAR"], "Atletismo": ["Atletismo", "FOR"],
  "Atuaçao": ["Atuação", "CAR"], "Cavalgar": ["Cavalgar", "DES"], "Conhecimento": ["Conhecimento", "INT"], "Curar": ["Cura", "SAB"],
  "Diplomacia": ["Diplomacia", "CAR"], "Enganaçao": ["Enganação", "CAR"], "Furtividade": ["Furtividade", "DES"],
  "Identificar Magia": ["Identificar Magia", "INT"], "Iniciativa": ["Iniciativa", "DES"], "Intimidaçao": ["Intimidação", "CAR"],
  "Intuiçao": ["Intuição", "SAB"], "Ladinagem": ["Ladinagem", "DES"], "Jogatina": ["Jogatina", "CAR"], "Meditaçao": ["Meditação", "SAB"],
  "Obter Informaçao": ["Obter Informação", "CAR"], "Oficio": ["Ofício", "INT"], "Percepçao": ["Percepção", "SAB"], "Sobrevivencia": ["Sobrevivência", "SAB"]
};
const opcaoDePericia = (alvo, valor) => ({ nome: PERICIAS[alvo][0], hab: PERICIAS[alvo][1], efeitos: [b(alvo, valor)] });
const armas = (...nomes) => nomes.map((nome) => ({ nome, arma: nome }));

const ARMAS_DE_ELFO = armas("Espada Curta", "Espada Longa", "Florete", "Arco Curto", "Arco Longo", "Arco Composto");
const ARMAS_DO_MAR = armas("Tridente", "Rede", "Azagaia");
const ARMAS_SOMBRIAS = armas("Espada Curta", "Florete", "Besta de Mão");
const NO_MAR = sitVarios(["CA", "Acrobacia", "Atletismo", "Furtividade", "Percepçao", "Sobrevivencia"], 2, "embaixo d’água");
const ENCANTAMENTOS = sit("Vontade", 4, "contra encantamentos");
const VENENOS_E_MAGIAS = sit("Resistencias", 4, "contra venenos e magias");
const CD_ARCANA = sit("Magia CD", 2, "magias arcanas");
const MAGIA_E_PERCEPCAO = varios(["Identificar Magia", "Percepçao"], 4);
const escolhaDeArma = (opcoes, mais = {}) => ({ id: "arma", rotulo: "+1 de ataque com a arma", quantas: 1, opcoes, ...mais });

/** Voo de 18m do texto da raça: entra também nas fichas que já existiam (o índice antigo trazia 0). */
const VOO = { deslocamento_voo: 18 };

/** Chave: nome da raça no compêndio (racas-indice.json). */
export const TRACOS = {
  "Anões": { bonus: [VENENOS_E_MAGIAS, ESQUIVA,
    ...sitVarios(["Conhecimento", "Identificar Magia", "Oficio", "Curar", "Intuiçao", "Meditaçao", "Percepçao", "Sobrevivencia"], 2, "pedra e metal")] },
  "Bugbears": { bonus: [...varios(["Furtividade", "Intimidaçao"], 4), FARO] },
  "Caçadoras": { bonus: [...varios(["Atletismo", "Sobrevivencia"], 4), FARO],
    naturais: [garras("1d4"), mordida] },
  "Centauros": { bonus: [ALTURA], naturais: [{ nome: "Cascos", dano: "1d6" }] },
  "Ceratops": { bonus: [b("CA", 2), ALTURA], naturais: [chifres], escolhas: [
    { id: "sexo", rotulo: "Sexo", quantas: 1, opcoes: [
      { nome: "Macho", texto: "+2 em Intimidação, que passa a usar Força", efeitos: [b("Intimidaçao", 2)], habs: { intimidacao: "for" } },
      { nome: "Fêmea", texto: "+2 em duas perícias: Cura, Ofício, Profissão ou Sobrevivência" }] },
    { id: "pericias", rotulo: "+2 em duas perícias", quantas: 2, quando: ["sexo", "Fêmea"],
      opcoes: [...["Curar", "Oficio", "Sobrevivencia"].map((p) => opcaoDePericia(p, 2)), { nome: "Profissão", texto: "A ficha não tem essa perícia: some à mão no teste" }] }] },
  "Elfos": { bonus: [...MAGIA_E_PERCEPCAO, ENCANTAMENTOS, CD_ARCANA], escolhas: [escolhaDeArma(ARMAS_DE_ELFO)] },
  "Elfos-do-Céu": { bonus: [b("Percepçao", 4), ENCANTAMENTOS], campos: VOO },
  "Elfos do Mar": { bonus: NO_MAR, escolhas: [escolhaDeArma(ARMAS_DO_MAR)] },
  "Elfos Sombrios": { bonus: [...MAGIA_E_PERCEPCAO, VENENOS_E_MAGIAS, CD_ARCANA, LUZ], escolhas: [escolhaDeArma(ARMAS_SOMBRIAS)] },
  "Feithnari": { bonus: [b("Percepçao", 4)], campos: VOO },
  "Finntroll": { bonus: [...varios(["Identificar Magia", "Intimidaçao"], 4), sit("Resistencias", 4, "contra magias"), LUZ] },
  "Gnolls": { bonus: [b("CA", 1), FARO], naturais: [mordida] },
  "Gnomos": { bonus: [b("Intuiçao", 4), sit("Oficio", 4, "alquimia"), ESQUIVA] },
  "Goblins": { bonus: [sit("Fortitude", 4, "contra doenças e venenos")],
    escolhas: [{ id: "pericia", rotulo: "+4 em", quantas: 1, opcoes: ["Ladinagem", "Oficio"].map((p) => opcaoDePericia(p, 4)) }] },
  "Halflings": { bonus: [b("Resistencias", 2), b("Enganaçao", 4), sit("Ataques", 1, "armas de arremesso e fundas")], habs: { atletismo: "des" } },
  "Hengeyokais": { escolhas: [{ id: "forma", rotulo: "Forma-base (animal)", livre: true }] },
  "Hobgoblins": { bonus: [b("Furtividade", 4), sit("Oficio", 4, "metalurgia")], vagas: [COMBATE] },
  "Humanos": { vagas: [TALENTO], pericias: { livres: 2 } },
  "Kobolds": { bonus: [b("CA", 1), LUZ] },
  "Lefou": { vagas: [{ tipo: "tormenta", rotulo: "Talento da Tormenta da raça (não tira Carisma)" }], escolhas: [
    { id: "deformidade", rotulo: "Deformidade", quantas: 1, opcoes: [
      { nome: "Articulações flexíveis", efeitos: [b("Acrobacia", 4)] },
      { nome: "Dedos rígidos", texto: "Escalada 4,5m (9m com Deformidade Aprimorada)", campo: "deslocamento_escalada" },
      { nome: "Dentes afiados", efeitos: [b("Intimidaçao", 4)], naturalAprimorada: { nome: "Mordida", dano: "1d4" } },
      { nome: "Mãos membranosas", texto: "Natação 4,5m (9m com Deformidade Aprimorada)", campo: "deslocamento_nado" },
      { nome: "Olhos vermelhos", efeitos: [b("Percepçao", 4)], efeitosAprimorada: [sit("Percepçao", 4, "só para observar")] },
      { nome: "Pele rígida", efeitos: [b("CA", 1)] }] }] },
  "Medusas": { armas: [{ arma: "Arco Curto" }], naturais: [{ nome: "Serpentes", dano: "1d4", semFor: true }] },
  "Meio-Dríades": { bonus: [...varios(["Percepçao", "Sobrevivencia"], 4), sit("Diplomacia", 4, "com animais, druidas e rangers")] },
  "Meio-Elfos": { bonus: [...varios(["Identificar Magia", "Percepçao"], 2), sit("Vontade", 2, "contra encantamentos")],
    vagas: [TALENTO], pericias: { classe: 1 }, escolhas: [
      { id: "variante", rotulo: "Habilidade de uma variante de elfo", quantas: 1, opcoes: [
        { nome: "Elfo: +1 com uma arma élfica" },
        { nome: "Elfo: +4 em Vontade contra encantamentos, imune a Sono", efeitos: [ENCANTAMENTOS] },
        { nome: "Elfo: +4 em Identificar Magia e Percepção", efeitos: MAGIA_E_PERCEPCAO },
        { nome: "Elfo: CD +2 nas magias arcanas", efeitos: [CD_ARCANA] },
        { nome: "Elfo: Visão na Penumbra" }, { nome: "Elfo: Braquiação" }, { nome: "Elfo: Vigilância" },
        { nome: "Elfo-do-Céu: +4 em Percepção", efeitos: [b("Percepçao", 4)] },
        { nome: "Elfo-do-Céu: voo 18m", campo: "deslocamento_voo", valor: 18 },
        { nome: "Elfo do Mar: +1 com uma arma do mar" },
        { nome: "Elfo do Mar: Terreno Predileto (embaixo d’água)", efeitos: NO_MAR },
        { nome: "Elfo do Mar: Percepção às Cegas 12m (embaixo d’água)" },
        { nome: "Elfo do Mar: enfeitiçar animal (só aquáticos)" },
        { nome: "Elfo Sombrio: +1 com uma arma sombria" },
        { nome: "Elfo Sombrio: +4 contra venenos e magias", efeitos: [VENENOS_E_MAGIAS] },
        { nome: "Elfo Sombrio: Visão no Escuro" }] },
      escolhaDeArma(ARMAS_DE_ELFO, { quando: ["variante", "Elfo: +1 com uma arma élfica"] }),
      escolhaDeArma(ARMAS_DO_MAR, { id: "arma-mar", quando: ["variante", "Elfo do Mar: +1 com uma arma do mar"] }),
      escolhaDeArma(ARMAS_SOMBRIAS, { id: "arma-sombria", quando: ["variante", "Elfo Sombrio: +1 com uma arma sombria"] })] },
  "Meio-Elfos do Mar": { bonus: varios(["Percepçao", "Sobrevivencia"], 2), vagas: [TALENTO], pericias: { classe: 1 } },
  "Meio-Orcs": { bonus: [b("Intimidaçao", 4)], vagas: [COMBATE] },
  "Minauros": { escolhas: [
    { id: "tracos", rotulo: "Traços da raça", quantas: 3, opcoes: [
      { nome: "+2 em uma habilidade" }, { nome: "1 talento", vaga: TALENTO }, { nome: "1 perícia treinada da classe", pericias: { classe: 1 } },
      { nome: "+4 em Diplomacia e Obter Informação", efeitos: varios(["Diplomacia", "Obter Informaçao"], 4) }] },
    { id: "habilidade", rotulo: "+2 na habilidade", quantas: 1, quando: ["tracos", "+2 em uma habilidade"],
      opcoes: ATRIBUTOS.map((a) => ({ nome: a, efeitos: [b(a, 2)] })) }] },
  "Minaques": { bonus: [b("CA", 1), ...varios(["Atletismo", "Sobrevivencia"], 4)] },
  "Minotauros": { bonus: [b("CA", 1), FARO, sit("Sobrevivencia", 8, "não se perder"), ALTURA], naturais: [chifres] },
  "Moreaus": { vagas: [{ tipo: "moreau", rotulo: "Talento Moreau da raça" }, TALENTO], pericias: { classe: 1 } },
  "Nagahs": { bonus: [b("CA", 2), b("Enganaçao", 4), sit("Fortitude", 4, "contra venenos"), sit("Percepçao", -2, "ouvir"),
    sit("Resistencias", -4, "contra música e magias de bardo, frio e gelo")], naturais: [{ nome: "Cauda", dano: "1d6" }],
    escolhas: [{ id: "sexo", rotulo: "Sexo", quantas: 1, opcoes: [
      { nome: "Fêmea", texto: "+2 em Atuação, Diplomacia e Enganação (blefar) usando a cauda",
        efeitos: [...sitVarios(["Atuaçao", "Diplomacia"], 2, "usando a cauda"), sit("Enganaçao", 2, "blefar usando a cauda")] },
      { nome: "Macho", texto: "+2 em Acrobacia e Atletismo usando a cauda", efeitos: sitVarios(["Acrobacia", "Atletismo"], 2, "usando a cauda") }] }] },
  "Nimbus": { bonus: [b("Diplomacia", -2)], escolhas: [
    { id: "bizarra", rotulo: "Característica Bizarra: +4 em duas perícias da habilidade sorteada", quantas: 2, doAtributo: true,
      opcoes: Object.keys(PERICIAS).map((p) => ({ ...opcaoDePericia(p, 4), daClasse: true })) },
    { id: "energia", rotulo: "Resistência à energia 10 (sorteada)", quantas: 1,
      opcoes: ["Ácido", "Eletricidade", "Fogo", "Frio", "Sônico", "Essência"].map((nome) => ({ nome })) }] },
  "Orcs": { bonus: [b("Intimidaçao", 4), sit("Oficio", 4, "minerador"), b("Dano CaC", 1), LUZ], vagas: [COMBATE] },
  "Pteros": { bonus: [b("Sobrevivencia", 2), sit("Atletismo", 2, "escalar"), sit("Percepçao", 4, "observar"), sit("Sobrevivencia", 8, "não se perder"),
    ...sitVarios(["Ladinagem", "Oficio"], -2, "habilidade manual")], naturais: [garras("1d6", { nome: "Garras dos pés (duas, voando)" })],
    escolhas: [{ id: "parceiro", rotulo: "Ligação Natural", quantas: 1, opcoes: [
      { nome: "Tem parceiro(a)" }, { nome: "Sem parceiro(a)", texto: "Recebe um talento adicional", vaga: TALENTO }] }] },
  "Qareen": { escolhas: [{ id: "descendencia", rotulo: "Descendência", quantas: 1, opcoes: [
    { nome: "Água", texto: "Resistência a frio e ácido 5" }, { nome: "Ar", texto: "Resistência a eletricidade e sônico 5" },
    { nome: "Fogo", texto: "Resistência a fogo 5" }, { nome: "Terra", texto: "Redução de dano 3/cortante ou perfurante" },
    { nome: "Luz", texto: "Resistência a eletricidade 10" }, { nome: "Trevas", texto: "Resistência a ácido e energia negativa 5" }] }] },
  "Sklirynei": { pericias: { classe: 1 } },
  "Sulfure": { bonus: varios(["Enganaçao", "Furtividade"], 2) },
  "Trogloditas": { bonus: [b("CA", 2), b("Furtividade", 4), sit("Furtividade", 8, "em áreas rochosas"), sit("Resistencias", -4, "contra frio e gelo")],
    naturais: [mordida] },
  "Velocis": { bonus: [b("Sobrevivencia", 2), FARO, sit("Atletismo", 8, "saltar")],
    vagas: [1, 2].map(() => ({ tipo: "lista", rotulo: "Talento da raça",
      nomes: ["Corrida", "Faro Discriminatório", "Foco em Perícia (Iniciativa)", "Corredor Veloz"] })) }
};

/** Traços da raça da ficha (ou null). */
export const tracosDaRaca = (system) => racaDoIndice(TRACOS, system?.raca);

/** Escolhas salvas, só se são da raça que está na ficha: { id: [nomes] }. */
function escolhidos(system) {
  const e = lerEscolhaDaRaca(system);
  return e.raca === String(system.raca ?? "").trim() ? e.tracos ?? {} : {};
}

const visivel = (def, feitas) => !def.quando || (feitas[def.quando[0]] ?? []).includes(def.quando[1]);

/** Opções marcadas (só das escolhas que valem agora). */
export function opcoesMarcadas(system) {
  const raca = tracosDaRaca(system);
  if (!raca) return [];
  const feitas = escolhidos(system);
  return (raca.escolhas ?? []).filter((d) => !d.livre && visivel(d, feitas)).flatMap((d) =>
    d.opcoes.filter((o) => (feitas[d.id] ?? []).slice(0, d.quantas).includes(o.nome)).map((o) => ({ ...o, escolha: d.id })));
}

const sinal = (n) => (n >= 0 ? `+${n}` : String(n));

/** Escolhas da raça para a aba Progressão. */
export function escolhasDaRaca(system) {
  const raca = tracosDaRaca(system);
  if (!raca) return [];
  const feitas = escolhidos(system);
  const { atributos = [], raca: daRaca } = lerEscolhaDaRaca(system);
  const sorteado = daRaca === String(system.raca ?? "").trim() ? atributos[0] : "";
  return (raca.escolhas ?? []).filter((d) => visivel(d, feitas)).map((d) => {
    const marcadas = (feitas[d.id] ?? []);
    if (d.livre) return { id: d.id, rotulo: d.rotulo, livre: true, valor: marcadas[0] ?? "", pendente: !marcadas[0], faltam: marcadas[0] ? 0 : 1 };
    const opcoes = d.opcoes.filter((o) => !d.doAtributo || !sorteado || o.hab === sorteado || marcadas.includes(o.nome));
    const n = opcoes.filter((o) => marcadas.includes(o.nome)).length;
    return { id: d.id, rotulo: d.rotulo, max: d.quantas, varias: d.quantas > 1, feitas: n, faltam: Math.max(0, Math.min(d.quantas, opcoes.length) - n), pendente: n < Math.min(d.quantas, opcoes.length),
      opcoes: opcoes.map((o) => ({ nome: o.nome, marcada: marcadas.includes(o.nome), travada: !marcadas.includes(o.nome) && n >= d.quantas,
        texto: o.texto ?? (o.efeitos ?? []).map((e) => `${sinal(e.valor)} em ${PERICIAS[e.alvo]?.[0] ?? e.alvo}`).join(", ") })) };
  });
}

/** Muda uma escolha no objeto salvo em xprog_raca (altera `e`). traco = { id, nome, marcar } ou { id, nome } (troca). */
export function mudarTraco(system, e, { id, nome, marcar }) {
  const def = tracosDaRaca(system)?.escolhas?.find((d) => d.id === id);
  if (!def) return;
  const atuais = e.tracos?.[id] ?? [];
  let novas;
  if (def.livre || marcar === undefined) novas = nome ? [nome] : [];
  else if (marcar) novas = atuais.includes(nome) || atuais.length >= def.quantas ? atuais : [...atuais, nome];
  else novas = atuais.filter((x) => x !== nome);
  e.tracos = { ...e.tracos, [id]: novas };
}

/** Tem a Deformidade Aprimorada valendo? (muda a deformidade do Lefou) */
export const aprimorada = (system) => Object.values(system.rep_talento ?? {}).some((t) => /^deformidade aprimorada/i.test(String(t.nome ?? "")) && !String(t.xtal_semprereq ?? "").trim());

/** Linhas de Modificadores da raça: [{ origem, nome, tipo, valor, situacional }]. */
export function bonusDosTracos(system) {
  const raca = tracosDaRaca(system);
  if (!raca) return [];
  const chave = chaveDaRaca(raca.nome);
  const mais = aprimorada(system);
  const linha = (origem, nome, e) => ({ origem, tipo: e.alvo, valor: e.valor, situacional: Boolean(e.situacional),
    nome: `${nome}${e.situacional ? ` (situacional: ${e.nota})` : ""}` });
  return [
    ...(raca.bonus ?? []).map((e, i) => linha(`raca:${chave}:${i}#0`, raca.nome, e)),
    ...opcoesMarcadas(system).flatMap((o) => ((mais && o.efeitosAprimorada) || o.efeitos || [])
      .map((e, i) => linha(`raca:${chave}:${o.escolha}:${chaveDaRaca(o.nome)}:${i}#0`, `${raca.nome} — ${o.nome}`, e)))
  ];
}

/** Armas com +1 de ataque pela raça. */
export const armasDaRaca = (system) => [...(tracosDaRaca(system)?.armas ?? []), ...opcoesMarcadas(system)].map((o) => o.arma).filter(Boolean);

/** Vagas de talento da raça para a aba Progressão. */
export function vagasDaRaca(system) {
  const raca = tracosDaRaca(system);
  if (!raca) return [];
  const chave = chaveDaRaca(raca.nome);
  return [...(raca.vagas ?? []).map((v, i) => ({ ...v, id: `raca-${chave}-${i + 1}` })),
    ...opcoesMarcadas(system).filter((o) => o.vaga).map((o) => ({ ...o.vaga, id: `raca-${chave}-${o.escolha}` }))];
}

/** Carisma perdido por talento da Tormenta: 2, ou 1 para o Lefou. */
export const carismaPorTalentoDaTormenta = (system) => (tracosDaRaca(system)?.nome === "Lefou" ? 1 : 2);

/** Talento que o Lefou ganha pela raça: não tira Carisma. */
export const semPenalidadeDeCarisma = (system, vaga) =>
  tracosDaRaca(system)?.nome === "Lefou" && String(vaga ?? "").startsWith(`raca-${chaveDaRaca("Lefou")}-`);

/** Perícias treinadas a mais pela raça e perícias que contam como de classe. */
export function periciasDaRaca(system) {
  const marcadas = opcoesMarcadas(system);
  const soma = { livres: 0, classe: 0, daClasse: marcadas.filter((o) => o.daClasse).map((o) => o.nome) };
  for (const p of [tracosDaRaca(system)?.pericias, ...marcadas.map((o) => o.pericias)]) {
    soma.livres += p?.livres ?? 0;
    soma.classe += p?.classe ?? 0;
  }
  return soma;
}

const HAB_PADRAO = { atletismo: "for", intimidacao: "car" };

/**
 * Update do que a raça põe direto na ficha: armas naturais em Ataques, habilidade-chave de perícia e o
 * deslocamento da deformidade. O que já entrou fica anotado em xprog_raca ("feito"): se o jogador apagar a arma
 * ou mudar a perícia à mão, não volta. Devolve {} quando não há nada a fazer.
 */
export function sincronizacaoDaRaca(system, { novoId, apagar }) {
  const update = {};
  const raca = tracosDaRaca(system);
  const e = lerEscolhaDaRaca(system);
  const marcadas = opcoesMarcadas(system);
  const mais = aprimorada(system);
  const chave = raca ? chaveDaRaca(raca.nome) : "";
  const antes = e.feito ?? {};
  const feito = { armas: [], habs: {}, campos: {} };

  // Armas naturais
  const naturais = raca ? [...(raca.naturais ?? []), ...(mais ? marcadas.map((o) => o.naturalAprimorada).filter(Boolean) : [])] : [];
  const desejadas = new Map(naturais.map((n) => [`raca:${chave}:${n.nome}`, n]));
  const naFicha = new Set();
  for (const [id, a] of Object.entries(system.rep_arma ?? {})) {
    const origem = String(a.xarma_origem ?? "");
    if (!origem.startsWith("raca:")) continue;
    if (desejadas.has(origem)) naFicha.add(origem);
    else Object.assign(update, apagar("system.rep_arma", id));
  }
  let ordem = Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0));
  for (const [origem, n] of desejadas) {
    feito.armas.push(origem);
    if (naFicha.has(origem) || antes.armas?.includes(origem)) continue;
    update[`system.rep_arma.${novoId()}`] = { xarma_origem: origem, xarma_nome: n.nome, xarma_tipo: "@{ataque_cac}", xarma_dano: n.dano,
      xarma_habilidade: n.semFor ? "0" : "@{for_mod}", xarma_critico: 20, xarma_multiplicador: 2, xarma_municao: "0", ordem: ++ordem };
  }

  // Habilidade-chave de perícia (Halfling: Atletismo por DES; Ceratops macho: Intimidação por FOR)
  const habs = Object.assign({}, raca?.habs, ...marcadas.map((o) => o.habs ?? {}));
  for (const p of new Set([...Object.keys(antes.habs ?? {}), ...Object.keys(habs)])) {
    if (habs[p]) feito.habs[p] = habs[p];
    if (habs[p] === antes.habs?.[p]) continue;
    const campo = `${p}_hab`;
    const nova = `@{${habs[p] ?? HAB_PADRAO[p]}_mod}`;
    // Ao sair, só desfaz o que a raça tinha posto
    if (!habs[p] && system[campo] !== `@{${antes.habs[p]}_mod}`) continue;
    if (system[campo] !== nova) update[`system.${campo}`] = nova;
  }

  // Deslocamento da raça e das escolhas dela (deformidade do Lefou, voo do Meio-Elfo)
  const campos = { ...raca?.campos, ...Object.fromEntries(marcadas.filter((o) => o.campo).map((o) => [o.campo, o.valor ?? (mais ? 9 : 4.5)])) };
  for (const c of new Set([...Object.keys(antes.campos ?? {}), ...Object.keys(campos)])) {
    if (campos[c]) feito.campos[c] = campos[c];
    if (campos[c] === antes.campos?.[c]) continue;
    // Já tem esse deslocamento ou um maior (posto à mão): fica
    if (campos[c] && antes.campos?.[c] === undefined && Number(system[c]) >= campos[c]) continue;
    // Trocou de raça: o deslocamento da raça nova já entrou por atualizacaoDeRaca
    if (!campos[c] && Number(system[c]) !== antes.campos[c]) continue;
    if (Number(system[c]) !== (campos[c] ?? 0)) update[`system.${c}`] = campos[c] ?? 0;
  }

  const vazio = !feito.armas.length && !Object.keys(feito.habs).length && !Object.keys(feito.campos).length;
  const [novo, velho] = [vazio ? null : feito, e.feito ?? null];
  if (JSON.stringify(novo) !== JSON.stringify(velho)) {
    // Só o "feito": a raça salva é a atualizacaoDeRaca quem troca (junto com tamanho e deslocamento)
    const base = { ...e };
    if (novo) base.feito = novo; else delete base.feito;
    update["system.xprog_raca"] = JSON.stringify(base);
  }
  return update;
}
