# The contact sheet of `frame --folha` (container/render/quadros.mjs): stills already cut by ffmpeg,
# composed with Pillow, each with its time written on it. Pillow and not ffmpeg's drawtext: the order
# image's static ffmpeg has no drawtext ("No such filter: 'drawtext'", a real order of
# 2026-10-26), so every contact sheet failed there.
#
#   python3 folha.py --saida <sheet.jpg> --fonte <font.ttf> --colunas 6 --tempos 0,2.5,5 <a.jpg> <b.jpg> <c.jpg>
#   … --rotulos "c08 · 45.0 s|c12 · 190.0 s|…"   (2026-11-20: a sheet of several files, each still says which)
#
# The grid: `--colunas` per row, 6 px of white between stills (ffmpeg tile's padding), unused cells white.
# The label: the second of the still ("12.0 s", what `frame --segundos` takes) at (8, 8), white on a
# black 60% box with a 4 px border, 20 px. Exit 1 with one line on stderr when something is wrong.
import argparse
import json
import math
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

PADDING = 6
# The longer side of a sheet. The agent's client sends an image wider than 2000 px as a 2000 px PNG
# (2.4 to 2.8 MB in every later call of the conversation, measured 2026-11-10) and keeps a smaller JPEG as
# it is: a sheet is never wider than this, so it stays the JPEG it is (a few hundred KB).
MAX_SIDE = 1400
LABEL_AT = (8, 8)
LABEL_SIZE = 20
LABEL_BORDER = 4


def label_of(seconds):
    return f"{seconds:.1f} s"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--saida", required=True)
    parser.add_argument("--fonte", required=True)
    parser.add_argument("--colunas", type=int, default=6)
    parser.add_argument("--tempos", required=True)
    parser.add_argument("--rotulos", default=None)
    # (2026-11-23, the agent's eyes on motion) write, for each still after the first, how much of the frame
    # changed since the one before (% of the pixels of a 240-px grey copy whose value moved more than 10/255),
    # and say it on the tile
    parser.add_argument("--movimento", default=None)
    parser.add_argument("quadros", nargs="+")
    args = parser.parse_args()

    tempos = [float(t) for t in args.tempos.split(",")]
    if len(tempos) != len(args.quadros):
        sys.exit(f"folha: {len(args.quadros)} quadros e {len(tempos)} tempos")
    rotulos = args.rotulos.split("|") if args.rotulos else None
    if rotulos is not None and len(rotulos) != len(args.quadros):
        sys.exit(f"folha: {len(args.quadros)} quadros e {len(rotulos)} rótulos")

    stills = [Image.open(path).convert("RGB") for path in args.quadros]
    mudou = None
    if args.movimento:
        pequenos = [still.convert("L").resize((240, max(1, round(240 * still.height / still.width)))) for still in stills]
        mudou = [None]
        for antes, depois in zip(pequenos, pequenos[1:]):
            diferenca = ImageChops.difference(antes, depois).point(lambda v: 255 if v > 10 else 0)
            mudou.append(round(100 * diferenca.histogram()[255] / (diferenca.width * diferenca.height), 1))
        with open(args.movimento, "w", encoding="utf-8") as arquivo:
            json.dump(mudou, arquivo)
    width = max(still.width for still in stills)
    height = max(still.height for still in stills)
    columns = max(1, min(args.colunas, len(stills)))
    rows = math.ceil(len(stills) / columns)

    # the stills shrink BEFORE the labels are drawn: a label is always 20 px
    full = max(columns * width + (columns - 1) * PADDING, rows * height + (rows - 1) * PADDING)
    if full > MAX_SIDE:
        scale = (MAX_SIDE - (max(columns, rows) - 1) * PADDING) / (full - (max(columns, rows) - 1) * PADDING)
        stills = [
            still.resize((max(1, int(still.width * scale)), max(1, int(still.height * scale))), Image.LANCZOS)
            for still in stills
        ]
        width = max(still.width for still in stills)
        height = max(still.height for still in stills)

    try:
        font = ImageFont.truetype(args.fonte, LABEL_SIZE)
    except OSError:
        font = ImageFont.load_default()

    sheet = Image.new(
        "RGB",
        (columns * width + (columns - 1) * PADDING, rows * height + (rows - 1) * PADDING),
        "white",
    )

    for index, (still, seconds) in enumerate(zip(stills, tempos)):
        tile = still.convert("RGBA")
        overlay = Image.new("RGBA", tile.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        text = rotulos[index] if rotulos else label_of(seconds)
        if mudou is not None and mudou[index] is not None:
            text += f" · mudou {mudou[index]:.0f}%"
        left, top, right, bottom = draw.textbbox(LABEL_AT, text, font=font)
        draw.rectangle(
            (left - LABEL_BORDER, top - LABEL_BORDER, right + LABEL_BORDER, bottom + LABEL_BORDER),
            fill=(0, 0, 0, 153),
        )
        draw.text(LABEL_AT, text, font=font, fill=(255, 255, 255, 255))
        tile = Image.alpha_composite(tile, overlay).convert("RGB")

        row, column = divmod(index, columns)
        sheet.paste(tile, (column * (width + PADDING), row * (height + PADDING)))

    sheet.save(args.saida, "JPEG", quality=85)


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:  # one line for the engine's `erro`, never a traceback
        sys.exit(f"folha: {error}")
