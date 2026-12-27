/**
 * Raças (bloco "Raça" da aba Progressão).
 * - Atributos: 38 das 40 raças da 1.3 escolhem entre +4/+2/−2 ou +2/+2 (atributos diferentes); Moreau: +2;
 *   Nimbus: +4 sorteado. O jogador escolhe o pacote e os atributos; os valores somam em Outros do atributo
 *   (FichaRoll20.atributosDaProgressao), como o +1 dos níveis pares.
 * - Tamanho e deslocamento (terra, voo, natação, escalada) entram sozinhos ao escolher a raça; raças de dois
 *   tamanhos (Aggelus, Hengeyokai, Nimbus, Sulfure) têm o seletor de tamanho, que troca também o deslocamento.
 * - Bônus, armas naturais, talentos e escolhas da raça (deformidade, arma de elfo...): tracos-raciais.mjs.
 * Escolhas ficam em system.xprog_raca (JSON {raca, pacote: "4/2/-2", atributos: ["CON", ...], tamanho, tracos: {id: [nomes]}, feito}).
 * Puro (testável em Node).
 */
import { escolhasDaRaca, mudarTraco } from "./tracos-raciais.mjs";

const ATRIBUTOS = ["FOR", "DES", "CON", "INT", "SAB", "CAR"];

const TAMANHOS = { "mínimo": "2", "minimo": "2", pequeno: "1", "médio": "0", medio: "0", grande: "-1", enorme: "-2" };
export const NOME_DO_TAMANHO = { "2": "Mínimo", "1": "Pequeno", "0": "Médio", "-1": "Grande", "-2": "Enorme" };
const texto = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/[−–]/g, "-").replace(/\s+/g, " ");
const metros = (m) => (m ? Number(m[1]) : 0);

/**
 * Regras de uma raça lidas do texto do compêndio.
 * @returns {{pacotes: string[], nota: string, tamanhos: {tamanho, deslocamento}[], voo, nado, escalada}}
 */
export function regraDaRaca(descricao) {
  const t = texto(descricao);
  let pacotes = [];
  let nota = "";
  if (/\+4\s*,\s*\+2 e -2,? ou,? \+2 e \+2/i.test(t)) pacotes = ["4/2/-2", "2/2"];
  else if (/\+4 em uma única habilidade, escolhida aleatoriamente/i.test(t)) { pacotes = ["4"]; nota = "atributo sorteado na mesa"; }
  else {
    const m = /Habilidades:\s*Você recebe \+(\d+)/i.exec(t);
    if (m) pacotes = [m[1]];
  }

  const trechoTamanho = (/Tamanho:\s*Tamanho ([^.:,]+)/i.exec(t)?.[1] ?? "").toLowerCase();
  const nomes = trechoTamanho.split(/\s+ou\s+/).map((s) => s.trim().split(/\s+/)[0]).filter((s) => TAMANHOS[s]);
  const geral = metros(/Deslocamento:\s*[^.]*?(\d+)\s*(?:m\b|metros)/i.exec(t));
  const porTamanho = (nome) => {
    const re = new RegExp(`(?:tamanho )?${nome}s?\\s+t[êe]m deslocamento (?:b[áa]sico )?(?:de )?(\\d+)\\s*m`, "i");
    return metros(re.exec(t)) || geral;
  };
  const tamanhos = (nomes.length ? nomes : ["médio"]).map((n) => ({
    tamanho: TAMANHOS[n],
    deslocamento: nomes.length > 1 ? porTamanho(n.replace(/[éê]/, "[ée]")) : geral
  }));
  return {
    pacotes, nota, tamanhos,
    voo: metros(/(\d+)\s*(?:m|metros) em voo/i.exec(t)) || metros(/voo (\d+)\s*m/i.exec(t))
      || metros(/voar (?:a uma velocidade|com deslocamento) de (\d+)\s*m/i.exec(t)),
    nado: metros(/nata[çc][ãa]o (\d+)\s*m/i.exec(t)),
    escalada: metros(/(\d+)\s*m em escalada/i.exec(t))
  };
}

export const lerEscolhaDaRaca = (system) => {
  try {
    const e = JSON.parse(system.xprog_raca || "{}") ?? {};
    return typeof e === "object" ? e : {};
  } catch {
    return {};
  }
};

/** Bônus de atributo da raça (chave em minúsculas: "for"), só se a escolha é da raça que está na ficha. */
export function bonusDaRaca(system) {
  const e = lerEscolhaDaRaca(system);
  const soma = {};
  if (!e.raca || e.raca !== String(system.raca ?? "").trim() || !e.pacote) return soma;
  const valores = String(e.pacote).split("/").map(Number);
  valores.forEach((v, i) => {
    const a = String(e.atributos?.[i] ?? "").toLowerCase();
    if (a && Number.isFinite(v)) soma[a] = (soma[a] ?? 0) + v;
  });
  return soma;
}

const sinal = (v) => (v > 0 ? `+${v}` : String(v));
const rotuloDoPacote = (p) => p.split("/").map((v) => sinal(Number(v))).join(" / ");

/** Nomes de fichas antigas e do dia a dia que não são só o singular do nome de hoje. */
const ALIAS_RACA = { anao: "anoes", lefeu: "lefou", qarren: "qareen", trog: "trogloditas" };

/** Chave da raça: sem acento, hífen nem plural ("Meio Orc" = "Meio-Orcs", "Anão" = "Anões"). */
export function chaveDaRaca(nome) {
  const slug = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const s = slug(nome);
  return (ALIAS_RACA[s] ?? s).split("-").map((p) => (p.length > 3 ? p.replace(/s$/, "") : p)).join("-");
}

