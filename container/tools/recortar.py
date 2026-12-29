"""recortar <foto> --saida <recorte.png> [--objeto] [--inteiro]: what the photo shows, out of its background.
(2026-12-08, CONTRATO_PEDIDOS 151) `--inteiro`: the cut keeps the photo's frame (its size, not cropped to the drawing),
so it lies exactly over the photo: the `isolar` screen draws the photo and its cut one over the other.
recortar <video> --fundo <imagem> --saida <novo.mp4> [--previa]: the person of a recording over another ground
(`recortar_video.py`).
recortar <video> --onde --saida <pessoa.json> [--cada <s>]: where the person and the head are, a frame every few seconds.
recortar <gravação> --pessoa --de <s> --ate <s> --saida <recorte.mp4>: the person of a stretch, cut once for the page
(`recortar_video.pessoa_between`: the person over black and her matte in one plain H.264 file; stdout = one JSON
line with `de` on the recording's frame grid).

Runs inside the order image, offline (like `som`). A Thumbnail's person goes over any ground, and the
face has to stay the customer's own: only the background leaves, no pixel of the person is redrawn
(the image generator would redraw the face).

Two models on onnxruntime (`modelos/`, the image downloads them, git ignores them), both Apache-2.0: IS-Net general
use (github.com/xuebinqin/DIS, 1024 px) draws the fine edge; u2net human seg (320 px) says where the person
is. Alone, IS-Net left blocks of the wall beside the arms on a person against a plain wall; the fine mask is
kept only inside the person's (grown a little). `--objeto` = no person in it: IS-Net alone. BiRefNet-general-
lite cut cleaner but peaked at 6.9 GB and took 80 s on the box (a job's container has 4 GB): measured 2026-11-01.
These two: ~1 GB, ~5 s.

The photo comes upright by its EXIF, at most 2600 px on its longer side. The half-transparent edge takes its
colour from the solid pixels next to it, so a white wall never rings the hair on a dark ground. The result is
cropped to the drawing, with a transparent ground. A picture that already has none (most of it clear, its border
clear all around: a mascot's transparent PNG) comes out as it came, byte for byte, and says so.

Every cut also draws a preview on a dark ground (`quadros/recorte-<nome>.png`): an image viewer shows the clear part
white, so a hole in a white product never shows there. An object's cut (`--objeto`) is measured: the share of its
outline (the convex hull of the drawing) that came out clear, in pink stripes on the preview's second half. Over
`HOLES_WARN`, one more line says the model probably took a white part of the product with the photo's white ground:
another photo, or keep it when the gap is the object's own (a handle). Never a refusal: only the agent sees the shape.

Local and free: no gateway, no usage line. `recortar --conferir` runs a synthetic picture through both models
(the image's build). stdout: the path. stderr: one line with the size, the seconds and the preview (and the holes'
line, when they pass the mark).
"""

