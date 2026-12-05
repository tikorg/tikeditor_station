"""The points of a pose that bend in the final version (the EffectCraft puppet): the CANDIDATES, by measure.

  pontos.py candidatos <pose.png> <numerada.jpg>   -> JSON on stdout
  pontos.py folha <pose.png> <rodadas.json> <saida.jpg>   (the eval's sheet)

Nothing here guesses what a part IS. From the drawing's own shape (its alpha) it finds:
  - `presos`: where the drawing stands on the ground (each foot) and the middle of the hips;
  - `cabeca`: the middle of the head (the widest mass of the upper body);
  - `candidatos`: every tip that sticks out of the body (the farthest points from the hips, walking
    inside the drawing), numbered, each stepped back into its part.
`numerada.jpg` is the pose on grey with each candidate's number on it: a vision model only NAMES each
number (src/gateway/pontos.ts). A model asked to point at parts missed the drawing in 12 of 30 points
(2026-11-23); naming a number it can see is the part it does well.
"""
import heapq
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

LADO = 768          # the larger side of the picture the model sees
GRADE = 200         # the larger side of the grid the shape is measured on
CINZA = (128, 128, 128)
CHAO = 0.03         # the band above the lowest pixel that counts as the ground (fraction of the body's height)
QUADRIL = (0.56, 0.72)
RAIO = 0.09         # two tips closer than this are one
JANELA = 0.045      # a tip is the farthest point within this much around it
LONGE = 0.22        # a tip is at least this far from the hips, walking inside the drawing
RECUO = 0.02        # each tip steps back this much into its part
MAX_CANDIDATOS = 9


