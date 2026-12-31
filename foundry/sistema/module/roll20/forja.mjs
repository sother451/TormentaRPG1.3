/**
 * Forja: armas, armaduras, escudos, itens de poder e varinhas criados na ficha, pela mesma regra da Forja do site (dados em forja-dados.mjs).
 * - O item guarda a RECEITA (xitem_forja): { tipo, nome, base, material, tamanho, melhorias: [ids], bonus, encantos: { id: nível }, poderes: [ids], escolhas }.
 *   Os números saem dela a cada leitura, no mesmo formato das peças prontas (pecas-magicas.mjs), que é quem aplica na ficha.
 * - Reserva: o bônus mágico vai de +1 a +10; cada +1 vira bônus direto ou ocupa um slot de encantamento. Os dois vão até 5.
 * - Aprimoramentos: quantos quiser, sem repetir. Obra-prima não acompanha Magistral (arma) nem Sob Medida (armadura e escudo).
 * - Escudo (usuário, 29/12/2026): o bônus direto vale na CA e, no ataque com ele, em acerto e dano, como numa arma.
 * - Item de poder: varinha, cajado, orbe, cetro ou símbolo sagrado; o bônus direto vale em CD, ataque e dano das magias.
 * - Varinha: uma magia (receita: { magia: id, feitor }), com bônus e encantamentos de item de poder, se quiser. O limite de quem faz só avisa: Criar Consumíveis: até o 5º ciclo e com criatura como alvo;
 *   Artífice: até o 6º, ou 7º com Para Armar um Exército, qualquer alvo (usuário, 29/12/2026). O lançamento é de itens-de-poder.mjs.
 * - Cada efeito tem um tipo: "auto" (a ficha soma), "situacao" (caixa para marcar na hora) ou "lembrete" (texto, resolvido na mesa).
 * Puro (testável em Node).
 */
import { FORJA } from "./forja-dados.mjs";
import { MAGIAS } from "./magias-da-forja.mjs";
import { ARMADURAS_BASE, ARMAS_BASE } from "./pecas-base.mjs";
import { slug } from "./texto.mjs";

export const ROMANOS = ["", "I", "II", "III", "IV", "V"];
export const CORPO = "Ataque Desarmado";
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const b = (alvo, valor) => ({ alvo, valor });
const sit = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });
const re = (valor, tipo) => ({ grupo: "re", valor, tipo });
const achar = (lista, id) => lista.find((x) => x.id === id);
/** Perícias de Carisma, menos Intimidação (Matéria Vermelha). */
const DE_CARISMA = ["Adestrar Animais", "Atuaçao", "Diplomacia", "Enganaçao", "Obter Informaçao"];
const PENALIDADE_VERMELHA = DE_CARISMA.map((p) => b(p, -2));

/* -------------------------------------------------------------------------------------------- */
/*  O que cada parte da receita faz                                                              */
/* -------------------------------------------------------------------------------------------- */

const MELHORIAS_DE_ARMA = {
  "precisa": { tipo: "auto", faz: (d) => { d.margem += 1; } },
  "obra-prima": { tipo: "auto" }, "magistral": { tipo: "auto" }, // refinoDe
  "macica": { tipo: "auto", faz: (d) => { d.multMais += 1; } },
  "macabra": { tipo: "auto", itens: [b("Intimidaçao", 2), b("Diplomacia", -2)] },
  "equilibrada": { tipo: "situacao", itens: [sit("Ataque CaC", 2, "manobras com esta arma")] },
  "cravejada-joias": { tipo: "auto", itens: [b("Enganaçao", 2)] },
  "brutal": { tipo: "auto", faz: (d) => d.mods.push(["Brutal", 1]) },
  "banhada-ouro": { tipo: "auto", itens: [b("Diplomacia", 2)] }
};
const MELHORIAS_DE_PROTECAO = {
  "espinhos-escudo": { tipo: "auto" }, // golpeDoEscudo
  "espinhos-armadura": { tipo: "lembrete", nota: "espinhos: quem agarrar você, ou for agarrado, sofre dano igual ao seu modificador de Força, na manobra e no início de cada turno seu" },
  "obra-prima": { tipo: "auto" }, "sob-medida": { tipo: "auto" },
  "reforcada": { tipo: "auto", faz: (d) => { d.caMais += 1; d.penMais -= 2; } },
  "delicada": { tipo: "auto", faz: (d) => { d.desMais += 2; } },
  "polida": { tipo: "situacao", itens: [sit("CA", 2, "primeira rodada")] },
  "selada": { tipo: "auto", itens: [b("Resistencias", 1)] },
  "banhado-ouro": { tipo: "auto", itens: [b("Diplomacia", 2)] },
  "cravejado-joias": { tipo: "auto", itens: [b("Enganaçao", 2)] },
  "macabro": { tipo: "auto", itens: [b("Intimidaçao", 2), b("Diplomacia", -2)] }
};

