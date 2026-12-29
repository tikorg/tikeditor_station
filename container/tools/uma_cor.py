"""recortar <recorte.png> --saida <novo.png> [--pb] [--roupa x,y --cor "#1868d6"] [--cabelo] [--apaga x,y,larg,alt]:
the retouch of a cut that already came out of its background (2026-12-29, CONTRATO_PEDIDOS 256).

A poster of one color only (the style `post_pessoa`): the person in black and white and the clothes in the brand's
color. Nobody is redrawn: every pixel is the photo's, with another color.

`--pb`       the whole person in black and white, with a little more contrast.
`--roupa`    a point ON the clothes (% of the cut, may be repeated: each sleeve, each side of an open jacket, a dark fold). From it
             the color spreads over what has the same color and touches it, and stops at the skin. `--cor` is the
             color it takes; the folds stay, light and dark. `--tolerancia` (30): bigger = takes more.
`--cabelo`   the light wall left between dark curls. Only a light pixel beside a dark one leaves, near the outline:
             a white shirt on a white wall is not touched.
`--apaga`    a box (% of the cut) that leaves: a piece of the wall's sign over the head.

Pillow and numpy only. Free, no gateway.
"""

import os
import sys
import time

# where "what touches it" is measured: a small copy, so it costs the same on any photo
SMALL = 420
TOLERANCE = 30.0
# how much a shade counts: little on a colored cloth (a shining fold is still the blouse), a lot on a black or a
# gray one, where the shade is all that tells it from the skin
SHADE_COLORED, SHADE_GRAY = 0.14, 0.62
HUE = 175.0


def numbers(text, count):
    try:
        values = [float(v) for v in text.split(",")]
    except ValueError:
        return None

    return values if len(values) == count and all(0 <= v <= 100 for v in values) else None


def hex_color(text):
    raw = (text or "").lstrip("#")

    try:
        return tuple(int(raw[i:i + 2], 16) for i in (0, 2, 4)) if len(raw) == 6 else None
    except ValueError:
        return None


def smooth(x, a, b):
    import numpy as np

    t = np.clip((x - a) / (b - a), 0, 1)

    return t * t * (3 - 2 * t)


