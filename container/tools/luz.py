"""luz medir <gravação> --saida <pasta> [--segundo <s>]: the recording's still frame (its key frame), its person, and whether the camera
stays still (the AI light is offered only then).
luz previas <pasta> [--ia <previa.png>]: the stills the customer picks from: as it is, the free light, the AI light.
luz aplicar <gravação> <pasta> --tipo gratis|ia --saida <luz.mp4>: the whole recording with that light.

Owner, 2026-12-11 (the "AI Maxxing" ad of Runway): "A IA só pode melhorar a luz, não pode mudar a boca ou mudar o
rosto, cenário, etc, apenas a luz". So no frame of the recording is ever redrawn by a model. The paid way is the
LIGHT OF THE PREVIEW: a relight model (the gateway's `imagem luz`, paid by the customer) redraws ONE still, the key
frame; this tool takes from it only a smooth map of light (the wall: the ratio preview / still, blurred; the person:
a 2nd-degree surface fitted on her pixels) and multiplies every frame of the recording by it, the person's map
inside her matte, the wall's outside. Mouth, face, hands and room are always the recording's. Measured on a
client's consultório (`editor_build/referencias/runway_ai_maxxing/ESTUDO.md`): the wall's ratio per frame
0,598 ± 0,007, the largest jump between frames 0,0014 (it does not flicker); where the person covered the wall in
the key frame the map takes the wall AROUND her (a ghost of her otherwise, when she leaves that place).

Only a still camera: the map holds the room as the key frame saw it. A camera that walks, or a cut to another
place, puts the light of one place on another (green and purple stains after a cut in the vlog test): `medir`
says `parada: false` and only the free light is offered.

The free light (no model): a warm pool of light on the room behind the person, measured once on the key frame's
matte, the person a little warmer and with more contrast, a soft rim on head and shoulders.

How a frame is lit (2026-12-11, measured on 2 CPUs: the first way, all in Python at the video's size, took 25 to 48 s
per second of video): the person's matte is the person cut's (`recortar_video.Matte`, MODNet) at the work size; the
light is two maps made there (a gain and, for the free light, an offset: out = frame × gain + offset); ONE ffmpeg
scales them up and multiplies them into the recording at its size (float, so nothing is rounded twice), no full-size
frame ever passes through Python. The light's video has the delivery's frame rate (30: a phone's 60 fps has twice
the frames and the same movement) and the recording's clock and sound (measured after it is written). The previews
are made by the same maps and the same ffmpeg graph on the key frame: what the card shows is what is applied.
Local and free: no gateway, no usage line. stdout: one JSON line; stderr: what was done, and a line every 20 s
while `aplicar` runs.
"""

import argparse
import io
from fractions import Fraction
import json
import os
import subprocess
import sys
import time

import numpy as np

# the client runs this with `python -I` (no script folder on the path): `recortar_video` lives beside it
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import recortar_video as rv  # noqa: E402

# `medir`: frames read twice a second, grey, 96 × 96, a little blurred; the distance of two frames = the median of
# their difference after the overall shift of brightness (a person covers less than half the frame, so the median
# is the room). The key frame = the one nearest to all the others. See `MESMO_LUGAR`.
MEDIR_FPS = 2
MEDIR_W = 96
# A frame is the key frame's place when its distance is under `MESMO_LUGAR` (0–255). Calibrated 2026-12-11 (ESTUDO.md,
# "Câmera parada: o número"): a still camera's frames 0–9 (the vlog's elevator, the doctor in blue, a jump cut in
# one framing, the consultório with him walking across the room), a walking camera or another place 18–46 (the
# lobby, the corridor's cuts, a cut from the blue room to the consultório, the consultório's first seconds while the
# camera is set down). The AI light is offered when `PARADA_PARTE` of the recording is the key frame's place.
MESMO_LUGAR = 12.0
PARADA_PARTE = 0.75
# the room is measured too (2026-12-11): the key frame's person grown by FUNDO_FOLGA cells of the
# 96-cell grid is left out; under FUNDO_MIN of the frame left, the room cannot be judged and the camera counts as moving
FUNDO_FOLGA = 4
FUNDO_MIN = 0.12
# `aplicar`: the AI light fades out on the frames that are not the key frame's place (a camera that moved, a cut to
# another room), so a map never lands on another place: full under `LUZ_CHEIA`, none over `LUZ_NENHUMA`.
LUZ_CHEIA, LUZ_NENHUMA = 10.0, 16.0
# the map is measured at 1/4 of the key frame (it is smooth anyway)
S = 4
# the AI light's person inside a little blurred matte (px of the video): her outline never shows
SUAVE = 3
# what the light's video is made at: the video template plays and delivers 30 frames a second
# (estilos/video/template/src/theme.ts `FPS`)
FPS_DA_ENTREGA = 30
# a gain goes to ffmpeg ÷ GANHO_MAX (its scaler clips a float to 0..1); the AI map is held under 2,5
GANHO_MAX = 3
# the person's matte (MODNet, 0,38 s on 2 CPUs) is read LER_ATE frames after its last read, or at once when the
# picture moved (mean |Δ grey| from the frame before, on the frame at 1/8 of the work size: a phone's noise and a
# small shake average out, a person walking past does not, MUDOU levels), and filled in between (the edge and the
# still rule still run on every frame, on its own picture). Measured 2026-12-11 (`prova_matte2.py`)
MUDOU = 2.0
LER_ATE = 3
# MODNet's short side for the light (the cut's is 512): 384 takes 0,20 s instead of 0,36, and on a phone's talking
# head the light it gives is the 512's within 1 % (the worst frame's edge 0,17); a soft light needs no hair-fine edge
LADO_DO_RECORTE = 384
# (2026-12-12, the owner: "ok") a lit STRETCH (`aplicar --trechos`) is written with its shorter side at most this: a 4K
# recording's stretch came out 43 % smaller and ~5 % quicker with the same picture (mean diff 0,7 of 255), and it is the
# size of the render's own copy (src/runner/recorte_do_render.ts, `RECORTE_LADO_MAX`), so a stretch the station lit and
# one the render lit are the same file. The whole recording (no `--trechos`) keeps its size
LADO_DO_TRECHO = 1080
GRAY = np.float32([0.299, 0.587, 0.114])
BT709 = ("scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,"
         "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709")
