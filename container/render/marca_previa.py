"""The "Prévia" mark of a quick look (2026-11-27, CONTRATO_PEDIDOS 127).

    python marca_previa.py --largura <video width px> --saida <badge.png>

A transparent PNG: the word "Prévia" in white on a rounded dark pill, sized by the
video's width (the order image's ffmpeg has no drawtext, so `remotion.mjs` lays this
over the quick look with `overlay`). Owner: the quick look is free "com a marca", so
nobody posts it as the video. Prints the PNG's size as JSON.
"""

import argparse
import json
import os

from PIL import Image, ImageDraw, ImageFont

FONTE = os.path.join(os.path.dirname(__file__), '..', 'fonts', 'Inter.ttf')
TEXTO = 'Prévia'


def fonte(tamanho):
    face = ImageFont.truetype(FONTE, tamanho)

    try:
        # Inter is a variable font: its bold, when this Pillow can set it
        face.set_variation_by_axes([700])
    except Exception:
        pass

    return face


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--largura', type=int, required=True)
    args.add_argument('--saida', required=True)
    lido = args.parse_args()

    # 540 px wide (a Reels' quick look) → letters of 26 px
    tamanho = max(14, round(lido.largura * 0.048))
    face = fonte(tamanho)
    esquerda, topo, direita, baixo = face.getbbox(TEXTO)
    largura_texto = direita - esquerda
    altura_texto = baixo - topo
    lado = round(tamanho * 0.6)
    alto = round(tamanho * 0.32)
    largura = largura_texto + 2 * lado
    altura = altura_texto + 2 * alto

    imagem = Image.new('RGBA', (largura, altura), (0, 0, 0, 0))
    desenho = ImageDraw.Draw(imagem)
    desenho.rounded_rectangle(
        (0, 0, largura - 1, altura - 1), radius=altura // 2, fill=(0, 0, 0, 140)
    )
    desenho.text((lado - esquerda, alto - topo), TEXTO, font=face, fill=(255, 255, 255, 255))
    imagem.save(lido.saida)

    print(json.dumps({'largura': largura, 'altura': altura}))


if __name__ == '__main__':
    main()
