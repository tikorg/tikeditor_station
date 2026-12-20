import { useContext, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { initials, MARCA } from "../marca";
import { MarcaCtx, marcaDaCaixa, useArquivo, useBloco, useLinha } from "../peca/contexto";
import { ease, F, ramp, SPRINGS, spr } from "../take";
import { alpha, c, cDaCoisa, fonts, logoDaMarca, mix, tintaDoCartao } from "../theme";
import { LogoDaMarca } from "./base";
import { Caixa, type Casca } from "./cascas";

/* As peças que mais de um cartão novo usa: o disco de uma pessoa (a foto dela ou as iniciais), o chão de um
   cartão de foto (a foto do cliente ou a cor da marca), a marca num disco e o fim em que o cartão se
   resolve (o anel com o check e a frase). */

/** Uma pessoa num disco: a foto que o cliente mandou, ou as iniciais do nome quando ele deixou sem foto. */
export const Disco: React.FC<{ nome: string; foto?: string; tamanho: number; cor?: string; style?: React.CSSProperties }> = ({ nome, foto, tamanho, cor, style }) => {
  const arquivo = useArquivo();
  const src = foto ? arquivo(foto) : null;
  return (
    <span style={{ width: tamanho, height: tamanho, borderRadius: 999, background: cor ?? c.accent, color: c.onAccent, display: "grid", placeItems: "center", overflow: "hidden", fontFamily: fonts.display, fontWeight: 700, fontSize: tamanho * 0.36, lineHeight: 1, flex: "none", ...style }}>
      {src ? <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : initials(nome)}
    </span>
  );
};

/** A marca da conta num disco: o logo dela, ou as iniciais do nome na cor da marca. */
export const DiscoDaMarca: React.FC<{ tamanho: number; style?: React.CSSProperties }> = ({ tamanho, style }) => {
  const marca = useContext(MarcaCtx);
  return logoDaMarca() ? <LogoDaMarca tamanho={tamanho} style={style} /> : <Disco nome={marca?.nome ?? MARCA.nome} tamanho={tamanho} style={style} />;
};

/** (ponto 3, 2026-11-25) O logo da conta INTEIRO, sem disco: um logo que é uma palavra ("wedofi") some num disco.
    Na altura pedida, com a largura do próprio desenho até `larguraMax` (padrão 6 × a altura). `branco`: o desenho
    todo em branco, para um chão escuro em que o logo some (só num logo de fundo transparente: num logo com fundo
    sai um retângulo branco). Sem logo na conta ele não desenha nada além de `semLogo`, que quem o usa escolhe (o que
    uma marca sem logo mostra é decisão do dono; a receita diz qual): o kit nunca inventa um logo. */
export const LogoInteiro: React.FC<{ altura: number; larguraMax?: number; branco?: boolean; semLogo?: React.ReactNode; style?: React.CSSProperties }> = ({ altura, larguraMax, branco = false, semLogo = null, style }) => {
  const src = logoDaMarca();
  if (!src) return <>{semLogo}</>;
  return <Img data-logo-inteiro="logo" src={src} style={{ height: altura, width: "auto", maxWidth: larguraMax ?? altura * 6, objectFit: "contain", display: "block", filter: branco ? "brightness(0) invert(1)" : undefined, ...style }} />;
};

/** (ponto 3, 2026-11-25) O nome da marca escrito na letra dela: o que o fechamento mostra numa marca sem logo (o
    dono, 2026-11-25: "só o nome", e o agente pede o logo na resposta). Nunca uma inicial num disco no lugar do logo. */
export const NomeDaMarca: React.FC<{ corpo: number; cor?: string; peso?: number; style?: React.CSSProperties }> = ({ corpo, cor, peso = 600, style }) => {
  const marca = useContext(MarcaCtx);
  return (
    <span data-nome-da-marca="1" style={{ display: "block", fontFamily: fonts.brand, fontWeight: peso, fontSize: corpo, lineHeight: 1.1, letterSpacing: "-0.01em", color: cor ?? "currentColor", whiteSpace: "nowrap", ...style }}>
      {(typeof marca?.nome === "string" && marca.nome.trim()) || MARCA.nome}
    </span>
  );
};

/** (ponto 3, 2026-11-25) A tela inteira de um cartão da marca (o fechamento cheio): desenhada de `em` a `ate`, com a
    caixa que o editor mede para o cliente escolher o cartão no quadro (sem ela o cartão só se escolhe na linha do
    tempo). O resto do quadro é do cartão: o chão vai em `style`. */
export const TelaCheia: React.FC<{ em: number; ate: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ em, ate, style, children }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  if (frame < F(em) || frame >= F(ate)) return null;
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={style}>
      {children}
    </AbsoluteFill>
  );
};

