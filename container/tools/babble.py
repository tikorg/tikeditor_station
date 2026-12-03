"""The murmur of a character talking inside a scene: a voice with no word you can make out.

  babble <fala.mp3|.wav|.mp4> <saida.mp3> [--segundos 4.4] [--volume -27]

A station tool since 2026-11-11 (WP3c; it was `babble.py` in the Selfie template, the same sound). A
character who talks inside the film NEVER gets real words: they compete with the narration. The murmur
is made from a real spoken sentence, any one of the project (a sentence the `voz` tool made, a stretch of
the customer's recording: for a man, a man's voice): cut into 100 ms grains, each grain played backwards
and the grains shuffled inside small groups, which keeps the timbre and the rhythm of speech and destroys
the words; then sped up, filtered like a call's audio (300 Hz – 3.4 kHz) and levelled under the narration
(-27 LUFS; a narration is mixed at about -22).

The result is an audio file: `projeto midia por <saida.mp3>` makes it a media, and it plays as a block of
sound only in the window in which the character talks (`projeto musica por --midia <id> --em … --ate …`).
deps: numpy, ffmpeg. Exit 2 with one line when the source has no voice.
"""
import argparse
import os
import subprocess
import sys

import numpy as np

RATE, GRAIN, FADE, GROUP = 44100, 0.10, 0.012, 3
SPEED, PITCH = 1.3, 1.07  # how much faster; how much higher (1.07 ≈ one semitone)

ap = argparse.ArgumentParser(prog='babble')
ap.add_argument('fonte')
ap.add_argument('saida')
ap.add_argument('--segundos', type=float, default=4.4)
ap.add_argument('--volume', type=float, default=-27.0, help='LUFS')
a = ap.parse_args()


def fail(message):
    sys.stderr.write(f'babble: {message}\n')
    sys.exit(2)


if not os.path.isfile(a.fonte):
    fail(f'não há o arquivo {a.fonte} (uma fala de verdade: uma frase feita com voz, um trecho da gravação)')
if not 1 <= a.segundos <= 30:
    fail('--segundos vai de 1 a 30')

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.fonte, '-vn', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True)
if raw.returncode != 0:
    fail(f'não li o som de {a.fonte}: {raw.stderr.decode()[-200:].strip()}')
voice = np.frombuffer(raw.stdout, dtype=np.float32)
loud = np.where(np.abs(voice) > 0.02)[0]
if len(loud) < RATE:
    fail(f'{a.fonte} tem menos de 1 s de voz: passe uma fala de verdade (uma frase inteira)')
voice = voice[loud[0]:loud[-1]]

n, fade = int(GRAIN * RATE), int(FADE * RATE)
window = np.ones(n, dtype=np.float32)
window[:fade] = np.sin(np.linspace(0, np.pi / 2, fade)) ** 2
window[-fade:] = window[:fade][::-1]


def scramble(seed):
    rng = np.random.default_rng(seed)
    grains = [voice[i:i + n][::-1] * window for i in range(0, len(voice) - n, n - fade)]
    order = []
    for start in range(0, len(grains), GROUP):
        order += list(start + rng.permutation(min(GROUP, len(grains) - start)))
    out = np.zeros((n - fade) * len(grains) + fade, dtype=np.float32)
    for k, index in enumerate(order):
        out[k * (n - fade):k * (n - fade) + n] += grains[index]
    return out


# enough material for the window after the speed-up: the sentence scrambled as many different ways as it takes
need = int(a.segundos * SPEED * RATE) + RATE
parts, seed = [], 7
while sum(len(p) for p in parts) < need and seed < 7 + 4 * 64:
    parts.append(scramble(seed))
    seed += 4
murmur = np.concatenate(parts)
call = 'highpass=f=300,lowpass=f=3400,acompressor=threshold=-20dB:ratio=3:attack=5:release=80'
shape = f'asetrate={RATE * PITCH:.0f},aresample={RATE},atempo={SPEED / PITCH:.4f},{call},atrim=0:{a.segundos},afade=t=in:d=0.05,afade=t=out:st={a.segundos - 0.15}:d=0.15'
measured = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-af', f'{shape},ebur128', '-f', 'null', '-'], input=murmur.tobytes(), capture_output=True).stderr.decode()
loudness = float([line for line in measured.splitlines() if 'I:' in line][-1].split('I:')[1].split('LUFS')[0])
os.makedirs(os.path.dirname(os.path.abspath(a.saida)), exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-af', f'{shape},volume={a.volume - loudness:.2f}dB', '-b:a', '192k', a.saida], input=murmur.tobytes(), check=True)
print(f'{a.saida}: {a.segundos} s, {loudness:.1f} → {a.volume} LUFS. Agora: projeto midia por {a.saida}')