/** Tamanho da arma: só muda o dano do adamante (1d4 por categoria acima de Pequeno). */
export const TAMANHOS = [["media", "Média", "1d4"], ["grande", "Grande", "2d4"], ["enorme", "Enorme", "3d4"]];
const MATERIAIS_NA_ARMA = {
  "aco-rubi": { tipo: "lembrete", nota: "aço rubi: contra RD, conta como arma mágica maior (passa toda a RD)" },
  "adamante": { tipo: "auto", nota: "adamante: contra RD, conta como arma mágica média", faz: (d, { r }) => d.extras.push(["Adamante", (TAMANHOS.find(([t]) => t === r.tamanho) ?? TAMANHOS[0])[2]]) },
  "gelo-eterno": { tipo: "auto", faz: (d) => d.extras.push(["Frio (gelo eterno)", "1d4"]) },
  "madeira-negra": { tipo: "lembrete", nota: "madeira negra: contra RD, conta como arma mágica menor" },
  "materia-vermelha": { tipo: "auto", itens: PENALIDADE_VERMELHA, faz: (d) => d.extras.push(["Matéria Vermelha", "1d6"]),
    nota: "matéria vermelha: o 1d6 não vale contra aberrantes; a cada acerto corpo a corpo você sofre 1 de dano (menos Lefou)" },
  "mitral": { tipo: "auto", faz: (d) => { d.margem += 1; } },
  "prata": { tipo: "lembrete", nota: "prata: fere gravemente licantropos" }
};
/** Armadura leve, média, pesada e escudo. Mitral e o RD do adamante nas armaduras são de pecas-magicas.mjs. */
const porTipo = (d, leve, media, pesada) => ({ leve, media, pesada })[d.categoria] ?? leve;
const MATERIAIS_NA_PROTECAO = {
  "adamante": { tipo: "auto", faz: (d) => { if (d.tipo === "escudo") d.defesa.push({ grupo: "rd", valor: 1, tipo: "mágica" }); } },
  "madeira-negra": { tipo: "auto", faz: (d) => d.defesa.push({ grupo: "rd", valor: 1, tipo: "mágica" }) },
  "gelo-eterno": { tipo: "auto", faz: (d) => d.defesa.push(re(porTipo(d, 2, 5, 10), "frio")) },
  "materia-vermelha": { tipo: "auto", itens: PENALIDADE_VERMELHA, faz: (d) => d.notas.push(`matéria vermelha: ataques contra você têm ${porTipo(d, 10, 20, 30)}% de chance de falha (menos os de aberrantes)`) },
  "mitral": { tipo: "auto" }
};

/**
 * Encantamentos de arma: por nível, [tipo, nota, a partir de que nível a nota sai]. `faz(d, n, c)` põe os números do nível n.
 * d: a peça em construção; c: { r, forca, bondoso, maligno }.
 */
const A = "auto", S = "situacao", L = "lembrete";
const ENCANTOS = {
  "afiado": {
    niveis: [[L, "críticos ignoram 10 de RD"], [A], [L, "cada acerto causa também 1 de dano de Constituição (menos em imunes a críticos)"], [A],
      [L, "20 natural arranca a cabeça; em imunes a críticos, 5d6 de essência, que o crítico multiplica"]],
    faz: (d, n) => { if (n >= 2) { d.afiado = n >= 4 ? 2 : 1; d.margem += d.afiado; } }
  },
  "anti-criatura": {
    niveis: [[L, "alarme só para você quando uma criatura do tipo chega a 30m"], [S], [S], [S], [L, "vantagem nas resistências contra o tipo escolhido"]],
    faz: (d, n, { r }) => {
      const tipos = [r.escolhas.criatura, n >= 3 ? r.escolhas.criatura2 : ""].filter(Boolean).join(" ou ");
      if (n >= 2) d.situacoes.push({ rotulo: `contra ${tipos}`, ataque: n >= 4 ? 4 : 2, extras: [["Anti-Criatura", n >= 4 ? "4d6" : "2d6"]] });
    }
  },
  "armazenar-magia": {
    niveis: [[L, "guarda uma magia de até 1º nível, lançada ao acertar (ação livre)", 4], [L, "vê auras mágicas a 3m"], [L, "50% de chance de a magia guardada não ser gasta"],
      [L, "guarda magia de até 3º nível, lançada ao acertar (ação livre)"], [L, "guarda até 3 magias diferentes"]]
  },
  "disparo": {
    niveis: [[L, "corpo a corpo: pode ser arremessada a 9m; arremesso e disparo: alcance +9m"], [L, "volta à mão no início do seu próximo turno", 4], [L, "atinge incorpóreos sem chance de falha"],
      [L, "volta à mão logo depois do ataque"], [L, "ricocheteia num segundo alvo a até 9m, com a mesma jogada; você não pode ser desarmado"]]
  },
  "defensora": {
    niveis: [[A, "a CA da Defensora não soma com escudo"], [L, "cada acerto restaura 1 PV e 1 PM", 4], [A], [L, "cada acerto restaura 3 PV e 3 PM"], [L, "ataques contra você têm 50% de chance de falha"]],
    faz: (d, n) => { const ca = n >= 3 ? 4 : 2; d.itens.push({ alvo: "CA", valor: (c) => Math.max(0, ca - c.escudo) }); }
  },
  "elemental": {
    niveis: [[L, "temperaturas extremas não afetam você (Suportar Elementos)"], [A], [A], [L, "no crítico, os dados do elemento são d12"], [L, "o dano da arma também é do elemento"]],
    faz: (d, n, { r }) => { if (n >= 2) d.extras.push([maiuscula(r.escolhas.elemento), n >= 3 ? "2d6" : "1d6"]); }
  },
  "divino": {
    niveis: [[L, "dano não letal, liga e desliga com ação livre"], [A], [L, "pode curar no lugar de ferir, liga e desliga com ação livre"], [A],
      [L, "ignora 10 de RD e causa 1 nível negativo no alinhamento oposto; ou restaura 1 nível perdido e 1 de dano de habilidade"]],
    faz: (d, n, { bondoso, maligno }) => {
      if (n < 2) return;
      d.extras.push([maligno ? "Energia Negativa" : "Sagrado", n >= 4 ? "5d6" : "3d6"]);
      // Neutro escolhe no começo do dia
      if (!bondoso && !maligno) d.situacoes.push({ rotulo: "hoje é Energia Negativa (no lugar do Sagrado)", troca: { Sagrado: "Energia Negativa" } });
    }
  },
  "dancarina": {
    niveis: [[L, "terreno difícil não afeta você"], [A], [L, "solta no ar (ação livre), ataca sozinha por três rodadas"], [A, "sacar é ação livre; uma vez por dia, rola a iniciativa de novo"],
      [L, "BBA conta como +4 para o número de ataques"]],
    faz: (d, n) => { if (n >= 2) d.itens.push(b("Iniciativa", n >= 4 ? 8 : 4)); }
  },
  "primal": {
    niveis: [[L, "Intuir Direções permanente"], [A, "+10 na manobra separar contra armas e objetos refinados", 4], [A, "cada acerto causa também seu modificador de Força em todos a até 3m, menos você"],
      [A, "+15 na manobra separar contra armas e objetos refinados"], [L, "ao derrubar um inimigo, move e ataca outro (uma vez por rodada)"]],
    faz: (d, n, { forca }) => {
      if (n >= 2) d.mods.push(["Primal", n >= 4 ? 6 : 4]);
      if (n >= 3 && forca > 0) d.extras.push(["Primal (Força)", String(forca)]);
    }
  },
  // Itens de poder: os números são de pecaForjada
  "arcano": {
    niveis: [[A], [A], [L, "ataques de magia com este item: margem de ameaça e multiplicador +1"], [A], [L, "ataques de magia com este item ignoram até 20 de RE"]]
  },
  "focalizador": {
    niveis: [[A], [A], [L, "vantagem em testes de concentração para magias"], [A], [L, "magias pessoais lançadas com este item duram 24 horas"]]
  }
};

