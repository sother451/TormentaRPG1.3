/**
 * Bônus numéricos de talentos aplicados sozinhos na ficha.
 *
 * Como funciona:
 * - Bônus gerais (resistências, CA, PV, PM, perícias, ataque, dano, atributos) viram linhas na tabela
 *   "Modificadores" da ficha do Roll20 (seção rep_mods), marcadas com xmod_origem = "<linha do talento>#<n>".
 *   Assim o jogador vê de onde vem cada número e pode desligar um bônus pela caixa da linha.
 *   - "situacional": a linha entra DESLIGADA (Torcida, Fúria Guerreira...): o jogador liga quando vale.
 *   - "escolha": a linha entra com Parâmetro "Nenhum" e o jogador escolhe (Resistência Aprimorada, Foco em
 *     Perícia...). Se o nome do talento já disser a escolha — "Foco em Perícia (Percepção)" —, ela é usada.
 *   O sistema mantém Nome, Hab e Extra dessas linhas (o valor acompanha o nível); a caixa e as escolhas
 *   são do jogador.
 * - Bônus de uma arma só (Especialização em Arma, Mestre em Arma, Acerto Crítico Aprimorado, Arma Racial)
 *   ficam em caixas na linha da arma e entram na rolagem dela (bonusDeArma).
 *
 * Os talentos são reconhecidos pelo nome da linha em Talentos & Habilidades (sem o que estiver entre
 * parênteses), então valem também os digitados à mão ou importados do Roll20.
 * Puro (testável em Node).
 */
import { slug } from "./progressao.mjs";
import { modificadoresDasCondicoes } from "./condicoes.mjs";

const inteiro = (v) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
};

/** Quantos dos marcos de nível o personagem já alcançou. */
const marcos = (nivel, lista) => lista.filter((n) => nivel >= n).length;
/** "Este bônus aumenta em 1 para cada dois outros talentos da Tormenta que você possui." */
const porOutrosDaTormenta = (ctx, cada) => Math.floor(Math.max(0, ctx.tormenta - 1) / cada);

/* Parâmetros da tabela Modificadores (textos exatos das opções da ficha do Roll20). */
const RESISTENCIAS = ["Fortitude", "Reflexo", "Vontade"];

/**
 * Fonte do bônus (xmod_fonte): da mesma fonte só vale o maior (motor.mjs). Cada grupo de talentos é uma fonte.
 * Condições não têm fonte: somam sempre.
 */
const FONTE_DO_GRUPO = {
  "Talentos de Combate": "Talento de Combate", "Talentos de Perícia": "Talento de Perícia", "Talentos de Magia": "Talento de Magia",
  "Metamágicos": "Talento de Magia", "Talentos de Destino": "Talento de Destino", "Talentos de Poder Concedido": "Poder Concedido",
  "Talentos da Tormenta": "Talento da Tormenta", "Talentos Raciais": "Talento Racial", "Talentos Moreau": "Talento Moreau"
};
/** Talentos cujo texto diz que se acumulam com os outros da mesma fonte. */
const ACUMULAM = new Set(["brecha-na-guarda", "artista-em-conjunto-solo", "it-s-going-down"]);
const ATRIBUTOS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];
const PERICIAS = ["Acrobacia", "Adestrar Animais", "Atletismo", "Atuaçao", "Cavalgar", "Conhecimento", "Curar",
  "Diplomacia", "Enganaçao", "Furtividade", "Identificar Magia", "Iniciativa", "Intimidaçao", "Intuiçao", "Ladinagem",
  "Jogatina", "Meditaçao", "Obter Informaçao", "Oficio", "Percepçao", "Sobrevivencia"];
const ESCOLHAS = { resistencia: RESISTENCIAS, atributo: ATRIBUTOS, pericia: PERICIAS };

/* Atalhos para a tabela */
const b = (alvo, valor, extra = {}) => ({ alvo, valor, ...extra });
const sit = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });
/** Jogadas de dano com armas: Dano CaC e Dano Dis ("Danos" somaria também no dano de magia). */
const danoArmas = (valor, extra = {}) => [b("Dano CaC", valor, extra), b("Dano Dis", valor, extra)];
const sitVarios = (alvos, valor, nota) => alvos.map((a) => sit(a, valor, nota));

/**
 * Talentos com bônus que a ficha aplica. Chave: slug do nome (sem parênteses).
 * valor: número ou (ctx) => número, com ctx = { nivel, tormenta } (tormenta = talentos da Tormenta na ficha).
 */
