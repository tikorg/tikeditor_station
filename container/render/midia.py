# A customer's audio or photo made ready for a clone, inside the sandbox (the station process never
# decodes a customer's file: the executor runs this in the order image with no network, as `frame`).
#
#   python3 midia.py audio --entrada <file> --saida <out.mp3> [--inicio s] [--fim s] [--max s] [--voz]
#   python3 midia.py foto --entrada <file> --saida <out.jpg> [--lado 1024] [--vertical] [--qualidade 85]
#   python3 midia.py jpeg --entrada <file.png> --saida <out.jpg> --max-bytes <n>
#   python3 midia.py slide --entrada <clip.mp4> --por-cima <texts.png> --saida <out.mp4> --dura <s>
#   python3 midia.py fala --entrada <file> --saida <out.mp3>
#   python3 midia.py capa --entrada <still.png> --saida <out.jpg> [--largura 540] [--fundo #rrggbb] [--fundo-do-objeto]
#   python3 midia.py fundo-do-objeto --entrada <still.png>
#   python3 midia.py video --entrada <file> --saida <out.mp4> [--lado 3840]
#   python3 midia.py imagem --entrada <bytes from the web> --saida <out without extension> [--lado 2400]
#   python3 midia.py cena --entrada <pose.png> (--fundo <scene> | --cor <css>) --saida <out.jpg> --largura W --altura H
#                         --lugar <left,top,w,h> [--sombra <cx,cy,w>]
#   python3 midia.py vestir --entrada <drawn.png> --real <photo> --saida <out.png> [--no-rosto]
#   python3 midia.py medir --entrada <photo>
#   python3 midia.py dentes --entrada <clip.mp4> --saida <out.mp4>
#   python3 midia.py quadros --entrada <video> --saida <prefix> [--quantos 8] [--lado 1920]
#
# `audio`: any audio or video ffmpeg reads (webm/opus, m4a, mp4, mov, mp3, wav…) → mp3 mono 44.1 kHz
# 192 kbps, bit-exact (the same stretch cut twice gives the same bytes: the face cache keys on them).
# `--inicio/--fim` cut a stretch (the `rosto --de` dublagem); `--voz` is the voice clone's sample: a
# 60 Hz high-pass only, never noise removal (cleaning changes the timbre the clone copies; apptake's
# clone_voice.mjs), at most `--max` seconds. The source is copied (and hashed) before ffmpeg reads it,
# so the answer's `sha256Entrada` is of the bytes that were cut.
# `foto`: opened with Pillow, turned upright by its EXIF orientation, measured, and written as a JPEG
# no larger than `--lado` (what the face check's vision call sees). `--vertical` (2026-11-19) first cuts
# the upright picture to 9:16, what the face model gets (the face model answers the photo's own shape;
# 5 of the 8 clone photos in production were 3:4, 2:3 or 4:5): a wider picture loses its sides evenly, a
# taller one a third of the extra at the top and two thirds at the bottom (the head stays in).
# `jpeg`: a rendered slide as a JPEG at its own size, the best quality that fits `--max-bytes` (a
# Thumbnail's option: YouTube refuses a larger file). Never below quality 60: `grande` instead.
#
# `capa`: a still of a piece as the Galeria's picture (2026-11-15, `capas` in `baixar.ts`): what the still
# leaves transparent painted with `--fundo` (white by default), at most `--largura` wide, a JPEG.
# `--fundo-do-objeto` (2026-12-12): the ground is the 3D piece's, below; `--fundo` only when the still draws nothing.
#
# `fundo-do-objeto` (2026-12-12, the owner: "pode ser a opção B"): the ground of the 3D piece's video and of its
# cover, by the light of what a still with alpha draws (the product): a light product on a dark ground, a dark
# one on a light ground. Answers `{fundo, luz}`. ONE rule, read by `remotion.mjs` (the video of a 3D piece whose
# ground is `transparente`) and by `capa --fundo-do-objeto` (the Galeria's picture of it).
#
# `video` (2026-11-18): a paid bank's video as the station's other bank files are: H.264, yuv420p, no sound, the
# longer side at most `--lado`, +faststart (Magnific hands the studio original: a 9,6 s clip was ProRes 4444
# 4096×2160 with alpha and a timecode track, 150 MB; 12 MB here). Already H.264 yuv420p within the size: copied.
#
# `imagem` (2026-11-18, `pesquisa imagem`): a file the gateway downloaded from a web page, decoded HERE and
# written again (PNG when it has transparency, else JPEG q92), upright, the longer side at most `--lado`, only
# its first frame. Only JPEG, PNG, WebP, GIF and AVIF are read; a decompression bomb (past 60 MP) or anything
# Pillow does not open is `ilegivel`. The station never decodes the web's bytes: only this re-encoding enters
# `/work`. Answers the file written, its size, whether it kept an alpha channel, and the original's format.
#
# `cena` (2026-12-02, `rosto --imagem` with a pose): the scene a drawn character speaks in, built the way the
# video's frame draws it: the trecho's picture covering W×H from its centre (`objectFit: cover`), or a plain
# colour; the card's soft shadow under the feet (an ellipse `w` wide, 0,16 of it tall, 0,26 dark at its centre);
# the pose (transparent) resized to its place and laid on top. A JPEG q92. The face model then moves the mouth
# of a character exactly where the `personagem` card had him, so the caption and the cards the agent placed
# around the card stay off his face (an image model asked to put him "in the lower half" drew him at the top).
#
# `vestir` (2026-12-20, `imagem editar --visual`): the clone in other clothes, with glasses or on another ground: the
# person's own face, from the clone's photo, put back over the picture the model drew (`vestir.py` says why and how).
# A drawing that does not serve (another pose, another light on the face…) is an `erro` with its reason as the code.
#
# `medir` (2026-12-26, CONTRATO_PEDIDOS 229): the face of a clone's photo in numbers, with no paid call: how wide it is
# in the 9:16 the face model gets (`larguraPct`), the head's up-and-down angle (`cabeca`, negative = down) and turn
# (`giro`). Without the mesh on this machine, or with the face turned too far, `cabeca` is null (not measured).
# `quadros` (229): the best moments of the video a person records for the clone, as JPEGs `<prefix>-1.jpg`…, best first:
# one frame each 0,6 s, scored by facing the camera, the head level, the mouth closed, the eyes open and the sharpness,
# at least 2,5 s apart. The frames are the video's own (at most `--lado` on the longer side), nothing redrawn.
#
# `fala`: the speech of a long recording for the cloud transcription (the Cortes style): mp3 mono 16 kHz 48 kbps,
# ~22 MB per hour, read straight from the file (never copied: it may be tens of GB).
#
# One NDJSON line on stdout: {"tipo":"ok","resultado":{…}} (exit 0) or {"tipo":"erro","erro":{"codigo",
# "mensagem"}} (exit 1). Codes: `ilegivel` (not a file ffmpeg or Pillow opens), `sem_som` (no audio
# stream), `corte` (the stretch is outside the file).
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile

AUDIO = ["-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", "-map_metadata", "-1",
         "-fflags", "+bitexact", "-flags:a", "+bitexact"]


def answer(result):
    print(json.dumps({"tipo": "ok", "resultado": result}))
    return 0


def fail(codigo, mensagem):
    print(json.dumps({"tipo": "erro", "erro": {"codigo": codigo, "mensagem": mensagem[:500]}}))
    return 1


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as source:
        for chunk in iter(lambda: source.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type:format=duration", "-of", "json", path],
        capture_output=True, text=True,
    )
    if out.returncode != 0:
        return None
    data = json.loads(out.stdout or "{}")
    streams = [s.get("codec_type") for s in data.get("streams", [])]
    try:
        duration = float(data.get("format", {}).get("duration"))
    except (TypeError, ValueError):
        duration = None
    return {"som": "audio" in streams, "segundos": duration}


def volume(path):
    report = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    mean = re.search(r"mean_volume:\s*(-?[\d.]+|-inf) dB", report)
    peak = re.search(r"max_volume:\s*(-?[\d.]+|-inf) dB", report)
    as_db = lambda m: None if not m else (-120.0 if m.group(1) == "-inf" else float(m.group(1)))
    return as_db(mean), as_db(peak)


