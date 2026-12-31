/**
 * Metamorfo: o que é só dele. As formas, o tamanho e as armas naturais usam o motor do Druida (druida.mjs); regras respondidas pelo
 * usuário em 31/12/2026.
 *
 * - Mente Selvagem: a ficha só avisa que armas, armaduras e magias não são da classe. Intimidação usa Força (motor.mjs).
 * - Aspecto da Natureza muda o tamanho normal e não tira nada; Mudança de Tamanho soma a partir dele, com as penalidades dela.
 * - Selvageria do Lobo liga sozinha ao assumir ou trocar formas, na Resiliência Feral e no Instinto Carnívoro.
 * - Regeneração e Regeneração Frenética somam. Tirar Bocados e Selvageria do Tigre também.
 * - Instintos Afiados: +5, como numa arma mágica: bônus puro ou encantamentos da Forja, em todas as armas naturais das formas.
 * - CD dos efeitos da Forma Elemental: 10 + metade do nível + Sabedoria.
 * Estado (xtal_estado da linha Forma Selvagem), além do que o Druida usa: ff = 1 ou -1 (Forma Fluida); lo = rodadas da Selvageria do
 * Lobo; fr = rodadas da Regeneração Frenética; ti = Selvageria do Tigre ligada; av = Investida Aérea nesta rodada; ic = Instinto
 * Carnívoro já usado na rodada; ia = encantos escolhidos ({ id: nível }); ie = escolhas deles; v.ia e v.ie = os que estão valendo.
 * Puro (testável em Node).
 */
import { assumirForma, elemento, emForma, escolhasDasFormas, estadoDoDruida, formaAtiva, formaDeMetamorfo, formaExigida, formasMarcadas, FORMAS, formasPermanentes, mesmasFormas,
  modificadoresDaForma, naturaisDasFormas, nivelDaForma, passosDoAspecto, quadroDoDruida, rodadaDoDruida, superior, tamanhoDaForma, temTalentoDeDruida as tem } from "./druida.mjs";
import { encantosDaForja, ESCOLHAS, lerReceita, pecaForjada, problemas, receitaVazia, reserva, ROMANOS } from "./forja.mjs";
import { temMenteSelvagem } from "./forma.mjs";
import { ehDesarmado, ehNatural } from "./monge.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const marcos = (n, lista) => lista.filter((x) => n >= x).length;
const temHabilidade = (system, id) => Object.values(system.rep_talento ?? {}).some((t) => t.xtal_concedido === `metamorfo:${id}`);
const metade = (system) => Math.floor(nivelDaForma(system) / 2);

/* ---------- Instintos Afiados ---------- */

const receita = (encantos, escolhas) => lerReceita({ ...receitaVazia("arma"), base: "Espada Longa", bonus: 5, encantos: encantos ?? {}, escolhas: escolhas ?? {} });
/** O que está escolhido para a próxima forma, ou null sem o talento. */
export const instintosEscolhidos = (system) => (formaDeMetamorfo(system) && tem(system, "instintos-afiados") ? receita(estadoDoDruida(system).ia, estadoDoDruida(system).ie) : null);
/** O que vale nas armas naturais agora. */
const instintosAtivos = (system) => (instintosEscolhidos(system) && emForma(system) ? receita(estadoDoDruida(system).v?.ia, estadoDoDruida(system).v?.ie) : null);
export const problemasDosInstintos = (system) => { const r = instintosEscolhidos(system); return r ? problemas(r) : []; };
/** Peça mágica da arma natural (formato de pecas-magicas.mjs), ou null. Arma natural não é obra-prima: sem bônus puro, o ataque fica em +0. somaMargem: a linha da forma tem crítico fixo. */
export function armaDosInstintos(system, arma, contexto) {
  const r = String(arma?.xarma_origem ?? "").startsWith("forma:") ? instintosAtivos(system) : null;
  return r ? { ...pecaForjada(r, contexto), nome: "Instintos Afiados", base: "", formas: undefined, ataque: reserva(r).direto, somaMargem: true } : null;
}

