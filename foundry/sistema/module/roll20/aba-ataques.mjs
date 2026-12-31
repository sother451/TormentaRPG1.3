/**
 * Aba Ataques: faixa com os quatro ataques (as contas abrem num clique) e um cartão por arma, com ataque, dano e crítico
 * já somados: os mesmos números que a rolagem usa (macro.mjs → macroDeArma). Só leitura dos dados.
 * O visual é o das abas Parâmetros (faixa) e Magias (cartões).
 */
import { contaDoGeomante } from "./geomante.mjs";
import { quadroDoNumeromante } from "./numeromante.mjs";
import { acuidadeDaArma, bonusDeArma } from "./bonus-talentos.mjs";
import { quadroDaFuria } from "./barbaro.mjs";
import { FICHA } from "./campos.mjs";
import { maisDados, quadroDeCombate } from "./guerreiro.mjs";
import { usoDaOpcao } from "./opcoes-de-classe.mjs";
import { ehAncestral, quadroDoSamurai } from "./samurai.mjs";
import { ataquesPorTurno, podeUsarNaForma, serveNaOutraMao } from "./ataques-por-turno.mjs";
import { defendendo, quadroDoMonge } from "./monge.mjs";
import { quadroDoLadino } from "./ladino.mjs";
import { quadroDoCavaleiro } from "./cavaleiro.mjs";
import { totalDeAtuacao } from "./bardo.mjs";
import { ehSagrada, nivelDeCruzado, quadroDoCruzado } from "./cruzado.mjs";
import { caixasDoArtifice, cicloDoFrasco, quadroDoArtifice } from "./artifice.mjs";
import { contaDoAutomato, modoNoArtifice } from "./automato.mjs";
import { curasAte } from "./forja.mjs";
import { quadroDoPaladino } from "./paladino.mjs";
import { quadroDoClerigo } from "./clerigo.mjs";
import { quadroDoCronomante } from "./cronomante.mjs";
import { ehFoice, quadroDoNecromante } from "./necromante.mjs";
import { quadroDaForma } from "./metamorfo.mjs";
import { quadroDoRanger } from "./ranger.mjs";
import { armasDeShuriken, linhaDosTruques, quadroDoNinja } from "./ninja.mjs";

/** Nomes do que entra no próximo Atacar desta arma: golpes e técnicas preparados, investida e grito. */
const comGolpes = (bonus) => [...bonus.golpes, ...bonus.tecnicas, ...bonus.ensinamentos, bonus.grito, bonus.furtivo].filter(Boolean).map((g) => g.nome);

const sinal = (n) => (n < 0 ? `−${-n}` : `+${n}`);
const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";
const opcoes = (pares, atual) => pares.map(([v, t]) => ({ v, t, marcada: String(atual) === v }));
const SIGLAS = ["for", "des", "con", "int", "sab", "car"].map((a) => [`@{${a}_mod}`, a.toUpperCase()]);
const siglaDe = (ref) => SIGLAS.find(([v]) => v === ref)?.[1] ?? "";
const CAC = "@{ataque_cac}", DIS = "@{ataque_dis}";
const TIPOS = [[CAC, "Corpo a corpo"], [DIS, "À distância"], ["0", "Nenhum"]];
const TALENTOS = { xarma_especializada: "Especialização em Arma", xarma_mestre: "Mestre em Arma", xarma_racial: "Arma racial", xarma_treinamento: "Treinamento de Armas", xarma_secundaria: "Arma secundária", xarma_atuacao: "Atacar com Atuação" };
const ATAQUES = [["ataque_cac", "Corpo a corpo", ":melee_attack_roll"], ["ataque_dis", "À distância", ":ranged_attack_roll"], ["toque_cac", "Toque", ":melee_attack_roll_2"], ["toque_dis", "Toque à distância", ":melee_attack_roll_3"]];
const SALVOS = FICHA.repetiveis.arma.salvos;

