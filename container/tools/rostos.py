"""rostos <vídeo|foto>… [--saida midias/rostos] [--quantos 12]: the best frames of a person's face in the
customer's own videos and photos, for a cover or a post.

(2026-11-22, the Maceió cover) The agent looked at two contact sheets of whole frames, one tile every 8 s, saw the
customer in profile in both, took the first frame "since it works" and cut a head and a neck. A video of him
facing the camera sat in the Galeria. Choosing the face is the first thing a designer does for a cover, and it
needs many frames looked at closely: this does the looking.

For each file: one frame every `step` seconds (a photo is its one frame), the faces found with their five
points (YuNet, `modelos/yunet-2023mar.onnx`, MIT, 232 KB, on onnxruntime), and four measures of the biggest face:

- `frente`: how much the face is turned to the camera, 0 to 1 (the nose between the eyes; a profile has it past one);
- `tamanho`: the face's height in the frame's;
- `nitidez`: how sharp the face is (the variance of its edges), against the others of this run;
- `ombros`: whether the frame shows the person under the chin (a cut of it ends at the shoulders, not at the neck).

The kept frames are then CUT with `recortar`'s own models (about 5 s each): a frame is BOM only when its real
cut comes out with the head whole (not cut by the frame's top or sides) and ends at the shoulders. BOM first.

The best `--quantos` (never two within `APART_S` of the same file, at most `PER_FILE` of one file) are written
whole, at the file's own size, to `<saida>/NN.jpg`, and drawn close on one sheet (`quadros/rostos.jpg`): the
expression is the agent's call, on the sheet. What this cannot see: closed eyes, sunglasses, a smile.

Local and free (like `recortar`): no gateway, no usage line. stdout: one line per frame kept. `rostos --conferir`
runs a blank frame through the model (the image's build).
"""

import argparse
import math
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, HERE)
MODEL = os.path.join(HERE, "modelos", "yunet-2023mar.onnx")
FONT = os.path.join(HERE, "..", "fonts", "Inter.ttf")
SIDE = 640
STRIDES = (8, 16, 32)
SCORE = 0.7
NMS = 0.3
VIDEO_EXTENSIONS = (".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi")
# a video is looked at this often, never in more than this many frames (a 10-minute vlog: one every 6,7 s),
# and a run never looks at more than MAX_TOTAL in all (13 clips of a vlog: 18 of each), nor at fewer than
# MIN_FRAMES of a file
STEP_S = 1.5
MAX_FRAMES = 90
MAX_TOTAL = 240
MIN_FRAMES = 12
# the frames are read this wide: a face of 6% of the height is still 30 px tall
READ_WIDTH = 1280
# a face under this share of the frame's height is somebody far away
MIN_FACE = 0.06
# `frente`: the nose's distance from the middle of the eyes, in eye distances, at which the face is a full profile
PROFILE_AT = 0.55
# from here up the face reads as facing the camera; under LOW it is a profile
FRONT = 0.7
SIDEWAYS = 0.4
# the frame shows the shoulders when this many face heights fit under the chin
SHOULDERS = 0.6
# a face this small in its frame has too few pixels for a cover (a 1080-line frame: under 190 px of face)
SMALL_FACE = 0.18
# (2026-11-23, the bench's fourth round) BOM is decided on the frame's REAL cut, never on the face's box. A rule
# by the box (the face under 45% of the frame, room above it) called good three frames whose cut came out a
# head with no shirt or in sunglasses, and "perto demais" the one frame every good cover of the round came from
# (a face of 70% of the frame, the head whole, the shoulders in it). So the kept frames go through `recortar`'s
# own models and its three measures: the top edge, the side edges, the foot.
# the whole head is in the frame when this many face heights are free above the face (the hair, a cap)
HEAD_ROOM = 0.45
# a face whose mean light is under this (0 to 255) is in the dark: inside a car, against the sun
DARK_FACE = 70
APART_S = 2.5
PER_FILE = 5
# the frames whose cut is tried (about 5 s each)
POOL = 24
TILE = (360, 450)
COLUMNS = 4


