/**
 * Armas, armaduras e escudos mágicos prontos do compêndio: a peça base (pecas-base.mjs) com bônus mágico, material, melhoria e encantamentos.
 * - Armadura e escudo: preenchem "Armadura e escudo" (CA, Máx DES, penalidade, tipo). O bônus mágico entra na CA e reduz a penalidade.
 * - Arma: cria a linha em Ataques com dado, crítico e margem; o bônus mágico e os dados extras entram na rolagem (bonusDeArma).
 * - Site: todo item mágico é obra-prima (+1 no ataque, ou penalidade 1 menor), que não soma com o bônus mágico; no crítico, bônus e dados de
 *   encantamento (campo Extra) não multiplicam; armadura mágica dá RD igual à metade do seu bônus na CA.
 * - O que muda com o usuário (devoto, nível, raça, tendência) é conferido sozinho; o que muda com o alvo ou a hora é escolha na linha da arma:
 *   "formas" trocam a arma, "situacoes" somam nela.
 * - Itens criados na Forja (forja.mjs) viram uma peça no mesmo formato e passam por aqui do mesmo jeito.
 * - A ficha guarda o que ela mesma preencheu (xitem_aplicado, xarma_aplicado): só atualiza o campo que o jogador não mudou.
 * Puro (testável em Node).
 */
import { bonusMaximo, diasDoItemMagico, divisores, temExercito } from "./artifice.mjs";
import { linhaDeItem } from "./do-item.mjs";
import { pecaForjada, receitaDaLinha } from "./forja.mjs";
import { ARMADURAS_BASE, ARMAS_BASE } from "./pecas-base.mjs";
import { armaDosInstintos } from "./metamorfo.mjs";
import { reinoDe } from "./reinos.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => parseInt(v, 10) || 0;
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const b = (alvo, valor) => ({ alvo, valor });
const sit = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });
const re = (valor, tipo) => ({ grupo: "re", valor, tipo });

/* -------------------------------------------------------------------------------------------- */
/*  Armaduras e escudos                                                                           */
/* -------------------------------------------------------------------------------------------- */

const COMPLETA = "Armadura Completa", PESADO = "Escudo Pesado";
const DE_CARISMA = ["Adestrar Animais", "Atuaçao", "Diplomacia", "Enganaçao", "Intimidaçao", "Obter Informaçao"];

/** base, bonus (mágico), material, fixo (números do texto), livre (conta como sem armadura), rd (do texto), itens (Modificadores), defesa, armas, nota. */
export const PROTECOES_MAGICAS = {
  "armadura-de-treinamento": { escolhe: "armadura", bonus: 0, nota: "o talento trocado no treino é à mão, na aba Habilidades" },
  "cota-de-malha-elfica": { base: "Cota de Malha", material: "mitral", bonus: 1 },
  "couraca-dos-anoes": { base: "Couraça", material: "adamante", bonus: 1 },
  "couro-de-rinoceronte": { base: "Gibão de Peles", bonus: 2, nota: "investida: +2d6 de dano, à mão" },
  "loriga-segmentada-da-sorte": { base: "Loriga Segmentada", bonus: 3, nota: "uma vez por dia, um ataque contra você é rolado de novo" },
  "armadura-celestial": { base: "Cota de Malha", bonus: 3, fixo: { armadura_max_des: 8, armadura_penalidade: 0, armadura_type: "Leve" }, nota: "voo uma vez por dia" },
  "armadura-das-profundezas": { base: COMPLETA, bonus: 1, nota: "sem penalidade ao nadar; respira e fala embaixo d'água" },
  "couraca-do-comando": { base: "Couraça", bonus: 2, itens: DE_CARISMA.map((p) => b(p, 2)), nota: "+2 em testes de Carisma puro e +4 contra medo aos seguidores: à mão" },
  "armadura-da-velocidade": { base: COMPLETA, material: "mitral", bonus: 1, nota: "velocidade uma vez por dia, ação livre" },
  "armadura-demoniaca": { base: COMPLETA, bonus: 4, armas: { garras: { nome: "Garras demoníacas", proprio: { dano: "1d10", critico: "x2" }, bonus: 1, nota: "dois ataques; envenenamento, Fort CD 16 anula" } } },
  "armadura-de-cranio-negro": { base: COMPLETA, bonus: 5, livre: true, nota: "Fortificação: chance de anular críticos" },
  "armadura-risonha": { base: COMPLETA, bonus: 5, livre: true, nota: "movimentação livre; Leais e Caóticos a até 9m rolam duas vezes" },
  "shorder": { base: COMPLETA, bonus: 5, itens: [b("FOR", 8), b("Resistencias", 4)], defesa: [{ grupo: "rd", valor: 10, tipo: "mágica" }],
    armas: { macas: { nome: "Maças afiadas de Shorder", base: "Maça", bonus: 2, nota: "conta como Combater com Duas Armas Maior" } }, nota: "movimentação livre; conta como Grande (tamanho à mão)" },
  "escudo-do-conjurador": { base: "Escudo Leve", bonus: 1, nota: "guarda uma magia de até 3º nível, como pergaminho" },
  "escudo-brilhante": { base: PESADO, bonus: 1, nota: "inimigos a até 6m: Fort CD 15 ou ofuscados por 1 minuto" },
  "escudo-espinhoso": { base: PESADO, bonus: 1, armas: { espinho: { nome: "Espinho do escudo", proprio: { dano: "1d10", critico: "19-20", tipoAtaque: "distancia" }, bonus: 1, nota: "três vezes por dia, 36m" } } },
  "escudo-do-leao": { base: PESADO, bonus: 2, armas: { mordida: { nome: "Mordida do escudo", proprio: { dano: "2d6", critico: "x2" }, semHabilidade: true, ataque: 0, dano: 0, nota: "três vezes por dia, ação livre" } } },
  "escudo-alado": { base: PESADO, bonus: 3, nota: "voo uma vez por dia" },
  "escudo-absorvente": { base: PESADO, bonus: 1, nota: "desintegrar uma vez por dia, Fort CD 19 parcial" },
  "escudo-do-sol": { base: PESADO, bonus: 4, defesa: [re(30, "fogo")], nota: "uma vez por dia, cone de 9m: 6d6 (16d6 contra mortos-vivos e espíritos Malignos), Ref CD 22 metade" },
  "o-escudo-do-amor-de-vallen": { base: PESADO, bonus: 3, itens: [sit("CA", 2, "ataques à distância")], nota: "Fortificação: chance de anular críticos; pode passar a proteção a um aliado adjacente" },
  "escudo-de-azgher": { base: PESADO, bonus: 3, nota: "cone de luz que revela a verdade, uma vez por dia" }
};