/** (ponto 3, 2026-11-25) O tom do CHÃO em que o cartão entra (o mesmo que a legenda lê: a tela cheia por baixo, a
    cor do fundo da peça, a gravação), para um texto solto no chão: "claro" = letra escura, "escuro" = letra clara.
    Fora de um documento (a prévia), "escuro". */
export const useTomDoChao = (em: number): "claro" | "escuro" => (useLinha()?.tomEm(em + 0.07) === "claro" ? "claro" : "escuro");

/** O chão de um cartão de foto: a foto do cliente cobrindo tudo; sem foto, a cor da marca em luz e sombra
    (`n` muda o tom, para cartões vizinhos não saírem iguais). */
export const Chao: React.FC<{ foto?: string; n?: number }> = ({ foto, n = 0 }) => {
  const arquivo = useArquivo();
  const src = foto ? arquivo(foto) : null;
  if (src) return <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  // (192) na aparência escolhida a cor do cartão pode ser branca: a foto que falta segue na cor da marca
  const m = tintaDoCartao() ? cDaCoisa : c;
  const a = n % 2 ? mix(m.accent, m.second, 0.6) : m.accent;
  const claro = mix(a, "#ffffff", 0.28 + 0.1 * (n % 3));
  const fundo = mix(a, "#101018", 0.5 + 0.08 * (n % 3));
  return <div style={{ position: "absolute", inset: 0, background: `radial-gradient(90% 60% at ${20 + 25 * (n % 3)}% 12%, ${alpha("#ffffff", 0.4)}, transparent 60%), radial-gradient(80% 70% at ${85 - 20 * (n % 3)}% 100%, ${alpha("#000000", 0.35)}, transparent 62%), linear-gradient(160deg, ${claro}, ${a} 46%, ${fundo})` }} />;
};

/** O fim de um cartão que se resolve: ele encolhe e fica uma pílula com o anel que se fecha, o check e a
    frase. `em` em quadros. Devolve também `some`: quanto o cartão já saiu (0 a 1), para quem o desenha. */
export const useFim = (em: number | null) => {
  const frame = useCurrentFrame();
  return { some: em === null ? 0 : ramp(frame, em, em + 10, ease.in), visto: em === null ? 0 : spr(frame, em + 8, SPRINGS.pop), anel: em === null ? 0 : ramp(frame, em + 8, em + 26, ease.out) };
};

export const Fim: React.FC<{ casca: Casca; visto: number; anel: number; tamanho: number; cor?: string; children: React.ReactNode }> = ({ casca, visto, anel, tamanho, cor, children }) => {
  const t = tamanho;
  const tinta = cor ?? c.accent;
  if (visto <= 0) return null;
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: Math.min(1, visto * 2), transform: `scale(${0.6 + 0.4 * visto})` }}>
      <Caixa casca={casca} raio={999} style={{ display: "flex", alignItems: "center", gap: t * 0.34, padding: `${t * 0.3}px ${t * 0.7}px ${t * 0.3}px ${t * 0.34}px`, fontFamily: fonts.display, fontWeight: 700, fontSize: t * 0.62, whiteSpace: "nowrap" }}>
        <svg width={t} height={t} viewBox="0 0 48 48" style={{ flex: "none" }}>
          <circle cx="24" cy="24" r="20" fill="none" stroke={alpha(tinta, 0.25)} strokeWidth="4" />
          <circle cx="24" cy="24" r="20" fill="none" stroke={tinta} strokeWidth="4" strokeLinecap="round" strokeDasharray={126} strokeDashoffset={126 * (1 - anel)} transform="rotate(-90 24 24)" />
          <path d="M15 24.5l6.5 6.5L33.5 18" fill="none" stroke={tinta} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={30} strokeDashoffset={30 * (1 - ramp(anel, 0.5, 1))} />
        </svg>
        {children}
      </Caixa>
    </div>
  );
};

/**
 * Um toque do cursor dentro de um cartão: o segundo (do vídeo) e o ponto, em % da caixa do cartão. Ou
 * `alvo` (2026-11-25, cartões da marca): o nome de uma peça do cartão (`data-alvo="<nome>"`), e o cursor
 * aperta no meio dela, medido quadro a quadro. Um cartão escrito num pedido não sabe onde o botão vai
 * cair: na prova da Wedofi o toque em % ficou à direita de "Confirmar Pix".
 */
export type Toque = { em: number | undefined; x?: number; y?: number; alvo?: string };

