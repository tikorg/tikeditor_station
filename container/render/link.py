# A post's link downloaded (2026-11-26, CONTRATO_PEDIDOS 117): the `link` engine. Run with `python -I`, in a
# sandbox of the order image (the executor's: read-only root, uid 1001, no capability, CPU/memory/pids limits),
# on a network of its own whose ONLY way out is the station's guarded proxy (`HTTPS_PROXY` / `HTTP_PROXY` in the
# environment, with the capture's word; never in the argv). Everything it downloads is untrusted: it lands in
# `--saida` only, and is read by ffprobe / ffmpeg, never opened by anything else.
#
#   python -I link.py --link <url> --rede instagram|facebook|x|tiktok|youtube --saida <folder>
#                     [--max-itens 20] [--max-bytes 314572800] [--prazo 540] [--local]
#
# What it does, by network (plan "Decidido (fase 1)" and the owner's decisions of 2026-11-26; sonda rounds 6, 7):
# - Instagram, Facebook, X, TikTok: `yt-dlp -J` ONCE (only the five networks' extractors: never the generic one,
#   so a post never leads to another site). The post's items come from `entries` (a carousel, an X post with two
#   videos) or the info itself (one item). A video item: yt-dlp downloads it by its index (`--playlist-items`),
#   with the format rule (h264 up to 1080, the video's own audio; TikTok never the watermarked `download`). A photo
#   item (no format: an Instagram photo, a carousel's photo): the entry's best thumbnail IS the full photo,
#   fetched here through the proxy. Then btch as the fallback (`/igdl`, `/fbdown`, `/twitter`, `/ttdl`).
# - TikTok: a `/photo/` link is asked as `/video/` (yt-dlp knows only that form); an item whose formats are
#   audio only is a POST OF PHOTOS: gallery-dl takes its pictures (never its audio track: an audio attachment
#   would change who speaks in the order).
# - SMVD (RapidAPI's "Social Media Video Downloader" v3, 2026-11-26, the owner: "deixa essa API tbm de reserva"):
#   YouTube's FIRST way (yt-dlp is refused there, "not a bot"), the others' second, after yt-dlp (a TikTok post of
#   photos: after gallery-dl), before btch. Its key comes ONLY in the environment (`TIK_LINK_SMVD_KEY`; absent =
#   no SMVD); its own calls are spaced and a 429 backed off; a quota that ran out is said (`smvd` line) and the
#   next tool runs. YouTube's direct links are bound to SMVD's own address: only its render (`renderableFormats`
#   → `executionUrl` → the SSE status → `output.url`) is downloaded.
# - btch: BTCH_TENTATIVAS (5) tries on every network, 5 s apart; a try is its answer AND its files.
# - What a file IS comes from ffprobe, never from its extension or the tool: a video that is not h264 (the HEVC
#   of btch's TikTok, a VP9) is made h264 here (libx264), any video ends as an mp4; a picture that is not JPEG,
#   PNG or WebP becomes a JPEG; a file with no picture is dropped on a TikTok post of photos and fails anything
#   else.
# - ALL OR NOTHING per post: every item it lists (the first `--max-itens`) arrives, or the next tool is tried,
#   or the post fails. The post's files together stay under `--max-bytes`, inside `--prazo` seconds (the
#   transcode included).
#
# - (2026-12-15, CONTRATO_PEDIDOS 182) `--local`: the account's agent's own machine (the npm package), on its own
#   internet (docker's default network, no proxy of ours): yt-dlp on EVERY network, YouTube too (a home address is
#   not refused as ours is; its JS challenges by the image's node), a 2nd try of yt-dlp when time is left (at 720
#   only when the 1st listed the video and did not bring it: past the file's bytes at 1080), gallery-dl
#   for a TikTok post of photos, and NOTHING else (no SMVD: no key there; no btch): a failure goes back to our
#   station, which tries its other ways. A YouTube link is its one video, never the playlist it names.
#
# NDJSON on stdout, one object per line:
#   {"tipo":"meta","meta":{"autor","titulo","duracaoS","itens","capa"}}   as soon as the post is known
#   {"tipo":"baixando","baixando":{"baixados","total","item","itens"}}   at most one a second while files come (199):
#       the post's bytes so far; `total` null when nobody says it and for several items; `item` of `itens`, null for one
#   {"tipo":"item","item":{"n","arquivo","tipo","mime","bytes","largura","altura","duracaoS"}}   each file kept
#   {"tipo":"smvd","cota":{"restante","reset","esgotada"}}   what SMVD's headers said of the month's quota
#   {"tipo":"ok","resultado":{"via","itens","arquivos":[...]}}   (exit 0)
#   {"tipo":"erro","erro":{"codigo","mensagem"}}   (exit 1): `nao_baixou`, `grande`, `prazo`, `endereco`
# `capa` is `capa.jpg` (~160 px wide, from the post's thumbnail) in `--saida`, or null. Files are `item-NN.<ext>`
# in `--saida`; the tools' own folders under it are removed at the end.
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

REDES = ("instagram", "facebook", "x", "tiktok", "youtube")
# only these extractors: a link inside a post (a card to GitHub) is never followed to another site
EXTRATORES = r"instagram.*,twitter.*,facebook.*,tiktok.*,vm\.tiktok,youtube.*"
REGRA = {
    "tiktok": ("b[vcodec=h264][format_id!=download]/b", "vcodec:h264,res:1080,br"),
    "padrao": ("bv*+ba/b", "vcodec:h264,res:1080,acodec:aac"),
}
BTCH = os.environ.get("TIK_LINK_BTCH") or "https://backend1.tioo.eu.org"
BTCH_HEADERS = {"user-agent": "btch/6.0.23", "x-client-version": "6.0.23"}
BTCH_ROTA = {"instagram": "/igdl", "facebook": "/fbdown", "x": "/twitter", "tiktok": "/ttdl", "youtube": "/youtube"}
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
JSON_MAX = 8 * 1024 * 1024
FOTO_MAX = 40 * 1024 * 1024
CAPA_MAX = 8 * 1024 * 1024
IMAGENS = {"mjpeg": ("jpg", "image/jpeg"), "png": ("png", "image/png"), "webp": ("webp", "image/webp")}
DETALHE = 300
# the addresses a tool's answer may point the engine to (the proxy lets only 80 and 443 through anyway)
WEB = ("https://", "http://")
# between two tries of btch's YouTube route, seconds
ESPERA = float(os.environ.get("TIK_LINK_ESPERA") or 5)
# btch's tries, on every network (the last way: after SMVD), ESPERA apart
BTCH_TENTATIVAS = 5
# SMVD: its key (the station's; never in the argv), its address (a test's fake via TIK_LINK_SMVD), the spacing of
# its calls (back-to-back calls get 429), the backoff of a 429, and how long a YouTube render may take
SMVD = (os.environ.get("TIK_LINK_SMVD") or "https://social-media-video-downloader.p.rapidapi.com").rstrip("/")
SMVD_ESPACO = float(os.environ.get("TIK_LINK_SMVD_ESPACO") or 2.5)
SMVD_429 = tuple(float(x) for x in (os.environ.get("TIK_LINK_SMVD_429") or "5,10").split(",") if x.strip())
SMVD_RENDER_S = 150
SMVD_FORMATOS = ("1080p", "720p")


