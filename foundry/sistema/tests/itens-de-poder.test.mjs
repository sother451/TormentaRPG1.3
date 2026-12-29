/* Itens de poder, varinhas e cajados. Rodar: node tests/itens-de-poder.test.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import { ajustesDaMagia, ajustesDaVarinha, contaDoLancamento, macroAjustada } from "../module/roll20/ajustes-de-magia.mjs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { ataquesDaMagia, emColunas, macroCurta } from "../module/roll20/chat-da-magia.mjs";
import { descansoLongo } from "../module/roll20/descanso.mjs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import * as forja from "../module/roll20/forja.mjs";
import * as poder from "../module/roll20/itens-de-poder.mjs";
import * as itens from "../module/roll20/itens-magicos.mjs";
import { atualizacaoDeEquipar, linhaDeInventario } from "../module/roll20/inventario.mjs";
import { htmlDaForja } from "../module/roll20/janela-forja.mjs";
import { executarMacro } from "../module/roll20/macro.mjs";
import { macroDeMagia, noCompendio, versoesDaMagia } from "../module/roll20/magias.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";
import { contexto } from "../module/roll20/pecas-magicas.mjs";
import { textoDasMagias } from "../ferramentas/magias-da-forja.mjs";

const igual = assert.deepEqual, ler = (n) => JSON.parse(fs.readFileSync(new URL(`../data/${n}.json`, import.meta.url), "utf8"));
const MAGIAS = ler("magias"), INDICE = ler("magias-indice"), MAGICOS = ler("itens-magicos");
const CATALOGO = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
let n = 0;
const op = { novoId: () => `n${++n}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) };
function aplicar(s, update) {
  for (const [k, v] of Object.entries(update)) {
    const partes = k.split(".").slice(1), fim = partes.pop();
    let o = s;
    for (const p of partes) o = o[p] ??= {};
    if (fim.startsWith("-=")) delete o[fim.slice(2)]; else o[fim] = v;
  }
  return s;
}
function sincronizar(s) {
  for (let i = 0; i < 20; i++) {
    const u = { ...itens.sincronizacaoDeVagas(s, op), ...itens.sincronizacaoDasPecas(s, op), ...sincronizacaoDeModificadores(s, op) };
    if (!Object.keys(u).length) return s;
    aplicar(s, u);
  }
  throw new Error("a sincronização não para");
}
const R = (tipo, mais = {}) => ({ ...forja.receitaVazia(tipo), ...mais });
const novo = (rep_itens, mais = {}) => ({ for_valor: 10, des_valor: 10, con_valor: 10, int_valor: 18, sab_valor: 10, car_valor: 10, magia_cd_mod: "@{int_mod}", rep_class: { c: { xclass_nome: "Necromante", xclasse_nivel: 10 } }, rep_itens, ...mais });
const usar = (receita, mais = {}) => { const s = novo({ x: forja.linhaForjada(receita) }, mais); return sincronizar(aplicar(s, atualizacaoDeEquipar(s, "x", true, op))); };
const doCompendio = (nome) => linhaDeInventario(MAGICOS.find((i) => i.name === nome));
const linha = (nome) => linhaDeItem(MAGIAS.find((m) => m.name === nome)).dados;
const conta = (s, nome, pm = 0) => { const a = ajustesDaMagia(s, linha(nome), { catalogo: CATALOGO, nivel: pm }); return contaDoLancamento(pm, a, null, { system: s }); };
const id = (nome) => forja.achadaNaForja(nome).id;

/* A lista gerada está em dia */
assert.equal(fs.readFileSync(new URL("../module/roll20/magias-da-forja.mjs", import.meta.url), "utf8").replace(/\r/g, ""), textoDasMagias());

