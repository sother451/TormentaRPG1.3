/**
 * O que cada magia ativa dá a quem a lançou, com os números do texto do site. Liga e desliga junto com a magia.
 * - Da mesma fonte ("Magia") só vale o maior. Armadura Arcana diz que soma com outras magias e não com armaduras.
 * - `quando`: só vale numa situação; entra desligado em Modificadores, para o jogador ligar.
 * - Regras da mesa (usuário, 29/12/2026): você é seu próprio aliado (Bênção, Oração); magia de vários alvos só vale para você se
 *   você se escolher como alvo ("Em mim"); Lâmina Afiada soma com Acerto Crítico Aprimorado; Roupa Encantada disputa com Escudo da Fé.
 * A lista das ativas fica no campo magias_ativas (JSON); ver magias-ativas.mjs. Puro (testável em Node).
 */
import { efeitoDaEssencia } from "./essencias.mjs";
import { efeitoDaMusica } from "./bardo.mjs";
import { efeitoDaMonstruosa, efeitoDoGemeo } from "./geomante.mjs";
import { dividirEfeito } from "./numeromante.mjs";
import { armaduraEmUso, defesaDaFicha } from "./armadura.mjs";
import { umaCategoriaAcima } from "./barbaro.mjs";
import { ehNatural } from "./monge.mjs";
import { inteiro } from "./motor.mjs";
import { slug } from "./texto.mjs";

/** Magias ativas da ficha. */
export function magiasAtivasDe(system) {
  try { const l = JSON.parse(system?.magias_ativas || "[]"); return Array.isArray(l) ? l : []; } catch { return []; }
}

const m = (alvo, valor, mais = {}) => ({ alvo, valor, ...mais });
const ataque = (v, mais) => [m("Ataques", v, mais), m("Toques", v, mais)];
const dano = (v, mais) => [m("Dano CaC", v, mais), m("Dano Dis", v, mais)];
const corpo = (v) => [m("Ataque CaC", v), m("Toque CaC", v), m("Dano CaC", v)];
const varios = (alvos, v, mais) => alvos.map((a) => m(a, v, mais));
const se = (quando) => ({ quando });
const FISICAS = ["FOR", "DES", "CON"], MENTAIS = ["INT", "SAB", "CAR"];
const rd = (valor) => ({ grupo: "rd", valor, tipo: "mágica" });
const re = (valor, tipo) => ({ grupo: "re", valor, tipo });
const imune = (...tipos) => tipos.map((tipo) => ({ grupo: "imune", tipo }));

/** Versão lançada: 0 = a base, 1 = Maior, 2 = Suprema/Supremo. */
const grau = (a) => (/suprem[ao]$/i.test(a.nome) ? 2 : /maior$/i.test(a.nome) ? 1 : 0);
/** "Não se acumula com bônus de armaduras": só entra o que passa da CA da armadura. */
const semArmadura = (valor) => (a, system) => ({ mods: [m("CA", Math.max(0, valor(a) - (armaduraEmUso(system) ? defesaDaFicha(system).ca : 0)), { fonte: "" })] });
const gloriosas = (a, ativas) => ativas.filter((x) => x.id !== a.id && /glorios[ao]$/.test(slug(x.base))).length;

const ATRIBUTO = { rotulo: "Atributo", opcoes: [["FOR", "Força"], ["DES", "Destreza"], ["CON", "Constituição"], ["INT", "Inteligência"], ["SAB", "Sabedoria"], ["CAR", "Carisma"]] };
const DRAGAO = { rotulo: "Dragão", opcoes: [["eletricidade", "Azul (eletricidade)"], ["frio", "Branco (frio)"], ["ácido", "Marinho ou verde (ácido)"], ["energia negativa", "Negro (energia negativa)"], ["fogo", "Vermelho (fogo)"]] };
const ELEMENTO = { rotulo: "Elemento", opcoes: [["frio", "Congelante (frio)"], ["eletricidade", "Elétrica (eletricidade)"], ["fogo", "Flamejante (fogo)"]] };
const TAMANHO = (n) => `Tamanho ${n > 0 ? "+" : "−"}${Math.abs(n)} categoria${Math.abs(n) > 1 ? "s" : ""}: mude na aba Personagem.`;
const HABILIDADES_DO_ELMO = { rotulo: "Habilidade", opcoes: ["Evasão", "Mente escorregadia", "Visão arcana maior", "Visão da verdade", "Luz do dia", "+4 em Percepção"].map((x) => [x, x]) };
const AURA = { mods: [m("CA", 4), m("Resistencias", 4)] };

