import React from "react";
import { AbsoluteFill, continueRender, delayRender, getRemotionEnvironment, Img } from "remotion";
import { initials } from "../marca";
import { useArquivo } from "../peca/contexto";
import { clamp01 } from "../take";
import { letraNaPagina } from "../take/letra";
import { alpha, c, fonts, logoDaMarca, luminance, mix, tintaDoCartao, useLayout } from "../theme";
import { Icone, ICONES } from "./icones";
import type { Vista } from "./motion";
import { ChaoDeGrade } from "./vida_do_cartao";

/* AS TELAS DE COMPUTADOR (2026-12-07): um programa funcionando sem gravar a tela. O chat em que
   se pede (`chat`), o editor que monta (`editor_video`), os cabos até o programa (`cabos`), a árvore de passos
   (`arvore`), o caminho pasta → janela → resultado (`caminho`) e o arquivo arrastado até o programa (`soltar`).
   Todas são CHEIAS e desenhadas num MUNDO com câmera (motion.tsx), como a `tomada`. Aqui ficam as peças que mais
   de uma usa: o quadro do mundo em cada formato, o chão, a janela, a mão que arrasta, o ícone de um arquivo, o
   chip colorido, o spinner e o ícone do programa.

   O programa, os nomes e os ícones vêm do pedido (decisão do dono, 12-07: "usa aquilo que o usuário passar como
   contexto"): o logo de um programa é uma IMAGEM do projeto (o oficial, que o agente trouxe), nunca desenhado de
   memória; sem ela, o logo da conta; sem os dois, as iniciais do nome. */

/** O programa que aparece na tela: o nome dele, o logo (o id de uma imagem do projeto) e a cor do ícone. */
export type Programa = { nome?: string; logo?: string; cor?: string };
/** Um arquivo: o nome com a extensão, o tipo (o desenho do ícone), o rótulo curto no ícone e um detalhe ("MP4 · 0:58"). */
export type Arquivo = { nome?: string; tipo?: TipoDeArquivo; rotulo?: string; detalhe?: string; cor?: string };
export type TipoDeArquivo = "video" | "imagem" | "documento" | "audio" | "planilha" | "pdf";
export const TIPOS_DE_ARQUIVO: readonly TipoDeArquivo[] = ["video", "imagem", "documento", "audio", "planilha", "pdf"];
export type CorDoChip = "amarelo" | "cinza" | "roxo" | "marrom" | "vermelho" | "verde" | "azul" | "marca";
export const CORES_DO_CHIP: readonly CorDoChip[] = ["amarelo", "cinza", "roxo", "marrom", "vermelho", "verde", "azul", "marca"];

export const hex = (v: unknown): v is string => typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);
export const tempo = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** O mundo de uma tela de computador no formato que renderiza: 1920 de largura deitado, 1080 em pé, e a altura do
    quadro nessa conta (1080, 1920, 1350 ou 1080). `k` = px do quadro por px do mundo. `livre`: a área que a
    plataforma não cobre, em px do mundo (no Reels, o topo, a direita e o pé ficam de fora). */
/** A vista com a caixa (px do mundo) inteira na área livre do quadro: a câmera pode pender e chegar, mas nunca corta
    uma peça da cena. Aproxima no máximo até a caixa caber (com a margem) e prende o centro onde ela ainda cabe. */
export const comTudoNoQuadro = (
  v: Vista,
  caixa: { x0: number; y0: number; x1: number; y1: number },
  q: { W: number; H: number; livre: { x: number; y: number; w: number; h: number } },
  margem = 24,
): Vista => {
  const { W, H, livre } = q;
  const escala = Math.min(v.escala, (livre.w - margem * 2) / Math.max(1, caixa.x1 - caixa.x0), (livre.h - margem * 2) / Math.max(1, caixa.y1 - caixa.y0));
  const prende = (c: number, a: number, b: number, l0: number, l1: number, meioDoQuadro: number) => {
    const menor = b - (l1 - margem - meioDoQuadro) / escala;
    const maior = a - (l0 + margem - meioDoQuadro) / escala;
    return menor <= maior ? Math.min(maior, Math.max(menor, c)) : (a + b) / 2 - ((l0 + l1) / 2 - meioDoQuadro) / escala;
  };
  return { ...v, escala, x: prende(v.x, caixa.x0, caixa.x1, livre.x, livre.x + livre.w, W / 2), y: prende(v.y, caixa.y0, caixa.y1, livre.y, livre.y + livre.h, H / 2) };
};