def audio(args):
    with tempfile.TemporaryDirectory() as tmp:
        source = os.path.join(tmp, "fonte" + os.path.splitext(args.entrada)[1].lower()[:6])
        shutil.copyfile(args.entrada, source)
        entrada = sha256(source)
        facts = probe(source)
        if facts is None:
            return fail("ilegivel", "o arquivo não abre como áudio ou vídeo")
        if not facts["som"]:
            return fail("sem_som", "o arquivo não tem som")

        cut = []
        if args.inicio is not None or args.fim is not None:
            start = args.inicio or 0.0
            end = args.fim
            total = facts["segundos"]
            if start < 0 or end is None or end <= start or (total is not None and start >= total):
                return fail("corte", f"o trecho {start}–{end} s não está no arquivo ({total} s)")
            cut = ["-ss", f"{start:.3f}", "-t", f"{end - start:.3f}"]
        limit = ["-t", f"{args.max:.3f}"] if args.max and not cut else []
        filters = ["-af", "highpass=f=60"] if args.voz else []

        made = subprocess.run(
            ["ffmpeg", "-v", "error", "-y", *cut, "-i", source, *limit, "-vn", "-map", "0:a:0", *filters, *AUDIO,
             args.saida],
            capture_output=True, text=True,
        )
        if made.returncode != 0:
            return fail("ilegivel", made.stderr.strip().splitlines()[-1] if made.stderr.strip() else "ffmpeg falhou")

    out = probe(args.saida)
    if out is None or not out["segundos"]:
        return fail("ilegivel", "o áudio convertido saiu vazio")
    mean, peak = volume(args.saida)
    return answer({
        "segundos": round(out["segundos"], 3),
        "segundosEntrada": round(facts["segundos"], 3) if facts["segundos"] else None,
        "volumeMedioDb": mean,
        "volumePicoDb": peak,
        "sha256Entrada": entrada,
        "sha256": sha256(args.saida),
    })


def vertical(picture):
    """The upright picture cut to 9:16 (`foto --vertical`); already 9:16 (within 0,5%) = as it is."""
    width, height = picture.size
    if abs(width / height - 9 / 16) <= 0.005 * 9 / 16:
        return picture
    if width / height > 9 / 16:  # wider: the sides go, evenly
        new_width = max(2, int(height * 9 / 16) // 2 * 2)
        left = (width - new_width) // 2
        return picture.crop((left, 0, left + new_width, height))
    new_height = max(2, int(width * 16 / 9) // 2 * 2)  # taller: a third of the extra on top
    top = (height - new_height) // 3
    return picture.crop((0, top, width, top + new_height))


def deitada(picture):
    """(2026-12-20) The upright picture cut to 16:9 (`foto --deitada`), from its middle; already 16:9 = as it is."""
    width, height = picture.size
    if abs(width / height - 16 / 9) <= 0.005 * 16 / 9:
        return picture
    if width / height > 16 / 9:
        new_width = max(2, int(height * 16 / 9) // 2 * 2)
        left = (width - new_width) // 2
        return picture.crop((left, 0, left + new_width, height))
    new_height = max(2, int(width * 9 / 16) // 2 * 2)
    top = (height - new_height) // 2
    return picture.crop((0, top, width, top + new_height))


def foto(args):
    from PIL import Image, ImageOps

    try:
        with Image.open(args.entrada) as image:
            orientation = image.getexif().get(0x0112, 1)
            upright = ImageOps.exif_transpose(image)
            width, height = upright.size
            if upright.mode in ("RGBA", "LA", "P"):
                upright = upright.convert("RGBA")
                ground = Image.new("RGB", upright.size, (255, 255, 255))
                ground.paste(upright, mask=upright.split()[-1])
                upright = ground
            else:
                upright = upright.convert("RGB")
            if args.vertical:
                upright = vertical(upright)
            if args.deitada:
                upright = deitada(upright)
            upright.thumbnail((args.lado, args.lado))
            upright.save(args.saida, "JPEG", quality=args.qualidade)
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"a foto não abre: {type(error).__name__}")

    return answer({
        "largura": width,
        "altura": height,
        "girada": orientation not in (None, 1),
        "saidaLargura": upright.size[0],
        "saidaAltura": upright.size[1],
    })


def numeros(texto, quantos):
    partes = [float(p) for p in texto.split(",")]
    if len(partes) != quantos:
        raise ValueError(texto)
    return partes


def cena(args):
    from PIL import Image, ImageColor, ImageOps

    largura, altura = args.largura, args.altura
    try:
        left, top, w, h = numeros(args.lugar, 4)
        sombra = numeros(args.sombra, 3) if args.sombra else None
    except ValueError:
        return fail("ilegivel", "--lugar left,top,w,h e --sombra cx,cy,w são números")
    if w < 1 or h < 1:
        return fail("ilegivel", "o lugar do personagem não tem tamanho")

    try:
        if args.fundo:
            with Image.open(args.fundo) as image:
                fundo = ImageOps.exif_transpose(image).convert("RGB")
            fundo = ImageOps.fit(fundo, (largura, altura), Image.LANCZOS, centering=(0.5, 0.5))
        else:
            fundo = Image.new("RGB", (largura, altura), ImageColor.getrgb(args.cor or "#000000"))
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"o fundo não abre: {type(error).__name__}")

    try:
        with Image.open(args.entrada) as image:
            pose = image.convert("RGBA")
    except Exception as error:
        return fail("ilegivel", f"a pose não abre: {type(error).__name__}")

    if sombra:
        cx, cy, sw = sombra
        sw = max(2, round(sw))
        sh = max(2, round(sw * 0.16))
        # CSS `radial-gradient(closest-side, 0,26 → 0)`: linear from the centre to the ellipse's edge, 0 outside it
        mascara = Image.new("L", (sw, sh), 0)
        mascara.putdata([
            round(66 * max(0.0, 1 - (((x + 0.5 - sw / 2) / (sw / 2)) ** 2 + ((y + 0.5 - sh / 2) / (sh / 2)) ** 2) ** 0.5))
            for y in range(sh) for x in range(sw)
        ])
        fundo.paste(Image.new("RGB", (sw, sh), (20, 20, 40)), (round(cx - sw / 2), round(cy - sh / 2)), mascara)

    pose = pose.resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS)
    fundo.paste(pose, (round(left), round(top)), pose)
    fundo.save(args.saida, "JPEG", quality=92)

    return answer({"largura": largura, "altura": altura})


def jpeg(args):
    from PIL import Image

    try:
        with Image.open(args.entrada) as source:
            picture = source.convert("RGB")
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"a imagem não abre: {type(error).__name__}")

    for quality in (92, 88, 84, 80, 75, 70, 65, 60):
        picture.save(args.saida, "JPEG", quality=quality, optimize=True, progressive=True, subsampling=0 if quality >= 88 else 2)
        bytes_ = os.path.getsize(args.saida)
        if bytes_ <= args.max_bytes:
            return answer({"largura": picture.size[0], "altura": picture.size[1], "qualidade": quality, "bytes": bytes_})

    os.remove(args.saida)
    return fail("grande", f"a imagem não coube em {args.max_bytes} bytes")


# `fundo-do-objeto`: past this light (0 to 1, the mean grey of what the still draws) the product is light
OBJETO_CLARO = 0.5
# (12-12, the owner: "o preto não precisava ser tão preto") a graphite, not black
FUNDO_DO_OBJETO_CLARO = "#2a2a2d"
FUNDO_DO_OBJETO_ESCURO = "#f5f5f5"


def luz_do_objeto(picture):
    """The mean grey (0 to 1) of what an RGBA picture draws (alpha from 128), None when it draws nothing."""
    from PIL import ImageStat

    drawn = picture.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
    if drawn.getbbox() is None:
        return None
    return ImageStat.Stat(picture.convert("L"), drawn).mean[0] / 255


def fundo_do_objeto_de(picture):
    luz = luz_do_objeto(picture)
    if luz is None:
        return None, None
    return (FUNDO_DO_OBJETO_CLARO if luz > OBJETO_CLARO else FUNDO_DO_OBJETO_ESCURO), luz


