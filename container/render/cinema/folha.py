"""A folha de quadros da prova: folha.py <saida.jpg> <colunas> <largura> <segundo>=<imagem> …"""
import sys
from PIL import Image, ImageDraw, ImageFont
import os
saida, cols, larg = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
F = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fontes', 'Montserrat-Black.ttf'), 20)
qs = []
for par in sys.argv[4:]:
    t, arq = par.split('=', 1); im = Image.open(arq)
    if im.mode == 'RGBA': fundo = Image.new('RGBA', im.size, (90, 90, 90, 255)); fundo.alpha_composite(im); im = fundo
    im = im.convert('RGB').resize((larg, round(larg * im.height / im.width)), Image.LANCZOS)
    ImageDraw.Draw(im).text((8, 6), f'{float(t):.2f}s', font=F, fill=(255, 226, 0), stroke_width=2, stroke_fill=(0, 0, 0)); qs.append(im)
w, h = qs[0].size; cols = min(cols, len(qs)); folha = Image.new('RGB', (w * cols, h * -(-len(qs) // cols)))
for i, im in enumerate(qs): folha.paste(im, (i % cols * w, i // cols * h))
folha.save(saida, quality=90)