/**
 * Chave: slug da magia base. Cada regra devolve { mods, defesa, cura, pv, arma, desloca, nota, aviso }, ou é o próprio objeto.
 * desloca: { voo, nado, escalada } em metros. nota: efeito que a ficha só lembra (camuflagem).
 * pv: PV temporários (fórmula rolada ao lançar). arma: efeito na arma escolhida. a.passos: vezes aprimorada sem nome próprio.
 */
const REGRAS = {
  "resistencia": { mods: [m("Resistencias", 1)] },
  "virtude": { pv: "1" },
  "auxilio-divino": (a) => ({ mods: [...ataque(1 + a.passos), ...dano(1 + a.passos)] }),
  "bencao": { mods: [...ataque(1), m("Resistencias", 1, se("contra medo"))] },
  "armadura-arcana": semArmadura((a) => 4 + grau(a)),
  "escudo-arcano": (a) => ({ mods: [m("CA", 4 + grau(a))], defesa: imune("Mísseis Mágicos (até os PM do escudo)") }),
  "escudo-da-fe": (a) => ({ mods: [m("CA", 2 + a.passos)] }),
  "aumentar-pessoa": (a) => ({ mods: [m("FOR", 2 + 2 * a.passos)], aviso: TAMANHO(1 + a.passos) }),
  "reduzir-pessoa": (a) => ({ mods: [m("DES", 2 + 2 * a.passos)], aviso: TAMANHO(-1 - a.passos) }),
  "passos-longos": { mods: [m("Deslocamento", 3)] },
  "recuo-acelerado": { mods: [m("Deslocamento", 9)] },
  "retirada-estrategica": { mods: [m("Deslocamento", 9, se("na direção oposta de criaturas hostis"))] },
  "disfarce-ilusorio": { mods: [m("Enganaçao", 10, se("disfarces"))] },
  "similaridade": { mods: [m("Enganaçao", 10, se("disfarces"))] },
  "salto": { mods: [m("Atletismo", 30, se("saltar"))] },
  "protecao-contra-o-mal-bem-caos-ordem": (a) => (/^prote/i.test(a.nome) ? { mods: [m("CA", 2, se("contra a tendência escolhida")), m("Resistencias", 2, se("contra a tendência escolhida"))] } : {}),
  "presa-magica": (a) => ({ natural: { ataque: 1 + grau(a), dano: 1 + grau(a) } }),
  "arma-magica": (a) => ({ arma: { ataque: 1 + grau(a), dano: 1 + grau(a) } }),
  "cajado-abencoado": { arma: { ataque: 1, dano: 1, categorias: 2 } },
  "arma-espinhenta": (a) => ({ arma: { extra: `${1 + grau(a)}d6`, tipo: "perfuração", margem: grau(a) } }),
  "arma-elemental": (a) => ({ escolha: ELEMENTO, arma: a.escolha ? { extra: "1d6", tipo: a.escolha } : {} }),
  "arma-gloriosa": (a, _s, ativas) => ({ arma: { ataque: 1 + gloriosas(a, ativas), dano: 1 + gloriosas(a, ativas), margem: 1, encantamento: true } }),
  "armadura-gloriosa": (a, _s, ativas) => ({ mods: [m("CA", 1 + gloriosas(a, ativas), { fonte: "" })] }),
  // Entre magias de CA vale a maior
  "roupa-encantada": { mods: [m("CA", 2)] },
  // Dobra a margem da própria arma (19-20 vira 17-20); os talentos somam depois
  "lamina-afiada": (a) => ({ arma: { dobra: true }, aviso: /suprema$/i.test(a.nome) ? "Vorpal: 20 natural no ataque decepa a cabeça." : "" }),
  "ajuda": { mods: [...ataque(1), m("Resistencias", 1, se("contra medo"))], pv: "1d8 + 1" },
  "alterar-se": { mods: [m("Enganaçao", 10, se("disfarces"))] },
  "aprimorar-atributo": (a) => ({ escolha: ATRIBUTO, mods: a.escolha ? [m(a.escolha, 4)] : [] }),
  "determinacao": (a) => ({ pv: String(10 + 5 * a.passos), cura: 1 + a.passos }),
  "vitalidade-ilusoria": (a) => ({ pv: `${5 + 5 * a.passos} + ${a.mdc ?? 0}` }),
  "encontrar-armadilhas": { mods: [m("Percepçao", 10, se("procurar armadilhas"))] },
  "eximio-esportista": { mods: varios(["Acrobacia", "Atletismo", "Cavalgar"], 4) },
  "gala": (a) => ({ mods: [m("CAR", a.car >= 18 ? 2 : 18 - (a.car ?? 16)), ...varios(["Diplomacia", "Enganaçao"], 4, se("quem possa se sentir atraído por você"))] }),
  "imbuir-cura-acelerada": (a) => ({ cura: [3, 7, 12][grau(a)] }),
  "invisibilidade": { mods: [m("Furtividade", 10)] },
  "pele-de-arvore": { mods: [m("CA", 3)] },
  // CA+6; cada ataque que erra tira uma das três imagens (−2)
  "reflexos": (a) => ({ mods: [m("CA", 6 - 2 * (a.perdeu ?? 0))], gasta: { rotulo: "Perdeu imagem", maximo: 3 } }),
  "protecao-contra-flechas": { defesa: [{ ...rd(10), quando: "contra armas de ataque à distância" }] },
  "em-chamas": (a) => ({ mods: [m("Dano Magia", a.vezes ?? 1, se("magias de fogo"))], defesa: [re(2 * (a.vezes ?? 1), "fogo")] }),
  "furia": { mods: [...ataque(2), ...dano(2), m("CA", -2)], defesa: [rd(1)] },
  "heroismo": (a) => (grau(a) ? { mods: [...ataque(4), m("Resistencias", 4)], pv: "10", defesa: imune("medo") } : { mods: [...ataque(2), m("Resistencias", 2)] }),
  "loquacidade": { mods: [m("Enganaçao", 20, se("blefar"))] },
  "oracao": { mods: [m("Testes", 1), ...dano(1)] },
  "piscar": { mods: ataque(2) },
  "visao-do-cacador": { mods: [...ataque(2), m("Percepçao", 5, se("notar criaturas escondidas")), m("Sobrevivencia", 5, se("rastrear"))] },
  "velocidade": { mods: [...ataque(2), m("CA", 2), m("Reflexo", 2), m("Deslocamento", 9)] },
  "tranquilidade-impassivel": { mods: [m("Vontade", 10, se("lançar magias"))], defesa: imune("medo", "efeitos de emoção") },
  "aspecto-do-vampiro": { mods: [...varios(["DES", "CAR"], 2), ...varios(["Furtividade", "Iniciativa", "Percepçao"], 4)] },
  "escudo-de-fogo": { defesa: [re(10, "fogo")] },
  "fisico-do-leao": { mods: varios(FISICAS, 4) },
  "mente-do-golfinho": { mods: varios(MENTAIS, 4) },
  "perfeicao-dos-animais": { mods: varios([...FISICAS, ...MENTAIS], 4) },
  "poder-divino": { mods: corpo(4), pv: "10" },
  "polvo-humanoide": { mods: [m("Atletismo", 4, se("escalar e nadar"))] },
  "pele-rochosa": { defesa: [rd(10)] },
  "armadura-de-trevas": semArmadura(() => 8),
  "aspecto-do-dragao": (a) => ({ escolha: DRAGAO, mods: [...varios(["FOR", "CON", "CAR"], 2), m("CA", 2)], defesa: a.escolha ? [re(10, a.escolha)] : [] }),
  "dissipar-o-mal-bem-caos-ordem": { mods: [m("CA", 4, se("contra a tendência escolhida"))] },
  "forca-dos-justos": { mods: [m("FOR", 4)], defesa: [rd(5)], aviso: TAMANHO(1) },
  "resistencia-a-magia": (a) => ({ mods: [m("Resistencias", 4 + 4 * grau(a), se("contra magia"))] }),
  "transformacao-de-guerra": { mods: [m("CA", 6), ...corpo(6)], pv: "30", aviso: "Você não pode lançar magias enquanto ela durar." },
  "banquete-de-herois": { mods: [...ataque(1), m("Vontade", 1)], pv: "1d8 + 5", defesa: imune("doenças", "venenos", "Enjoado") },
  "aspecto-da-nagah": { mods: [m("CA", 4)], cura: 5, defesa: imune("venenos") },
  "estatua": { defesa: [{ ...rd(8), quando: "na forma de estátua" }] },
  "aura-profana": AURA, "aura-sagrada": AURA, "escudo-da-ordem": AURA, "manto-do-caos": AURA,
  "corpo-de-ferro": { mods: [m("FOR", 6)], defesa: [rd(15), re(10, "fogo"), ...imune("afogamento", "atordoamento", "cegueira", "dano de habilidade", "doenças", "eletricidade", "surdez", "venenos")],
    aviso: "Penalidade de armadura −5, e lançar magias pede Identificar Magia CD 30." },
  "sexto-sentido": { mods: [m("CA", 8), m("Reflexo", 8)] },
  "super-arcano": { defesa: [rd(10)] },
  "campo-de-energia": (a) => ({ pv: /em massa$/i.test(a.nome) ? "70" : slug(a.nome) === "campo-de-energia" ? "30" : "50" }),
  "voo": { desloca: { voo: 18 } },
  "forma-gasosa": { desloca: { voo: 3 }, nota: "incorpóreo", aviso: "Você não anda, não lança magias e não causa nem sofre dano de armas." },
  "patas-de-aranha": { desloca: { escalada: 6 }, nota: "escala sem teste de Atletismo", aviso: "Precisa das mãos livres; parado, basta uma." },
  // Do Ninja (ninja.mjs): não são magia, mas duram e valem como elas
  "passos-do-ninja": { desloca: { escalada: 6 }, nota: "escala sem teste de Atletismo", aviso: "Não é mágico: não pode ser dissipado. Precisa das mãos livres; parado, basta uma. Para saltar, role Atletismo duas vezes e some." },
  "pipa-ninja": { desloca: { voo: 18 }, aviso: "Só a céu aberto." },
  "taticas-do-cla": { mods: [m("Deslocamento", 3, { fonte: "Classe" }), ...varios(["Acrobacia", "Furtividade"], 4, { fonte: "Classe" })] },
  "kyudan": (a) => ({ nota: `armas simples e Instrumentos Mortais podem atacar com INT ${a.mdi >= 0 ? "+" : ""}${a.mdi ?? 0}` }),
  "nublar": { nota: "camuflagem (20% de chance de falha)" },
  "deslocamento": { nota: "camuflagem total (50% de chance de falha)" },
  "escudo-entropico": { nota: "camuflagem contra ataques à distância" },
  "levitacao": { mods: ataque(-2), aviso: "Subir ou descer até 6m por rodada é uma ação de movimento." },
  "protecao-contra-a-morte": { defesa: imune("magias e efeitos de necromancia") },
  "protecao-contra-raios": { defesa: imune("magias de raio ou de toque à distância"), aviso: "Termina depois de absorver 10 níveis de magia (nível 0 conta como 1)." },
  "imunidade-a-magia": (a) => ({ nota: `imune a duas magias de até ${grau(a) ? 8 : 4}º nível, escolhidas por quem lançou` }),
  // Cavaleiro: Confiança e Glória (a.bonus: do Cavaleiro que usou)
  "confianca": (a) => ({ mods: varios(["Ataques", "Toques", "Dano CaC", "Dano Dis"], a.bonus ?? 1, { fonte: "Classe" }) }),
  "gloria": (a) => ({ mods: varios(["CA", "Resistencias"], a.bonus ?? 1, { fonte: "Classe" }) }),
  // Druida: Instinto Feral nos aliados
  "lider-da-matilha": { mods: [m("Deslocamento", 3, { fonte: "Classe" })], nota: "atravessa terreno difícil sem perder deslocamento, e rastrear você tem CD +10" },
  // Clérigo: Contra o mesmo Inimigo (aliados) e Piedade dos Anjos (só os PV temporários)
  "contra-o-mesmo-inimigo": { mods: varios(["Ataques", "Toques", "Dano CaC", "Dano Dis"], 4, { ...se("contra mortos-vivos"), fonte: "Classe" }) },
  "piedade-dos-anjos": {},
  // Cronomante (só os PV temporários)
  "mais-uma-vez": {},
  // 10ª Esfera do Geomante
  "elemental-gemeo": (a, system) => efeitoDoGemeo(system),
  "forma-monstruosa": (a, system) => efeitoDaMonstruosa(a, system),
  // Numeromante (só os PV temporários)
  "angulo-crescente": {},
  // Ranger: "como se eles fossem Rangers de 1º nível", com a lista dele; disputa com outros bônus de classe
  "grupo-de-caca": { mods: [[1, "contra presa da lista"], [3, "contra presa riscada"]].flatMap(([v, q]) => varios(["Ataques", "Toques", "Dano CaC", "Dano Dis", "Percepçao", "Intuiçao", "Sobrevivencia"], v, { ...se(q), fonte: "Classe" })) },
  "visao-suprema": { mods: [m("Percepçao", 15, se("testes visuais, forçando os olhos"))], aviso: "+10 para detectar disfarces mundanos, e o incremento de distância dos seus ataques dobra." },
  "elmo-glorioso": (a, _s, ativas) => ({ escolha: HABILIDADES_DO_ELMO, mods: a.escolha === "+4 em Percepção" ? [m("Percepçao", 4)] : [],
    aviso: gloriosas(a, ativas) ? `Com ${gloriosas(a, ativas)} outra${gloriosas(a, ativas) > 1 ? "s" : ""} magia${gloriosas(a, ativas) > 1 ? "s" : ""} gloriosa${gloriosas(a, ativas) > 1 ? "s" : ""}, escolha mais ${gloriosas(a, ativas)}: a ficha guarda só a primeira.` : "" }),
  "orientacao": { mods: [m("Testes", 1, se("uma jogada ou teste"))], aviso: "Ligue antes de rolar e encerre depois de usar." },
  "instante-de-presciencia": { mods: [m("Testes", 15, se("uma jogada ou teste")), m("CA", 15, se("contra um ataque"))], aviso: "Vale para um só dos dois. Encerre depois de usar." }
};
/** "Você e todos os aliados": quem lança está sempre incluído. */
const COM_VOCE = new Set(["bencao", "oracao", "campo-de-energia"]);
const incluiVoce = (a) => COM_VOCE.has(slug(a.base ?? a.nome));
/** "Até 5 criaturas": quem lança precisa se escolher como alvo. Entram desmarcadas. */
const VARIOS_ALVOS = new Set(["aura-profana", "aura-sagrada", "escudo-da-ordem", "manto-do-caos", "similaridade", "banquete-de-herois"]);
const variosAlvos = (a) => VARIOS_ALVOS.has(slug(a.base)) || (/ em massa$/i.test(a.nome) && !incluiVoce(a) && !efeitoDaMagia(a).arma);

