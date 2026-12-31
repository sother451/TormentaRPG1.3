/**
 * Aba Habilidades: energia, fúria e usos da classe no topo; "Em jogo" (o que se usa na mesa) e "Todas".
 *
 * Em jogo entra sozinho o que tem usos, custo, postura ou contagem no nome ("9 Usos"); a estrela muda isso (xtal_jogo).
 * O visual, a busca e os filtros são os da aba Magias (ligarAbaDeMagias).
 */
import { AVISO_SEMANAL, SEMANAIS } from "./cronomante.mjs";
import { FICHA } from "./campos.mjs";
import { chaveDaMusica, quadroDoBardo } from "./bardo.mjs";
import { FURIA, duracaoDaFuria, furiaDe } from "./barbaro.mjs";
import { curaTenaz, dadoHeroico } from "./guerreiro.mjs";
import { custoEmPm } from "./ajustes-de-magia.mjs";
import { slug } from "./texto.mjs";

const inteiro = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
const semAcento = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CONTAGEM_NO_NOME = /\busos?\b|\/\s*dia\b/i;

function camposDaLinha(id, linha, { custo }) {
  const defs = FICHA.repetiveis.talento.salvos;
  const campo = (chave, rotulo, tipo, extra = {}) => ({ nome: `system.rep_talento.${id}.${chave}`, rotulo, valor: linha[chave] ?? defs[chave].inicial, [tipo]: true, ...extra });
  const menu = (chave, rotulo, nomes = {}) => {
    const c = campo(chave, rotulo, "menu");
    return { ...c, opcoes: defs[chave].opcoes.map((v) => ({ v, t: nomes[v] ?? /@\{(\w+)_mod\}/.exec(v)?.[1].toUpperCase() ?? v, sel: String(c.valor) === v })) };
  };
  return {
    curtos: [campo("nome", "Nome", "texto", { largo: true }), menu("tipo", "Tipo"),
      ...(custo ? [campo("xtal_custo", "Custo", "numero")] : []),
      campo("usos_atual", "Usos que restam", "numero"),
      menu("usos_nivel", "Usos: nível", { 0: "Não soma", "@{nivel}": "Nível", "@{meio_nivel}": "Metade do nível" }),
      menu("usos_habilidade", "Usos: atributo", { 0: "Não soma" }),
      campo("usos_temp", "Usos: fixo", "numero", { dica: "Número somado ao máximo. Para 3 usos por dia, escreva 3" })],
    textos: [campo("descricao", "Texto", "area"), campo("macro", "Macro do botão", "area")]
  };
}

/** O que já foi escolhido na linha, para ler sem abrir. */
const escolhasFeitas = (escolhas) => (escolhas ?? []).filter((e) => !e.caixa).map((e) => e.resumo).filter(Boolean).join(", ");

/**
 * Contexto do template habilidades.hbs.
 * @param {object} fonte  system do ator
 * @param {import("./motor.mjs").FichaRoll20} ficha
 * @param {Record<string, object[]>} grupos  grupos_talento de contextoDaProgressao (com escolhas, uso, reserva, lamina e aviso)
 * @param {{catalogo?: object|null, ui?: {lista?: string}, detalhes?: object}} opcoes
 */
