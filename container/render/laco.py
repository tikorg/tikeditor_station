# The loop of a `saida: gif` piece, measured and shown (WP3c, 2026-11-11; `medir` and the draft's `folha`
# of the old container/render/animacao.py): what `frame --peca <id> --laco` answers with.
#
#   python3 laco.py --quadros <dir> [--margem 6] [--folha <sheet.png> --passo 4 --celula 240 --colunas 6]
#                   [--fonte <ttf>]
#
# The frames are the loop's PNGs with their alpha, in order, at the sticker's 512 px.
#
# Measured:
# - `emenda`: the step from the LAST frame back to the FIRST, against the usual step between two frames
#   in a row (`mediana`) and the largest one (`maior`, `maiorEm`). A step = the mean |difference| of the
#   premultiplied colour (0–255; a colour hidden under alpha 0 never counts), at 256 px. `pula`: the seam
#   is more than SEAM_VEZES × the usual step and visible at all (above SEAM_MINIMO).
# - `borda` / `lados`: the frames whose drawing comes within --margem px of an edge of the frame (a
#   sticker shows the frame edge to edge: the chat cuts the drawing there). Only when the frames HAVE
#   transparency (`transparente`): a piece on a ground fills the frame by design.
# - `vazios`: the frames with nothing drawn. `primeiroVazio`: the first frame is one of them (the chat
#   stops on the first frame; previews show it).
# - `cobertura`: how much of the first frame is drawn, against the frame that draws the most (`maiorCobertura`):
#   a first frame that draws under PRIMEIRO_MINIMO of it is not the complete picture (`primeiroIncompleto`).
#
# `--folha`: every --passo-th frame at --celula px (240 = a sticker in a phone's chat) on a checkerboard
# (the transparent shows), each with its frame number and second; the last frame always there, beside the
# first of the next turn, so the seam is LOOKED at.
#
# One NDJSON line: {"tipo": "ok", "resultado": {...}} or {"tipo": "erro", …}.
import argparse
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

MEASURE_SIDE = 256
SEAM_VEZES = 2.5
SEAM_MINIMO = 1.5
PRIMEIRO_MINIMO = 0.6
CHECKER = 12
GAP = 12


def emit(line):
    sys.stdout.write(json.dumps(line, ensure_ascii=False) + "\n")


def fail(mensagem):
    emit({"tipo": "erro", "erro": {"codigo": "E_RENDER_FALHOU", "mensagem": mensagem}})
    sys.exit(1)


def frames_of(folder):
    names = sorted(f for f in os.listdir(folder) if f.lower().endswith(".png"))
    if not names:
        fail(f"laco: nenhum quadro em {folder}")
    return [os.path.join(folder, name) for name in names]


def premultiplied(image):
    w, h = image.size
    k = MEASURE_SIDE / max(w, h)
    small = image.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS) if k < 1 else image
    data = np.asarray(small).astype(np.float32)
    return data[..., :3] * (data[..., 3:] / 255.0)


def medir(files, margem):
    # A loop whose files open on `primeiro` comes ROTATED (projeto_quadros.mjs writes `giro.json` beside the
    # frames: how many frames it turned). Everything is measured in the PIECE's own order (the seam where
    # the drawing has to close, the seconds of a frame on the edge or empty, as the agent edits them); only
    # the two "first frame" answers are of the FILE's first frame, the piece's frame `giro`.
    giro = 0
    try:
        with open(os.path.join(os.path.dirname(files[0]), "giro.json"), encoding="utf-8") as lido:
            giro = int(json.load(lido).get("giro", 0)) % len(files)
    except (OSError, ValueError):
        giro = 0
    if giro:
        files = files[-giro:] + files[:-giro]
    small, edge, empty, sides, cover = [], [], [], set(), []
    # (K8) how much room the drawing leaves on each side over the WHOLE loop, in px of a 512 frame: a wing
    # that touches the right edge with 60 px free on the left is moved, not shrunk
    folgas = {"em cima": None, "embaixo": None, "à esquerda": None, "à direita": None}
    transparente = False
    for index, path in enumerate(files):
        image = Image.open(path).convert("RGBA")
        small.append(premultiplied(image))
        alpha = np.asarray(image)[..., 3]
        drawn = alpha > 24
        cover.append(float(drawn.mean()))
        if not drawn.all():
            transparente = True
        ys, xs = np.where(drawn)
        if not len(xs):
            empty.append(index)
            continue
        h, w = alpha.shape
        m = round(margem * w / 512)
        for side, gap in (("em cima", ys.min() * 512 / h), ("embaixo", (h - 1 - ys.max()) * 512 / h),
                          ("à esquerda", xs.min() * 512 / w), ("à direita", (w - 1 - xs.max()) * 512 / w)):
            folgas[side] = gap if folgas[side] is None else min(folgas[side], gap)
        touching = [side for side, hit in (("em cima", ys.min() < m), ("embaixo", ys.max() >= h - m),
                                           ("à esquerda", xs.min() < m), ("à direita", xs.max() >= w - m)) if hit]
        if touching:
            edge.append((index, touching))
    steps = [float(np.abs(small[i + 1] - small[i]).mean()) for i in range(len(small) - 1)]
    seam = float(np.abs(small[0] - small[-1]).mean()) if len(small) > 1 else 0.0
    mediana = float(np.median(steps)) if steps else 0.0
    biggest = int(np.argmax(steps)) if steps else 0
    # a piece on a ground fills the frame: the edge says nothing there
    if not transparente:
        edge = []
    for _, touching in edge:
        sides.update(touching)
    maior_cobertura = max(cover) if cover else 0.0
    return {
        "quadros": len(files),
        "emenda": round(seam, 3),
        "mediana": round(mediana, 3),
        "maior": round(max(steps), 3) if steps else 0.0,
        "maiorEm": biggest,
        "pula": bool(seam > SEAM_MINIMO and seam > SEAM_VEZES * max(mediana, 0.01)),
        "transparente": transparente,
        "borda": [index for index, _ in edge],
        "lados": [side for side in ("em cima", "embaixo", "à esquerda", "à direita") if side in sides],
        "folgas": {side: int(round(gap)) for side, gap in folgas.items() if gap is not None},
        "vazios": empty,
        "primeiroVazio": bool(giro in empty),
        "cobertura": round(cover[giro], 4) if cover else 0.0,
        "maiorCobertura": round(maior_cobertura, 4),
        "primeiroIncompleto": bool(cover and maior_cobertura > 0 and cover[giro] < PRIMEIRO_MINIMO * maior_cobertura),
    }


