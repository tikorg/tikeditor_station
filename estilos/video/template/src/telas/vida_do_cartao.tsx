import { Img, staticFile, useCurrentFrame } from "remotion";
import { ease, F, ramp, spr, SPRINGS } from "../take";
import { LetterDropWords } from "../take/Motion";
import { alpha, c, fonts, mix } from "../theme";
import { medidas } from "./conversa/celular";
import { useIdentidade } from "./identidade";
import { tomDoChaoDaFicha } from "./peso_da_ficha";

export { Celular } from "./conversa/celular";

/* As peças de vida dos cartões da marca (2026-12-06), tiradas do anúncio feito à mão ("Vou analisar e te
   aviso"), que os cartões da marca não alcançavam. O dono: "entrada letra por letra disponível pra uso",
   "grade e papel de parede são bons, temos que subir isso pra estação", "a cópia do WhatsApp … subir pra quando
   for necessário usar", "isso da conversa rolar é essencial. deixa o vídeo dinâmico".

   Tudo no tempo do vídeo em SEGUNDOS, como os campos de um cartão (`em`, `ate`); nada aqui conhece uma conta,
   uma cor da marca ou um texto. Quem usa (um cartão da marca, pelo kit) diz o tamanho e a cor. */

/**
 * O texto que entra LETRA POR LETRA a partir do segundo `em`: cada letra cai no lugar dela numa mola, uma
 * depois da outra; a palavra guarda a largura final desde o começo (nada em volta pula) e a linha só quebra
 * entre palavras. `passo`: quadros entre uma letra e a próxima (1,1: "Agenda" inteira em ~7 quadros);
 * `queda`: de quantos px cada letra cai (negativo = de cima); `giro`: em quantos graus ela começa torta.
 */
export const LetraPorLetra: React.FC<{
  texto: string;
  em: number;
  passo?: number;
  queda?: number;
  giro?: number;
  style?: React.CSSProperties;
}> = ({ texto, em, passo = 1.1, queda = -70, giro = -8, style }) => {
  const frame = useCurrentFrame();
  return <LetterDropWords text={texto} frame={frame} at={F(em)} stagger={passo} from={queda} tilt={giro} style={style} />;
};

/** Em quantos segundos a última letra de `texto` começa a cair, com o `passo` de {@link LetraPorLetra}. */
export const segundosDasLetras = (texto: string, passo = 1.1) => (Math.max(0, Array.from(texto).length - 1) * passo) / 30;

/**
 * O chão de GRADE: pontos miúdos em grade sobre o `fundo`, andando devagar na diagonal (`deriva` px por
 * segundo), e, com `luzes`, três manchas de luz nessa cor que respiram. O chão vazio nunca fica parado.
 * `passo`: a distância entre os pontos (px); `ponto`: o raio de cada um.
 */
