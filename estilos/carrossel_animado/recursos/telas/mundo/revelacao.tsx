import { mix } from "../../theme";
import { caixa, CartaoDaMarca, corpoDe, eio, eo, gancho, lerp, mola, type MundoProps, pr, rnd, Titulo } from "./comum";

/* A revelação: uma câmera instantânea sobre a mesa. O gancho some no clarão do primeiro disparo; cada
   slide é uma foto que sai da câmera, revela e vai para a pilha quando a próxima sai. No fim, o clarão
   grande: as fotos viram um leque debaixo da marca. */

export const fundoDaRevelacao = (P: MundoProps["P"]) => P.chao;

export const Revelacao: React.FC<MundoProps> = ({ t, L, P, X, slide }) => {
  const n = L.n;
  const tf = L.g + 0.36;
  const fim = t >= L.m + 0.14;
  // os disparos: um na virada, um por slide, o grande na marca
  const disp = [tf, ...Array.from({ length: n }, (_, i) => L.s(i) + 0.02), L.m + 0.1];
  let fl = 0;
  let rec = 0;
  let ap = 0;
  let an = 0;
  disp.forEach((x, k) => {
    const forte = k === 0 || k === disp.length - 1;
    fl = Math.max(fl, t >= x ? (forte ? 1 : 0.75) * (1 - eo(pr(t, x + (forte ? 0.06 : 0), x + (forte ? 0.6 : 0.3)))) : 0);
    if (t >= x) rec = Math.max(rec, Math.exp(-7 * (t - x)) * Math.sin(26 * (t - x)));
    ap = Math.max(ap, pr(t, x - 0.1, x) * (1 - pr(t, x, x + 0.16)));
    const p = pr(t, x, x + 0.4);
    if (p > 0 && p < 1) an = p;
  });
  const chega = mola(t + 0.25, 1.8, 0.55);
  const q = eio(pr(t, L.m + 0.2, L.m + 1.15));
  const corpo = `linear-gradient(180deg,${mix(P.b2, "#ffffff", 0.18)},${P.b2} 38%,${mix(P.b2, "#000000", 0.22)})`;

  return (
    <div style={{ position: "absolute", inset: 0, color: P.tinta }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(1100px 1300px at 540px 900px,transparent 40%,rgba(0,0,0,.2)),repeating-linear-gradient(94deg,rgba(128,128,128,.045) 0 3px,transparent 3px 11px),${P.chao}` }} />

      <div style={{ ...caixa(90, 640, 900, 520), display: "flex", alignItems: "center", justifyContent: "center", opacity: t < tf + 0.05 ? 1 : 0 }}>
        <Titulo frase={X.gancho} corpo={corpoDe(X.gancho, 900, 150)} cor={P.tinta} destaque={P.b1} pose={gancho(t)} />
      </div>
      {X.virada ? (
        <div style={{ ...caixa(130, 640, 820, 520), display: "flex", alignItems: "center", justifyContent: "center", opacity: t >= tf + 0.05 ? 1 - pr(t, L.v + 0.18, L.v + 0.5) : 0, transform: `scale(${0.9 + 0.1 * mola(t - tf - 0.05, 2.2, 0.5)})` }}>
          <Titulo frase={X.virada} corpo={corpoDe(X.virada, 820, 180)} cor={P.tinta} destaque={P.b1} />
        </div>
      ) : null}

      {fim ? <CartaoDaMarca tt={t - L.m - 0.5} k={1.45} P={P} X={X} style={{ justifyContent: "flex-start", paddingTop: 330 }} /> : null}

      {/* as fotos saem pela boca da câmera (por isso o corte em 503) e ficam sobre a marca no fim */}
      <div style={{ position: "absolute", inset: 0, clipPath: fim ? undefined : "inset(503px 0 0 0)", zIndex: fim ? 3 : undefined }}>
        {Array.from({ length: n }, (_, i) => {
          const a = L.s(i);
          if (t < a + 0.1) return null;
          const sai = eo(pr(t, a + 0.1, a + 0.7));
          let x = 540;
          let y = lerp(60, 1066, sai) + (1 - sai) * Math.sin(t * 60) * 3;
          let ro = (rnd(i + 2) - 0.5) * 6 * sai;
          let sc = 1;
          if (i < n - 1) {
            const p = eio(pr(t, L.s(i + 1) + 0.04, L.s(i + 1) + 0.7));
            x = lerp(x, lerp(170, 910, n > 1 ? i / (n - 1) : 0.5), p);
            y = lerp(y, 1705, p);
            sc = lerp(1, 0.3, p);
            ro = lerp(ro, (rnd(i + 9) - 0.5) * 20, p);
          }
          const c = i - (n - 1) / 2;
          x = lerp(x, 540 + c * 84, q);
          y = lerp(y, 1420 + c * c * 9, q);
          sc = lerp(sc, 0.44, q);
          ro = lerp(ro, c * 8, q);
          const dv = pr(t, a + 0.38, a + 1.2);
          return (
            <div key={i} style={{ position: "absolute", left: 0, top: 0, width: 660, height: 900, margin: "-450px -330px", background: "#fbfaf5", borderRadius: 10, boxShadow: "0 22px 50px rgba(0,0,0,.34)", transform: `translate(${x}px,${y}px) rotate(${ro}deg) scale(${sc})`, zIndex: i + 1 }}>
              <div style={{ ...caixa(30, 30, 600, 750), filter: dv < 1 ? `saturate(${0.15 + 0.85 * dv}) contrast(${0.75 + 0.25 * dv}) brightness(${1.2 - 0.2 * dv})` : undefined }}>{slide(i, 600, 750, { borderRadius: 3 })}</div>
              <div style={{ ...caixa(30, 30, 600, 750), borderRadius: 3, background: "linear-gradient(160deg,#c9c1b3,#8d877d)", opacity: 1 - eo(dv) }} />
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: 44, color: "#3b352f", letterSpacing: "0.04em" }}>
                {i + 1}/{n}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ ...caixa(200, 90, 680, 430), transformOrigin: "50% 100%", transform: `translateY(${(1 - chega) * -60 - rec * 10}px) rotate(${rec * 0.5}deg)`, opacity: 1 - pr(t, L.m + 0.12, L.m + 0.2) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "60px 60px 34px 34px", background: corpo, boxShadow: "0 34px 60px rgba(0,0,0,.42),inset 0 4px 0 rgba(255,255,255,.25),inset 0 -8px 0 rgba(0,0,0,.25)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 330, height: 16, background: P.b1 }} />
        <div style={{ ...caixa(210, 60, 260, 260), borderRadius: "50%", background: "radial-gradient(circle at 38% 32%,#9db4ff 0,#3b3f8a 16%,#15142c 40%,#050508 62%)", boxShadow: "0 0 0 14px #1b1b20,0 0 0 26px #2f2f37,0 0 0 30px rgba(255,255,255,.14),0 14px 30px rgba(0,0,0,.5)" }}>
          <div style={{ ...caixa(52, 44, 54, 30), borderRadius: "50%", background: "rgba(255,255,255,.75)", transform: "rotate(-32deg)", filter: "blur(2px)" }} />
        </div>
        <div style={{ ...caixa(44, 44, 130, 80), borderRadius: 14, background: "repeating-linear-gradient(90deg,rgba(255,255,255,.35) 0 4px,transparent 4px 13px),linear-gradient(#e8edf5,#aab2c0)", boxShadow: `inset 0 0 0 5px #1b1b20,0 0 ${90 * fl}px ${40 * fl}px rgba(255,255,255,${fl})` }} />
        <div style={{ position: "absolute", right: 54, top: 44, width: 86, height: 66, borderRadius: 12, background: "linear-gradient(135deg,#30344a,#0b0c12)", boxShadow: "inset 0 0 0 5px #1b1b20" }} />
        <div style={{ position: "absolute", right: 56, top: 176, width: 92, height: 92, borderRadius: "50%", background: P.b1, boxShadow: "inset 0 -8px 0 rgba(0,0,0,.25),inset 0 5px 0 rgba(255,255,255,.4),0 0 0 8px rgba(0,0,0,.28)", transform: `scale(${1 - 0.14 * ap}) translateY(${6 * ap}px)` }} />
        <div style={{ position: "absolute", right: 56, top: 176, width: 92, height: 92, borderRadius: "50%", border: "6px solid #ffffff", boxSizing: "border-box", transform: `scale(${1 + an * 1.3})`, opacity: an ? 1 - an : 0 }} />
        <div style={{ position: "absolute", left: 36, right: 36, bottom: 14, height: 22, borderRadius: 11, background: "#07070a", boxShadow: "inset 0 3px 6px #000,0 2px 0 rgba(255,255,255,.2)" }} />
      </div>

      <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: fl, zIndex: 4 }} />
    </div>
  );
};