# the stills of the card: the longer side
CARTAO_LADO = 640
CARTAO_QUALIDADE = 82
# (CONTRATO_PEDIDOS 175) a still goes on the card as base64 under
# WORKER_LUZ_IMAGE_CHARS (48 KB): 36 000 bytes of JPEG fit with room
CARTAO_BYTES = 36_000


def blurf(a, r):
    from scipy.ndimage import gaussian_filter

    a = a.astype(np.float32)
    if a.ndim == 2:
        return gaussian_filter(a, r)
    return np.stack([gaussian_filter(a[..., c], r) for c in range(a.shape[2])], -1)


def img(a):
    from PIL import Image

    return Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8))


# ---------------------------------------------------------------- medir


def gray_frames(path):
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-vf",
         f"fps={MEDIR_FPS},scale={MEDIR_W}:{MEDIR_W}:flags=area,format=gray", "-f", "rawvideo", "-"],
        capture_output=True, check=True,
    ).stdout
    q = np.frombuffer(raw, np.uint8).reshape(-1, MEDIR_W, MEDIR_W).astype(np.float32)
    return np.stack([blurf(f, 1.2) for f in q]) if len(q) else q


def distance(a, b, where=None):
    d = a - b if where is None else (a - b)[where]
    return float(np.median(np.abs(d - np.median(d))))


def room_of(alpha):
    """Where the room is in the key frame, on the measure's grid: outside the person, kept FUNDO_FOLGA cells away from
    her (she moves a little while the room stands). None when too little of the room shows to judge it."""
    from PIL import Image
    from scipy.ndimage import maximum_filter

    a = np.asarray(Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)).resize((MEDIR_W, MEDIR_W), Image.BOX),
                   np.float32) / 255
    room = maximum_filter(a, size=2 * FUNDO_FOLGA + 1) < 0.1
    return room if room.mean() >= FUNDO_MIN else None


def still_measure(q):
    """The key frame's index and each frame's distance to it."""
    n = len(q)
    d = np.zeros((n, n), np.float32)
    for i in range(n):
        for j in range(i + 1, n):
            d[i, j] = d[j, i] = distance(q[i], q[j])
    k = int(d.sum(1).argmin())
    return k, d[k]


def one_frame(path, info, width, height, second):
    source = rv.frames_of(path, info, width, height, start=second, count=1)
    buf = rv.read(source, width * height * 3)
    source.stdout.close()
    source.wait()
    if buf is None:
        return None
    return np.frombuffer(buf, np.uint8).reshape(height, width, 3)


def matte_of_still(frame):
    """The person's share of one still frame, at its size (0..1)."""
    from PIL import Image

    height, width = frame.shape[:2]
    cutter = rv.Matte(width, height, LADO_DO_RECORTE)
    alpha, _ = cutter(rv.small_of(frame, cutter), still=False, cores=False)
    a = Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)).resize((width, height), Image.BILINEAR)
    return np.asarray(a, np.float32) / 255


