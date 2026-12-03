"""Puts a pose generated from the base back on the base's canvas, and says how faithful it is.

  alinhar <base.png> <gerada.png> <saida.png> [--muda x0,y0,x1,y1 | --muda auto] [--gesto] [--folha <png>]
          [--colar <pose.png>]

A station tool since 2026-11-11 (WP3c; it was `estilos/gif/template/alinhar.py`, the same code): the
poses of a character are media of the order's project. The result is an image file: `projeto midia por
<saida.png>` makes it a media, and a pose of the `personagem` screen names it (`poses.<nome>.midia`). A
pose with the base's own canvas sits pixel for pixel over the base there.

The `imagem` tool returns the new pose cropped to its drawing, at its own size. This finds the scale and the
shift that put it over the base (feet on the same line, the most drawing in common OUTSIDE the box that
`--muda` gives: the part meant to change, the paw or the eyes), writes it on a canvas of the base's size,
and measures, outside that box:

- `silhueta`: how much of the drawing's outline is common (1.000 = the same); and
- `cor`: the mean colour difference where both have drawing (0 = the same, 0–255).

A pose drawn from the base comes out about 99% equal outside the part asked for: that is what lets
colar.py paste ONLY that part over the base. Below the limits the generator changed the body: generate it
again.

--gesto (a pose of a limb: the paw out, the paw in, a raised arm): how much of the character changed inside
the box (`--muda`; else the whole canvas): the pixels whose colour changed strongly (premultiplied, > 0.35 like
colar.py's edge check), as % of the base's drawing. Measured on the GIF order of 2026-10-29 (one cat, the same
box): a "paw out" that swung ~15° when 30° was asked 1.9% and 2.1%, one that swung clearly 4.0%, the paw in
beside the cheek 5.3% and 6.4%. Below MEXEU_MINIMO the pose barely moved: exit 4, generate it once more with
stronger wording (where the limb ENDS, as on a clock, not degrees). Eyes and mouth change less by nature: no --gesto for them.

--folha: base | aligned | the two at 50% | the difference (dark = changed), to see what moved and read the
box for colar.py (`fontes grade` on it gives the coordinates).

--muda auto (K4, 2026-11-12; the paid round E2, c13: one wave cost 11 `alinhar`, 8 `fontes grade` and two
scripts of the agent's own to find the box and to mask the paste): the box is found here. The pose is
aligned once with no box, what changed STRONGLY (> 0.35, as --gesto and colar.py's edge check) is grouped
into blobs on a 16-px grid, the largest blob and every blob at least a quarter of it (the old paw and the
new one are often two) give the box, padded 24 px; then the pose is aligned again outside it and measured
as with a box given by hand. More than 18% of the drawing changed strongly is not a part (the generator
redrew the body), and so is a box over more than 60% of the body's own box: said, exit 3, nothing pasted.
--colar <pose.png>: when the pose is faithful (and, with --gesto, moved enough), colar.py pastes the part
over the base into that file, with the box used. One command per pose: generate, `alinhar … --muda auto
--gesto --colar midias/poses/<nome>.png`, look at the pose.

K5 (2026-11-12; the paid round E3, c13, 5 rounds of 5: 26 images generated where 10 would do, and a script of
the agent's own in every round, `ffmpeg pad`, `adicionar-margem-base.py`, `expand_gif_base.py`):
- THE BASE HAS NO ROOM FOR THE LIMB. A base is the character cropped to its drawing; a paw that swings OUT
  ends outside that canvas, and the part that passed the edge was cut here in silence (the box found began
  at x 0 in every round). The agent asked the generator for a margin (it never gives one: the image tool
  crops every pose to its drawing) and then widened the base by hand. Now: with `--muda auto --colar`, a
  pose whose drawing leaves the base's canvas makes this tool rewrite the BASE with a transparent margin on
  that side (the same drawing, a bigger canvas) and start again on it; the answer says the new size and
  what to run for a pose pasted before. Without `--colar`, or with a box by hand, the cut is SAID.
- "o corpo inteiro foi redesenhado" with no number, for a pose a hand box then measured as faithful: the
  box was the trouble (a small second change far from the limb made it cover the body). The box is tried
  again with only what changed most before anything is refused, and the refusal gives its two numbers.
- a box given by hand looked for the pose only ±24 px around the centre of its drawing: every hand box of
  the round answered "NÃO é fiel" with `deslocamento (-28, …)` on poses the auto box measured at 0.97 to
  0.99. It starts from the same wide look as `--muda auto`.
- the edge warning of colar.py on the box THIS tool found (17 of 20 pastes): the box grows to that side and
  the paste is tried again here (at most 3 times), instead of asking the agent to.
- "NÃO é fiel" says which measure failed and by how much.
numpy + Pillow only.
"""
import argparse
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

