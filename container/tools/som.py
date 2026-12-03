"""som <video|audio>: the sound of a customer's recording, cleaned when it has echo or noise.

Runs inside the order image, offline (like `transcrever`). The runner calls it on the recorded video
before the agent starts (step `transcricao`, after the words); each template's `gravado.mjs` calls it
again on every recording it prepares (a cache hit for that one; a VSL's other parts are measured
there). The transcription stays on the original: the clean voice has its exact length and clock.

1. The voice is scored with DNSMOS P.835 (Microsoft's DNS Challenge, `modelos/`, onnxruntime): OVRL
   from 1 to 5, on the recording brought to -16 LUFS (ffmpeg's loudnorm, one pass), 16 kHz mono, in
   9.01 s windows a second apart (a shorter recording is repeated to fill one; a long one gives 20
   spread over it: on the station's box a window takes ~0.4 s, the filter ~0.5 s per second of sound).
2. OVRL >= 3.0 (`GOOD`): it stays as it came. The filter costs a good recording ~0.15 (Cliente A's
   3.30 → 3.14, which he heard as unchanged). Below: deep-filter (DeepFilterNet 3, 48 kHz, its delay
   compensated) on the recording's channels (at most 2: stereo filtered then mixed scored 2.65 on Dr
   Cliente C's, mono first 2.53), mixed to mono, padded or cut to the recording's exact sample count.
3. The clean voice is scored the same way and kept only when it gains >= 0.2 (`GAIN`). Measured
   2026-10-29: Cliente C's room 1.08 → 2.65; the good recording with synthetic rooms (RT60 0.3–1.0 s)
   and noise (SNR 5–20 dB), every case under 3.0 gained 0.28 to 1.8.

Writes `<the recording's folder>/som/<sha256, 16>.json` (the verdict) and, when cleaned, `.wav` (mono
48 kHz PCM, the recording's length). The same recording again = the verdict already written.

stdout: one JSON line {"limpo", "usar", "nota", "notaLimpa", "mensagem"}; `usar` = the clean .wav
(absolute) or null. A missing scorer or filter never fails anything: "fica como veio (sem o …)",
`limpo: false`, nothing written (a machine with the tools measures it again), exit 0. Exit 1 = no sound in the file or ffmpeg cannot read it (the line still
printed); exit 2 = usage. `som --conferir`: the image build's check (the model loads, the filter runs).
"""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np

GOOD = 3.0
GAIN = 0.2
RATE = 48000
SCORE_RATE = 16000
WINDOW = int(9.01 * SCORE_RATE)
MAX_WINDOWS = 20
MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modelos', 'dnsmos_sig_bak_ovr.onnx')
# DNSMOS P.835's own mapping of the raw OVRL (dnsmos_local.py, non-personalized)
OVRL = np.poly1d([-0.06766283, 1.11546468, 0.04602535])

_session = None


class NoTool(Exception):
    """The scorer or the filter is not on this machine (the dev Mac): the recording stays as it came."""


def ffmpeg(args, stdin=None):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', *args], input=stdin, capture_output=True)
    if out.returncode != 0:
        raise RuntimeError((out.stderr.decode(errors='replace').strip().splitlines() or ['ffmpeg falhou'])[-1])
    return out.stdout


def channels(path):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', path],
        capture_output=True, text=True,
    )
    try:
        return int(out.stdout.strip().splitlines()[0])
    except (IndexError, ValueError):
        return 0