def medir(entrada, saida, segundo=None):
    from PIL import Image

    started = time.time()
    try:
        info = rv.probe(entrada)
    except Exception as error:
        print(f"luz: o vídeo não abre: {type(error).__name__}", file=sys.stderr)
        return 1
    q = gray_frames(entrada)
    if len(q) < 2:
        print("luz: o vídeo é curto demais para medir (menos de 1 s)", file=sys.stderr)
        return 1
    k, _ = still_measure(q)
    width, height = rv.out_size(info)
    if segundo is not None:
        # the agent's pick (a moment with the face open, say): the distances are measured to it
        k = min(len(q) - 1, max(0, round(segundo * MEDIR_FPS)))
    second = min(k / MEDIR_FPS if segundo is None else segundo, max(0.0, (info["duration"] or 0) - 0.1))
    frame = one_frame(entrada, info, width, height, second)
    if frame is None:
        print("luz: o quadro-chave não saiu do vídeo", file=sys.stderr)
        return 1
    alpha = matte_of_still(frame)
    if (alpha > 0.5).mean() < rv.NOBODY:
        print("luz: não achei ninguém no quadro-chave: a luz é feita para uma pessoa na gravação", file=sys.stderr)
        return 1
    # a frame is in the key frame's place only when the whole frame AND the room alone say so: a selfie walking with
    # the face filling the frame keeps the face in place while the room slides behind it (the whole frame's median
    # read that as standing), and a plain corridor's walls barely change while the person in it moves (the room
    # alone read that as standing: orig_corredor 50 %, the whole frame 12 %)
    fundo = room_of(alpha)
    inteiro = np.float32([distance(q[k], f) for f in q])
    sala = np.float32([distance(q[k], f, fundo) for f in q]) if fundo is not None else np.full(len(q), 255, np.float32)
    dk = np.maximum(inteiro, sala)
    parte = float((dk < MESMO_LUGAR).mean())
    parada = parte >= PARADA_PARTE
    # the relight model draws 9:16 or 16:9 only: another shape (a square, 4:5) gets the free light alone
    forma = width / height
    formato = "retrato" if 0.5 <= forma <= 0.62 else "paisagem" if 1.6 <= forma <= 2.0 else None
    ia = bool(parada and formato)
    os.makedirs(saida, exist_ok=True)
    Image.fromarray(frame).save(os.path.join(saida, "chave.png"))
    Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)).save(os.path.join(saida, "chave_pessoa.png"))
    if ia:
        # what the relight model reads: the key frame standing still for 2,46 s (its shortest clip)
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-loop", "1", "-framerate", "24", "-t", "2.46",
                        "-i", os.path.join(saida, "chave.png"), "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
                        "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", os.path.join(saida, "chave.mp4")],
                       check=True)
    medida = {
        "gravacao": os.path.abspath(entrada), "parada": bool(parada), "ia": ia, "formato": formato,
        "segundo": round(second, 3),
        "largura": width, "altura": height, "mesmoLugar": round(parte, 3),
        # each half second's distance to the key frame (`aplicar` fades the AI light out where it is high)
        "distancia": [round(float(v), 1) for v in dk],
    }
    with open(os.path.join(saida, "medida.json"), "w", encoding="utf-8") as f:
        json.dump(medida, f)
    print(json.dumps({k: v for k, v in medida.items() if k != "distancia"}))
    print(f"luz medir: câmera {'parada' if parada else 'que mexe'} (o lugar do quadro-chave em {parte:.0%} do vídeo, "
          f"precisa de {PARADA_PARTE:.0%}) · quadro-chave em {second:.1f} s · {time.time() - started:.0f} s",
          file=sys.stderr)
    return 0


# ---------------------------------------------------------------- the light of the preview


def align(previa, chave_q):
    """The preview (the model's size, e.g. 480 × 832) over the key frame at 1/4: the height and the shift that match
    them best (correlation of the detail). Returns the preview placed on the key frame's grid, the rows it covers,
    and the correlation."""
    from PIL import Image

    hq, wq = chave_q.shape[:2]
    qg = chave_q.mean(-1)
    base = qg - blurf(qg, 6)
    pg_full = Image.fromarray(np.asarray(previa.convert("L")))
    best = None
    for hh in range(hq - 12, hq + 13, 2):
        pg = np.asarray(pg_full.resize((wq, hh)), np.float32)
        for dy in range(-12, 13, 2):
            a = np.zeros_like(qg)
            y0 = (hq - hh) // 2 + dy
            ys, ye = max(0, y0), min(hq, y0 + hh)
            a[ys:ye] = pg[ys - y0:ye - y0]
            x, y = (a - blurf(a, 6))[20:-20], base[20:-20]
            c = float((x * y).sum() / np.sqrt((x * x).sum() * (y * y).sum() + 1e-6))
            if best is None or c > best[0]:
                best = (c, hh, dy)
    c, hh, dy = best
    pa = np.asarray(previa.convert("RGB").resize((wq, hh), Image.LANCZOS), np.float32)
    placed = np.zeros((hq, wq, 3), np.float32)
    y0 = (hq - hh) // 2 + dy
    ys, ye = max(0, y0), min(hq, y0 + hh)
    placed[ys:ye] = pa[ys - y0:ye - y0]
    return placed, (ys, ye), c


def ratio(pa, q, weight, valid, r):
    """The preview / key frame ratio where `weight` is, smooth; where nothing was measured (the person covered the
    wall in the key frame), the wall AROUND it (a wide normalised blur), never the frame's mean: a ghost of the
    person otherwise when she leaves that place."""
    w = (weight * valid)[..., None]
    num, den, ww = blurf(pa * w, r), blurf(q * w, r), blurf(w[..., 0], r)[..., None]
    g = (pa * w).sum((0, 1)) / ((q * w).sum((0, 1)) + 1e-6)
    near = (num + 1) / (den + 1)
    r2 = r * 5
    num2, den2, ww2 = blurf(pa * w, r2), blurf(q * w, r2), blurf(w[..., 0], r2)[..., None]
    far = np.where(ww2 > 0.005, (num2 + 1) / (den2 + 1), g)
    t = np.clip(ww / 0.35, 0, 1)
    return np.clip(t * near + (1 - t) * far, 0.25, 2.5), g


