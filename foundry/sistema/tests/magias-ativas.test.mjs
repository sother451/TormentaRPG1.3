// Magias ativas: duração em rodadas, uma concentração por vez, vagas a mais, Artífice, CD para manter.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { linhaDeItem } from "../module/roll20/do-item.mjs";
import { cdDaConcentracao, depoisDoDescanso, encaixar, lerDuracao, novaMagiaAtiva, oQueFoiLancado, passarRodadaDasMagias, quadroDeMagiasAtivas, quebrarConcentracao } from "../module/roll20/magias-ativas.mjs";
import { versoesDaMagia } from "../module/roll20/magias.mjs";

const ler = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), "utf8"));
const magias = ler("magias"), indice = ler("magias-indice");
const talentos = (...nomes) => ({ rep_talento: Object.fromEntries(nomes.map((nome, i) => [`t${i}`, { nome }])) });

/* Leitura de todas as durações do compêndio */
const r = (t) => { const d = lerDuracao(t); return d && [d.conc, d.rodadas, d.sobra]; };
assert.deepEqual(r("Concentração, até 10 minutos (D)"), [true, 100, 0]);
assert.deepEqual(r("Concentração, até 1 minuto (D)"), [true, 10, 0]);
assert.deepEqual(r("Concentração, até 3 rodadas"), [true, 3, 0]);
assert.deepEqual(r("Concentração"), [true, null, 0]);
assert.deepEqual(r("Concentração + 1 minuto, até 1 hora"), [true, null, 10]);
assert.deepEqual(r("Concentração +1 rodada, até 1 minuto"), [true, 10, 1]);
assert.deepEqual(r("Concentração mais 1 minuto"), [true, null, 10]);
assert.deepEqual(r("1 hora (D)"), [false, null, 0]);
assert.deepEqual(r("1 turno"), [false, 1, 0]);
assert.equal(lerDuracao("1d4+1 rodadas").dado, "1d4+1");
for (const t of ["Instantânea", "Instantanea", "Permanente até ser descarregada, então 1 hora", "Veja Texto", "Especial", ""]) assert.equal(lerDuracao(t), null, t);
for (const m of magias) if (/^concentra/i.test(m.system.duracao)) assert.ok(lerDuracao(m.system.duracao).conc, m.name);

/* O que foi lançado: a versão troca duração e ciclo; Aprimorar sem nome próprio, não */
const lancar = (nome, versao = "", system = {}, como = {}, efeito = "") => {
  const { dados: l, secao } = linhaDeItem(magias.find((m) => m.name === nome)), ciclo = Number(secao.at(-1)), ops = versoesDaMagia(l, indice);
  const v = versao ? ops.find((o) => o.nome.startsWith(versao) && (!efeito || o.efeito === efeito)) : null;
  assert.ok(!versao || v, `${nome}: ${versao}`);
  return novaMagiaAtiva(system, nome, l, oQueFoiLancado(l, ciclo, v, ops), como);
};
const resumo = (a) => a && [a.nome, a.ciclo, a.rodadas, a.conc];
assert.deepEqual(resumo(lancar("Escudo da Fé")), ["Escudo da Fé", 1, 100, true]);
assert.deepEqual(resumo(lancar("Escudo da Fé", "Escudo da Fé", {}, {}, "aprimorada 2×")), ["Escudo da Fé", 1, 100, true]);
assert.deepEqual(resumo(lancar("Imobilizar Pessoa", "Imobilizar Pessoa em Massa")), ["Imobilizar Pessoa em Massa", 7, 10, true]);
assert.deepEqual(resumo(lancar("Voo")), ["Voo", 3, 10, false]);
assert.deepEqual(resumo(lancar("Voo", "Voo por 10 minutos")), ["Voo por 10 minutos", 4, 100, false]);
assert.deepEqual(resumo(lancar("Arma Mágica", "Arma Mágica Maior")).slice(2), [null, false], "1 hora, na tabela de versões");
assert.equal(lancar("Bola de Fogo"), null);
assert.deepEqual(resumo(lancar("Invocar Monstro")).slice(2), [null, true]);
assert.deepEqual([lancar("Invocar Monstro", "Invocar Monstro II").rodadas, lancar("Invocar Monstro", "Invocar Monstro II").sobra], [10, 1]);
assert.equal(lancar("Imobilizar Pessoa", "", {}, { estendida: true }).rodadas, 20, "exemplo do talento Estender Magia: 2 minutos");
/* Artífice: duração original, sem concentração. Bruxa da Tormenta: Momento de Tormenta em 3 rodadas */
assert.deepEqual(resumo(lancar("Escudo da Fé", "", {}, { infusao: true })), ["Escudo da Fé", 1, 10, false]);
assert.deepEqual(resumo(lancar("Momento de Tormenta")).slice(2), [null, true]);
assert.deepEqual(resumo(lancar("Momento de Tormenta", "", { rep_class: { a: { xclass_nome: "Bruxa da Tormenta", xclasse_nivel: 1 } } })).slice(2), [3, false]);

