/**
 * Itens mágicos do inventário: o que cada acessório dá enquanto está equipado, as vagas e o limite.
 * - Regra (site, Itens Mágicos): quatro itens entre armaduras e acessórios; o quinto não tem efeito. Artífice: cinco, seis e
 *   sete (3º, 9º e 15º nível). Armas, escudos, poções, pergaminhos, varinhas e cajados não contam.
 * - Bônus numéricos viram linhas de Modificadores (xmod_origem = "item:<linha do inventário>#<n>"), da fonte Item: entre itens vale
 *   o maior, com as outras fontes somam. RD, RE e imunidades vão para Outras Estatísticas (estatisticas.mjs).
 * - Efeito que depende de situação, hora ou ativação entra desligado, com a condição no nome.
 * - Armas, armaduras e escudos: pecas-magicas.mjs (números, ataques e RD). Aqui entram os bônus delas em Modificadores e o que o inventário mostra.
 * Puro (testável em Node).
 */
import { defesaDaFicha } from "./armadura.mjs";
import { pecaForjada, receitaDaLinha } from "./forja.mjs";
import { fontesDeRecarga, magiasDoItem, PM_DO_ITEM, pmDoItem, tipoDeCarga } from "./itens-de-poder.mjs";
import { ataqueAMao, ataquesDaPeca, basesPossiveis, defesaDaPeca, faltaBase, pecaMagica, protecaoAMao, resumoDaPeca, sincronizacaoDePecas } from "./pecas-magicas.mjs";
import { emForma } from "./forma.mjs";
import { slug } from "./texto.mjs";

export const VAGAS_MAGICAS = ["item1", "item2", "item3", "item4"];
const inteiro = (v) => parseInt(v, 10) || 0;
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);

const b = (alvo, valor, mais = {}) => ({ alvo, valor, ...mais });
const sit = (alvo, valor, nota) => ({ alvo, valor, situacional: true, nota });
const sitVarios = (alvos, valor, nota) => alvos.map((a) => sit(a, valor, nota));
const re = (valor, ...tipos) => tipos.map((tipo) => ({ grupo: "re", valor, tipo }));
const imune = (...tipos) => tipos.map((tipo) => ({ grupo: "imune", tipo }));
const ate = (n) => Array.from({ length: n }, (_, i) => i + 1);

/**
 * Acessórios com efeito que a ficha aplica. Chave: nome em slug. c: { valor (escolhido), atributo, qtd, armadura (CA da armadura em uso) }.
 * valores: o jogador escolhe a versão do item; atributo: e o atributo.
 */