/** Parcelas de um valor *_outros, uma por modificador; o que não tiver origem conhecida vira "Outros". */
function parcelasDe(ficha, campo) {
  const lista = ficha.origensDe(campo).map((o) => ({ nome: o.nome, valor: o.valor })), resto = ficha.numero(campo) - lista.reduce((s, p) => s + p.valor, 0);
  return resto ? [...lista, { nome: "Outros", valor: resto }] : lista;
}
const paraTela = (parcelas) => parcelas.filter((p) => p.valor).map((p) => ({ nome: p.nome, valor: sinal(p.valor), perda: p.valor < 0 }));
const somar = (parcelas) => parcelas.reduce((s, p) => s + p.valor, 0);
const porExtenso = (parcelas) => paraTela(parcelas).map((p) => `${p.nome} ${p.valor}`).join("\n");

/** Parcelas de um dos quatro ataques; `hab` troca a habilidade (Acuidade com Destreza). */
function parcelasDoAtaque(fonte, ficha, a, hab = null) {
  // Instrumentos Mortais: { nome, valor } da Inteligência, a própria ou a de quem usou Kyudan
  const ref = (typeof hab === "string" ? hab : null) ?? fonte[`${a}_mod`] ?? FICHA.salvos[`${a}_mod`].inicial, pronta = hab && typeof hab === "object" ? hab : null;
  return [{ nome: "Nível", valor: ficha.numero("nivel") }, pronta ? { nome: pronta.nome, valor: pronta.valor } : { nome: siglaDe(ref) || "Atributo", valor: siglaDe(ref) ? ficha.numero(ref.slice(2, -1)) : 0 },
    { nome: "Tamanho", valor: ficha.numero("tamanho") }, ...parcelasDe(ficha, `${a}_outros`), { nome: "Temporário", valor: ficha.numero(`${a}_temp`) }];
}

/** "1d8+1" → ["1d8", 1]: o número fixo do dado entra na soma do cartão. "0d0+0" (arma nova) → ["", 0]. */
function dadoEFixo(texto) {
  const t = String(texto ?? "").replace(/\s+/g, "") || "0", [, dado, fixo] = /^(\d*d\d+)?([+-]?\d+)?$/i.exec(t) ?? [null, t, 0];
  return [/^0*d|d0+$/i.test(dado ?? "") ? "" : dado ?? "", Number(fixo) || 0];
}

