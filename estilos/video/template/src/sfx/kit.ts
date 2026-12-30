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
  /* (2026-12-26, CONTRATO_PEDIDOS 233, owner: "a questão é termos mais opções na hora de editar, até pros vídeos
     não parecerem iguais") the options, made by scripts/sfx_opcoes.py: real objects from Mixkit (LICENSE-mixkit.txt),
     interface, air, low end and digital from the SFX Kit (LICENSE-sfxkit.txt, CC0) or synthesised here. MP3: the kit
     goes whole with every order's bundle. Which is for what: referencias/som.md. */
  "camera-hard": { file: "sfx/camera-hard.mp3", gain: 0.602, lead: 0.028 },
  "camera-lens": { file: "sfx/camera-lens.mp3", gain: 0.672, lead: 0.014 },
  "camera-phone": { file: "sfx/camera-phone.mp3", gain: 0.529, lead: 0.296 },
  "camera-classic": { file: "sfx/camera-classic.mp3", gain: 0.43, lead: 0.054 },
  "camera-long": { file: "sfx/camera-long.mp3", gain: 0.476, lead: 0.006 },
  "camera-old": { file: "sfx/camera-old.mp3", gain: 0.9, lead: 0.068 },
  "camera-focus": { file: "sfx/camera-focus.mp3", gain: 0.511, lead: 0.425 },
  "drum-deep": { file: "sfx/drum-deep.mp3", gain: 0.371, lead: 0.016 },
  "drum-low": { file: "sfx/drum-low.mp3", gain: 0.329, lead: 0.018 },
  "drum-hit": { file: "sfx/drum-hit.mp3", gain: 0.525, lead: 0.01 },
  "trailer-cool": { file: "sfx/trailer-cool.mp3", gain: 0.21, lead: 0.048 },
  "trailer-epic": { file: "sfx/trailer-epic.mp3", gain: 0.239, lead: 1.975 },
  "trailer-thunder": { file: "sfx/trailer-thunder.mp3", gain: 0.241, lead: 0.325 },
  "trailer-reverse": { file: "sfx/trailer-reverse.mp3", gain: 0.184, lead: 0.02 },
  "drum-hall": { file: "sfx/drum-hall.mp3", gain: 0.209, lead: 0 },
  "boom-hall": { file: "sfx/boom-hall.mp3", gain: 0.349, lead: 0.018 },
  "cine-boom": { file: "sfx/cine-boom.mp3", gain: 0.207, lead: 0.004 },
  "bass-short": { file: "sfx/bass-short.mp3", gain: 0.352, lead: 0.024 },
  "bass-future": { file: "sfx/bass-future.mp3", gain: 0.231, lead: 0.122 },
  "bass-drum": { file: "sfx/bass-drum.mp3", gain: 0.277, lead: 0.016 },
  "bass-knock": { file: "sfx/bass-knock.mp3", gain: 0.297, lead: 1.625 },
  "bass-808": { file: "sfx/bass-808.mp3", gain: 0.144, lead: 0 },
  "boom-drop": { file: "sfx/boom-drop.mp3", gain: 0.201, lead: 0.008 },
  "bass-dive": { file: "sfx/bass-dive.mp3", gain: 0.206, lead: 0.012 },
  "bass-split": { file: "sfx/bass-split.mp3", gain: 0.238, lead: 0.022 },
  "bass-hit": { file: "sfx/bass-hit.mp3", gain: 0.265, lead: 0.022 },
  "boom-blast": { file: "sfx/boom-blast.mp3", gain: 0.177, lead: 0.156 },
  "boom-far": { file: "sfx/boom-far.mp3", gain: 0.115, lead: 0.025 },
  "boom-shock": { file: "sfx/boom-shock.mp3", gain: 0.243, lead: 2.975 },
  "thunder-near": { file: "sfx/thunder-near.mp3", gain: 0.278, lead: 0.516 },
  "thunder-far": { file: "sfx/thunder-far.mp3", gain: 0.183, lead: 2.125 },
  "riser-trailer": { file: "sfx/riser-trailer.mp3", gain: 0.166, lead: 1.475 },
  "riser-synth": { file: "sfx/riser-synth.mp3", gain: 0.112, lead: 0.0 },
  "riser-short": { file: "sfx/riser-short.mp3", gain: 0.11, lead: 1.978 },
  "riser-long": { file: "sfx/riser-long.mp3", gain: 0.104, lead: 3.977 },
  "whoosh-reverse": { file: "sfx/whoosh-reverse.mp3", gain: 0.246, lead: 1.165 },
  "riser-sharp": { file: "sfx/riser-sharp.mp3", gain: 0.154, lead: 0.85 },
  "whoosh-air": { file: "sfx/whoosh-air.mp3", gain: 0.34, lead: 0.625 },
  "whoosh-cut": { file: "sfx/whoosh-cut.mp3", gain: 0.436, lead: 0.425 },
  "whoosh-arrow": { file: "sfx/whoosh-arrow.mp3", gain: 0.9, lead: 0.175 },
  "whoosh-tunnel": { file: "sfx/whoosh-tunnel.mp3", gain: 0.203, lead: 0.875 },
  "whoosh-wide": { file: "sfx/whoosh-wide.mp3", gain: 0.221, lead: 0.975 },
  "whoosh-firm": { file: "sfx/whoosh-firm.mp3", gain: 0.61, lead: 0.201 },
  "whoosh-smooth": { file: "sfx/whoosh-smooth.mp3", gain: 0.334, lead: 0.229 },
  "whoosh-quick": { file: "sfx/whoosh-quick.mp3", gain: 0.499, lead: 0.096 },
  "whoosh-deep": { file: "sfx/whoosh-deep.mp3", gain: 0.28, lead: 0.384 },
  "fire-short": { file: "sfx/fire-short.mp3", gain: 0.192, lead: 0.525 },
  "fire-wave": { file: "sfx/fire-wave.mp3", gain: 0.198, lead: 0.825 },
  "fire-match": { file: "sfx/fire-match.mp3", gain: 0.848, lead: 0.01 },
  flame: { file: "sfx/flame.mp3", gain: 0.414, lead: 1.57 },
  "glitch-break": { file: "sfx/glitch-break.mp3", gain: 0.9, lead: 0.008 },
  "glitch-static": { file: "sfx/glitch-static.mp3", gain: 0.816, lead: 0.14 },
  "robot-sweep": { file: "sfx/robot-sweep.mp3", gain: 0.509, lead: 0.204 },
  scan: { file: "sfx/scan.mp3", gain: 0.244, lead: 0.0 },
  data: { file: "sfx/data.mp3", gain: 0.561, lead: 0.0 },
  "power-up": { file: "sfx/power-up.mp3", gain: 0.649, lead: 0.0 },
  "power-down": { file: "sfx/power-down.mp3", gain: 0.74, lead: 0.0 },
  static: { file: "sfx/static.mp3", gain: 0.573, lead: 0.0 },
  cyber: { file: "sfx/cyber.mp3", gain: 0.516, lead: 0.02 },
  overload: { file: "sfx/overload.mp3", gain: 0.645, lead: 0.02 },
  "ripple-1": { file: "sfx/ripple-1.mp3", gain: 0.192, lead: 0.02 },
  "ripple-2": { file: "sfx/ripple-2.mp3", gain: 0.232, lead: 0.02 },
  "ripple-3": { file: "sfx/ripple-3.mp3", gain: 0.19, lead: 0.03 },
  "warp-1": { file: "sfx/warp-1.mp3", gain: 0.215, lead: 0.896 },
  "warp-2": { file: "sfx/warp-2.mp3", gain: 0.22, lead: 0.02 },
  grains: { file: "sfx/grains.mp3", gain: 0.196, lead: 0.04 },
  futuristic: { file: "sfx/futuristic.mp3", gain: 0.058, lead: 0.002 },
  "notify-tone": { file: "sfx/notify-tone.mp3", gain: 0.184, lead: 0.004 },
  "notify-bright": { file: "sfx/notify-bright.mp3", gain: 0.134, lead: 0.036 },
  "win-game": { file: "sfx/win-game.mp3", gain: 0.302, lead: 0.002 },
  "win-short": { file: "sfx/win-short.mp3", gain: 0.253, lead: 0 },
  "win-soft": { file: "sfx/win-soft.mp3", gain: 0.331, lead: 0.252 },
  "win-bell": { file: "sfx/win-bell.mp3", gain: 0.329, lead: 0.062 },
  "notify-message": { file: "sfx/notify-message.mp3", gain: 0.137, lead: 0.041 },
  "success-clear": { file: "sfx/success-clear.mp3", gain: 0.316, lead: 0 },
  "confirm-tone": { file: "sfx/confirm-tone.mp3", gain: 0.392, lead: 0.012 },
  "wrong-buzz": { file: "sfx/wrong-buzz.mp3", gain: 0.116, lead: 0.022 },
  "wrong-electric": { file: "sfx/wrong-electric.mp3", gain: 0.191, lead: 0.024 },
  "wrong-long": { file: "sfx/wrong-long.mp3", gain: 0.139, lead: 0.024 },
  "pop-long": { file: "sfx/pop-long.mp3", gain: 0.29, lead: 0.022 },
  "pop-hard": { file: "sfx/pop-hard.mp3", gain: 0.269, lead: 0.036 },
  "pop-dry": { file: "sfx/pop-dry.mp3", gain: 0.197, lead: 0.018 },
  "pop-balloon": { file: "sfx/pop-balloon.mp3", gain: 0.45, lead: 0 },
  "pop-tiny": { file: "sfx/pop-tiny.mp3", gain: 0.212, lead: 0.01 },
  "click-switch": { file: "sfx/click-switch.mp3", gain: 0.267, lead: 0 },
  "click-typewriter": { file: "sfx/click-typewriter.mp3", gain: 0.376, lead: 0.006 },
  typing: { file: "sfx/typing.mp3", gain: 0.659, lead: 0.0 },
  "typing-laptop": { file: "sfx/typing-laptop.mp3", gain: 0.278, lead: 0.0 },
  typewriter: { file: "sfx/typewriter.mp3", gain: 0.359, lead: 0.0 },
  "key-single": { file: "sfx/key-single.mp3", gain: 0.27, lead: 0 },
  "key-laptop": { file: "sfx/key-laptop.mp3", gain: 0.201, lead: 0.026 },
  "light-pull": { file: "sfx/light-pull.mp3", gain: 0.384, lead: 0.124 },
  hover: { file: "sfx/hover.mp3", gain: 0.177, lead: 0.009 },
  "clink-wine": { file: "sfx/clink-wine.mp3", gain: 0.9, lead: 0.004 },
  "clink-toast": { file: "sfx/clink-toast.mp3", gain: 0.9, lead: 0.002 },
  "clink-soft": { file: "sfx/clink-soft.mp3", gain: 0.771, lead: 0.008 },
  shimmer: { file: "sfx/shimmer.mp3", gain: 0.31, lead: 0.02 },
  "glass-reverse": { file: "sfx/glass-reverse.mp3", gain: 0.339, lead: 1.5 },
  "coins-ring": { file: "sfx/coins-ring.mp3", gain: 0.9, lead: 0.178 },
  "coins-handle": { file: "sfx/coins-handle.mp3", gain: 0.9, lead: 0.084 },
  "coins-bag": { file: "sfx/coins-bag.mp3", gain: 0.9, lead: 0 },
  "coins-drop": { file: "sfx/coins-drop.mp3", gain: 0.9, lead: 0.008 },
  "paper-slide": { file: "sfx/paper-slide.mp3", gain: 0.399, lead: 0.314 },
  "paper-crinkle": { file: "sfx/paper-crinkle.mp3", gain: 0.678, lead: 0.2 },
  "page-book": { file: "sfx/page-book.mp3", gain: 0.191, lead: 0.32 },
  "write-sign": { file: "sfx/write-sign.mp3", gain: 0.138, lead: 0.0 },
  "write-scribble": { file: "sfx/write-scribble.mp3", gain: 0.177, lead: 0.0 },
  "clock-tick": { file: "sfx/clock-tick.mp3", gain: 0.457, lead: 0.772 },
  "countdown-beeps": { file: "sfx/countdown-beeps.mp3", gain: 0.109, lead: 0.0 },
  "countdown-simple": { file: "sfx/countdown-simple.mp3", gain: 0.273, lead: 0.0 },
  "countdown-go": { file: "sfx/countdown-go.mp3", gain: 0.072, lead: 0.0 },
  "applause-end": { file: "sfx/applause-end.mp3", gain: 0.24, lead: 0.0 },
  "applause-strong": { file: "sfx/applause-strong.mp3", gain: 0.465, lead: 0.0 },
  "applause-soft": { file: "sfx/applause-soft.mp3", gain: 0.201, lead: 0.0 },
  "applause-small": { file: "sfx/applause-small.mp3", gain: 0.682, lead: 0.0 },
  "drumroll-long": { file: "sfx/drumroll-long.mp3", gain: 0.26, lead: 3.025 },
  "drum-joke": { file: "sfx/drum-joke.mp3", gain: 0.232, lead: 0.0 },
  "fireworks-many": { file: "sfx/fireworks-many.mp3", gain: 0.255, lead: 0.0 },
  "fireworks-one": { file: "sfx/fireworks-one.mp3", gain: 0.278, lead: 0.0 },
  "door-knock": { file: "sfx/door-knock.mp3", gain: 0.211, lead: 0.0 },
  "door-slam": { file: "sfx/door-slam.mp3", gain: 0.102, lead: 0.312 },
  "door-shut": { file: "sfx/door-shut.mp3", gain: 0.218, lead: 0.062 },
  "bell-home": { file: "sfx/bell-home.mp3", gain: 0.15, lead: 0.0 },
  "bell-press": { file: "sfx/bell-press.mp3", gain: 0.157, lead: 0.0 },
  "bell-store": { file: "sfx/bell-store.mp3", gain: 0.208, lead: 0.59 },
  "phone-old": { file: "sfx/phone-old.mp3", gain: 0.093, lead: 0.0 },
  "phone-office": { file: "sfx/phone-office.mp3", gain: 0.11, lead: 0.0 },
  "key-lock": { file: "sfx/key-lock.mp3", gain: 0.185, lead: 0.0 },
  "key-shop": { file: "sfx/key-shop.mp3", gain: 0.245, lead: 0.0 },
  "spring-hit": { file: "sfx/spring-hit.mp3", gain: 0.069, lead: 0.008 },
  "spring-cartoon": { file: "sfx/spring-cartoon.mp3", gain: 0.094, lead: 0.006 },
  "spring-metal": { file: "sfx/spring-metal.mp3", gain: 0.115, lead: 0.014 },
  splash: { file: "sfx/splash.mp3", gain: 0.321, lead: 0.276 },
  "splash-jump": { file: "sfx/splash-jump.mp3", gain: 0.24, lead: 0.352 },
  /* (2026-12-27, CONTRATO_PEDIDOS 248) os sons da letra: cada jeito de uma palavra chegar tem o dele. Sintetizados em
     scripts/sfx_letras.py, medidos no mp3 por scripts/sfx_letras_kit.py */
  "type-short": { file: "sfx/type-short.mp3", gain: 0.07, lead: 0.002 },
  "type-enter": { file: "sfx/type-enter.mp3", gain: 0.072, lead: 0.01 },
  "type-pop": { file: "sfx/type-pop.mp3", gain: 0.151, lead: 0.01 },
  "text-slam": { file: "sfx/text-slam.mp3", gain: 0.363, lead: 0.005 },
  "word-thump-1": { file: "sfx/word-thump-1.mp3", gain: 0.292, lead: 0.005 },
  "word-thump-2": { file: "sfx/word-thump-2.mp3", gain: 0.299, lead: 0.005 },
  "swish-1": { file: "sfx/swish-1.mp3", gain: 0.272, lead: 0.154 },
  "swish-2": { file: "sfx/swish-2.mp3", gain: 0.245, lead: 0.128 },
  "swish-swipe": { file: "sfx/swish-swipe.mp3", gain: 0.333, lead: 0.132 },
  "swish-silk": { file: "sfx/swish-silk.mp3", gain: 0.173, lead: 0.336 },
  "letter-ticks": { file: "sfx/letter-ticks.mp3", gain: 0.056, lead: 0.002 },
  "point-ding": { file: "sfx/point-ding.mp3", gain: 0.053, lead: 0.003 },
  "glitch-burst": { file: "sfx/glitch-burst.mp3", gain: 0.417, lead: 0.002 },
  "glitch-stutter": { file: "sfx/glitch-stutter.mp3", gain: 0.44, lead: 0.002 },
  "glitch-zap": { file: "sfx/glitch-zap.mp3", gain: 0.685, lead: 0.003 },
  "write-marker": { file: "sfx/write-marker.mp3", gain: 0.118, lead: 0.02 },
  "write-tick": { file: "sfx/write-tick.mp3", gain: 0.218, lead: 0.113 },
  "sparkle-high": { file: "sfx/sparkle-high.mp3", gain: 0.33, lead: 0.215 },
  "typewriter-line": { file: "sfx/typewriter-line.mp3", gain: 0.095, lead: 0.02 },
  "typewriter-key": { file: "sfx/typewriter-key.mp3", gain: 0.145, lead: 0.02 },
  "typewriter-bell": { file: "sfx/typewriter-bell.mp3", gain: 0.062, lead: 0.002 },
  "typewriter-return": { file: "sfx/typewriter-return.mp3", gain: 0.071, lead: 0.34 },
  "riser-noise": { file: "sfx/riser-noise.mp3", gain: 0.117, lead: 1.99 },
  "boom-title": { file: "sfx/boom-title.mp3", gain: 0.247, lead: 0.006 },
  "logo-bloom": { file: "sfx/logo-bloom.mp3", gain: 0.236, lead: 0.34 },
  "ui-pop": { file: "sfx/ui-pop.mp3", gain: 0.138, lead: 0.012 },
  /* (2026-12-29, CONTRATO_PEDIDOS 257) the end of the hook (scripts/sfx_gancho.py, synthesised): `t` is the picture's
     CUT; the sound grows for 2.9 s under the speech, stops dry 30 ms before it and leaves a big room's echo. Its gain
     is the owner's mix: 2.5 dB under the voice at its height. */
  "hook-cut": { file: "sfx/hook-cut.mp3", gain: 0.243, lead: 2.93 },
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