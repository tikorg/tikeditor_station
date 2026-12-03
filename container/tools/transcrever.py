"""transcrever <video|audio> <saida.json> [--ate <segundos>] [--por-trechos]: the word times of a recording, on this machine.

Runs inside the order image: faster-whisper with the `turbo` model already downloaded at build
(HF_HUB_OFFLINE=1, nothing leaves the machine). The runner calls it before the agent starts on a
recorded video (step `transcricao`); the agent may call it for an audio the customer attached; the
station's Galeria describer calls it with `--ate 60` (only the first minute of an uploaded video).

Writes:
    { "duracao": 31.2,
      "palavras": [{"w": "Oi,", "s": 0.12, "e": 0.40}, ...],
      "frases":   [{"texto": "...", "s": 0.12, "e": 3.9, "palavras": [...]}, ...] }

--por-trechos (the `cortar` tool): each stretch between two pauses is transcribed alone. Whisper in one go
collapses a retake: of "Segundo a Sales Force… Segundo a Sales Force, com… Segundo a Sales Force, com
recomendações mais relevantes" it wrote only the last, so what was said twice never reached the words. Alone,
each attempt is written (2026-11-01, Cliente A's speech with the retakes put in: 87 → 100 words, every one).

Copied from the apptake skill's scripts/transcribe.py (the WAV is decoded by ffmpeg into numpy,
as there: faster-whisper's own decoder breaks on some PyAV versions), with any input ffmpeg reads.
"""
import json
import os
import subprocess
import sys
import time

# Nothing leaves the machine: that is this tool's own rule, not the image's. The order image sets
# HF_HUB_OFFLINE=1; on the host driver the agent's commands did not get it, and with the model already on
# disk the hub was still asked (2026-11-10: 7 minutes stuck on an IPv6 SYN, the model waiting). Set BEFORE
# the library is imported. A station that has to download the model once says HF_HUB_OFFLINE=0 itself.
os.environ.setdefault('HF_HUB_OFFLINE', '1')

import numpy as np  # noqa: E402

RATE = 16000
# --por-trechos: a pause this long splits two stretches; each stretch keeps this much sound on both sides
PAUSA_ENTRE_TRECHOS = 0.45
FOLGA = 0.12
WINDOW = 0.02
# A sentence whose words last on average less than this was not said: Whisper writing over a sound or the
# silence after the speech (2026-11-07: "Se inscreva no canal." in 0,32 s on the end of round 33's cake, which
# both judges charged; that end alone gives "Tira."). Measured on the 36 reels of marketing/ (voice, music,
# sounds), Cliente A's 2 raw recordings (whole and --por-trechos) and the eval's 1171 sentences: under it only
# phantoms ("Obrigado." 0,02-0,04 s on the last frames ×3, "O que é isso?" 0,06 s); real speech never under
# 0,157 s a word (the reels' fastest, "E sabe com quem ele vai marcar?", 7 words in 1,1 s), the raw recordings
# 0,267. Not caught: a phantom at a normal pace, over music or silence ("E aí" looping on a reel's music at
# 0,11-0,16 s a word; a 62 s clip with no speech written as "Legenda Adriana Zanotto" three times at 0,26).
POR_PALAVRA_MIN = 0.1
# A sentence whose loudest part (the 90th percentile of its 20 ms windows) is under this has no voice under
# it: Whisper wrote it on silence (2026-11-07: a 62 s clip with no sound at all, -91 dB, came out as "Legenda
# Adriana Zanotto" three times; the cake's "Se inscreva no canal." and 3 reels' last words sat on digital
# silence too). Measured (the same files as `POR_PALAVRA_MIN`, 1611 sentences): real speech never under -26,8
# dB; 10 of the 20 phantoms at -120. Not caught: a phantom over music or room noise (the reels' "E aí" at
# -28 to -47 dB, 13 to 32 dB under the video's other sentences: a rule on that would also drop a second voice
# far from the microphone, so the owner chose silence only).
SILENCIO_DB = -60


