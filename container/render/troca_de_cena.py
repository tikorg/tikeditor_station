# The scenes of a take swapped at each finger snap (`trocar`, CONTRATO_PEDIDOS 205), inside the sandbox: the station
# never decodes a customer's file. The gateway runs it through the executor, like `dublagem.py`, and shares its
# helpers. One JSON line on stdout: {"tipo": "ok", "resultado": …} or {"tipo": "erro", …}.
#
#   python3 troca_de_cena.py estalos --spec estalos.json
#   python3 troca_de_cena.py janelas --spec janelas.json
#   python3 troca_de_cena.py medir --spec medir.json
#   python3 troca_de_cena.py juntar --spec juntar.json
#
# `estalos` only PROPOSES where the fingers snap: a very short bright hit (2 to 12 kHz) that rises and falls within
# a few hundredths, with little voice under it. The agent decides the cuts; a take with no snap cuts between sentences.
#
# `janelas`: the seconds of the recording each scene is made from, with room on both sides of the cut, on whole frames.
#
# `medir`: the model gives a scene back at another rate and up to 2% shorter, and how much of that is a real change
# of speed differs from scene to scene (2026-12-22: eight scenes of one reel, from 1.000 to 1.020). So each scene is
# measured against its own window: the movement of the picture, tile by tile, each tile by its own strength (new
# clothes and another place move the same), tried over speed and offset.
#
# `juntar`: the new recording, on the ORIGINAL's clock and with its sound untouched.

import argparse
import json
import os
import subprocess

import numpy as np

from dublagem import (SR, X264, erro, fatos, ff, filtro_de_cor, ler_audio, ok, tamanho, taxa)

# ---- the snap ----
PASSO_S = 0.002
JANELA_S = 0.008
SUBIDA_DB = 18.0
AGUDO_DB = 9.0
# a snap is about as loud as the take's loudest one: a consonant is not
ABAIXO_DO_MAIOR_DB = 6.0
# two hits closer than this are one snap (the fingers, then the hand on the palm)
JUNTO_S = 0.35

# ---- the measure ----
MW, MH, MFPS = 72, 128, 50
VELOCIDADES = np.arange(0.98, 1.0301, 0.0025)
ATRASOS = np.arange(-0.12, 0.1201, 0.01)
# below this the picture says nothing (a silhouette, a camera that travels): the clip is stretched to its window
CONFIANCA = 0.6


