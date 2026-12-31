/**
 * Usurpador: Furto de Essência (respostas do usuário em 30/12/2026).
 * As essências vêm dos monstros, então não há compêndio: o jogador cria cada uma, com os ataques e os efeitos que quiser.
 * PE é o PM da classe e o ciclo vem do ND. A ficha deixa as contas prontas; quem ativa, usa e dispensa é o jogador.
 * Guardado no campo essencias (JSON): { lista: [{ id, nome, monstro, nd, acao, alcance, area, conc, ev, desc, ataques, efeitos }], obs, cond }.
 * As ativas entram em magias_ativas, com `essencia` (o id) e `efeitos` (o que a ficha soma). Puro (testável em Node).
 */
import { FICHA } from "./campos.mjs";
import { inteiro } from "./motor.mjs";
import { slug } from "./texto.mjs";

export const CLASSE = "usurpador", AUTOFAGIA = "talento:autofagia", LENDARIA = "talento:resistencia-lendaria";
export const CONDICOES_DA_LENDARIA = ["abalado", "apavorado", "atordoado", "cego", "confuso", "enjoado", "enredado", "fascinado", "ofuscado", "paralisado", "pasmo", "surdo"];
const umPorDia = (quantos) => ({ nome: "Usos por dia", porDia: true, regra: () => ({ maximo: String(quantos), inicial: quantos }) });
export const RESERVAS_DO_USURPADOR = { [AUTOFAGIA]: umPorDia(3), [LENDARIA]: umPorDia(1) };

const lerJson = (texto, padrao) => { try { return JSON.parse(texto || "") ?? padrao; } catch { return padrao; } };
const ativasDe = (system) => { const l = lerJson(system.magias_ativas, []); return Array.isArray(l) ? l : []; };
export const nivelDeUsurpador = (system) => Object.values(system.rep_class ?? {}).filter((c) => slug(c.xclass_nome) === CLASSE).reduce((s, c) => s + inteiro(c.xclasse_nivel), 0);
export const temTalentoDeUsurpador = (system, chave) => Object.values(system.rep_talento ?? {}).some((t) => slug(t.nome) === chave && !String(t.xtal_semprereq ?? "").trim());

export function estadoDasEssencias(system) {
  const e = lerJson(system.essencias, {});
  return { ...e, lista: Array.isArray(e.lista) ? e.lista : [] };
}
/** Texto para o campo; nada marcado e nenhuma essência = vazio. */
export function escreverEssencias(e) {
  const limpo = Object.fromEntries(Object.entries(e).filter(([k, v]) => (k === "lista" ? v.length : v)));
  return Object.keys(limpo).length ? JSON.stringify(limpo) : "";
}

/* ---------- Ciclo, custo e limites ---------- */

const NDS = ["0", "0.5", ...Array.from({ length: 30 }, (_, i) => String(i + 1))];
/** ND 0 e ½ = ciclo 0; 1 e 2 = ciclo 1; ... 19 e 20 = ciclo 10 (Anátema: 21 a 30 também são 10). */
export const cicloDoNd = (nd) => (Number(nd) < 1 || !Number(nd) ? 0 : Math.min(10, Math.ceil(Number(nd) / 2)));
export const ndMaximo = (system) => { const n = nivelDeUsurpador(system); return n ? 2 * Math.ceil(n / 2) + (temTalentoDeUsurpador(system, "anatema") ? 10 : 0) : 0; };
export const cicloDaEssencia = (x) => cicloDoNd(x.nd);
/** Metade de um custo, para baixo. O que custa algo nunca desce de 1; o que já custa 0 (ciclo 0, como os truques) fica em 0 (usuário, 30/12/2026). */
const metade = (custo) => (custo ? Math.max(1, Math.floor(custo / 2)) : 0);
export const custoDaEssencia = (x, nivel = 20) => (x.ev && nivel >= 15 ? metade(cicloDaEssencia(x)) : cicloDaEssencia(x));
export const limiteDeEssencias = (system, meioNivel, mod) => Math.max(0, meioNivel + mod) * (temTalentoDeUsurpador(system, "anatema") ? 2 : 1);
/** Cura Acelerada de Devorar: 3 no 4º nível e mais 3 a cada quatro. */
export const curaDeDevorar = (system) => 3 * Math.floor(nivelDeUsurpador(system) / 4);
export const acaoDeAprender = (n) => (n >= 20 ? "sempre ligado, para todos os inimigos" : n >= 15 ? "ação livre" : n >= 10 ? "ação de movimento" : n >= 5 ? "ação padrão" : "ação completa");

