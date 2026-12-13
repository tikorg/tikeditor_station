"""recortar <video> --fundo <imagem> --saida <novo.mp4> [--previa]: the person of a recording over another ground.
recortar <video> --onde --saida <pessoa.json> [--cada <s>]: where the person and the head are, one frame every few seconds.

The person is read in every frame (MODNet, a portrait matte), whatever is behind: a wall, a shelf, a window, a
busy room. History: 2026-11-08 the tool measured the WALL's colour (the agent's numpy code of that day, plus u2net
once a second as a guard) and refused a ground that was not a plain wall; 2026-11-21 the owner saw Cliente A
over a generated office ("esse fundo ficou simplesmente PÉSSIMO"): his room is a wall with an air conditioner, a
marble counter and a dark table, the tool did not refuse it, and what came was a white rim around him, pieces of
the air conditioner over his head and of the counter by his belt. See `Matte`.

- THE PERSON: MODNet on every frame (every other one of a recording over 40 fps, the one between takes the
  mean of its two neighbours, moved onto its own edges).
- THE EDGE: the matte follows the frame's own edges, and stays where the picture did not move.
- THE MIX: an edge pixel is part old ground; that part is taken out with the colours measured beside it, and
  the new ground goes in its place, a little out of focus. What is all person is never redrawn.

Same frames, same rate, the sound copied: the speech's timings stay true. A HDR recording (iPhone HLG) is read
as SDR BT.709, and the result is tagged BT.709 like the rest of the project. A recording with nobody in it makes
nothing (exit 1).

`--previa`: six frames across the video, each on the new ground, in one image (`<saida>` with .jpg), in
seconds: look at it before the whole run. stdout: the path. stderr: one line with the frames.

The whole run writes a line on stderr every 20 s (frames done, minutes, minutes left): the station counts a tool's
output as life, and a run silent for 20 minutes is taken for a stall. After the first 8 s of video it projects
the whole run; past 40 minutes it stops there and makes nothing (exit 1), saying how long it would take.

`--onde` (2026-11-09, owner: the editor decides how to frame, so it has to know where the face is): the
person model (u2net human seg) on one frame every few seconds, the person's box and the head's (the top of the
person) as 0-to-1 of the frame, in a JSON the video project's `conferir` reads to say when a screen covers the
face. Nothing is made.
"""

import json
import os
import subprocess
import sys
import time

import numpy as np

# the work size of the edge (the longer side): the matte is refined here and grown to the video's size
WORK = 960
# MODNet reads the frame with its short side at this many pixels (its training size; 768 costs 2.4x the time
# and showed no better edge on Cliente A's frames)
MATTE_SIDE = 512
# over this many frames a second the model reads every other frame (a phone's 60 fps: twice the frames, the
# same movement)
EVERY_FRAME_UP_TO = 40
# the guided filter's window (work pixels each side) and how flat a patch must be to be smoothed
EDGE = 5
EDGE_EPS = 1e-3
# a pixel that changed less than this (grey levels, blurred) since the last frame is still: its matte keeps
# this share of the last one
STILL = 6.0
STILL_KEEP = 0.5
# the matte's soft skirt: under the first it is ground, over the second it is person
CHOKE = (0.15, 0.85)
# under this share of the frame as person, nobody is in it
NOBODY = 0.003
# the new ground's blur, as a share of the frame's longer side (1920: ~2 px)
SOFT = 0.0011
# the new video's longer side is never over this (a phone's 4K comes out 1440p, what a render reads at most:
# `recorte_do_render` cuts its pieces at 1440p too): 4K is 2.25x the pixels to mix and to write for nothing
LONGEST_SIDE = 2560
# a line on stderr this often (s) while the whole video runs: the station takes the tool's output as a sign of
# life, and a tool silent for 20 minutes is a stall that kills the order (yt5, 2026-11-09: a 2.5-minute
# recording ran silent in the foreground and the order died at 20 minutes)
PROGRESS_S = 20
# the projection of the whole run is made after this many frames, and a run projected longer than this many
# minutes stops there with the ground unchanged: the order has 90 minutes and still needs the script and renders
PROJECT_AFTER = 240
LONGEST_MIN = 40


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
         "stream=width,height,r_frame_rate,nb_read_packets,color_transfer,color_space,color_range:stream_side_data=rotation:"
         "format=duration", "-of", "json", path],
        capture_output=True, text=True, check=True,
    ).stdout
    parsed = json.loads(out)
    stream = parsed["streams"][0]
    num, den = (int(x) for x in stream["r_frame_rate"].split("/"))
    width, height = int(stream["width"]), int(stream["height"])
    rotation = next((int(s.get("rotation", 0)) for s in stream.get("side_data_list", []) if "rotation" in s), 0)
    if abs(rotation) % 180 == 90:
        width, height = height, width
    audio = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name", "-of", "csv=p=0", path],
        capture_output=True, text=True,
    ).stdout.strip()
    return {
        "width": width, "height": height, "fps": num / den, "rate": stream["r_frame_rate"],
        "frames": int(stream.get("nb_read_packets") or 0), "audio": audio or None,
        "duration": float(parsed.get("format", {}).get("duration") or 0),
        "transfer": stream.get("color_transfer"), "space": stream.get("color_space"),
        "range": stream.get("color_range"),
    }


