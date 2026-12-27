# The face's mesh: 478 points of ONE face (the forehead, the chin, the lips, the lids), for what YuNet's five
# points cannot say (2026-12-26, CONTRATO_PEDIDOS 229): is the head down, is the mouth closed, are the eyes open.
#
# Why a second model: measured on the clone photos of Cliente A, the nose's place between the eyes and the mouth
# (YuNet) gave the bad photo with the head down the SAME number as a good one (0,58 each). The mesh's own angle
# (forehead to chin) told them apart: -14° the two with the head down, -10° to -1° the good ones.
#
# MediaPipe's Face Landmarker, Apache-2.0 (`modelos/LEIA.md`), 2,5 MB, on LiteRT (already in the order image, for
# `musica`). A machine without LiteRT or the model: `Malha.abrir()` is None and nobody fails for it.
import math
import os

MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "modelos", "malha-do-rosto-478.tflite")
SIDE = 256
# the cut around the face the model was made for: this many times the face's box
ROOM = 1.5
# the angle trembles about 1° with the cut: read in these cuts (moved x, moved y, in faces), the middle one stays
CUTS = ((0, 0), (0.05, 0), (-0.05, 0), (0, 0.05), (0, -0.05))
# turned further than this the mesh's up-and-down angle is wrong (a real -53° turn: 4° read, 33° true)
TURNED = 35.0


class Malha:
    def __init__(self, run):
        self.run = run
        self.entrada = run.get_input_details()[0]["index"]
        # the only output with 478 points of (x, y, z)
        self.saida = next(d["index"] for d in run.get_output_details() if int(d["shape"][-1]) == 478 * 3)

    @staticmethod
    def abrir():
        """The model ready, or None on a machine without it."""
        try:
            from ai_edge_litert.interpreter import Interpreter
        except ImportError:
            return None
        if not os.path.isfile(MODEL):
            return None
        # by its bytes, never its path (`musica.py`: a Windows folder with an accent)
        with open(MODEL, "rb") as lido:
            modelo = lido.read()
        run = Interpreter(model_content=modelo, num_threads=2)
        run.allocate_tensors()

        return Malha(run)

    def pontos(self, picture, box, points, dx=0.0, dy=0.0):
        """The 478 points in a cut with the eyes level (y down, z negative = nearer the camera)."""
        import numpy as np
        from PIL import Image

        (rx, ry), (lx, ly) = points[0], points[1]
        turn = math.atan2(ly - ry, lx - rx)
        tall = box[3] - box[1]
        cx, cy = (box[0] + box[2]) / 2 + dx * tall, (box[1] + box[3]) / 2 + dy * tall
        scale = ROOM * max(box[2] - box[0], tall) / SIDE
        c, s, half = math.cos(turn) * scale, math.sin(turn) * scale, SIDE / 2
        cut = picture.transform((SIDE, SIDE), Image.AFFINE,
                                (c, -s, cx - half * c + half * s, s, c, cy - half * s - half * c), Image.BICUBIC)
        self.run.set_tensor(self.entrada, (np.asarray(cut, dtype=np.float32) / 255)[None])
        self.run.invoke()

        return self.run.get_tensor(self.saida).reshape(478, 3).copy()

    def na_imagem(self, picture, box, points):
        """The 478 points (x, y) in the picture's own pixels: `pontos`' cut undone."""
        import numpy as np

        p = self.pontos(picture, box, points)[:, :2]
        if float(p.max()) <= 2:  # a build of the model that answers 0..1
            p = p * SIDE
        (rx, ry), (lx, ly) = points[0], points[1]
        turn = math.atan2(ly - ry, lx - rx)
        tall = box[3] - box[1]
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        scale = ROOM * max(box[2] - box[0], tall) / SIDE
        c, s = math.cos(turn) * scale, math.sin(turn) * scale
        x, y = p[:, 0] - SIDE / 2, p[:, 1] - SIDE / 2

        return np.stack([cx + c * x - s * y, cy + s * x + c * y], axis=1)

    def medir(self, picture, box, points, cuts=CUTS):
        """{cabeca, giro (degrees), boca, labios, olho}: the middle of what each cut says."""
        import statistics

        lidas = [medidas(self.pontos(picture, box, points, dx, dy)) for dx, dy in cuts]

        return {key: statistics.median(m[key] for m in lidas) for key in lidas[0]}


def medidas(p):
    """`cabeca`: 0 = level with the camera, negative = the head down. `giro`: 0 = facing it. `boca`: the gap between
    the lips over the eyes' outer width (closed: 0,01); `labios`: from corner to corner, the same way (an "o": less
    than the person's own). `olho`: the lids' gap over the eye's width (a blink: 0,1)."""
    up, across = p[10] - p[152], p[263] - p[33]

    def far(a, b):
        return math.dist(p[a], p[b])

    return {
        "cabeca": math.degrees(math.atan2(up[2], -up[1])),
        "giro": math.degrees(math.atan2(across[2], across[0])),
        "boca": far(13, 14) / max(1e-6, far(33, 263)),
        "labios": far(61, 291) / max(1e-6, far(33, 263)),
        "olho": (far(159, 145) / max(1e-6, far(33, 133)) + far(386, 374) / max(1e-6, far(362, 263))) / 2,
    }
