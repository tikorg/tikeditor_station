import { mix } from "../../theme";
import { caixa, CartaoDaMarca, cl, corpoDe, eio, entra, eo, eob, gancho, lerp, mola, type MundoProps, pr, Titulo } from "./comum";

/* O elevador: o dedo chama, o indicador sobe um andar por slide, a cabine assenta, a fresta acende e as
   portas correm. A câmera aproxima quando a porta abre e, na marca, atravessa a porta. */

const ACO = "repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 2px,transparent 2px 7px),linear-gradient(90deg,#9aa0ac,#eef0f5 28%,#c9ced8 55%,#a4aab6 80%,#8c929e)";

export const fundoDoElevador = (P: MundoProps["P"]) => P.chao;

export const Elevador: React.FC<MundoProps> = ({ t, L, P, X, slide }) => {
  const n = L.n;
  const i = L.i(t);
  const a = n ? L.s(i) : L.m;
  const b = n ? L.f(i) : L.m;
  const fim = t >= L.m;
  const abre = fim ? eio(pr(t, L.m + 0.3, L.m + 0.85)) : t < L.v || !n ? 0 : Math.min(eio(pr(t, a + 0.2, a + 0.62)), b >= L.T ? 1 : 1 - eio(pr(t, b - 0.36, b - 0.02)));
  const z = eio(pr(t, L.m + 0.7, L.m + 1.9));
  const S = lerp(1 + 0.02 * pr(t, 0, L.v), 1.09, eio(pr(t, L.v - 0.1, L.v + 0.6))) + 0.11 * abre * (1 - z) + z * 0.92;

  // o dedo aperta o botão: é ele que chama o elevador
  const tp = L.g + 0.38;
  const altura = n * 46 + 150;
  const by = 1490 - 54;
  const vai = eio(pr(t, L.g - 0.5, tp - 0.02));
  const ap = pr(t, tp, tp + 0.09) * (1 - pr(t, tp + 0.09, tp + 0.25));
  const chamado = t >= tp && t < L.v + 0.8;

  // o indicador: T, um número por slide, a estrela da marca
  let pos = eob(pr(t, L.m, L.m + 0.34));
  for (let k = 0; k < n; k++) pos += eob(pr(t, L.s(k), L.s(k) + 0.34));
  const mov = fim ? pr(t, L.m, L.m + 0.34) : pr(t, a, a + 0.34);
  const andares = ["T", ...Array.from({ length: n }, (_, k) => String(k + 1)), "★"];

  const chega = fim ? L.m : a;
  const linha = mix(P.chao, P.tinta, 0.11);
  const saiGancho = eo(pr(t, L.g + 0.1, L.g + 0.4));

  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 1183px", transform: `translateY(${-233 * z}px) scale(${S})`, color: P.tinta }}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg,rgba(255,255,255,.06),rgba(0,0,0,.10)), ${P.chao}` }} />
      <div style={{ ...caixa(36, 700, 84, 940), border: `3px solid ${linha}`, borderRadius: 8 }} />
      {[62, 992].map(x => (
        <div key={x} style={{ ...caixa(x, 500, 26, 120), borderRadius: 13, background: mix(P.b1, "#ffffff", 0.45), boxShadow: `0 0 70px 26px ${P.b1}60` }} />
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1700, bottom: 0, background: `linear-gradient(180deg,${mix(P.chao, P.tinta, 0.22)},${mix(P.chao, P.tinta, 0.08)})` }}>
        <div style={{ position: "absolute", inset: 0, background: P.b1, clipPath: "polygon(15% 0,85% 0,100% 100%,0 100%)", opacity: 0.92 }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,.28),transparent 40%)" }} />
      </div>

      <div style={{ ...caixa(90, 130, 900, 400), display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - saiGancho, transform: `translateY(${-saiGancho * 90}px)` }}>
        <Titulo frase={X.gancho} corpo={corpoDe(X.gancho, 900, 124)} cor={P.tinta} destaque={P.b1} pose={gancho(t)} />
      </div>
      {X.virada ? (
        <div style={{ ...caixa(130, 130, 820, 400), display: "flex", alignItems: "center", justifyContent: "center", opacity: 1 - pr(t, L.v + 0.1, L.v + 0.45) }}>
          <Titulo frase={X.virada} corpo={corpoDe(X.virada, 820, 150)} cor={P.tinta} destaque={P.b1} pose={entra(t, L.g + 0.52)} />
        </div>
      ) : null}

      <div style={{ ...caixa(400, 538, 280, 104), borderRadius: 52, background: "#0b0b0e", boxShadow: `0 0 0 5px ${P.b2},0 12px 30px rgba(0,0,0,.4)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 22 }}>
        <svg viewBox="0 0 10 10" style={{ width: 44, height: 44, fill: P.b1, opacity: t < tp ? 0.25 : mov > 0 && mov < 1 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 22)) : 1 }}>
          <path d="M5 1 9.5 9h-9z" />
        </svg>
        <div style={{ width: 112, height: 84, overflow: "hidden" }}>
          <div style={{ transform: `translateY(${-pos * 84}px)` }}>
            {andares.map((x, k) => (
              <span key={k} style={{ display: "block", height: 84, lineHeight: "84px", textAlign: "center", fontFamily: "Manrope, sans-serif", fontWeight: 800, fontSize: 70, color: "#fff3dc", textShadow: `0 0 22px ${P.b1}` }}>
                {x}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div style={{ ...caixa(150, 660, 780, 1040), background: P.b2, borderRadius: "22px 22px 0 0", boxShadow: "0 0 0 4px rgba(0,0,0,.18),inset 0 3px 0 rgba(255,255,255,.22),0 30px 80px rgba(0,0,0,.35)" }}>
        <div style={{ position: "absolute", left: 26, right: 26, top: 26, bottom: 0, overflow: "hidden", background: "#141416" }}>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#fff9ee 0,#efe6d6 60%,#d6ccba 87%,#7e766b 87.2%,#5d564e 100%)" }}>
            <div style={{ position: "absolute", left: "14%", right: "14%", top: 22, height: 30, borderRadius: 15, background: "#ffffff", boxShadow: "0 0 90px 40px rgba(255,244,214,.9)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: "79%", height: 12, background: "linear-gradient(#f5f5f5,#9b9b9b)" }} />
          </div>
          <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - mola(t - chega - 0.02, 2.2, 0.42)) * 54}px)` }}>
            {!fim && n ? <div style={caixa(54, 112, 620, 775)}>{slide(i, 620, 775, { borderRadius: 14, boxShadow: "0 26px 60px rgba(40,30,10,.38)" })}</div> : null}
            {fim ? <CartaoDaMarca tt={t - L.m - 0.75} k={0.92} P={P} X={X} /> : null}
          </div>
          {(["e", "d"] as const).map(lado => (
            <div key={lado} style={{ position: "absolute", top: 0, bottom: 0, width: "50.2%", [lado === "e" ? "left" : "right"]: 0, background: ACO, boxShadow: `inset ${lado === "e" ? -5 : 5}px 0 0 rgba(0,0,0,.22)`, transform: `translateX(${(lado === "e" ? -1 : 1) * abre * 100}%)` }}>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 90, background: "linear-gradient(rgba(0,0,0,.05),rgba(0,0,0,.2))" }} />
            </div>
          ))}
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 10, marginLeft: -5, background: "#fff6cf", filter: "blur(5px)", opacity: (t < L.v ? 0 : pr(t, chega + 0.02, chega + 0.26)) * (1 - pr(abre, 0, 0.2)) }} />
        </div>
      </div>

      <div style={{ ...caixa(961, 1490 - altura, 86, altura), borderRadius: 43, background: "linear-gradient(90deg,#9aa0ac,#e9ecf2 45%,#a7adb8)", boxShadow: "0 10px 30px rgba(0,0,0,.35)", display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 20, padding: "22px 0", boxSizing: "border-box" }}>
        <i style={{ width: 56, height: 56, borderRadius: "50%", background: "#2a2c33", marginBottom: 4, boxShadow: chamado ? `inset 0 0 0 6px ${P.b1},0 0 26px 6px ${P.b1}` : "inset 0 0 0 6px #6c717c", transform: `scale(${1 - 0.1 * ap})` }} />
        {Array.from({ length: n }, (_, k) => {
          const aceso = t >= L.s(k) + 0.2;
          return <i key={k} style={{ width: 26, height: 26, borderRadius: "50%", background: aceso ? P.b1 : "#5e636e", boxShadow: aceso ? `0 0 16px 3px ${P.b1}` : "inset 0 2px 3px rgba(0,0,0,.5)" }} />;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: 84, height: 84, margin: -42, borderRadius: "50%", background: "rgba(255,255,255,.55)", boxShadow: "0 0 0 5px rgba(20,20,20,.55),0 10px 26px rgba(0,0,0,.4)", transform: `translate(${lerp(820, 1004, vai)}px,${lerp(1640, by, vai)}px) scale(${1 - 0.22 * ap})`, opacity: cl(pr(t, L.g - 0.5, L.g - 0.3) * (1 - pr(t, tp + 0.45, tp + 0.8))) }} />
    </div>
  );
};
