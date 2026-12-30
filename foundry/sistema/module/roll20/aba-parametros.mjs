/**
 * Aba Parâmetros: faixa com PV, CA e resistências (as contas abrem num clique) e duas listas: Perícias e defesa, numa
 * tela só, e Modificadores. Só leitura dos dados; os campos editáveis são os mesmos da ficha do Roll20.
 * O visual, a busca e os filtros são os da aba Magias (ligarAbaDeMagias).
 */
import { temTalentoDeNecromante } from "./necromante.mjs";
import { escolherSemPressao } from "./ladino.mjs";
import { FICHA } from "./campos.mjs";
import { avaliarAritmetica } from "./motor.mjs";
import { ESPECIALIZAVEIS } from "./pericias.mjs";

const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";
const semAcento = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const emOrdem = (secao) => Object.entries(secao ?? {}).sort(([, x], [, y]) => (x.ordem ?? 0) - (y.ordem ?? 0));
const opcoes = (pares, atual) => pares.map(([v, t]) => ({ v, t, marcada: String(atual) === v }));

const SIGLAS = ["for", "des", "con", "int", "sab", "car"].map((a) => [`@{${a}_mod}`, a.toUpperCase()]);
const siglaDe = (ref) => SIGLAS.find(([v]) => v === ref)?.[1] ?? "";
const NIVEL_NA_CA = [["floor(@{nivel}/2)", "½ nível"], ["floor(@{nivel})", "nível inteiro"]];
const TIPOS_DE_ARMADURA = [["None", "Nenhum"], ["Leve", "Leve"], ["Média", "Média"], ["Pesada", "Pesada"]];

const PERICIAS = { acrobacia: "Acrobacia", adestrar_animais: "Adestrar Animais", atletismo: "Atletismo", atuacao: "Atuação", cavalgar: "Cavalgar", conhecimento: "Conhecimento", curar: "Curar", diplomacia: "Diplomacia",
  enganacao: "Enganação", furtividade: "Furtividade", identificar_magia: "Identificar Magia", iniciativa: "Iniciativa", intimidacao: "Intimidação", intuicao: "Intuição", jogatina: "Jogatina", ladinagem: "Ladinagem",
  meditacao: "Meditação", obter_informacao: "Obter Informação", oficio: "Ofício", percepcao: "Percepção", sobrevivencia: "Sobrevivência" };
const SO_TREINADAS = ["adestrar_animais", "conhecimento", "identificar_magia", "ladinagem"];
const COM_PENALIDADE = ["acrobacia", "atletismo", "furtividade", "ladinagem"];
const PLURAL = { atuacao: "Atuações", conhecimento: "Conhecimentos", oficio: "Ofícios" };
/** Especialidade usada sem treino por habilidade (Chave sônica, Conhecimentos de Bardo): não conta nas escolhas. */
const SEM_TREINO = { oficio: "usar:chave-sonica", conhecimento: "usar:conhecimento" };

/** Parâmetros dos Modificadores: valor guardado (como no Roll20, sem parte dos acentos) → nome na tela, por grupo. */
const ALVOS = {
  "Testes e atributos": ["Testes", "Habilidades", "FOR", "DES", "CON", "INT", "SAB", "CAR"],
  "Ataque e dano": ["Ataques", "Ataque CaC", "Ataque Dis", "Toques", "Toque CaC", "Toque Dis", "Danos", "Dano CaC", "Dano Dis", "Dano Magia", "Magia CD"],
  "Defesa e movimento": ["CA", "Resistencias", "Fortitude", "Reflexo", "Vontade", "Deslocamento"],
  "PV, PM e usos": ["PV", "PV/nivel", "PM", "Usos Diarios"],
  Perícias: ["Pericias", "Acrobacia", "Adestrar Animais", "Atletismo", "Atuaçao", "Cavalgar", "Conhecimento", "Curar", "Diplomacia", "Enganaçao", "Furtividade", "Identificar Magia", "Iniciativa", "Intimidaçao",
    "Intuiçao", "Jogatina", "Ladinagem", "Meditaçao", "Obter Informaçao", "Oficio", "Percepçao", "Sobrevivencia"]
};
const NOME_DO_ALVO = { Habilidades: "Atributos (todos)", Testes: "Testes (todos)", Ataques: "Ataques (todos)", "Ataque CaC": "Ataque corpo a corpo", "Ataque Dis": "Ataque à distância", Toques: "Toques (todos)", "Toque CaC": "Toque corpo a corpo",
  "Toque Dis": "Toque à distância", Danos: "Danos (todos)", "Dano CaC": "Dano corpo a corpo", "Dano Dis": "Dano à distância", "Dano Magia": "Dano de magia", "Magia CD": "CD das magias", Resistencias: "Resistências (todas)",
  "PV/nivel": "PV por nível", "Usos Diarios": "Usos diários", Pericias: "Perícias (todas)", Oficio: "Ofício", Sobrevivencia: "Sobrevivência" };