/* ---------- O que a classe soma ---------- */

/** Linhas de Modificadores: as das formas e as do Metamorfo. */
export function modificadoresDaFera(system) {
  const saida = modificadoresDaForma(system);
  if (!formaDeMetamorfo(system)) return saida;
  const por = (chave, nome, tipo, extra, fonte = "Classe") => { const origem = `forma:${chave}#${tipo}`; saida.set(origem, { origem, nome, tipo, hab: "0", extra, situacional: false, escolha: null, fonte }); };
  if (formaAtiva(system, "pernas-poderosas")) por("pernas-poderosas", "Forma Selvagem: Pernas Poderosas", "Deslocamento", 6);
  if (formaAtiva(system, "lebre")) for (const p of ["Atletismo", "Acrobacia"]) por("lebre", "Forma Selvagem: Lebre", p, 10);
  if (tem(system, "instintos-afiados")) for (const a of ["FOR", "DES", "CON", "INT", "SAB", "CAR"]) por("instintos-afiados", "Instintos Afiados: Perfeição dos Animais", a, 4, "Magia");
  // Defensora e Dançarina: uma vez só, com qualquer número de armas naturais; o escudo foi absorvido
  const r = naturaisDasFormas(system).length ? instintosAtivos(system) : null;
  for (const { alvo, valor } of r ? pecaForjada(r, {}).itens : []) { const n = typeof valor === "function" ? valor({ escudo: 0 }) : valor; if (n) por("encantos", "Instintos Afiados: encantamentos", alvo, n, "Item"); }
  return saida;
}
/** Forma Fluida: RD 10/mágica, sempre. */
export const defesasDaFera = (system) => (formaDeMetamorfo(system) && tem(system, "forma-fluida") ? [{ nome: "Forma Fluida", efeitos: [{ grupo: "rd", tipo: "mágica", valor: 10 }] }] : []);

/** Fúria Primal: menor, média no 10º; Predador Primal sobe um grau. */
export const auraDasNaturais = (system) => (temHabilidade(system, "furia-primal") ? ["menor", "média", "maior"][(nivelDaForma(system) >= 10 ? 1 : 0) + (tem(system, "predador-primal") ? 1 : 0)] : "");

/** O que soma no ataque com esta arma: { margem, mult, somas, partes, danos, fontes, texto }. */
export function efeitosDoMetamorfo(system, arma, { natural = false, cac = true } = {}) {
  const s = { margem: 0, mult: 0, somas: [], partes: [], fontes: [], texto: "" };
  if (!formaDeMetamorfo(system)) return s;
  const e = estadoDoDruida(system);
  // "aumenta o bônus garantido pela investida": soma com tudo
  if (e.av && cac && formaAtiva(system, "investida-aerea")) { s.partes.push({ nome: "Investida Aérea", ataque: 2, dano: 4 }); s.fontes.push("Investida Aérea"); }
  if (!natural) return s;
  const critico = (vale, nome) => { if (vale) { s.margem += 1; s.mult += 1; s.fontes.push(nome); } };
  critico(formaAtiva(system, "tirar-bocados"), "Tirar Bocados");
  critico(e.ti && tem(system, "selvageria-do-tigre"), "Selvageria do Tigre");
  if (inteiro(e.lo) && tem(system, "selvageria-do-lobo")) s.somas.push(["Talento de Classe", 3, 3, "Selvageria do Lobo +3"]);
  if (formaAtiva(system, "presas-perfurantes")) s.texto += `{{Presas Perfurantes=se acertar, Fortitude CD [[10 + @{meio_nivel} + @{con_mod}]] ou ${superior(system) ? "2d2" : "1d2"} de dano em Força}}`;
  if (arma?.xarma_origem === "forma:ferrao") s.texto += "{{Ferrão=se for o primeiro ataque da rodada com ele e acertar, −2 na CA do alvo por 1 minuto, até −8}}";
  if (tem(system, "peso-pesado")) s.texto += "{{Peso Pesado=se acertar, pode começar a empurrar como parte do ataque}}";
  const aura = auraDasNaturais(system);
  if (aura) s.texto += `{{Fúria Primal=contra RD, conta como arma mágica ${aura}}}`;
  return s;
}
/** Selvageria do Touro: dano das manobras, resistidas ou não. */
export const danoDoTouro = (system, forca) => (formaDeMetamorfo(system) && tem(system, "selvageria-do-touro") ? { cheio: Math.max(0, metade(system) + forca), resistido: metade(system) } : null);