def light_of(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def blurred(band, radius):
    import numpy as np
    from PIL import Image, ImageFilter

    picture = Image.fromarray((np.clip(band, 0, 1) * 255).astype("uint8"))

    return np.asarray(picture.filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32) / 255


def resized(band, size):
    import numpy as np
    from PIL import Image

    picture = Image.fromarray((np.clip(band, 0, 1) * 255).astype("uint8"))

    return np.asarray(picture.resize(size, Image.BILINEAR), dtype=np.float32) / 255


def grown(mask):
    """The True pixels and their four neighbours."""
    out = mask.copy()
    out[1:] |= mask[:-1]
    out[:-1] |= mask[1:]
    out[:, 1:] |= mask[:, :-1]
    out[:, :-1] |= mask[:, 1:]

    return out


def touching(allowed, start):
    """What of `allowed` is connected to `start` (both masks)."""
    reached = start & allowed
    size = -1

    while reached.sum() != size:
        size = reached.sum()
        for _ in range(12):
            reached = grown(reached) & allowed

    return reached


def clothes_of(rgb, alpha, points, tolerance):
    """How much of each pixel is the clothes the points are on, 0 to 1; None = a point fell outside the person."""
    import numpy as np
    from PIL import Image

    height, width = alpha.shape
    scale = min(1.0, SMALL / max(width, height))
    size = (max(1, round(width * scale)), max(1, round(height * scale)))
    small = np.asarray(Image.fromarray(rgb.astype("uint8")).resize(size, Image.BOX), dtype=np.float32)
    solid = resized(alpha, size) > 0.5
    total = np.zeros(alpha.shape, dtype=np.float32)

    for px, py in points:
        x = min(size[0] - 1, int(px / 100 * size[0]))
        y = min(size[1] - 1, int(py / 100 * size[1]))

        if not solid[y, x]:
            return None

        patch = small[max(0, y - 2):y + 3, max(0, x - 2):x + 3][solid[max(0, y - 2):y + 3, max(0, x - 2):x + 3]]
        seed = np.median(patch, axis=0)
        colored = float(smooth((seed.max() - seed.min()) / (seed.max() + 24), 0.2, 0.5))
        shades = SHADE_GRAY + (SHADE_COLORED - SHADE_GRAY) * colored

        def far(pixels):
            shade = (light_of(pixels) - light_of(seed)) * shades
            # the share of each band: a shadow does not change it. In the dark it is only noise
            share = pixels / (pixels.sum(-1, keepdims=True) + 24) - seed / (seed.sum() + 24)
            hue = np.sqrt((share ** 2).sum(-1)) * HUE * np.clip(light_of(pixels) / 45, 0.25, 1)

            # black hair over a red blouse is never the colored cloth, and the deep fold of a navy shirt still is:
            # in the dark, what has as much of the cloth's own hue stays
            tint = (seed - light_of(seed)) / (light_of(seed) + 1)
            own = ((pixels / (light_of(pixels)[..., None] + 1) - 1) @ tint) / max(float((tint ** 2).sum()), 0.02)
            black = (1 - np.clip(light_of(pixels) / 52, 0, 1)) * 130 * colored * (1 - smooth(own, 0.3, 0.65))

            return np.sqrt(shade ** 2 + hue ** 2 + black ** 2)

        start = np.zeros_like(solid)
        start[max(0, y - 2):y + 3, max(0, x - 2):x + 3] = True
        near = touching((far(small) < tolerance * 1.15) & solid, start)
        # a hole inside the clothes (a button, a deep fold) is the clothes
        for _ in range(3):
            near = grown(near)
        for _ in range(3):
            near = ~grown(~near)
        place = resized(grown(near).astype(np.float32), (width, height))
        inside = resized(near.astype(np.float32), (width, height))
        same = 1 - smooth(far(rgb), tolerance, tolerance * 1.7)
        total = np.maximum(total, np.minimum(place, np.maximum(same, smooth(inside, 0.75, 1))))

    return blurred(total, max(1.0, max(width, height) / 1100))


def painted(light, clothes, color):
    """The clothes' own light and dark, in another color."""
    import numpy as np

    inside = light[clothes > 0.6]
    low, high = (np.percentile(inside, [2, 98]) if inside.size else (0, 255))
    tone = np.clip((light - low) / max(24.0, high - low), 0, 1)[..., None]
    middle = np.array(color, dtype=np.float32)
    dark, bright = middle * 0.28, middle + (255 - middle) * 0.5
    # half of the way is the color itself, whatever the photo's own light
    tone = 0.18 + tone * 0.62

    return np.where(tone < 0.5, dark + (middle - dark) * tone * 2, middle + (bright - middle) * (tone * 2 - 1))


def without_wall(rgb, alpha):
    """The alpha without the light wall left between dark curls."""
    import numpy as np

    light = light_of(rgb)
    side = max(alpha.shape)
    solid = (alpha > 0.5).astype(np.float32)
    # near the outline only
    band = 1 - smooth(blurred(solid, side / 16), 0.86, 0.99)
    dark = blurred(solid * (light < 85), side / 24)
    gray = 1 - smooth((rgb.max(-1) - rgb.min(-1)) / (rgb.max(-1) + 1), 0.2, 0.34)

    wall = smooth(light, 95, 150) * gray * band * smooth(dark, 0.08, 0.24)
    # only what reaches the outside: a shine on the forehead is as light as the wall, with the hair between them
    height, width = alpha.shape
    scale = min(1.0, 2 * SMALL / max(width, height))
    size = (max(1, round(width * scale)), max(1, round(height * scale)))
    outside = resized(alpha, size) < 0.3
    outside[0], outside[-1], outside[:, 0], outside[:, -1] = True, True, True, True
    reached = touching((resized(wall, size) > 0.3) | outside, outside)

    return alpha * (1 - wall * resized(grown(grown(reached)).astype(np.float32), (width, height)))


def run(recortar, entrada, saida, pb, points, color, tolerance, hair, boxes):
    import numpy as np
    from PIL import Image

    started = time.time()

    try:
        with Image.open(entrada) as source:
            source.load()
            clear = recortar.already_cut(source)
            picture = np.asarray(source.convert("RGBA"), dtype=np.float32)
    except Exception as error:  # Pillow raises many kinds for a file it cannot read
        print(f"recortar: a foto não abre: {type(error).__name__}", file=sys.stderr)
        return 1

    # a cut comes cropped to the person: its border may be full, but some of it is clear
    if clear is None and float((picture[..., 3] < 16).mean()) < 0.03:
        print("recortar: --pb, --roupa, --cabelo e --apaga são para um recorte já pronto. Primeiro "
              "`recortar <foto> --saida midias/<nome>.png`; depois este comando nesse arquivo.", file=sys.stderr)
        return 2

    rgb, alpha = picture[..., :3], picture[..., 3] / 255
    height, width = alpha.shape

    for x, y, w, h in boxes:
        alpha[int(y / 100 * height):int(np.ceil((y + h) / 100 * height)),
              int(x / 100 * width):int(np.ceil((x + w) / 100 * width))] = 0
    if hair:
        alpha = without_wall(rgb, alpha)

    light = light_of(rgb)
    out = rgb
    if pb:
        gray = np.clip(((light / 255) ** 0.88 - 0.5) * 1.14 + 0.5, 0, 1) * 255
        out = np.repeat(gray[..., None], 3, -1)

    share = None
    if points:
        clothes = clothes_of(rgb, alpha, points, tolerance)
        if clothes is None:
            print("recortar: um ponto de --roupa caiu fora da pessoa. Os pontos são % do recorte, da esquerda e de "
                  "cima: abra a prévia e ponha cada um no meio de um pedaço da roupa.", file=sys.stderr)
            return 2
        share = float((clothes * alpha).sum() / max(1.0, alpha.sum()))
        out = out * (1 - clothes[..., None]) + painted(light, clothes, color) * clothes[..., None]

    result = Image.fromarray(np.dstack([np.clip(out, 0, 255), alpha * 255]).astype("uint8"), "RGBA")
    result.save(saida, "PNG", optimize=False)
    print(os.path.abspath(saida))

    try:
        preview = f"; abra a prévia: {recortar.draw_preview(result, None, recortar.preview_path(saida))}"
    except OSError:  # a preview that cannot be written never fails the retouch
        preview = "; confira abrindo a imagem"
    painted_text = "" if share is None else f" · a cor pegou {share:.0%} da pessoa"
    print(f"recortar: {width}×{height} · {time.time() - started:.1f} s{painted_text}{preview}", file=sys.stderr)
    if share is not None and share < 0.06:
        print("recortar: ATENÇÃO, a cor pegou pouco. Ponha outro --roupa em cada pedaço da roupa que ficou de fora, "
              "ou suba a --tolerancia (45).", file=sys.stderr)
    if share is not None and share > 0.8:
        print("recortar: ATENÇÃO, a cor pegou quase a pessoa toda. Confira o rosto e as mãos na prévia; se pegou a "
              "pele, baixe a --tolerancia (18).", file=sys.stderr)

    return 0
