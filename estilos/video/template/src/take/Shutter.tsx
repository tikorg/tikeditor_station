import React from "react";
import { AbsoluteFill, Freeze, useCurrentFrame } from "remotion";

/* Two pictures in one, `k`/255 of the first and the rest of the second. The browser keeps 8 bits a colour and
   rounds each part: with these two weights the two roundings always add back to the colour itself, whatever it is
   (round(c·k/255) + round(c·(255−k)/255) = c). So the average goes two by two, all the way down. Ten parts of
   1/10 summed at once (`CameraMotionBlur`) were up to 5 levels off, 9 between neighbour colours: a soft gradient
   under a moving camera came out as coloured rings (2026-12-21). */
const parte = (k: number): React.CSSProperties => ({ mixBlendMode: "plus-lighter", filter: `opacity(${k / 255})` });

const Media: React.FC<{ quadros: number[]; children: React.ReactNode }> = ({ quadros, children }) => {
  if (quadros.length === 1) return <Freeze frame={quadros[0]}>{children}</Freeze>;
  const meio = Math.floor(quadros.length / 2);
  const k = Math.round((255 * meio) / quadros.length);
  return (
    <>
      <AbsoluteFill style={parte(k)}>
        <Media quadros={quadros.slice(0, meio)}>{children}</Media>
      </AbsoluteFill>
      <AbsoluteFill style={parte(255 - k)}>
        <Media quadros={quadros.slice(meio)}>{children}</Media>
      </AbsoluteFill>
    </>
  );
};

/** The instants of one frame's open shutter, the same as `CameraMotionBlur`'s (fewer in the first frames, never under 0). */
export const quadrosDoObturador = (quadro: number, angle: number, samples: number): number[] => {
  const aberto = angle / 360;
  const volta = aberto * samples;
  const cabe = Math.min(1, Math.max(0, (quadro - volta) / volta + 1));
  const n = Math.max(1, Math.round(cabe * samples));
  return Array.from({ length: n }, (_, i) => quadro + 1 - aberto * ((i + 1) / n));
};

/* Real shutter blur for everything inside: each frame is `samples` renders
   spread over the open shutter and averaged. Children must read the time
   with useCurrentFrame() themselves (a frame passed in as a prop from
   outside would be the same in every sample). 180° = film look; lower it
   for moves that must stay readable. */
export const Shutter: React.FC<{ angle?: number; samples?: number; children: React.ReactNode }> = ({ angle = 180, samples = 10, children }) => {
  const quadro = useCurrentFrame();
  if (samples <= 1 || angle <= 0) return <>{children}</>;
  return (
    <AbsoluteFill style={{ isolation: "isolate" }}>
      <Media quadros={quadrosDoObturador(quadro, angle, samples)}>{children}</Media>
    </AbsoluteFill>
  );
};
