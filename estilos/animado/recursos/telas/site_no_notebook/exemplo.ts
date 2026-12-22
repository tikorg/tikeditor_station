/* As páginas do exemplo, desenhadas: um escritório de arquitetura inventado. Só para a tela ter o que mostrar antes de a
   imagem do site do cliente chegar; nunca vão para o cliente. */

const T = (x: number, y: number, corpo: number, cor: string, texto: string, peso = 700, extra = "") => `<text x="${x}" y="${y}" font-family="Inter, Helvetica, Arial, sans-serif" font-size="${corpo}" font-weight="${peso}" fill="${cor}" letter-spacing="${(-corpo * 0.022).toFixed(2)}" ${extra}>${texto}</text>`;
const R = (x: number, y: number, l: number, a: number, r: number, cor: string) => `<rect x="${x}" y="${y}" width="${l}" height="${a}" rx="${r}" fill="${cor}"/>`;
/** Uma casa de blocos, com a luz de um lado só. */
const casa = (x: number, y: number, k: number, ceu: string, parede: string, sombra: string, luz: string) => `<g transform="translate(${x} ${y}) scale(${k})">
  ${R(0, 0, 640, 430, 20, ceu)}<circle cx="520" cy="96" r="44" fill="${luz}"/><path d="M0 330h640v80a20 20 0 0 1-20 20H20a20 20 0 0 1-20-20z" fill="${sombra}" opacity=".35"/>
  ${R(90, 180, 250, 170, 0, parede)}${R(340, 120, 190, 230, 0, sombra)}${R(60, 162, 310, 20, 0, sombra)}${R(120, 222, 86, 128, 0, luz)}${R(226, 222, 86, 60, 0, luz)}${R(372, 160, 126, 70, 0, luz)}${R(372, 256, 50, 94, 0, parede)}
  <path d="M560 350V230m0 0c-38 0-52-30-52-58s22-60 52-60 52 32 52 60-14 58-52 58z" stroke="${sombra}" stroke-width="7" fill="${sombra}" fill-opacity=".55"/></g>`;

const pagina = (a: number, fundo: string, dentro: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${a}" viewBox="0 0 1600 ${a}"><rect width="1600" height="${a}" fill="${fundo}"/>${dentro}</svg>`)}`;
const menu = (tinta: string, botao: string, noBotao: string) => T(80, 86, 38, tinta, "Vão Livre", 800) + ["Projetos", "Estúdio", "Conversa"].map((t, i) => T(880 + i * 160, 84, 25, tinta, t, 500)).join("") + R(1366, 44, 156, 62, 31, botao) + T(1444, 84, 24, noBotao, "Visitar", 700, 'text-anchor="middle"');

export const PAGINAS_DO_EXEMPLO = (marca: string): string[] => [
  pagina(4200, "#f5f0e8", menu("#1d1b18", "#1d1b18", "#f5f0e8")
    + T(80, 330, 152, "#1d1b18", "Casas que", 800) + T(80, 484, 152, marca, "respiram.", 800) + T(84, 572, 34, "#6b645a", "Projeto, obra e luz natural do mesmo estúdio.", 500) + R(80, 628, 286, 84, 42, marca) + T(223, 681, 30, "#ffffff", "Ver projetos", 700, 'text-anchor="middle"')
    + casa(860, 190, 1.03, "#e8d9c2", "#fbf7f0", "#8d5f43", "#ffe2a8")
    + T(80, 960, 82, "#1d1b18", "Três casas, três jeitos de morar", 800)
    + casa(80, 1040, 0.72, "#d6e0dc", "#ffffff", "#40605a", "#fff0c9") + casa(568, 1040, 0.72, "#f0d3c3", "#fff8f2", "#a2543a", "#ffe9b5") + casa(1056, 1040, 0.72, "#d8d6e6", "#ffffff", "#4a4668", "#fff0c9")
    + T(80, 1424, 36, "#1d1b18", "Casa do Pátio") + T(568, 1424, 36, "#1d1b18", "Casa da Encosta") + T(1056, 1424, 36, "#1d1b18", "Casa do Lago")
    + R(0, 1560, 1600, 900, 0, "#1d1b18") + T(80, 1740, 112, "#f5f0e8", "A luz entra", 800) + T(80, 1856, 112, marca, "primeiro.", 800) + T(84, 1944, 34, "#b9b0a2", "O desenho começa pelo caminho do sol no terreno.", 500) + casa(850, 1680, 1.04, "#3a332b", "#f0e6d6", "#6b4631", "#ffd68a")
    + T(80, 2660, 82, "#1d1b18", "Do terreno à chave", 800) + ["Visita", "Desenho", "Obra", "Chave"].map((t, i) => R(80 + i * 366, 2740, 342, 400, 28, i === 1 ? marca : "#e9dfd0") + T(116 + i * 366, 2824, 58, i === 1 ? "#ffffff" : "#8d5f43", String(i + 1), 800) + T(116 + i * 366, 3090, 42, i === 1 ? "#ffffff" : "#1d1b18", t, 700)).join("")
    + R(80, 3300, 1440, 700, 40, marca) + T(800, 3600, 116, "#ffffff", "Vamos desenhar a sua?", 800, 'text-anchor="middle"') + R(640, 3700, 320, 96, 48, "#1d1b18") + T(800, 3760, 34, "#ffffff", "Marcar visita", 700, 'text-anchor="middle"')),
  pagina(3000, "#1f2a27", menu("#f3efe6", "#f3efe6", "#1f2a27")
    + casa(80, 180, 2.25, "#31443f", "#f3efe6", "#0f1715", "#ffdf9c") + T(80, 1330, 148, "#f3efe6", "Casa do Pátio", 800) + T(84, 1420, 36, "#a9b8b2", "Um jardim no meio, a casa em volta.", 500)
    + casa(80, 1540, 1.1, "#d6e0dc", "#ffffff", "#40605a", "#fff0c9") + casa(816, 1540, 1.1, "#f0d3c3", "#fff8f2", "#a2543a", "#ffe9b5") + T(80, 2210, 82, "#f3efe6", "Pedra, madeira e vento", 800) + ["#8a7a63", "#b98a5a", "#5d7269", "#e6dcc8"].map((x, i) => R(80 + i * 366, 2290, 342, 420, 28, x)).join("")),
  pagina(3000, marca, menu("#ffffff", "#ffffff", marca)
    + T(80, 380, 176, "#ffffff", "Um estúdio", 800) + T(80, 560, 176, "#1d1b18", "pequeno.", 800) + casa(80, 680, 2.25, "#f5f0e8", "#ffffff", "#1d1b18", "#ffe2a8") + T(80, 1840, 82, "#ffffff", "Quem desenha acompanha a obra", 800)
    + [0, 1, 2].map(i => R(80 + i * 488, 1920, 464, 560, 32, ["#1d1b18", "#f5f0e8", "#8d5f43"][i]!) + `<circle cx="${312 + i * 488}" cy="2130" r="96" fill="${["#f0d3c3", "#d9a57f", "#f5dfc6"][i]}"/><path d="M${152 + i * 488} 2480c0-120 70-190 160-190s160 70 160 190z" fill="${["#e8d9c2", "#40605a", "#1d1b18"][i]}"/>`).join("")),
];
