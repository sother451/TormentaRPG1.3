/**
 * Aba Inventário: dinheiro, carga e vagas de item mágico no topo; "À mão" (o que se usa na mesa) e "Tudo".
 *
 * À mão entra sozinho o que está equipado, o que guarda PM (varinhas e cajados) e os consumíveis.
 * O visual, a busca e os filtros são os das abas Magias e Habilidades (ligarAbaDeMagias).
 */
import { FICHA } from "./campos.mjs";
import { calculadora } from "./artifice.mjs";
import { categoriaDoItem, itensDoInventario, limiteDeItens, ocupaVaga } from "./itens-magicos.mjs";

const numero = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const arredondar = (n) => Math.round(n * 100) / 100;
const porExtenso = (n) => String(arredondar(n)).replace(".", ",");
const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const semAcento = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const lerDados = (linha) => { try { return JSON.parse(linha.xitem_dados || "{}") ?? {}; } catch { return {}; } };

const GRUPOS = { arma: "Armas", protecao: "Armaduras e escudos", poder: "Varinhas, cajados e itens de poder", acessorio: "Acessórios mágicos", consumivel: "Consumíveis", outro: "Outros itens" };
const CONSUMIVEL_PELO_NOME = /^(po[cç][aã]o|po[cç][oõ]es|elixir|pergaminho|[oó]leo|ant[ií]doto)\b/i;

function grupoDoItem(linha) {
  if (linha.xitem_tipo === "itemMagico") {
    const c = categoriaDoItem(linha);
    return { arma: "arma", armadura: "protecao", escudo: "protecao", cajado: "poder", varinha: "poder", poder: "poder", consumivel: "consumivel" }[c] ?? (CONSUMIVEL_PELO_NOME.test(linha.xitem_nome) ? "consumivel" : "acessorio");
  }
  if (linha.xitem_tipo === "arma") return "arma";
  if (["armadura", "escudo"].includes(linha.xitem_tipo)) return "protecao";
  return CONSUMIVEL_PELO_NOME.test(String(linha.xitem_nome ?? "").trim()) ? "consumivel" : "outro";
}

/** "Arma", "Armadura forjada", "Cajado mágico", "Consumível"; "" para o resto. */
function tipoPorExtenso(linha, grupo, forjado) {
  const c = linha.xitem_tipo === "itemMagico" ? categoriaDoItem(linha) : linha.xitem_tipo;
  const base = { arma: "Arma", armadura: "Armadura", escudo: "Escudo", cajado: /^varinha/i.test(linha.xitem_nome) ? "Varinha" : "Cajado", varinha: "Varinha", poder: "Item de poder", acessorio: "Acessório" }[grupo === "consumivel" ? "" : c]
    ?? (grupo === "consumivel" ? "Consumível" : "");
  if (linha.xitem_tipo !== "itemMagico") return base;
  const a = ["Arma", "Armadura", "Varinha"].includes(base) ? "a" : "o";
  return `${base} ${forjado ? "forjad" : "mágic"}${a}`;
}

/** Arma, armadura e escudo comuns: os números que vão para a ficha ao equipar. */
function resumoComum(linha) {
  const d = lerDados(linha);
  if (linha.xitem_tipo === "arma" && d.xarma_dano) {
    const margem = numero(d.xarma_critico) || 20;
    return `${d.xarma_dano}, crítico ${margem < 20 ? `${margem}-20` : "20"}/x${numero(d.xarma_multiplicador) || 2}`;
  }
  if (linha.xitem_tipo === "armadura") return `CA ${sinal(numero(d.armadura_ca))}, Máx DES ${sinal(numero(d.armadura_max_des))}, penalidade ${numero(d.armadura_penalidade) ? sinal(numero(d.armadura_penalidade)) : 0}`;
  if (linha.xitem_tipo === "escudo") return `CA ${sinal(numero(d.escudo_ca))}, penalidade ${numero(d.escudo_penalidade) ? sinal(numero(d.escudo_penalidade)) : 0}`;
  return "";
}

const MOEDAS = [["ts", "T$"], ["tp", "TP"], ["to", "TO"], ["tl", "TL"]];

/** Dinheiro, carga e vagas de item mágico. */
function topo(fonte, ficha) {
  const total = arredondar(ficha.numero("peso_total")), livre = ficha.numero("carga"), maximo = ficha.numero("carga_max");
  const magicos = Object.values(fonte.rep_itens ?? {}).filter((l) => l.xitem_tipo === "itemMagico" && l.xitem_equipado && ocupaVaga(l)).length, limite = limiteDeItens(fonte);
  return {
    moedas: MOEDAS.map(([campo, rotulo]) => ({ campo: `system.${campo}`, rotulo, valor: fonte[campo] ?? 0 })),
    carga: { total: porExtenso(total), livre: porExtenso(livre), maximo: porExtenso(maximo), itens: porExtenso(ficha.numero("peso_inventario")), dinheiro: porExtenso(ficha.numero("peso_dinheiro")), temp: fonte.peso_temp ?? 0,
      parte: maximo > 0 ? Math.min(100, Math.round((total / maximo) * 100)) : 0, marca: maximo > 0 ? Math.min(100, Math.round((livre / maximo) * 100)) : 0, pesada: total > livre,
      aviso: total > maximo ? "Passou do máximo que você carrega." : total > livre ? "Carga pesada: seu deslocamento diminui 3m." : "" },
    vagas: { usadas: magicos, limite, cheio: magicos >= limite, passou: magicos > limite }
  };
}

