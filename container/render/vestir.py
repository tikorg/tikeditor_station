"""The clone in another look: the real face put back over the picture the `imagem` tool drew (2026-12-20,
CONTRATO_PEDIDOS 190). `midia.py vestir` runs it in the sandbox.

The owner: "Essa de mudar roupa é interessante, um cliente pode acabar pedindo pra trocar alguma coisa ou colocar um
óculos". A picture model asked to change a jacket draws the WHOLE person again: thinner, older, a stranger by a
little. He saw it at once in the first try of the live explanation ("parece até que tentou copiar do cara do vídeo").
What works, approved the same night: keep what the model drew of the clothes and the place, and paste the person's
own face, from the photo, over it.

1. The face of each picture and its five points (YuNet, `rostos.py`): the size, the turn and the place of one over
   the other, then refined by looking at the pixels. Too much of any = the pose changed: no paste can hide it.
2. The light: the real face takes the tone of the drawn one, measured on the ring where they meet, on the skin only:
   the photo's wall beside the jaw never comes along ({@link parede}).
3. Clothes and place: the WHOLE face is the photo's. Something asked ON the face (`no_rosto`, the agent says it: glasses,
   a cap) stays as it was drawn, found as the place where the two still differ a lot once lined up; glasses go whole,
   with the eyes behind them. Never guessed: a head the model turned a little differs at the eyes as much as a thin
   frame does (measured: 0,14 of the eyes' stretch with no glasses, 0,03 with a wire frame).
4. When too much differs the model drew another face or another pose: refused, with the reason in words.
"""

import math

# the face model gets at most this (`FACE_PHOTO_SIDE`)
SIDE = 1920
# a face of fewer pixels than this is too small to paste or to speak
MIN_FACE_PX = 120
# how far the drawn person may be from the photo's: the head's size, its turn, its place (in face widths)
SCALE = (0.8, 1.25)
TURN = 14.0
PLACE = 0.9
# how far the two faces may be once lined up (the middle of the differences, 0 to 255). Measured on real drawings: 2 to
# 9 with the same light, the result good to look at; 36 where the model lit the person from another side (the photo's
# face then looks pasted)
SAME = 16.0
# a pixel of the face that differs by more than this was drawn on purpose (a frame, a brim), and how much of the
# face may be so
CHANGED = 34.0
CHANGED_MAX = 0.45
# a thin line drawn around the eyes (a wire frame): how far from the photo, and how much of it stands together
LINE = 30.0
LINE_TOGETHER = 0.1
# at the rim of the oval (from this part of it outwards), a pixel that differs by more than this is the place behind
WALL = 22.0
RIM = 0.7
# from this much of the stretch of the eyes drawn on purpose, it is a pair of glasses
GLASSES = 0.012


class Recusa(Exception):
    """The drawn picture does not serve: `codigo` for the station, the words for the log."""

    def __init__(self, codigo, medida=None):
        super().__init__(codigo)
        self.codigo = codigo
        self.medida = medida or {}


def semelhanca(de, para):
    """The scale, the turn and the shift that take the points `de` over `para` (least squares)."""
    import numpy as np

    a, b = np.asarray(de, float), np.asarray(para, float)
    ma, mb = a.mean(0), b.mean(0)
    x, y = a - ma, b - mb
    soma = (x ** 2).sum()
    c = (x * y).sum() / soma
    s = (x[:, 0] * y[:, 1] - x[:, 1] * y[:, 0]).sum() / soma

    return math.hypot(c, s), math.atan2(s, c), ma, mb


def mover(imagem, tamanho, escala, giro, de, para, dx=0.0, dy=0.0):
    """`imagem` turned and scaled around `de`, which lands on `para` (+ dx, dy), on a canvas of `tamanho`."""
    from PIL import Image

    c, s = math.cos(-giro) / escala, math.sin(-giro) / escala
    px, py = para[0] + dx, para[1] + dy

    return imagem.transform(tamanho, Image.AFFINE,
                            (c, -s, de[0] - c * px + s * py, s, c, de[1] - s * px - c * py), Image.BICUBIC)


def maior(faces):
    """The biggest face, and whether another one is nearly as big (two people)."""
    por = sorted(faces, key=lambda f: -((f[1][2] - f[1][0]) * (f[1][3] - f[1][1])))
    area = lambda f: (f[1][2] - f[1][0]) * (f[1][3] - f[1][1])  # noqa: E731

    return por[0], len(por) > 1 and area(por[1]) > 0.3 * area(por[0])


