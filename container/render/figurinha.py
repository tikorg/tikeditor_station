# The WhatsApp sticker of a `saida: gif` piece (WP3c, 2026-11-11; the `webp` of the old
# container/render/animacao.py, with its ladder): the loop's transparent PNG frames → one animated WebP,
# 512×512, at most 500.000 bytes. Run by the render engine for the file the customer downloads
# (remotion.mjs, `--saida <file.webp>`) and by `frame --peca <id> --figurinha` for the answer alone (no
# `--saida`: nothing is kept): the same frames (Chrome's own 512), the same ladder, so the test's number
# IS the file's.
#
#   python3 figurinha.py --quadros <dir> --fps 30 [--saida <file.webp>] [--lado 512] [--bytes 500000]
#
# The ladder: the first rung that fits wins. A rung is (frame step, colour quality, alpha quality). The
# step counts frames of the OLD engine's 25 fps, so a rung shows the same number of frames per second as
# it always did (step 2 = 12,5 a second, 3 = 8,3, 4 = 6,25): the frames are picked BY TIME out of the
# piece's 30 a second (`pick`), each shown until the next one's own instant (67 or 100 ms: the gesture
# keeps its timing). Picking one in two of 30 (15 a second) put 20% more frames in the same 500 KB and
# the same loop came down the ladder (the WP9 proof, 2026-11-11: "comemorar" 45 frames at quality 65 →
# 54 at quality 40). A step above 2 is "picotada": it fits, but it shows.
#
# WhatsApp's rule (github.com/WhatsApp/stickers): 512×512, ≤ 500 KB, ≤ 10 s, and the first frame says it
# all (the chat stops on it).
#
# Pillow and not ffmpeg: libwebp_anim keeps the alpha lossless, and a 3 s loop of a whole body breathing
# (every frame changes) does not fit 500 KB that way; libwebp with a LOSSY alpha (`alpha_quality`,
# Pillow ≥ 11) fits at quality 50. An older Pillow ignores `alpha_quality`: its sticker comes out ~30%
# bigger and goes further down the ladder.
#
# One NDJSON line: {"tipo": "ok", "resultado": {cabe, passo, qualidade, alfa, bytes, limite, mostrados,
# quadros, segundos, lado, tentativas, arquivo?}} or {"tipo": "erro", …}. `cabe: false` is an answer, not
# an error: the caller decides (the frame tool says "NÃO CABE"; the render fails with the number).
import argparse
import io
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, features

LADDER = [
    (2, 75, 60), (2, 65, 50), (2, 55, 40), (2, 50, 35), (2, 45, 30), (2, 40, 25), (2, 35, 20),
    (3, 45, 30), (3, 35, 20), (4, 35, 20),
]
SEGUNDOS_MAX = 10
# what a ladder's step counts in: the frames a second of the engine the ladder was tuned on
LADDER_FPS = 25


def pick(total, fps, step):
    """The frames a rung shows and how long each stays (ms): `LADDER_FPS / step` frames a second, picked
    by time out of `total` frames at `fps`; each stays until the next one's instant, the last until the
    loop's end (the durations add up to the loop). Never more frames than there are."""
    rate = LADDER_FPS / step
    count = max(1, min(total, round(total / fps * rate)))
    indices = sorted({min(total - 1, int(i * total / count + 1e-9)) for i in range(count)})
    edges = indices[1:] + [total]
    return indices, [max(1, round(1000 * (b - a) / fps)) for a, b in zip(indices, edges)]


def emit(line):
    sys.stdout.write(json.dumps(line, ensure_ascii=False) + "\n")


def fail(mensagem):
    emit({"tipo": "erro", "erro": {"codigo": "E_RENDER_FALHOU", "mensagem": mensagem}})
    sys.exit(1)


def frames_of(folder):
    names = sorted(f for f in os.listdir(folder) if f.lower().endswith(".png"))
    if not names:
        fail(f"figurinha: nenhum quadro em {folder}")
    return [os.path.join(folder, name) for name in names]


