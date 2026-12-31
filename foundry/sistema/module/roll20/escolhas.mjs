/**
 * Escolhas feitas na própria linha (aba Habilidades): caminhos e opções das classes, formas e truques, e talentos que
 * pedem uma escolha.
 *
 * Bloco: { rotulo, quantas(c), modo, opcoes, ... }
 * - modo "caixas" (padrão): marcadas em xtal_escolhas ("A|B"); "lista" (menus) e "texto" (campos livres, com
 *   sugestoes): em xtal_textos, uma posição por escolha;
 * - opcoes: lista de { nome, texto?, efeitos?, nivel?, exige? } ou função (c) => lista;
 * - livre: muda no dia a dia ou é opcional, não conta como escolha pendente; fechado: aparece recolhido;
 * - quantas/opcoes recebem c = { nivel, nivelClasse, tormenta, feitas, nome, system, opcoes (listas do site), tem(slug) }.
 * Puro (testável em Node).
 */
import { ESTILOS, estilosDoBardo } from "./bardo.mjs";
import { formasPermanentes } from "./druida.mjs";
import { GRUPOS_DE_ARMAS } from "./guerreiro.mjs";
import { NOMES_DE_ARMAS } from "./samurai.mjs";
import { slug } from "./texto.mjs";

const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;
const nomes = (lista) => lista.map((nome) => ({ nome }));
const nosNiveis = (...lista) => (c) => marcos(c.nivelClasse, lista);
const uma = () => 1;
const b = (alvo, valor, extra = {}) => ({ alvo, valor, ...extra });
const s = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });

const ENERGIAS = ["Ácido", "Eletricidade", "Fogo", "Frio", "Sônico"];
const ATRIBUTOS = ["Força", "Destreza", "Constituição", "Inteligência", "Sabedoria", "Carisma"];
export const PERICIAS = ["Acrobacia", "Adestrar Animais", "Atletismo", "Atuação", "Cavalgar", "Conhecimento", "Curar", "Diplomacia", "Enganação",
  "Furtividade", "Identificar Magia", "Iniciativa", "Intimidação", "Intuição", "Jogatina", "Ladinagem", "Meditação", "Obter Informação", "Ofício",
  "Percepção", "Sobrevivência"];
const OBJETO = { rotulo: "Objeto", quantas: uma, opcoes: nomes(["Varinha", "Cajado", "Livro", "Chapéu", "Amuleto", "Arma"]) };

const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";
/** Perícias treinadas da ficha (com as especialidades). */
function treinadas({ system }) {
  return PERICIAS.flatMap((p) => {
    const campo = slug(p).replace(/-/g, "_");
    if (!marcado(system[`${campo}_treinada`])) return [];
    const especialidades = Object.values(system[`rep_${campo}`] ?? {}).filter((l) => l[`x${campo}_treinada`] !== false && l[`x${campo}_nome`]);
    return especialidades.length ? especialidades.map((l) => `${p}: ${l[`x${campo}_nome`]}`) : [p];
  });
}
/** Magias que estão na ficha (sugestões). */
const magias = ({ system }) => [...new Set(Array.from({ length: 10 }, (_, i) => Object.values(system[`rep_magias${i}`] ?? {}).map((m) => String(m.xmagias_nome ?? "").trim())).flat().filter(Boolean))].sort();
const armas = ({ system }) => [...new Set(Object.values(system.rep_arma ?? {}).map((a) => String(a.xarma_nome ?? "").trim()).filter(Boolean))];
const classes = ({ system }) => Object.values(system.rep_class ?? {}).map((l) => l.xclass_nome).filter(Boolean);

/** Opções de uma lista do site; "7º Nível de Druida" trava pelo nível, "Bote ativo" pela outra forma. */
function doSite(classe, lista, efeitos = {}) {
  return ({ opcoes }) => (opcoes?.[classe]?.[lista] ?? []).map((o) => {
    const nivel = Number(/^(\d+)\s*º\s*n[íi]vel/i.exec(o.prerequisito ?? "")?.[1]) || 0;
    return { nome: o.nome, texto: o.texto, efeitos: efeitos[slug(o.nome)], nivel,
      exige: !nivel && o.prerequisito ? o.prerequisito.replace(/\s+ativo$/i, "") : "" };
  });
}
/** Forma Selvagem: quantas vem do nome na tabela, "Forma Selvagem (3 Formas)"; Elementalista aumenta e dá mais uma. */
const formas = (classe, comElementalista) => ({
  rotulo: "Formas marcadas (assuma na aba Ataques)", livre: true, fechado: true, textos: true,
  quantas: (c) => (c.tem("elementalista") ? comElementalista : Number(/\((\d+) Formas?\)/i.exec(c.nome)?.[1]) || 0),
  // As permanentes da Forma Fluida já estão ativas: não se marcam de novo, e valem como pré-requisito das outras
  opcoes: (c) => [...doSite(classe, "formas-selvagens")(c).filter((o) => !formasPermanentes(c.system).includes(slug(o.nome))).map((o) => (formasPermanentes(c.system).includes(slug(o.exige)) ? { ...o, exige: "" } : o)), ...(c.tem("elementalista") ? [{ nome: "Forma Elemental", texto: "Veja o talento Elementalista." }] : [])]
});