def light_map(chave, alpha, previa):
    """The two maps at 1/4 of the key frame: the wall's and the person's (RGB ratios), and what was measured."""
    from PIL import Image

    height, width = chave.shape[:2]
    wq, hq = width // S, height // S
    q = np.asarray(Image.fromarray(chave).resize((wq, hq), Image.LANCZOS), np.float32)
    a0 = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).resize((wq, hq)), np.float32) / 255
    pa, (ys, ye), corr = align(previa, q)
    valid = np.zeros((hq, wq), np.float32)
    valid[ys:ye] = 1
    wall, g_wall = ratio(pa, q, 1 - a0, valid, 14)
    # the person: a smooth surface (2nd degree in x, y) fitted on her pixels, so a hand or an arm that goes where the
    # wall was never takes the preview's outline of light
    yy, xx = np.mgrid[0:hq, 0:wq]
    xn, yn = xx / wq - 0.5, yy / hq - 0.5
    basis = np.stack([np.ones_like(xn), xn, yn, xn * xn, yn * yn, xn * yn], -1)
    m = (a0 > 0.6) & (valid > 0)
    person = np.zeros_like(q)
    g_person = np.ones(3)
    if m.sum() > 50:
        pl, ql = blurf(pa, 3), blurf(q, 3)
        for c in range(3):
            rr = (pl[..., c][m] + 1) / (ql[..., c][m] + 1)
            coef, *_ = np.linalg.lstsq(basis[m], rr, rcond=None)
            person[..., c] = basis @ coef
            g_person[c] = rr.mean()
        person = np.clip(person, g_person * 0.8, g_person * 1.2)
    else:
        person[:] = g_wall
    return wall.astype(np.float32), person.astype(np.float32), {
        "alinhamento": round(corr, 3), "fundo": [round(float(v), 3) for v in g_wall],
        "pessoa": [round(float(v), 3) for v in g_person],
    }


# ---------------------------------------------------------------- the light as two maps


def resized(m, w, h):
    """A map (h' × w' × 3) at w × h, smooth (bicubic)."""
    from PIL import Image

    return np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(m[..., c], np.float32), "F")
                                .resize((w, h), Image.BICUBIC), np.float32) for c in range(3)], -1)


class LuzIA:
    """The light of the preview: the wall's map outside the person, the person's inside her matte (a little
    blurred, so her outline never shows), faded out on the frames that are not the key frame's place."""

    def __init__(self, rec, w, h, k):
        if rec.get("fundo") is None:
            raise OSError("a receita não tem o mapa da IA")
        self.wall = resized(np.float32(rec["fundo"]), w, h)
        self.person = resized(np.float32(rec["pessoa"]), w, h)
        dist = np.float32(rec.get("distancia") if rec.get("distancia") is not None else [0])
        # how much of the light each frame gets: by its half second's distance to the key frame, smoothed over 1 s
        each = np.clip((LUZ_NENHUMA - dist) / (LUZ_NENHUMA - LUZ_CHEIA), 0, 1)
        self.each = np.convolve(np.pad(each, 1, mode="edge"), np.ones(3) / 3, mode="valid")
        self.k = k

    def __call__(self, a, t=None):
        from scipy.ndimage import gaussian_filter

        s = gaussian_filter(a, SUAVE * self.k)[..., None]
        g = s * self.person + (1 - s) * self.wall
        w = 1.0 if t is None else float(np.interp(t * MEDIR_FPS, np.arange(len(self.each)), self.each))
        return (g if w >= 0.999 else 1 + w * (g - 1)), None


class LuzGratis:
    """The free light (no model): a warm pool of light on the room behind the person (placed once, by the key
    frame's matte: over her head), the person a little warmer and with more contrast, a soft rim on head and
    shoulders. A gain and an offset per pixel: out = frame × G + A."""

    SALA = np.float32([0.60, 0.52, 0.42])
    QUENTE = np.float32([1.0, 0.72, 0.42])
    PESSOA = np.float32([1.05, 1.0, 0.91])
    ARO = np.float32([1.0, 0.80, 0.55]) * 0.12

    def __init__(self, alpha, k):
        h, w = alpha.shape[:2]
        rows = np.where(alpha.max(1) > 0.5)[0]
        top = rows[0] / h if len(rows) else 0.1
        cols = np.where(alpha[min(h - 1, int((top + 0.06) * h))] > 0.5)[0]
        cx = cols.mean() / w if len(cols) else 0.5
        yy, xx = np.mgrid[0:h, 0:w]
        x, y = xx / w, yy / h
        foco = np.exp(-(((x - cx) / 0.30) ** 2 + ((y - top - 0.10) / 0.20) ** 2))[..., None].astype(np.float32)
        lado = np.clip(1.08 - 0.16 * x, 0.92, 1.08)[..., None].astype(np.float32)
        # the rim fades out under the shoulders
        self.alto = np.clip(1 - (y - (top + 0.22)) / 0.12, 0, 1)[..., None].astype(np.float32)
        self.sala = self.SALA + 0.55 * foco * self.QUENTE
        # warmer (PESSOA, by the side the light comes from), contrast 1,05 twice: ×1,05 and −0,025
        self.pessoa = 1.05 * (1.05 * self.PESSOA * lado - 0.05)
        self.k = k

    def __call__(self, a, t=None):
        from scipy.ndimage import gaussian_filter

        rim = gaussian_filter(np.clip(a - gaussian_filter(a, 5 * self.k), 0, 1) * 2, 2 * self.k)[..., None]
        a3 = a[..., None]
        return a3 * self.pessoa + (1 - a3) * self.sala, rim * self.ARO * self.alto - 0.025 * a3


