# The clip of a 3D scene's stretch, ready for the scene's own screen (2026-12-11, `imagem video --peca`): the
# clip the image-to-video model made from the scene's own frame at the stretch's start to its frame at the end
# (24 a second), turned into the frames the piece plays, 30 a second:
#
# - each frame of the clip is ONE frame of the piece (it plays 25 % faster; none repeated, none made up): a
#   24 → 30 conversion repeats one frame in five, and on a drawing that moves the eye sees the stall;
# - exactly `--quadros` frames: the stretch's length, fixed before the clip was asked (its last frame is the
#   scene's frame the model was given as the end). A clip longer loses frames from its START, never its end
#   (the scene goes on from the end's frame; and the model holds its first picture: measured 2026-12-11, its
#   5 s clips are 122 frames whose first 2 or 3 barely move, so the one frame too many is a held one); one
#   shorter keeps every frame and holds its last. No frame is told "held" by measuring it: a held frame of
#   the model differs from the one before by 0,07 to 0,27 and the slow start of a real move (a mould that
#   grows) by 0,27 to 0,39, so a threshold would call a move held, and the frames kept are the same anyway;
# - 1080×1920 (the piece's size), H.264 4:2:0 limited range, 30 a second constant, a key frame every 15
#   (the screen seeks in it).
#
# With `--inicio` / `--fim` (the scene's own frames, the ones the clip was asked from), the seams measured: the
# mean difference of the clip's first frame to the start's frame, and of its last to the end's (0–255 per
# channel, at 270×480): what the screen's short fade has to hide.
#
# (2026-12-20, `imagem video --quadro`) With no `--quadros`, every frame of the clip is kept: the clip is as long
# as what the model made, played frame by frame at 30. `--mbps` caps the file (one that goes back to the account's
# agent has a size limit). The model's own sound always stays out (`-an`).
# What the model did between the pictures is measured too: `passagens`, how close the clip's nearest frame came to
# each `--passa` (a picture in between; 0–255, at 90×160), and `cortes`, the seconds where it jumps with a hard
# cut instead of going from one picture to the next. A real order (2026-12-20) had both: a picture never shown (31,9; every
# picture of the four good clips 2 to 15) and a cut 60 times its neighbours' change (good clips: at most 1,7).
#
#   python3 clipe_cena.py --entrada <clip.mp4> --saida <x.mp4> [--quadros 121] [--largura 1080 --altura 1920]
#                         [--inicio <start.png> --fim <end.png>] [--passa <middle.png>]… [--mbps 16]
#
# One NDJSON line: {"tipo": "ok", "resultado": {quadros, doClipe, tirados, segurados, passagens, cortes,
# emendas?}} or
# {"tipo": "erro", "erro": {"mensagem": "…"}}.
import argparse
import json
import subprocess
import sys

import numpy as np
from PIL import Image

FPS = 30
PEQUENO = (90, 160)
MEDIDA = (270, 480)
# a hard cut: a change this big (0–255, mean), and this many times the biggest of the 3 changes on each side (a
# fast dive changes as much, over several frames: 40,3 beside 29,8 in a good clip)
CORTE = 8
CORTE_VEZES = 4


def dizer(linha):
    sys.stdout.write(json.dumps(linha, ensure_ascii=False) + '\n')
    sys.stdout.flush()


def quadros_cinza(arquivo):
    """Every frame of the clip, grey, at 90×160 (the held start is measured on them)."""
    largura, altura = PEQUENO
    saida = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', arquivo, '-vf', f'scale={largura}:{altura}:flags=area,format=gray',
         '-f', 'rawvideo', '-'],
        check=True, capture_output=True).stdout
    tam = largura * altura
    n = len(saida) // tam
    return np.frombuffer(saida[: n * tam], dtype=np.uint8).reshape(n, altura, largura).astype(np.float32)


def quadro_rgb(arquivo, indice=None):
    """A frame of a video (by its index; `None` = an image file) at the seams' size."""
    if indice is None:
        return np.asarray(Image.open(arquivo).convert('RGB').resize(MEDIDA, Image.BILINEAR), dtype=np.float32)
    largura, altura = MEDIDA
    saida = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', arquivo, '-vf',
         f'select=eq(n\\,{indice}),scale={largura}:{altura}:flags=bilinear,format=rgb24', '-frames:v', '1',
         '-f', 'rawvideo', '-'],
        check=True, capture_output=True).stdout
    return np.frombuffer(saida, dtype=np.uint8).reshape(altura, largura, 3).astype(np.float32)