/** Poderes de armadura e escudo. t: 0 = item Menor, 1 = Médio, 2 = Maior (pelo bônus mágico total). */
const PODERES = {
  "magia-poderosa": { tipo: A }, // pecaForjada
  "apanhador-de-flechas": { tipo: S, itens: () => [sit("CA", 2, "ataques à distância (Apanhador de Flechas)")], nota: (t) => `ataques à distância contra alvos a até ${["1,5m", "3m", "4,5m"][t]} vêm para o escudo` },
  "camuflagem": { tipo: L, nota: () => "com um comando, parece roupa comum" },
  "cegante": { tipo: L, nota: () => "duas vezes por dia, cega a até 6m por 1d4 rodadas (Reflexos CD 10 + metade do nível + CAR)" },
  "escorregadia": { tipo: S, itens: () => [sit("Acrobacia", 5, "arte da fuga")], nota: (t) => (t ? "Acrobacia no lugar da jogada de ataque para fugir de agarrar" : "") },
  "fortificacao": { tipo: L, nota: (t) => `${[25, 50, 75][t]}% de chance de anular crítico contra você` },
  "reluzente": { tipo: L, nota: () => "uma vez por dia, ação padrão: cega inimigos a até 6m por 1d4 rodadas" },
  "sombria": { tipo: A, itens: (t) => [b("Furtividade", [5, 10, 15][t])] },
  "abencoado": { tipo: A, defesa: () => [re(10, "energia negativa"), { grupo: "imune", tipo: "dreno de energia" }] },
  "animado": { tipo: L, nota: () => "com um comando, flutua e protege com as duas mãos livres" },
  "assustador": { tipo: L, nota: () => "uma vez por dia, abala inimigos a até 9m por 1 minuto (Vontade CD 10 + metade do nível + CAR)" },
  "celebre": { tipo: A, itens: () => [b("CAR", 2), ...["Ataques", "CA"].map((a) => sit(a, 1, "inimigo que conhece você")), ...["Ataques", "CA"].map((a) => sit(a, 2, "inimigo que veio caçar você, no lugar do +1"))] },
  "deflexao-de-flechas": { tipo: S, itens: () => [sit("Reflexo", 5, "evitar ataques, se já tem Desviar Objetos")], nota: () => "dá o talento Desviar Objetos" },
  "distrativa": { tipo: L, nota: () => "o primeiro a atacar você no combate fica pasmo por uma rodada; uma vez por dia, fascina a até 9m (Vontade CD 10 + metade do nível + CAR)" },
  "leveza": { tipo: A, faz: (d, t) => { d.desMagico += 5; if (t === 2) d.degraus += 1; } },
  "resistencia-energia": { tipo: A, defesa: (t, r) => [re([10, 20, 30][t], r.escolhas.energia)] },
  "resistencia-magia": { tipo: S, itens: (t) => [sit("Resistencias", [2, 4, 6][t], "contra magia")] },
  "perseveranca": { tipo: L, nota: () => "ao falhar num teste e repetir na rodada seguinte: +1, até +5" },
  "tufao": { tipo: S, itens: () => [sit("CA", 2, "ataques à distância (Tufão)"), sit("Atletismo", 4, "saltar")], nota: () => "Queda Suave permanente" },
  "incandescente": { tipo: L, nota: () => "uma vez por dia, em chamas por 1 minuto: RE 10 a fogo, e quem ataca corpo a corpo sofre 2d6+3 de fogo" },
  "invulnerabilidade": { tipo: A, defesa: () => [{ grupo: "rd", valor: 5, tipo: "mágica" }] },
  "toque-espectral": { tipo: L, nota: () => "a CA vale contra incorpóreos" },
  "absorcao": { tipo: A, defesa: () => [re(10, "todas")] },
  "controlar-mortos-vivos": { tipo: L, nota: () => "uma vez por dia, Controlar Mortos-vivos (Vontade CD 10 + metade do nível + CAR)" },
  "forma-eterea": { tipo: L, nota: () => "uma vez por dia, fica etéreo (Passeio Etéreo)" },
  "reflexao": { tipo: L, nota: () => "uma vez por dia, ação livre: devolve uma magia (Reverter Magia)" }
};

