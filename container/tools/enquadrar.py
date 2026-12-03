"""enquadrar --peca <id>: where a vertical (or square) piece of the order's project looks in a horizontal recording.

Run in the order's folder (/work). Reads `projeto.json` and writes NOTHING in it: for each trecho of the piece
that is a video, it finds the shots, looks for the people in a frame of each (the same model as `recortar`),
and prints one `projeto zoom por --na-gravacao x,y` line per framing, on the piece's own clock, for the
agent to run or change; and draws a sheet in quadros/enquadrar-<peça>.jpg: every frame looked at, with the
window drawn over it. x,y are % of the RECORDING (0,0 = its top left corner). A shot with nobody in it
(a slide, a screen) is said so: `projeto mudar <trecho> encaixe=inteiro` shows the whole picture.

enquadrar [--corte <n>] [--todos] (the older way, until the Cortes package leaves): where the 9:16 crop of each cut
goes, run in the project of the Cortes style.

Reads `cortes.json`. For each cut with no `enquadramento` (or the one asked), finds the shots of its stretches, looks
for the people in a frame of each shot (u2net human seg, the same model as `recortar`, in `modelos/`, offline), writes
a proposal in `enquadramento` and draws a sheet in /work/quadros/corte-<n>.jpg: every frame looked at, with the crop
drawn over it. It only proposes: the model looks at the sheet and fixes the plan (who is speaking, in a shot of two).

A shot with nobody in it (a slide, a screen) gets `modo: inteiro` (the whole picture over a blurred copy): a crop
would cut what it shows. A vertical recording needs no crop.

It also says where the title's band goes (`faixaY`): never over the person (owner, 2026-11-02). The sheet draws it.
A small recording (under 720 lines) gets a warning: every zoom shows.

Local and free. stdout: one line per cut, for the agent. `enquadrar --conferir` runs a synthetic frame (the image's
build).
"""

import argparse
import json
import os
import re
import subprocess
import sys

MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos")
PERSON = ("u2net_human_seg.onnx", 320, (0.485, 0.456, 0.406), (0.229, 0.224, 0.225))
# a new shot: ffmpeg's scene score over this (1 = a different picture)
SCENE = 0.4
# a long shot is looked at again every so many seconds: people move
LOOK_EVERY_S = 8
# a person is a run of columns holding at least this much of the height, and this much of the picture in all
COLUMN_SHARE = 0.05
PERSON_AREA = 0.02
# two runs this close (share of the width) are one person: the arm apart from the body
JOIN_GAP = 0.03
# framings closer than this (share of the width) are the same framing
SAME_X = 0.05
# the output's shape
SHAPE = 9 / 16
# how long the title shows (container/render/cortes.mjs)
TITLE_S = 3
SHEET_TILE = 320
# the title's band, as shares of the height: where it goes, half of its height, how far it may go down and up
# (half of the tallest band cortes.mjs draws: two lines at the largest size, 207 of 1920; was 0.09 before 2026-11-02)
BAND_MIDDLE = 0.74
BAND_HALF = 0.055
BAND_LOWEST = 0.80
BAND_HIGHEST = 0.14
# a recording under this many lines is stretched more than twice: it shows
SMALL_LINES = 720
SHEET_COLUMNS = 4


def session():
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = int(os.environ.get("TIK_RECORTE_CPUS", "2"))
    options.inter_op_num_threads = 1
    options.enable_cpu_mem_arena = False

    return ort.InferenceSession(os.path.join(MODELS, PERSON[0]), options, providers=["CPUExecutionProvider"])


def chin_of(part, top, bottom):
    """The row where the head ends: where the body starts to widen under it (the neck), else by the head's width."""
    import numpy as np

    widths = part.sum(axis=1).astype(float)
    tall = max(1, bottom - top)
    head = widths[top : top + max(1, int(tall * 0.25))].max()
    # the narrowest row under the head, before the shoulders pass the head's width
    start = top + int(head * 0.8)
    for row in range(start, bottom):
        if widths[row] > head * 1.25:
            return row

    return min(bottom, top + int(head * 1.35))