/* Item de poder +5 com Arcano II e Magia Poderosa: sobra +2, e a CD ganha o bônus do item Médio */
{
  const r = R("poder", { base: "Cajado", bonus: 5, encantos: { arcano: 2 }, poderes: ["magia-poderosa"], escolhas: { escolaArcano: "Evocação" } });
  igual(forja.problemas(r), []);
  const antes = new FichaRoll20(novo({})), s = usar(r), depois = new FichaRoll20(s);
  igual([depois.numero("magia_cd") - antes.numero("magia_cd"), depois.numero("dano_magia") - antes.numero("dano_magia")], [4, 2]);
  igual([s.item1 ?? "", s.rep_arma ?? {}], ["", {}]); // não ocupa vaga nem vira arma
  const fogo = conta(s, "Bola de Fogo", 3);
  igual([fogo.dano, fogo.ataque, fogo.gasto], [2, 0, 3]); // Evocação; sem ataque
  igual(conta(s, "Invisibilidade", 2).dano, 0);
  const toque = conta(s, "Toque Chocante", 1);
  igual([toque.ataque, toque.dano], [4, 2]); // +2 do item e +2 do Arcano
  const info = itens.itensDoInventario(s).x;
  assert.match(info.resumo, /ataque de magias \+2.*CD das magias \+4.*Dano das magias \+2/);
  igual(info.magias.map((m) => [m.texto, m.falta]), [["Bala de Força: 3 de 3 hoje", false]]);
}
/* Item +0: ataque +1 da obra-prima; Focalizador tira PM, mínimo 1 */
{
  const s = usar(R("poder", { bonus: 4, encantos: { focalizador: 4 }, escolhas: { escolaFocal: "Evocação" } }));
  igual([conta(s, "Bola de Fogo", 3).gasto, conta(s, "Toque Chocante", 1).gasto, conta(s, "Invisibilidade", 2).gasto], [1, 1, 2]);
  igual(conta(s, "Toque Chocante", 1).ataque, 1);
  igual(Object.values(s.rep_mods ?? {}).length, 0);
}
assert.ok(forja.problemas(R("poder")).length && forja.problemas(R("poder", { bonus: 2, encantos: { arcano: 2 } })).length); // sem bônus; sem escola
igual(forja.precoDaReceita(R("poder", { bonus: 1 })).base, null);
igual(forja.encantosDaForja(R("arma")).some((e) => e.para === "poder"), false);
igual(forja.poderesDaForja(R("armadura", { base: "Cota de Malha" })).some((p) => p.para === "poder"), false);