export const useQuadro = () => {
  const layout = useLayout();
  const deitado = layout.width > layout.height;
  const W = deitado ? 1920 : 1080;
  const k = layout.width / W;
  const H = layout.height / k;
  const m = layout.margem;
  const livre = { x: m.left / k, y: m.top / k, w: W - (m.left + m.right) / k, h: H - (m.top + m.bottom) / k };
  return { layout, deitado, W, H, k, livre, meio: { x: livre.x + livre.w / 2, y: livre.y + livre.h / 2 } };
};

/** As cores da cena: o chão escuro é a cor da marca quase preta (de uma marca laranja sai um marrom quase preto), o claro é
    papel. A janela e o cartão sobem um degrau do chão. */
/** (192) No escuro que a pessoa escolheu, os mesmos degraus saem da noite da marca, igual aos outros cartões do vídeo. */
const degraus = () =>
  tintaDoCartao()
    ? { chao: c.card, centro: mix(c.card, c.accent, 0.07), janela: mix(c.card, "#ffffff", 0.07), barra: mix(c.card, "#ffffff", 0.1), campo: mix(c.card, "#ffffff", 0.12) }
    : { chao: mix(c.accent, "#0b0a0d", 0.9), centro: mix(c.accent, "#121015", 0.82), janela: mix(c.accent, "#18171c", 0.93), barra: mix(c.accent, "#1d1c22", 0.93), campo: mix(c.accent, "#24232a", 0.93) };
export const coresDaCena = (tom: "escuro" | "claro") =>
  tom === "escuro"
    ? { ...degraus(), linha: "rgba(255,255,255,.08)", tinta: "#f3f2f6", suave: "rgba(243,242,246,.55)", osso: "rgba(255,255,255,.09)",  tracejado: alpha(mix(c.accent, "#ffffff", 0.2), 0.75), sombra: "0 40px 110px rgba(0,0,0,.6), 0 6px 18px rgba(0,0,0,.35)" }
    : { chao: "#fbfaf8", centro: "#ffffff", janela: "#ffffff", barra: "#f4f3f6", linha: "rgba(20,18,28,.09)", tinta: "#17151d", suave: "rgba(23,21,29,.55)", osso: "rgba(20,18,28,.1)", campo: "#f5f4f7", tracejado: alpha(mix(c.accent, "#000000", 0.25), 0.7), sombra: "0 30px 80px rgba(20,18,40,.18), 0 4px 12px rgba(20,18,40,.08)" };
export type CoresDaCena = ReturnType<typeof coresDaCena>;