def detector():
    import onnxruntime as ort

    if not os.path.isfile(MODEL):
        sys.exit("rostos: o modelo que acha o rosto não está nesta máquina (modelos/yunet-2023mar.onnx). Isto é da "
                 "estação, não do pedido: escolha o quadro olhando folhas de quadros (ffmpeg) e siga.")
    options = ort.SessionOptions()
    options.intra_op_num_threads = int(os.environ.get("TIK_RECORTE_CPUS", "2"))
    options.inter_op_num_threads = 1
    options.log_severity_level = 3

    return ort.InferenceSession(MODEL, options, providers=["CPUExecutionProvider"])


def faces_of(session, picture):
    """Every face of an RGB Pillow picture: (score, [x0, y0, x1, y1], five (x, y) points), in the picture's px.
    The points: right eye, left eye, nose, right and left corner of the mouth (the person's own right and left)."""
    import numpy as np
    from PIL import Image

    w, h = picture.size
    scale = SIDE / max(w, h)
    small = picture.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.BILINEAR)
    canvas = Image.new("RGB", (SIDE, SIDE), (0, 0, 0))
    canvas.paste(small, (0, 0))
    # the model reads BGR, 0 to 255
    blob = np.asarray(canvas, dtype=np.float32)[:, :, ::-1].transpose(2, 0, 1)[None]
    names = [o.name for o in session.get_outputs()]
    out = dict(zip(names, session.run(None, {session.get_inputs()[0].name: np.ascontiguousarray(blob)})))
    found = []
    for stride in STRIDES:
        cls = out[f"cls_{stride}"].reshape(-1)
        obj = out[f"obj_{stride}"].reshape(-1)
        box = out[f"bbox_{stride}"].reshape(-1, 4)
        kps = out[f"kps_{stride}"].reshape(-1, 10)
        side = SIDE // stride
        score = np.sqrt(np.clip(cls, 0, 1) * np.clip(obj, 0, 1))
        for index in np.where(score >= SCORE)[0]:
            row, col = divmod(int(index), side)
            cx, cy = (col + box[index, 0]) * stride, (row + box[index, 1]) * stride
            bw, bh = math.exp(box[index, 2]) * stride, math.exp(box[index, 3]) * stride
            points = [((kps[index, 2 * k] + col) * stride / scale, (kps[index, 2 * k + 1] + row) * stride / scale)
                      for k in range(5)]
            found.append((float(score[index]),
                          [(cx - bw / 2) / scale, (cy - bh / 2) / scale, (cx + bw / 2) / scale, (cy + bh / 2) / scale],
                          points))
    found.sort(key=lambda f: -f[0])
    kept = []
    for face in found:
        if all(overlap(face[1], other[1]) < NMS for other in kept):
            kept.append(face)

    return kept


def overlap(a, b):
    x0, y0, x1, y1 = max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])
    inter = max(0.0, x1 - x0) * max(0.0, y1 - y0)
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter

    return inter / union if union > 0 else 0.0


def facing(points):
    """0 (a profile) to 1 (facing the camera): the nose between the eyes, and the eyes level with the mouth's line."""
    (rx, ry), (lx, ly), (nx, ny) = points[0], points[1], points[2]
    eyes = math.hypot(lx - rx, ly - ry)
    if eyes < 1e-6:
        return 0.0
    # the nose's distance from the eyes' middle, along the line of the eyes
    ux, uy = (lx - rx) / eyes, (ly - ry) / eyes
    off = abs((nx - (rx + lx) / 2) * ux + (ny - (ry + ly) / 2) * uy) / eyes

    return max(0.0, min(1.0, 1 - off / PROFILE_AT))


def sharpness(picture, box):
    """The variance of the face's edges (a Laplacian on its grey copy at 128 px): a blurred face is near 0."""
    import numpy as np
    from PIL import Image

    w, h = picture.size
    crop = picture.crop((max(0, int(box[0])), max(0, int(box[1])), min(w, int(box[2]) + 1), min(h, int(box[3]) + 1)))
    if crop.size[0] < 4 or crop.size[1] < 4:
        return 0.0
    g = np.asarray(crop.convert("L").resize((128, 128), Image.BILINEAR), dtype=np.float32)
    lap = g[1:-1, 1:-1] * 4 - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]

    return float(lap.var())


def light(picture, box):
    """The mean light of the face, 0 to 255."""
    import numpy as np

    w, h = picture.size
    crop = picture.crop((max(0, int(box[0])), max(0, int(box[1])), min(w, int(box[2]) + 1), min(h, int(box[3]) + 1)))
    if crop.size[0] < 2 or crop.size[1] < 2:
        return 0.0

    return float(np.asarray(crop.convert("L"), dtype=np.float32).mean())


