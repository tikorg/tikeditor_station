import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { duracaoDaPeca, sementeDe } from "../../peca/linha";
import { quadradinhosQueEntraram } from "../../peca/passa";
import { clamp01, SPRINGS, spr } from "../../take";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { ChaoDoComputador, comTudoNoQuadro, coresDaCena, IconeDoPrograma, Janela, noArco, saida3, Spinner, tempo, useQuadro, type Programa } from "../computador";
import { Icone } from "../icones";
import { deriva, Mundo, type Vista } from "../motion";
import { TelaCheia } from "../pecas_do_cartao";

/* CAMINHO (2026-12-07): de onde vem, quem trabalha e o que sai, numa linha só: a PASTA de onde saem os arquivos, a
   JANELA do programa que os lê e o CARTÃO 9:16 do resultado. As três peças nascem apagadas e acendem; o ponteiro
   clica a pasta, ela estufa e abre e as folhas saltam; o conector tracejado até a janela acende; os documentos
   voam um a um em arco e somem dentro dela; a janela se enche de linhas (as de destaque na cor da marca) com o
   spinner no canto; o conector até o cartão acende com uma seta correndo, o cartão se monta em quadradinhos
   mostrando o resultado e a janela ganha o check verde. Deitado, da esquerda para a direita; em pé, de cima para
   baixo. A câmera vai de uma peça à outra sem sair do caminho e no fim mostra as três.

   Medido quadro a quadro (30 fps) num vídeo de referência: as peças acendem em ~0,4 s; o clique 0,4 s depois; a pasta
   abre em ~0,2 s; o conector 0,4 s depois do clique; os documentos ~1 s, um a cada ~0,25 s; a janela cheia ~0,4 s
   depois. O cartão se monta com o desenho e o som da passagem `quadradinhos` (peca/passa.tsx, medida neste mesmo
   cartão: 1,2 s, cada vez mais depressa, numa ordem sorteada fixa, dois cliques baixos); o check da janela entra
   quando o cartão fica inteiro. */

export type CaminhoProps = TelaBase & {
  /** o chão: "escuro" (padrão) ou "claro" */
  chao?: "escuro" | "claro";
  /** a pasta: o nome embaixo dela ("prompts") */
  pasta?: { nome?: string };
  /** o programa da janela: o nome no alto, o ícone (o logo é uma imagem do projeto) */
  programa?: Programa;
  /** quantos documentos voam da pasta para a janela (2 a 6; padrão 4) */
  documentos?: number;
  /** o resultado no cartão 9:16: uma imagem do projeto e/ou um título */
  resultado?: { imagem?: string; titulo?: string };
  /** o segundo em que o ponteiro clica a pasta e ela abre; sem ele, 0,8 s depois de a tela entrar */
  abreEm?: number;
  /** o segundo em que o cartão se monta com o resultado; sem ele, 2,2 s depois de a pasta abrir */
  mostraEm?: number;
};

type P = { x: number; y: number };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const suave = (p: number) => {
  const q = clamp01(p);
  return q * q * (3 - 2 * q);
};
const LINHAS = [0.84, 0.62, 0.92, 0.48, 0.78, 0.56, 0.7, 0.4];
const DESTAQUE = new Set([1, 4]);

