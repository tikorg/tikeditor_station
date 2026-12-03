import { useId } from "react";
import { mix } from "../../theme";
import { CartaoDaMarca, corpoDe, ei, eio, entra, eo, eob, lerp, type MundoProps, pr, rnd, Titulo } from "./comum";

/* O projetor: uma sala escura, o feixe com poeira, e a parede onde tudo é projetado. A cada troca o
   carrossel de slides gira um encaixe, o slide velho sobe, o novo cai na janela e entra em foco. No fim
   a câmera entra na imagem projetada. */

export const fundoDoProjetor = () => "#09080d";

export const Projetor: React.FC<MundoProps> = ({ t, L, P, X, slide }) => {
  const id = useId().replace(/:/g, "");
  const n = L.n;
  // as trocas: o gancho → a virada → cada slide → a marca
  const TR = [L.g, ...Array.from({ length: n }, (_, k) => L.s(k)), L.m];
  const itens = n + 3;
  const z = eio(pr(t, L.m + 1.35, L.m + 2.4));
  let ult = 0;
  for (const x of TR) if (t >= x) ult = x;
  const dt = t - ult;
  const treme = ult ? 8 * Math.exp(-9 * dt) * Math.sin(38 * dt) : 0;
  const pisca = 1 + 0.03 * Math.sin(t * 47) * Math.sin(t * 13.3) - (1 - pr(t, 0, 0.4)) * 0.12;

  const pose = (j: number): React.CSSProperties | null => {
    const tin = j ? TR[j - 1]! : -9;
    const tout = j < TR.length ? TR[j]! : 1e9;
    if (t < tin + (j ? 0.2 : 0) || t >= tout + 0.22) return null;
    const pin = j ? eo(pr(t, tin + 0.2, tin + 0.5)) : 1;
    const po = ei(pr(t, tout, tout + 0.22));
    const f = j ? eo(pr(t, tin + 0.3, tin + 0.75)) : 0.8 + 0.2 * eo(pr(t, 0.05, 0.6));
    const corre = (1 - pin) * 14 + po * 16;
    return { position: "absolute", inset: 0, transform: `translateY(${(1 - pin) * 112 - po * 112}%) scale(${1 + (1 - f) * 0.04})`, filter: `blur(${((1 - f) * 13 + corre).toFixed(2)}px) brightness(${pisca.toFixed(3)})` };
  };

  let pos = 0;
  for (const x of TR) pos += eob(pr(t, x, x + 0.42));
  const N = n + 4;
  const rot = (-pos * 6.283) / N + 1.2;
  const k = Math.min(n, Math.max(1, L.i(t) + 1));
  const luz = (0.6 + 0.4 * pr(t, 0, 0.4)) * (1 - z);
  const centro: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", padding: "0 50px", boxSizing: "border-box" };

  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 687.5px", transform: `translateY(${272 * z}px) scale(${lerp(1 + (0.045 * t) / L.T, 1.8, z)})` }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(900px 980px at 540px 690px,${mix("#0b0a10", P.b2, 0.3)},#09080d 78%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1505, bottom: 0, background: "linear-gradient(180deg,#3a2c22,#1a1310 55%,#0c0908)", boxShadow: "inset 0 3px 0 rgba(255,220,180,.22)" }} />

      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, overflow: "visible" }}>
        <defs>
          <linearGradient id={`fx${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="1500" x2="0" y2="1225">
            <stop offset="0" stopColor="#fff0cf" stopOpacity=".5" />
            <stop offset="1" stopColor="#fff0cf" stopOpacity=".07" />
          </linearGradient>
        </defs>
        <g opacity={luz * (0.9 + 0.1 * Math.sin(t * 31))}>
          <polygon points="478,1500 602,1500 970,1225 110,1225" fill={`url(#fx${id})`} />
          <polygon points="520,1500 560,1500 760,1225 320,1225" fill="#fff6e0" opacity=".06" />
          {Array.from({ length: 26 }, (_, j) => {
            const u = (rnd(j) + t * (0.02 + 0.03 * rnd(j + 50))) % 1;
            const w = rnd(j + 9) * 2 - 1 + 0.08 * Math.sin(t * 0.9 + j);
            return <circle key={j} r={2 + rnd(j) * 3.5} fill="#fff3d6" cx={540 + w * lerp(52, 400, u)} cy={lerp(1496, 1232, u)} opacity={(0.25 + 0.55 * rnd(j + 3)) * Math.sin(u * 3.1416)} />;
          })}
        </g>
      </svg>

      <div style={{ position: "absolute", left: 110, top: 150, width: 860, height: 1075, overflow: "hidden", background: "#050505", boxShadow: "0 0 170px 34px rgba(255,236,200,.17)", transform: `translateY(${treme}px) perspective(2400px) rotateX(${3 * (1 - z)}deg)` }}>
        {Array.from({ length: itens }, (_, j) => {
          const p = pose(j);
          if (!p) return null;
          if (j === 0)
            return (
              <div key={j} style={{ ...p, ...centro, background: P.b2 }}>
                <Titulo frase={X.gancho} corpo={corpoDe(X.gancho, 740, 140)} cor="#ffffff" destaque={P.b1} />
              </div>
            );
          if (j === 1)
            return (
              <div key={j} style={{ ...p, ...centro, background: P.b1 }}>
                {X.virada ? <Titulo frase={X.virada} corpo={corpoDe(X.virada, 700, 160)} cor="#17110c" destaque="#17110c" pose={entra(t, L.g + 0.5, 0.1)} /> : null}
              </div>
            );
          if (j === itens - 1)
            return (
              <div key={j} style={p}>
                <CartaoDaMarca tt={t - L.m - 0.6} P={P} X={X} />
              </div>
            );
          return (
            <div key={j} style={{ ...p, background: "#ffffff" }}>
              {slide(j - 2, 860, 1075)}
            </div>
          );
        })}
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(closest-side,transparent 70%,rgba(0,0,0,.16))" }} />
      </div>

      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, overflow: "visible", opacity: 1 - z }}>
        <defs>
          <linearGradient id={`cp${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3c3c45" />
            <stop offset="1" stopColor="#1a1a1f" />
          </linearGradient>
        </defs>
        <ellipse cx="540" cy="1832" rx="330" ry="26" fill="#000" opacity=".5" />
        <rect x="474" y="1462" width="132" height="92" rx="18" fill="#15151a" />
        <ellipse cx="540" cy="1468" rx="60" ry="13" fill="#fff3d0" opacity={0.5 + 0.5 * luz} />
        <rect x="296" y="1572" width="488" height="246" rx="36" fill={`url(#cp${id})`} />
        <rect x="296" y="1572" width="488" height="6" rx="3" fill="#fff" opacity=".18" />
        {Array.from({ length: 6 }, (_, j) => (
          <rect key={j} x={340 + j * 28} y="1640" width="12" height="96" rx="6" fill="#0c0c10" />
        ))}
        <rect x="556" y="1640" width="186" height="96" rx="14" fill="#0a0d0b" stroke="#000" strokeWidth="3" />
        <text x="649" y="1710" textAnchor="middle" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="62" fill="#ffd9a8">
          {t < L.v || !n ? "–" : t >= L.m ? "★" : `${k}/${n}`}
        </text>
        <rect x="296" y="1772" width="488" height="14" fill={P.b1} />
        <ellipse cx="540" cy="1562" rx="222" ry="64" fill="#26262c" stroke="#45454e" strokeWidth="4" />
        <ellipse cx="540" cy="1556" rx="148" ry="40" fill="#101014" />
        {Array.from({ length: N }, (_, j) => {
          const an = (6.283 * j) / N + rot;
          const sx = Math.cos(an);
          const sy = Math.sin(an);
          const kk = 0.75 + (0.25 * (sy + 1)) / 2;
          const w = 20 * kk * (0.45 + 0.55 * Math.abs(sy));
          const h = 30 * kk;
          const usado = j >= 2 && j < pos + 1 - 1e-6 && j < n + 2;
          return <rect key={j} rx="3" x={540 + 185 * sx - w / 2} y={1558 + 52 * sy - h / 2} width={w} height={h} fill={usado ? P.b1 : "#5a5a64"} opacity={0.45 + (0.55 * (sy + 1)) / 2} />;
        })}
        <ellipse cx="540" cy="1552" rx="34" ry="10" fill="#3a3a42" />
      </svg>
    </div>
  );
};
