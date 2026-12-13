import { Img, useCurrentFrame } from "remotion";
import { useArquivo } from "../../peca/contexto";
import { bump, clamp01, F, fadeIn, lerp, spr, SPRINGS } from "../../take";
import { c, fonts } from "../../theme";
import { fonteDaMarca } from "../../fonts";
import { Pedaco, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";
import { Coluna, useFolha } from "../numero/folha";
import { CheckAMao, QUADROS_DO_CHECK, semente, sorteio } from "../mao";

/* (2026-12-07, dynamic edit F24) A nota de papel: uma folha arrancada de um bloco (a borda de cima rasgada), presa por um
   clipe no canto, levemente torta. Um título, um subtítulo, e os itens um embaixo do outro, separados por linhas
   tracejadas: cada um (a miniatura redonda, se houver, o texto em letra de máquina de escrever e uma caixinha)
   entra na palavra dele, subindo um pouco. Depois a caneta marca as caixinhas uma a uma (o ✓ à mão), e o
   carimbo bate no canto de baixo. O texto, as imagens e a palavra do carimbo são do pedido. */

const CORES = { vermelho: "#e5484d", verde: "#2fae66", cinza: "#6b6878" } as const;
/** O papel: um branco quente, de bloco. */
const PAPEL = "#fbf8f0";
/** A tinta da caneta que marca as caixinhas. */
const CANETA = "#23305a";
/** Quadros entre uma caixinha marcada e a seguinte (o medido: ~0,2 s). */
const ENTRE_CHECKS = 6;
/** Sem o segundo dito, um item a cada 0,5 s depois de o papel entrar (o medido). */
const ENTRE_ITENS = 0.5;

export type ItemDaNota = { texto: string; em?: number; midia?: string };

export type NotaProps = TelaBase & {
  /** o título da nota ("Checklist da gravação") */
  titulo: string;
  /** uma linha pequena embaixo do título (opcional) */
  subtitulo?: string;
  /** os itens, na ordem da fala: o texto curto, quando é dito e, opcional, uma imagem do projeto que vira a miniatura redonda */
  itens: ItemDaNota[];
  /** quando a caneta começa a marcar as caixinhas (uma a cada 0,2 s) (opcional: sem ele, nenhuma é marcada) */
  checkEm?: number;
  /** a palavra do carimbo, curta ("PRONTO") (opcional) */
  carimbo?: string;
  /** quando o carimbo bate (opcional: sem ele, 0,5 s depois do último ✓, ou do último item) */
  carimboEm?: number;
  /** a cor do carimbo: "marca" (padrão), "vermelho", "verde" ou "cinza" */
  cor?: "marca" | "vermelho" | "verde" | "cinza";
};

/** O clipe de metal, desenhado: duas voltas de arame. */
const Clipe: React.FC<{ altura: number }> = ({ altura: h }) => {
  const w = h * 0.34;
  const k = w / 32;
  const d = `M${10 * k} ${70 * k} L${10 * k} ${18 * k} A${8 * k} ${8 * k} 0 0 1 ${26 * k} ${18 * k} L${26 * k} ${82 * k} A${12 * k} ${12 * k} 0 0 1 ${2 * k} ${82 * k} L${2 * k} ${12 * k} A${14 * k} ${14 * k} 0 0 1 ${30 * k} ${12 * k} L${30 * k} ${62 * k}`;
  return (
    <svg width={w} height={h} viewBox={`${-2 * k} ${-2 * k} ${w + 4 * k} ${h + 4 * k}`} style={{ overflow: "visible", display: "block" }}>
      <path d={d} fill="none" stroke="rgba(0,0,0,.28)" strokeWidth={4.2 * k} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${1.2 * k} ${1.8 * k})`} />
      <path d={d} fill="none" stroke="#a3a9b2" strokeWidth={3.4 * k} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#e9edf2" strokeWidth={1.1 * k} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${-0.6 * k} ${-0.6 * k})`} />
    </svg>
  );
};

