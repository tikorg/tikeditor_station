# syntax=docker/dockerfile:1
#
# The order image of tikeditor: what runs INSIDE the container of one job, its PUBLIC base.
# Plan: .claude/plans/tikeditor.md, "A imagem do container". Started from the Fase 0 prototype
# (tik_editor/spike/imagem/Dockerfile, 3.3 GB) and made the product image.
#
# (2026-12-02, CONTRATO_PEDIDOS 137) This image is public: ghcr.io/tikorg/tikeditor_station:<version>,
# built for amd64 and arm64 by the Actions of the public repo tikorg/tikeditor_station, an export of
# what this file copies. The account's agent (a customer's own coding agent) runs its commands in it.
# So it carries no agent of ours and nothing of the contract: no motors, no model names, no prices.
# Our station's order image is this one plus a thin layer (container/Dockerfile.estacao: the agent we
# run, its config and plugin, and the styles of one company), one version for both.
#
# Build from the repo root (the context is the whole repo; container/Dockerfile.dockerignore = the
# root .dockerignore + the styles of one company, which never go into this image):
#   docker build -f container/Dockerfile -t tikeditor_station:<version> .
#
# Everything that needs the internet happens HERE, at build. A job runs with no network but the
# gateway, as a non-root user, with /work as its only writable folder. NO provider key exists in this
# image: voice, face and render are station tools that reach the gateway with the job's token (an env
# var set per job, never here).
# The EXACT Node (K7, 2026-11-13): `node:24-bookworm-slim` was a loose tag, the image came out with 24.22.3
# while every other machine ran 24.20.0, and one test was red only inside it. Same version in
# Dockerfile.processo and in package.json `engines` (tests/image.test.ts holds the three together).
FROM node:24.20.0-bookworm-slim

ARG FASTER_WHISPER_VERSION=1.2.1

