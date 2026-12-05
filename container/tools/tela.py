"""`tela`: reads a screen recording the way an editor watches it (2026-11-09).

    tela <vídeo> [--de S] [--ate S] [--saida out/tela.json]
    tela <vídeo> --quadro S [--saida quadros/tela-S.jpg]

Why: a screen recording has no speech, so `cortar` and the transcription see nothing in it, and an agent that
looks at one thumbnail every 20 s cuts on round numbers, cuts the typing the request named and invents the
keyboard's times (tikeditor order edt_09eae879, 2026-11-09). What Claude Code did by hand on the same file:
compare the screen frame by frame, find each key typed, each new screen, each wait, and the place of each
thing on the screen. This tool does that for any recording, without being told where to look.

The reading (all in the recording's own seconds and pixels):
- a first pass at 10 frames a second, 480 px wide, grey: what changed from one frame to the next, in blocks
  of 8 px;
- what moves the same way over and over (a spinner, an animated mascot, a blinking caret) is an animation:
  it never makes a moment by itself;
- typing: small changes that walk along one line (or go down to the next), several a second, for more
  than a second; then the same box again at the recording's full frame rate, one key per frame that
  changes there (the caret's blink is too thin to count);
- a new screen: a large part of the screen changing at once, its exact frame found at full frame rate,
  and when the screen is still again (a page that flashes while loading settles later);
- a change: something smaller that changed in one place (a number, a button, a card);
- a wait: a stretch with nothing of that, only animations or the pointer.

Prints the timeline in Portuguese, writes the JSON and a sheet of every moment with its box drawn
(quadros/tela-folha.jpg). `--quadro S` writes that second at full size with a grid every 100 px, to read
the place of something on the screen (for a zoom).
"""

import json
import os
import subprocess
import sys
import time

import numpy as np

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:  # the sheet is optional; the reading never needs it
    Image = None

FPS1 = 10  # frames a second of the first pass
W1 = 480  # width of the first pass
BLOCK = 8  # px of the first pass in a block
DIFF1 = 24  # grey difference that counts as a change (first pass)
ACTIVE_PX = 3  # changed px that make a block active
BIG_FRACTION = 0.02  # of the screen's px: a new screen
BIG_BLOCKS = 40  # or this many active blocks, with at least BIG_MIN_FRACTION of the px
BIG_MIN_FRACTION = 0.008
ANIM_WINDOW_S = 6.0  # an animation is judged over this window
ANIM_RATE = 0.25  # a block active in this fraction of the window's frames is an animation
TYPE_MIN_S = 1.0  # typing lasts at least this
TYPE_RATE = 2.5  # changes a second, at least
TYPE_GAP_S = 1.6  # a pause longer than this ends the typing
TYPE_LINE_BLOCKS = 3  # the height of a line of typing (blocks)
TYPE_ADVANCE_BLOCKS = 4  # the typing walks at least this far
TYPE_MERGE_S = 1.5  # two typings in the same box this close are one
KEYS_MAX_RATE = 18  # keys a second on average: more is the pointer or a scroll, never a person typing
KEYS_MIN = 5  # fewer keys than this is not a typing worth a sound
KEYS_MIN_RATE = 1.0
MERGE_BIG_S = 0.8  # big changes this close are one moment
SETTLE_S = 0.5  # a smaller change this soon after a new screen is that screen settling
CHANGE_PX = 40  # a smaller change needs this many changed px (first pass)
WAIT_MIN_S = 2.0
POINTER_MAX_BLOCKS = 10  # the pointer's change (its old and new place) in one frame, at most
POINTER_MAX_SIDE = 5
POINTER_LINK = 10  # blocks it can move from one frame to the next
POINTER_JUMP = 24  # blocks between where it was and where it is, in one frame's change
POINTER_MIN_FRAMES = 3
POINTER_MIN_TRAVEL = 5  # blocks, on the longer side of its path
CLICK_BEFORE_S = 1.2  # the pointer stopped this long before a change, at its place: a click
CLICK_NEAR = 4  # blocks around the change's box
DIFF2 = 40  # grey difference at full frame rate (the keys)
PROGRESS_EVERY_S = 10


def say(line):
    print(line, file=sys.stderr, flush=True)


def ffprobe(path):
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
         'stream=width,height,r_frame_rate,avg_frame_rate:stream_side_data=rotation:format=duration',
         '-of', 'json', path],
        capture_output=True, text=True)
    if out.returncode:
        raise SystemExit(f'tela: não consegui ler {path}: {out.stderr.strip()[:200]}')
    info = json.loads(out.stdout)
    stream = info['streams'][0]
    def rate(text):
        num, den = (text or '0/1').split('/')
        return float(num) / float(den) if float(den or 0) else 0.0

    # the nominal rate, not the average: a phone's or QuickTime's recording drops the frames where nothing
    # changes (average ~10 at rest), and reading it at its nominal rate keeps every key on its own frame
    fps = rate(stream.get('r_frame_rate'))
    if not 1 <= fps <= 120:
        fps = rate(stream.get('avg_frame_rate'))
    if not 1 <= fps <= 120:
        fps = 30.0
    rotation = 0
    for side in stream.get('side_data_list', []) or []:
        rotation = int(side.get('rotation', 0) or 0)
    width, height = int(stream['width']), int(stream['height'])
    if abs(rotation) % 180 == 90:
        width, height = height, width
    return {'largura': width, 'altura': height, 'fps': round(fps, 3),
            'segundos': float(info['format'].get('duration') or 0)}