class Falha(Exception):
    def __init__(self, codigo, mensagem):
        super().__init__(mensagem)
        self.codigo = codigo
        self.mensagem = mensagem


def dizer(**linha):
    print(json.dumps(linha, ensure_ascii=False), flush=True)


def curto(texto, n=DETALHE):
    """A tool's last words, the addresses cut to their host (never a signed URL in a log)."""
    linhas = [l for l in (texto or "").strip().splitlines() if l.strip()]
    if not linhas:
        return ""
    return re.sub(r"https?://\S+", lambda m: (urllib.parse.urlsplit(m.group(0)).hostname or "") + "/…", linhas[-1])[:n]


class Andamento:
    """(2026-12-22, CONTRATO_PEDIDOS 199) How far the post is, for the person's screen: never the post's failure."""

    CADA = float(os.environ.get("TIK_LINK_ANDAMENTO") or 1)

    def __init__(self):
        self.recomecar(1)

    def recomecar(self, itens):
        """A tool starts the post, `itens` files in all."""
        self.itens = itens
        self.feitos = 0
        self.antes = 0
        self.agora = 0
        self.total = None
        self.dito = 0.0

    def anotar(self, n, total=None):
        """The file being downloaded has `n` bytes of `total` (None: nobody says)."""
        self.agora = n
        self.total = total
        if time.monotonic() - self.dito >= self.CADA:
            self.dizer()

    def fechar(self, n=None):
        """That file is here: the next one."""
        self.antes += self.agora if n is None else n
        self.agora = 0
        self.feitos += 1

    def dizer(self):
        self.dito = time.monotonic()
        varios = self.itens > 1
        dizer(tipo="baixando", baixando={
            "baixados": int(self.antes + self.agora),
            "total": None if varios or not self.total else int(max(self.total, self.agora)),
            "item": min(self.feitos + 1, self.itens) if varios else None,
            "itens": self.itens if varios else None})


ANDAMENTO = Andamento()


class Prazo:
    def __init__(self, segundos):
        self.fim = time.monotonic() + segundos

    def resta(self, minimo=1.0):
        r = self.fim - time.monotonic()
        if r < minimo:
            raise Falha("prazo", "o tempo do download acabou")
        return r


def ytdlp_cmd():
    return os.environ.get("TIK_LINK_YTDLP") or shutil.which("yt-dlp") or "/usr/local/bin/yt-dlp"


def gallerydl_cmd():
    dado = os.environ.get("TIK_LINK_GALLERYDL")
    if dado:
        # a JSON list keeps a path with spaces whole (the desktop app's kit: `Application Support`)
        return json.loads(dado) if dado.lstrip().startswith("[") else dado.split()
    return ["/opt/gallerydl/bin/python", "-I", "-m", "gallery_dl"]


def rodar(args, prazo, cwd):
    try:
        return subprocess.run(args, capture_output=True, text=True, timeout=prazo.resta(), cwd=cwd,
                              stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        raise Falha("prazo", f"{os.path.basename(args[0])} passou do tempo")


def inteiro(texto):
    try:
        return int(float(texto))
    except (TypeError, ValueError, OverflowError):
        return None


# (199) yt-dlp's own lines while it downloads: the size of the video (its picture and its sound together, `before_dl`)
# and the bytes of the file it is on (the picture's, then the sound's)
ANDAMENTO_YTDLP = ["--progress", "--newline", "--progress-delta", "1",
                   "--print", "before_dl:TAMANHO %(filesize,filesize_approx)s",
                   "--progress-template",
                   "download:ANDA %(progress.downloaded_bytes)s %(progress.total_bytes,progress.total_bytes_estimate)s"
                   " %(progress.filename)s"]


class LinhasDoYtdlp:
    """(199) What yt-dlp prints while it downloads, read line by line into ANDAMENTO."""

    def __init__(self):
        self.tamanho = None
        self.arquivo = None
        self.antes = 0
        self.n = 0

    def ler(self, linha):
        """True when the line was only the screen's."""
        m = re.match(r"^TAMANHO (\S+)$", linha)
        if m:
            self.tamanho, self.arquivo, self.antes, self.n = inteiro(m.group(1)), None, 0, 0
            return True
        m = re.match(r"^ANDA (\S+) (\S+) (.*)$", linha)
        if m:
            n, total = inteiro(m.group(1)), inteiro(m.group(2))
            if n is None:
                return True
            if m.group(3) != self.arquivo:
                self.antes += self.n
                self.arquivo = m.group(3)
            self.n = n
            # a size nobody said for the whole: the file's own, when it is the only one so far
            todo = self.tamanho or (total if not self.antes else None)
            ANDAMENTO.anotar(self.antes + n, todo)
            return True
        if linha.startswith("ARQUIVO "):
            ANDAMENTO.fechar()
        return False


def rodar_andando(args, prazo, cwd):
    """As `rodar`, its lines read as they come (the progress into ANDAMENTO, the others kept)."""
    p = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.PIPE, stdin=subprocess.DEVNULL,
                         text=True, errors="replace", cwd=cwd)
    passou = threading.Event()

    def matar():
        passou.set()
        p.kill()

    relogio = threading.Timer(prazo.resta(), matar)
    relogio.daemon = True
    relogio.start()
    leitor = LinhasDoYtdlp()
    erros = []
    # (its own thread: a full stderr pipe would stop yt-dlp)
    outra = threading.Thread(target=lambda: erros.extend(p.stderr), daemon=True)
    outra.start()
    ditas = []
    try:
        for linha in p.stdout:
            try:
                if leitor.ler(linha.strip()):
                    continue
            except Exception:  # noqa: BLE001 — the screen's only
                pass
            ditas.append(linha)
        p.wait()
        outra.join(5)
    finally:
        relogio.cancel()
        if p.poll() is None:
            p.kill()
            p.wait()
    if passou.is_set():
        raise Falha("prazo", f"{os.path.basename(args[0])} passou do tempo")
    return subprocess.CompletedProcess(args, p.returncode, "".join(ditas), "".join(erros))


