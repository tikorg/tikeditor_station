import { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../take";
import { alpha, c, desfoqueDoVidro, fonts, luminance, mix, type EstiloDaConta } from "../theme";
import { useAparencia } from "./aparencia";
import { cantoDa, useIdentidade } from "./identidade";
import { BlocoCtx, useBloco } from "../peca/contexto";
import type { Lado } from "./base";
import { Coluna, useFolha } from "./numero/folha";
import { usePalco } from "./palco_contexto";

/* Os cartões novos (2026-11-22: vitrine, andamento, medidor, ficha, oferta, grade, pilha, orbita, escolha,
   tarefa, avisos, fila, controle) têm três eixos que o agente escolhe a cada pedido, para dois vídeos nunca
   saírem com o mesmo cartão:

   - o TIPO: o arranjo (a pasta da tela);
   - a CASCA: a pele do mesmo arranjo ("claro", "cor", "escuro", "vidro");
   - o MOVIMENTO: como entra (`entrada`) e como sai (`saida`); o que se preenche e o que reage é de cada tipo.

   Nenhum cartão novo pinta o fundo do quadro nem toma o quadro inteiro: o chão (a gravação, a imagem, o
   palco do filme de lançamento) é de quem está embaixo. Cada tipo declara a largura e a altura naturais dele
   no tela.json (`natural`), em px do desenho de origem, para a câmera do palco saber enquadrar. */

/* "conta" (2026-11-24): a pele do PRODUTO da conta (`marca.estilo`, a ficha medida no site do cliente). Ninguém a
   pede: quando a conta tem a ficha, todo cartão sai nela, seja qual for a casca pedida (o dono: "forçar o agente
   sempre a usar os cartões/identidade visual da empresa"). Sem ficha, as quatro de sempre. */
export type Casca = "claro" | "cor" | "escuro" | "vidro" | "conta";
/** As cascas que um cartão PEDE (o campo `casca`): a "conta" nunca é pedida, é a ficha que a põe. */
export type CascaPedida = Exclude<Casca, "conta">;
export const CASCAS: readonly CascaPedida[] = ["claro", "cor", "escuro", "vidro"];

export type Entrada = "pousar" | "virar" | "desdobrar" | "montar";
export const ENTRADAS: readonly Entrada[] = ["pousar", "virar", "desdobrar", "montar"];

export type Saida = "recolher" | "cair" | "levado";
export const SAIDAS: readonly Saida[] = ["recolher", "cair", "levado"];

export const cascaDe = (v: unknown): Casca => ((CASCAS as readonly unknown[]).includes(v) ? (v as Casca) : "claro");
/** A casca do cartão: a pedida; sem ela, o tema da peça (o palco diz); sem os dois, "claro". */
export const useCasca = (v: unknown): Casca => {
  const palco = usePalco();
  // (a ficha da conta vale por cima da casca pedida; o campo `identidade` do cartão é quem a solta)
  const ficha = useIdentidade();
  return ficha?.cartao ? "conta" : cascaDe(v ?? palco.tema);
};
const entradaDe = (v: unknown): Entrada => (ENTRADAS.includes(v as Entrada) ? (v as Entrada) : "montar");
const saidaDe = (v: unknown): Saida => (SAIDAS.includes(v as Saida) ? (v as Saida) : "recolher");

/** As cores de um cartão na casca dele, todas tiradas da marca da conta. */
export const coresDaCasca = (casca: Casca, ficha?: EstiloDaConta | null) => {
  const e = casca === "conta" ? (ficha ?? null) : null;
  if (e?.cartao) {
    const k = e.cartao;
    const fundo = k.fundo ?? c.light;
    const texto = k.texto ?? c.ink;
    return { fundo, texto, suave: k.suave ?? mix(texto, fundo, 0.42), linha: k.linha ?? alpha(texto, 0.1), /* (192) a caixa escolhida pode ser vidro, degradê ou nenhuma: o trilho é uma camada da letra */ trilho: e.escolhida ? alpha(texto, luminance(texto) > 0.5 ? 0.13 : 0.08) : mix(texto, fundo, 0.93), botao: e.botao?.fundo ?? c.accent, noBotao: e.botao?.texto ?? c.onAccent, borda: k.linha ? `0 0 0 1px ${k.linha}` : "0 0 0 0 transparent", sombra: k.sombra ?? "0 0 0 0 transparent", vidro: k.vidro === true };
  }
  if (casca === "escuro")
    return { fundo: mix(c.accent, "#17171e", 0.93), texto: "#f4f3f8", suave: "#a3a1b0", linha: "rgba(255,255,255,.1)", trilho: "rgba(255,255,255,.07)", botao: "#ffffff", noBotao: "#16151b", borda: "0 0 0 1px rgba(255,255,255,.08)", sombra: "0 40px 90px -30px #000", vidro: false };
  if (casca === "vidro")
    return { fundo: "rgba(255,255,255,.13)", texto: "#ffffff", suave: "rgba(255,255,255,.72)", linha: "rgba(255,255,255,.2)", trilho: "rgba(255,255,255,.12)", botao: "#ffffff", noBotao: "#16151b", borda: "0 0 0 1px rgba(255,255,255,.24)", sombra: "0 40px 90px -40px rgba(0,0,0,.7)", vidro: true };
  if (casca === "cor")
    return { fundo: mix(c.accent, "#ffffff", 0.85), texto: c.ink, suave: mix(c.accent, "#55535f", 0.75), linha: alpha(c.accent, 0.3), trilho: mix(c.accent, "#ffffff", 0.74), botao: c.ink, noBotao: "#ffffff", borda: "0 0 0 6px #ffffff", sombra: `0 30px 70px -34px ${mix(c.accent, "#000000", 0.3)}`, vidro: false };
  return { fundo: c.light, texto: c.ink, suave: c.muted, linha: "rgba(20,20,30,.09)", trilho: mix(c.accent, "#f2f2f5", 0.93), botao: c.ink, noBotao: "#ffffff", borda: "0 0 0 0 transparent", sombra: "0 30px 70px -30px rgba(20,20,40,.35), 0 2px 6px rgba(20,20,40,.06)", vidro: false };
};
export type CoresDaCasca = ReturnType<typeof coresDaCasca>;
/** As cores da casca do cartão em que este componente está (a "conta" lê a ficha que vale para ele). */
export const useCoresDaCasca = (casca: Casca) => coresDaCasca(casca, useIdentidade());

/** O movimento do cartão inteiro: a entrada pedida de `em` em diante e a saída pedida antes do `ate`.
    Vai DENTRO da `Moldura` (que põe no lugar, mede a caixa e faz a passagem do documento virar corte). */
export const useMovimento = (em: number, ate: number, entrada?: unknown, saida?: unknown) => {
  const frame = useCurrentFrame();
  // (2026-12-07, CONTRATO_PEDIDOS 152) uma passagem que nasce da peça (`vira`, `quadradinhos`, `amassar`) é desenhada
  // pela camada em volta do cartão (peca/passa.tsx): a mola de entrada e a saída do próprio cartão ficam de fora (a
  // saída ficaria nos 12 últimos quadros, e a camada congela o cartão no último quadro dele)
  const bloco = useBloco();
  const vidro = useAparencia()?.visual === "vidro";
  // (192) e a chegada que a pessoa escolheu também: a camada dela (peca/Chega.tsx)
  const daPeca = (p?: string) => p === "vira" || p === "quadradinhos" || p === "amassar" || (bloco?.chega === true && p === bloco.entra);
  // dentro do palco a perspectiva é dele: o giro do cartão herda, sem `perspective()` próprio
  const palco = usePalco();
  const at = F(em);
  const fim = F(ate);
  const e = entradaDe(entrada);
  const x = saidaDe(saida);
  const mola = daPeca(bloco?.entra) ? 1 : spr(frame, at, e === "pousar" ? SPRINGS.pop : SPRINGS.soft);
  const sai = daPeca(bloco?.sai) ? 0 : ramp(frame, fim - 12, fim, ease.in);
  let transform = "";
  let clipPath: string | undefined;
  if (daPeca(bloco?.entra)) transform = "";
  else if (e === "pousar") transform = `translateY(${(1 - mola) * -150}px) rotate(${(1 - mola) * -4}deg) scale(${0.94 + 0.06 * mola})`;
  else if (e === "virar") transform = `${palco.ativo ? "" : "perspective(1300px) "}rotateY(${(1 - ramp(frame, at, at + 24, ease.out)) * -96}deg)`;
  else if (e === "desdobrar") {
    const q = ramp(frame, at, at + 22, ease.out);
    clipPath = q >= 1 ? undefined : `inset(${44 * (1 - q)}% ${32 * (1 - q)}% ${44 * (1 - q)}% ${32 * (1 - q)}% round ${60 - 32 * q}px)`;
  } else transform = `scale(${0.97 + 0.03 * mola})`;
  if (sai > 0) {
    if (x === "cair") transform = `translateY(${sai * 280}px) rotate(${sai * 9}deg)`;
    else if (x === "levado") transform = `translateX(${sai * -620}px) skewX(${sai * 8}deg)`;
    else transform = `scale(${1 - 0.3 * sai})`;
    if (vidro) transform = `translateY(${(sai * 1500).toFixed(1)}px)`;
  }
  return { frame, style: { opacity: (daPeca(bloco?.entra) ? (frame >= at ? 1 : 0) : fadeIn(e === "montar" ? mola : ramp(frame, at, at + 5))) * (vidro ? 1 : 1 - sai), transform, clipPath, transformOrigin: "center", position: "relative" } as React.CSSProperties };
};

/** A caixa do cartão na casca dele. */
export const Caixa: React.FC<{ casca: Casca; raio: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ casca, raio, style, children }) => {
  const ficha = useIdentidade();
  const k = coresDaCasca(casca, ficha);
  // (o canto do produto, até 1,8× o do desenho do cartão: uma pílula não vira um cartão alto num círculo)
  if (casca === "conta") raio = cantoDa(ficha, raio);
  return (
    <div style={{ background: k.fundo, color: k.texto, borderRadius: raio, boxShadow: `${k.sombra}, ${k.borda}`, fontFamily: fonts.text, backdropFilter: k.vidro ? "blur(18px)" : undefined, WebkitBackdropFilter: k.vidro ? "blur(18px)" : undefined, ...desfoqueDoVidro(ficha), ...style }}>
      {children}
    </div>
  );
};