const nomeDoAlvo = (v) => NOME_DO_ALVO[v] ?? v.replace(/çao$/, "ção");
const SEM_ALVO = "Sem parâmetro";
const grupoDoAlvo = (v) => Object.keys(ALVOS).find((g) => ALVOS[g].includes(v)) ?? SEM_ALVO;

/** Parcelas de um valor *_outros, uma por modificador; o que não tiver origem conhecida vira "Outros". */
function parcelasDe(ficha, campo) {
  const lista = ficha.origensDe(campo).map((o) => ({ nome: o.nome, valor: o.valor }));
  const resto = ficha.numero(campo) - lista.reduce((s, p) => s + p.valor, 0);
  return resto ? [...lista, { nome: "Outros", valor: resto }] : lista;
}
const paraTela = (parcelas) => parcelas.filter((p) => p.valor).map((p) => ({ nome: p.nome, valor: p.base ? String(p.valor) : sinal(p.valor), perda: p.valor < 0 }));
const porExtenso = (parcelas) => paraTela(parcelas).map((p) => `${p.nome} ${p.valor}`).join("\n");

/**
 * Contexto do template parametros.hbs.
 * @param {object} fonte  system do ator
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {{ui?: {lista?: string}, detalhes?: object, pericias_dadas?: object, pericias_liberadas?: object, pericias_conta?: object, pericias_falham?: string}} opcoesDaAba
 */