def tiny_of(small):
    """A work-size frame as a tiny grey picture (1/8, box-averaged): what `aplicar` watches to read the matte again."""
    g = small.astype(np.float32) @ GRAY
    h, w = g.shape[0] // 8 * 8, g.shape[1] // 8 * 8
    return g[:h, :w].reshape(h // 8, 8, w // 8, 8).mean((1, 3))


def rate_of(info):
    """The light copy's frame rate: the recording's, or the delivery's when the recording has more (a phone's 60
    fps: the video is played and delivered at `FPS_DA_ENTREGA`, the other half of its frames is never seen)."""
    return str(FPS_DA_ENTREGA) if info["fps"] > FPS_DA_ENTREGA + 0.5 else info["rate"]


def planes(g, o):
    """The maps as ffmpeg reads them (gbrpf32le: the planes G, B, R), the gain over the offset when there is one,
    each in 0..1 (swscale clips a float to it): the gain ÷ GANHO_MAX, the offset + 0,5."""
    g = np.clip(g / GANHO_MAX, 0, 1)
    if o is not None:
        g = np.concatenate([g, np.clip(o + 0.5, 0, 1)], 0)
    return np.ascontiguousarray(g.transpose(2, 0, 1)[[1, 2, 0]], np.float32).tobytes()


def graph(main, W, H, w, h, offset, final):
    """ONE ffmpeg does the light at the video's size: the maps (made at the work size) scaled up and multiplied in
    (and the offset added), so no full-size frame passes through Python."""
    up = f"scale={W}:{H}:flags=bicubic,format=gbrpf32le"
    maps = (f"[1:v]split[x][y];[x]crop={w}:{h}:0:0,{up}[g];[y]crop={w}:{h}:0:{h},{up}[o];" if offset
            else f"[1:v]{up}[g];")
    lit = (f"[m][g]multiply=offset=0:scale={GANHO_MAX}[mg];[mg][o]blend=all_mode=grainmerge,{final}[v]" if offset
           else f"[m][g]multiply=offset=0:scale={GANHO_MAX},{final}[v]")
    return f"[0:v]{main}scale={W}:{H}:flags=lanczos,format=gbrpf32le[m];{maps}{lit}"


def still_lit(chave, alpha, luz, path):
    """A still lit exactly as `aplicar` lights a frame (the same maps, the same ffmpeg graph), for the card."""
    from PIL import Image

    H, W = chave.shape[:2]
    scale = rv.WORK / max(W, H)
    w, h = max(2, round(W * scale)), max(2, round(H * scale))
    a = np.asarray(Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)).resize((w, h), Image.BILINEAR), np.float32) / 255
    g, o = luz(a)
    png = path + ".png"
    Image.fromarray(chave).save(png)
    try:
        out = subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-i", png, "-f", "rawvideo", "-pix_fmt", "gbrpf32le",
             "-s", f"{w}x{h * (2 if o is not None else 1)}", "-i", "-",
             "-filter_complex", graph("", W, H, w, h, o is not None, "format=rgb24"), "-map", "[v]",
             "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            input=planes(g, o), capture_output=True, check=True).stdout
    finally:
        os.remove(png)
    card_still(np.frombuffer(out, np.uint8).reshape(H, W, 3), path)


# ---------------------------------------------------------------- previas


def card_still(frame, path):
    """The card's still: its longest side CARTAO_LADO, under CARTAO_BYTES (a
    lower quality, then a smaller side, until it fits)."""
    from PIL import Image

    full = Image.fromarray(frame)
    data = b""
    for side in (CARTAO_LADO, 560, 480, 400):
        k = side / max(full.size)
        im = full.resize((round(full.size[0] * k), round(full.size[1] * k)), Image.LANCZOS) if k < 1 else full
        for quality in (CARTAO_QUALIDADE, 74, 66, 58):
            out = io.BytesIO()
            im.save(out, "JPEG", quality=quality, optimize=True)
            data = out.getvalue()
            if len(data) <= CARTAO_BYTES:
                break
        if len(data) <= CARTAO_BYTES:
            break
    with open(path, "wb") as f:
        f.write(data)


# the recipe: what `aplicar` needs to light the recording anywhere (the station's render downloads only this file):
# the key frame's matte, the distance of each half second to it and, after the paid preview, the AI's maps. Never a
# path of the machine that measured it.
RECEITA = "receita.npz"


def escrever_receita(pasta):
    from PIL import Image

    alpha = np.asarray(Image.open(os.path.join(pasta, "chave_pessoa.png")).convert("L"), np.uint8)
    with open(os.path.join(pasta, "medida.json"), encoding="utf-8") as f:
        medida = json.load(f)
    partes = {"alpha": alpha, "distancia": np.float32(medida.get("distancia") or [0]),
              "largura": np.int32(medida.get("largura") or 0), "altura": np.int32(medida.get("altura") or 0)}
    mapa = os.path.join(pasta, "mapa.npz")
    if os.path.exists(mapa):
        maps = np.load(mapa)
        partes.update(fundo=maps["fundo"], pessoa=maps["pessoa"])
    parte = os.path.join(pasta, RECEITA + ".parte.npz")
    np.savez_compressed(parte, **partes)
    os.replace(parte, os.path.join(pasta, RECEITA))