const regraDe = (a) => REGRAS[slug(a.base ?? a.nome)];
/** Tudo o que a magia dá (vazio = nada que a ficha saiba somar). */
export function efeitoDaMagia(a, system, ativas = []) {
  if (a.musica) {
    const escudo = ativas.filter((x) => x.mim && slug(x.base) === "escudo-arcano").map((x) => 4 + grau(x));
    return efeitoDaMusica(a, efeitoDaEssencia(a), Math.max(0, ...escudo));
  }
  if (a.efeitos) return efeitoDaEssencia(a); // Usurpador: escritos pelo jogador
  const r = regraDe(a);
  return dividirEfeito(typeof r === "function" ? r({ passos: 0, ...a }, system, ativas) : r ?? {}, inteiro(a.div));
}
/** Ao lançar: a magia vale para quem lançou? null = a ficha não soma nada, nem mostra a caixa. */
export const comecaEmMim = (a) => (regraDe(a) ? !variosAlvos(a) : null);

/** Pode entrar na ficha de um aliado? Pessoais e as que a ficha não sabe somar, não. campeao: Campeão do Submundo (Ladino) leva as pessoais. */
export const podeIrParaOutros = (a) => Boolean(regraDe(a)) && (!a.pessoal || Boolean(a.campeao));
/** Com alvos escolhidos no mapa: vale para quem lançou só se ele também for alvo, ou se a magia já o inclui. */
export const emMimComAlvos = (a, souAlvo) => souAlvo || (a.pessoal === true && !a.campeao) || incluiVoce(a);