import argparse
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
# `python -I` (the bin wrapper) leaves the script's own folder out of the path: the video half lives next to it
# (and no __pycache__ is written beside the tools)
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
MODELS = os.path.join(HERE, "modelos")
FINE = ("isnet-general-use.onnx", 1024, (0.5, 0.5, 0.5), (1.0, 1.0, 1.0))
PERSON = ("u2net_human_seg.onnx", 320, (0.485, 0.456, 0.406), (0.229, 0.224, 0.225))
LONGEST = 2600
# a recording goes to the video half (`recortar_video.py`)
VIDEO_EXTENSIONS = (".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi")
# the mask under this much is ground, over 1 - this is solid: a blurred arm comes half transparent from the
# models, and over a strong ground it reads as a ghost; a firmer edge is lost only at a hair's tip
EDGE = 0.3
# a drawing with less than this of the picture is no cutout (a blank or a dark photo)
MIN_AREA = 0.004
# an image that already has no ground: at least this share of it clear (alpha under CLEAR), and its border
# clear all around (the customer's mascots: 39-82% clear, the border 100%; a photo saved as RGBA: 0%)
CLEAR = 16
CLEAR_SHARE = 0.05
CLEAR_BORDER = 0.95
# (2026-11-19, the milk video: the owner saw the Parmalat box hollow in the editor) the share of an object's outline
# that came out clear, over which the cut says so. Measured on the order's 8 milk cuts: the Parmalat box 40% (its white
# panel left with the photo's white ground, the hole open to the box's side, so no "closed hole" test finds it), the
# other 7 between 0.8% and 5.5% (the rounded corners and the cap against the hull's straight lines)
HOLES_WARN = 0.15
# the preview: the cut over this ground (a white hole shows dark), and the clear part of the outline in pink stripes
# (plain pink merged with the Parmalat box's own pink: stripes are no product's colour)
# (2026-11-22, the Maceió cover: a head and a neck cut from a close frame, pasted on the cover and faded four
# times to hide the neck) a person's cut whose foot is this much narrower than its widest line ends at the neck
# (or is a whole standing body): on a cover it floats. A cut from the chest up ends at its widest line (the
# shoulders): 0.9 to 1. Said in one more line, never refused. Measured in the order image on 13 cuts of his vlog
# and studio frames: the order's frame 0.00 and a collar seen from below 0.04; the eleven busts 0.67 to 1.00 (an
# arm raised beside the body narrows the foot: 0.67, 0.76, 0.79). A neck alone is about half a head: under 0.5.
FOOT_ROWS = 0.03
FOOT_NARROW = 0.5
# (2026-11-23, the bench's fourth round: two covers with the cap cut flat by the frame's top) a person's cut the
# FRAME itself cut: how much of the head's width lies on the frame's top edge, and in how many of the head's
# lines (the upper half of the cut) the person touches a side edge. Measured on 14 frames of his beach vlog: the
# whole heads 0.00 to 0.07 on top and 0.00 on the sides; a cap that only grazes the top 0.27; the cut ones 0.41 to
# 1.05 on top, or 0.64 to 1.00 on a side. The shoulders leaving by the sides or the foot are never counted.
EDGE_BAND = 0.005
HEAD_LINES = 0.5
TOP_CUT = 0.3
SIDE_CUT = 0.25
# (2026-11-23, the fifth round) a cut may end wide and still have no shoulders: the frame's foot cuts it at the
# collar, so its last lines are as wide as the jaw. The foot against the HEAD's widest line (the upper half of the
# cut): busts 2.05 to 4.25, a collar 1.41, a head alone 0.86. `rostos` asks for this much before it says BOM.
SHOULDERS_WIDE = 1.7
PREVIEW_GROUND = (24, 24, 27)
PREVIEW_HOLE = (255, 40, 170)
PREVIEW_STRIPE = 10
PREVIEW_SIDE = 900
PREVIEW_GAP = 24


def mask_of(picture, model):
    """One model's answer at the picture's size, 0 to 255, as a Pillow band."""
    import numpy as np
    import onnxruntime as ort
    from PIL import Image

    name, side, mean, std = model
    options = ort.SessionOptions()
    options.intra_op_num_threads = int(os.environ.get("TIK_RECORTE_CPUS", "2"))
    options.inter_op_num_threads = 1
    options.enable_cpu_mem_arena = False
    if not os.path.isfile(os.path.join(MODELS, name)):
        sys.exit(f"recortar: o modelo de recorte não está nesta máquina (modelos/{name}). Isto é da estação, não do "
                 "seu trabalho: use a imagem como veio, ou peça o recorte na `imagem`.")
    session = ort.InferenceSession(os.path.join(MODELS, name), options, providers=["CPUExecutionProvider"])
    small = np.asarray(picture.resize((side, side), Image.LANCZOS), dtype=np.float32) / 255.0
    tensor = ((small - np.array(mean)) / np.array(std)).transpose(2, 0, 1)[None].astype(np.float32)
    soft = session.run(None, {session.get_inputs()[0].name: tensor})[0][0][0]
    soft = (soft - soft.min()) / (soft.max() - soft.min() + 1e-8)

    return Image.fromarray((soft * 255).astype("uint8")).resize(picture.size, Image.LANCZOS)