def frames(path, start, length, fps, width, height, crop=None):
    """Grey frames (uint8 H×W) of [start, start + length), `fps` a second, scaled to width×height."""
    chain = []
    if crop:
        x, y, w, h = crop
        chain.append(f'crop={w}:{h}:{x}:{y}')
    if fps:
        chain.append(f'fps={fps}')
    chain.append(f'scale={width}:{height}:flags=area')
    chain.append('format=gray')
    args = ['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-threads', '2']
    if start > 0:
        args += ['-ss', f'{start:.3f}']
    args += ['-i', path]
    if length is not None:
        args += ['-t', f'{length:.3f}']
    args += ['-vf', ','.join(chain), '-f', 'rawvideo', '-pix_fmt', 'gray', '-']
    proc = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    size = width * height
    try:
        while True:
            buf = proc.stdout.read(size)
            if len(buf) < size:
                break
            yield np.frombuffer(buf, dtype=np.uint8).reshape(height, width)
    finally:
        proc.stdout.close()
        err = proc.stderr.read().decode(errors='replace')
        if proc.wait() and not err.strip().endswith('Broken pipe'):
            if err.strip():
                say(f'tela: ffmpeg: {err.strip()[-300:]}')


def even(n):
    return max(2, int(round(n / 2)) * 2)


# ---------------------------------------------------------------- the first pass

def is_big(blocks, n, area):
    return n >= BIG_FRACTION * area or (blocks >= BIG_BLOCKS and n >= BIG_MIN_FRACTION * area)


def first_pass(path, info, start, end):
    width = W1
    height = even(W1 * info['altura'] / info['largura'])
    hb, wb = height // BLOCK, width // BLOCK
    length = end - start
    total = max(1, int(length * FPS1))
    n_px, active, counts_all = [], [], []
    prev = None
    told = time.monotonic()
    for i, frame in enumerate(frames(path, start, length, FPS1, width, height)):
        cur = frame.astype(np.int16)
        if prev is None:
            n_px.append(0)
            active.append(np.zeros((hb, wb), dtype=bool))
            counts_all.append(np.zeros((hb, wb), dtype=np.uint8))
        else:
            # grey, not colour: colour also wakes a page's faint shimmers (a loading bar), which then pass for the
            # pointer or for typing (planos.mp4, 2026-11-09); a change of hue at the same brightness is not seen
            m = np.abs(cur - prev) > DIFF1
            n_px.append(int(m.sum()))
            counts = m[:hb * BLOCK, :wb * BLOCK].reshape(hb, BLOCK, wb, BLOCK).sum(axis=(1, 3))
            active.append(counts >= ACTIVE_PX)
            counts_all.append(np.minimum(counts, 255).astype(np.uint8))
        prev = cur
        if time.monotonic() - told >= PROGRESS_EVERY_S:
            told = time.monotonic()
            say(f'tela: assistindo… {min(99, int(100 * i / total))}% ({clock(start + i / FPS1)} de {clock(end)})')
    return {'largura': width, 'altura': height, 'blocos': (hb, wb),
            'n': np.array(n_px, dtype=np.int64), 'ativos': np.array(active, dtype=bool),
            'contagem': np.array(counts_all, dtype=np.uint8)}


def animated(active):
    """Per frame, the blocks that change over and over around it (a spinner, a loop, a blinking caret)."""
    half = int(ANIM_WINDOW_S * FPS1 / 2)
    cs = np.concatenate([np.zeros((1,) + active.shape[1:], dtype=np.int32),
                         np.cumsum(active, axis=0, dtype=np.int32)])
    n = len(active)
    lo = np.clip(np.arange(n) - half, 0, n)
    hi = np.clip(np.arange(n) + half + 1, 0, n)
    rate = (cs[hi] - cs[lo]) / np.maximum(1, (hi - lo))[:, None, None]
    return rate >= ANIM_RATE


def components(mask):
    """Connected active blocks (8 neighbours) of one frame → [(x0, y0, x1, y1, blocks)] in blocks."""
    ys, xs = np.nonzero(mask)
    if not len(ys):
        return []
    left = set(zip(ys.tolist(), xs.tolist()))
    out = []
    while left:
        stack = [left.pop()]
        y0 = y1 = stack[0][0]
        x0 = x1 = stack[0][1]
        count = 0
        while stack:
            y, x = stack.pop()
            count += 1
            y0, y1, x0, x1 = min(y0, y), max(y1, y), min(x0, x), max(x1, x)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    k = (y + dy, x + dx)
                    if k in left:
                        left.remove(k)
                        stack.append(k)
        out.append((x0, y0, x1, y1, count))
    return out


# ---------------------------------------------------------------- typing