def fundo_do_objeto(args):
    from PIL import Image

    try:
        with Image.open(args.entrada) as source:
            picture = source.convert("RGBA")
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"a imagem não abre: {type(error).__name__}")

    fundo, luz = fundo_do_objeto_de(picture)
    if fundo is None:
        return fail("vazio", "a imagem não desenha nada")
    return answer({"fundo": fundo, "luz": round(luz, 3)})


def capa(args):
    from PIL import Image

    fundo = args.fundo or "#ffffff"
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", fundo):
        return fail("fundo", "--fundo: uma cor #rrggbb")

    try:
        with Image.open(args.entrada) as source:
            picture = source.convert("RGBA")
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"a imagem não abre: {type(error).__name__}")

    if args.fundo_do_objeto:
        fundo = fundo_do_objeto_de(picture)[0] or fundo

    ground = Image.new("RGBA", picture.size, tuple(int(fundo[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    flat = Image.alpha_composite(ground, picture).convert("RGB")
    if flat.size[0] > args.largura:
        height = max(1, round(flat.size[1] * args.largura / flat.size[0]))
        flat = flat.resize((args.largura, height), Image.LANCZOS)
    flat.save(args.saida, "JPEG", quality=85, optimize=True, progressive=True)

    return answer({"largura": flat.size[0], "altura": flat.size[1], "bytes": os.path.getsize(args.saida), "fundo": fundo})


def fala(args):
    facts = probe(args.entrada)
    if facts is None:
        return fail("ilegivel", "não consegui abrir este arquivo")
    # --ate (2026-11-18): only the first seconds (`transcrever --ate` inside an order)
    until = ["-t", str(args.ate)] if args.ate else []
    done = subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", args.entrada, *until, "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000",
         "-c:a", "libmp3lame", "-b:a", "48k", args.saida],
        capture_output=True,
        text=True,
    )
    if done.returncode != 0:
        return fail("sem_som", done.stderr[-400:] or "o arquivo não tem som")
    out = probe(args.saida)
    if out is None or not out["segundos"]:
        return fail("sem_som", "o áudio saiu vazio")
    return answer({"segundos": round(out["segundos"], 3)})


def video(args):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=codec_name,pix_fmt,width,height:format=duration", "-of", "json", args.entrada],
        capture_output=True, text=True,
    )
    data = json.loads(out.stdout or "{}") if out.returncode == 0 else {}
    streams = data.get("streams") or []
    if not streams:
        return fail("ilegivel", "o arquivo não tem vídeo")
    stream = streams[0]
    width, height = int(stream.get("width") or 0), int(stream.get("height") or 0)
    if not width or not height:
        return fail("ilegivel", "o vídeo não diz o tamanho")
    pronto = (stream.get("codec_name") == "h264" and stream.get("pix_fmt") == "yuv420p"
              and max(width, height) <= args.lado)
    if pronto:
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", args.entrada, "-map", "0:v:0", "-an",
               "-c:v", "copy", "-movflags", "+faststart", args.saida]
    else:
        scale = (f"scale='if(gte(iw,ih),min({args.lado},iw),-2)':'if(gte(iw,ih),-2,min({args.lado},ih))'"
                 ":flags=lanczos,format=yuv420p")
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", args.entrada, "-map", "0:v:0", "-an",
               "-vf", scale, "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
               "-movflags", "+faststart", args.saida]
    done = subprocess.run(cmd, capture_output=True, text=True)
    if done.returncode != 0:
        return fail("ilegivel", done.stderr[-400:] or "o vídeo não converteu")
    check = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height:format=duration", "-of", "json", args.saida],
        capture_output=True, text=True,
    )
    made = json.loads(check.stdout or "{}") if check.returncode == 0 else {}
    made_stream = (made.get("streams") or [{}])[0]
    try:
        seconds = round(float(made.get("format", {}).get("duration")), 3)
    except (TypeError, ValueError):
        seconds = None
    if not made_stream.get("width") or not seconds:
        return fail("ilegivel", "o vídeo saiu vazio")
    return answer({
        "largura": int(made_stream["width"]), "altura": int(made_stream["height"]), "segundos": seconds,
        "bytes": os.path.getsize(args.saida), "convertido": not pronto,
        "codecEntrada": stream.get("codec_name"), "larguraEntrada": width, "alturaEntrada": height,
    })


IMAGEM_FORMATOS = {"JPEG", "MPO", "PNG", "WEBP", "GIF", "AVIF"}


def slide_em_video(args):
    """(2026-12-25, CONTRATO_PEDIDOS 224) A slide that moves: its clip under the picture of its texts.

    The texts come as a PNG the size of the slide, transparent where the clip shows, drawn by the same engine as the
    still slide: letter by letter the same. The sound is the clip's own (2026-12-29, 258:
    the screen's effects); a clip with none goes out with a silent track (Instagram refuses a carousel's video without one).
    """
    if not os.path.isfile(args.por_cima):
        return fail("ilegivel", "a imagem dos textos não existe")
    from PIL import Image

    with Image.open(args.por_cima) as textos:
        w, h = (lado - lado % 2 for lado in textos.size)
    # the PNG is full-range RGB: turned into the clip's own BT.709, or its brand colour would come out off
    grafo = (f"[0:v]fps=30,scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h},"
             f"tpad=stop_mode=clone:stop_duration=1,format=yuv444p[v];"
             f"[1:v]scale={w}:{h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuva444p[p];"
             f"[v][p]overlay=format=yuv444,setsar=1,format=yuv420p[o]")
    faixas = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", args.entrada],
        capture_output=True, text=True,
    ).stdout.strip()
    # (padded, so a sound shorter than its picture never cuts the slide)
    som = f"[{'0:a:0' if faixas else '2:a'}]aresample=48000,apad[s]"
    done = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", args.entrada, "-loop", "1", "-framerate", "30", "-i", args.por_cima,
         "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-filter_complex", f"{grafo};{som}", "-map", "[o]", "-map", "[s]",
         "-t", f"{args.dura:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-profile:v", "high",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
         "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", args.saida],
        capture_output=True, text=True,
    )
    if done.returncode != 0:
        return fail("ilegivel", done.stderr[-400:] or "o vídeo do slide não saiu")
    return answer({"largura": w, "altura": h, "segundos": args.dura, "bytes": os.path.getsize(args.saida)})


def imagem(args):
    import warnings

    from PIL import Image, ImageOps

    Image.MAX_IMAGE_PIXELS = 60_000_000
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(args.entrada) as source:
                formato = source.format
                if formato not in IMAGEM_FORMATOS:
                    return fail("ilegivel", f"não é uma foto: {formato}")
                source.seek(0)
                source.load()
                upright = ImageOps.exif_transpose(source)
                alfa = upright.mode in ("RGBA", "LA", "PA") or (upright.mode == "P" and "transparency" in upright.info)
                picture = upright.convert("RGBA" if alfa else "RGB")
                if alfa and picture.getchannel("A").getextrema()[0] >= 250:
                    # an alpha channel that hides nothing: a plain photo
                    picture = picture.convert("RGB")
                    alfa = False
                picture.thumbnail((args.lado, args.lado), Image.LANCZOS)
                saida = args.saida + (".png" if alfa else ".jpg")
                if alfa:
                    picture.save(saida, "PNG", optimize=True)
                else:
                    picture.save(saida, "JPEG", quality=92, optimize=True)
    except Exception as error:  # Pillow raises many kinds (and the bomb warning, made an error)
        return fail("ilegivel", f"a imagem não abre: {type(error).__name__}")

    return answer({
        "arquivo": os.path.basename(saida),
        "largura": picture.size[0],
        "altura": picture.size[1],
        "alfa": alfa,
        "formato": formato,
        "bytes": os.path.getsize(saida),
        "sha256": sha256(saida),
    })