export const BONUS_DE_TALENTOS = {
  /* Sempre ativos */
  "vitalidade": [b("PV/nivel", 2)],
  "poder-magico": [b("PM", (c) => c.nivel)],
  "estudos-diletantes": [b("PM", (c) => -c.nivel)],
  "resistencia-aprimorada": [b("escolha:resistencia", 2)],
  "foco-em-pericia": [b("escolha:pericia", 4)],
  "visao-ampla": [b("Percepçao", 4)],
  "carapaca": [b("CA", (c) => 1 + porOutrosDaTormenta(c, 2))],
  "visco-rubro": [b("Ataque CaC", (c) => 1 + porOutrosDaTormenta(c, 2))],
  "grandao": [b("Ataques", -1), b("CA", -1), b("Furtividade", -4)],
  "vitalidade-das-fadas": [b("PV", 0, { hab: "@{car_mod}" })],
  "investigador": [b("Obter Informaçao", 0, { hab: "@{int_mod}" }), sit("Percepçao", 0, "só para procurar")],
  "fundamentalista": [b("PM", 5), b("escolha:atributo", 2), b("escolha:atributo", 2)],
  "ao-sabor-do-destino": [
    b("Ataques", (c) => marcos(c.nivel, [5, 10, 15, 20])),
    ...danoArmas((c) => marcos(c.nivel, [5, 10, 15, 20])),
    b("CA", (c) => marcos(c.nivel, [7, 12, 17])),
    b("Resistencias", (c) => marcos(c.nivel, [9, 14, 19])),
    b("escolha:pericia", 4, { nivel: 6 }), b("escolha:pericia", 4, { nivel: 11 }), b("escolha:pericia", 4, { nivel: 16 }),
    b("escolha:atributo", 2, { nivel: 8 }), b("escolha:atributo", 2, { nivel: 13 }), b("escolha:atributo", 2, { nivel: 18 })
  ],
  "especializacao-em-raio": [b("Toques", 2), sit("Dano Magia", 4, "só magias de toque")],
  "corrida": [b("Deslocamento", 3)],
  /* Poderes concedidos */
  "arma-de-valkaria": [b("Ataques", 1), ...danoArmas(2)],
  "mente-arcana": ["Conhecimento", "Identificar Magia", "Oficio"].map((a) => b(a, (c) => 2 + 2 * marcos(c.nivel, [6, 12, 18]))),
  "conhecimentos-gerais": [b("Conhecimento", (c) => 4 + 2 * marcos(c.nivel, [8, 16]))],
  "dom-da-verdade": [b("Intuiçao", (c) => 2 + 2 * marcos(c.nivel, [6, 12, 18])), b("Percepçao", (c) => 2 + 2 * marcos(c.nivel, [6, 12, 18]))],
  "alma-do-dragao": [b("CA", (c) => (c.nivel >= 4 ? 2 : 0)),
    ...[["FOR", 4], ["CON", 4], ["INT", 2], ["CAR", 2]].map(([a, v]) => b(a, (c) => (c.nivel >= 20 ? v : 0)))],
  /* Moreau: bônus permanente de atributo (as duas habilidades à escolha ficam no texto) */
  "heranca-do-bufalo": [b("FOR", 2)], "heranca-do-leao": [b("FOR", 2)],
  "heranca-do-coelho": [b("DES", 2)], "heranca-do-morcego": [b("DES", 2)],
  "heranca-do-crocodilo": [b("CON", 2)], "heranca-do-urso": [b("CON", 2)],
  "heranca-da-raposa": [b("INT", 2)], "heranca-da-serpente": [b("INT", 2)],
  "heranca-da-coruja": [b("SAB", 2)], "heranca-da-hiena": [b("SAB", 2)],
  "heranca-do-gato": [b("CAR", 2)], "heranca-do-lobo": [b("CAR", 2)],

  /* Situacionais: entram desligados */
  "torcida": sitVarios(["Ataques", "CA", "Resistencias"], 2, "com a torcida a seu favor"),
  "formacao-tartaruga": [sit("Resistencias", 2, "usando escudo")],
  "mobilidade-perfeita": sitVarios(["CA", "Resistencias"], 2, "depois de se deslocar no turno"),
  "bloqueio-ambidestro": [sit("CA", 1, "usando duas armas")],
  "truque-do-desarme": [sit("CA", 4, "ação completa, por uma rodada")],
  "especializacao-em-armadura": [sit("CA", 1, "com o tipo de armadura escolhido")],
  "brecha-na-guarda": danoArmas(4, { situacional: true, nota: "contra atordoados, caídos ou desprevenidos" }),
  "faro-para-medo": [sit("Ataques", 2, "criatura abalada ou apavorada no faro"),
    ...danoArmas(2, { situacional: true, nota: "criatura abalada ou apavorada no faro" })],
  "tiro-longo": [sit("Ataque Dis", 1, "alvo a 9m ou menos"), sit("Dano Dis", 1, "alvo a 9m ou menos")],
  "artilheiro": [sit("Ataque Dis", 4, "balistas, catapultas, canhões e nebulbos"), sit("Dano Dis", 4, "armas de cerco")],
  "autossuficiente": [sit("Sobrevivencia", 4, "sozinho")],
  "despistar": [sit("Furtividade", 4, "nas ruas de uma cidade que conheça")],
  "diligente": [sit("Pericias", 4, "depois de uma ação padrão de concentração")],
  "artista-em-conjunto-solo": [sit("Atuaçao", 6, "na situação escolhida (-4 na oposta)")],
  "magias-em-combate": [sit("Vontade", 4, "para conjurar defensivamente")],
  "entre-as-pernas": [sit("CA", 4, "no espaço de uma criatura Grande ou maior")],
  "visao-termica": [sit("Percepçao", 8, "ver seres vivos no escuro")],
  "placidez-de-marah": sitVarios(["CA", "Resistencias"], (c) => (c.nivel >= 12 ? 4 : 2), "rodadas sem atacar"),
  "carcacas-profanadas": [sit("Ataques", (c) => (c.nivel >= 10 ? 4 : 2), "depois de consumir uma carcaça"),
    ...danoArmas((c) => (c.nivel >= 10 ? 4 : 2), { situacional: true, nota: "depois de consumir uma carcaça" }),
    sit("Resistencias", (c) => (c.nivel >= 10 ? 4 : 2), "depois de consumir uma carcaça")],
  "furia-guerreira": [sit("Ataque CaC", (c) => 2 + marcos(c.nivel, [8, 16]), "em fúria"),
    sit("Dano CaC", (c) => 2 + marcos(c.nivel, [8, 16]), "em fúria"),
    sit("CA", (c) => -(2 + marcos(c.nivel, [8, 16])), "em fúria")],
  "defesa-da-magia": [sit("CA", (c) => 2 + 2 * marcos(c.nivel, [8, 16]), "depois de lançar uma magia")],
  "dom-dos-justos": [sit("Ataques", (c) => 1 + marcos(c.nivel, [5, 10, 15, 20]), "contra criaturas malignas"),
    ...danoArmas((c) => 1 + marcos(c.nivel, [5, 10, 15, 20]), { situacional: true, nota: "contra criaturas malignas" })]
};

