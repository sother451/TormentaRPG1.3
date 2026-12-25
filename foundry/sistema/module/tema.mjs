/** Tema da ficha (claro ou escuro): escolha de cada jogador, guardada no navegador e válida para todas as fichas. */
import { SYSTEM_ID } from "./config.mjs";

const CHAVE = "temaDaFicha";
export const temaEscuro = () => game.settings.get(SYSTEM_ID, CHAVE) === "escuro";
export const mudarTema = (escuro) => game.settings.set(SYSTEM_ID, CHAVE, escuro ? "escuro" : "claro");

/** Põe o tema na janela (a classe t13-escuro) e acerta o menu da aba Configurações. */
export function aplicarTema(elemento) {
  const escuro = temaEscuro();
  elemento?.classList.toggle("t13-escuro", escuro);
  for (const campo of elemento?.querySelectorAll("select[data-tema]") ?? []) campo.value = escuro ? "escuro" : "claro";
}

export function registrarTema() {
  game.settings.register(SYSTEM_ID, CHAVE, {
    name: "Tema da ficha", hint: "Só muda para você e vale para todas as fichas de personagem.",
    scope: "client", config: true, type: String, choices: { escuro: "Escuro", claro: "Claro (Roll20)" }, default: "escuro",
    onChange: () => {
      for (const janela of foundry.applications.instances.values()) {
        if (janela.element?.matches(".tormenta13-r20, .t13-janela-escolha")) aplicarTema(janela.element);
      }
    }
  });
}
