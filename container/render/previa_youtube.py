# The thumbnail as people see it (WP4, 2026-11-11; `estilos/thumbnail/template/previa.py` moved here and
# made an engine: `frame --peca <id> --previa youtube`): each slide of a `youtube` piece at the phone's
# size (360 px) and at the list's beside a video (168 px, the smallest), on YouTube's two grounds, with
# the video's duration in the corner and the slide's suggested title (`Slide.nota`). What cannot be read
# at this size does not exist.
#
#   python3 previa_youtube.py --saida <previa.png> [--fonte <font.ttf>] --titulos <json list> <01.png> <02.png> …
#
# One NDJSON line: {"tipo": "ok", "resultado": {"arquivo": <abs>, "opcoes": n}} or {"tipo": "erro", …}.
import argparse
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

DARK, LIGHT = (15, 15, 15), (255, 255, 255)


def emit(line):
    sys.stdout.write(json.dumps(line, ensure_ascii=False) + "\n")


def fail(mensagem):
    emit({"tipo": "erro", "erro": {"codigo": "E_RENDER_FALHOU", "mensagem": mensagem}})
    sys.exit(1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--saida", required=True)
    # the station's own Inter (container/fonts), unless another is given
    parser.add_argument("--fonte", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts", "Inter.ttf"))
    parser.add_argument("--titulos", default="[]")
    parser.add_argument("quadros", nargs="+")
    args = parser.parse_args()

    def font(size):
        try:
            return ImageFont.truetype(args.fonte, size)
        except OSError:
            return ImageFont.load_default()

    def stamp(picture):
        """The video's duration, where YouTube puts it."""
        draw = ImageDraw.Draw(picture)
        w, h = picture.size
        bw, bh = max(26, w // 9), max(13, h // 10)
        box = (w - bw - 4, h - bh - 4, w - 4, h - 4)
        draw.rounded_rectangle(box, 3, fill=(0, 0, 0))
        draw.text(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), "12:34", fill=(255, 255, 255), font=font(max(9, bh - 5)), anchor="mm")
        return picture

    def shrunk(source, width):
        return stamp(source.resize((width, round(width * 9 / 16)), Image.LANCZOS).convert("RGB"))

    def wrapped(draw, text, width, typeface):
        lines, line = [], ""
        for word in text.split():
            probe = f"{line} {word}".strip()
            if draw.textlength(probe, font=typeface) > width and line:
                lines.append(line)
                line = word
            else:
                line = probe
        return (lines + [line])[:2]

    def card(sheet, source, x, y, width, ink, title, muted):
        sheet.paste(shrunk(source, width), (x, y))
        draw = ImageDraw.Draw(sheet)
        typeface = font(15)
        tx, ty = x, y + round(width * 9 / 16) + 8
        for line in wrapped(draw, title or "Título do vídeo", width - 10, typeface):
            draw.text((tx, ty), line, fill=ink, font=typeface)
            ty += 20
        draw.text((tx, ty), "Canal · 12 mil visualizações", fill=muted, font=font(12))

    try:
        titulos = json.loads(args.titulos)
    except ValueError:
        fail("--titulos precisa ser uma lista JSON")
    try:
        sources = [Image.open(path).convert("RGB") for path in args.quadros]
    except OSError as error:
        fail(f"não abri um quadro: {error}")
    for path, source in zip(args.quadros, sources):
        if abs(source.width / source.height - 16 / 9) > 0.01:
            fail(f"{os.path.basename(path)} tem {source.width}×{source.height}: a prévia do YouTube é de uma peça de formato youtube (16:9)")

    pad, big, small = 28, 360, 168
    row = round(big * 9 / 16) + 86
    half = pad + big + pad + small + pad
    sheet = Image.new("RGB", (half * 2, pad + row * len(sources)), LIGHT)
    ImageDraw.Draw(sheet).rectangle((0, 0, half - 1, sheet.height), fill=DARK)
    for index, source in enumerate(sources):
        title = titulos[index] if index < len(titulos) and isinstance(titulos[index], str) else ""
        y = pad + index * row
        for offset, ink, muted in ((0, (241, 241, 241), (170, 170, 170)), (half, (15, 15, 15), (96, 96, 96))):
            ImageDraw.Draw(sheet).text((offset + 6, y - 22), f"opção {index + 1}", fill=muted, font=font(13))
            card(sheet, source, offset + pad, y, big, ink, title, muted)
            card(sheet, source, offset + pad + big + pad, y, small, ink, title, muted)
    out = os.path.abspath(args.saida)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out)
    emit({"tipo": "ok", "resultado": {"arquivo": out, "opcoes": len(sources)}})


if __name__ == "__main__":
    main()