/* ---------- Criador ---------- */

export const TIPOS_DE_ATAQUE = { cac: "Ataque corpo a corpo", dis: "Ataque à distância", area: "Área ou teste", cura: "Cura" };
const ESPECIAIS = { rd: "Redução de dano", re: "Resistência a energia", imune: "Imunidade a", cura: "Cura acelerada", voo: "Voo (m)", nado: "Natação (m)", escalada: "Escalada (m)" };
const NOMES = { FOR: "Força", DES: "Destreza", CON: "Constituição", INT: "Inteligência", SAB: "Sabedoria", CAR: "Carisma", Resistencias: "Todas as resistências", Reflexo: "Reflexos", "Ataque CaC": "Ataque corpo a corpo",
  "Ataque Dis": "Ataque à distância", "Dano CaC": "Dano corpo a corpo", "Dano Dis": "Dano à distância", "Dano Magia": "Dano das magias", "Magia CD": "CD das magias", Pericias: "Todas as perícias", Testes: "Ataques e testes" };
/** O que um efeito pode somar: os mesmos tipos dos Modificadores, mais as defesas e os deslocamentos. */
export const ALVOS_DOS_EFEITOS = [...FICHA.repetiveis.mods.salvos.xmod_tipo.opcoes.filter((o) => o && !["Nenhum", "Habilidades"].includes(o)).map((o) => [o, NOMES[o] ?? o]), ...Object.entries(ESPECIAIS)];

const ataqueNovo = (tipo = "cac") => ({ nome: "", tipo, dano: "", dtipo: "", margem: 20, mult: 2, teste: "" });
const efeitoNovo = () => ({ alvo: "", valor: "", quais: "" });
/** Ponto de partida do que o jogador vai preencher. */
export const MODELOS = {
  ataque: { nome: "Ataque", nova: () => ({ ataques: [ataqueNovo("cac")] }) },
  area: { nome: "Sopro, raio ou área", nova: () => ({ ataques: [{ ...ataqueNovo("area"), teste: "Reflexos reduz à metade" }] }) },
  efeito: { nome: "Passivo ou transformação", nova: () => ({ efeitos: [efeitoNovo()] }) }
};
export const essenciaNova = (id, modelo = "ataque") => ({ id, nome: "", monstro: "", nd: "1", acao: "", alcance: "", area: "", desc: "", ataques: [], efeitos: [], ...(MODELOS[modelo] ?? MODELOS.ataque).nova() });