const IMUNIDADES = (c) => ({ total: c.feitas.includes("Imunidades") ? 1 + Math.floor(c.tormenta / 7) : 0 }).total;
const imunidades = { rotulo: "Imunidades", quantas: IMUNIDADES,
  opcoes: ["ácido", "dano de habilidade", "doença", "energia negativa", "eletricidade", "fogo", "frio", "metamorfose", "paralisia", "petrificação", "sono", "veneno"]
    .map((x) => ({ nome: `Imune a ${x}` })) };

/** Habilidades de classe (chave = xtal_concedido). */
export const ESCOLHAS_DE_CLASSE = {
  "algoz-da-tormenta:aspecto-corrupcao": [imunidades],
  "bruxa-da-tormenta:aspecto-corrupcao": [imunidades],
  "bardo:estilo-musical": [{ rotulo: "Estilos", quantas: (c) => (c.tem("mestre-da-arte") ? 5 : marcos(c.nivelClasse, [2, 9, 16])),
    opcoes: [{ nome: "Diva", texto: "Músicas do estilo afetam até 5 criaturas" }, { nome: "Metal", texto: "Dados de dano de d6 viram d8" }, { nome: "Clássico", texto: "CD das músicas +2" },
      { nome: "Velha Guarda", texto: "Alcance 18m; afeta você além de outro alvo" }, { nome: "Freestyle", texto: "Deslocamento +9m depois de uma música do estilo livre" }] }],
  "samurai:principio-bushido": [{ rotulo: "Caminho", quantas: nosNiveis(4),
    opcoes: [{ nome: "Daimyo", texto: "Sacar as Armas Ancestrais é ação livre; o primeiro golpe depois de sacar ignora camuflagem" },
      { nome: "Ronin", texto: "Uma ação de movimento a mais no início de cada combate" }] }],
  "samurai:arma-ancestrai": [{ rotulo: "Armas Ancestrais (entram sozinhas na aba Ataques)", modo: "lista", quantas: (c) => (c.tem("um-com-os-ancestrais") ? 5 : 3), opcoes: NOMES_DE_ARMAS.map((nome) => ({ nome })) }],
  "cavaleiro-nobre-vassalo:entre-cruz-espada": [{ rotulo: "Caminho", quantas: nosNiveis(8),
    opcoes: [{ nome: "Lorde Guerreiro", texto: "PV de Guerreiro; no 12º, +¼ do nível em resistências",
      efeitos: [b("Resistencias", (c) => (c.nivelClasse >= 12 ? Math.floor(c.nivelClasse / 4) : 0))] },
      { nome: "Lorde Governante", texto: "Repete testes de perícia; idiomas no 12º; magia divina no 16º" }] },
    { rotulo: "6 pontos de atributo (pode repetir)", modo: "lista", quantas: (c) => (c.nivelClasse >= 20 && c.feitas.length ? 6 : 0),
      opcoes: (c) => nomes(c.feitas.includes("Lorde Governante") ? ATRIBUTOS.slice(3) : ATRIBUTOS.slice(0, 3)) }],
  "cavaleiro-da-morte:disciplina-necropole": [{ rotulo: "Disciplina", quantas: uma, opcoes: nomes(["Profano", "Sanguíneo", "Gélido"]) }],
  "necromante:ritual-tumulo": [{ rotulo: "Caminho", quantas: uma,
    opcoes: [{ nome: "Guerreiro", texto: "Foice negra mágica" }, { nome: "Comandante", texto: "Ajudante morto-vivo" }] }],
  "druida:sitio-sagrado": [{ rotulo: "Vínculo", quantas: nosNiveis(5),
    opcoes: [{ nome: "Natureza", texto: "Companheiro animal" }, { nome: "Divindade", texto: "Benefícios em Forma Selvagem" }] }],
  "ranger:bencao-caca": [{ rotulo: "Escolha", quantas: nosNiveis(5),
    opcoes: [{ nome: "Vínculo com a natureza", texto: "Companheiro animal" }, { nome: "Focar nas presas", texto: "Penalidade nas presas da lista e margem de ameaça maior contra elas" }] }],
  "ranger:escola-ranger": [{ rotulo: "Escola", quantas: (c) => (c.nivelClasse >= 8 ? (c.tem("aprendizado-dos-cacadores") ? 2 : 1) : 0),
    opcoes: (c) => [...String(c.descricao ?? "").matchAll(/^\*?\s*(Escola d[^:]{1,40}):\s*(.+)$/gm)].map((m) => ({ nome: m[1], texto: m[2] })) }],
  "ranger:caminho-cacador": [{ rotulo: "Terrenos", quantas: nosNiveis(4, 10, 16),
    opcoes: nomes(["Floresta", "Montanha", "Pântano", "Planície", "Tundra", "Aquático", "Subterrâneo"]) }],
  "ranger:lista-presa": [{ rotulo: "Lista de Presas", modo: "texto", livre: true, fechado: true, quantas: () => 10 }],
  "paladino:imposicao-celestial": [{ rotulo: "Condições", quantas: nosNiveis(6, 9, 12, 15, 18),
    opcoes: [...nomes(["Abalado", "Apavorado", "Atordoado", "Cego"]), { nome: "Doente", texto: "Divindade Bondosa" }, { nome: "Ofuscado", texto: "Divindade Maligna" },
      { nome: "Envenenado", texto: "Divindade Bondosa" }, { nome: "Enredado", texto: "Divindade Maligna" }, ...nomes(["Exausto", "Fatigado", "Surdo"])] }],
  "monge:foco-espiritual": [{ rotulo: "Ensinamentos com custo 1 menor (pode repetir)", modo: "lista", quantas: nosNiveis(4, 8, 12, 16),
    opcoes: doSite("monge", "ensinamentos-do-monasterio") }],
  "ladino:maestria-em-pericia": [{ rotulo: "Perícias treinadas em que pode escolher 10", modo: "lista", quantas: (c) => (c.nivelClasse >= 4 ? 6 : 0), opcoes: (c) => nomes(treinadas(c)) }],
  "metamorfo:forma-bestial": [{ rotulo: "Atributo", quantas: nosNiveis(8),
    opcoes: ["FOR", "DES"].map((a) => ({ nome: a === "FOR" ? "Força" : "Destreza", efeitos: [b(a, (c) => 2 * marcos(c.nivelClasse, [8, 16]), { fonte: "" })] })) }],
  "metamorfo:aspecto-natureza": [{ rotulo: "Tamanho", quantas: uma, opcoes: nomes(["Aumentar uma categoria", "Diminuir uma categoria"]) }],
  "metamorfo:forma-selvagem": [formas("metamorfo", 15)],
  "druida:forma-selvagem": [formas("druida", 8)],
  "ninja:truque-ninja": [{ rotulo: "Truques preparados", livre: true, fechado: true, textos: true, quantas: (c) => (c.nivelClasse >= 4 ? 2 + marcos(c.nivelClasse, [7, 10, 13, 16, 19]) : 0),
    opcoes: doSite("ninja", "truques-ninja") }],
  "alquimista-drogadora:sangue-rosa": [{ rotulo: "Características", quantas: nosNiveis(1, 5, 10),
    opcoes: [...nomes(["Imunidade a doenças", "Imunidade a venenos", "RE Ácido", "Imunidade a paralisia, petrificação e sono"]),
      { nome: "Curar e Conhecimento (Natureza)", texto: "Soma o nível nesta classe",
        efeitos: [b("Curar", (c) => c.nivelClasse), s("Conhecimento", (c) => c.nivelClasse, "só Natureza")] }] }],
  "clerigo:simbolo-sagrado": [OBJETO], "cronomante:item-poder": [OBJETO], "necromante:item-poder": [OBJETO], "numeromante:item-poder": [OBJETO],
  "cavaleiro-arcano:evolucao-arsenal": [{ rotulo: "Zaubers", modo: "texto", livre: true, quantas: () => 3 }]
};

