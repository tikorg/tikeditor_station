/* Os efeitos em volta do personagem: confete, traços de velocidade, poeira, um coração, brilhos. Cada um é
   função pura do quadro e some (ou volta para onde começou) antes do `ate` dele. Só formas (nenhuma
   imagem), nas cores da marca. O vocabulário é o do motor `animacao` (estilos/gif/template/src/efeitos.tsx,
   2026-10-29), número por número: posições e tamanhos em unidades do palco (512), tempos em quadros do laço. */
import React from "react";
import { clamp01, easeOut, prog, rnd, TAU } from "./movimentos";

export const EFEITOS = ["confete", "tracos", "poeira", "coracao", "brilhos"] as const;
export type EfeitoTipo = (typeof EFEITOS)[number];

/** Um efeito, já em quadros do laço. */
export type Efeito = { tipo: EfeitoTipo; de: number; ate?: number; x?: number; y?: number; cores?: string[]; quantos?: number; tamanho?: number; frente?: boolean };

/** Quanto dura cada efeito sem `ate`, em quadros (os tempos do motor antigo, que era a 25 quadros por segundo: 1,92 s, 0,28 s, 0,36 s, 1,12 s, 1,6 s). */
const DURA = { confete: 58, tracos: 8, poeira: 11, coracao: 34, brilhos: 48 };

export type Palco = {
  /** The feet (where the base stands). */
  x: number;
  pe: number;
  /** The base's height on the canvas. */
  altura: number;
  /** The canvas side (512). */
  lado: number;
  cores: string[];
};

// the centre of a piece keeps this far from the canvas edge (the piece itself, turned, reaches ~12 px)
const MARGIN = 36;
const inside = (v: number, lado: number) => Math.min(lado - MARGIN, Math.max(MARGIN, v));

/** Confetti: bursts from behind the chest, lands around the character, floats, then drifts down and fades. */
function Confete({ e, f, p }: { e: Efeito; f: number; p: Palco }) {
  const ate = e.ate ?? e.de + DURA.confete;
  if (f < e.de || f >= ate) return null;
  const n = e.quantos ?? 14;
  const ox = e.x ?? p.x;
  const oy = e.y ?? p.pe - p.altura * 0.55;
  const cores = e.cores?.length ? e.cores : p.cores;
  const size = e.tamanho ?? 16;
  const u = prog(f, e.de, ate);

  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        // a target on an arc around the upper body
        const a = Math.PI + (i + 0.5) * (Math.PI / n) + (rnd(i + 11) - 0.5) * 0.25;
        const r = p.altura * (0.55 + 0.35 * rnd(i + 23));
        const tx = inside(ox + Math.cos(a) * r, p.lado);
        const ty = inside(oy + Math.sin(a) * r * 0.8, p.lado);
        let x = tx;
        let y = ty;
        let op = 1;
        let sc = 1;
        let rot = rnd(i + 5) * 360;

        if (u < 0.2) {
          const b = u / 0.2;
          const k = easeOut(b) + Math.sin(Math.PI * b) * 0.12; // a touch of overshoot
          x = inside(ox + (tx - ox) * k, p.lado);
          y = inside(oy + (ty - oy) * k, p.lado);
          sc = 0.4 + 0.6 * easeOut(b);
          rot += (1 - b) * (rnd(i) > 0.5 ? 140 : -140);
        } else if (u < 0.6) {
          const t = (u - 0.2) / 0.4;
          y = ty + 3 * Math.sin(TAU * (t + rnd(i + 9)));
          rot += 8 * Math.sin(TAU * (t + rnd(i + 3)));
        } else {
          const t = (u - 0.6) / 0.4;
          y = ty + 90 * t * t;
          x = inside(tx + 14 * Math.sin(TAU * t + i), p.lado);
          rot += 60 * t * (i % 2 ? 1 : -1);
          op = 1 - clamp01((t - 0.3) / 0.7);
        }

        const round = i % 3 === 0;
        const w = round ? size * 0.7 : size;
        const h = round ? size * 0.7 : size * 0.45;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - w / 2,
              top: y - h / 2,
              width: w,
              height: h,
              borderRadius: round ? "50%" : 2,
              background: cores[i % cores.length],
              opacity: op,
              transform: `rotate(${rot}deg) scale(${sc})`,
            }}
          />
        );
      })}
    </>
  );
}

/** Three speed lines under the feet at a take-off. */
function Tracos({ e, f, p }: { e: Efeito; f: number; p: Palco }) {
  const ate = e.ate ?? e.de + DURA.tracos;
  if (f < e.de || f >= ate) return null;
  const u = prog(f, e.de, ate);
  const x = e.x ?? p.x;
  const y = e.y ?? p.pe;
  const cor = e.cores?.[0] ?? p.cores[0];
  const gap = p.altura * 0.08;

  return (
    <>
      {[-1, 0, 1].map((k) => (
        <div
          key={k}
          style={{
            position: "absolute",
            left: x + k * gap - 4,
            // they fall from the feet and fade, never below them by more than a few px
            top: y - 40 + 36 * u,
            width: 8,
            height: 38 - 20 * u,
            borderRadius: 4,
            background: cor,
            opacity: 0.7 * (1 - u),
          }}
        />
      ))}
    </>
  );
}