/** Escolhas que um encantamento pede: { campo: { rotulo, opcoes, quando(receita) } }. */
const CRIATURAS = ["animal", "construto", "espírito", "humanoide", "monstro", "morto-vivo"];
export const ESCOLHAS = {
  criatura: { de: "anti-criatura", rotulo: "Tipo de criatura", opcoes: CRIATURAS, quando: (r) => r.encantos["anti-criatura"] >= 1 },
  criatura2: { de: "anti-criatura", rotulo: "Segundo tipo", opcoes: CRIATURAS, quando: (r) => r.encantos["anti-criatura"] >= 3 },
  elemento: { de: "elemental", rotulo: "Elemento", opcoes: ["ácido", "eletricidade", "fogo", "frio"], quando: (r) => r.encantos.elemental >= 2 },
  energia: { de: "resistencia-energia", rotulo: "Energia", opcoes: ["ácido", "eletricidade", "fogo", "frio", "sônico"], quando: (r) => r.poderes.includes("resistencia-energia") }
};
const ESCOLAS = [...new Set(MAGIAS.flatMap((m) => m[4].split(/,\s*/)))].filter((e) => !/^(Sem escola|Escola da magia imitada)$/.test(e)).sort((x, y) => x.localeCompare(y, "pt"));
Object.assign(ESCOLHAS, {
  escolaArcano: { de: "arcano", rotulo: "Escola do Arcano", opcoes: ESCOLAS, quando: (r) => r.encantos.arcano >= 2 },
  escolaFocal: { de: "focalizador", rotulo: "Escola do Focalizador", opcoes: ESCOLAS, quando: (r) => r.encantos.focalizador >= 2 }
});
const maiuscula = (t) => String(t ?? "").replace(/^./, (l) => l.toUpperCase());

/** Tipo do efeito para a etiqueta da janela e para os testes. */
export const tipoDoEncanto = (id, nivel) => ENCANTOS[id]?.niveis[nivel - 1]?.[0];
export const tipoDoPoder = (id) => PODERES[id]?.tipo;
/** "nada": Delicada em escudo, que não tem Máx DES. */
export const tipoDaMelhoria = (id, tipo) => (tipo === "escudo" && id === "delicada" ? "nada" : (tipo === "arma" ? MELHORIAS_DE_ARMA : MELHORIAS_DE_PROTECAO)[id]?.tipo);

/* -------------------------------------------------------------------------------------------- */
/*  Receita                                                                                       */
/* -------------------------------------------------------------------------------------------- */

export const TIPOS_DA_FORJA = [["arma", "Arma"], ["armadura", "Armadura"], ["escudo", "Escudo"], ["poder", "Item de Poder"], ["varinha", "Varinha com magia"]];
export const ITENS_DE_PODER = ["Varinha", "Cajado", "Orbe", "Cetro", "Símbolo sagrado"];
const daMagia = (r) => r.tipo === "poder" || r.tipo === "varinha";
export const receitaVazia = (tipo = "arma") => ({ tipo, nome: "", base: { arma: "Espada Longa", armadura: "Cota de Malha", escudo: "Escudo Pesado", poder: "Varinha", varinha: "Varinha" }[tipo], material: "", tamanho: "media",
  melhorias: [], bonus: 0, encantos: {}, poderes: [], escolhas: {}, ...(tipo === "varinha" ? { ciclo: 1, magia: "", feitor: "talento" } : {}) });

/* Magias das varinhas e dos cajados */
const lista = MAGIAS.map(([base, versao, ciclo, criatura, escola, tradicao]) => ({ id: [versao || base, ciclo, tradicao].join("|"), base, versao, ciclo, criatura: Boolean(criatura), escola, tradicao }));
const repetidas = new Set(lista.map((m) => `${m.versao || m.base}|${m.base}`).filter((k, i, todas) => todas.indexOf(k) !== i));
for (const m of lista) {
  const nome = m.versao || m.base, outras = repetidas.has(`${nome}|${m.base}`) ? lista.filter((x) => (x.versao || x.base) === nome && x.base === m.base) : [];
  m.nome = outras.some((x) => x.tradicao !== m.tradicao) && m.tradicao ? `${nome} (${m.tradicao})` : nome;
}
/** Frasco Escarlate (Artífice): magias de cura até este ciclo. */
export const curasAte = (ciclo) => (ciclo > 0 ? lista.filter((m) => m.ciclo <= ciclo && /(^|, )Cura(,|$)/.test(m.escola) && m.base !== "Abençoar Água").sort((x, y) => x.nome.localeCompare(y.nome, "pt")) : []);
export const magiaDaForja = (id) => lista.find((m) => m.id === id) ?? null;
/** Magia ou versão pelo nome (sem diferença de maiúscula e acento); com mais de uma, a da tradição pedida e de menor ciclo. */
export const achadaNaForja = (nome, tradicao = "") => { const s = slug(nome), iguais = lista.filter((m) => slug((m.versao || m.base).replace(/ \((Arcana|Divina)\)$/, "")) === s).sort((x, y) => x.ciclo - y.ciclo); return iguais.find((m) => tradicao && m.tradicao === tradicao) ?? iguais[0] ?? null; };
const escolasPorNome = new Map(lista.map((m) => [slug(m.base), m.escola.split(/,\s*/)]));
/** Escolas e descritores de uma magia da ficha (a linha dela guarda só um). */
export const escolasDaLinha = (linha) => [...new Set([...(escolasPorNome.get(slug(linha.xmagias_nome)) ?? []), String(linha.xmagias_descritor ?? "")])].filter(Boolean);

