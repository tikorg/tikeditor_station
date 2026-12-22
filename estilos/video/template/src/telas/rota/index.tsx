import type { TelaBase } from "../base";
import { Pedaco } from "../base";
import { alpha, c, fonts, mix } from "../../theme";
import { meio } from "../escuro";
import { assenta, chega, Etiqueta, letraDaMesa, PalcoClaro, quando, SOMBRA_DO_CARTAO } from "../claro";

/* ROTA (2026-12-22): o GPS. Um mapa de ruas (de lugar nenhum, só o desenho) com o caminho se traçando até o destino e o
   ponto que anda nele; o desvio errado em pontilhado vermelho; e o celular de quem acompanha, que sobe com a localização
   ao vivo. Diferente da `mapa` (um lugar e o tempo até ele): aqui a cena é a pessoa sendo guiada ou seguida. */

const ERRO = "#ef3d3d";

export type RotaProps = TelaBase & {
  /** a etiqueta do ponto que anda ("GPS") */
  rotulo?: string;
  /** o nome do destino */
  destino?: string;
  /** o segundo em que o caminho se traça */
  rotaEm?: number;
  /** o segundo em que o desvio vermelho aparece (fala:"se perder") */
  desvioEm?: number;
  /** o segundo em que o celular sobe (sem ele, não há celular) */
  celularEm?: number;
  /** o título na tela do celular (padrão "Localização ao vivo") */
  titulo?: string;
  /** quem recebe ("cuidador") */
  contato?: string;
  /** o segundo em que o nome de quem recebe aparece */
  contatoEm?: number;
};

type P = [number, number];
const CAMINHO: P[] = [[150, 900], [150, 690], [430, 690], [430, 420], [720, 420], [720, 170]];
const DESVIO: P[] = [[430, 690], [650, 690], [650, 840], [860, 840]];
const RUAS_X = [150, 430, 720, 930];
const RUAS_Y = [170, 420, 690, 900];
const medidas = (pts: P[]) => pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]));
const TOTAL = medidas(CAMINHO).reduce((a, b) => a + b, 0);
const naRota = (f: number): P => {
  let falta = Math.max(0, Math.min(1, f)) * TOTAL;
  const m = medidas(CAMINHO);
  for (let i = 0; i < m.length; i++) {
    if (falta <= m[i]! || i === m.length - 1) {
      const k = Math.min(1, falta / m[i]!);
      return [CAMINHO[i]![0] + (CAMINHO[i + 1]![0] - CAMINHO[i]![0]) * k, CAMINHO[i]![1] + (CAMINHO[i + 1]![1] - CAMINHO[i]![1]) * k];
    }
    falta -= m[i]!;
  }
  return CAMINHO.at(-1)!;
};
const linha = (pts: P[]) => pts.map(p => p.join(",")).join(" ");