const valem = (system) => { const ativas = magiasAtivasDe(system); return ativas.filter((a) => a.mim).map((a) => ({ a, e: efeitoDaMagia(a, system, ativas) })); };

/** Linhas de Modificadores (o mesmo formato de modificadoresDosItens). */
export function modificadoresDasMagias(system) {
  const saida = new Map();
  for (const { a, e } of valem(system)) {
    (e.mods ?? []).forEach((x, n) => {
      if (!x.valor) return;
      const origem = `magia:${a.id}#${n}`;
      saida.set(origem, { origem, nome: `${a.nome}${x.quando ? ` (situacional: ${x.quando})` : ""}`, tipo: x.alvo, hab: "0", extra: x.valor,
        situacional: Boolean(x.quando), escolha: null, fonte: x.fonte ?? "Magia" });
    });
  }
  return saida;
}

/** RD, RE e imunidades: [{ nome, efeitos }]. */
export const defesasDasMagias = (system) => valem(system).filter(({ e }) => e.defesa?.length).map(({ a, e }) => ({ nome: a.nome, efeitos: e.defesa }));

/** Deslocamentos que as magias dão: [{ nome, desloca: { voo: 18 } }]. */
export const deslocamentosDasMagias = (system) => valem(system).filter(({ e }) => e.desloca).map(({ a, e }) => ({ nome: a.nome, desloca: e.desloca }));

