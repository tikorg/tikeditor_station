"""The person's real face in a filmed shot (`plano rosto`): what is measured and prepared around the paid edit.

A film still is born with somebody who only looks like the person. The way that worked (owner, 2026-12-26: "agora ta
perfeito") keeps the still, with its light, its neck and its dirt, and has ONLY the head made again from the person's
photos:

- `preparar`: a flat grey patch over the face and the hair, exactly as big as the head that is there (a bigger one came
  back as a big head); the person's photos nearest to that angle, sharp ones first, taken to the still's own light (or
  the light of the room they were taken in comes along).
- `medir`: the head that came back against the one that was there. The eye forgives a big head in a still of a
  stranger; on somebody he knows, it is the first thing seen.

- `corpo`: the head against the body under it (`proporcao.py`), on a still or along a clip. `preparar` and `medir` ask
  it too: a new head the size of the old one is still wrong on a still that was born big-headed.

Only what is on this machine: YuNet (`rostos.py`), MoveNet (`proporcao.py`), Pillow, numpy. It never says whether it IS the person: who looks at
the sheet does.
"""

import argparse
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import proporcao  # noqa: E402
import rostos  # noqa: E402

GREY = (120, 120, 120)
# the patch, in boxes of the face: half its width and height, how far above the box's middle it sits, and how far
# it goes to the back of the head on a turned face
WIDE, TALL, UP, BACK = 0.66, 0.66, 0.16, 0.19
# how much bigger or smaller the new head may be
HEAD = (0.90, 1.08)
# the photos: how many of the face, and under this many pixels of face a photo only blurs the person
PHOTOS = 3
MIN_FACE_PX = 140
VIDEO_LOOKS = 40
CLIP_LOOKS = 8


def giro(points):
    """-1 (the person looks to the left of the picture) to 1 (to the right); 0 faces the camera."""
    (rx, ry), (lx, ly), (nx, ny) = points[0], points[1], points[2]
    eyes = math.hypot(lx - rx, ly - ry)
    # the eyes close up on a turned face: the height from the eyes to the mouth does not
    mouth = ((points[3][0] + points[4][0]) / 2, (points[3][1] + points[4][1]) / 2)
    tall = math.hypot(mouth[0] - (rx + lx) / 2, mouth[1] - (ry + ly) / 2)
    unit = max(eyes, tall * 0.8, 1e-6)

    return max(-1.0, min(1.0, (nx - (rx + lx) / 2) / unit / 0.55))


def rosto_de(session, picture, perto=None):
    """The face of a picture, the biggest one, or the one nearest to the point `perto` (0 to 1, 0 to 1)."""
    faces = rostos.faces_of(session, picture)
    if not faces:
        return None
    # numpy's own numbers do not go into a JSON
    faces = [(s, [float(v) for v in box], [(float(x), float(y)) for x, y in points]) for s, box, points in faces]
    if perto:
        x, y = perto[0] * picture.width, perto[1] * picture.height
        return min(faces, key=lambda f: math.hypot((f[1][0] + f[1][2]) / 2 - x, (f[1][1] + f[1][3]) / 2 - y))

    return max(faces, key=lambda f: (f[1][2] - f[1][0]) * (f[1][3] - f[1][1]))


def nitidez(picture, box):
    """How much fine detail the face has (a phone moving blurs it at the size of the lashes, which `rostos.sharpness`,
    read at 128 px, never sees)."""
    import numpy as np
    from PIL import Image

    g = np.asarray(picture.crop(tuple(int(v) for v in box)).convert("L").resize((384, 384), Image.LANCZOS), dtype=np.float32)
    g = (g - g.mean()) / max(float(g.std()), 1.0)
    fino = g[1:-1, 1:-1] * 4 - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]

    return float(np.sqrt((fino**2).mean()))


def oval(box, turn):
    """(cx, cy, rx, ry) of the head: the hair is on the side the person is not looking at."""
    w, h = box[2] - box[0], box[3] - box[1]

    return ((box[0] + box[2]) / 2 - turn * BACK * w, (box[1] + box[3]) / 2 - UP * h, w * WIDE, h * TALL)


