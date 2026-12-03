import { clamp01, fadeIn, ramp, SPRINGS, spr, type SpringConfig } from "./math";

/** Enter on a spring, leave on a short fade. Renders nothing outside its window. */
export const Pop: React.FC<{
  frame: number;
  at: number;
  out?: number;
  from?: "up" | "down" | "left" | "right" | "scale";
  dist?: number;
  config?: SpringConfig;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ frame, at, out, from = "up", dist = 60, config = SPRINGS.soft, style, children }) => {
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const e = spr(frame, at, config);
  const x = out === undefined ? 0 : ramp(frame, out - 7, out);
  const d = (1 - e) * dist;
  const move = from === "up" ? `translateY(${d}px)` : from === "down" ? `translateY(${-d}px)` : from === "left" ? `translateX(${-d}px)` : from === "right" ? `translateX(${d}px)` : "";
  return (
    <div style={{ opacity: fadeIn(e) * (1 - x), transform: `${move} translateY(${x * 30}px) scale(${(from === "scale" ? 0.4 + 0.6 * e : 0.9 + 0.1 * e) * (1 - 0.08 * x)})`, ...style }}>
      {children}
    </div>
  );
};

/** Opens to its natural height as p goes 0 → 1. */
export const Grow: React.FC<{ p: number; gap?: number; children: React.ReactNode }> = ({ p, gap = 16, children }) => (
  <div style={{ display: "grid", gridTemplateRows: `${clamp01(p)}fr`, opacity: Math.min(1, p * 1.6), marginBottom: gap * clamp01(p) }}>
    <div style={{ overflow: "hidden", minHeight: 0 }}>{children}</div>
  </div>
);

/** An expanding ring that fades: "something just landed here". Centre it with a relative parent. */
export const Ring: React.FC<{ frame: number; at: number; size: number; color: string; len?: number }> = ({ frame, at, size, color, len = 18 }) => {
  if (frame < at || frame > at + len) return null;
  const p = ramp(frame, at, at + len);
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        borderRadius: "50%",
        border: `${6 * (1 - p) + 1}px solid ${color}`,
        opacity: 1 - p,
        transform: `scale(${0.7 + p * 0.9})`,
        pointerEvents: "none",
      }}
    />
  );
};

/* Letters falling into a word, one after the other. The word keeps its
   final width from the first frame, so nothing around it moves. */
export const LetterDrop: React.FC<{
  text: string;
  frame: number;
  at: number;
  /** frames between letters */
  stagger?: number;
  /** px each letter falls from (negative = from above) */
  from?: number;
  /** degrees each letter starts rotated */
  tilt?: number;
  config?: SpringConfig;
  style?: React.CSSProperties;
  letterStyle?: (index: number) => React.CSSProperties | undefined;
}> = ({ text, frame, at, stagger = 1.6, from = -90, tilt = -14, config = SPRINGS.drop, style, letterStyle }) => (
  <span style={{ display: "inline-block", whiteSpace: "pre", ...style }}>
    {Array.from(text).map((char, i) => {
      const e = spr(frame, at + i * stagger, config);
      return (
        <span key={i} style={{ display: "inline-block", opacity: Math.min(1, e * 4), transform: `translateY(${(1 - e) * from}px) rotate(${(1 - e) * tilt}deg)`, ...letterStyle?.(i) }}>
          {char}
        </span>
      );
    })}
  </span>
);

/** Words that appear one by one on their own frames (a transcript, a caption). */
export const WordStream: React.FC<{ words: string[]; frame: number; at: (index: number) => number; liveColor?: string; style?: React.CSSProperties }> = ({ words, frame, at, liveColor, style }) => (
  <span style={style}>
    {words.map((word, i) => {
      const e = spr(frame, at(i), SPRINGS.snap);
      const live = liveColor && frame >= at(i) && (i === words.length - 1 || frame < at(i + 1));
      return (
        <span key={i} style={{ display: "inline-block", marginRight: "0.26em", opacity: Math.min(1, e * 2.5), transform: `translateY(${(1 - e) * 14}px)`, color: live ? liveColor : undefined }}>
          {word}
        </span>
      );
    })}
  </span>
);

/** Text typing itself; the untyped rest keeps its room so the layout never jumps. */
export const TypeOn: React.FC<{ text: string; n: number; bold?: number; caret?: string; style?: React.CSSProperties }> = ({ text, n, bold = 0, caret, style }) => {
  const shown = text.slice(0, n);
  return (
    <span style={style}>
      <b style={{ fontWeight: 700 }}>{shown.slice(0, bold)}</b>
      {shown.slice(bold)}
      {caret && n > 0 && n < text.length && <span style={{ display: "inline-block", width: 3, height: "1em", background: caret, verticalAlign: "-0.12em", marginLeft: 2 }} />}
      <span style={{ color: "transparent" }}>
        <b style={{ fontWeight: 700 }}>{text.slice(n, Math.max(n, bold))}</b>
        {text.slice(Math.max(n, bold))}
      </span>
    </span>
  );
};

/** LetterDrop for a text that may wrap: the line only breaks between words, never inside one. */
export const LetterDropWords: React.FC<{ text: string; frame: number; at: number; stagger?: number; from?: number; tilt?: number; style?: React.CSSProperties }> = ({ text, frame, at, stagger = 1.1, from = -60, tilt = -8, style }) => {
  let offset = 0;
  return (
    <span style={style}>
      {text.split(" ").map((word, i, all) => {
        const start = at + offset * stagger;
        offset += word.length + 1;
        return (
          <span key={i} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: i < all.length - 1 ? "0.25em" : 0 }}>
            <LetterDrop text={word} frame={frame} at={start} stagger={stagger} from={from} tilt={tilt} />
          </span>
        );
      })}
    </span>
  );
};