/* -------------------------------------------------------------------------------------------- */
/*  Armas                                                                                         */
/* -------------------------------------------------------------------------------------------- */

const LONGA = "Espada Longa", ARCO = "Arco longo", BORDAO = "Bordão";
const FOGO = ["Fogo", "1d6"], FRIO = ["Frio", "1d6"], SAGRADO = ["Sagrado", "3d6"];
const contra = (alvo) => ({ rotulo: `contra ${alvo}`, ataque: 2, extras: [["Anti-Criatura", "2d6"]] });
/** Arma dos devotos: +1 para todos, `devoto` para o devoto do reino e `alto` para o devoto de 11º nível. */
const doReino = (c, reino, devoto, alto) => (!c.devoto(reino) ? 1 : c.nivel >= 11 ? alto : devoto);

/**
 * Chave: nome em slug. c: { nivel, devoto(reino), classe(id), raca, bondoso, mod(hab), valor }.
 * base (ou escolhe: o jogador escolhe a arma base; proprio: números do texto); bonus (mágico, em ataque e dano); ataque e dano: no lugar do bônus;
 * dado, critico e mult: no lugar dos da base; margem: soma; extras: dados à parte, que não multiplicam; danoMod: habilidade a mais no dano;
 * formas e situacoes: escolhas na linha da arma; itens e defesa: valem enquanto a arma está equipada; armas: outros ataques.
 */
