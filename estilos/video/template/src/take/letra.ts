/* (K8) Uma letra está "carregada" quando a página tem um desenho dela pronto. `document.fonts.check` não serve
   sozinho: responde SIM para uma família que a página ainda não conhece (a letra só entra na página depois de
   baixada), e quem mede um texto nessa hora mede a letra de reserva. */

/** A primeira família da pilha tem um desenho carregado na página (não basta a página não saber dela). */
export const letraNaPagina = (pilha: string, fontes: Iterable<{ family: string; status: string }> | undefined = typeof document === "undefined" ? undefined : document.fonts) => {
  const nome = (v: string) => v.trim().replace(/^["']|["']$/g, "").toLowerCase();
  const familia = nome(pilha.split(",")[0] ?? "");
  if (!fontes || !familia) return false;
  for (const f of fontes) if (nome(f.family) === familia && f.status === "loaded") return true;
  return false;
};

let pena: CanvasRenderingContext2D | null | undefined;
/** O corpo com que uma linha só de `texto` (peso 800) cabe em `largura`: o pedido, ou menor. Só mede com a
    letra JÁ carregada: com a de reserva (mais estreita) o corpo saía maior e o texto passava da placa; sem ela
    vale a conta larga de 0,6 por letra (nunca passa). */
export const cabeNaLinha = (texto: string, corpo: number, largura: number, pilha: string) => {
  pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  let em = texto.length * 0.6;
  const fonte = `800 100px ${pilha}`;
  if (pena && letraNaPagina(pilha) && document.fonts.check(fonte)) {
    pena.font = fonte;
    em = pena.measureText(texto).width / 100;
  }
  return Math.min(corpo, Math.floor(largura / Math.max(0.1, em)));
};

/** O desenho de verdade de um texto a 100 px (quanto sai para cada lado da linha de base), ou a conta larga quando a letra
    ainda não está na página: é com ela que um número enche a caixa dele sem sobra em volta. */
export const medeLetra = (texto: string, pilha: string, peso: number) => {
  pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  const fonte = `${peso} 100px ${pilha}`;
  if (pena && letraNaPagina(pilha) && document.fonts.check(fonte)) {
    pena.font = fonte;
    const d = pena.measureText(texto);
    return { esquerda: d.actualBoundingBoxLeft, direita: d.actualBoundingBoxRight, sobe: d.actualBoundingBoxAscent, desce: d.actualBoundingBoxDescent };
  }
  return { esquerda: 0, direita: Math.max(1, texto.length) * 62, sobe: 74, desce: 2 };
};
