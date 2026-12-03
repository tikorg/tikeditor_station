# A slide of a project as an SVG that opens the same anywhere (the editor's "Baixar" as `svg`, and the
# SVGs of a logo kit's zip; ARQUITETURA_UNICA 2.15 LO9): every text is OUTLINES, never `<text>`, so no
# reader needs the font. The outline code is the Logo kit's own (`estilos/logo/template/kit.py`
# `contorno()`: fontTools, the family's file cut to the letters used, a variable font instanced at
# the weight), moved here.
#
#   python3 vetor.py --pasta <dir>
#
# `<dir>` holds what `html.mjs --peca --vetor` left: one `NN.plano.json` per slide. A plan is the slide
# READ from the page `slide_desenho.ts` drew (nothing is laid out here): the size, the ground, and per
# element, back to front, its turn and opacity and what it paints: `caixa` (a shape, a pill, the
# marker under a part of a text, a page dot), `svg` (a vector drawing or an icon, as the page built
# it), `texto` (each letter with the place of its origin on the baseline, its size, its face),
# and by index in `rasters` what cannot be a vector (a picture, with its filters and its turn
# already in it; a ground that is a picture or a CSS gradient), a PNG inside the file. `fontes` =
# the file of every face by the family's CSS name.
#
# Writes `NN.svg` next to each plan. One NDJSON line on stdout: {"tipo":"ok","resultado":{"saidas":
# [{"arquivo","ordem","largura","altura","bytes","letras"}]}} (exit 0) or {"tipo":"erro","erro":
# {"codigo","mensagem"}} (exit 1). Codes: `plano` (not a plan), `fonte` (a face's file is missing or
# has no such letter: the page would have drawn it with another font and the SVG would not be the
# same picture).
import argparse
import json
import math
import os
import re
import sys


def answer(result):
    print(json.dumps({"tipo": "ok", "resultado": result}, ensure_ascii=False))
    return 0


class Recusa(Exception):
    def __init__(self, codigo, mensagem):
        super().__init__(mensagem)
        self.codigo = codigo


def n(valor):
    """A coordinate: two decimals, no trailing zeros."""
    texto = f"{valor:.2f}".rstrip("0").rstrip(".")
    return "0" if texto in ("", "-0") else texto


def n6(valor):
    """A scale: six decimals (two would move a 2000 px drawing by pixels)."""
    return f"{valor:.6f}".rstrip("0").rstrip(".")


def escapar(texto):
    return texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def tinta(cor, atributo="fill"):
    """A computed colour as SVG 1.1 attributes (hex and an opacity, never rgba())."""
    if not cor:
        return f'{atributo}="none"'
    hexa = "#%02x%02x%02x" % (int(round(cor["r"])), int(round(cor["g"])), int(round(cor["b"])))
    alfa = cor.get("a", 1)
    return f'{atributo}="{hexa}"' + (f' {atributo}-opacity="{n(alfa)}"' if alfa < 1 else "")


# ---------------------------------------------------------------------------
# The faces: the family's file, cut to the letters used and instanced at the weight
# ---------------------------------------------------------------------------

CACHE = {}


def face_de(fontes, familia, peso, italico):
    """The face a browser picks for this weight and style among the family's files."""
    faces = fontes.get(familia) or []
    if not faces:
        raise Recusa("fonte", f"a fonte {familia} não tem arquivo nesta estação")
    do_estilo = [f for f in faces if bool(f.get("italico")) == bool(italico)] or faces

    def distancia(face):
        de, ate = face["pesos"]
        return 0 if de <= peso <= ate else min(abs(peso - de), abs(peso - ate))

    return min(do_estilo, key=distancia)