export const ARMAS_MAGICAS = {
  "arco-de-tollon": { base: ARCO, dano: 0, danoMod: "for", nota: "madeira Tollon: contra RD, conta como arma mágica menor" },
  "arma-dos-becos": { escolhe: "distancia", nota: "na cidade, Percepção contra Furtividade ou Acrobacia do alvo ignora a cobertura" },
  "lamina-elfica": { base: LONGA, margem: 1 },
  "azagaia-dos-relampagos": { base: "Azagaia", nota: "arremessada: vira relâmpago, 6d6 de eletricidade, Ref CD 14 metade, e se consome" },
  "espada-de-cavaleiro": { base: "Espada Bastarda", extras: [["Adamante", "1d4"]], nota: "adamante: contra RD, conta como arma mágica média" },
  "arma-do-plebeu": { escolhe: "qualquer", nota: "não precisa do talento Usar Armas" },
  "bordao-das-maldicoes": { base: BORDAO, bonus: 1, itens: [sit("Identificar Magia", 5, "maldições de um bruxo")] },
  "lanceiro": { base: ARCO, margem: 1, formas: { metalica: { rotulo: "Flecha metálica", dado: "1d10" } } },
  "arma-ocultavel": { escolhe: "qualquer", nota: "sacar e guardar é ação livre" },
  "espada-de-aco-rubi": { base: LONGA, ataque: 2, dano: 0, margem: 1, nota: "aço rubi: contra RD, conta como arma mágica maior (passa toda a RD)" },
  "estilhacadora": { base: LONGA, bonus: 1, formas: { separar: { rotulo: "Manobra separar", bonus: 4 } } },
  "adaga-venenosa": { base: "Adaga", bonus: 1, nota: "envenenamento uma vez por dia, Fort CD 14 anula" },
  "bordao-do-geomante": { base: BORDAO, bonus: 1, defesa: [{ grupo: "rd", valor: 2, tipo: "" }], nota: "o Servo Elemental recebe +1 em ataques, dano, CA e resistências" },
  "cospe-chamas": { base: ARCO, bonus: 1, extras: [FOGO], nota: "o alvo pega fogo: mais 1d6 no fim do próximo turno" },
  "bordao-da-defesa": { base: BORDAO, bonus: 2, itens: [b("CA", 2)] },
  "espada-sagrada": (c) => ({ base: LONGA, bonus: 1, extras: c.bondoso ? [SAGRADO] : [], nota: c.bondoso ? "" : "3d6 Sagrado só para portador Bondoso" }),
  "tridente-de-comandar-peixes": { base: "Tridente", bonus: 1, nota: "enfeitiçar monstro em massa uma vez por dia, só animais aquáticos, Von CD 22" },
  "lingua-flamejante": { base: LONGA, bonus: 1, extras: [FOGO], nota: "uma vez por dia, raio de fogo de 4d6 (toque à distância, 30m)" },
  "espada-da-sutileza": { base: "Espada Curta", bonus: 1, situacoes: [{ rotulo: "ataque furtivo", bonus: 4 }], nota: "no ataque furtivo o +1 vira +4" },
  "espada-dos-planos": { base: LONGA, bonus: 1, formas: { planos: { rotulo: "Outro plano ou criatura de outro plano", bonus: 4 } } },
  "ladra-das-nove-vidas": { base: LONGA, bonus: 2, nota: "no crítico, Fort CD 20 ou morre (nove usos)" },
  "bordao-da-invocacao": { base: BORDAO, bonus: 1, nota: "criaturas invocadas recebem RD 1 por nível da magia" },
  "arco-do-juramento": { base: ARCO, bonus: 2, formas: { jurado: { rotulo: "Contra o alvo jurado", bonus: 5, mult: 4, extras: [["Juramento", "2d6"]] },
    outros: { rotulo: "Com juramento, contra os outros", bonus: 0 } }, nota: "com juramento ativo, −1 nos ataques com outras armas" },
  "arco-arcano": { base: ARCO, bonus: 3, situacoes: [{ rotulo: "gastando 1 PM", ataque: 2, dano: 2 }], nota: "o PM é descontado à mão" },
  "chicote-escravizador": { base: "Chicote", bonus: 2, nota: "medo, CD 16; em quem já está com medo, dominar pessoa, CD 17" },
  "florete-do-duelo": (c) => ({ base: "Florete", bonus: 2, formas: { duelo: { rotulo: "Duelo contra o ofensor", bonus: Math.max(2, c.mod("car")) } } }),
  "arco-energetico": { base: ARCO, bonus: 3, dado: "3d8", formas: { piedosa: { rotulo: "Flecha piedosa (não letal)", dado: "4d8" }, explosiva: { rotulo: "Flecha explosiva (fogo)", dado: "2d8" } },
    nota: "flecha comum: dano de essência; rede e amarra pela descrição" },
  "bordao-da-evocacao": { base: BORDAO, bonus: 3, nota: "+1 dado de dano nas magias arcanas: à mão" },
  "maca-do-terror": { base: "Maça", bonus: 2, nota: "aparência assustadora três vezes por dia, Von CD 16 anula" },
  "sorvedouro-de-vidas": { base: "Machado Grande", bonus: 1, nota: "o alvo sofre dois níveis negativos e você, um" },
  "arco-de-luz": { base: ARCO, bonus: 4, dado: "2d6", nota: "dano de essência, dobrado contra mortos-vivos" },
  // O sabre serrilhado virou o Flagelo Encadeado (site, notas das armas)
  "sabre-da-perfuracao": { base: "Flagelo Encadeado", bonus: 2, nota: "três vezes por dia, toque que causa 1d6 de dano de Constituição" },
  "lamina-do-sol": { base: "Espada Bastarda", bonus: 2, formas: { maligna: { rotulo: "Contra Malignas", bonus: 4 } }, nota: "dano dobrado contra mortos-vivos" },
  "estigma-do-gelo": { base: "Espada grande", bonus: 3, extras: [FRIO], defesa: [re(10, "fogo")], nota: "dissipa magias de fogo, ação padrão" },
  "martelo-de-arremesso-anao": (c) => (/^an(ao|a|oes)$/.test(c.raca)
    ? { base: "Martelo de Guerra", bonus: 3, extras: [["Martelo anão", "1d8"]], situacoes: [{ rotulo: "alvo Grande ou maior", extras: [["Alvo Grande", "1d8"]] }], nota: "arremesso 9m, volta à mão" }
    : { base: "Martelo de Guerra", bonus: 2, nota: "o poder completo é só para anões" }),
  "vingadora-sagrada": (c) => (c.classe("paladino")
    ? { base: LONGA, bonus: 5, extras: [c.maligno ? ["Energia Negativa", "3d6"] : SAGRADO], itens: [sit("Resistencias", 4, "contra magia")], nota: "dissipar magia maior, ação padrão; aliados a 3m também resistem" }
    : { base: LONGA, bonus: 2, nota: "o poder completo é só para paladinos" }),
  "lamina-da-sorte": { base: "Espada Curta", bonus: 2, itens: [b("Resistencias", 2)], nota: "uma vez por dia, rola de novo; três desejos" },
  "bordao-do-tempo": { base: BORDAO, bonus: 4 },
  "espada-vorpal": { base: LONGA, bonus: 5, margem: 2, afiado: 2, nota: "ignora 10 de RD no crítico; 1 de dano de Constituição por acerto; 20 natural decapita" },
  "a-adaga-da-coragem-de-vallen": { base: "Adaga", bonus: 3, nota: "trocar CA por +1d6, margem ou multiplicador: à mão" },
  "sabre-vampirico": { base: "Florete", bonus: 3, extras: [["Matéria Vermelha", "1d6"]], nota: "agarra ao acertar e drena Constituição; você sofre 1 de dano por acerto (menos Lefou); os 1d6 não valem contra aberrantes" },
  "wakizashi-da-morte": { base: "Wakizashi", itens: ["CA", "Resistencias"].flatMap((a) => [sit(a, 2, "viu a própria morte"), sit(a, -4, "encontro da própria morte")]) },
  "espada-deus": { base: LONGA, bonus: 6, dado: "2d12", critico: 17, nota: "um ataque a mais por turno; ignora qualquer RD" },
  "rhumnam-espada-pistola": (c) => ({ base: "Espada grande", bonus: c.bondoso ? 5 : 1, situacoes: [{ rotulo: "golpe e tiro juntos", ataque: -2 }],
    armas: { pistola: { nome: "Rhumnam (pistola)", base: "Pistola", bonus: c.bondoso ? 5 : 1, situacoes: [{ rotulo: "golpe e tiro juntos", ataque: -2 }] } },
    nota: c.bondoso ? "destrói Malignos; imune a magias arcanas; pistola com os números da comum" : "+5 só para portador Bondoso" }),
  "o-desbravador": { base: "Mangual", bonus: 6, situacoes: [contra("todos, menos humanos e devotos da Ambição")],
    formas: { espada: { rotulo: LONGA, base: LONGA, extras: [FOGO] }, machado: { rotulo: "Machado de Batalha", base: "Machado de Batalha", margem: 1, afiado: 1 },
      martelo: { rotulo: "Martelo de Guerra", base: "Martelo de Guerra", extras: [FRIO] }, lanca: { rotulo: "Lança", base: "Lança" } },
    nota: "trocar de forma é ação de movimento; a lança dá CA +2 sem escudo, à mão" },
  "holy-avenger": { base: "Espada Bastarda", bonus: 10, extras: [["Holy Avenger", "4d6"]], itens: [sit("Resistencias", 8, "contra magia")], nota: "destruição total três vezes por dia" },
  "kailash": { proprio: { dano: "1d6", critico: "19-20" }, bonus: 3, extras: [FOGO], formas: {
    maca: { rotulo: "Maça", base: "Maça", extras: [], situacoes: [contra("mortos-vivos")] }, picareta: { rotulo: "Picareta", base: "Picareta", extras: [], situacoes: [contra("humanoides")] },
    lanca: { rotulo: "Lança", base: "Lança", extras: [], situacoes: [contra("monstros")] } }, nota: "arremesso 30m, volta à mão" },
  "slash-calliber": { base: LONGA, bonus: 3, itens: [b("Iniciativa", 8)], nota: "Dançarina: BBA +4 para o número de ataques" },
  "espada-das-estrelas": { proprio: { dano: "2d12", critico: "19-20" }, nota: "exige FOR 30; ataque de toque que ignora RD" },
  "ledd-a-lanca-rubra": { base: "Lança", bonus: 3, situacoes: [contra("monstros")], nota: "aço rubi: contra RD, conta como arma mágica maior (passa toda a RD); errar um golpe tira todos os poderes" },
  "masakkoulev-espada-de-maddox": { proprio: { dano: "6d6+1d4+1", critico: "19-20/x3" }, ataque: 2, dano: 0, itens: [b("Intimidaçao", 2)], nota: "agarrar como ação livre ao acertar" },
  "ruina-da-civilizacao": { base: "Foice", bonus: 4, margem: 1, afiado: 1, situacoes: [contra("seres racionais")], nota: "arma Enorme: o dado é o da foice comum, ajuste na linha" },
  "cimitarra-solar-azgher": (c) => ({ base: "Cimitarra", bonus: doReino(c, "Sol", 1, 3), extras: c.devoto("Sol") ? [FOGO] : [],
    situacoes: c.devoto("Sol") ? [{ rotulo: "mês da doação de 1.000 TO", ataque: 1, dano: 1 }] : [] }),
  "adaga-sorrateira-hyninn": (c) => ({ base: "Adaga", bonus: doReino(c, "Trapaça", 3, 5), critico: c.devoto("Trapaça") ? (c.nivel >= 11 ? 17 : 18) : undefined }),
  "lanca-da-dominacao-kallyadranoch": (c) => ({ base: "Lança", valores: [1, 2, 3, 4, 5, 6], bonus: c.valor || 1, dado: "1d10", extras: [["Energia", "1d6"]],
    nota: "a cada golpe escolha ácido, eletricidade, energia negativa, fogo ou frio; o bônus sobe +1 por nível do devoto" }),
  "machado-da-bravura-keenn": (c) => ({ base: "Machado de Batalha", bonus: doReino(c, "Guerra", 3, 5), itens: c.devoto("Guerra") ? [b("Iniciativa", 4)] : [],
    nota: c.devoto("Guerra") ? "primeiro a agir: 2 PV temporários por nível" : "" }),
  "espada-da-justica-khalmyr": (c) => ({ base: LONGA, bonus: doReino(c, "Justiça", 1, 3), extras: c.devoto("Justiça") ? [SAGRADO] : [] }),
  "katana-da-determinacao-lin-wu": (c) => ({ base: "Katana", bonus: doReino(c, "Honra", 3, 5),
    itens: c.devoto("Honra") ? ["CA", "Resistencias"].map((a) => sit(a, 2, "1 minuto depois de derrotar um lefeu")) : [] }),
  "maca-monstruosa-megalokk": (c) => ({ base: "Maça", bonus: 1, dado: ["1d8", "3d8", "5d8"][c.devoto("Monstros") ? (c.nivel >= 11 ? 2 : 1) : 0] }),
  "alguma-coisa-de-nimb": (c) => ({ escolhe: "qualquer", bonus: c.devoto("Caos") && c.nivel >= 11 ? 5 : 2 }),
  "tridente-aquoso-oceano": (c) => ({ base: "Tridente", bonus: doReino(c, "Mares", 1, 4), extras: c.devoto("Mares") ? [FRIO] : [] }),
  "foice-das-almas-ragnar": (c) => ({ base: "Foice", bonus: doReino(c, "Morte", 2, 3), nota: c.devoto("Morte") ? "acerta incorpóreas; ao derrubar, drenar força vital, Von CD 16 anula" : "" }),
  "adaga-pavorosa-sszzaas": (c) => ({ base: "Adaga", bonus: doReino(c, "Traição", 3, 3),
    nota: c.devoto("Traição") && c.nivel >= 11 ? "veneno: 2d12, Fort CD 20 metade" : "veneno: 1d12, Fort CD 15 anula" }),
  "bordao-sabichao-tanna-toh": (c) => ({ base: BORDAO, bonus: doReino(c, "Conhecimento", 2, 4), itens: c.devoto("Conhecimento") ? [b("Conhecimento", 4)] : [],
    nota: c.devoto("Conhecimento") ? "o dano pode ser não letal" : "" }),
  "machado-glorioso-tauron": (c) => ({ base: "Machado Grande", bonus: doReino(c, "Força", 1, 3), extras: [["Adamante", "1d4"]],
    nota: c.devoto("Força") ? "Ataque Poderoso sem penalidade no ataque e investida sem penalidade na CA: à mão" : "" }),
  "shuriken-noturno-tenebra": (c) => ({ base: "Shuriken", bonus: doReino(c, "Trevas", 2, 5), nota: c.devoto("Trevas") ? `volta à mão; alcance ${c.nivel >= 11 ? 9 : 6}m` : "" }),
  "espada-imaculada-thyatis": (c) => ({ base: LONGA, bonus: doReino(c, "Ressurreição", 2, 4) }),
  "mangual-aventureiro-valkaria": (c) => ({ base: "Mangual", bonus: doReino(c, "Ambição", 2, 3),
    nota: c.devoto("Ambição") ? `flutua e ataca sozinho por ${c.nivel >= 11 ? "seis" : "quatro"} rodadas` : "" }),
  // Cajados e varinha que também são armas (as magias do Cajado do Poder: itens-de-poder.mjs)
  "cajado-do-poder": { base: BORDAO, bonus: 2, itens: [b("CA", 2), b("Resistencias", 2)], nota: "gastando 1 PM do cajado, um ataque causa dano dobrado; golpe de retaliação: 1d6 por PM restante a até 9m, Ref CD 17 metade" },
  "cajado-das-matas-allihanna": (c) => ({ base: BORDAO, bonus: doReino(c, "Natureza", 3, 5), itens: c.devoto("Natureza") ? ["CA", "Resistencias"].map((a) => sit(a, 2, "ao ar livre, pisando em terra")) : [] }),
  "varinha-da-generosidade-wynna": (c) => (c.devoto("Magia") ? { base: "Florete", bonus: doReino(c, "Magia", 3, 5), defesa: [{ grupo: "rd", valor: 2, tipo: "" }], nota: "não precisa do talento Usar Armas" } : null),
  "vinganca-de-khinlanas": (c) => ({ base: ARCO, bonus: /^elfos?(-|$)/.test(c.raca) ? 6 : 5, danoMod: "car", situacoes: [{ rotulo: "devoto de Glórienn", ataque: 1, dano: 1 }] })
};