def alpha_of(picture, objeto):
    """The fine mask (inside the person's, unless it is an object), 0 to 1."""
    import numpy as np
    from PIL import ImageFilter

    fine = np.asarray(mask_of(picture, FINE), dtype=np.float32)

    if not objeto:
        grow = max(3, min(31, max(picture.size) // 150)) | 1
        person = mask_of(picture, PERSON).point(lambda v: 255 if v > 100 else 0)
        gate = person.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.GaussianBlur(grow / 3))
        fine = np.minimum(fine, np.asarray(gate, dtype=np.float32))

    return np.clip((fine / 255.0 - EDGE) / (1 - 2 * EDGE), 0, 1)


def cut(picture, alpha, inteiro=False):
    """The edge's colour from the solid pixels around it; cropped to the drawing (`inteiro`: the whole frame)."""
    import numpy as np
    from PIL import Image, ImageFilter

    rgb = np.asarray(picture, dtype=np.float32)
    solid = (alpha > 0.97).astype(np.float32)
    radius = max(picture.size) / 180
    # Pillow blurs 8-bit bands only
    blur = lambda channel: np.asarray(
        Image.fromarray(np.clip(channel, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(radius)),
        dtype=np.float32,
    )
    weight = blur(solid * 255) + 1e-3
    near = np.stack([255 * blur(rgb[..., c] * solid) / weight for c in range(3)], axis=-1)
    edge = (alpha <= 0.97) & (alpha > 0)
    rgb[edge] = near[edge]
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype("uint8")
    result = Image.fromarray(out, "RGBA")
    box = result.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()

    if not box:
        return None

    return result if inteiro else result.crop(box)


def already_cut(picture):
    """A drawing that already has no ground (the customer's mascot as a transparent PNG): its transparent
    share, or None. Found in the M6 eval (2026-11-14): the agent read a transparent capybara
    as "a solid white background" (an image viewer shows the transparent part white), asked for a cut-out,
    and when none ran it had the image generator redraw the customer's own character."""
    import numpy as np

    if "A" not in picture.getbands() and "transparency" not in picture.info:
        return None
    rgba = picture.convert("RGBA")
    alpha = np.asarray(rgba.getchannel("A"))
    if alpha.size == 0:
        return None
    share = float((alpha < CLEAR).mean())
    border = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
    if share < CLEAR_SHARE or share > 1 - MIN_AREA or float((border < CLEAR).mean()) < CLEAR_BORDER:
        return None

    return share


def hull_mask(solid):
    """The convex hull of the True pixels, as a mask of the same size (Andrew's monotone chain over each row's ends)."""
    import numpy as np
    from PIL import Image, ImageDraw

    rows = np.nonzero(solid.any(axis=1))[0]
    points = []
    for y in rows:
        xs = np.nonzero(solid[y])[0]
        points += [(int(xs[0]), int(y)), (int(xs[-1]), int(y))]
    points = sorted(set(points))
    if len(points) < 3:
        return solid.copy()

    def turn(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for point in points:
        while len(lower) >= 2 and turn(lower[-2], lower[-1], point) <= 0:
            lower.pop()
        lower.append(point)
    for point in reversed(points):
        while len(upper) >= 2 and turn(upper[-2], upper[-1], point) <= 0:
            upper.pop()
        upper.append(point)
    mask = Image.new("L", (solid.shape[1], solid.shape[0]), 0)
    ImageDraw.Draw(mask).polygon(lower[:-1] + upper[:-1], fill=255)

    return np.asarray(mask) > 0


def holes_of(result):
    """The share of the cut's outline (its convex hull) that is clear, and that clear part (a mask)."""
    import numpy as np

    alpha = np.asarray(result.getchannel("A"))
    solid = alpha >= 128
    if solid.sum() == 0:
        return 0.0, np.zeros(alpha.shape, dtype=bool)
    hull = hull_mask(solid)
    clear = hull & ~solid

    return float(clear.sum() / max(1, hull.sum())), clear


def foot_of(result):
    """How wide a person's cut ends, against its widest line (0 to 1): the solid run of its last lines."""
    import numpy as np

    solid = np.asarray(result.getchannel("A")) >= 128
    # the lines that hold the drawing (a cut comes cropped to it; a picture drawn by hand may not)
    lines = np.where(solid.any(axis=1))[0]
    if not len(lines):
        return 1.0
    solid = solid[lines[0]:lines[-1] + 1]
    widths = solid.sum(axis=1)
    rows = max(1, round(solid.shape[0] * FOOT_ROWS))

    return float(np.median(widths[-rows:]) / widths.max())


def edges_of(alpha):
    """What the frame itself cut of a person: (top, side) of the alpha at the frame's size, 0 to 1. `top`: the
    solid columns on the frame's top edge against the head's widest line; `side`: the share of the head's lines
    that touch the left or the right edge."""
    import numpy as np

    solid = np.asarray(alpha) >= 0.5
    lines = np.where(solid.any(axis=1))[0]
    if not len(lines):
        return 0.0, 0.0
    tall = lines[-1] - lines[0] + 1
    head = solid[lines[0]:lines[0] + max(1, int(tall * HEAD_LINES))]
    widest = max(1, int(head.sum(axis=1).max()))
    band_h = max(1, round(solid.shape[0] * EDGE_BAND))
    band_w = max(1, round(solid.shape[1] * EDGE_BAND))
    top = float(solid[:band_h].any(axis=0).sum() / widest)
    side = float((head[:, :band_w].any(axis=1) | head[:, -band_w:].any(axis=1)).mean())

    return top, side


def shoulders_of(result):
    """A person's cut: how wide it ends against its head's widest line (the upper half of the cut)."""
    import numpy as np

    solid = np.asarray(result.getchannel("A")) >= 128
    lines = np.where(solid.any(axis=1))[0]
    if not len(lines):
        return 0.0
    widths = solid[lines[0]:lines[-1] + 1].sum(axis=1)
    head = max(1, int(widths[:max(1, int(len(widths) * HEAD_LINES))].max()))
    rows = max(1, round(len(widths) * FOOT_ROWS))

    return float(np.median(widths[-rows:]) / head)


def preview_path(saida):
    """`quadros/recorte-<nome>.png` of the order's folder (`TIK_WORK`, else /work, else where the agent stands)."""
    work = os.environ.get("TIK_WORK") or "/work"
    if not os.path.isdir(work):
        work = os.getcwd()
    name = os.path.splitext(os.path.basename(saida))[0]

    return os.path.join(work, "quadros", f"recorte-{name}.png")


def draw_preview(result, clear, path):
    """The cut over a dark ground; with `clear` (an object), the same again with the clear part of its outline pink."""
    import numpy as np
    from PIL import Image

    ground = Image.new("RGBA", result.size, PREVIEW_GROUND + (255,))
    over = Image.alpha_composite(ground, result).convert("RGB")
    panels = [over]
    if clear is not None:
        marked = np.asarray(over).copy()
        ys, xs = np.indices(clear.shape)
        # stripes as wide on any photo: counted on the preview's own scale
        step = max(2, round(PREVIEW_STRIPE / min(1.0, PREVIEW_SIDE / max(result.size))))
        marked[clear & (((xs + ys) // step) % 2 == 0)] = PREVIEW_HOLE
        panels.append(Image.fromarray(marked, "RGB"))
    scale = min(1.0, PREVIEW_SIDE / max(result.size))
    size = (max(1, round(result.size[0] * scale)), max(1, round(result.size[1] * scale)))
    panels = [panel.resize(size, Image.LANCZOS) for panel in panels]
    sheet = Image.new("RGB", (len(panels) * size[0] + (len(panels) + 1) * PREVIEW_GAP, size[1] + 2 * PREVIEW_GAP),
                      PREVIEW_GROUND)
    for index, panel in enumerate(panels):
        sheet.paste(panel, (PREVIEW_GAP + index * (size[0] + PREVIEW_GAP), PREVIEW_GAP))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sheet.save(path, "PNG")

    return path


def finish(result, saida, objeto, started, edges=None):
    """Writes the cut and its preview, and says what came out (stdout: the path; stderr: the lines)."""
    result.save(saida, "PNG", optimize=False)
    share, clear = holes_of(result) if objeto else (None, None)
    try:
        preview = draw_preview(result, clear, preview_path(saida))
    except OSError as error:  # a preview that cannot be written never fails the cut
        preview = None
        print(f"recortar: a prévia não saiu ({type(error).__name__})", file=sys.stderr)
    print(os.path.abspath(saida))
    seen = f"; abra a prévia no fundo escuro: {preview}" if preview else "; confira a borda abrindo a imagem"
    if objeto:
        seen += " (à direita, em listras rosa, o que ficou transparente dentro do contorno)" if preview else ""
    print(
        f"recortar: {result.size[0]}×{result.size[1]} · {time.time() - started:.1f} s · só o fundo saiu{seen}",
        file=sys.stderr,
    )
    if objeto and share >= HOLES_WARN:
        print(
            f"recortar: ATENÇÃO, {share:.0%} de dentro do contorno ficou transparente (num recorte bom, até uns 6%: "
            "só a borda). Quase sempre o recorte levou junto uma parte branca do produto com o fundo branco da foto, e "
            "num fundo claro o buraco não aparece. Olhe a prévia: um buraco no produto = recorte outra foto (a folha "
            "da pesquisa tem outras); um vão que o objeto tem mesmo (uma alça, entre duas peças) fica.",
            file=sys.stderr,
        )

    if not objeto:
        foot = foot_of(result)
        if foot < FOOT_NARROW:
            print(
                f"recortar: ATENÇÃO, o recorte termina estreito (o pé tem {foot:.0%} da largura dele): é uma cabeça "
                "com o pescoço, ou um corpo inteiro em pé. Numa capa ou num post ele fica flutuando, e esfumar ou "
                "escurecer o pescoço não resolve (vira uma mancha). Recorte um quadro em que os ombros aparecem (do "
                "peito para cima: `rostos` mostra quais têm), ou ponha a pessoa atrás de uma forma, de uma faixa ou "
                "do texto que esconda o fim dela.",
                file=sys.stderr,
            )
        top, side = edges or (0.0, 0.0)
        if top >= TOP_CUT or side >= SIDE_CUT:
            where = "em cima" if side < SIDE_CUT else "de lado" if top < TOP_CUT else "em cima e de lado"
            print(
                f"recortar: ATENÇÃO, o quadro corta a cabeça {where} (a pessoa foi filmada perto demais): o recorte "
                "sai com a cabeça cortada reta, e numa capa ou num post isso é o que mais estraga. Não use este "
                "recorte com a borda cortada à vista. Recorte outro quadro: `rostos <os vídeos>` marca BOM só os "
                "quadros cujo recorte sai com a cabeça inteira.",
                file=sys.stderr,
            )

    return 0


def run(entrada, saida, objeto, inteiro=False):
    from PIL import Image, ImageOps

    started = time.time()

    try:
        with Image.open(entrada) as source:
            upright = ImageOps.exif_transpose(source)
            picture = upright.convert("RGB")
            ground = already_cut(upright)
            png = source.format == "PNG"
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        print(f"recortar: a foto não abre: {type(error).__name__}", file=sys.stderr)
        return 1

    if ground is not None:
        import shutil

        # the customer's own file, byte for byte (a PNG already; anything else is written as one)
        if os.path.realpath(entrada) != os.path.realpath(saida):
            if png:
                shutil.copyfile(entrada, saida)
            else:
                upright.convert("RGBA").save(saida, "PNG", optimize=False)
        print(os.path.abspath(saida))
        print(
            f"recortar: a imagem já vem sem fundo ({ground:.0%} dela transparente, a borda toda): saiu como veio, "
            "nada foi recortado nem redesenhado. Num visualizador o transparente aparece branco.",
            file=sys.stderr,
        )
        return 0

    picture.thumbnail((LONGEST, LONGEST))
    alpha = alpha_of(picture, objeto)

    if alpha.mean() < MIN_AREA:
        print("recortar: não achei ninguém nessa imagem: use outra foto", file=sys.stderr)
        return 1

    result = cut(picture, alpha, inteiro)
    if result is None:
        print("recortar: não achei ninguém nessa imagem: use outra foto", file=sys.stderr)
        return 1

    return finish(result, saida, objeto, started, None if objeto else edges_of(alpha))


def conferir():
    import numpy as np

    from PIL import Image

    picture = Image.fromarray((np.random.default_rng(1).random((64, 64, 3)) * 255).astype("uint8")).resize((256, 256))
    assert alpha_of(picture, False).shape == (256, 256)
    assert alpha_of(picture, True).shape == (256, 256)
    print("recortar: modelo ok")

    import recortar_video

    return recortar_video.conferir()


def main():
    parser = argparse.ArgumentParser(prog="recortar")
    parser.add_argument("entrada", nargs="?")
    parser.add_argument("--saida")
    parser.add_argument("--objeto", action="store_true")
    parser.add_argument("--inteiro", action="store_true")
    parser.add_argument("--fundo")
    parser.add_argument("--previa", action="store_true")
    parser.add_argument("--conferir", action="store_true")
    parser.add_argument("--onde", action="store_true")
    parser.add_argument("--cada", type=float)
    parser.add_argument("--de", type=float)
    parser.add_argument("--ate", type=float)
    parser.add_argument("--pessoa", action="store_true")
    parser.add_argument("--pb", action="store_true")
    parser.add_argument("--roupa", action="append", default=[])
    parser.add_argument("--cor")
    parser.add_argument("--tolerancia", type=float)
    parser.add_argument("--cabelo", action="store_true")
    parser.add_argument("--apaga", action="append", default=[])
    args = parser.parse_args()

    if args.conferir:
        return conferir()

    if args.pessoa:
        if not args.entrada or not args.entrada.lower().endswith(VIDEO_EXTENSIONS) or not args.saida \
                or not args.saida.lower().endswith(".mp4") or args.de is None or args.ate is None \
                or not 0 <= args.de < args.ate:
            print("uso: recortar <gravação> --pessoa --de <s> --ate <s> --saida <recorte.mp4>", file=sys.stderr)
            return 2
        if not os.path.isfile(args.entrada):
            print(f"recortar: o arquivo não existe: {args.entrada}", file=sys.stderr)
            return 2
        os.makedirs(os.path.dirname(os.path.abspath(args.saida)), exist_ok=True)

        import recortar_video

        return recortar_video.pessoa_between(args.entrada, args.saida, args.de, args.ate)

    if args.onde:
        if not args.entrada or not args.entrada.lower().endswith(VIDEO_EXTENSIONS) or not args.saida \
                or not args.saida.endswith(".json") or (args.cada is not None and not args.cada > 0) \
                or (args.de is None) != (args.ate is None) \
                or (args.de is not None and not 0 <= args.de < args.ate):
            print("uso: recortar <video> --onde --saida <pessoa.json> [--cada <segundos>] [--de <s> --ate <s>]",
                  file=sys.stderr)
            return 2
        if not os.path.isfile(args.entrada):
            print(f"recortar: o arquivo não existe: {args.entrada}", file=sys.stderr)
            return 2
        os.makedirs(os.path.dirname(os.path.abspath(args.saida)), exist_ok=True)

        import recortar_video

        if args.de is not None:
            return recortar_video.where_between(args.entrada, args.saida, args.de, args.ate,
                                                args.cada or recortar_video.FOLLOW_EVERY)
        return recortar_video.where(args.entrada, args.saida, args.cada or recortar_video.WHERE_EVERY)

    if args.entrada and args.entrada.lower().endswith(VIDEO_EXTENSIONS):
        if not args.saida or not args.fundo or not args.saida.lower().endswith(".mp4"):
            print("uso: recortar <video> --fundo <imagem> --saida <novo.mp4> [--previa]", file=sys.stderr)
            return 2
        for path in (args.entrada, args.fundo):
            if not os.path.isfile(path):
                print(f"recortar: o arquivo não existe: {path}", file=sys.stderr)
                return 2
        os.makedirs(os.path.dirname(os.path.abspath(args.saida)), exist_ok=True)

        import recortar_video

        return recortar_video.run(args.entrada, args.fundo, args.saida, args.previa)

    if not args.entrada or not args.saida or not args.saida.endswith(".png"):
        print("uso: recortar <foto> --saida <recorte.png> [--objeto] [--inteiro]", file=sys.stderr)
        return 2

    if not os.path.isfile(args.entrada):
        print(f"recortar: o arquivo não existe: {args.entrada}", file=sys.stderr)
        return 2

    os.makedirs(os.path.dirname(os.path.abspath(args.saida)), exist_ok=True)

    if args.pb or args.roupa or args.cor or args.cabelo or args.apaga:
        import uma_cor

        points = [uma_cor.numbers(p, 2) for p in args.roupa]
        boxes = [uma_cor.numbers(b, 4) for b in args.apaga]
        color = uma_cor.hex_color(args.cor)
        if None in points or None in boxes or bool(points) != bool(color) \
                or (args.tolerancia is not None and not 5 <= args.tolerancia <= 90):
            print('uso: recortar <recorte.png> --saida <novo.png> [--pb] [--roupa x,y [--roupa x,y] --cor "#1868d6" '
                  "[--tolerancia 30]] [--cabelo] [--apaga x,y,largura,altura] (tudo em % do recorte)", file=sys.stderr)
            return 2

        return uma_cor.run(sys.modules[__name__], args.entrada, args.saida, args.pb, points, color,
                           args.tolerancia or uma_cor.TOLERANCE, args.cabelo, boxes)

    return run(args.entrada, args.saida, args.objeto, args.inteiro)


if __name__ == "__main__":
    sys.exit(main())
