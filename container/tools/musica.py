"""musica <video|audio> --saida <musica.json>: where a recording already has music in it, a window every quarter second.

(2026-11-29, Cliente A's 5 cuts: "colocou musica num vídeo que já tem musica, agora tem duas musicas tocando") His
recording was an edited video with a song under the voice, and the agent put a bank song over it. The level under the
words does not tell it: a recording on a beach or in the street is as loud there as his. YAMNet (AudioSet's 521 sounds,
`modelos/yamnet.tflite`, run by LiteRT, offline) reads each 0,975 s of sound and says how sure it is that music plays
in it, under the voice too.

Measured (2026-11-29, 16 files, the first 150 s of each; his whole 6:09): the share of windows with music over 0,1
(`MUSICA_JANELA`) was 12% on his recording, 32 to 100% on four of our own renders with a bank song, and 0 to 1% on
eleven raw recordings with no song (rooms, a beach, the street, phones). `projeto conferir` reads the stretches a
piece uses, at `MUSICA_PARTE` (5%) of their windows.

Run by the gateway (engine `musica`) when a piece of the project uses a recording nobody measured yet; it writes
NOTHING but `--saida`. stdout: one line, the share. Exit 1 = the file has no sound or ffmpeg cannot read it; exit 2 =
usage; exit 3 = no model or no LiteRT on this machine (the dev Mac). `musica --conferir`: the image build's check (the
model loads and reads a second of silence as no music).
"""

import json
import os
import subprocess
import sys
import time
import zipfile

import numpy as np

RATE = 16000
MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modelos', 'yamnet.tflite')
# a window every quarter of YAMNet's own (15600 samples = 0,975 s); a long file gets fewer, spread over it
HOP_S = 0.24375
MAX_WINDOWS = 4000
# a window "has music" over this score (the measure above)
MUSICA_JANELA = 0.1


class NoTool(Exception):
    """No model or no LiteRT on this machine."""


def interpreter():
    try:
        from ai_edge_litert.interpreter import Interpreter
    except ImportError as error:
        raise NoTool('sem o LiteRT') from error
    if not os.path.isfile(MODEL):
        raise NoTool('sem o modelo')
    labels = []
    with zipfile.ZipFile(MODEL) as packed:
        for name in packed.namelist():
            if name.endswith('.txt'):
                labels = packed.read(name).decode().splitlines()
    # by its bytes, never its path: LiteRT opens a path with Windows' ANSI calls, so a kit under a user folder with an accent (João)
    # failed "Could not open … The model allocation is null/empty" (the desktop kit's check on Windows, 2026-12-03)
    with open(MODEL, 'rb') as lido:
        modelo = lido.read()
    run = Interpreter(model_content=modelo, num_threads=2)
    run.allocate_tensors()
    return run, labels.index('Music') if 'Music' in labels else 132


def decode(path):
    out = subprocess.run(
        ['ffmpeg', '-v', 'error', '-nostdin', '-i', path, '-vn', '-map', '0:a:0', '-ac', '1', '-ar', str(RATE),
         '-f', 'f32le', '-'],
        capture_output=True,
    )
    if out.returncode != 0:
        raise RuntimeError((out.stderr.decode(errors='replace').strip().splitlines() or ['ffmpeg falhou'])[-1])
    return np.frombuffer(out.stdout, dtype=np.float32)


def scores(audio):
    """[(the window's middle in s, how sure music plays there)], in order."""
    run, music = interpreter()
    entrada = run.get_input_details()[0]
    saida = run.get_output_details()[0]
    size = int(entrada['shape'][-1])
    hop = int(HOP_S * RATE)
    if len(audio) < size:
        audio = np.concatenate([audio, np.zeros(size - len(audio), np.float32)])
    starts = list(range(0, len(audio) - size + 1, hop))
    if len(starts) > MAX_WINDOWS:
        starts = [starts[round(k * (len(starts) - 1) / (MAX_WINDOWS - 1))] for k in range(MAX_WINDOWS)]
    out = []
    for start in starts:
        run.set_tensor(entrada['index'], audio[start:start + size].reshape(entrada['shape']).astype(np.float32))
        run.invoke()
        out.append((round((start + size / 2) / RATE, 2), round(float(run.get_tensor(saida['index']).reshape(-1)[music]), 3)))
    return out


def main(argv):
    if argv[:1] == ['--conferir']:
        try:
            [(_, m)] = scores(np.zeros(15600, np.float32))
        except NoTool as error:
            print(f'musica: {error}', file=sys.stderr)
            return 3
        print(f'musica ok (silêncio: {m:.3f})')
        return 0 if m < MUSICA_JANELA else 1
    if len(argv) != 3 or argv[1] != '--saida' or not argv[2].endswith('.json'):
        print('uso: musica <video|audio> --saida <musica.json>', file=sys.stderr)
        return 2
    entrada, saida = argv[0], argv[2]
    started = time.time()
    try:
        audio = decode(entrada)
        if not len(audio) or not np.any(audio):
            print('musica: o arquivo não tem som', file=sys.stderr)
            return 1
        amostras = scores(audio)
    except NoTool as error:
        print(f'musica: {error}', file=sys.stderr)
        return 3
    except RuntimeError as error:
        print(f'musica: {error}', file=sys.stderr)
        return 1
    with open(saida, 'w', encoding='utf-8') as f:
        json.dump({'segundos': round(len(audio) / RATE, 2), 'janela': 0.975, 'limite': MUSICA_JANELA,
                   'amostras': [[t, m] for t, m in amostras]}, f)
        f.write('\n')
    parte = sum(1 for _, m in amostras if m > MUSICA_JANELA) / max(1, len(amostras))
    print(f'musica: {len(amostras)} janelas, música em {parte * 100:.0f}% · {time.time() - started:.0f} s')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
