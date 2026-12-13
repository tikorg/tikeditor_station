import { useId } from "react";
import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { c, FPS, mix, useLayout } from "../../theme";
import { useArquivo, useLinha } from "../../peca/contexto";
import { corDaPeca, type TelaBase } from "../base";
import { Cheia } from "../lamina/cheia";

/* ISOLAR (dynamic edit, 2026-12-08, CONTRATO_PEDIDOS 151; medido num vídeo de referência): uma foto do cliente
   toma o quadro numa moldura, e na palavra da coisa (`isolaEm`) a coisa se separa da foto. Um contorno macio, na cor
   da marca, nasce colado na silhueta (0,1 s); o resto da foto perde a cor e clareia até sumir no chão, que vai de
   cinza a quase branco (0,03 → 0,77 s); a moldura some e o contorno apaga (0,8 → 0,93 s). A coisa fica sozinha no
   branco e continua andando (a câmera empurra devagar e ela flutua): o fim nunca congela. Um sopro baixo na separação.

   O recorte é a MESMA foto sem o fundo, no mesmo tamanho (`recortar <foto> --saida <png> --inteiro`): os dois
   desenhados na mesma caixa, um sobre o outro. */

export type IsolarProps = TelaBase & {
  /** a foto do cliente (uma mídia do projeto, ou um caminho em public/) */
  imagem: string;
  /** a mesma foto sem o fundo, no mesmo tamanho (`recortar … --inteiro`) */
  recorte: string;
  /** a cor do contorno (padrão: a da marca) */
  cor?: string;
  /** quando a coisa se separa (segundos do vídeo; no projeto: fala:"a palavra"); sem ele, 0,8 s depois de entrar */
  isolaEm?: number;
};

/** O contorno acende em (s). */
const ACENDE = 0.1;
/** O resto da foto desbota de … até … (s depois de `isolaEm`). */
const DESBOTA: [number, number] = [0.03, 0.77];
/** A moldura some e o contorno apaga de … até … (s depois de `isolaEm`). */
const SOLTA: [number, number] = [0.8, 0.93];
/** Onde o recorte é a coisa, para o contorno: alfa a partir disto (0..1). O reflexo forte de uma coisa sai quase
 *  transparente do recorte (o da maçã de exemplo: alfa 11 a 249 de 255, quase todo 32) e o brilho, atrás dela,
 *  aparecia por ele. O fundo do recorte é alfa 0, um vão (entre a folha e a maçã, a asa de uma xícara) também: ali o
 *  contorno fica. */
const E_A_COISA = 0.02;
/** O limite da coisa encolhe isto (px a 1080) antes de cortar o contorno: o traço continua debaixo da borda macia. */
const DENTRO = 4;
/** `feFuncA` discreto: 0 abaixo de `E_A_COISA`, 1 a partir dele. */
const LIMIAR = ["0", ...Array(Math.round(1 / E_A_COISA) - 1).fill("1")].join(" ");

/** Onde a foto está dentro da moldura (a borda dela some com a moldura): o recorte vai no mesmo lugar. */
const naFoto = (u: number, solta: number): React.CSSProperties => {
  const borda = 10 * u * (1 - solta);
  return { position: "absolute", left: borda, top: borda, width: `calc(100% - ${(2 * borda).toFixed(2)}px)`, height: `calc(100% - ${(2 * borda).toFixed(2)}px)`, objectFit: "cover", display: "block" };
};

