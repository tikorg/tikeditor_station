# Two stills of the same thing compared pixel by pixel (2026-11-24, CONTRATO_PEDIDOS 108): a kept brand card
# drawn by the order image that runs and by the new one, before a deploy (`src/runner/conferir_cartoes.ts`).
# The owner, of a deploy breaking a kept card: "isso não pode acontecer". It ships in the NEW order image only
# and is always run with it.
#
#   python3 comparar_quadros.py --a <a.png> --b <b.png>
#
# Both are read as RGBA. A pixel differs when the largest difference of its four channels is above 8 (of 255):
# what a browser's anti-aliasing never moves between two runs of the same drawing. Two stills of different
# sizes are different (`mesmoTamanho` false, every pixel counted as differing), never an error.
#
# One NDJSON line on stdout: {"tipo": "ok", "resultado": {"mesmoTamanho", "largura", "altura", "fracao",
# "media"}} (exit 0) or {"tipo": "erro", "erro": {"codigo": "ilegivel", "mensagem"}} (exit 1).
# `fracao`: the share of the pixels that differ (0..1); `media`: the mean absolute difference over every
# channel of every pixel, 0..1 (null when the sizes differ).
import argparse
import json
import sys

import numpy
from PIL import Image

LIMIAR = 8


def emit(line):
    sys.stdout.write(json.dumps(line, ensure_ascii=False) + "\n")


def fail(mensagem):
    emit({"tipo": "erro", "erro": {"codigo": "ilegivel", "mensagem": mensagem[:500]}})
    return 1


def ler(caminho):
    with Image.open(caminho) as imagem:
        return numpy.asarray(imagem.convert("RGBA"), dtype=numpy.int16)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--a", required=True)
    parser.add_argument("--b", required=True)
    args = parser.parse_args()

    try:
        a = ler(args.a)
        b = ler(args.b)
    except Exception as error:  # a missing file, a file Pillow does not open
        return fail(f"não li a imagem: {error}")

    altura, largura = a.shape[0], a.shape[1]

    if a.shape != b.shape:
        emit({"tipo": "ok", "resultado": {"mesmoTamanho": False, "largura": [largura, b.shape[1]],
                                          "altura": [altura, b.shape[0]], "fracao": 1.0, "media": None}})
        return 0

    diferenca = numpy.abs(a - b)
    fracao = float(numpy.count_nonzero(diferenca.max(axis=2) > LIMIAR)) / float(largura * altura or 1)
    media = float(diferenca.mean()) / 255.0 if diferenca.size else 0.0

    emit({"tipo": "ok", "resultado": {"mesmoTamanho": True, "largura": largura, "altura": altura,
                                      "fracao": round(fracao, 6), "media": round(media, 6)}})
    return 0


if __name__ == "__main__":
    sys.exit(main())