/** O chão de uma tela de computador: a cor, uma luz macia no meio e a grade de pontos que anda devagar. */
export const ChaoDoComputador: React.FC<{ tom: "escuro" | "claro" }> = ({ tom }) => {
  const k = coresDaCena(tom);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 46%, ${k.centro} 0%, ${k.chao} 100%)` }}>
      <ChaoDeGrade cor={tom === "escuro" ? "rgba(255,255,255,.045)" : "rgba(23,19,31,.06)"} luzes={alpha(c.accent, tom === "escuro" ? 0.1 : 0.07)} />
    </AbsoluteFill>
  );
};

/** Uma janela de computador (o chrome: a barra com os três pontos) no mundo. `x`, `y` = o canto de cima. */
export const Janela: React.FC<{ x: number; y: number; w: number; h: number; tom: "escuro" | "claro"; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, w, h, tom, style, children }) => {
  const k = coresDaCena(tom);
  const barra = 34;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 20, background: k.janela, boxShadow: `${k.sombra}, 0 0 0 1.5px ${k.linha}`, overflow: "hidden", fontFamily: fonts.text, color: k.tinta, ...style }}>
      <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: barra, display: "flex", alignItems: "center", gap: 7, padding: "0 16px" }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ width: 9, height: 9, borderRadius: 9, background: k.osso }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, top: barra, right: 0, bottom: 0 }}>{children}</div>
    </div>
  );
};

/** A mão do cursor: aberta (`pega` 0) ou fechada segurando (`pega` 1). O ponto dela é a ponta do indicador. */
export const Mao: React.FC<{ x: number; y: number; tamanho: number; pega?: number; aperto?: number; opacidade?: number; zIndex?: number }> = ({ x, y, tamanho, pega = 0, aperto = 0, opacidade = 1, zIndex }) => {
  if (opacidade <= 0) return null;
  const d = pega * 5;
  // quatro dedos (cápsulas), o polegar e a palma: pintados duas vezes, o traço escuro largo embaixo e o branco
  // por cima, para sair o contorno da mão inteira e não o de cada pedaço
  const dedos = [
    { x: 9.2, y: 4.5 + d },
    { x: 13.4, y: 3 + d },
    { x: 17.6, y: 4 + d },
    { x: 21.6, y: 7 + d * 0.8 },
  ];
  const formas = (tinta: string, traco: number) => (
    <g fill={tinta} stroke={tinta} strokeWidth={traco} strokeLinejoin="round" strokeLinecap="round">
      <rect x={7.2} y={13.5} width={17.8} height={14.5} rx={6.4} />
      {dedos.map((f, i) => (
        <rect key={i} x={f.x - 2.1} y={f.y} width={4.2} height={18 - f.y} rx={2.1} />
      ))}
      <rect x={3.2 + pega * 1.5} y={12.5 + pega * 2} width={4.2} height={10} rx={2.1} transform={`rotate(-32 ${5.3 + pega * 1.5} ${17.5 + pega * 2})`} />
    </g>
  );
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" style={{ position: "absolute", left: x - tamanho * (9.2 / 32), top: y - tamanho * ((4.5 + d) / 32), opacity: opacidade, zIndex, transform: `scale(${1 - 0.12 * aperto})`, transformOrigin: "30% 15%", filter: "drop-shadow(0 4px 6px rgba(0,0,0,.35))", overflow: "visible" }}>
      {formas("#17151b", 2.6)}
      {formas("#ffffff", 0)}
      {dedos.slice(0, 3).map((f, i) => (
        <line key={i} x1={f.x + 2.1} y1={Math.max(f.y, dedos[i + 1]!.y) + 2.4} x2={f.x + 2.1} y2={16.5} stroke="#17151b" strokeWidth={1.1} strokeLinecap="round" />
      ))}
    </svg>
  );
};

const CORES_DO_ARQUIVO: Record<TipoDeArquivo, string> = { video: "#3b7cf6", imagem: "#22a861", documento: "#2a282f", audio: "#9b5cf6", planilha: "#1f9d55", pdf: "#e5484d" };

/** O ícone de um arquivo: a folha com a dobra no canto e o desenho do tipo na cor dele, com o rótulo curto. A folha
    é escura num chão claro e clara num escuro (`folha`), para nunca sumir no chão nem se confundir com o ícone do
    programa (que tem a cor da marca); `cor` pinta a folha inteira. */
export const IconeDeArquivo: React.FC<{ tipo?: TipoDeArquivo; rotulo?: string; cor?: string; folha?: "clara" | "escura"; altura: number; style?: React.CSSProperties }> = ({ tipo = "documento", rotulo, cor, folha = "escura", altura, style }) => {
  const fundo = hex(cor) ? cor : folha === "clara" ? "#f6f5f8" : "#2a282f";
  const claro = luminance(fundo) > 0.6;
  const daCor = tipo === "documento" ? (claro ? "#55525e" : "#d9d7e0") : CORES_DO_ARQUIVO[tipo];
  // (com a folha pintada pelo pedido, o desenho e o rótulo saem na letra que lê sobre ela)
  const tinta = hex(cor) ? (claro ? "#17151b" : "#ffffff") : daCor;
  const letra = hex(cor) ? tinta : claro ? "#3a3842" : "#f1f0f4";
  const w = altura * 0.8;
  const id = React.useId().replace(/:/g, "");
  // a folha em 80 × 100, com a dobra de 24 no canto de cima à direita
  const D = 24;
  const desenho =
    tipo === "video" ? <path d="M32 38l16 10-16 10z" fill={tinta} />
    : tipo === "imagem" ? <g fill={tinta}><circle cx={30} cy={38} r={5} /><path d="M18 64l13-14 8 8 7-6 16 12z" /></g>
    : tipo === "audio" ? <g stroke={tinta} strokeWidth={3.4} strokeLinecap="round">{[22, 29, 36, 43, 50, 57].map((x, i) => <line key={x} x1={x} x2={x} y1={50 - [4, 9, 13, 8, 11, 5][i]!} y2={50 + [4, 9, 13, 8, 11, 5][i]!} />)}</g>
    : tipo === "planilha" ? <g fill="none" stroke={tinta} strokeWidth={2.6}><rect x={18} y={34} width={44} height={30} rx={2} /><path d="M18 44h44M18 54h44M33 34v30M48 34v30" /></g>
    : tipo === "pdf" ? <text x={40} y={58} textAnchor="middle" fill={tinta} fontFamily={fonts.display} fontWeight={800} fontSize={20}>PDF</text>
    : <g stroke={tinta} strokeWidth={3} strokeLinecap="round" opacity={0.85}>{[34, 41, 48, 55].map((y, i) => <line key={y} x1={18} x2={i === 3 ? 44 : 60} y1={y} y2={y} />)}</g>;
  return (
    <svg width={w} height={altura} viewBox="0 0 80 100" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 8px 14px rgba(0,0,0,.28))", ...style }}>
      <defs>
        <linearGradient id={`folha-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(fundo, "#ffffff", 0.12)} />
          <stop offset="1" stopColor={mix(fundo, "#000000", 0.1)} />
        </linearGradient>
      </defs>
      <path d={`M8 2H${78 - D}L78 ${2 + D}V92a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6z`} fill={`url(#folha-${id})`} />
      <path d={`M${78 - D} 2V${D - 3}a5 5 0 0 0 5 5H78z`} fill={claro ? mix(fundo, "#000000", 0.1) : mix(fundo, "#ffffff", 0.35)} />
      {desenho}
      {rotulo && !(tipo === "pdf" && rotulo.trim().toUpperCase() === "PDF") && (
        <text x={10} y={88} fill={letra} fontFamily={fonts.display} fontWeight={800} fontSize={rotulo.length > 5 ? 11 : 13} letterSpacing={0.5}>
          {rotulo.toUpperCase().slice(0, 8)}
        </text>
      )}
    </svg>
  );
};

