"""The character's gesture (`imagem gesto`, CONTRATO_PEDIDOS 201, 2026-12-22): a pose moving for 3 s, made by the
image-to-video model from the pose itself and back to it, cut out of its flat ground and kept as the poses of the
`personagem` card, one every 1/12 s. Two steps, each run by the gateway through the executor (no network here):

  python3 gesto.py inicio --pose <pose.png> --saida <inicio.png> --info <info.json>
  python3 gesto.py recortar --video <clipe.mp4> --info <info.json> --saida <pasta> [--passo 2]

`inicio`: the drawing cropped to itself, on a flat ground of the colour farthest from its own colours (green, blue
or magenta), 60 % of a 1536 square's height, its feet at 84 %: the first AND the last frame the model is given.
`info.json` keeps the colour and how far the drawing's colours are from each ground (`folga`), for the cut.

`recortar`: the clip measured (the checks of the 2026-12-21 test, `editor_build/motion_sem_edicao/teste_movimento/
conferir.py`, at 480 px on the poses that changed) and cut (the ground keyed out at 1080, its spill taken off the
edges, then 1024² WebP with alpha: `NN.webp`, all of one size, so each sits pixel by pixel on the first). One JSON
line on stdout: `{passou, falhas, correcoes, medidas, poses, caixa, segundos, fps}`.

The limits (LIMITES): the test's, set on our cat's old clips before the test, then loosened to the owner's bar of
2026-12-22 ("no meu ponto de vista todas ficaram legais": the 10 animations shown pass; of the 7 attempts not
shown, the one with a smeared frame, nitidez 0,34, still fails). `amplitude` only fails a clip where nothing moves.
"""
import argparse
import json
import pathlib
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

# the grounds the model is given, by name; a ground's colour is the one the cut keys out
CORES = {'verde': (0, 177, 64), 'azul': (0, 71, 187), 'magenta': (255, 0, 200)}
LADO_INICIO, ALTURA, LARGURA_MAX, PE = 1536, 0.60, 0.62, 0.84
L_MEDIDA, L_CORTE, L_POSE = 480, 1080, 1024
LIMITES = {
    'emenda': ('<=', 1.3),          # the end back to the start: a step of the clip's own widest
    'na_borda': ('<=', 0.02),       # frames where it leaves the frame
    'pedaco_solto': ('<=', 0.02),   # a thing or a limb loose in the air
    'furo': ('<=', 0.06),           # a hole the cut made
    'cor_nova': ('<=', 0.02),       # colours it did not have
    'altura_min': ('>=', 0.8),
    'altura_max': ('<=', 1.25),
    'area_max': ('<=', 1.45),
    'tranco': ('<=', 3.5),          # a jump between two poses
    'amplitude': ('>=', 0.015),     # it moved at all
    'nitidez_min': ('>=', 0.5),     # a smeared frame
}
# what the second attempt adds to the words, by the check that failed (the test's receita.CORRECAO keys)
CORRECAO_DE = {
    'emenda': 'emenda', 'na_borda': 'tamanho', 'altura_min': 'tamanho', 'altura_max': 'tamanho', 'area_max': 'tamanho',
    'pedaco_solto': 'objeto', 'cor_nova': 'objeto', 'furo': 'membro', 'nitidez_min': 'membro', 'tranco': 'membro',
    'amplitude': 'gesto',
}


def dizer(linha):
    sys.stdout.write(json.dumps(linha) + '\n')
    sys.stdout.flush()