def pele(picture, box):
    """The skin in the middle of a face: its mean light and its colour (each channel over the light)."""
    import numpy as np

    w, h = box[2] - box[0], box[3] - box[1]
    cut = picture.crop((int(box[0] + w * 0.2), int(box[1] + h * 0.2), int(box[2] - w * 0.2), int(box[3] - h * 0.2)))
    pixels = np.asarray(cut.convert("RGB"), dtype=np.float32).reshape(-1, 3) / 255
    pixels = pixels[pixels.mean(1) > np.percentile(pixels.mean(1), 30)]  # not the beard, the brows, the pupils
    mean = pixels.mean(0)
    light = float(mean.mean())

    return light, mean / max(light, 1e-3)


def na_luz(picture, box, luz, cor):
    """The photo with its skin at the light and colour of the still's (the whole photo: its wall goes dark too)."""
    import numpy as np
    from PIL import Image

    tem, dela = pele(picture, box)
    x = np.asarray(picture.convert("RGB"), dtype=np.float32) / 255
    # a curve, not a factor: the highlights of a studio light come down with the rest
    gamma = max(0.8, min(2.4, math.log(max(luz, 0.03)) / math.log(max(min(tem, 0.95), 0.05))))
    x = x**gamma
    # the curve deepens the colour: measured after it, never before
    meio = Image.fromarray((np.clip(x, 0, 1) * 255).astype("uint8"))
    _, dela = pele(meio, box)
    # the strength of the colour, then what is left of its cast
    grey = x.mean(2, keepdims=True)
    strong = float(np.abs(cor - 1).max() / max(np.abs(dela - 1).max(), 1e-3))
    strong = max(0.35, min(1.1, strong))
    x = grey + (x - grey) * strong
    cast = cor / np.maximum(1 + (dela - 1) * strong, 1e-3)

    return Image.fromarray((np.clip(x * np.clip(cast, 0.8, 1.25), 0, 1) * 255).astype("uint8"))


def quadros_de(session, arquivos, pasta):
    """Every face found in the person's photos and videos: {arquivo, segundo, giro, px, nitidez, corpo, imagem, caixa}."""
    from PIL import Image, ImageOps

    vistos = []
    for n, arquivo in enumerate(arquivos):
        tempos = [None]
        if arquivo.lower().endswith(rostos.VIDEO_EXTENSIONS):
            dura = rostos.duration_of(arquivo)
            tempos = rostos.times_of(dura, VIDEO_LOOKS) if dura else []
        for t in tempos:
            imagem = arquivo
            if t is not None:
                imagem = os.path.join(pasta, f"v{n}_{t:.1f}.png")
                rostos.frame_at(arquivo, t, imagem)
                if not os.path.isfile(imagem):
                    continue
            picture = ImageOps.exif_transpose(Image.open(imagem)).convert("RGB")
            face = rosto_de(session, picture)
            if not face:
                continue
            _, box, points = face
            alto = box[3] - box[1]
            vistos.append({"arquivo": arquivo, "segundo": t, "imagem": imagem, "caixa": box, "giro": giro(points),
                           "px": alto, "nitidez": nitidez(picture, box),
                           "corpo": (picture.height - box[3]) / alto})

    return vistos