function cartaoDaArma(fonte, ficha, id, linha, detalhes) {
  const l = { ...Object.fromEntries(Object.entries(SALVOS).map(([k, d]) => [k, d.inicial])), ...linha }, x = (c) => `system.rep_arma.${id}.${c}`;
  const bonus = bonusDeArma(fonte, l, (h) => ficha.numero(`${h}_mod`), { pvMax: ficha.numero("pv_max") }), acuidade = acuidadeDaArma(fonte, l), distancia = l.xarma_tipo === DIS, cac = l.xarma_tipo === CAC;
  const partes = (campo) => bonus.partes.filter((p) => p[campo]).map((p) => ({ nome: p.nome, valor: p[campo] }));
  const ataque = bonus.atuacao ? [{ nome: "Atuação", valor: totalDeAtuacao(fonte, ficha) }] : [...(cac || distancia ? parcelasDoAtaque(fonte, ficha, cac ? "ataque_cac" : "ataque_dis", bonus.trocaHab ?? (acuidade.comDestreza ? "@{des_mod}" : bonus.foco ? "@{sab_mod}" : null)) : []), { nome: "Bônus da arma", valor: Number(l.xarma_ataque) || 0 }, ...partes("ataque")];
  const sigla = bonus.intNoDano && siglaDe(l.xarma_habilidade) ? "INT" : bonus.foco && l.xarma_habilidade === "@{des_mod}" ? "SAB" : siglaDe(l.xarma_habilidade);
  const [daArma, doDado] = dadoEFixo(bonus.dado || l.xarma_dano), dado = maisDados(daArma, bonus.dados.reduce((s, [, n]) => s + n, 0));
  const dano = [{ nome: "Dano da arma", valor: doDado }, { nome: "½ nível", valor: ficha.numero("meio_nivel") }, { nome: sigla, valor: sigla ? ficha.numero(`${sigla.toLowerCase()}_mod`) : 0 }, ...parcelasDe(ficha, distancia ? "dano_dis_outros" : cac ? "dano_cac_outros" : "danos_outros"), ...partes("dano")];
  const critico = Number(bonus.sagrada?.critico ?? l.xarma_critico) || 20, margem = bonus.margem ? Math.max(2, critico - bonus.margem) : critico, fixo = somar(dano);
  const extra = String(l.xarma_extra ?? "").trim(), nome = String(l.xarma_nome ?? "").trim(), macro = String(l.macro_texto ?? "").trim();
  const talentos = Object.entries(TALENTOS).filter(([c]) => bonus.disponiveis[c]).map(([c, rotulo]) => ({ campo: x(c), rotulo, marcada: marcado(l[c]), auto: bonus.peloGrupo[c] ? bonus.grupo : "" }));
  const chaveConta = `atq-conta-${id}`, chaveEditar = `atq-ed-${id}`;
  return { id, nome: nome || "Arma sem nome", tipo: distancia ? "À distância" : cac ? "Corpo a corpo" : "Sem tipo", ataque: sinal(somar(ataque)), dano: dado ? `${dado}${fixo ? sinal(fixo) : ""}` : String(fixo),
    critico: `${margem < 20 ? `${margem}-20` : "20"}/x${(Number(bonus.sagrada?.multiplicador ?? l.xarma_multiplicador) || 1) + bonus.mult}`, contaDoAtaque: porExtenso(ataque), contaDoDano: porExtenso(dano), parcelas: { ataque: paraTela(ataque), dano: paraTela(dano) },
    extras: [...(extra && extra !== "0" ? [extra] : []), ...bonus.extras.map(([n, v]) => `${String(v).replace(/r1$/, "")} de ${n}`)].join(" + "),
    fontes: bonus.fontes.join(", "), nota: bonus.magica?.nota ?? "", formas: bonus.magica?.formas ? { campo: x("xarma_forma"), opcoes: bonus.magica.formas } : null,
    situacoes: (bonus.magica?.situacoes ?? []).map((s) => ({ ...s, campo: x(s.campo) })), municao: distancia ? { campo: x("xarma_municao"), valor: l.xarma_municao } : null, ancestral: ehAncestral(l), desarmado: l.xarma_origem === "desarmado", doInventario: Boolean(l.xarma_origem) && !/^(raca:|forma:|ancestral:|tumulo:|desarmado$)/.test(l.xarma_origem), tumulos: ehFoice(l),
    sagrada: nivelDeCruzado(fonte) ? { marcada: ehSagrada(fonte, l), canaliza: bonus.canaliza } : null, doArtifice: caixasDoArtifice(fonte, l).map((c) => ({ ...c, campo: x(c.campo) })), talentos, falta: ((l2) => l2.length > 0 && !l2.some((t) => t.marcada || t.auto))(talentos.filter((t) => !/xarma_(secundaria|atuacao)$/.test(t.campo))), golpe: comGolpes(bonus).join(" + "), noBotao: comGolpes(bonus).length > 1 ? `${comGolpes(bonus).length} ${bonus.tecnicas.length || bonus.ensinamentos.length ? "preparados" : "golpes"}` : comGolpes(bonus)[0] ?? "", golpesFora: bonus.golpesFora.map((g) => `${g.nome} (pede ${g.com})`).join(", "),
    acuidade: acuidade.cac ? { ...acuidade, campo: x("xarma_acuidade"), marcada: marcado(l.xarma_acuidade), campoHab: x("xarma_hab_ataque") } : null,
    macroPropria: Boolean(macro) && macro !== SALVOS.macro_texto.inicial.trim(), chaveConta, contaAberta: Boolean(detalhes[chaveConta]), chaveEditar, editando: detalhes[chaveEditar] ?? (!nome || (nome === SALVOS.xarma_nome.inicial && l.xarma_dano === SALVOS.xarma_dano.inicial)), // arma nova abre pronta para preencher
    editar: { nome: x("xarma_nome"), nomeValor: nome, ataque: x("xarma_ataque"), ataqueValor: l.xarma_ataque, tipo: { campo: x("xarma_tipo"), opcoes: opcoes(TIPOS, l.xarma_tipo) }, dano: x("xarma_dano"), danoValor: l.xarma_dano,
      hab: { campo: x("xarma_habilidade"), opcoes: opcoes([["0", "Nenhuma"], ...SIGLAS], l.xarma_habilidade) }, critico: x("xarma_critico"), criticoValor: l.xarma_critico, mult: x("xarma_multiplicador"), multValor: l.xarma_multiplicador,
      extra: x("xarma_extra"), extraValor: l.xarma_extra, macro: x("macro_texto"), macroValor: l.macro_texto } };
}