def first_fit(ladder, encode, limit):
    """The first rung of the ladder (in its order) whose encode fits `limit` bytes: what a walk down the
    ladder finds, in less time. Per frame step: its lowest quality first (does not fit: the whole step is
    skipped, one encode), then the step's other rungs at once on threads. None: not even the last rung
    fits (it was encoded)."""
    groups = []
    for index, (step, _, _) in enumerate(ladder):
        if groups and ladder[groups[-1][0]][0] == step:
            groups[-1].append(index)
        else:
            groups.append([index])
    for group in groups:
        if len(encode(group[-1])) > limit:
            continue
        rest = group[:-1]
        if rest:
            with ThreadPoolExecutor(max_workers=min(len(rest), os.cpu_count() or 1)) as pool:
                sizes = list(pool.map(lambda rung: len(encode(rung)), rest))
            for rung, size in zip(rest, sizes):
                if size <= limit:
                    return rung
        return group[-1]
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--quadros", required=True)
    parser.add_argument("--fps", type=float, required=True)
    parser.add_argument("--saida", default=None)
    parser.add_argument("--lado", type=int, default=512)
    parser.add_argument("--bytes", type=int, default=500000)
    args = parser.parse_args()

    # Pillow ≥ 11 always writes animated WebP when it has WebP (the feature name is gone); older ones say
    try:
        animated = features.check("webp") and features.check_feature("webp_anim")
    except ValueError:
        animated = features.check("webp")
    if not animated:
        fail("figurinha: o Pillow desta estação não escreve WebP animado")

    files = frames_of(args.quadros)
    full = [Image.open(f).convert("RGBA") for f in files]
    if any(im.width != im.height for im in full[:1]):
        fail(f"figurinha: o quadro é {full[0].width}×{full[0].height}; a figurinha é quadrada (uma peça de formato quadrado)")
    if full[0].width != args.lado:
        full = [im.resize((args.lado, args.lado), Image.LANCZOS) for im in full]
    segundos = len(full) / args.fps
    if segundos > SEGUNDOS_MAX + 1e-6:
        fail(f"figurinha: o laço tem {segundos:.1f} s; uma figurinha vai até {SEGUNDOS_MAX} s (o bom é 2 a 4)".replace(".", ","))
    encoded = {}

    def encode(rung):
        step, quality, alpha = LADDER[rung]
        indices, durations = pick(len(full), args.fps, step)
        picked = [full[i] for i in indices]
        out = io.BytesIO()
        # a copy of the first frame per call: Pillow keeps the save options on the image it saves
        picked[0].copy().save(out, format="WEBP", save_all=True, append_images=picked[1:],
                              duration=durations, loop=0, lossless=False, quality=quality,
                              alpha_quality=alpha, method=4)
        encoded[rung] = out.getvalue()
        return encoded[rung]

    rung = first_fit(LADDER, encode, args.bytes)
    fits = rung is not None
    if not fits:
        rung = len(LADDER) - 1
    data = encoded[rung]
    step, quality, alpha = LADDER[rung]
    resultado = {
        "cabe": fits, "passo": step, "qualidade": quality, "alfa": alpha, "bytes": len(data),
        "limite": args.bytes, "mostrados": len(pick(len(full), args.fps, step)[0]), "quadros": len(full),
        "segundos": round(segundos, 3), "lado": args.lado, "tentativas": len(encoded),
        "porSegundo": round(min(args.fps, LADDER_FPS / step), 2),
    }
    # a sticker that does not fit is never written: the file the customer gets always opens in WhatsApp
    if args.saida and fits:
        with open(args.saida, "wb") as out:
            out.write(data)
        resultado["arquivo"] = os.path.abspath(args.saida)
    emit({"tipo": "ok", "resultado": resultado})


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:  # one line for the caller
        fail(f"figurinha.py: {error}")