/** Ataque e dano (jogadas com armas) no mesmo valor. */
const ataqueEDano = (valor, nota) => [sit("Ataques", valor, nota), ...danoArmas(valor, { situacional: true, nota })];
/** Marcos de nível da classe: 2º→4, 8º→8, 14º→12, 20º→16 (Passo Ninja, Andar nas Nuvens). */
const passos = (c) => 4 * marcos(c.nivelClasse, [2, 8, 14, 20]);
/** Deslocamento do Passo Ninja e do Andar nas Nuvens: +3m, +6m, +9m, +12m. */
const passosDeslocamento = (c) => 3 * marcos(c.nivelClasse, [2, 8, 14, 20]);

/**
 * Habilidades de classe (entram sozinhas pelo nível; linha com xtal_concedido = "<classe>:<habilidade>").
 * ctx.nivelClasse = nível do personagem naquela classe.
 */
export const BONUS_DE_HABILIDADES = {
  "barbaro:instinto-selvagem": ["Iniciativa", "Reflexo", "Vontade"].map((a) => b(a, (c) => marcos(c.nivelClasse, [3, 9, 15]))),
  "barbaro:furia": [sit("FOR", 4, "em fúria"), sit("CON", 4, "em fúria"), sit("CA", -2, "em fúria")],
  "ninja:passo-ninja": [b("Acrobacia", passos), b("Furtividade", passos), b("Deslocamento", passosDeslocamento)],
  "monge:andar-na-nuven": [b("Atletismo", passos), b("Acrobacia", passos), b("Deslocamento", passosDeslocamento)],
  "barbaro:movimento-rapido": [b("Deslocamento", (c) => 1.5 * (1 + marcos(c.nivelClasse, [5, 10, 15, 20])))],
  "druida:instinto-feral": [b("Deslocamento", (c) => (c.nivelClasse >= 10 ? 3 : 0))],
  "cruzado:passo-vanguarda": [sit("Deslocamento", 3, "com a Consagração ativa")],
  "artifice:chave-sonica": [b("Oficio", (c) => 2 + 2 * marcos(c.nivelClasse, [5, 10, 15, 20])),
    sit("Ladinagem", (c) => 2 + 2 * marcos(c.nivelClasse, [5, 10, 15, 20]), "abrir fechaduras e operar mecanismos")],
  "samurai:grito-kiai": ataqueEDano((c) => 2 + 2 * marcos(c.nivelClasse, [10, 18]), "Grito de Kiai (uma rodada)"),
  "paladino:armamento-fe": [b("CA", (c) => (c.nivelClasse >= 8 ? 2 : 0)),
    ...ataqueEDano((c) => (c.nivelClasse >= 12 ? 4 : 0), "Poder Sagrado (um minuto)")],
  "ranger:caminho-cacador": sitVarios(["CA", "Resistencias"], (c) => 2 + 2 * marcos(c.nivelClasse, [10, 16]), "no terreno escolhido")
};

/** Talentos de classe (escolhidos nas vagas): chave = slug do nome; ctx.nivelClasse = nível na classe dona do talento. */
export const BONUS_DE_TALENTOS_DE_CLASSE = {
  /* Sempre ativos */
  "velho-como-o-mundo": [b("INT", 4), b("PM", (c) => 2 * c.nivelClasse)],
  "auto-perfeicao": [b("SAB", 4)],
  "cacada-incansavel": [b("CA", 10), b("Resistencias", 10)],
  "golpe-do-flagelo": [b("Ataque CaC", 3), b("Dano CaC", 3)],
  /* Situacionais */
  "revanche": ataqueEDano(3, "com metade dos PV ou menos"),
  "sentenca-de-morte": ataqueEDano(2, "contra alvo com menos da metade dos PV"),
  "oportunista": ataqueEDano(3, "contra inimigo já ferido por outros nesta rodada"),
  "protecao-da-magia": [sit("Resistencias", 4, "contra magias arcanas")],
  "roubar-segundos": [sit("CA", (c) => Math.min(1, Math.floor(c.nivelClasse / 2)), "depois de afetar outros com magia"),
    sit("Iniciativa", (c) => Math.min(2, Math.floor(c.nivelClasse / 2)), "depois de afetar outros com magia")],
  "movimentos-continuos": ataqueEDano(3, "ataques desarmados sem repetir técnica"),
  "selvageria": ataqueEDano(3, "ataques naturais em Forma Selvagem"),
  "selvageria-do-lobo": ataqueEDano(3, "ataques naturais até o fim da próxima rodada"),
  "soar-de-sinos": ataqueEDano(3, "contra a criatura marcada"),
  "contra-o-mesmo-inimigo": ataqueEDano(4, "contra mortos-vivos"),
  "capitao-do-reinado": ataqueEDano(3, "com 2 aliados adjacentes"),
  "a-fraqueza-do-aco": ataqueEDano(3, "contra armadura média ou pesada"),
  "premeditado": ataqueEDano(2, "próximo ataque corpo a corpo depois de um Truque Ninja"),
  "ao-alcance-da-voz": ataqueEDano(2, "próximo ataque corpo a corpo depois de uma música"),
  "voracidade": [sit("Deslocamento", 6, "combatendo com duas armas")],
  "it-s-going-down": [sit("Deslocamento", 9, "depois de uma música, até o fim do turno")],
  "deus-grego": [sit("Deslocamento", 18, "depois de uma música do estilo livre")],
  "forma-de-sangue": [...["FOR", "DES", "CON"].map((a) => sit(a, 8, "Forma de Sangue (1 minuto)")),
    sit("Deslocamento", 6, "Forma de Sangue (1 minuto)")]
};