def fonte(face, peso, letras):
    """A static TTFont with only these letters, at the weight asked (clamped to the file's own)."""
    from fontTools.subset import Options, Subsetter
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer

    chave = (face["arquivo"], peso, letras)
    if chave in CACHE:
        return CACHE[chave]
    try:
        font = TTFont(face["arquivo"])
    except Exception as error:  # a missing or broken file
        raise Recusa("fonte", f"o arquivo da fonte não abre: {os.path.basename(face['arquivo'])} ({type(error).__name__})")
    cmap = font.getBestCmap() or {}
    faltam = sorted({ch for ch in letras if ord(ch) not in cmap})
    if faltam:
        raise Recusa(
            "fonte",
            f"a fonte {os.path.basename(face['arquivo'])} não tem as letras {' '.join(faltam)}: "
            "troque a fonte desse texto ou tire essas letras",
        )
    opts = Options()
    opts.layout_features = []
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.hinting = False
    sub = Subsetter(opts)
    sub.populate(text=letras)
    sub.subset(font)
    if "fvar" in font:
        eixos = {}
        for eixo in font["fvar"].axes:
            if eixo.axisTag == "wght":
                eixos[eixo.axisTag] = float(min(max(peso, eixo.minValue), eixo.maxValue))
            else:
                eixos[eixo.axisTag] = eixo.defaultValue
        font = instancer.instantiateVariableFont(font, eixos)
    CACHE[chave] = font
    return font


def contorno(fontes, run):
    """The `d` of a run of letters, each at the place the page gave its origin (y down)."""
    from fontTools.misc.transform import Transform
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen

    letras = "".join(sorted({ch for g in run["glifos"] for ch in g["c"]}))
    face = face_de(fontes, run["familia"], run["peso"], run.get("italico"))
    font = fonte(face, run["peso"], letras)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]
    escala = run["tamanho"] / font["head"].unitsPerEm
    # an italic the family has no file for: the browser leans the upright letters (Skia: 1/4)
    inclina = 0.25 * escala if run.get("italico") and not face.get("italico") else 0
    try:
        pen = SVGPathPen(gs, ntos=n)
    except TypeError:  # a fontTools from before `ntos` (4.25 on a dev Mac): longer numbers, the same outline
        pen = SVGPathPen(gs)
    for glifo in run["glifos"]:
        x = glifo["x"]
        # one letter of the text may be two after `caixaAlta` (ß → SS): they follow each other
        for ch in glifo["c"]:
            nome = cmap[ord(ch)]
            gs[nome].draw(TransformPen(pen, Transform(escala, 0, inclina, -escala, x, glifo["y"])))
            x += hmtx[nome][0] * escala
    # two decimals whatever the pen wrote (a 2000 px side: 1/100 px)
    return re.sub(r"-?\d+\.\d{3,}", lambda m: n(float(m.group())), pen.getCommands())


# ---------------------------------------------------------------------------
# The SVG
# ---------------------------------------------------------------------------