/* -------------------------------------------------------------------------------------------- */
/*  Leitura da ficha                                                                              */
/* -------------------------------------------------------------------------------------------- */

/** Modificador só com o valor da ficha (quando a chamada não traz o motor). */
const modSimples = (system) => (h) => Math.floor((inteiro(system[`${h}_valor`]) - 10) / 2);

export function contexto(system, linha, mod) {
  const classes = Object.values(system.rep_class ?? {});
  const temDevoto = Object.values(system.rep_talento ?? {}).some((t) => !String(t.xtal_semprereq ?? "").trim()
    && (/:devoto$/.test(String(t.xtal_concedido ?? "")) || (!t.xtal_opcao && slug(String(t.nome ?? "").replace(/\([^)]*\)/g, " ")) === "devoto")));
  const reino = temDevoto ? reinoDe(system.divindade) : "";
  return { nivel: classes.reduce((s, c) => s + inteiro(c.xclasse_nivel), 0), devoto: (r) => reino === r, classe: (id) => classes.some((c) => slug(c.xclass_nome) === id),
    raca: slug(system.raca), bondoso: /B$/.test(system.tendencia ?? ""), maligno: /M$/.test(system.tendencia ?? ""), mod: mod ?? modSimples(system), valor: inteiro(linha?.xitem_valor),
    fabrica: divisores(system) && { ...divisores(system), maximo: bonusMaximo(system), dias: diasDoItemMagico(system), exercito: temExercito(system) },
    // Quem faz varinhas (forja.mjs): o Artífice, desde Criar Itens Mágicos
    feitor: !Object.values(system.rep_talento ?? {}).some((t) => t.xtal_concedido === "artifice:criar-iten-magico") ? "talento" : Object.values(system.rep_talento ?? {}).some((t) => slug(t.nome) === "para-armar-um-exercito") ? "exercito" : "artifice" };
}