def borra(v, raio):
    import numpy as np
    from PIL import Image, ImageFilter

    return np.asarray(Image.fromarray(v.astype("uint8")).filter(ImageFilter.GaussianBlur(raio)), np.float32)


def cinza(imagem, raio=1.5):
    import numpy as np
    from PIL import ImageFilter

    return np.asarray(imagem.convert("L").filter(ImageFilter.GaussianBlur(raio)), np.float32)


def claro(alvo, de, onde):
    """The tone that takes the colours of `de` to the ones of `alvo`, read over `onde`."""
    import numpy as np

    return np.clip((np.median(alvo[onde], 0) + 1) / (np.median(de[onde], 0) + 1), 0.75, 1.33)


def parede(R, G, oval, fino):
    """Where the photo's face (`R`, already in the drawing's tone) shows what is BEHIND the person, 0 to 1: at the rim
    of the oval, what differs from the drawing (`G`) and reaches the outside of it. A beard or a mouth the model drew
    another way reaches nothing: it stays the photo's."""
    import numpy as np
    from PIL import Image, ImageFilter

    H, W = R.shape[:2]
    cx, cy, rx, ry = oval
    x0, x1 = max(0, int(cx - 1.4 * rx)), min(W, int(cx + 1.4 * rx))
    y0, y1 = max(0, int(cy - 1.4 * ry)), min(H, int(cy + 1.4 * ry))
    yy, xx = np.mgrid[y0:y1, x0:x1]
    raio = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    r, g = np.clip(R[y0:y1, x0:x1], 0, 255), G[y0:y1, x0:x1]
    muda = (np.abs(borra(r, fino) - borra(g, fino)).max(-1) > WALL) & (raio > RIM)

    # what reaches the outside, grown step by step inside `muda` (small: it is only a matter of what touches what)
    passo = max(1, round(rx / 60))
    pequena = muda[::passo, ::passo]
    chega = pequena & (raio[::passo, ::passo] > 1.15)
    while True:
        cresce = pequena & (np.asarray(Image.fromarray((chega * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3))) > 0)
        if (cresce == chega).all():
            break
        chega = cresce
    chega = np.kron(chega, np.ones((passo, passo), bool))[: muda.shape[0], : muda.shape[1]] & muda

    # past its edge (the last hair of the beard carries the wall's light too), then soft
    largo = max(3, round(rx / 22) // 2 * 2 + 1)
    solta = Image.fromarray((chega * 255).astype("uint8")).filter(ImageFilter.MaxFilter(largo))
    tudo = np.zeros((H, W), np.float32)
    tudo[y0:y1, x0:x1] = np.asarray(solta.filter(ImageFilter.GaussianBlur(largo / 2.5)), np.float32) / 255

    return tudo


def vestir(real, nova, achar, no_rosto=False):
    """`real` (the photo) and `nova` (what the model drew from it), RGB Pillow pictures; `achar(picture)` = its faces
    (`rostos.faces_of`); `no_rosto`: something was asked ON the face (glasses, a cap). Answers (the picture with the real face, the measure); raises {@link Recusa}."""
    import numpy as np
    from PIL import Image, ImageChops, ImageDraw, ImageFilter

    escala = min(1.0, SIDE / max(nova.size))
    W, H = (max(2, round(v * escala) // 2 * 2) for v in nova.size)
    if max(W, H) < SIDE and max(real.size) > max(W, H):
        # the model draws small; the face of the photo has the pixels: the picture grows to the photo's size
        cresce = min(SIDE, max(real.size)) / max(W, H)
        W, H = (max(2, round(v * cresce) // 2 * 2) for v in (W, H))
    nova = nova.resize((W, H), Image.LANCZOS)

    no_real, na_nova = achar(real), achar(nova)
    if not no_real:
        raise Recusa("foto_sem_rosto")
    if not na_nova:
        raise Recusa("sem_rosto")
    (_, ca, pa), _ = maior(no_real)
    (_, cb, pb), outra = maior(na_nova)
    if outra:
        raise Recusa("mais_gente")
    largura, altura = cb[2] - cb[0], cb[3] - cb[1]
    if largura < MIN_FACE_PX:
        raise Recusa("rosto_pequeno", {"rosto": round(largura)})

    esc, giro, ma, mb = semelhanca(pa, pb)
    # against the photo as it would stand on this canvas: what the drawing changed, not the two pictures' sizes
    base = max(W / real.size[0], H / real.size[1])
    tamanho = esc / base
    longe = math.hypot(mb[0] - ma[0] * W / real.size[0], mb[1] - ma[1] * H / real.size[1]) / largura
    medida = {"escala": round(float(tamanho), 3), "giro": round(math.degrees(giro), 1), "lugar": round(float(longe), 2)}
    if not SCALE[0] <= tamanho <= SCALE[1] or abs(math.degrees(giro)) > TURN or longe > PLACE:
        raise Recusa("pose", medida)

    # the ellipse of the face on the drawing: the forehead to the chin, inside the hair's outline
    largura, altura = float(largura), float(altura)
    cx, cy = float(cb[0] + cb[2]) / 2, float(cb[1] + cb[3]) / 2
    rx, ry = largura * 0.5, altura * 0.53
    x0, x1 = max(0, int(cx - rx)), min(W, int(cx + rx))
    y0, y1 = max(0, int(cy - ry)), min(H, int(cy + ry))
    yy, xx = np.mgrid[y0:y1, x0:x1]
    dentro = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    alvo = cinza(nova.crop((x0, y0, x1, y1)))
    altos = [float(p[1]) for p in pb[:2]]
    passo_dos_olhos = math.hypot(float(pb[0][0] - pb[1][0]), float(pb[0][1] - pb[1][1]))
    olhos = (yy > min(altos) - 0.5 * passo_dos_olhos) & (yy < max(altos) + 0.62 * passo_dos_olhos)
    # the light is compared under the eyes: a dark lens or a cap would pull it
    baixo = dentro & (yy > max(altos) + 0.4 * passo_dos_olhos)

    def alinhar(de, vale):
        """The scale, the turn and the place where the photo's face agrees best with the drawing's, over `vale`."""

        def erro(e, g, dx, dy):
            m = cinza(mover(real, (x1 - x0, y1 - y0), e, g, ma, (mb[0] - x0, mb[1] - y0), dx, dy))
            d = np.abs((m - np.median(m[baixo])) - (alvo - meio))[vale][::3]
            # the part drawn on purpose must not pull the rest: only what agrees best counts
            return float(np.sort(d)[: int(len(d) * 0.7)].mean())

        meio = np.median(alvo[baixo])
        melhor = (erro(*de), *de)
        passo = max(1.0, largura / 60)
        for _ in range(5):
            mudou = True
            while mudou:
                mudou = False
                _, e, g, dx, dy = melhor
                k = passo / largura
                for c in ((e, g, dx + passo, dy), (e, g, dx - passo, dy), (e, g, dx, dy + passo),
                          (e, g, dx, dy - passo), (e * (1 + k), g, dx, dy), (e * (1 - k), g, dx, dy),
                          (e, g + k, dx, dy), (e, g - k, dx, dy)):
                    v = erro(*c)
                    if v < melhor[0] - 1e-3:
                        melhor, mudou = (v, *c), True
            passo /= 2

        return melhor

    def diferencas(em):
        """What still differs with the photo's face at `em`: (its difference, where it was drawn on purpose)."""
        e, g, dx, dy = em
        m = np.asarray(mover(real, (x1 - x0, y1 - y0), e, g, ma, (mb[0] - x0, mb[1] - y0), dx, dy), np.float32)
        n = np.asarray(nova.crop((x0, y0, x1, y1)), np.float32)
        m = np.clip(m * ((np.median(n[baixo], 0) + 1) / (np.median(m[baixo], 0) + 1)), 0, 255)
        d = np.abs(borra(m, fino) - borra(n, fino)).max(-1)
        if not no_rosto:
            return d, Image.new("L", (x1 - x0, y1 - y0), 0)

        marca = Image.fromarray((((d > CHANGED) & dentro) * 255).astype("uint8"))
        # a lone speck (a hair, a wrinkle) is nothing drawn: opened, then grown past its edge
        marca = marca.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
        # a thin frame is a line the blur above washes out: looked for finer, only around the eyes (the beard and
        # the hair are full of lines), and kept where enough of it stands together
        l = np.abs(borra(m, fio) - borra(n, fio)).max(-1)
        linha = Image.fromarray((((l > LINE) & dentro & olhos) * 255).astype("uint8"))
        junta = np.asarray(linha.filter(ImageFilter.BoxBlur(perto)), np.float32) / 255 > LINE_TOGETHER
        linha = Image.fromarray(((junta & (np.asarray(linha) > 0)) * 255).astype("uint8"))
        marca = ImageChops.lighter(marca, linha)

        # glasses are one thing: half a frame is worse than none, so what was found around the eyes takes the whole
        # stretch from side to side of it (the eyes behind the lens are then the drawing's)
        nos_olhos = (np.asarray(marca) > 0) & olhos
        medida["olhos"] = round(float(nos_olhos.sum()) / float((olhos & dentro).sum()), 4)
        if nos_olhos.sum() > GLASSES * (olhos & dentro).sum():
            ys, xs = np.nonzero(nos_olhos)
            (a, b), (c, e) = np.percentile(xs, (1, 99)), np.percentile(ys, (1, 99))
            ImageDraw.Draw(marca).rounded_rectangle(
                (float(a) - lado, float(c) - lado, float(b) + lado, float(e) + lado), radius=2 * lado, fill=255)

        return d, marca.filter(ImageFilter.MaxFilter(lado))

    fino, fio, perto = max(1.5, largura / 150), max(0.7, largura / 450), max(3, round(largura / 24))
    lado = max(3, round(largura / 55) // 2 * 2 + 1)
    # twice: the second time without what the first one found drawn on purpose (a frame pulls the fit)
    # two guesses: the points' (the head moved) and the photo's own place (dark lenses lie to the points)
    parada = (base, 0.0, float(ma[0]) * W / real.size[0] - float(mb[0]), float(ma[1]) * H / real.size[1] - float(mb[1]))
    onde = min((alinhar(de, dentro) for de in ((esc, giro, 0.0, 0.0), parada)), key=lambda v: v[0])[1:]
    d, marca = diferencas(onde)
    livre = dentro & (np.asarray(marca.filter(ImageFilter.MaxFilter(lado))) == 0)
    if 0.35 * dentro.sum() < livre.sum() < 0.99 * dentro.sum():
        onde = alinhar(onde, livre)[1:]
        d, marca = diferencas(onde)
        livre = dentro & (np.asarray(marca.filter(ImageFilter.MaxFilter(lado))) == 0)
    esc, giro, dx, dy = onde
    parte = float((np.asarray(marca) > 0)[dentro].mean())
    igual = float(np.median(d[livre])) if livre.any() else 255.0
    medida.update(diferenca=round(igual, 1), desenhado=round(parte, 3))
    if parte > CHANGED_MAX or igual > SAME:
        raise Recusa("outro_rosto", medida)

    movida = mover(real, (W, H), esc, giro, ma, mb, dx, dy)

    R, G = np.asarray(movida, np.float32), np.asarray(nova, np.float32)
    folga = max(6.0, largura * 0.06)
    oval = Image.new("L", (W, H), 0)
    ImageDraw.Draw(oval).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
    macia = np.asarray(oval.filter(ImageFilter.GaussianBlur(folga)), np.float32) / 255
    # the photo's own edge never shows: where it does not reach, the drawing stays
    chega = mover(Image.new("L", real.size, 255), (W, H), esc, giro, ma, mb, dx, dy)
    macia *= np.asarray(chega.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
    # the oval is wider than the jaw: between the two lies the photo's WALL. With another place behind the person it
    # came along as a pale halo and pulled the tone of the skin (seen on the first real change of place, 2026-12-20)
    fora = parede(R * claro(G[y0:y1, x0:x1], R[y0:y1, x0:x1], baixo), G, (cx, cy, rx, ry), fino)
    anel = (macia > 0.2) & (macia < 0.8) & (fora < 0.5)
    ganho = claro(G, R, anel if anel.any() else macia > 0.5)
    macia *= 1 - fora
    desenho = Image.new("L", (W, H), 0)
    desenho.paste(marca, (x0, y0))
    desenho = desenho.filter(ImageFilter.GaussianBlur(lado / 2.5))
    k = (macia * (1 - np.asarray(desenho, np.float32) / 255))[..., None]
    sai = Image.fromarray(np.clip(R * ganho * k + G * (1 - k), 0, 255).astype("uint8"))

    return sai, medida