const NUMEROS = ["margem", "mult"], SIMPLES = ["nome", "monstro", "nd", "acao", "alcance", "area", "desc"];
/** Muda um campo ("nome", "conc", "ataques.0.dano"). Devolve o estado novo ou null se o campo não existe. */
export function mudarEssencia(system, id, campo, valor) {
  const e = estadoDasEssencias(system), [parte, n, chave] = String(campo).split(".");
  const lista = e.lista.map((x) => {
    if (x.id !== id) return x;
    if (["conc", "ev"].includes(parte)) return { ...x, [parte]: Boolean(valor) };
    if (SIMPLES.includes(parte)) return { ...x, [parte]: parte === "nd" && !NDS.includes(String(valor)) ? x.nd : String(valor) };
    const modelo = { ataques: ataqueNovo(), efeitos: efeitoNovo() }[parte];
    if (!modelo || !(chave in modelo) || !x[parte]?.[n]) return x;
    return { ...x, [parte]: x[parte].map((l, i) => (i === Number(n) ? { ...l, [chave]: NUMEROS.includes(chave) ? inteiro(valor) : String(valor) } : l)) };
  });
  return { ...e, lista };
}
/** "+ Ataque", "+ Efeito" e o x de cada linha. */
export function mudarLinhas(system, id, acao) {
  const e = estadoDasEssencias(system), [tipo, parte, n] = String(acao).split(".");
  if (!["ataques", "efeitos"].includes(parte)) return e;
  return { ...e, lista: e.lista.map((x) => (x.id !== id ? x : { ...x, [parte]: tipo === "mais" ? [...(x[parte] ?? []), parte === "ataques" ? ataqueNovo() : efeitoNovo()] : (x[parte] ?? []).filter((_, i) => i !== Number(n)) })) };
}

/* ---------- Ativas ---------- */