const chaveDe = (linha) => slug(linha?.xitem_nome);
export const ehPeca = (linha) => { const k = chaveDe(linha); return Boolean(linha?.xitem_forja || ARMAS_MAGICAS[k] || PROTECOES_MAGICAS[k]); };

/** Regra da peça para este personagem: { tipo: "arma"|"armadura"|"escudo", ...def } ou null. */
export function pecaMagica(system, linha, mod) {
  const receita = receitaDaLinha(linha);
  if (["poder", "varinha"].includes(receita?.tipo)) return null; // itens-magicos.mjs e itens-de-poder.mjs
  if (receita) return pecaForjada(receita, contexto(system, linha, mod));
  const k = chaveDe(linha);
  const def = ARMAS_MAGICAS[k] ?? PROTECOES_MAGICAS[k];
  if (!def) return null;
  const regra = typeof def === "function" ? def(contexto(system, linha, mod)) : def;
  if (!regra) return null;
  const p = { ...regra };
  if (p.escolhe) p.base = basesPossiveis(p.escolhe).includes(linha.xitem_base) ? linha.xitem_base : "";
  return { ...p, tipo: ARMAS_MAGICAS[k] ? "arma" : p.escolhe === "armadura" || !ARMADURAS_BASE[p.base]?.escudo ? "armadura" : "escudo" };
}

