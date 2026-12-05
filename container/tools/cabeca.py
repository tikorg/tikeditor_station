"""How big a whole new pose draws the character's head, against the base: the base's face found in the pose.

  cabeca <base.png> <pose.png> [--rosto x0,y0,x1,y1] [--olhos-base N] [--folha <png>]

A whole new pose (crouched, a dance move, mid-jump) is drawn apart from the base, cropped to its drawing
at its own size, so the same head comes out bigger or smaller in its file. The `personagem` card makes
the head the base's size with `olhos` on the base and on the pose (the motor scales the pose by their
ratio). Read by eye that ratio goes wrong: the break-dance order of 2026-11-14 measured the eyes on a
100-px grid and wrote 367 and 285 where the drawings said ~264 and ~220, and its cat danced at 72% and
~79% of its own size.

This takes the base's FACE (`--rosto`: the eyes, the nose and the mouth, no ears, no background), and
looks for it in the pose at every size from half to twice and every turn up to 45 degrees (mirrored too):
masked normalised cross-correlation through the FFT, first coarse (the face ~40 px), then fine around the
best (~120 px). It says how big the head is (`k`: the pose's head over the base's, in pixels of each
file), how much it turned, how sure it is, and the `olhos` to write. The face not found (sure under
ACHOU, or no clear peak over the other sizes) = said, exit 3, nothing to write: a face in profile or from
behind, or a box that is not the face. The peak is what tells a face from none: where the face is, one
size matches far better than the sizes around it, even when the expression changed; where it is not,
every size matches about as badly.

Measured on 2026-11-14 (`--rosto` around eyes, nose and mouth; 4 to 8 s a pose on an M1 Pro): the break
cat's floor pose 1,11 (`olhos` 264 with the base at 239; read on a 20-px grid: ~264) and its freeze 0,93
(turned 31 degrees; ~219-225 on the grid), sure 0,96; the catalogue penguin's `agachada` 1,28 and
`comemorando` 1,01 (`olhos` 241 and 190 with the base at 188: its card's own numbers); the cat's face
looked for in a pose with the head erased 0,43, in the penguin 0,37 (not found). The box read roughly (it is
read on a grid): 50 px off on any side, 50 px bigger or smaller on every side, or over the whole head with
the ears, gave 1,09-1,13 and 0,93-0,95 (0,87-0,97 sure); 100 px bigger on every side 1,11 and 0,94 (0,74
and 0,82 sure, found since the lines moved).

The lines moved on 2026-11-14 (motion eval M6): the first ones (sure 0,85, peak 0,20) refused a pose with
another expression, a capybara celebrating with its mouth open and its eyes squeezed (the face found at the
right size, 0,98-1,00 against 0,97 read on a grid, but 0,76-0,82 sure), and the agent then read `olhos` by
eye and the capybara danced at 82-91% of its size in 4 of 12 orders, or redrew the customer's pose. The
sweep behind the new lines (`--rosto` of every kind, 41 cases, plus the agents' own boxes): every face that
was there came out at its size within 3,4%, sure 0,61-0,99 with a peak of 0,19-0,44 (the penguin blinking
0,63/0,19; the penguin looking up with its beak open, made at 0,85, found 0,85 at 0,61/0,21); every face that
was not (erased from the pose, or another character's) 0,31-0,53 sure with a peak of -0,00 to 0,09.

The measure is kept in `<job>/dados/cabecas.json` (by the two files' sha256), where `projeto conferir`
reads it: a whole pose whose card gives the head another size is said there, with the `olhos` to write.
`--rosto` is kept per base: the next pose of the same base may leave it out.
"""
import argparse
import hashlib
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageOps

# a face is found when both hold, each line in the middle of its measured gap (sweep of 2026-11-14, below)
ACHOU = 0.57          # sure: faces there 0,61-0,99 (another expression 0,61-0,82); faces not there 0,31-0,53
MARGEM = 0.14         # its peak over the best match at a size 15% or more away: there 0,19-0,44; not there -0,00-0,09
LONGE = math.log(1.15)
GROSSO = 40           # the face's larger side in the coarse search, px
FINO = 120            # and in the fine one
TAMANHOS = (0.5, 2.0)
GIRO = 45

