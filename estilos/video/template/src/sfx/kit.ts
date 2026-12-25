/* The sound kit: one short sound per kind of event, all in the same dry
   "interface" family so the mix reads as one room. Files live in
   public/sfx (CC0, see LICENSE-kenney.txt; the whooshes are synthesised).

   gain = default volume under a voice at about -22 LUFS. Every file peaks at
          -3 dBFS (scripts/build_sfx.py), so gain alone sets the level:
          pop/bubble/chip land around -14 dBFS, knock/notify -12, stamp -10,
          tick/key -20.
   lead = seconds from the start of the file to its hit: <Sfx> starts the
          file that much earlier, so an event's `t` is the moment you hear it.

   `key` is the computer keyboard (2026-11-17, the owner's pick by ear: version E of
   `editor_build/rascunhos/lancamento/teste_som`, "o som de teclado do E foi o melhor de todos"): 24 real
   keystrokes (Mixkit 1389, `public/sfx/keys`, LICENSE-mixkit.txt: only inside a video, never loose) with a
   light room baked in, one per event by `keyChoices`. It was Kenney's 31 ms tick, the same file every time,
   which the owner heard as fitting a phone's keyboard: `sfx/key.wav` stays here for the day something types
   on a phone. At 0.11 the keys sound as loud as the old tick at 0.14 (they are longer). */