/** Peças base que o jogador pode escolher. */
export function basesPossiveis(escolhe) {
  if (escolhe === "armadura") return Object.keys(ARMADURAS_BASE).filter((n) => !ARMADURAS_BASE[n].escudo);
  return Object.keys(ARMAS_BASE).filter((n) => escolhe === "qualquer" || (ARMAS_BASE[n].tipoAtaque === "distancia") === (escolhe === "distancia"));
}
export const faltaBase = (peca) => Boolean(peca?.escolhe && !peca.base);

/* -------------------------------------------------------------------------------------------- */
/*  Números                                                                                       */
/* -------------------------------------------------------------------------------------------- */

const TIPOS = ["Leve", "Média", "Pesada"];
const semSinal = (n) => (Object.is(n, -0) ? 0 : n);
/** Máx DES gravado na armadura que conta como nenhuma (armadura.mjs lê este valor). */
export const MAX_DES_LIVRE = 20;

/** Campos de "Armadura e escudo". ativo = false: além do limite de itens, vale só a peça comum obra-prima. */
export function camposDaProtecao(linha, peca, ativo = true) {
  const base = ARMADURAS_BASE[peca.base], bonus = ativo ? peca.bonus ?? 0 : 0;
  const mitral = peca.material === "mitral" ? 2 : 0;
  // refino: 1 = obra-prima (toda peça mágica), 2 = Sob Medida, 0 = peça comum da Forja
  const penalidade = semSinal(Math.min(0, (base.penalidade || 0) + mitral + (peca.penMais ?? 0) + Math.max(bonus, peca.refino ?? 1)));
  const ca = base.ca + bonus + (peca.caMais ?? 0);
  const nome = String(linha.xitem_nome ?? "").trim();
  if (base.escudo) {
    const tipo = /leve|pesado|corpo/.exec(slug(peca.base))?.[0] ?? "";
    return { escudo: `${nome} (${tipo})`, escudo_ca: ca, escudo_penalidade: penalidade, escudo_equip: true };
  }
  const tipo = TIPOS.findIndex((t) => base.categoria.startsWith(`Armaduras ${t}`));
  return { armadura: nome, armadura_ca: ca, armadura_max_des: (base.maxDex ?? 0) + mitral + (peca.desMais ?? 0) + (ativo ? peca.desMagico ?? 0 : 0), armadura_penalidade: penalidade,
    armadura_type: TIPOS[Math.max(0, tipo - (mitral ? 1 : 0) - (ativo ? peca.degraus ?? 0 : 0))], armadura_equipado: true, ...(ativo ? peca.fixo : {}),
    ...(ativo && peca.livre ? { armadura_max_des: MAX_DES_LIVRE, armadura_penalidade: 0 } : {}) };
}

/** RD, RE e imunidades da peça. A RD dos jogadores é sempre RD/Mágica (usuário, 29/12/2026). Armadura mágica: RD igual à metade do bônus na CA; adamante: RD 1, 2 ou 3 pelo tipo. */
export function defesaDaPeca(linha, peca) {
  if (faltaBase(peca)) return [];
  const lista = [...(peca.defesa ?? [])];
  if (peca.tipo === "armadura") {
    const campos = camposDaProtecao(linha, peca);
    if (peca.magico !== false) lista.push({ grupo: "rd", valor: Math.floor(campos.armadura_ca / 2), tipo: "mágica" });
    if (peca.material === "adamante") lista.push({ grupo: "rd", valor: 1 + TIPOS.indexOf(campos.armadura_type), tipo: "mágica" });
  }
  // Tudo da mesma peça: de cada tipo fica a maior
  return lista.filter((d, i) => !d.valor || !lista.some((o, j) => o.grupo === d.grupo && o.tipo === d.tipo && (o.valor > d.valor || (o.valor === d.valor && j < i))));
}

/** Ataques que a peça cria: [chave, regra]. A chave "" é a própria arma. */
export const ataquesDaPeca = (peca) => (faltaBase(peca) ? [] : [...(peca.tipo === "arma" ? [["", peca]] : []), ...Object.entries(peca.armas ?? {})]);

/** Regra do ataque com a forma escolhida. */
const naForma = (regra, forma) => ({ ...regra, ...(regra.formas?.[forma] ?? {}) });

/** Campos da linha de Ataques: dado, crítico e margem com material e encantamento. */
export function camposDoAtaque(linha, regra, forma = "") {
  const r = naForma(regra, forma);
  // A forma que troca a base não herda os números próprios da arma
  const base = regra.formas?.[forma]?.base || !r.proprio ? ARMAS_BASE[r.base] : { tipoAtaque: "corpo", propriedades: "", ...r.proprio };
  const { dados } = linhaDeItem({ type: "arma", name: r.base ?? "", system: { ...base, municao: null } });
  const item = String(linha.xitem_nome ?? "").trim();
  return { ...dados, xarma_nome: regra.nome ?? (regra.sufixo ? `${item} (${regra.sufixo})` : regra.escolhe ? `${item} (${r.base})` : item), xarma_dano: r.dado ?? dados.xarma_dano,
    xarma_critico: (r.critico ?? dados.xarma_critico) - (r.margem ?? 0), xarma_multiplicador: r.mult ?? dados.xarma_multiplicador,
    ...(r.semHabilidade ? { xarma_habilidade: "0" } : {}) };
}