/* ---------- Transformar, rodadas e cura ---------- */

/** Ativar ou mudar formas liga a Selvageria do Lobo: esta rodada e a próxima. */
export const comLobo = (system, estado) => (formaDeMetamorfo(system) && tem(system, "selvageria-do-lobo") ? { ...estado, lo: 2 } : estado);
/** Estado depois de Assumir a forma, nas duas classes. */
export function assumirFormas(system) {
  const novo = assumirForma(system), r = instintosEscolhidos(system);
  return comLobo(system, r ? { ...novo, v: { ...novo.v, ia: r.encantos, ie: r.escolhas } } : novo);
}
/** As formas (e os encantos) marcados são os que já estão valendo? */
export function nadaMudou(system) {
  if (!mesmasFormas(system)) return false;
  const r = instintosEscolhidos(system), vale = instintosAtivos(system), texto = (x) => JSON.stringify([Object.entries(x.encantos).sort(), Object.entries(ESCOLHAS).filter(([, regra]) => regra.quando(x)).map(([k]) => x.escolhas[k] ?? "")]);
  return !r || !vale || texto(r) === texto(vale);
}
/** Instinto Carnívoro: as marcadas só podem trocar uma ativa por outra. { estado, saiu, entrou } ou { erro }. */
export function trocaCarnivora(system) {
  const e = estadoDoDruida(system), antes = e.f ?? [], marcadas = formasMarcadas(system), entrou = marcadas.filter((k) => !antes.includes(k)), saiu = antes.filter((k) => !marcadas.includes(k));
  if (!e.on) return { erro: "só em Forma Selvagem." };
  if (e.ic) return { erro: "só uma vez por rodada." };
  // Quem depende da forma que saiu cai junto com ela
  const escolhidas = saiu.filter((k) => !saiu.includes(formaExigida(system, k)));
  if (entrou.length !== 1 || escolhidas.length !== 1) return { erro: "desmarque uma das formas ativas e marque outra no lugar." };
  const { valores, faltam } = escolhasDasFormas(system);
  if (faltam.length) return { erro: `falta escolher: ${faltam.join(", ")}.` };
  // As formas que ficaram continuam com a escolha que tinham
  return { estado: comLobo(system, { ...e, ic: true, f: marcadas, v: { ...valores, ...Object.fromEntries(Object.entries(e.v ?? {}).filter(([c]) => c.startsWith("i") || c in valores)) } }), saiu, entrou };
}
export const valorDaFrenetica = (system) => (tem(system, "regeneracao-frenetica") ? [5, 10, 15][marcos(nivelDaForma(system), [12, 20])] : 0);
/** Cura acelerada da classe no começo do turno: [[nome, valor]]. */
export function curasDaFera(system, sab) {
  if (!formaDeMetamorfo(system)) return [];
  return [["Regeneração", formaAtiva(system, "regeneracao") ? sab : 0], ["Regeneração Frenética", inteiro(estadoDoDruida(system).fr) ? valorDaFrenetica(system) : 0]].filter(([, v]) => v > 0);
}
/** Início do turno, depois da cura, nas duas classes: { estado, terminou }. */
export function rodadaDaForma(system) {
  const { estado: e, terminou } = rodadaDoDruida(system), lo = Math.max(0, inteiro(e.lo) - 1), fr = Math.max(0, inteiro(e.fr) - 1);
  return { estado: { ...e, lo, fr, av: false, ic: false }, terminou: [...terminou, ...(inteiro(e.lo) && !lo ? ["Selvageria do Lobo"] : []), ...(inteiro(e.fr) && !fr ? ["Regeneração Frenética"] : [])] };
}
export const temRodadaDaForma = (system) => { const e = estadoDoDruida(system); return Boolean(e.rg || e.rf || e.lo || e.fr || e.av || e.ic); };
/** O botão Acerto crítico serve para alguma coisa? */
export const temAcertoCritico = (system) => formaDeMetamorfo(system) && (tem(system, "regeneracao-frenetica") || tem(system, "garra-atroz"));