/* Varinha: o limite de quem faz só avisa; preço */
{
  const V = (feitor, nome) => forja.lerReceita(R("varinha", { feitor, ciclo: forja.achadaNaForja(nome).ciclo, magia: id(nome) }));
  igual(forja.problemas(V("talento", "Bola de Fogo")), []);
  igual(forja.avisos(V("talento", "Bola de Fogo")), ["Fora do limite de Criar Consumíveis: a magia precisa ter criatura como alvo."]); // área: só o Artífice
  igual([V("artifice", "Bola de Fogo"), V("talento", "Enfeitiçar Pessoa")].map(forja.avisos), [[], []]);
  assert.match(forja.descricaoDaReceita(V("talento", "Bola de Fogo")), /Fora do limite/);
  igual([V("talento", "Enfeitiçar Pessoa"), V("artifice", "Enfeitiçar Pessoa"), V("exercito", "Enfeitiçar Pessoa")].map((r) => forja.precoDaReceita(r).total), [100, 50, 10]);
  igual(forja.precoDaReceita(V("artifice", "Bola de Fogo")).total, 250);
  for (const [f, max] of [["talento", 5], ["artifice", 6], ["exercito", 7]]) {
    for (let c = 0; c <= 9; c++) assert.equal(forja.magiasDaVarinha({ feitor: f, ciclo: c }).some((m) => !forja.foraDoLimite({ feitor: f }, m)), c <= max, `${f} ${c}`);
  }
  igual(forja.problemas(R("varinha")).length, 1);
  // Com bônus: preço da magia + tabela do bônus + obra-prima
  const mais2 = forja.lerReceita({ ...V("talento", "Enfeitiçar Pessoa"), bonus: 2 }), p = forja.precoDaReceita(mais2);
  igual([forja.nomeSugerido(mais2), p.guardada, p.melhorias, p.magia, p.total], ["Varinha de Enfeitiçar Pessoa +2", 100, 300, forja.precoDaReceita(R("poder", { bonus: 2 })).magia, 400 + p.magia]);
  igual(forja.problemas(forja.lerReceita({ ...mais2, encantos: { arcano: 3 } })).length, 2); // slots e escola
  const mago = novo({}), artifice = novo({}, { rep_talento: { a: { nome: "Criar Itens Mágicos", xtal_concedido: "artifice:criar-iten-magico" } } });
  igual([contexto(mago).feitor, contexto(artifice).feitor], ["talento", "artifice"]);
  aplicar(artifice, { "system.rep_talento.b": { nome: "Para Armar um Exército" } });
  igual(contexto(artifice).feitor, "exercito");

  /* PM da varinha */
  const s = novo({ x: forja.linhaForjada(V("artifice", "Bola de Fogo")) }), [m] = poder.magiasDoItem(s.rep_itens.x);
  igual([s.rep_itens.x.xitem_nome, poder.pmDoItem(s.rep_itens.x), m.pm, poder.cdDoItem("varinha", m)], ["Varinha de Bola de Fogo", 50, 3, "(15 + 3 + @{meio_nivel})"]);
  aplicar(s, poder.gastoDoItem(s.rep_itens.x, "x", m, 3));
  igual(poder.pmDoItem(s.rep_itens.x), 47);
  igual(itens.itensDoInventario(s).x.cargas, { pm: 47, max: 50, recarrega: false });
  s.rep_itens.x.xitem_pm = "2";
  igual(itens.itensDoInventario(s).x.magias[0].falta, true);

  /* Recarga: só o Artífice; de outro item, só no 14º nível e até 20 */
  igual(poder.atualizacaoDeRecarga(s, "x", "pm:p", 10), {});
  Object.assign(s, { rep_talento: { t: { nome: "Transfusão de Cargas", xtal_concedido: "artifice:transfusao-carga" } }, rep_pms: { p: { xpm_classe: "artifice", xpm_atual: 12 } }, rep_class: { c: { xclass_nome: "Artífice", xclasse_nivel: 14 } } });
  s.rep_itens.y = doCompendio("Cajado do Fogo");
  igual(poder.fontesDeRecarga(s, "x").map((f) => [f.id, f.max]), [["pm:p", 12], ["item:y", 20]]);
  aplicar(s, poder.atualizacaoDeRecarga(s, "x", "pm:p", 99));
  igual([s.rep_itens.x.xitem_pm, s.rep_pms.p.xpm_atual], ["14", 0]);
  aplicar(s, poder.atualizacaoDeRecarga(s, "x", "item:y", 15));
  igual([s.rep_itens.x.xitem_pm, s.rep_itens.y.xitem_pm], ["29", "35"]);
  igual(poder.fontesDeRecarga({ ...s, rep_class: { c: { xclass_nome: "Artífice", xclasse_nivel: 13 } } }, "x"), []);
}