const caixas = (rotulo, lista, quantas = 1) => [{ rotulo, quantas: () => quantas, opcoes: nomes(lista) }];
const texto = (rotulo, sugestoes = null, quantas = 1) => [{ rotulo, modo: "texto", quantas: () => quantas, sugestoes }];

/** Golpes, posturas, gritos... (chave = xtal_opcao). */
export const ESCOLHAS_DE_OPCAO = {
  "guerreiro:posturas:halito-elemental": [{ rotulo: "Elemento", quantas: uma, livre: true, opcoes: nomes(["Frio", "Fogo", "Eletricidade", "Ácido"]) }]
};

/** Talentos (chave = nome em slug, sem parênteses). Se o nome já traz a escolha entre parênteses, vale a do nome. */
export const ESCOLHAS_DE_TALENTO = {
  // O texto só deixa escolher um estilo "que você possua"
  "deus-grego": [{ rotulo: "Estilo", quantas: uma, opcoes: (c) => { const meus = estilosDoBardo(c.system); return nomes(Object.entries(ESTILOS).filter(([k]) => meus.has(k)).map(([, nome]) => nome)); } }],
  "irmao-das-armas": caixas("Grupo de armas", GRUPOS_DE_ARMAS),
  "manobra-aprimorada": caixas("Manobra", ["Agarrar", "Atropelar", "Separar", "Derrubar", "Investida"]),
  "especializacao-em-armadura": caixas("Tipo de armadura", ["Leve", "Média", "Pesada"]),
  "especializacao-em-escudo": caixas("Tipo de escudo", ["Leve", "Pesado", "De corpo"]),
  "rapidez-de-recarga": texto("Arma", armas), "rapidez-de-recarga-aprimorada": texto("Arma", armas), "perito-em-arma": texto("Arma", armas),
  "artista-em-conjunto-solo": caixas("Situação", ["Conjunto", "Solo"]),
  "dominar-magia": texto("Magia", magias), "foco-em-magia": texto("Magia", magias), "foco-em-magia-aprimorado": texto("Magia", magias),
  "forma-fluida": [{ rotulo: "Formas permanentes", quantas: () => 2, opcoes: doSite("metamorfo", "formas-selvagens") }],
  "coracao-selvagem": texto("Magia divina de até 6º ciclo", null, 2),
  "expert-em-catalisador": caixas("Catalisador", ["Cajado", "Cetro", "Varinha", "Orbe"]),
  "substituicao-elemental": caixas("Elemento", ENERGIAS),
  "personalizar-magia": texto("Tema"),
  "manto-mucoso": caixas("Elemento", ["Ácido", "Fogo", "Eletricidade", "Sônico"]),
  "identidade-fraca": texto("Companheiro"), "amo": texto("Amo"),
  "arma-natural-aprimorada": texto("Arma natural", armas),
  "filho-das-trevas": caixas("Imune a", ["Fogo", "Frio", "Eletricidade"]), "filho-da-luz": caixas("Imune a", ["Ácido", "Frio", "Eletricidade"]),
  "heranca-extraplanar": caixas("Resistência 10", ["Fogo", "Frio", "Eletricidade", "Ácido"]),
  "tradicao-perdida": caixas("Habilidade chave", ["Força", "Destreza", "Inteligência", "Sabedoria", "Carisma"]),
  "destinado-a-grandeza": [{ rotulo: "Classes", modo: "lista", quantas: () => 2, opcoes: (c) => nomes(classes(c)) }],
  "lideranca": caixas("Liderança", ["Parceiro", "Seguidores"]),
  "alma-do-dragao": caixas("Sopro", ["Cone de fogo", "Cone de frio", "Cone de ácido", "Cone de energia negativa", "Linha de ácido", "Linha de eletricidade"]),
  "companheiro-draconico": caixas("Sopro", ["Cone de fogo", "Cone de frio", "Cone de ácido", "Cone de energia negativa", "Linha de ácido", "Linha de eletricidade"]),
  "dominio-da-guerra": texto("Outra arma", armas),
  // Bônus que já existiam (bonus-talentos.mjs): a escolha define o parâmetro em Modificadores
  "resistencia-aprimorada": [{ ...caixas("Resistência", ["Fortitude", "Reflexo", "Vontade"])[0], peloModificador: true }],
  "foco-em-pericia": [{ rotulo: "Perícia", modo: "lista", quantas: uma, opcoes: nomes(PERICIAS), peloModificador: true }],
  "fundamentalista": [{ ...caixas("Habilidades", ATRIBUTOS, 2)[0], peloModificador: true }]
};