/* ---------- Avisos e quadro ---------- */

/** Mente Selvagem: o que está na ficha e a classe não deixa usar. */
export function proibidosPelaMente(system) {
  if (!temMenteSelvagem(system)) return [];
  const marcado = (v) => v === true || v === "1" || v === 1 || v === "on";
  const armas = Object.values(system.rep_arma ?? {}).filter((a) => a.xarma_nome && !ehNatural(a) && !ehDesarmado(a)).map((a) => a.xarma_nome);
  const magias = Array.from({ length: 10 }, (_, i) => Object.keys(system[`rep_magias${i}`] ?? {}).length).some(Boolean);
  return [...armas, ...(marcado(system.armadura_equipado) ? [system.armadura || "armadura"] : []), ...(marcado(system.escudo_equip) ? [system.escudo || "escudo"] : []), ...(magias ? ["magias"] : [])].filter(Boolean);
}

/** Notas dos elementos com a CD do Metamorfo, que não tem CD de magia. */
const notasComCd = (el, cd) => el.notas.map((n) => n.replace("contra a CD das suas magias", `CD ${cd}`).replace("; Reflexos reduz", `; Reflexos CD ${cd} reduz`));

/** Contexto do template ataques.hbs, nas duas classes; null = sem Forma Selvagem. */
export function quadroDaForma(system, m) {
  const q = quadroDoDruida(system, m);
  if (!q || !formaDeMetamorfo(system)) return q;
  const e = estadoDoDruida(system), on = emForma(system), habilidades = [], por = (vale, nome, acao, dica, mais = {}) => { if (vale) habilidades.push({ nome, acao, dica, ...mais }); }, ativa = (k) => formaAtiva(system, k);
  por(ativa("dilacerar"), "Dilacerar", "dilacerar", "Duas garras acertaram o mesmo alvo na rodada: rola o dano a mais");
  por(ativa("constricao"), "Constrição", "constricao", "No início do seu turno, em quem você está agarrando");
  por(ativa("pisotear"), "Pisotear", "pisotear", "Ao passar por cima de criaturas duas ou mais categorias menores");
  por(ativa("investida-aerea"), "Investida Aérea", "aerea", "Liga e desliga. Voando, na investida: +2 no ataque e +4 no dano, até o fim da rodada", { ativo: Boolean(e.av) });
  por(tem(system, "selvageria-do-tigre"), "Selvageria do Tigre", "tigre", "Liga e desliga. Abaixo da metade dos PV: margem e multiplicador +1 nos ataques naturais", { ativo: Boolean(e.ti) });
  por(tem(system, "forma-fluida"), "Três tamanhos maior", "fluida:1", "Forma Fluida, liga e desliga: ação de movimento, sem penalidade", { ativo: inteiro(e.ff) > 0 });
  por(tem(system, "forma-fluida"), "Três tamanhos menor", "fluida:-1", "Forma Fluida, liga e desliga: ação de movimento, sem penalidade", { ativo: inteiro(e.ff) < 0 });
  por(temHabilidade(system, "instinto-carnivoro"), "Instinto Carnívoro", "carnivoro", "Derrubou alguém com arma natural: troca uma forma ativa pela que você marcou, sem gastar uso. Uma vez por rodada", { falta: !on || Boolean(e.ic) });
  por(temAcertoCritico(system), "Acerto crítico", "critico", [tem(system, "regeneracao-frenetica") ? `cura acelerada ${valorDaFrenetica(system)} por 3 rodadas` : "", tem(system, "garra-atroz") ? "recupera 1 uso da Forma Selvagem" : ""].filter(Boolean).join("; ").replace(/^./, (l) => `Com arma natural: ${l}`));
  por(tem(system, "selvageria-do-touro"), "Dano da manobra", "touro", "Selvageria do Touro: dano quando o alvo falha e quando resiste");
  q.habilidades = [...habilidades, ...q.habilidades];
  const curas = curasDaFera(system, m.sab ?? 0);
  if (inteiro(e.lo)) q.ativos.push({ nome: "Selvageria do Lobo", resumo: "ataques naturais +3 em ataque e dano", rodadas: inteiro(e.lo) });
  if (inteiro(e.fr)) q.ativos.push({ nome: "Regeneração Frenética", resumo: `cura acelerada ${valorDaFrenetica(system)}`, rodadas: inteiro(e.fr) });
  const el = elemento(system), t = tamanhoDaForma(system), permanentes = formasPermanentes(system);
  if (el) q.elemento.notas = notasComCd(el, 10 + (m.meioNivel ?? 0) + (m.sab ?? 0));
  q.muda = on && !nadaMudou(system);
  q.conta = temRodadaDaForma(system) || curas.length > 0;
  q.metamorfo = { tamanho: passosDoAspecto(system) ? `Tamanho ${t.normal}${t.nome === t.normal ? "" : `, ${t.nome} na forma`}, sem penalidade ${tem(system, "forma-fluida") ? "da Forma Fluida" : "do Aspecto da Natureza"}` : "",
    permanentes: permanentes.map((k) => FORMAS[k][0]).join(" e "), proibidos: proibidosPelaMente(system).join(", ") };
  const r = instintosEscolhidos(system);
  if (r) {
    const { slots, direto } = reserva(r);
    q.instintos = { gasto: slots, direto, problema: problemas(r).join(" "), menus: [
      ...encantosDaForja(r).map((x) => ({ campo: `ia:${x.id}`, rotulo: x.nome, opcoes: [0, 1, 2, 3, 4, 5].map((n) => ({ v: String(n), t: n ? ROMANOS[n] : "—", sel: (r.encantos[x.id] ?? 0) === n })) })),
      ...Object.entries(ESCOLHAS).filter(([, x]) => x.quando(r)).map(([k, x]) => ({ campo: `ie:${k}`, rotulo: x.rotulo, falta: !x.opcoes.includes(r.escolhas[k]), opcoes: ["", ...x.opcoes].map((o) => ({ v: o, t: o || "Escolha", sel: (r.escolhas[k] ?? "") === o })) }))] };
  }
  return q;
}
/** Menus dos Instintos Afiados: o estado novo, ou null se o campo não é deles. */
export function mudarInstintos(system, campo, valor) {
  const [tipo, qual] = String(campo).split(":"), e = estadoDoDruida(system), r = instintosEscolhidos(system);
  if (!r || !["ia", "ie"].includes(tipo) || !qual || !(tipo === "ia" ? encantosDaForja(r).some((x) => x.id === qual) : ESCOLHAS[qual])) return null;
  const novo = { ...(e[tipo] ?? {}), [qual]: tipo === "ia" ? Math.min(5, Math.max(0, inteiro(valor))) : String(valor ?? "") };
  return { ...e, [tipo]: Object.fromEntries(Object.entries(novo).filter(([, v]) => v)) };
}