def base_ytdlp(rede=None, andando=False):
    args = [ytdlp_cmd(), "--ignore-config", "--no-cache-dir", "--use-extractors", EXTRATORES,
            "--socket-timeout", "20", "--retries", "2", "--no-warnings"]
    args += ANDAMENTO_YTDLP if andando else ["--no-progress"]
    # (182, `--local` only: our station never asks YouTube) its JS challenges solved by the image's node
    if rede == "youtube" and shutil.which("node"):
        args += ["--js-runtimes", "node"]
    return args


def baixar_url(url, destino, limite, prazo, headers=None, max_json=None, do_post=True):
    """GET through the proxy of the environment (urllib reads HTTPS_PROXY), at most `limite` bytes.
    `do_post`: one of the post's files (its bytes are the screen's progress), never its cover."""
    pedido = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(pedido, timeout=min(60, prazo.resta())) as resposta:
        if max_json is not None:
            return resposta.read(max_json + 1)[:max_json]
        n = 0
        tamanho = inteiro(resposta.headers.get("Content-Length"))
        with open(destino, "wb") as saida:
            while True:
                # (what is there now: a whole MB of a slow link would hold the progress)
                pedaco = resposta.read1(1 << 20)
                if not pedaco:
                    break
                n += len(pedaco)
                if n > limite:
                    raise Falha("grande", "um arquivo do post passou do tamanho máximo")
                saida.write(pedaco)
                prazo.resta()
                if do_post:
                    ANDAMENTO.anotar(n, tamanho)
    if do_post:
        ANDAMENTO.fechar(n)
    return n


def ffprobe(caminho, prazo):
    p = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "stream=codec_type,codec_name,width,height:stream_disposition=attached_pic"
                        ":format=format_name,duration",
                        "-of", "json", caminho], capture_output=True, text=True, timeout=min(60, prazo.resta()))
    try:
        dados = json.loads(p.stdout or "{}")
    except ValueError:
        return None
    # an audio file's cover art is a "video" stream marked attached_pic: never the post's picture
    video = [s for s in dados.get("streams", []) if s.get("codec_type") == "video"
             and not (s.get("disposition") or {}).get("attached_pic")]
    audio = [s for s in dados.get("streams", []) if s.get("codec_type") == "audio"]
    fmt = dados.get("format", {}) or {}
    try:
        duracao = float(fmt.get("duration"))
    except (TypeError, ValueError):
        duracao = None
    return {"video": video[0] if video else None, "audio": audio[0] if audio else None,
            "formato": fmt.get("format_name") or "", "duracao": duracao}


def e_imagem(sondado):
    v = sondado and sondado["video"]
    if not v:
        return False
    # a still: an image codec, or a "video" of one frame with no length (image2, *_pipe)
    return v.get("codec_name") in IMAGENS or ("image2" in sondado["formato"] or sondado["formato"].endswith("_pipe"))


def assentar(origem, n, pasta, prazo, so_imagens):
    """One downloaded file made a file of the post (or None when it is to be dropped): what ffprobe says it is."""
    sondado = ffprobe(origem, prazo)
    if not sondado or not sondado["video"]:
        # no picture at all: a TikTok post of photos' audio track is dropped, anything else fails the post
        if so_imagens:
            return None
        raise Falha("nao_baixou", "um item do post veio sem imagem")
    if e_imagem(sondado):
        codec = sondado["video"].get("codec_name")
        if codec in IMAGENS:
            ext, mime = IMAGENS[codec]
            final = os.path.join(pasta, f"item-{n:02d}.{ext}")
            os.replace(origem, final)
        else:
            ext, mime = "jpg", "image/jpeg"
            final = os.path.join(pasta, f"item-{n:02d}.jpg")
            p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", origem, "-frames:v", "1", "-q:v", "2", final],
                               capture_output=True, text=True, timeout=min(120, prazo.resta()))
            if p.returncode != 0 or not os.path.isfile(final):
                raise Falha("nao_baixou", "uma imagem do post não pôde ser lida")
            os.remove(origem)
        sondado = ffprobe(final, prazo) or sondado
        v = sondado["video"] or {}
        return {"n": n, "arquivo": os.path.basename(final), "tipo": "imagem", "mime": mime,
                "bytes": os.path.getsize(final), "largura": v.get("width"), "altura": v.get("height"), "duracaoS": None}
    # (a "post of photos" that turned out a video is still a file of the post)
    final = os.path.join(pasta, f"item-{n:02d}.mp4")
    codec = sondado["video"].get("codec_name")
    audio = sondado["audio"]
    if codec == "h264" and "mp4" in sondado["formato"] and (not audio or audio.get("codec_name") == "aac"):
        os.replace(origem, final)
    else:
        # the editor's Chrome plays h264: HEVC (btch's TikTok), VP9, AV1 made h264; a h264 in another box remuxed
        copiar = codec == "h264"
        args = ["ffmpeg", "-v", "error", "-y", "-i", origem, "-map", "0:v:0", "-map", "0:a:0?"]
        args += ["-c:v", "copy"] if copiar else ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                                                  "-pix_fmt", "yuv420p"]
        args += ["-c:a", "copy"] if audio and audio.get("codec_name") == "aac" else ["-c:a", "aac", "-b:a", "128k"]
        args += ["-movflags", "+faststart", final]
        p = subprocess.run(args, capture_output=True, text=True, timeout=prazo.resta())
        if p.returncode != 0 or not os.path.isfile(final):
            raise Falha("nao_baixou", f"o vídeo do post não pôde ser convertido: {curto(p.stderr)}")
        os.remove(origem)
    sondado = ffprobe(final, prazo) or sondado
    v = sondado["video"] or {}
    return {"n": n, "arquivo": os.path.basename(final), "tipo": "video", "mime": "video/mp4",
            "bytes": os.path.getsize(final), "largura": v.get("width"), "altura": v.get("height"),
            "duracaoS": round(sondado["duracao"], 3) if sondado["duracao"] else None}


def autor_de(rede, info):
    if rede == "instagram":
        nome = info.get("channel") or None
        return f"@{nome}" if nome else (info.get("uploader") or None)
    if rede == "tiktok":
        nome = info.get("uploader") or None
        return f"@{nome}" if nome else (info.get("channel") or None)
    if rede == "x":
        nome = info.get("uploader_id") or None
        return f"@{nome}" if nome else (info.get("uploader") or None)
    return info.get("uploader") or info.get("channel") or None


