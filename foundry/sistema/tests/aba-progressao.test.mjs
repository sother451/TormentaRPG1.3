/** Aba Progressão em passos: ordem, contagem, passo aberto, próximo, passos sem escolha e template. */
import assert from "node:assert/strict";
import fs from "node:fs";
import Handlebars from "handlebars";
import { abaDeProgressao } from "../module/roll20/aba-progressao.mjs";
import { contextoDaProgressao } from "../module/roll20/contexto.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";

const igual = assert.deepEqual, raiz = new URL("../", import.meta.url), ler = (c) => fs.readFileSync(new URL(c, raiz), "utf8"), dados = (n) => JSON.parse(ler(`data/${n}.json`));
const catalogo = montarCatalogo(dados("talentos"), dados("classes-progressao"), dados("reinos"), dados("opcoes-de-classe")), racas = dados("racas-indice");
const contexto = (s, com = true) => { const f = new FichaRoll20(s); return contextoDaProgressao(s, f, f.paraTemplate(s).reps.talento ?? [], com ? { catalogo, racas } : {}); };
const aba = (c, ui) => abaDeProgressao(c.prog, c.pericias_conta, ui), passo = (a, id) => a.passos.find((p) => p.id === id);
const classe = (ordem, xclass_nome, xclasse_nivel) => ({ ordem, xclass_nome, xclasse_nivel, xclasse_bba: "1", xclasse_pv: "5" });
for (const [n, h] of Object.entries({ eq: (a, b) => a === b, or: (...x) => x.slice(0, -1).some(Boolean) })) Handlebars.registerHelper(n, h);
const molde = Handlebars.compile(ler("templates/actor/progressao.hbs")), desenhar = (c, ui = {}) => molde({ ...c, aba_progressao: aba(c, ui), ui: { detalhes: {} }, editavel: true });

/* Multiclasse: ordem dos passos e contas batendo com o número da aba */
const s = { raca: "Humanos", int_valor: 14, for_valor: 16, rep_class: { a: classe(1, "Guerreiro", 8), l: classe(2, "Ladino", 1) }, rep_talento: { v: { ordem: 1, nome: "Vitalidade", xtal_vaga: "n3-geral" }, x: { ordem: 2, nome: "Talento do mestre" } }, xprog_atributos: '{"2":"FOR"}' };
const c = contexto(s), a = aba(c);
igual(a.passos.map((p) => p.id), ["raca", "classe:guerreiro", "classe:ladino", "pericias", "niveis", "conferir"]);
igual([a.faltam, a.passos.reduce((n, p) => n + p.faltam, 0), a.feitas + a.faltam], [c.prog.pendentes, c.prog.pendentes, a.total]);
igual([a.atual, a.classes, a.nivel], ["raca", "Guerreiro 8 / Ladino 1", 9]);
igual(passo(a, "niveis").niveis.map((n) => n.nivel), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
igual(passo(a, "niveis").niveis.slice(0, 3).map((n) => [n.feitas, n.faltam]), [[0, 2], [1, 0], [1, 0]]);
igual([passo(a, "conferir").semVaga, passo(a, "conferir").chama, passo(a, "conferir").pronto], ["Talento do mestre", false, false]);
igual([passo(a, "raca").proximo.id, passo(a, "niveis").proximo.id], ["classe:guerreiro", "raca"]); // dá a volta
/* O passo aberto fica; um que não existe mais volta ao primeiro com escolha a fazer */
igual(["pericias", "classe:mago"].map((p) => aba(c, { passo: p }).atual), ["pericias", "raca"]);
/* Cada aviso do topo leva a um passo que existe e tem o que escolher */
for (const g of c.prog.ganhos.filter((x) => !x.aba)) assert.ok(passo(a, g.passo)?.faltam, `${g.onde}: ${g.passo}`);
/* Todas as vagas do progresso estão na tela, uma vez cada */
const html = desenhar(c), vagas = [...html.matchAll(/data-vaga="([^"]+)"/g)].map((x) => x[1]);
const esperadas = [...c.prog.racial, ...c.prog.classes.flatMap((x) => [...x.vagas, ...x.opcoes.flatMap((o) => o.vagas)]), ...c.prog.devoto, ...c.prog.niveis.flatMap((n) => n.vagas)].map((v) => v.id);
igual([...vagas].sort(), [...esperadas].sort());
igual(html.match(/<section data-passo="[^"]+">/g).length, 1); // só um passo à vista
igual(html.match(/data-atributo-nivel=/g).length, 4);
assert.ok(!/ name="/.test(html), "nada aqui vai no formulário da ficha");
assert.ok(html.includes('data-linha="v"') && html.includes("Talento do mestre") && /<select data-tema>/.test(html));
assert.ok(desenhar(c, { soFalta: true }).includes("t13-guia so-falta"));

/* Conjurador devoto: reino e cada lugar de magia aparecem */
const cl = contexto({ raca: "Humanos", rep_class: { a: classe(1, "Clérigo", 5) }, rep_talento: { d: { ordem: 1, nome: "Devoto" } } }), ac = aba(cl), hc = desenhar(cl);
igual([ac.faltam, passo(ac, "devoto").faltam >= 1, passo(ac, "devoto").sub], [cl.prog.pendentes, true, "Escolha o reino"]);
igual([...hc.matchAll(/data-lugar="([^"]+)"/g)].map((x) => x[1]).sort(), [...cl.prog.classes[0].magias.grupos.map((g) => g.id), cl.prog.devotoMagias.id].sort());
assert.ok(hc.includes("data-reino") && passo(ac, "classe:clerigo").faltam >= cl.prog.classes[0].magias.faltam);

/* Ficha nova e sem catálogo */
const vazio = contexto({}), av = aba(vazio), hv = desenhar(vazio);
igual(av.passos.map((p) => p.id), ["raca", "classe"]);
assert.ok(hv.includes("Arraste uma raça") && hv.includes("Arraste uma classe") && hv.includes("Personagem novo") && !hv.includes("Tudo escolhido"));
igual(aba(contexto({ raca: "Humanos" }, false)).passos.length >= 1, true);

/* Tudo escolhido: sem próximo, passo completo; escolha pendente numa habilidade vira um passo */
const cheio = abaDeProgressao({ nivel: 1, raca: { nome: "Elfos", conhecida: true, pendentes: 0 }, racial: [], devoto: [], classes: [], niveis: [{ nivel: 1, vagas: [{ id: "n1-geral", escolhido: { nome: "Corrida" } }] }] }, { gasto: 3, total: 3, sobra: 0 });
igual([cheio.faltam, cheio.parte, cheio.atual, cheio.passos.every((p) => p.pronto && !p.proximo)], [0, 100, "niveis", true]);
const hab = abaDeProgressao({ nivel: 1, raca: {}, classes: [], niveis: [], nasHabilidades: [{ nome: "Terreno", rotulo: "Terreno", feitas: 0, max: 1, faltam: 1 }] }, { gasto: 5, total: 4, sobra: 0, excedeu: true });
igual([passo(hab, "habilidades").faltam, passo(hab, "pericias").chama, passo(hab, "pericias").pronto], [1, true, false]);
console.log("aba-progressao: ok");
