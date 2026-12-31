/**
 * Magias ativas: o que está durando e o que ocupa a concentração (site: Regras de magia, Concentração).
 * - Uma magia de concentração por vez, sem gastar ação; magias de nível 0 também contam.
 * - Ao sofrer dano ou manobra: Vontade CD 10 + 2 × ciclo ou ela se encerra. A ficha só mostra a CD; quem rola é o jogador.
 * - Infusões do Artífice não são concentração e usam a duração original.
 * - Vagas a mais: Dupla Concentração (qualquer magia, um teste para cada) e, das habilidades de classe, Controle de Grupo (Lentidão e Velocidade), Santuário Ancestral
 *   (só beneficia você) e Dualidade dos Elementos (só o Servo Elemental).
 * A lista fica no campo magias_ativas (JSON): { id, linha, base, nome, ciclo, passos, duracao, rodadas, conc, vaga, sobra } e o que
 * os bônus precisam (bonus-de-magias.mjs): mim, arma, escolha, pv...
 * alvos = aliados que também recebem; de = quem lançou, na cópia que o aliado recebe (magias-recebidas.mjs).
 * rodadas = quantas faltam (null = a ficha não conta). Puro (testável em Node).
 */
import { dadosDaMagia } from "./ajustes-de-magia.mjs";
import { partesDoTexto } from "./chat-da-magia.mjs";
import { resumoDaMagia } from "./bonus-de-magias.mjs";
import { inteiro } from "./motor.mjs";
import { vinculoDoDruida } from "./druida.mjs";
import { slug } from "./texto.mjs";

/** Uma rodada tem seis segundos (site): 10 rodadas por minuto. */
const RODADAS = { turno: 1, rodada: 1, minuto: 10 };
/** Acima disto (1 hora, 1 dia) contar rodadas não ajuda: a magia fica na lista até o jogador encerrar. */
const MAXIMO = 100;

/** "Concentração, até 10 minutos (D)" → { texto, conc, rodadas, dado, sobra, dias }; null = não fica ativa (instantânea, permanente, "veja texto"). */
export function lerDuracao(texto) {
  const t = String(texto ?? "").trim();
  const conc = /^concentra/i.test(t);
  if (!t || (!conc && /^(instant|permanente|veja|especial|igual|decidida)/i.test(t))) return null;
  // "Concentração + 1 minuto, até 1 hora": a sobra vale depois que a concentração acaba
  const depois = conc ? /concentração\s*(?:\+|mais)\s*(\d+)\s*(rodada|minuto)s?/i.exec(t) : null;
  const resto = depois ? t.replace(depois[0], "") : t;
  const achado = /(\d+d\d+(?:\s*\+\s*\d+)?|\d+)\s*(turno|rodada|minuto|hora|dia|semana|m[êe]s|mes|ano)/i.exec(resto);
  if (!achado && !conc) return null;
  const unidade = achado ? RODADAS[slug(achado[2])] ?? 0 : 0, dado = achado && /d/.test(achado[1]) && unidade ? achado[1].replace(/\s/g, "") : "";
  const total = unidade && !dado ? Number(achado[1]) * unidade : 0;
  return { texto: t, conc, rodadas: total && total <= MAXIMO ? total : null, dado, unidade,
    sobra: depois ? Number(depois[1]) * RODADAS[slug(depois[2])] : 0, dias: Boolean(achado && /^(dia|semana|m[êe]s|ano)/i.test(achado[2])) };
}