export const EFEITOS_DE_ITENS = {
  "bracadeiras-da-armadura": { valores: ate(8), bonus: [b("CA", (c) => Math.max(0, c.valor - c.armadura))], nota: "não soma com a armadura: vale a maior" },
  "manto-da-resistencia": { valores: ate(5), bonus: [b("Resistencias", (c) => c.valor)] },
  "anel-de-protecao": { valores: ate(5), bonus: [b("CA", (c) => c.valor)] },
  "itens-de-atributo-2-4-6": { rotulo: "Item de Atributo", valores: [2, 4, 6], atributo: true, bonus: [b("atributo", (c) => c.valor)] },
  "amuleto-dos-punhos-poderosos": { valores: ate(5), bonus: ["Ataque CaC", "Dano CaC"].map((a) => sit(a, (c) => c.valor, "arma natural que a ficha não reconheceu: nas outras e no ataque desarmado já soma")) },
  "amuleto-do-conhecimento-arcano": { bonus: [sit("Conhecimento", 10, "arcano, um teste por dia")] },
  "manto-elfico": { bonus: [sit("Furtividade", 5, "com o capuz no rosto")] },
  "anel-da-graca-das-aguas": { bonus: [b("CA", 1), sit("Conhecimento", 5, "natureza, um teste por dia")] },
  "manto-dos-dao": { bonus: [b("Resistencias", 2), sit("Vontade", 2, "lançar magia em condição precária")] },
  "bracadeiras-belicas": { bonus: [b("Danos", 1)] },
  "bracadeiras-do-arqueiro": { bonus: [b("Ataque Dis", 1)] },
  "cinturao-de-controle-da-gravidade": { escalada: true },
  "botas-de-caminhar-e-saltar": { bonus: [b("Deslocamento", 3), b("Atletismo", 5)] },
  "anel-do-escudo-mental": { defesa: imune("detectar pensamentos, discernir mentiras e detecção de tendência") },
  "capa-de-thyatis": { bonus: [b("CAR", 2)], defesa: re(5, "fogo") },
  "distintivo-da-milicia": { bonus: [b("Intimidaçao", 5), b("Diplomacia", 5)], nota: "Chamar Reforços e imobilizar pessoa: use pela descrição" },
  "colar-das-bolas-de-fogo": { defesa: re(10, "fogo"), nota: "bola de fogo uma vez por dia (CD 17)" },
  "monoculo-da-aguia": { bonus: [b("Percepçao", 5)], nota: "também dá Encontrar Armadilhas" },
  "manto-de-keenn": { bonus: [b("Ataques", 1), b("CA", 1)] },
  "anel-do-arcano": { bonus: [b("PM", 5, { arcano: true })], nota: "só depois de um dia de uso" },
  "anel-arcano-maior": { bonus: [b("PM", 20, { arcano: true })], nota: "só depois de um dia de uso" },
  "cruz-dos-cacadores": { bonus: sitVarios(["Ataques", "Resistencias"], 1, "Bondoso, a até 9m do caçador") },
  "manto-cinzento": { bonus: [b("Furtividade", 10)], nota: "também dá Aparência Inofensiva" },
  "cinto-do-campeao": { bonus: [b("FOR", 4), sit("Ataque CaC", 2, "manobras de combate")], nota: "dobra o bônus de Torcida: ajuste à mão" },
  "manto-do-morcego": { bonus: [sit("Furtividade", 8, "em forma de morcego"), sit("Testes", -2, "morcego sob a luz do sol")], nota: "em forma de morcego, voo 12m" },
  "periapto-da-saude": { defesa: imune("doenças") },
  "robe-das-estrelas": { bonus: [sit("Habilidades", 2, "à noite ou no escuro"), sit("Furtividade", -4, "à noite ou no escuro")] },
  "toga-do-senador": { bonus: [b("CA", 4), b("Diplomacia", 4), b("Intuiçao", 4)], nota: "dobra os bônus que você dá a aliados: ajuste à mão" },
  "anel-anti-veneno": { defesa: imune("venenos") },
  "robe-do-arquimago": { bonus: [["CA", 5], ["Resistencias", 4], ["Magia CD", 1]].map(([a, v]) => sit(a, v, "conjurador da tendência do robe")) },
  "a-manopla-da-juventude-de-vallen": { bonus: ["FOR", "DES", "CON"].map((a) => b(a, 4)), defesa: imune("efeitos de idade") },
  "toga-do-reitor": { bonus: [b("CA", 10), b("Resistencias", 5)], defesa: re(10, "todas") },
  // "cumulativos com quaisquer efeitos já existentes — incluindo outros rubis": sem fonte, vezes a quantidade
  "os-rubis-da-virtude": { bonus: [b("Resistencias", (c) => 2 * c.qtd, { fonte: "" })], defesa: (c) => [{ grupo: "rd", valor: c.qtd, tipo: "", soma: true }], nota: "conta a quantidade; o nível adicional é à mão" },
  "flauta-negra": { bonus: [sit("Atuaçao", 4, "tocando a flauta negra")] },
  "mascara-de-prata": { defesa: imune("magias de encantamento", "efeitos da Tormenta") },
  "manto-do-imperador": { bonus: [b("CA", 4), b("Resistencias", 4), b("Intuiçao", 10)] },
  "varinha-da-generosidade-wynna": { defesa: [{ grupo: "rd", valor: 2, tipo: "" }], nota: "nas mãos de um devoto, também é um florete" },
  "instrumento-da-alegria-marah": { bonus: [sit("Atuaçao", 2, "tocando o instrumento, com Música de Bardo")] }
};

