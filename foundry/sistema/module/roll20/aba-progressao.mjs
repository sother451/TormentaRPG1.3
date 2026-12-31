/**
 * Aba Progressão em passos: Raça, cada classe, Perícias, Devoto, talentos e atributos por nível, o que se escolhe na aba
 * Habilidades e o que vale conferir. À esquerda, a lista dos passos com o que falta em cada um; à direita, só o passo aberto.
 * As vagas vêm prontas de progressao.mjs/contexto.mjs; aqui elas só são separadas e contadas.
 * Puro (testável em Node), menos ligarAbaDeProgressao (cliques na tela).
 */
const juntar = (partes) => partes.filter(Boolean).join(" · ");
const contar = (vagas = []) => ({ feitas: vagas.filter((v) => v.escolhido).length, faltam: vagas.filter((v) => !v.escolhido && !v.opcional).length });
const somar = (...contas) => contas.filter(Boolean).reduce((s, c) => ({ feitas: s.feitas + c.feitas, faltam: s.faltam + c.faltam }), { feitas: 0, faltam: 0 });
const nomes = (vagas = []) => vagas.filter((v) => v.escolhido).map((v) => v.escolhido.nome);

function passoDaRaca(raca, racial) {
  const campos = (raca.campos ?? []).filter((c) => c.escolhido), escolhas = raca.escolhas ?? [];
  const marcadas = escolhas.flatMap((e) => (e.livre ? [e.valor] : (e.opcoes ?? []).filter((o) => o.marcada).map((o) => o.nome))).filter(Boolean);
  const conta = somar({ feitas: campos.length + (raca.pacotes?.length && raca.pacote ? 1 : 0) + marcadas.length, faltam: raca.pendentes ?? 0 }, contar(racial));
  return { id: "raca", tipo: "raca", nome: "Raça", titulo: raca.nome ? `Raça: ${raca.nome}` : "Raça", sub: raca.nome || "Escolha a raça", ...conta,
    resumo: juntar([campos.map((c) => `${c.rotulo} ${c.escolhido}`).join(", "), ...marcadas, ...nomes(racial)]) };
}

function passoDaClasse(c) {
  const opcoes = (c.opcoes ?? []).map((o) => ({ ...o, ...contar(o.vagas) }));
  const magias = c.magias ? { ...c.magias, faltaAlgo: c.magias.faltam > 0 } : null;
  return { id: `classe:${c.id}`, tipo: "classe", nome: c.nome, titulo: `${c.nome}, ${c.nivel}º nível`, sub: `${c.nivel}º nível`,
    ...somar(contar(c.vagas), ...opcoes, magias), classe: { ...c, opcoes, magias, chaveGanhos: `ganhos:${c.id}`, semEscolhas: !c.vagas.length && !opcoes.length && !magias } };
}

/**
 * Contexto do template progressao.hbs.
 * @param {object} prog      contextoDaProgressao().prog
 * @param {object|null} pericias  contextoDaProgressao().pericias_conta
 * @param {{passo?: string, soFalta?: boolean}} [ui]  passo aberto e a chave "Só o que falta"
 */