/** Cura acelerada não acumula: vale a maior. null = nenhuma. */
export const curaDasMagias = (system) => valem(system).filter(({ e }) => e.cura).map(({ a, e }) => ({ nome: a.nome, valor: e.cura })).sort((x, y) => y.valor - x.valor)[0] ?? null;

/** Efeitos das magias numa arma: a escolhida no quadro ou, com Presa Mágica, toda arma natural. */
export function efeitosDasMagiasNaArma(system, arma) {
  const id = Object.entries(system.rep_arma ?? {}).find(([, x]) => x === arma || (x.xarma_nome === arma.xarma_nome && x.ordem === arma.ordem))?.[0];
  const saida = { somas: [], encantamento: 0, margem: 0, extras: [], fontes: [], dado: "" };
  for (const { a, e } of valem(system)) {
    const x = e.natural && ehNatural(arma) ? e.natural : e.arma && id && a.arma === id ? e.arma : null;
    if (!x) continue;
    if (x.encantamento) { saida.encantamento += x.ataque; saida.fontes.push(`${a.nome} +${x.ataque}`); }
    else if (x.ataque) saida.somas.push(["Magia", x.ataque, x.dano, a.nome]);
    else saida.fontes.push(a.nome);
    saida.margem += x.margem ?? 0;
    if (x.dobra) saida.margem += 21 - (inteiro(arma.xarma_critico) || 20);
    if (x.extra) saida.extras.push([`${a.nome} (${x.tipo})`, x.extra]);
    if (x.categorias) {
      const dado = String(arma.xarma_dano ?? "");
      // Exemplo do texto (Cajado Abençoado): 1d6 causa 2d6. A tabela da Wiki daria 1d10; os outros dados seguem a tabela.
      saida.dado = /^1?d6(?!\d)/.test(dado) ? dado.replace(/^1?d6/, "2d6") : umaCategoriaAcima(umaCategoriaAcima(dado));
    }
  }
  return saida;
}

