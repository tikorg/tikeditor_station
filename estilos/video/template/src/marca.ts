import marca from "../marca.json";

/* The account's brand: name, colours (most important first) and logo. `marca.json` at the project's
   root is the account's /work/conta/marca.json; the logo is a file in public/ (e.g. "marca/logo.png"),
   or null: then the brand mark is a monogram of the name. */
export type Marca = { nome: string; cores: string[]; logo: string | null; fonte?: string | null; estilo?: unknown };

export const MARCA: Marca = { nome: marca.nome, cores: marca.cores, logo: marca.logo ?? null, fonte: (marca as { fonte?: string | null }).fonte ?? null, estilo: (marca as { estilo?: unknown }).estilo ?? null };

/** "Marca Exemplo" → "ME" */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(word => word.length > 2 || /^[A-ZÀ-Ú]/.test(word))
    .slice(0, 2)
    .map(word => word[0]!.toUpperCase())
    .join("") || name.slice(0, 2).toUpperCase();