def chave(a, cor):
    """how much of the ground's colour each pixel has: its channel against the others"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return {'verde': g - np.maximum(r, b), 'azul': b - np.maximum(r, g), 'magenta': np.minimum(r, b) - g}[cor]


class Falha(Exception):
    pass


def inicio(a):
    im = Image.open(a.pose).convert('RGBA')
    caixa = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    if not caixa:
        raise Falha('a pose não tem desenho (toda transparente)')
    im = im.crop(caixa)
    px = np.asarray(im).astype(np.float32)
    px = px[px[..., 3] > 200][:, :3][None]
    if px.shape[1] < 50:
        raise Falha('a pose quase não tem desenho opaco')
    folga = {c: max(float(np.percentile(chave(px, c), 99.8)), -20.0) for c in CORES}
    cor = min(folga, key=lambda c: (round(folga[c], 1), list(CORES).index(c)))
    h = round(LADO_INICIO * ALTURA)
    w = round(im.width * h / im.height)
    if w > LADO_INICIO * LARGURA_MAX:
        w = round(LADO_INICIO * LARGURA_MAX)
        h = round(im.height * w / im.width)
    p = im.resize((w, h), Image.LANCZOS)
    q = Image.new('RGB', (LADO_INICIO, LADO_INICIO), CORES[cor])
    q.paste(p, (round(LADO_INICIO / 2 - w / 2), round(LADO_INICIO * PE - h)), p)
    q.save(a.saida)
    pathlib.Path(a.info).write_text(json.dumps({'cor': cor, 'folga': folga}), encoding='utf-8')
    dizer({'tipo': 'ok', 'resultado': {'cor': cor, 'folga': {k: round(v, 1) for k, v in folga.items()},
                                       'largura': LADO_INICIO, 'altura': LADO_INICIO}})


def quadros(video, lado, pad=False, passo=1, tipo=np.float32):
    """the clip's frames at `lado`², every `passo`-th one (the cut keeps uint8: 37 frames at 1080 ≈ 130 MB)"""
    vf = f'scale={lado}:{lado}:force_original_aspect_ratio=decrease,pad={lado}:{lado}:-1:-1' if pad else f'scale={lado}:{lado}:flags=lanczos'
    if passo > 1:
        vf = f"select='not(mod(n\\,{passo}))',{vf}"
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(video), '-vf', vf, '-vsync', '0', '-f', 'rawvideo',
                          '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, lado, lado, 3).astype(tipo)


def fps_do(video):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate',
                        '-of', 'csv=p=0', str(video)], capture_output=True, text=True, check=True).stdout.strip()
    n, d = r.split('/') if '/' in r else (r, '1')
    return float(n) / float(d)