def whole(s):
    """The frame's cut comes out whole: the head not cut by the frame, ending at the shoulders. By the real cut
    (`s["corte"]`, see `cut_of`); where the cut-out models are not on this machine, by the face's box."""
    import recortar

    cut = s.get("corte")
    if cut is None:
        return s["cabeca"] and s["ombros"] and s["inteiro"]

    return (
        cut["topo"] < recortar.TOP_CUT
        and cut["lado"] < recortar.SIDE_CUT
        and cut["pe"] >= recortar.FOOT_NARROW
        and cut["ombro"] >= recortar.SHOULDERS_WIDE
    )


def good(s):
    """A face a cover can be built on: facing the camera, lit, big enough, and its cut comes out whole."""
    return s["frente"] >= FRONT and s["tamanho"] >= SMALL_FACE and s["luz"] >= DARK_FACE and whole(s)


def cut_of(picture):
    """`recortar`'s measures of this frame's cut as a person ({topo, lado, pe}), or None when its models are not
    on this machine or nobody comes out."""
    import recortar

    if not all(os.path.isfile(os.path.join(recortar.MODELS, m[0])) for m in (recortar.FINE, recortar.PERSON)):
        return None
    small = picture.copy()
    small.thumbnail((READ_WIDTH, READ_WIDTH))
    alpha = recortar.alpha_of(small, False)
    if alpha.mean() < recortar.MIN_AREA:
        return None
    result = recortar.cut(small, alpha)
    if result is None:
        return None
    top, side = recortar.edges_of(alpha)

    return {"topo": top, "lado": side, "pe": recortar.foot_of(result), "ombro": recortar.shoulders_of(result)}


def measure(session, picture):
    """The biggest face of a picture and its measures, or None."""
    w, h = picture.size
    faces = [f for f in faces_of(session, picture) if (f[1][3] - f[1][1]) / h >= MIN_FACE]
    if not faces:
        return None
    _, box, points = max(faces, key=lambda f: (f[1][2] - f[1][0]) * (f[1][3] - f[1][1]))
    tall = box[3] - box[1]
    whole = box[0] >= 0 and box[1] >= 0 and box[2] <= w and box[3] <= h

    return {
        "caixa": box,
        "frente": facing(points),
        "tamanho": tall / h,
        "nitidez": sharpness(picture, box),
        "luz": light(picture, box),
        "ombros": (h - box[3]) / tall >= SHOULDERS,
        "cabeca": box[1] / tall >= HEAD_ROOM,
        "inteiro": whole,
        "outros": len(faces) - 1,
    }


def duration_of(path):
    done = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True)
    try:
        return max(0.0, float(done.stdout.strip()))
    except ValueError:
        return 0.0


def frame_at(path, second, out, width=None):
    """One frame of a video as a JPEG (upright: ffmpeg applies the rotation), optionally this wide."""
    command = ["ffmpeg", "-v", "error", "-y", "-ss", f"{second:.3f}", "-i", path, "-frames:v", "1"]
    if width:
        command += ["-vf", f"scale='min({width},iw)':-2"]
    command += ["-q:v", "2", out]

    return subprocess.run(command, capture_output=True).returncode == 0 and os.path.isfile(out)


def times_of(seconds, most=MAX_FRAMES):
    if seconds <= 0:
        return [0.0]
    step = max(STEP_S, seconds / max(1, most))
    # never the very first or last instant (a fade, a hand reaching the phone)
    count = max(1, int((seconds - step) / step) + 1)

    return [round(min(seconds, step / 2 + n * step), 2) for n in range(count)]