/** Quem faz a varinha: até que ciclo, se a magia precisa de criatura como alvo e o preço por nível mínimo de conjurador (site). */
export const FEITORES = {
  talento: { nome: "Criar Consumíveis", ciclo: 5, criatura: true, preco: 100 },
  artifice: { nome: "Artífice", ciclo: 6, criatura: false, preco: 50 },
  exercito: { nome: "Artífice com Para Armar um Exército", ciclo: 7, criatura: false, preco: 10 }
};
const feitorDe = (r) => FEITORES[r.feitor] ?? FEITORES.talento;
/** A magia passa do que o feitor pode pôr na varinha? "" = cabe. */
export function foraDoLimite(r, m) {
  const f = feitorDe(r), razoes = [m.ciclo > f.ciclo ? `só vai até o ${f.ciclo}º ciclo` : "", f.criatura && !m.criatura ? "a magia precisa ter criatura como alvo" : ""].filter(Boolean);
  return razoes.length ? `Fora do limite de ${f.nome}: ${razoes.join(" e ")}.` : "";
}
export const CICLO_MAXIMO = 9;
/** Magias do ciclo escolhido. */
export const magiasDaVarinha = (r) => lista.filter((m) => m.ciclo === r.ciclo).sort((x, y) => x.nome.localeCompare(y.nome, "pt"));
const nivelMinimo = (ciclo) => Math.max(1, 2 * ciclo - 1);

const baseDe = (r) => (daMagia(r) ? { categoria: "Item de poder", preco: r.tipo === "poder" ? null : 0, peso: 0 } : r.tipo === "arma" ? (r.base === CORPO ? { tipoAtaque: "corpo", dano: "1", critico: "x2", propriedades: "Leve, Acuidade, Ágil", categoria: "Corpo", preco: null, peso: 0 } : ARMAS_BASE[r.base]) : ARMADURAS_BASE[r.base]);
const noCorpo = (r) => r.tipo === "arma" && r.base === CORPO;

/** Peças base de cada tipo, por categoria: [[categoria, nomes]]. */
export function basesDaForja(tipo) {
  if (tipo === "poder") return [["Item de poder", ITENS_DE_PODER]];
  const grupos = new Map();
  const nomes = tipo === "arma" ? Object.entries(ARMAS_BASE) : Object.entries(ARMADURAS_BASE).filter(([, a]) => Boolean(a.escudo) === (tipo === "escudo"));
  for (const [nome, a] of nomes) grupos.set(a.categoria, [...(grupos.get(a.categoria) ?? []), nome]);
  if (tipo === "arma") grupos.set("Corpo (só com Primal)", [CORPO]);
  return [...grupos];
}

const categoriaDe = (base) => (/Leve/.test(base.categoria) ? "leve" : /Média/.test(base.categoria) ? "media" : "pesada");
/** Coluna de preço do material nesta peça. */
const colunaDoMaterial = (r) => (r.tipo === "arma" ? "arma" : r.tipo === "escudo" ? { leve: "escudoLeve", corpo: "escudoCorpo" }[/leve|corpo/.exec(slug(r.base))?.[0]] ?? "escudoPesado" : categoriaDe(baseDe(r)));
/** Madeira Negra: só bordões, clavas, lanças, nunchakus e tacapes (e escudo leve). */
const DE_MADEIRA = /^(bordao|clava|lanca|grande-lanca|nunchak[ua]|tacape)(-montada|-de-falange)?$/;

export function materiaisDaForja(r) {
  if (!baseDe(r) || noCorpo(r) || daMagia(r)) return [];
  const coluna = colunaDoMaterial(r);
  return FORJA.materiais.filter((m) => m.precos[coluna] && (r.tipo !== "arma" || m.id !== "madeira-negra" || DE_MADEIRA.test(slug(r.base)))).map((m) => ({ ...m, preco: m.precos[coluna] }));
}
const serve = (r, para) => (r.tipo === "arma" ? para === "arma" : para === (daMagia(r) ? "poder" : r.tipo) || (para === "protecao" && !daMagia(r)));
export const melhoriasDaForja = (r) => (noCorpo(r) ? [] : FORJA.melhorias.filter((m) => serve(r, m.para)));
/** Escudos recebem encantamentos de arma e de escudo; Primal, só em corpo a corpo. */
export const encantosDaForja = (r) => (r.tipo === "armadura" ? [] : daMagia(r) ? FORJA.encantos.filter((e) => e.para === "poder") : noCorpo(r) ? FORJA.encantos.filter((e) => e.id === "primal")
  : FORJA.encantos.filter((e) => e.para === "arma").filter((e) => e.id !== "primal" || r.tipo === "escudo" || baseDe(r)?.tipoAtaque !== "distancia"));
export const poderesDaForja = (r) => (r.tipo === "arma" ? [] : FORJA.poderes.filter((p) => serve(r, p.para)));