LIMITE = {'silhueta': 0.95, 'cor': 12.0}
MEXEU_MINIMO = 3.0  # % of the base's drawing, a limb pose (--gesto)

ap = argparse.ArgumentParser()
ap.add_argument('base')
ap.add_argument('gerada')
ap.add_argument('saida')
ap.add_argument('--muda', default=None, help='x0,y0,x1,y1 da parte que muda, em pixels da base; ou "auto": a caixa é achada aqui')
ap.add_argument('--colar', default=None, help='a pose pronta: se a pose é fiel, cola a parte sobre a base neste arquivo (colar.py)')
ap.add_argument('--folha', default=None)
ap.add_argument('--gesto', action='store_true', help='uma pose de pata, braço ou asa: confere se ela mexeu o bastante')
ap.add_argument('--diferenca', default=None, help='a diferença em tamanho real (para ler a caixa com fontes grade)')
a = ap.parse_args()

O = Image.open(a.base).convert('RGBA')
G = Image.open(a.gerada).convert('RGBA')
W, H = O.size
oa = np.asarray(O)[..., 3] > 128
ga = np.asarray(G)[..., 3] > 128
if not oa.any() or not ga.any():
    sys.exit('alinhar: uma das imagens não tem desenho (fundo todo transparente?)')
ys, xs = np.where(oa)
oy1 = ys.max()
gys, gxs = np.where(ga)
s0 = (ys.max() - ys.min()) / max(1, gys.max() - gys.min())