/** Acessórios com efeito que muda números, mas que o jogador resolve à mão. */
const A_MAO = {
  "cinto-do-monge": "vale sozinho: dano desarmado e Sexto Sentido como monge cinco níveis acima (ou de 5º nível, se você não é monge)", "gema-bruta": "dobra os PM ganhos por nível: ajuste à mão",
  "manual-de-atributos": "depois de ler, some o bônus no valor do atributo", "anel-de-regeneracao": "cura acelerada 1",
  "calice-dos-deuses": "quem bebe escolhe os bônus: ajuste à mão", "caldeirao-da-vida-lena": "os bônus da refeição são à mão"
};

const lista = (t) => new Set(t.split(" "));
/** Itens mágicos do compêndio que não são acessórios (o resto é acessório). */
const CATEGORIAS = {
  arma: lista(`arco-de-tollon arma-dos-becos lamina-elfica azagaia-dos-relampagos espada-de-cavaleiro arma-do-plebeu bordao-das-maldicoes lanceiro arma-ocultavel
 espada-de-aco-rubi estilhacadora adaga-venenosa bordao-do-geomante cospe-chamas bordao-da-defesa espada-sagrada tridente-de-comandar-peixes lingua-flamejante
 espada-da-sutileza espada-dos-planos ladra-das-nove-vidas bordao-da-invocacao arco-do-juramento arco-arcano chicote-escravizador florete-do-duelo arco-energetico
 bordao-da-evocacao maca-do-terror sorvedouro-de-vidas arco-de-luz sabre-da-perfuracao lamina-do-sol estigma-do-gelo martelo-de-arremesso-anao vingadora-sagrada
 lamina-da-sorte bordao-do-tempo espada-vorpal a-adaga-da-coragem-de-vallen sabre-vampirico wakizashi-da-morte espada-deus rhumnam-espada-pistola o-desbravador
 holy-avenger kailash slash-calliber espada-das-estrelas ledd-a-lanca-rubra masakkoulev-espada-de-maddox ruina-da-civilizacao cimitarra-solar-azgher
 adaga-sorrateira-hyninn lanca-da-dominacao-kallyadranoch machado-da-bravura-keenn espada-da-justica-khalmyr katana-da-determinacao-lin-wu maca-monstruosa-megalokk
 alguma-coisa-de-nimb tridente-aquoso-oceano foice-das-almas-ragnar adaga-pavorosa-sszzaas bordao-sabichao-tanna-toh machado-glorioso-tauron shuriken-noturno-tenebra
 espada-imaculada-thyatis mangual-aventureiro-valkaria vinganca-de-khinlanas`.replace(/\n/g, "")),
  escudo: lista("escudo-do-conjurador escudo-brilhante escudo-espinhoso escudo-do-leao escudo-alado escudo-absorvente escudo-do-sol o-escudo-do-amor-de-vallen escudo-de-azgher"),
  armadura: lista(`armadura-de-treinamento cota-de-malha-elfica couraca-dos-anoes couro-de-rinoceronte loriga-segmentada-da-sorte armadura-celestial armadura-das-profundezas
 couraca-do-comando armadura-da-velocidade armadura-demoniaca armadura-de-cranio-negro armadura-risonha shorder`.replace(/\n/g, "")),
  consumivel: lista(`nota-promissoria-do-poder flecha-do-sono elixir-do-amor elixir-do-estrangeiro po-de-apagar-rastros virote-gritante elixir-da-verdade flechas-elementais
 furia-dos-ceus lingua-do-dragao nevasca elixir-estrambolico elixir-de-cuspir-fogo ar-engarrafado po-da-ilusao amuleto-dos-sussurros capsula-da-sinergia gema-elemental
 flecha-assassina po-do-desaparecimento balsamo-de-pedra incenso-da-meditacao`.replace(/\n/g, ""))
};
export const CATEGORIAS_DE_ITEM = CATEGORIAS;

