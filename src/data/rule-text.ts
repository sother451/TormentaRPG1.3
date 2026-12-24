/** Quebra um texto de regra em linhas: "* " vira tópico e "Nome:" no começo vira destaque. */
export const ruleLines = (text: string) =>
  text.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const bullet = /^\*\s*/.test(line);
    const clean = line.replace(/^\*\s*/, '');
    const colon = clean.indexOf(':');
    const label = colon > 0 && colon <= 64 ? clean.slice(0, colon).trim() : null;
    return { bullet, label, body: label === null ? clean : clean.slice(colon + 1).trim() };
  });