def escolher(vistos, alvo, quantas=PHOTOS):
    """The sharp ones nearest to the angle of the still, apart from each other; and one where the body shows."""
    serve = [v for v in vistos if v["px"] >= MIN_FACE_PX] or sorted(vistos, key=lambda v: -v["px"])[:quantas]
    if not serve:
        return [], None
    # of each file on its own: a far face made bigger has less detail than a near one, blurred or not
    meio = {a: sorted(v["nitidez"] for v in serve if v["arquivo"] == a) for a in {v["arquivo"] for v in serve}}
    meio = {a: n[len(n) // 2] for a, n in meio.items()}

    def nota(v):
        return abs(v["giro"] - alvo) + 1.2 * max(0.0, 1 - v["nitidez"] / max(meio[v["arquivo"]], 1e-3))

    ficam = []
    for v in sorted(serve, key=nota):
        if any(o["arquivo"] == v["arquivo"] and v["segundo"] is not None and abs(o["segundo"] - v["segundo"]) < 1
               for o in ficam):
            continue
        ficam.append(v)
        if len(ficam) == quantas:
            break
    corpo = max((v for v in vistos if v["px"] >= 60), key=lambda v: min(v["corpo"], 5), default=None)

    return ficam, corpo if corpo and corpo["corpo"] >= 1.5 and corpo not in ficam else None


def regua(session, corpo, arquivos):
    """The person's own body for their head, from their photos (`proporcao.regua_de`)."""
    from PIL import Image, ImageOps

    retratos = []
    for arquivo in arquivos:
        if arquivo.lower().endswith(rostos.VIDEO_EXTENSIONS):
            continue
        picture = ImageOps.exif_transpose(Image.open(arquivo)).convert("RGB")
        face = rosto_de(session, picture)
        if face:
            retratos.append((picture, face[1]))

    return proporcao.regua_de(corpo, retratos)


def corpo_de(quadro, arquivos, pasta, perto=None):
    """The head against the body on a still or along a clip: {estado, corpo, aviso, perto}; `perto`: a face near
    enough to be judged is there (from afar or from behind there is no head to compare)."""
    from PIL import Image

    corpo = proporcao.modelo()
    nada = {"estado": "sem_medida", "corpo": None, "aviso": None, "perto": True}
    if not corpo:
        return nada
    os.makedirs(pasta, exist_ok=True)
    session = rostos.detector()
    clipe = quadro.lower().endswith(rostos.VIDEO_EXTENSIONS)
    imagens = [quadro]
    if clipe:
        imagens = []
        dura = rostos.duration_of(quadro)
        for n in range(CLIP_LOOKS):
            t = dura * (n + 0.5) / CLIP_LOOKS
            imagem = os.path.join(pasta, f"c_{n}.png")
            rostos.frame_at(quadro, t, imagem)
            if os.path.isfile(imagem):
                imagens.append(imagem)
    da_pessoa = regua(session, corpo, arquivos)
    lidos = []
    for imagem in imagens:
        picture = Image.open(imagem).convert("RGB")
        face = rosto_de(session, picture, perto)
        if face and (face[1][3] - face[1][1]) / picture.height >= 0.045:
            lidos.append(proporcao.julgar(proporcao.segmentos(corpo, picture, face[1]), da_pessoa))
    if not lidos:
        return {**nada, "perto": False}
    lido = proporcao.do_clipe(lidos) if clipe else lidos[0]

    return {**lido, "aviso": proporcao.frase(lido) if lido["estado"] == "grande" else None, "perto": True}


def preparar(quadro, arquivos, pasta, perto=None):
    from PIL import Image, ImageDraw, ImageOps

    os.makedirs(pasta, exist_ok=True)
    session = rostos.detector()
    base = Image.open(quadro).convert("RGB")
    face = rosto_de(session, base, perto)
    if not face:
        sys.exit("não achei rosto neste quadro: ele está de costas, coberto ou pequeno demais. Aí não há o que trocar.")
    _, box, points = face
    alto = (box[3] - box[1]) / base.height
    if alto < 0.045:
        sys.exit(f"o rosto tem {alto * 100:.0f}% da altura do quadro: pequeno demais para se reconhecer alguém. "
                 "Deixe como está, ou faça o quadro mais de perto.")
    turn = giro(points)
    cx, cy, rx, ry = oval(box, turn)
    coberto = base.copy()
    ImageDraw.Draw(coberto).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=GREY)
    coberto.save(os.path.join(pasta, "coberto.png"))
    luz, cor = pele(base, box)
    vistos = quadros_de(session, arquivos, pasta)
    ficam, corpo = escolher(vistos, turn)
    if not ficam:
        sys.exit("não achei o rosto da pessoa nos arquivos dela.")
    fotos = []
    for n, v in enumerate(ficam + ([corpo] if corpo else [])):
        nome = os.path.join(pasta, f"foto_{n + 1}{'_corpo' if v is corpo else ''}.png")
        picture = na_luz(ImageOps.exif_transpose(Image.open(v["imagem"])).convert("RGB"), v["caixa"], luz, cor)
        if v is not corpo:  # the head and the shoulders: the face is what these are for
            x0, y0, x1, y1 = v["caixa"]
            lado = (y1 - y0) * 1.15
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            picture = picture.crop((int(max(0, cx - lado)), int(max(0, cy - lado)),
                                    int(min(picture.width, cx + lado)), int(min(picture.height, cy + lado))))
        picture.thumbnail((1536, 1536))
        picture.save(nome)
        fotos.append({"foto": nome, "de": v["arquivo"], "segundo": v["segundo"], "giro": round(v["giro"], 2),
                      "corpo": v is corpo})
    avisos = []
    longe = min(abs(v["giro"] - turn) for v in ficam)
    if longe > 0.35:
        avisos.append(f"nenhuma foto da pessoa está virada como no quadro (quadro {turn:+.2f}, a mais próxima difere "
                      f"{longe:.2f}): o rosto vai ser inventado. Vire o quadro no espelho ou mude o ângulo da cena.")
    # before the head is paid for: one made to the size of a wrong one is wrong too
    corpo_dele = proporcao.modelo()
    da_pessoa = regua(session, corpo_dele, arquivos) if corpo_dele else 1.0
    lido = {"estado": "sem_medida", "corpo": None}
    if corpo_dele:
        lido = proporcao.julgar(proporcao.segmentos(corpo_dele, base, box), da_pessoa)
        if lido["estado"] == "grande":
            avisos.append(f"o quadro nasceu com a {proporcao.frase(lido)}. O rosto novo sairia do mesmo tamanho: refaça "
                          "o quadro, com a câmera na altura do peito ou mais longe, e o tronco à vista.")
    dados = {"regua": round(da_pessoa, 3), "proporcao": lido, "quadro": quadro, "coberto": os.path.join(pasta, "coberto.png"), "caixa": [round(v, 1) for v in box],
             "giro": round(turn, 2), "luz": round(luz, 3), "fotos": fotos, "avisos": avisos}
    with open(os.path.join(pasta, "rosto.json"), "w", encoding="utf-8") as saida:
        json.dump(dados, saida, ensure_ascii=False, indent=1)

    return dados


def medir(quadro, novo, caixa, da_pessoa=1.0, antes_era=None):
    """The new head against the one that was there and against the body: {cabeca, proporcao, lugar, luz, avisos}."""
    from PIL import Image

    session = rostos.detector()
    antes, depois = Image.open(quadro).convert("RGB"), Image.open(novo).convert("RGB")
    k = depois.height / antes.height
    alvo = [v * k for v in caixa]
    face = rosto_de(session, depois, ((alvo[0] + alvo[2]) / 2 / depois.width, (alvo[1] + alvo[3]) / 2 / depois.height))
    if not face:
        return {"cabeca": None, "proporcao": "sem_medida", "avisos": ["o rosto não apareceu"]}
    box = face[1]

    def lado(b):
        return math.sqrt((b[2] - b[0]) * (b[3] - b[1]))

    cabeca = lado(box) / lado(alvo)
    lugar = math.hypot((box[0] + box[2] - alvo[0] - alvo[2]) / 2, (box[1] + box[3] - alvo[1] - alvo[3]) / 2) / lado(alvo)
    luz = pele(depois, box)[0] / max(pele(antes, caixa)[0], 1e-3)
    corpo = proporcao.modelo()
    lido = {"estado": "sem_medida"}
    if corpo:
        lido = proporcao.julgar(proporcao.segmentos(corpo, depois, box), da_pessoa)
    # not measured, and the size of a head that was already big: still big
    if lido["estado"] == "sem_medida" and (antes_era or {}).get("estado") == "grande" and cabeca >= HEAD[0]:
        lido = {"estado": "grande", "corpo": round(antes_era["corpo"] / cabeca, 2)}
    avisos = [proporcao.frase(lido)] if lido["estado"] == "grande" else []
    if cabeca > HEAD[1]:
        avisos.append(f"rosto {round((cabeca - 1) * 100)}% maior que no quadro (cabeçudo, ou o quadro fechou): não use")
    elif cabeca < HEAD[0]:
        avisos.append(f"rosto {round((1 - cabeca) * 100)}% menor que no quadro")
    if lugar > 0.35:
        avisos.append("a cabeça saiu do lugar")
    if luz > 1.3:
        avisos.append("o rosto está mais claro que a cena")

    return {"cabeca": round(cabeca, 3), "proporcao": lido["estado"], "corpo": lido.get("corpo"), "lugar": round(lugar, 2), "luz": round(luz, 2), "giro": round(giro(face[2]), 2),
            "caixa": [round(v, 1) for v in box], "avisos": avisos}


# what the sheet says of a try with nothing against it: never "right" of what was not measured
SEM_AVISO = {"certa": "cabeça e luz certas", "sem_medida": "corpo não medido: olhe"}


def folha(quadro, novos, fotos, saida):
    """One sheet: the still as it was, each try whole, each try's head up close, and the person's photos under them."""
    from PIL import Image, ImageDraw, ImageFont

    fonte = ImageFont.truetype(rostos.FONT, 22)
    W, H = 400, 711
    todos = [("como estava", quadro, None)] + [(f"{n + 1}: " + ("; ".join(m["avisos"]) or SEM_AVISO[m["proporcao"]]), p, m)
                                               for n, (p, m) in enumerate(novos)]
    tela = Image.new("RGB", (W * len(todos), H + 440 + 330), (24, 24, 24))
    risca = ImageDraw.Draw(tela)
    caixa0 = json.load(open(os.path.join(os.path.dirname(saida), "rosto.json"), encoding="utf-8"))["caixa"]
    for n, (nome, arquivo, m) in enumerate(todos):
        i = Image.open(arquivo).convert("RGB")
        box = (m or {}).get("caixa") or [v * i.height / Image.open(quadro).height for v in caixa0]
        t = i.copy()
        t.thumbnail((W, H))
        tela.paste(t, (n * W, 0))
        lado = max(box[2] - box[0], box[3] - box[1]) * 1.25
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        tela.paste(i.crop((int(cx - lado), int(cy - lado), int(cx + lado), int(cy + lado))).resize((W, W)), (n * W, H))
        risca.text((n * W + 8, H + W + 8), nome[:36], font=fonte, fill=(255, 255, 255))
    x = 0
    for f in fotos:
        i = Image.open(f["foto"]).convert("RGB")
        i.thumbnail((W, 320))
        tela.paste(i, (x, H + 440))
        x += i.width + 8
    tela.save(saida, quality=88)


def main():
    a = argparse.ArgumentParser(prog="rosto_no_plano")
    a.add_argument("acao", choices=["preparar", "medir", "corpo"])
    a.add_argument("quadro")
    a.add_argument("arquivos", nargs="*")
    a.add_argument("--pasta", required=True)
    a.add_argument("--perto", help="x,y de 0 a 1: qual rosto do quadro, se houver mais de um")
    o = a.parse_args()
    perto = [float(v) for v in o.perto.split(",")] if o.perto else None
    if o.acao == "corpo":
        print(json.dumps(corpo_de(o.quadro, o.arquivos, o.pasta, perto), ensure_ascii=False))
        return
    if o.acao == "preparar":
        print(json.dumps(preparar(o.quadro, o.arquivos, o.pasta, perto), ensure_ascii=False))
        return
    dados = json.load(open(os.path.join(o.pasta, "rosto.json"), encoding="utf-8"))
    novos = [(n, medir(o.quadro, n, dados["caixa"], dados.get("regua", 1.0), dados.get("proporcao"))) for n in o.arquivos]
    folha(o.quadro, novos, dados["fotos"], os.path.join(o.pasta, "folha.jpg"))
    print(json.dumps({"tentativas": [{"arquivo": n, **m} for n, m in novos],
                      "folha": os.path.join(o.pasta, "folha.jpg")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