const chaveDoItem = (linha) => slug(linha?.xitem_nome);

/** "acessorio" (também o que não está no compêndio), "arma", "armadura", "escudo", "consumivel" ou "cajado" (cajados e varinhas). */
export function categoriaDoItem(linha) {
  const chave = chaveDoItem(linha), forjado = receitaDaLinha(linha);
  if (forjado) return forjado.tipo;
  for (const [nome, chaves] of Object.entries(CATEGORIAS)) if (chaves.has(chave)) return nome;
  return /^(cajado|varinha)-|^o-olho-de-sszzaas$/.test(chave) ? "cajado" : "acessorio";
}
/** Só armaduras e acessórios contam no limite e ocupam vaga. */
export const ocupaVaga = (linha) => ["acessorio", "armadura"].includes(categoriaDoItem(linha)) && receitaDaLinha(linha)?.bonus !== 0;

/** Quantos itens mágicos o personagem usa ("Árvore de Natal", do Artífice). */
export function limiteDeItens(system) {
  const nivel = Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === "artifice").reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
  return 4 + [3, 9, 15].filter((n) => nivel >= n).length;
}

const escolhido = (linha, regra) => (regra?.valores?.includes(inteiro(linha.xitem_valor)) ? inteiro(linha.xitem_valor) : 0);
const ATRIBUTOS = { FOR: "Força", DES: "Destreza", CON: "Constituição", INT: "Inteligência", SAB: "Sabedoria", CAR: "Carisma" };
const faltaEscolher = (linha, regra) => Boolean((regra?.valores && !escolhido(linha, regra)) || (regra?.atributo && !ATRIBUTOS[linha.xitem_atributo]));

/** Nome que vai para a vaga: "Anel de proteção +3", "Item de Atributo: Força +4". */
export function rotuloDoItem(linha) {
  const regra = linha.xitem_forja ? null : EFEITOS_DE_ITENS[chaveDoItem(linha)];
  const nome = String(linha.xitem_nome ?? "").trim();
  if (!regra?.valores || faltaEscolher(linha, regra)) return nome;
  return `${regra.rotulo ?? nome}${regra.atributo ? `: ${ATRIBUTOS[linha.xitem_atributo]}` : ""} +${escolhido(linha, regra)}`;
}

/** Efeitos do item: acessório (tabela acima) ou peça mágica. */
function regraDoItem(system, linha) {
  const receita = receitaDaLinha(linha);
  if (receita?.tipo === "varinha" && !receita.bonus) return null;
  if (["poder", "varinha"].includes(receita?.tipo)) { const { itens, nota, poder } = pecaForjada(receita); return { bonus: itens, nota, poder }; }
  const peca = pecaMagica(system, linha);
  if (!peca) return EFEITOS_DE_ITENS[chaveDoItem(linha)];
  return { peca, bonus: peca.itens ?? [], defesa: defesaDaPeca(linha, peca), nota: peca.nota ?? "", ...(peca.valores ? { valores: peca.valores } : {}) };
}
const falta = (linha, regra) => (regra?.peca ? faltaBase(regra.peca) : faltaEscolher(linha, regra));

const magicosEquipados = (system) => Object.entries(system.rep_itens ?? {}).filter(([, l]) => l.xitem_tipo === "itemMagico" && l.xitem_equipado)
  .sort(([, x], [, y]) => (x.ordem ?? 0) - (y.ordem ?? 0));
const extrasEmOrdem = (system) => Object.entries(system.rep_item_magico ?? {}).sort(([, x], [, y]) => (x.ordem ?? 0) - (y.ordem ?? 0)).map(([id]) => id);