def titulo_de(info, rede=None):
    # (182) a YouTube video's description is its channel's links: its title says what it is
    if rede == "youtube":
        texto = info.get("title") or info.get("description") or ""
    else:
        texto = info.get("description") or info.get("title") or ""
    texto = re.sub(r"\s+", " ", str(texto)).strip()
    return texto[:300] or None


def melhor_capa(info):
    if isinstance(info.get("thumbnail"), str):
        return info["thumbnail"]
    capas = [t for t in (info.get("thumbnails") or []) if isinstance(t, dict) and t.get("url")]
    return capas[-1]["url"] if capas else None


def fazer_capa(url, pasta, prazo, headers=None, de_arquivo=None):
    """`capa.jpg`, ~160 px wide, from the post's thumbnail (or a photo of it already here); None when none."""
    bruta = os.path.join(pasta, "capa.bruta")
    final = os.path.join(pasta, "capa.jpg")
    try:
        if de_arquivo:
            origem = de_arquivo
        elif url and url.startswith(WEB):
            baixar_url(url, bruta, CAPA_MAX, prazo, headers=headers, do_post=False)
            origem = bruta
        else:
            return None
        p = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", origem, "-frames:v", "1",
                            "-vf", "scale=160:-2", "-q:v", "5", final],
                           capture_output=True, timeout=min(30, prazo.resta()))
        return "capa.jpg" if p.returncode == 0 and os.path.isfile(final) else None
    except Exception:  # noqa: BLE001 — a cover is the screen's only: never the post's failure
        return None
    finally:
        if os.path.exists(bruta):
            os.remove(bruta)


def json_ytdlp(link, prazo, pasta, rede=None):
    # (182) a YouTube link is its one video, never the playlist it names (`&list=`)
    lista = "--no-playlist" if rede == "youtube" else "--yes-playlist"
    p = rodar(base_ytdlp(rede) + ["-J", "--ignore-no-formats-error", lista, link], prazo, pasta)
    try:
        info = json.loads(p.stdout or "null")
    except ValueError:
        info = None
    if not isinstance(info, dict):
        raise Falha("nao_baixou", f"yt-dlp não leu o post: {curto(p.stderr)}")
    return info


def tipo_do_item(entrada):
    formatos = [f for f in (entrada.get("formats") or []) if isinstance(f, dict)]
    if any(f.get("vcodec") not in (None, "none") for f in formatos):
        return "video"
    # an Instagram photo has no format; a TikTok post of photos has only its audio track
    return "foto" if not formatos else "so_audio"


def por_ytdlp(rede, link, pasta, prazo, maximo, sabido, altura=1080):
    """The post by yt-dlp: (meta, files downloaded as (n, path), total items) or a Falha. What it learned of the
    post before failing stays in `sabido` (the meta, the items): the fallback must bring all of them."""
    alvo = link
    if rede == "tiktok":
        # yt-dlp knows a TikTok post only as /video/ (a /photo/ link is the same id)
        alvo = re.sub(r"/photo/(\d+)", r"/video/\1", link)
    info = json_ytdlp(alvo, prazo, pasta, rede)
    entradas = info.get("entries")
    lista = [e for e in entradas] if isinstance(entradas, list) else [info]
    total = len(lista)
    if not total:
        raise Falha("nao_baixou", "o post não tem nenhum item")
    lista = lista[:maximo]
    if any(not isinstance(e, dict) for e in lista):
        raise Falha("nao_baixou", "um item do post não está disponível")
    tipos = [tipo_do_item(e) for e in lista]
    # (182) a YouTube link is a video, always: no video format (seen once on a home address, 2026-12-15: the
    # page with only its thumbnail; the same link brought its video right after) is a failure, never a photo of
    # its thumbnail
    if rede == "youtube" and any(t != "video" for t in tipos):
        raise Falha("nao_baixou", "yt-dlp não viu o vídeo do YouTube (nenhum formato de vídeo)")
    primeiro = lista[0]
    meta = {
        "autor": autor_de(rede, info) or autor_de(rede, primeiro),
        "titulo": titulo_de(info, rede) or titulo_de(primeiro, rede),
        "duracaoS": primeiro.get("duration") if tipos[0] == "video" else None,
        "itens": total,
    }
    capa_url = melhor_capa(info) or melhor_capa(primeiro)
    meta["capa"] = fazer_capa(capa_url, pasta, prazo, headers=primeiro.get("http_headers"))
    dizer(tipo="meta", meta=meta)
    sabido["meta"] = meta
    sabido["total"] = total

    if "so_audio" in tipos:
        if rede != "tiktok":
            raise Falha("nao_baixou", "um item do post só tem som")
        return meta, por_gallerydl(link, pasta, prazo, maximo), "gallery-dl", total

    ANDAMENTO.recomecar(len(lista))
    baixados = {}
    tmp = os.path.join(pasta, "yt")
    os.makedirs(tmp, exist_ok=True)
    playlist = isinstance(entradas, list)

    # the photos: the entry's best thumbnail is the full picture
    falhas = []
    for i, (entrada, tipo) in enumerate(zip(lista, tipos), start=1):
        if tipo != "foto":
            continue
        url = melhor_capa(entrada)
        destino = os.path.join(tmp, f"foto-{i:02d}")
        try:
            if not url or not url.startswith(WEB):
                raise Falha("nao_baixou", "a foto não tem endereço")
            baixar_url(url, destino, FOTO_MAX, prazo, headers=entrada.get("http_headers"))
            baixados[i] = destino
        except Falha as erro:
            if erro.codigo in ("prazo", "grande"):
                raise
            falhas.append(i)
        except Exception:  # noqa: BLE001
            falhas.append(i)
    if falhas:
        # the photos that did not come by hand: yt-dlp's own thumbnail writer, one call
        p = rodar(base_ytdlp(rede) + ["--ignore-no-formats-error", "--skip-download", "--write-thumbnail",
                                  "--yes-playlist", "--playlist-items", ",".join(map(str, falhas)),
                                  "-o", "thumbnail:capa-%(playlist_index)s.%(ext)s",
                                  "-o", "capa-%(playlist_index)s.%(ext)s", alvo], prazo, tmp)
        for i in falhas:
            nomes = (f"capa-{i}.", "capa-NA.") if not playlist else (f"capa-{i}.",)
            achados = [f for f in os.listdir(tmp) if f.startswith(nomes) and not f.endswith(".part")]
            if not achados:
                raise Falha("nao_baixou", f"a foto {i} do post não veio: {curto(p.stderr)}")
            baixados[i] = os.path.join(tmp, achados[0])

    # the videos: one call, each by its index, the format rule; the path each landed on printed by yt-dlp
    videos = [i for i, tipo in enumerate(tipos, start=1) if tipo == "video"]
    if videos:
        formato, ordem = REGRA["tiktok" if rede == "tiktok" else "padrao"]
        # (182) the agent's 2nd try, after a video that did not come, asks a smaller picture
        ordem = ordem.replace("res:1080", f"res:{altura}")
        args = base_ytdlp(rede, andando=True) + ["-f", formato, "-S", ordem, "--max-filesize", "300M",
                               "-o", "video-%(playlist_index)s.%(ext)s",
                               "--print", "after_move:ARQUIVO %(playlist_index)s %(filepath)s"]
        if playlist:
            args += ["--yes-playlist", "--playlist-items", ",".join(map(str, videos))]
        else:
            args += ["--no-playlist"]
        p = rodar_andando(args + [alvo], prazo, tmp)
        for linha in (p.stdout or "").splitlines():
            m = re.match(r"^ARQUIVO (\d+|NA) (.+)$", linha.strip())
            if not m:
                continue
            i = 1 if m.group(1) == "NA" else int(m.group(1))
            caminho = os.path.realpath(os.path.join(tmp, m.group(2)))
            # only a file of its own folder: a path printed elsewhere is never taken
            if i in videos and os.path.dirname(caminho) == os.path.realpath(tmp) and os.path.isfile(caminho):
                baixados[i] = caminho
        faltam = [i for i in videos if i not in baixados]
        if faltam:
            raise Falha("nao_baixou", f"{SEM_O_VIDEO} {faltam[0]}: {curto(p.stderr)}")

    if len(baixados) != len(lista):
        raise Falha("nao_baixou", "o post veio pela metade")
    return meta, [(i, baixados[i]) for i in sorted(baixados)], "yt-dlp", total