def receita_de(pasta):
    """The recipe from its one file (`receita.npz`) or from the folder `medir`/`previas` wrote: the matte (0–1), the
    distances and, when paid, the maps (`fundo`, `pessoa`; None without)."""
    from PIL import Image

    if os.path.isfile(pasta):
        with np.load(pasta) as z:
            partes = {k: z[k] for k in z.files}
        return {"alpha": np.float32(partes["alpha"]) / 255, "distancia": partes.get("distancia"),
                "fundo": partes.get("fundo"), "pessoa": partes.get("pessoa"),
                "largura": int(partes["largura"]) if "largura" in partes else 0}
    alpha = np.asarray(Image.open(os.path.join(pasta, "chave_pessoa.png")).convert("L"), np.float32) / 255
    dist, largura = None, 0
    try:
        with open(os.path.join(pasta, "medida.json"), encoding="utf-8") as f:
            medida = json.load(f)
        dist = np.float32(medida.get("distancia") or [0])
        largura = int(medida.get("largura") or 0)
    except OSError:
        pass
    rec = {"alpha": alpha, "distancia": dist, "fundo": None, "pessoa": None, "largura": largura}
    mapa = os.path.join(pasta, "mapa.npz")
    if os.path.exists(mapa):
        with np.load(mapa) as maps:
            rec.update(fundo=maps["fundo"], pessoa=maps["pessoa"])
    return rec


def work_k(chave):
    H, W = chave.shape[:2]
    return rv.WORK / max(W, H)


def previas(pasta, ia=None):
    from PIL import Image

    try:
        with open(os.path.join(pasta, "medida.json"), encoding="utf-8") as f:
            medida = json.load(f)
        chave = np.asarray(Image.open(os.path.join(pasta, "chave.png")).convert("RGB"))
        alpha = np.asarray(Image.open(os.path.join(pasta, "chave_pessoa.png")).convert("L"), np.float32) / 255
    except (OSError, ValueError):
        print(f"luz: {pasta} não tem a medida: rode antes `luz medir <gravação> --saida {pasta}`", file=sys.stderr)
        return 1
    k = work_k(chave)
    H, W = chave.shape[:2]
    small_alpha = np.asarray(Image.fromarray((alpha * 255 + 0.5).astype(np.uint8))
                             .resize((max(2, round(W * k)), max(2, round(H * k))), Image.BILINEAR), np.float32) / 255
    card_still(chave, os.path.join(pasta, "manter.jpg"))
    still_lit(chave, alpha, LuzGratis(small_alpha, k), os.path.join(pasta, "gratis.jpg"))
    feitas = {"manter": os.path.join(pasta, "manter.jpg"), "gratis": os.path.join(pasta, "gratis.jpg")}
    nota = {}
    if not ia:
        # a card of before keeps no AI option it no longer offers
        for velho in ("ia.jpg", "mapa.npz"):
            if os.path.exists(os.path.join(pasta, velho)):
                os.remove(os.path.join(pasta, velho))
    if ia:
        if not medida.get("ia"):
            print("luz: a luz da IA não serve nesta gravação (a câmera mexe, o vídeo não é vertical 9:16 nem "
                  "deitado 16:9, ou é longo demais para a luz). Ofereça só manter e grátis.", file=sys.stderr)
            return 2
        try:
            if ia.lower().endswith(".mp4"):
                # the model's clip: its middle frame
                png = os.path.join(pasta, "previa_ia.png")
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", "1.2", "-i", ia, "-frames:v", "1",
                                png], check=True)
                ia = png
            previa = Image.open(ia)
            previa.load()
        except (OSError, subprocess.CalledProcessError):
            print(f"luz: a prévia {ia} não abre", file=sys.stderr)
            return 1
        wall, person, nota = light_map(chave, alpha, previa)
        np.savez_compressed(os.path.join(pasta, "mapa.npz"), fundo=wall.astype(np.float16),
                            pessoa=person.astype(np.float16))
        luz = LuzIA(receita_de(pasta), small_alpha.shape[1], small_alpha.shape[0], k)
        still_lit(chave, alpha, luz, os.path.join(pasta, "ia.jpg"))
        feitas["ia"] = os.path.join(pasta, "ia.jpg")
        if nota["alinhamento"] < 0.4:
            print(f"luz: ATENÇÃO, a prévia não casou bem com o quadro (alinhamento {nota['alinhamento']}): "
                  "confira ia.jpg antes de mostrar", file=sys.stderr)
    # the one file the project keeps (and a render downloads): the stills are the card's, the recipe is the light's
    escrever_receita(pasta)
    print(json.dumps({"parada": medida.get("parada"), "ia": medida.get("ia"), "quadros": feitas,
                      "receita": os.path.join(pasta, RECEITA), **({"mapa": nota} if nota else {})}))
    print(f"luz previas: {', '.join(feitas)} e {RECEITA} em {pasta}", file=sys.stderr)
    return 0


# ---------------------------------------------------------------- aplicar