def glb(args):
    """A generated object's .glb: checked, and its painted texture (a huge PNG) written again as a JPEG.

    The mesh is never touched. Measured on a car of 200 000 triangles: 20.6 MB → 6.9 MB, the same picture.
    """
    import io
    import json
    import struct

    from PIL import Image

    Image.MAX_IMAGE_PIXELS = 120_000_000
    try:
        data = open(args.entrada, "rb").read()
        if len(data) < 28 or data[:4] != b"glTF":
            return fail("ilegivel", "não é um arquivo .glb")
        versao, total = struct.unpack("<II", data[4:12])
        if versao != 2 or total != len(data):
            return fail("ilegivel", "o .glb está cortado ou é de outra versão")
        n, tipo = struct.unpack("<I4s", data[12:20])
        if tipo != b"JSON" or 20 + n + 8 > len(data):
            return fail("ilegivel", "o .glb não tem a descrição")
        doc = json.loads(data[20:20 + n])
        m, tipo = struct.unpack("<I4s", data[20 + n:28 + n])
        if tipo != b"BIN\0" or 28 + n + m > len(data):
            return fail("ilegivel", "o .glb não tem os dados")
        corpo = data[28 + n:28 + n + m]
        if len(doc.get("buffers", [])) != 1 or "uri" in doc["buffers"][0]:
            return fail("ilegivel", "o .glb aponta para arquivos de fora")
        if any("uri" in imagem for imagem in doc.get("images", [])):
            return fail("ilegivel", "o .glb aponta para imagens de fora")
        if not doc.get("meshes"):
            return fail("ilegivel", "o .glb não tem nenhuma forma")
        triangulos = 0
        for malha in doc["meshes"]:
            for parte in malha.get("primitives", []):
                conta = doc["accessors"][parte["indices"] if "indices" in parte else parte["attributes"]["POSITION"]]
                triangulos += int(conta["count"]) // 3
        de_imagem = {imagem["bufferView"]: i for i, imagem in enumerate(doc.get("images", [])) if "bufferView" in imagem}
        partes, vistas, onde = [], [], 0
        for i, vista in enumerate(doc.get("bufferViews", [])):
            inicio = int(vista.get("byteOffset", 0))
            dado = corpo[inicio:inicio + int(vista["byteLength"])]
            if len(dado) != int(vista["byteLength"]):
                return fail("ilegivel", "o .glb está cortado")
            if i in de_imagem:
                with Image.open(io.BytesIO(dado)) as figura:
                    if figura.format not in ("PNG", "JPEG", "WEBP"):
                        return fail("ilegivel", f"textura que não é imagem: {figura.format}")
                    figura.load()
                    vazada = figura.mode in ("RGBA", "LA") and figura.getchannel("A").getextrema()[0] < 250
                    if not vazada:
                        pintura = figura.convert("RGB")
                        pintura.thumbnail((args.lado, args.lado), Image.LANCZOS)
                        saida = io.BytesIO()
                        pintura.save(saida, "JPEG", quality=88, optimize=True)
                        dado = saida.getvalue()
                        doc["images"][de_imagem[i]]["mimeType"] = "image/jpeg"
            vista = dict(vista)
            vista["byteOffset"] = onde
            vista["byteLength"] = len(dado)
            vistas.append(vista)
            partes.append(dado + b"\0" * ((4 - len(dado) % 4) % 4))
            onde += len(partes[-1])
        doc["bufferViews"] = vistas
        doc["buffers"] = [{"byteLength": onde}]
        texto = json.dumps(doc, separators=(",", ":")).encode()
        texto += b" " * ((4 - len(texto) % 4) % 4)
        binario = b"".join(partes)
        saida = args.saida + ".glb"
        with open(saida, "wb") as arquivo:
            arquivo.write(b"glTF" + struct.pack("<II", 2, 12 + 8 + len(texto) + 8 + len(binario)))
            arquivo.write(struct.pack("<I", len(texto)) + b"JSON" + texto)
            arquivo.write(struct.pack("<I", len(binario)) + b"BIN\0" + binario)
    except Exception as error:  # a broken file fails in many ways: none of them is ours
        return fail("ilegivel", f"o .glb não abre: {type(error).__name__}")

    return answer({
        "arquivo": os.path.basename(saida),
        "bytes": os.path.getsize(saida),
        "antes": len(data),
        "triangulos": triangulos,
        "texturas": len(de_imagem),
        "sha256": sha256(saida),
    })


def vestir_clone(args):
    from PIL import Image, ImageOps

    here = os.path.dirname(os.path.abspath(__file__))
    sys.dont_write_bytecode = True
    sys.path[:0] = [here, os.path.join(here, "..", "tools")]

    import rostos
    import vestir

    try:
        with Image.open(args.real) as image:
            real = ImageOps.exif_transpose(image).convert("RGB")
        with Image.open(args.entrada) as image:
            nova = ImageOps.exif_transpose(image).convert("RGB")
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"a foto não abre: {type(error).__name__}")

    session = rostos.detector()

    try:
        saida, medida = vestir.vestir(real, nova, lambda p: rostos.faces_of(session, p), args.no_rosto)
    except vestir.Recusa as recusa:
        return fail(recusa.codigo, json.dumps(recusa.medida))

    saida.save(args.saida, "PNG")

    return answer({"largura": saida.size[0], "altura": saida.size[1], "medida": medida})


# `quadros`: one frame this often, never more than QUADROS_MAX of a video, nor past QUADROS_ATE seconds of it
QUADROS_PASSO = 0.6
QUADROS_MAX = 150
QUADROS_ATE = 300
# never the very first or last instant (a hand reaching the phone)
QUADROS_BORDA = 0.5
QUADROS_LONGE = 2.5
# lips this close are closed (still photos: 0,008 to 0,013; talking: 0,1 to 0,24)
BOCA_FECHADA = 0.013
# the lids under this share of the person's own middle: closing (a blink: half)
PISCADA = 0.85
# the face under this share of the video's own middle sharpness: moving (seen: 0,6 and 0,71 blurred; 0,87 and up fine)
TREMIDO = 0.8
HDR = ("arib-std-b67", "smpte2084")
# the side of a close, in heights of the face (`closes`)
CLOSE = 1.75


def ferramentas_do_rosto():
    """`rostos` (YuNet) and the mesh, from the tools' folder."""
    here = os.path.dirname(os.path.abspath(__file__))
    sys.dont_write_bytecode = True
    sys.path[:0] = [here, os.path.join(here, "..", "tools")]

    import malha_do_rosto
    import rostos

    return rostos, malha_do_rosto


def rosto_medido(rostos, session, malha, picture, cuts=None):
    """The biggest face of a picture: its share of the 9:16 the face model gets, its angles, mouth, eyes; or None."""
    faces = rostos.faces_of(session, picture)
    if not faces:
        return None
    _, box, points = max(faces, key=lambda f: (f[1][2] - f[1][0]) * (f[1][3] - f[1][1]))
    width, height = picture.size
    found = {"caixa": tuple(float(v) for v in box), "larguraPct": round(float(100 * (box[2] - box[0]) / min(width, height * 9 / 16)), 1),
             "tombo": abs(math.degrees(math.atan2(points[1][1] - points[0][1], points[1][0] - points[0][0]))),
             "nitidez": rostos.sharpness(picture, box), "frente": float(rostos.facing(points))}
    if malha:
        found.update(malha.medir(picture, box, points, cuts) if cuts else malha.medir(picture, box, points))

    return found


def do_rosto(found, malha_do_rosto):
    """What the station reads of a face's measures."""
    giro = found.get("giro")
    medida = giro is not None and abs(giro) <= malha_do_rosto.TURNED

    return {
        "larguraPct": found["larguraPct"],
        "cabeca": round(found["cabeca"], 1) if medida else None,
        "giro": None if giro is None else round(giro, 1),
    }


def medir(args):
    from PIL import Image, ImageOps

    rostos, malha_do_rosto = ferramentas_do_rosto()
    try:
        with Image.open(args.entrada) as image:
            picture = ImageOps.exif_transpose(image).convert("RGB")
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"a foto não abre: {type(error).__name__}")
    picture.thumbnail((1920, 1920))
    found = rosto_medido(rostos, rostos.detector(), malha_do_rosto.Malha.abrir(), picture)

    return answer({"rosto": do_rosto(found, malha_do_rosto) if found else None})


def closes(args):
    """(2026-12-27, CONTRATO_PEDIDOS 234) The biggest face of a frame as a square close (the Fiel level's reference): the side is
    1,75 of the face's height, the head whole in it, cut from the frame's own pixels."""
    from PIL import Image, ImageOps

    rostos, _ = ferramentas_do_rosto()
    try:
        with Image.open(args.entrada) as image:
            picture = ImageOps.exif_transpose(image).convert("RGB")
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        return fail("ilegivel", f"o quadro não abre: {type(error).__name__}")
    lugar = corta_o_close(rostos, rostos.detector(), picture, args.saida, args.lado)

    return answer(lugar) if lugar else fail("sem_rosto", "nenhum rosto no quadro")