def decode(path, rate, count, extra=()):
    """The first audio stream as float32 samples (rate, `count` channels interleaved)."""
    raw = ffmpeg(['-i', path, '-vn', '-map', '0:a:0', *extra, '-ac', str(count), '-ar', str(rate), '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype=np.float32)


def score(path):
    """DNSMOS P.835 OVRL of a file's voice (1 to 5)."""
    global _session
    if _session is None:
        try:
            import onnxruntime as ort
        except ImportError as error:
            raise NoTool('sem o medidor') from error
        if not os.path.isfile(MODEL):
            raise NoTool('sem o modelo do medidor')
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 1
        _session = ort.InferenceSession(MODEL, options, providers=['CPUExecutionProvider'])
    audio = decode(path, SCORE_RATE, 1, ['-af', 'loudnorm=I=-16:TP=-1.5:LRA=11'])
    if not len(audio):
        raise RuntimeError('o som saiu vazio')
    while len(audio) < WINDOW:
        audio = np.concatenate([audio, audio])
    hops = int(len(audio) / SCORE_RATE - 9.01) + 1
    starts = [i * SCORE_RATE for i in range(hops)]
    if len(starts) > MAX_WINDOWS:
        starts = [starts[round(k * (len(starts) - 1) / (MAX_WINDOWS - 1))] for k in range(MAX_WINDOWS)]
    raw = []
    for start in starts:
        segment = audio[start:start + WINDOW]
        if len(segment) < WINDOW:
            break
        raw.append(_session.run(None, {'input_1': segment[None, :].astype(np.float32)})[0][0][2])
    return float(OVRL(np.mean(raw)))


def deep_filter():
    found = os.environ.get('TIK_DEEP_FILTER') or shutil.which('deep-filter')
    if not found or not os.access(found, os.X_OK):
        raise NoTool('sem o filtro')
    return found


def clean(source, target, tmp):
    """The recording's voice without its echo and noise → `target` (mono wav, the same samples)."""
    count = min(2, max(1, channels(source)))
    original = decode(source, RATE, count)
    frames = len(original) // count
    noisy = os.path.join(tmp, 'voz.wav')
    ffmpeg(['-f', 'f32le', '-ar', str(RATE), '-ac', str(count), '-i', '-', '-c:a', 'pcm_s16le', noisy], original.tobytes())
    out = os.path.join(tmp, 'limpo')
    done = subprocess.run([deep_filter(), '--compensate-delay', '-o', out, noisy], capture_output=True, text=True)
    filtered = os.path.join(out, 'voz.wav')
    if done.returncode != 0 or not os.path.isfile(filtered):
        raise RuntimeError((done.stderr.strip().splitlines() or ['o filtro falhou'])[-1])
    voice = decode(filtered, RATE, count).reshape(-1, count).mean(axis=1)
    # the filter's delay compensation drops its own tail (1440 samples at 48 kHz): same clock, padded back
    voice = voice[:frames] if len(voice) >= frames else np.concatenate([voice, np.zeros(frames - len(voice), np.float32)])
    ffmpeg(['-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', target], voice.astype(np.float32).tobytes())


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as source:
        for chunk in iter(lambda: source.read(1 << 20), b''):
            digest.update(chunk)
    return digest.hexdigest()[:16]


def grade(value):
    return f'{value:.1f}'.replace('.', ',')


def verdict(source):
    """Measures (and cleans) one recording; the dict the line prints."""
    folder = os.path.join(os.path.dirname(os.path.abspath(source)), 'som')
    key = sha256(source)
    saved = os.path.join(folder, key + '.json')
    wav = os.path.join(folder, key + '.wav')
    if os.path.isfile(saved):
        with open(saved, encoding='utf-8') as f:
            known = json.load(f)
        if not known.get('limpo') or os.path.isfile(known.get('usar') or ''):
            return known

    result = {'limpo': False, 'usar': None, 'nota': None, 'notaLimpa': None}
    try:
        result['nota'] = round(score(source), 2)
        if result['nota'] >= GOOD:
            result['mensagem'] = f'som: a gravação está boa (nota {grade(result["nota"])} de 5): fica como veio.'
        else:
            os.makedirs(folder, exist_ok=True)
            with tempfile.TemporaryDirectory(dir=folder) as tmp:
                candidate = os.path.join(tmp, 'limpo.wav')
                clean(source, candidate, tmp)
                result['notaLimpa'] = round(score(candidate), 2)
                if result['notaLimpa'] >= result['nota'] + GAIN:
                    os.replace(candidate, wav)
                    result.update(limpo=True, usar=wav)
            if result['limpo']:
                result['mensagem'] = (
                    f'som: a gravação tinha eco ou ruído (nota {grade(result["nota"])} de 5) e foi limpa '
                    f'(nota {grade(result["notaLimpa"])}); o vídeo usa o som limpo. Diga ao cliente na '
                    'resposta: "Reduzi o eco e o ruído da sua gravação."'
                )
            else:
                result['mensagem'] = (
                    f'som: a gravação tem eco ou ruído (nota {grade(result["nota"])} de 5), mas a limpeza '
                    f'não melhorou (nota {grade(result["notaLimpa"])}): fica como veio.'
                )
    except NoTool as missing:
        # nothing written: a machine with the tools measures it again
        result['mensagem'] = f'som: o som da gravação fica como veio ({missing}).'
        return result
    os.makedirs(folder, exist_ok=True)
    partial = saved + '.parcial'
    with open(partial, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False)
    os.replace(partial, saved)
    return result


def check():
    """The image build: the model scores a tone and the filter cleans a second of noise."""
    with tempfile.TemporaryDirectory() as tmp:
        tone = os.path.join(tmp, 'tom.wav')
        ffmpeg(['-f', 'lavfi', '-i', 'sine=f=220:sample_rate=48000:duration=2', '-af', 'volume=0.3', tone])
        value = score(tone)
        clean(tone, os.path.join(tmp, 'limpo.wav'), tmp)
    print(f'som: o medidor e o filtro rodam (tom: nota {grade(value)})')
    return 0


def main(args):
    if args == ['--conferir']:
        return check()
    if len(args) != 1:
        print('uso: som <vídeo|áudio>', file=sys.stderr)
        return 2
    source = args[0]
    if not os.path.isfile(source):
        print(f'som: o arquivo não existe: {source}', file=sys.stderr)
        return 2
    if not channels(source):
        print(json.dumps({'limpo': False, 'usar': None, 'nota': None, 'notaLimpa': None,
                          'mensagem': 'som: o arquivo não tem som.'}, ensure_ascii=False))
        return 1
    try:
        result = verdict(source)
    except (RuntimeError, OSError) as error:
        print(json.dumps({'limpo': False, 'usar': None, 'nota': None, 'notaLimpa': None,
                          'mensagem': f'som: não consegui ler o som ({str(error)[:200]}): fica como veio.'},
                         ensure_ascii=False))
        return 1
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