/* Cajados: toda magia existe no compêndio, com a versão certa */
{
  let total = 0;
  for (const i of MAGICOS.filter((x) => poder.tipoDeCarga(linhaDeInventario(x)))) {
    const magias = poder.magiasDoItem(linhaDeInventario(i));
    for (const m of magias) {
      total++;
      const item = noCompendio(MAGIAS, m.base, m.tradicao, m.versao ? null : m.ciclo);
      assert.ok(item, `${i.name}: ${m.nome}`);
      if (m.versao) assert.ok(versoesDaMagia(linhaDeItem(item).dados, INDICE).some((v) => v.nome === m.versao && v.pm === m.ciclo), `${i.name}: ${m.nome}`);
      else igual(item.system.ciclo, m.ciclo, m.nome);
    }
  }
  const lista = (nome) => poder.magiasDoItem(doCompendio(nome)).map((m) => `${m.nome} ${m.pm}`);
  igual(poder.NOMES_DOS_CAJADOS.length, MAGICOS.filter((x) => poder.tipoDeCarga(linhaDeInventario(x))).length);
  igual(total, 83);
  assert.ok(lista("Cajado da Abjuração").includes("Campo de Energia 3") && lista("Cajado da Ilusão").includes("Disfarce Ilusório 1"));
}
/* Cajado do Poder: também é bordão +2, com +2 em CA e resistências, sem ocupar vaga */
{
  const s = novo({ x: doCompendio("Cajado do Poder") });
  sincronizar(aplicar(s, atualizacaoDeEquipar(s, "x", true, op)));
  igual([Object.keys(s.rep_arma).length, s.item1 ?? "", new FichaRoll20(s).numero("fortitude") - new FichaRoll20(novo({})).numero("fortitude")], [1, "", 2]);
  igual(itens.itensDoInventario(s).x.magias.length, 10);
}
/* Do cajado saem os bônus de quem usa, sem descontos de PM; da varinha, nenhum */
{
  const s = novo({}, { rep_talento: { a: { nome: "Foco em Magia", xtal_escolhas: "Bola de Fogo" }, b: { nome: "Dominar Magia", xtal_escolhas: "Bola de Fogo" }, c: { nome: "Estender Magia" } } });
  const a = ajustesDaMagia(s, linha("Bola de Fogo"), { catalogo: CATALOGO, nivel: 3 });
  igual(contaDoLancamento(3, poder.ajustesNoItem(a, { cajado: true }), null, { system: s }), { ...contaDoLancamento(3, poder.ajustesNoItem(a, { cajado: true }), null, { system: s }), cd: 2, gasto: 3 });
  igual(poder.ajustesNoItem(a).autos, []);
}
/* Mensagem da varinha: CD fixa, dano da versão e PM que restam */
{
  const s = novo({}), m = forja.achadaNaForja("Bola de Fogo Controlável"), dados = linha("Bola de Fogo"), versao = versoesDaMagia(dados, INDICE).find((v) => v.nome === m.versao);
  const macro = macroDeMagia(macroCurta(dados, { versao }), { gasto: m.ciclo, restante: 43, versao, dano: dados.xmagias_dano });
  const c = contaDoLancamento(m.ciclo, poder.ajustesNoItem(ajustesDaMagia(s, dados, { catalogo: CATALOGO })), null, { system: s });
  const ficha = new FichaRoll20(s), virtual = new FichaRoll20({ rep_magias3: { v: dados } }).linha("magias3", "v");
  const texto = macroAjustada(macro, c, { dano: versao.dano, cd: poder.cdDoItem("varinha", m), nomes: true });
  const vistas = [];
  await executarMacro(texto, ficha, virtual, async (f) => { vistas.push(f); return { total: 1, formula: f, naturais: [], dados: [], roll: null }; });
  assert.ok(vistas.some((f) => /14d6/.test(f)) && /restam 43/.test(texto), vistas.join(" || "));
  assert.ok(vistas.some((f) => /15 \+ 7 \+ floor\(10\/2\)/.test(f)), vistas.join(" || "));
}
/* Varinha com bônus: vale na magia dela, sem somar com outro item; equipada, também nas outras magias */
{
  const receita = (nome, mais) => forja.lerReceita(R("varinha", { feitor: "artifice", ciclo: forja.achadaNaForja(nome).ciclo, magia: id(nome), ...mais }));
  const daVarinha = (s, nome) => {
    const dados = linha(nome), todos = ajustesDaMagia(s, dados, { catalogo: CATALOGO, nivel: 3 });
    return contaDoLancamento(forja.achadaNaForja(nome).ciclo, poder.ajustesNoItem(todos, { proprios: ajustesDaVarinha(s, dados, todos.magia, poder.poderDaLinha(s.rep_itens.x)) }), null, { system: s });
  };
  const numeros = (c) => [c.cd, c.dano, c.ataque, c.gasto], bola = receita("Bola de Fogo", { bonus: 2 });
  igual(numeros(daVarinha(novo({ x: forja.linhaForjada(receita("Bola de Fogo")) }), "Bola de Fogo")), [0, 0, 0, 3]);
  igual(numeros(daVarinha(novo({ x: forja.linhaForjada(bola) }), "Bola de Fogo")), [2, 2, 0, 3]); // guardada
  const s = usar(bola);
  igual(numeros(daVarinha(s, "Bola de Fogo")), [2, 0, 0, 3]); // equipada: o dano já está em Modificadores
  igual([new FichaRoll20(s).numero("magia_cd") - new FichaRoll20(novo({})).numero("magia_cd"), itens.itensDoInventario(s).x.semEquipar], [2, false]);
  igual(itens.itensDoInventario(novo({ x: forja.linhaForjada(receita("Bola de Fogo")) })).x.semEquipar, true);
  // Um orbe +3 equipado: do dano só entra o que passa dele (nada)
  s.rep_itens.x.xitem_equipado = false;
  s.rep_itens.o = forja.linhaForjada(R("poder", { base: "Orbe", bonus: 3 }));
  sincronizar(aplicar(s, atualizacaoDeEquipar(s, "o", true, op)));
  igual(numeros(daVarinha(s, "Bola de Fogo")), [2, 0, 0, 3]);
  // Encantamentos na magia dela: Focalizador II de Evocação e usos diários à parte
  const f = novo({ x: forja.linhaForjada(receita("Bola de Fogo", { bonus: 3, encantos: { focalizador: 2 }, escolhas: { escolaFocal: "Evocação" } })) });
  igual(numeros(daVarinha(f, "Bola de Fogo")), [1, 1, 0, 2]);
  igual(poder.magiasDoItem(f.rep_itens.x).map((m) => [m.nome, m.pm, m.restam]), [["Bola de Fogo", 3, undefined], ["Detectar Magia", 0, 3]]);
}
/* Crítico das magias com ataque de toque: 20/x2, como as armas; os dados extras não multiplicam */
{
  const s = novo({}), ficha = new FichaRoll20(s);
  const lancar = async (nome, natural, mais = {}) => {
    const dados = linha(nome), c = { ...contaDoLancamento(1, poder.ajustesNoItem(ajustesDaMagia(s, dados, { catalogo: CATALOGO })), null, { system: s }), ...mais };
    const texto = emColunas(macroAjustada(macroDeMagia(macroCurta(dados), { gasto: 1 }), c, { dano: dados.xmagias_dano, nomes: true, critico: true }));
    const virtual = new FichaRoll20({ rep_magias1: { v: dados } }).linha("magias1", "v"), rolar = async (f) => {
      // Todo dado de dano sai 3; o d20 sai o natural pedido
      const dado = [], conta = f.replace(/\{(.*?), ?(.*?)\}cs>=(-?[\d.]+)/, (_, a, b, n) => String([a, b].filter((x) => Number(x) >= Number(n)).length)).replace(/\{(.*?), ?(.*?)\}dl1/, (_, a, b) => `max(${a}, ${b})`)
        .replace(/(\d*)d(\d+)/g, (_, q, faces) => { const v = faces === "20" ? natural : 3 * (Number(q) || 1); dado.push({ total: v, resultados: [v] }); return v; });
      const total = Function("floor", "max", `return ${conta}`)(Math.floor, Math.max);
      return { total, formula: f, naturais: dado.flatMap((d) => d.resultados), dados: dado, roll: null };
    };
    const r = await executarMacro(texto, ficha, virtual, rolar), valor = (rotulo) => Number(new RegExp(`${rotulo}</th><td><span[^>]*>(-?\\d+)`).exec(r.html)?.[1]);
    return { ataque: valor("Ataque de toque(?: à distância)?"), dano: valor("Dano"), html: r.html, conta: r.conta };
  };
  const normal = await lancar("Toque Chocante", 19), critico = await lancar("Toque Chocante", 20);
  igual([critico.dano, critico.ataque - normal.ataque], [normal.dano * 2, 1]);
  assert.match(normal.html, /\(crítico 20\/x2\)/); assert.match(critico.html, /t13-rolagem critico/); assert.doesNotMatch(normal.html, /t13-rolagem critico/);
  assert.match(critico.conta, /× 2 \(acerto crítico\)/); assert.doesNotMatch(normal.conta, /acerto crítico/);
  // Arcano III: 19-20/x3
  const a19 = await lancar("Toque Chocante", 19, { margem: 1, mult: 1 }), a18 = await lancar("Toque Chocante", 18, { margem: 1, mult: 1 });
  igual([a19.dano, a18.dano], [normal.dano * 3, normal.dano]); assert.match(a19.html, /crítico 19-20\/x3/);
  // Dados extras (Conjurador Selvagem) entram uma vez só; Potencializar vale antes
  igual([(await lancar("Toque Chocante", 20, { dados: ["2d6"] })).dano, (await lancar("Toque Chocante", 19, { dados: ["2d6"] })).dano], [normal.dano * 2 + 6, normal.dano + 6]);
  assert.match((await lancar("Toque Chocante", 20, { dados: ["2d6"] })).conta, /acerto crítico × 2, já nas parcelas/);
  igual((await lancar("Toque Chocante", 20, { potencializar: true })).dano, Math.floor(normal.dano * 2 * 1.5));
  // Sem ataque não há crítico; com dois ataques possíveis, só o lembrete
  assert.doesNotMatch((await lancar("Bola de Fogo", 20)).html, /crítico/i);
  assert.match((await lancar("Criar Chama", 20)).html, /Crítico<\/th><td>crítico 20\/x2, multiplique o dano na mesa/);
  // Todas as magias com um ataque e dano passam pela conta sem erro
  for (const m of MAGIAS) if (ataquesDaMagia(linha(m.name)).length === 1) { const r = await lancar(m.name, 20); assert.ok(Number.isFinite(r.ataque), m.name); }
  // Item com Arcano III equipado
  const comArcano = usar(R("poder", { bonus: 3, encantos: { arcano: 3 }, escolhas: { escolaArcano: "Evocação" } })), k = conta(comArcano, "Toque Chocante", 1);
  igual([k.margem, k.mult, conta(comArcano, "Bola de Fogo", 3).margem], [1, 1, 0]);
}
/* Descanso longo devolve os usos por dia, não os PM do item */
{
  const s = usar(R("poder", { bonus: 1, encantos: { arcano: 1 } }));
  const [bala] = poder.magiasDoItem(s.rep_itens.x);
  aplicar(s, poder.gastoDoItem(s.rep_itens.x, "x", bala, 0));
  igual(poder.magiasDoItem(s.rep_itens.x)[0].restam, 2);
  s.rep_itens.x.xitem_pm = "7";
  aplicar(s, descansoLongo(s, new FichaRoll20(s)).update);
  igual([poder.magiasDoItem(s.rep_itens.x)[0].restam, s.rep_itens.x.xitem_pm], [3, "7"]);
}
/* Janela */
{
  const c = { mod: () => 0, nivel: 10, feitor: "talento" };
  const v = htmlDaForja(forja.lerReceita(R("varinha", { ciclo: 1, magia: id("Enfeitiçar Pessoa") })), { contexto: c });
  assert.match(v, /2\. Magia/); assert.match(v, /<b>21<\/b>/); assert.match(v, /3\. Bônus mágico e encantamentos \(opcional\)/); assert.doesNotMatch(v, /avisos/);
  assert.match(htmlDaForja(forja.lerReceita(R("varinha", { ciclo: 3, magia: id("Bola de Fogo") })), { contexto: c }), /t13-forja-avisos.*Fora do limite.*data-forja-salvar>/s);
  const p = htmlDaForja(forja.lerReceita(R("poder", { bonus: 3, encantos: { focalizador: 2 } })), { contexto: c });
  assert.match(p, /2\. Bônus mágico/); assert.match(p, /Escolha: escola do focalizador/); assert.doesNotMatch(p, /Afiado/);
}
console.log("itens-de-poder: ok");