const NOMES = { Ataques: "ataque", "Ataque CaC": "ataque corpo a corpo", "Dano CaC": "dano", Resistencias: "resistências", FOR: "Força", DES: "Destreza", CON: "Constituição", Pericias: "perícias", INT: "Inteligência", SAB: "Sabedoria", CAR: "Carisma",
  "Enganaçao": "Enganação", "Percepçao": "Percepção", Reflexo: "Reflexos", Sobrevivencia: "Sobrevivência", Testes: "ataques e testes", "Dano Magia": "dano das magias", Deslocamento: "deslocamento" };
const sinal = (n) => (n >= 0 ? `+${n}` : `−${-n}`);

/** O que o quadro mostra: resumo do que está somando, caixa "Em mim", escolhas e avisos. */
export function resumoDaMagia(a, system) {
  if (a.mim === null || a.mim === undefined) return null;
  const e = efeitoDaMagia(a, system, magiasAtivasDe(system)), partes = [];
  const calados = new Set(["Toques", "Toque CaC", "Dano Dis"]); // vêm junto com o ataque e o dano
  for (const x of e.mods ?? []) if (x.valor && !calados.has(x.alvo)) partes.push(`${x.alvo === "Deslocamento" ? `${sinal(x.valor)}m de` : sinal(x.valor)} ${NOMES[x.alvo] ?? x.alvo}${x.quando ? ` (${x.quando}: ligue em Modificadores)` : ""}`);
  for (const d of e.defesa ?? []) partes.push(d.grupo === "imune" ? `imune a ${d.tipo}` : `${d.grupo === "rd" ? "RD" : "RE"} ${d.valor}${d.grupo === "re" ? ` ${d.tipo}` : ""}${d.quando ? ` (${d.quando})` : ""}`);
  const arma = e.natural ?? e.arma;
  if (arma?.ataque) partes.push(`${sinal(arma.ataque)} ataque e dano${e.natural ? " com armas naturais" : ""}`);
  if (arma?.extra) partes.push(`+${arma.extra} de ${arma.tipo}`);
  if (arma?.dobra) partes.push("margem de ameaça dobrada");
  if (arma?.margem) partes.push(`margem +${arma.margem}`);
  if (arma?.categorias) partes.push(`dano ${arma.categorias} categorias maior`);
  for (const [tipo, metros] of Object.entries(e.desloca ?? {})) partes.push(`${{ voo: "voo", nado: "natação", escalada: "escalada" }[tipo]} ${metros}m`);
  if (e.nota) partes.push(e.nota);
  if (e.cura) partes.push(`cura acelerada ${e.cura}`);
  if (a.pvTemp) partes.push(`${a.pvTemp} PV temporários`);
  const escolhas = [];
  if (e.arma) escolhas.push({ campo: "arma", rotulo: "Arma", opcoes: Object.entries(system.rep_arma ?? {}).map(([id, x]) => [id, x.xarma_nome || "Arma sem nome"]) });
  // Quem lançou é quem escolhe o atributo ou o elemento
  if (e.escolha && !a.de) escolhas.push({ campo: "escolha", ...e.escolha });
  const alvos = (a.alvos ?? []).map((x) => x.nome).join(", "), espera = a.de && e.escolha && !a.escolha ? `${a.de.nome} ainda precisa escolher: ${e.escolha.rotulo.toLowerCase()}` : "";
  return { mim: Boolean(a.mim), mostra: Boolean(a.mim || alvos || a.servo), fixa: Boolean(a.de || a.servo) || (Boolean(a.pessoal) && !e.arma), texto: espera || `${a.servo ? `no Servo Elemental${partes.length ? ": " : ""}` : ""}${partes.join(", ")}`, aviso: e.aviso ?? "",
    alvos, enviar: !a.de && !a.servo && !a.submundo && podeIrParaOutros(a),
    gasta: e.gasta && (a.perdeu ?? 0) < e.gasta.maximo ? e.gasta.rotulo : "",
    escolhas: a.mim || alvos || a.servo ? escolhas.filter((x) => a.mim || x.campo === "escolha").map((x) => ({ ...x, falta: !a[x.campo], opcoes: x.opcoes.map(([v, t]) => ({ v, t, sel: a[x.campo] === v })) })) : [] };
}
