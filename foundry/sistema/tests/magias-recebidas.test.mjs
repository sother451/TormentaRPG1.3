/** Magias lançadas em aliados (module/roll20/magias-recebidas.mjs) num Foundry simulado: entram na ficha do alvo, acompanham quem lançou e saem. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";

const avisos = [], mensagens = [], janelas = [];
let resultado = 1, resposta = "nao", seq = 0;
class AtorSimulado {
  constructor(system, nome = "Valen") { this.id = nome; this.uuid = `Actor.${nome}`; this.type = "character"; this.flags = {}; this.name = nome; this.isOwner = true; this.fonte = system; this.montar(); }
  async toggleStatusEffect() {}
  async _preUpdate() {}
  async _onUpdate() {}
  montar() { this.system = { ...structuredClone(this.fonte), _source: this.fonte, ficha: new FichaRoll20(structuredClone(this.fonte), { nome: this.name }) }; }
  async update(u, options = {}) {
    const system = {};
    await this._preUpdate(u, options, game.user);
    for (const [c, v] of Object.entries(u)) {
      if (c.startsWith("flags.")) { this.flags = { tormenta13: { ...this.flags.tormenta13, [c.split(".").at(-1)]: v } }; continue; }
      const p = c.split(".").slice(1), f = p.pop(); let o = this.fonte; for (const x of p) o = o[x] ??= {}; if (f.startsWith("-=")) delete o[f.slice(2)]; else o[f] = v; system[c.slice(7)] = v;
    }
    this.montar();
    await this._onUpdate(Object.keys(system).length ? { system } : {}, options, game.user.id);
    return this;
  }
}
Object.assign(globalThis, {
  foundry: { documents: { Actor: AtorSimulado }, utils: { escapeHTML: (t) => t, randomID: () => `id${++seq}`, flattenObject: (o) => o, deepClone: structuredClone },
    applications: { api: { DialogV2: {
      prompt: async () => ({ versao: null, extra: 0, marcados: {} }),
      wait: async (o) => { janelas.push(o); return typeof resposta === "function" ? resposta(o) : resposta; } } } } },
  ui: { notifications: { warn: (t) => avisos.push(t), error: (t) => assert.fail(t) } }, CONFIG: { sounds: {} },
  game: { user: { id: "u", targets: new Set() }, users: { activeGM: { isSelf: true } }, actors: Object.assign([], { get(id) { return this.find((a) => a.id === id); } }), combats: [], settings: { settings: new Map(), get: () => "" }, packs: new Map() },
  ChatMessage: { getSpeaker: () => ({}), implementation: { create: async (d) => { mensagens.push(d.content); return d; } } },
  Roll: class { constructor(f) { this.formula = f; } async evaluate() { this.total = resultado; this.dice = [{ total: resultado, results: [{ result: 10, active: true }] }]; return this; } },
  fetch: async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(`../${u.replace("systems/tormenta13/", "")}`, import.meta.url), "utf8")) })
});
const { FichaRoll20 } = await import("../module/roll20/motor.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");
const { conferirMagiasRecebidas, copiaParaAlvo } = await import("../module/roll20/magias-recebidas.mjs");
const { efeitoDaMagia, modificadoresDasMagias, resumoDaMagia } = await import("../module/roll20/bonus-de-magias.mjs");
const { deslocamentos } = await import("../module/roll20/estatisticas.mjs");
const compendio = JSON.parse(fs.readFileSync(new URL("../data/magias.json", import.meta.url), "utf8"));
const magia = (nome, ciclo) => ({ ...linhaDeItem(compendio.find((m) => m.name === nome && (!ciclo || m.system.ciclo === ciclo))).dados, xmagias_aprimora: false, macro_texto: "" });
const novo = (nome, classe = "Clérigo", talentos = [], pm = 40) => new TormentaActor({ pv: 50, pv_temp: 5, sab_valor: 16, int_valor: 16, rep_class: { a: { xclass_nome: classe, xclasse_nivel: 10, xclasse_pv: "5" } },
  rep_pms: { p: { xpm_atual: pm, xpm_classe: classe === "Artífice" ? "artifice" : "clerigo", xpm_tradicao: classe === "Artífice" ? "" : "Divina" } }, rep_mods: {}, rep_itens: {}, rep_arma: { e: { ordem: 1, xarma_nome: "Espada", xarma_tipo: "@{ataque_cac}", xarma_dano: "1d8" } },
  rep_talento: Object.fromEntries(talentos.map((nome, i) => [`t${i}`, { nome }])),
  rep_magias1: { fe: magia("Escudo da Fé") }, rep_magias2: { imob: magia("Imobilizar Pessoa", 2) }, rep_magias3: { voo: magia("Voo") } }, nome);
const nomes = (a) => a.magiasAtivas.map((m) => m.nome), espera = () => new Promise((ok) => setTimeout(ok, 30));
const mira = (...atores) => { game.user.targets = new Set(atores.map((actor) => ({ actor }))); };
const linhasDe = (x) => Object.values(x.fonte.rep_mods).filter((l) => l && String(l.xmod_origem).startsWith("magia:")).map((l) => [l.xmod_tipo, Number(l.xmod_extra)]);
const mesa = (...atores) => { game.actors.length = 0; game.actors.push(...atores); mensagens.length = 0; };
const conferir = async () => { await conferirMagiasRecebidas(); await espera(); };
const por = (a, secao, id, nome, ciclo) => { a.fonte[`rep_${secao}`] = { ...a.fonte[`rep_${secao}`], [id]: magia(nome, ciclo) }; a.montar(); };

// Escudo da Fé em Kyrra: só ela recebe; quem lançou guarda o alvo e a concentração
let v = novo("Valen"), k = novo("Kyrra"), z = novo("Zed"); mesa(v, k, z); mira(k);
await v.usarLinha("magias1", "fe"); await conferir();
assert.deepEqual([linhasDe(v), linhasDe(k), linhasDe(z)], [[], [["CA", 2]], []]);
assert.deepEqual([v.magiasAtivas[0].conc, v.magiasAtivas[0].mim, k.magiasAtivas[0].conc, k.magiasAtivas[0].de.nome], [true, false, false, "Valen"]);
assert.match(mensagens.at(-1), /entrou na ficha.*Kyrra.*\+2 CA/s);
// Conferir de novo não repete nem avisa outra vez
const avisosAntes = mensagens.length; await conferir(); assert.deepEqual([k.magiasAtivas.length, mensagens.length], [1, avisosAntes]);
// O turno de quem recebeu não gasta rodadas; o quadro mostra as de quem lançou
await k.comecarTurno(); await v.comecarTurno(); assert.equal(k.magiasNoQuadro[0].rodadas, v.magiasAtivas[0].rodadas); assert.ok(v.magiasAtivas[0].rodadas > 0); assert.equal(k.magiasAtivas[0].rodadas, null);
// Quem recebeu continua livre para a própria concentração
mira(); janelas.length = 0; await k.usarLinha("magias2", "imob"); assert.deepEqual([janelas.length, nomes(k)], [0, ["Escudo da Fé", "Imobilizar Pessoa"]]);
// Encerrou: sai das duas
await v.encerrarMagia(v.magiasAtivas[0].id); assert.match(mensagens.at(-1), /também em Kyrra/); await conferir(); assert.deepEqual([nomes(k), linhasDe(k)], [["Imobilizar Pessoa"], []]);
// Acabou o tempo: sai também
mira(k); await v.usarLinha("magias1", "fe"); await conferir(); assert.equal(linhasDe(k).length, 1); while (v.magiasAtivas.length) await v.comecarTurno(); await conferir(); assert.equal(linhasDe(k).length, 0);
// Tirar da própria ficha não encerra a de quem lançou, e ela não volta
v = novo("Valen"); k = novo("Kyrra"); mesa(v, k); mira(k); await v.usarLinha("magias1", "fe"); await conferir(); await k.encerrarMagia(k.magiasAtivas[0].id); await conferir();
assert.deepEqual([nomes(k), nomes(v)], [[], ["Escudo da Fé"]]);
// Trocar os alvos depois de lançar; com você entre eles, vale para os dois
mira(v, k); await v.definirAlvosDaMagia(v.magiasAtivas[0].id); assert.equal(v.magiasAtivas[0].mim, true);
mira(); await v.definirAlvosDaMagia(v.magiasAtivas[0].id); assert.match(avisos.at(-1), /tecla T/);
// Bênção sempre inclui quem lança; Auxílio Divino é pessoal e não sai da ficha
v = novo("Valen"); k = novo("Kyrra"); mesa(v, k); por(v, "magias1", "b", "Bênção"); por(v, "magias1", "ad", "Auxílio Divino"); mira(k);
await v.usarLinha("magias1", "b"); await conferir(); assert.ok(linhasDe(v).length && linhasDe(k).length);
resposta = (o) => o.buttons[0].action; await v.usarLinha("magias1", "ad"); await conferir(); assert.ok(nomes(v).includes("Auxílio Divino")); assert.ok(!nomes(k).includes("Auxílio Divino"));
// O atributo é escolha de quem lançou e segue para a ficha do alvo
v = novo("Valen"); k = novo("Kyrra"); mesa(v, k); por(v, "magias2", "ap", "Aprimorar Atributo"); mira(k); await v.usarLinha("magias2", "ap"); await conferir();
assert.match(resumoDaMagia(k.magiasAtivas[0], k.fonte).texto, /Valen ainda precisa escolher/); assert.equal(resumoDaMagia(v.magiasAtivas[0], v.fonte).escolhas.length, 1);
await v.mudarMagiaAtiva(v.magiasAtivas[0].id, "escolha", "FOR"); await conferir(); assert.deepEqual(linhasDe(k), [["FOR", 4]]); assert.deepEqual(linhasDe(v), []);
// Magia de arma: vai para a arma do alvo (a única que ele tem)
v = novo("Valen"); k = novo("Kyrra"); k.fonte.rep_arma = { machado: { ordem: 1, xarma_nome: "Machado" } }; k.montar(); mesa(v, k); por(v, "magias1", "am", "Arma Mágica"); mira(k); await v.usarLinha("magias1", "am"); await conferir(); assert.equal(k.magiasAtivas[0].arma, "machado");
// PV temporários entram e saem na ficha do alvo
v = novo("Valen"); k = novo("Kyrra"); mesa(v, k); por(v, "magias2", "aj", "Ajuda"); mira(k); resultado = 6; await v.usarLinha("magias2", "aj"); await conferir(); assert.deepEqual([Number(k.fonte.pv_temp), Number(v.fonte.pv_temp)], [11, 5]);
await v.encerrarMagia(v.magiasAtivas[0].id); await conferir(); assert.equal(Number(k.fonte.pv_temp), 5); resultado = 1;
// Apagou a ficha de quem lançou: sai. Quem não é responsável não mexe. Sem mestre, o dono conectado
v = novo("Valen"); k = novo("Kyrra"); mesa(v, k); mira(k); await v.usarLinha("magias1", "fe");
game.users.activeGM.isSelf = false; await conferir(); assert.equal(k.magiasAtivas.length, 0);
game.users = [{ id: "b", active: true, isGM: false, isSelf: true }, { id: "a", active: false, isGM: false, isSelf: false }]; k.testUserPermission = v.testUserPermission = () => true; await conferir(); assert.equal(k.magiasAtivas.length, 1);
game.actors.splice(0, 1); await conferir(); assert.equal(k.magiasAtivas.length, 0);
// Monstro marcado (npc) não conta como alvo: funciona como antes
v = novo("Valen"); k = novo("Goblin"); k.type = "npc"; mesa(v, k); mira(k); await v.usarLinha("magias1", "fe"); assert.deepEqual([v.magiasAtivas[0].mim, v.magiasAtivas[0].alvos], [true, undefined]);

// Efeitos que faltavam
const at = (base, mais = {}) => ({ id: "x", base, nome: base, passos: 0, mim: true, ...mais }), com = (...l) => ({ deslocamento_valor: 9, magias_ativas: JSON.stringify(l) });
assert.deepEqual(["Campo de Energia", "Campo de Energia, versão normal", "Campo de Energia em Massa"].map((nome) => efeitoDaMagia(at("Campo de Energia", { nome })).pv), ["30", "50", "70"]);
const desloca = (...l) => deslocamentos(com(...l), 9).slice(1).map((d) => d.total);
assert.deepEqual([desloca(at("Voo")), desloca(at("Forma Gasosa")), desloca(at("Patas de Aranha"))], [["18m", "—", "—"], ["3m", "—", "—"], ["—", "—", "6m"]]);
for (const [base, texto] of [["Nublar", /20%/], ["Deslocamento", /50%/], ["Escudo Entrópico", /à distância/], ["Proteção contra a Morte", /necromancia/], ["Imunidade a Magia", /até 4º/]]) assert.match(resumoDaMagia(at(base), {}).texto, texto);
assert.match(resumoDaMagia(at("Imunidade a Magia", { nome: "Imunidade a Magia Maior" }), {}).texto, /até 8º/);
const mods = (a) => [...modificadoresDasMagias(com(a)).values()].map((x) => [x.tipo, x.extra, x.situacional]);
assert.deepEqual(mods(at("Levitação")), [["Ataques", -2, false], ["Toques", -2, false]]);
assert.deepEqual(mods(at("Orientação")), [["Testes", 1, true]]);
assert.deepEqual(mods(at("Instante de Presciência")), [["Testes", 15, true], ["CA", 15, true]]);
assert.deepEqual(mods(at("Visão Suprema")), [["Percepçao", 15, true]]);
assert.deepEqual([mods(at("Elmo Glorioso")), mods(at("Elmo Glorioso", { escolha: "+4 em Percepção" }))], [[], [["Percepçao", 4, false]]]);
assert.deepEqual(copiaParaAlvo({ id: "1", nome: "X", linha: "l", conc: true, rodadas: 9, pvTemp: 3, pvDado: true, pv: 7, alvos: [] }, { uuid: "u", nome: "V" }), { id: "1", nome: "X", linha: "", de: { uuid: "u", nome: "V" }, conc: false, rodadas: null, mim: true, pv: 7 });
console.log("magias recebidas: ok");