export function abaDeParametros(fonte, ficha, { ui = {}, detalhes = {}, pericias_dadas: dadas = {}, pericias_liberadas: liberadas = {}, pericias_conta: conta = null, pericias_falham: falham = "" } = {}) {
  const salvo = (c) => fonte[c] ?? FICHA.salvos[c].inicial, n = (c) => ficha.numero(c), campo = (c) => `system.${c}`;
  const atributo = (c) => ({ campo: campo(c), opcoes: opcoes(SIGLAS, salvo(c)) });
  const temp = (c) => ({ campo: campo(c), valor: salvo(c) });
  const nivel = n("nivel"), meio = n("meio_nivel"), treino = n("pericia_treinada"), penalidade = n("armadura_penalidade_total");

  /* PV */
  const pv = Number(salvo("pv")) || 0, maximo = n("pv_max"), pvTemp = Number(salvo("pv_temp")) || 0, parte = maximo > 0 ? Math.max(0, Math.min(100, Math.round((pv / maximo) * 100))) : 0;
  const vida = { lich: temTalentoDeNecromante(fonte, "ritual-do-lich"), positiva: temTalentoDeNecromante(fonte, "protecao-positiva"), valor: pv, maximo, temp: pvTemp, tetoTemp: Math.floor(maximo / 2), parteTemp: maximo > 1 ? Math.max(0, Math.min(100, Math.round((pvTemp / Math.floor(maximo / 2)) * 100))) : 0, parte, pouco: maximo > 0 && pv <= maximo / 4, aberto: Boolean(detalhes["par-contas"]), nivel, classes: n("pv_formula_classes"), doAtributo: sinal(nivel * n("pv_formula_hab")), hab: { campo: campo("pv_formula_hab"), opcoes: opcoes([["0", "Nenhum"], ...SIGLAS], salvo("pv_formula_hab")) },
    parcelas: paraTela([...parcelasDe(ficha, "pvnivel_outros").map((p) => ({ nome: `${p.nome} × ${nivel}`, valor: p.valor * nivel })), ...parcelasDe(ficha, "pv_outros")]) };

  /* CA e resistências */
  const doisDoCampo = marcado(ficha.valor("ca_com_con")) ? "Constituição" : "Destreza";
  const defesas = [{ id: "ca", nome: "Classe de Armadura", curto: "CA", total: n("ca"),
    parcelas: paraTela([{ nome: "Base", valor: 10, base: true }, { nome: "Nível", valor: n("ca_base") }, { nome: "Armadura", valor: n("ca_armadura") }, { nome: "Escudo", valor: n("ca_escudo") }, { nome: doisDoCampo, valor: n("ca_des") },
      { nome: "Tamanho", valor: n("ca_tamanho") }, ...parcelasDe(ficha, "ca_outros"), { nome: "Temporário", valor: n("ca_temp") }]),
    escolha: { rotulo: "Soma", campo: campo("ca_base"), opcoes: opcoes(NIVEL_NA_CA, salvo("ca_base")) }, temp: temp("ca_temp") },
  ...[["fortitude", "Fortitude"], ["reflexo", "Reflexo"], ["vontade", "Vontade"]].map(([r, nome]) => ({ id: r, nome, curto: nome, total: sinal(n(r)), macro: `:${r}_save`,
    parcelas: paraTela([{ nome: "½ nível", valor: meio }, { nome: siglaDe(salvo(`${r}_mod`)) || "Atributo", valor: n(`${r}_mod`) }, ...parcelasDe(ficha, `${r}_outros`), { nome: "Temporário", valor: n(`${r}_temp`) }]),
    escolha: { rotulo: "Atributo", ...atributo(`${r}_mod`) }, temp: temp(`${r}_temp`) }))];

  for (const d of defesas) d.conta = d.parcelas.map((p) => `${p.nome} ${p.valor}`).join("\n");

  /* Perícias */
  const fixo = escolherSemPressao(fonte), escolhe = (nome) => (fixo?.vale(nome) ? fixo.valor : null);
  const lista = Object.entries(PERICIAS).map(([p, nome]) => {
    const treinada = marcado(salvo(`${p}_treinada`)), so = SO_TREINADAS.includes(p), pode = !so || treinada || Boolean(liberadas[p]);
    const outros = parcelasDe(ficha, `${p}_outros`);
    const parcelas = [{ nome: "½ nível", valor: meio }, { nome: siglaDe(salvo(`${p}_hab`)) || "Atributo", valor: n(`${p}_hab`) }, { nome: "Treinada", valor: treinada ? treino : 0 },
      { nome: "Conhecimento como treinado", valor: p === "conhecimento" && !treinada ? n("conhecimento_geral") : 0 }, { nome: "Penalidade de armadura", valor: COM_PENALIDADE.includes(p) ? penalidade : 0 },
      { nome: "Tamanho", valor: p === "furtividade" ? n("furtividade_tamanho") : 0 }, ...outros, { nome: "Temporário", valor: n(`${p}_temp`) }];
    return { id: p, nome, fixo: pode ? escolhe(nome) : null, macro: `:teste_${p}`, treinada, dada: dadas[p] ?? "", so: so && !treinada && !pode, penal: COM_PENALIDADE.includes(p), campo: campo(`${p}_treinada`),
      total: n(p), bonus: pode ? sinal(n(p)) : "—", conta: porExtenso(parcelas), hab: atributo(`${p}_hab`), outros: n(`${p}_outros`) ? sinal(n(`${p}_outros`)) : "", outrosPerda: n(`${p}_outros`) < 0, deOnde: porExtenso(outros), temp: temp(`${p}_temp`) };
  });
  const especialidades = ESPECIALIZAVEIS.map((p) => {
    const base = marcado(salvo(`${p}_treinada`)), macro = Object.keys(FICHA.macros).find((k) => k.startsWith(`${p}:`));
    const formula = /\[\[\s*1d20\s*\+(.*)\]\]/s.exec(FICHA.macros[macro])[1];
    return { secao: p, nome: PLURAL[p], base, macro, linhas: emOrdem(fonte[`rep_${p}`]).map(([id, l]) => {
      const x = (c) => `system.rep_${p}.${id}.x${p}_${c}`, origem = String(l[`x${p}_origem`] ?? ""), semTreino = Boolean(origem) && origem === SEM_TREINO[p];
      const treinada = l[`x${p}_treinada`] === undefined || marcado(l[`x${p}_treinada`]), nome = String(l[`x${p}_nome`] ?? "");
      let bonus = "";
      try { bonus = sinal(avaliarAritmetica(ficha.expandir(formula, ficha.linha(p, id), { numerico: true }))); } catch { /* extra escrito por extenso: só a rolagem mostra */ }
      return { id, nome, fixo: escolhe(`${PERICIAS[p]} (${nome})`), extra: l[`x${p}_valor`] ?? "", bonus, origem, travada: Boolean(origem), marcada: semTreino ? false : origem ? true : treinada, mostraCaixa: Boolean(origem) || base,
        dica: semTreino ? "Você usa sem ser treinado: não conta nas escolhas" : origem ? "Dada pela classe: não conta nas escolhas" : "Treinada nesta especialidade (conta como uma perícia)",
        pode: !SO_TREINADAS.includes(p) || treinada || Boolean(liberadas[p]), campos: { nome: x("nome"), extra: x("valor"), treinada: x("treinada") } };
    }) };
  });

  /* Modificadores */
  const fontes = FICHA.repetiveis.mods.salvos.xmod_fonte.opcoes.map((f) => [f, f || "Outra"]);
  const mods = emOrdem(fonte.rep_mods).map(([id, l]) => {
    const calculada = ficha.linha("mods", id), total = Number(calculada?.script.xmod_total) || 0, coberto = String(calculada?.script.xmod_coberto ?? "");
    const x = (c) => `system.rep_mods.${id}.${c}`, tipo = String(l.xmod_tipo ?? "Nenhum"), origem = String(l.xmod_origem ?? ""), ligado = marcado(l.xmod_equip), cond = origem.startsWith("cond:"), auto = Boolean(origem);
    const extra = Number(l.xmod_extra) || 0, nomeFonte = String(l.xmod_fonte ?? "") || "Outra", nome = String(l.xmod_nome ?? ""), estado = !ligado ? "Desligado" : coberto ? "Não soma" : "Somando";
    return { id, grupo: grupoDoAlvo(tipo), nome, ligado, auto, cond, coberto, soma: ligado && !coberto, total: sinal(total), perda: total < 0, extra, fonte: nomeFonte, comAtributo: siglaDe(l.xmod_habilidade),
      dica: coberto && ligado ? `Não soma: ${coberto} é da mesma fonte e é maior.` : cond ? "Criado pela condição do token: sai quando a condição sai." : auto ? "Criado pelo talento, pela raça ou pelo item: o valor acompanha a ficha." : "",
      campos: { equip: x("xmod_equip"), tipo: x("xmod_tipo"), nome: x("xmod_nome"), fonte: x("xmod_fonte"), hab: x("xmod_habilidade"), extra: x("xmod_extra") },
      nenhum: grupoDoAlvo(tipo) === SEM_ALVO, alvos: Object.entries(ALVOS).map(([rotulo, valores]) => ({ rotulo, opcoes: opcoes(valores.map((v) => [v, nomeDoAlvo(v)]), tipo) })),
      fontes: opcoes(fontes, String(l.xmod_fonte ?? "")), habs: opcoes([["0", "—"], ...SIGLAS], String(l.xmod_habilidade ?? "0")),
      busca: semAcento([nome, nomeDoAlvo(tipo), nomeFonte].join(" ")), filtros: { estado, fonte: nomeFonte, quem: cond ? "Condição" : auto ? "Automático" : "À mão" } };
  });
  const filtros = Object.entries({ estado: "Estado", fonte: "Fonte", quem: "Criado por" }).map(([chave, rotulo]) => ({ chave, rotulo, opcoes: [...new Set(mods.map((m) => m.filtros[chave]))].map((v) => ({ v, t: v })) })).filter((f) => f.opcoes.length > 1);

  const num = (c, extra) => ({ campo: campo(c), valor: salvo(c), ...extra });
  return {
    lista: ui.lista || "preparadas", vida, defesas, pericias: lista, especialidades, conta, falham,
    protecao: { resumo: String(ficha.valor("armadura_resumo") ?? ""), linhas: [
      { rotulo: "Armadura", equip: { campo: campo("armadura_equipado"), marcada: marcado(salvo("armadura_equipado")) }, nome: num("armadura"), ca: num("armadura_ca"), maxDes: num("armadura_max_des"), penalidade: num("armadura_penalidade"), tipo: { campo: campo("armadura_type"), opcoes: opcoes(TIPOS_DE_ARMADURA, salvo("armadura_type")) } },
      { rotulo: "Escudo", equip: { campo: campo("escudo_equip"), marcada: marcado(salvo("escudo_equip")) }, nome: num("escudo"), ca: num("escudo_ca"), penalidade: num("escudo_penalidade") }] },
    mods: { total: mods.length, grupos: [SEM_ALVO, ...Object.keys(ALVOS)].map((rotulo) => ({ rotulo, linhas: mods.filter((m) => m.grupo === rotulo) })).filter((g) => g.linhas.length) }, filtros
  };
}