def corta_o_close(rostos, session, picture, saida, lado):
    """The biggest face of `picture` as a square close at `saida`: where it was cut, or None with no face."""
    from PIL import Image

    # found on a smaller copy (the detector's own size), cut from the whole frame
    small = picture.copy()
    small.thumbnail((1920, 1920))
    scale = picture.size[0] / small.size[0]
    faces = rostos.faces_of(session, small)
    if not faces:
        return None
    _, box, _ = max(faces, key=lambda f: (f[1][2] - f[1][0]) * (f[1][3] - f[1][1]))
    left, top, right, bottom = (float(v) * scale for v in box)
    side = int(round(min((bottom - top) * CLOSE, *picture.size)))
    x = (left + right) / 2 - side / 2
    y = (top + bottom) / 2 + side * 0.03 - side / 2
    x = int(round(min(max(0, x), picture.size[0] - side)))
    y = int(round(min(max(0, y), picture.size[1] - side)))
    picture.crop((x, y, x + side, y + side)).resize((lado, lado), Image.BICUBIC).save(
        saida, "JPEG", quality=95)

    return {"lado": side, "x": x, "y": y, "alturaDoRosto": round(bottom - top)}


# (2026-12-27, CONTRATO_PEDIDOS 234; owner: "achei que os dentes dele ficaram brancos demais") The Fiel face paints the
# teeth white whatever it is told. How white teeth really are is read against the white of the person's OWN eyes, in the
# same light (the skin is no ruler: it changes with the person). Measured in L of Lab, the teeth's brightest tenth over the
# eyes: four real people in six recordings 8 to 21, the Fiel's clips 37 to 41.
DENTES_ACIMA_DO_OLHO = 22.0
# not touched until this much over it: a real recording is never changed
DENTES_FOLGA = 6.0
# (same day; owner: "ainda tem uma certa escuridão na boca dele") The mouth's shadows, its darkest twentieth, over the same
# white of the eyes: 0,25 to 0,42 in his real recording (a warm brown), 0,09 in the Fiel (black corners, a black line by the
# teeth). A recording with hard contrast has them black too, so what is lifted has a ceiling.
SOMBRA_DO_OLHO = 0.42
SOMBRA_PRETA = 0.2
SOMBRA_TETO = 22.0
LABIO_DE_DENTRO = (78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95)
OLHOS = (((33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7), (469, 470, 471, 472, 474, 475, 476, 477)),
         ((263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249), (469, 470, 471, 472, 474, 475, 476, 477)))


def lab_de(rgb):
    """float sRGB 0..1 → Lab (D65)."""
    import numpy as np

    linear = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    xyz = linear @ np.array([[0.412453, 0.212671, 0.019334], [0.357580, 0.715160, 0.119193], [0.180423, 0.072169, 0.950227]])
    xyz = xyz / np.array([0.950456, 1.0, 1.088754])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)

    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], axis=-1)


def rgb_de(lab):
    import numpy as np

    y = (lab[..., 0] + 16) / 116
    f = np.stack([y + lab[..., 1] / 500, y, y - lab[..., 2] / 200], axis=-1)
    xyz = np.where(f > 0.206893, f ** 3, (f - 16 / 116) / 7.787) * np.array([0.950456, 1.0, 1.088754])
    linear = xyz @ np.array([[3.240479, -0.969256, 0.055648], [-1.537150, 1.875991, -0.204043], [-0.498535, 0.041556, 1.057311]])
    linear = np.clip(linear, 0, 1)

    return np.where(linear <= 0.0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - 0.055)


def dentro_de(pontos, lado):
    """The inside of a line of points, 0..1, in a picture of `lado` (width, height)."""
    import numpy as np
    from PIL import Image, ImageDraw

    mask = Image.new("L", lado, 0)
    ImageDraw.Draw(mask).polygon([(float(x), float(y)) for x, y in pontos], fill=255)

    return np.asarray(mask, dtype=np.float32) / 255


def macio(mask, raio):
    import numpy as np
    from PIL import Image, ImageFilter

    image = Image.fromarray((np.clip(mask, 0, 1) * 255 + 0.5).astype(np.uint8))

    return np.asarray(image.filter(ImageFilter.GaussianBlur(raio)), dtype=np.float32) / 255


def recorte_de(pontos, folga, largura, altura):
    """(left, top, right, bottom) around the points, inside the frame; None when nothing is left of it."""
    import numpy as np

    left, top = (np.floor(pontos.min(0)) - folga).astype(int)
    right, bottom = (np.ceil(pontos.max(0)) + folga + 1).astype(int)
    left, top, right, bottom = max(0, left), max(0, top), min(largura, right), min(altura, bottom)

    return (left, top, right, bottom) if right - left > 3 and bottom - top > 3 else None


def branco_do_olho(quadro, p):
    """The white of the eyes (L), or None: closed, or too small."""
    import numpy as np

    lidos = []
    for borda, iris in OLHOS:
        box = recorte_de(p[list(borda)], 1, quadro.shape[1], quadro.shape[0])
        if not box:
            continue
        left, top, right, bottom = box
        mask = dentro_de(p[list(borda)] - (left, top), (right - left, bottom - top)) > 0.5
        y, x = np.mgrid[top:bottom, left:right]
        # the iris of this eye is the nearer of the two circles
        for circulo in (iris[:4], iris[4:]):
            centro = p[list(circulo)].mean(0)
            raio = np.linalg.norm(p[list(circulo)] - centro, axis=1).max() * 1.15 + 1
            mask &= (x - centro[0]) ** 2 + (y - centro[1]) ** 2 > raio ** 2
        if mask.sum() > 15:
            lidos.append(np.percentile(lab_de(quadro[top:bottom, left:right][mask] / 255.0)[:, 0], 85))

    return float(np.median(lidos)) if lidos else None


def boca_medida(quadro, p, alto):
    """(the teeth's brightest tenth, the darkest twentieth of the mouth), in L; the first None with no teeth, or None: shut."""
    import numpy as np

    pontos = p[list(LABIO_DE_DENTRO)]
    box = recorte_de(pontos, 1, quadro.shape[1], quadro.shape[0])
    if not box:
        return None
    left, top, right, bottom = box
    mask = dentro_de(pontos - (left, top), (right - left, bottom - top)) > 0.5
    if mask.sum() < alto * alto * 0.002:
        return None
    lab = lab_de(quadro[top:bottom, left:right][mask] / 255.0)
    claros = lab[(lab[:, 0] > 45) & (lab[:, 1] < 16)]

    return (float(np.percentile(claros[:, 0], 90)) if len(claros) >= 40 else None, float(np.percentile(lab[:, 0], 5)))


def pinta_a_boca(quadro, p, alto, k, piso):
    """In place: the teeth `k` times as bright and a little warmer; the shadows no darker than `piso` (L), and warm. What is
    between them (the lips, the tongue) stays."""
    import numpy as np

    pontos = p[list(LABIO_DE_DENTRO)]
    box = recorte_de(pontos, int(alto * 0.05) + 2, quadro.shape[1], quadro.shape[0])
    if not box:
        return
    left, top, right, bottom = box
    suave = max(1.0, alto * 0.006)

    def degrau(x, a, b):
        x = np.clip((x - a) / (b - a), 0, 1)
        return x * x * (3 - 2 * x)

    # a little out of the line, where the lip's edge is soft: what is red there is kept by its color
    boca = np.clip(macio(dentro_de(pontos - (left, top), (right - left, bottom - top)), suave) * 2, 0, 1)
    lab = lab_de(quadro[top:bottom, left:right] / 255.0)
    peso = macio(boca * degrau(lab[..., 0], 38, 62) * (1 - degrau(lab[..., 1], 14, 22)), suave * 0.6)
    lab[..., 0] *= 1 - peso * (1 - k)
    if k < 1:
        lab[..., 1] += peso * 4.0
        lab[..., 2] += peso * 3.0
    if piso:
        # 0 goes to `piso` and twice `piso` stays: what was darker is still darker, with no edge
        teto = piso * 2
        falta = np.clip(1 - lab[..., 0] / teto, 0, 1) * boca
        lab[..., 0] += falta * piso
        lab[..., 1] += falta * np.maximum(0, 14 - lab[..., 1])
        lab[..., 2] += falta * np.maximum(0, 8 - lab[..., 2])
    quadro[top:bottom, left:right] = (np.clip(rgb_de(lab), 0, 1) * 255 + 0.5).astype(np.uint8)