def medir(png):
    im = Image.open(png).convert("RGBA")
    k = GRADE / max(im.size)
    gw, gh = max(2, round(im.width * k)), max(2, round(im.height * k))
    m = np.asarray(im.split()[3].resize((gw, gh), Image.BILINEAR)) > 127
    # the largest piece only: a loose sparkle is not the body
    rot, n = ndimage.label(m)
    if n > 1:
        m = rot == (1 + int(np.argmax(ndimage.sum(m, rot, range(1, n + 1)))))
    ys, xs = np.nonzero(m)
    if not len(ys):
        return im, None
    topo, base = int(ys.min()), int(ys.max())
    alto = max(1, base - topo)
    dentro = ndimage.distance_transform_edt(m)

    # the feet: each run of the drawing in the ground band
    faixa = m[max(topo, base - max(1, round(alto * CHAO))):base + 1].any(axis=0)
    pes, x = [], 0
    while x < gw:
        if faixa[x]:
            x0 = x
            while x < gw and faixa[x]:
                x += 1
            cx = (x0 + x - 1) // 2
            cy = base - max(1, round(alto * CHAO))
            while cy > topo and not m[cy, cx]:
                cy -= 1
            pes.append((cx, cy))
        else:
            x += 1
    pes = pes[:3]
    pex = float(np.mean([p[0] for p in pes])) if pes else float(xs.mean())

    # the hips: the most interior point of the band, near the feet's column
    y0, y1 = topo + round(alto * QUADRIL[0]), topo + round(alto * QUADRIL[1])
    banda = dentro[y0:y1 + 1].copy()
    cols = np.arange(gw)
    banda[:, np.abs(cols - pex) > gw * 0.22] = 0
    if banda.max() <= 0:
        banda = dentro[y0:y1 + 1]
    qy, qx = np.unravel_index(int(np.argmax(banda)), banda.shape)
    quadril = (int(qx), int(qy + y0))

    # the head: the most interior point of the upper body
    cima = dentro[topo:topo + round(alto * 0.45) + 1]
    hy, hx = np.unravel_index(int(np.argmax(cima)), cima.shape)
    cabeca = (int(hx), int(hy + topo))

    # how far every cell is from the hips, walking inside the drawing
    dist = np.full(m.shape, np.inf)
    pai = {}
    dist[quadril[1], quadril[0]] = 0
    fila = [(0.0, quadril[0], quadril[1])]
    while fila:
        d, x, y = heapq.heappop(fila)
        if d > dist[y, x]:
            continue
        for dx, dy, c in ((1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < gw and 0 <= ny < gh and m[ny, nx] and d + c < dist[ny, nx]:
                dist[ny, nx] = d + c
                pai[(nx, ny)] = (x, y)
                heapq.heappush(fila, (d + c, nx, ny))
    d = np.where(np.isfinite(dist), dist, -1)
    raio = max(2, round(alto * RAIO))
    janela = max(2, round(alto * JANELA))
    picos = (d == ndimage.maximum_filter(d, size=2 * janela + 1)) & (d >= alto * LONGE)
    tips = sorted(((float(d[y, x]), int(x), int(y)) for y, x in zip(*np.nonzero(picos))), reverse=True)
    candidatos = []
    for longe, x, y in tips:
        if y >= base - round(alto * 2 * CHAO):
            continue  # a foot on the ground
        if any(abs(x - cx) + abs(y - cy) < raio for cx, cy, _, _, _ in candidatos):
            continue
        # step back into the part
        px, py, andou = x, y, 0.0
        while andou < alto * RECUO and (px, py) in pai:
            nx, ny = pai[(px, py)]
            andou += 1.414 if nx != px and ny != py else 1
            px, py = nx, ny
        candidatos.append((x, y, px, py, longe))
        if len(candidatos) == MAX_CANDIDATOS:
            break
    # read left to right, top to bottom: the numbers are easier to find
    candidatos.sort(key=lambda c: (c[3] // max(1, alto // 4), c[2]))
    px_ = lambda p: {"x": round(p[0] / k), "y": round(p[1] / k)}
    return im, {
        "largura": im.width,
        "altura": im.height,
        "presos": [dict(px_(p), parte="pe_no_chao") for p in pes] + [dict(px_(quadril), parte="quadril")],
        "cabeca": px_(cabeca),
        "candidatos": [dict(px_((c[2], c[3])), n=i + 1, longe=round(c[4] / alto, 3)) for i, c in enumerate(candidatos)],
    }


def fonte(tamanho):
    for nome in ("DejaVuSans-Bold.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(nome, tamanho)
        except OSError:
            pass
    return ImageFont.load_default()


def candidatos(png, jpg):
    im, medida = medir(png)
    if not medida:
        print(json.dumps({"erro": "a imagem não tem desenho"}))
        return
    chao = Image.new("RGB", im.size, CINZA)
    chao.paste(im, mask=im.split()[3])
    k = LADO / max(im.size)
    chao = chao.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    d = ImageDraw.Draw(chao)
    f = fonte(22)
    for c in medida["candidatos"]:
        x, y = c["x"] * k, c["y"] * k
        d.ellipse((x - 17, y - 17, x + 17, y + 17), fill=(255, 255, 255), outline=(0, 0, 0), width=3)
        d.text((x, y), str(c["n"]), fill=(0, 0, 0), font=f, anchor="mm")
    chao.save(jpg, quality=90)
    print(json.dumps(medida))


def resto(png, saida):
    """What the drawing has besides its body (confetti, a sparkle, a loose star), as a picture of the same
    size. The final version's puppet bends only the piece it is pinned on and drops every other piece of
    the layer: the film puts this picture back, moving with the body and never bent."""
    im = Image.open(png).convert("RGBA")
    a = np.array(im)
    m = a[..., 3] > 8
    rot, n = ndimage.label(m)
    if n < 2:
        print(json.dumps({"resto": False}))
        return
    tamanhos = ndimage.sum(m, rot, range(1, n + 1))
    fora = m & (rot != 1 + int(np.argmax(tamanhos)))
    # dust of the cut-out is not a piece of the drawing
    if fora.sum() < max(40, 0.0005 * m.sum()):
        print(json.dumps({"resto": False}))
        return
    a[..., 3] = np.where(fora, a[..., 3], 0)
    Image.fromarray(a, "RGBA").save(saida)
    print(json.dumps({"resto": True, "pedacos": n - 1}))


def folha(png, rodadas, saida):
    """One tile per round with its points drawn (red = held, blue = loose), the part's name beside each."""
    base = Image.open(png).convert("RGBA")
    k = 360 / base.height
    w, h = round(base.width * k), 360
    colunas = min(5, max(1, len(rodadas)))
    linhas = (len(rodadas) + colunas - 1) // colunas
    out = Image.new("RGB", (colunas * w, linhas * h), (255, 255, 255))
    for i, rodada in enumerate(rodadas):
        tile = Image.new("RGB", (w, h), (245, 245, 245))
        pequeno = base.resize((w, h), Image.LANCZOS)
        tile.paste(pequeno, mask=pequeno.split()[3])
        d = ImageDraw.Draw(tile)
        for p in rodada.get("pontos") or []:
            x, y = p["x"] * k, p["y"] * k
            cor = (220, 30, 30) if p.get("presa") else (20, 110, 240)
            d.ellipse((x - 5, y - 5, x + 5, y + 5), fill=cor, outline=(255, 255, 255))
            d.text((x + 7, y - 6), p["parte"], fill=(0, 0, 0))
        d.text((4, 4), rodada.get("rotulo", ""), fill=(0, 0, 0))
        out.paste(tile, ((i % colunas) * w, (i // colunas) * h))
    out.save(saida, quality=88)


if __name__ == "__main__":
    if sys.argv[1] == "candidatos":
        candidatos(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == "resto":
        resto(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == "folha":
        folha(sys.argv[2], json.load(open(sys.argv[3], encoding="utf-8")), sys.argv[4])