def people_in(picture, model):
    """The people of a frame, largest first: x and y of the head (0 to 1) and their share of the picture."""
    import numpy as np
    from PIL import Image

    _, side, mean, std = PERSON
    small = np.asarray(picture.convert("RGB").resize((side, side), Image.LANCZOS), dtype=np.float32) / 255.0
    tensor = ((small - np.array(mean)) / np.array(std)).transpose(2, 0, 1)[None].astype(np.float32)
    soft = model.run(None, {model.get_inputs()[0].name: tensor})[0][0][0]
    soft = (soft - soft.min()) / (soft.max() - soft.min() + 1e-8)
    mask = soft > 0.5
    columns = mask.sum(axis=0) >= side * COLUMN_SHARE
    runs, start = [], None
    for x, used in enumerate(columns):
        if used and start is None:
            start = x
        if not used and start is not None:
            runs.append([start, x])
            start = None
    if start is not None:
        runs.append([start, side])
    joined = []
    for run in runs:
        if joined and run[0] - joined[-1][1] <= side * JOIN_GAP:
            joined[-1][1] = run[1]
        else:
            joined.append(run)
    found = []
    for left, right in joined:
        part = mask[:, left:right]
        area = part.sum() / float(side * side)
        if area < PERSON_AREA:
            continue
        rows = np.where(part.any(axis=1))[0]
        top, bottom = rows[0], rows[-1]
        head = part[top : top + max(1, int((bottom - top) * 0.3))]
        xs = np.where(head.any(axis=0))[0]
        found.append(
            {
                "x": round((left + float(xs.mean())) / side, 3),
                "y": round((top + (bottom - top) * 0.15) / side, 3),
                "area": round(float(area), 3),
                "queixo": round(chin_of(part, top, bottom) / side, 3),
            }
        )
    found.sort(key=lambda person: -person["area"])

    return found


def size_of(video):
    done = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation",
         "-of", "json", video],
        capture_output=True, text=True, check=True,
    )
    stream = json.loads(done.stdout)["streams"][0]
    rotation = abs((stream.get("side_data_list") or [{}])[0].get("rotation", 0))
    if rotation in (90, 270):
        return stream["height"], stream["width"]

    return stream["width"], stream["height"]


def shots_of(video, de, ate):
    """The seconds of the recording where a shot starts inside the stretch, the stretch's start first."""
    done = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-ss", f"{de:.3f}", "-t", f"{ate - de:.3f}", "-i", video, "-an", "-vf",
         f"fps=6,scale=256:-2,select='gt(scene,{SCENE})',metadata=print:file=-", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    starts = [de]
    for match in re.finditer(r"pts_time:([\d.]+)", done.stdout):
        second = de + float(match.group(1))
        if second - starts[-1] >= 0.5:
            starts.append(round(second, 2))

    return starts


def frame_at(video, second):
    from io import BytesIO
    from PIL import Image

    done = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{second:.3f}", "-i", video, "-frames:v", "1", "-vf", "scale=640:-2", "-f",
         "image2pipe", "-c:v", "mjpeg", "-"],
        capture_output=True,
    )
    if not done.stdout:
        return None

    return Image.open(BytesIO(done.stdout)).convert("RGB")


def proposal(people, source_ratio):
    """The framing of a shot: the largest person's head, the whole picture when nobody is there."""
    if source_ratio <= SHAPE * 1.15:
        return {"x": 0.5}
    if not people:
        return {"modo": "inteiro"}

    return {"x": people[0]["x"]}


def same(a, b):
    if a.get("modo") or b.get("modo"):
        return a.get("modo") == b.get("modo")

    return abs(a["x"] - b["x"]) < SAME_X


def band_of(people):
    """Where the band's middle goes, seeing the people of the first seconds; and whether it clears them."""
    if not people:
        return BAND_MIDDLE, True
    chin = max(person["queixo"] for person in people)
    head = min(person["y"] for person in people)
    if chin + 0.02 <= BAND_MIDDLE - BAND_HALF:
        return BAND_MIDDLE, True
    if chin + 0.02 + BAND_HALF <= BAND_LOWEST:
        return round(chin + 0.02 + BAND_HALF, 3), True
    if head - 0.04 - BAND_HALF >= BAND_HIGHEST:
        return round(head - 0.04 - BAND_HALF, 3), True

    return BAND_LOWEST, False


