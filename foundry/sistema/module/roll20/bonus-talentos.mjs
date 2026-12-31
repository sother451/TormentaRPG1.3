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
 * - Raça (tracos-raciais.mjs) e a perda de Carisma dos talentos da Tormenta também viram linhas de Modificadores.
 *
 * Os talentos são reconhecidos pelo nome da linha em Talentos & Habilidades (sem o que estiver entre
 * parênteses), então valem também os digitados à mão ou importados do Roll20.
 * Puro (testável em Node).
 */
import { somasDoGemeo } from "./geomante.mjs";
import { constanteDe, destinoDe } from "./numeromante.mjs";
import { efeitosDoLadino, invisivelPeloVeu } from "./ladino.mjs";
import { efeitosDoNinja, estadoDoNinja } from "./ninja.mjs";
import { bonusDaCelebridade, efeitosDoBardo, outraDaVontade } from "./bardo.mjs";
import { aliadosNoCombate, ataqueDoAliado, bonusDoCapitao, caDoAliado, comVelocidade, efeitosDoCavaleiro, pontosDoLorde, pvDeGuerreiro, resistenciaDaOnda } from "./cavaleiro.mjs";
import { bonusDaApatia } from "./clerigo.mjs";
import { consagrado, efeitosDoCruzado } from "./cruzado.mjs";
import { bonusDoAco, comHomunculo, efeitosDoArtifice } from "./artifice.mjs";
import { modoNoArtifice } from "./automato.mjs";
import { auraContraEncantamento, bonusDoPoder, efeitosDoPaladino } from "./paladino.mjs";
import { segundosRoubados } from "./cronomante.mjs";
import { efeitosDoDruida } from "./druida.mjs";
import { efeitosDoMetamorfo, modificadoresDaFera } from "./metamorfo.mjs";
import { efeitosDoNecromante, modificadoresDoNecromante } from "./necromante.mjs";
import { caminhoDoCacador, efeitosDoRanger, estadoDoRanger, sentidosAgucados } from "./ranger.mjs";
import { defesaDaFicha, impedidaPelaArmadura, PERICIAS_COM_PENALIDADE, sabeUsarArmadura, sabeUsarEscudo } from "./armadura.mjs";
import { slug } from "./progressao.mjs";
import { modificadoresDosItens } from "./itens-magicos.mjs";
import { efeitosDasMagiasNaArma, modificadoresDasMagias } from "./bonus-de-magias.mjs";
import { ataqueMagico } from "./pecas-magicas.mjs";
import { modificadoresDasCondicoes } from "./condicoes.mjs";
import { armasDaRaca, bonusDosTracos, carismaPorTalentoDaTormenta, semPenalidadeDeCarisma } from "./tracos-raciais.mjs";
import { BONUS_DE_OPCOES } from "./opcoes-de-classe.mjs";
import { bonusDaFuria, efeitosDoBarbaro, emFuria, gritoPreparado, umaCategoriaAcima, usaSecundaria } from "./barbaro.mjs";
import { efeitosNaArma, ferido, golpesPreparados, grupoDaArma, GRUPOS_DE_ARMAS, gruposEscolhidos, investidaDoTouro, maquinaDeGuerra, regraDoGolpe, serveParaOGolpe } from "./guerreiro.mjs";
import { baseAncestral, efeitosDoSamurai } from "./samurai.mjs";
import { efeitosDoMonge, ehDesarmado, ehNatural, nivelDeMonge, temCinto } from "./monge.mjs";
import { ESCOLHAS_DE_CLASSE, ESCOLHAS_DE_OPCAO, ESCOLHAS_DE_TALENTO } from "./escolhas.mjs";
import { SIGO_AS_OBRIGACOES, devotoDeClasse, reinoDe } from "./reinos.mjs";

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
export const FONTE_DO_GRUPO = {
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
/** Modificador de Sabedoria inteiro, somado a tudo (atributo não disputa fonte). */
const SAB_INTEIRA = { hab: "@{sab_mod}", teto: () => 99, fonte: "" };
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
  // A CA do escudo entra sozinha (armadura.mjs), como a da Especialização em Armadura
  "especializacao-em-escudo": [sit("Resistencias", 2, "contra magias, com o escudo escolhido")],
  "brecha-na-guarda": danoArmas(4, { situacional: true, nota: "contra atordoados, caídos ou desprevenidos" }),
  "faro-para-medo": [sit("Ataques", 2, "criatura abalada ou apavorada no faro"),
    ...danoArmas(2, { situacional: true, nota: "criatura abalada ou apavorada no faro" })],
  "tiro-longo": [sit("Ataque Dis", 1, "alvo a 9m ou menos"), sit("Dano Dis", 1, "alvo a 9m ou menos")],
  "artilheiro": [sit("Ataque Dis", 4, "balistas, catapultas, canhões e nebulbos"), sit("Dano Dis", 4, "armas de cerco")],
  "autossuficiente": [sit("Sobrevivencia", 4, "sozinho")],
  "despistar": [sit("Furtividade", 4, "nas ruas de uma cidade que conheça")],
  "diligente": [sit("Pericias", 4, "depois de uma ação padrão de concentração")],
  "artista-em-conjunto-solo": [sit("Atuaçao", 6, "na situação escolhida (-4 na oposta)")],
  "identidade-fraca": [sit("Testes", (c) => 1 + porOutrosDaTormenta(c, 3), "companheiro a até 15m; mais longe, vira penalidade")],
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
  // "Soma seu bônus de Força e Constituição em Fortitude ao invés de apenas um deles": entra o que o teste ainda não usa; atributo não disputa fonte
  "guerreiro:soldado-veterano": ["for", "con"].map((a) => b("Fortitude", 0, { hab: (s) => ((s.fortitude_mod ?? "@{con_mod}") === `@{${a}_mod}` ? "" : `@{${a}_mod}`), teto: () => 99, fonte: "" })),
  "barbaro:instinto-selvagem": ["Iniciativa", "Reflexo", "Vontade"].map((a) => b(a, (c) => marcos(c.nivelClasse, [3, 9, 15]))),
  // Convite Rubro: a parte de Testes vem do talento Identidade Fraca
  "bruxa-da-tormenta:convite-rubro": [sit("Magia CD", (c) => Math.min(c.nivelClasse, 1 + porOutrosDaTormenta(c, 3)), "companheiro a até 18m; mais longe, vira penalidade")],
  // "Adiciona metade de seu nível nesta classe a todos seus testes de Perícia"
  "ladino:maestria-em-pericia": [b("Pericias", (c) => (c.tem("o-mestre-de-tudo") ? c.nivelClasse : Math.floor(c.nivelClasse / 2)), { umaVez: true })],
  // Pela tabela da classe: 2º, 6º, 10º, 14º e 18º (usuário, 30/12/2026)
  "ladino:sentir-armadilha": ["Pericias", "Resistencias", "CA"].map((a) => sit(a, (c) => 2 * marcos(c.nivelClasse, [2, 6, 10, 14, 18]), "contra armadilhas")),
  // "Modificador ou nível nesta classe, o que for menor"; a armadura ou o escudo desligam (sem: regra de armadura.mjs)
  "bardo:autoconfianca": [b("CA", 0, { hab: "@{car_mod}", teto: (c) => c.nivelClasse, sem: "tudo" })],
  // "Soma seu bônus de Sabedoria e Carisma em Vontade ao invés de apenas um deles"
  "bardo:forca-personalidade": [b("Vontade", 0, { hab: outraDaVontade, teto: () => 99, fonte: "" })],
  // "Este bônus não possui tipo"
  "bardo:celebridade": [b("Atuaçao", (c) => bonusDaCelebridade(c.system), { fonte: "" }), ...sitVarios(["Adestrar Animais", "Atuaçao", "Diplomacia", "Enganaçao", "Intimidaçao", "Obter Informaçao"], 5, "quem reconheceu você: Inteligência CD 10")],
  "cavaleiro-nobre-vassalo:autoconfianca": [b("CA", 0, { hab: "@{car_mod}", teto: (c) => c.nivelClasse + c.nivelEm("bardo") })],
  "monge:sexto-sentido": [b("CA", 0, { hab: "@{sab_mod}", teto: (c) => c.nivelClasse + (temCinto(c.system) ? 5 : 0), sem: "media" })],
  "monge:setimo-sentido": ["Iniciativa", "Percepçao"].map((a) => b(a, 0, { hab: "@{sab_mod}", teto: (c) => c.nivelClasse, sem: "media" })),
  // "Bônus permanente": vale como atributo e soma com a Astúcia e a Resiliência (usuário, 31/12/2026)
  "metamorfo:forma-bestial": [b("CON", (c) => 2 * marcos(c.nivelClasse, [8, 16]), { fonte: "" })],
  // Liga ao entrar em fúria e desliga ao sair (barbaro.mjs)
  "barbaro:furia": [["FOR", bonusDaFuria], ["CON", bonusDaFuria], ["CA", -2]].map(([a, v]) => ({ ...sit(a, v, "em fúria"), emUso: true })),
  "ninja:esquiva-engenhosa": [b("CA", 0, { hab: "@{int_mod}", teto: (c) => c.nivelClasse, sem: "media" })],
  "ninja:sentir-armadilha": ["Pericias", "Resistencias", "CA"].map((a) => sit(a, (c) => 2 * marcos(c.nivelClasse, [7, 11, 15, 19]), "contra armadilhas")),
  // Ilusão dos Espelhos e Técnicas Sombrias ("cumulativo com outros bônus da classe"): só enquanto valem
  "ninja:truque-ninja": [b("CA", (c) => (estadoDoNinja(c.system).esp ? 8 : 0), { fonte: "", rotulo: "Ilusão dos Espelhos" }),
    b("Furtividade", (c) => (estadoDoNinja(c.system).tec ? 4 : 0), { fonte: "", rotulo: "Técnicas Sombrias" })],
  "ninja:passo-ninja": [b("Acrobacia", passos), b("Furtividade", passos), b("Deslocamento", passosDeslocamento)],
  "monge:andar-na-nuven": [b("Atletismo", passos), b("Acrobacia", passos), b("Deslocamento", passosDeslocamento)],
  "barbaro:movimento-rapido": [b("Deslocamento", (c) => 1.5 * (1 + marcos(c.nivelClasse, [5, 10, 15, 20])))],
  "metamorfo:cacador-primitivo": [sit("Sobrevivencia", 15, "rastrear criatura ferida ou sangrando")],
  "druida:instinto-feral": [b("Deslocamento", (c) => (c.nivelClasse >= 10 ? 3 : 0))],
  "cruzado:passo-vanguarda": [b("Deslocamento", (c) => (consagrado(c.system) ? 3 : 0), { rotulo: "Consagração" })],
  "artifice:chave-sonica": [b("Oficio", (c) => 2 + 2 * marcos(c.nivelClasse, [5, 10, 15, 20])),
    sit("Ladinagem", (c) => 2 + 2 * marcos(c.nivelClasse, [5, 10, 15, 20]), "abrir fechaduras e operar mecanismos")],
  // Um aliado: soma com a Chave Sônica (usuário, 31/12/2026)
  "artifice:homunculo": [b("Oficio", (c) => (comHomunculo(c.system) ? 4 : 0), { fonte: "Aliado", rotulo: "Homúnculo" })],
  // Modo Armadura e Modo Escudo do autômato: só enquanto ligados (a CA entra como armadura ou escudo, em armadura.mjs)
  "artifice:companheiro-automato": [["Resistencias", "res"], ["Deslocamento", "desloca"]].map(([a, k]) => b(a, (c) => modoNoArtifice(c.system)?.[k] ?? 0, { fonte: "", rotulo: "Autômato vestido ou empunhado" })),
  "samurai:grito-kiai": ataqueEDano((c) => 2 + 2 * marcos(c.nivelClasse, [10, 18]), "nesta rodada").map((e) => ({ ...e, emUso: true })),
  "samurai:arma-ancestrai": ["Resistencias", "Pericias"].map((a) => ({ ...sit(a, 0, "contra a criatura escolhida"), ...SAB_INTEIRA, emUso: true })),
  "samurai:decisao-ancestrai": [{ ...sit("Pericias", 0, "no próximo teste"), ...SAB_INTEIRA, emUso: true }],
  "samurai:olhar-assustador": [b("Intimidaçao", 0, SAB_INTEIRA)],
  "cronomante:velocidade-pensamento": [b("Iniciativa", 0, { hab: "@{int_mod}", teto: (c) => c.nivelClasse })],
  "samurai:clareza-batalha": [b("Iniciativa", 0, SAB_INTEIRA)],
  "paladino:armamento-fe": [b("CA", (c) => (c.nivelClasse >= 8 ? 2 : 0)),
    ...["Ataques", "Toques", "Dano CaC", "Dano Dis"].map((a) => b(a, (c) => bonusDoPoder(c.system), { rotulo: "Poder Sagrado" }))],
  // "seu bônus de Carisma ou seu nível nesta classe (o que for menor)"
  "paladino:graca-divina": [b("Resistencias", 0, { hab: "@{car_mod}", teto: (c) => c.nivelClasse })],
  "paladino:presenca-deuse": [sit("Resistencias", (c) => auraContraEncantamento(c.system), "contra encantamento")],
  // "bônus igual a quantidade de aliados no combate ou seu bônus de Carisma, o que for menor"
  "cavaleiro-nobre-vassalo:debaixo-mesma-bandeira": [b("Iniciativa", 0, { hab: (s) => (aliadosNoCombate(s) ? "@{car_mod}" : ""), teto: (c) => aliadosNoCombate(c.system) })],
  // PV de Guerreiro e os 6 pontos de atributo do 20º nível: não disputam fonte
  "cavaleiro-nobre-vassalo:entre-cruz-espada": [b("PV", (c) => pvDeGuerreiro(c.system), { fonte: "", rotulo: "Lorde Guerreiro: PV de Guerreiro" }),
    ...[["FOR", "Força"], ["DES", "Destreza"], ["CON", "Constituição"], ["INT", "Inteligência"], ["SAB", "Sabedoria"], ["CAR", "Carisma"]].map(([a, nome]) => b(a, (c) => pontosDoLorde(c.system, nome), { fonte: "", rotulo: "Entre a Cruz e a Espada (20º nível)" }))],
  "cavaleiro-nobre-vassalo:alta-ordem": [b("Ataques", (c) => ataqueDoAliado(c.system), { fonte: "Aliado", rotulo: "Aliado Soldado" }), b("Toques", (c) => ataqueDoAliado(c.system), { fonte: "Aliado", rotulo: "Aliado Soldado" }),
    b("CA", (c) => caDoAliado(c.system), { fonte: "Aliado", rotulo: "Aliado Guardião" })],
  // Pelo alvo e pelo terreno marcados no quadro da aba Ataques: a linha só existe enquanto vale
  "ranger:caminho-cacador": ["CA", "Resistencias"].map((a) => b(a, (c) => caminhoDoCacador(c.system), { rotulo: "Caminho do Caçador" })),
  "ranger:sentido-agucado": ["Ataques", "Toques", "Dano CaC", "Dano Dis", "Percepçao", "Intuiçao", "Sobrevivencia"].map((a) => b(a, (c) => sentidosAgucados(c.system), { rotulo: "Sentidos Aguçados" })),
  // Contra presa riscada, "ignora a imunidade a medo [...] +10 em testes de intimidação"
  "ranger:trofeu-cacador": [b("Intimidaçao", (c) => { const e = estadoDoRanger(c.system); return e.trv && (e.san || e.al === "r") ? 10 : 0; }, { rotulo: "Troféu do Caçador" })]
};