def dentes(args):
    """A Fiel clip with the person's teeth no whiter than teeth are (`DENTES_ACIMA_DO_OLHO`) and the mouth's shadows no
    blacker than shadows are (`SOMBRA_DO_OLHO`). Already so, or no mesh, face,
    eyes or teeth to read: `mudou` false and nothing is written. The sound is copied as it is."""
    import numpy as np
    from PIL import Image

    rostos, malha_do_rosto = ferramentas_do_rosto()
    malha = malha_do_rosto.Malha.abrir()
    fatos = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "json", args.entrada],
        capture_output=True, text=True)
    streams = json.loads(fatos.stdout or "{}").get("streams") or []
    if not streams:
        return fail("ilegivel", "o clipe não abre")
    if malha is None:
        return answer({"mudou": False, "motivo": "sem_malha"})
    largura, altura, taxa = streams[0]["width"], streams[0]["height"], streams[0]["r_frame_rate"]
    tamanho = largura * altura * 3

    def quadros():
        ler = subprocess.Popen(["ffmpeg", "-v", "error", "-i", args.entrada, "-map", "0:v:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                               stdout=subprocess.PIPE)
        try:
            while len(dado := ler.stdout.read(tamanho)) == tamanho:
                yield np.frombuffer(dado, np.uint8).reshape(altura, largura, 3)
        finally:
            ler.stdout.close()
            ler.wait()

    sessao, vistos, olhos, bocas = rostos.detector(), [], [], []
    for n, quadro in enumerate(quadros()):
        imagem = Image.fromarray(quadro)
        menor = imagem.copy()
        menor.thumbnail((800, 800))
        escala = largura / menor.size[0]
        achados = rostos.faces_of(sessao, menor)
        if not achados:
            vistos.append(None)
            continue
        _, box, pontos = max(achados, key=lambda f: (f[1][2] - f[1][0]) * (f[1][3] - f[1][1]))
        box = [float(v) * escala for v in box]
        p = malha.na_imagem(imagem, box, [(float(x) * escala, float(y) * escala) for x, y in pontos])
        alto = box[3] - box[1]
        vistos.append((p, alto))
        if n % 3 == 0:
            olhos.append(branco_do_olho(quadro, p))
            bocas.append(boca_medida(quadro, p, alto))
    olhos = [v for v in olhos if v is not None]
    bocas = [b for b in bocas if b]
    claros = [b[0] for b in bocas if b[0] is not None]
    if not olhos or not bocas:
        return answer({"mudou": False, "motivo": "sem_medida"})
    # one measure for the whole clip: a factor per frame would flicker
    olho, escuro = float(np.median(olhos)), float(np.median([b[1] for b in bocas]))
    claro = float(np.median(claros)) if claros else None
    medida = {"olho": round(olho, 1), "dentes": claro and round(claro, 1), "sombra": round(escuro, 1)}
    k = (olho + DENTES_ACIMA_DO_OLHO) / claro if claro and claro > olho + DENTES_ACIMA_DO_OLHO + DENTES_FOLGA else 1.0
    piso = min(SOMBRA_TETO, olho * SOMBRA_DO_OLHO) if escuro < olho * SOMBRA_PRETA else 0.0
    if k == 1 and not piso:
        return answer({"mudou": False, "motivo": "natural", **medida})

    fazer = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{largura}x{altura}", "-r", taxa, "-i", "-",
         "-i", args.entrada, "-map", "0:v", "-map", "1:a?", "-c:a", "copy", "-c:v", "libx264", "-preset", "veryfast", "-crf", "15",
         "-pix_fmt", "yuv420p", "-map_metadata", "-1", "-movflags", "+faststart", args.saida],
        stdin=subprocess.PIPE)
    try:
        for quadro, visto in zip(quadros(), vistos):
            if visto:
                quadro = quadro.copy()
                pinta_a_boca(quadro, *visto, k, piso)
            fazer.stdin.write(quadro.tobytes())
        fazer.stdin.close()
    except BrokenPipeError:
        pass
    if fazer.wait() != 0:
        return fail("nao_escreveu", "o clipe não foi escrito")

    return answer({"mudou": True, "k": round(k, 3), "piso": round(piso, 1), **medida})


def meio_do_video(vistos):
    """The person's own middle of what has no number good for everyone: the eyes, the lips, the sharpness."""
    import statistics

    return {key: statistics.median(v[key] for v in vistos) for key in ("olho", "labios", "nitidez")
            if all(key in v for v in vistos)}


def nota_do_quadro(m, meio):
    """0 is perfect, each defect takes from it. `meio`: `meio_do_video`."""
    def falta(key, de=1.0):
        # how much of the person's own middle is missing, under `de` of it
        return max(0.0, de - m[key] / max(1e-6, meio[key]))

    if "cabeca" in m:
        lado = abs(m["giro"]) / 30
        # a head a little down is how people hold a phone; up it goes earlier
        reta = max(0.0, -m["cabeca"] - 6) / 8 + max(0.0, m["cabeca"] - 8) / 10
        # open, or closed in an "o"
        boca = 20 * max(0.0, m["boca"] - BOCA_FECHADA) + 2 * falta("labios", 0.95)
        pisca = 4 * falta("olho", PISCADA)
    else:
        # no mesh on this machine: YuNet alone (how much it faces the camera)
        lado, reta, boca, pisca = 2 * (1 - m["frente"]), 0.0, 0.0, 0.0

    # a little soft is the light; blurred by a movement is the clip's face, whatever else is good
    tremido = falta("nitidez") + 8 * falta("nitidez", TREMIDO)

    return -(lado + reta + boca + pisca + tremido + m["tombo"] / 40)


def escolhidos(vistos, quantos):
    """The best frames, best first, at least QUADROS_LONGE apart. `vistos`: [{t, …measures}]."""
    meio = meio_do_video(vistos)
    ficam = []
    for v in sorted(vistos, key=lambda v: -nota_do_quadro(v, meio)):
        if all(abs(v["t"] - o["t"]) >= QUADROS_LONGE for o in ficam):
            ficam.append({**v, "nota": round(nota_do_quadro(v, meio), 3)})
        if len(ficam) == quantos:
            break

    return ficam


def ultimo_quadro(path):
    """The second of a video's last packet: a recording made in the browser (webm) says no duration."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "packet=pts_time", "-of", "csv=p=0", path],
        capture_output=True, text=True,
    )
    times = [float(t) for t in re.findall(r"^[\d.]+", out.stdout, re.M)]

    return max(times) if times else None


def abre_o_video(path):
    """(its picture stream, its seconds or None); (None, None) for a file with no picture."""
    probed = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=color_transfer,color_space:format=duration", "-of", "json", path],
        capture_output=True, text=True,
    )
    data = json.loads(probed.stdout or "{}") if probed.returncode == 0 else {}
    if not data.get("streams"):
        return None, None
    try:
        seconds = float(data.get("format", {}).get("duration"))
    except (TypeError, ValueError):
        seconds = ultimo_quadro(path)

    return data["streams"][0], seconds


def luz_comum(stream):
    """The filters that bring an iPhone's HDR to common light ("" for a common video), else its picture comes out washed."""
    # HDR's white is 203 nits (BT.2408), so it is SDR's; not `cortar`'s hable at 100, which gave a real recording a
    # darker and pinker skin (measured)
    if stream.get("color_transfer") not in HDR:
        return ""
    matrix = "bt2020c" if stream.get("color_space") == "bt2020c" else "bt2020nc"

    return (f"zscale=tin={stream['color_transfer']}:min={matrix}:pin=bt2020:rin=tv:t=linear:npl=203,"
            "format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:desat=0,"
            "zscale=t=bt709:m=bt709:r=tv,format=yuv420p,")