/** Vaga da linha: a guardada (xitem_vaga) ou, nas fichas antigas, a que tem o nome do item e não é de outra linha. */
export function vagaDoItem(system, id) {
  const linha = system.rep_itens?.[id];
  const guardada = String(linha?.xitem_vaga ?? "");
  if (VAGAS_MAGICAS.includes(guardada) || (guardada.startsWith("extra:") && system.rep_item_magico?.[guardada.slice(6)])) return guardada;
  const tomadas = new Set(Object.values(system.rep_itens ?? {}).map((l) => l.xitem_vaga).filter(Boolean));
  const nome = String(linha?.xitem_nome ?? "").trim();
  return VAGAS_MAGICAS.find((v) => String(system[v] ?? "").trim() === nome && !tomadas.has(v))
    ?? extrasEmOrdem(system).map((x) => `extra:${x}`).find((v) => String(system.rep_item_magico[v.slice(6)].itemextra ?? "").trim() === nome && !tomadas.has(v)) ?? "";
}

/** O item está dentro do limite? As quatro vagas e, depois, os Itens Extra na ordem, até o limite da classe. */
export function dentroDoLimite(system, id) {
  if (!ocupaVaga(system.rep_itens[id])) return true;
  const vaga = vagaDoItem(system, id);
  if (VAGAS_MAGICAS.includes(vaga)) return true;
  return vaga.startsWith("extra:") && extrasEmOrdem(system).indexOf(vaga.slice(6)) < limiteDeItens(system) - VAGAS_MAGICAS.length;
}

/** Update que põe o item numa vaga livre (ou em Item Extra). */
function ocupar(system, id, novoId) {
  const vaga = VAGAS_MAGICAS.find((v) => !String(system[v] ?? "").trim());
  const rotulo = rotuloDoItem(system.rep_itens[id]);
  if (vaga) return { [`system.${vaga}`]: rotulo, [`system.rep_itens.${id}.xitem_vaga`]: vaga };
  const extra = novoId();
  const ordem = Math.max(0, ...Object.values(system.rep_item_magico ?? {}).map((l) => Number(l.ordem) || 0)) + 1;
  return { [`system.rep_item_magico.${extra}`]: { itemextra: rotulo, ordem }, [`system.rep_itens.${id}.xitem_vaga`]: `extra:${extra}` };
}

/** Update que tira o item da vaga; o primeiro Item Extra sobe para a vaga que ficou livre. */
function desocupar(system, id, apagar) {
  const vaga = vagaDoItem(system, id);
  const update = { [`system.rep_itens.${id}.xitem_vaga`]: "" };
  if (vaga.startsWith("extra:")) return Object.assign(update, apagar("system.rep_item_magico", vaga.slice(6)));
  if (!vaga) return update;
  const [sobe] = extrasEmOrdem(system);
  update[`system.${vaga}`] = sobe ? system.rep_item_magico[sobe].itemextra ?? "" : "";
  if (sobe) {
    const dono = magicosEquipados(system).find(([outro]) => outro !== id && vagaDoItem(system, outro) === `extra:${sobe}`);
    if (dono) update[`system.rep_itens.${dono[0]}.xitem_vaga`] = vaga;
    Object.assign(update, apagar("system.rep_item_magico", sobe));
  }
  return update;
}

/** Uma armadura mágica no lugar de outra: a nova fica com a vaga da antiga. */
export function trocarDeVaga(system, antigo, novo) {
  const vaga = vagaDoItem(system, antigo), limpa = { [`system.rep_itens.${antigo}.xitem_vaga`]: "" };
  if (!vaga) return limpa;
  const caminho = vaga.startsWith("extra:") ? `system.rep_item_magico.${vaga.slice(6)}.itemextra` : `system.${vaga}`;
  return { ...limpa, [`system.rep_itens.${novo}.xitem_vaga`]: vaga, [caminho]: rotuloDoItem(system.rep_itens[novo]) };
}