/** A borda de cima rasgada: um polígono de dentes miúdos e irregulares, o resto do papel reto. */
const rasgado = (largura: number, dente: number, s: number) => {
  const n = Math.max(12, Math.round(largura / dente));
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * largura;
    const y = (i % 2 ? 0.15 : 0.85) * dente * 0.55 + sorteio(s, i) * dente * 0.35;
    pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
  }
  return `polygon(${pts.join(", ")}, 100% 100%, 0% 100%)`;
};

/** A distância do carimbo ao pé da folha. */
const BAIXO_DO_CARIMBO = 22;

/** Uma nota de papel rasgado com clipe: título, itens em letra de máquina que entram na palavra, os ✓ à mão e o carimbo. */
export const Nota: React.FC<NotaProps> = ({ em, ate, lado, titulo, subtitulo, itens, checkEm, carimbo, carimboEm, cor = "marca" }) => {
  const frame = useCurrentFrame();
  const { p, u } = useFolha();
  const ficha = useIdentidade();
  const arquivo = useArquivo();
  const lista = (Array.isArray(itens) ? itens : []).filter(it => it && typeof it.texto === "string").slice(0, 7);
  const s = semente(`${titulo}|${lista.map(i => i.texto).join("|")}`);
  // cada item entra no segundo dito, nunca antes do papel; sem ele, um a cada 0,5 s
  const entradas = lista.map((it, i) => Math.max(F(em) + 4, typeof it.em === "number" && Number.isFinite(it.em) ? F(it.em) : F(em + 0.4 + i * ENTRE_ITENS)));
  const ultimaEntrada = entradas.length ? Math.max(...entradas) : F(em);
  const checks = checkEm !== undefined ? lista.map((_, i) => F(checkEm) + i * ENTRE_CHECKS) : [];
  const ultimoCheck = checks.length ? checks[checks.length - 1]! + QUADROS_DO_CHECK : null;
  const bate = carimbo ? (carimboEm !== undefined ? F(carimboEm) : (ultimoCheck ?? ultimaEntrada + 8) + 15) : null;
  const cai = bate === null ? 0 : spr(frame, bate, SPRINGS.snap);
  const visto = bate === null ? 0 : clamp01((frame - bate + 1) / 3);
  const treme = bate === null ? 0 : bump(frame, bate + 1, 8);
  // o papel respira um pouco o tempo todo (nunca congela): ±0,35° e 2 px
  const t = frame - F(em);
  const balanco = -1.6 + 0.35 * Math.sin(t / 23 + s * 6);
  const flutua = Math.sin(t / 31 + s * 3) * p(3);
  const tinta = cor === "marca" ? c.accent : CORES[cor] ?? c.accent;
  const largura = 820;
  const W = Math.round(largura * u);
  const maquina = `${fonteDaMarca("Space Mono") ?? "monospace"}, monospace`;
  const caixa = p(40);
  const mini = p(68);
  const letraDoCarimbo = carimbo ? Math.min(66, Math.floor(760 / Math.max(4, carimbo.length))) : 0;
  // o pé da folha guarda o lugar do carimbo (girado 10°: a altura dele mais o que a largura sobe), para ele bater
  // embaixo dos itens e nunca em cima do último ✓
  const altoDoCarimbo = letraDoCarimbo * 1.05 + 28;
  const largoDoCarimbo = carimbo ? letraDoCarimbo * 0.77 * carimbo.length + 60 : 0;
  const pe = carimbo ? Math.round(BAIXO_DO_CARIMBO + altoDoCarimbo / 2 + (altoDoCarimbo * 0.985 + largoDoCarimbo * 0.174) / 2 + 14) : 48;
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={largura}>
      <div style={{ position: "relative", transform: `translateY(${(flutua + p(6) * treme).toFixed(2)}px) rotate(${balanco.toFixed(3)}deg) scale(${(1 - 0.01 * treme).toFixed(4)})`, transformOrigin: "50% 0%" }}>
        <div style={{ filter: "drop-shadow(0 22px 40px rgba(0,0,0,.38)) drop-shadow(0 4px 10px rgba(0,0,0,.22))" }}>
          <div style={{ background: PAPEL, clipPath: rasgado(W, p(16), s), padding: `${p(58)}px ${p(54)}px ${p(pe)}px`, color: "#1b1b20", fontFamily: fonts.text }}>
            <Pedaco id="titulo">
              <div style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(46), lineHeight: 1.12 }}>{titulo}</div>
            </Pedaco>
            {subtitulo && (
              <Pedaco id="subtitulo">
                <div style={{ marginTop: p(8), fontSize: p(26), fontWeight: 500, lineHeight: 1.3, color: "#6d6a63" }}>{subtitulo}</div>
              </Pedaco>
            )}
            <div style={{ marginTop: p(26) }}>
              {lista.map((it, i) => {
                const entra = entradas[i]!;
                const m = spr(frame, entra, SPRINGS.soft);
                const src = typeof it.midia === "string" && it.midia ? arquivo(it.midia) : null;
                return (
                  <div key={i} style={{ borderTop: `${Math.max(1, p(2))}px dashed rgba(27,27,32,.2)`, padding: `${p(18)}px 0`, display: "flex", alignItems: "center", gap: p(22), opacity: frame < entra ? 0 : fadeIn(m), transform: `translateY(${((1 - Math.min(1, m)) * p(22)).toFixed(2)}px)` }}>
                    {src && <Img src={src} style={{ width: mini, height: mini, flex: "none", borderRadius: 999, objectFit: "cover", boxShadow: `0 0 0 ${p(3)}px #ffffff, 0 ${p(4)}px ${p(10)}px rgba(0,0,0,.2)` }} />}
                    <Pedaco id={`itens.${i}`} em={it.em} style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: maquina, fontSize: p(29), lineHeight: 1.3, letterSpacing: 0 }}>{it.texto}</div>
                    </Pedaco>
                    <div style={{ position: "relative", width: caixa, height: caixa, flex: "none", border: `${p(3)}px solid rgba(27,27,32,.7)`, borderRadius: p(6), boxSizing: "border-box" }}>
                      {checks[i] !== undefined && (
                        <div style={{ position: "absolute", left: -p(3), top: -p(3) }}>
                          <CheckAMao tamanho={caixa} at={checks[i]!} tinta={CANETA} espessura={p(6)} s={sorteio(s, 40 + i)} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div style={{ position: "absolute", left: p(46), top: -p(46), transform: "rotate(-14deg)" }}>
          <Clipe altura={p(118)} />
        </div>
        {carimbo && bate !== null && (
          <div style={{ position: "absolute", right: p(30), bottom: p(BAIXO_DO_CARIMBO) }}>
            <Pedaco id="carimbo">
              <div
                style={{
                  opacity: visto * 0.92,
                  transform: `rotate(-10deg) scale(${lerp(2.1, 1, cai).toFixed(4)})`,
                  // o anel na cor da letra (`currentColor`): a cor que a pessoa dá ao carimbo pinta o carimbo inteiro
                  border: `${p(6)}px solid currentColor`,
                  boxShadow: `inset 0 0 0 ${p(3)}px ${PAPEL}, inset 0 0 0 ${p(6)}px currentColor`,
                  borderRadius: p(14),
                  padding: `${p(8)}px ${p(24)}px`,
                  color: tinta,
                  fontFamily: fonts.display,
                  fontWeight: 900,
                  fontSize: p(letraDoCarimbo),
                  lineHeight: 1.05,
                  letterSpacing: ".05em",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {carimbo}
              </div>
            </Pedaco>
          </div>
        )}
      </div>
    </Coluna>
  );
};