# the words of a video yt-dlp listed and did not bring (past `--max-filesize` it skips the file with no word)
SEM_O_VIDEO = "yt-dlp não baixou o vídeo"


def por_gallerydl(link, pasta, prazo, maximo):
    """A TikTok post of photos: its pictures by gallery-dl (the audio track comes too and is dropped later)."""
    tmp = os.path.join(pasta, "gdl")
    os.makedirs(tmp, exist_ok=True)
    p = rodar(gallerydl_cmd() + ["--config-ignore", "-D", tmp, "-f", "{num:>03}.{extension}",
                                 "--range", f"1-{maximo + 1}", link], prazo, pasta)
    arquivos = sorted(f for f in os.listdir(tmp) if re.match(r"^\d{3}\.[A-Za-z0-9]{1,5}$", f))
    if p.returncode != 0 or not arquivos:
        raise Falha("nao_baixou", f"gallery-dl não baixou o post: {curto(p.stderr)}")
    # num 0 is the post's audio; the pictures are 1…
    return [(int(f[:3]), os.path.join(tmp, f)) for f in arquivos]


def btch_json(rota, link, prazo):
    url = f"{BTCH}{rota}?{urllib.parse.urlencode({'url': link})}"
    corpo = baixar_url(url, None, 0, prazo, headers=BTCH_HEADERS, max_json=JSON_MAX)
    dados = json.loads(corpo.decode("utf-8", "replace"))
    if not isinstance(dados, dict):
        raise Falha("nao_baixou", "o btch não respondeu um objeto")
    return dados


def urls_de(dados, chaves):
    achadas = []

    def andar(no, chave=""):
        if isinstance(no, dict):
            for k, v in no.items():
                andar(v, k)
        elif isinstance(no, list):
            for v in no:
                andar(v, chave)
        elif isinstance(no, str) and no.startswith(WEB) and chave in chaves:
            achadas.append(no)
    andar(dados)
    vistas = []
    for u in achadas:
        if u not in vistas:
            vistas.append(u)
    return vistas


def meta_do_btch(dados, itens, pasta, prazo):
    """What btch says of the post (its author, title, cover), said at once."""
    autor = dados.get("author") or dados.get("creator") or dados.get("channel")
    meta = {"autor": str(autor)[:80] if autor else None,
            "titulo": (re.sub(r"\s+", " ", str(dados.get("title") or "")).strip()[:300] or None),
            "duracaoS": None, "itens": itens}
    capa = urls_de(dados, {"thumbnail", "thumb", "cover"})
    meta["capa"] = fazer_capa(capa[0] if capa else None, pasta, prazo)
    dizer(tipo="meta", meta=meta)
    return meta


class SemSmvd(Falha):
    """SMVD is not to be called again in this run (no key, the quota out): the next tool, at once."""


_smvd_ultima = [0.0]


def smvd_chave():
    return (os.environ.get("TIK_LINK_SMVD_KEY") or "").strip() or None


def smvd_get(caminho, params, prazo):
    """One SMVD call: spaced from the one before, a 429 backed off; the envelope, or a Falha / SemSmvd."""
    chave = smvd_chave()
    if not chave:
        raise SemSmvd("sem_smvd", "smvd: sem chave")
    url = f"{SMVD}{caminho}?{urllib.parse.urlencode(params)}"
    host = urllib.parse.urlsplit(SMVD).hostname or ""
    esperas = list(SMVD_429)
    while True:
        falta = _smvd_ultima[0] + SMVD_ESPACO - time.monotonic()
        if falta > 0:
            time.sleep(min(falta, max(0, prazo.resta(falta + 1) - 1)))
        _smvd_ultima[0] = time.monotonic()
        pedido = urllib.request.Request(url, headers={"X-RapidAPI-Key": chave, "X-RapidAPI-Host": host,
                                                       "User-Agent": UA})
        try:
            with urllib.request.urlopen(pedido, timeout=min(90, prazo.resta())) as resposta:
                cota_de(resposta.headers)
                corpo = resposta.read(JSON_MAX + 1)[:JSON_MAX]
        except urllib.error.HTTPError as erro:
            texto = erro.read(2000).decode("utf-8", "replace")
            if erro.code == 429:
                restante = cota_de(erro.headers)
                if restante == 0 or re.search(r"quota|exceeded|monthly|upgrade", texto, re.I):
                    # (said once: the headers' line above already said it when they had the count)
                    if restante != 0:
                        dizer(tipo="smvd", cota={"restante": restante, "reset": reset_de(erro.headers),
                                                 "esgotada": True})
                    raise SemSmvd("sem_smvd", "smvd: a cota do mês acabou")
                if esperas:
                    time.sleep(min(esperas.pop(0), max(0, prazo.resta(2) - 1)))
                    continue
                raise Falha("nao_baixou", "smvd: 429 (muitos pedidos)")
            if erro.code in (401, 403):
                raise SemSmvd("sem_smvd", f"smvd: {erro.code} (a chave)")
            raise Falha("nao_baixou", f"smvd: http {erro.code}")
        try:
            dados = json.loads(corpo.decode("utf-8", "replace"))
        except ValueError:
            raise Falha("nao_baixou", "smvd: a resposta não é JSON")
        if not isinstance(dados, dict):
            raise Falha("nao_baixou", "smvd: a resposta não é um objeto")
        # (HTTP 200 with the error set: always read first)
        erro = dados.get("error")
        if erro:
            codigo = erro.get("code") if isinstance(erro, dict) else None
            raise Falha("nao_baixou", f"smvd: {codigo or 'erro'}")
        return dados


