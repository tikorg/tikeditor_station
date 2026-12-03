"""Pastes ONLY the part that changed (an eye, a paw) of aligned poses over the base: a new pose of the gesture.

  colar <base.png> <saida.png> --parte <alinhada.png>:x0,y0,x1,y1 [--parte …]
        [--crescer 18] [--suavizar 7] [--mascara <png>]

A station tool since 2026-11-11 (WP3c; it was `estilos/gif/template/colar.py`, the same code). The result
is an image file with the base's size: `projeto midia por <saida.png>` makes it a media, and the
`personagem` screen puts it exactly where the base is.

Each `--parte` is a pose that alinhar.py put on the base's canvas and the box (base pixels) of the part to
take from it. The mask is where that pose differs from the base INSIDE the box, grown by --crescer px and
softened by --suavizar px: the old paw is erased and the new one drawn with a soft seam. The box must hold
all of the change, the old part's too (a closed eye's arc, the old paw): what changed touching the box's
edge is said, and the box made bigger. Everything outside the boxes stays the base's own pixels, so in the animation nothing but that part moves. Several
`--parte` make one pose (the eyes open AND the paw out). 
--mascara: WRITES the masks side by side (white = taken from the part), to check what was pasted. It is
an output, never an input (the paid round E2, c13: the agent drew masks with a script of its own and
passed them here; they were overwritten). The mask is always the change inside the box.
numpy + Pillow only.
"""
import argparse
import os
import sys

import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('base')
ap.add_argument('saida')
ap.add_argument('--parte', action='append', default=[], help='alinhada.png:x0,y0,x1,y1')
ap.add_argument('--crescer', type=int, default=18)
ap.add_argument('--suavizar', type=float, default=7)
ap.add_argument('--mascara', default=None, help='ESCREVE aqui a máscara que foi usada, para conferir (não é entrada: um arquivo que já existe é sobrescrito)')
a = ap.parse_args()
if not a.parte:
    sys.exit('colar: passe ao menos uma --parte alinhada.png:x0,y0,x1,y1')


def load(path):
    x = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    x[..., :3] *= x[..., 3:]  # premultiplied: no colour from under the transparent
    return x


O = load(a.base)
H, W = O.shape[:2]


def blur(m, r):
    if r <= 0:
        return m
    k = np.exp(-0.5 * (np.arange(-int(3 * r), int(3 * r) + 1) / r) ** 2)
    k /= k.sum()
    m = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, m)
    return np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, m)


def grow(m, r):
    out = m.copy()
    for dy in range(-r, r + 1, 3):
        for dx in range(-r, r + 1, 3):
            if dx * dx + dy * dy <= r * r:
                out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


# where two parts reach the same pixel, the one that changed it more wins (the open eye over the paw's
# copy of the old closed eye that its soft seam would bring along)
picked = O.copy()
weight = np.zeros((H, W), np.float32)
best = np.zeros((H, W), np.float32)
masks = []
for spec in a.parte:
    try:
        path, box = spec.rsplit(':', 1)
        x0, y0, x1, y1 = map(int, box.split(','))
    except ValueError:
        sys.exit(f'colar: --parte {spec} é alinhada.png:x0,y0,x1,y1')
    G = load(path)
    if G.shape[:2] != (H, W):
        sys.exit(f'colar: {path} tem {G.shape[1]}×{G.shape[0]}, a base {W}×{H}: passe a imagem que o alinhar.py escreveu')
    inside = np.zeros((H, W), bool)
    inside[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = True
    changed = (np.abs(G - O).max(2) > 0.12) & inside
    if not changed.any():
        print(f'colar: nada mudou dentro da caixa de {path}: confira a caixa (fontes grade na diferença do alinhar.py)')
    else:
        # what clearly changed must end inside the box: cut at its edge, the old part shows as a ghost there
        # (a strip of 4 px along each side; the faint 1% difference all over the body does not count)
        strong = (np.abs(G - O).max(2) > 0.35) & inside
        bx0, by0, bx1, by1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
        strips = (('em cima', strong[by0:by0 + 4, bx0:bx1]), ('embaixo', strong[by1 - 4:by1, bx0:bx1]),
                  ('à esquerda', strong[by0:by1, bx0:bx0 + 4]), ('à direita', strong[by0:by1, bx1 - 4:bx1]))
        # (a side of the box that is the canvas's own edge cannot be made bigger: nothing to say about it)
        at_canvas = {'em cima': by0 <= 0, 'embaixo': by1 >= H, 'à esquerda': bx0 <= 0, 'à direita': bx1 >= W}
        edges = [side for side, strip in strips if strip.sum() >= 12 and not at_canvas[side]]
        if edges:
            print(f'ATENÇÃO: o que mudou chega na borda da caixa ({", ".join(edges)}) em {path}. Se é a parte que muda '
                  '(a mão, a pata ou a asa, o olho antigo), aumente a caixa para esse lado e cole de novo: senão sobra um pedaço da pose '
                  'antiga. Se é outra coisa (a boca, a roupa), deixe a caixa como está.')
    # grown past the box on purpose: the soft seam falls outside what changed, never across it
    m = np.clip(blur(grow(changed, a.crescer).astype(np.float32), a.suavizar), 0, 1)
    strength = m * (blur(np.abs(G - O).max(2), 2) + 1e-3)
    take = strength > best
    best[take] = strength[take]
    weight[take] = m[take]
    picked[take] = G[take]
    masks.append(m)
    print(f'{path}: {int(changed.sum())} px mudaram na caixa ({x0},{y0})–({x1},{y1})')

X = O * (1 - weight[..., None]) + picked * weight[..., None]
alpha = X[..., 3:]
rgb = np.where(alpha > 1e-4, X[..., :3] / np.maximum(alpha, 1e-4), 0)
# (K5: the paid round E3, c13 r2: FileNotFoundError on `midias/poses/aceno-fora.png`, the folder was not there)
os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
Image.fromarray((np.dstack([rgb, alpha]) * 255).round().clip(0, 255).astype(np.uint8)).save(a.saida)
print(f'pose: {a.saida} ({W}×{H}, o tamanho da base)')

if a.mascara:
    sheet = np.concatenate([(m * 255).astype(np.uint8) for m in masks], axis=1)
    Image.fromarray(sheet).save(a.mascara)
