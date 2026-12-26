"""The head against the body it sits on (`plano`): is somebody big-headed in a filmed shot?

Why (owner, 2026-12-26, on a film of a real person: "olha o tamanho da cabeça… a nossa estação não pode deixar essas
desproporções acontecer"): the still was BORN with a big head (a close camera looking down), and `plano rosto` only
compared the new head with the one that was there, so it said "right size" of a wrong one.

MoveNet Thunder (`modelos/movenet-thunder.onnx`, Apache-2.0, 25 MB, on onnxruntime) finds the shoulders and the hips;
the shoulders and each side of the trunk are measured in heights of the face (YuNet's box). A body turned away
shortens some of them, never all: the LONGEST one is the body's size. 1 is a real adult; the person's own photos,
when the body shows in them, move the ruler to that person.

It is read through five windows around the face: points that jump from one to the next are not known. Three answers,
and the third is as important: `certa`, `grande`, `sem_medida` (a body covered, cut by the frame or twisted), which
never becomes "right": whoever reads it looks.

Measured on 2026-12-26, one person, the stills and films he judged: real photos and approved stills 0,92 to 1,3; the
stills he refused 0,60 to 0,79. The moving frame he sent in the print comes out `sem_medida`; its still, `grande`.
"""

import math
import os
import statistics

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, "modelos", "movenet-thunder.onnx")
SIDE = 256
WINDOWS = (4.5, 5.2, 6.0, 6.8, 7.5)
# (name, one point, the other, heights of the face on a real adult): COCO's 17 points
SEGMENTS = (("ombros", 5, 6, 1.62), ("tronco", 5, 11, 2.0), ("tronco", 6, 12, 2.0))
SMALL_BODY = 0.85  # under this the head is big
SURE, SEEN = 0.45, 0.25  # to say "right"; to be counted against
STILL, LOOSE = 0.10, 0.15  # how far a point may jump between windows, in heights of the face
PERSON = (0.85, 1.15)  # how far the person's own photos move the ruler


def modelo():
    """The body's detector, or None where it is not installed (then nothing is measured, and that is said)."""
    if not os.path.isfile(MODEL):
        return None
    import onnxruntime

    options = onnxruntime.SessionOptions()
    options.log_severity_level = 3

    return onnxruntime.InferenceSession(MODEL, options, providers=["CPUExecutionProvider"])


def _pontos(session, picture, x0, y0, side):
    import numpy as np

    cut = picture.crop((int(x0), int(y0), int(x0 + side), int(y0 + side))).resize((SIDE, SIDE))
    out = session.run(None, {session.get_inputs()[0].name: np.asarray(cut.convert("RGB"))[None].astype(np.int32)})[0]

    return [(x0 + float(x) * side, y0 + float(y) * side, float(c)) for y, x, c in out.reshape(17, 3)]


def segmentos(session, picture, box):
    """[(name, size against a real adult's, how sure, how far it jumps)] of what is inside the picture."""
    tall = box[3] - box[1]
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    looks = [_pontos(session, picture, cx - tall * m / 2, cy - tall * m * 0.3, tall * m) for m in WINDOWS]
    points = [tuple(statistics.median(look[i][j] for look in looks) for j in range(3)) for i in range(17)]

    def jump(i):
        return statistics.median(math.hypot(look[i][0] - points[i][0], look[i][1] - points[i][1]) for look in looks)

    def inside(i):
        return 0 <= points[i][0] <= picture.width and 0 <= points[i][1] <= picture.height

    return [
        (name, math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]) / tall / real,
         min(points[a][2], points[b][2]), max(jump(a), jump(b)) / tall)
        for name, a, b, real in SEGMENTS if inside(a) and inside(b)
    ]


def julgar(segments, regua=1.0):
    """{estado, corpo}: `corpo` is the body's size for that head, 1 being the person's."""
    segments = [(name, size / regua, sure, jump) for name, size, sure, jump in segments]
    right = [size for _, size, sure, jump in segments if sure >= SURE and jump <= STILL and size >= SMALL_BODY]
    if right:
        return {"estado": "certa", "corpo": round(max(right), 2)}
    seen = [(name, size) for name, size, sure, jump in segments if sure >= SEEN and jump <= LOOSE]
    # the shoulders of somebody sideways are short on their own: the trunk has to say it too
    if {name for name, _ in seen} == {"ombros", "tronco"} and max(size for _, size in seen) < SMALL_BODY:
        return {"estado": "grande", "corpo": round(max(size for _, size in seen), 2)}

    return {"estado": "sem_medida", "corpo": None}


def regua_de(session, retratos):
    """The person's own body for their head, from (picture, box) of their photos; 1 when no photo shows it."""
    sizes = []
    for picture, box in retratos:
        lido = julgar(segmentos(session, picture, box))
        if lido["estado"] == "certa":
            sizes.append(lido["corpo"])

    return max(PERSON[0], min(PERSON[1], statistics.median(sizes))) if sizes else 1.0


def do_clipe(lidos):
    """The verdict of a clip from its frames': one frame misread does not refuse it, nor does one approve it."""
    big = [r["corpo"] for r in lidos if r["estado"] == "grande"]
    right = [r["corpo"] for r in lidos if r["estado"] == "certa"]
    if len(big) >= 2 and len(big) > len(right):
        return {"estado": "grande", "corpo": min(big)}
    if len(right) * 2 > len(lidos) and len(right) >= 2 and not big:
        return {"estado": "certa", "corpo": min(right)}

    return {"estado": "sem_medida", "corpo": None}


def frase(lido):
    """What is said of a big head."""
    return (f"cabeça grande para o corpo (o corpo tem {round(lido['corpo'] * 100)}% do tamanho que essa cabeça pede): "
            "não use")