def cota_de(headers):
    """What the headers say of the month's quota, said to the station (the remaining count, or None)."""
    try:
        restante = int(headers.get("X-RateLimit-Requests-Remaining"))
    except (TypeError, ValueError):
        return None
    dizer(tipo="smvd", cota={"restante": restante, "reset": reset_de(headers), "esgotada": restante <= 0})
    return restante


def reset_de(headers):
    try:
        return int(headers.get("X-RateLimit-Requests-Reset"))
    except (TypeError, ValueError):
        return None


def smvd_pedido(rede, link):
    """The details call of a post: (path, params) by network, or None when the link has no id SMVD takes."""
    alvo = urllib.parse.urlsplit(link)
    if rede == "youtube":
        caminho = alvo.path
        consulta = urllib.parse.parse_qs(alvo.query)
        m = (re.match(r"^/([\w-]{6,})/?$", caminho) if (alvo.hostname or "").endswith("youtu.be")
             else re.match(r"^/(?:shorts|live|embed)/([\w-]{6,})/?$", caminho))
        video = m.group(1) if m else (consulta.get("v") or [None])[0]
        return ("/youtube/v3/video/details", {"videoId": video}) if video else None
    if rede == "instagram":
        m = re.search(r"/(?:p|reels?|tv)/([\w-]+)", alvo.path)
        return ("/instagram/v3/media/post/details", {"shortcode": m.group(1)}) if m else None
    if rede == "x":
        m = re.search(r"/status(?:es)?/(\d+)", alvo.path)
        return ("/twitter/v3/post/details", {"tweetId": m.group(1)}) if m else None
    if rede == "facebook":
        return ("/facebook/v3/post/details", {"url": link})
    if rede == "tiktok":
        return ("/tiktok/v3/post/details", {"url": link})
    return None


def smvd_mp4(videos):
    """The tallest mp4 that carries its own audio (else the tallest mp4); never HLS."""
    def ok(v):
        m = v.get("metadata") or {}
        return (isinstance(v.get("url"), str) and v["url"].startswith(WEB)
                and "mpegurl" not in str(m.get("mime_type") or "").lower()
                and not v["url"].split("?")[0].endswith(".m3u8"))
    vids = [v for v in videos or [] if isinstance(v, dict) and ok(v)]
    altura = lambda v: (v.get("metadata") or {}).get("height") or 0  # noqa: E731
    com_som = [v for v in vids if (v.get("metadata") or {}).get("has_audio")]
    pool = com_som or vids
    return max(pool, key=altura)["url"] if pool else None


def smvd_imagens(images):
    imgs = [i for i in images or [] if isinstance(i, dict) and isinstance(i.get("url"), str) and i["url"].startswith(WEB)]
    return imgs


def smvd_meta(rede, dados, itens, pasta, prazo):
    meta = dados.get("metadata") if isinstance(dados.get("metadata"), dict) else {}
    autor = meta.get("author")
    nome = None
    if isinstance(autor, dict):
        nome = autor.get("username") or autor.get("name")
    elif isinstance(autor, str):
        nome = autor
    if nome and rede in ("instagram", "tiktok", "x") and not str(nome).startswith("@"):
        nome = f"@{nome}"
    post = meta.get("post") if isinstance(meta.get("post"), dict) else {}
    titulo = re.sub(r"\s+", " ", str(meta.get("title") or post.get("text") or "")).strip()[:300] or None
    capa = meta.get("thumbnailUrl") if isinstance(meta.get("thumbnailUrl"), str) else None
    m = {"autor": str(nome)[:80] if nome else None, "titulo": titulo, "duracaoS": None, "itens": itens,
         "capa": fazer_capa(capa, pasta, prazo)}
    dizer(tipo="meta", meta=m)
    return m


def smvd_render(dados, destino, prazo, limite):
    """YouTube: the MP4 SMVD renders (its direct links are bound to its own address): start it, read its
    status until `done`, download `output.url`. True when the file is here."""
    conteudos = dados.get("contents") or []
    feitos = [r for c in conteudos if isinstance(c, dict) for r in (c.get("renderableVideos") or [])
              if isinstance(r, dict) and isinstance(r.get("renderConfig"), dict)]
    if not feitos:
        return False
    cfg = feitos[0]["renderConfig"]
    execucao, sse = cfg.get("executionUrl"), cfg.get("sseStatusUrl")
    if not (isinstance(execucao, str) and execucao.startswith(WEB) and isinstance(sse, str) and sse.startswith(WEB)):
        raise Falha("nao_baixou", "smvd: o render não tem endereço")
    try:
        with urllib.request.urlopen(urllib.request.Request(execucao, headers={"User-Agent": UA}),
                                    timeout=min(60, prazo.resta())) as resposta:
            resposta.read(65536)
    except urllib.error.HTTPError as erro:
        raise Falha("nao_baixou", f"smvd: o render respondeu {erro.code}")
    ate = time.monotonic() + min(SMVD_RENDER_S, prazo.resta())
    ultimo = None
    pedido = urllib.request.Request(sse, headers={"User-Agent": UA, "Accept": "text/event-stream"})
    with urllib.request.urlopen(pedido, timeout=min(60, prazo.resta())) as resposta:
        for bruta in resposta:
            if time.monotonic() > ate:
                raise Falha("nao_baixou", "smvd: o render passou do tempo")
            linha = bruta.decode("utf-8", "replace").strip()
            if not linha.startswith("data:"):
                continue
            try:
                ultimo = json.loads(linha[5:].strip())
            except ValueError:
                continue
            if not isinstance(ultimo, dict):
                continue
            if ultimo.get("status") in ("done", "failed", "not_found", "expired"):
                break
    if not isinstance(ultimo, dict) or ultimo.get("status") != "done":
        raise Falha("nao_baixou", f"smvd: o render {(ultimo or {}).get('status') or 'não terminou'}")
    saida = (ultimo.get("output") or {}).get("url") if isinstance(ultimo.get("output"), dict) else None
    if not (isinstance(saida, str) and saida.startswith(WEB)):
        raise Falha("nao_baixou", "smvd: o render terminou sem arquivo")
    baixar_url(saida, destino, limite, prazo)
    return True