export const Isolar: React.FC<IsolarProps> = ({ em, ate, imagem, recorte, cor, isolaEm }) => {
  const frame = useCurrentFrame();
  const fid = `isolar-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { width, height, margem } = useLayout();
  const linha = useLinha();
  const arquivo = useArquivo();
  if (typeof imagem !== "string" || !imagem || typeof recorte !== "string" || !recorte) return null;

  // a caixa tem o desenho da foto (a mídia diz o tamanho; um caminho de public/ não diz: 4:5)
  const midia = linha?.midias[imagem];
  const largura = midia?.largura && midia.altura ? midia.largura : 4;
  const altura = midia?.largura && midia.altura ? midia.altura : 5;
  const livre = { w: width - margem.left - margem.right, h: height - margem.top - margem.bottom };
  const k = Math.min((livre.w * 0.86) / largura, (livre.h * 0.86) / altura);
  const caixa = { w: largura * k, h: altura * k };
  const u = Math.min(width, height) / 1080;

  const at = F(em);
  const isola = typeof isolaEm === "number" && Number.isFinite(isolaEm) ? Math.max(em, Math.min(isolaEm, ate)) : em + 0.8;
  const t0 = F(isola);
  const chega = spr(frame, at, SPRINGS.soft);
  const acende = ramp(frame, t0, t0 + F(ACENDE), ease.out);
  const desbota = ramp(frame, t0 + F(DESBOTA[0]), t0 + F(DESBOTA[1]), ease.inOut);
  const solta = ramp(frame, t0 + F(SOLTA[0]), t0 + F(SOLTA[1]), ease.out);
  // o contorno: acende, fica, apaga junto com a moldura. Um traço cheio colado na silhueta (a coisa engordada
  // 5 px) e o brilho em volta (10 e 22 px), desenhados numa cópia ATRÁS da coisa: só a borda aparece. Cortado onde o
  // recorte é a coisa (`E_A_COISA`): um furo quase transparente mostra a foto, nunca o brilho
  const brilho = acende * (1 - solta);
  const tom = corDaPeca(cor) ?? c.accent;

  // a câmera empurra devagar o tempo todo; sozinha, a coisa flutua
  const s = frame / FPS;
  const empurra = 1 + 0.035 * Math.max(0, s - em) / Math.max(1, ate - em);
  const flutua = solta * Math.sin((s - isola) * 1.6) * 6 * u;
  const escala = (0.94 + 0.06 * chega) * empurra;

  // o chão: cinza enquanto a foto está, quase branco quando a coisa fica sozinha
  const cinza = mix(c.ink, "#fbfbfd", 0.8);

  return (
    <Cheia em={em} ate={ate}>
      <AbsoluteFill style={{ background: cinza, opacity: 1 - desbota }} />
      <div
        data-isolar={solta >= 1 ? "sozinho" : acende > 0 ? "isolando" : "foto"}
        style={{
          position: "absolute",
          left: (width - caixa.w) / 2,
          top: margem.top + (livre.h - caixa.h) / 2,
          width: caixa.w,
          height: caixa.h,
          transform: `translateY(${flutua.toFixed(2)}px) scale(${escala.toFixed(4)})`,
          opacity: Math.min(1, chega * 2.5),
        }}
      >
        {/* a moldura e a foto: a foto desbota e clareia até o chão; a moldura sai depois */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 28 * u,
            overflow: "hidden",
            border: `${(10 * u * (1 - solta)).toFixed(2)}px solid rgba(255,255,255,${(1 - solta).toFixed(3)})`,
            boxShadow: `0 ${24 * u}px ${60 * u}px rgba(23,19,31,${(0.28 * (1 - solta)).toFixed(3)})`,
            background: `rgba(255,255,255,${(1 - solta).toFixed(3)})`,
          }}
        >
          <Img
            src={arquivo(imagem)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              filter: `grayscale(${desbota.toFixed(3)}) brightness(${(1 + 0.6 * desbota).toFixed(3)})`,
              opacity: 1 - desbota,
            }}
          />
        </div>
        {/* a coisa, sem o fundo, no mesmo lugar da foto (a mesma caixa, o mesmo corte): o contorno segue o alfa dela */}
        {frame >= t0 - 1 && brilho > 0.001 && (
          <>
            <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
              <filter id={fid} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
                <feMorphology in="SourceAlpha" operator="dilate" radius={5 * u} result="gordo" />
                <feFlood floodColor={tom} result="tinta" />
                <feComposite in="tinta" in2="gordo" operator="in" result="traco" />
                <feGaussianBlur in="traco" stdDeviation={5 * u} result="perto" />
                <feGaussianBlur in="traco" stdDeviation={11 * u} result="longe" />
                <feComponentTransfer in="longe" result="longeFraco">
                  <feFuncA type="linear" slope={0.55} />
                </feComponentTransfer>
                <feMerge result="contorno">
                  <feMergeNode in="longeFraco" />
                  <feMergeNode in="perto" />
                  <feMergeNode in="traco" />
                </feMerge>
                <feComponentTransfer in="SourceAlpha" result="coisa">
                  <feFuncA type="discrete" tableValues={LIMIAR} />
                </feComponentTransfer>
                <feMorphology in="coisa" operator="erode" radius={DENTRO * u} result="dentro" />
                <feComposite in="contorno" in2="dentro" operator="out" />
              </filter>
            </svg>
            <Img src={arquivo(recorte)} style={{ ...naFoto(u, solta), filter: `url(#${fid})`, opacity: brilho }} />
          </>
        )}
        {frame >= t0 - 1 && <Img src={arquivo(recorte)} style={naFoto(u, solta)} />}
      </div>
    </Cheia>
  );
};