/** Números das armas, armaduras e escudos mágicos equipados (pecas-magicas.mjs); armadura além do limite fica como comum. */
export const sincronizacaoDasPecas = (system, op) => sincronizacaoDePecas(system, op, dentroDoLimite);

/** Equipar ou desequipar um item mágico (além da caixa Equipado, que é de inventario.mjs). */
export function atualizacaoDeVaga(system, id, equipar, { novoId, apagar }) {
  if (!equipar) return desocupar(system, id, apagar);
  return ocupaVaga(system.rep_itens[id]) && !vagaDoItem(system, id) ? ocupar(system, id, novoId) : {};
}

/**
 * Deixa as vagas de acordo com o inventário: o nome acompanha a versão escolhida, e arma, escudo e consumível que ocupavam vaga
 * em versões antigas saem dela. Um item por vez (a próxima sincronização cuida do seguinte).
 */
export function sincronizacaoDeVagas(system, op) {
  const update = {};
  for (const [id, linha] of magicosEquipados(system)) {
    const vaga = vagaDoItem(system, id);
    if (!ocupaVaga(linha)) {
      if (vaga) return desocupar(system, id, op.apagar);
      continue;
    }
    if (!vaga) return ocupar(system, id, op.novoId);
    if (linha.xitem_vaga !== vaga) update[`system.rep_itens.${id}.xitem_vaga`] = vaga;
    const extra = vaga.startsWith("extra:") ? vaga.slice(6) : "";
    const caminho = extra ? `system.rep_item_magico.${extra}.itemextra` : `system.${vaga}`;
    const atual = extra ? system.rep_item_magico[extra].itemextra : system[vaga];
    if (atual !== rotuloDoItem(linha)) update[caminho] = rotuloDoItem(linha);
  }
  return update;
}

/** Itens que valem agora, com os números: [{ id, linha, regra, nome, bonus: [{ alvo, valor, situacional, nota, fonte, classe }], defesa }]. */
function itensAtivos(system) {
  const saida = [], forma = emForma(system);
  for (const [id, linha] of magicosEquipados(system)) {
    // Forma Selvagem absorve armas, armaduras, escudos, cajados e varinhas; os acessórios continuam
    if (forma && categoriaDoItem(linha) !== "acessorio") continue;
    const regra = regraDoItem(system, linha);
    if (regra && !falta(linha, regra) && dentroDoLimite(system, id)) saida.push({ id, linha, regra, nome: rotuloDoItem(linha), ...numeros(system, linha, regra) });
  }
  // Dois anéis de PM: a reserva da classe soma tudo, então aqui fica só o maior
  const maior = Math.max(0, ...saida.flatMap((i) => i.bonus.filter((x) => x.arcano).map((x) => x.valor)));
  let usado = false;
  for (const i of saida) i.bonus = i.bonus.filter((x) => !x.arcano || (x.valor === maior && !usado && (usado = true)));
  return saida;
}

function numeros(system, linha, regra) {
  const defesa = defesaDaFicha(system);
  const c = { valor: escolhido(linha, regra), qtd: Math.max(1, inteiro(linha.xitem_qtd)), armadura: defesa.ca, escudo: defesa.escudo };
  const reserva = Object.values(system.rep_pms ?? {}).find((p) => p.xpm_tradicao === "Arcana");
  const bonus = (regra.bonus ?? []).map((e) => ({ ...e, alvo: e.alvo === "atributo" ? linha.xitem_atributo : e.alvo, valor: typeof e.valor === "function" ? e.valor(c) : e.valor,
    fonte: e.fonte ?? "Item", classe: e.arcano ? reserva?.xpm_classe ?? "" : "" })).filter((e) => e.valor && (!e.arcano || reserva));
  return { bonus, defesa: typeof regra.defesa === "function" ? regra.defesa(c) : regra.defesa ?? [] };
}