export const KIT = {
  /* (2026-12-11, owner: "os efeitos sonoros usados, quero todos eles disponíveis no nosso editor e como
     principais tbm") the main sounds: the kit of the Clínica Exemplo agenda tutorial (YouTube, 2026-12-10), measured
     on three Claude product videos and made by scripts/sfx_tutorial.py (the click a Mixkit click reshaped,
     LICENSE-mixkit.txt; the rest synthesised). Gains and leads are the tutorial's own: its voice sat at
     -22.1 LUFS, the level the gains above are set for. The cards' clicks, cuts, arrivals and lit items play
     these first (the screens' `sons`, `sons_da_tela.ts`); the older sounds stay for what has no match here.
     `click`: a press and its release 124 ms later; `air-*`: a soft swell of air, `t` its middle (zoom cut,
     a sheet or picture sliding, a big move); `bloop`: something lands; `blip-1..3`: a mark lights (low, mid,
     high: a list takes them in turn); `detent-1..3`: the tick of a drag or a counter. */
  /** (2026-12-12, CONTRATO_PEDIDOS 173) two clean ticks, the press on 2 ms and the release on 126 ms (the tutorial's
      `click3`, measured against Claude's); the first cut played four (the Mixkit click's own bounce, twice) */
  click: { file: "sfx/click.wav", gain: 0.25, lead: 0.002 },
  "air-short": { file: "sfx/air-short.wav", gain: 0.028, lead: 0.2 },
  air: { file: "sfx/air.wav", gain: 0.028, lead: 0.28 },
  "air-long": { file: "sfx/air-long.wav", gain: 0.028, lead: 0.55 },
  bloop: { file: "sfx/bloop.wav", gain: 0.28, lead: 0.005 },
  "blip-1": { file: "sfx/blip-1.wav", gain: 0.2, lead: 0.005 },
  "blip-2": { file: "sfx/blip-2.wav", gain: 0.2, lead: 0.005 },
  "blip-3": { file: "sfx/blip-3.wav", gain: 0.2, lead: 0.005 },
  "detent-1": { file: "sfx/detent-1.wav", gain: 0.09, lead: 0.0004 },
  "detent-2": { file: "sfx/detent-2.wav", gain: 0.09, lead: 0.0004 },
  "detent-3": { file: "sfx/detent-3.wav", gain: 0.09, lead: 0.0004 },
  /** (2026-12-12, CONTRATO_PEDIDOS 169) a click's burst of particles: a tick on `t`, then a high shimmer
      (~0.3 s), the short agenda tutorial's own gain; not the older `sparkle` below */
  "sparkle-click": { file: "sfx/sparkle-click.wav", gain: 0.16, lead: 0.001 },
  /* (2026-12-25, CONTRATO_PEDIDOS 227, owner: "podem entrar em principais") the brand film's sounds, synthesised by
     scripts/sfx_motion.py, each as loud as its neighbour above or below. `glass`: something lights; `drop`: a piece
     falls in its place (`drop-low`, a heavier one); `note`: a tuned tick, a run of pieces; `glide`: the camera or a
     shape crosses (`t` its loudest point); `climb`: a thin tone rising INTO `t`, where it stops dry; `implode`:
     everything sucked into a point, closed on `t`; `sub`: the deep hit of a reveal; `thud`: a soft landing;
     `glitter`: a rain of tiny bells; `lock`: a piece clicks in; `lens`: a camera's two blades. */
  "glass-1": { file: "sfx/glass-1.wav", gain: 0.064, lead: 0.002 },
  "glass-2": { file: "sfx/glass-2.wav", gain: 0.066, lead: 0.002 },
  "glass-3": { file: "sfx/glass-3.wav", gain: 0.065, lead: 0.002 },
  "drop-1": { file: "sfx/drop-1.wav", gain: 0.147, lead: 0.004 },
  "drop-2": { file: "sfx/drop-2.wav", gain: 0.144, lead: 0.004 },
  "drop-3": { file: "sfx/drop-3.wav", gain: 0.138, lead: 0.004 },
  "drop-low": { file: "sfx/drop-low.wav", gain: 0.156, lead: 0.004 },
  "note-1": { file: "sfx/note-1.wav", gain: 0.043, lead: 0.001 },
  "note-2": { file: "sfx/note-2.wav", gain: 0.036, lead: 0.001 },
  "note-3": { file: "sfx/note-3.wav", gain: 0.037, lead: 0.001 },
  glide: { file: "sfx/glide.wav", gain: 0.252, lead: 0.592 },
  "glide-short": { file: "sfx/glide-short.wav", gain: 0.284, lead: 0.281 },
  climb: { file: "sfx/climb.wav", gain: 0.099, lead: 0.445 },
  implode: { file: "sfx/implode.wav", gain: 0.349, lead: 0.735 },
  sub: { file: "sfx/sub.wav", gain: 0.163, lead: 0.03 },
  thud: { file: "sfx/thud.wav", gain: 0.109, lead: 0.012 },
  glitter: { file: "sfx/glitter.wav", gain: 0.314, lead: 0.02 },
  lock: { file: "sfx/lock.wav", gain: 0.471, lead: 0.001 },
  lens: { file: "sfx/lens.wav", gain: 0.634, lead: 0.001 },
  pop: { file: "sfx/pop.wav", gain: 0.3, lead: 0 },
  bubble: { file: "sfx/bubble.wav", gain: 0.28, lead: 0 },
  chip: { file: "sfx/chip.wav", gain: 0.22, lead: 0 },
  tap: { file: "sfx/tap.wav", gain: 0.31, lead: 0.03 },
  key: { file: "sfx/keys/ai-00.wav", gain: 0.11, lead: 0 },
  tick: { file: "sfx/tick.wav", gain: 0.14, lead: 0 },
  notify: { file: "sfx/notify.wav", gain: 0.36, lead: 0 },
  success: { file: "sfx/success.wav", gain: 0.3, lead: 0 },
  done: { file: "sfx/done.wav", gain: 0.25, lead: 0.16 },
  /** a riser: `t` is where it STARTS; it peaks 0.37 s later (RISE_LENGTH) */
  rise: { file: "sfx/rise.wav", gain: 0.2, lead: 0 },
  open: { file: "sfx/open.wav", gain: 0.2, lead: 0.27 },
  switch: { file: "sfx/switch.wav", gain: 0.25, lead: 0 },
  knock: { file: "sfx/knock.wav", gain: 0.35, lead: 0 },
  stamp: { file: "sfx/stamp.wav", gain: 0.45, lead: 0.02 },
  /** whooshes: `t` is the loudest point, the middle of the move */
  whoosh: { file: "sfx/whoosh.wav", gain: 0.4, lead: 0.24 },
  "whoosh-soft": { file: "sfx/whoosh-soft.wav", gain: 0.29, lead: 0.15 },
  "swish-out": { file: "sfx/swish-out.wav", gain: 0.33, lead: 0.1 },
  /* (2026-11-18, owner: "temos que ver um padrão ai de fogo queimando pra ter como opção na hora de colocar um
     efeito sonoro … Quanto mais efeitos melhor") stretches of Mixkit sounds (LICENSE-mixkit.txt: only inside a
     video, never loose), made by scripts/sfx_mixkit.py: the full-quality WAV cut and faded, its peak at -3 dBFS,
     its gain putting its loudest 400 ms where the sounds above sit, `lead` its first loud point (a swell: its
     loudest point; `fire` peaks on the film burn's cut) */
  fire: { file: "sfx/fire.wav", gain: 0.2, lead: 0.33 },
  sparkle: { file: "sfx/sparkle.wav", gain: 0.35, lead: 0.1 },
  impact: { file: "sfx/impact.wav", gain: 0.21, lead: 0.42 },
  shutter: { file: "sfx/shutter.wav", gain: 0.6, lead: 0.11 },
  coins: { file: "sfx/coins.wav", gain: 0.5, lead: 0.08 },
  wrong: { file: "sfx/wrong.wav", gain: 0.09, lead: 0.01 },
  heartbeat: { file: "sfx/heartbeat.wav", gain: 0.18, lead: 0.02 },
  clock: { file: "sfx/clock.wav", gain: 0.38, lead: 0.08 },
  paper: { file: "sfx/paper.wav", gain: 0.6, lead: 0.14 },
  write: { file: "sfx/write.wav", gain: 0.18, lead: 0.02 },
  applause: { file: "sfx/applause.wav", gain: 0.18, lead: 0.73 },
  /* (2026-11-19, the Cliente B reels: "Podemos ter todos") the passages' families, the hit of each Mixkit file
     (scripts/sfx_mixkit.py, the same cut and level): the `apagao`'s low wide puff while the picture goes dark
     (`puff`, `swoosh`, `crackle`) and the new `queimado`'s short click as it heats up (`shutter` above, `snap`,
     `air-hit`). A passage plays one of its family by its order in the piece: two burns in a row sound different. */
  puff: { file: "sfx/puff.wav", gain: 0.4, lead: 0.17 },
  swoosh: { file: "sfx/swoosh.wav", gain: 0.43, lead: 0.12 },
  crackle: { file: "sfx/crackle.wav", gain: 0.39, lead: 0.17 },
  snap: { file: "sfx/snap.wav", gain: 0.45, lead: 0.05 },
  "air-hit": { file: "sfx/air-hit.wav", gain: 0.6, lead: 0.09 },
  /* (2026-12-22, owner: "esse barulho que rola quando ta próximo de fazer um corte … vejo muita gente usando em vídeos
     de reels de alta conversão") the breath that comes BEFORE a cut: air that opens and grows for half a second (a
     quarter, `swell-short`) and bursts on the cut with a low touch. Synthesised here (scripts/sfx_sopro.py), no
     sample. `t` is the cut: the file starts `lead` before it. */
  swell: { file: "sfx/swell.wav", gain: 0.24, lead: 0.466 },
  "swell-short": { file: "sfx/swell-short.wav", gain: 0.2, lead: 0.262 },
} as const;