/** Uma peça de dentro que entra no segundo dela: sobe, cresce ou vem do lado, numa mola. */
export const usePeca = (em: number, jeito: "sobe" | "cresce" | "esquerda" = "sobe") => {
  const frame = useCurrentFrame();
  const m = spr(frame, F(em), SPRINGS.pop);
  const transform = jeito === "cresce" ? `scale(${0.5 + 0.5 * m})` : jeito === "esquerda" ? `translateX(${(1 - m) * -28}px)` : `translateY(${(1 - m) * 22}px)`;
  return { opacity: fadeIn(m), transform } as React.CSSProperties;
};

/* Um cartão novo desenhado DENTRO de outra tela (uma tomada do palco, uma cena): quem o contém põe
   `<Embutido>` em volta e decide o lugar, o tamanho e a câmera. Aí o cartão não passa pelo `Lugar` do
   documento (nem lugar, nem entrada do cartão, nem caixa medida): é só a caixa dele, na largura natural,
   desenhada de `em` a `ate`, com a entrada e a saída que ele mesmo tem (`entrada`, `saida`). */
const EmbutidoCtx = createContext(false);
export const Embutido: React.FC<{ children: React.ReactNode }> = ({ children }) => <EmbutidoCtx.Provider value={true}>{children}</EmbutidoCtx.Provider>;