/** A dust puff at the feet (a take-off or a landing). */
function Poeira({ e, f, p }: { e: Efeito; f: number; p: Palco }) {
  const ate = e.ate ?? e.de + DURA.poeira;
  if (f < e.de || f >= ate) return null;
  const u = prog(f, e.de, ate);
  const size = e.tamanho ?? 24;
  const x = e.x ?? p.x;
  const y = e.y ?? p.pe;
  const cor = e.cores?.[0] ?? p.cores[1] ?? p.cores[0];

  return (
    <>
      {[-1, -0.4, 0.4, 1].map((k, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x + k * (p.altura * 0.1 + p.altura * 0.14 * easeOut(u)) - size / 2,
            top: y - 8 - 10 * easeOut(u) - size / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            background: cor,
            opacity: 0.35 * (1 - u),
            transform: `scale(${0.5 + 0.8 * easeOut(u)})`,
          }}
        />
      ))}
    </>
  );
}

/** A heart that pops, rises and fades. */
function Coracao({ e, f, p }: { e: Efeito; f: number; p: Palco }) {
  const ate = e.ate ?? e.de + DURA.coracao;
  if (f < e.de || f >= ate) return null;
  const u = prog(f, e.de, ate);
  const pop = u < 0.18 ? easeOut(u / 0.18) * 1.25 : 1.25 - 0.25 * easeOut((u - 0.18) / 0.2);
  const op = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
  const size = e.tamanho ?? 56;
  const x = e.x ?? p.x - p.altura * 0.4;
  const y = e.y ?? p.pe - p.altura * 0.75;

  return (
    <svg
      viewBox="0 0 24 24"
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2 - 70 * easeOut(u),
        width: size,
        height: size,
        transform: `scale(${pop}) rotate(${-12 + 18 * u}deg)`,
        opacity: op,
      }}
    >
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={e.cores?.[0] ?? "#ff4d6d"}
      />
    </svg>
  );
}

/** Four-point twinkles around the character, each lighting up and going out inside the stretch. */
function Brilhos({ e, f, p }: { e: Efeito; f: number; p: Palco }) {
  const ate = e.ate ?? e.de + DURA.brilhos;
  if (f < e.de || f >= ate) return null;
  const n = e.quantos ?? 3;
  const size = e.tamanho ?? 40;
  const cores = e.cores?.length ? e.cores : p.cores;
  const u = prog(f, e.de, ate);

  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = Math.PI + (i + 0.5) * (Math.PI / n);
        const x = inside(p.x + Math.cos(a) * p.altura * 0.62, p.lado);
        const y = inside(p.pe - p.altura * 0.5 + Math.sin(a) * p.altura * 0.6, p.lado);
        // each one twinkles once, shifted, and is out at the stretch's ends
        const k = Math.max(0, Math.sin(Math.PI * clamp01(u * 1.6 - i * (0.6 / Math.max(1, n - 1)))));
        const s = k * k;
        return (
          <svg
            key={i}
            viewBox="-10 -10 20 20"
            style={{
              position: "absolute",
              left: x - size / 2,
              top: y - size / 2,
              width: size,
              height: size,
              transform: `scale(${s}) rotate(${u * 90}deg)`,
              opacity: s,
            }}
          >
            <path d="M0 -10 C1 -2 2 -1 10 0 C2 1 1 2 0 10 C-1 2 -2 1 -10 0 C-2 -1 -1 -2 0 -10Z" fill={cores[i % cores.length]} />
            <path d="M0 -5 C0.6 -1 1 -0.6 5 0 C1 0.6 0.6 1 0 5 C-0.6 1 -1 0.6 -5 0 C-1 -0.6 -0.6 -1 0 -5Z" fill="#ffffff" />
          </svg>
        );
      })}
    </>
  );
}

const DRAW = { confete: Confete, tracos: Tracos, poeira: Poeira, coracao: Coracao, brilhos: Brilhos };

export const Efeitos: React.FC<{ efeitos: Efeito[]; f: number; palco: Palco; frente: boolean }> = ({
  efeitos,
  f,
  palco,
  frente,
}) => (
  <>
    {efeitos
      // a heart and twinkles show in front by default; confetti, lines and dust stay behind
      .filter((e) => (e.frente ?? (e.tipo === "coracao" || e.tipo === "brilhos")) === frente)
      .map((e, i) => {
        const Draw = DRAW[e.tipo];
        return Draw ? <Draw key={i} e={e} f={f} p={palco} /> : null;
      })}
  </>
);