def por_smvd(rede, link, pasta, prazo, maximo, esperados, meta_dita, limite):
    """The post by SMVD: files as (n, path), meta, total; a Falha (the next tool) or SemSmvd (no SMVD now).
    `limite`: the post's bytes (a file past it is no file of ours)."""
    pedido = smvd_pedido(rede, link)
    if not pedido:
        raise Falha("nao_baixou", "smvd: o link não tem o id que ele pede")
    caminho, params = pedido
    tmp = os.path.join(pasta, "smvd")
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp, exist_ok=True)

    if rede == "youtube":
        # 1080p, else 720p: a format SMVD cannot render (`format_unavailable`) or a 1080p past the post's bytes
        # (a 25-minute video: sonda round 10) is asked at the next one
        meta = None
        ultimo = "nenhum formato pra montar"
        for formato in SMVD_FORMATOS:
            dados = smvd_get(caminho, {**params, "renderableFormats": formato}, prazo)
            if meta is None and not meta_dita:
                meta = smvd_meta(rede, dados, 1, pasta, prazo)
            destino = os.path.join(tmp, "s-01")
            ANDAMENTO.recomecar(1)
            try:
                if smvd_render(dados, destino, prazo, limite):
                    return meta, [(1, destino)], 1
            except Falha as erro:
                if erro.codigo == "prazo":
                    raise
                ultimo = f"{formato}: {erro.mensagem}" if erro.codigo != "grande" else f"{formato} grande demais"
                shutil.rmtree(tmp, ignore_errors=True)
                os.makedirs(tmp, exist_ok=True)
        raise Falha("nao_baixou", f"smvd: {ultimo}")

    # an Instagram post may come `not_found` at the first call and whole at the second (sonda, round 9)
    try:
        dados = smvd_get(caminho, params, prazo)
    except SemSmvd:
        raise
    except Falha as erro:
        if rede != "instagram" or "not_found" not in erro.mensagem:
            raise
        dados = smvd_get(caminho, params, prazo)
    conteudos = [c for c in dados.get("contents") or [] if isinstance(c, dict)]
    urls = []
    for conteudo in conteudos:
        video = smvd_mp4(conteudo.get("videos"))
        if video:
            urls.append(video)
            continue
        imagens = smvd_imagens(conteudo.get("images"))
        if not imagens:
            continue
        if rede == "tiktok":
            # a TikTok post of photos: every picture is in its one content
            urls.extend(i["url"] for i in imagens)
        else:
            maior = max(imagens, key=lambda i: (i.get("metadata") or {}).get("width") or 0)
            urls.append(maior["url"])
    if not urls:
        raise Falha("nao_baixou", "smvd: sem arquivo")
    total = len(urls)
    urls = urls[:maximo]
    # all or nothing: what yt-dlp listed must come (SMVD gives only the first of an X post's two videos)
    if esperados is not None and len(urls) < min(esperados, maximo):
        raise Falha("nao_baixou", f"smvd: {len(urls)} de {esperados} itens")
    meta = None if meta_dita else smvd_meta(rede, dados, total, pasta, prazo)
    baixados = []
    ANDAMENTO.recomecar(len(urls))
    for i, url in enumerate(urls, start=1):
        destino = os.path.join(tmp, f"s-{i:02d}")
        baixar_url(url, destino, limite, prazo)
        baixados.append((i, destino))
    return meta, baixados, total


def urls_do_btch(rede, dados):
    """The files of btch's answer for the post, by network (the post's order)."""
    if rede == "youtube":
        return urls_de(dados, {"mp4"})[:1]
    if rede == "facebook":
        return (urls_de(dados, {"HD"}) or urls_de(dados, {"Normal_video"}))[:1]
    if rede == "x":
        return urls_de(dados, {"hd"}) or urls_de(dados, {"sd"}) or urls_de(dados, {"url"})
    if rede == "tiktok":
        # a video post: its video; a post of photos: every picture, under `video` too
        return urls_de(dados, {"video"})
    return urls_de(dados, {"url"})


