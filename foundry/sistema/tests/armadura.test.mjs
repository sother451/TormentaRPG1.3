/** Armadura e escudo: limite de Destreza, penalidade nas perícias, talentos que mudam a conta e Casca Grossa. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { sincronizacaoDeModificadores } from "../module/roll20/bonus-talentos.mjs";
import { FICHA } from "../module/roll20/campos.mjs";
import { FichaRoll20 } from "../module/roll20/motor.mjs";
import { montarCatalogo } from "../module/roll20/progressao.mjs";

const ler = (a) => JSON.parse(fs.readFileSync(new URL(`../data/${a}.json`, import.meta.url), "utf8"));
const catalogo = montarCatalogo(ler("talentos"), ler("classes-progressao"), ler("reinos"), ler("opcoes-de-classe"));
const classe = (...cs) => Object.fromEntries(cs.map(([xclass_nome, xclasse_nivel], i) => [`c${i}`, { ordem: i + 1, xclass_nome, xclasse_nivel, xclasse_bba: "1" }]));
const talentos = (...ts) => Object.fromEntries(ts.map((t, i) => [`t${i}`, { ordem: i, ...(typeof t === "string" ? { nome: t } : t) }]));
const armadura = (armadura_ca, armadura_max_des, armadura_penalidade, armadura_type) => ({ armadura_equipado: true, armadura: "Peça", armadura_ca, armadura_max_des, armadura_penalidade, armadura_type });
const f = (s) => new FichaRoll20(s);
const n = (s, ...cs) => { const x = f(s); return cs.map((c) => x.numero(c)); };
const resumo = (s) => f(s).paraTemplate(s).b.armadura_resumo;
let ids = 0;
const sincronizar = (s) => {
  const up = sincronizacaoDeModificadores(s, { novoId: () => `m${++ids}`, apagar: (c, k) => ({ [`${c}.-=${k}`]: null }) }, null, catalogo);
  for (const [k, v] of Object.entries(up)) {
    const partes = k.split(".").slice(1), ultimo = partes.pop();
    const alvo = partes.reduce((o, p) => (o[p] ??= {}), s);
    if (ultimo.startsWith("-=")) delete alvo[ultimo.slice(2)]; else alvo[ultimo] = v;
  }
  return s;
};
const linhas = (s) => Object.values(s.rep_mods ?? {});

/* O exemplo da mesa: Des +5, armadura com Máx DES 4; tirou a armadura, o 5 volta */
const vestido = { des_valor: 20, ...armadura(3, 4, -1, "Leve") };
assert.deepEqual(n(vestido, "ca_armadura", "ca_des", "ca"), [3, 4, 17]);
assert.match(resumo(vestido), /^Destreza na CA: \+4 de \+5 \(limite da armadura: 4\)/);
assert.deepEqual(n({ ...vestido, armadura_equipado: false }, "ca_armadura", "ca_des", "ca"), [0, 5, 15]);
assert.equal(n({ ...vestido, des_valor: 14 }, "ca_des")[0], 2, "abaixo do limite entra tudo, e o limite não soma");
assert.equal(n({ ...vestido, des_valor: 8 }, "ca_des")[0], -1);

/* Ficha nova: a linha "Armadura" vazia e equipada não corta a Destreza, e mexer no Máx DES não muda a CA */
const nova = Object.fromEntries(Object.entries(FICHA.salvos).map(([k, d]) => [k, d.inicial]));
assert.deepEqual([nova.armadura_equipado, nova.escudo_equip, nova.escudo_penalidade], [false, false, 0], "ficha nova sem nada equipado");
nova.armadura_equipado = true; // as fichas antigas nasceram assim
for (const max of [0, 2, 9]) assert.equal(n({ ...nova, des_valor: 18, armadura_max_des: max }, "ca_des")[0], 4);
// Armadura pesada com Máx DES 0 corta mesmo
assert.equal(n({ des_valor: 18, ...armadura(9, 0, -5, "Pesada") }, "ca_des")[0], 0);

/* Penalidade: as quatro perícias */
const pesada = { ...armadura(9, 0, -5, "Pesada"), rep_class: classe(["Guerreiro", 1]) };
assert.deepEqual(n(pesada, "acrobacia", "atletismo", "furtividade", "ladinagem", "cavalgar"), [-5, -5, -5, -5, 0]);
assert.equal(n({ ...pesada, armadura_equipado: false }, "acrobacia")[0], 0);