def checkerboard(w, h):
    board = Image.new("RGB", (w, h), (255, 255, 255))
    draw = ImageDraw.Draw(board)
    for y in range(0, h, CHECKER):
        for x in range(0, w, CHECKER):
            if (x // CHECKER + y // CHECKER) % 2:
                draw.rectangle([x, y, x + CHECKER - 1, y + CHECKER - 1], fill=(222, 222, 228))
    return board


def folha(files, saida, passo, celula, colunas, fonte, fps):
    n = len(files)
    picked = list(range(0, n, max(1, passo)))
    # the seam is looked at: the last frame, then the first again
    if picked[-1] != n - 1:
        picked.append(n - 1)
    picked.append(0)
    first = Image.open(files[0])
    cw = celula
    ch = max(1, round(celula * first.height / first.width))
    cols = max(1, min(colunas, len(picked)))
    rows = math.ceil(len(picked) / cols)
    label_h = 26
    try:
        font = ImageFont.truetype(fonte, 16) if fonte else ImageFont.load_default()
    except OSError:
        font = ImageFont.load_default()
    width = GAP + cols * (cw + GAP)
    height = GAP + rows * (ch + label_h + GAP)
    sheet = Image.new("RGB", (width, height), (255, 255, 255))
    draw = ImageDraw.Draw(sheet)
    for slot, index in enumerate(picked):
        frame = Image.open(files[index]).convert("RGBA").resize((cw, ch), Image.LANCZOS)
        tile = checkerboard(cw, ch).convert("RGBA")
        tile.alpha_composite(frame)
        x = GAP + (slot % cols) * (cw + GAP)
        y = GAP + (slot // cols) * (ch + label_h + GAP)
        sheet.paste(tile.convert("RGB"), (x, y))
        volta = slot == len(picked) - 1
        seconds = f"{index / fps:.2f}".replace(".", ",")
        draw.text((x + 2, y + ch + 4), f"quadro {index} · {seconds} s" + (" (de novo)" if volta else ""), fill=(30, 30, 30), font=font)
    sheet.save(saida, optimize=True)
    return {"arquivo": os.path.abspath(saida), "largura": width, "altura": height, "naFolha": [int(i) for i in picked]}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--quadros", required=True)
    parser.add_argument("--margem", type=int, default=6)
    parser.add_argument("--fps", type=float, default=30)
    parser.add_argument("--folha", default=None)
    parser.add_argument("--passo", type=int, default=4)
    parser.add_argument("--celula", type=int, default=240)
    parser.add_argument("--colunas", type=int, default=6)
    parser.add_argument("--fonte", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts", "Inter.ttf"))
    args = parser.parse_args()
    files = frames_of(args.quadros)
    resultado = medir(files, args.margem)
    if args.folha:
        resultado["folha"] = folha(files, args.folha, args.passo, args.celula, args.colunas, args.fonte, args.fps)
    emit({"tipo": "ok", "resultado": resultado})


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:  # one line for the caller
        fail(f"laco.py: {error}")