const TROCA = { "obra-prima": ["magistral", "sob-medida"], "magistral": ["obra-prima"], "sob-medida": ["obra-prima"] };
/** Marca ou desmarca um aprimoramento (Obra-prima dá lugar a Magistral ou Sob Medida, e vice-versa). */
export function alternarMelhoria(r, id) {
  const fica = r.melhorias.filter((m) => m !== id && !(TROCA[id] ?? []).includes(m));
  return { ...r, melhorias: r.melhorias.includes(id) ? fica : [...fica, id] };
}

/** Receita só com o que existe e cabe na peça (texto JSON ou objeto); null = não é receita. */
export function lerReceita(dado) {
  let r = dado;
  if (typeof dado === "string") { try { r = JSON.parse(dado || "null"); } catch { return null; } }
  if (!r || !TIPOS_DA_FORJA.some(([t]) => t === r.tipo)) return null;
  r = { ...receitaVazia(r.tipo), ...r, escolhas: { ...r.escolhas } };
  if (r.tipo === "varinha") {
    r.feitor = FEITORES[r.feitor] ? r.feitor : "talento";
    r.ciclo = Math.min(CICLO_MAXIMO, Math.max(0, Math.trunc(Number(r.ciclo)) || 0));
    if (!magiasDaVarinha(r).some((m) => m.id === r.magia)) r.magia = "";
    r.base = "Varinha";
  }
  if (r.tipo === "poder" && !ITENS_DE_PODER.includes(r.base)) return null;
  const base = baseDe(r);
  if (!base || (r.tipo !== "arma" && !daMagia(r) && Boolean(base.escudo) !== (r.tipo === "escudo"))) return null;
  const ids = (lista) => new Set(lista.map((x) => x.id));
  if (!ids(materiaisDaForja(r)).has(r.material)) r.material = "";
  const melhorias = ids(melhoriasDaForja(r)), poderes = ids(poderesDaForja(r)), encantos = ids(encantosDaForja(r));
  r.melhorias = [...new Set(r.melhorias)].filter((m) => melhorias.has(m));
  r.poderes = [...new Set(r.poderes)].filter((p) => poderes.has(p));
  r.encantos = Object.fromEntries(Object.entries(r.encantos ?? {}).map(([k, n]) => [k, Math.min(5, Math.max(0, Math.trunc(Number(n)) || 0))]).filter(([k, n]) => n && encantos.has(k)));
  r.bonus = Math.min(FORJA.regra.bonus, Math.max(0, Math.trunc(Number(r.bonus)) || 0));
  return r;
}
export const receitaDaLinha = (linha) => (linha?.xitem_forja ? lerReceita(linha.xitem_forja) : null);

/** { slots usados, max, direto, sobra (não cabe nem em slot nem no direto) }. */
export function reserva(r) {
  const slots = Object.values(r.encantos).reduce((s, n) => s + n, 0) + r.poderes.reduce((s, id) => s + (achar(FORJA.poderes, id)?.custo ?? 0), 0);
  const livre = Math.max(0, r.bonus - slots);
  return { slots, max: Math.min(r.bonus, FORJA.regra.slots), direto: Math.min(FORJA.regra.direto, livre), sobra: Math.max(0, livre - FORJA.regra.direto) };
}
/** O que impede de forjar (lista vazia = pode). */
export function problemas(r) {
  const saida = r.tipo === "varinha" && !r.magia ? ["Escolha a magia da varinha."] : [], { slots, max } = reserva(r);
  if (r.tipo === "poder" && !r.bonus) saida.push("Escolha o bônus mágico.");
  if (slots > max) saida.push(r.bonus ? `Os encantamentos passam da capacidade em ${slots - max} ${slots - max === 1 ? "slot" : "slots"}.` : "Encantamento precisa de bônus mágico: aumente o bônus.");
  if (noCorpo(r) && (!r.bonus || r.encantos.primal !== r.bonus)) saida.push("No corpo só entra Primal, no mesmo nível do bônus mágico.");
  for (const e of Object.values(ESCOLHAS)) {
    const valor = r.escolhas[Object.keys(ESCOLHAS).find((k) => ESCOLHAS[k] === e)];
    if (e.quando(r) && !e.opcoes.includes(valor)) saida.push(`Escolha: ${e.rotulo.toLowerCase()}.`);
  }
  if (r.encantos["anti-criatura"] >= 3 && r.escolhas.criatura && r.escolhas.criatura === r.escolhas.criatura2) saida.push("O segundo tipo de criatura tem de ser outro.");
  return saida;
}
/** O que passa do limite da regra, mas não impede de forjar (mesa, 29/12/2026). */
export function avisos(r) {
  const m = r.tipo === "varinha" ? magiaDaForja(r.magia) : null, fora = m ? foraDoLimite(r, m) : "";
  return fora ? [fora] : [];
}

/** Refino que vale: 2 = Magistral ou Sob Medida, 1 = Obra-prima (toda peça mágica é, menos o corpo), 0 = comum. */
const refinoDe = (r) => (r.melhorias.some((m) => m === "magistral" || m === "sob-medida") ? 2 : r.melhorias.includes("obra-prima") || (r.bonus && !noCorpo(r)) ? 1 : 0);
/** Item Menor (até +3), Médio (+4 a +6) ou Maior (+7 ou mais): 0, 1 ou 2. */
export const categoriaMagica = (bonus) => (bonus >= 7 ? 2 : bonus >= 4 ? 1 : 0);