/** O bônus das magias conhecidas que pedem este toque, já calculado pela aba Magias ("+13", ou "+13 a +15" se variam). */
function toqueDasMagias(magias, nome) {
  const lista = (magias?.conhecidas.grupos ?? []).flatMap((g) => g.magias).flatMap((m) => m.ataques.filter((a) => a.nome === nome).map((a) => ({ magia: m.nome, bonus: a.bonus })));
  if (!lista.length) return null;
  const valores = [...new Set(lista.map((l) => l.bonus))].sort((a, b) => Number(a.replace("−", "-")) - Number(b.replace("−", "-")));
  return { valor: valores.length > 1 ? `${valores[0]} a ${valores.at(-1)}` : valores[0], dica: ["As magias usam o atributo do conjurador:", ...lista.map((l) => `${l.magia} ${l.bonus}`)].join("\n") };
}

/** Contexto do template ataques.hbs. `magias` é o contexto da aba Magias. */
export function abaDeAtaques(fonte, ficha, { detalhes = {}, magias = null, catalogo = null, emCombate = false } = {}) {
  const ataques = ATAQUES.map(([a, nome, macro]) => {
    const parcelas = parcelasDoAtaque(fonte, ficha, a);
    // Os toques têm os campos do formulário na aba Magias; aqui, a cópia salva sozinha (data-campo)
    return { id: a, nome, macro, total: sinal(ficha.numero(a)), conta: porExtenso(parcelas), parcelas: paraTela(parcelas), copia: a.startsWith("toque"), magias: toqueDasMagias(magias, nome),
      hab: { campo: `system.${a}_mod`, opcoes: opcoes([["0", "Nenhum"], ...SIGLAS], fonte[`${a}_mod`] ?? FICHA.salvos[`${a}_mod`].inicial) }, temp: { campo: `system.${a}_temp`, valor: fonte[`${a}_temp`] ?? FICHA.salvos[`${a}_temp`].inicial } };
  });
  const todas = Object.entries(fonte.rep_arma ?? {}).sort(([, a], [, b]) => (a.ordem ?? 0) - (b.ordem ?? 0));
  const armas = todas.filter(([, l]) => podeUsarNaForma(fonte, l)).map(([id, l]) => cartaoDaArma(fonte, ficha, id, l, detalhes)), absorvidas = todas.filter(([, l]) => !podeUsarNaForma(fonte, l)).map(([, l]) => l.xarma_nome || "Arma sem nome").join(", ");
  const uso = (id) => usoDaOpcao(fonte, id, catalogo);
  const ladino = quadroDoLadino(fonte), monge = quadroDoMonge(fonte), furia = quadroDaFuria(fonte, uso), combate = quadroDeCombate(fonte, uso), samurai = quadroDoSamurai(fonte, uso, armas), guarda = defendendo(fonte);
  const truques = linhaDosTruques(fonte), ninja = quadroDoNinja(fonte, { armas: armasDeShuriken(fonte), maximo: truques ? ficha.numero("max_usos", ficha.linha("talento", truques[0])) : 0 });
  const sab = ficha.numero("sab_mod"), ranger = quadroDoRanger(fonte, { sab }), cavaleiro = quadroDoCavaleiro(fonte, { car: ficha.numero("car_mod"), carisma: ficha.numero("car") });
  const clerigo = quadroDoClerigo(fonte, { sab, meioNivel: ficha.numero("meio_nivel"), pvMax: ficha.numero("pv_max") });
  const paladino = quadroDoPaladino(fonte, { car: ficha.numero("car_mod"), meio: ficha.numero("meio_nivel"), guarda });
  const cruzado = quadroDoCruzado(fonte, { sab, meio: ficha.numero("meio_nivel"), pv: Number(fonte.pv) || 0 });
  const artifice = quadroDoArtifice(fonte, { int: ficha.numero("int_mod"), curas: curasAte(cicloDoFrasco(fonte)), vestido: modoNoArtifice(fonte)?.modo === "armadura" });
  const druida = quadroDaForma(fonte, { sab, con: ficha.numero("con_mod"), meioNivel: ficha.numero("meio_nivel") });
  const necromante = quadroDoNecromante(fonte, { int: ficha.numero("int_mod"), meioNivel: ficha.numero("meio_nivel"), pvMax: ficha.numero("pv_max") });
  const numeromante = quadroDoNumeromante(fonte, { pvMax: ficha.numero("pv_max") });
  const cronomante = quadroDoCronomante(fonte, { int: ficha.numero("int_mod"), pvMax: ficha.numero("pv_max") });
  const turno = { ...ataquesPorTurno(fonte, ficha.numero("bba")), defendendo: guarda, emCombate,
    // Fora do combate do Foundry a rodada se conta à mão
    passar: !emCombate && Boolean(magias?.ativas?.passar || guarda || furia?.ativa || samurai?.contam || monge?.conta || ladino?.conta || ninja?.conta || ranger?.conta || cavaleiro?.conta || clerigo?.conta || paladino?.conta || cruzado?.conta || contaDoAutomato(fonte) || druida?.conta || necromante?.conta || cronomante?.conta || numeromante?.conta || contaDoGeomante(fonte) || combate?.bloqueio || combate?.investida), fim: !emCombate && Boolean(monge?.emCombate || ladino?.emCombate || ninja?.emCombate || ranger?.emCombate || cavaleiro?.emCombate || clerigo?.emCombate || necromante?.conta || cronomante?.emCombate || numeromante?.emCombate || contaDoGeomante(fonte) || combate?.maquina?.trocas) };
  const soDado = turno.variantes.some((v) => v.soDado);
  for (const a of armas) a.outraMao = soDado && serveNaOutraMao(fonte, fonte.rep_arma[a.id]);
  const abertas = Object.fromEntries(["golpes", "gritos", "tecnicas", "samurai", "ensinamentos", "monge", "ladino", "ninja", "ninja-hab", "presas", "ranger-hab", "orgulhos", "cav-hab", "cav-aliados", "cle-hab", "pal-hab", "cru-hab", "dru-formas", "dru-hab", "dru-ins", "nec-hab", "cro-hab", "num-hab"].map((k) => [k, Boolean(detalhes[`atq-${k}`])]));
  return { ataques, armas, turno, ladino, ninja, ranger, cavaleiro, clerigo, paladino, cruzado, artifice, druida, necromante, cronomante, numeromante, absorvidas, monge, furia, combate, samurai, abertas, contasAbertas: Boolean(detalhes["atq-contas"]) };
}