# Chrome headless libraries (Remotion's list for Debian) + Python + ripgrep (the agent's search)
# + a colour emoji font (chat bubbles use emoji; without it Chrome draws empty boxes on Linux).
# No ffmpeg from apt (it pulls ~300 MB): a static build below.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl xz-utils python3 python3-venv ripgrep fontconfig fonts-noto-color-emoji \
      libnss3 libdbus-1-3 libatk1.0-0 libgbm1 libasound2 libxrandr2 libxkbcommon0 libxfixes3 libxcomposite1 \
      libxdamage1 libatk-bridge2.0-0 libpango-1.0-0 libcairo2 libcups2 libxshmfence1 \
  && rm -rf /var/lib/apt/lists/*

# ffmpeg + ffprobe, static (measuring loudness, frames, the stillness meter, transcoding a recording)
RUN arch=$(dpkg --print-architecture) \
  && curl -fsSL "https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-${arch}-static.tar.xz" -o /tmp/f.tar.xz \
  && tar -xJf /tmp/f.tar.xz -C /tmp && mv /tmp/ffmpeg-*-static/ffmpeg /tmp/ffmpeg-*-static/ffprobe /usr/local/bin/ \
  && rm -rf /tmp/f.tar.xz /tmp/ffmpeg-*-static && ffmpeg -version | head -1
# The GIF of a piece (container/render/remotion.mjs) lays the frames on its ground with `overlay=format=gbrp`,
# scales with lanczos and writes through palettegen/paletteuse: the build FAILS if this ffmpeg lacks one.
RUN ffmpeg -v error -f lavfi -i color=white:s=64x64:d=0.2:r=10 -f lavfi -i color=red@0.5:s=64x64:d=0.2:r=10,format=rgba \
      -filter_complex "[0][1]overlay=format=gbrp,scale=32:32:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" \
      -f gif /tmp/g.gif && test -s /tmp/g.gif && rm /tmp/g.gif
# (2026-12-18) `dublar` fits each take of the new language into its sentence's seconds with rubberband (the
# pitch kept, as in the 12-17 dub of Cliente A): the build FAILS if this ffmpeg lacks it.
RUN ffmpeg -v error -f lavfi -i sine=f=220:d=1 -af "rubberband=tempo=1.1:pitchq=quality:transients=smooth:window=standard" \
      -f wav /tmp/r.wav && test -s /tmp/r.wav && rm /tmp/r.wav

# Python: faster-whisper + numpy + pillow + fonttools (container/render/vetor.py draws a text as outlines
# for the `svg` of a slide: the variable font cut at its weight, the kerning; ~20 MB, pure Python; numpy
# is also laco.py, alinhar.py, colar.py and babble.py), and the `turbo` model inside
# the image (nothing is downloaded by a job). DOWNLOAD only: loading the model at build blew the 2 GB
# Docker of Fase 0. Readable by the job user (huggingface_hub writes a 0600 tree cache file as root).
# Pillow >= 11: the GIF's sticker (container/render/figurinha.py) needs `alpha_quality` (10.x ignores it:
# a lossless alpha, ~30% bigger, and the sticker walks down its ladder). The build prints the version and
# FAILS under 11. TIK_PYTHON below is what remotion.mjs, quadros.mjs and projeto_quadros.mjs run those with.
# scipy: `recortar <video> --fundo` moves the person's matte onto the frame's edges (filters), and the editor's
# own Python may use it (container/AGENTS.md says it is here).
ENV HF_HOME=/opt/hf
RUN python3 -m venv /opt/venv \
  && /opt/venv/bin/pip install --no-cache-dir "faster-whisper==${FASTER_WHISPER_VERSION}" numpy "pillow>=11" "fonttools==4.68.0" "scipy==1.17.1" \
  && /opt/venv/bin/python -c "import fontTools.varLib.instancer" \
  && /opt/venv/bin/python -c "import PIL, numpy; print('Pillow', PIL.__version__, 'numpy', numpy.__version__); assert int(PIL.__version__.split('.')[0]) >= 11" \
  && /opt/venv/bin/python -c "from huggingface_hub import snapshot_download; snapshot_download('mobiuslabsgmbh/faster-whisper-large-v3-turbo')" \
  && chmod -R a+rX /opt/hf && rm -rf /root/.cache
ENV HF_HUB_OFFLINE=1 TIK_PYTHON=/opt/venv/bin/python

# The Remotion runtime: ONE install, the single template's (estilos/video/template: the library every
# piece is drawn with; until 2026-11-11 this copied the Selfie's, byte-identical) with Remotion's headless Chrome. A job's project gets
# `node_modules` as a link to it (the overlay: read-only, zero copy). Remotion looks for its browser
# in <cwd>/node_modules/.remotion, so `browser ensure` runs from here and every render runs from the
# project folder. npm 11 skips esbuild's postinstall (allowScripts); esbuild works without it.
# The binary is `chrome-headless-shell` on amd64 and `headless_shell` on arm64 (found building on a Mac, 2026-11-11).
WORKDIR /opt/tikeditor/runtime/remotion
COPY estilos/video/template/package.json estilos/video/template/package-lock.json ./
RUN npm ci --no-audit --no-fund && npx remotion browser ensure && npm cache clean --force \
  && ln -s "$(find /opt/tikeditor/runtime/remotion/node_modules/.remotion -type f \( -name chrome-headless-shell -o -name headless_shell \) | head -1)" /usr/local/bin/chrome-headless-shell \
  && test -x /usr/local/bin/chrome-headless-shell
# The carousel and the single image render with the same Chrome (container/render/html.mjs)
ENV TIK_CHROME=/usr/local/bin/chrome-headless-shell

# The sound of a recording (`som`, container/tools/som.py): DeepFilterNet 3's CLI (the model inside the
# binary; MIT/Apache-2.0), the release build of this machine's architecture checked by its sha256, and
# onnxruntime for the voice's score (DNSMOS P.835, the model in container/tools/modelos). Offline in a job.
ARG DEEP_FILTER_VERSION=0.5.6
RUN arch=$(dpkg --print-architecture) \
  && case "$arch" in \
       amd64) target=x86_64-unknown-linux-musl sum=70775e251eee44c0f2451a1e833326cf8bcbbe304d3e7cd12851e6fce72ef7da ;; \
       arm64) target=aarch64-unknown-linux-gnu sum=14e02a1c0028f3ca0bdf83b62b3336e56ba0556894ef295a95e8573f06557166 ;; \
       *) echo "deep-filter: no build for $arch" >&2; exit 1 ;; \
     esac \
  && curl -fsSL "https://github.com/Rikorose/DeepFilterNet/releases/download/v${DEEP_FILTER_VERSION}/deep-filter-${DEEP_FILTER_VERSION}-${target}" -o /usr/local/bin/deep-filter \
  && echo "${sum}  /usr/local/bin/deep-filter" | sha256sum -c - \
  && chmod 755 /usr/local/bin/deep-filter && deep-filter --version \
  && /opt/venv/bin/pip install --no-cache-dir "onnxruntime==1.31.1" && rm -rf /root/.cache

# (2026-11-29) Whether a recording already has music in it (`musica`, container/tools/musica.py): YAMNet's TFLite
# (the model in container/tools/modelos, Apache-2.0) on LiteRT (Apache-2.0). Offline in a job.
RUN /opt/venv/bin/pip install --no-cache-dir "ai-edge-litert==2.4.1" && rm -rf /root/.cache

# The filming of a launch film's shots (container/render/filmar.mjs): EffectCraft's headless CLI (MIT /
# Apache-2.0; a static binary, glibc only), ONE fixed release checked by its sha256. Only the amd64 build is
# taken (the station's box); without the binary the filming is simply off and a piece goes out as rendered.
ARG EFFECTCRAFT_VERSION=0.24.1
RUN arch=$(dpkg --print-architecture) \
  && if [ "$arch" = amd64 ]; then \
       curl -fsSL "https://github.com/storytold/effectcraft/releases/download/v${EFFECTCRAFT_VERSION}/effectcraft-${EFFECTCRAFT_VERSION}-linux-x86_64.tar.gz" -o /tmp/ec.tar.gz \
       && echo "5ce0393690144227fa9186e82308ad638a6ef6d9f976c996e6d03b5b51b65a7b  /tmp/ec.tar.gz" | sha256sum -c - \
       && mkdir -p /opt/tikeditor/runtime/effectcraft \
       && tar -xzf /tmp/ec.tar.gz -C /opt/tikeditor/runtime/effectcraft --strip-components=1 "effectcraft-${EFFECTCRAFT_VERSION}-linux-x86_64/bin/effectcraft-cli" \
       && rm /tmp/ec.tar.gz && /opt/tikeditor/runtime/effectcraft/bin/effectcraft-cli info --empty >/dev/null; \
     else echo "effectcraft: no build taken for $arch (the filming stays off)"; fi

# A post's link downloaded by the station (container/render/link.py, the `link` engine, CONTRATO_PEDIDOS 117):
# yt-dlp's STANDALONE release (never pip's), one fixed version, the build of this machine's architecture checked
# by the sha256 of the release's SHA2-256SUMS; and gallery-dl (a TikTok post of photos) in a venv of its own,
# every wheel pinned by its hash. Neither has network in a job: only the `link` engine's sandbox reaches the web,
# through the station's guarded proxy.
ARG YT_DLP_VERSION=2026.11.23
RUN arch=$(dpkg --print-architecture) \
  && case "$arch" in \
       amd64) asset=yt-dlp_linux sum=249ddb058234276bc449b9cd9492aad9f133bda5923c61a9e39983ae114ef17d ;; \
       arm64) asset=yt-dlp_linux_aarch64 sum=fb847a2e4a9ddc8cf5fcfb4bb7f42ba8969ecf72068def0278074f9d300bd13c ;; \
       *) echo "yt-dlp: no build for $arch" >&2; exit 1 ;; \
     esac \
  && curl -fsSL "https://github.com/yt-dlp/yt-dlp/releases/download/${YT_DLP_VERSION}/${asset}" -o /usr/local/bin/yt-dlp \
  && echo "${sum}  /usr/local/bin/yt-dlp" | sha256sum -c - \
  && chmod 755 /usr/local/bin/yt-dlp && test "$(/usr/local/bin/yt-dlp --version)" = "${YT_DLP_VERSION}"
COPY container/link/gallery-dl.txt /tmp/gallery-dl.txt
RUN python3 -m venv /opt/gallerydl \
  && /opt/gallerydl/bin/pip install --no-cache-dir --no-deps --require-hashes --only-binary :all: -r /tmp/gallery-dl.txt \
  && test "$(/opt/gallerydl/bin/python -I -m gallery_dl --version)" = "1.32.19" \
  && rm -rf /tmp/gallery-dl.txt /root/.cache && chmod -R a+rX /opt/gallerydl

# The product, with the repo's own tree under /opt/tikeditor (the tools import src/gateway/protocol.ts by
# relative path; what they need of the contract is their own, container/tools/src/contrato.ts)
COPY src/gateway/protocol.ts /opt/tikeditor/src/gateway/protocol.ts
COPY container/AGENTS.md /opt/tikeditor/container/AGENTS.md
COPY container/tools /opt/tikeditor/container/tools
# The person out of a photo's background (`recortar`, container/tools/recortar.py): IS-Net and u2net human
# seg (both Apache-2.0), 355 MB, on onnxruntime, each checked by its sha256, next to DNSMOS. Offline in a job.
RUN cd /opt/tikeditor/container/tools/modelos \
  && curl -fsSL "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx" -o isnet-general-use.onnx \
  && curl -fsSL "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net_human_seg.onnx" -o u2net_human_seg.onnx \
  && printf '%s\n' \
    "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a  isnet-general-use.onnx" \
    "01eb6a29a5c4d8edb30b56adad9bb3a2a0535338e480724a213e0acfd2d1c73c  u2net_human_seg.onnx" | sha256sum -c - \
  && chmod a+r *.onnx
# The person of a recording over another ground (`recortar <video> --fundo`, container/tools/recortar_video.py):
# MODNet's portrait matte (Apache-2.0, 25 MB), the ONNX of huggingface.co/Xenova/modnet at a fixed revision,
# checked by its sha256. Offline in a job.
RUN cd /opt/tikeditor/container/tools/modelos \
  && curl -fsSL "https://huggingface.co/Xenova/modnet/resolve/fa2fa546052fba4c08921230a26cc69a333fca12/onnx/model.onnx" -o modnet.onnx \
  && printf '%s\n' "07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9  modnet.onnx" | sha256sum -c - \
  && chmod a+r modnet.onnx
# The shoulders and hips of somebody in a filmed shot (`plano`, container/tools/proporcao.py: is the head too big for
# the body?): MoveNet Thunder (Apache-2.0, 25 MB), the ONNX of huggingface.co/Xenova/movenet-singlepose-thunder at a
# fixed revision, checked by its sha256. Offline in a job.
RUN cd /opt/tikeditor/container/tools/modelos \
  && curl -fsSL "https://huggingface.co/Xenova/movenet-singlepose-thunder/resolve/38296077a99667cdad67af5096ce7eeb9b327453/onnx/model.onnx" -o movenet-thunder.onnx \
  && printf '%s\n' "3dca9f6e5f8a64dc9935a5be06fd8bf81bf01e696c9c05c6f2a650e0a401b763  movenet-thunder.onnx" | sha256sum -c - \
  && chmod a+r movenet-thunder.onnx
COPY container/render /opt/tikeditor/container/render
COPY container/fonts /opt/tikeditor/container/fonts
# The base styles (SKILL, GOSTO, estilo.json, exemplo, template) with their sounds and fonts. The
# sound files only ever leave a job inside a rendered video. Never the styles of one company (the
# Dockerfile's own .dockerignore leaves them out; our station's layer adds them).
COPY estilos /opt/tikeditor/estilos

# The font library (container/fonts: Sora, Inter, Manrope and biblioteca/, ~50 OFL families listed in
# catalogo.json) is a system font folder read in place (fontconfig.conf → /etc/fonts/local.conf, no
# copy): Chrome (the html engine and Remotion) finds every family by its name, and the generic families
# point to sober faces (sans-serif → Inter, serif → Lora, monospace → Space Mono) instead of whichever
# face fontconfig would pick among 50. The build FAILS if fontconfig misses a family of the catalog or a
# generic lands elsewhere (`fontes conferir`). The agent brings a family into its project with
# `fontes usar` (the @font-face path every template already uses).
RUN cp /opt/tikeditor/container/fonts/fontconfig.conf /etc/fonts/local.conf && fc-cache -f >/dev/null \
  && chmod -R a+rX /opt/tikeditor \
  && node --disable-warning=ExperimentalWarning /opt/tikeditor/container/tools/src/fontes.ts conferir
# `som` proves its score model loads and the filter runs (a tone through both): a broken install fails here
RUN /opt/venv/bin/python -I /opt/tikeditor/container/tools/som.py --conferir
RUN /opt/venv/bin/python -I /opt/tikeditor/container/tools/musica.py --conferir
RUN /opt/venv/bin/python -I /opt/tikeditor/container/tools/recortar.py --conferir
RUN /opt/venv/bin/python -I /opt/tikeditor/container/tools/enquadrar.py --conferir
# `rostos` (the best frames of a face for a cover): the face model loads and finds nobody in a blank frame
RUN /opt/venv/bin/python -I /opt/tikeditor/container/tools/rostos.py --conferir
# `tela` (a screen recording read frame by frame) reads a 3 s clip with one new screen
RUN /opt/venv/bin/python -I /opt/tikeditor/container/tools/tela.py --conferir

# The user of a job (no privilege) and its only workdir
RUN useradd -m -u 1001 editor && mkdir -p /work && chown editor:editor /work
ENV PATH=/opt/tikeditor/container/tools/bin:/opt/venv/bin:$PATH
USER editor

WORKDIR /work
LABEL org.opencontainers.image.title="tikeditor_station" \
      org.opencontainers.image.description="tikeditor.ai: the container of one job (the base styles + the station tools)"
