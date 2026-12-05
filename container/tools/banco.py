"""banco (estilo Documentário): the pictures the agent looks at before choosing stock media.

One JSON job on stdin (from container/tools/src/banco.ts):

  {"modo": "folha", "tipo": "video|foto|musica|efeito", "titulo": "...", "saida": "/work/quadros/banco-….jpg",
   "itens": [{"n": 1, "id": "px_1", "linha": "1 · px_1 · vídeo 12 s · …", "previa": "/work/entrada/banco/previas/px_1.jpg" | null}]}
    → a contact sheet: one tile per item with its number big (a track: its waveform drawn from the
      bank's waveform json, so the shape of the bed shows: a build, a drop, a quiet end).
  {"modo": "quadros", "video": "/work/entrada/banco/px_1.mp4", "saida": "/work/entrada/banco/px_1-quadros.jpg", "n": 6}
    → n frames of the file itself (ffmpeg), tiled 3 per row with their second.

Pillow only (the image's static ffmpeg has no drawtext). Exit 0 = written.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '..', 'fonts', 'Inter.ttf')

INK = (23, 21, 31)
PAPER = (246, 246, 249)
MUTED = (106, 104, 120)
ACCENT = (37, 99, 235)


def font(size, bold=False):
    try:
        f = ImageFont.truetype(FONT, size)
        try:
            f.set_variation_by_axes([700 if bold else 450])
        except Exception:
            pass
        return f
    except Exception:
        return ImageFont.load_default()


def badge(draw, x, y, n, size=54):
    draw.rounded_rectangle([x, y, x + size + 18, y + size], radius=12, fill=ACCENT)
    f = font(int(size * 0.62), True)
    text = str(n)
    w = draw.textlength(text, font=f)
    draw.text((x + (size + 18 - w) / 2, y + size * 0.14), text, fill=(255, 255, 255), font=f)


USADO = {
    'pedido': 'JÁ NESTE PEDIDO',
    'conta': 'JÁ USADO NESTA CONTA',
    'outra_conta': 'JÁ USADO EM OUTRA CONTA',
}


def used_tag(sheet, x, y, w, usado, acervo=False):
    """(2026-11-18) A file an order already used: a dark band with its tag on top of the tile.
    (2026-11-29) A file of the acervo (ours: no download, no generation): a green tag."""
    text = USADO.get(usado or '')
    color = (255, 205, 120)
    if not text and acervo:
        text, color = 'DO ACERVO', (140, 235, 160)
    if not text:
        return
    veil = Image.new('RGBA', (w, 54), (12, 12, 16, 205))
    sheet.paste(veil, (x, y), veil)
    d = ImageDraw.Draw(sheet)
    f = font(22, True)
    tw = d.textlength(text, font=f)
    d.text((x + w - tw - 14, y + 14), text, fill=color, font=f)


def rest_of(linha):
    parts = linha.split(' · ')
    return parts[1:] if len(parts) > 1 else parts


def tile_image(item, w, h):
    tile = Image.new('RGB', (w, h), (32, 32, 38))
    path = item.get('previa')
    if path and os.path.exists(path) and not path.endswith('.json'):
        try:
            im = Image.open(path).convert('RGB')
            im.thumbnail((w, h), Image.LANCZOS)
            tile.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
            return tile
        except Exception:
            pass
    d = ImageDraw.Draw(tile)
    d.text((20, h / 2 - 14), 'sem prévia', fill=(180, 180, 190), font=font(26))
    return tile


def folha_imagens(job):
    itens = job['itens']
    cols = 3
    tw, th = 480, 360
    label_h = 92
    pad = 16
    rows = (len(itens) + cols - 1) // cols
    head = 70
    W = cols * tw + (cols + 1) * pad
    H = head + rows * (th + label_h + pad) + pad
    sheet = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(sheet)
    d.text((pad, 18), job.get('titulo', ''), fill=INK, font=font(30, True))
    small = font(19)
    for i, item in enumerate(itens):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = head + r * (th + label_h + pad)
        sheet.paste(tile_image(item, tw, th), (x, y))
        used_tag(sheet, x, y, tw, item.get('usado'), item.get('acervo') is True)
        badge(d, x + 10, y + 10, item['n'])
        parts = rest_of(item.get('linha', ''))
        first = ' · '.join(parts[:3])
        second = ' · '.join(parts[3:])
        d.text((x, y + th + 8), first[:60], fill=INK, font=font(20, True))
        for k, line in enumerate(textwrap.wrap(second, 48)[:2]):
            d.text((x, y + th + 36 + k * 24), line, fill=MUTED, font=small)
    sheet.save(job['saida'], quality=84)


def waveform(path):
    try:
        data = json.load(open(path, encoding='utf-8'))
        values = data.get('data') or []
        bits = data.get('bits', 8)
        top = float(2 ** (bits - 1))
        pairs = [(values[i], values[i + 1]) for i in range(0, len(values) - 1, 2)]
        return [max(abs(a), abs(b)) / top for a, b in pairs]
    except Exception:
        return []


def folha_musica(job):
    itens = job['itens']
    W, row, pad, head = 1500, 120, 14, 70
    H = head + len(itens) * (row + pad) + pad
    sheet = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(sheet)
    d.text((pad, 18), job.get('titulo', ''), fill=INK, font=font(30, True))
    for i, item in enumerate(itens):
        y = head + i * (row + pad)
        badge(d, pad, y + 30, item['n'])
        d.text((110, y + 4), ' · '.join(rest_of(item.get('linha', '')))[:110], fill=INK, font=font(21, True))
        wave = waveform(item['previa']) if item.get('previa') else []
        x0, x1, mid, amp = 110, W - pad, y + 78, 34
        d.rectangle([x0, mid - amp, x1, mid + amp], fill=(232, 232, 238))
        if wave:
            n = x1 - x0
            for k in range(n):
                a = k * len(wave) // n
                b = max(a + 1, (k + 1) * len(wave) // n)
                v = max(wave[a:b])
                d.line([x0 + k, mid - v * amp, x0 + k, mid + v * amp], fill=ACCENT)
        else:
            d.text((x0 + 10, mid - 12), 'sem forma de onda', fill=MUTED, font=font(20))
    sheet.save(job['saida'], quality=84)


def duration(video):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video],
                         capture_output=True, text=True)
    try:
        return float(out.stdout.strip())
    except ValueError:
        return 0.0


def quadros(job):
    video, n = job['video'], int(job.get('n', 6))
    total = duration(video)
    if total <= 0:
        sys.exit('não consegui ler a duração do vídeo')
    tmp = tempfile.mkdtemp(prefix='.banco-', dir=os.path.dirname(job['saida']))
    try:
        frames = []
        for i in range(n):
            t = total * (i + 0.5) / n
            out = os.path.join(tmp, f'{i}.jpg')
            subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', video, '-frames:v', '1',
                            '-vf', 'scale=480:480:force_original_aspect_ratio=decrease', out], check=True)
            frames.append((t, out))
        cols = 3
        tw, th, pad, label = 480, 480, 12, 34
        rows = (n + cols - 1) // cols
        sheet = Image.new('RGB', (cols * tw + (cols + 1) * pad, rows * (th + label + pad) + pad), PAPER)
        d = ImageDraw.Draw(sheet)
        for i, (t, path) in enumerate(frames):
            r, c = divmod(i, cols)
            x, y = pad + c * (tw + pad), pad + r * (th + label + pad)
            tile = Image.new('RGB', (tw, th), (32, 32, 38))
            im = Image.open(path).convert('RGB')
            tile.paste(im, ((tw - im.width) // 2, (th - im.height) // 2))
            sheet.paste(tile, (x, y))
            d.text((x, y + th + 4), f'{t:.1f} s', fill=INK, font=font(22, True))
        sheet.save(job['saida'], quality=84)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    job = json.load(sys.stdin)
    if job.get('modo') == 'quadros':
        quadros(job)
    elif job.get('tipo') in ('musica', 'efeito'):
        folha_musica(job)
    else:
        folha_imagens(job)


if __name__ == '__main__':
    main()
