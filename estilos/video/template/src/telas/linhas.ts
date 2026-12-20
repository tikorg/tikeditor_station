/** Um texto curto em uma ou duas linhas, com as palavras divididas o mais igual que der. `cabe`: até quantas letras fica numa só. */
export const emLinhas = (texto: string, cabe = 12): string[] => {
  const limpo = texto.trim();
  const palavras = limpo.split(/\s+/);
  if (limpo.length <= cabe || palavras.length < 2) return [limpo];
  let melhor = [limpo];
  let menor = Infinity;
  for (let i = 1; i < palavras.length; i++) {
    const par = [palavras.slice(0, i).join(" "), palavras.slice(i).join(" ")];
    const largo = Math.max(...par.map(l => l.length));
    if (largo < menor) [menor, melhor] = [largo, par];
  }
  return melhor;
};