/** Duração e ciclo do que foi lançado: a versão mais forte pode trocar os dois. */
export function oQueFoiLancado(linha, ciclo, versao = null, opcoes = []) {
  const d = dadosDaMagia(linha, ciclo), semLista = (n) => String(n ?? "").replace(/ \((?:Arcana|Divina)\)$/i, "");
  const nome = semLista(versao?.nome) || d.nome;
  const texto = versao ? partesDoTexto(linha).versoes.find((v) => v.nome === nome)?.texto ?? "" : "";
  const propria = /^Duração: (.+)$/m.exec(texto)?.[1] ?? /Duração: (.+)$/.exec(versao?.efeito ?? "")?.[1]
    ?? (versao && nome !== d.nome ? /Da versão II em diante, a duração é (.+?)\.?$/m.exec(String(linha.xmagias_descricao ?? ""))?.[1] : undefined);
  const original = propria ? /^Duração original: (.+)$/m.exec(texto)?.[1] ?? propria : d.duracaoOriginal;
  // Aprimorar sem nome próprio ("aprimorada 2×") continua no ciclo da magia
  const niveis = versao && nome !== d.nome ? opcoes.filter((o) => semLista(o.nome) === nome).map((o) => o.pm) : [];
  return { nome, base: d.nome, passos: inteiro(/^aprimorada (\d+)×$/.exec(versao?.efeito ?? "")?.[1]), duracao: propria ?? d.duracao, original, ciclo: niveis.length ? Math.min(...niveis) : inteiro(ciclo), pessoal: /^pessoal$/i.test(d.alcance) && !/ em massa$/i.test(nome) };
}

const temTalento = (system, nome) => Object.values(system.rep_talento ?? {}).some((t) => slug(t.nome) === slug(nome));
const temClasse = (system, nome) => Object.values(system.rep_class ?? {}).some((c) => slug(c.xclass_nome) === slug(nome) && inteiro(c.xclasse_nivel) > 0);

/** Vagas a mais que só servem para algumas magias. `serve` = a ficha sabe dizer; sem ele, quem lança escolhe. */
const LIMITADAS = [
  { id: "controle", nome: "Controle de Grupo", serve: (nome) => ["lentidao", "velocidade"].includes(slug(nome)) },
  { id: "santuario", nome: "Santuário Ancestral", quando: "só beneficia você", vale: (system) => vinculoDoDruida(system) === "divindade" },
  { id: "dualidade", nome: "Dualidade dos Elementos", quando: "só beneficia o Servo Elemental", serve: (nome, a) => Boolean(a?.servo) }
];

export const vagasDeConcentracao = (system) => ({
  gerais: 1 + (temTalento(system, "Dupla Concentração") ? 1 : 0),
  limitadas: LIMITADAS.filter((v) => temTalento(system, v.nome) && (v.vale?.(system) ?? true))
});

/**
 * Magia pronta para entrar na lista; null = não fica ativa.
 * @param {{infusao?: boolean, estendida?: boolean}} como
 */
export function novaMagiaAtiva(system, id, linha, lancada, { infusao = false, estendida = false } = {}) {
  // Conjurador Rubro: Momento de Tormenta dura 3 rodadas e deixa de ser concentração
  const rubro = slug(lancada.nome) === "momento-de-tormenta" && temClasse(system, "Bruxa da Tormenta");
  const d = lerDuracao(rubro ? "3 rodadas (D)" : infusao ? lancada.original : lancada.duracao);
  if (!d) return null;
  const vezes = estendida ? 2 : 1;
  return { linha: id, base: lancada.base, nome: lancada.nome, passos: lancada.passos, ciclo: lancada.ciclo, duracao: d.texto, rodadas: d.rodadas === null ? null : d.rodadas * vezes, conc: d.conc, vaga: "",
    sobra: d.sobra, ...(d.dado ? { dado: d.dado, vezes: d.unidade * vezes } : {}), ...(estendida ? { estendida } : {}), ...(d.dias ? { dias: true } : {}), ...(lancada.pessoal ? { pessoal: true } : {}) };
}

/**
 * Onde a magia nova entra: { vaga, sai: [ids que ela substitui] } ou { cheia: true, ocupam, limitadas } quando é preciso escolher.
 * Lançar de novo a mesma magia renova a que já estava, se não houver vaga livre ou se ela for pessoal.
 */
