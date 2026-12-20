# The dubbing of a recording into another language (`dublar`, CONTRATO_PEDIDOS 188), inside the sandbox: the
# station never decodes a customer's file. The gateway runs it through the executor, like `midia.py`; it reads
# and writes only its run folder. One JSON line on stdout: {"tipo": "ok", "resultado": …} or {"tipo": "erro", …}.
#
#   python3 dublagem.py fatos --spec fatos.json
#   python3 dublagem.py vozes --spec vozes.json
#   python3 dublagem.py som --spec som.json
#   python3 dublagem.py janelas --spec janelas.json
#   python3 dublagem.py juntar --spec juntar.json
#
# `vozes`: each sentence's take (the new language, one take per sentence) fitted to its seconds, with the rules
# of the 12-17 dub of Cliente A (its `montar.py`, heard and approved):
# the take's real speech is where its level passes the take's peak −32 dB (10 ms windows: the provider's own
# word times are ~0,1 s early); it starts where the original sentence started; a speech longer than `cabe`
# is sped up to fit (past `VELOCIDADE_MAX`: refused, the sentence named, nothing written); one that ends
# well before the original's end is slowed down, at most to `DEVAGAR_MIN` (Spanish lasts about as long as
# Portuguese, and a dub that ends early leaves the mouth moving in silence); rubberband with the pitch kept;
# 15 ms fades; never past the end of the stretch the piece shows (a cut is a wall). Each fitted piece is
# written as `pecas/<id>.wav`, and all of them, one after the other with a second of silence between, as
# `conferir.mp3`: the cloud hears that ONE file and each word falls in its own take (never in the next one's,
# as when a whole track is heard).
#
# `som` (194): the new voice of one window alone, for a window whose picture was cut on another machine (the
# account's agent's): the same sum `janelas` writes next to its own.
#
# `janelas`: what goes to the lipsync, per window: the original's picture AND sound (the lipsync refuses a
# video with no sound), on whole frames at the copy's rate and size (`janelas/<id>.mp4`), and the new voice of
# the same seconds (`janelas/<id>.wav`).
#
# `juntar`: the new recording, on the ORIGINAL's clock (the recorte of the render's technique,
# `src/runner/recorte_do_render.ts`: each stretch encoded from its own second with its frames at their own
# seconds, joined by the concat demuxer with `inpoint`/`duration` up to the next, so nothing moves and a
# frame between two stretches is the last one before). Only the stretches the piece shows are encoded: a
# 12-minute recording whose piece shows 40 s is 40 s of video. The lipsync's windows replace the original's
# frames on their seconds (each window's frame count checked against what was sent). The sound: the
# original's, silent from just before each run of speech to just after it, plus the new voice; the
# whole length of the original, so a trecho of the copy reads the same seconds as before.

import argparse
import json
import os
import subprocess
import sys

import numpy as np

SR = 48000
# a take is sped up to fit its seconds up to this; past it the sentence must be shorter
VELOCIDADE_MAX = 1.18
DEVAGAR_MIN = 0.88
NIVEL_DB = 32
FADE_S = 0.015
BORDA_S = 0.25
ENTRE_TAKES_S = 1.0
# the original's sound goes quiet this much before a run of speech and after it, and two runs closer than
# JUNTAR_MUDO are one (no ambience pumping in a short breath)
MUDO_ANTES_S = 0.15
MUDO_DEPOIS_S = 0.2
JUNTAR_MUDO_S = 2.0
FPS_MAX = 30
LADO_MAX = 1080
# the x264 of every part: the same settings, so the parts join with `-c copy`
X264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-profile:v', 'high', '-bf', '0', '-g', '30',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']
HDR = ('arib-std-b67', 'smpte2084')


def ok(resultado):
    print(json.dumps({'tipo': 'ok', 'resultado': resultado}))


def erro(codigo, mensagem):
    print(json.dumps({'tipo': 'erro', 'erro': {'codigo': codigo, 'mensagem': mensagem[:2000]}}))
    sys.exit(0)


def ff(args, entrada=None):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *args], input=entrada, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.decode('utf8', 'replace')[-800:])
    return r.stdout


