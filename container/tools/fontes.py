"""The drawing half of `fontes` (container/tools/src/fontes.ts): `grade` and `comparar`, with Pillow.

The TS command validates the arguments, keeps every path inside /work, resolves the candidate families
from the catalog (container/fonts/catalogo.json) and sends ONE JSON job on stdin; this script answers ONE
JSON object on stdout, or exits 1 with one line on stderr. Nothing leaves the machine.

grade:     {"acao": "grade", "imagem", "caixa": "x,y,l,a" | null, "saida", "rotulos": <a .ttf>}
           → the image (or the box of it, enlarged) with a coordinate grid in the image's own pixels,
             so the agent reads exact coordinates before cropping or copying a layout.
comparar:  {"acao": "comparar", "imagem", "caixa", "texto", "saida", "rotulos",
            "candidatas": [{"familia", "arquivos": [{"caminho", "pesos": [min, max], "larguras": [min, max] | null,
                                                    "estilo"}]}]}
           → each candidate family writes `texto` at the height of the text in the box; the closest
             weight (and width, on a wdth axis) of each family is kept; the families are ranked by how
             far their width and their stroke are from the reference's; the sheet shows the reference
             and the best ones in its own colours.

How "closest" is measured (the same text on both sides, so accents and descenders cancel out):
- the height is the main band of the ink (the longest run of rows with at least 25% of the fullest
  row's ink: the cap height in uppercase, about the x-height in lowercase); every candidate is scaled
  to it;
- letras = the candidate's ink columns / the reference's (how wide the LETTERS are, whatever the space
  between them: 1.00 = the same; above 1 = wider letters, i.e. a wider family or width);
- traço = the candidate's stem / the reference's (the median horizontal ink run in the middle of the
  band: the thickness of the vertical strokes; above 1 = heavier);
- distância = |ln letras| + 0.8 × |ln traço|; the list is sorted by it;
- espaçamento = the letter-spacing (em) that would make the candidate's line as long as the
  reference's (the sheet draws every candidate with its own spacing, at the reference's height, so the
  letters are compared as they are).
It is a hint to look at, not a verdict.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

MEASURE_SIZE = 160
BAND_SHARE = 0.25
SHEET_BAND = 72
SHEET_MAX_WIDTH = 1500
SHOWN = 8


class Refusal(Exception):
    pass


def parse_box(spec, width, height):
    """'x,y,l,a' in pixels or in % of the image ('10%,5%,50%,8%'), clamped to the image."""
    if not spec:
        return (0, 0, width, height)
    parts = [part.strip() for part in spec.split(',')]
    if len(parts) != 4:
        raise Refusal('--caixa é x,y,largura,altura (ex.: 120,340,800,90 ou 10%,25%,70%,7%)')
    values = []
    for index, part in enumerate(parts):
        whole = width if index % 2 == 0 else height
        try:
            value = float(part[:-1]) * whole / 100 if part.endswith('%') else float(part)
        except ValueError:
            raise Refusal(f'--caixa tem um número inválido: {part}')
        values.append(value)
    x, y, w, h = values
    x0, y0 = max(0, round(x)), max(0, round(y))
    x1, y1 = min(width, round(x + w)), min(height, round(y + h))
    if x1 - x0 < 4 or y1 - y0 < 4:
        raise Refusal(f'a caixa {spec} fica fora da imagem ({width}×{height}) ou é pequena demais')
    return (x0, y0, x1, y1)


def label_font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def otsu(values):
    histogram = np.bincount(values.ravel(), minlength=256).astype(np.float64)
    total = histogram.sum()
    weights = np.cumsum(histogram)
    means = np.cumsum(histogram * np.arange(256))
    mean_all = means[-1]
    between = (mean_all * weights - means * total) ** 2 / np.maximum(weights * (total - weights), 1e-9)
    return int(np.argmax(between))


def ink_of(crop):
    """The text's pixels of a crop (True = ink), its ink colour and its ground colour.

    The ground is the median colour of the crop's left and right edges (a box around a line of text
    has room at both ends; its top and bottom often cut an accent or the next line); ink is what is
    far from it (Otsu on the distance), so text of two colours on one ground (white and gold on black)
    is all ink.
    """
    rgb = np.asarray(crop.convert('RGB')).astype(np.float64)
    border = np.concatenate([rgb[:, :3].reshape(-1, 3), rgb[:, -3:].reshape(-1, 3)])
    ground = np.median(border, axis=0)
    distance = np.sqrt(((rgb - ground) ** 2).sum(axis=2))
    scaled = np.clip(distance / max(distance.max(), 1e-9) * 255, 0, 255).astype(np.uint8)
    ink = scaled > otsu(scaled)
    if not ink.any() or ink.all() or distance.max() < 24:
        raise Refusal('não achei texto na caixa (ela tem uma cor só): ajuste a --caixa')
    ink = keep_main_cluster(ink)
    ink_colour = tuple(int(v) for v in np.median(rgb[ink], axis=0))
    ground_colour = tuple(int(v) for v in ground)
    return ink, ink_colour, ground_colour


def keep_main_cluster(ink):
    """Drops what a wide empty gap separates from the text (a piece of photo, an icon at the edge)."""
    measured = measure(ink)
    if measured is None:
        return ink
    cols = ink[measured['top']:measured['bottom']].sum(axis=0) > 0
    gap = max(3, int(measured['band'] * 0.8))
    clusters, start, empty = [], None, 0
    for index, flag in enumerate(list(cols) + [False] * (gap + 1)):
        if flag:
            if start is None:
                start = index
            empty, end = 0, index + 1
        elif start is not None:
            empty += 1
            if empty > gap:
                clusters.append((start, end))
                start = None
    if len(clusters) <= 1:
        return ink
    weight = lambda c: ink[:, c[0]:c[1]].sum()
    left, right = max(clusters, key=weight)
    kept = np.zeros_like(ink)
    kept[:, left:right] = ink[:, left:right]
    return kept


def measure(ink):
    """Width, main band and stem of a boolean ink mask (None when there is no ink).

    The band is the longest run of rows holding at least 25% of the fullest row's ink, so a sliver of
    the line above or below at the edge of the box never stretches it; the text block is that band
    grown up and down while rows still have ink (accents, descenders), and the width is the block's.
    """
    rows = ink.sum(axis=1)
    if rows.max() == 0:
        return None
    dense = rows >= rows.max() * BAND_SHARE
    best, start = (0, 0), None
    for index, flag in enumerate(list(dense) + [False]):
        if flag and start is None:
            start = index
        elif not flag and start is not None:
            if index - start > best[1] - best[0]:
                best = (start, index)
            start = None
    band_top, band_bottom = best
    band = band_bottom - band_top
    top, bottom = band_top, band_bottom
    while top > 0 and rows[top - 1] > 0:
        top -= 1
    while bottom < len(rows) and rows[bottom] > 0:
        bottom += 1
    cols = ink[top:bottom].sum(axis=0)
    xs = np.nonzero(cols >= 1)[0]
    if not len(xs):
        return None
    middle = ink[band_top + int(band * 0.3): band_top + max(int(band * 0.7), int(band * 0.3) + 1)]
    runs = []
    for row in middle:
        padded = np.concatenate([[0], row.astype(np.int8), [0]])
        edges = np.diff(padded)
        starts, ends = np.nonzero(edges == 1)[0], np.nonzero(edges == -1)[0]
        runs.extend((ends - starts).tolist())
    stem = float(np.median(runs)) if runs else 1.0
    return {
        'cols': int(len(xs)),
        'left': int(xs[0]),
        'width': int(xs[-1] - xs[0] + 1),
        'top': int(top),
        'bottom': int(bottom),
        'band_top': band_top,
        'band': max(band, 1),
        'stem': max(stem, 0.5),
    }


def open_face(path, size, weight, width_axis):
    font = ImageFont.truetype(path, size)
    if weight is None and width_axis is None:
        return font
    try:
        axes = font.get_variation_axes()
    except (OSError, AttributeError):
        return font
    values = []
    for axis in axes:
        tag = axis.get('name', b'')
        tag = tag.decode() if isinstance(tag, bytes) else str(tag)
        low, high, default = axis['minimum'], axis['maximum'], axis.get('default', axis['minimum'])
        if tag.lower().startswith('weight') and weight is not None:
            values.append(min(max(weight, low), high))
        elif tag.lower().startswith('width') and width_axis is not None:
            values.append(min(max(width_axis, low), high))
        else:
            values.append(default)
    font.set_variation_by_axes(values)
    return font


def render_mask(font, text):
    left, top, right, bottom = font.getbbox(text)
    image = Image.new('L', (right - left + 8, bottom - top + 8), 0)
    ImageDraw.Draw(image).text((4 - left, 4 - top), text, font=font, fill=255)
    return np.asarray(image) > 127


def variants(file):
    """(weight, width) pairs to try for one file: every 100 of a wght range, a few stops of a wdth one."""
    low, high = file['pesos']
    weights = [None] if low == high else list(range(int(math.ceil(low / 100) * 100), int(high) + 1, 100))
    if low != high and not weights:
        weights = [low]
    widths = [None]
    if file.get('larguras'):
        lo, hi = file['larguras']
        widths = sorted({round(lo), round((lo + min(100, hi)) / 2), round(min(100, hi)), round(hi)})
    return [(w, d) for w in weights for d in widths]


def score(letters_ratio, stem_ratio):
    return abs(math.log(letters_ratio)) + 0.8 * abs(math.log(stem_ratio))


def comparar(job):
    image = Image.open(job['imagem'])
    image.load()
    box = parse_box(job.get('caixa'), image.width, image.height)
    crop = image.convert('RGB').crop(box)
    ink, ink_colour, ground_colour = ink_of(crop)
    reference = measure(ink)
    if reference is None or reference['band'] < 6:
        raise Refusal('o texto da caixa é pequeno demais para medir (menos de 6 px de altura): use uma imagem maior')
    text = job['texto']
    results = []
    for candidate in job['candidatas']:
        best = None
        for file in candidate['arquivos']:
            for weight, width_axis in variants(file):
                try:
                    font = open_face(file['caminho'], MEASURE_SIZE, weight, width_axis)
                    measured = measure(render_mask(font, text))
                except OSError as error:
                    raise Refusal(f"não consegui abrir {os.path.basename(file['caminho'])}: {error}")
                if measured is None:
                    continue
                scale = reference['band'] / measured['band']
                letters_ratio = measured['cols'] * scale / reference['cols']
                stem_ratio = (measured['stem'] / measured['band']) / (reference['stem'] / reference['band'])
                size = MEASURE_SIZE * scale
                gaps = max(1, len(text) - 1)
                spacing = (reference['width'] - measured['width'] * scale) / gaps / size
                item = {
                    'familia': candidate['familia'],
                    'peso': weight if weight is not None else file['pesos'][0],
                    'largura': width_axis,
                    'estilo': file.get('estilo', 'normal'),
                    'razaoLetras': round(letters_ratio, 3),
                    'razaoTraco': round(stem_ratio, 3),
                    'espacamentoEm': round(spacing, 3),
                    'distancia': round(score(letters_ratio, stem_ratio), 4),
                    '_arquivo': file['caminho'],
                    '_variacao': (weight, width_axis),
                    '_band': measured['band'],
                }
                if best is None or item['distancia'] < best['distancia']:
                    best = item
        if best:
            results.append(best)
    if not results:
        raise Refusal('nenhuma família conseguiu escrever esse texto')
    results.sort(key=lambda item: item['distancia'])
    draw_comparison(job, crop, box, reference, ink_colour, ground_colour, results[:SHOWN])
    for item in results:
        for key in ('_arquivo', '_variacao', '_band'):
            item.pop(key)
    return {'saida': job['saida'], 'caixa': list(box), 'tamanho': [image.width, image.height], 'ranking': results}


def draw_comparison(job, crop, box, reference, ink_colour, ground_colour, shown):
    pad = max(6, int(reference['band'] * 0.25))
    x0 = max(0, reference['left'] - pad)
    x1 = min(crop.width, reference['left'] + reference['width'] + pad)
    y0 = max(0, reference['top'] - pad)
    y1 = min(crop.height, reference['bottom'] + pad)
    piece = crop.crop((x0, y0, x1, y1))
    scale = SHEET_BAND / reference['band']
    if piece.width * scale > SHEET_MAX_WIDTH:
        scale = SHEET_MAX_WIDTH / piece.width
    band = reference['band'] * scale
    labels = label_font(job['rotulos'], 20)
    margin = 24
    rows = []
    shown_ref = piece.resize((max(1, round(piece.width * scale)), max(1, round(piece.height * scale))), Image.LANCZOS)
    rows.append((f"referência · caixa {box[0]},{box[1]},{box[2] - box[0]},{box[3] - box[1]} · {os.path.basename(job['imagem'])}", shown_ref))
    for rank, item in enumerate(shown, 1):
        size = max(4, round(MEASURE_SIZE * band / item['_band']))
        font = open_face(item['_arquivo'], size, *item['_variacao'])
        left, top, right, bottom = font.getbbox(job['texto'])
        inner = round(pad * scale)
        strip = Image.new('RGB', (right - left + 2 * inner, bottom - top + 2 * inner), ground_colour)
        ImageDraw.Draw(strip).text((inner - left, inner - top), job['texto'], font=font, fill=ink_colour)
        rows.append((f"{rank}. {describe(item)}", strip))
    width = max(max(image.width, round(labels.getlength(title))) for title, image in rows) + 2 * margin
    height = margin + sum(34 + image.height + 18 for _, image in rows)
    sheet = Image.new('RGB', (width, height), 'white')
    draw = ImageDraw.Draw(sheet)
    y = margin
    for title, image in rows:
        draw.text((margin, y), title, font=labels, fill=(40, 40, 48))
        y += 34
        sheet.paste(image, (margin, y))
        y += image.height + 18
    os.makedirs(os.path.dirname(job['saida']), exist_ok=True)
    sheet.save(job['saida'], 'PNG')


def describe(item):
    parts = [f"{item['familia']} {item['peso']}"]
    if item.get('largura') is not None:
        parts.append(f"largura do eixo {item['largura']}%")
    if item.get('estilo') == 'italic':
        parts.append('itálico')
    parts.append(f"letras {item['razaoLetras']:.2f}".replace('.', ','))
    parts.append(f"traço {item['razaoTraco']:.2f}".replace('.', ','))
    parts.append(f"espaçamento {item['espacamentoEm']:+.3f}em".replace('.', ','))
    return ' · '.join(parts)


def nice_step(span):
    for step in (5, 10, 20, 25, 50, 100, 200, 250, 500, 1000):
        if span / step <= 14:
            return step
    return 2000


def grade(job):
    image = Image.open(job['imagem'])
    image.load()
    box = parse_box(job.get('caixa'), image.width, image.height)
    region = image.convert('RGB').crop(box)
    span = max(region.width, region.height)
    zoom = min(6.0, 1400 / span)
    shown = region.resize((max(1, round(region.width * zoom)), max(1, round(region.height * zoom))), Image.LANCZOS)
    margin = 56
    sheet = Image.new('RGB', (shown.width + margin + 16, shown.height + margin + 16), 'white')
    sheet.paste(shown, (margin, margin))
    overlay = Image.new('RGBA', sheet.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    labels = label_font(job['rotulos'], 15)
    step = nice_step(span)
    first_x = int(math.ceil(box[0] / step) * step)
    for x in range(first_x, box[2] + 1, step):
        px = margin + round((x - box[0]) * zoom)
        draw.line([(px, margin), (px, margin + shown.height)], fill=(255, 0, 170, 150), width=1)
        draw.text((px, margin - 12), str(x), font=labels, fill=(30, 30, 30, 255), anchor='mb')
        draw.line([(px, margin - 10), (px, margin)], fill=(30, 30, 30, 255), width=1)
    first_y = int(math.ceil(box[1] / step) * step)
    for y in range(first_y, box[3] + 1, step):
        py = margin + round((y - box[1]) * zoom)
        draw.line([(margin, py), (margin + shown.width, py)], fill=(0, 190, 255, 150), width=1)
        draw.text((margin - 12, py), str(y), font=labels, fill=(30, 30, 30, 255), anchor='rm')
        draw.line([(margin - 10, py), (margin, py)], fill=(30, 30, 30, 255), width=1)
    sheet = Image.alpha_composite(sheet.convert('RGBA'), overlay).convert('RGB')
    os.makedirs(os.path.dirname(job['saida']), exist_ok=True)
    sheet.save(job['saida'], 'PNG')
    return {'saida': job['saida'], 'caixa': list(box), 'tamanho': [image.width, image.height], 'passo': step, 'zoom': round(zoom, 2)}


def main():
    job = json.loads(sys.stdin.read())
    action = {'grade': grade, 'comparar': comparar}.get(job.get('acao'))
    if action is None:
        raise Refusal(f"ação desconhecida: {job.get('acao')}")
    print(json.dumps(action(job), ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except Refusal as error:
        sys.exit(f'fontes: {error}')
    except Exception as error:  # one line for the command, never a traceback
        sys.exit(f'fontes: {type(error).__name__}: {error}')