/** Preço: { base (null = sem preço no 1.3), guardada (magia da varinha), material, melhorias, magia, total }. */
export function precoDaReceita(r) {
  const m = r.tipo === "varinha" ? magiaDaForja(r.magia) : null, guardada = m ? nivelMinimo(m.ciclo) * feitorDe(r).preco : 0;
  const auto = r.bonus && !noCorpo(r) && !r.melhorias.some((m) => ["obra-prima", "magistral", "sob-medida"].includes(m)) ? 300 : 0;
  const p = { base: baseDe(r).preco, guardada, material: r.material ? materiaisDaForja(r).find((m) => m.id === r.material)?.preco ?? 0 : 0,
    melhorias: r.melhorias.reduce((s, id) => s + achar(melhoriasDaForja(r), id).preco, 0) + auto,
    magia: (r.tipo === "arma" || daMagia(r) ? FORJA.precoArma : FORJA.precoProtecao)[r.bonus] + (r.encantos.primal && !noCorpo(r) ? 500 : 0) };
  return { ...p, total: (p.base ?? 0) + p.guardada + p.material + p.melhorias + p.magia };
}
export const emTo = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ".")} TO`;
const textoDoPreco = (r) => { const p = precoDaReceita(r); return `${emTo(p.total)}${p.base === null ? " + a peça base" : ""}`; };

/** Nome sugerido: "Espada Longa de Mitral +1". */
export function nomeSugerido(r) {
  const magia = r.tipo === "varinha" ? magiaDaForja(r.magia)?.nome : "";
  const material = achar(FORJA.materiais, r.material)?.nome, { direto } = reserva(r);
  return `${r.base}${magia ? ` de ${magia}` : ""}${material ? ` de ${material}` : ""}${direto ? ` +${direto}` : ""}`;
}
/** "Afiado II", "Elemental III (fogo)", "Resistência à energia (frio)". */
export function encantamentosDaReceita(r) {
  const escolha = (id) => { const e = Object.entries(ESCOLHAS).filter(([, x]) => x.de === id && x.quando(r)).map(([k]) => r.escolhas[k]).filter(Boolean); return e.length ? ` (${e.join(", ")})` : ""; };
  return [...Object.entries(r.encantos).map(([id, n]) => `${achar(FORJA.encantos, id).nome} ${ROMANOS[n]}${escolha(id)}`), ...r.poderes.map((id) => `${achar(FORJA.poderes, id).nome}${escolha(id)}`)];
}
/** Descrição do inventário: "Espada Longa, Mitral, Precisa, +5: Afiado II. 36.315 TO". */
export function descricaoDaReceita(r) {
  const m = r.tipo === "varinha" ? magiaDaForja(r.magia) : null;
  const partes = [m ? `Varinha com ${m.nome}, ${m.ciclo}º ciclo, feita por ${feitorDe(r).nome}` : r.base, achar(FORJA.materiais, r.material)?.nome, ...r.melhorias.map((id) => achar(melhoriasDaForja(r), id).nome), r.bonus ? `bônus mágico +${r.bonus}` : ""].filter(Boolean).join(", ");
  const encantos = encantamentosDaReceita(r).join(", ");
  return `${partes}${encantos ? `: ${encantos}` : ""}. ${[...avisos(r), textoDoPreco(r)].join(" ")}`;
}

/** Linha do inventário do item forjado. Editando (antes = linha atual), só muda o que veio da receita. */
export function linhaForjada(receita, antes = null) {
  const r = lerReceita(receita), nome = String(r.nome ?? "").trim() || nomeSugerido(r), velha = receitaDaLinha(antes);
  const novo = { xitem_nome: nome, xitem_descricao: descricaoDaReceita(r), xitem_forja: JSON.stringify({ ...r, nome }) };
  if (!antes) return { ...novo, xitem_qtd: 1, xitem_peso: baseDe(r).peso ?? 0, xitem_tipo: "itemMagico", xitem_dados: "{}", xitem_equipado: false };
  // Descrição e peso que o jogador escreveu ficam
  if (velha && antes.xitem_descricao !== descricaoDaReceita(velha)) delete novo.xitem_descricao;
  if (velha && velha.base !== r.base && Number(antes.xitem_peso) === (baseDe(velha).peso ?? 0)) novo.xitem_peso = baseDe(r).peso ?? 0;
  return novo;
}

/* -------------------------------------------------------------------------------------------- */
/*  Receita → peça (formato de pecas-magicas.mjs)                                                 */
/* -------------------------------------------------------------------------------------------- */

const versatil = (propriedades) => /Vers[aá]r?til\s*\(([^)]+)\)/i.exec(propriedades ?? "")?.[1];
const duasMaos = (dado) => (dado ? { duas: { rotulo: "Duas mãos", dado } } : undefined);
/** Espinhos: o dano do escudo sobe uma categoria (site): uma mão e, no pesado e no de corpo, duas mãos. */
const ESPINHOS = { "Escudo Leve": ["1d6"], "Escudo Pesado": ["1d8", "1d10"], "Escudo de Corpo": ["1d10", "1d12"] };

const juntar = (d, regra, contexto) => {
  regra?.faz?.(d, contexto);
  d.itens.push(...(regra?.itens ?? []));
  if (regra?.nota) d.notas.push(regra.nota);
};

/** Encantamentos de arma na arma (ou no golpe do escudo). */
function encantar(d, r, c) {
  const notas = [];
  for (const [id, n] of Object.entries(r.encantos)) {
    ENCANTOS[id].faz?.(d, n, { ...c, r });
    ENCANTOS[id].niveis.slice(0, n).forEach(([, nota, ate]) => { if (nota && !(n >= ate)) notas.push(nota); });
  }
  d.notas.push(...notas);
}
const golpe = () => ({ margem: 0, multMais: 0, extras: [], mods: [], situacoes: [], itens: [], defesa: [], notas: [] });
const multDaBase = (base) => Number(/x(\d)/.exec(base.critico ?? "")?.[1] ?? 2);
const numerosDoGolpe = (d) => ({ margem: d.margem, extras: d.extras, mods: d.mods, situacoes: d.situacoes, ...(d.afiado ? { afiado: d.afiado } : {}) });

/** Item de poder: CD e dano viram Modificadores; o resto (`poder`) entra ao lançar a magia. Varinha sem bônus: só a magia guardada. */
function pecaDeMagia(r) {
  if (r.tipo === "varinha" && !r.bonus) return { forjada: true, magico: true, tipo: "varinha", bonus: 0, itens: [], defesa: [], nota: "" };
  const { direto } = reserva(r), d = golpe(), { arcano = 0, focalizador = 0 } = r.encantos;
  encantar(d, r, {});
  const cd = direto + (r.poderes.includes("magia-poderosa") ? categoriaMagica(r.bonus) + 1 : 0);
  return { forjada: true, magico: r.bonus > 0, tipo: r.tipo, bonus: direto, itens: [b("Magia CD", cd), b("Dano Magia", direto)].filter((e) => e.valor), defesa: [], nota: d.notas.join("; "),
    poder: { cd, dano: direto, ataque: Math.max(direto, refinoDe(r)), arcano: arcano >= 2 ? { escola: r.escolhas.escolaArcano, valor: arcano >= 4 ? 4 : 2 } : null, critico: arcano >= 3, ignoraRE: arcano >= 5,
      focal: focalizador >= 2 ? { escola: r.escolhas.escolaFocal, reduz: focalizador >= 4 ? 2 : 1 } : null, pessoal: focalizador >= 5 } };
}

/**
 * Regra da peça forjada para este personagem, no formato de pecas-magicas.mjs.
 * @param {object} receita  de lerReceita
 * @param {{mod: (h: string) => number, bondoso: boolean, maligno: boolean}} c
 */
export function pecaForjada(receita, c) {
  if (daMagia(receita)) return pecaDeMagia(receita);
  const r = receita, base = baseDe(r), { direto } = reserva(r), refino = refinoDe(r);
  const ctx = { forca: Math.max(0, c?.mod?.("for") ?? 0), bondoso: Boolean(c?.bondoso), maligno: Boolean(c?.maligno) };
  const comum = { forjada: true, magico: r.bonus > 0, bonus: direto, refino, material: r.material };
  if (r.tipo === "arma") {
    const d = golpe();
    juntar(d, MATERIAIS_NA_ARMA[r.material], { r });
    for (const id of r.melhorias) juntar(d, MELHORIAS_DE_ARMA[id], { r });
    encantar(d, r, ctx);
    return { ...comum, tipo: "arma", ...(noCorpo(r) ? { proprio: base } : { base: r.base }), ataque: Math.max(direto, refino), dano: direto, ...numerosDoGolpe(d),
      ...(d.multMais ? { mult: multDaBase(base) + d.multMais } : {}), formas: duasMaos(versatil(base.propriedades)), itens: d.itens, defesa: d.defesa, nota: d.notas.join("; ") };
  }
  const t = categoriaMagica(r.bonus);
  const d = { ...golpe(), tipo: r.tipo, categoria: r.tipo === "escudo" ? "escudo" : categoriaDe(base), caMais: 0, penMais: 0, desMais: 0, desMagico: 0, degraus: 0 };
  juntar(d, MATERIAIS_NA_PROTECAO[r.material], { r });
  for (const id of r.melhorias) juntar(d, MELHORIAS_DE_PROTECAO[id], { r });
  for (const id of r.poderes) {
    const p = PODERES[id], nota = p.nota?.(t);
    p.faz?.(d, t);
    d.itens.push(...(p.itens?.(t, r) ?? []));
    d.defesa.push(...(p.defesa?.(t, r) ?? []));
    if (nota) d.notas.push(nota);
  }
  const { caMais, penMais, desMais, desMagico, degraus } = d;
  const peca = { ...comum, tipo: r.tipo, base: r.base, caMais, penMais, desMais, desMagico, degraus };
  if (r.tipo === "escudo") {
    // Ataque com o escudo: o bônus direto entra em acerto e dano (escudo mágico +0: vale a obra-prima); quem ataca perde a CA dele na rodada
    const g = golpe(), [uma, duas] = r.melhorias.includes("espinhos-escudo") ? ESPINHOS[r.base] : [undefined, versatil(ARMAS_BASE[r.base].propriedades)];
    encantar(g, r, ctx);
    d.itens.push(...g.itens);
    d.notas.push(...g.notas);
    peca.armas = { golpe: { sufixo: "ataque", base: r.base, bonus: direto, ataque: Math.max(direto, r.bonus ? 1 : 0), dano: direto, ...(uma ? { dado: uma } : {}), ...numerosDoGolpe(g), formas: duasMaos(duas),
      nota: ["atacar com o escudo tira a CA dele nesta rodada", ...g.notas].join("; ") } };
  }
  return { ...peca, itens: d.itens, defesa: d.defesa, nota: d.notas.join("; ") };
}

/** Resumo curto dos números para a janela: `sinal` compartilhado. */
export const comSinal = sinal;