/** Talentos de classe (escolhidos nas vagas): chave = slug do nome; ctx.nivelClasse = nível na classe dona do talento. */
export const BONUS_DE_TALENTOS_DE_CLASSE = {
  /* Sempre ativos */
  // "2 PM adicionais por nível nesta classe": só na reserva da classe (porClasse)
  "velho-como-o-mundo": [b("INT", 4), b("PM", (c) => 2 * c.nivelClasse, { porClasse: true })],
  "expansao-de-grimorio": [b("INT", 4), b("PM", (c) => 2 * c.nivelClasse, { porClasse: true })],
  // Avatar dos Deuses: só com o vínculo com a divindade (Sítio Sagrado)
  "avatar-dos-deuses": [b("SAB", (c) => (c.vinculoDivino ? 4 : 0)), b("PM", (c) => (c.vinculoDivino ? 2 * c.nivelClasse : 0), { porClasse: true })],
  "contos-da-floresta": [b("SAB", 4)],
  "ritual-do-lich": [b("INT", 2), b("SAB", 2), b("CAR", 2), b("CA", 5), b("Resistencias", 4), ...["Furtividade", "Intuiçao", "Percepçao"].map((p) => b(p, 8))],
  "auto-perfeicao": [b("SAB", 4)], "tempos-de-mudanca": [b("SAB", 4)],
  "o-mestre-de-tudo": [b("INT", 4)],
  "hierarquia-do-cla": [b("INT", 4)],
  // Invisibilidade Maior permanente: +10, da mesma fonte que a magia
  "sobre-o-veu-da-noite": [{ ...sit("Furtividade", 10, "invisível"), fonte: "Magia", ligadoSe: invisivelPeloVeu }],
  "um-com-os-ancestrais": [b("SAB", 4)],
  "cacada-incansavel": [b("CA", 10), b("Resistencias", 10)],
  "capitao-do-reinado": ["Ataques", "Toques", "Dano CaC", "Dano Dis"].map((a) => b(a, (c) => bonusDoCapitao(c.system))),
  "a-onda-do-imperador": [b("CAR", 4), b("Resistencias", (c) => resistenciaDaOnda(c.system), { fonte: "Classe" })],
  // Efeito mágico, não magia: soma com os outros, menos com a própria Velocidade
  "protecao-do-cavaleiro": [["Ataques", 2], ["Toques", 2], ["CA", 2], ["Reflexo", 2], ["Deslocamento", 9]].map(([a, v]) => b(a, (c) => (comVelocidade(c.system) ? v : 0), { fonte: "", rotulo: "Proteção do Cavaleiro: velocidade" })),
  "golpe-do-flagelo": [b("Ataque CaC", 3), b("Dano CaC", 3)],
  /* Situacionais */
  "revanche": ataqueEDano(3, "com metade dos PV ou menos"),
  "sentenca-de-morte": ataqueEDano(2, "contra alvo com menos da metade dos PV"),
  "protecao-da-magia": [sit("Resistencias", 4, "contra magias arcanas")],
  "aplicar-constante": [b("CA", (c) => constanteDe(c.system))],
  "dados-do-destino": [b("Resistencias", (c) => destinoDe(c.system))],
  "roubar-segundos": [b("CA", (c) => segundosRoubados(c.system).ca), b("Iniciativa", (c) => segundosRoubados(c.system).iniciativa)],
  "fabrica-de-monstro": [{ ...sit("Diplomacia", 0, "com monstros"), ...SAB_INTEIRA }],
  "contra-o-mesmo-inimigo": ataqueEDano(4, "contra mortos-vivos"),
  "apatia-para-os-mortos": ["Ataques", "Toques", "Dano CaC", "Dano Dis", "Resistencias"].map((a) => b(a, (c) => bonusDaApatia(c.system))),
  // +3 ou +6, pelo botão do quadro do Artífice
  "a-fraqueza-do-aco": ["Ataques", "Dano CaC", "Dano Dis", "Toques"].map((a) => b(a, (c) => bonusDoAco(c.system))),
  // Ao Alcance da Voz e o Freestyle ligam no quadro das músicas (bardo.mjs)
  "voracidade": [sit("Deslocamento", 6, "combatendo com duas armas")],
  "it-s-going-down": [sit("Deslocamento", 9, "depois de uma música, até o fim do turno")],
  "deus-grego": [b("CAR", 4)],
  "musa-inspiradora": [b("Iniciativa", 0, { hab: "@{car_mod}", teto: () => 99 })],
  "forma-de-sangue": [["FOR", 8], ["DES", 8], ["CON", 8], ["Deslocamento", 6]].map(([a, v]) => b(a, (c) => (estadoDoRanger(c.system).san ? v : 0)))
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
  "guerreiro:treinamento-arma": { rotulo: "Grupos de armas (as armas do grupo recebem o bônus sozinhas)",
    quantas: (c) => (c.nivelClasse >= 5 ? 2 + marcos(c.nivelClasse, [9, 13, 17]) : 0),
    opcoes: GRUPOS_DE_ARMAS.map((nome) => ({ nome })) }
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

/** Blocos de escolha de uma linha de talento ([] = nenhum). */
function definicoesDeEscolhas(linha, system = null, reinos = []) {
  const concedido = String(linha.xtal_concedido ?? "");
  if (concedido) return [ESCOLHAS_NA_LINHA[concedido], ...(ESCOLHAS_DE_CLASSE[concedido] ?? [])].filter(Boolean);
  if (linha.xtal_opcao) return ESCOLHAS_DE_OPCAO[linha.xtal_opcao] ?? [];
  const { chave, escolhas } = identificarTalento(linha.nome);
  return [caixaDoTalento(linha, system, reinos), ...(escolhas.length ? [] : ESCOLHAS_DE_TALENTO[chave] ?? [])].filter(Boolean);
}

function caixaDoTalento(linha, system, reinos) {
  // Talento Devoto de quem não tem Devoto pela classe: seguir as obrigações do reino dá um talento a mais
  // (a vaga aparece na aba Progressão).
  if (system && identificarTalento(linha.nome).chave === "devoto" && !devotoDeClasse(system)) {
    const reino = reinoDe(system.divindade);
    const regras = reinos.find((r) => r.nome === reino)?.regras ?? [];
    return { rotulo: reino ? `Reino: ${reino}` : "Escolha o reino na aba Progressão", caixa: true, regras, quantas: () => 1,
      opcoes: [{ nome: SIGO_AS_OBRIGACOES, texto: "Dá mais um talento, de magia ou poder concedido (aba Progressão)" }] };
  }
  return escolhasDoTexto(linha.descricao);
}

const escolhasFeitas = (linha) => String(linha.xtal_escolhas ?? "").split("|").map((x) => x.trim()).filter(Boolean);
const textosFeitos = (linha) => String(linha.xtal_textos ?? "").split("|").map((x) => x.trim());
/** Escolhas da linha em slug: as do nome (entre parênteses), as caixas e os menus ou campos. */
export const escolhasDaLinhaEmSlug = (linha) => [...identificarTalento(linha.nome).escolhas, ...escolhasFeitas(linha).map(slug), ...textosFeitos(linha).filter(Boolean).map(slug)];
const lista = (def, ctx) => (typeof def.opcoes === "function" ? def.opcoes(ctx) : def.opcoes ?? []);
const sinal = (n) => (n >= 0 ? `+${n}` : String(n));

/**
 * Escolhas de uma linha de talento (aba Habilidades), em blocos.
 * @returns {{chave, rotulo, modo, max, feitas, pendentes, opcoes: {nome, texto, marcada, travada, efeito}[], campos: {indice, valor, opcoes}[]}[]}
 */
export function blocosDeEscolha(system, id, { classes = [], reinos = [], opcoes = {} } = {}) {
  const linha = system.rep_talento?.[id];
  if (!linha) return [];
  const ctx = contextoDaLinha(system, linha, classes, opcoes);
  // Escolha antiga, feita no parâmetro da linha de Modificadores
  const pelosMods = () => Object.values(system.rep_mods ?? {}).filter((m) => String(m.xmod_origem ?? "").startsWith(`${id}#`)
    && !["", "Nenhum", "PM"].includes(String(m.xmod_tipo ?? ""))).length;
  return definicoesDeEscolhas(linha, system, reinos).map((def, i) => {
    const max = def.quantas(ctx);
    if (max <= 0) return null;
    const modo = def.modo ?? "caixas";
    const todas = lista(def, ctx);
    const base = { chave: `${id}:${i}`, rotulo: def.rotulo, modo, max, caixa: Boolean(def.caixa), regras: def.regras ?? [], fechado: Boolean(def.fechado) };
    let feitas = 0;
    if (modo === "caixas") {
      const marcadas = ctx.feitas.filter((x) => todas.some((o) => o.nome === x));
      feitas = marcadas.length;
      base.opcoes = todas.map((o) => {
        const falta = o.nivel && ctx.nivelClasse < o.nivel ? `${o.nivel}º nível na classe` : o.exige && !ctx.feitas.some((x) => slug(x) === slug(o.exige)) ? o.exige : "";
        const marcada = marcadas.includes(o.nome);
        return { nome: o.nome, texto: o.texto ?? o.nome, exige: o.exige ?? "", marcada, falta, travada: Boolean(falta) && !marcada,
          efeito: (o.efeitos ?? []).map((e) => [e, typeof e.valor === "function" ? e.valor(ctx) : e.valor]).filter(([, v]) => v)
            .map(([e, v]) => `${e.alvo} ${sinal(v)}`).join(", ") };
      });
      base.resumo = marcadas.join(", ");
      base.textos = def.textos ? base.opcoes.filter((o) => o.marcada) : [];
    } else {
      const valores = textosFeitos(linha);
      base.campos = Array.from({ length: max }, (_, indice) => {
        const valor = valores[indice] ?? "";
        if (valor) feitas++;
        const opcoesDoCampo = todas.map((o) => ({ nome: o.nome, escolhida: o.nome === valor }));
        if (valor && modo === "lista" && !opcoesDoCampo.some((o) => o.escolhida)) opcoesDoCampo.push({ nome: valor, escolhida: true });
        return { indice, valor, opcoes: opcoesDoCampo };
      });
      base.texto = modo === "texto";
      base.sugestoes = def.sugestoes ? def.sugestoes(ctx) : [];
      base.resumo = valores.filter(Boolean).join(", ");
    }
    base.feitas = feitas;
    base.pendentes = def.livre || def.caixa || (def.peloModificador && !feitas && pelosMods()) ? 0 : Math.max(0, Math.min(max, todas.length || max) - feitas);
    return base;
  }).filter(Boolean);
}

/** Primeiro bloco de escolhas da linha (ou null). */
export const escolhasDaLinha = (system, id, opcoes = {}) => blocosDeEscolha(system, id, opcoes)[0] ?? null;

/** Update ao mudar um menu ou campo de escolha da linha (posição `indice`). */
export function atualizacaoDeTexto(system, id, indice, valor) {
  const textos = textosFeitos(system.rep_talento?.[id] ?? {});
  while (textos.length <= indice) textos.push("");
  textos[indice] = String(valor ?? "").replace(/\|/g, "/").trim();
  return { [`system.rep_talento.${id}.xtal_textos`]: textos.join("|").replace(/\|+$/, "") };
}

/**
 * Update ao marcar/desmarcar uma escolha na linha; null se passaria do máximo.
 */
export function atualizacaoDeEscolha(system, id, nome, marcar, { classes = [], opcoes = {} } = {}) {
  const blocos = blocosDeEscolha(system, id, { classes, opcoes }).filter((x) => x.modo === "caixas");
  const info = blocos.find((x) => x.opcoes.some((o) => o.nome === nome));
  if (!info) return null;
  let feitas = escolhasFeitas(system.rep_talento[id]).filter((x) => blocos.some((bl) => bl.opcoes.some((o) => o.nome === x)));
  if (marcar && !feitas.includes(nome)) {
    if (info.feitas >= info.max || info.opcoes.some((o) => o.nome === nome && o.travada)) return null;
    feitas.push(nome);
  }
  if (!marcar) {
    feitas = feitas.filter((x) => x !== nome);
    // Desmarcar uma forma tira também as que dependem dela
    const exige = new Map(blocos.flatMap((bl) => bl.opcoes.filter((o) => o.exige).map((o) => [o.nome, slug(o.exige)])));
    for (let antes = -1; antes !== feitas.length;) { antes = feitas.length; feitas = feitas.filter((x) => !exige.has(x) || feitas.some((y) => slug(y) === exige.get(x))); }
  }
  return { [`system.rep_talento.${id}.xtal_escolhas`]: feitas.join("|") };
}

/** ctx (nivel, tormenta, nivelClasse) de uma linha de talento. */
export function contextoDaLinha(system, linha, classes, opcoes = {}) {
  const linhas = Object.values(system.rep_talento ?? {}).filter((t) => !t.xtal_opcao);
  const nomes = linhas.map((t) => identificarTalento(t.nome).chave);
  const validos = new Set(linhas.filter((t) => !String(t.xtal_semprereq ?? "").trim()).map((t) => identificarTalento(t.nome).chave));
  const ctx = { nivel: nivelDoPersonagem(system), tormenta: nomes.filter((n) => TORMENTA.has(n)).length, feitas: escolhasFeitas(linha),
    nome: String(linha.nome ?? ""), descricao: String(linha.descricao ?? ""), system, opcoes, tem: (chave) => validos.has(chave) };
  if (linha.xtal_opcao) return { ...ctx, nivelClasse: nivelNaClasse(system, String(linha.xtal_opcao).split(":")[0]) };
  const concedido = String(linha.xtal_concedido ?? "");
  if (concedido) return { ...ctx, nivelClasse: nivelNaClasse(system, concedido.split(":")[0]) };
  const chave = identificarTalento(linha.nome).chave;
  const dona = donaDoTalento(system, classes, chave);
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
export function modificadoresDosTalentos(system, { classes = [], talentos: gerais = [], opcoes = {}, pvMax = 0 } = {}) {
  const grupoDe = new Map(gerais.filter((t) => t.categoria !== "classe").map((t) => [slug(t.nome), FONTE_DO_GRUPO[t.grupo] ?? ""]));
  const fonteDe = (t) => {
    // Posturas e golpes são fontes próprias: somam com o Treinamento de Armas e entre si
    if (t.opcao.startsWith("guerreiro:posturas:")) return "Postura";
    if (t.opcao.startsWith("guerreiro:golpes-marciais:")) return "Golpe";
    if (t.concedido || t.opcao) return "Classe";
    if (ACUMULAM.has(t.chave)) return "";
    if (BONUS_DE_TALENTOS_DE_CLASSE[t.chave]) return "Talento de Classe";
    return grupoDe.get(t.chave) ?? "";
  };
  const talentos = ordenadas(system.rep_talento).map(([id, t]) => ({ id, chave: t.xtal_opcao ? "" : identificarTalento(t.nome).chave, escolhas: escolhasDaLinhaEmSlug(t), opcao: String(t.xtal_opcao ?? ""), nome: String(t.nome ?? "").trim(),
    concedido: String(t.xtal_concedido ?? ""), semPre: String(t.xtal_semprereq ?? "").trim(), linha: t }));
  const validos = new Set(talentos.filter((t) => !t.concedido && !t.semPre).map((t) => t.chave)), raivoso = emFuria(system);
  const ctx = { system, nivel: nivelDoPersonagem(system), tem: (chave) => validos.has(chave), tormenta: talentos.filter((t) => TORMENTA.has(t.chave)).length,
    nivelEm: (id) => nivelNaClasse(system, id),
    vinculoDivino: talentos.some((t) => t.concedido === "druida:sitio-sagrado" && t.escolhas.includes("divindade")) };
  const desejadas = new Map();
  for (const t of talentos) {
    // Habilidade de classe (pelo id da habilidade), talento de classe ou talento geral
    let efeitos = null;
    let ctxT = ctx;
    if (t.opcao) {
      efeitos = (BONUS_DE_OPCOES[t.opcao] ?? []).map((e) => (e.postura ? { ...e, situacional: !t.linha.xtal_ativa, nota: "marque Em uso na postura" } : e));
      ctxT = contextoDaLinha(system, t.linha, classes);
    } else if (t.concedido && BONUS_DE_HABILIDADES[t.concedido]) {
      efeitos = BONUS_DE_HABILIDADES[t.concedido];
      ctxT = { ...ctx, nivelClasse: nivelNaClasse(system, t.concedido.split(":")[0]) };
    } else if (!t.concedido && BONUS_DE_TALENTOS_DE_CLASSE[t.chave]) {
      efeitos = BONUS_DE_TALENTOS_DE_CLASSE[t.chave];
      const dona = donaDoTalento(system, classes, t.chave);
      ctxT = { ...ctx, nivelClasse: dona ? nivelNaClasse(system, dona.id) : ctx.nivel, classe: dona?.id ?? "" };
    } else if (!t.concedido) {
      efeitos = BONUS_DE_TALENTOS[t.chave];
    }
    // Escolhas feitas na linha (só as que valem no nível atual)
    const extras = [];
    for (const def of definicoesDeEscolhas(t.linha, system)) {
      if (def.modo) continue;
      const ctxE = contextoDaLinha(system, t.linha, classes, opcoes);
      const possiveis = lista(def, ctxE);
      const validas = escolhasFeitas(t.linha).filter((x) => possiveis.some((o) => o.nome === x)).slice(0, def.quantas(ctxE));
      for (const nome of validas) {
        (possiveis.find((o) => o.nome === nome).efeitos ?? []).forEach((e, k) => extras.push({ e, k, nome, ctxE }));
      }
    }
    // Sem o pré-requisito: as linhas continuam (com as escolhas do jogador), mas desligadas.
    // Fúria Guerreira não acumula com a Fúria do Bárbaro (usuário, 29/12/2026)
    const outraFuria = raivoso && t.chave === "furia-guerreira";
    const desligado = Boolean(t.semPre) || outraFuria;
    const sufixoPre = t.semPre ? " (desligado: sem pré-requisito)" : outraFuria ? " (desligado: não acumula com a Fúria do Bárbaro)" : "";
    for (const { e, k, nome, ctxE } of extras) {
      const valor = typeof e.valor === "function" ? e.valor(ctxE) : e.valor;
      if (!valor) continue;
      const origem = `${t.id}#e:${slug(nome)}:${k}`;
      desejadas.set(origem, { origem, nome: `${t.nome} — ${nome}${e.situacional ? ` (situacional: ${e.nota})` : ""}${sufixoPre}`,
        tipo: e.alvo, hab: "0", extra: valor, situacional: Boolean(e.situacional), escolha: null, desligado, fonte: e.fonte ?? fonteDe(t) });
    }
    if (!efeitos) continue;
    // Já somado à mão, com o mesmo nome, numa linha de Modificadores: não conta duas vezes
    if (efeitos.some((e) => e.teto || e.umaVez) && Object.values(system.rep_mods ?? {}).some((m) => !m.xmod_origem && slug(m.xmod_nome).includes(slug(t.nome)))) continue;
    const usadas = {};
    efeitos.forEach((e, n) => {
      if (e.nivel && ctxT.nivel < e.nivel) return;
      const valor = typeof e.valor === "function" ? e.valor(ctxT) : e.valor;
      const hab = typeof e.hab === "function" ? e.hab(system) : e.hab;
      if (!valor && !hab) return;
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
      const sufixo = (e.postura ? (fonteDe(t) === "Golpe" ? " (golpe)" : t.opcao.startsWith("barbaro:") ? " (grito)" : " (postura)") : e.emUso || e.ligadoSe ? ` (${e.nota})` : e.situacional ? ` (situacional: ${e.nota})` : (escolha && !tipo ? " (escolha o parâmetro)" : "")) + sufixoPre;
      const impedida = !desligado && e.sem ? impedidaPelaArmadura(system, e.sem) : "";
      desejadas.set(`${t.id}#${n}`, {
        origem: `${t.id}#${n}`, nome: `${e.rotulo ?? t.nome}${sufixo}${impedida ? ` (desligado: ${impedida})` : ""}`, tipo, hab: hab || "0", extra: valor, teto: e.teto ? e.teto(ctxT) : 0,
        situacional: Boolean(e.situacional), escolha, desligado: desligado || Boolean(impedida), ligado: e.ligadoSe ? e.ligadoSe(system) : e.emUso ? Boolean(t.linha.xtal_ativa) : null, fonte: e.fonte ?? fonteDe(t), classe: e.porClasse ? ctxT.classe ?? "" : ""
      });
    });
  }
  for (const [k, d] of resistenciasDaClasse(system, classes, talentos)) desejadas.set(k, d);
  for (const [k, d] of armaduraSemTreino(system, classes)) desejadas.set(k, d);
  // Cinto do monge em quem não é monge: Sexto Sentido de 5º nível
  if (temCinto(system) && !nivelDeMonge(system)) {
    const impedida = impedidaPelaArmadura(system, "media");
    desejadas.set("cinto-do-monge:sexto-sentido", { origem: "cinto-do-monge:sexto-sentido", nome: `Cinto do monge: Sexto Sentido${impedida ? ` (desligado: ${impedida})` : ""}`, tipo: "CA", hab: "@{sab_mod}", extra: 0, teto: 5,
      situacional: false, escolha: null, desligado: Boolean(impedida), fonte: "Classe" });
  }
  for (const e of bonusDosTracos(system)) {
    desejadas.set(e.origem, { origem: e.origem, nome: e.nome, tipo: e.tipo, hab: "0", extra: e.valor, situacional: e.situacional, escolha: null, fonte: "Raça" });
  }
  // Cada talento da Tormenta tira 2 de Carisma (Lefou: 1) e a perda acumula: uma linha só, sem fonte (soma sempre).
  const perdem = talentos.filter((t) => !t.concedido && TORMENTA.has(t.chave) && !semPenalidadeDeCarisma(system, t.linha.xtal_vaga)).length;
  if (perdem) {
    const cada = carismaPorTalentoDaTormenta(system);
    desejadas.set("tormenta:carisma", { origem: "tormenta:carisma", nome: `Talentos da Tormenta (${perdem}): −${cada} de Carisma cada`, tipo: "CAR", hab: "0",
      extra: -cada * perdem, situacional: false, escolha: null, fonte: "" });
  }
  return desejadas;
}

/**
 * "Um personagem vestindo uma armadura ou escudo que não saiba usar aplica a penalidade não apenas em perícias, mas também em
 * jogadas de ataque e testes de perícias baseadas em Força e Destreza": uma linha por parâmetro, sem fonte.
 */
function armaduraSemTreino(system, classes) {
  const saida = new Map();
  const primeira = ordenadas(system.rep_class)[0]?.[1];
  const s = slug(primeira?.xclass_nome);
  const classe = s ? classes.find((c) => c.id === s || slug(c.nome) === s) ?? classes.find((c) => c.id.startsWith(`${s}-`) || s.startsWith(`${c.id}-`)) : null;
  const { penalidades } = defesaDaFicha(system);
  const armadura = sabeUsarArmadura(system, classe) === false ? penalidades.armadura : 0;
  const escudo = sabeUsarEscudo(system, classe) === false ? penalidades.escudo : 0;
  if (!armadura && !escudo) return saida;
  const nome = `${armadura ? (escudo ? "Armadura e escudo" : "Armadura") : "Escudo"} que não sabe usar`;
  const pericias = PERICIAS.filter((p) => {
    const campo = slug(p).replace(/-/g, "_");
    const hab = system[`${campo}_hab`] ?? (["cavalgar", "iniciativa"].includes(campo) ? "@{des_mod}" : "");
    return !PERICIAS_COM_PENALIDADE.includes(campo) && ["@{for_mod}", "@{des_mod}"].includes(hab);
  });
  for (const tipo of ["Ataques", "Toques", ...pericias]) {
    const origem = `armadura:sem-treino#${slug(tipo)}`;
    saida.set(origem, { origem, nome, tipo, hab: "0", extra: armadura + escudo, situacional: false, escolha: null, fonte: "" });
  }
  return saida;
}

/** Classe dona de um talento de classe; talento que duas classes têm (Expansão de Grimório): a que o personagem tem. */
function donaDoTalento(system, classes, chave) {
  const donas = classes.filter((c) => (c.talentos ?? []).some((x) => slug(x.nome) === chave));
  return donas.find((c) => nivelNaClasse(system, c.id) > 0) ?? donas[0];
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
  // As linhas dos talentos bônus da classe ("bonus:...") são esta mesma resistência, não outra
  const proprias = talentos.filter((t) => !t.concedido && t.chave === "resistencia-aprimorada");
  if (proprias.some((t) => !t.escolhas.length)) return saida;
  const manual = Object.values(system.rep_mods ?? {}).some((x) => !x.xmod_origem && /resist[êe]ncia aprimorada/i.test(String(x.xmod_nome ?? "")));
  if (manual) return saida;
  const tidas = new Set(proprias.flatMap((t) => t.escolhas.map((e) => escolhaPorTexto(RESISTENCIAS, e))).filter(Boolean));
  m[1].split(/,|\be\b/).map((x) => escolhaPorTexto(RESISTENCIAS, slug(x))).filter(Boolean).forEach((res) => {
    if (tidas.has(res)) return;
    tidas.add(res);
    const origem = `classe:${classe.id}:resistencia#${res}`;
    saida.set(origem, { origem, nome: `Resistência Aprimorada (${res}) — talento bônus de ${classe.nome}`, tipo: res,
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
export function sincronizacaoDeModificadores(system, { novoId, apagar }, condicoes = null, { classes = [], talentos = [], opcoes = {}, pvMax = 0 } = {}) {
  const desejadas = modificadoresDosTalentos(system, { classes, talentos, opcoes, pvMax });
  if (condicoes) for (const [k, d] of modificadoresDasCondicoes(condicoes, system)) desejadas.set(k, d);
  for (const [k, d] of modificadoresDosItens(system)) desejadas.set(k, d);
  for (const [k, d] of modificadoresDasMagias(system)) desejadas.set(k, d);
  for (const [k, d] of modificadoresDaFera(system)) desejadas.set(k, d);
  const arcanas = [...modificadoresDasMagias(system).values()].filter((d) => d.tipo === "CA" && /^Armadura (Arcana|de Trevas)/i.test(d.nome));
  for (const [k, d] of modificadoresDoNecromante(system, Math.max(0, ...arcanas.map((d) => d.extra)))) desejadas.set(k, d);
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
    // Pré-requisito (ou armadura que impede): some → desliga; volta → religa (as situacionais voltam desligadas).
    const estavaDesligado = String(m.xmod_nome ?? "").includes("(desligado: ");
    if (d.desligado && m.xmod_equip) update[`${caminho}.xmod_equip`] = false;
    else if (!d.desligado && estavaDesligado) update[`${caminho}.xmod_equip`] = d.ligado ?? !d.situacional;
    else if (!d.desligado && typeof d.ligado === "boolean" && Boolean(m.xmod_equip) !== d.ligado) update[`${caminho}.xmod_equip`] = d.ligado;
    if (m.xmod_nome !== d.nome) update[`${caminho}.xmod_nome`] = d.nome;
    if ((Number(m.xmod_extra) || 0) !== d.extra) update[`${caminho}.xmod_extra`] = d.extra;
    if ((m.xmod_habilidade ?? "0") !== d.hab) update[`${caminho}.xmod_habilidade`] = d.hab;
    if ((m.xmod_fonte ?? "") !== (d.fonte ?? "")) update[`${caminho}.xmod_fonte`] = d.fonte ?? "";
    if ((Number(m.xmod_teto) || 0) !== (d.teto ?? 0)) update[`${caminho}.xmod_teto`] = d.teto ?? 0;
    if ((m.xmod_classe ?? "") !== (d.classe ?? "")) update[`${caminho}.xmod_classe`] = d.classe ?? "";
    // Parâmetro: fixo do talento, ou a escolha (a do nome do talento ganha; senão fica a do jogador).
    if (d.tipo && m.xmod_tipo !== d.tipo) update[`${caminho}.xmod_tipo`] = d.tipo;
  }
  let ordem = Math.max(0, ...Object.values(system.rep_mods ?? {}).map((m) => Number(m.ordem) || 0));
  for (const [origem, d] of desejadas) {
    if (existentes.has(origem)) continue;
    update[`system.rep_mods.${novoId()}`] = {
      xmod_origem: origem, xmod_nome: d.nome, xmod_tipo: d.tipo ?? "Nenhum", xmod_habilidade: d.hab,
      xmod_extra: d.extra, xmod_fonte: d.fonte ?? "", xmod_classe: d.classe ?? "", xmod_teto: d.teto ?? 0, xmod_equip: (d.ligado ?? !d.situacional) && !d.desligado, ordem: ++ordem
    };
  }
  return update;
}

/** Armas com a propriedade Acuidade (data/armas.json): reconhecidas pelo nome nas linhas sem a marca do compêndio. */
export const ARMAS_DE_ACUIDADE = ["Adaga", "Ataque Desarmado", "Espada Curta", "Cimitarra", "Florete", "Garra Feroz", "Túnica Calamarina", "Wakizashi",
  "Adaga com mola", "Agulha de Ahlen", "Chicote", "Katana", "Kusari-gama", "Corrente com cravos", "Espada de duas lâminas"];
const contem = (nome, parte) => new RegExp(`(^|-)${slug(parte)}(-|$)`).test(slug(nome));
/** "@{for_mod}" → "for"; "" = nenhuma. */
const refDe = (campo) => /^@\{(\w+)_mod\}$/.exec(String(campo ?? ""))?.[1] ?? "";
const NOME_DO_MOD = { "@{for_mod}": "FOR", "@{des_mod}": "DES", "@{con_mod}": "CON", "@{int_mod}": "INT", "@{sab_mod}": "SAB", "@{car_mod}": "CAR" };

/**
 * Acuidade: a arma ataca com Força; com a propriedade, o jogador pode trocar por Destreza (só o ataque). Com Ataque
 * Sagaz, o dano dela pode usar outra habilidade.
 */
export function acuidadeDaArma(system, arma = {}) {
  const cac = (arma.xarma_tipo ?? "@{ataque_cac}") === "@{ataque_cac}";
  // Arma mágica: vale a arma base ("Sabre Vampírico" é um florete)
  const nome = ataqueMagico(system, arma)?.base || arma.xarma_nome;
  const peloNome = cac && ARMAS_DE_ACUIDADE.some((n) => contem(nome, n));
  const acuidade = cac && (peloNome || arma.xarma_acuidade === true);
  const sagaz = acuidade && Object.values(system.rep_talento ?? {})
    .some((t) => identificarTalento(t.nome).chave === "ataque-sagaz" && !String(t.xtal_semprereq ?? "").trim());
  return { cac, peloNome, acuidade, sagaz, padrao: NOME_DO_MOD[system.ataque_cac_mod ?? "@{for_mod}"] ?? "—",
    comDestreza: acuidade && arma.xarma_hab_ataque === "@{des_mod}" };
}

/** Maior bônus ligado de uma fonte em Modificadores, nos parâmetros dados (as linhas de um talento contam juntas). */
export function maiorAtivo(system, fonte, tipos, menos = null) {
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
 * - Especialização em Arma: +1 ataque/+2 dano (Aprimorada: +2/+4); Acerto Crítico Aprimorado: margem +2;
 *   com Afiado não soma, vale o maior (site; confirmado pelo usuário em 29/12/2026).
 * - Mestre em Arma: +1 ataque/+1 dano e margem +1 (cumulativo com a Especialização).
 * - Especialização em Arma Racial: +1/+2 (talento racial: soma com a Especialização em Arma, que é de combate).
 * - Treinamento de Armas: habilidade de classe.
 * Da mesma fonte só vale o maior: cada bônus acima entra só no que passa do que Modificadores já soma nessa fonte.
 * - Arma de Valkaria (já somada em Modificadores) não acumula com a Especialização: sai nas armas especializadas.
 * - Arma mágica (pecas-magicas.mjs): bônus da fonte Item (entre itens vale o maior). No crítico multiplica com o golpe, como no Roll20. Os dados
 *   de material e encantamento, em `extras`.
 * @param {(hab: string) => number} [mod]  modificador de habilidade da ficha ("car")
 * - Guerreiro (guerreiro.mjs): grupos de armas, talentos, escolas e os golpes preparados (golpesFora = a arma não serve para eles).
 * @param {{pvMax?: number, semGolpe?: boolean}} [mais]  semGolpe: jogada que não gasta os golpes preparados (Aparar, Ripostar)
 * @returns {{mult, dados, dado, golpes, golpesFora, grupo, peloGrupo, ataque, dano, margem, partes: {nome, ataque, dano}[], extras: [string, string][], magica, fontes: string[], disponiveis: {xarma_especializada, xarma_mestre, xarma_racial}}}
 */
export function bonusDeArma(system, arma = {}, mod = undefined, { pvMax = 0, semGolpe = false, ninja: comoNinja = {} } = {}) {
  const linhas = Object.values(system.rep_talento ?? {});
  // Talento sem o pré-requisito (xtal_semprereq) não dá bônus.
  const tem = new Set(linhas.filter((t) => !String(t.xtal_semprereq ?? "").trim()).map((t) => identificarTalento(t.nome).chave));
  const disponiveis = { xarma_especializada: false, xarma_mestre: false, xarma_racial: false, xarma_treinamento: false, xarma_secundaria: usaSecundaria(system), xarma_atuacao: tem.has("musa-inspiradora") };
  for (const [chave, campo] of Object.entries(TALENTOS_DE_ARMA)) if (tem.has(chave)) disponiveis[campo] = true;
  // Treinamento de Armas (Guerreiro): +1 no 5º nível, +1 a cada 4 níveis, em ataque e dano
  const treino = linhas.some((t) => t.xtal_concedido === "guerreiro:treinamento-arma")
    ? marcos(nivelNaClasse(system, "guerreiro"), [5, 9, 13, 17]) : 0;
  if (treino) disponiveis.xarma_treinamento = true;
  let ataque = 0, dano = 0, margem = 0;
  const fontes = [], partes = [];
  const distancia = arma.xarma_tipo === "@{ataque_dis}";
  const ativo = (fonte, menos) => ({
    ataque: maiorAtivo(system, fonte, ["Testes", "Ataques", distancia ? "Ataque Dis" : "Ataque CaC"], menos),
    dano: maiorAtivo(system, fonte, ["Danos", distancia ? "Dano Dis" : "Dano CaC"], menos)
  });
  const somar = (fonte, a, d, nome) => {
    const ja = ativo(fonte);
    const [maisAtaque, maisDano] = [Math.max(0, a - ja.ataque), Math.max(0, d - ja.dano)];
    ataque += maisAtaque; dano += maisDano;
    partes.push({ nome, ataque: maisAtaque, dano: maisDano });
    fontes.push(maisAtaque < a || maisDano < d ? `${nome} (vale o maior da mesma fonte)` : nome);
  };
  // Talentos de combate: Especialização e Mestre em Arma (cumulativo com ela)
  const nomes = [];
  let espAtaque = 0, espDano = 0;
  const ladino = efeitosDoLadino(system, { semGolpe });
  const magica = ataqueMagico(system, ladino.furtivo ? { ...arma, furtivo: true } : arma, mod);
  // Arma Sagrada: daqui em diante a arma tem o dano e o crítico da tabela do Cruzado
  const cruzado = efeitosDoCruzado(system, arma, { semGolpe, base: magica?.base });
  if (cruzado.sagrada) arma = { ...arma, xarma_dano: cruzado.sagrada.dado, xarma_critico: cruzado.sagrada.critico, xarma_multiplicador: cruzado.sagrada.multiplicador };
  const base = magica?.base || baseAncestral(arma), grupo = grupoDaArma(base, arma.xarma_nome), escolhidos = gruposEscolhidos(system, treino ? treino + 1 : 0);
  const peloGrupo = { xarma_treinamento: escolhidos.treino.includes(grupo), xarma_especializada: disponiveis.xarma_especializada && escolhidos.irmao.includes(grupo) };
  const especializada = (arma.xarma_especializada || peloGrupo.xarma_especializada) && disponiveis.xarma_especializada;
  if (especializada && tem.has("especializacao-em-arma-aprimorada")) { espAtaque = 2; espDano = 4; nomes.push("Especialização em Arma Aprimorada"); }
  else if (especializada && tem.has("especializacao-em-arma")) { espAtaque = 1; espDano = 2; nomes.push("Especialização em Arma"); }
  const temEspecializacao = espDano > 0;
  if (arma.xarma_mestre && tem.has("mestre-em-arma")) { espAtaque += 1; espDano += 1; margem += 1; nomes.push("Mestre em Arma"); }
  if (nomes.length) somar("Talento de Combate", espAtaque, espDano, nomes.join(", "));
  if (arma.xarma_racial && tem.has("especializacao-em-arma-racial")) somar("Talento Racial", 1, 2, "Especialização em Arma Racial");
  if (especializada && tem.has("acerto-critico-aprimorado")) {
    margem += Math.max(0, 2 - (magica?.afiado ?? 0));
    fontes.push(magica?.afiado ? "Acerto Crítico Aprimorado e Afiado (não somam: vale o maior)" : "Acerto Crítico Aprimorado");
  }
  if (magica) {
    const ja = ativo("Item");
    // Bônus negativo (golpe e tiro juntos) entra inteiro
    const mais = (n, tem) => (n < 0 ? n : Math.max(0, n - tem));
    const parte = { nome: magica.nome, ataque: mais(magica.ataque, ja.ataque), dano: mais(magica.dano, ja.dano) };
    ataque += parte.ataque; dano += parte.dano; margem += magica.margem;
    partes.push(parte);
    fontes.push(parte.ataque < magica.ataque || parte.dano < magica.dano ? `${magica.nome} (entre itens vale o maior)` : magica.nome);
    for (const [nome, valor] of magica.mods) { dano += valor; partes.push({ nome, ataque: 0, dano: valor }); fontes.push(nome); }
  }
  const nomeDaArma = base ? `${arma.xarma_nome} ${base}` : arma.xarma_nome;
  const daRaca = armasDaRaca(system).find((n) => contem(nomeDaArma, n === "Arco Composto" ? "composto" : n));
  if (daRaca) somar("Raça", 1, 0, `Arma da raça (${daRaca})`);
  if ((arma.xarma_treinamento || peloGrupo.xarma_treinamento) && treino) somar("Classe", treino, treino, `Treinamento de Armas +${treino}`);
  if (temEspecializacao && tem.has("arma-de-valkaria")) {
    const com = ativo("Poder Concedido");
    const sem = ativo("Poder Concedido", /^Arma de Valkaria/);
    if (com.ataque !== sem.ataque || com.dano !== sem.dano) {
      ataque -= com.ataque - sem.ataque; dano -= com.dano - sem.dano;
      partes.push({ nome: "Arma de Valkaria não acumula", ataque: sem.ataque - com.ataque, dano: sem.dano - com.dano });
      fontes.push("sem Arma de Valkaria (não acumula)");
    }
  }
  const maquina = maquinaDeGuerra(system);
  if (maquina?.bonus) somar("Talento de Classe", maquina.bonus, maquina.bonus, `Máquina de Guerra +${maquina.bonus}`);
  const preparados = semGolpe ? [] : golpesPreparados(system), golpes = preparados.filter((g) => serveParaOGolpe(g.efeito, arma, base));
  const emInvestida = semGolpe || distancia ? null : investidaDoTouro(system), investida = emInvestida?.marcada ? emInvestida : null;
  for (const g of golpes) { const n = g.efeito.bonus?.(g.energia); if (n) somar("Golpe", n, n, g.nome); else fontes.push(`golpe ${g.nome}`); }
  if (investida) { golpes.push(investida); fontes.push(investida.nome); }
  const classe = efeitosNaArma(system, arma, { distancia, especializada: temEspecializacao, mod, ferido: ferido(system, pvMax), golpes });
  const barbaro = efeitosDoBarbaro(system, arma, { distancia, grito: semGolpe ? null : gritoPreparado(system) });
  if (barbaro.transe?.errou) { ataque -= 2; dano -= 2; partes.push({ nome: "Transe de Batalha: outra criatura", ataque: -2, dano: -2 }); fontes.push("Transe de Batalha −2"); }
  else if (barbaro.transe) somar("Talento de Classe", barbaro.transe.bonus, barbaro.transe.bonus, `Transe de Batalha +${barbaro.transe.bonus}`);
  const samurai = efeitosDoSamurai(system, arma, { distancia, grupo, dado: barbaro.dado || classe.dado || arma.xarma_dano, semGolpe, mod });
  if (samurai.ancestral) somar("Item", samurai.ancestral, samurai.ancestral, `Arma Ancestral +${samurai.ancestral}`);
  const monge = efeitosDoMonge(system, arma, { base, dado: samurai.dado || classe.dado || barbaro.dado || arma.xarma_dano, semGolpe });
  // Arma dupla na tabela ("1d6/1d4"): o ataque é com a primeira ponta
  const ponta = /^(\d*d\d+)\/\d*d\d+$/i.exec(String(arma.xarma_dano ?? "").trim())?.[1] ?? "";
  const dadoAteAqui = String(monge.dado || samurai.dado || classe.dado || barbaro.dado || arma.xarma_dano || "").split("/")[0];
  const ninja = efeitosDoNinja(system, arma, { base, dado: dadoAteAqui, distancia, semGolpe, magico: magica, mod, ...comoNinja });
  // Instrumentos Mortais: "pode" usar Inteligência no ataque; entra quando é maior que a habilidade da arma
  const daArma = samurai.foco ? "sab" : distancia ? refDe(system.ataque_dis_mod ?? "@{des_mod}") : acuidadeDaArma(system, arma).comDestreza ? "des" : refDe(system.ataque_cac_mod ?? "@{for_mod}");
  const necromante = efeitosDoNecromante(system, arma, { natural: ehNatural(arma), mod });
  const artifice = efeitosDoArtifice(system, arma, { mod });
  const trocaHab = necromante.int ?? artifice.int ?? (mod && ninja.int && ninja.int.valor > (daArma ? mod(daArma) : 0) ? ninja.int : null);
  if (necromante.int) fontes.push("Foice Negra: INT no ataque e no dano"); else if (trocaHab && !artifice.int) fontes.push(`Instrumentos Mortais: ${trocaHab.nome} no ataque`);
  const ranger = efeitosDoRanger(system, { semGolpe, magica });
  ataque += ranger.ataque; partes.push(...ranger.partes);
  const cavaleiro = efeitosDoCavaleiro(system, { distancia, semGolpe });
  ataque += cavaleiro.ataque; partes.push(...cavaleiro.partes);
  const paladino = efeitosDoPaladino(system, { distancia, semGolpe, mod });
  // Golpe Divino não disputa fonte: soma com Poder Sagrado e Soar de Sinos (usuário, 30/12/2026)
  if (paladino.golpe) { ataque += paladino.golpe.ataque; dano += paladino.golpe.dano; partes.push({ nome: "Golpe Divino", ...paladino.golpe }); fontes.push("Golpe Divino"); }
  if (cruzado.adv) somar("Talento de Classe", 0, cruzado.adv, "Força na Adversidade");
  for (const p of artifice.partes) { ataque += p.ataque; dano += p.dano; partes.push(p); }
  if (paladino.sinos) somar("Talento de Classe", paladino.sinos, paladino.sinos, "Soar de Sinos");
  const bardo = efeitosDoBardo(system, arma, { distancia, semGolpe, arco: distancia && /(^|-)arcos?(-|$)/.test(slug(`${arma.xarma_nome ?? ""} ${base ?? ""}`)) });
  for (const [fonte, a, d, nome] of bardo.somas) {
    // Corda Sublime é bônus de item: entre ela e o arco mágico vale o maior
    if (fonte === "Item") somar(fonte, Math.max(0, a - Math.max(0, magica?.ataque ?? 0)), Math.max(0, d - Math.max(0, magica?.dano ?? 0)), nome);
    else somar(fonte, a, d, nome);
  }
  for (const [fonte, a, d, nome] of monge.somas) somar(fonte, a, d, nome);
  for (const [fonte, a, d, nome] of ninja.somas) somar(fonte, a, d, nome);
  for (const [fonte, a, d, nome] of ladino.somas) somar(fonte, a, d, nome);
  if (tem.has("golpes-da-tempestade") && (ehDesarmado(arma, base) || ehNatural(arma))) {
    const outros = [...tem].filter((t) => TORMENTA.has(t)).length - 1;
    somar("Talento da Tormenta", 0, 1 + Math.floor(outros / 2), "Golpes da Tempestade");
  }
  const druida = efeitosDoDruida(system, arma, { natural: ehNatural(arma), desarmado: ehDesarmado(arma, base), cac: !distancia, dado: ninja.dado || dadoAteAqui });
  const metamorfo = efeitosDoMetamorfo(system, arma, { natural: ehNatural(arma), cac: !distancia });
  for (const [fonte, a, d, nome] of [...druida.somas, ...metamorfo.somas]) somar(fonte, a, d, nome);
  for (const p of metamorfo.partes) { ataque += p.ataque; dano += p.dano; partes.push(p); }
  for (const [fonte, a, d, nome] of [...necromante.somas, ...somasDoGemeo(system, arma, mod)]) somar(fonte, a, d, nome);
  // "Aumentos de categoria não são cumulativos, independente da fonte" (site, Combate): fica o da Arma Secundária, se houver
  const montada = cavaleiro.sobeDado && !barbaro.dado ? umaCategoriaAcima(ninja.dado || dadoAteAqui) : "";
  const magias = efeitosDasMagiasNaArma(system, { ...arma, xarma_dano: druida.dado || ninja.dado || dadoAteAqui });
  for (const [fonte, a, d, nome] of magias.somas) somar(fonte, a, d, nome);
  if (magias.encantamento) { ataque += magias.encantamento; dano += magias.encantamento; partes.push({ nome: "Arma Gloriosa", ataque: magias.encantamento, dano: magias.encantamento }); }
  fontes.push(...magias.fontes);
  margem += classe.margem + barbaro.margem + samurai.margem + monge.margem + magias.margem + ladino.margem + ranger.margem + cavaleiro.margem + bardo.margem + paladino.margem + cruzado.margem + metamorfo.margem + artifice.margem;
  for (const [nome, valor] of [...classe.danos, ...samurai.danos, ...ladino.danos, ...ninja.danos]) { dano += valor; partes.push({ nome, ataque: 0, dano: valor }); }
  fontes.push(...classe.fontes, ...barbaro.fontes, ...samurai.fontes, ...monge.fontes, ...ladino.fontes, ...ninja.fontes, ...ranger.fontes, ...cavaleiro.fontes, ...bardo.fontes, ...paladino.fontes, ...cruzado.fontes, ...metamorfo.fontes, ...artifice.fontes);
  return { ataque, dano, margem, mult: classe.mult + barbaro.mult + samurai.mult + monge.mult + ladino.mult + ranger.mult + cavaleiro.mult + bardo.mult + paladino.mult + cruzado.mult + metamorfo.mult + artifice.mult, intNoDano: Boolean(artifice.int) && !necromante.int, sagrada: cruzado.sagrada, canaliza: cruzado.canaliza, adversidade: cruzado.adv, golpeDivino: paladino.golpe, voz: bardo.voz, atuacao: bardo.atuacao, dados: classe.dados, trocaHab, ninja: ninja.usa, ranger: ranger.usa, dado: cruzado.sagrada?.dado || magias.dado || montada || druida.dado || ninja.dado || monge.dado || samurai.dado || classe.dado || barbaro.dado || ponta, foco: samurai.foco, tecnicas: samurai.preparadas, ensinamentos: monge.preparados, texto: samurai.texto + monge.texto + ladino.texto + ninja.texto + ranger.texto + cavaleiro.texto + druida.texto + metamorfo.texto + necromante.texto, furtivo: ladino.furtivo, rerola: barbaro.rerola, grito: semGolpe ? null : gritoPreparado(system), golpes, golpesFora: preparados.filter((g) => !golpes.includes(g)), grupo, peloGrupo, partes, extras: [...(magica?.extras ?? []), ...classe.extras, ...magias.extras, ...ladino.extras, ...ninja.extras, ...ranger.extras, ...cavaleiro.extras], magica, fontes, disponiveis };
}

/** Alguma arma da ficha serve para este golpe? (sem armas na aba Ataques, sim) */
export function temArmaParaOGolpe(system, opcao) {
  const armas = Object.values(system.rep_arma ?? {});
  return !armas.length || armas.some((a) => serveParaOGolpe(regraDoGolpe(opcao), a, ataqueMagico(system, a)?.base));
}

/** Texto curto para a linha da arma: "+1 ataque, +2 dano, margem +2". */
export function resumoDeArma({ ataque, dano, margem, extras = [] }) {
  const sinal = (n) => (n >= 0 ? `+${n}` : String(n));
  const partes = [];
  if (ataque) partes.push(`${sinal(ataque)} ataque`);
  if (dano) partes.push(`${sinal(dano)} dano`);
  if (margem) partes.push(`margem de ameaça +${margem}`);
  for (const [nome, valor] of extras) partes.push(`${valor} de ${nome}`);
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
