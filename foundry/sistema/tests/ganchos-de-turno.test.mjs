/** Os ganchos do combate (tormenta13.mjs), com o sistema inteiro carregado num Foundry simulado: quem conta, quando e quantas vezes. */
import assert from "node:assert/strict";

/** Qualquer coisa do Foundry que o teste não usa: aceita ser lida, chamada e estendida. */
const vazio = () => new Proxy(class {}, { get: (alvo, k) => (k in alvo || typeof k === "symbol" ? alvo[k] : (alvo[k] = vazio())), apply: () => vazio() });
class Ator { constructor(id) { this.id = id; } }
const ganchos = {}, ouvir = (nome, f) => (ganchos[nome] ??= []).push(f);
const foundry = vazio(); foundry.documents = { Actor: Ator, Item: class {} };
Object.assign(globalThis, { foundry, CONFIG: vazio(), ui: vazio(), ChatMessage: vazio(), Roll: class {}, Hooks: { on: ouvir, once: ouvir, callAll() {} }, game: { users: { activeGM: { isSelf: true } }, user: { id: "mestre" } } });
await import("../module/tormenta13.mjs");
const { TormentaActor } = await import("../module/documents/actor.mjs");

let chamadas = [], desenhos = 0;
TormentaActor.prototype.comecarTurno = async function (chave) { chamadas.push(`${this.id} ${chave}`); };
TormentaActor.prototype.encerrarCombate = async function () { chamadas.push(`${this.id} fim`); };
const novo = (id) => Object.assign(Object.create(TormentaActor.prototype), { id, type: id === "orc" ? "npc" : "character" });
const heroi = novo("heroi"), orc = novo("orc");
Object.defineProperty(heroi, "sheet", { value: { rendered: true, render: () => desenhos++ } });
const turns = [{ actor: heroi }, { actor: null }, { actor: orc }], combate = { id: "c", round: 1, turns, combatants: turns };
const mudar = async (a, b) => { chamadas = []; for (const f of ganchos.combatTurnChange) f(combate, { round: a[0], turn: a[1] }, { round: b[0], turn: b[1] }); await new Promise((r) => setTimeout(r)); return chamadas; };
assert.deepEqual(await mudar([0, null], [1, 0]), []); assert.equal(desenhos, 1, "a ficha aberta mostra que o combate começou");
assert.deepEqual(await mudar([1, 2], [2, 0]), ["heroi c:2"]);
assert.deepEqual(await mudar([2, 0], [3, 0]), ["orc c:2", "heroi c:3"], "rodada pulada");
assert.deepEqual(await mudar([3, 0], [2, 2]), []);
game.users.activeGM.isSelf = false; assert.deepEqual(await mudar([1, 2], [2, 0]), [], "nos outros computadores ninguém conta"); game.users.activeGM = null; assert.deepEqual(await mudar([1, 2], [2, 0]), [], "sem mestre");
game.users.activeGM = { isSelf: true }; chamadas = []; for (const f of ganchos.deleteCombat) f(combate); await new Promise((r) => setTimeout(r)); assert.deepEqual(chamadas, ["heroi fim", "orc fim"]);
console.log("ganchos-de-turno: ok");