export function encaixar(system, ativas, nova) {
  const mesma = ativas.filter((a) => a.linha === nova.linha && a.nome === nova.nome && Boolean(a.servo) === Boolean(nova.servo));
  if (nova.pessoal && mesma.length) return { vaga: mesma[0].vaga ?? "", sai: mesma.map((a) => a.id) };
  if (!nova.conc) return { vaga: "", sai: [] };
  const vagas = vagasDeConcentracao(system), concentradas = ativas.filter((a) => a.conc);
  const livres = vagas.limitadas.filter((v) => !concentradas.some((a) => a.vaga === v.id));
  const certa = livres.find((v) => v.serve?.(nova.nome, nova));
  if (certa) return { vaga: certa.id, sai: [] };
  const ocupam = concentradas.filter((a) => !a.vaga);
  if (ocupam.length < vagas.gerais) return { vaga: "", sai: [] };
  const renova = mesma.find((a) => a.conc);
  if (renova) return { vaga: renova.vaga, sai: [renova.id] };
  return { cheia: true, ocupam, limitadas: livres.filter((v) => v.quando) };
}

/** A concentração acabou: a magia sai, ou fica pelas rodadas de sobra ("Concentração + 1 minuto"). */
export function quebrarConcentracao(ativas, id) {
  return ativas.flatMap((a) => a.id !== id ? [a] : a.conc && a.sobra ? [{ ...a, conc: false, vaga: "", rodadas: a.sobra, sobra: 0, ...(a.afetaFim ? { afetaFim: 0 } : {}) }] : []);
}

/** Começou o turno de quem lançou: uma rodada a menos em cada uma. */
export function passarRodadaDasMagias(ativas) {
  const contadas = ativas.map((a) => (a.rodadas === null ? a : { ...a, rodadas: a.rodadas - 1 }));
  const acabou = (a) => a.rodadas !== null && a.rodadas <= 0;
  return { ativas: contadas.filter((a) => !acabou(a)), terminaram: contadas.filter(acabou).map((a) => (a.alvos?.length ? `${a.nome} (também em ${a.alvos.map((x) => x.nome).join(", ")})` : a.nome)) };
}

/** Descanso longo (8 horas ou mais): só fica o que dura dias. As recebidas saem quando quem lançou encerrar. */
// vespera: música de descanso longo (bardo.mjs), tocada durante este descanso; vale até o próximo
export const depoisDoDescanso = (ativas) => ativas.filter((a) => a.de || a.vespera || (a.dias && !a.conc)).map((a) => { if (!a.vespera) return a; const { vespera, ...resto } = a; return resto; });

export const cdDaConcentracao = (ciclo) => 10 + 2 * inteiro(ciclo);

const falta = (r) => `${r === 1 ? "falta" : "faltam"} ${r} rodada${r === 1 ? "" : "s"}${r >= 10 ? ` (${Math.floor(r / 10)} min)` : ""}`;

/** Quadro da aba Magias; null = nada ativo. */
export function quadroDeMagiasAtivas(system, ativas = [], { emCombate = false } = {}) {
  if (!ativas.length) return null;
  const vagas = vagasDeConcentracao(system), usadas = ativas.filter((a) => a.conc).length;
  return {
    concentracao: usadas && vagas.gerais + vagas.limitadas.length > 1 ? `Concentração: ${usadas} de ${vagas.gerais + vagas.limitadas.length}` : "",
    passar: !emCombate && ativas.some((a) => a.rodadas !== null && !a.de),
    magias: [...ativas].sort((a, b) => Number(b.conc) - Number(a.conc)).map((a) => ({
      id: a.id, nome: a.nome, de: a.de?.nome ?? "", conc: a.conc, cd: a.conc ? cdDaConcentracao(a.ciclo) : null,
      falta: a.rodadas === null ? a.duracao.replace(/^Concentração, /i, "") + (a.estendida ? " (estendida)" : "") : falta(a.rodadas),
      vaga: LIMITADAS.find((v) => v.id === a.vaga)?.nome ?? "", acabando: a.rodadas !== null && a.rodadas <= 2, bonus: resumoDaMagia(a, system)
    }))
  };
}