def look(session, paths, temp):
    """Every frame looked at that has a face: {arquivo, t (None for a photo), …measures}."""
    from PIL import Image, ImageOps

    seen = []
    videos = sum(1 for path in paths if path.lower().endswith(VIDEO_EXTENSIONS))
    most = min(MAX_FRAMES, max(MIN_FRAMES, MAX_TOTAL // max(1, videos)))
    for number, path in enumerate(paths):
        video = path.lower().endswith(VIDEO_EXTENSIONS)
        times = times_of(duration_of(path), most) if video else [None]
        for index, t in enumerate(times):
            if video:
                shot = os.path.join(temp, f"{number}-{index}.jpg")
                if not frame_at(path, t, shot, READ_WIDTH):
                    continue
            else:
                shot = path
            try:
                with Image.open(shot) as source:
                    picture = ImageOps.exif_transpose(source).convert("RGB")
            except Exception:
                continue
            picture.thumbnail((READ_WIDTH, READ_WIDTH))
            found = measure(session, picture)
            if video:
                os.remove(shot)
            if found:
                seen.append({"arquivo": path, "t": t, **found})
        print(f"rostos: {os.path.basename(path)}: {len(times)} quadro(s) olhado(s)", file=sys.stderr, flush=True)

    return seen


def rank(seen, quantos, per_file=None):
    """The frames to keep, best first: facing the camera counts most, then the shoulders, the size and the edge."""
    if not seen:
        return []
    sharpest = max(1e-6, max(s["nitidez"] for s in seen))
    for s in seen:
        # the size counts up to a third of the frame, and a close-up loses: its cut has no head and no shoulders
        size = min(1.0, s["tamanho"] / 0.3)
        s["nota"] = (
            (
                0.45 * s["frente"]
                + 0.15 * (1.0 if s["ombros"] else 0.0)
                + 0.15 * (1.0 if s["cabeca"] else 0.0)
                + 0.1 * size
                + 0.1 * math.sqrt(s["nitidez"] / sharpest)
                + 0.05 * (1.0 if s["inteiro"] else 0.0)
            )
            * (1.0 if s["tamanho"] >= SMALL_FACE else 0.6)
            * (1.0 if s["luz"] >= DARK_FACE else 0.6)
        )
    kept = []
    for s in sorted(seen, key=lambda s: -s["nota"]):
        same = [k for k in kept if k["arquivo"] == s["arquivo"]]
        if len(same) >= (per_file or PER_FILE):
            continue
        if s["t"] is not None and any(abs(k["t"] - s["t"]) < APART_S for k in same):
            continue
        kept.append(s)
        if len(kept) >= quantos:
            break

    return kept


def judge(kept, quantos):
    """Each candidate's real cut (`corte`); the good ones first, then the best `quantos`: the agent reads the
    list from the top. The candidates are twice the frames kept: the box's ranking left the round's best frame
    out of the twelve when four clips came."""
    from PIL import Image, ImageOps

    with tempfile.TemporaryDirectory(prefix="rostos-") as temp:
        for index, s in enumerate(kept):
            shot = s["arquivo"]
            if s["t"] is not None:
                shot = os.path.join(temp, f"{index}.jpg")
                if not frame_at(s["arquivo"], s["t"], shot, READ_WIDTH):
                    s["corte"] = None
                    continue
            try:
                with Image.open(shot) as source:
                    s["corte"] = cut_of(ImageOps.exif_transpose(source).convert("RGB"))
            except Exception:
                s["corte"] = None
            print(f"rostos: recorte conferido em {index + 1} de {len(kept)}", file=sys.stderr, flush=True)

    return sorted(kept, key=lambda s: (0 if good(s) else 1, -s["nota"]))[:quantos]


def turned(frente):
    return "de frente" if frente >= FRONT else "de lado" if frente >= SIDEWAYS else "de perfil"


def font(size):
    from PIL import ImageFont

    try:
        return ImageFont.truetype(FONT, size)
    except Exception:
        return ImageFont.load_default()


def tile_of(picture, box):
    """The head and the shoulders, close: a 4:5 window around the face (2,6 faces wide), at the tile's size."""
    from PIL import Image

    w, h = picture.size
    face_w, face_h = box[2] - box[0], box[3] - box[1]
    win_w = max(face_w, face_h) * 2.4
    win_h = win_w * TILE[1] / TILE[0]
    # a face that fills the frame: the window is the frame's height, still 4:5 (never the whole wide frame, small)
    if win_h > h:
        win_h, win_w = h, h * TILE[0] / TILE[1]
    if win_w > w:
        win_w, win_h = w, w * TILE[1] / TILE[0]
    cx = (box[0] + box[2]) / 2
    top = box[1] - face_h * 0.6
    x0 = min(max(0, cx - win_w / 2), max(0, w - win_w))
    y0 = min(max(0, top), max(0, h - win_h))
    crop = picture.crop((int(x0), int(y0), int(min(w, x0 + win_w)), int(min(h, y0 + win_h))))
    tile = Image.new("RGB", TILE, (24, 24, 27))
    crop.thumbnail(TILE, Image.LANCZOS)
    tile.paste(crop, ((TILE[0] - crop.size[0]) // 2, (TILE[1] - crop.size[1]) // 2))

    return tile


def sheet_path():
    work = os.environ.get("TIK_WORK") or "/work"
    if not os.path.isdir(work):
        work = os.getcwd()

    return os.path.join(work, "quadros", "rostos.jpg")


def write(kept, saida, session):
    """The frames whole in `saida`, the sheet in quadros/, one line per frame."""
    import recortar
    from PIL import Image, ImageDraw, ImageOps

    os.makedirs(saida, exist_ok=True)
    gap, label = 12, 84
    rows = math.ceil(len(kept) / COLUMNS)
    sheet = Image.new("RGB", (COLUMNS * (TILE[0] + gap) + gap, rows * (TILE[1] + label + gap) + gap), (24, 24, 27))
    draw = ImageDraw.Draw(sheet)
    lines = []
    for index, s in enumerate(kept):
        out = os.path.join(saida, f"{index + 1:02d}.jpg")
        if s["t"] is None:
            with Image.open(s["arquivo"]) as source:
                picture = ImageOps.exif_transpose(source).convert("RGB")
            picture.save(out, "JPEG", quality=95)
        else:
            if not frame_at(s["arquivo"], s["t"], out):
                continue
            with Image.open(out) as source:
                picture = source.convert("RGB")
        # the face again at the file's own size (the box was read on a smaller copy)
        found = measure(session, picture)
        if found:
            box = found["caixa"]
        else:
            k = max(picture.size) / min(READ_WIDTH, max(picture.size))
            box = [v * k for v in s["caixa"]]
        x = gap + (index % COLUMNS) * (TILE[0] + gap)
        y = gap + (index // COLUMNS) * (TILE[1] + label + gap)
        sheet.paste(tile_of(picture, box), (x, y))
        how = turned(s["frente"])
        cut = s.get("corte")
        body = "com ombros" if s["ombros"] else "só a cabeça"
        framed = not s["cabeca"]
        if cut is not None:
            framed = cut["topo"] >= recortar.TOP_CUT or cut["lado"] >= recortar.SIDE_CUT
            body = "o recorte sai inteiro, com ombros" if whole(s) else "o recorte sai sem os ombros"
        if framed:
            body = "perto demais: cabeça cortada pelo quadro"
        where = os.path.basename(s["arquivo"]) + (f" · {s['t']:.1f} s" if s["t"] is not None else "")
        extra = ""
        if good(s):
            how = "BOM · " + how
        if framed:
            extra += "; o quadro corta a cabeça (em cima ou de lado): o recorte sai com a borda reta"
        elif cut is not None and not whole(s):
            extra += "; o recorte deste quadro termina no pescoço ou na gola (os ombros não saem junto): fica flutuando"
        if s["tamanho"] < SMALL_FACE:
            extra += "; rosto pequeno no quadro (pouca imagem para uma capa)"
            body += " · pequeno"
        if s["luz"] < DARK_FACE:
            extra += "; rosto no escuro"
            body += " · escuro"
        if s["outros"]:
            extra += f"; mais {s['outros']} rosto(s) no quadro"
        if not s["inteiro"]:
            extra += "; o rosto sai do quadro"
        # three short lines: one long line ran over the next tile and hid its BOM
        draw.text((x, y + TILE[1] + 4), f"{index + 1:02d} · {how}", fill=(255, 255, 255), font=font(20))
        draw.text((x, y + TILE[1] + 30), body[:40], fill=(225, 225, 230), font=font(16))
        draw.text((x, y + TILE[1] + 54), where[:44], fill=(160, 160, 170), font=font(16))
        lines.append(
            f"{index + 1:02d}  {out}  {how} ({s['frente']:.2f}), {body}, o rosto com {s['tamanho']:.0%} da altura"
            f"{extra}  ·  {where}"
        )
    path = sheet_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sheet.save(path, "JPEG", quality=90)

    return lines, path


def conferir():
    import numpy as np
    from PIL import Image

    session = detector()
    found = faces_of(session, Image.fromarray(np.full((480, 640, 3), 127, dtype=np.uint8), "RGB"))
    if found:
        sys.exit("rostos: o modelo achou um rosto num quadro vazio")
    # a face turned to the camera and a profile, by their five points
    front = facing([(40, 50), (80, 50), (60, 70), (45, 90), (75, 90)])
    profile = facing([(40, 50), (52, 50), (62, 70), (45, 90), (55, 90)])
    if not (front > FRONT and profile < SIDEWAYS):
        sys.exit(f"rostos: a medida de frente está errada ({front:.2f}, {profile:.2f})")
    print("rostos: modelo ok")

    return 0


def main():
    parser = argparse.ArgumentParser(prog="rostos", add_help=False)
    parser.add_argument("arquivos", nargs="*")
    parser.add_argument("--saida", default="midias/rostos")
    parser.add_argument("--quantos", type=int, default=12)
    parser.add_argument("--conferir", action="store_true")
    args, unknown = parser.parse_known_args()

    if args.conferir:
        return conferir()
    if unknown or not args.arquivos or not 1 <= args.quantos <= 24:
        print("uso: rostos <vídeo ou foto>… [--saida midias/rostos] [--quantos 12]  (os vídeos e as fotos do "
              "cliente em que a pessoa aparece: os anexos, os que `galeria pegar` trouxe)", file=sys.stderr)
        return 2
    work = os.path.realpath(os.environ.get("TIK_WORK") or "/work")
    inside = lambda p: not os.path.isdir(work) or os.path.realpath(p).startswith(work + os.sep)
    for path in args.arquivos:
        if not os.path.isfile(path):
            print(f"rostos: o arquivo não existe: {path}", file=sys.stderr)
            return 1
        if not inside(path):
            print(f"rostos: só arquivos da pasta do pedido: {path}", file=sys.stderr)
            return 1
    if not inside(os.path.join(os.getcwd(), args.saida, "x")):
        print(f"rostos: a saída fica na pasta do pedido: {args.saida}", file=sys.stderr)
        return 1

    session = detector()
    with tempfile.TemporaryDirectory(prefix="rostos-") as temp:
        seen = look(session, args.arquivos, temp)
    if not seen:
        print("rostos: não achei rosto em nenhum quadro destes arquivos. Procure outro vídeo ou foto da pessoa "
              "(`galeria buscar`), ou faça a peça sem rosto e diga isso na resposta.", file=sys.stderr)
        return 1
    kept = judge(rank(seen, min(POOL, 2 * args.quantos), 2 * PER_FILE), args.quantos)
    lines, sheet = write(kept, args.saida, session)
    for line in lines:
        print(line)
    front = [s for s in kept if good(s)]
    print(
        f"rostos: {len(seen)} quadros com rosto, os {len(lines)} melhores em {args.saida}/ · {len(front)} BONS (de "
        f"frente, com luz, e o recorte sai com a cabeça inteira e os ombros; vêm primeiro na lista): use só esses numa capa. Abra a folha, confira que é a pessoa do "
        f"cliente (isto não sabe quem é quem) e escolha pela EXPRESSÃO (também não vê olho fechado, óculos escuros "
        f"nem sorriso): {sheet}",
        file=sys.stderr,
    )
    if not front:
        print(
            "rostos: ATENÇÃO, nestes arquivos não há um rosto BOM (de frente, com luz, a cabeça inteira e os ombros no "
            "quadro). Um rosto de perfil, pequeno, no escuro ou filmado de perto demais (a cabeça cortada pelo quadro) "
            "estraga a capa. Primeiro: você trouxe TODOS os arquivos da fonte (cada "
            "clipe da gravação)? Rode de novo com os que faltam. Se o pedido diz de onde vem a imagem (\"uma cena do "
            "vídeo\"), fica nesta fonte: use o melhor desta folha, grande, virado para o texto. Se o pedido não diz, "
            "procure na Galeria um vídeo ou uma foto em que a pessoa fala de frente (`galeria buscar frente`, `galeria "
            "buscar falando`, `galeria buscar <nome dela>`), traga com `galeria pegar`, rode de novo com ele e diga na "
            "resposta de onde veio o rosto.",
            file=sys.stderr,
        )

    return 0


if __name__ == "__main__":
    sys.exit(main())
