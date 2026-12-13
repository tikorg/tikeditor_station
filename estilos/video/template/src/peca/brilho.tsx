import { AbsoluteFill, useCurrentFrame } from "remotion";
import { alpha, c, FPS, mix } from "../theme";
import { useLinha } from "./contexto";
import { brilhoNoQuadro, desfoqueDoQuadro, type Brilho } from "./luz";

/* (2026-12-07, CONTRATO_PEDIDOS 150) O desenho dos véus de luz com desfoque (as contas em luz.ts, medidas quadro a
   quadro num vídeo de referência): por baixo, o desfoque de TUDO o que está embaixo do véu (`ComDesfoque`: a gravação,
   o que vai por cima, os cartões); por cima, a luz, só gradientes. As cores são da marca: o estouro e a luz do alto na
   1ª cor (a borda) e nela clareada (o miolo creme); o lampejo na 2ª. Os quadros deles o render desenha inteiros pela
   página (camadas.ts, `quadrosDoNavegador`): o desfoque precisa do quadro de baixo. `u`: segundos desde o corte;
   `semente`: o lado de cada luz, o mesmo em todo render. */

const n3 = (n: number) => n.toFixed(3);
const pct = (n: number) => `${n.toFixed(1)}%`;

/** O desfoque do quadro inteiro (σ em px do quadro) num quadro de um véu de luz, ou 0. */
export const useDesfoqueDoBrilho = () => {
  const linha = useLinha();
  const k = useCurrentFrame();
  const b = linha?.veuEm(k / FPS).brilho;
  const q = b ? brilhoNoQuadro(b.tipo, b.u) : null;
  return q && linha ? desfoqueDoQuadro(q.d, Math.min(linha.layout.width, linha.layout.height)) : 0;
};

/** A cena que o véu de luz desfoca (Peca.tsx põe dentro dela a gravação, o que vai por cima, os cartões e a pessoa da
    frente). Um `filter: blur()` nela, nunca um `backdrop-filter` no véu: num render em meia escala (o rascunho) o Chrome
    desenha o fundo do `backdrop-filter` ampliado 2× a partir do canto (medido no Windows: a caixa do quadro saiu do
    quadro); o filtro da cena sai no lugar nas duas escalas, sem franja na beira (igual, pixel a pixel, a um
    `feGaussianBlur` com a beira repetida). Fora de um véu, nenhum estilo: nem filtro nem contexto de empilhamento, a
    cena desenha como sempre (teste de pixel contra um molde sem o envoltório). */
export const ComDesfoque: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const px = useDesfoqueDoBrilho();
  const liga = px > 0.05;
  return (
    <AbsoluteFill data-desfoque={liga ? px.toFixed(2) : undefined} style={liga ? { filter: `blur(${px.toFixed(2)}px)` } : undefined}>
      {children}
    </AbsoluteFill>
  );
};

/** Uma camada de luz do quadro inteiro. `screen`: soma luz ao quadro de baixo (o escuro clareia, o claro fica). */
const Camada: React.FC<{ nome: string; fundo: string; screen?: boolean }> = ({ nome, fundo, screen }) => (
  <AbsoluteFill data-veu={nome} style={{ background: fundo, mixBlendMode: screen ? "screen" : undefined }} />
);

/** O estouro (D5): as línguas pelos cantos, o creme no corte, a cauda saindo por um canto. */
const Estouro: React.FC<{ q: NonNullable<ReturnType<typeof brilhoNoQuadro>>; semente: number }> = ({ q, semente }) => {
  const borda = mix(c.accent, "#ffffff", 0.2);
  const miolo = mix(c.accent, "#ffffff", 0.8);
  const creme = mix(c.accent, "#ffffff", 0.88);
  // os dois cantos de onde a luz entra (um par em diagonal, pela semente) e o canto por onde a cauda sai
  const diagonal = semente % 2 === 0;
  const cantos: [number, number][] = diagonal ? [[0, 100], [100, 0]] : [[0, 0], [100, 100]];
  const sai = cantos[(semente >>> 1) % 2]!;
  const lingua = ([x, y]: [number, number], k: number) => {
    const a = q.linguas! * (k ? 0.85 : 1);
    const cx = x + (50 - x) * 0.45 * q.alcance!;
    const cy = y + (50 - y) * 0.45 * q.alcance!;
    const r = 30 + 60 * q.alcance!;
    return `radial-gradient(ellipse ${pct(r)} ${pct(r * 1.15)} at ${pct(cx)} ${pct(cy)}, ${alpha(miolo, +n3(a))} 0%, ${alpha(borda, +n3(a * 0.85))} 45%, ${alpha(borda, 0)} 100%)`;
  };
  return (
    <>
      {q.linguas ? <Camada nome="estouro-linguas" screen fundo={cantos.map(lingua).join(", ")} /> : null}
      {q.creme ? <Camada nome="estouro-creme" fundo={`radial-gradient(ellipse 90% 90% at 50% 50%, ${alpha(mix(creme, "#ffffff", 0.4), +n3(q.creme))} 0%, ${alpha(creme, +n3(q.creme))} 60%, ${alpha(miolo, +n3(q.creme * 0.92))} 100%)`} /> : null}
      {q.cauda ? <Camada nome="estouro-cauda" screen fundo={`radial-gradient(ellipse 85% 95% at ${pct(sai[0])} ${pct(sai[1])}, ${alpha(miolo, +n3(q.cauda))} 0%, ${alpha(borda, +n3(q.cauda * 0.8))} 40%, ${alpha(borda, 0)} 100%)`} /> : null}
    </>
  );
};

