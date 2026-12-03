"""Quanto um vídeo se mexe.

    .claude/skills/apptake/venv/bin/python -I tools/movimento.py <video.mp4> [<video.mp4> …]

Lê o vídeo a 15 quadros por segundo, em cinza e pequeno (180 px de largura), e compara cada quadro
com o anterior:
  - parado  = % do tempo em que a imagem quase não muda (diferença média < 0,4 em 255)
  - cortes  = trocas bruscas de imagem (diferença média > 40)
  - mexe    = diferença média dos quadros que não são corte (quanto se mexe quando se mexe)
"""
import subprocess
import sys

import numpy as np

FPS, W = 15, 180


def quadros(path):
    h = None
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True,
    ).stdout.strip().split(",")
    w0, h0 = int(probe[0]), int(probe[1])
    h = int(round(h0 * W / w0 / 2) * 2)
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={FPS},scale={W}:{h},format=gray", "-f", "rawvideo", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, W).astype(np.float32)


for path in sys.argv[1:]:
    q = quadros(path)
    d = np.abs(np.diff(q, axis=0)).mean(axis=(1, 2))
    cortes = int((d > 40).sum())
    parado = float((d < 0.4).mean() * 100)
    mexe = float(d[d <= 40].mean())
    print(f"{path.split('/')[-3] + '/' + path.split('/')[-1] if path.count('/') > 2 else path}: "
          f"{len(q) / FPS:.0f} s · parado {parado:.0f}% · cortes {cortes} · mexe {mexe:.1f}")