/* ------------------------------------------------------------------------------------------ */
/*  Escolhas feitas na linha do talento (caixas na aba Habilidades; xtal_escolhas = "A|B")      */
/* ------------------------------------------------------------------------------------------ */

const ASPECTO_DA_CORRUPCAO = (outros) => {
  // Algoz: "a cada 3 talentos da Tormenta"; Bruxa: "para cada 3 outros talentos da Tormenta".
  const bonus = (c) => 1 + (outros ? porOutrosDaTormenta(c, 3) : Math.floor(c.tormenta / 3));
  return [
    { nome: "Coordenação Perfeita", efeitos: [b("Pericias", bonus)] },
    { nome: "Imortalidade" }, { nome: "Imunidades" }, { nome: "Insanidade da Tormenta" },
    { nome: "Percepção Temporal", efeitos: [b("Resistencias", bonus)] },
    { nome: "Nutrientes" }
  ];
};

/**
 * Habilidades de classe com escolha (chave = xtal_concedido). quantas: quantas escolhas o nível da classe dá.
 * As opções sem efeitos ficam só registradas na ficha.
 */
export const ESCOLHAS_NA_LINHA = {
  "algoz-da-tormenta:aspecto-corrupcao": { rotulo: "Características", quantas: (c) => marcos(c.nivelClasse, [2, 6, 10]),
    opcoes: ASPECTO_DA_CORRUPCAO(false) },
  "bruxa-da-tormenta:aspecto-corrupcao": { rotulo: "Características", quantas: (c) => marcos(c.nivelClasse, [5, 10]),
    opcoes: ASPECTO_DA_CORRUPCAO(true) },
  "ranger:tecnica-ranger": { rotulo: "Técnicas", quantas: (c) => marcos(c.nivelClasse, [9, 13, 17]),
    opcoes: [{ nome: "Movimento Rápido", efeitos: [b("Deslocamento", 6)] }, { nome: "Armadilhas" }, { nome: "Uso de Ervas" },
      { nome: "Alquimia Secreta" }, { nome: "Marca do Caçador" }] },
  "guerreiro:treinamento-arma": { rotulo: "Grupos de armas (o bônus entra pela caixa na linha da arma)",
    quantas: (c) => (c.nivelClasse >= 5 ? 2 + marcos(c.nivelClasse, [9, 13, 17]) : 0),
    opcoes: ["Machados", "Armas de haste", "Espadas de uma mão", "Espadas de duas mãos", "Maças", "Duplas", "Bestas", "Arcos"]
      .map((nome) => ({ nome })) }
};

/** Efeitos de uma opção escrita no texto ("+4 em testes de Percepção.", "Deslocamento +3m."). */
function efeitosDoTexto(texto) {
  const t = String(texto).trim();
  let m = /^\+(\d+) em testes de ([^.]+?)\.?$/i.exec(t);
  if (m) {
    if (/resist/i.test(m[2])) return [b("Resistencias", Number(m[1]))];
    const p = escolhaPorTexto(PERICIAS, slug(m[2]));
    return p ? [b(p, Number(m[1]))] : [];
  }
  m = /^deslocamento \+(\d+(?:[.,]\d+)?)\s*m\b/i.exec(t);
  if (m) return [b("Deslocamento", Number(m[1].replace(",", ".")))];
  return [];
}

/**
 * Talentos cujo texto diz "escolha duas habilidades entre as seguintes:" (Heranças Moreau): as opções são as
 * linhas seguintes da descrição.
 */
function escolhasDoTexto(descricao) {
  const texto = String(descricao ?? "");
  const m = /escolha (uma|duas|dois|tr[êe]s) (?:habilidades?|op[çc][õo]es?) entre as seguintes:?/i.exec(texto);
  if (!m) return null;
  const linhas = texto.slice(m.index + m[0].length).split(/\n+/).map((l) => l.replace(/^[•*\-\s]+/, "").trim()).filter(Boolean);
  if (!linhas.length) return null;
  const quantas = { uma: 1, duas: 2, dois: 2, tres: 3, "três": 3 }[m[1].toLowerCase()] ?? 1;
  return {
    rotulo: "Habilidades escolhidas", quantas: () => quantas,
    opcoes: linhas.map((l) => ({ nome: l.replace(/\.$/, "").split(/\.\s/)[0].slice(0, 60), texto: l, efeitos: efeitosDoTexto(l) }))
  };
}

/** Definição das escolhas de uma linha de talento (ou null). */
function definicaoDeEscolhas(linha) {
  const concedido = String(linha.xtal_concedido ?? "");
  if (concedido) return ESCOLHAS_NA_LINHA[concedido] ?? null;
  return escolhasDoTexto(linha.descricao);
}

const escolhasFeitas = (linha) => String(linha.xtal_escolhas ?? "").split("|").map((x) => x.trim()).filter(Boolean);
const sinal = (n) => (n >= 0 ? `+${n}` : String(n));