ap = argparse.ArgumentParser(prog='cabeca', description='o tamanho da cabeça de uma pose inteira, contra a base')
ap.add_argument('base')
ap.add_argument('pose')
ap.add_argument('--rosto', default=None, help='x0,y0,x1,y1: o rosto na base (olhos, nariz e boca; sem orelhas)')
ap.add_argument('--olhos-base', type=float, default=None, help='o `olhos` que a base já tem no cartão')
ap.add_argument('--folha', default=None, help='onde escrever a folha (padrão: quadros/cabeca-<pose>.png)')
a = ap.parse_args()


def sha(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:16]


def job_dir():
    """The job's folder: the nearest folder up from here with the project (`projeto.json`), or with the
    `dados/` and `midias/` every job folder gets at its start (a new order has no `projeto.json` until its
    first `projeto` change, and the poses are measured before they enter the project)."""
    d = os.path.realpath(os.getcwd())
    while True:
        if os.path.isfile(os.path.join(d, 'projeto.json')) or (
                os.path.isdir(os.path.join(d, 'dados')) and os.path.isdir(os.path.join(d, 'midias'))):
            return d
        up = os.path.dirname(d)
        if up == d:
            return None
        d = up


def read_kept(job):
    try:
        with open(os.path.join(job, 'dados', 'cabecas.json'), encoding='utf-8') as f:
            kept = json.load(f)
        return kept if isinstance(kept, dict) else {}
    except (OSError, ValueError):
        return {}


def keep(job, kept):
    os.makedirs(os.path.join(job, 'dados'), exist_ok=True)
    target = os.path.join(job, 'dados', 'cabecas.json')
    tmp = target + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(kept, f, ensure_ascii=False, indent=1)
    os.replace(tmp, target)


def num(x, casas=2):
    return f'{x:.{casas}f}'.replace('.', ',')


def gray(im):
    """On white, grey, 0..1 (the transparent around the drawing is the same white in both)."""
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return bg.convert('L')


def fft_shape(h, w):
    return (1 << (h - 1).bit_length(), 1 << (w - 1).bit_length())


class Busca:
    """The pose at one size, ready to take many templates (its FFTs computed once)."""

    def __init__(self, pose_l, fator, hmax, wmax):
        small = pose_l.resize((max(1, round(pose_l.width / fator)), max(1, round(pose_l.height / fator))), Image.LANCZOS)
        self.img = np.asarray(small, dtype=np.float64) / 255
        H, W = self.img.shape
        self.shape = fft_shape(H + hmax, W + wmax)
        self.FI = np.fft.rfft2(self.img, self.shape)
        self.FI2 = np.fft.rfft2(self.img * self.img, self.shape)
        self.fator = fator

    def ncc(self, tpl, mask):
        H, W = self.img.shape
        h, w = tpl.shape
        if h >= H or w >= W:
            return None
        n = mask.sum()
        t = (tpl - (tpl * mask).sum() / n) * mask
        tn = math.sqrt((t * t).sum())
        if tn < 1e-6:
            return None
        FT = np.conj(np.fft.rfft2(t, self.shape))
        FM = np.conj(np.fft.rfft2(mask, self.shape))
        num_ = np.fft.irfft2(self.FI * FT, self.shape)[:H - h + 1, :W - w + 1]
        s1 = np.fft.irfft2(self.FI * FM, self.shape)[:H - h + 1, :W - w + 1]
        s2 = np.fft.irfft2(self.FI2 * FM, self.shape)[:H - h + 1, :W - w + 1]
        var = s2 - s1 * s1 / n
        flat = var < n * 1e-4      # a flat stretch (the white around): nothing to match
        r = num_ / (np.sqrt(np.maximum(var, 1e-12)) * tn)
        r[flat] = 0
        i = np.unravel_index(int(np.argmax(r)), r.shape)
        return float(r[i]), i, (h, w)