def ate_o_lado(side):
    """The filters of a JPEG whose longer side is at most `side`."""
    # a JPEG is read as bt601 full range: converted to it through RGB (straight from one YUV to the other, swscale
    # left the skin pinker and a grey wall greener), else the skin changes colour
    return (f"scale='if(gte(iw,ih),min({side},iw),-2)':'if(gte(iw,ih),-2,min({side},ih))'"
            ":flags=lanczos,format=rgb24,scale=out_color_matrix=bt601:out_range=pc,format=yuvj420p")


def quadros(args):
    from PIL import Image

    stream, seconds = abre_o_video(args.entrada)
    if stream is None:
        return fail("ilegivel", "o arquivo não tem vídeo")
    until = min(QUADROS_ATE, seconds or QUADROS_ATE)
    start = QUADROS_BORDA if seconds and seconds > 4 * QUADROS_BORDA else 0.0
    span = max(0.1, until - 2 * start) if seconds else until
    step = max(QUADROS_PASSO, span / QUADROS_MAX)

    tone, scale = luz_comum(stream), ate_o_lado(args.lado)
    rostos, malha_do_rosto = ferramentas_do_rosto()
    session, malha = rostos.detector(), malha_do_rosto.Malha.abrir()

    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(args.saida))) as temp:
        done = subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{span:.3f}", "-i", args.entrada,
             "-map", "0:v:0", "-vf", f"fps=1/{step:.4f}:round=near,{tone}{scale}", "-q:v", "2",
             os.path.join(temp, "%05d.jpg")],
            capture_output=True, text=True,
        )
        names = sorted(os.listdir(temp))
        # a recording cut in the middle still gives what it has
        if not names:
            return fail("ilegivel", done.stderr[-400:] or "o vídeo não abriu")
        vistos = []
        for index, name in enumerate(names):
            try:
                with Image.open(os.path.join(temp, name)) as shot:
                    picture = shot.convert("RGB")
            except Exception:
                continue
            found = rosto_medido(rostos, session, malha, picture, cuts=((0, 0),))
            if found:
                vistos.append({"t": round(start + index * step, 2), "arquivo": name, "tamanho": picture.size, **found})
        saem = []
        for n, best in enumerate(escolhidos(vistos, args.quantos) if vistos else [], 1):
            target = f"{args.saida}-{n}.jpg"
            shutil.move(os.path.join(temp, best["arquivo"]), target)
            with Image.open(target) as shot:
                # the advice of a frame is read as a photo's is (`medir`), so the same picture never changes its mind
                found = rosto_medido(rostos, session, malha, shot.convert("RGB")) or best
            saem.append({
                "arquivo": os.path.basename(target), "t": best["t"], "nota": best["nota"],
                "largura": best["tamanho"][0], "altura": best["tamanho"][1],
                "bytes": os.path.getsize(target), "sha256": sha256(target), "rosto": do_rosto(found, malha_do_rosto),
            })

    return answer({"segundos": round(seconds, 2) if seconds else None, "olhados": len(names),
                   "comRosto": len(vistos), "quadros": saem})


# `jeito` (2026-12-28, CONTRATO_PEDIDOS 255): how a person talks, out of the video they recorded for the clone.
# The first minute, eight pictures a second: enough for the mouth, which opens and closes 3 to 5 times a second.
JEITO_ATE = 60.0
JEITO_POR_S = 8
JEITO_LADO = 1280
# the face's clip: 50 frames at 24 a second (the provider asks for 2 s at least and charges by the length)
ROSTO_QUADROS = 50
ROSTO_LADO = 512
# the scenes a vision call reads the hands in
CENAS = 12
CENA_MENOR = 576


def percentil(valores, p):
    em_ordem = sorted(valores)

    return em_ordem[min(len(em_ordem) - 1, int(round(p * (len(em_ordem) - 1))))]


def bocas_abertas(vistos, quantas=2):
    """The seconds with the mouth open as this person opens it: their own upper fifth, facing the camera, sharp, apart."""
    meio = meio_do_video(vistos)
    alvo = percentil([v["boca"] for v in vistos], 0.8)
    servem = [v for v in vistos if abs(v["giro"]) <= 15 and v["boca"] >= 3 * BOCA_FECHADA
              and v["nitidez"] >= TREMIDO * meio["nitidez"] and v["olho"] >= PISCADA * meio["olho"]]
    ficam = []
    # a short recording has no two that far from each other: closer, never the same instant
    for longe in (QUADROS_LONGE, 0.8):
        for v in sorted(servem, key=lambda v: abs(v["boca"] - alvo)):
            if len(ficam) < quantas and all(abs(v["t"] - o["t"]) >= longe for o in ficam):
                ficam.append(v)

    return ficam


def trecho_do_rosto(vistos, seguidos):
    """The stretch of `seguidos` pictures in a row where the face talks most, whole, still and facing the camera; or None."""
    import statistics

    melhor = None
    for i in range(len(vistos) - seguidos + 1):
        parte = vistos[i:i + seguidos]
        # a picture with no face in the middle (a hand over it, a cut) breaks the row
        if parte[-1]["n"] - parte[0]["n"] != seguidos - 1 or max(abs(v["giro"]) for v in parte) > 25:
            continue
        alto = statistics.median(v["caixa"][3] - v["caixa"][1] for v in parte)
        meios = [((v["caixa"][0] + v["caixa"][2]) / 2, (v["caixa"][1] + v["caixa"][3]) / 2) for v in parte]
        anda = max(max(m[k] for m in meios) - min(m[k] for m in meios) for k in (0, 1)) / alto
        # past this the head leaves the square
        if anda > 0.45:
            continue
        nota = (statistics.pstdev(v["boca"] for v in parte) - 0.1 * anda
                - 0.001 * statistics.mean(abs(v["giro"]) for v in parte))
        if melhor is None or nota > melhor[0]:
            melhor = (nota, parte, alto, meios)

    return melhor and melhor[1:]