/**
 * Caixas de escolha de uma linha de talento (aba Habilidades).
 * @returns {{rotulo, max, feitas, opcoes: {nome, texto, marcada, efeito}[]}|null}
 */
export function escolhasDaLinha(system, id, { classes = [] } = {}) {
  const linha = system.rep_talento?.[id];
  if (!linha) return null;
  const def = definicaoDeEscolhas(linha);
  if (!def) return null;
  const ctx = contextoDaLinha(system, linha, classes);
  const max = def.quantas(ctx);
  if (max <= 0) return null;
  const feitas = escolhasFeitas(linha);
  return {
    rotulo: def.rotulo, max, feitas: feitas.length,
    opcoes: def.opcoes.map((o) => ({
      nome: o.nome, texto: o.texto ?? o.nome, marcada: feitas.includes(o.nome),
      efeito: (o.efeitos ?? []).map((e) => `${e.alvo} ${sinal(typeof e.valor === "function" ? e.valor(ctx) : e.valor)}`).join(", ")
    }))
  };
}

/**
 * Update ao marcar/desmarcar uma escolha na linha; null se passaria do máximo.
 */
export function atualizacaoDeEscolha(system, id, nome, marcar, { classes = [] } = {}) {
  const info = escolhasDaLinha(system, id, { classes });
  if (!info) return null;
  let feitas = escolhasFeitas(system.rep_talento[id]).filter((x) => info.opcoes.some((o) => o.nome === x));
  if (marcar && !feitas.includes(nome)) {
    if (feitas.length >= info.max) return null;
    feitas.push(nome);
  }
  if (!marcar) feitas = feitas.filter((x) => x !== nome);
  return { [`system.rep_talento.${id}.xtal_escolhas`]: feitas.join("|") };
}

/** ctx (nivel, tormenta, nivelClasse) de uma linha de talento. */
function contextoDaLinha(system, linha, classes) {
  const nomes = Object.values(system.rep_talento ?? {}).map((t) => identificarTalento(t.nome).chave);
  const ctx = { nivel: nivelDoPersonagem(system), tormenta: nomes.filter((n) => TORMENTA.has(n)).length };
  const concedido = String(linha.xtal_concedido ?? "");
  if (concedido) return { ...ctx, nivelClasse: nivelNaClasse(system, concedido.split(":")[0]) };
  const chave = identificarTalento(linha.nome).chave;
  const dona = classes.find((c) => (c.talentos ?? []).some((x) => slug(x.nome) === chave));
  return { ...ctx, nivelClasse: dona ? nivelNaClasse(system, dona.id) : ctx.nivel };
}

/** Talentos que valem numa arma só: caixa na linha da arma. */
export const TALENTOS_DE_ARMA = {
  "especializacao-em-arma": "xarma_especializada",
  "especializacao-em-arma-aprimorada": "xarma_especializada",
  "acerto-critico-aprimorado": "xarma_especializada",
  "mestre-em-arma": "xarma_mestre",
  "especializacao-em-arma-racial": "xarma_racial"
};