/** As cores de um chip pelo nome: o fundo e a letra (amarelo de letra preta, roxo de letra branca…). */
export const coresDoChip = (cor?: string): { fundo: string; tinta: string } => {
  // (sem estreitar `cor`: o `switch` abaixo ainda lê os nomes)
  const dita = hex(cor) ? cor : null;
  if (dita) return { fundo: dita, tinta: luminance(dita) > 0.55 ? "#17151b" : "#ffffff" };
  switch (cor) {
    case "amarelo": return { fundo: "#f5d33c", tinta: "#17151b" };
    case "cinza": return { fundo: "#4a4950", tinta: "#f3f2f6" };
    case "roxo": return { fundo: "#7b4dff", tinta: "#ffffff" };
    case "marrom": return { fundo: "#3d2619", tinta: "#ff9a4d" };
    case "vermelho": return { fundo: "#e5484d", tinta: "#ffffff" };
    case "verde": return { fundo: "#2fb36d", tinta: "#ffffff" };
    case "azul": return { fundo: "#3b7cf6", tinta: "#ffffff" };
    default: return { fundo: c.accent, tinta: c.onAccent };
  }
};

/** Um chip: a pílula colorida com o texto e o ícone depois dele. `corpo` = a altura da letra (px do mundo). */
export const Chip: React.FC<{ texto: string; icone?: string; cor?: string; corpo: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ texto, icone, cor, corpo, style, children }) => {
  const k = coresDoChip(cor);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: corpo * 0.32, height: corpo * 1.62, padding: `0 ${corpo * 0.58}px`, borderRadius: 999, background: k.fundo, color: k.tinta, fontFamily: fonts.text, fontWeight: 650, fontSize: corpo, lineHeight: 1, whiteSpace: "nowrap", boxShadow: `0 ${corpo * 0.18}px ${corpo * 0.6}px ${alpha(k.fundo, 0.35)}`, ...style }}>
      {texto}
      {icone && Object.hasOwn(ICONES, icone) && <Icone nome={icone} tamanho={corpo * 0.95} cor={k.tinta} traco={2.4} />}
      {children}
    </span>
  );
};