/** A luz do alto (D6): a luz entra de um lado, o cone do alto no corte, a cauda sai pelo outro lado. */
const Holofote: React.FC<{ q: NonNullable<ReturnType<typeof brilhoNoQuadro>>; semente: number }> = ({ q, semente }) => {
  const borda = mix(c.accent, "#ffffff", 0.1);
  const miolo = mix(c.accent, "#ffffff", 0.55);
  const creme = mix(c.accent, "#ffffff", 0.88);
  // fora do cone, o escuro do próprio véu (medido: os cantos de baixo iguais em todo quadro do cone, quase pretos e
  // quentes): cobre o chão, então a luz do alto lê igual numa gravação escura e numa tela clara
  const escuro = mix(c.accent, "#000000", 0.9);
  const daDireita = semente % 2 === 0;
  const entra = daDireita ? "left" : "right";
  const sai = daDireita ? "right" : "left";
  return (
    <>
      {q.lado ? <Camada nome="holofote-lado" screen fundo={`linear-gradient(to ${entra}, ${alpha(miolo, +n3(q.lado))} 0%, ${alpha(borda, +n3(q.lado * 0.7))} 30%, ${alpha(borda, 0)} 65%)`} /> : null}
      {q.cone ? <Camada nome="holofote-cone" fundo={`radial-gradient(ellipse 70% 115% at 50% -14%, ${alpha(creme, +n3(q.cone))} 0%, ${alpha(miolo, +n3(q.cone))} 32%, ${alpha(borda, +n3(q.cone * 0.92))} 58%, ${alpha(escuro, +n3(q.cone * 0.96))} 92%)`} /> : null}
      {q.cauda ? <Camada nome="holofote-cauda" screen fundo={`linear-gradient(to ${sai}, ${alpha(miolo, +n3(q.cauda))} 0%, ${alpha(borda, +n3(q.cauda * 0.6))} 35%, ${alpha(borda, 0)} 70%)`} /> : null}
    </>
  );
};

/** O lampejo (D7): o tom fundo, o claro de um lado e o rosa do outro, o branco no corte. */
const Lampejo: React.FC<{ q: NonNullable<ReturnType<typeof brilhoNoQuadro>>; semente: number }> = ({ q, semente }) => {
  const fundo = mix(c.second, "#000000", 0.35);
  const claro = mix(c.second, "#ffffff", 0.78);
  const rosa = mix(c.second, "#ffffff", 0.35);
  const branco = mix(c.second, "#ffffff", 0.9);
  const daEsquerda = semente % 2 === 0;
  const [xc, xr] = daEsquerda ? [8, 96] : [92, 4];
  return (
    <>
      {q.tinta ? <Camada nome="lampejo-tinta" screen fundo={alpha(fundo, +n3(q.tinta))} /> : null}
      {q.claro ? <Camada nome="lampejo-claro" screen fundo={`radial-gradient(ellipse 85% 100% at ${pct(xc)} 22%, ${alpha(claro, +n3(q.claro))} 0%, ${alpha(claro, +n3(q.claro * 0.75))} 40%, ${alpha(claro, 0)} 100%)`} /> : null}
      {q.rosa ? <Camada nome="lampejo-rosa" screen fundo={`radial-gradient(ellipse 70% 110% at ${pct(xr)} 45%, ${alpha(rosa, +n3(q.rosa))} 0%, ${alpha(rosa, +n3(q.rosa * 0.7))} 45%, ${alpha(rosa, 0)} 100%)`} /> : null}
      {q.branco ? <Camada nome="lampejo-branco" fundo={`radial-gradient(ellipse 95% 95% at ${pct(xc + (50 - xc) * 0.4)} 40%, ${alpha(mix(branco, "#ffffff", 0.5), +n3(q.branco))} 0%, ${alpha(branco, +n3(q.branco * 0.95))} 60%, ${alpha(rosa, +n3(q.branco * 0.6))} 100%)`} /> : null}
    </>
  );
};

/** A luz de um véu num quadro (o desfoque dele é o `ComDesfoque` da cena). */
export const VeuDeBrilho: React.FC<{ tipo: Brilho; u: number; semente: number }> = ({ tipo, u, semente }) => {
  const q = brilhoNoQuadro(tipo, u);
  if (!q) return null;
  return (
    <AbsoluteFill data-veu={tipo} style={{ pointerEvents: "none" }}>
      {tipo === "estouro" ? <Estouro q={q} semente={semente} /> : tipo === "holofote" ? <Holofote q={q} semente={semente} /> : <Lampejo q={q} semente={semente} />}
    </AbsoluteFill>
  );
};