/** Nome da linha → { chave (slug sem parênteses), escolhas (texto entre parênteses) }. */
export function identificarTalento(nome) {
  const texto = String(nome ?? "");
  const dentro = [...texto.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(",");
  return { chave: slug(texto.replace(/\([^)]*\)/g, " ")), escolhas: dentro.split(/,|;|\be\b|\//).map((s) => slug(s)).filter(Boolean) };
}

const nivelDoPersonagem = (system) => Object.values(system.rep_class ?? {}).reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
const ordenadas = (secao) => Object.entries(secao ?? {}).sort(([, a], [, b2]) => (Number(a.ordem) || 0) - (Number(b2.ordem) || 0));

/** Parâmetro da lista de escolhas que bate com um texto ("percepcao" → "Percepçao"; "for"/"forca" → "FOR"). */
function escolhaPorTexto(lista, texto) {
  const forca = { forca: "for", destreza: "des", constituicao: "con", inteligencia: "int", sabedoria: "sab", carisma: "car", reflexos: "reflexo" };
  const t = forca[texto] ?? texto;
  return lista.find((op) => slug(op) === t) ?? lista.find((op) => slug(op).startsWith(t) || t.startsWith(slug(op))) ?? null;
}

/**
 * Linhas de Modificadores que os talentos da ficha pedem.
 * @returns {Map<string, {origem, nome, tipo, hab, extra, situacional, escolha}>} chave = xmod_origem
 */
export function modificadoresDosTalentos(system, { classes = [], talentos: gerais = [] } = {}) {
  const grupoDe = new Map(gerais.filter((t) => t.categoria !== "classe").map((t) => [slug(t.nome), FONTE_DO_GRUPO[t.grupo] ?? ""]));
  const fonteDe = (t) => {
    if (t.concedido) return "Classe";
    if (ACUMULAM.has(t.chave)) return "";
    if (BONUS_DE_TALENTOS_DE_CLASSE[t.chave]) return "Talento de Classe";
    return grupoDe.get(t.chave) ?? "";
  };
  const talentos = ordenadas(system.rep_talento).map(([id, t]) => ({ id, ...identificarTalento(t.nome), nome: String(t.nome ?? "").trim(),
    concedido: String(t.xtal_concedido ?? ""), semPre: String(t.xtal_semprereq ?? "").trim(), linha: t }));
  const ctx = { nivel: nivelDoPersonagem(system), tormenta: talentos.filter((t) => TORMENTA.has(t.chave)).length };
  const desejadas = new Map();
  for (const t of talentos) {
    // Habilidade de classe (pelo id da habilidade), talento de classe ou talento geral
    let efeitos = null;
    let ctxT = ctx;
    if (t.concedido && BONUS_DE_HABILIDADES[t.concedido]) {
      efeitos = BONUS_DE_HABILIDADES[t.concedido];
      ctxT = { ...ctx, nivelClasse: nivelNaClasse(system, t.concedido.split(":")[0]) };
    } else if (!t.concedido && BONUS_DE_TALENTOS_DE_CLASSE[t.chave]) {
      efeitos = BONUS_DE_TALENTOS_DE_CLASSE[t.chave];
      const dona = classes.find((c) => (c.talentos ?? []).some((x) => slug(x.nome) === t.chave));
      ctxT = { ...ctx, nivelClasse: dona ? nivelNaClasse(system, dona.id) : ctx.nivel };
    } else if (!t.concedido) {
      efeitos = BONUS_DE_TALENTOS[t.chave];
    }
    // Escolhas feitas na linha (só as que valem no nível atual)
    const def = definicaoDeEscolhas(t.linha);
    const extras = [];
    if (def) {
      const ctxE = contextoDaLinha(system, t.linha, classes);
      const validas = escolhasFeitas(t.linha).filter((x) => def.opcoes.some((o) => o.nome === x)).slice(0, def.quantas(ctxE));
      for (const nome of validas) {
        (def.opcoes.find((o) => o.nome === nome).efeitos ?? []).forEach((e, k) => extras.push({ e, k, nome, ctxE }));
      }
    }
    // Sem o pré-requisito: as linhas continuam (com as escolhas do jogador), mas desligadas.
    const desligado = Boolean(t.semPre);
    const sufixoPre = desligado ? " (desligado: sem pré-requisito)" : "";
    for (const { e, k, nome, ctxE } of extras) {
      const valor = typeof e.valor === "function" ? e.valor(ctxE) : e.valor;
      if (!valor) continue;
      const origem = `${t.id}#e:${slug(nome)}:${k}`;
      desejadas.set(origem, { origem, nome: `${t.nome} — ${nome}${e.situacional ? ` (situacional: ${e.nota})` : ""}${sufixoPre}`,
        tipo: e.alvo, hab: "0", extra: valor, situacional: Boolean(e.situacional), escolha: null, desligado, fonte: fonteDe(t) });
    }
    if (!efeitos) continue;
    const usadas = {};
    efeitos.forEach((e, n) => {
      if (e.nivel && ctxT.nivel < e.nivel) return;
      const valor = typeof e.valor === "function" ? e.valor(ctxT) : e.valor;
      if (!valor && !e.hab) return;
      let tipo = e.alvo;
      let escolha = null;
      if (tipo.startsWith("escolha:")) {
        escolha = tipo.slice(8);
        const lista = ESCOLHAS[escolha];
        // n-ésima escolha desta categoria = n-ésimo texto entre parênteses que for dessa categoria
        const validas = t.escolhas.map((s) => escolhaPorTexto(lista, s)).filter(Boolean);
        usadas[escolha] = (usadas[escolha] ?? -1) + 1;
        tipo = validas[usadas[escolha]] ?? null;
      }
      const sufixo = (e.situacional ? ` (situacional: ${e.nota})` : (escolha && !tipo ? " (escolha o parâmetro)" : "")) + sufixoPre;
      desejadas.set(`${t.id}#${n}`, {
        origem: `${t.id}#${n}`, nome: `${t.nome}${sufixo}`, tipo, hab: e.hab ?? "0", extra: valor,
        situacional: Boolean(e.situacional), escolha, desligado, fonte: fonteDe(t)
      });
    });
  }
  for (const [k, d] of resistenciasDaClasse(system, classes, talentos)) desejadas.set(k, d);
  return desejadas;
}

/** Nível do personagem numa classe (pelo id do catálogo; a linha da ficha tem o nome da classe). */
function nivelNaClasse(system, id) {
  const linha = Object.values(system.rep_class ?? {}).find((l) => {
    const s = slug(l.xclass_nome);
    return s && (s === id || id.startsWith(`${s}-`) || s.startsWith(`${id}-`));
  });
  return inteiro(linha?.xclasse_nivel);
}

/**
 * Talentos adicionais da primeira classe: "Resistência Aprimorada (Fortitude, Vontade)" vira linha automática.
 * Não entra a resistência que já tem linha de talento (com a escolha), nem nada se houver uma Resistência
 * Aprimorada sem escolha ou uma linha manual de Modificadores com esse nome (evita contar duas vezes).
 */
function resistenciasDaClasse(system, classes, talentos) {
  const saida = new Map();
  const [primeira] = ordenadas(system.rep_class);
  if (!primeira || !classes.length) return saida;
  const s = slug(primeira[1].xclass_nome);
  const classe = classes.find((c) => c.id === s || slug(c.nome) === s)
    ?? classes.find((c) => s && (c.id.startsWith(`${s}-`) || s.startsWith(`${c.id}-`)));
  const m = /Resist[êe]ncia Aprimorada\s*\(([^)]*)\)?/i.exec(classe?.talentosAdicionais ?? "");
  if (!m) return saida;
  const proprias = talentos.filter((t) => t.chave === "resistencia-aprimorada");
  if (proprias.some((t) => !t.escolhas.length)) return saida;
  const manual = Object.values(system.rep_mods ?? {}).some((x) => !x.xmod_origem && /resist[êe]ncia aprimorada/i.test(String(x.xmod_nome ?? "")));
  if (manual) return saida;
  const tidas = new Set(proprias.flatMap((t) => t.escolhas.map((e) => escolhaPorTexto(RESISTENCIAS, e))).filter(Boolean));
  m[1].split(/,|\be\b/).map((x) => escolhaPorTexto(RESISTENCIAS, slug(x))).filter(Boolean).forEach((res) => {
    if (tidas.has(res)) return;
    tidas.add(res);
    const origem = `classe:${classe.id}:resistencia#${res}`;
    saida.set(origem, { origem, nome: `Resistência Aprimorada (${res}) — talento adicional de ${classe.nome}`, tipo: res,
      hab: "0", extra: 2, situacional: false, escolha: null, fonte: "Talento de Destino" });
  });
  return saida;
}

const TORMENTA = new Set(["anatomia-insana", "anular-individuo", "armamento-da-tormenta", "carapaca", "corpo-aberrante",
  "deformidade-aprimorada", "deslocar", "desmaterializar", "forma-aberrante", "golpes-da-tempestade", "identidade-fraca",
  "insanidade-da-tormenta", "manto-mucoso", "membros-estendidos", "mente-caotica", "moldar-alma", "parodia-elfica",
  "patas-articuladas", "recuperacao-aberrante", "sangue-acido", "sentido-sismico", "toque-da-corrosao",
  "toque-da-destruicao", "toque-da-erosao", "visao-ampla", "visao-no-escuro", "visco-rubro"]);

/**
 * Update que deixa a tabela Modificadores de acordo com os talentos e as condições.
 * @param {object} system  system._source do ator
 * @param {{novoId: () => string, apagar: (caminho, chave) => object}} op
 * @param {Iterable<string>|null} condicoes  efeitos de status do ator (condicoes.mjs); null = não mexe nas
 *   linhas de condição
 */
export function sincronizacaoDeModificadores(system, { novoId, apagar }, condicoes = null, { classes = [], talentos = [] } = {}) {
  const desejadas = modificadoresDosTalentos(system, { classes, talentos });
  if (condicoes) for (const [k, d] of modificadoresDasCondicoes(condicoes)) desejadas.set(k, d);
  const update = {};
  const existentes = new Set();
  for (const [id, m] of Object.entries(system.rep_mods ?? {})) {
    if (!m.xmod_origem) continue;
    if (!condicoes && String(m.xmod_origem).startsWith("cond:")) continue;
    const d = desejadas.get(m.xmod_origem);
    if (!d || existentes.has(m.xmod_origem)) {
      Object.assign(update, apagar("system.rep_mods", id));
      continue;
    }
    existentes.add(m.xmod_origem);
    const caminho = `system.rep_mods.${id}`;
    // Pré-requisito: some → desliga; volta → religa (as situacionais voltam desligadas).
    const estavaDesligado = String(m.xmod_nome ?? "").endsWith("(desligado: sem pré-requisito)");
    if (d.desligado && m.xmod_equip) update[`${caminho}.xmod_equip`] = false;
    else if (!d.desligado && estavaDesligado) update[`${caminho}.xmod_equip`] = !d.situacional;
    if (m.xmod_nome !== d.nome) update[`${caminho}.xmod_nome`] = d.nome;
    if ((Number(m.xmod_extra) || 0) !== d.extra) update[`${caminho}.xmod_extra`] = d.extra;
    if ((m.xmod_habilidade ?? "0") !== d.hab) update[`${caminho}.xmod_habilidade`] = d.hab;
    if ((m.xmod_fonte ?? "") !== (d.fonte ?? "")) update[`${caminho}.xmod_fonte`] = d.fonte ?? "";
    // Parâmetro: fixo do talento, ou a escolha (a do nome do talento ganha; senão fica a do jogador).
    if (d.tipo && m.xmod_tipo !== d.tipo) update[`${caminho}.xmod_tipo`] = d.tipo;
  }
  let ordem = Math.max(0, ...Object.values(system.rep_mods ?? {}).map((m) => Number(m.ordem) || 0));
  for (const [origem, d] of desejadas) {
    if (existentes.has(origem)) continue;
    update[`system.rep_mods.${novoId()}`] = {
      xmod_origem: origem, xmod_nome: d.nome, xmod_tipo: d.tipo ?? "Nenhum", xmod_habilidade: d.hab,
      xmod_extra: d.extra, xmod_fonte: d.fonte ?? "", xmod_equip: !d.situacional && !d.desligado, ordem: ++ordem
    };
  }
  return update;
}

/** Maior bônus ligado de uma fonte em Modificadores, nos parâmetros dados (as linhas de um talento contam juntas). */
function maiorAtivo(system, fonte, tipos, menos = null) {
  const porTalento = {};
  for (const [id, m] of Object.entries(system.rep_mods ?? {})) {
    if (!m.xmod_equip || m.xmod_fonte !== fonte || !tipos.includes(m.xmod_tipo) || menos?.test(String(m.xmod_nome ?? ""))) continue;
    const grupo = String(m.xmod_origem || id).split("#")[0];
    porTalento[grupo] = (porTalento[grupo] ?? 0) + (Number(m.xmod_extra) || 0);
  }
  return Math.max(0, ...Object.values(porTalento));
}

/**
 * Bônus dos talentos de arma numa linha de arma (entra na rolagem).
 * - Especialização em Arma: +1 ataque/+2 dano (Aprimorada: +2/+4); Acerto Crítico Aprimorado: margem +2.
 * - Mestre em Arma: +1 ataque/+1 dano e margem +1 (cumulativo com a Especialização).
 * - Especialização em Arma Racial: +1/+2 (talento racial: soma com a Especialização em Arma, que é de combate).
 * - Treinamento de Armas: habilidade de classe.
 * Da mesma fonte só vale o maior: cada bônus acima entra só no que passa do que Modificadores já soma nessa fonte.
 * - Arma de Valkaria (já somada em Modificadores) não acumula com a Especialização: sai nas armas especializadas.
 * @returns {{ataque, dano, margem, fontes: string[], disponiveis: {xarma_especializada, xarma_mestre, xarma_racial}}}
 */
export function bonusDeArma(system, arma = {}) {
  const linhas = Object.values(system.rep_talento ?? {});
  // Talento sem o pré-requisito (xtal_semprereq) não dá bônus.
  const tem = new Set(linhas.filter((t) => !String(t.xtal_semprereq ?? "").trim()).map((t) => identificarTalento(t.nome).chave));
  const disponiveis = { xarma_especializada: false, xarma_mestre: false, xarma_racial: false, xarma_treinamento: false };
  for (const [chave, campo] of Object.entries(TALENTOS_DE_ARMA)) if (tem.has(chave)) disponiveis[campo] = true;
  // Treinamento de Armas (Guerreiro): +1 no 5º nível, +1 a cada 4 níveis, em ataque e dano
  const treino = linhas.some((t) => t.xtal_concedido === "guerreiro:treinamento-arma")
    ? marcos(nivelNaClasse(system, "guerreiro"), [5, 9, 13, 17]) : 0;
  if (treino) disponiveis.xarma_treinamento = true;
  let ataque = 0, dano = 0, margem = 0;
  const fontes = [];
  const distancia = arma.xarma_tipo === "@{ataque_dis}";
  const ativo = (fonte, menos) => ({
    ataque: maiorAtivo(system, fonte, ["Testes", "Ataques", distancia ? "Ataque Dis" : "Ataque CaC"], menos),
    dano: maiorAtivo(system, fonte, ["Danos", distancia ? "Dano Dis" : "Dano CaC"], menos)
  });
  const somar = (fonte, a, d, nome) => {
    const ja = ativo(fonte);
    const [maisAtaque, maisDano] = [Math.max(0, a - ja.ataque), Math.max(0, d - ja.dano)];
    ataque += maisAtaque; dano += maisDano;
    fontes.push(maisAtaque < a || maisDano < d ? `${nome} (vale o maior da mesma fonte)` : nome);
  };
  // Talentos de combate: Especialização e Mestre em Arma (cumulativo com ela)
  const nomes = [];
  let espAtaque = 0, espDano = 0;
  const especializada = arma.xarma_especializada && disponiveis.xarma_especializada;
  if (especializada && tem.has("especializacao-em-arma-aprimorada")) { espAtaque = 2; espDano = 4; nomes.push("Especialização em Arma Aprimorada"); }
  else if (especializada && tem.has("especializacao-em-arma")) { espAtaque = 1; espDano = 2; nomes.push("Especialização em Arma"); }
  const temEspecializacao = espDano > 0;
  if (arma.xarma_mestre && tem.has("mestre-em-arma")) { espAtaque += 1; espDano += 1; margem += 1; nomes.push("Mestre em Arma"); }
  if (nomes.length) somar("Talento de Combate", espAtaque, espDano, nomes.join(", "));
  if (especializada && tem.has("acerto-critico-aprimorado")) { margem += 2; fontes.push("Acerto Crítico Aprimorado"); }
  if (arma.xarma_racial && tem.has("especializacao-em-arma-racial")) somar("Talento Racial", 1, 2, "Especialização em Arma Racial");
  if (arma.xarma_treinamento && treino) somar("Classe", treino, treino, `Treinamento de Armas +${treino}`);
  if (temEspecializacao && tem.has("arma-de-valkaria")) {
    const com = ativo("Poder Concedido");
    const sem = ativo("Poder Concedido", /^Arma de Valkaria/);
    if (com.ataque !== sem.ataque || com.dano !== sem.dano) {
      ataque -= com.ataque - sem.ataque; dano -= com.dano - sem.dano;
      fontes.push("sem Arma de Valkaria (não acumula)");
    }
  }
  return { ataque, dano, margem, fontes, disponiveis };
}

/** Texto curto para a linha da arma: "+1 ataque, +2 dano, margem +2". */
export function resumoDeArma({ ataque, dano, margem }) {
  const sinal = (n) => (n >= 0 ? `+${n}` : String(n));
  const partes = [];
  if (ataque) partes.push(`${sinal(ataque)} ataque`);
  if (dano) partes.push(`${sinal(dano)} dano`);
  if (margem) partes.push(`margem de ameaça +${margem}`);
  return partes.join(", ");
}

/**
 * Caixa de uma linha de Modificadores: as linhas com o mesmo nome (ex.: as três de Torcida) ligam e desligam juntas.
 * @returns {object} update
 */
export function marcarModificadoresIguais(system, id, marcado) {
  const mods = system.rep_mods ?? {};
  const nome = String(mods[id]?.xmod_nome ?? "").trim();
  const update = { [`system.rep_mods.${id}.xmod_equip`]: marcado };
  if (!nome) return update;
  for (const [outro, m] of Object.entries(mods)) {
    if (outro !== id && String(m.xmod_nome ?? "").trim() === nome) update[`system.rep_mods.${outro}.xmod_equip`] = marcado;
  }
  return update;
}