export type SfxKind = keyof typeof KIT;

/** From the start of `rise` to its peak, in seconds. */
export const RISE_LENGTH = 0.37;

export type SfxEvent = {
  /** seconds: the moment the sound should be heard */
  t: number;
  kind: SfxKind;
  /** overrides the kit's default gain */
  gain?: number;
  /** what it is on (for the score table; not used in the render) */
  on?: string;
};

/** Sorts a score and fails loudly when two sounds would start closer than `minGap` seconds. */
export const score = (events: SfxEvent[], minGap = 0.04): SfxEvent[] => {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    if (b.t - KIT[b.kind].lead - (a.t - KIT[a.kind].lead) < minGap - 1e-6) {
      throw new Error(`sfx: "${a.kind}" at ${a.t.toFixed(2)}s and "${b.kind}" at ${b.t.toFixed(2)}s start less than ${minGap * 1000} ms apart`);
    }
  }
  return sorted;
};

/** The computer keyboard's 24 keystrokes (see the note on top). */
export const KEYS = Array.from({ length: 24 }, (_, i) => `sfx/keys/ai-${String(i).padStart(2, "0")}.wav`);

/** A 32-bit mix of an integer (murmur3's finalizer): the same number, the same answer, on every machine. */
const mix = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
};

/**
 * For each `key` event of a score (null for the others): which keystroke and how much louder or softer
 * (±1.5 dB). A pure function of the events' times and order, never `Math.random`: the editor's player and
 * the render choose the same; two keys in a row are never the same file.
 */
export const keyChoices = (events: readonly SfxEvent[]) => {
  let last = -1;
  return events.map(e => {
    if (e.kind !== "key") return null;
    const ms = Math.round(e.t * 1000);
    let i = mix(ms) % KEYS.length;
    if (i === last) i = (i + 1) % KEYS.length;
    last = i;
    const db = ((mix(ms + 7919) % 31) - 15) / 10;
    return { file: KEYS[i], factor: Math.pow(10, db / 20) };
  });
};