def medir(video, cor):
    """the test's measures (conferir.py), word for word: 480 px, only the poses that changed"""
    q = quadros(video, L_MEDIDA, pad=True)
    al = np.clip(1 - (chave(q, cor) - 28) / 42, 0, 1)
    rgb = q * al[..., None] / 255
    p = rgb[:, ::4, ::4]
    d = np.abs(p[1:] - p[:-1]).mean((1, 2, 3))
    corte = max(np.median(d) * 0.25, 0.0006)
    idx = [0] + [i + 1 for i in range(len(d)) if d[i] > corte]
    P = p[idx]
    viz = np.abs(P[1:] - P[:-1]).mean((1, 2, 3)) if len(P) > 1 else np.zeros(1)
    A = al[idx] > 0.5
    area = A.sum((1, 2)).astype(float)
    if not area[0]:
        return {'vazio': True}, len(q)
    alt = np.array([np.ptp(np.nonzero(m.any(1))[0]) if m.any() else 0 for m in A], float)
    solto, furo, nit = [], [], []
    for k, m in enumerate(A):
        rot, n = ndimage.label(m)
        solto.append(1 - ndimage.sum(m, rot, range(1, n + 1)).max() / m.sum() if n else 1)
        furo.append((ndimage.binary_fill_holes(m) & ~m).sum() / max(m.sum(), 1))
        cinza = q[idx[k]].mean(-1)
        miolo = ndimage.binary_erosion(m, iterations=3)
        nit.append(np.abs(ndimage.laplace(cinza))[miolo].mean() if miolo.any() else 0.0)
    base = q[0][A[0]][::7]
    paleta = np.unique((base // 24).astype(int), axis=0) * 24 + 12
    novas = []
    for k, m in enumerate(A):
        px = q[idx[k]][ndimage.binary_erosion(m, iterations=2)][::23]
        if not len(px):
            novas.append(1.0)
            continue
        dd = np.sqrt(((px[:, None] - paleta[None]) ** 2).sum(-1)).min(1)
        novas.append(float((dd > 44).mean()))
    e = A.copy()
    e[:, 3:-3, 3:-3] = False
    med = {
        'emenda': float(np.abs(P[-1] - P[0]).mean() / max(np.percentile(viz, 90), 0.004)),
        'na_borda': float((e.sum((1, 2)) > 6).mean()),
        'pedaco_solto': float(np.percentile(solto, 95)),
        'furo': float(np.percentile(furo, 95) - furo[0]),
        'cor_nova': float(np.percentile(novas, 95)),
        'altura_min': float(alt.min() / max(alt[0], 1)), 'altura_max': float(alt.max() / max(alt[0], 1)),
        'area_max': float(area.max() / area[0]),
        'tranco': float(viz.max() / max(np.percentile(viz, 75), 0.004)),
        'amplitude': float(np.abs(P - P[0]).mean((1, 2, 3)).max()),
        'nitidez_min': float(np.percentile(nit, 5) / max(nit[0], 1e-6)),
    }
    return med, len(q)


def recortar(a):
    info = json.loads(pathlib.Path(a.info).read_text(encoding='utf-8'))
    cor = info['cor']
    med, n = medir(a.video, cor)
    if med.get('vazio'):
        falhas = ['vazio']
    else:
        falhas = [k for k, (sinal, lim) in LIMITES.items()
                  if (sinal == '<=' and med[k] > lim) or (sinal == '>=' and med[k] < lim)]
    correcoes = sorted({CORRECAO_DE[f] for f in falhas if f in CORRECAO_DE})
    fps = fps_do(a.video)
    saida = pathlib.Path(a.saida)
    resultado = {'passou': not falhas, 'falhas': falhas, 'correcoes': correcoes,
                 'medidas': {k: round(v, 4) for k, v in med.items() if isinstance(v, float)},
                 'quadros': n, 'fps': round(fps, 3), 'segundos': round(n / fps, 3)}
    if falhas:
        dizer({'tipo': 'ok', 'resultado': resultado})
        return
    # the cut, at 1080: the ground keyed out (finer when the drawing's colours are far from it), its spill off the edges
    q = quadros(a.video, L_CORTE, passo=a.passo, tipo=np.uint8)
    lo = float(np.clip(info['folga'][cor] + 26, 6, 28))
    hi = lo + 36

    def alfa(k):
        return np.clip(1 - (chave(q[k].astype(np.float32), cor) - lo) / (hi - lo), 0, 1)

    idx = list(range(len(q)))
    # the clip ends on its first frame (the model was given it as the last): that one is the loop's start, not kept twice
    if len(idx) > 2 and np.abs(alfa(idx[-1]) - alfa(0)).mean() < 0.004:
        idx = idx[:-1]
    saida.mkdir(parents=True, exist_ok=True)
    caixa = None
    for k, i in enumerate(idx):
        qi = q[i].astype(np.float32)
        m = Image.fromarray((alfa(i) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
        aa = np.asarray(m).astype(np.float32) / 255
        fundo = np.median(qi[aa < 0.02], 0) if (aa < 0.02).any() else np.array(CORES[cor], np.float32)
        am = np.maximum(aa, 0.06)[..., None]
        rgb = np.clip((qi - (1 - am) * fundo) / am, 0, 255)
        r, g, b = (rgb[..., c].copy() for c in range(3))
        if cor == 'verde':
            g = np.minimum(g, np.maximum(r, b) + 6)
        elif cor == 'azul':
            b = np.minimum(b, np.maximum(r, g) + 6)
        else:
            s = np.maximum(np.minimum(r, b) - g - 6, 0)
            r -= s
            b -= s
        rgba = np.concatenate([np.stack([r, g, b], -1), (aa * 255)[..., None]], -1).clip(0, 255).astype(np.uint8)
        im = Image.fromarray(rgba, 'RGBA').resize((L_POSE, L_POSE), Image.LANCZOS)
        im.save(saida / f'{k:02d}.webp', quality=90, alpha_quality=90, method=4)
        if k == 0:
            caixa = list(im.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox() or (0, 0, L_POSE, L_POSE))
    resultado.update({'poses': len(idx), 'passo': a.passo, 'caixa': caixa, 'lado': L_POSE,
                      'cada': a.passo / fps})
    dizer({'tipo': 'ok', 'resultado': resultado})


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='acao', required=True)
    i = sub.add_parser('inicio')
    i.add_argument('--pose', required=True)
    i.add_argument('--saida', required=True)
    i.add_argument('--info', required=True)
    r = sub.add_parser('recortar')
    r.add_argument('--video', required=True)
    r.add_argument('--info', required=True)
    r.add_argument('--saida', required=True)
    r.add_argument('--passo', type=int, default=2)
    a = ap.parse_args()
    try:
        inicio(a) if a.acao == 'inicio' else recortar(a)
    except Falha as e:
        dizer({'tipo': 'erro', 'erro': {'mensagem': str(e)}})
        raise SystemExit(1)
    except subprocess.CalledProcessError as e:
        sys.stderr.write((e.stderr or b'').decode(errors='replace')[-800:])
        dizer({'tipo': 'erro', 'erro': {'mensagem': 'o vídeo não abriu'}})
        raise SystemExit(1)


if __name__ == '__main__':
    main()