def out_size(info):
    """The new video's size: the recording's, or `LONGEST_SIDE` on its longer side (even numbers)."""
    width, height = info["width"], info["height"]
    k = min(1, LONGEST_SIDE / max(width, height))
    return (width, height) if k == 1 else (round(width * k / 2) * 2, round(height * k / 2) * 2)


def sdr_filter(info):
    """The HDR → BT.709 chain of cortar.mjs / cor.mjs, or nothing for an SDR recording."""
    tin = info["transfer"] if info["transfer"] in ("arib-std-b67", "smpte2084") else None
    if not tin:
        return ""
    matrix = "bt2020c" if info["space"] == "bt2020c" else "bt2020nc"
    return (f"zscale=tin={tin}:min={matrix}:pin=bt2020:rin=tv:t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,"
            "tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,")


class Person:
    """u2net human seg on onnxruntime, loaded once: where the person is, 0 to 1, at the work size."""

    def __init__(self, size):
        import onnxruntime as ort

        models = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos")
        options = ort.SessionOptions()
        options.intra_op_num_threads = int(os.environ.get("TIK_RECORTE_CPUS", "2"))
        options.inter_op_num_threads = 1
        options.enable_cpu_mem_arena = False
        modelo = os.path.join(models, "u2net_human_seg.onnx")
        if not os.path.isfile(modelo):
            # one sentence, never a traceback (2026-11-10: `NO_SUCHFILE … u2net_human_seg.onnx` in 12 lines)
            sys.exit("recortar: o modelo que acha a pessoa não está nesta máquina (modelos/u2net_human_seg.onnx): "
                     "não dá para medir onde ela está. Isto é da estação, não do seu trabalho: siga sem `projeto "
                     "pessoa` e confira nos quadros (frame --peca <id> --bloco <cartão>) se algum cartão cobre o rosto.")
        self.session = ort.InferenceSession(modelo, options, providers=["CPUExecutionProvider"])
        self.size = size

    def __call__(self, frame):
        from PIL import Image

        small = np.asarray(Image.fromarray(frame).resize((320, 320), Image.BILINEAR), np.float32) / 255
        tensor = ((small - (0.485, 0.456, 0.406)) / (0.229, 0.224, 0.225)).transpose(2, 0, 1)[None].astype(np.float32)
        soft = self.session.run(None, {self.session.get_inputs()[0].name: tensor})[0][0][0]
        soft = (soft - soft.min()) / (soft.max() - soft.min() + 1e-8)
        return np.asarray(Image.fromarray((soft * 255).astype(np.uint8)).resize(self.size, Image.BILINEAR),
                          np.float32) / 255


class Face:
    """(2026-11-17) Where the FACE is, forehead to chin: UltraFace RFB-320 (MIT, `modelos/LEIA.md`, 1.3 MB) on
    onnxruntime. The head band of `where` (the top of the person) caught only the hair of a close selfie (Dr
    Cliente C's: 22-38 % of the height, his chin at 65 %), so no card ever "covered the face". A tall or wide frame
    is padded to the model's 4:3, never squashed. The biggest face of the frame is the speaker (a gold ornament
    once scored 0.95 beside him). No model on the machine = no face, as before."""

    LIMIAR = 0.7

    def __init__(self):
        self.session = None
        modelo = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos", "ultraface-rfb-320.onnx")
        if not os.path.isfile(modelo):
            return
        import onnxruntime as ort

        options = ort.SessionOptions()
        options.intra_op_num_threads = int(os.environ.get("TIK_RECORTE_CPUS", "2"))
        options.inter_op_num_threads = 1
        options.log_severity_level = 3
        self.session = ort.InferenceSession(modelo, options, providers=["CPUExecutionProvider"])

    def __call__(self, frame):
        """The biggest face of an RGB frame as [x0, y0, x1, y1], 0 to 1 of the frame, or None."""
        if self.session is None:
            return None
        from PIL import Image

        h, w = frame.shape[:2]
        if w * 3 < h * 4:
            cw, ch = int(round(h * 4 / 3)), h
        else:
            cw, ch = w, int(round(w * 3 / 4))
        ox, oy = (cw - w) // 2, (ch - h) // 2
        canvas = Image.new("RGB", (cw, ch), (127, 127, 127))
        canvas.paste(Image.fromarray(frame), (ox, oy))
        x = (np.asarray(canvas.resize((320, 240), Image.BILINEAR), np.float32) - 127.0) / 128.0
        scores, boxes = self.session.run(None, {self.session.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})
        s, b = scores[0, :, 1], boxes[0]
        b = b[s > self.LIMIAR]
        if not len(b):
            return None
        area = (b[:, 2] - b[:, 0]) * (b[:, 3] - b[:, 1])
        x0, y0, x1, y1 = b[int(np.argmax(area))]
        caixa = [(x0 * cw - ox) / w, (y0 * ch - oy) / h, (x1 * cw - ox) / w, (y1 * ch - oy) / h]
        caixa = [min(1.0, max(0.0, float(v))) for v in caixa]
        return [round(v, 3) for v in caixa] if caixa[2] > caixa[0] and caixa[3] > caixa[1] else None