class Svg:
    def __init__(self):
        self.defs = []
        self.corpo = []
        self.seq = 0
        self.letras = 0

    def id(self, prefixo):
        self.seq += 1
        return f"{prefixo}{self.seq}"

    def sombra(self, s):
        """A CSS shadow (offsets, blur radius, colour) as an SVG 1.1 filter; its id."""
        if not s or not s.get("cor"):
            return None
        ident = self.id("s")
        cor = s["cor"]
        hexa = "#%02x%02x%02x" % (int(cor["r"]), int(cor["g"]), int(cor["b"]))
        self.defs.append(
            f'<filter id="{ident}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">'
            f'<feGaussianBlur in="SourceAlpha" stdDeviation="{n(s["borrao"] / 2)}"/>'
            f'<feOffset dx="{n(s["x"])}" dy="{n(s["y"])}" result="b"/>'
            f'<feFlood flood-color="{hexa}" flood-opacity="{n(cor.get("a", 1))}"/>'
            '<feComposite in2="b" operator="in"/>'
            '<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
        )
        return ident

    def pintura(self, fill, caixa):
        """A box's ground: a colour, or a gradient in the box's own pixels."""
        if not fill or "gradiente" not in fill:
            return tinta(fill)
        ident = self.id("g")
        x, y, w, h = caixa["x"], caixa["y"], caixa["w"], caixa["h"]
        cx, cy = x + w / 2, y + h / 2
        paradas = "".join(
            f'<stop offset="{n(p["em"])}%" {tinta(p["cor"], "stop-color").replace("stop-color-opacity", "stop-opacity")}/>'
            for p in fill["paradas"]
        )
        if fill["gradiente"] == "radial":
            # CSS `radial-gradient(circle, …)`: centred, out to the farthest corner
            self.defs.append(
                f'<radialGradient id="{ident}" gradientUnits="userSpaceOnUse" cx="{n(cx)}" cy="{n(cy)}" '
                f'r="{n(math.hypot(w / 2, h / 2))}">{paradas}</radialGradient>'
            )
        else:
            # CSS angle: 0 = up, 90 = right; the line is as long as the box seen along it
            a = math.radians(fill.get("angulo", 180))
            dx, dy = math.sin(a), -math.cos(a)
            meio = (abs(w * dx) + abs(h * dy)) / 2
            self.defs.append(
                f'<linearGradient id="{ident}" gradientUnits="userSpaceOnUse" x1="{n(cx - dx * meio)}" '
                f'y1="{n(cy - dy * meio)}" x2="{n(cx + dx * meio)}" y2="{n(cy + dy * meio)}">{paradas}</linearGradient>'
            )
        return f'fill="url(#{ident})"'

    def espalhada(self, c):
        """
        A box's shadow that SPREADS (CSS `box-shadow` with a 4th length): the
        box itself grown by that much (negative: shrunk), its corners with it,
        moved and blurred, behind the box. A filter on the box could not grow it.
        """
        s = c["sombra"]
        e = s["espalhar"]
        w, h = c["w"] + 2 * e, c["h"] + 2 * e
        if w <= 0 or h <= 0 or not s.get("cor"):
            return ""
        rx, ry = c.get("rx", 0), c.get("ry", 0)
        rx, ry = (max(0, rx + e) if rx else 0), (max(0, ry + e) if ry else 0)
        ident = self.id("s")
        folga = 3 * s["borrao"] + 2
        self.defs.append(
            f'<filter id="{ident}" filterUnits="userSpaceOnUse" x="{n(c["x"] - e + s["x"] - folga)}" y="{n(c["y"] - e + s["y"] - folga)}" '
            f'width="{n(w + 2 * folga)}" height="{n(h + 2 * folga)}" color-interpolation-filters="sRGB">'
            f'<feGaussianBlur stdDeviation="{n(s["borrao"] / 2)}"/></filter>'
        )
        return (
            f'<rect x="{n(c["x"] - e + s["x"])}" y="{n(c["y"] - e + s["y"])}" width="{n(w)}" height="{n(h)}"'
            + (f' rx="{n(rx)}" ry="{n(ry)}"' if rx or ry else "")
            + f' {tinta(s["cor"])} filter="url(#{ident})"/>'
        )

    def caixa(self, c):
        x, y, w, h = c["x"], c["y"], c["w"], c["h"]
        rx, ry = c.get("rx", 0), c.get("ry", 0)
        espalha = bool((c.get("sombra") or {}).get("espalhar"))
        atras = self.espalhada(c) if espalha else ""
        filtro = None if espalha else self.sombra(c.get("sombra"))
        partes = []
        if c.get("fill"):
            partes.append(
                f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}"'
                + (f' rx="{n(rx)}" ry="{n(ry)}"' if rx or ry else "")
                + f" {self.pintura(c['fill'], c)}/>"
            )
        borda = c.get("borda")
        if borda and borda.get("cor"):
            # a CSS border is inside the box; an SVG stroke straddles its line
            m = borda["largura"] / 2
            partes.append(
                f'<rect x="{n(x + m)}" y="{n(y + m)}" width="{n(max(0, w - 2 * m))}" height="{n(max(0, h - 2 * m))}"'
                + (f' rx="{n(max(0, rx - m))}" ry="{n(max(0, ry - m))}"' if rx or ry else "")
                + f' fill="none" {tinta(borda["cor"], "stroke")} stroke-width="{n(borda["largura"])}"/>'
            )
        if not partes:
            return atras
        abre = "<g" + (f' filter="url(#{filtro})"' if filtro else "")
        opacidade = c.get("opacidade", 1)
        if opacidade < 1:
            abre += f' opacity="{n(opacidade)}"'
        return atras + ("".join(partes) if abre == "<g" else f"{abre}>{''.join(partes)}</g>")

    def desenho(self, item):
        """
        An `<svg>` the page built (a vector, an icon), put at its box as a plain
        group: a drawing program reads a nested `<svg>` badly, and a group keeps
        its place in the layers. The box and the `viewBox` become one transform
        (the default `xMidYMid meet`: one scale, centred).
        """
        xml = item["xml"]
        if re.search(r"<(script|foreignObject|text|image|a)\b|\son[a-z]+\s*=|href\s*=", xml, re.I):
            raise Recusa("plano", "um desenho vetorial do slide tem o que um SVG de entrega não leva")
        xml = re.sub(r'\s(aria-hidden|data-[a-z-]+|xmlns)="[^"]*"', "", xml)
        casa = re.match(r"^<svg\b([^>]*)>(.*)</svg>\s*$", xml, re.S)
        if not casa:
            raise Recusa("plano", "um desenho vetorial do slide não é um <svg> inteiro")
        atributos, dentro = casa.group(1), casa.group(2)
        lidos = dict(re.findall(r'\s([A-Za-z_:][\w:.-]*)="([^"]*)"', atributos))
        x, y, w, h = item["x"], item["y"], item["w"], item["h"]
        caixa = [float(v) for v in re.split(r"[\s,]+", lidos.get("viewBox", "").strip()) if v]
        if len(caixa) == 4 and caixa[2] > 0 and caixa[3] > 0:
            if lidos.get("preserveAspectRatio", "").strip() == "none":
                sx, sy = w / caixa[2], h / caixa[3]
            else:
                sx = sy = min(w / caixa[2], h / caixa[3])
            tx = x + (w - caixa[2] * sx) / 2 - caixa[0] * sx
            ty = y + (h - caixa[3] * sy) / 2 - caixa[1] * sy
            escala = f"scale({n6(sx)})" if sx == sy else f"scale({n6(sx)} {n6(sy)})"
            transform = f"translate({n(tx)} {n(ty)}) {escala}"
        else:
            transform = f"translate({n(x)} {n(y)})"
        fora = {"x", "y", "width", "height", "viewBox", "overflow", "preserveAspectRatio", "version"}
        resto = "".join(f' {k}="{v}"' for k, v in lidos.items() if k not in fora)
        return f'<g transform="{transform}"{resto}>{dentro}</g>'

    def texto(self, item, fontes):
        filtro = self.sombra(item.get("sombra"))
        traco = item.get("contorno")
        linhas = []
        tintas = []
        for run in item["runs"]:
            d = contorno(fontes, run)
            if not d:
                continue
            self.letras += sum(len(g["c"]) for g in run["glifos"])
            if traco and traco.get("cor"):
                # `-webkit-text-stroke` under `paint-order: stroke fill`: the line straddles the outline
                # and is painted first, behind the ink
                linhas.append(
                    f'<path d="{d}" fill="none" {tinta(traco["cor"], "stroke")} '
                    f'stroke-width="{n(traco["largura"])}" stroke-linejoin="miter"/>'
                )
            # (114) letters painted with a gradient: the run's box is the text's (or, of a part,
            # its line), the gradient laid on it as the page lays a background clipped to the letters
            pintura = run.get("pintura")
            tintas.append(
                f'<path d="{d}" {self.pintura(pintura, pintura["caixa"]) if pintura else tinta(run["cor"])}/>'
            )
        if not tintas:
            return ""
        # the shadow is the INK's (measured in the browser: the line casts none), painted with it
        ink = f'<g filter="url(#{filtro})">{"".join(tintas)}</g>' if filtro else "".join(tintas)
        return "".join(linhas) + ink

    def imagem(self, r):
        return (
            f'<image x="{n(r["x"])}" y="{n(r["y"])}" width="{n(r["w"])}" height="{n(r["h"])}" '
            f'preserveAspectRatio="none" xlink:href="data:image/png;base64,{r["png"]}"/>'
        )