def cortes(cinza):
    """The frames that begin after a hard cut."""
    mudou = np.abs(np.diff(cinza, axis=0)).mean((1, 2))
    achados = []
    for i, agora in enumerate(mudou):
        vizinhos = np.concatenate([mudou[max(0, i - 3): i], mudou[i + 1: i + 4]])
        if agora >= CORTE and agora >= CORTE_VEZES * max(vizinhos, default=0):
            achados.append(i + 1)
    return achados


def passagem(arquivo, imagem):
    """How close the clip's nearest frame came to a picture."""
    largura, altura = PEQUENO
    saida = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', arquivo, '-vf', f'scale={largura}:{altura}:flags=area,format=rgb24',
         '-f', 'rawvideo', '-'],
        check=True, capture_output=True).stdout
    tam = largura * altura * 3
    n = len(saida) // tam
    quadros = np.frombuffer(saida[: n * tam], dtype=np.uint8).reshape(n, altura, largura, 3).astype(np.int16)
    alvo = np.asarray(Image.open(imagem).convert('RGB').resize(PEQUENO, Image.BOX), dtype=np.int16)
    return round(float(np.abs(quadros - alvo).mean((1, 2, 3)).min()), 2)


def principal():
    p = argparse.ArgumentParser()
    p.add_argument('--entrada', required=True)
    p.add_argument('--saida', required=True)
    p.add_argument('--quadros', type=int)
    p.add_argument('--largura', type=int, default=1080)
    p.add_argument('--altura', type=int, default=1920)
    p.add_argument('--inicio')
    p.add_argument('--fim')
    p.add_argument('--passa', action='append', default=[])
    p.add_argument('--mbps', type=float)
    a = p.parse_args()

    if a.quadros is not None and a.quadros < 2:
        raise ValueError('--quadros: ao menos 2')

    cinza = quadros_cinza(a.entrada)
    total = len(cinza)
    if total < 2:
        raise ValueError(f'o clipe tem {total} quadro(s)')
    if a.quadros is None:
        a.quadros = total
    # the frames too many leave from the start (the model's held first picture); too few, the last is held
    primeiro = max(0, total - a.quadros)
    segurados = max(0, a.quadros - total)

    filtro = (
        f'trim=start_frame={primeiro},setpts=PTS-STARTPTS,'
        # one frame of the clip = one frame of the piece
        f'settb=1/{FPS},setpts=N,fps={FPS},'
        f'scale={a.largura}:{a.altura}:flags=lanczos,setsar=1,'
        f'tpad=stop_mode=clone:stop={segurados},trim=end_frame={a.quadros},setpts=PTS-STARTPTS'
    )
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-i', a.entrada, '-vf', filtro, '-an',
         '-c:v', 'libx264', '-crf', '16', '-preset', 'medium',
         *(['-maxrate', f'{a.mbps}M', '-bufsize', f'{a.mbps}M'] if a.mbps else []), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
         '-g', '15', '-bf', '0', '-r', str(FPS), '-fps_mode', 'cfr',
         '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
         '-movflags', '+faststart', a.saida],
        check=True, capture_output=True)

    prontos = quadros_cinza(a.saida)
    feitos = len(prontos)
    if feitos != a.quadros:
        raise ValueError(f'saíram {feitos} quadros, eram {a.quadros}')

    resultado = {
        'quadros': feitos, 'doClipe': total, 'tirados': primeiro, 'segurados': segurados,
        'passagens': [passagem(a.saida, imagem) for imagem in a.passa],
        'cortes': [round(i / FPS, 1) for i in cortes(prontos)],
    }
    if a.inicio and a.fim:
        resultado['emendas'] = {
            'inicio': round(float(np.abs(quadro_rgb(a.saida, 0) - quadro_rgb(a.inicio)).mean()), 2),
            'fim': round(float(np.abs(quadro_rgb(a.saida, feitos - 1) - quadro_rgb(a.fim)).mean()), 2),
        }
    dizer({'tipo': 'ok', 'resultado': resultado})


if __name__ == '__main__':
    try:
        principal()
    except subprocess.CalledProcessError as erro:
        dizer({'tipo': 'erro', 'erro': {'mensagem': (erro.stderr or b'').decode('utf8', 'replace')[-400:] or str(erro)}})
        sys.exit(1)
    except Exception as erro:  # noqa: BLE001
        dizer({'tipo': 'erro', 'erro': {'mensagem': str(erro)[:400]}})
        sys.exit(1)
