/**
 * Aba Progressão: cada parte (raça, devoto, perícias, classe, nível) é um bloco que abre e fecha. O que tem escolha a
 * fazer fica aberto; o que já está escolhido fica fechado, com o resumo no título.
 * O que o jogador abriu ou fechou (detalhes[chave]) vale enquanto o bloco estiver na mesma situação: quando a última
 * escolha é feita, a chave muda de ":falta" para ":feito" e o bloco volta ao padrão (fechado).
 * Puro (testável em Node).
 */
import { slug } from "./texto.mjs";

const juntar = (partes) => partes.filter(Boolean).join(" · ");
const faltamNasVagas = (vagas = []) => vagas.filter((v) => !v.escolhido && !v.opcional).length;
const nomesDasVagas = (vagas = []) => vagas.filter((v) => v.escolhido).map((v) => v.escolhido.nome);

function resumoDaRaca(r, racial) {
  const escolhas = (r.escolhas ?? []).map((e) => e.livre ? e.valor : (e.opcoes ?? []).filter((o) => o.marcada).map((o) => o.nome).join(", "));
  return juntar([(r.tamanhos ?? []).find((t) => t.escolhido)?.rotulo, (r.campos ?? []).filter((c) => c.escolhido).map((c) => `${c.rotulo} ${c.escolhido}`).join(", "), ...escolhas, ...nomesDasVagas(racial)]);
}

/** Põe { chave, faltam, aberto, padrao, resumo } em cada parte de prog (e na contagem de perícias). */
export function marcarBlocos(prog, pericias = null, detalhes = {}) {
  const bloco = (id, faltam, resumo) => {
    const chave = `bloco:${id}:${faltam ? "falta" : "feito"}`;
    return { chave, faltam, padrao: faltam > 0, aberto: detalhes[chave] ?? faltam > 0, resumo };
  };
  if (prog.raca) prog.raca.bloco = bloco("raca", (prog.raca.pendentes ?? 0) + faltamNasVagas(prog.racial), resumoDaRaca(prog.raca, prog.racial));
  prog.blocoDevoto = bloco("devoto", faltamNasVagas(prog.devoto) + (prog.reino?.pendente ? 1 : 0) + (prog.devotoMagias?.faltam ?? 0),
    juntar([prog.reino?.escolhido, ...(prog.devotoMagias?.escolhidas ?? []).map((m) => m.nome), ...nomesDasVagas(prog.devoto)]));
  if (pericias) {
    pericias.bloco = bloco("pericias", pericias.excedeu ? 1 : pericias.sobra, "tudo escolhido");
    pericias.bloco.aviso = pericias.excedeu ? "passou do limite" : "";
  }
  for (const c of prog.classes) {
    let faltam = faltamNasVagas(c.vagas);
    for (const o of c.opcoes ?? []) {
      const n = faltamNasVagas(o.vagas);
      faltam += n;
      o.bloco = bloco(o.chave, n, juntar(nomesDasVagas(o.vagas)));
      // Lista com escolha nova: primeiro o que falta; o que já foi escolhido fica recolhido embaixo
      o.novas = n ? o.vagas.filter((v) => !v.escolhido) : o.vagas;
      o.feitasAntes = n ? o.vagas.filter((v) => v.escolhido) : [];
      if (o.feitasAntes.length) o.blocoFeitas = { ...bloco(`${o.chave}:antes`, 0, o.bloco.resumo), quantas: o.feitasAntes.length };
    }
    if (c.magias) {
      const m = c.magias;
      faltam += m.faltam;
      m.bloco = bloco(`magias:${m.classe}`, m.faltam, "tudo escolhido");
      m.abertas = m.grupos.filter((g) => g.faltam);
      m.prontas = m.grupos.filter((g) => !g.faltam);
      if (m.prontas.length) m.blocoProntas = { ...bloco(`magias:${m.classe}:antes`, 0, ""), quantas: m.prontas.reduce((s, g) => s + g.quantas, 0) };
    }
    c.bloco = bloco(`classe:${slug(c.nome)}`, faltam, juntar([...nomesDasVagas(c.vagas), ...(c.opcoes ?? []).map((o) => `${o.titulo}: ${o.feitas}`), c.magias && `Magias: ${c.magias.feitas}`]) || "sem escolhas pendentes");
  }
  for (const n of prog.niveis) {
    n.bloco = bloco(`nivel:${n.nivel}`, faltamNasVagas(n.vagas) + (n.atributo && !n.atributo.escolhido ? 1 : 0),
      juntar([...nomesDasVagas(n.vagas), n.atributo?.escolhido && `+1 ${n.atributo.escolhido}`]));
  }
  const todos = [prog.raca?.bloco, (prog.reino || prog.devoto.length) && prog.blocoDevoto, pericias?.bloco, ...prog.classes.map((c) => c.bloco), ...prog.niveis.map((n) => n.bloco)].filter(Boolean);
  prog.recolhidos = todos.filter((b) => !b.aberto).length;
  prog.temFeitos = todos.some((b) => !b.faltam);
  return prog;
}