/**
 * Contexto do template inventario.hbs.
 * @param {object} fonte  system do ator
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {{ui?: {lista?: string}, detalhes?: object}} opcoes
 */
export function abaDeInventario(fonte, ficha, { ui = {}, detalhes = {} } = {}) {
  const magicos = itensDoInventario(fonte), defs = FICHA.repetiveis.itens.salvos;
  const ataques = Object.entries(fonte.rep_arma ?? {}).sort(([, x], [, y]) => (x.ordem ?? 0) - (y.ordem ?? 0));
  const linhas = Object.entries(fonte.rep_itens ?? {}).sort(([, x], [, y]) => (x.ordem ?? 0) - (y.ordem ?? 0)).map(([id, linha]) => {
    const nome = String(linha.xitem_nome ?? "").trim(), info = magicos[id] ?? {}, grupo = grupoDoItem(linha);
    const campo = (chave) => `system.rep_itens.${id}.${chave}`;
    const qtd = numero(linha.xitem_qtd ?? defs.xitem_qtd.inicial), peso = numero(linha.xitem_peso), equipado = Boolean(linha.xitem_equipado);
    const equipavel = Boolean(linha.xitem_tipo) && linha.xitem_tipo !== "equipamento" && !info.semEquipar;
    const menus = [["xitem_base", "bases", "Peça base"], ["xitem_valor", "valores", "Valor"], ["xitem_atributo", "atributos", "Atributo"]]
      .filter(([, lista]) => info[lista]).map(([chave, lista, rotulo]) => ({ campo: campo(chave), rotulo, opcoes: info[lista], falta: !info[lista].some((o) => o.marcada) }));
    const usavel = ["consumivel", "outro"].includes(grupo);
    const resumo = info.resumo || resumoComum(linha), estado = equipado ? "Equipado" : equipavel ? "Guardado" : "";
    return {
      id, grupo: GRUPOS[grupo], nome: nome || "Sem nome", detalhe: tipoPorExtenso(linha, grupo, info.forjado),
      qtd, campoQtd: campo("xitem_qtd"), nenhum: qtd <= 0, varios: qtd !== 1, peso: porExtenso(qtd * peso), temPeso: qtd * peso > 0,
      equipado, equipavel, usavel, resumo, nota: info.nota ?? "", aviso: info.aviso ?? "", forjado: Boolean(info.forjado),
      menus, faltam: menus.filter((m) => m.falta), magias: info.magias ?? [],
      cargas: info.cargas ? { ...info.cargas, campo: campo("xitem_pm"), parte: Math.round((info.cargas.pm / info.cargas.max) * 100), pouco: info.cargas.pm <= info.cargas.max / 4 } : null,
      ataques: equipado ? ataques.filter(([, a]) => a.xarma_origem === id || String(a.xarma_origem ?? "").startsWith(`${id}#`)).map(([arma, a]) => ({ id: arma, nome: String(a.xarma_nome ?? "Ataque") })) : [],
      aMao: equipado || Boolean(info.cargas) || (grupo === "consumivel" && qtd > 0),
      texto: String(linha.xitem_descricao ?? "").trim(),
      editar: [{ campo: campo("xitem_nome"), rotulo: "Nome", valor: linha.xitem_nome ?? "", largo: true }, { campo: campo("xitem_qtd"), rotulo: "Quantidade", valor: qtd, numero: true }, { campo: campo("xitem_peso"), rotulo: "Peso de cada um (kg)", valor: peso, numero: true }],
      campoTexto: campo("xitem_descricao"),
      lendo: Boolean(detalhes[`inv-mao-${id}`]), aberta: Boolean(detalhes[`inv-${id}`] ?? !nome), editando: Boolean(detalhes[`inv-ed-${id}`] ?? !nome),
      busca: semAcento([nome, GRUPOS[grupo], resumo, linha.xitem_descricao, ...(info.magias ?? []).map((m) => m.texto)].join(" ")),
      filtros: { tipo: GRUPOS[grupo], estado }
    };
  });
  // Um botão Atacar só; com mais de um ataque, cada um com o nome dele
  for (const l of linhas) if (l.ataques.length === 1) l.ataques[0].rotulo = "Atacar";
  for (const l of linhas) for (const a of l.ataques) a.rotulo ??= a.nome;
  const agrupar = (lista) => Object.values(GRUPOS).map((rotulo) => ({ rotulo, linhas: lista.filter((l) => l.grupo === rotulo) })).filter((g) => g.linhas.length);
  const aMao = linhas.filter((l) => l.aMao);
  const filtros = Object.entries({ tipo: "Tipo", estado: "Equipado ou não" }).map(([chave, rotulo]) => ({ chave, rotulo,
    opcoes: [...new Set(linhas.map((l) => l.filtros[chave]).filter(Boolean))].map((v) => ({ v, t: v })) })).filter((f) => f.opcoes.length > 1);
  // Listas com os nomes da aba Magias (é o mesmo código que troca e filtra): preparadas = À mão, conhecidas = Tudo
  return { ...topo(fonte, ficha), lista: ui.lista ?? (aMao.length ? "preparadas" : "conhecidas"), filtros, calculadora: calculadora(fonte), calculando: Boolean(detalhes["inv-fabricar"]),
    aMao: { total: aMao.length, linhas: agrupar(aMao).flatMap((g) => g.linhas) }, tudo: { total: linhas.length, grupos: agrupar(linhas) } };
}