def typing_runs(first, anim, start):
    """Stretches where small changes walk along a line: [(i0, i1, box in blocks)]."""
    active = first['ativos']
    runs = []
    cur = None
    gap = int(TYPE_GAP_S * FPS1)
    for i in range(1, len(active)):
        mask = active[i]
        n_blocks = int(mask.sum())
        if is_big(n_blocks, first['n'][i], first['largura'] * first['altura']):
            if cur:
                runs.append(cur)
            cur = None
            continue
        ys, xs = np.nonzero(mask)
        if not len(ys) or n_blocks > 8 or ys.max() - ys.min() > TYPE_LINE_BLOCKS:
            continue
        y = (ys.min() + ys.max()) / 2
        x = xs.max()
        if cur and i - cur['ultimo'] <= gap and abs(y - cur['y']) <= TYPE_LINE_BLOCKS and (
                x >= cur['x'] - 2 or y > cur['y'] + 0.5):
            cur['ultimo'] = i
            cur['quadros'].append(i)
            cur['xs'].append(int(x))
            cur['caixa'] = [min(cur['caixa'][0], int(xs.min())), min(cur['caixa'][1], int(ys.min())),
                            max(cur['caixa'][2], int(xs.max())), max(cur['caixa'][3], int(ys.max()))]
            cur['y'] = y
            cur['x'] = max(cur['x'], x) if y <= cur['y'] + 0.5 else x
        else:
            if cur:
                runs.append(cur)
            cur = {'primeiro': i, 'ultimo': i, 'quadros': [i], 'xs': [int(x)], 'y': y, 'x': x,
                   'caixa': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]}
    if cur:
        runs.append(cur)
    kept = []
    for run in runs:
        seconds = (run['ultimo'] - run['primeiro']) / FPS1
        if seconds < TYPE_MIN_S:
            continue
        if len(run['quadros']) / max(seconds, 1e-6) < TYPE_RATE:
            continue
        if max(run['xs']) - min(run['xs']) < TYPE_ADVANCE_BLOCKS:
            continue
        # an animation stays in its place: typing leaves blocks behind, few of them change again
        x0, y0, x1, y1 = run['caixa']
        region = anim[run['primeiro']:run['ultimo'] + 1, y0:y1 + 1, x0:x1 + 1]
        if region.mean(axis=0).mean() > 0.5:
            continue
        if kept and run['primeiro'] - kept[-1]['ultimo'] <= TYPE_MERGE_S * FPS1 and overlaps(kept[-1]['caixa'], run['caixa']):
            last = kept[-1]
            last['ultimo'] = run['ultimo']
            last['quadros'] += run['quadros']
            last['xs'] += run['xs']
            last['caixa'] = [min(last['caixa'][0], run['caixa'][0]), min(last['caixa'][1], run['caixa'][1]),
                             max(last['caixa'][2], run['caixa'][2]), max(last['caixa'][3], run['caixa'][3])]
            continue
        kept.append(run)
    return kept


def overlaps(a, b, slack=2):
    """Two boxes in blocks that share columns and sit within a few rows of each other."""
    return a[0] <= b[2] + slack and b[0] <= a[2] + slack and a[1] <= b[3] + 4 and b[1] <= a[3] + 4


def keys_of(path, info, run, first, start, big_times):
    """Each key of a typing stretch, at the recording's full frame rate: [(second, 'tecla'|'espaco'|'colou')]."""
    sx = info['largura'] / first['largura']
    sy = info['altura'] / first['altura']
    x0, y0, x1, y1 = run['caixa']
    pad = 2
    box = [max(0, (x0 - pad) * BLOCK), max(0, (y0 - pad) * BLOCK),
           min(first['largura'], (x1 + 1 + pad) * BLOCK), min(first['altura'], (y1 + 1 + pad) * BLOCK)]
    cx, cy = int(box[0] * sx) // 2 * 2, int(box[1] * sy) // 2 * 2
    cw, ch = even((box[2] - box[0]) * sx), even((box[3] - box[1]) * sy)
    cw, ch = min(cw, info['largura'] - cx), min(ch, info['altura'] - cy)
    t0 = max(0.0, start + run['primeiro'] / FPS1 - 0.4)
    t1 = start + run['ultimo'] / FPS1 + 0.4
    scale = min(info['largura'], info['altura']) / 1080  # a phone's recording stands up: its width is the scale
    min_px = max(4, int(15 * scale * scale))
    caret_w = max(2, int(4 * scale))
    min_h = max(4, int(10 * scale))
    paste_px = int(3000 * scale * scale)
    fps = info['fps']
    run_start = start + run['primeiro'] / FPS1
    cands, pastes = [], []
    prev = None
    # the rate pinned: a phone's or QuickTime's recording may vary it, and k / fps has to be the second
    for k, frame in enumerate(frames(path, t0, t1 - t0, fps, cw, ch, crop=(cx, cy, cw, ch))):
        cur = frame.astype(np.int16)
        if prev is not None:
            d = np.abs(cur - prev) > DIFF2
            n = int(d.sum())
            t = t0 + k / fps
            if n >= min_px and not any(abs(t - b) < 0.15 for b in big_times):
                ys, xs = np.nonzero(d)
                x0_, x1_, y0_, y1_ = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
                if n > paste_px:
                    if t >= run_start + 0.2:
                        pastes.append(t)
                elif y1_ - y0_ + 1 >= min_h:
                    cands.append((k, t, x0_, y0_, x1_, y1_, n))
        prev = cur
    events = [(t, 'colou') for t in pastes] + typed(still_changes(cands), fps, caret_w)
    events.sort()
    box_src = [cx, cy, cw, ch]
    return events, box_src


def still_changes(cands):
    """Nobody types in 3 frames in a row: changes in 3 or more consecutive frames are something moving (the
    pointer, a scroll) and leave; two in a row are one key (the caret moving a frame later)."""
    out, k = [], 0
    while k < len(cands):
        j = k
        while j + 1 < len(cands) and cands[j + 1][0] == cands[j][0] + 1:
            j += 1
        if j - k + 1 <= 2:
            out.append(max(cands[k:j + 1], key=lambda c: c[6])[1:])
        k = j + 1
    return out


