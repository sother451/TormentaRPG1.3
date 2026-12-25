/** Texto → chave: sem acento, minúsculas, com hífen ("Resistência Aprimorada (Reflexo)" → "resistencia-aprimorada-reflexo"). */
export const slug = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/\(.*?\)/g, (m) => m.slice(1, -1)).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