class Matte:
    """The person's share of each pixel (0 ground, 1 person), one frame at a time, in order.

    2026-11-21, owner, on Cliente A over a generated office: "esse fundo ficou simplesmente PÉSSIMO". The tool
    measured the wall's colour, and his room is a wall with an air conditioner, a marble counter and a dark
    table: a white rim around him, pieces of the air conditioner over his head, the counter and a dark stain by
    his belt. A wall is no longer measured: MODNet (Apache-2.0, 25 MB, `modelos/LEIA.md`) reads the PERSON in
    every frame, whatever is behind (a shelf, a window, a busy room).

    - THE MATTE: MODNet on the frame with its short side at `MATTE_SIDE` (0.37 s on 2 CPUs).
    - THE EDGE: the matte follows the frame's own edges (a guided filter at the work size).
    - STILL: where the picture did not move since the last frame the matte keeps half of the last one, so a
      still shoulder does not shimmer; a moving hand is the new matte alone.
    - THE COLOUR: beside each edge pixel, the person's colour and the old ground's (`colours`): the mix takes
      the old ground out of an edge pixel, so no rim of the old wall comes over the new ground.
    """

    def __init__(self, width, height, side=None):
        """`side`: MODNet's short side when not `MATTE_SIDE` (the light reads it at 384: its edge is soft)."""
        import onnxruntime as ort

        scale = WORK / max(width, height)
        self.w, self.h = max(2, round(width * scale)), max(2, round(height * scale))
        k = (side or MATTE_SIDE) / min(self.w, self.h)
        self.mw, self.mh = max(32, round(self.w * k / 32) * 32), max(32, round(self.h * k / 32) * 32)
        modelo = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos", "modnet.onnx")
        if not os.path.isfile(modelo):
            sys.exit("recortar: o modelo que separa a pessoa do fundo não está nesta máquina (modelos/modnet.onnx): "
                     "não dá para trocar o fundo. Isto é da estação, não do seu trabalho: o fundo fica o da gravação, "
                     "e diga isso na resposta.")
        options = ort.SessionOptions()
        options.intra_op_num_threads = int(os.environ.get("TIK_RECORTE_CPUS", "2"))
        options.inter_op_num_threads = 1
        options.log_severity_level = 3
        self.session = ort.InferenceSession(modelo, options, providers=["CPUExecutionProvider"])
        self.gray = self.alpha = None
        self.frames = self.nobody = 0

    def raw(self, small):
        """MODNet's matte of a work-size RGB frame, at the work size."""
        from PIL import Image

        x = (np.asarray(Image.fromarray(small).resize((self.mw, self.mh), Image.BILINEAR), np.float32) - 127.5) / 127.5
        out = self.session.run(None, {self.session.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
        matte = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((self.w, self.h), Image.BILINEAR)
        return np.asarray(matte, np.float32) / 255

    def __call__(self, small, raw=None, still=True, cores=True):
        """The person's share of a work-size frame, and the colours beside its edge. `raw`: a matte already
        made for this frame (a 60 fps recording reads the model every other frame). `cores=False` (the light
        needs only the matte): no colours, None."""
        from scipy import ndimage as ndi

        raw = self.raw(small) if raw is None else raw
        gray = small.astype(np.float32) @ np.float32([0.299, 0.587, 0.114])
        a = guided(gray / 255, raw)
        if still and self.alpha is not None:
            moved = ndi.gaussian_filter(np.abs(gray - self.gray), 2)
            keep = STILL_KEEP * np.clip(1 - moved / STILL, 0, 1)
            a = a * (1 - keep) + self.alpha * keep
        self.gray, self.alpha = gray, a
        self.frames += 1
        if (a > 0.5).mean() < NOBODY:
            self.nobody += 1
        # the edge a little inside the person: the matte's soft skirt is the old ground
        a = np.clip((a - CHOKE[0]) / (CHOKE[1] - CHOKE[0]), 0, 1)
        return a, (colours(small, a) if cores else None)


def guided(guide, matte):
    """The matte moved onto the picture's own edges (He et al.'s guided filter, one grey guide, box windows)."""
    from scipy import ndimage as ndi

    box = lambda x: ndi.uniform_filter(x, 2 * EDGE + 1, mode="nearest")
    mi, mp = box(guide), box(matte)
    k = (box(guide * matte) - mi * mp) / (box(guide * guide) - mi * mi + EDGE_EPS)
    return np.clip(box(k) * guide + box(mp - k * mi), 0, 1)


def colours(small, a):
    """Beside each pixel (half the work size), the person's colour minus the old ground's, what an edge pixel
    lacks to be all person, and the person's colour itself (-1 where there is none). Where one of the two has
    no sure pixel near, nothing is added."""
    from scipy import ndimage as ndi

    q = (slice(None, None, 2), slice(None, None, 2))
    s = small[q].astype(np.float32)
    out = []
    for sure in (a[q] > 0.95, a[q] < 0.05):
        weight = sure.astype(np.float32)
        reach = ndi.gaussian_filter(weight, 3)
        colour = np.stack([ndi.gaussian_filter(s[..., c] * weight, 3) for c in range(3)], -1)
        out.append((colour / np.maximum(reach, 1e-4)[..., None], reach > 0.02))
    (person, has_person), (ground, has_ground) = out
    both = (has_person & has_ground)[..., None]
    # the person's colour too: an edge pixel is never pushed past it (a dark line along a blue sleeve, where the
    # matte said less person than there was and the light wall was taken out twice)
    return np.concatenate([np.where(both, person - ground, 0), np.where(both, person, -1)], -1).astype(np.float32)


def cover(image, width, height):
    """The new ground, scaled to cover the frame and cropped in the middle, a little out of focus: the lens
    is focused on the person, and a ground as sharp as the face reads as a pasted picture."""
    from PIL import Image, ImageFilter

    picture = Image.open(image).convert("RGB")
    scale = max(width / picture.width, height / picture.height)
    size = (max(width, round(picture.width * scale)), max(height, round(picture.height * scale)))
    picture = picture.resize(size, Image.LANCZOS)
    left, top = (size[0] - width) // 2, (size[1] - height) // 2
    picture = picture.crop((left, top, left + width, top + height))
    return np.asarray(picture.filter(ImageFilter.GaussianBlur(max(width, height) * SOFT)), np.uint8)


def compose(frame, alpha, lack, plate):
    """The person over the plate. Only the edge is mixed: what is all ground takes the plate, what is all
    person stays as it came, and an edge pixel gets back the person's colour the old ground took (`lack`)."""
    from PIL import Image

    height, width = frame.shape[:2]
    a = np.asarray(Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)).resize((width, height), Image.BILINEAR))
    out = np.where((a <= 1)[..., None], plate, frame)
    ys, xs = np.nonzero((a > 1) & (a < 254))
    h, w = lack.shape[:2]
    k = a[ys, xs].astype(np.float32)[:, None] / 255
    seen = frame[ys, xs].astype(np.float32)
    beside = lack[ys * h // height, xs * w // width]
    own = np.where(beside[:, 3:] < 0, seen, beside[:, 3:])
    person = np.clip(seen + (1 - k) * beside[:, :3], np.minimum(seen, own), np.maximum(seen, own))
    out[ys, xs] = np.clip(person * k + plate[ys, xs] * (1 - k) + 0.5, 0, 255).astype(np.uint8)
    return out


def frames_of(path, info, width, height, start=None, count=None, first=False):
    """`first`: `start` is half a frame before the wanted frame (`pessoa_between`), and that frame is the output's 0."""
    cmd = ["ffmpeg", "-v", "error"]
    if start is not None:
        cmd += ["-ss", f"{start:.6f}"]
    cmd += ["-i", path]
    if count is not None:
        cmd += ["-frames:v", str(count)]
    # constant frames at the stream's rate: the same frames for a prepared recording, and a phone's variable-rate
    # clip keeps its sound in step (the encoder writes at that rate)
    cmd += ["-vf", f"{'setpts=PTS-STARTPTS,' if first else ''}{sdr_filter(info)}scale={width}:{height}:flags=lanczos,"
                   "format=rgb24", "-fps_mode", "cfr",
            "-r", info["rate"], "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    return subprocess.Popen(cmd, stdout=subprocess.PIPE)


def read(pipe, size):
    buf = pipe.stdout.read(size)
    return buf if len(buf) == size else None


def small_of(frame, cutter):
    from PIL import Image

    return np.asarray(Image.fromarray(frame).resize((cutter.w, cutter.h), Image.BILINEAR))


def preview(entrada, plate_path, saida, info):
    from PIL import Image

    width, height = out_size(info)
    plate = cover(plate_path, width, height)
    cutter = Matte(width, height)
    duration = info["frames"] / info["fps"] if info["frames"] else 10
    tiles = []
    for i in range(6):
        at = duration * (i + 0.5) / 6
        pipe = frames_of(entrada, info, width, height, start=at, count=1)
        buf = read(pipe, width * height * 3)
        pipe.wait()
        if buf is None:
            continue
        frame = np.frombuffer(buf, np.uint8).reshape(height, width, 3)
        alpha, lack = cutter(small_of(frame, cutter), still=False)
        tiles.append(compose(frame, alpha, lack, plate))
    if not tiles:
        print("recortar: não consegui ler o vídeo", file=sys.stderr)
        return 1
    if cutter.nobody == cutter.frames:
        print("recortar: não achei ninguém nesse vídeo", file=sys.stderr)
        return 1
    tw = 640 if width >= height else 360
    th = round(tw * height / width)
    sheet = Image.new("RGB", (tw * 3, th * 2))
    for i, tile in enumerate(tiles):
        sheet.paste(Image.fromarray(tile).resize((tw, th), Image.LANCZOS), ((i % 3) * tw, (i // 3) * th))
    out = os.path.splitext(saida)[0] + ".jpg"
    sheet.save(out, quality=88)
    print(os.path.abspath(out))
    print(f"recortar: prévia de {len(tiles)} quadros · confira as bordas (mãos, cabelo) e se o fundo novo combina "
          "com a pessoa (tamanho, altura da câmera, luz) antes do vídeo todo", file=sys.stderr)
    return 0


def run(entrada, plate_path, saida, previa=False):
    started = time.time()
    try:
        info = probe(entrada)
    except Exception as error:  # ffprobe failed or the file has no picture
        print(f"recortar: o vídeo não abre: {type(error).__name__}", file=sys.stderr)
        return 1
    if previa:
        return preview(entrada, plate_path, saida, info)

    (width, height), fps = out_size(info), info["fps"]
    plate = cover(plate_path, width, height)
    cutter = Matte(width, height)
    step = 2 if fps > EVERY_FRAME_UP_TO else 1
    size = width * height * 3

    temp = saida + ".parte.mp4"
    source = frames_of(entrada, info, width, height)
    encoder = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{height}", "-r", info["rate"],
         "-i", "-", "-i", entrada, "-map", "0:v", "-map", "1:a?",
         # RGB → YUV in BT.709 (swscale's default is BT.601) and the frames tagged so: the project mixes in BT.709
         "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,"
                "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709",
         "-c:v", "libx264", "-preset", "medium", "-crf", "17",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
         # the sound as it came when MP4 holds it (AAC), else AAC
         *(["-c:a", "copy"] if info["audio"] == "aac" else ["-c:a", "aac", "-b:a", "192k"]),
         "-movflags", "+faststart", temp],
        stdin=subprocess.PIPE,
    )

    # the frames between two the model read wait for the second one: their matte starts as the mean of the two
    held, last, written, read_n = [], None, 0, 0
    # the frames that come out (the decode is at a constant rate: a phone's variable rate has more packets)
    total = round(info["duration"] * fps) or info["frames"]
    began = said = time.time()
    projected = too_long = None

    def write(frame, small, raw):
        nonlocal written
        alpha, lack = cutter(small, raw)
        encoder.stdin.write(compose(frame, alpha, lack, plate).tobytes())
        written += 1

    try:
        while True:
            buf = read(source, size)
            if buf is None:
                for frame, small in held:
                    write(frame, small, last)
                break
            frame = np.frombuffer(buf, np.uint8).reshape(height, width, 3)
            small = small_of(frame, cutter)
            read_n += 1
            if (read_n - 1) % step:
                held.append((frame, small))
                continue
            raw = cutter.raw(small)
            for other, other_small in held:
                write(other, other_small, (last + raw) / 2)
            held = []
            write(frame, small, raw)
            last = raw
            now = time.time()
            if total and projected is None and written >= PROJECT_AFTER:
                projected = (now - began) / written * total + (began - started)
                if projected > LONGEST_MIN * 60:
                    too_long = projected
                    break
            if now - said >= PROGRESS_S:
                said = now
                left = (now - began) / written * (total - written) if total > written else 0
                print(f"recortar: {written} de {total or '?'} quadros · {(now - started) / 60:.0f} min · "
                      f"faltam ~{max(1, round(left / 60))} min", file=sys.stderr, flush=True)
    finally:
        encoder.stdin.close()
        encoder.wait()
        source.stdout.close()
        source.wait()

    if too_long:
        os.path.exists(temp) and os.remove(temp)
        print(f"recortar: o vídeo todo levaria ~{round(too_long / 60)} min ({total} quadros, "
              f"{written / (time.time() - began):.1f} por segundo nesta máquina), mais do que o pedido tem: "
              "nada foi feito, o fundo fica o original", file=sys.stderr)
        return 1
    if cutter.nobody == cutter.frames:
        os.path.exists(temp) and os.remove(temp)
        print("recortar: não achei ninguém nesse vídeo", file=sys.stderr)
        return 1
    if encoder.returncode != 0 or not os.path.exists(temp):
        print("recortar: o vídeo novo não foi escrito", file=sys.stderr)
        return 1
    os.replace(temp, saida)
    seen = 1 - cutter.nobody / max(1, cutter.frames)
    print(os.path.abspath(saida))
    print(f"recortar: {written} quadros · {width}×{height} · {time.time() - started:.0f} s · a pessoa em {seen:.0%} dos "
          "quadros · o som e o tempo iguais ao original; confira a borda nos quadros", file=sys.stderr)
    return 0


# `--onde`: one frame this often (s), unless asked otherwise. 2026-11-17: every 2 s (it was 10: Cliente C put his
# hand on his head at 5,9 s and the face dropped 5 % between two samples), and never more than `WHERE_MAX` frames
# (~0.6 s each: a 10-minute recording is spread over 150 frames, about a minute and a half)
WHERE_EVERY = 2
WHERE_MAX = 150
# the head is the top of the person: this much of the frame's height under its top, never more than this share
# of the person's own height (measured on Cliente A's published video, 2026-11-09: 0.13 of the width wide)
HEAD_BAND = 0.16
HEAD_SHARE = 0.35


def sample_of(rgb, person, face, w, h, t):
    """One frame's measure: the person, the head band and the face (the same as `where`'s)."""
    rosto = face(rgb)
    mask = person(rgb) > 0.5
    rows, cols = np.where(mask.any(1))[0], np.where(mask.any(0))[0]
    if not len(rows):
        return {"t": t, "pessoa": None, "cabeca": None, **({"rosto": rosto} if rosto else {})}
    top, bottom = rows[0], rows[-1]
    # a face outside the person is not the speaker's (a poster, a gold ornament beside him)
    if rosto and not (rosto[0] < (cols[-1] + 1) / w and rosto[2] > cols[0] / w
                      and rosto[1] < (bottom + 1) / h and rosto[3] > top / h):
        rosto = None
    band = mask[top: top + max(1, min(round(HEAD_BAND * h), round(HEAD_SHARE * (bottom - top + 1))))]
    head = np.where(band.any(0))[0]
    r = lambda v, n: round(float(v) / n, 3)
    return {
        "t": t,
        "pessoa": [r(cols[0], w), r(top, h), r(cols[-1] + 1, w), r(bottom + 1, h)],
        "cabeca": [r(head[0], w), r(top, h), r(head[-1] + 1, w), r(top + len(band), h)],
        **({"rosto": rosto} if rosto else {}),
    }


# (2026-11-29, Cliente A's 5 cuts: "as vezes o Cliente A se move nos vídeos mas a gente não acompanha") a stretch
# that goes to a band of the split screen is measured this often, so the band can follow him: his 6-minute file had
# a frame every 2,5 s, and he leaned out of the middle and back between two of them
FOLLOW_EVERY = 0.5
# the longest stretch measured so densely (a band is a sentence or a subject: seconds, not minutes)
FOLLOW_MAX_S = 120


def where_between(entrada, saida, start, end, every=FOLLOW_EVERY):
    """`where`, but only from `start` to `end` of the file and a frame every `every` seconds, read in ONE pass of
    ffmpeg (a seek per frame costs ~0,6 s on a 4K file): what the station takes to follow a person in a band."""
    started = time.time()
    try:
        info = probe(entrada)
    except Exception as error:
        print(f"recortar: o vídeo não abre: {type(error).__name__}", file=sys.stderr)
        return 1
    width, height = info["width"], info["height"]
    duration = info["duration"] or info["frames"] / max(1.0, info["fps"])
    end = min(end, duration, start + FOLLOW_MAX_S)
    if not end > start:
        print("recortar: o trecho está fora do vídeo", file=sys.stderr)
        return 1
    scale = 480 / max(width, height)
    w, h = max(2, round(width * scale / 2) * 2), max(2, round(height * scale / 2) * 2)
    person = Person((w, h))
    face = Face()
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-i", entrada, "-t", f"{end - start:.3f}",
           "-vf", f"fps=1/{every},{sdr_filter(info)}scale={w}:{h}:flags=lanczos,format=rgb24",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    pipe = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    out = []
    n = 0
    while True:
        frame = read(pipe, w * h * 3)
        if frame is None:
            break
        t = round(start + n * every, 2)
        n += 1
        if t > end:
            break
        out.append(sample_of(np.frombuffer(frame, np.uint8).reshape(h, w, 3), person, face, w, h, t))
    pipe.stdout.close()
    pipe.wait()
    with open(saida, "w", encoding="utf-8") as f:
        json.dump({"video": os.path.basename(entrada), "segundos": round(duration, 2), "largura": width,
                   "altura": height, "cada": every, "de": round(start, 2), "ate": round(end, 2), "amostras": out},
                  f, ensure_ascii=False)
        f.write("\n")
    print(saida)
    print(f"recortar --onde: {len(out)} quadros de {start:.1f} a {end:.1f} s, um a cada {every:.3g} s, o rosto em "
          f"{sum(1 for a in out if a.get('rosto'))} · {time.time() - started:.0f} s", file=sys.stderr)
    return 0


def where(entrada, saida, every=WHERE_EVERY):
    """Where the person and the head are, one frame every `every` seconds: `src/edicao/pessoa.json` of the video
    project, read by its `conferir` (a screen over the face). Boxes are [x0, y0, x1, y1], 0 to 1 of the frame."""
    started = said = time.time()
    try:
        info = probe(entrada)
    except Exception as error:
        print(f"recortar: o vídeo não abre: {type(error).__name__}", file=sys.stderr)
        return 1
    width, height = info["width"], info["height"]
    scale = 480 / max(width, height)
    w, h = max(2, round(width * scale / 2) * 2), max(2, round(height * scale / 2) * 2)
    person = Person((w, h))
    face = Face()
    duration = info["duration"] or info["frames"] / max(1.0, info["fps"])
    every = max(every, duration / WHERE_MAX)
    # every frame inside the video: a 2 s clip measured every second is 0 and 1
    times = [round(t * every, 2) for t in range(max(1, -int(-duration // every)))]
    out = []
    for n, t in enumerate(times):
        pipe = frames_of(entrada, info, w, h, start=min(t, max(0.0, duration - 0.2)), count=1)
        frame = read(pipe, w * h * 3)
        pipe.stdout.close()
        pipe.wait()
        if frame is None:
            continue
        # the face itself, forehead to chin, when the detector found one (`projeto conferir` keeps cards off it)
        out.append(sample_of(np.frombuffer(frame, np.uint8).reshape(h, w, 3), person, face, w, h, t))
        if time.time() - said >= PROGRESS_S:
            said = time.time()
            print(f"recortar --onde: {n + 1} de {len(times)} quadros", file=sys.stderr, flush=True)
    with open(saida, "w", encoding="utf-8") as f:
        json.dump({"video": os.path.basename(entrada), "segundos": round(duration, 2), "largura": width,
                   "altura": height, "cada": every, "amostras": out}, f, ensure_ascii=False)
        f.write("\n")
    found = [a for a in out if a["cabeca"]]
    rostos = [a for a in out if a.get("rosto")]
    print(saida)
    print(f"recortar --onde: {len(out)} quadros, um a cada {every:.3g} s, a pessoa em {len(found)}, o rosto em {len(rostos)} · "
          f"{time.time() - started:.0f} s", file=sys.stderr)
    return 0


# (2026-12-07, dynamic edit: the person lit over a darkened ground, the person in front of a screen; CONTRATO_PEDIDOS 151)
# `--pessoa`: a stretch of the recording cut ONCE into one plain H.264 file the page composes (peca/Pessoa.tsx):
# two halves side by side along the frame's SHORT side (a landscape frame stacks them top and bottom, a portrait
# one left and right: both sides stay ≤ 4096, what a phone decodes), the first the person already multiplied by
# her matte over black (the edge's old ground taken out, `colours`), the second the matte in grey. No alpha codec:
# WebM with alpha plays nowhere on an iPhone, and HEVC with alpha is made only on a Mac. Same rate as the
# recording, from `de` (the file's 0 s is the recording's `de`), its matrix (BT.709 or BT.601) and its range (a
# full-range phone file gives a full-range cut): the render's colour mend of the recording (`faixaLimitada`, cor.tsx)
# then fits the cut too.
PESSOA_MAX_S = 60


def halves(width, height):
    """Where the second half (the matte) starts in the cut's file: (x, y) in px, and the file's size."""
    if width >= height:
        return (0, height), (width, height * 2)
    return (width, 0), (width * 2, height)


def premultiplied(frame, alpha, lack):
    """The person times her matte, over black: an edge pixel gets back the person's colour the old ground took
    (`compose`'s rule), so a light wall never rings the hair over a dark screen."""
    from PIL import Image

    height, width = frame.shape[:2]
    a = np.asarray(Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)).resize((width, height), Image.BILINEAR))
    k = a.astype(np.float32)[..., None] / 255
    out = (frame.astype(np.float32) * k)
    ys, xs = np.nonzero((a > 1) & (a < 254))
    h, w = lack.shape[:2]
    ke = k[ys, xs]
    seen = frame[ys, xs].astype(np.float32)
    beside = lack[ys * h // height, xs * w // width]
    own = np.where(beside[:, 3:] < 0, seen, beside[:, 3:])
    person = np.clip(seen + (1 - ke) * beside[:, :3], np.minimum(seen, own), np.maximum(seen, own))
    out[ys, xs] = person * ke
    return np.clip(out + 0.5, 0, 255).astype(np.uint8), a


def matrix_of(info):
    """The recording's matrix as ffmpeg names it (the cut keeps it: the page mends both the same way)."""
    return "smpte170m" if info.get("space") in ("smpte170m", "bt470bg") else "bt709"


def pessoa_between(entrada, saida, start, end):
    """The person of `start` to `end` of the recording, cut into one file (see `halves`). stdout: one JSON line (the
    file, `de` = `start` on the recording's frame grid, `ate`, frames, rate, size); stderr: one line with the
    frames, the seconds and the share of frames with somebody."""
    started = time.time()
    try:
        info = probe(entrada)
    except Exception as error:
        print(f"recortar: o vídeo não abre: {type(error).__name__}", file=sys.stderr)
        return 1
    duration = info["duration"] or info["frames"] / max(1.0, info["fps"])
    end = min(end, duration)
    # `de` on the recording's own frame grid: the cut's frame 0 is exactly a frame of the recording (the page plays
    # the two on one clock; a start between frames would put the person a frame off her picture). The seek goes
    # half a frame early, so that frame is the first one kept whatever the rounding.
    start = round(start * info["fps"]) / info["fps"]
    if not end > start:
        print("recortar: o trecho está fora do vídeo", file=sys.stderr)
        return 1
    if end - start > PESSOA_MAX_S:
        print(f"recortar: {end - start:.0f} s de uma vez é demais (até {PESSOA_MAX_S} s): recorte só o pedaço do bloco "
              "(--de e --ate do trecho sob ele, com 2 s de folga)", file=sys.stderr)
        return 2
    (width, height), fps = out_size(info), info["fps"]
    (mx, my), (fw, fh) = halves(width, height)
    cutter = Matte(width, height)
    step = 2 if fps > EVERY_FRAME_UP_TO else 1
    size = width * height * 3
    total = max(1, round((end - start) * fps))
    matriz = matrix_of(info)
    faixa = "pc" if info.get("range") == "pc" else "tv"
    temp = saida + ".parte.mp4"
    source = frames_of(entrada, info, width, height, start=max(0.0, start - 0.5 / fps), count=total, first=start > 0)
    encoder = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{fw}x{fh}", "-r", info["rate"],
         "-i", "-", "-an",
         "-vf", f"scale=out_color_matrix={'bt601' if matriz == 'smpte170m' else 'bt709'}:out_range={faixa},format=yuv420p,"
                f"setparams=color_primaries=bt709:color_trc=bt709:colorspace={matriz}:range={faixa}",
         # every frame a key frame would be 3x the size; a short GOP keeps the editor's seek near-exact
         "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-g", str(max(1, round(fps))),
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", matriz, "-color_range", faixa,
         "-movflags", "+faststart", temp],
        stdin=subprocess.PIPE,
    )
    canvas = np.zeros((fh, fw, 3), np.uint8)
    held, last, written, read_n = [], None, 0, 0
    said = time.time()

    def write(frame, small, raw):
        nonlocal written
        alpha, lack = cutter(small, raw)
        person, a = premultiplied(frame, alpha, lack)
        canvas[:height, :width] = person
        canvas[my:my + height, mx:mx + width] = a[..., None]
        encoder.stdin.write(canvas.tobytes())
        written += 1

    try:
        while True:
            buf = read(source, size)
            if buf is None:
                for frame, small in held:
                    write(frame, small, last)
                break
            frame = np.frombuffer(buf, np.uint8).reshape(height, width, 3)
            small = small_of(frame, cutter)
            read_n += 1
            if (read_n - 1) % step:
                held.append((frame, small))
                continue
            raw = cutter.raw(small)
            for other, other_small in held:
                write(other, other_small, (last + raw) / 2)
            held = []
            write(frame, small, raw)
            last = raw
            if time.time() - said >= PROGRESS_S:
                said = time.time()
                left = (said - started) / written * (total - written) if total > written else 0
                print(f"recortar --pessoa: {written} de {total} quadros · faltam ~{max(1, round(left / 60))} min",
                      file=sys.stderr, flush=True)
    finally:
        encoder.stdin.close()
        encoder.wait()
        source.stdout.close()
        source.wait()
    if written and cutter.nobody == cutter.frames:
        os.path.exists(temp) and os.remove(temp)
        print("recortar: não achei ninguém nesse trecho", file=sys.stderr)
        return 1
    if not written or encoder.returncode != 0 or not os.path.exists(temp):
        os.path.exists(temp) and os.remove(temp)
        print("recortar: o recorte não foi escrito", file=sys.stderr)
        return 1
    os.replace(temp, saida)
    seen = 1 - cutter.nobody / max(1, cutter.frames)
    took = time.time() - started
    # stdout: what the page needs to play it on the recording's clock (`Midia.pessoaRecortada`)
    print(json.dumps({"arquivo": os.path.abspath(saida), "de": round(start, 6), "ate": round(start + written / fps, 6),
                      "quadros": written, "fps": info["rate"], "largura": width, "altura": height}))
    print(f"recortar --pessoa: {written} quadros de {start:.3f} a {start + written / fps:.3f} s · {width}×{height} · "
          f"{took:.0f} s ({took / max(1e-6, written / fps):.1f} s por segundo de vídeo) · a pessoa em {seen:.0%} dos quadros",
          file=sys.stderr)
    return 0


def conferir():
    """The image's build: a synthetic frame through the whole path (matte, edge, mix)."""
    yy, xx = np.mgrid[0:360, 0:640]
    frame = np.full((360, 640, 3), 230, np.uint8)
    body = ((xx - 320) ** 2 / 120 ** 2 + (yy - 330) ** 2 / 160 ** 2) < 1
    frame[body] = (30, 50, 110)
    cutter = Matte(640, 360)
    alpha, lack = cutter(small_of(frame, cutter))
    assert alpha.shape == (cutter.h, cutter.w) and lack.shape[2] == 6
    out = compose(frame, alpha, lack, np.zeros((360, 640, 3), np.uint8))
    assert out.shape == frame.shape
    Person((64, 64))
    print("recortar --video: ok")
    return 0