export const Caminho: React.FC<CaminhoProps> = ({ em, ate, chao = "escuro", pasta = {}, programa, documentos = 4, resultado = {}, abreEm, mostraEm }) => {
  const frame = useCurrentFrame();
  const q = useQuadro();
  const arquivo = useArquivo();
  const { W, H, k, deitado, livre, meio } = q;
  const t = frame / FPS;
  const cena = coresDaCena(chao);
  const abre = tempo(abreEm) ? abreEm : em + 0.8;
  const mostra = tempo(mostraEm) ? Math.max(abre + 0.9, mostraEm) : abre + 2.2;
  const n = Math.max(2, Math.min(6, Math.round(tempo(documentos) ? documentos : 4)));

  // ---- as três peças (px do mundo)
  const lado = deitado ? 200 : 190;
  const jw = deitado ? 600 : 700;
  const jh = deitado ? 420 : 360;
  const ch = deitado ? 500 : 380;
  const cw = (ch * 9) / 16;
  const pastaC: P = deitado ? { x: livre.x + livre.w * 0.14, y: meio.y } : { x: meio.x, y: livre.y + livre.h * 0.12 };
  const janelaC: P = deitado ? { x: livre.x + livre.w * 0.48, y: meio.y } : { x: meio.x, y: livre.y + livre.h * 0.45 };
  const cartaoC: P = deitado ? { x: livre.x + livre.w * 0.84, y: meio.y } : { x: meio.x, y: livre.y + livre.h * 0.82 };
  const todas: P = deitado ? { x: (pastaC.x + cartaoC.x) / 2, y: meio.y } : { x: meio.x, y: (pastaC.y - lado / 2 + cartaoC.y + ch / 2) / 2 };

  // ---- os tempos
  const acende = saida3((t - em) / 0.4);
  const voa0 = abre + 0.6;
  const passo = n > 1 ? Math.max(0.08, Math.min(0.24, (mostra - 0.4 - voa0 - 0.45) / (n - 1))) : 0;
  const chega = (i: number) => voa0 + i * passo + 0.45;
  const cheia = chega(n - 1) + 0.15;
  const liga1 = saida3((t - (abre + 0.4)) / 0.35);
  const liga2 = saida3((t - (mostra - 0.3)) / 0.3);
  // o cartão se monta como a passagem `quadradinhos` (1,2 s); o check entra quando ele fica inteiro (92% da entrada)
  const monta = duracaoDaPeca("quadradinhos", "entra");
  const prontoEm = mostra + 0.92 * monta;
  const pronto = spr(frame, Math.round(prontoEm * FPS), SPRINGS.pop);
  const trabalhando = t >= voa0 && t < prontoEm;

  // ---- a câmera: perto da peça da vez, e no fim as três
  const foco = (s: number): P => {
    let f = pastaC;
    const ir = (a: P, b: P, p: number) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) });
    f = ir(f, janelaC, suave((s - (abre + 0.4)) / 0.6));
    f = ir(f, cartaoC, suave((s - (mostra - 0.4)) / 0.6));
    f = ir(f, todas, suave((s - (mostra + 0.9)) / 0.8));
    return f;
  };
  const vistaEm = (s: number): Vista => {
    const f = foco(s);
    const perto = (deitado ? 0.05 : 0.04) * (1 - suave((s - (mostra + 0.9)) / 0.8));
    const d = deriva(s - em, 0.35);
    const vai = clamp01((s - em) / Math.max(0.5, ate - em));
    // a câmera pende para a peça da vez, com as três sempre inteiras (a pasta com o nome embaixo)
    const v = { x: lerp(todas.x, f.x, 0.2) - (s - em) * 4, y: lerp(todas.y, f.y, 0.2) + d.y, escala: (1 + perto) * (1 + 0.03 * vai), rx: d.rx, ry: d.ry };
    const pecas = [
      { x0: pastaC.x - lado / 2, y0: pastaC.y - lado / 2, x1: pastaC.x + lado / 2, y1: pastaC.y + lado / 2 + 56 },
      { x0: janelaC.x - jw / 2, y0: janelaC.y - jh / 2, x1: janelaC.x + jw / 2, y1: janelaC.y + jh / 2 },
      { x0: cartaoC.x - cw / 2, y0: cartaoC.y - ch / 2, x1: cartaoC.x + cw / 2, y1: cartaoC.y + ch / 2 },
    ];
    return comTudoNoQuadro(v, { x0: Math.min(...pecas.map((p) => p.x0)), y0: Math.min(...pecas.map((p) => p.y0)), x1: Math.max(...pecas.map((p) => p.x1)), y1: Math.max(...pecas.map((p) => p.y1)) }, q);
  };
  const vista = vistaEm(t);
  const depois = vistaEm(t + 1 / FPS);
  const andando = Math.hypot((depois.x - vista.x) * vista.escala * k, (depois.y - vista.y) * vista.escala * k) > q.layout.width * 0.004 || Math.abs(depois.escala / vista.escala - 1) > 0.012;

  // ---- os conectores (da borda de uma peça à da outra)
  const de1: P = deitado ? { x: pastaC.x + lado / 2 + 18, y: meio.y } : { x: meio.x, y: pastaC.y + lado / 2 + 46 };
  const ate1: P = deitado ? { x: janelaC.x - jw / 2 - 18, y: meio.y } : { x: meio.x, y: janelaC.y - jh / 2 - 18 };
  const de2: P = deitado ? { x: janelaC.x + jw / 2 + 18, y: meio.y } : { x: meio.x, y: janelaC.y + jh / 2 + 18 };
  const ate2: P = deitado ? { x: cartaoC.x - cw / 2 - 18, y: meio.y } : { x: meio.x, y: cartaoC.y - ch / 2 - 18 };
  const cinza = chao === "escuro" ? "rgba(255,255,255,.22)" : "rgba(23,21,29,.22)";
  const conector = (a: P, b: P, p: number, seta: number, chave: string) => {
    const comp = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    return (
      <div key={chave} style={{ position: "absolute", left: a.x, top: a.y - 2, width: comp, height: 4, transform: `rotate(${ang}deg)`, transformOrigin: "0 50%" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: `repeating-linear-gradient(90deg, ${cinza} 0 12px, transparent 12px 22px)` }} />
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${p * 100}%`, backgroundImage: `repeating-linear-gradient(90deg, ${c.accent} 0 12px, transparent 12px 22px)`, filter: `drop-shadow(0 0 5px ${alpha(c.accent, 0.8)})` }} />
        {seta > 0 && seta < 1 && (
          <svg width={22} height={22} viewBox="0 0 22 22" style={{ position: "absolute", left: seta * comp - 11, top: -9, filter: `drop-shadow(0 0 6px ${alpha(c.accent, 0.9)})` }}>
            <path d="M4 3 L18 11 L4 19 Z" fill={c.accent} />
          </svg>
        )}
      </div>
    );
  };

  // ---- a pasta
  const estufa = spr(frame, Math.round(abre * FPS), SPRINGS.pop);
  const aberta = saida3((t - abre) / 0.2);
  const pulo = Math.sin(Math.PI * clamp01((t - abre) / 0.35)) * (1 - clamp01((t - abre - 0.35) / 0.2));
  const clique = t >= abre - 0.05 && t < abre + 0.1 ? 1 : 0;
  const ponteiroVem = saida3((t - (abre - 0.55)) / 0.45);
  const ponteiroSai = clamp01((t - (abre + 0.15)) / 0.3);
  const ponteiro: P = { x: lerp(pastaC.x + lado * 0.9, pastaC.x + lado * 0.12, ponteiroVem) + ponteiroSai * 40, y: lerp(pastaC.y + lado * 0.85, pastaC.y + lado * 0.1, ponteiroVem) + ponteiroSai * 30 };

  // ---- a janela: as linhas chegam com os documentos
  const linhasN = deitado ? 7 : 6;
  const linhaEm = (j: number) => chega(0) + ((cheia - chega(0)) * j) / Math.max(1, linhasN - 1);

  // ---- o cartão: o resultado entra em quadradinhos
  const recorte = t < mostra + monta ? quadradinhosQueEntraram({ x: 0, y: 0, w: cw, h: ch }, (t - mostra) / monta, sementeDe("caminho:resultado")) : undefined;
  const src = resultado.imagem ? arquivo(resultado.imagem) : null;

  return (
    <TelaCheia em={em} ate={ate} style={{ background: cena.chao, overflow: "hidden" }}>
      <ChaoDoComputador tom={chao} />
      <Mundo largura={W} altura={H} quadro={{ w: q.layout.width, h: q.layout.height }} k={k} vista={vista} andando={andando}>
        {conector(de1, ate1, liga1, 0, "c1")}
        {conector(de2, ate2, liga2, clamp01((t - (mostra - 0.3)) / 0.5), "c2")}

        {/* a pasta, no ladrilho escuro */}
        <div style={{ position: "absolute", left: pastaC.x - lado / 2, top: pastaC.y - lado / 2, width: lado, height: lado, borderRadius: lado * 0.22, background: "#24222a", boxShadow: `0 20px 50px rgba(0,0,0,.35), 0 0 0 1.5px rgba(255,255,255,.08)`, opacity: 0.35 + 0.65 * acende, transform: `scale(${1 + 0.07 * Math.max(0, estufa - aberta * 0.6)})` }}>
          <svg width={lado} height={lado} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0 }}>
            <path d="M16 30 Q16 26 20 26 H42 L47 31 H80 Q84 31 84 35 V74 Q84 78 80 78 H20 Q16 78 16 74 Z" fill="#b97f3c" />
            <rect x={24} y={30 - 14 * pulo} width={50} height={36} rx={2} fill="#f3efe6" transform={`rotate(${-4 * pulo} 49 48)`} />
            <rect x={28} y={34 - 20 * pulo} width={46} height={32} rx={2} fill="#ffffff" transform={`rotate(${5 * pulo} 51 50)`} />
            <g transform={`translate(0 78) scale(1 ${1 - 0.3 * aberta}) translate(0 -78)`}>
              <path d="M14 42 Q14 38 18 38 H82 Q86 38 86 42 L83 74 Q83 78 79 78 H21 Q17 78 17 74 Z" fill="#e2a957" />
              <path d="M14 42 Q14 38 18 38 H82 Q86 38 86 42" fill="none" stroke="#f3c27a" strokeWidth={1.4} />
            </g>
          </svg>
        </div>
        {pasta.nome && <div style={{ position: "absolute", left: pastaC.x, top: pastaC.y + lado / 2 + 12, transform: "translateX(-50%)", fontFamily: fonts.text, fontWeight: 600, fontSize: deitado ? 26 : 28, color: cena.suave, whiteSpace: "nowrap", opacity: acende }}><Pedaco id="pasta" como="span" style={{ display: "inline-block" }}>{pasta.nome}</Pedaco></div>}

        {/* a janela do programa */}
        <Janela x={janelaC.x - jw / 2} y={janelaC.y - jh / 2} w={jw} h={jh} tom={chao} style={{ opacity: 0.35 + 0.65 * acende }}>
          <div style={{ position: "absolute", left: 26, right: 26, top: 14, display: "flex", alignItems: "center", gap: 12, fontWeight: 700, fontSize: 24 }}>
            <IconeDoPrograma programa={programa} tamanho={34} />
            <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{programa?.nome ?? ""}</span>
            {trabalhando && <Spinner tamanho={26} cor={c.accent} t={t} />}
            {pronto > 0 && (
              <span style={{ width: 30, height: 30, borderRadius: 99, background: c.good, display: "grid", placeItems: "center", transform: `scale(${pronto})` }}>
                <Icone nome="check" tamanho={20} cor="#fff" traco={3.2} />
              </span>
            )}
          </div>
          <div style={{ position: "absolute", left: 26, right: 26, top: 70 }}>
            {Array.from({ length: linhasN }, (_, j) => {
              const p = saida3((t - linhaEm(j)) / 0.25);
              return <div key={j} style={{ height: deitado ? 14 : 13, marginBottom: deitado ? 22 : 18, width: `${LINHAS[j % LINHAS.length]! * 100 * p}%`, borderRadius: 99, background: DESTAQUE.has(j) ? c.accent : alpha(cena.tinta, 0.2), boxShadow: DESTAQUE.has(j) ? `0 0 12px ${alpha(c.accent, 0.5)}` : undefined }} />;
            })}
          </div>
        </Janela>

        {/* o cartão 9:16 */}
        <div style={{ position: "absolute", left: cartaoC.x - cw / 2, top: cartaoC.y - ch / 2, width: cw, height: ch, borderRadius: 18, overflow: "hidden", background: chao === "escuro" ? "#f4f3f7" : "#ffffff", boxShadow: `0 24px 60px rgba(0,0,0,.35), 0 0 0 1.5px ${cena.linha}`, opacity: 0.35 + 0.65 * acende }}>
          {t >= mostra && (
            <div style={{ position: "absolute", inset: 0, clipPath: recorte }}>
              {src ? (
                <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <div style={{ position: "absolute", inset: 0, background: `linear-gradient(165deg, ${mix(c.accent, "#ffffff", 0.12)}, ${mix(c.accent, "#141317", 0.55)})` }} />
              )}
              {resultado.titulo && (
                <Pedaco id="resultado" style={{ position: "absolute", left: cw * 0.08, right: cw * 0.08, bottom: ch * 0.08, fontFamily: fonts.display, fontWeight: 800, fontSize: cw * 0.12, lineHeight: 1.1, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,.45)" }}>{resultado.titulo}</Pedaco>
              )}
            </div>
          )}
        </div>

        {/* os documentos em voo */}
        {Array.from({ length: n }, (_, i) => {
          const p = (t - (voa0 + i * passo)) / 0.45;
          if (p <= 0 || p >= 1) return null;
          const pos = noArco({ x: pastaC.x, y: pastaC.y - lado * 0.15 }, janelaC, saida3(p), deitado ? 140 : 90);
          return (
            <div key={i} style={{ position: "absolute", left: pos.x - 22, top: pos.y - 28, width: 44, height: 56, borderRadius: 5, background: "#ffffff", boxShadow: "0 8px 18px rgba(0,0,0,.35)", transform: `rotate(${(1 - p) * (i % 2 ? 14 : -14)}deg) scale(${1 - 0.45 * clamp01((p - 0.7) / 0.3)})`, opacity: 1 - clamp01((p - 0.82) / 0.18), padding: "10px 8px", boxSizing: "border-box" }}>
              {[0.9, 0.7, 0.8].map((w, j) => <div key={j} style={{ height: 4, width: `${w * 100}%`, borderRadius: 4, background: j === 1 ? c.accent : "#c9c7d1", marginBottom: 6 }} />)}
            </div>
          );
        })}

        {/* o ponteiro que clica a pasta */}
        {ponteiroVem > 0 && ponteiroSai < 1 && (
          <svg width={36} height={50} viewBox="0 0 30 42" style={{ position: "absolute", left: ponteiro.x, top: ponteiro.y, opacity: 1 - ponteiroSai, transform: `scale(${1 - 0.12 * clique})`, transformOrigin: "0 0", filter: "drop-shadow(0 4px 8px rgba(0,0,0,.35))" }}>
            <path d="M2 2 L2 33 L9.5 25.8 L14.6 38.4 L20.2 36.1 L15.2 23.8 L25.6 23.6 Z" fill="#111" stroke="#fff" strokeWidth={2.4} strokeLinejoin="round" />
          </svg>
        )}
      </Mundo>
    </TelaCheia>
  );
};