def montar(plano):
    svg = Svg()
    w, h = plano["largura"], plano["altura"]
    rasters = plano.get("rasters") or {}
    fontes = plano.get("fontes") or {}

    if "-1" in rasters:
        svg.corpo.append(svg.imagem(rasters["-1"]))
    elif plano.get("fundo"):
        svg.corpo.append(f'<rect width="{n(w)}" height="{n(h)}" {tinta(plano["fundo"])}/>')

    vistos = set()
    for grupo in plano["itens"]:
        if "raster" in grupo:
            r = rasters.get(str(grupo["raster"]))
            if r:
                svg.corpo.append(svg.imagem(r))
            continue
        dentro = []
        for item in grupo["itens"]:
            if item["tipo"] == "caixa":
                dentro.append(svg.caixa(item))
            elif item["tipo"] == "svg":
                dentro.append(svg.desenho(item))
            elif item["tipo"] == "texto":
                dentro.append(svg.texto(item, fontes))
        dentro = "".join(dentro)
        if not dentro:
            continue
        atributos = ""
        if grupo.get("rotacao"):
            atributos += f' transform="rotate({n(grupo["rotacao"])} {n(grupo["cx"])} {n(grupo["cy"])})"'
        if grupo.get("opacidade", 1) < 1:
            atributos += f' opacity="{n(grupo["opacidade"])}"'
        # every element is a layer with its own id (the name a drawing program shows)
        ident = re.sub(r"[^A-Za-z0-9_.-]", "-", str(grupo.get("id") or ""))
        if ident and ident[0].isdigit():
            ident = f"el-{ident}"
        if ident and ident not in vistos:
            vistos.add(ident)
            atributos = f' id="{ident}"' + atributos
        svg.corpo.append(f"<g{atributos}>{dentro}</g>" if atributos else dentro)

    com_imagem = any("<image " in parte for parte in svg.corpo)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg"'
        + (' xmlns:xlink="http://www.w3.org/1999/xlink"' if com_imagem else "")
        + f' width="{n(w)}" height="{n(h)}" viewBox="0 0 {n(w)} {n(h)}">'
        + (f"<title>{escapar(str(plano['titulo']))}</title>" if plano.get("titulo") else "")
        + (f"<defs>{''.join(svg.defs)}</defs>" if svg.defs else "")
        + "".join(svg.corpo)
        + "</svg>\n"
    ), svg.letras


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pasta", required=True)
    args = parser.parse_args()
    try:
        nomes = sorted(nome for nome in os.listdir(args.pasta) if nome.endswith(".plano.json"))
        if not nomes:
            raise Recusa("plano", "nenhum slide para escrever em SVG")
        saidas = []
        for ordem, nome in enumerate(nomes, 1):
            try:
                with open(os.path.join(args.pasta, nome), encoding="utf-8") as lido:
                    plano = json.load(lido)
                texto, letras = montar(plano)
            except Recusa:
                raise
            except (OSError, ValueError, KeyError, TypeError) as error:
                raise Recusa("plano", f"{nome} não é o plano de um slide ({type(error).__name__})")
            arquivo = os.path.join(args.pasta, nome[: -len(".plano.json")] + ".svg")
            with open(arquivo, "w", encoding="utf-8") as escrito:
                escrito.write(texto)
            saidas.append(
                {
                    "arquivo": os.path.abspath(arquivo),
                    "ordem": ordem,
                    "largura": plano["largura"],
                    "altura": plano["altura"],
                    "bytes": os.path.getsize(arquivo),
                    "letras": letras,
                }
            )
        return answer({"saidas": saidas})
    except Recusa as recusa:
        print(json.dumps({"tipo": "erro", "erro": {"codigo": recusa.codigo, "mensagem": str(recusa)}}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