def template(face_l, fator, k, giro, espelho):
    """The base's face at size k, turned `giro` degrees (counter-clockwise), mirrored or not, and its mask."""
    fw, fh = max(2, round(face_l.width * k / fator)), max(2, round(face_l.height * k / fator))
    f = face_l.resize((fw, fh), Image.LANCZOS)
    if espelho:
        f = ImageOps.mirror(f)
    t = f.rotate(giro, resample=Image.BICUBIC, expand=True, fillcolor=0)
    m = Image.new('L', (fw, fh), 255).rotate(giro, resample=Image.NEAREST, expand=True, fillcolor=0)
    return np.asarray(t, dtype=np.float64) / 255, (np.asarray(m) > 0).astype(np.float64)


base = Image.open(a.base).convert('RGBA')
pose = Image.open(a.pose).convert('RGBA')
sha_base, sha_pose = sha(a.base), sha(a.pose)
job = job_dir()
kept = read_kept(job) if job else {}
rostos = kept.get('rostos') if isinstance(kept.get('rostos'), dict) else {}

if a.rosto:
    try:
        rosto = [int(round(float(v))) for v in a.rosto.split(',')]
        assert len(rosto) == 4
    except (ValueError, AssertionError):
        sys.exit('cabeca: --rosto é x0,y0,x1,y1 (quatro números, em px da base)')
else:
    rosto = rostos.get(sha_base)
    if not rosto:
        sys.exit('cabeca: diga onde está o rosto na base: --rosto x0,y0,x1,y1 (os olhos, o nariz e a boca, sem as '
                 'orelhas; leia com `fontes grade` na base). Depois disso, a mesma base não precisa mais dele.')

x0, y0, x1, y1 = rosto
x0, y0 = max(0, x0), max(0, y0)
x1, y1 = min(base.width, x1), min(base.height, y1)
if x1 - x0 < 16 or y1 - y0 < 16:
    sys.exit(f'cabeca: o --rosto {a.rosto or rosto} fica fora da base ({base.width}×{base.height}) ou é pequeno demais')
face = gray(base).crop((x0, y0, x1, y1))
pose_l = gray(pose)
lado = max(face.width, face.height)

# coarse: every size and turn, mirrored too
f1 = max(1.0, lado / GROSSO)
passos = int(round(math.log(TAMANHOS[1] / TAMANHOS[0]) / math.log(1.04)))
ks = [TAMANHOS[0] * (1.04 ** i) for i in range(passos + 1)]
grosso = Busca(pose_l, f1, int(lado * TAMANHOS[1] / f1 * 1.5) + 2, int(lado * TAMANHOS[1] / f1 * 1.5) + 2)
notas = []
for espelho in (False, True):
    for k in ks:
        for giro in range(-GIRO, GIRO + 1, 5):
            tpl, mask = template(face, f1, k, giro, espelho)
            r = grosso.ncc(tpl, mask)
            if r:
                notas.append((r[0], k, giro, espelho))
if not notas:
    sys.exit('cabeca: a pose é menor que o rosto da base: confira as duas imagens')
_, kg, gg, eg = max(notas)

# fine: around the best
f2 = max(1.0, lado / FINO)
fino = Busca(pose_l, f2, int(lado * kg * 1.1 / f2 * 1.5) + 2, int(lado * kg * 1.1 / f2 * 1.5) + 2)
melhor = None
for dk in np.arange(-0.06, 0.0601, 0.01):
    k = kg * (1 + dk)
    for giro in range(gg - 4, gg + 5):
        tpl, mask = template(face, f2, k, giro, eg)
        r = fino.ncc(tpl, mask)
        if r and (melhor is None or r[0] > melhor[0]):
            melhor = (r[0], k, giro, r[1], r[2])
certeza, k, giro, (py, px), (th, tw) = melhor

# the peak: the best match at a size at least 15% away, at the fine size
longe = []
for kl in (k / 1.15, k / 1.3, k * 1.15, k * 1.3):
    for gl in (giro - 10, giro, giro + 10):
        tpl, mask = template(face, f2, kl, gl, eg)
        r = fino.ncc(tpl, mask)
        if r:
            longe.append(r[0])
outra = max(longe, default=0.0)
achou = certeza >= ACHOU and certeza - outra >= MARGEM
centro = ((px + tw / 2) * f2, (py + th / 2) * f2)