/** Item equipado e dentro do limite, pela chave do nome: { nome, valor } ou null. */
export function itemAtivo(system, chave) {
  const [, linha] = magicosEquipados(system).find(([id, l]) => chaveDoItem(l) === chave && dentroDoLimite(system, id)) ?? [];
  return linha ? { nome: rotuloDoItem(linha), valor: escolhido(linha, EFEITOS_DE_ITENS[chave]) } : null;
}

/** O jogador já soma este item numa linha ligada de Modificadores, com o nome dele. */
const jaEstaAMao = (system, linha) => Object.values(system.rep_mods ?? {}).some((m) => !m.xmod_origem && m.xmod_equip && slug(m.xmod_nome).includes(chaveDoItem(linha)));

/** Linhas de Modificadores dos itens equipados (mesmo formato de modificadoresDosTalentos). */
export function modificadoresDosItens(system) {
  const saida = new Map();
  for (const { id, linha, nome, bonus } of itensAtivos(system)) {
    // Já somado à mão em Modificadores, com o nome do item: não conta duas vezes
    const desligado = jaEstaAMao(system, linha);
    bonus.forEach((e, n) => {
      const origem = `item:${id}#${n}`;
      saida.set(origem, { origem, nome: `${nome}${e.situacional ? ` (situacional: ${e.nota})` : ""}${desligado ? " (desligado: já está à mão nesta tabela)" : ""}`,
        tipo: e.alvo, hab: "0", extra: e.valor, situacional: Boolean(e.situacional), escolha: null, desligado, fonte: e.fonte, classe: e.classe });
    });
  }
  return saida;
}

/** RD, RE e imunidades dos itens equipados: [{ nome, efeitos }]. */
export const defesasDosItens = (system) => itensAtivos(system).filter((i) => i.defesa.length).map((i) => ({ nome: i.nome, efeitos: i.defesa }));
/** Itens que dão deslocamento de escalada igual ao de terra. */
export const itensDeEscalada = (system) => itensAtivos(system).filter((i) => i.regra.escalada).map((i) => i.nome);

export const NOME_DO_ALVO = { Resistencias: "Resistências", "Percepçao": "Percepção", "Intimidaçao": "Intimidação", "Intuiçao": "Intuição", "Atuaçao": "Atuação", "Ataque Dis": "Ataque à distância",
  "Ataque CaC": "Ataque corpo a corpo", "Dano CaC": "Dano corpo a corpo", Danos: "Dano", "Magia CD": "CD das magias", "Dano Magia": "Dano das magias", Deslocamento: "Deslocamento", ...ATRIBUTOS };
const AVISO_DA_CATEGORIA = { cajado: "Não ocupa vaga.", varinha: "Não ocupa vaga. Lançar é ação padrão.", consumivel: "Consumível: não se equipa." };

const resumoDoPoder = ({ ataque, arcano, focal }) => [`ataque de magias ${sinal(ataque)}`, ...(arcano ? [`${arcano.escola}: ataque e dano ${sinal(arcano.valor)}`] : []),
  ...(focal ? [`${focal.escola}: ${focal.reduz} PM a menos`] : [])];