def jeito(args):
    """What the clone learns of how a person talks: how far the mouth opens, two closes with it open, a 2 s close of the
    face talking (no sound) and the scenes the hands are read in. No paid call."""
    import statistics

    from PIL import Image

    stream, seconds = abre_o_video(args.entrada)
    if stream is None:
        return fail("ilegivel", "o arquivo não tem vídeo")
    rostos, malha_do_rosto = ferramentas_do_rosto()
    session, malha = rostos.detector(), malha_do_rosto.Malha.abrir()
    if malha is None:
        return fail("sem_malha", "a malha do rosto não está nesta máquina")
    start = QUADROS_BORDA if seconds and seconds > 4 * QUADROS_BORDA else 0.0
    span = min(JEITO_ATE, max(0.1, seconds - 2 * start)) if seconds else JEITO_ATE
    tone = luz_comum(stream)

    def tirar(*pedido):
        return subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", *pedido], capture_output=True, text=True)

    def pronto(path, t):
        return {"arquivo": os.path.basename(path), "t": round(t, 2), "bytes": os.path.getsize(path), "sha256": sha256(path)}

    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(args.saida))) as temp:
        done = tirar("-ss", f"{start:.3f}", "-t", f"{span:.3f}", "-i", args.entrada, "-map", "0:v:0",
                     "-vf", f"fps={JEITO_POR_S}:round=near,{tone}{ate_o_lado(JEITO_LADO)}", "-q:v", "3",
                     os.path.join(temp, "%05d.jpg"))
        names = sorted(os.listdir(temp))
        if not names:
            return fail("ilegivel", done.stderr[-400:] or "o vídeo não abriu")
        vistos, tamanho = [], None
        for n, name in enumerate(names):
            try:
                with Image.open(os.path.join(temp, name)) as shot:
                    picture = shot.convert("RGB")
            except Exception:
                continue
            tamanho = tamanho or picture.size
            found = rosto_medido(rostos, session, malha, picture, cuts=((0, 0),))
            if found:
                # how sharp what is under the chin is: a hand caught still
                chao = (0.0, found["caixa"][3], float(picture.size[0]), float(picture.size[1]))
                corpo = rostos.sharpness(picture, chao) if chao[3] - chao[1] >= 32 else 0.0
                vistos.append({"n": n, "t": start + n / JEITO_POR_S, "arquivo": name, "corpo": corpo, **found})
        if not vistos:
            return fail("sem_rosto", "nenhum rosto no vídeo")

        bocas = []
        for v in bocas_abertas(vistos):
            inteiro = os.path.join(temp, "inteiro.jpg")
            alvo = f"{args.saida}-boca-{len(bocas) + 1}.jpg"
            tirar("-ss", f"{v['t']:.3f}", "-i", args.entrada, "-map", "0:v:0", "-frames:v", "1",
                  "-vf", f"{tone}{ate_o_lado(3840)}", "-q:v", "2", inteiro)
            if not os.path.isfile(inteiro):
                continue
            with Image.open(inteiro) as shot:
                feito = corta_o_close(rostos, session, shot.convert("RGB"), alvo, 1024)
            os.remove(inteiro)
            if feito:
                bocas.append(pronto(alvo, v["t"]))

        rosto = None
        trecho = trecho_do_rosto(vistos, math.ceil(ROSTO_QUADROS / 24 * JEITO_POR_S) + 1)
        if trecho:
            parte, alto, meios = trecho
            w, h = tamanho
            side = min(alto * CLOSE, w, h)
            x = min(max(0.0, statistics.median(m[0] for m in meios) - side / 2), w - side)
            y = min(max(0.0, statistics.median(m[1] for m in meios) - side * 0.47), h - side)
            alvo = f"{args.saida}-rosto.mp4"
            # in shares of the picture: the cut is of the video's own pixels, turned upright by ffmpeg
            tirar("-ss", f"{parte[0]['t']:.3f}", "-i", args.entrada, "-map", "0:v:0", "-an", "-vf",
                  f"fps=24,{tone}crop=w='trunc(iw*{side / w:.6f}/2)*2':h='trunc(iw*{side / w:.6f}/2)*2'"
                  f":x='iw*{x / w:.6f}':y='ih*{y / h:.6f}',scale={ROSTO_LADO}:{ROSTO_LADO}:flags=lanczos,setsar=1",
                  "-frames:v", str(ROSTO_QUADROS), "-c:v", "libx264", "-preset", "medium", "-crf", "14",
                  "-pix_fmt", "yuv420p", "-map_metadata", "-1", "-movflags", "+faststart", alvo)
            feito_s = abre_o_video(alvo)[1] if os.path.isfile(alvo) else None
            if feito_s and feito_s >= 2:
                rosto = {**pronto(alvo, parte[0]["t"]), "segundos": round(feito_s, 3)}

        cenas = []
        passo = max(1, len(vistos) / CENAS)
        for k in range(min(CENAS, len(vistos))):
            centro = int((k + 0.5) * passo) if passo > 1 else k
            perto = vistos[max(0, centro - 3):centro + 4] if passo > 7 else [vistos[min(centro, len(vistos) - 1)]]
            v = max(perto, key=lambda v: v["corpo"])
            alvo = f"{args.saida}-cena-{len(cenas) + 1}.jpg"
            with Image.open(os.path.join(temp, v["arquivo"])) as shot:
                picture = shot.convert("RGB")
            escala = min(1.0, CENA_MENOR / min(picture.size))
            if escala < 1:
                picture = picture.resize(tuple(int(round(lado * escala / 2)) * 2 for lado in picture.size), Image.LANCZOS)
            picture.save(alvo, "JPEG", quality=93)
            cenas.append(pronto(alvo, v["t"]))

    de_frente = [v["boca"] for v in vistos if abs(v["giro"]) <= 25] or [v["boca"] for v in vistos]

    return answer({"segundos": round(seconds, 2) if seconds else None, "olhados": len(names), "comRosto": len(vistos),
                   "boca": round(percentil(de_frente, 0.9), 4), "bocas": bocas, "rosto": rosto, "cenas": cenas})


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="acao", required=True)
    a = sub.add_parser("audio")
    a.add_argument("--entrada", required=True)
    a.add_argument("--saida", required=True)
    a.add_argument("--inicio", type=float)
    a.add_argument("--fim", type=float)
    a.add_argument("--max", type=float)
    a.add_argument("--voz", action="store_true")
    f = sub.add_parser("foto")
    f.add_argument("--entrada", required=True)
    f.add_argument("--saida", required=True)
    f.add_argument("--lado", type=int, default=1024)
    f.add_argument("--vertical", action="store_true")
    f.add_argument("--deitada", action="store_true")
    f.add_argument("--qualidade", type=int, default=85)
    fl = sub.add_parser("fala")
    fl.add_argument("--entrada", required=True)
    fl.add_argument("--saida", required=True)
    fl.add_argument("--ate", type=float, default=None)
    j = sub.add_parser("jpeg")
    j.add_argument("--entrada", required=True)
    j.add_argument("--saida", required=True)
    j.add_argument("--max-bytes", type=int, required=True)
    c = sub.add_parser("capa")
    c.add_argument("--entrada", required=True)
    c.add_argument("--saida", required=True)
    c.add_argument("--largura", type=int, default=540)
    c.add_argument("--fundo")
    c.add_argument("--fundo-do-objeto", action="store_true")
    fo = sub.add_parser("fundo-do-objeto")
    fo.add_argument("--entrada", required=True)
    v = sub.add_parser("video")
    v.add_argument("--entrada", required=True)
    v.add_argument("--saida", required=True)
    v.add_argument("--lado", type=int, default=3840)
    sl = sub.add_parser("slide")
    sl.add_argument("--entrada", required=True)
    sl.add_argument("--por-cima", required=True)
    sl.add_argument("--saida", required=True)
    sl.add_argument("--dura", type=float, required=True)
    im = sub.add_parser("imagem")
    im.add_argument("--entrada", required=True)
    im.add_argument("--saida", required=True)
    im.add_argument("--lado", type=int, default=2400)
    ce = sub.add_parser("cena")
    ce.add_argument("--entrada", required=True)
    ce.add_argument("--fundo")
    ce.add_argument("--cor")
    ce.add_argument("--saida", required=True)
    ce.add_argument("--largura", type=int, required=True)
    ce.add_argument("--altura", type=int, required=True)
    ce.add_argument("--lugar", required=True)
    ce.add_argument("--sombra")
    ve = sub.add_parser("vestir")
    ve.add_argument("--entrada", required=True)
    ve.add_argument("--real", required=True)
    ve.add_argument("--saida", required=True)
    ve.add_argument("--no-rosto", action="store_true")
    me = sub.add_parser("medir")
    me.add_argument("--entrada", required=True)
    cl = sub.add_parser("closes")
    cl.add_argument("--entrada", required=True)
    cl.add_argument("--saida", required=True)
    cl.add_argument("--lado", type=int, default=1024)
    de = sub.add_parser("dentes")
    de.add_argument("--entrada", required=True)
    de.add_argument("--saida", required=True)
    qu = sub.add_parser("quadros")
    qu.add_argument("--entrada", required=True)
    qu.add_argument("--saida", required=True)
    qu.add_argument("--quantos", type=int, default=8)
    qu.add_argument("--lado", type=int, default=1920)
    je = sub.add_parser("jeito")
    je.add_argument("--entrada", required=True)
    je.add_argument("--saida", required=True)
    g = sub.add_parser("glb")
    g.add_argument("--entrada", required=True)
    g.add_argument("--saida", required=True)
    g.add_argument("--lado", type=int, default=2048)
    args = parser.parse_args()

    if not os.path.isfile(args.entrada):
        return fail("ilegivel", "o arquivo não existe")
    if args.acao == "cena" and args.fundo and not os.path.isfile(args.fundo):
        return fail("ilegivel", "o fundo não existe")
    if args.acao == "vestir" and not os.path.isfile(args.real):
        return fail("ilegivel", "a foto do clone não existe")
    return {"audio": audio, "foto": foto, "jpeg": jpeg, "fala": fala, "capa": capa, "video": video,
            "imagem": imagem, "slide": slide_em_video, "glb": glb, "cena": cena, "vestir": vestir_clone,
            "medir": medir, "closes": closes, "dentes": dentes, "quadros": quadros, "jeito": jeito,
            "fundo-do-objeto": fundo_do_objeto}[args.acao](args)


if __name__ == "__main__":
    sys.exit(main())