export const ChaoDeGrade: React.FC<{
  fundo?: string;
  cor?: string;
  luzes?: string;
  passo?: number;
  ponto?: number;
  deriva?: number;
}> = ({ fundo, cor = "rgba(23,19,31,.07)", luzes, passo = 54, ponto = 2, deriva = 8 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const manchas = [
    { x: 24, y: 18, r: 640, v: 0.08 },
    { x: 78, y: 58, r: 560, v: -0.05 },
    { x: 46, y: 88, r: 480, v: 0.06 },
  ];
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: fundo }}>
      {luzes &&
        manchas.map((m, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${m.x}%`,
              top: `${m.y}%`,
              width: m.r,
              height: m.r,
              borderRadius: 999,
              background: `radial-gradient(circle, ${luzes} 0%, transparent 70%)`,
              filter: "blur(50px)",
              transform: `translate(-50%, -50%) translate(${Math.sin(frame * m.v * 0.02) * 40}px, ${Math.cos(frame * m.v * 0.025) * 30}px) scale(${1 + 0.1 * Math.sin(frame * 0.008 + i)})`,
            }}
          />
        ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `radial-gradient(circle at ${ponto}px ${ponto}px, ${cor} ${ponto}px, transparent 0)`,
          backgroundSize: `${passo}px ${passo}px`,
          backgroundPosition: `${-t * deriva}px ${-t * deriva * 0.6}px`,
        }}
      />
    </div>
  );
};

/**
 * (2026-12-06, CONTRATO_PEDIDOS 145) A grade da FICHA da conta: a {@link ChaoDeGrade} por cima do chão que já está
 * pintado, só quando a ficha diz `chao.desenho: "grade"` (sem isso, nada: uma conta sem ela não muda um pixel).
 * Os pontos na tinta do cartão da ficha sobre um chão `claro`, em branco sobre um `escuro` (sem dizer: o tom
 * do chão da ficha); `luzes`: as manchas de
 * luz na cor da marca (só num cartão sozinho: o borrão delas custa a cada quadro). `forcar`: desenha (true) ou
 * tira (false) por cima do que a ficha diz.
 */
export const GradeDaFicha: React.FC<{ tom?: "claro" | "escuro"; luzes?: boolean; forcar?: boolean }> = ({ tom: dito, luzes, forcar }) => {
  const ficha = useIdentidade();
  if (!(forcar ?? ficha?.chao?.desenho === "grade")) return null;
  // (sem tom dito: o do chão da ficha, claro numa conta sem ele)
  const tom = dito ?? tomDoChaoDaFicha(ficha) ?? "claro";
  const tinta = ficha?.cartao?.texto ?? c.ink;
  return <ChaoDeGrade cor={tom === "escuro" ? "rgba(255,255,255,.08)" : alpha(tinta, 0.075)} luzes={luzes ? alpha(c.accent, tom === "escuro" ? 0.18 : 0.12) : undefined} />;
};

/** Se a ficha da conta pede a grade no chão (`chao.desenho`). */
export const useGradeDaFicha = () => useIdentidade()?.chao?.desenho === "grade";

/**
 * O chão da FICHA da conta enchendo a caixa onde está: o degradê dela (ou a cor), e a {@link GradeDaFicha} por
 * cima quando ela pede. `padrao`: o chão de uma conta sem ficha (um CSS de fundo). `grade`: como em `forcar`.
 */
export const ChaoDaFicha: React.FC<{ padrao?: string; grade?: boolean; luzes?: boolean }> = ({ padrao = "#fbfbfd", grade, luzes = true }) => {
  const ficha = useIdentidade();
  const chao = ficha?.chao?.degrade ?? ficha?.chao?.cor ?? padrao;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: chao }}>
      <GradeDaFicha luzes={luzes} forcar={grade} />
    </div>
  );
};

/** O papel de parede do WhatsApp (o claro, o do próprio app), cobrindo a caixa onde está. */
export const PapelDeParede: React.FC<{ opacidade?: number; style?: React.CSSProperties }> = ({ opacidade = 0.9, style }) => (
  <Img src={staticFile("telas/conversa/wallpaper-light.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: opacidade, ...style }} />
);

/** A cor de baixo do papel de parede claro do WhatsApp. */
export const PAPEL_DO_WHATSAPP = "#efeae2";

/**
 * O fio da conversa como no app: as mensagens se empilham de baixo para cima e, quando passam da altura da
 * caixa, as velhas saem por cima. O fio ROLA sozinho a cada mensagem que entra. `style`: a caixa (a altura dela
 * é a do fio); `dentro`: o recheio (padding, o espaço do campo de escrever embaixo).
 */
export const FioDaConversa: React.FC<{ style?: React.CSSProperties; dentro?: React.CSSProperties; children: React.ReactNode }> = ({ style, dentro, children }) => (
  <div style={{ position: "relative", overflow: "hidden", display: "flex", flexDirection: "column-reverse", ...style }}>
    <div style={{ flex: "none", marginBottom: "auto", display: "flex", flexDirection: "column", ...dentro }}>{children}</div>
  </div>
);

/**
 * Uma linha do {@link FioDaConversa}: no segundo `em` ela abre até a altura dela em 6 quadros, e as linhas em
 * volta DESLIZAM em vez de pular; no `ate` (se tiver) ela fecha de novo. `lado`: de quem é (a do paciente à
 * esquerda, a da clínica à direita, um aviso no centro); `espaco`: px acima dela.
 */
export const LinhaDoFio: React.FC<{
  em: number;
  ate?: number;
  lado?: "esquerda" | "direita" | "centro";
  espaco?: number;
  children: React.ReactNode;
}> = ({ em, ate, lado = "esquerda", espaco = 14, children }) => {
  const f = useCurrentFrame();
  const at = F(em);
  const out = ate === undefined ? undefined : F(ate);
  if (f < at || (out !== undefined && f >= out + 6)) return null;
  const q = ramp(f, at, at + 6, ease.out) * (out === undefined ? 1 : 1 - ramp(f, out, out + 6, ease.out));
  return (
    <div style={{ display: "grid", gridTemplateRows: `${q}fr`, marginTop: espaco * q, flex: "none" }}>
      <div style={{ minHeight: 0, overflow: q < 1 ? "hidden" : "visible", display: "flex", justifyContent: lado === "centro" ? "center" : lado === "direita" ? "flex-end" : "flex-start" }}>{children}</div>
    </div>
  );
};

/** Quanto uma bolha que entra no segundo `em` já cresceu (0 a 1, numa mola curta): a escala e a opacidade dela. */
export const useBolha = (em: number) => {
  const f = useCurrentFrame();
  const e = spr(f, F(em), SPRINGS.snap);
  return { e, style: { transform: `scale(${0.5 + 0.5 * e})`, opacity: Math.min(1, e * 2.5) } as React.CSSProperties };
};

/**
 * Alguém DIGITANDO: os três pontos pulando numa bolha, de `em` até `ate` (segundos), numa linha do fio que abre
 * e fecha sozinha. `bolha`: o estilo da bolha (a cor, o canto, a sombra); `ponto`: o tamanho de cada ponto.
 */
export const Digitando: React.FC<{
  em: number;
  ate: number;
  lado?: "esquerda" | "direita";
  ponto?: number;
  cor?: string;
  bolha?: React.CSSProperties;
  espaco?: number;
}> = ({ em, ate, lado = "esquerda", ponto = 16, cor = "#8696a0", bolha, espaco }) => {
  const f = useCurrentFrame();
  const at = F(em);
  const { style } = useBolha(em);
  return (
    <LinhaDoFio em={em} ate={ate} lado={lado} espaco={espaco}>
      <div style={{ display: "flex", gap: ponto * 0.62, padding: `${ponto * 1.6}px ${ponto * 1.75}px`, borderRadius: ponto * 1.6, background: "#ffffff", ...bolha, ...style, transformOrigin: lado === "direita" ? "bottom right" : "bottom left" }}>
        {[0, 1, 2].map(n => (
          <i key={n} style={{ width: ponto, height: ponto, borderRadius: 99, background: cor, transform: `translateY(${Math.sin((f - at) * 0.7 - n * 0.9) * ponto * 0.38}px)` }} />
        ))}
      </div>
    </LinhaDoFio>
  );
};

/** As medidas do {@link Celular} de `w` px de largura: `screenW`, `h` (o aparelho inteiro), `bezel`,
    `status` (a barra de cima: o conteúdo da tela começa embaixo dela). */
export const medidasDoCelular = (w: number) => medidas(w);

const Traco: React.FC<{ size: number; color?: string; children: React.ReactNode }> = ({ size, color = "#000", children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
    {children}
  </svg>
);

/**
 * A cópia do WhatsApp (modo claro, como no iPhone) enchendo a tela de um {@link Celular} de `w` px: o
 * cabeçalho com a volta, a bolinha das iniciais, o nome e a linha de baixo (`status`), o papel de parede do
 * app e o campo de mensagem embaixo. `nome` é o que o cartão desenha ali (o texto do campo dele, dentro do
 * `Pedaco` dele); `campo`: o que está escrito no campo de mensagem (o texto sendo digitado; vazio = o campo
 * vazio); `vazio`: o texto apagado do campo quando não há nada escrito ("Mensagem"); `chamadas`: os ícones de
 * vídeo e de ligação. Os filhos vão sobre o papel de parede, em px da
 * tela: o {@link FioDaConversa} começa em `topoDoFio(w, head)`.
 */
export const TelaDoWhatsApp: React.FC<{
  w: number;
  head?: number;
  nome: React.ReactNode;
  iniciais: string;
  status?: string;
  campo?: string;
  vazio?: string;
  chamadas?: boolean;
  children: React.ReactNode;
}> = ({ w, head = 120, nome, iniciais, status, campo, vazio, chamadas = true, children }) => {
  const m = medidas(w);
  const top = m.status + head;
  const pe = m.screenW * 0.2;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top, bottom: 0, background: PAPEL_DO_WHATSAPP }}>
        <PapelDeParede />
      </div>
      {children}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: top, background: "#f6f6f6", borderBottom: "2px solid #dedee2" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: m.status, height: head, display: "flex", alignItems: "center", gap: head * 0.14, padding: `0 ${head * 0.22}px 0 ${head * 0.12}px` }}>
          <Traco size={head * 0.42} color="#007aff">
            <path d="m15 18-6-6 6-6" />
          </Traco>
          <span style={{ width: head * 0.66, height: head * 0.66, borderRadius: 999, background: mix(c.second, "#ffffff", 0.86), color: c.second, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: head * 0.25, flex: "none" }}>{iniciais}</span>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15, whiteSpace: "nowrap", minWidth: 0, flex: 1, overflow: "hidden", fontWeight: 600, fontSize: head * 0.31 }}>
            {nome}
            {status && <span style={{ fontWeight: 400, fontSize: head * 0.22, color: "#8e8e93" }}>{status}</span>}
          </div>
          {chamadas && (
            <span style={{ display: "flex", alignItems: "center", gap: head * 0.26, flex: "none" }}>
              <Traco size={head * 0.38}>
                <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
                <rect x="2" y="6" width="14" height="12" rx="2" />
              </Traco>
              <Traco size={head * 0.34}>
                <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
              </Traco>
            </span>
          )}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: pe, background: "#f6f6f6", borderTop: "2px solid #dedee2", display: "flex", alignItems: "flex-start", gap: m.screenW * 0.03, padding: `${m.screenW * 0.025}px ${m.screenW * 0.04}px` }}>
        <Traco size={m.screenW * 0.075}>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </Traco>
        <span style={{ flex: 1, minHeight: m.screenW * 0.085, borderRadius: m.screenW * 0.0425, background: "#fff", boxShadow: "inset 0 0 0 2px #d8d8dc", padding: `${m.screenW * 0.014}px ${m.screenW * 0.03}px`, fontSize: m.screenW * 0.04, lineHeight: 1.3, color: campo ? "#111b21" : "#8e8e93", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{campo || vazio}</span>
        <span style={{ width: m.screenW * 0.085, height: m.screenW * 0.085, borderRadius: 999, background: "#20c25d", flex: "none" }} />
      </div>
    </>
  );
};

/** Onde o fio da conversa começa dentro da {@link TelaDoWhatsApp} (px da tela), e onde o campo de baixo começa. */
export const topoDoFio = (w: number, head = 120) => medidas(w).status + head;
export const peDoWhatsApp = (w: number) => medidas(w).screenW * 0.2;