def aplicar(entrada, pasta, tipo, saida, trechos=None):
    """The light picked on the recording. With `trechos` (`[(de, ate), …]`, seconds OF THE FILE): each stretch alone,
    picture only (the sound stays the recording's), into `<saida>/<de ms>-<ate ms>.mp4` on its own clock from 0;
    without: the whole recording with its sound, into the file `saida`. One process for every stretch: the
    person's model loads once."""
    from PIL import Image

    started = time.time()
    try:
        info = rv.probe(entrada)
    except Exception as error:
        print(f"luz: o vídeo não abre: {type(error).__name__}", file=sys.stderr)
        return 1
    try:
        rec = receita_de(pasta)
    except (OSError, ValueError, KeyError):
        print(f"luz: {pasta} não tem a medida: rode antes `luz medir`", file=sys.stderr)
        return 1
    alpha0 = rec["alpha"]
    (W, H), R = rv.out_size(info), rate_of(info)
    size_out = trecho_size(W, H) if trechos is not None else (W, H)
    fps = float(Fraction(R))
    dur = info["duration"] or 0
    if trechos is not None:
        # (2026-12-12) the picture's end, not the file's: a longer sound or a phone's data track makes the file longer
        # (a real recording cut with `-c copy`: 0,47 s), and a stretch to the file's end would come out short and refused
        dur = picture_end(entrada, dur)
        # a stretch asked past the end of the picture (the editor's slack, or a sound a little longer than the picture:
        # the project's length is the file's) is lit up to the last frame and named and reported AS ASKED: past the
        # last frame there is nothing to light, and a stretch reported shorter would never cover a trecho that ends at
        # the file's end (every render would light that tail again)
        trechos = [(round(max(0.0, a), 3), round(b, 3)) for a, b in trechos]
        bad = [(a, b) for a, b in trechos if not (min(b, dur) - a >= 1 / fps)]
        if bad or not trechos:
            print(f"luz: trecho fora da gravação ({dur:.2f} s): {bad or 'nenhum'}", file=sys.stderr)
            return 2
    cutter = rv.Matte(W, H, LADO_DO_RECORTE)
    # the light's softness is in pixels of the recording the recipe was measured on (`medir`, its `largura`): a copy
    # of it at another size (the render's 1080p copy) is lit as the station lights the original and as the card shows
    w, h, k = cutter.w, cutter.h, cutter.w / (rec.get("largura") or W)
    if tipo == "ia":
        try:
            luz = LuzIA(rec, w, h, k)
        except OSError:
            print(f"luz: {pasta} não tem a luz da IA: rode antes `luz previas {pasta} --ia <prévia>`", file=sys.stderr)
            return 1
        offset = False
    else:
        luz = LuzGratis(np.asarray(Image.fromarray((alpha0 * 255).astype(np.uint8)).resize((w, h)), np.float32) / 255, k)
        offset = True
    if trechos is None:
        jobs = [(None, None, saida)]
        total = round(dur * fps)
    else:
        os.makedirs(saida, exist_ok=True)
        jobs = [(a, b, os.path.join(saida, f"{round(a * 1000)}-{round(b * 1000)}.mp4")) for a, b in trechos]
        total = sum(round((min(b, dur) - a) * fps) for a, b, _ in jobs)
    run = {"written": 0, "reads": 0, "said": time.time(), "started": started, "total": total, "too_long": None}
    feitos = []
    for de, ate, out in jobs:
        erro = lit_stretch(entrada, info, de, None if ate is None else min(ate, dur), out, luz, cutter, offset, size_out, R, fps, run)
        if erro:
            for f in [o for _, _, o in jobs] + [o + ".parte.mp4" for _, _, o in jobs]:
                os.path.exists(f) and os.remove(f)
            print(erro, file=sys.stderr)
            return 1
        feitos.append({"de": de, "ate": ate, "arquivo": os.path.abspath(out)} if de is not None
                      else {"arquivo": os.path.abspath(out)})
    took = time.time() - started
    seconds = total / fps
    print(json.dumps({**({"arquivo": feitos[0]["arquivo"]} if trechos is None else {"trechos": feitos}),
                      "tipo": tipo, "quadros": run["written"], "largura": size_out[0], "altura": size_out[1],
                      "fps": round(fps, 3),
                      "leituras": run["reads"]}))
    print(f"luz aplicar: {tipo} · {run['written']} quadros a {fps:g} por segundo · {size_out[0]}×{size_out[1]} · {took:.0f} s "
          f"({took / max(1e-6, seconds):.1f} s por segundo de vídeo) · "
          + (f"{len(jobs)} trechos, {seconds:.2f} s" if trechos is not None else f"a gravação {dur:.2f} s"),
          file=sys.stderr)
    return 0


def picture_end(path, fallback):
    """Where the picture ends on the file's clock (its video stream's own start + length), at most `fallback`; the
    file's length when the stream does not say it (a WebM)."""
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                              "stream=start_time,duration", "-of", "json", path],
                             capture_output=True, text=True, check=True).stdout
        s = json.loads(out)["streams"][0]
        end = float(s.get("start_time") or 0) + float(s["duration"])
    except (subprocess.CalledProcessError, KeyError, IndexError, ValueError, TypeError):
        return fallback
    return min(fallback, end) if fallback and end > 0 else (end if end > 0 else fallback)


def trecho_size(W, H):
    """A stretch's size: the recording's, its shorter side brought to LADO_DO_TRECHO (even sides)."""
    s = min(1.0, LADO_DO_TRECHO / min(W, H))
    return (W, H) if s >= 1 else (max(2, round(W * s / 2) * 2), max(2, round(H * s / 2) * 2))