def sonda(arquivo):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', arquivo],
                       capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f'ffprobe: {r.stderr[-300:]}')
    return json.loads(r.stdout)


def fatos(arquivo):
    """The video's facts: its rate, upright size, colour, whether it has sound, its frames' first second."""
    d = sonda(arquivo)
    v = next((s for s in d['streams'] if s.get('codec_type') == 'video'), None)
    if not v:
        raise RuntimeError(f'{arquivo}: sem imagem')
    num, den = (v.get('avg_frame_rate') or v.get('r_frame_rate') or '30/1').split('/')
    fps = float(num) / float(den or 1) if float(den or 1) else 30.0
    w, h = int(v['width']), int(v['height'])
    rot = 0
    for side in v.get('side_data_list', []) or []:
        if 'rotation' in side:
            rot = int(side['rotation'])
    rot = int(v.get('tags', {}).get('rotate', rot) or rot)
    if abs(rot) % 180 == 90:
        w, h = h, w
    return {
        'fps': fps,
        'largura': w,
        'altura': h,
        'hdr': v.get('color_transfer') in HDR,
        'som': any(s.get('codec_type') == 'audio' for s in d['streams']),
        'quadros': int(v.get('nb_frames') or 0),
        'duracao': float(d['format'].get('duration') or v.get('duration') or 0),
        'inicio': float(v.get('start_time') or 0),
    }


def taxa(f):
    return FPS_MAX if f['fps'] > FPS_MAX + 0.5 else round(f['fps'], 3)


def tamanho(f):
    """The copy's size: the shorter side at most 1080, the shape kept, even sides."""
    w, h = f['largura'], f['altura']
    k = min(1.0, LADO_MAX / min(w, h))
    return (max(2, int(round(w * k / 2)) * 2), max(2, int(round(h * k / 2)) * 2))


def filtro_de_cor(f):
    # an HDR phone video becomes the SDR every piece is drawn in (the lipsync gets the same picture)
    if f['hdr']:
        return ('zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,'
                'zscale=t=bt709:m=bt709:r=tv,format=yuv420p')
    return 'format=yuv420p'