/** Raça do índice pelo nome da ficha (aceita "Elfo" para "Elfos", sem acento/maiúscula). */
export function racaDoIndice(indice, nome) {
  const s = chaveDaRaca(nome);
  if (!s) return null;
  const achado = Object.keys(indice ?? {}).find((n) => chaveDaRaca(n) === s);
  return achado ? { nome: achado, ...indice[achado] } : null;
}

/**
 * Bloco "Raça" da aba Progressão.
 * @returns {{nome, conhecida, pacotes, pacote, campos, tamanhos, pendentes, nota}|null}
 */
export function blocoDaRaca(system, indice) {
  const nomeNaFicha = String(system.raca ?? "").trim();
  if (!nomeNaFicha) return { nome: "", conhecida: false, pendentes: 1 };
  const raca = racaDoIndice(indice, nomeNaFicha);
  if (!raca) return { nome: nomeNaFicha, conhecida: false, pendentes: 0 };
  const e = lerEscolhaDaRaca(system);
  const mesma = e.raca === nomeNaFicha;
  const pacote = mesma && raca.pacotes.includes(e.pacote) ? e.pacote : (raca.pacotes.length === 1 ? raca.pacotes[0] : "");
  const atributos = mesma ? (e.atributos ?? []) : [];
  const valores = pacote ? pacote.split("/").map(Number) : [];
  let pendentes = pacote ? 0 : 1;
  const campos = valores.map((v, i) => {
    const escolhido = atributos[i] ?? "";
    if (!escolhido) pendentes++;
    const usados = new Set(atributos.filter((a, j) => a && j !== i && j < valores.length));
    return { indice: i, rotulo: sinal(v), escolhido, opcoes: ATRIBUTOS.map((a) => ({ id: a, bloqueado: usados.has(a) })) };
  });
  const tamanhoAtual = String(system.tamanho ?? "0");
  const escolhas = escolhasDaRaca(system);
  for (const x of escolhas) pendentes += x.faltam;
  return {
    nome: raca.nome, conhecida: true, nota: raca.nota,
    pacotes: raca.pacotes.length > 1 ? raca.pacotes.map((p) => ({ id: p, rotulo: rotuloDoPacote(p), escolhido: p === pacote })) : [],
    pacoteUnico: raca.pacotes.length === 1 ? rotuloDoPacote(raca.pacotes[0]) : "",
    pacote, campos, escolhas, pendentes,
    tamanhos: raca.tamanhos.length > 1 ? raca.tamanhos.map((t) => ({
      id: t.tamanho, rotulo: `${NOME_DO_TAMANHO[t.tamanho]} (${t.deslocamento}m)`, escolhido: t.tamanho === tamanhoAtual
    })) : [],
    resumo: [
      NOME_DO_TAMANHO[raca.tamanhos[0].tamanho] + (raca.tamanhos.length > 1 ? " ou " + NOME_DO_TAMANHO[raca.tamanhos[1].tamanho] : ""),
      `deslocamento ${raca.tamanhos.map((t) => `${t.deslocamento}m`).join("/")}`,
      raca.voo && `voo ${raca.voo}m`, raca.nado && `natação ${raca.nado}m`, raca.escalada && `escalada ${raca.escalada}m`
    ].filter(Boolean).join(", ")
  };
}

/**
 * Update de uma escolha no bloco Raça, ou da troca de raça (mudanca = { raca: true }).
 * - raca: tamanho e deslocamentos da raça (o primeiro tamanho, se tiver dois) e escolha zerada;
 * - pacote: troca o pacote (zera os atributos);
 * - atributo: { indice, valor };
 * - tamanho: tamanho e o deslocamento desse tamanho;
 * - traco: { id, nome, marcar } (caixa) ou { id, nome } (lista): escolha da raça (tracos-raciais.mjs).
 */
export function atualizacaoDeRaca(system, indice, mudanca) {
  const nome = String(system.raca ?? "").trim();
  const raca = racaDoIndice(indice, nome);
  if (!raca) return {};
  const atual = lerEscolhaDaRaca(system);
  const e = atual.raca === nome ? { ...atual, atributos: [...(atual.atributos ?? [])] } : { raca: nome, pacote: "", atributos: [], ...(atual.feito ? { feito: atual.feito } : {}) };
  const update = {};
  const usarTamanho = (t) => {
    const def = raca.tamanhos.find((x) => x.tamanho === t) ?? raca.tamanhos[0];
    update["system.tamanho"] = def.tamanho;
    if (def.deslocamento) update["system.deslocamento_valor"] = def.deslocamento;
  };
  if (mudanca.raca) {
    if (atual.raca === nome) return {};
    usarTamanho(raca.tamanhos[0].tamanho);
    update["system.deslocamento_voo"] = raca.voo;
    update["system.deslocamento_nado"] = raca.nado;
    update["system.deslocamento_escalada"] = raca.escalada;
  }
  if (mudanca.pacote !== undefined) { e.pacote = raca.pacotes.includes(mudanca.pacote) ? mudanca.pacote : ""; e.atributos = []; }
  if (mudanca.atributo) e.atributos[mudanca.atributo.indice] = ATRIBUTOS.includes(mudanca.atributo.valor) ? mudanca.atributo.valor : "";
  if (mudanca.traco) mudarTraco(system, e, mudanca.traco);
  if (mudanca.tamanho !== undefined) usarTamanho(String(mudanca.tamanho));
  if (!e.pacote && raca.pacotes.length === 1) e.pacote = raca.pacotes[0];
  update["system.xprog_raca"] = JSON.stringify(e);
  return update;
}