/** O mapa de ruas, 1000 × 1000, que passa das bordas; o mesmo no quadro e dentro do celular. */
const Ruas: React.FC<{ rota: number; desvio: number; ponto: P }> = ({ rota, desvio, ponto }) => {
  const quadra = mix(c.accent, "#eef1f6", 0.93);
  return (
    <>
      <rect x={-1500} y={-1500} width={4000} height={4000} fill={quadra} />
      <path d="M-1500 1250 C-300 1060 300 1160 980 1090 S1900 900 2500 960 L2500 1130 C1900 1080 1400 1230 980 1260 S-300 1240 -1500 1430Z" fill={mix(c.accent, "#d9e8fb", 0.85)} />
      {[[185, 205, 210, 180], [755, 455, 140, 200], [-190, 455, 305, 200], [965, -60, 300, 195]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={16} fill="#d5ecd5" />)}
      {[-420, -130, ...RUAS_X, 1210, 1500].map(x => <line key={`x${x}`} x1={x} x2={x} y1={-1500} y2={2500} stroke="#ffffff" strokeWidth={x === 430 ? 62 : 44} />)}
      {[-380, -90, ...RUAS_Y, 1370].map(y => <line key={`y${y}`} y1={y} y2={y} x1={-1500} x2={2500} stroke="#ffffff" strokeWidth={y === 690 ? 62 : 44} />)}
      {[[210, 470, 90, 60], [320, 560, 70, 80], [490, 220, 170, 70], [500, 480, 80, 120], [600, 540, 80, 90], [210, 750, 160, 90], [500, 750, 90, 60], [760, 230, 110, 110], [790, 740, 90, 60], [-60, 200, 130, 130], [-70, 740, 140, 80], [980, 480, 140, 110]].map(([x, y, w, h], i) => (
        <rect key={`p${i}`} x={x} y={y} width={w} height={h} rx={10} fill={mix(c.accent, "#dfe4ee", 0.92)} />
      ))}
      {desvio > 0 && (
        <g opacity={Math.min(1, desvio * 3)}>
          <polyline points={linha(DESVIO)} pathLength={1} fill="none" stroke={ERRO} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0 .046" style={{ clipPath: `inset(-40px ${((1 - desvio) * 100).toFixed(1)}% -40px -40px)` }} />
        </g>
      )}
      <polyline points={linha(CAMINHO)} fill="none" stroke={alpha(c.accent, 0.22)} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={linha(CAMINHO)} pathLength={1} fill="none" stroke={c.accent} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${rota.toFixed(4)} 2`} />
      <circle cx={ponto[0]} cy={ponto[1]} r={46} fill={alpha(c.accent, 0.2)} />
      <circle cx={ponto[0]} cy={ponto[1]} r={26} fill="#ffffff" />
      <circle cx={ponto[0]} cy={ponto[1]} r={17} fill={c.accent} />
    </>
  );
};

export const Rota: React.FC<RotaProps> = ({ em, ate, rotulo, destino, rotaEm, desvioEm, celularEm, titulo = "Localização ao vivo", contato, contatoEm }) => (
  <PalcoClaro em={em} ate={ate} semGrade>
    {({ t, u, w, h, area, deitado }) => {
      const parte = quando(rotaEm, em, 0.3);
      const erra = quando(desvioEm, em);
      const sobe = quando(celularEm, em);
      // o ponto anda até o fim da tela, e para um pouco antes do destino quando se perde
      const fim = Number.isFinite(erra) ? 0.62 : 1;
      const rota = 0.03 + 0.97 * meio(t, parte, 0.9);
      const anda = fim * meio(t, parte + 0.35, Math.max(1.2, (Number.isFinite(sobe) ? sobe : ate - em) - parte - 0.4));
      const ponto = naRota(anda);
      const desvio = chega(t, erra, 0.5);
      const cel = assenta(t, sobe, 0.55);
      const k = (deitado ? h * 0.76 : w * 1.08) / 1000;
      const ox = deitado ? w * 0.34 - 500 * k : (w - 1000 * k) / 2;
      const oy = area.y + area.h / 2 - (deitado ? 480 : 545) * k;
      const na = (p: P): P => [ox + p[0] * k, oy + p[1] * k];
      const [gx, gy] = na(ponto);
      const [dx, dy] = na(CAMINHO.at(-1)!);
      const ch = Math.min(area.h * 0.98, 1130 * u);
      const cw = ch * 0.52;
      const cx = deitado ? w * 0.74 : w / 2;
      const quem = assenta(t, quando(contatoEm, em, sobe + 0.5), 0.4);
      return (
        <>
          <svg width={w} height={h} style={{ position: "absolute", inset: 0, filter: cel > 0.02 ? `brightness(${(1 - 0.16 * Math.min(1, cel)).toFixed(3)}) blur(${(3 * Math.min(1, cel) * u).toFixed(2)}px)` : undefined }}>
            <g transform={`translate(${ox} ${oy}) scale(${k})`}>
              <Ruas rota={rota} desvio={desvio} ponto={ponto} />
              <g transform={`translate(${CAMINHO.at(-1)!.join(" ")}) scale(${assenta(t, parte + 0.75, 0.4)})`}>
                <path d="M0 0 C-9 -26 -40 -44 -40 -76 A40 40 0 0 1 40 -76 C40 -44 9 -26 0 0Z" fill="#ffc629" />
                <circle cy={-76} r={15} fill="#ffffff" />
              </g>
            </g>
          </svg>
          {rotulo && cel < 0.3 && <Etiqueta id="rotulo" texto={rotulo} u={u} p={assenta(t, parte, 0.35)} tamanho={44} style={{ position: "absolute", left: gx + 52 * u, top: gy - 44 * u }} />}
          {destino && cel < 0.3 && <Etiqueta id="destino" texto={destino} u={u} p={assenta(t, parte + 0.9, 0.35)} tamanho={40} branca style={{ position: "absolute", right: w - dx + 58 * u, top: dy - 110 * u }} />}
          {cel > 0 && (
            <div style={{ position: "absolute", left: cx - cw / 2, top: area.y + (area.h - ch) / 2 + (1 - cel) * h * 0.8, width: cw, height: ch, borderRadius: cw * 0.13, background: "#15161c", padding: cw * 0.028, boxShadow: SOMBRA_DO_CARTAO(u * 1.6) }}>
              <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: cw * 0.105, overflow: "hidden", background: "#ffffff" }}>
                <svg width="100%" height="100%" viewBox={`${ponto[0] - 260} ${ponto[1] - 420} 520 1000`} preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0 }}>
                  <Ruas rota={1} desvio={desvio} ponto={ponto} />
                </svg>
                <div style={{ position: "absolute", left: "50%", top: cw * 0.035, width: cw * 0.28, height: cw * 0.075, marginLeft: -cw * 0.14, borderRadius: 99, background: "#15161c" }} />
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: `${cw * 0.07}px ${cw * 0.07}px ${cw * 0.09}px`, borderRadius: `${cw * 0.08}px ${cw * 0.08}px 0 0`, background: "#ffffff", boxShadow: "0 -10px 30px rgba(20,28,64,.14)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: cw * 0.035 }}>
                    <span style={{ width: cw * 0.045, height: cw * 0.045, borderRadius: 99, background: "#22c55e", flex: "none", boxShadow: `0 0 0 ${(cw * 0.022 * (0.5 + 0.5 * Math.sin(t * 6))).toFixed(1)}px rgba(34,197,94,.25)` }} />
                    <Pedaco id="titulo">
                      <div style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: Math.min(cw * 0.075, (cw * 0.74) / (0.54 * Math.max(6, titulo.length))), color: "#15131d", whiteSpace: "nowrap" }}>{titulo}</div>
                    </Pedaco>
                  </div>
                  <div style={{ marginTop: cw * 0.05, height: cw * 0.026, borderRadius: 99, background: "#e8eaf2", overflow: "hidden" }}>
                    <div style={{ width: `${(100 * Math.min(1, 0.25 + anda * 0.8)).toFixed(1)}%`, height: "100%", borderRadius: 99, background: c.accent }} />
                  </div>
                </div>
              </div>
            </div>
          )}
          {cel > 0 && contato && (
            <div style={{ position: "absolute", left: cx, top: area.y + (area.h - ch) / 2 + ch * 0.17, transform: "translateX(-50%)" }}>
              <Etiqueta id="contato" texto={contato} u={u} p={quem} tamanho={Math.min(54, (area.w * 0.8) / u / (0.6 * Math.max(4, contato.length)))} style={letraDaMesa(Math.min(54, (area.w * 0.8) / u / (0.6 * Math.max(4, contato.length))) * u)} />
            </div>
          )}
        </>
      );
    }}
  </PalcoClaro>
);