keep = np.ones((H, W), bool)
AUTO = a.muda == 'auto'
box = None
if a.muda and not AUTO:
    try:
        box = tuple(map(int, a.muda.split(',')))
        x0, y0, x1, y1 = box
    except ValueError:
        sys.exit('alinhar: --muda é x0,y0,x1,y1 (quatro números) ou auto')
    keep[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = False
if a.colar and not a.muda:
    sys.exit('alinhar: --colar precisa da parte que muda: --muda x0,y0,x1,y1 ou --muda auto')


def offset(s):
    """Where the scaled pose's top-left lands for shift (0, 0): feet on the same row, centres on one column."""
    bx = round((xs.min() + xs.max()) / 2 - (gxs.min() + gxs.max()) / 2 * s)
    by = round(oy1 - gys.max() * s)
    return bx, by


def paste(canvas, im, x, y):
    """`im` (an array) onto `canvas` at (x, y), clipped to the canvas."""
    h, w = im.shape[:2]
    cx0, cy0 = max(x, 0), max(y, 0)
    cx1, cy1 = min(x + w, W), min(y + h, H)
    if cx1 > cx0 and cy1 > cy0:
        canvas[cy0:cy1, cx0:cx1] = im[cy0 - y:cy1 - y, cx0 - x:cx1 - x]
    return canvas


alpha_g = G.getchannel('A')


def search(scales, shifts_x, shifts_y, best):
    keep_o = oa & keep
    keep_o_sum = keep_o.sum()
    for s in scales:
        w, h = max(1, round(G.width * s)), max(1, round(G.height * s))
        m = np.asarray(alpha_g.resize((w, h), Image.BILINEAR)) > 128
        bx, by = offset(s)
        for dx in shifts_x:
            for dy in shifts_y:
                c = paste(np.zeros((H, W), bool), m, bx + dx, by + dy)
                inter = (c & keep_o).sum()
                union = (c & keep).sum() + keep_o_sum - inter
                sc = inter / max(1, union)
                if sc > best[0]:
                    best = (sc, (s, dx, dy))
    return best


def wide():
    """--muda auto: a first look at a quarter of the size, far wider than the search below. A limb that
    swings out moves the drawing's own box (its centre, its height), which is where that search starts from."""
    f = 4
    h4, w4 = -(-H // f), -(-W // f)
    o4, k4 = oa[::f, ::f], keep[::f, ::f]
    ko4 = o4 & k4
    best = (-1.0, (s0, 0, 0))
    for s in s0 * np.linspace(0.85, 1.15, 16):
        w, h = max(1, round(G.width * s / f)), max(1, round(G.height * s / f))
        m = np.asarray(alpha_g.resize((w, h), Image.BILINEAR)) > 128
        bx, by = offset(s)
        for dx in range(-round(W * 0.2), round(W * 0.2) + 1, 2 * f):
            for dy in range(-round(H * 0.06), round(H * 0.06) + 1, 2 * f):
                x, y = (bx + dx) // f, (by + dy) // f
                c = np.zeros((h4, w4), bool)
                cx0, cy0, cx1, cy1 = max(x, 0), max(y, 0), min(x + w, w4), min(y + h, h4)
                if cx1 <= cx0 or cy1 <= cy0:
                    continue
                c[cy0:cy1, cx0:cx1] = m[cy0 - y:cy1 - y, cx0 - x:cx1 - x]
                inter = (c & ko4).sum()
                sc = inter / max(1, (c & k4).sum() + ko4.sum() - inter)
                if sc > best[0]:
                    best = (sc, (s, dx, dy))
    return best[1]


def align():
    # (K5) a box given by hand starts from the same wide look: a limb that swung out moved the drawing's
    # own centre by far more than the ±24 px of the search below
    if AUTO or box:
        s, dx, dy = wide()
        best = search(s * np.linspace(0.98, 1.02, 5), range(dx - 8, dx + 9, 4), range(dy - 8, dy + 9, 4), (-1.0, (s, dx, dy)))
        if not AUTO:
            # (and the search of always: the better of the two starts wins)
            best = search(s0 * np.linspace(0.94, 1.06, 13), range(-24, 25, 6), range(-16, 17, 4), best)
    else:
        best = search(s0 * np.linspace(0.94, 1.06, 13), range(-24, 25, 6), range(-16, 17, 4), (-1.0, (s0, 0, 0)))
    s, dx, dy = best[1]
    best = search(s * np.linspace(0.99, 1.01, 5), range(dx - 4, dx + 5, 2), range(dy - 4, dy + 5, 2), best)
    if not AUTO:
        return best
    # the box is read from the difference: one pixel off and every outline is a "change". The last pixel,
    # and the pose's own size when it is the base's (a pose already on the base's canvas)
    s, dx, dy = best[1]
    scales = [s] + ([1.0] if abs(s - 1) < 0.02 else [])
    return search(scales, range(dx - 2, dx + 3), range(dy - 2, dy + 3), best)


def place(s, dx, dy):
    w, h = max(1, round(G.width * s)), max(1, round(G.height * s))
    im = G.resize((w, h), Image.LANCZOS)
    c = Image.new('RGBA', (W, H))
    bx, by = offset(s)
    bx, by = bx + dx, by + dy
    c.alpha_composite(im, (max(bx, 0), max(by, 0)), (max(-bx, 0), max(-by, 0)))
    return c


def premultiplied(im):
    x = np.asarray(im).astype(np.float32)
    return x[..., :3] * (x[..., 3:] / 255.0)


def rgba(im):  # premultiplied colour and the alpha: a paw over the transparent counts, dark or not
    x = np.asarray(im).astype(np.float32)
    return np.dstack([x[..., :3] * (x[..., 3:] / 255.0), x[..., 3:]])


# (K5) how far the drawing of the placed pose leaves the base's canvas: left, top, right, bottom (px)
MARGEM = 32  # the room given beyond what the pose needs
ALARGOU = int(os.environ.get('TIK_ALINHAR_ALARGOU', '0') or 0)
LADOS = ('à esquerda', 'em cima', 'à direita', 'embaixo')


def overflow(s, dx, dy):
    bx, by = offset(s)
    bx, by = bx + dx, by + dy
    left, right = bx + gxs.min() * s, bx + (gxs.max() + 1) * s
    top, bottom = by + gys.min() * s, by + (gys.max() + 1) * s
    return [max(0.0, -left), max(0.0, -top), max(0.0, right - W), max(0.0, bottom - H)]


def give_room(out):
    """Rewrites the base on a bigger canvas (transparent margin on the sides the pose leaves) and runs this
    same command again on it. The base only STAYS bigger when that run pastes the pose: a pose refused
    leaves the base as it was. Never returns."""
    l, t, r, b = [math.ceil(v) + MARGEM if v >= 2 else 0 for v in out]
    with open(a.base, 'rb') as f:
        antes = f.read()
    # where the frame the base HAD is inside the new one, kept in the file itself (a base may grow twice,
    # and the screen places the character by this box: `caixa` of the base in the `personagem` card)
    try:
        q = [int(v) for v in str(Image.open(a.base).info.get('tik_quadro', '')).split(',')]
        assert len(q) == 4
    except (ValueError, AssertionError):
        q = [0, 0, W, H]
    quadro = [q[0] + l, q[1] + t, q[2] + l, q[3] + t]
    wider = Image.new('RGBA', (W + l + r, H + t + b), (0, 0, 0, 0))
    wider.alpha_composite(O, (l, t))
    meta = PngInfo()
    meta.add_text('tik_quadro', ','.join(map(str, quadro)))
    wider.save(a.base, pnginfo=meta)
    onde = ', '.join(f'{math.ceil(v)} px {lado}' for v, lado in zip(out, LADOS) if v >= 2)
    done = subprocess.run([sys.executable, '-I', os.path.abspath(__file__), *sys.argv[1:]],
                          env={**os.environ, 'TIK_ALINHAR_ALARGOU': str(ALARGOU + 1)}, capture_output=True, text=True)
    if done.returncode != 0 or not os.path.exists(a.colar):
        # the pose did not pass: nothing was pasted, and the base goes back to what it was
        with open(a.base, 'wb') as f:
            f.write(antes)
        sys.stdout.write(done.stdout)
        sys.stderr.write(done.stderr)
        print(f'margem: a pose sai do quadro da base ({onde}) e foi medida com a base alargada só para a medida. '
              f'Como a pose não passou, {a.base} ficou como estava ({W}×{H}).')
        sys.exit(done.returncode or 3)
    if 'margem: a pose sai do quadro da base' not in done.stdout:
        print(f'margem: a pose sai do quadro da base ({onde}); a base não tinha espaço para essa parte. '
              f'Regravei {a.base} com margem transparente desse lado: era {W}×{H}, agora é {W + l + r}×{H + t + b} '
              '(o mesmo desenho, só o quadro maior). '
              f'No cartão personagem a base passa a dizer onde o quadro de antes está: "caixa": [{", ".join(map(str, quadro))}] '
              '(com ela o corpo fica do mesmo tamanho e no mesmo lugar; sem ela ele encolhe e sai do centro). '
              'Uma pose colada ANTES sobre a base antiga tem o tamanho antigo: '
              'rode de novo o comando dela (a mesma imagem gerada, sem gerar outra). Se a base já é mídia do projeto, '
              f'ponha o arquivo novo: projeto midia por {a.base} --id <o id dela>. Nunca peça margem no texto da imagem '
              'nem alargue a base num programa seu: é este comando que dá o espaço.')
    sys.stdout.write(done.stdout)
    sys.stderr.write(done.stderr)
    sys.exit(0)


CELL, PAD = 16, 24
# measured: a paw or a wing that swings changes 2% to 13% of the drawing (the cat of 2026-10-29, the capybara
# of the E2 round, the template's bird); another drawing of the same character, 24% and more
CORPO_INTEIRO = 0.18


def part_box(aligned):
    """The box of the part that changed (base pixels), or None; and how much of the character's own box it takes."""
    changed = np.abs(rgba(O) - rgba(aligned)).max(2) > 0.35 * 255
    gh, gw = -(-H // CELL), -(-W // CELL)
    padded = np.zeros((gh * CELL, gw * CELL), bool)
    padded[:H, :W] = changed
    count = padded.reshape(gh, CELL, gw, CELL).sum((1, 3))
    # (a cell with a thin outline shift is not the part: at least 1 pixel in 8)
    on = count >= CELL * CELL // 8
    label = np.zeros((gh, gw), int)
    blobs = []
    for cy, cx in zip(*np.where(on)):
        if label[cy, cx]:
            continue
        n = len(blobs) + 1
        label[cy, cx] = n
        stack, cells, total = [(cy, cx)], [], 0
        while stack:
            y, x = stack.pop()
            cells.append((y, x))
            total += int(count[y, x])
            for ny in range(max(0, y - 1), min(gh, y + 2)):
                for nx in range(max(0, x - 1), min(gw, x + 2)):
                    if on[ny, nx] and not label[ny, nx]:
                        label[ny, nx] = n
                        stack.append((ny, nx))
        blobs.append((total, cells))
    if not blobs:
        return None, 0.0, 0.0
    largest = max(total for total, _ in blobs)
    share = float(changed.sum()) / max(1, oa.sum())

    def boxed(least):
        cells = [c for total, group in blobs if total * least >= largest for c in group]
        cys, cxs = [c[0] for c in cells], [c[1] for c in cells]
        x0, y0 = max(0, min(cxs) * CELL - PAD), max(0, min(cys) * CELL - PAD)
        x1, y1 = min(W, (max(cxs) + 1) * CELL + PAD), min(H, (max(cys) + 1) * CELL + PAD)
        # (a box over most of the body's own box is the body: two arms up, the whole pose)
        bw = max(0, min(x1, xs.max() + 1) - max(x0, xs.min()))
        bh = max(0, min(y1, ys.max() + 1) - max(y0, ys.min()))
        over = bw * bh / max(1, (xs.max() - xs.min() + 1) * (ys.max() - ys.min() + 1))
        return (int(x0), int(y0), int(x1), int(y1)), over

    # every blob at least a quarter of the largest (the old paw and the new one are often two). (K5) When
    # that box covers the body and little of the DRAWING changed (a long thin limb has a large box and few
    # pixels; a second small change far away stretches the box), it is tried with only what changed most:
    # half of the largest, then the largest alone. Only then is it "the body".
    for least in (4, 2, 1):
        found, over = boxed(least)
        if over <= 0.6 or share > CORPO_INTEIRO:
            break
    return found, (share if over <= 0.6 else max(share, 1.0)), over


best = align()
s, dx, dy = best[1]
# (K5) the limb of the pose ends outside the base's canvas: the base gets the room (auto + --colar), or it is said
fora = overflow(s, dx, dy)
if max(fora) >= 2:
    if AUTO and a.colar and ALARGOU < 2:
        give_room(fora)
    onde = ', '.join(f'{math.ceil(v)} px {lado}' for v, lado in zip(fora, LADOS) if v >= 2)
    print(f'ATENÇÃO: a pose sai do quadro da base ({onde}) e essa parte fica CORTADA na pose alinhada: a base não tem '
          'espaço para ela. Rode com --muda auto --colar <pose.png>: ele regrava a base com a margem que falta e cola. '
          'Não peça margem no texto da imagem e não alargue a base num programa seu.')
A = place(s, dx, dy)
whole = False
if AUTO:
    box, share, over = part_box(A)
    if box is None:
        print('parte que muda: nada mudou forte entre a base e a pose (a pose saiu igual à base?): gere de novo com a mudança mais concreta')
    elif share > CORPO_INTEIRO:
        whole = True
        mudou = float((np.abs(rgba(O) - rgba(A)).max(2) > 0.35 * 255).sum()) / max(1, oa.sum())
        print('parte que muda: a mudança pega o corpo quase todo '
              f'({mudou * 100:.0f}% do desenho mudou forte; uma parte muda até {CORPO_INTEIRO * 100:.0f}%; a caixa do que mudou '
              f'cobre {over * 100:.0f}% da caixa do corpo; uma parte cobre até 60%): não é uma parte só. '
              'Se a pose é o mesmo desenho com um membro em outro lugar, a caixa é que saiu grande: rode com a caixa à mão '
              '(--muda x0,y0,x1,y1 da pata antiga até a pata nova, lida com fontes grade na --diferenca). '
              'Se o corpo mudou mesmo, gere de novo (o texto "Keep EVERYTHING ELSE identical", uma mudança só)')
        box = None
    else:
        x0, y0, x1, y1 = box
        keep[y0:y1, x0:x1] = False
        best = align()
        s, dx, dy = best[1]
        A = place(s, dx, dy)
        print(f'parte que muda (achada aqui): {x0},{y0},{x1},{y1}')
A.save(a.saida)


both = oa & (np.asarray(A)[..., 3] > 128) & keep
cor = float(np.abs(premultiplied(O) - premultiplied(A)).mean(2)[both].mean()) if both.any() else 255.0
ok = best[0] >= LIMITE['silhueta'] and cor <= LIMITE['cor'] and not whole and not (AUTO and box is None)
print(f'escala {s:.4f}, deslocamento ({dx}, {dy}); fora da parte que muda: silhueta {best[0]:.3f} '
      f'(mínimo {LIMITE["silhueta"]}), cor {cor:.1f} (máximo {LIMITE["cor"]:.0f})')
if ok:
    print('fiel à base: pode colar')
elif whole or (AUTO and box is None):
    print('NÃO é fiel à base: a parte que muda não foi achada (acima)')
else:
    # (K5) which measure failed, and by how much: a colour 0.2 over the limit is not a body drawn again
    falhou = []
    if best[0] < LIMITE['silhueta']:
        falhou.append(f'a silhueta ficou em {best[0]:.3f} (mínimo {LIMITE["silhueta"]})')
    if cor > LIMITE['cor']:
        falhou.append(f'a cor ficou em {cor:.1f} (máximo {LIMITE["cor"]:.0f})')
    print('NÃO é fiel à base fora da parte que muda: ' + ' e '.join(falhou) + '. '
          + ('Passou por pouco na cor (o traço ou a luz mudaram um nada no corpo todo): gere de novo UMA vez com o mesmo texto; '
             if best[0] >= LIMITE['silhueta'] and cor <= LIMITE['cor'] * 1.1 else 'Gere de novo')
          + ('' if AUTO else ' (ou confira o --muda: a caixa tem de cobrir a parte antiga e a nova)'))

moved_enough = True
if a.gesto:
    # what changed strongly inside the part's box, against the size of the whole character
    changed = np.abs(rgba(O) - rgba(A)).max(2) > 0.35 * 255
    if box:
        changed &= ~keep
    moved = 100.0 * changed.sum() / max(1, oa.sum())
    moved_enough = moved >= MEXEU_MINIMO
    where = 'na caixa' if box else 'na imagem inteira (passe --muda para medir só a parte)'
    if moved_enough:
        print(f'gesto: mexeu {moved:.1f}% do personagem {where} (mínimo {MEXEU_MINIMO:.0f}%): o gesto se vê')
    else:
        print(f'MEXEU POUCO: {moved:.1f}% do personagem {where} (mínimo {MEXEU_MINIMO:.0f}% num gesto): a parte '
              '(mão, pata, asa) quase não saiu do lugar. Gere de novo UMA vez com o texto mais forte (onde o membro TERMINA, como num relógio, não em graus); '
              'das duas, fica a que mexer mais')

if a.folha or a.diferenca:
    def on_white(im):
        b = Image.new('RGBA', im.size, (255, 255, 255, 255))
        b.alpha_composite(im)
        return b.convert('RGB')

    o, g = np.asarray(on_white(O)).astype(float), np.asarray(on_white(A)).astype(float)
    half = Image.fromarray(((o + g) / 2).astype(np.uint8))
    d = np.abs(o - g).mean(2)
    diff = Image.fromarray((255 - np.clip(d * 2, 0, 255)).astype(np.uint8)).convert('RGB')
    if a.diferenca:
        diff.save(a.diferenca)
        print(f'diferença: {a.diferenca} (escuro = mudou), no tamanho da base')
    if a.folha:
        sheet = Image.new('RGB', (W * 4, H), 'white')
        for i, im in enumerate([on_white(O), on_white(A), half, diff]):
            sheet.paste(im, (i * W, 0))
        sheet.resize((W * 4 // 2, H // 2), Image.LANCZOS).save(a.folha)
        print(f'folha: {a.folha} (base | alinhada | as duas | diferença), em metade do tamanho')
if a.colar:
    if ok and moved_enough and box:
        sys.stdout.flush()
        colar = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'colar.py')
        # (K5) on the box found HERE, colar.py's "o que mudou chega na borda da caixa (…)" is this tool's to
        # answer: the box grows 32 px to each side it names and the part is pasted again, at most 3 times
        cx0, cy0, cx1, cy1 = box
        for volta in range(4):
            done = subprocess.run([sys.executable, '-I', colar, a.base, a.colar, '--parte',
                                   f'{a.saida}:{cx0},{cy0},{cx1},{cy1}'], capture_output=True, text=True)
            if done.returncode:
                sys.stdout.write(done.stdout)
                sys.stderr.write(done.stderr)
                sys.exit(done.returncode)
            aviso = next((ln for ln in done.stdout.splitlines() if ln.startswith('ATENÇÃO: o que mudou chega na borda')), None)
            if not (AUTO and aviso) or volta == 3:
                break
            lados = aviso.split('(', 1)[1].split(')', 1)[0]
            antes = (cx0, cy0, cx1, cy1)
            if 'à esquerda' in lados:
                cx0 = max(0, cx0 - 32)
            if 'à direita' in lados:
                cx1 = min(W, cx1 + 32)
            if 'em cima' in lados:
                cy0 = max(0, cy0 - 32)
            if 'embaixo' in lados:
                cy1 = min(H, cy1 + 32)
            if (cx0, cy0, cx1, cy1) == antes:
                break
        out = done.stdout
        if AUTO and (cx0, cy0, cx1, cy1) != tuple(box):
            print(f'caixa aumentada aqui até o que mudou caber: {cx0},{cy0},{cx1},{cy1}')
            if aviso and volta == 3:
                out = out.replace(aviso, 'ATENÇÃO: mesmo com a caixa aumentada 3 vezes, o que mudou ainda chega na borda dela '
                                         f'({lados}): olhe a pose colada. Se sobrou um pedaço da pose antiga, é outra coisa que mudou '
                                         '(a roupa, a boca): gere a pose de novo.')
        sys.stdout.write(out)
    else:
        print(f'não colei: {a.colar} não foi escrito (a pose não passou acima). Gere a pose de novo e rode este comando outra vez')
sys.exit(3 if not ok else 0 if moved_enough else 4)