# the sheet: the face on the base, and where it was found on the pose
nome = os.path.splitext(os.path.basename(a.pose))[0]
folha = a.folha or (os.path.join(job, 'quadros', f'cabeca-{nome}.png') if job else f'cabeca-{nome}.png')
ALT = 360
def lado_da_folha(im):
    s = ALT / im.height
    out = Image.new('RGBA', (max(1, round(im.width * s)), ALT), (255, 255, 255, 255))
    out.alpha_composite(im.resize((out.width, ALT), Image.LANCZOS))
    return out, s
fb, sb = lado_da_folha(base)
fp, sp = lado_da_folha(pose)
d = ImageDraw.Draw(fb)
d.rectangle([x0 * sb, y0 * sb, x1 * sb, y1 * sb], outline=(220, 0, 0, 255), width=3)
hw, hh = (x1 - x0) * k / 2, (y1 - y0) * k / 2
rad = math.radians(giro)
cantos = []
for cx, cy in ((-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)):
    # PIL turns counter-clockwise on screen (y down): x' = x cos + y sin, y' = -x sin + y cos
    cantos.append(((centro[0] + cx * math.cos(rad) + cy * math.sin(rad)) * sp,
                   (centro[1] - cx * math.sin(rad) + cy * math.cos(rad)) * sp))
d2 = ImageDraw.Draw(fp)
d2.polygon(cantos, outline=(220, 0, 0, 255) if achou else (150, 150, 150, 255), width=3)
sheet = Image.new('RGB', (fb.width + fp.width + 24, ALT), 'white')
sheet.paste(fb.convert('RGB'), (0, 0))
sheet.paste(fp.convert('RGB'), (fb.width + 24, 0))
os.makedirs(os.path.dirname(os.path.abspath(folha)), exist_ok=True)
sheet.save(folha)
folha_dita = os.path.relpath(os.path.realpath(folha), job) if job else folha

pose_rel = os.path.relpath(os.path.realpath(a.pose), job) if job else a.pose
base_rel = os.path.relpath(os.path.realpath(a.base), job) if job else a.base
if job:
    rostos[sha_base] = [x0, y0, x1, y1]
    kept['rostos'] = rostos
    medidas = kept.get('medidas') if isinstance(kept.get('medidas'), dict) else {}
    medidas[f'{sha_base}:{sha_pose}'] = {
        'base': base_rel, 'pose': pose_rel, 'achou': bool(achou), 'k': round(float(k), 4),
        'giro': int(giro), 'espelho': bool(eg), 'certeza': round(float(certeza), 3), 'outra': round(float(outra), 3),
    }
    kept['medidas'] = medidas
    keep(job, kept)

if not achou:
    print(f'cabeca: NÃO achei o rosto da base em {pose_rel} (certeza {num(certeza)}; outro tamanho {num(outra)}; '
          f'achado é {num(ACHOU)} ou mais, com uma folga de {num(MARGEM)} sobre outro tamanho). Olhe a folha {folha_dita}: '
          f'o --rosto pega só o rosto da base (olhos, nariz e boca, sem orelhas nem fundo)? Se pega, a pose mostra o '
          f'rosto de outro jeito (de lado, de costas, outra expressão): meça os olhos à mão com `fontes grade` ampliada '
          f'no rosto e confira o tamanho na folha do `frame --laco`.')
    sys.exit(3)

ob = a.olhos_base or 100
op = round(ob * k)
print(f'cabeca: a cabeça de {pose_rel} é {num(k)}× a da base, em pixels de cada arquivo (girada {giro}°; '
      f'certeza {num(certeza)}). Folha: {folha_dita}.')
print(f'No cartão `personagem`: `olhos` {num(ob, 0) if ob == int(ob) else num(ob, 1)} na base e {op} nesta pose, sem '
      f'`escala` (só a razão conta: com outro `olhos` na base, o desta pose = o da base × {num(k)}).')
if job:
    print('Medida guardada: o `projeto conferir` avisa se o cartão der outro tamanho de cabeça a esta pose.')
else:
    print('A medida NÃO foi guardada (rode o `cabeca` de dentro da pasta do pedido, /work): sem ela o `projeto '
          'conferir` diz que a pose não foi medida.')