def levels(audio):
    """The sound's level in dB per `WINDOW`."""
    n = int(RATE * WINDOW)
    count = len(audio) // n
    frames = audio[: count * n].reshape(count, n)
    return 10 * np.log10(np.mean(frames * frames, axis=1) + 1e-12)


def stretches(audio):
    """The stretches of speech as clip_timestamps [start, end, start, end…], by the sound: the same quiet line as `cortar`."""
    db = levels(audio)
    count = len(db)
    if not count:
        return []
    ordered = np.sort(db)
    speech = ordered[int(count * 0.9)]
    floor = ordered[int(count * 0.1)]
    quiet = max(floor + 6, speech - 28)
    clips, start, last = [], None, None
    for i, level in enumerate(db):
        if level < quiet:
            continue
        if start is None:
            start = i
        elif (i - last) * WINDOW >= PAUSA_ENTRE_TRECHOS:
            clips.append((start, last))
            start = i
        last = i
    if start is not None:
        clips.append((start, last))
    total = len(audio) / RATE
    out = []
    for first, final in clips:
        if (final - first) * WINDOW >= 0.1:
            out += [round(max(0, first * WINDOW - FOLGA), 3), round(min(total, (final + 1) * WINDOW + FOLGA), 3)]
    return out


def said(frases, audio):
    """The sentences somebody said: none whose words come faster than `POR_PALAVRA_MIN` each, none on silence."""
    db = levels(audio)

    def loudest(f):
        part = db[int(f['s'] / WINDOW):max(int(f['s'] / WINDOW) + 1, int(f['e'] / WINDOW))]
        return float(np.percentile(part, 90)) if len(part) else 0.0

    return [f for f in frases
            if (f['e'] - f['s']) / max(1, len(f['palavras'])) >= POR_PALAVRA_MIN and loudest(f) >= SILENCIO_DB]


def silent(source):
    """The file's length in seconds when it has NO audio stream; None when it has one (or cannot be read here)."""
    try:
        probe = subprocess.run(
            ['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type:format=duration', '-of', 'json', source],
            capture_output=True,
            check=True,
        )
        data = json.loads(probe.stdout)
    except (OSError, subprocess.CalledProcessError, ValueError):
        return None
    streams = data.get('streams') or []
    if not streams or any(stream.get('codec_type') == 'audio' for stream in streams):
        return None
    try:
        return max(0.0, float(data.get('format', {}).get('duration') or 0))
    except (TypeError, ValueError):
        return 0.0


# The languages the product speaks (2026-11-15: pt-BR, es, en). The recording's own language is heard among
# them; `TIK_IDIOMA` (the account's, from the runner: `pt`, `es` or `en`) is what it falls back on. Until then
# every recording was transcribed as Portuguese, and a Spanish one came out as Portuguese words.
IDIOMAS = ('pt', 'es', 'en')
# Another language than the account's only when Whisper is this sure of it (of every language it knows): a
# short or noisy Portuguese recording is often heard as Galician or Spanish with a low probability, and the
# account's language wins then.
OUTRO_IDIOMA_MIN = 0.5


def pick_language(probs, fallback):
    """The language to transcribe in: the most likely of IDIOMAS, the account's (`fallback`) unless another
    is clearly ahead. `probs`: Whisper's [(code, probability), …] over every language."""
    ours = {code: float(p) for code, p in probs or [] if code in IDIOMAS}
    if not ours:
        return fallback
    best = max(ours, key=ours.get)
    if best != fallback and ours[best] < OUTRO_IDIOMA_MIN:
        return fallback
    return best