/** O que a linha do inventário mostra embaixo de cada item mágico: { [id]: { semEquipar, valores, atributos, bases, resumo, nota, aviso } }. */
export function itensDoInventario(system) {
  const saida = {};
  for (const [id, linha] of Object.entries(system.rep_itens ?? {})) {
    if (linha.xitem_tipo !== "itemMagico") continue;
    const categoria = categoriaDoItem(linha);
    const regra = regraDoItem(system, linha), peca = regra?.peca;
    const info = { semEquipar: categoria === "consumivel", nota: AVISO_DA_CATEGORIA[categoria] ?? "", aviso: "", resumo: "", forjado: Boolean(receitaDaLinha(linha)) };
    if (tipoDeCarga(linha)) info.cargas = { pm: pmDoItem(linha), max: PM_DO_ITEM, recarrega: fontesDeRecarga(system, id).length > 0 };
    const magias = magiasDoItem(linha);
    if (magias.length) info.magias = magias.map((m) => ({ id: m.id, nome: m.nome, custo: m.diaria ? `${m.restam} de 3 hoje` : `${m.pm} PM`, texto: m.diaria ? `${m.nome}: ${m.restam} de 3 hoje` : `${m.nome}: ${m.pm} PM`, falta: m.diaria ? !linha.xitem_equipado || !m.restam : m.pm > pmDoItem(linha),
      dica: m.diaria ? "Ação de movimento; precisa estar equipado" : "Lançar com os PM do item" }));
    if (categoria === "varinha") info.semEquipar = !regra;
    if (regra) {
      const pendente = falta(linha, regra);
      if (peca?.escolhe) info.bases = basesPossiveis(peca.escolhe).map((n) => ({ valor: n, texto: n, marcada: n === peca.base }));
      if (regra.valores) info.valores = regra.valores.map((v) => ({ valor: v, texto: `+${v}`, marcada: v === escolhido(linha, regra) }));
      if (regra.atributo) info.atributos = Object.entries(ATRIBUTOS).map(([valor, texto]) => ({ valor, texto, marcada: valor === linha.xitem_atributo }));
      if (!pendente) {
        const { bonus, defesa } = numeros(system, linha, regra);
        const nome = (alvo) => NOME_DO_ALVO[alvo] ?? alvo;
        info.resumo = [...(peca ? [resumoDaPeca(linha, peca)] : []), ...(regra.poder ? resumoDoPoder(regra.poder) : []), ...bonus.map((e) => `${nome(e.alvo)} ${e.alvo === "Deslocamento" ? `+${e.valor}m` : sinal(e.valor)}${e.situacional ? ` (${e.nota})` : ""}`),
          ...defesa.map((d) => (d.grupo === "imune" ? `imune a ${d.tipo}` : d.grupo === "rd" ? `RD/Mágica ${d.valor}` : `RE ${d.valor} ${d.tipo === "todas" ? "a todas as energias" : d.tipo}`)),
          ...(regra.escalada ? ["escalada igual ao deslocamento de terra, com o cinturão ativado"] : [])].join("; ");
        if ((regra.bonus ?? []).some((e) => e.arcano) && !bonus.length) info.aviso = "Sem efeito: precisa de uma reserva de PM arcana.";
      }
      info.nota = categoria === "varinha" ? [AVISO_DA_CATEGORIA.varinha, regra.nota].filter(Boolean).join(" ") : regra.nota ?? "";
      if (linha.xitem_equipado && regra.bonus && jaEstaAMao(system, linha)) info.aviso = "Já está à mão em Modificadores (aba Parâmetros): apague aquela linha para valer esta.";
      if (peca && linha.xitem_equipado) {
        if (protecaoAMao(linha)) info.aviso = "Os números na ficha estão à mão: desmarque e marque Equipar para usar os do item.";
        const repetido = ataquesDaPeca(peca).map(([, r]) => r.nome ?? linha.xitem_nome).find((n) => ataqueAMao(system, n));
        if (repetido) info.aviso = `Já existe um ataque "${repetido}" à mão: apague-o, desmarque e marque Equipar para usar o do item.`;
      }
      if (pendente) info.aviso = peca ? (peca.escolhe === "armadura" ? "Escolha a armadura base." : "Escolha a arma base.") : regra.atributo ? "Escolha o valor e o atributo." : "Escolha o valor.";
      if (categoria === "cajado" && info.magias && !peca) info.nota = AVISO_DA_CATEGORIA.cajado;
    } else if (categoria === "acessorio") info.nota = A_MAO[chaveDoItem(linha)] ?? "Sem bônus fixo: use pela descrição.";
    if (linha.xitem_equipado && ocupaVaga(linha) && !dentroDoLimite(system, id)) info.aviso = `Sem efeito: já usa ${limiteDeItens(system)} itens mágicos.`;
    saida[id] = info;
  }
  return saida;
}