export function abaDeProgressao(prog, pericias = null, ui = {}) {
  const passos = [passoDaRaca(prog.raca ?? {}, prog.racial)];
  if (!prog.nivel) passos.push({ id: "classe", tipo: "sem-classe", nome: "Classe", titulo: "Classe", sub: "Escolha a classe", feitas: 0, faltam: 0, chama: true });
  for (const c of prog.classes ?? []) passos.push(passoDaClasse(c));
  if (pericias) passos.push({ id: "pericias", tipo: "pericias", nome: "Perícias", titulo: "Perícias", sub: `${pericias.gasto} de ${pericias.total} escolhidas`,
    feitas: Math.min(pericias.gasto, pericias.total), faltam: pericias.excedeu ? 0 : pericias.sobra, chama: pericias.excedeu });
  if (prog.reino || prog.devoto?.length || prog.devotoMagias) {
    const m = prog.devotoMagias;
    passos.push({ id: "devoto", tipo: "devoto", nome: "Devoto", titulo: "Devoto", sub: prog.reino?.escolhido || "Escolha o reino",
      ...somar(contar(prog.devoto), prog.reino && { feitas: prog.reino.pendente ? 0 : 1, faltam: prog.reino.pendente ? 1 : 0 }, m && { feitas: m.escolhidas?.length ?? 0, faltam: m.faltam }) });
  }
  if (prog.niveis?.length) {
    const niveis = [...prog.niveis].sort((a, b) => a.nivel - b.nivel).map((n) => ({ ...n, ...somar(contar(n.vagas), n.atributo && { feitas: n.atributo.escolhido ? 1 : 0, faltam: n.atributo.escolhido ? 0 : 1 }) }));
    passos.push({ id: "niveis", tipo: "niveis", nome: "Níveis", titulo: "Talentos e atributos por nível", sub: `1º ao ${prog.nivel}º nível`, ...somar(...niveis), niveis });
  }
  // Escolhas dentro de um talento ou habilidade (terreno, arma, condição...): feitas na aba Habilidades
  if (prog.nasHabilidades?.length) passos.push({ id: "habilidades", tipo: "habilidades", nome: "Habilidades", titulo: "Detalhes das habilidades", sub: "Na aba Habilidades", feitas: 0,
    faltam: prog.nasHabilidades.reduce((s, h) => s + h.faltam, 0), habilidades: prog.nasHabilidades });
  const avisos = { avisos: prog.avisos ?? [], cedo: prog.cedoDemais ?? [], prestigio: prog.semRequisito ?? [], familias: prog.mesmaFamilia ?? [] }, conferir = avisos.familias.length + avisos.avisos.length + avisos.cedo.length + avisos.prestigio.length;
  const semVaga = (prog.semVaga ?? []).join(", ");
  if (conferir || semVaga) passos.push({ id: "conferir", tipo: "conferir", nome: "Conferir", titulo: "Conferir com o mestre", sub: conferir ? `${conferir} ${conferir > 1 ? "avisos" : "aviso"}` : "Talentos sem vaga", feitas: 0, faltam: 0, chama: conferir > 0, ...avisos, semVaga });

  const conta = somar(...passos), total = conta.feitas + conta.faltam;
  const atual = passos.find((p) => p.id === ui.passo) ?? passos.find((p) => p.faltam || p.tipo === "sem-classe") ?? passos.find((p) => p.tipo === "niveis") ?? passos[0];
  passos.forEach((p, i) => {
    p.atual = p === atual;
    p.chaveAjuda = `ajuda:${p.id}`;
    p.pronto = !p.faltam && !p.chama && p.tipo !== "conferir";
    // Depois deste: o próximo com escolha a fazer, dando a volta na lista
    const depois = [...passos.slice(i + 1), ...passos.slice(0, i)].find((x) => x.faltam);
    p.proximo = depois ? { id: depois.id, nome: depois.nome, faltam: depois.faltam } : null;
  });
  return { passos, atual: atual.id, faltam: conta.faltam, feitas: conta.feitas, total, parte: total ? Math.round((conta.feitas / total) * 100) : 0, soFalta: Boolean(ui.soFalta), nivel: prog.nivel,
    classes: (prog.classes ?? []).map((c) => `${c.nome} ${c.nivel}`).join(" / "), prestigio: prog.prestigio ?? null };
}

/**
 * Clique que abre a aba: o aviso do topo leva ao passo dele (data-ir); pela própria aba, se o passo aberto já está
 * completo, abre o primeiro com escolha a fazer.
 */
export function irParaPasso(raiz, alvo) {
  const passos = [...raiz.querySelectorAll(".t13-guia-passos [data-ir]")], falta = (b) => Boolean(b?.querySelector(".t13-guia-marca.falta"));
  const aberto = passos.find((b) => b.getAttribute("aria-current") === "step");
  const destino = alvo.dataset.ir ? passos.find((b) => b.dataset.ir === alvo.dataset.ir) : falta(aberto) ? null : passos.find(falta);
  destino?.click();
}

/** Troca de passo e chave "Só o que falta": só mostra e esconde; `ui` guarda para quando a ficha for redesenhada. */
export function ligarAbaDeProgressao(raiz, ui) {
  const aba = raiz.querySelector(".t13-guia");
  if (!aba) return;
  const abrir = (id) => {
    ui.passo = id;
    for (const p of aba.querySelectorAll("[data-passo]")) p.hidden = p.dataset.passo !== id;
    for (const b of aba.querySelectorAll(".t13-guia-passos [data-ir]")) b.setAttribute("aria-current", b.dataset.ir === id ? "step" : "false");
  };
  ui.passo = aba.dataset.atual;
  for (const b of aba.querySelectorAll("[data-ir]")) {
    b.disabled = false; // também para quem só pode ver a ficha
    b.addEventListener("click", () => {
      abrir(b.dataset.ir);
      // Veio do fim de um passo comprido: volta ao começo da aba
      let rolagem = aba.parentElement;
      while (rolagem && !(rolagem.scrollHeight > rolagem.clientHeight && /auto|scroll/.test(getComputedStyle(rolagem).overflowY))) rolagem = rolagem.parentElement;
      const acima = rolagem ? aba.getBoundingClientRect().top - rolagem.getBoundingClientRect().top : 0;
      if (acima < 0) rolagem.scrollTop += acima;
    });
  }
  const chave = aba.querySelector("[data-so-falta]");
  if (chave) {
    chave.disabled = false;
    chave.addEventListener("change", (e) => { e.stopPropagation(); ui.soFalta = chave.checked; aba.classList.toggle("so-falta", chave.checked); });
  }
}