def estalos_de(x):
    h, w = int(PASSO_S * SR), int(JANELA_S * SR)
    n = max(0, (len(x) - w) // h)
    if n < 80:
        return []
    env = np.hanning(w)
    f = np.fft.rfftfreq(w, 1 / SR)
    alta, baixa = (f >= 2000) & (f < 12000), (f >= 80) & (f < 900)
    hi, lo = np.zeros(n), np.zeros(n)
    for a in range(0, n, 4000):
        b = min(n, a + 4000)
        idx = np.arange(a, b)[:, None] * h + np.arange(w)[None, :]
        s = np.abs(np.fft.rfft(x[idx] * env, axis=1)) ** 2
        hi[a:b], lo[a:b] = s[:, alta].sum(1), s[:, baixa].sum(1)
    # room noise as the floor: digital silence around a hit is not "a rise"
    db = 10 * np.log10(hi + 1e-6)
    achados = []
    for i in range(30, n - 40):
        if hi[i] < hi[i - 25:i + 25].max():
            continue
        sobe = db[i] - np.median(db[i - 25:i - 5])
        cai = db[i] - np.median(db[i + 12:i + 35])
        agudo = 10 * np.log10((hi[i] + 1e-9) / (lo[i] + 1e-9))
        if min(sobe, cai) >= SUBIDA_DB and agudo >= AGUDO_DB:
            achados.append((i * h / SR, float(db[i]), float(min(sobe, cai))))
    if not achados:
        return []
    maior = max(a[1] for a in achados)
    out = []
    for em, forca, nitidez in achados:
        if forca < maior - ABAIXO_DO_MAIOR_DB:
            continue
        if out and em - out[-1]['em'] < JUNTO_S:
            continue
        out.append({'em': round(em, 3), 'nitidez': round(nitidez, 1)})
    return out


def estalos(spec):
    f = fatos(spec['video'])
    if not f['som']:
        ok({'estalos': []})
        return
    ok({'estalos': estalos_de(ler_audio(spec['video']))})


def janelas(spec):
    f = fatos(spec['video'])
    w, h = tamanho(f)
    fps = taxa(f)
    os.makedirs('janelas', exist_ok=True)
    out = []
    for j in spec['janelas']:
        n = int(round((j['ate'] - j['de']) * fps))
        video = f"janelas/{j['id']}.mp4"
        ff(['-ss', f"{j['de']:.6f}", '-i', spec['video'], '-map', '0:v:0', '-an', '-dn', '-sn',
            '-vf', f"fps={fps},scale={w}:{h}:flags=bicubic,{filtro_de_cor(f)}", '-frames:v', str(n), *X264,
            '-movflags', '+faststart', '-map_metadata', '-1', '-write_tmcd', '0', video])
        feito = fatos(video)
        out.append({'id': j['id'], 'video': video, 'quadros': feito['quadros'] or n,
                    'segundos': round(n / fps, 4), 'de': j['de'], 'ate': round(j['de'] + n / fps, 4)})
    ok({'janelas': out, 'fps': fps, 'largura': w, 'altura': h})


def quadros(arquivo):
    raw = ff(['-i', arquivo, '-map', '0:v:0', '-an', '-vf', f'fps={MFPS},scale={MW}:{MH},format=gray',
              '-f', 'rawvideo', '-'])
    return np.frombuffer(raw, np.uint8).reshape(-1, MH, MW).astype(np.float32)


def movimento(v):
    d = np.abs(np.diff(v, axis=0)).reshape(len(v) - 1, 16, 8, 8, 9).mean((2, 4)).reshape(len(v) - 1, -1)
    k = np.ones(5) / 5
    return np.stack([np.convolve(c, k, 'same') for c in d.T], 1)


def nota(a, b, velocidade, atraso):
    t = (np.arange(len(a)) / MFPS - atraso) / velocidade * MFPS
    vale = (t >= 0) & (t <= len(b) - 1)
    if vale.sum() < len(a) * 0.7:
        return -1.0
    i = np.clip(t.astype(int), 0, len(b) - 2)
    r = (t - i)[:, None]
    y = (b[i] * (1 - r) + b[i + 1] * r)[vale]
    x = a[vale]
    x, y = x - x.mean(0), y - y.mean(0)
    nx, ny = np.sqrt((x ** 2).sum(0)), np.sqrt((y ** 2).sum(0))
    return float(((x * y).sum(0) / (ny + 1e-6)).sum() / (nx.sum() + 1e-6))


def medida(janela, cena):
    a, b = quadros(janela), quadros(cena)
    ma, mb = movimento(a), movimento(b)
    achada = max(((nota(ma, mb, v, o), float(v), float(o)) for v in VELOCIDADES for o in ATRASOS),
                 key=lambda x: x[0])
    segura = achada[0] >= CONFIANCA
    velocidade, atraso = (achada[1], achada[2]) if segura else (len(a) / max(1, len(b)), 0.0)
    return {'velocidade': round(velocidade, 4), 'atraso': round(atraso, 3), 'confianca': round(achada[0], 3),
            'segura': bool(segura), 'luzDaGravacao': round(float(np.median(a)), 1),
            'luzDaCena': round(float(np.median(b)), 1)}


def medir(spec):
    ok({'cenas': [{'id': c['id'], **medida(c['janela'], c['cena'])} for c in spec['cenas']]})


def pedaco(c, saida, x, y, w, h, fps):
    """The recording or a scene from second x to y of the take, by its own measure; a last frame holds if it ends short."""
    n = int(round((y - x) * fps))
    # a little before the second is read and the frames keep their own seconds: cutting right at it put every
    # scene one frame early (the first frame AFTER the second became second 0)
    le = max(0.0, (x - c['de'] - c['atraso']) / c['velocidade'] - 0.5)
    gama = f",eq=gamma={c['gama']:.3f}" if abs(c.get('gama', 1) - 1) > 0.01 else ''
    ff(['-ss', f'{le:.6f}', '-i', c['arquivo'], '-map', '0:v:0', '-an', '-sn', '-dn',
        '-vf', f"setpts=(PTS+{le:.6f}/TB)*{c['velocidade']:.5f}+({c['atraso'] + c['de'] - x:.6f})/TB,"
               f'fps={fps}:start_time=0,'
               f'scale={w}:{h}:force_original_aspect_ratio=increase:flags=bicubic,crop={w}:{h},setsar=1,'
               f"tpad=stop_mode=clone:stop_duration=2,{c.get('cor', 'format=yuv420p')}{gama},format=yuv420p",
        '-frames:v', str(n), *X264, '-video_track_timescale', '90000', saida])


def juntar(spec):
    f = fatos(spec['video'])
    w, h = tamanho(f)
    fps = taxa(f)
    inteira = {'arquivo': spec['video'], 'de': 0.0, 'atraso': 0.0, 'velocidade': 1.0, 'cor': filtro_de_cor(f)}
    os.makedirs('partes', exist_ok=True)
    os.makedirs(os.path.dirname(spec['saida']) or '.', exist_ok=True)
    grade = lambda s: round(round(s * fps) / fps, 6)
    trocas = set()
    cenas = sorted(spec['cenas'], key=lambda c: c['corte'])
    fim = grade(spec['duracao'])
    cortes, em = [], 0.0
    for c in cenas:
        a, b = max(em, grade(c['corte'])), min(fim, grade(c['fim']))
        if a > em + 0.5 / fps:
            cortes.append((em, a, None))
        if b > a + 0.5 / fps:
            cortes.append((a, b, c))
            trocas |= {a, b} - {0.0, fim}
            em = b
    if fim > em + 0.5 / fps:
        cortes.append((em, fim, None))
    # outside the scenes, only what the piece shows: 12 minutes of recording are not encoded for 40 s of it (the
    # frame before a gap holds through it, so every second stays where it was)
    mostrados = spec.get('estiroes') or [[0.0, fim]]
    todos = []
    for (x, y, c) in cortes:
        if c is not None:
            todos.append((x, y, c))
            continue
        for (a, b) in mostrados:
            u, v = max(x, grade(a)), min(y, grade(b))
            if v > u + 0.5 / fps:
                todos.append((u, v, None))
    cortes = sorted(todos, key=lambda t: t[0])
    if cortes[0][0] > 0:
        cortes.insert(0, (0.0, min(cortes[0][0], grade(0.5)), None))
    linhas = ['ffconcat version 1.0']
    for i, (x, y, c) in enumerate(cortes):
        nome = f'{i:03d}.mp4'
        pedaco(c or inteira, f'partes/{nome}', x, y, w, h, fps)
        linhas += [f"file '{nome}'", f'duration {(cortes[i + 1][0] if i + 1 < len(cortes) else y) - x:.6f}']
    with open('partes/lista.txt', 'w', encoding='utf-8') as out:
        out.write('\n'.join(linhas) + '\n')
    som = ['-i', spec['video'], '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', str(SR)] \
        if f['som'] else ['-map', '0:v:0']
    ff(['-f', 'concat', '-safe', '0', '-i', 'partes/lista.txt', *som, '-c:v', 'copy', '-t', f'{fim:.6f}',
        '-movflags', '+faststart', '-map_metadata', '-1', spec['saida']])
    feito = fatos(spec['saida'])
    ok({'arquivo': spec['saida'], 'largura': feito['largura'], 'altura': feito['altura'],
        'duracao': round(feito['duracao'], 3), 'partes': len(cortes),
        'cortes': sorted(trocas)})


def main():
    p = argparse.ArgumentParser()
    comandos = {'estalos': estalos, 'janelas': janelas, 'medir': medir, 'juntar': juntar}
    p.add_argument('comando', choices=list(comandos))
    p.add_argument('--spec', required=True)
    a = p.parse_args()
    with open(a.spec, encoding='utf-8') as f:
        spec = json.load(f)
    try:
        comandos[a.comando](spec)
    except RuntimeError as e:
        erro('ffmpeg', str(e))


if __name__ == '__main__':
    main()