def typed(cands, fps, caret_w=2):
    """The keys among the changes of the typing box: the longest chain of changes where each one is where the
    text goes on (the same line a little to the right or left, or the next line), so the pointer passing
    over the box or a click before the typing is left out. A change two letters wide is two keys (fast
    typing at a low frame rate); one much narrower than a letter is a space (only the caret moved)."""
    if not cands:
        return []
    heights = sorted(c[4] - c[2] + 1 for c in cands)
    widths = sorted(c[3] - c[1] + 1 for c in cands)
    h0 = heights[len(heights) // 2]
    w0 = max(2, widths[len(widths) // 2])

    def follows(a, b):
        if not 0 < b[0] - a[0] <= TYPE_GAP_S:
            return False
        dy = (b[2] + b[4]) / 2 - (a[2] + a[4]) / 2
        if abs(dy) <= 0.6 * h0:
            return -4 * w0 <= b[1] - a[1] <= 5 * w0
        return 0.4 * h0 < dy <= 3 * h0  # the next line (a word that wraps takes the line with it)

    best = [1] * len(cands)
    back = [-1] * len(cands)
    for j in range(len(cands)):
        for i in range(max(0, j - 40), j):
            if best[i] + 1 > best[j] and follows(cands[i], cands[j]):
                best[j], back[j] = best[i] + 1, i
    j = max(range(len(cands)), key=lambda k: best[k])
    chain = []
    while j >= 0:
        chain.append(cands[j])
        j = back[j]
    chain.reverse()
    out = []
    for t, x0, y0, x1, y1, n in chain:
        w = x1 - x0 + 1
        if w < max(caret_w + 1, 0.3 * w0):
            continue  # only the caret blinking in its place
        if w <= 0.75 * w0:
            out.append((t, 'espaco'))
        elif w >= 1.8 * w0 and y1 - y0 <= 1.5 * h0:
            out += [(t - 0.5 / fps, 'tecla'), (t, 'tecla')]
        else:
            out.append((t, 'tecla'))
    return out


# ---------------------------------------------------------------- moments

def exact_change(path, info, t_guess, window=0.25):
    """The frame (in seconds) of the largest change near `t_guess`, at full frame rate, and its size."""
    width = 240
    height = even(width * info['altura'] / info['largura'])
    t0 = max(0.0, t_guess - window)
    best, best_t, prev = -1, t_guess, None
    fps = info['fps']
    for k, frame in enumerate(frames(path, t0, window + 0.15, fps, width, height)):
        cur = frame.astype(np.int16)
        if prev is not None:
            n = int((np.abs(cur - prev) > DIFF1).sum())
            if n > best:
                best, best_t = n, t0 + k / fps
        prev = cur
    return round(best_t, 3)


def pointer_tracks(first, anim, skip):
    """Something small that travels from frame to frame (the pointer): the tracks, each a list of
    (frame, centre x, centre y, component) with the place it was drawn at in that frame, and per frame the
    components that are the pointer.

    The change between two frames holds the pointer twice, where it was and where it is now, so the
    change of the next frame shares one of the two places: that is how a fast pointer is followed."""
    def centre(c):
        return (c[0] + c[2]) / 2, (c[1] + c[3]) / 2

    def dist(a, b):
        (ax, ay), (bx, by) = centre(a), centre(b)
        return abs(ax - bx) + abs(ay - by)

    tracks, open_ = [], []
    for i in range(1, len(first['ativos'])):
        open_ = [tr for tr in open_ if i - tr['ultimo'] <= 2]
        if skip[i]:
            continue
        mask = first['ativos'][i] & ~anim[i]
        if not mask.any():
            continue
        smalls = [c for c in components(mask) if c[4] <= POINTER_MAX_BLOCKS and c[2] - c[0] + 1 <= POINTER_MAX_SIDE
                  and c[3] - c[1] + 1 <= POINTER_MAX_SIDE]
        taken = set()
        for tr in open_:
            prev = tr['quadros'][tr['ultimo']]
            hits = [k for k, c in enumerate(smalls) if k not in taken and any(dist(c, p) <= POINTER_LINK for p in prev)]
            # the place it was is shared with the frame before; the place it is now is in the same frame,
            # however fast it went
            hits += [k for k, c in enumerate(smalls) if k not in taken and k not in hits
                     and any(dist(c, smalls[h]) <= POINTER_JUMP for h in hits)]
            if hits:
                tr['quadros'][i] = [smalls[k] for k in hits]
                tr['ultimo'] = i
                taken.update(hits)
        for k, c in enumerate(smalls):
            if k not in taken:
                tr = {'quadros': {i: [c]}, 'ultimo': i}
                open_.append(tr)
                tracks.append(tr)
    moving = []
    for tr in tracks:
        # where it was drawn in each frame: the place that is not where it was a frame before
        path, before = [], None
        for i in sorted(tr['quadros']):
            comps = tr['quadros'][i]
            c = max(comps, key=lambda c: dist(c, before)) if before is not None else comps[-1]
            path.append((i, *centre(c), c))
            before = c
        # it ends where it last moved: what changes after that in the same place (a button pressed, a
        # spinner inside it) is the screen answering the click, not the pointer
        last = len(path) - 1
        while last > 0 and abs(path[last][1] - path[last - 1][1]) + abs(path[last][2] - path[last - 1][2]) < 1.0:
            last -= 1
        kept = {p[0] for p in path[:last + 1]}
        path = path[:last + 1]
        travel = max(max(p[1] for p in path) - min(p[1] for p in path), max(p[2] for p in path) - min(p[2] for p in path))
        # it goes somewhere: a spinner turns inside its own small square
        if len(path) >= POINTER_MIN_FRAMES and travel >= POINTER_MIN_TRAVEL:
            moving.append((path, {i: tr['quadros'][i] for i in kept}))
    per_frame = {}
    for _, frames_ in moving:
        for i, comps in frames_.items():
            per_frame.setdefault(i, []).extend(comps)
    return [path for path, _ in moving], per_frame


def moments(first, anim, start, typing):
    """New screens and smaller changes, outside the animations, the typing and the pointer."""
    n_frames = len(first['ativos'])
    in_typing = np.zeros(n_frames, dtype=bool)
    for run in typing:
        in_typing[run['primeiro']:run['ultimo'] + 1] = True
    area = first['largura'] * first['altura']
    big_frame = np.zeros(n_frames, dtype=bool)
    for i in range(1, n_frames):
        big_frame[i] = is_big(int((first['ativos'][i] & ~anim[i]).sum()), int(first['n'][i]), area)
    pointer, pointer_at = pointer_tracks(first, anim, big_frame | in_typing)
    big, small = [], []
    for i in range(1, n_frames):
        mask = first['ativos'][i] & ~anim[i]
        n = int(first['n'][i])
        if big_frame[i]:
            ys, xs = np.nonzero(first['ativos'][i])
            big.append((i, [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())], n))
            continue
        if in_typing[i] or not mask.any():
            continue
        for x0, y0, x1, y1, _ in pointer_at.get(i, []):
            mask[y0:y1 + 1, x0:x1 + 1] = False
        comps = [c for c in components(mask) if c[4] >= 2]
        if not comps:
            continue
        px = sum(int(first['contagem'][i][c[1]:c[3] + 1, c[0]:c[2] + 1].sum()) for c in comps)
        if px < CHANGE_PX:
            continue
        x0 = min(c[0] for c in comps)
        y0 = min(c[1] for c in comps)
        x1 = max(c[2] for c in comps)
        y1 = max(c[3] for c in comps)
        small.append((i, [x0, y0, x1, y1], px))
    # big frames close together are one moment (a page that flashes while it loads)
    merged = []
    for i, box, n in big:
        if merged and i - merged[-1]['ultimo'] <= MERGE_BIG_S * FPS1:
            m = merged[-1]
            m['ultimo'] = i
            m['caixa'] = [min(m['caixa'][0], box[0]), min(m['caixa'][1], box[1]),
                          max(m['caixa'][2], box[2]), max(m['caixa'][3], box[3])]
            m['px'] = max(m['px'], n)
            m['quadros'].append(i)
        else:
            merged.append({'primeiro': i, 'ultimo': i, 'caixa': box, 'px': n, 'quadros': [i]})
    changes = []
    for i, box, n in small:
        if changes and i - changes[-1]['ultimo'] <= FPS1 and overlaps(changes[-1]['caixa'], box, slack=4):
            c = changes[-1]
            c['ultimo'] = i
            c['caixa'] = [min(c['caixa'][0], box[0]), min(c['caixa'][1], box[1]),
                          max(c['caixa'][2], box[2]), max(c['caixa'][3], box[3])]
            c['px'] = max(c['px'], n)
        else:
            changes.append({'primeiro': i, 'ultimo': i, 'caixa': box, 'px': n})
    # a click: the pointer stopped where something then changed
    for m in merged + changes:
        for tr in pointer:
            end_i, ex, ey, _ = tr[-1]
            if not 0 <= m['primeiro'] - end_i <= CLICK_BEFORE_S * FPS1:
                continue
            x0, y0, x1, y1 = m['caixa']
            near = x0 - CLICK_NEAR <= ex <= x1 + CLICK_NEAR and y0 - CLICK_NEAR <= ey <= y1 + CLICK_NEAR
            if near or m in merged:
                m['clique'] = (ex, ey)
                # the instant: the first thing that reacts right where the pointer stopped (a button
                # pressed), which is often before the screen changes
                m['clique_quadro'] = m['primeiro']
                for i in range(end_i + 1, m['primeiro'] + 1):
                    ys, xs = np.nonzero(first['ativos'][i] & ~anim[i])
                    if len(ys) and (np.abs(xs - ex) + np.abs(ys - ey) <= CLICK_NEAR).any():
                        m['clique_quadro'] = i
                        break
    moves = [{'de': start + tr[0][0] / FPS1, 'ate': start + tr[-1][0] / FPS1,
              'de_xy': (tr[0][1], tr[0][2]), 'ate_xy': (tr[-1][1], tr[-1][2])} for tr in pointer]
    return merged, changes, moves


def animations_in(anim, i0, i1):
    """The places that move over and over in [i0, i1] (blocks): a union per connected area."""
    if i1 <= i0:
        return []
    mask = anim[i0:i1 + 1].mean(axis=0) >= 0.5
    return [c[:4] for c in components(mask) if c[4] >= 1]


# ---------------------------------------------------------------- output

def clock(s):
    m, r = divmod(max(0.0, s), 60)
    return f'{int(m)}:{r:04.1f}'.replace('.', ',')


def sec(s):
    return f'{s:.1f}'.replace('.', ',') + ' s'


def to_src(box, first, info, pad=0):
    """A box in first-pass blocks → [x, y, w, h] in the recording's px."""
    sx = info['largura'] / first['largura']
    sy = info['altura'] / first['altura']
    x0, y0, x1, y1 = box
    x = max(0, int((x0 - pad) * BLOCK * sx))
    y = max(0, int((y0 - pad) * BLOCK * sy))
    r = min(info['largura'], int((x1 + 1 + pad) * BLOCK * sx))
    b = min(info['altura'], int((y1 + 1 + pad) * BLOCK * sy))
    return [x, y, r - x, b - y]


def grab(path, t, out, width=None, grid=False, box=None, label=None):
    """One frame at `t` into `out` (jpg), optionally with a grid every 100 px and a box."""
    args = ['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-ss', f'{max(0.0, t):.3f}', '-i', path,
            '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-']
    png = subprocess.run(args, capture_output=True).stdout
    if not png or Image is None:
        return False
    import io
    im = Image.open(io.BytesIO(png)).convert('RGB')
    draw = ImageDraw.Draw(im)
    font = None
    for f in (os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts', 'Inter.ttf'),
              '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
              '/System/Library/Fonts/Supplemental/Arial.ttf'):
        if os.path.exists(f):
            try:
                font = ImageFont.truetype(f, max(14, im.height // 50))
            except OSError:
                font = None
            break
    if grid:
        for x in range(0, im.width, 100):
            draw.line([(x, 0), (x, im.height)], fill=(255, 220, 0) if x % 500 == 0 else (255, 120, 0), width=1)
            draw.text((x + 3, 3), str(x), fill=(255, 230, 0), font=font)
        for y in range(0, im.height, 100):
            draw.line([(0, y), (im.width, y)], fill=(255, 220, 0) if y % 500 == 0 else (255, 120, 0), width=1)
            draw.text((3, y + 3), str(y), fill=(255, 230, 0), font=font)
    if box:
        x, y, w, h = box
        stroke = max(3, im.width // 300)
        draw.rectangle([x, y, x + w, y + h], outline=(255, 90, 0), width=stroke)
    if label:
        size = max(18, im.height // 22)
        big = ImageFont.truetype(font.path, size) if font is not None and hasattr(font, 'path') else font
        draw.rectangle([0, 0, int(size * (len(label) * 0.62 + 1)), int(size * 1.5)], fill=(0, 0, 0))
        draw.text((size // 3, size // 5), label, fill=(255, 230, 0), font=big)
    if width and im.width > width:
        im = im.resize((width, int(im.height * width / im.width)), Image.LANCZOS)
    elif not width and max(im.size) > FULL_SIDE:
        # the grid's numbers are drawn already: the picture shrinks, what it says stays the recording's px
        k = FULL_SIDE / max(im.size)
        im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    im.save(out, quality=82)
    return True


# What the agent's client does with an image (measured on the sessions of 2026-11-10): wider than 2000 px it
# becomes a 2000 px PNG, 2.4 to 2.8 MB that ride in EVERY later call of the conversation; a smaller JPEG
# goes as it is. So a sheet is at most SHEET_SIDE on its longer side, with few enough moments for each
# number to be read, and a full-size frame is at most FULL_SIDE.
SHEET_TILES = 9
SHEET_COLS = 3
SHEET_SIDE = 1400
FULL_SIDE = 2000


def sheets(tiles, out):
    """The moments' frames, 9 a page: out, out-2, out-3… → the pages written."""
    pages = []
    for k in range(0, len(tiles), SHEET_TILES):
        name = out if not k else out.replace('.jpg', f'-{k // SHEET_TILES + 1}.jpg')
        if sheet(tiles[k:k + SHEET_TILES], name):
            pages.append(name)
    return pages


def pages_text(pages, numbers):
    """Which sheet has which moment (`numbers`: the number of each tile, in order), so only the one needed is opened."""
    if not pages:
        return ''
    if len(pages) == 1:
        return f' Cada momento, pelo número, em {pages[0]}.'
    parts = []
    for k, page in enumerate(pages):
        on_page = numbers[k * SHEET_TILES:(k + 1) * SHEET_TILES]
        if not on_page:
            continue
        first, last = on_page[0], on_page[-1]
        parts.append(f"momento {first} em {page}" if first == last else f"momentos {first} a {last} em {page}")
    return (f" Cada momento, pelo número: {'; '.join(parts)} (abra só a folha do momento que você precisa ver: "
            f"cada imagem aberta pesa em todas as chamadas seguintes).")


def sheet(tiles, out):
    if Image is None or not tiles:
        return False
    ims = [Image.open(p) for p in tiles]
    cols = min(SHEET_COLS, len(ims))
    rows = (len(ims) + cols - 1) // cols
    w, h = ims[0].size
    k = min(1.0, (SHEET_SIDE - (cols + 1) * 6) / (cols * w), (SHEET_SIDE - (rows + 1) * 6) / (rows * h))
    w, h = max(1, int(w * k)), max(1, int(h * k))
    canvas = Image.new('RGB', (cols * w + (cols + 1) * 6, rows * h + (rows + 1) * 6), (20, 20, 20))
    for n, im in enumerate(ims):
        r, c = divmod(n, cols)
        canvas.paste(im.resize((w, h), Image.LANCZOS), (6 + c * (w + 6), 6 + r * (h + 6)))
    canvas.save(out, quality=82)
    return True


def read(path, start, end, json_out, sheet_out, frames_dir):
    info = ffprobe(path)
    end = min(end or info['segundos'], info['segundos']) if info['segundos'] else end
    if not end or end <= start:
        raise SystemExit('tela: o trecho pedido não tem nenhum segundo')
    say(f'tela: assistindo {os.path.basename(path)} ({clock(end - start)}); leva uns '
        f'{max(1, int((end - start) / 20))} s')
    first = first_pass(path, info, start, end)
    anim = animated(first['ativos'])
    candidates = typing_runs(first, anim, start)
    say('tela: achando cada tecla e cada tela nova…')
    area = first['largura'] * first['altura']
    big_times = [start + i / FPS1 for i in range(1, len(first['n']))
                 if is_big(int(first['ativos'][i].sum()), int(first['n'][i]), area)]
    texts, typing = [], []
    for run in candidates:
        events, box = keys_of(path, info, run, first, start, big_times)
        keys = [round(t, 3) for t, kind in events if kind in ('tecla', 'espaco')]
        span = max(0.5, (run['ultimo'] - run['primeiro']) / FPS1)
        if len(keys) < KEYS_MIN or not KEYS_MIN_RATE <= len(keys) / span <= KEYS_MAX_RATE:
            continue  # the pointer over a text, a scroll: not someone typing
        # the stretch is the keys': the pointer that crosses the field before or after is not typing
        run['primeiro'] = max(run['primeiro'], int((min(keys) - start) * FPS1) - 1)
        run['ultimo'] = min(run['ultimo'], int((max(keys) - start) * FPS1) + 1)
        typing.append(run)
        texts.append({
            'tipo': 'digitacao',
            'de': round(start + run['primeiro'] / FPS1, 2),
            'ate': round(start + run['ultimo'] / FPS1, 2),
            'caixa': box,
            'teclas': keys,
            'espacos': [round(t, 3) for t, kind in events if kind == 'espaco'],
            'colou': [round(t, 3) for t, kind in events if kind == 'colou'],
        })
    big, changes, moves = moments(first, anim, start, typing)

    def point(xy):
        return [int((xy[0] + 0.5) * BLOCK * info['largura'] / first['largura']),
                int((xy[1] + 0.5) * BLOCK * info['altura'] / first['altura'])]

    screens = []
    for m in big:
        t_guess = start + m['primeiro'] / FPS1
        t = exact_change(path, info, t_guess)
        settled = start + (m['ultimo'] + 1) / FPS1
        screens.append({
            'tipo': 'tela',
            'em': t,
            'estavel_em': round(max(t, settled), 2),
            'caixa': to_src(m['caixa'], first, info),
            'parte_da_tela': round(min(1.0, m['px'] / (first['largura'] * first['altura'])), 3),
            **({'clique': {'em': round(start + m['clique_quadro'] / FPS1, 2), 'xy': point(m['clique'])}}
               if 'clique' in m else {}),
        })
    smaller = [{
        'tipo': 'mudanca',
        'em': round(start + c['primeiro'] / FPS1, 2),
        'ate': round(start + c['ultimo'] / FPS1, 2),
        'caixa': to_src(c['caixa'], first, info, pad=1),
        **({'clique': {'em': round(start + c['clique_quadro'] / FPS1, 2), 'xy': point(c['clique'])}}
           if 'clique' in c else {}),
    } for c in changes]
    smaller = [c for c in smaller
               if not any(-0.05 <= c['em'] - s['estavel_em'] <= SETTLE_S or s['em'] - 0.05 <= c['em'] <= s['estavel_em']
                          for s in screens)]
    # waits: nothing but animations and the pointer
    busy = sorted([(x['de'], x['ate']) for x in texts] + [(x['em'], x['estavel_em']) for x in screens]
                  + [(x['em'], x['ate']) for x in smaller])
    waits = []
    cursor = start
    for a, b in busy + [(end, end)]:
        if a - cursor >= WAIT_MIN_S:
            i0, i1 = int((cursor - start) * FPS1), int((a - start) * FPS1)
            waits.append({
                'tipo': 'espera',
                'de': round(cursor, 2),
                'ate': round(a, 2),
                'animacoes': [to_src(b_, first, info) for b_ in animations_in(anim, i0, i1)],
            })
        cursor = max(cursor, b)
    # the small changes inside long waits stay listed (a % that moves, a step that turns done)
    timeline = sorted(texts + screens + smaller + waits, key=lambda e: e.get('de', e.get('em')))
    for k, e in enumerate(timeline, 1):
        e['n'] = k
    # frames of every moment
    tiles = []
    numbers = []
    os.makedirs(frames_dir, exist_ok=True)
    for e in timeline:
        if e['tipo'] == 'espera':
            t = (e['de'] + e['ate']) / 2
        elif e['tipo'] == 'digitacao':
            t = e['ate'] + 0.2
        elif e['tipo'] == 'tela':
            t = e['estavel_em'] + 0.15
        else:
            t = e['ate'] + 0.15
        out = os.path.join(frames_dir, f"{e['n']:02d}.jpg")
        if grab(path, t, out, width=640, box=e.get('caixa'), label=f"{e['n']} · {sec(t)}"):
            e['quadro'] = out
            tiles.append(out)
            numbers.append(e['n'])
    pages = sheets(tiles, sheet_out)
    result = {'video': path, 'largura': info['largura'], 'altura': info['altura'], 'fps': info['fps'],
              'segundos': round(info['segundos'], 3), 'de': start, 'ate': round(end, 3), 'momentos': timeline,
              'ponteiro': [{'de': round(m['de'], 2), 'ate': round(m['ate'], 2), 'de_xy': point(m['de_xy']),
                            'ate_xy': point(m['ate_xy'])} for m in moves]}
    os.makedirs(os.path.dirname(json_out) or '.', exist_ok=True)
    with open(json_out, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print_timeline(result, json_out, pages, numbers)


def clicked(e):
    if 'clique' not in e:
        return ''
    x, y = e['clique']['xy']
    when = '' if abs(e['clique']['em'] - e['em']) < 0.15 else f" ({sec(e['clique']['em'])})"
    return f'clique em {x},{y}{when} e '


def describe_box(box):
    x, y, w, h = box
    return f'{x},{y} {w}×{h}'


def print_timeline(result, json_out, pages, numbers=()):
    print(f"{os.path.basename(result['video'])} · {clock(result['segundos'])} · "
          f"{result['largura']}×{result['altura']} · {result['fps']:g} quadros/s · de {sec(result['de'])} a "
          f"{sec(result['ate'])}")
    for e in result['momentos']:
        n = f"{e['n']:>3}"
        if e['tipo'] == 'digitacao':
            extra = f"; colou em {', '.join(sec(t) for t in e['colou'])}" if e['colou'] else ''
            print(f"{n}  {sec(e['de'])} a {sec(e['ate'])}  digitação em {describe_box(e['caixa'])}: "
                  f"{len(e['teclas'])} teclas{extra}")
        elif e['tipo'] == 'tela':
            settle = '' if e['estavel_em'] - e['em'] < 0.3 else f", parada de novo em {sec(e['estavel_em'])}"
            print(f"{n}  {sec(e['em'])}  {clicked(e)}tela nova ({max(1, round(e['parte_da_tela'] * 100))}% da "
                  f"tela mudou, em {describe_box(e['caixa'])}){settle}")
        elif e['tipo'] == 'mudanca':
            span = sec(e['em']) if e['ate'] - e['em'] < 0.3 else f"{sec(e['em'])} a {sec(e['ate'])}"
            print(f"{n}  {span}  {clicked(e)}mudou em {describe_box(e['caixa'])}")
        else:
            moving = ''
            if e['animacoes']:
                moving = '; só se mexe: ' + ', '.join(describe_box(b) for b in e['animacoes'][:3])
            print(f"{n}  {sec(e['de'])} a {sec(e['ate'])}  espera ({sec(e['ate'] - e['de'])}){moving}")
    if result['ponteiro']:
        print(f"O ponteiro andou {len(result['ponteiro'])} vezes (de onde a onde: \"ponteiro\" no JSON). Um clique "
              f"é onde ele parou e algo mudou logo ali.")
    print(f"Tudo em {json_out} (segundos e caixas da gravação: x,y largura×altura em px; as teclas, uma a uma)."
          + pages_text(pages, list(numbers)))
    print('Para ler o lugar de algo na tela (para um zoom): tela <vídeo> --quadro <segundo>.')


def check():
    """The image's build: ffmpeg, numpy and Pillow answer, and a 3 s clip with one new screen is read."""
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        clip = os.path.join(tmp, 'c.mp4')
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i',
                        'color=c=white:s=320x200:d=3:r=30,drawbox=x=0:y=0:w=320:h=200:c=black:t=fill:'
                        "enable='gte(t,1.5)'", '-pix_fmt', 'yuv420p', clip], check=True)
        cwd = os.getcwd()
        os.chdir(tmp)
        try:
            read(clip, 0.0, None, 'tela.json', 'tela-folha.jpg', 'q')
        finally:
            os.chdir(cwd)
        with open(os.path.join(tmp, 'tela.json'), encoding='utf-8') as f:
            got = [m for m in json.load(f)['momentos'] if m['tipo'] == 'tela']
        if len(got) != 1 or abs(got[0]['em'] - 1.5) > 0.1:
            raise SystemExit(f'tela --conferir: esperava uma tela nova em 1,5 s, veio {got}')
    print('tela: ok')
    return 0


def main(argv):
    if argv == ['--conferir']:
        return check()
    if not argv or argv[0] in ('-h', '--help'):
        print(__doc__.strip().split('\n\n')[0])
        return 0 if argv else 2
    path = argv[0]
    opts = {}
    k = 1
    while k < len(argv):
        if argv[k] in ('--de', '--ate', '--saida', '--quadro', '--quadros') and k + 1 < len(argv):
            opts[argv[k][2:]] = argv[k + 1]
            k += 2
        else:
            raise SystemExit(f'tela: não entendi "{argv[k]}". Uso: tela <vídeo> [--de S] [--ate S] [--saida '
                             f'out/tela.json] · tela <vídeo> --quadro S [--saida quadros/x.jpg]')
    if not os.path.isfile(path):
        raise SystemExit(f'tela: {path} não existe')
    num = lambda v: float(str(v).replace(',', '.'))
    if 'quadro' in opts:
        t = num(opts['quadro'])
        out = opts.get('saida') or f"quadros/tela-{opts['quadro'].replace(',', '.')}.jpg"
        if not grab(path, t, out, grid=True):
            raise SystemExit(f'tela: não consegui tirar o quadro de {sec(t)}')
        print(f'{out}: o quadro de {sec(t)} no tamanho da gravação, com uma grade a cada 100 px (x em cima, y à '
              f'esquerda). Uma caixa de zoom é x,y largura×altura nesses números.')
        return 0
    start = num(opts.get('de', 0))
    end = num(opts['ate']) if 'ate' in opts else None
    json_out = opts.get('saida') or 'out/tela.json'
    base = os.path.splitext(json_out)[0]
    frames_dir = opts.get('quadros') or 'quadros/tela'
    sheet_out = os.path.join(os.path.dirname(frames_dir.rstrip('/')) or '.', 'tela-folha.jpg')
    del base
    read(path, start, end, json_out, sheet_out, frames_dir)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