export function abaDeHabilidades(fonte, ficha, grupos, { catalogo = null, ui = {}, detalhes = {} } = {}) {
  const nomeDaClasse = (id) => catalogo?.classes?.find((c) => c.id === id)?.nome ?? "";
  const bardo = quadroDoBardo(fonte, { meio: ficha.numero("meio_nivel"), car: ficha.numero("car_mod"), detalhes, catalogo });
  const reservas = [];
  const linhas = [];
  // O que se consulta na mesa primeiro; raça e proficiências no fim
  for (const [grupo, itens] of ["habilidades", "opcoes", "classe", "gerais", "raca", "bonus"].map((g) => [g, grupos[g] ?? []])) {
    let cabecalho = "";
    for (const l of itens) {
      cabecalho = l.cabecalho || cabecalho; // só a primeira da família traz o título
      const { id, v, uso = null, reserva = null, lamina = null } = l;
      const nome = String(v.nome ?? "").trim(), concedido = String(v.xtal_concedido ?? "");
      const maximo = inteiro(v.max_usos), atual = inteiro(v.usos_atual);
      if (reserva) {
        reservas.push({ ...reserva, id, de: nome, atual, maximo, campo: `system.rep_talento.${id}.usos_atual`,
          parte: maximo > 0 ? Math.max(0, Math.min(100, Math.round((atual / maximo) * 100))) : 0, pouco: maximo > 0 && atual <= maximo / 4 });
      }
      const furia = concedido === FURIA ? furiaDe(fonte) : null;
      // Em fúria: as rodadas no topo, ao lado das outras reservas
      if (furia?.ativa) {
        const dura = Math.max(furia.rodadas, furia.livre ? 1 : duracaoDaFuria(fonte, ficha.numero("con_mod")));
        reservas.push({ id, nome: "Rodadas de fúria", de: nome, furia: true, atual: furia.rodadas, maximo: dura, campo: "", parte: Math.round((furia.rodadas / dura) * 100), pouco: furia.rodadas <= 1 });
      }
      const contador = !reserva && (maximo > 0 || atual > 0) ? { atual, maximo, campo: `system.rep_talento.${id}.usos_atual`, aviso: SEMANAIS.includes(concedido || `talento:${slug(nome)}`) ? AVISO_SEMANAL : "" } : null;
      const pm = custoEmPm(fonte, v, { catalogo, numero: (c) => ficha.numero(c) });
      const temCusto = Boolean(uso?.usavel);
      const resta = temCusto ? uso.reserva?.atual ?? null : pm ? inteiro(fonte.rep_pms[pm.reserva].xpm_atual) : null;
      const gasto = temCusto ? uso.custo : pm?.minimo ?? 0;
      const doQue = temCusto ? uso.nomeDaReserva : "PM";
      const custo = temCusto ? `${gasto}${uso.variavel ? "+" : ""}` : pm ? `${gasto}${pm.maximo > pm.minimo ? "+" : ""} PM` : "";
      const chave = uso?.postura ? "uma postura por vez" : uso?.mantem ? "+4 na CA até a próxima rodada" : uso?.grito?.liga ? "até a fúria terminar" : uso?.investida ? "até o fim da próxima rodada" : lamina ? "golpes custam menos" : "";
      const usavel = Boolean(contador || temCusto || pm || uso?.heroica || concedido === FURIA);
      // As músicas têm o quadro próprio
      const automatico = !(bardo && chaveDaMusica(v.xtal_opcao)) && Boolean(usavel || chave || CONTAGEM_NO_NOME.test(nome));
      const escolha = String(v.xtal_jogo ?? "");
      const emJogo = escolha ? escolha === "sim" : automatico;
      const nivel = grupo === "habilidades" ? /^[^\n]*?, (\d+º nível)/.exec(v.descricao ?? "")?.[1] ?? "" : "";
      const familia = grupo === "opcoes" ? "" : cabecalho;
      const escolhas = l.escolhas ?? [], pendentes = escolhas.reduce((n, e) => n + (e.pendentes || 0), 0);
      const classe = nomeDaClasse(concedido.split(":")[0]);
      const rotulo = { raca: "Raça", bonus: "Talentos bônus da classe", habilidades: classe || "Habilidades de classe", opcoes: cabecalho, classe: "Talentos de classe", gerais: "Talentos" }[grupo];
      const falta = l.aviso ?? "";
      linhas.push({
        id, grupo: rotulo, nome: nome || "Sem nome", detalhe: [familia, nivel, escolhasFeitas(escolhas)].filter(Boolean).join(" · "),
        falta, pendentes, escolhas, contador, acabou: Boolean(contador && atual <= 0), chave, ativa: Boolean(uso?.ativa || fonte.rep_talento[id]?.xtal_ativa || lamina?.ativa || furia?.ativa),
        usavel, custo, semReserva: resta !== null && gasto > resta,
        botao: uso?.heroica ? `Rolar 1d${dadoHeroico(fonte.rep_talento[id])}` : uso?.tenaz || furia?.ativa ? "Passar rodada" : furia ? "Entrar em fúria" : uso?.prepara || uso?.grito?.prepara || uso?.tecnica?.prepara || uso?.ensinamento?.prepara ? "Preparar" : "Usar",
        // Cartão de Em jogo: sem a linha "Guerreiro, 8º nível."
        resumo: String(v.descricao ?? "").replace(/^[^\n]*?, \d+º nível\.?\s*\n/, "").trim(),
        dicaDoBotao: furia ? (furia.ativa ? "Conta a rodada e aplica a cura" : "Gasta um uso, liga os bônus e conta as rodadas") : uso?.tenaz ? `Gasta uma rodada e cura ${curaTenaz(ficha.numero("con_mod"))} PV` : uso?.heroica ? "No resultado máximo, ganha 1 ponto de ação e o dado aumenta"
          : uso?.prepara ? `Gasta ${gasto} de ${doQue} e vale no próximo ataque` : custo ? `Desconta ${custo.replace(" PM", "")} de ${doQue}${resta === null ? "" : ` (restam ${resta})`} e manda o texto ao chat` : contador ? "Desconta um uso e manda o texto ao chat" : "Manda o texto ao chat",
        emJogo, texto: String(v.descricao ?? "").trim(), maximo, daRegra: Boolean(String(v.xtal_reserva ?? "").trim()),
        editar: camposDaLinha(id, v, { custo: temCusto }),
        lendo: Boolean(detalhes[`hab-jogo-${id}`]), aberta: Boolean(detalhes[`hab-${id}`] ?? !nome), editando: Boolean(detalhes[`hab-ed-${id}`] ?? !nome),
        busca: semAcento([nome, rotulo, familia, escolhasFeitas(escolhas), v.descricao].join(" ")),
        filtros: { origem: rotulo, uso: usavel || chave ? "Com usos ou custo" : "Sem gasto", aviso: falta ? "Sem o pré-requisito" : pendentes ? "Falta escolher" : "" }
      });
    }
  }
  const agrupar = (lista) => [...new Set(lista.map((l) => l.grupo))].map((rotulo) => ({ rotulo, linhas: lista.filter((l) => l.grupo === rotulo) }));
  const emJogo = linhas.filter((l) => l.emJogo);
  const ROTULOS = { origem: "Origem", uso: "Uso", aviso: "Avisos" };
  const filtros = Object.entries(ROTULOS).map(([chave, rotulo]) => ({ chave, rotulo,
    opcoes: [...new Set(linhas.map((l) => l.filtros[chave]).filter(Boolean))].map((v) => ({ v, t: v })) }))
    .filter((f) => f.opcoes.length > (f.chave === "aviso" ? 0 : 1));
  // Listas com os nomes da aba Magias (é o mesmo código que troca e filtra): preparadas = Em jogo, conhecidas = Todas
  return { lista: ui.lista ?? (emJogo.length || bardo ? "preparadas" : "conhecidas"), bardo, reservas, filtros,
    emJogo: { total: emJogo.length, contagem: emJogo.length + (bardo?.cartoes.length ?? 0), grupos: agrupar(emJogo) }, todas: { total: linhas.length, grupos: agrupar(linhas) } };
}