def main():
    args = sys.argv[1:]
    until = None
    if '--ate' in args:
        at = args.index('--ate')
        try:
            until = float(args[at + 1])
        except (IndexError, ValueError):
            until = -1
        del args[at:at + 2]
    by_stretch = '--por-trechos' in args
    if by_stretch:
        args.remove('--por-trechos')
    if len(args) != 2 or (until is not None and until <= 0):
        print('uso: transcrever <video|audio> <saida.json> [--ate <segundos>] [--por-trechos]', file=sys.stderr)
        return 2
    source, out = args
    if not os.path.exists(source):
        print(f'transcrever: o arquivo não existe: {source}', file=sys.stderr)
        return 2
    fallback = os.environ.get('TIK_IDIOMA', 'pt')
    fallback = fallback if fallback in IDIOMAS else 'pt'
    # a recording with no sound at all (a silent screen recording) is a valid input: nothing was said,
    # so the transcription is empty, with the recording's own length (2026-11-11: it used to end the
    # order with ffmpeg's traceback)
    seconds = silent(source)
    if seconds is not None:
        seconds = min(seconds, until) if until else seconds
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            json.dump({'duracao': round(seconds, 3), 'palavras': [], 'frases': []}, f, ensure_ascii=False, indent=1)
        print(f'transcrever: {out} · a gravação não tem som (nenhuma fala): 0 palavras · {seconds:.1f} s')
        return 0
    decoded = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', source, '-vn', *(['-t', str(until)] if until else []),
         '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'],
        capture_output=True,
    )
    if decoded.returncode != 0:
        reason = (decoded.stderr.decode('utf-8', 'replace').strip().splitlines() or ['sem motivo'])[-1][:200]
        print(f'transcrever: não deu para ler o som de {os.path.basename(source)} ({reason})', file=sys.stderr)
        return 1
    pcm = decoded.stdout
    audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0

    from faster_whisper import WhisperModel

    # by stretch runs in the job's container, 2 CPUs: more threads only spin (a third of the time went to sys)
    try:
        model = WhisperModel('turbo', device='cpu', compute_type='int8', **({'cpu_threads': 2} if by_stretch else {}))
    except Exception as error:  # the model is not on this machine (offline: it is never fetched here)
        sys.exit('transcrever: o modelo de fala não está nesta máquina, e ela não baixa nada durante um pedido '
                 f'({type(error).__name__}). Isto é da estação, não do seu trabalho: siga sem a transcrição nova '
                 'e diga na resposta o que ficou sem fazer. (Operador: HF_HUB_OFFLINE=0 uma vez, com o HF_HOME da '
                 'estação, baixa o faster-whisper turbo.)')
    # the recording's own language among ours (one pass of the encoder on its first 30 s)
    try:
        _, _, probs = model.detect_language(audio=audio)
        lang = pick_language(probs, fallback)
    except Exception:  # an older library, or a sound it cannot read: the account's
        lang = fallback
    options = {}
    if by_stretch:
        clips = stretches(audio)
        # one encoder pass per stretch costs ~10 s of 2 CPUs (Whisper pads each to 30 s): no beam, no second temperature
        options = {'condition_on_previous_text': False, 'beam_size': 1, 'temperature': 0, **({'clip_timestamps': clips} if clips else {})}
    segments, _ = model.transcribe(audio, language=lang, word_timestamps=True, vad_filter=False, **options)
    frases = []
    told = time.monotonic()
    for segment in segments:
        # a long recording never looks stopped: the agent's shell sees a line now and then
        if by_stretch and time.monotonic() - told > 20:
            told = time.monotonic()
            print(f'transcrevendo… {segment.end / max(1, len(audio) / RATE) * 100:.0f}%', flush=True)
        words = [{'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)} for w in segment.words]
        words = [w for w in words if w['w']]
        frases.append({'texto': segment.text.strip(), 's': round(segment.start, 3), 'e': round(segment.end, 3), 'palavras': words})
    frases = said(frases, audio)
    palavras = [w for f in frases for w in f['palavras']]
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump({'duracao': round(len(audio) / RATE, 3), 'palavras': palavras, 'frases': frases}, f, ensure_ascii=False, indent=1)
    print(f'transcrever: {out} · {len(palavras)} palavras · {len(audio) / RATE:.1f} s · idioma {lang}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
