/* (K8) Os campos de uma tela que são LISTAS, como caminhos ("itens", "pecas[].linhas", "aviso.itens"), tirados
   dos `tipos` do `tela.json` dela: uma regra só para todas as telas, nenhuma tela a tela.

   Para quê: um cartão com `itens` que não é lista (um texto, um objeto) passou pela ferramenta e quebrou o
   desenho com "itens.map is not a function" (rodada paga E5, c05, duas vezes). `node lugares.mjs` copia os
   caminhos para o lugares.json (a ferramenta `projeto` recusa o campo, com o nome dele) e o desenho troca
   por uma lista vazia o que chegar errado (um documento antigo ou escrito à mão não derruba o quadro).

   `duasFormas` do tela.json: os campos que o código aceita de dois jeitos (a hora da conversa: "09:41" ou
   [{ em, hora }]); esses ficam de fora. Arquivo sem import: o lugares.mjs o empacota sozinho. */

type Declarado = { tipo?: string; itens?: unknown; campos?: Record<string, Declarado> };

const eCampo = (v: unknown): v is Declarado => !!v && typeof v === "object" && typeof (v as Declarado).tipo === "string";

export const listasDeclaradas = (tipos: unknown, duasFormas: readonly string[] = []): string[] => {
  const achadas = new Set<string>();
  const andar = (campo: Declarado, onde: string) => {
    if (campo.tipo === "grupo") {
      for (const [nome, dentro] of Object.entries(campo.campos ?? {})) if (nome !== "*" && eCampo(dentro)) andar(dentro, `${onde}.${nome}`);
      return;
    }
    if (campo.tipo !== "lista") return;
    if (!duasFormas.includes(onde)) achadas.add(onde);
    const itens = campo.itens as Record<string, unknown> | undefined;
    if (!itens || typeof itens !== "object") return;
    // um tipo só por item (uma lista de textos): nada dentro
    if (eCampo(itens)) return andar(itens, `${onde}[]`);
    // itens de vários tipos ({ por, variantes }): os campos de cada variante
    const variantes = typeof itens.por === "string" && itens.variantes && typeof itens.variantes === "object" ? Object.values(itens.variantes as Record<string, Record<string, unknown>>) : [itens];
    for (const dela of variantes) for (const [nome, dentro] of Object.entries(dela)) if (eCampo(dentro)) andar(dentro, `${onde}[].${nome}`);
  };
  if (tipos && typeof tipos === "object") for (const [nome, campo] of Object.entries(tipos)) if (eCampo(campo)) andar(campo, nome);
  return [...achadas].sort();
};

/** Os campos de um cartão com uma lista vazia no lugar de cada lista declarada que NÃO chegou como lista
    (ausente fica ausente: a tela tem o padrão dela). Nada muda quando está tudo certo (o mesmo objeto). */
export const comListas = (campos: Record<string, unknown>, listas: readonly string[]): Record<string, unknown> => {
  const fixar = (valor: unknown, partes: string[]): unknown => {
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) return valor;
    const obj = valor as Record<string, unknown>;
    const [parte, ...resto] = partes;
    const varios = parte!.endsWith("[]");
    const chave = varios ? parte!.slice(0, -2) : parte!;
    const v = obj[chave];
    if (!resto.length) return v !== undefined && v !== null && !Array.isArray(v) ? { ...obj, [chave]: [] } : obj;
    if (varios) {
      if (!Array.isArray(v)) return obj;
      const novo = v.map(item => fixar(item, resto));
      return novo.some((item, i) => item !== v[i]) ? { ...obj, [chave]: novo } : obj;
    }
    const dentro = fixar(v, resto);
    return dentro === v ? obj : { ...obj, [chave]: dentro };
  };
  let saida: unknown = campos;
  // (a lista de fora antes da de dentro: "pecas" antes de "pecas[].linhas")
  for (const caminho of [...listas].sort((a, b) => a.length - b.length)) saida = fixar(saida, caminho.split("."));
  return saida as Record<string, unknown>;
};