/** O meio de cada `data-alvo` pedido, em % da caixa em que o cursor está (a mesma da peça). */
function useAlvos(alvos: string[]) {
  const ancora = useRef<HTMLDivElement>(null);
  const [medidos, setMedidos] = useState<Record<string, { x: number; y: number }>>({});
  const chave = alvos.join("|");
  useLayoutEffect(() => {
    const eu = ancora.current;
    if (!eu || !chave) return;
    const caixa = eu.getBoundingClientRect();
    if (caixa.width <= 0 || caixa.height <= 0) return;
    const dentro = eu.parentElement;
    if (!dentro) return;
    const novos: Record<string, { x: number; y: number }> = {};
    for (const nome of chave.split("|")) {
      const alvo = Array.from(dentro.querySelectorAll<HTMLElement>("[data-alvo]")).find(el => el.dataset.alvo === nome);
      if (!alvo) continue;
      const r = alvo.getBoundingClientRect();
      novos[nome] = { x: ((r.left + r.width / 2 - caixa.left) / caixa.width) * 100, y: ((r.top + r.height / 2 - caixa.top) / caixa.height) * 100 };
    }
    const mudou = Object.keys(novos).some(nome => !medidos[nome] || Math.abs(medidos[nome]!.x - novos[nome]!.x) > 0.05 || Math.abs(medidos[nome]!.y - novos[nome]!.y) > 0.05);
    if (mudou) setMedidos(novos);
  });
  return { ancora, medidos };
}

/* O cursor de um cartão novo: quem causa o que acontece nele. Vem COM o cartão (não é o cartão `cursor` do
   documento), para chegar sempre no botão certo: entra de fora, pousa no ponto 2 quadros antes do toque,
   afunda no toque, vai ao toque seguinte e sai. Vai como filho da caixa que se move (posição relativa). */
export const CursorDoCartao: React.FC<{ toques: Toque[]; tamanho: number }> = ({ toques, tamanho }) => {
  const frame = useCurrentFrame();
  const { ancora, medidos } = useAlvos(toques.map(t => t.alvo).filter((a): a is string => typeof a === "string" && a.length > 0));
  // a âncora mede a caixa da peça mesmo fora do tempo do cursor (sem ela, o primeiro quadro não teria a medida)
  const comAlvo = toques.some(t => t.alvo);
  const lista = toques
    .filter(t => typeof t.em === "number" && Number.isFinite(t.em))
    .map(t => {
      const medido = t.alvo ? medidos[t.alvo] : undefined;
      return { em: t.em as number, x: medido ? medido.x : (t.x ?? 50), y: medido ? medido.y : (t.y ?? 50) };
    })
    .sort((a, b) => a.em - b.em);
  const ancoraEl = comAlvo ? <div ref={ancora} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} /> : null;
  if (!lista.length) return ancoraEl;
  const primeiro = F(lista[0]!.em);
  const ultimo = F(lista[lista.length - 1]!.em);
  const CHEGA = 16;
  if (frame < primeiro - CHEGA || frame > ultimo + 16) return ancoraEl;
  // de onde vem: de baixo e da direita do primeiro ponto, de fora da peça apertada
  let x = lista[0]!.x + 16;
  let y = lista[0]!.y + 26;
  let aperto = 0;
  for (const [i, t] of lista.entries()) {
    const at = F(t.em);
    const de = i === 0 ? primeiro - CHEGA : Math.max(F(lista[i - 1]!.em) + 6, at - CHEGA);
    const q = ramp(frame, de, at - 2, ease.inOut);
    x += (t.x - x) * q;
    y += (t.y - y) * q;
    aperto = Math.max(aperto, frame >= at ? 1 - ramp(frame, at, at + 7) : 0);
  }
  const opacidade = Math.min(ramp(frame, primeiro - CHEGA, primeiro - CHEGA + 5), 1 - ramp(frame, ultimo + 9, ultimo + 16));
  return (
    <>
    {ancoraEl}
    <div style={{ position: "absolute", left: `${x}%`, top: `${y}%`, zIndex: 60, opacity: opacidade, transform: `scale(${1 - 0.16 * aperto})`, transformOrigin: "0 0", pointerEvents: "none" }}>
      {aperto > 0 && <span style={{ position: "absolute", left: -tamanho * 0.55, top: -tamanho * 0.55, width: tamanho * 1.1, height: tamanho * 1.1, borderRadius: 999, border: `${Math.max(2, tamanho * 0.06)}px solid ${c.accent}`, opacity: aperto, transform: `scale(${1.5 - 0.7 * aperto})` }} />}
      <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" style={{ display: "block", filter: "drop-shadow(0 4px 8px rgba(0,0,0,.35))" }}>
        <path d="M4 2.5l15.5 9.2-6.6 1.6 4 7.2-3 1.6-3.9-7.3-4.9 4.6z" fill="#111114" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
    </>
  );
};
