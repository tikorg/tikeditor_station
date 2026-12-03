import { useCurrentFrame } from "remotion";
import { ease, F, lerp, ramp, SPRINGS, spr } from "../../take";
import { c, fonts, logoDaMarca, shadow } from "../../theme";
import { LogoDaMarca, Lugar, Pedaco, useEscala, type TelaBase } from "../base";

export type InscreverProps = TelaBase & {
  curtir?: string;
  inscrever?: string;
  inscrito?: string;
  /** quantos segundos depois de entrar o cursor clica em curtir (o de inscrever vem 0,9 s depois) */
  clique?: number;
};

const Mao: React.FC<{ t: number }> = ({ t }) => (
  <svg width={t} height={t} viewBox="0 0 24 24">
    <path d="M7 10.5V20h10.2a2 2 0 0 0 2-1.7l.9-5.6a2 2 0 0 0-2-2.3h-4.6l.7-3.6a1.7 1.7 0 0 0-3.1-1.2L7 10.5zM3.5 10.5H7V20H3.5z" fill="currentColor" />
  </svg>
);

const Sino: React.FC<{ t: number }> = ({ t }) => (
  <svg width={t} height={t} viewBox="0 0 24 24">
    <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

const Cursor: React.FC<{ t: number }> = ({ t }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,.4))" }}>
    <path d="M5 3l13 8.5-6 1.2 3.3 6.4-2.3 1.2-3.3-6.4L5 18z" fill="#ffffff" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** Os botões de curtir e se inscrever, com um cursor que clica nos dois: pequeno, no canto de baixo. Com
    logo na marca da conta, ele vem na frente, como a foto do canal. */
export const Inscrever: React.FC<InscreverProps> = ({ em, ate, lado = "embaixo", curtir = "Gostei", inscrever = "Inscreva-se", inscrito = "Inscrito", clique = 0.9 }) => {
  const s = useEscala();
  const frame = useCurrentFrame();
  const c1 = F(em + clique);
  const c2 = F(em + clique + 0.9);
  const curtido = frame >= c1;
  const feito = frame >= c2;
  const b1 = spr(frame, c1, SPRINGS.pop);
  const b2 = spr(frame, c2, SPRINGS.pop);
  // o cursor: entra pela direita, vai até curtir, depois até inscrever, e sai
  const w1 = s(150);
  const ida = ramp(frame, F(em + 0.2), c1 - 2, ease.out);
  const volta = ramp(frame, c1 + 4, c2 - 2, ease.inOut);
  const sai = ramp(frame, c2 + 8, c2 + 20, ease.in);
  const x = lerp(lerp(s(420), w1 * 0.45, ida), w1 + s(90), volta) + sai * s(260);
  const y = s(26) + sai * s(40);
  const toque = (at: number) => 1 - 0.15 * Math.max(0, 1 - Math.abs(frame - at) / 3);
  const pilula: React.CSSProperties = { display: "flex", alignItems: "center", gap: s(8), borderRadius: 999, padding: `${s(10)}px ${s(20)}px`, fontFamily: fonts.text, fontWeight: 750, fontSize: s(22), whiteSpace: "nowrap", boxShadow: shadow };
  return (
    <Lugar em={em} ate={ate} lado={lado}>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: s(10) }}>
        {logoDaMarca() !== null && (
          <Pedaco id="@logo" como="span" style={{ display: "flex", flex: "none" }}>
            <LogoDaMarca tamanho={s(46)} style={{ boxShadow: shadow }} />
          </Pedaco>
        )}
        <div data-botoes="1" style={{ position: "relative", display: "flex", gap: s(10) }}>
        <Pedaco id="curtir">
        <div style={{ ...pilula, background: curtido ? c.accent : c.card, color: curtido ? c.onAccent : "#ffffff", transform: `scale(${(curtido ? 1 + 0.08 * Math.sin(Math.min(1, b1) * Math.PI) : 1) * toque(c1)})` }}>
          <Mao t={s(24)} />
          <span>{curtir}</span>
        </div>
        </Pedaco>
        <Pedaco id="inscrever">
        <div style={{ ...pilula, background: feito ? "#3a3a44" : "#e62117", color: "#ffffff", transform: `scale(${(feito ? 1 + 0.08 * Math.sin(Math.min(1, b2) * Math.PI) : 1) * toque(c2)})` }}>
          <Sino t={s(22)} />
          <span style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>{feito ? inscrito : inscrever}</span>
        </div>
        </Pedaco>
        {sai < 1 && (
          <div style={{ position: "absolute", left: x, top: y, opacity: 1 - sai }}>
            <Cursor t={s(34)} />
          </div>
        )}
        </div>
      </div>
    </Lugar>
  );
};