/* Treinamento de Armaduras (3º nível e a cada 4) e Especialização em Armadura, só no tipo escolhido */
const treino = { nome: "Treinamento de Armaduras", xtal_concedido: "guerreiro:treinamento-armadura" };
const g = (nivel, ...ts) => ({ des_valor: 20, ...armadura(4, 3, -2, "Média"), rep_class: classe(["Guerreiro", nivel]), rep_talento: talentos(...ts) });
const partes = ["ca_armadura", "ca_des", "armadura_penalidade_total"];
assert.deepEqual(n(g(3, treino), ...partes), [5, 4, -1]);
assert.deepEqual(n(g(19, treino), ...partes), [9, 5, 0], "a penalidade não vira bônus");
assert.deepEqual(n(g(8, { nome: "Especialização em Armadura", xtal_escolhas: "Média" }), ...partes), [5, 3, -1]);
assert.deepEqual(n(g(8, { nome: "Especialização em Armadura", xtal_escolhas: "Leve" }), ...partes), [4, 3, -2]);
assert.deepEqual(n(g(8, { nome: "Especialização em Armadura (Média)", xtal_semprereq: "8º nível" }), ...partes), [4, 3, -2]);
assert.deepEqual(n(g(1, "Conforto do Aço"), ...partes), [4, 5, 0]);
assert.deepEqual(n(g(1, { nome: "Reconhecimento e Infiltração", xtal_concedido: "cavaleiro-do-corvo:reconhecimento-infiltracao" }), ...partes), [4, 3, 0]);
// Escudo
const escudo = { escudo_equip: true, escudo: "Escudo Pesado", escudo_ca: 2 };
assert.equal(n({ ...escudo, rep_talento: talentos({ nome: "Especialização em Escudo", xtal_escolhas: "Pesado" }) }, "ca_escudo")[0], 4);
assert.equal(n({ ...escudo, rep_talento: talentos({ nome: "Especialização em Escudo", xtal_escolhas: "De corpo" }) }, "ca_escudo")[0], 2);
assert.equal(n({ ...escudo, escudo_equip: false, rep_talento: talentos("Especialização em Escudo (Pesado)") }, "ca_escudo")[0], 0);

// Penalidade do escudo: igual à da armadura, e as duas somam (cota −3 e escudo −2 = −5)
const comPenalidade = { ...escudo, escudo_penalidade: -2, rep_class: classe(["Guerreiro", 1]) };
assert.deepEqual(n(comPenalidade, "acrobacia", "atletismo", "furtividade", "ladinagem", "cavalgar"), [-2, -2, -2, -2, 0]);
assert.equal(n({ ...comPenalidade, escudo_equip: false }, "acrobacia")[0], 0);
assert.equal(n({ ...comPenalidade, ...armadura(5, 2, -3, "Média") }, "acrobacia")[0], -5);
assert.match(resumo({ ...comPenalidade, ...armadura(5, 2, -3, "Média") }), /Penalidade −5 em .* \(armadura −3, escudo −2\)/);
assert.match(resumo(comPenalidade), /^Penalidade −2 em Acrobacia/);
assert.equal(n({ ...g(19, treino), ...escudo, escudo_penalidade: -2 }, "armadura_penalidade_total")[0], -2, "Treinamento de Armaduras só reduz a da armadura");
assert.equal(n({ ...g(1, "Conforto do Aço"), ...escudo, escudo_penalidade: -2 }, "armadura_penalidade_total")[0], 0);
// Não sabe usar escudos: a penalidade vale nos ataques; sabendo, não
const semSaber = (c, mais = {}) => linhas(sincronizar({ ...escudo, escudo_penalidade: -2, rep_class: classe([c, 1]), ...mais })).filter((l) => /não sabe usar/.test(l.xmod_nome));
assert.deepEqual(semSaber("Cronomante").filter((l) => l.xmod_tipo === "Ataques").map((l) => [l.xmod_nome, Number(l.xmod_extra)]), [["Escudo que não sabe usar", -2]]);
assert.equal(semSaber("Guerreiro").length, 0);
assert.deepEqual(semSaber("Cronomante", armadura(9, 0, -5, "Pesada")).filter((l) => l.xmod_tipo === "Ataques").map((l) => [l.xmod_nome, Number(l.xmod_extra)]), [["Armadura e escudo que não sabe usar", -7]]);