const linhaMagica = (system, arma) => { const l = system.rep_itens?.[arma?.xarma_origem]; return l?.xitem_tipo === "itemMagico" && l.xitem_equipado ? l : null; };

/**
 * O que a peça mágica dá na rolagem desta linha de Ataques (null = linha comum).
 * @returns {{nome, base, ataque, dano, margem, extras: [string, string][], mods: [string, number][], formas, situacoes, nota}|null}
 */
export function ataqueMagico(system, arma, mod) {
  const linha = linhaMagica(system, arma);
  const peca = linha && pecaMagica(system, linha, mod);
  // Instintos Afiados (Metamorfo): a arma natural da forma vale como uma arma +5
  const regra = (peca && ataquesDaPeca(peca).find(([k]) => k === String(arma.xarma_peca ?? ""))?.[1]) || armaDosInstintos(system, arma, contexto(system, null, mod));
  if (!regra) return null;
  const forma = regra.formas?.[arma.xarma_forma] ? arma.xarma_forma : "";
  const r = naForma(regra, forma);
  // Ataque Furtivo marcado no quadro do Ladino liga a situação "ataque furtivo" sozinho
  const ligada = (s, i) => Boolean(arma[`xarma_sit${i + 1}`]) || Boolean(arma.furtivo && s.rotulo === "ataque furtivo");
  // Situação com `bonus`: toma o lugar do bônus da arma (Espada da Sutileza: o +1 vira +4)
  const bonus = r.situacoes?.find((s, i) => s.bonus && ligada(s, i))?.bonus ?? r.bonus ?? 0;
  let ataque = r.ataque ?? Math.max(bonus, 1), dano = r.dano ?? bonus, margem = r.somaMargem ? r.margem ?? 0 : 0;
  let extras = [...(r.extras ?? [])];
  const nomes = [`${regra.nome ?? linha.xitem_nome}${bonus ? ` ${sinal(bonus)}` : ataque ? (ataque > 1 && r.refino === 2 ? " (magistral)" : " (obra-prima)") : ""}`];
  const situacoes = (r.situacoes ?? []).map((s, i) => {
    const marcada = ligada(s, i);
    if (marcada) {
      ataque += s.ataque ?? 0; dano += s.dano ?? 0; margem += s.margem ?? 0;
      extras.push(...(s.extras ?? [])); nomes.push(s.rotulo);
      if (s.troca) extras = extras.map(([nome, v]) => [s.troca[nome] ?? nome, v]);
    }
    return { campo: `xarma_sit${i + 1}`, rotulo: s.rotulo, marcada };
  });
  const m = mod ?? modSimples(system);
  const NOME = { for: "Força", car: "Carisma" };
  const valorDoMod = r.danoMod === "for" ? Math.max(0, m("for")) : r.danoMod ? m(r.danoMod) : 0;
  return { nome: nomes.join(", "), base: r.base ?? "", ataque, dano, margem, extras, afiado: r.afiado ?? 0,
    mods: [...(valorDoMod ? [[`${NOME[r.danoMod]} (${linha.xitem_nome})`, valorDoMod]] : []), ...(r.mods ?? [])],
    formas: regra.formas ? [["", regra.base && Object.values(regra.formas).some((f) => f.base) ? regra.base : "Normal"], ...Object.entries(regra.formas).map(([k, f]) => [k, f.rotulo])]
      .map(([valor, texto]) => ({ valor, texto, marcada: valor === forma })) : null, situacoes, nota: r.nota ?? "" };
}

/** Bônus mágico do escudo em uso: o da peça equipada ou o do nome ("Escudo Pesado +3"). */
export function bonusDoEscudo(system) {
  for (const l of Object.values(system.rep_itens ?? {})) {
    if (l.xitem_tipo !== "itemMagico" || !l.xitem_equipado) continue;
    const peca = pecaMagica(system, l);
    if (peca?.tipo === "escudo" && !faltaBase(peca) && String(system.escudo ?? "").startsWith(String(l.xitem_nome ?? "").trim())) return peca.magico === false ? 0 : peca.bonus ?? 0;
  }
  return inteiro(/\+(\d)/.exec(String(system.escudo ?? ""))?.[1]);
}

/** Texto do inventário: "CA +5, Máx DES +5, penalidade 0, leve" ou "Espada Longa: ataque +1, dano +1, 1d6 de fogo". */
export function resumoDaPeca(linha, peca) {
  if (faltaBase(peca)) return "";
  if (peca.tipo !== "arma") {
    const c = camposDaProtecao(linha, peca);
    if (peca.armas?.golpe) return `${peca.base}: CA ${sinal(c.escudo_ca)}; ataque com o escudo: ${resumoDoGolpe(linha, peca.armas.golpe)}`;
    return peca.tipo === "escudo" ? `${peca.base}: CA ${sinal(c.escudo_ca)}`
      : `${peca.base}: CA ${sinal(c.armadura_ca)}, ${peca.livre ? "conta como sem armadura" : `Máx DES ${sinal(c.armadura_max_des)}, penalidade ${c.armadura_penalidade ? sinal(c.armadura_penalidade) : 0}, ${c.armadura_type.toLowerCase()}`}`;
  }
  return `${peca.base ? `${peca.base}: ` : ""}${resumoDoGolpe(linha, peca)}`;
}
function resumoDoGolpe(linha, peca) {
  const c = camposDoAtaque(linha, peca), bonus = peca.bonus ?? 0, ataque = peca.ataque ?? Math.max(bonus, 1), dano = peca.dano ?? bonus;
  return [`${c.xarma_dano}, crítico ${c.xarma_critico < 20 ? `${c.xarma_critico}-20` : "20"}/x${c.xarma_multiplicador}`, `ataque ${sinal(ataque)}`, ...(dano ? [`dano ${sinal(dano)}`] : []),
    ...(peca.danoMod ? [`${peca.danoMod === "for" ? "Força" : "Carisma"} no dano`] : []), ...(peca.mods ?? []).map(([nome, v]) => `${sinal(v)} (${nome})`), ...(peca.extras ?? []).map(([nome, v]) => `mais ${v} (${nome})`),
    ...(peca.forjada || peca.sufixo ? (peca.situacoes ?? []).filter((s) => s.ataque).map((s) => `${s.rotulo}: ataque ${sinal(s.ataque)}, mais ${s.extras.map(([, v]) => v).join(" e ")}`) : [])].join(", ");
}