/** A largura de um chip (a mesma conta do desenho acima), para quem arruma o texto em volta dele. */
export const larguraDoChip = (texto: string, icone: string | undefined, corpo: number) => medir(texto, corpo, 650) + corpo * 1.16 + (icone && Object.hasOwn(ICONES, icone) ? corpo * 1.27 : 0);

/** O spinner: um arco que gira. */
export const Spinner: React.FC<{ tamanho: number; cor: string; t: number }> = ({ tamanho, cor, t }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" style={{ flex: "none", transform: `rotate(${(t * 400) % 360}deg)` }}>
    <circle cx={12} cy={12} r={9} fill="none" stroke={alpha(cor, 0.22)} strokeWidth={3} />
    <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke={cor} strokeWidth={3} strokeLinecap="round" />
  </svg>
);

/** O ícone do programa: um quadrado de canto redondo, com volume (luz em cima, sombra embaixo), e dentro o logo
    que veio do pedido; sem ele, o da conta; sem os dois, as iniciais do nome. `brilho`: o anel de luz em volta. */
export const IconeDoPrograma: React.FC<{ programa?: Programa; tamanho: number; brilho?: number; style?: React.CSSProperties }> = ({ programa, tamanho, brilho = 0, style }) => {
  const arquivo = useArquivo();
  const logo = programa?.logo ? arquivo(programa.logo) : null;
  const daConta = !logo ? logoDaMarca() : null;
  // com um logo de fora o ícone é branco (um logo colorido some num fundo da marca); sem logo, a cor da marca
  const fundo = hex(programa?.cor) ? programa.cor : logo || daConta ? "#ffffff" : c.accent;
  const claro = luminance(fundo) > 0.6;
  const s = tamanho;
  return (
    <div style={{ position: "relative", width: s, height: s, borderRadius: s * 0.24, background: `linear-gradient(160deg, ${mix(fundo, "#ffffff", claro ? 0 : 0.2)} 0%, ${fundo} 48%, ${mix(fundo, "#000000", claro ? 0.06 : 0.16)} 100%)`, boxShadow: `inset 0 ${s * 0.03}px 0 ${alpha("#ffffff", 0.35)}, inset 0 ${-s * 0.04}px ${s * 0.06}px ${alpha("#000000", 0.12)}, 0 ${s * 0.12}px ${s * 0.3}px ${alpha("#000000", 0.32)}, 0 0 ${s * 0.5 * brilho}px ${alpha(hex(programa?.cor) ? programa.cor : c.accent, 0.7 * brilho)}`, display: "grid", placeItems: "center", overflow: "hidden", flex: "none", ...style }}>
      {logo || daConta ? (
        <Img src={(logo ?? daConta)!} style={{ width: "64%", height: "64%", objectFit: "contain", display: "block" }} />
      ) : (
        <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: s * 0.36, color: claro ? "#17151b" : "#ffffff", lineHeight: 1 }}>{initials(programa?.nome || "Ok") || (programa?.nome ?? "").slice(0, 2)}</span>
      )}
    </div>
  );
};