/** Efeitos escritos pelo jogador no formato de bonus-de-magias.mjs. */
export function efeitoDaEssencia(a) {
  const saida = { mods: [], defesa: [], desloca: {} };
  for (const { alvo, valor, quais } of a.efeitos ?? []) {
    const v = inteiro(String(valor ?? "").replace("+", "").replace("−", "-")), tipos = String(quais ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (alvo === "rd" && v) saida.defesa.push({ grupo: "rd", valor: v, tipo: quais || "" });
    else if (alvo === "re" && v) for (const tipo of tipos) saida.defesa.push({ grupo: "re", valor: v, tipo });
    else if (alvo === "imune") for (const tipo of tipos) saida.defesa.push({ grupo: "imune", tipo });
    else if (alvo === "cura") saida.cura = Math.max(saida.cura ?? 0, v);
    else if (["voo", "nado", "escalada"].includes(alvo)) { if (v) saida.desloca[alvo] = v; } else if (alvo && v) saida.mods.push({ alvo, valor: v });
  }
  if (!Object.keys(saida.desloca).length) delete saida.desloca;
  return saida;
}
export const essenciasAtivas = (system) => ativasDe(system).filter((a) => a.essencia);
export const ativaDaEssencia = (system, id) => essenciasAtivas(system).find((a) => a.essencia === id) ?? null;
const HABILIDADES = "usurpador:";
export const desalmadoAtivo = (system) => ativasDe(system).some((a) => a.linha === `${HABILIDADES}desalmado`);
export const devorarAtivo = (system) => ativasDe(system).some((a) => a.linha === `${HABILIDADES}devorar`);

/** O que entra em magias_ativas. Fica 1 minuto; 1 hora com Forma da Alma. Concentração só se a habilidade copiada for. */
export function novaEssenciaAtiva(system, x, { surto = false, metas = [], vira = [] } = {}) {
  const hora = nivelDeUsurpador(system) >= 15, tempo = surto ? "até o fim do seu turno" : hora ? "1 hora" : "1 minuto", efeitos = x.efeitos ?? [];
  return { linha: `essencia:${x.id}`, essencia: x.id, base: x.nome, nome: x.nome || "Essência sem nome", ciclo: cicloDaEssencia(x), duracao: x.conc ? `Concentração, até ${tempo}` : tempo.replace(/^./, (l) => l.toUpperCase()),
    rodadas: surto || hora ? null : 10, conc: Boolean(x.conc), vaga: "", pessoal: true, mim: true, efeitos, ...(metas.length ? { metas } : {}), ...(vira.length ? { vira } : {}) };
}
/** Devorar e Desalmado: 1 minuto, no mesmo quadro. */
export const habilidadeAtiva = (system, qual) => ({ linha: `${HABILIDADES}${qual}`, base: qual, nome: { devorar: "Devorar", desalmado: "Desalmado" }[qual], ciclo: 0, duracao: "1 minuto", rodadas: 10, conc: false, vaga: "", pessoal: true, mim: true,
  efeitos: qual === "devorar" ? [{ alvo: "cura", valor: curaDeDevorar(system) }] : [] });

/* ---------- Ativar: Essência da Metamagia, Surto e Sifão ---------- */

const METAS = [["mutavel", "Essência Mutável", 2], ["ampliar", "Ampliar Essência", 1], ["camuflar", "Camuflar Essência", 1], ["silenciosa", "Essência Silenciosa", 1]];
const alcanceAMais = (livre) => (livre ? "alcance +3m corpo a corpo, +12m à distância, +9m em cone ou aura" : "alcance +1,5m corpo a corpo, +6m à distância, +4,5m em cone ou aura");
/** Escolhas ao ativar; null = nada a escolher. livre = Tempos de Mudança (todas, sem custo). */
export function escolhasAoAtivar(system, x) {
  const nivel = nivelDeUsurpador(system), livre = temTalentoDeUsurpador(system, "tempos-de-mudanca"), ciclo = cicloDaEssencia(x);
  const metas = nivel >= 5 ? [...METAS.map(([id, nome, pe]) => ({ id, nome, pe: livre ? 0 : pe })), ...(livre ? [{ id: "dupla", nome: "Essência Dupla", pe: 0 }] : [])] : [];
  const outras = metas.length ? estadoDasEssencias(system).lista.filter((y) => y.id !== x.id && cicloDaEssencia(y) <= ciclo).map((y) => [y.id, y.nome || "Essência sem nome"]) : [];
  const custo = custoDaEssencia(x, nivel), modos = [["", `Normal (${custo} PE)`]];
  if (temTalentoDeUsurpador(system, "surto-de-essencia")) modos.push(["surto", `Surto de Essência (${metade(custo)} PE, reação, até o fim do turno)`]);
  if (temTalentoDeUsurpador(system, "sifao-de-poder")) {
    const servem = essenciasAtivas(system).filter((a) => a.essencia !== x.id && a.ciclo === ciclo - 1);
    servem.forEach((a, i) => servem.slice(i + 1).forEach((b) => modos.push([`sifao:${a.id}:${b.id}`, `Sifão de Poder (0 PE, gasta ${a.nome} e ${b.nome})`])));
  }
  return metas.length || modos.length > 1 ? { livre, metas, outras, modos } : null;
}
/** { gasto, surto, sai, metas, vira, notas } do que foi marcado. */
export function contaDaAtivacao(system, x, { modo = "", metas = [], vira = [] } = {}) {
  const custo = custoDaEssencia(x, nivelDeUsurpador(system)), livre = temTalentoDeUsurpador(system, "tempos-de-mudanca"), surto = modo === "surto", sai = modo.startsWith("sifao:") ? modo.split(":").slice(1) : [];
  const nomes = METAS.filter(([id]) => metas.includes(id)), viram = metas.includes("mutavel") ? [...new Set(vira.filter(Boolean))].slice(0, livre ? 2 : 1) : [];
  const nomeDe = (id) => estadoDasEssencias(system).lista.find((y) => y.id === id)?.nome || "outra essência";
  const texto = { mutavel: `no fim da rodada vira ${viram.map(nomeDe).join(", depois ") || "outra essência"}`, ampliar: alcanceAMais(livre), camuflar: `parece parte do seu corpo${livre ? ", por 24 horas" : ""}`, silenciosa: "sem gestos nem palavras" };
  return { gasto: (sai.length ? 0 : surto ? metade(custo) : custo) + (livre ? 0 : nomes.reduce((s, [, , pe]) => s + pe, 0)), surto, sai, vira: viram, metas: nomes.map(([id]) => id),
    notas: [...nomes.map(([id, nome]) => `${nome}: ${texto[id]}`), ...(metas.includes("dupla") ? ["Essência Dupla: ative a mesma essência uma segunda vez, na mesma ação e sem custo"] : []), ...(surto ? ["Surto de Essência: some no fim do seu turno"] : []), ...(sai.length ? ["Sifão de Poder"] : [])] };
}

/* ---------- Contas e rolagens ---------- */

/** Números que valem para todas: { mod, nivel, cd, chama, margem, mult, conduite, toque }. ficha: FichaRoll20. */
export function contasDasEssencias(system, ficha) {
  const nivel = nivelDeUsurpador(system), reserva = Object.values(system.rep_pms ?? {}).find((l) => l.xpm_classe === CLASSE);
  const mod = ficha.numero(/\w+_mod/.exec(reserva?.xpm_habilidade ?? "")?.[0] ?? "sab_mod"), colheita = temTalentoDeUsurpador(system, "colheita-sombria") ? 1 : 0;
  const ligado = temTalentoDeUsurpador(system, "conduite-de-alma") && estadoDasEssencias(system).cond ? 3 : 0;
  return { mod, nivel, chama: nivel >= 10 ? mod : 0, colheita, conduite: ligado, cd: ficha.numero("magia_cd") - ficha.numero("magia_cd_hab") + mod + (desalmadoAtivo(system) ? 3 : 0),
    glutao: Math.max(0, Math.min(mod, nivel)), ataque: Object.fromEntries(["cac", "dis"].map((t) => [t, ficha.numero(`toque_${t}`) - ficha.numero(`toque_${t}_hab`) + mod + ligado])) };
}
const mais = (n) => (n ? ` ${n < 0 ? "-" : "+"} ${Math.abs(n)}` : ""), curta = (f) => f.replace(/\s+/g, "");
const formulaValida = (t) => /^[\dd+\-*/() ]+$/i.test(t) && /\d/.test(t);
/** Um ataque da essência pronto para mostrar e rolar. */
export function contaDoAtaque(l, c) {
  const rola = l.tipo === "cac" || l.tipo === "dis", escrito = String(l.dano ?? "").trim(), vale = formulaValida(escrito), bonus = c.chama + (l.tipo === "cura" ? 0 : c.conduite);
  return { rola, ataque: rola ? c.ataque[l.tipo] : null, dano: vale ? `${escrito}${mais(bonus)}` : "", texto: vale ? "" : escrito, margem: Math.max(2, (inteiro(l.margem) || 20) - c.colheita), mult: (inteiro(l.mult) || 2) + c.colheita };
}
export function macroDoAtaque(x, l, c, notas = []) {
  const a = contaDoAtaque(l, c), nome = `${x.nome || "Essência"}${l.nome ? `: ${l.nome}` : ""}`, rotulo = l.tipo === "cura" ? "Cura" : "Dano", tipo = l.dtipo ? ` de ${l.dtipo}` : "", fim = notas.map((n) => ` {{Ajustes=${n}}}`).join("");
  const teste = l.teste || l.tipo === "area" ? ` {{Teste=${l.teste ? `${l.teste}, ` : ""}CD ${c.cd}}}` : "", alcance = x.alcance || x.area ? ` {{Alcance=${[x.alcance, x.area].filter(Boolean).join(", ")}}}` : "", livre = a.texto ? ` {{${rotulo}=${a.texto}${tipo}}}` : "";
  if (!a.rola) return `&{template:default} {{name=${nome}}}${a.dano ? ` {{${rotulo}=[[${a.dano}]]${tipo}}}` : livre}${teste}${alcance}${fim}`;
  const margem = `${a.margem < 20 ? `${a.margem}-20` : "20"}/x${a.mult}`;
  if (!a.dano) return `&{template:default} {{name=${nome}}} {{Ataque=[[1d20cs>${a.margem}${mais(a.ataque)}]] (crítico ${margem})}}${livre}${teste}${alcance}${fim}`;
  // A mesma conta da macro das armas: $[[0]] é o ataque e $[[3]] o multiplicador (1 sem crítico)
  return `&{template:default} [[ {[[ {[[1d20cs>${a.margem} + ${a.ataque}]], -9999}>[[${a.margem} + ${a.ataque}]] ]]*${a.mult}, 1}dl1 ]] {{name=${nome}}} {{Ataque=$[[0]] (crítico ${margem})}} {{Dano=[[(${a.dano})*$[[3]]]]${tipo}}}${teste}${alcance}${fim}`;
}
/** PV temporários de Autofagia: 2 vezes o custo original, 4 a partir do 10º nível. */
export const pvDaAutofagia = (system, ativa) => inteiro(ativa.ciclo) * (nivelDeUsurpador(system) >= 10 ? 4 : 2);
export const quantasDaLendaria = (system) => { const n = nivelDeUsurpador(system); return n >= 20 ? 99 : n >= 12 ? 2 : 1; };

/* ---------- Painel da aba Magias ---------- */

const menu = (pares, valor) => pares.map(([v, t]) => ({ v, t, sel: String(valor ?? "") === String(v) }));
/** Contexto do bloco Essências (magias.hbs); null = não é Usurpador. */
export function painelDasEssencias(system, ficha, { detalhes = {} } = {}) {
  const nivel = nivelDeUsurpador(system);
  if (!nivel) return null;
  const c = contasDasEssencias(system, ficha), e = estadoDasEssencias(system), tem = (t) => temTalentoDeUsurpador(system, t), reserva = Object.values(system.rep_pms ?? {}).find((l) => l.xpm_classe === CLASSE), pe = inteiro(reserva?.xpm_atual);
  const limite = limiteDeEssencias(system, ficha.numero("meio_nivel"), c.mod), evoluidas = nivel >= 15 ? e.lista.filter((x) => x.ev).length : 0, contam = e.lista.length - evoluidas, maximo = ndMaximo(system), uso = (chave) => {
    const l = Object.values(system.rep_talento ?? {}).find((t) => `talento:${slug(t.nome)}` === chave); return l ? inteiro(l.usos_atual) : 0; };
  const lista = e.lista.map((x) => {
    const ativa = ativaDaEssencia(system, x.id), custo = custoDaEssencia(x, nivel), ciclo = cicloDaEssencia(x), nd = x.nd === "0.5" ? "½" : x.nd;
    return { id: x.id, nome: x.nome || "Essência sem nome", ciclo, origem: [`${ciclo}º ciclo`, `ND ${nd}`, x.monstro].filter(Boolean).join(" · "), custo, falta: custo > pe, ativa: ativa ? { id: ativa.id, vira: (ativa.vira ?? []).map((id) => ({ id, nome: e.lista.find((y) => y.id === id)?.nome || "outra" })) } : null,
      autofagia: Boolean(ativa && tem("autofagia")), dados: [["Ação", x.acao], ["Alcance", x.alcance], ["Área ou alvo", x.area]].filter(([, v]) => v).map(([rotulo, valor]) => ({ rotulo, valor })), conc: Boolean(x.conc), ev: Boolean(x.ev && nivel >= 15),
      alto: Number(x.nd) > maximo ? `ND ${nd} passa do seu máximo (ND ${maximo})` : "", glutao: c.glutao, desc: x.desc,
      ataques: (x.ataques ?? []).map((l, n) => { const a = contaDoAtaque(l, c); return { n, nome: l.nome || TIPOS_DE_ATAQUE[l.tipo] || "Ataque", ataque: a.rola ? `${a.ataque < 0 ? "−" : "+"}${Math.abs(a.ataque)}` : "", rotulo: l.tipo === "cura" ? "Cura" : "Dano", dano: a.dano ? curta(a.dano) : a.texto, dtipo: l.dtipo,
        critico: a.rola ? `${a.margem < 20 ? `${a.margem}-20` : "20"}/x${a.mult}` : "", teste: l.teste || l.tipo === "area" ? `${l.teste ? `${l.teste}, ` : ""}CD ${c.cd}` : "" }; }),
      efeitos: (x.efeitos ?? []).filter((l) => l.alvo).map((l) => `${ALVOS_DOS_EFEITOS.find(([v]) => v === l.alvo)?.[1] ?? l.alvo}${l.alvo === "imune" ? "" : ` ${/^[a-z]/.test(l.alvo) || /^[-−+]/.test(String(l.valor)) ? "" : "+"}${l.valor || "0"}`}${l.quais ? ` ${l.quais}` : ""}`).join(", "),
      aberta: Boolean(detalhes[`ess-${x.id}`] ?? !x.nome), podeEvoluir: nivel >= 15,
      editar: { nome: x.nome, monstro: x.monstro, acao: x.acao, alcance: x.alcance, area: x.area, desc: x.desc, conc: Boolean(x.conc), ev: Boolean(x.ev), nds: NDS.map((v) => ({ v, t: v === "0.5" ? "½" : v, sel: String(x.nd) === v })),
        ataques: (x.ataques ?? []).map((l, n) => ({ n, ...l, tipos: menu(Object.entries(TIPOS_DE_ATAQUE), l.tipo), rola: l.tipo === "cac" || l.tipo === "dis" })), efeitos: (x.efeitos ?? []).map((l, n) => ({ n, ...l, alvos: menu(ALVOS_DOS_EFEITOS, l.alvo), detalhe: ["rd", "re", "imune"].includes(l.alvo), semValor: l.alvo === "imune" })) } };
  }).sort((a, b) => Boolean(b.ativa) - Boolean(a.ativa) || a.ciclo - b.ciclo || a.nome.localeCompare(b.nome, "pt-BR"));
  const botoes = [{ acao: "obs", nome: "Observando", ativo: Boolean(e.obs) || nivel >= 20, dica: `Aprender: ${acaoDeAprender(nivel)}. Enquanto observa, você abre a guarda` }];
  if (nivel >= 10) botoes.push({ acao: "absorver", nome: "Absorção", dica: "Derrotou um inimigo: recupera PE igual ao ND dele" });
  if (tem("devorar")) botoes.push({ acao: "devorar", nome: `Devorar (Cura Acelerada ${curaDeDevorar(system)})`, ativo: devorarAtivo(system), dica: "Ao usar Glutão, por 1 minuto" });
  if (tem("desalmado")) botoes.push({ acao: "desalmado", nome: "Desalmado (+3 CD)", ativo: desalmadoAtivo(system), dica: "Ao recuperar PE com Absorção, por 1 minuto. Liga junto quando você usa o botão Absorção" });
  if (tem("conduite-de-alma")) botoes.push({ acao: "cond", nome: "Conduite (+3)", ativo: Boolean(e.cond), dica: "Ataque e dano das essências na rodada em que são criadas. Desliga no começo do seu turno" });
  if (tem("resistencia-lendaria")) botoes.push({ acao: "lendaria", nome: "Resistência Lendária", resta: String(uso(LENDARIA)), dica: "Reação: gasta uma essência ativa para se livrar de condições" });
  return { total: lista.length, contam, limite, passou: contam > limite, evoluidas, evPassou: evoluidas > 3, evolui: nivel >= 15, maximo, autofagias: tem("autofagia") ? uso(AUTOFAGIA) : null, vezes: nivel >= 10 ? 4 : 2, botoes, lista, modelos: Object.entries(MODELOS).map(([v, m]) => ({ v, t: m.nome })),
    notas: [...(tem("manipulacao-de-essencias") ? ["Manipulação de Essências: você escolhe quem é afetado nas áreas."] : []), ...(tem("fome-de-alma") ? ["Fome de Alma: a Absorção pode ir para um aliado, que recupera PE, PM ou PV na ficha dele."] : []),
      ...(tem("professor-de-monstros") ? [`"Professor" de Monstros: no descanso longo, até ${Math.max(0, 1 + c.mod)} criaturas ganham +${Math.floor(Math.max(0, c.mod) / 2)} contra uma das suas essências.`] : [])] };
}
