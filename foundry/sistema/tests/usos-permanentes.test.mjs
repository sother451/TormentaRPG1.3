/** Bônus de magia, item e temporário no atributo não dão mais usos por dia, em nenhuma classe (usuário, 30/12/2026). */
import assert from "node:assert/strict";
import { RESERVAS } from "../module/roll20/opcoes-de-classe.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";

let conferidas = 0;
for (const [chave, r] of Object.entries(RESERVAS)) {
  const { maximo } = r.regra({ nivel: 20, nivelClasse: 20, mods: { con: 4, car: 4, sab: 4, int: 4, for: 4, des: 4 }, tem: () => true, nivelEm: () => 20 }) ?? {};
  if (!maximo) continue;
  assert.doesNotMatch(String(maximo), /@\{(for|des|con|int|sab|car)(_mod)?\}/, chave);
  const usos = (mais) => { const s = { rep_class: { a: { xclass_nome: "Guerreiro", xclasse_nivel: 20, xclasse_bba: "1", xclasse_pv: "5" } }, rep_mods: {}, rep_talento: { t: { nome: "X", xtal_reserva: maximo } } }; for (const a of ["for", "des", "con", "int", "sab", "car"]) { s[`${a}_valor`] = 18; s[`${a}_temp`] = mais; } const f = new FichaRoll20(s); return f.numero("max_usos", f.linha("talento", "t")); };
  assert.equal(usos(0), usos(6), chave); conferidas += /_permanente/.test(maximo);
}
assert.ok(conferidas >= 8, `${conferidas}`);
console.log("usos-permanentes: ok");