/* Vagas */
const com = (id, a, vaga = "") => ({ ...a, id, vaga });
const fe = com("a", lancar("Escudo da Fé")), lenta = lancar("Lentidão"), imob = lancar("Imobilizar Pessoa");
assert.deepEqual(encaixar({}, [], fe), { vaga: "", sai: [] });
assert.equal(encaixar({}, [fe], imob).cheia, true);
assert.deepEqual(encaixar({}, [fe], lancar("Voo")), { vaga: "", sai: [] }, "sem concentração entra sempre");
assert.deepEqual(encaixar({}, [fe], lancar("Escudo da Fé")), { vaga: "", sai: ["a"] }, "lançar de novo renova");
const dupla = talentos("Dupla Concentração");
assert.deepEqual(encaixar(dupla, [fe], imob), { vaga: "", sai: [] });
assert.equal(encaixar(dupla, [fe, com("b", imob)], lenta).cheia, true, "a terceira não cabe");
{ const q2 = quadroDeMagiasAtivas(dupla, [fe, com("b", imob)]); assert.deepEqual([q2.concentracao, q2.magias.map((m) => m.cd)], ["Concentração: 2 de 2", [12, 16]], "um teste para cada magia"); }
const grupo = talentos("Controle de Grupo");
assert.equal(encaixar(grupo, [fe], lenta).vaga, "controle");
assert.equal(encaixar(grupo, [fe], imob).cheia, true, "só Lentidão e Velocidade");
assert.equal(encaixar(grupo, [fe, com("b", lenta, "controle")], lancar("Velocidade")).cheia, true);
const santuario = talentos("Santuário Ancestral"), sitio = { nome: "Sítio Sagrado", xtal_concedido: "druida:sitio-sagrado", xtal_escolhas: "Divindade" };
assert.equal(encaixar(santuario, [fe], imob).limitadas?.length ?? 0, 0, "só com o vínculo da Divindade");
assert.deepEqual(encaixar({ ...santuario, rep_talento: { ...santuario.rep_talento, sitio } }, [fe], imob).limitadas.map((v) => v.id), ["santuario"], "quem lança diz se só beneficia ele");

/* Rodadas, quebra e descanso */
let lista = [com("a", { ...fe, rodadas: 2 }), com("b", lancar("Arma Mágica", "Arma Mágica Maior"))];
lista = passarRodadaDasMagias(lista).ativas; assert.equal(lista[0].rodadas, 1);
assert.deepEqual(passarRodadaDasMagias(lista).terminaram, ["Escudo da Fé"]);
const monstro = com("m", lancar("Invocar Monstro", "Invocar Monstro II"));
const [resta] = quebrarConcentracao([monstro], "m"); assert.deepEqual([resta.conc, resta.rodadas], [false, 1]);
assert.deepEqual(quebrarConcentracao([resta], "m"), []);
assert.deepEqual(quebrarConcentracao([fe], "a"), []);
assert.deepEqual(depoisDoDescanso([fe, com("d", lancar("Voo", "Voo Prolongado"))]).map((a) => a.id), ["d"]);

/* CD 10 + 2 × ciclo */
assert.deepEqual([0, 1, 4, 9].map(cdDaConcentracao), [10, 12, 18, 28]);

const q = quadroDeMagiasAtivas({}, [com("v", lancar("Voo")), fe]);
assert.deepEqual([q.concentracao, q.passar, q.magias[0].nome, q.magias[0].falta, q.magias[0].cd], ["", true, "Escudo da Fé", "faltam 100 rodadas (10 min)", 12]);
assert.equal(quadroDeMagiasAtivas({}, []), null);
assert.equal(quadroDeMagiasAtivas({}, [fe], { emCombate: true }).passar, false);
console.log("magias ativas: ok");