/** O logo do programa SOLTO (o do alto de um chat): a imagem na altura pedida; sem ela, o ícone pequeno. */
export const LogoDoPrograma: React.FC<{ programa?: Programa; altura: number; style?: React.CSSProperties }> = ({ programa, altura, style }) => {
  const arquivo = useArquivo();
  const logo = programa?.logo ? arquivo(programa.logo) : null;
  if (logo) return <Img src={logo} style={{ height: altura, width: "auto", maxWidth: altura * 5, objectFit: "contain", display: "block", ...style }} />;
  return <IconeDoPrograma programa={programa} tamanho={altura} style={style} />;
};

/** As pilhas que `useLetrasProntas` já esperou: a página resolveu a letra delas (a do pedido, ou a de reserva que o
    navegador desenha mesmo), e o canvas mede a mesma que o texto desenha. */
const conferidas = new Set<string>();

/** (2026-12-08) A letra carregada antes de medir um texto palavra por palavra. Sem ela, `medir` usa a conta larga
    de reserva e o texto sai com buracos entre as palavras (visto nas provas da `chat`: uma prova sim, outra não).
    No render, segura o quadro (delayRender) até a página resolver a letra; devolve `true` quando ela chegou: quem
    mede põe o valor nas dependências e mede de novo. */
export const useLetrasProntas = (pilha: string = fonts.text, peso = 450) => {
  const [prontas, setProntas] = React.useState(() => letraNaPagina(pilha) || conferidas.has(pilha));
  const [espera] = React.useState(() => (prontas || getRemotionEnvironment().isPlayer ? null : delayRender(`as letras de ${pilha}`)));
  React.useEffect(() => {
    if (prontas) return;
    const fontes = typeof document === "undefined" ? undefined : document.fonts;
    let vivo = true;
    const chegou = () => {
      conferidas.add(pilha);
      if (vivo) setProntas(true);
    };
    if (!fontes) chegou();
    else void fontes.load(`${peso} 32px ${pilha}`).catch(() => undefined).then(() => fontes.ready).catch(() => undefined).then(chegou);
    return () => {
      vivo = false;
    };
  }, [prontas, pilha, peso]);
  // o quadro segue depois de o texto medido com a letra certa estar na página; e nunca fica preso se a tela sair
  const soltou = React.useRef(false);
  const solta = React.useCallback(() => {
    if (espera === null || soltou.current) return;
    soltou.current = true;
    continueRender(espera);
  }, [espera]);
  React.useEffect(() => {
    if (prontas) solta();
  }, [prontas, solta]);
  React.useEffect(() => solta, [solta]);
  return prontas;
};

let pena: CanvasRenderingContext2D | null | undefined;
/** A largura de um texto (px) na letra de texto das telas, no peso pedido. Com a letra ainda não carregada (o
    primeiro quadro do player), a conta larga de 0,56 por letra. */
export const medir = (texto: string, corpo: number, peso = 500, pilha: string = fonts.text) => {
  pena ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (pena && (letraNaPagina(pilha) || conferidas.has(pilha))) {
    pena.font = `${peso} ${corpo}px ${pilha}`;
    return pena.measureText(texto).width;
  }
  return texto.length * corpo * 0.56;
};

/** De 0 a 1 numa curva medida (pontos [p, v] em ordem): o andar de uma barra lido quadro a quadro. */
export const curvaMedida = (pontos: readonly (readonly [number, number])[], p: number) => {
  const q = clamp01(p);
  for (let i = 1; i < pontos.length; i++) {
    const [p0, v0] = pontos[i - 1]!;
    const [p1, v1] = pontos[i]!;
    if (q <= p1) return v0 + (v1 - v0) * ((q - p0) / Math.max(1e-6, p1 - p0));
  }
  return pontos[pontos.length - 1]![1];
};

/** Um ponto num arco de `a` até `b` (a altura do arco em px, para cima). */
export const noArco = (a: { x: number; y: number }, b: { x: number; y: number }, p: number, altura: number) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - Math.sin(Math.PI * clamp01(p)) * altura });

/** A saída de quem sai devagar: 1 − (1 − p)³. */
export const saida3 = (p: number) => 1 - (1 - clamp01(p)) ** 3;