def ler_audio(arquivo, de=None, dura=None):
    args = []
    if de is not None:
        args += ['-ss', f'{de:.6f}']
    if dura is not None:
        args += ['-t', f'{dura:.6f}']
    out = ff([*args, '-i', arquivo, '-map', '0:a:0', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(out, dtype=np.float32).copy()


def gravar_wav(arquivo, x):
    os.makedirs(os.path.dirname(arquivo) or '.', exist_ok=True)
    ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', arquivo],
       entrada=np.clip(x, -1, 1).astype(np.float32).tobytes())


def rms(x, h=int(0.01 * SR)):
    n = max(1, len(x) // h)
    x = np.pad(x, (0, max(0, n * h - len(x))))
    return np.sqrt((x[: n * h].reshape(n, h) ** 2).mean(1) + 1e-12)


def tempo(x, r):
    out = ff(['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af',
              f'rubberband=tempo={r:.4f}:pitchq=quality:transients=smooth:window=standard', '-f', 'f32le', '-'],
             entrada=x.astype(np.float32).tobytes())
    return np.frombuffer(out, dtype=np.float32).copy()


def fades(x):
    f = min(int(FADE_S * SR), len(x) // 2)
    if f > 0:
        x[:f] *= np.linspace(0, 1, f)
        x[-f:] *= np.linspace(1, 0, f)
    return x


# ---------- vozes ----------

def encaixe(fala, cabe, original):
    """The take's speed: sped up only when it does not fit, slowed when it ends well before the original."""
    if fala > cabe:
        return fala / cabe
    if fala < 0.93 * original:
        return max(DEVAGAR_MIN, fala / min(original * 0.97, cabe))
    return 1.0


def vozes(spec):
    longas, feitas, conferir = [], [], []
    pos = 0.0
    pecas = {}
    for fr in spec['frases']:
        audio = ler_audio(fr['audio'])
        if not len(audio):
            erro('voz_vazia', f"{fr['id']}: a voz veio vazia")
        e = 20 * np.log10(rms(audio))
        voz = np.where(e > e.max() - NIVEL_DB)[0]
        if not len(voz):
            erro('voz_vazia', f"{fr['id']}: a voz veio sem som")
        fs, fe = voz[0] * 0.01, (voz[-1] + 1) * 0.01
        fala = fe - fs
        r = encaixe(fala, fr['cabe'], fr['ate'] - fr['de'])
        if r > VELOCIDADE_MAX + 1e-6:
            longas.append({'id': fr['id'], 'fala': round(fala, 2), 'cabe': round(fr['cabe'], 2),
                           'velocidade': round(r, 2)})
            continue
        ini = max(0.0, fs - BORDA_S)
        fim = min(len(audio) / SR, fe + BORDA_S)
        peca = audio[int(ini * SR):int(fim * SR)].copy()
        if abs(r - 1) > 1e-3:
            peca = tempo(peca, r)
        # where it plays on the original's clock: the speech on the original sentence's start
        comeco = fr['de'] - (fs - ini) / r
        # never before the stretch the piece shows, nor past its end (a cut is a wall)
        antes = max(0.0, fr['inicio_do_estirao'] - comeco)
        if antes > 0:
            peca = peca[int(antes * SR):]
            comeco += antes
        depois = comeco + len(peca) / SR - fr['fim_do_estirao']
        if depois > 0:
            peca = peca[: max(0, len(peca) - int(depois * SR))]
        peca = fades(peca)
        pecas[fr['id']] = peca
        feitas.append({'id': fr['id'], 'inicio': round(comeco, 4), 'segundos': round(len(peca) / SR, 4),
                       'fala': round(fala / r, 3), 'velocidade': round(r, 3),
                       'conferir': [round(pos, 4), round(pos + len(peca) / SR, 4)],
                       'arquivo': f"pecas/{fr['id']}.wav"})
        conferir += [peca, np.zeros(int(ENTRE_TAKES_S * SR), dtype=np.float32)]
        pos += len(peca) / SR + ENTRE_TAKES_S
    if longas:
        return ok({'longas': longas, 'frases': []})
    for fr in feitas:
        gravar_wav(fr['arquivo'], pecas[fr['id']])
    # the cloud hears an mp3 (what `transcrever` sends); its encoder's ~30 ms of delay is far inside a take
    gravar_wav('conferir.wav', np.concatenate(conferir) if conferir else np.zeros(SR, dtype=np.float32))
    ff(['-i', 'conferir.wav', '-c:a', 'libmp3lame', '-b:a', '128k', 'conferir.mp3'])
    os.remove('conferir.wav')
    ok({'longas': [], 'frases': feitas, 'conferir': 'conferir.mp3'})


def voz_em(frases, de, ate):
    """The new voice from `de` to `ate` of the original's clock (the fitted pieces placed, summed)."""
    x = np.zeros(max(1, int(round((ate - de) * SR))), dtype=np.float32)
    for fr in frases:
        a = int(round((fr['inicio'] - de) * SR))
        peca = ler_audio(fr['arquivo']) if 'dados' not in fr else fr['dados']
        b = a + len(peca)
        if b <= 0 or a >= len(x):
            continue
        x[max(0, a):min(len(x), b)] += peca[max(0, -a):max(0, -a) + min(len(x), b) - max(0, a)]
    return x


def som(spec):
    """The new voice of `segundos` from `de` of the original's clock, one wav."""
    gravar_wav(spec['saida'], voz_em(spec['frases'], spec['de'], spec['de'] + spec['segundos']))
    ok({'arquivo': spec['saida'], 'segundos': spec['segundos']})


# ---------- fatos ----------

def fatos_do_video(spec):
    """What the gateway needs before it cuts the windows: the copy's rate and size, the length, whether it has sound."""
    f = fatos(spec['video'])
    w, h = tamanho(f)
    ok({'fps': taxa(f), 'duracao': round(f['duracao'], 3), 'largura': w, 'altura': h, 'som': f['som']})


# ---------- janelas ----------

def janelas(spec):
    f = fatos(spec['video'])
    if not f['som']:
        erro('sem_som', 'a gravação não tem som: o lipsync recusa um vídeo sem som')
    w, h = tamanho(f)
    fps = taxa(f)
    for fr in spec['frases']:
        fr['dados'] = ler_audio(fr['arquivo'])
    out = []
    os.makedirs('janelas', exist_ok=True)
    for j in spec['janelas']:
        n = int(round((j['ate'] - j['de']) * fps))
        video = f"janelas/{j['id']}.mp4"
        ff(['-ss', f"{j['de']:.6f}", '-i', spec['video'], '-map', '0:v:0', '-map', '0:a:0', '-dn', '-sn',
            '-vf', f"fps={fps},scale={w}:{h}:flags=bicubic,{filtro_de_cor(f)}", '-frames:v', str(n),
            *X264, '-c:a', 'aac', '-b:a', '192k', '-ar', str(SR), '-t', f"{n / fps:.6f}",
            '-movflags', '+faststart', '-map_metadata', '-1', '-write_tmcd', '0', video])
        audio = f"janelas/{j['id']}.wav"
        gravar_wav(audio, voz_em(spec['frases'], j['de'], j['de'] + n / fps))
        feito = fatos(video)
        out.append({'id': j['id'], 'video': video, 'audio': audio, 'quadros': feito['quadros'] or n,
                    'segundos': round(n / fps, 4), 'de': j['de'], 'ate': round(j['de'] + n / fps, 4)})
    ok({'janelas': out, 'fps': fps, 'largura': w, 'altura': h})


# ---------- juntar ----------

def parte(entrada, saida, de, dura, w, h, cor, fps, de_onde=0.0):
    """One part on the original's clock: `de_onde` is where it is read from in `entrada`, `de` where it goes."""
    ff(['-ss', f'{de_onde:.6f}', '-t', f'{dura:.6f}', '-i', entrada, '-map', '0:v:0', '-an', '-sn', '-dn',
        '-vf', f'setpts=PTS-STARTPTS+{de:.6f}/TB,fps={fps},scale={w}:{h}:flags=bicubic,{cor}',
        '-fps_mode', 'passthrough', '-enc_time_base:v', 'demux', *X264, '-f', 'matroska', saida])


def mudos(frases):
    """The seconds where the original's sound goes quiet: each run of speech, two close runs as one."""
    out = []
    for fr in sorted(frases, key=lambda x: x['de']):
        a, b = fr['de'] - MUDO_ANTES_S, fr['ate'] + MUDO_DEPOIS_S
        if out and a - out[-1][1] < JUNTAR_MUDO_S:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


def juntar(spec):
    f = fatos(spec['video'])
    w, h = tamanho(f)
    fps = taxa(f)
    cor = filtro_de_cor(f)
    lips = sorted(spec['lipsync'], key=lambda x: x['de'])
    for j in lips:
        lf = fatos(j['arquivo'])
        if lf['quadros'] and lf['quadros'] != j['quadros']:
            erro('lipsync_quadros', f"a volta do lipsync de {j['de']:.2f} s tem {lf['quadros']} quadros, "
                                    f"e foram mandados {j['quadros']}")
    os.makedirs('partes', exist_ok=True)
    partes = []
    # each stretch, with the lipsync's windows inside it in their place
    for k, (a, b) in enumerate(spec['estiroes']):
        cortes = [(a, b, None)]
        for j in lips:
            novos = []
            for (x, y, fonte) in cortes:
                if fonte is None and j['de'] < y - 1e-6 and j['ate'] > x + 1e-6:
                    if j['de'] > x + 1e-6:
                        novos.append((x, j['de'], None))
                    novos.append((max(x, j['de']), min(y, j['ate']), j))
                    if j['ate'] < y - 1e-6:
                        novos.append((j['ate'], y, None))
                else:
                    novos.append((x, y, fonte))
            cortes = novos
        for (x, y, fonte) in cortes:
            if y - x < 0.5 / fps:
                continue
            saida = f'partes/{len(partes):03d}.mkv'
            if fonte is None:
                parte(spec['video'], saida, x, y - x, w, h, cor, fps, de_onde=x)
            else:
                parte(fonte['arquivo'], saida, x, y - x, w, h, 'format=yuv420p', fps, de_onde=x - fonte['de'])
            partes.append((saida, x, y))
    linhas = ['ffconcat version 1.0']
    for i, (arq, x, y) in enumerate(partes):
        fim = partes[i + 1][1] if i + 1 < len(partes) else y
        linhas += [f"file '{os.path.basename(arq)}'", f'inpoint {x:.6f}', f'duration {fim - x:.6f}']
    with open('partes/lista.txt', 'w', encoding='utf-8') as out:
        out.write('\n'.join(linhas) + '\n')
    # the sound, the whole length: the original's, quiet where the new voice speaks, plus the new voice at the
    # level the original speech had (its RMS over the sentences; the provider's takes have their own level)
    T = spec['duracao']
    som = np.zeros(int(round(T * SR)), dtype=np.float32)
    for fr in spec['frases']:
        fr['dados'] = ler_audio(fr['arquivo'])
    originais, vozes_ = [], []
    for (a, b) in spec['estiroes']:
        orig = ler_audio(spec['video'], a, b - a) if f['som'] else np.zeros(0, dtype=np.float32)
        voz = voz_em(spec['frases'], a, b)
        originais.append(orig)
        vozes_.append(voz)
    falado = [o[max(0, int((fr['de'] - a) * SR)):max(0, int((fr['ate'] - a) * SR))]
              for (a, b), o in zip(spec['estiroes'], originais) for fr in spec['frases_originais']
              if a <= fr['de'] < b]
    falado = np.concatenate(falado) if falado else np.zeros(0, dtype=np.float32)
    dita = np.concatenate([v[np.abs(v) > 1e-4] for v in vozes_]) if vozes_ else np.zeros(0, dtype=np.float32)
    ganho_voz = 1.0
    if len(falado) > SR // 2 and len(dita) > SR // 2:
        ganho_voz = float(np.clip(np.sqrt((falado ** 2).mean()) / max(1e-6, np.sqrt((dita ** 2).mean())), 0.25, 4))
    for (a, b), orig, voz in zip(spec['estiroes'], originais, vozes_):
        x0 = int(round(a * SR))
        trecho = voz * ganho_voz
        if len(orig):
            orig = orig[: len(trecho)]
            ganho = np.ones(len(orig), dtype=np.float32)
            rampa = int(0.05 * SR)
            for (m0, m1) in mudos(spec['frases_originais']):
                i0, i1 = int((m0 - a) * SR), int((m1 - a) * SR)
                if i1 <= 0 or i0 >= len(ganho):
                    continue
                ganho[max(0, i0):min(len(ganho), i1)] = 0
                if i0 > 0:
                    ganho[max(0, i0 - rampa):i0] *= np.linspace(1, 0, i0 - max(0, i0 - rampa))
                if i1 < len(ganho):
                    ganho[i1:min(len(ganho), i1 + rampa)] *= np.linspace(0, 1, min(len(ganho), i1 + rampa) - i1)
            trecho[: len(orig)] += orig * ganho
        n = max(0, min(len(trecho), len(som) - x0))
        som[x0:x0 + n] += trecho[:n]
    pico = float(np.abs(som).max()) if len(som) else 0
    if pico > 0.97:
        som *= 0.97 / pico
    gravar_wav('partes/som.wav', som)
    saida = spec['saida']
    ff(['-f', 'concat', '-safe', '0', '-i', 'partes/lista.txt', '-i', 'partes/som.wav', '-map', '0:v:0',
        '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', str(SR),
        '-video_track_timescale', '90000', '-movflags', '+faststart', '-f', 'mp4', saida])
    feito = fatos(saida)
    ok({'arquivo': saida, 'largura': feito['largura'], 'altura': feito['altura'],
        'duracao': round(feito['duracao'], 3), 'bytes': os.path.getsize(saida), 'partes': len(partes),
        'ganhoDaVoz': round(ganho_voz, 3)})


def main():
    p = argparse.ArgumentParser()
    p.add_argument('comando', choices=['fatos', 'vozes', 'som', 'janelas', 'juntar'])
    p.add_argument('--spec', required=True)
    a = p.parse_args()
    with open(a.spec, encoding='utf-8') as f:
        spec = json.load(f)
    try:
        {'fatos': fatos_do_video, 'vozes': vozes, 'som': som, 'janelas': janelas, 'juntar': juntar}[a.comando](spec)
    except RuntimeError as e:
        erro('ffmpeg', str(e))


if __name__ == '__main__':
    main()
