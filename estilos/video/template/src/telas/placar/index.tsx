import { useCurrentFrame } from "remotion";
import { F, ramp, spr, SPRINGS } from "../../take";
import { alpha, c, FPS, fonts, useLayout } from "../../theme";
import { Lugar, type TelaBase } from "../base";

/* PLACAR (dynamic edit, 2026-12-07): um placar no canto, "3/10", que fica na tela enquanto a
   fala conta uma lista ("os 10 vídeos": o primeiro…, o segundo…). No `em` de cada item a conta sobe uma casa: o
   número velho sobe e some, o novo vem de baixo numa mola (passa um pouco e assenta) e a pílula dá um pulso na cor
   da marca. Fica no canto o tempo todo (DE_CANTO em peca/linha.ts: não toma o lugar dos cartões). */

export type PlacarProps = TelaBase & {
  /** o total da lista ("10" em "3/10"); sem ele, só o número */
  total?: number;
  /** um item por casa: no `em` dele a conta sobe uma */
  itens: { em: number }[];
  /** a palavra depois da conta ("vídeos", "passos"; opcional) */
  rotulo?: string;
};

/** A altura da letra do número, por formato. */
const alturaDo = (id: string, h: number) => h * (id === "youtube" ? 0.06 : id === "reels" ? 0.034 : 0.044);

export const Placar: React.FC<PlacarProps> = ({ em, ate, lado = "direita", total, itens: itensDitos, rotulo }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const t = frame / FPS;
  const marcas = (Array.isArray(itensDitos) ? itensDitos : [])
    .map(it => (it && typeof it.em === "number" && Number.isFinite(it.em) ? it.em : null))
    .filter((e): e is number => e !== null)
    .sort((a, b) => a - b);
  const conta = marcas.filter(e => e <= t + 1e-6).length;
  const ultima = conta > 0 ? marcas[conta - 1]! : null;
  const h = alturaDo(layout.id, layout.height);
  // a troca: o novo número sobe de baixo numa mola, o velho sobe e some (8 quadros)
  const q = ultima === null ? 1 : spr(frame, F(ultima), SPRINGS.pop);
  const sai = ultima === null ? 1 : ramp(frame, F(ultima), F(ultima) + 6);
  const pulso = ultima === null ? 0 : Math.max(0, 1 - (frame - F(ultima)) / 10) * (frame >= F(ultima) ? 1 : 0);
  const tot = typeof total === "number" && Number.isFinite(total) && total > 0 ? Math.round(total) : null;
  const palavra = typeof rotulo === "string" ? rotulo.trim() : "";
  // a janela do número: mais alta que a letra (a caixa da linha da fonte passa de 1 em), e o número rola por ela
  const alto = h * 1.3;
  const casa = (n: number, y: number, o: number) => (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "flex-end", transform: `translateY(${(y * alto).toFixed(2)}px)`, opacity: o }}>
      {n}
    </div>
  );
  const largura = `${Math.max(1, String(Math.max(conta, tot ?? 0)).length) * 0.62}em`;
  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div
        data-placar={conta}
        style={{
          display: "inline-flex",
          alignItems: "baseline",
          gap: h * 0.16,
          padding: `${h * 0.22}px ${h * 0.42}px`,
          borderRadius: h,
          background: alpha("#0f0f14", 0.74),
          boxShadow: `0 0 0 ${Math.max(1, h * 0.03)}px ${alpha(c.accent, 0.35 + 0.65 * pulso)}, 0 0 ${h * 0.8 * pulso}px ${alpha(c.accent, 0.6 * pulso)}, 0 ${h * 0.12}px ${h * 0.4}px rgba(0,0,0,.35)`,
          transform: `scale(${(1 + 0.06 * pulso).toFixed(4)})`,
          fontFamily: fonts.display,
          fontWeight: 800,
          color: "#ffffff",
          whiteSpace: "nowrap",
          lineHeight: 1,
        }}
      >
        <div style={{ position: "relative", width: largura, height: alto, overflow: "hidden", fontSize: h, color: c.accent, fontVariantNumeric: "tabular-nums", display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
          {/* o mesmo número, invisível e no fluxo, no mesmo lugar dos que rolam: dá a linha de base da janela, e o "/10"
              fica na linha do número (sem ele a linha de base seria a borda de baixo da janela) */}
          <span aria-hidden style={{ visibility: "hidden" }}>{conta}</span>
          {conta > 0 && sai < 1 && casa(conta - 1, -sai, 1 - sai)}
          {casa(conta, 1 - q, Math.min(1, q * 1.4))}
        </div>
        {tot !== null && <div style={{ fontSize: h * 0.62, opacity: 0.8 }}>/{tot}</div>}
        {palavra && <div style={{ fontSize: h * 0.42, fontWeight: 600, opacity: 0.75, marginLeft: h * 0.08 }}>{palavra}</div>}
      </div>
    </Lugar>
  );
};