/** A moldura de todo cartão novo: a coluna do documento (o `Lugar`), ou só a caixa quando está embutido.
    (2026-12-08, kit 4) `abraca`: a moldura tem a largura do desenho, até `largura` (uma pílula de uma linha). O
    dono, de uma pílula no canto de uma faixa de 1000 px: "não entendi por que ficou tão grande esse espaço
    laranja do card sendo que o componente é bem menor". Sem ela, a coluna inteira, como sempre. */
export const Moldura: React.FC<{ em: number; ate: number; lado?: Lado; largura: number; abraca?: boolean; children: React.ReactNode }> = ({ em, ate, lado, largura, abraca = false, children }) => {
  const embutido = useContext(EmbutidoCtx);
  const frame = useCurrentFrame();
  const { u } = useFolha();
  const bloco = useBloco();
  // a entrada e a saída de um cartão novo são as dele (`useMovimento`): a passagem do cartão no documento
  // vira corte aqui, para o deslize de sempre nunca somar com o movimento do cartão, peça o agente o que pedir
  if (!embutido)
    return (
      <BlocoCtx.Provider value={bloco ? { ...bloco, entra: "corte", sai: "corte" } : bloco}>
        <Coluna em={em} ate={ate} lado={lado} largura={largura} abraca={abraca}>
          {children}
        </Coluna>
      </BlocoCtx.Provider>
    );
  if (frame < F(em) || frame >= F(ate)) return null;
  return <div style={abraca ? { width: "max-content", maxWidth: Math.round(largura * u), flex: "none" } : { width: Math.round(largura * u), flex: "none" }}>{children}</div>;
};