/* -------------------------------------------------------------------------------------------- */
/*  Sincronização                                                                                 */
/* -------------------------------------------------------------------------------------------- */

const ler = (t) => { try { return JSON.parse(t || "null"); } catch { return null; } };
/** Campos que mudaram desde a última vez e que o jogador não alterou. */
const mudados = (atual, antes, agora) => Object.entries(agora).filter(([k, v]) => String(v) !== String(antes[k]) && String(atual[k] ?? "") === String(antes[k] ?? ""));

/** Já existe um ataque com o nome da peça, feito à mão (fichas antigas)? */
export const ataqueAMao = (system, nome) => Object.values(system.rep_arma ?? {}).some((a) => !a.xarma_origem && slug(a.xarma_nome).includes(slug(nome)));
/** A armadura (ou o escudo) que está na ficha não é esta: os números foram postos à mão antes de a peça preencher sozinha. */
export const protecaoAMao = (linha) => ler(linha.xitem_aplicado)?.manual === true;

/**
 * Preenche e atualiza armadura, escudo e linhas de Ataques das peças mágicas equipadas.
 * @param {(system, id: string) => boolean} vale  dentro do limite de itens?
 */
export function sincronizacaoDePecas(system, { novoId }, vale = () => true) {
  const update = {};
  let ordem = Math.max(0, ...Object.values(system.rep_arma ?? {}).map((a) => Number(a.ordem) || 0));
  for (const [id, linha] of Object.entries(system.rep_itens ?? {})) {
    if (linha.xitem_tipo !== "itemMagico" || !linha.xitem_equipado) continue;
    const peca = pecaMagica(system, linha);
    if (!peca || faltaBase(peca)) continue;
    const antes = ler(linha.xitem_aplicado), aplicado = `system.rep_itens.${id}.xitem_aplicado`;
    if (peca.tipo !== "arma") {
      const agora = camposDaProtecao(linha, peca, vale(system, id));
      const [nome, equipada, ca] = peca.tipo === "escudo" ? ["escudo", "escudo_equip", "escudo_ca"] : ["armadura", "armadura_equipado", "armadura_ca"];
      if (!antes) {
        const outra = system[equipada] && inteiro(system[ca]) > 0;
        if (!outra) for (const [k, v] of Object.entries(agora)) update[`system.${k}`] = v;
        update[aplicado] = JSON.stringify(outra ? { manual: true } : agora);
      } else if (!antes.manual && JSON.stringify(antes) !== JSON.stringify(agora)) {
        // Outra peça tomou o lugar: não mexe nela
        if (system[nome] === antes[nome]) for (const [k, v] of mudados(system, antes, agora)) update[`system.${k}`] = v;
        update[aplicado] = JSON.stringify(agora);
      }
    } else if (!antes) update[aplicado] = "{}";
    for (const [chave, regra] of ataquesDaPeca(peca)) {
      const [rid, arma] = Object.entries(system.rep_arma ?? {}).find(([, a]) => a.xarma_origem === id && String(a.xarma_peca ?? "") === chave) ?? [];
      const agora = camposDoAtaque(linha, regra, arma?.xarma_forma);
      if (!arma) {
        // Linha que o jogador apagou não volta; ataque já feito à mão não se repete
        if (!antes && !ataqueAMao(system, regra.nome ?? linha.xitem_nome)) {
          update[`system.rep_arma.${novoId()}`] = { ...agora, xarma_origem: id, xarma_peca: chave, xarma_aplicado: JSON.stringify(agora), ordem: ++ordem };
        }
        continue;
      }
      const tinha = ler(arma.xarma_aplicado);
      if (!tinha || JSON.stringify(tinha) === JSON.stringify(agora)) continue;
      for (const [k, v] of mudados(arma, tinha, agora)) update[`system.rep_arma.${rid}.${k}`] = v;
      update[`system.rep_arma.${rid}.xarma_aplicado`] = JSON.stringify(agora);
    }
  }
  return update;
}

/** Tirar a peça: os ataques dela saem, e a armadura ou o escudo que ela preencheu fica vazio. */
export function removerPeca(system, id, apagar, { armadura, escudo }) {
  const linha = system.rep_itens[id], antes = ler(linha.xitem_aplicado);
  const update = { [`system.rep_itens.${id}.xitem_aplicado`]: "" };
  for (const [rid, a] of Object.entries(system.rep_arma ?? {})) if (a.xarma_origem === id) Object.assign(update, apagar("system.rep_arma", rid));
  for (const [campo, vazio] of [["armadura", armadura], ["escudo", escudo]]) {
    if (antes?.[campo] && system[campo] === antes[campo]) for (const [k, v] of Object.entries(vazio)) update[`system.${k}`] = v;
  }
  return update;
}
