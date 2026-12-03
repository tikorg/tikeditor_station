import { ease, F, ramp } from "../../../take";
import { peca, type Base } from "../peca";

/* A torch in the dark: from its word the whole stage goes dark; on `ligaEm` a circle of light appears at
   (x, y) and sweeps to `para` by the word `varreEm` ("antes do sol…", "a letra miúda…"); on `abreEm` the
   light opens over everything ("…e o dia nasce"). The dark covers every piece of the scene and the whole frame
   (the caption and the pill stay on top of it). */

export type Lanterna = Base & {
  tipo: "lanterna";
  /** Where the sweep ends; (x, y) is where it starts. */
  para: { x: number; y: number };
  /** The word the torch turns on (default em). */
  ligaEm?: number;
  /** The word the sweep reaches `para` (default ligaEm + 1). */
  varreEm?: number;
  /** The word everything lights up (optional: without it, it stays a torch). */
  abreEm?: number;
  /** The torch's radius, units (default 190). */
  raio?: number;
};

export const lanterna = peca<Lanterna>({
  tamanho: () => ({ w: 2, h: 2 }),
  camada: "cima",
  entrada: "propria",
  semVida: true,
  inteira: true,
  tempos: p => [p.ligaEm, p.varreEm, p.abreEm].filter((t): t is number => t !== undefined),
  sons: p => [{ t: p.ligaEm ?? p.em, kind: "rise", gain: 0.16, on: "lanterna" }, ...(p.abreEm !== undefined ? [{ t: p.abreEm + 0.1, kind: "done" as const, on: "luz" }] : [])],
  Desenho: ({ p, f }) => {
    const on = F(p.ligaEm ?? p.em);
    const end = F(p.varreEm ?? (p.ligaEm ?? p.em) + 1);
    const sweep = ramp(f, on, end, ease.inOut);
    const open = p.abreEm !== undefined ? ramp(f, F(p.abreEm), F(p.abreEm) + 16, ease.out) : 0;
    if (open >= 1) return null;
    // the piece's box is a point at (x, y): the dark is drawn around it, far past the frame
    const tx = (p.para.x - p.x) * sweep + 2500;
    const ty = (p.para.y - p.y) * sweep + 2500;
    const r = f < on ? 0 : ((p.raio ?? 190) + 1500 * open) * (0.94 + 0.06 * Math.sin(f / 5));
    return (
      <div style={{ position: "absolute", left: -2500, top: -2500, width: 5002, height: 5002, background: r > 0 ? `radial-gradient(circle at ${tx}px ${ty}px, rgba(4,3,2,0) ${r * 0.55}px, rgba(4,3,2,.84) ${r}px)` : "rgba(4,3,2,.82)" }} />
    );
  },
});