/* Casca Grossa: Con no lugar da Des; com armadura desliga; sem ela volta. Escudo não atrapalha */
const casca = { des_valor: 14, con_valor: 18, ...escudo, ...armadura(3, 4, 0, "Leve"), armadura_equipado: false, rep_talento: talentos("Casca Grossa") };
assert.deepEqual(n(casca, "ca_des", "ca"), [4, 16]);
assert.match(resumo(casca), /Constituição \(\+4\) na CA no lugar da Destreza/);
assert.deepEqual(n({ ...casca, armadura_equipado: true }, "ca_des", "ca"), [2, 17]);
assert.match(resumo({ ...casca, armadura_equipado: true }), /Casca Grossa desligada/);

/* Armadura que não sabe usar: penalidade também nos ataques e nas outras perícias de Força e Destreza */
const mago = sincronizar({ ...pesada, rep_class: classe(["Cronomante", 1]) });
assert.deepEqual(n(mago, "ataque_cac_outros", "toque_dis_outros", "acrobacia", "cavalgar", "iniciativa", "percepcao"), [-5, -5, -5, -5, -5, 0]);
mago.armadura_equipado = false;
assert.equal(linhas(sincronizar(mago)).length, linhas(mago).filter((l) => !/Armadura que/.test(l.xmod_nome)).length);
const sabe = (c, tipo, ...ts) => !linhas(sincronizar({ ...armadura(4, 2, -2, tipo), rep_class: classe(c), rep_talento: talentos(...ts) })).some((l) => /Armadura que/.test(l.xmod_nome));
assert.deepEqual([sabe(["Clérigo", 1], "Leve"), sabe(["Clérigo", 1], "Média"), sabe(["Clérigo", 1], "Média", "Usar Armaduras Médias"), sabe(["Paladino", 1], "Pesada"),
  sabe(["Classe inventada", 1], "Pesada")], [true, false, true, true, true]);

/* Autoconfiança e Sexto Sentido: modificador ou nível, o menor; armadura ou escudo desligam e voltam sozinhos */
const monge = sincronizar({ sab_valor: 18, armadura_equipado: false, escudo_equip: false, rep_class: classe(["Monge", 3]),
  rep_talento: talentos({ nome: "Sexto Sentido", xtal_concedido: "monge:sexto-sentido" }) });
assert.equal(n(monge, "ca_outros")[0], 3, "Sab +4, 3º nível");
Object.assign(monge, armadura(3, 4, 0, "Leve"));
assert.equal(n(sincronizar(monge), "ca_outros")[0], 3, "leve pode");
monge.armadura_type = "Média";
sincronizar(monge);
assert.equal(n(monge, "ca_outros")[0], 0);
assert.ok(linhas(monge).some((l) => l.xmod_nome === "Sexto Sentido (desligado: usando armadura)"));
monge.armadura_equipado = false;
assert.equal(n(sincronizar(monge), "ca_outros")[0], 3);
const bardo = sincronizar({ car_valor: 14, armadura_equipado: false, ...escudo, rep_class: classe(["Bardo", 6]), rep_talento: talentos({ nome: "Autoconfiança", xtal_concedido: "bardo:autoconfianca" }) });
assert.equal(n(bardo, "ca_outros")[0], 0, "com escudo");
bardo.escudo_equip = false;
assert.equal(n(sincronizar(bardo), "ca_outros")[0], 2);
// Quem já somava à mão não recebe duas vezes
const aMao = sincronizar({ car_valor: 14, rep_class: classe(["Cavaleiro", 6]), rep_talento: talentos({ nome: "Autoconfiança", xtal_concedido: "cavaleiro-nobre-vassalo:autoconfianca" }),
  rep_mods: { x: { ordem: 1, xmod_equip: true, xmod_nome: "autoconfianca", xmod_tipo: "CA", xmod_habilidade: "0", xmod_extra: 2 } } });
assert.equal(n(aMao, "ca_outros")[0], 2);
console.log("armadura: ok");