def draw_sheet(looks, ratio, path, band):
    from PIL import Image, ImageDraw

    rows = (len(looks) + SHEET_COLUMNS - 1) // SHEET_COLUMNS
    height = round(SHEET_TILE / ratio)
    sheet = Image.new("RGB", (SHEET_TILE * SHEET_COLUMNS, (height + 24) * rows), (20, 18, 24))
    pen = ImageDraw.Draw(sheet)
    for index, look in enumerate(looks):
        x0 = (index % SHEET_COLUMNS) * SHEET_TILE
        y0 = (index // SHEET_COLUMNS) * (height + 24)
        sheet.paste(look["picture"].resize((SHEET_TILE, height)), (x0, y0))
        framing = look["framing"]
        if not framing.get("modo"):
            width = min(1.0, SHAPE / ratio) * SHEET_TILE
            center = framing["x"] * SHEET_TILE
            left = max(0, min(SHEET_TILE - width, center - width / 2))
            pen.rectangle([x0 + left, y0, x0 + left + width, y0 + height - 1], outline=(255, 230, 0), width=3)
            if look.get("titulo"):
                top = y0 + (band - BAND_HALF) * height
                pen.rectangle([x0 + left, top, x0 + left + width, top + BAND_HALF * 2 * height], fill=(232, 19, 15))
        for person in look["people"]:
            px = x0 + person["x"] * SHEET_TILE
            pen.line([px, y0 + 2, px, y0 + 16], fill=(70, 224, 122), width=3)
        who = " ".join(f"x{person['x']:.2f}" for person in look["people"]) or "ninguém"
        pen.text((x0 + 4, y0 + height + 6), f"{look['second']:.1f}s  {framing.get('modo') or 'x%.2f' % framing['x']}  [{who}]", fill=(240, 240, 240))
    sheet.save(path, quality=82)


def frame_cut(cut, video, source, model, sheets, redo):
    ratio = source[0] / source[1]
    framings, looks, crowded = [], [], []
    title_people = []
    elapsed = 0.0
    for trecho in cut["trechos"]:
        starts = shots_of(video, trecho["de"], trecho["ate"])
        ends = starts[1:] + [trecho["ate"]]
        for start, end in zip(starts, ends):
            moments = []
            second = start + min(0.5, (end - start) / 2)
            while second < end - 0.2 or not moments:
                moments.append(second)
                second += LOOK_EVERY_S
            for moment in moments:
                picture = frame_at(video, moment)
                if picture is None:
                    continue
                people = people_in(picture, model)
                framing = proposal(people, ratio)
                in_title = elapsed + (moment - trecho["de"]) < TITLE_S
                looks.append(
                    {"second": moment, "picture": picture, "people": people, "framing": framing, "titulo": in_title}
                )
                if in_title:
                    title_people += people[:1]
                if len(people) > 1 and people[1]["area"] >= people[0]["area"] * 0.4:
                    crowded.append(round(moment))
                if not framings or not same(framings[-1], framing):
                    framings.append({"de": round(start if moment == moments[0] else moment, 2), **framing})
        elapsed += trecho["ate"] - trecho["de"]
    band, clear = band_of(title_people)
    if redo or "faixaY" not in cut:
        cut["faixaY"] = band
    sheet = os.path.join(sheets, f"corte-{cut['n']}.jpg")
    if looks:
        draw_sheet(looks, ratio, sheet, cut["faixaY"])
    if redo or not cut.get("enquadramento"):
        cut["enquadramento"] = framings
    notes = []
    if crowded:
        notes.append(f"mais de uma pessoa perto de {', '.join(map(str, crowded[:6]))} s: confira quem fala")
    if not clear:
        notes.append("a faixa do título encosta na pessoa em qualquer altura: mude o enquadramento dos 3 primeiros segundos ou o começo do corte")
    note = (" · " + " · ".join(notes)) if notes else ""
    print(f"corte {cut['n']}: {len(cut['enquadramento'])} enquadramento(s), faixa em {cut['faixaY']}, {len(looks)} quadro(s) na folha {sheet}{note}", flush=True)


FORMATOS = {"reels": 9 / 16, "feed": 1080 / 1350, "quadrado": 1.0, "youtube": 16 / 9}


def frame_piece(piece_id):
    """`--peca`: the framings of a piece of the order's project, as lines of the `projeto` tool."""
    # the window looked for and drawn is the piece's own shape
    global SHAPE
    if not os.path.exists("projeto.json"):
        print("enquadrar --peca: rode na pasta do pedido (onde está o projeto.json)", file=sys.stderr)
        return 2
    with open("projeto.json", encoding="utf8") as file:
        project = json.load(file)
    videos = [p for p in project.get("pecas", []) if p.get("tipo") == "video"]
    piece = next((p for p in videos if p.get("id") == piece_id), None)
    if piece is None:
        names = ", ".join(p["id"] for p in videos) or "nenhuma: projeto peca nova --formato reels"
        print(f"enquadrar --peca: não há a peça de vídeo \"{piece_id}\" (as que há: {names})", file=sys.stderr)
        return 2
    shape = FORMATOS.get(piece.get("formato"), SHAPE)
    SHAPE = shape
    try:
        with open(os.path.join("dados", "indice.json"), encoding="utf8") as file:
            files = json.load(file).get("arquivos", {})
    except (OSError, ValueError):
        files = {}
    medias = project.get("midias", {})
    stretches, clock = [], 0.0
    for trecho in piece.get("trechos", []):
        length = (trecho["ate"] - trecho["de"]) / (trecho.get("velocidade") or 1)
        media = medias.get(trecho.get("midia") or "", {})
        if media.get("tipo") == "video":
            stretches.append((trecho, clock, files.get(media["id"])))
        clock += length
    if not stretches:
        print(f"enquadrar --peca: a peça \"{piece_id}\" não tem trecho de vídeo (projeto trecho por --midia <id> --de … --ate …)", file=sys.stderr)
        return 2
    missing = sorted({t["midia"] for t, _, path in stretches if not path or not os.path.isfile(path)})
    if missing:
        print(
            f"enquadrar --peca: o arquivo da mídia {', '.join(missing)} não está nesta pasta (numa edição a gravação não é baixada): "
            "sem ele não há o que olhar; enquadre pelo que o cliente pediu (projeto zoom por --na-gravacao x,y) e confira com frame --peca "
            f"{piece_id} --folha",
            file=sys.stderr,
        )
        return 2

    os.makedirs("quadros", exist_ok=True)
    try:
        model = session()
    except Exception as error:  # the model or its runtime is not on this station
        print(
            f"enquadrar --peca: esta estação não consegue achar a pessoa agora ({type(error).__name__}): enquadre olhando os quadros "
            f"(frame --peca {piece_id} --folha) e diga o ponto: projeto zoom por --peca {piece_id} --em <t> --na-gravacao x,y "
            "(x,y = o ponto da gravação no meio do quadro, em % dela; 50,50 = o centro)",
            file=sys.stderr,
        )
        return 3
    looks, lines, alone = [], [], 0
    source_ratio = None
    for trecho, start_on_piece, path in stretches:
        source = size_of(path)
        source_ratio = source[0] / source[1]
        if source_ratio <= shape * 1.15:
            print(f"trecho {trecho['id']}: a gravação ({source[0]}×{source[1]}) já tem a forma da peça ({piece['formato']}): não precisa enquadrar", flush=True)
            continue
        if min(source) < SMALL_LINES:
            print(f"trecho {trecho['id']}: gravação pequena ({source[0]}×{source[1]}): nada de zoom além de 1 (estica e embaça)", flush=True)
        starts = shots_of(path, trecho["de"], trecho["ate"])
        ends = starts[1:] + [trecho["ate"]]
        speed = trecho.get("velocidade") or 1
        last = None
        for start, end in zip(starts, ends):
            moment = start + min(0.5, (end - start) / 2)
            picture = frame_at(path, moment)
            if picture is None:
                continue
            people = people_in(picture, model)
            framing = proposal(people, source_ratio)
            # the window drawn on the sheet is the piece's own shape
            looks.append({"second": round(start_on_piece + (moment - trecho["de"]) / speed, 1), "picture": picture, "people": people, "framing": framing, "titulo": False})
            if last is not None and same(last, framing):
                continue
            last = framing
            em = round(start_on_piece + (start - trecho["de"]) / speed, 2)
            if framing.get("modo"):
                alone += 1
                lines.append(f"  {em:7.2f}s (trecho {trecho['id']}): ninguém neste plano (uma tela, um slide): projeto mudar {trecho['id']} --peca {piece_id} encaixe=inteiro   (a imagem toda, sobre o próprio desfoque)")
                continue
            head = people[0] if people else None
            x = round(framing["x"] * 100, 1)
            # the project keeps a zoom's point inside the frame: in a narrow piece the middle of the frame
            # reaches only this far to each side of the recording (the same account as the `projeto` tool's)
            wide = source_ratio / shape
            low, high = round((0.5 - 0.5 / wide) * 100, 1), round((0.5 + 0.5 / wide) * 100, 1)
            reach = ""
            if x < low or x > high:
                reach = f"   ← a pessoa está em x {x}% da gravação; o quadro desta peça só chega de {low}% a {high}%: ela fica perto da borda (para mostrar tudo: projeto mudar {trecho['id']} --peca {piece_id} encaixe=inteiro)"
                x = min(max(x, low), high)
            y = round(((head["y"] + head["queixo"]) / 2 if head else 0.5) * 100, 1)
            more = "   ← mais de uma pessoa: confira quem fala" if len(people) > 1 and people[1]["area"] >= people[0]["area"] * 0.4 else ""
            lines.append(f"  projeto zoom por --peca {piece_id} --em {em} --na-gravacao {x},{y}{more}{reach}")
    if not lines:
        return 0
    sheet = os.path.join("quadros", f"enquadrar-{piece_id}.jpg")
    if looks:
        draw_sheet(looks, source_ratio, sheet, None)
    print(f"Peça \"{piece_id}\" ({piece['formato']}): {len(lines)} enquadramento(s), {len(looks)} plano(s) olhado(s), a folha em {sheet} (cada quadro com o segundo DO VÍDEO e a janela desenhada).", flush=True)
    print("Nada foi mudado no projeto. Abra a folha, depois rode (ou ajuste) cada linha; --na-gravacao x,y = o ponto da GRAVAÇÃO que fica no meio do quadro, em % dela (0,0 = canto de cima à esquerda); um terceiro número aproxima (ex.: 42.5,31,1.2):", flush=True)
    for line in lines:
        print(line, flush=True)
    return 0


def conferir():
    from PIL import Image, ImageDraw

    picture = Image.new("RGB", (640, 360), (200, 200, 200))
    ImageDraw.Draw(picture).ellipse([280, 60, 360, 300], fill=(30, 30, 30))
    people_in(picture, session())
    print("enquadrar: ok")

    return 0


def main():
    parser = argparse.ArgumentParser(prog="enquadrar")
    parser.add_argument("--corte", type=int)
    parser.add_argument("--todos", action="store_true")
    parser.add_argument("--conferir", action="store_true")
    parser.add_argument("--peca")
    args = parser.parse_args()

    if args.conferir:
        return conferir()

    if args.peca:
        return frame_piece(args.peca)

    if not os.path.exists("cortes.json"):
        print("enquadrar --peca <id> (na pasta do pedido): onde uma peça em pé olha numa gravação deitada; imprime as linhas `projeto zoom por --na-gravacao x,y` e uma folha", file=sys.stderr)
        return 2

    work = os.path.abspath(os.path.join(os.getcwd(), "..", ".."))
    with open("cortes.json", encoding="utf8") as file:
        plan = json.load(file)
    video = os.path.join(work, str(plan.get("video", "")).replace("/work/", "", 1))
    if not os.path.isfile(video):
        print(f"não achei o vídeo de cortes.json: {plan.get('video')}", file=sys.stderr)
        return 2
    sheets = os.path.join(work, "quadros")
    os.makedirs(sheets, exist_ok=True)
    source = size_of(video)
    if min(source) < SMALL_LINES:
        print(
            f"gravação pequena ({source[0]}×{source[1]}): nada de zoom, e diga na resposta que, com o arquivo original, os cortes ficam bem mais nítidos",
            flush=True,
        )
    model = session()
    for cut in plan.get("cortes", []):
        redo = cut.get("n") == args.corte if args.corte else args.todos
        if redo or not cut.get("enquadramento") or "faixaY" not in cut:
            frame_cut(cut, video, source, model, sheets, redo)
            # after each cut: a cut already framed stays framed if a later one is interrupted
            with open("cortes.json", "w", encoding="utf8") as file:
                json.dump(plan, file, ensure_ascii=False, indent=2)

    return 0


if __name__ == "__main__":
    sys.exit(main())