def por_btch(rede, link, pasta, prazo, maximo, esperados, meta_dita):
    """The post by btch (the fallback; YouTube's only way): files as (n, path), meta, total.

    BTCH_TENTATIVAS tries, ESPERA seconds apart, on every network (the owner, 2026-11-26: "aumenta os
    retries pra 5 pra todos"). A try is btch's answer AND every file it names: the files' own links answer
    422 "try again" on a bad try (YouTube, sonda round 8), so a file that does not come is tried again too.
    What the post is (its author, title, cover) is said once, at the first answer that has its files.
    """
    rota = BTCH_ROTA[rede]
    ultimo = ""
    meta = None
    tmp = os.path.join(pasta, "btch")
    for vez in range(BTCH_TENTATIVAS):
        if vez:
            time.sleep(min(ESPERA, max(0, prazo.resta(ESPERA + 1) - 1)))
        shutil.rmtree(tmp, ignore_errors=True)
        os.makedirs(tmp, exist_ok=True)
        try:
            dados = btch_json(rota, link, prazo)
        except Falha as erro:
            if erro.codigo == "prazo":
                raise
            ultimo = erro.mensagem
            continue
        except Exception as erro:  # noqa: BLE001
            ultimo = repr(erro)[:200]
            continue
        urls = urls_do_btch(rede, dados)
        if not urls:
            # (the youtube route answers {"status": true} with no file when it fails, ~22 s)
            ultimo = "sem arquivo"
            continue
        total = len(urls)
        urls = urls[:maximo]
        if esperados is not None and len(urls) < min(esperados, maximo):
            ultimo = f"{len(urls)} de {esperados} itens"
            continue
        if meta is None and not meta_dita:
            meta = meta_do_btch(dados, total if rede != "youtube" else 1, pasta, prazo)
        baixados = []
        ANDAMENTO.recomecar(len(urls))
        try:
            for i, url in enumerate(urls, start=1):
                destino = os.path.join(tmp, f"b-{i:02d}")
                baixar_url(url, destino, 300 * 1024 * 1024, prazo)
                baixados.append((i, destino))
        except Falha as erro:
            if erro.codigo in ("prazo", "grande"):
                raise
            ultimo = f"o arquivo: {erro.mensagem}"
            continue
        except Exception as erro:  # noqa: BLE001
            ultimo = f"o arquivo: {repr(erro)[:200]}"
            continue
        # TikTok's `video` list of one video post may carry the same file twice: a video is one item
        return meta, baixados, total if rede != "youtube" else 1
    raise Falha("nao_baixou", f"btch {rota}: {ultimo}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--link", required=True)
    ap.add_argument("--rede", required=True, choices=REDES)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--max-itens", type=int, default=20)
    ap.add_argument("--max-bytes", type=int, default=300 * 1024 * 1024)
    ap.add_argument("--prazo", type=float, default=540)
    # (182) the account's agent's machine: yt-dlp (and gallery-dl) only, YouTube too, a 2nd try
    ap.add_argument("--local", action="store_true")
    a = ap.parse_args()

    prazo = Prazo(a.prazo)
    pasta = os.path.realpath(a.saida)
    os.makedirs(pasta, exist_ok=True)
    # yt-dlp's standalone build unpacks its libraries into TMPDIR and maps them: a tmpfs mounted noexec (a
    # container's /tmp) fails it ("failed to map segment"). The engine's own folder always allows it.
    os.environ["TMPDIR"] = os.path.join(pasta, ".tmp")
    os.makedirs(os.environ["TMPDIR"], exist_ok=True)
    link = a.link.strip()
    alvo = urllib.parse.urlsplit(link)
    if alvo.scheme != "https" or not alvo.hostname or alvo.username or alvo.password:
        dizer(tipo="erro", erro={"codigo": "endereco", "mensagem": "o link não é um endereço https"})
        return 1

    tentativas = []
    try:
        meta = None
        arquivos = None
        via = None
        total = None
        esperados = None
        sabido = {}
        if a.rede != "youtube" or a.local:
            # (182) on the agent's machine a 2nd try when time is left: at 1080 again after a page that came
            # with no video (a moment's refusal), at 720 only when the video itself did not come (a long one past
            # the file's bytes at 1080: yt-dlp skips it with no word)
            vezes = 2 if a.local else 1
            altura = 1080
            for vez in range(vezes):
                try:
                    meta, arquivos, via, total = por_ytdlp(a.rede, link, pasta, prazo, a.max_itens, sabido, altura)
                    break
                except Falha as erro:
                    if erro.codigo in ("prazo", "grande"):
                        raise
                    tentativas.append(erro.mensagem)
                    if erro.mensagem.startswith(SEM_O_VIDEO):
                        altura = 720
                    # what yt-dlp read of the post holds: the fallback must bring every item it listed
                    meta = sabido.get("meta")
                    total = sabido.get("total")
                    if vez + 1 >= vezes or prazo.fim - time.monotonic() < 30:
                        break
                    shutil.rmtree(os.path.join(pasta, "yt"), ignore_errors=True)
                    shutil.rmtree(os.path.join(pasta, "gdl"), ignore_errors=True)
                    time.sleep(3)
        # (182) the agent's machine stops here: our station tries its other ways
        if arquivos is None and a.local:
            raise Falha("nao_baixou", "yt-dlp não baixou o post nesta máquina")
        if arquivos is None and meta is not None:
            esperados = meta.get("itens")
        # SMVD: YouTube's first way, the others' second
        if arquivos is None and smvd_chave():
            try:
                meta_smvd, arquivos, total_smvd = por_smvd(a.rede, link, pasta, prazo, a.max_itens, esperados,
                                                           meta_dita=meta is not None, limite=a.max_bytes)
                via = "smvd"
                total = total if total is not None else total_smvd
                meta = meta or meta_smvd
            except Falha as erro:
                # (a file past the post's bytes by SMVD may still come smaller by btch: YouTube's 360p)
                if erro.codigo == "prazo":
                    raise
                tentativas.append(erro.mensagem)
                arquivos = None
        if arquivos is None:
            meta_btch, arquivos, total_btch = por_btch(a.rede, link, pasta, prazo, a.max_itens, esperados,
                                                      meta_dita=meta is not None)
            via = "btch"
            total = total if total is not None else total_btch
            meta = meta or meta_btch

        so_imagens = via == "gallery-dl" or (a.rede == "tiktok" and via in ("btch", "smvd"))
        itens = []
        soma = 0
        n = 0
        for _, caminho in sorted(arquivos):
            if os.path.islink(caminho) or not os.path.isfile(caminho):
                raise Falha("nao_baixou", "um arquivo do post não é um arquivo")
            item = assentar(caminho, n + 1, pasta, prazo, so_imagens)
            if item is None:
                continue
            n += 1
            soma += item["bytes"]
            if item["bytes"] > a.max_bytes or soma > a.max_bytes:
                raise Falha("grande", "os arquivos do post passaram do tamanho máximo")
            itens.append(item)
            # TikTok's btch: one video is the post (the list may repeat it in other qualities)
            if via == "btch" and a.rede == "tiktok" and item["tipo"] == "video":
                break
            if len(itens) >= a.max_itens:
                break
        if not itens:
            raise Falha("nao_baixou", "o post não trouxe nenhum arquivo")
        total = max(total or 0, len(itens))
        # what the screen was told before the files, corrected (a TikTok post of photos: 1 item by yt-dlp)
        mudou = meta.get("itens") != total
        meta["itens"] = total
        if meta.get("capa") is None and itens[0]["tipo"] == "imagem":
            capa = fazer_capa(None, pasta, prazo, de_arquivo=os.path.join(pasta, itens[0]["arquivo"]))
            if capa:
                meta["capa"] = capa
                mudou = True
        if mudou:
            dizer(tipo="meta", meta=meta)
        for item in itens:
            dizer(tipo="item", item=item)
        dizer(tipo="ok", resultado={"via": via, "itens": total,
                                    "arquivos": [item["arquivo"] for item in itens]})
        return 0
    except Falha as erro:
        detalhe = " · ".join([*tentativas, erro.mensagem])
        dizer(tipo="erro", erro={"codigo": erro.codigo, "mensagem": detalhe[:1000]})
        return 1
    except Exception as erro:  # noqa: BLE001
        detalhe = " · ".join([*tentativas, curto(repr(erro))])
        dizer(tipo="erro", erro={"codigo": "nao_baixou", "mensagem": detalhe[:1000]})
        return 1
    finally:
        for sub in ("yt", "gdl", "smvd", "btch", ".tmp"):
            shutil.rmtree(os.path.join(pasta, sub), ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