def lit_stretch(entrada, info, de, ate, out, luz, cutter, offset, size_out, R, fps, run):
    """One stretch (or the whole file when `de` is None) through the light; None when written, else the reason."""
    W, H = size_out
    w, h = cutter.w, cutter.h
    whole = de is None
    span = [] if whole else ["-ss", f"{de:.3f}", "-t", f"{ate - de:.3f}"]
    sdr = rv.sdr_filter(info)
    temp = out + ".parte.mp4"
    # the same seek on both decodes: the encoder's `multiply` pairs the picture and the light by timestamp
    source = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", *span, "-i", entrada, "-vf",
                               f"{sdr}fps={R},scale={w}:{h}:flags=bilinear,format=rgb24", "-f", "rawvideo", "-"],
                              stdout=subprocess.PIPE)
    sound = (["-map", "0:a?", *(["-c:a", "copy"] if info["audio"] == "aac" else ["-c:a", "aac", "-b:a", "192k"])]
             if whole else ["-an"])
    encoder = subprocess.Popen(
        ["ffmpeg", "-nostdin", "-v", "error", "-y", *span, "-i", entrada, "-f", "rawvideo", "-pix_fmt", "gbrpf32le",
         "-s", f"{w}x{h * (2 if offset else 1)}", "-r", R, "-i", "-",
         "-filter_complex", graph(f"{sdr}fps={R},", W, H, w, h, offset, BT709), "-map", "[v]", *sound,
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
         # no timecode track copied from a camera's file (an iPhone's): the stretch is the picture alone
         "-map_metadata", "-1", "-write_tmcd", "0", "-movflags", "+faststart", temp],
        stdin=subprocess.PIPE,
    )
    size = w * h * 3
    t0 = 0.0 if whole else de
    held, last, prev_tiny, n = [], None, None, 0

    def write(small, raw):
        nonlocal n
        a, _ = cutter(small, raw, cores=False)
        # the AI light fades by the FILE's second (the key frame's place was measured on the file)
        encoder.stdin.write(planes(*luz(a, t0 + n / fps)))
        n += 1
        run["written"] += 1

    try:
        while True:
            buf = rv.read(source, size)
            if buf is None:
                for small in held:
                    write(small, last)
                break
            small = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
            tiny = tiny_of(small)
            moved = prev_tiny is not None and np.abs(tiny - prev_tiny).mean() > MUDOU
            prev_tiny = tiny
            if last is not None and len(held) + 1 < LER_ATE and not moved:
                held.append(small)
                continue
            raw = cutter.raw(small)
            run["reads"] += 1
            for j, other in enumerate(held):
                t = (j + 1) / (len(held) + 1)
                write(other, last * (1 - t) + raw * t)
            held = []
            write(small, raw)
            last = raw
            done, total = run["written"], run["total"]
            if run["too_long"] is None and total and done >= rv.PROJECT_AFTER:
                projected = (time.time() - run["started"]) / done * total
                if projected > rv.LONGEST_MIN * 60:
                    run["too_long"] = projected
                    break
            if time.time() - run["said"] >= rv.PROGRESS_S:
                run["said"] = time.time()
                left = (run["said"] - run["started"]) / done * (total - done) if total > done else 0
                print(f"luz: {done} de {total or '?'} quadros · {(run['said'] - run['started']) / 60:.0f} min · "
                      f"faltam ~{max(1, round(left / 60))} min", file=sys.stderr, flush=True)
    except BrokenPipeError:
        pass
    finally:
        try:
            encoder.stdin.close()
        except BrokenPipeError:
            pass
        encoder.wait()
        source.stdout.close()
        source.kill()
        source.wait()
    if run["too_long"]:
        return (f"luz: a luz levaria ~{round(run['too_long'] / 60)} min nesta máquina ({run['total']} quadros), mais "
                f"do que o pedido tem ({rv.LONGEST_MIN} min): nada foi feito, a luz fica a da gravação")
    if encoder.returncode != 0 or not n or not os.path.exists(temp):
        return "luz: o vídeo com a luz não foi escrito"
    # the same clock as the recording, measured: a cut, a word or a sentence of the project lands where it did
    want = (info["duration"] or 0) if whole else ate - de
    if abs(n - round(want * fps)) > 1:
        return f"luz: {n} quadros saíram de {round(want * fps)} esperados: não foi usado"
    feito = rv.probe(temp)
    if abs((feito["duration"] or 0) - want) > 2 / fps + 0.05:
        return f"luz: o vídeo com a luz saiu com {feito['duration']:.2f} s, o trecho tem {want:.2f} s: não foi usado"
    os.replace(temp, out)
    return None


def main(argv):
    parser = argparse.ArgumentParser(prog="luz", add_help=False)
    parser.add_argument("acao", choices=["medir", "previas", "aplicar"])
    parser.add_argument("entrada")
    parser.add_argument("pasta", nargs="?")
    parser.add_argument("--saida")
    parser.add_argument("--ia")
    parser.add_argument("--tipo", choices=["gratis", "ia"])
    parser.add_argument("--segundo", type=float)
    parser.add_argument("--trechos")
    try:
        args = parser.parse_args(argv)
    except SystemExit:
        print(__doc__.split("\n\n")[0], file=sys.stderr)
        return 2
    if args.acao == "medir":
        if not args.saida:
            print("uso: luz medir <gravação> --saida <pasta>", file=sys.stderr)
            return 2
        return medir(args.entrada, args.saida, args.segundo)
    if args.acao == "previas":
        return previas(args.entrada, args.ia)
    if not (args.pasta and args.tipo and args.saida):
        print("uso: luz aplicar <gravação> <pasta> --tipo gratis|ia --saida <luz.mp4> | --trechos <de-ate,…> "
              "--saida <pasta>", file=sys.stderr)
        return 2
    trechos = None
    if args.trechos is not None:
        try:
            trechos = [tuple(float(v) for v in t.split("-")) for t in args.trechos.split(",")]
            assert all(len(t) == 2 for t in trechos)
        except (ValueError, AssertionError):
            print("uso: --trechos de-ate[,de-ate…] em segundos da gravação", file=sys.stderr)
            return 2
    return aplicar(args.entrada, args.pasta, args.tipo, args.saida, trechos)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
