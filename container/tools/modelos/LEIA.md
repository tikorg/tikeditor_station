# Modelos da ferramenta `som`

`dnsmos_sig_bak_ovr.onnx`: DNSMOS P.835 (a nota da voz, do fundo e geral, de 1 a 5), de
github.com/microsoft/DNS-Challenge, `DNSMOS/DNSMOS/sig_bak_ovr.onnx` (branch `master`, baixado em
2026-10-29), byte a byte. sha256 `269fbebdb513aa23cddfbb593542ecc540284a91849ac50516870e1ac78f6edd`.
Licença do repositório: CC BY 4.0 (© Microsoft Corporation). Reddy, Gopal & Cutler, "DNSMOS P.835: a
non-intrusive perceptual objective speech quality metric to evaluate noise suppressors", ICASSP 2022.

O filtro (`deep-filter`, DeepFilterNet 3, v0.5.6, MIT/Apache-2.0, github.com/Rikorose/DeepFilterNet) não
mora aqui: a imagem baixa o binário do release, com o sha256 fixo (`container/Dockerfile`).

# Modelos da ferramenta `recortar`

`isnet-general-use.onnx` (IS-Net, github.com/xuebinqin/DIS) e `u2net_human_seg.onnx` (U²-Net, github.com/xuebinqin/U-2-Net), ambos Apache-2.0, como o rembg publica em github.com/danielgatis/rembg/releases/tag/v0.0.0. Não moram no git: 355 MB. A imagem do pedido baixa com o sha256 fixo (`container/Dockerfile`); para rodar no Mac, baixe os dois para esta pasta.

`modnet.onnx` (a pessoa de uma gravação, quadro a quadro, no `recortar <vídeo> --fundo`): MODNet, de
github.com/ZHKKKe/MODNet (código e modelos em Apache-2.0), o ONNX que huggingface.co/Xenova/modnet publica em
`onnx/model.onnx` (revisão `fa2fa546052fba4c08921230a26cc69a333fca12`, baixado em 2026-11-21), byte a byte. sha256
`07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9`. 25 MB: não mora no git, a imagem do pedido baixa
com o sha256 fixo (`container/Dockerfile`); para rodar fora dela, baixe para esta pasta. Ke et al., "MODNet:
Real-Time Trimap-Free Portrait Matting via Objective Decomposition", AAAI 2022. Medido em 2026-11-21 com 2 CPUs,
em quadros do Cliente A: MODNet 0,37 s por quadro; ormbg (Apache-2.0) 1,6 s, com um pedaço de estante junto;
BiRefNet lite (MIT) 12 s, a borda mais limpa, cara demais para um vídeo inteiro. RVM ficou de fora: GPL.

`ultraface-rfb-320.onnx` (o rosto, da testa ao queixo, no `recortar --onde`): UltraFace RFB-320, de
github.com/Linzaer/Ultra-Light-Fast-Generic-Face-Detector-1MB (licença MIT), como o ONNX Model Zoo publica em
github.com/onnx/models, `validated/vision/body_analysis/ultraface/models/version-RFB-320.onnx` (baixado em
2026-11-17), byte a byte. sha256 `34cd7e60aeff28744c657de7a3dc64e872d506741de66987f3426f2b79f88017`. 1,3 MB: mora no
git, como o DNSMOS.

# Modelo da ferramenta `rostos`

`yunet-2023mar.onnx` (os rostos de um quadro com cinco pontos: os olhos, o nariz e os cantos da boca; é por eles
que `rostos` sabe se a pessoa olha para a câmera): YuNet, de github.com/opencv/opencv_zoo,
`models/face_detection_yunet/face_detection_yunet_2023mar.onnx` (licença MIT), como huggingface.co/opencv/face_detection_yunet
publica (baixado em 2026-11-22), byte a byte. sha256
`8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4`. 232 KB: mora no git, como o UltraFace. Wu et
al., "YuNet: A Tiny Millisecond-level Face Detector", Machine Intelligence Research, 2023. O UltraFace do
`recortar --onde` só dá a caixa do rosto, sem pontos: não diz se é um perfil.

# Modelo da foto do clone (`midia.py medir` e `quadros`)

`malha-do-rosto-478.tflite` (478 pontos de UM rosto, com profundidade: o ângulo da cabeça, a boca, os olhos): o
`face_landmarks_detector.tflite` do Face Landmarker do MediaPipe, tirado de
`storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task` (baixado em
2026-12-26), byte a byte. sha256 `c7d54204ce0448474c7f3fa9af494787c0965cbdd6f20fc72867e43046bd43d5`. 2,5 MB: mora no
git. Licença Apache-2.0 (a do repositório github.com/google-ai-edge/mediapipe e a que a ficha do modelo, "MediaPipe Face
Mesh V2", aponta). Roda no LiteRT, que já está na imagem do pedido. Os outros modelos do pacote (o detector e as
expressões) não vêm: quem acha o rosto é o YuNet. Por que um segundo modelo: os cinco pontos do YuNet dão 0,58 tanto
para a foto de cabeça baixa quanto para uma boa; a malha dá -14° e -10° a -2°. O InsightFace, que só serviu de
régua na medida, não entra em lugar nenhum: os modelos dele são só para pesquisa.

# Modelo da ferramenta `musica`

`yamnet.tflite` (se a gravação já tem música de fundo: os 521 sons do AudioSet, entre eles "Music", a cada 0,975 s):
YAMNet, de github.com/tensorflow/models (`research/audioset/yamnet`, licença Apache-2.0), como o MediaPipe publica para
o classificador de áudio em `storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/1/yamnet.tflite`
(baixado em 2026-11-29), byte a byte, com os nomes das classes dentro. sha256
`4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf`. 4 MB: mora no git, como o UltraFace. Roda no
LiteRT (`ai-edge-litert`, Apache-2.0), na imagem do pedido. Medido em 2026-11-29 (16 arquivos): a parte das janelas
com música acima de 0,1 deu 12% na gravação editada do Cliente A, de 32 a 100% em quatro vídeos nossos com música
do banco, e de 0 a 1% em onze gravações cruas sem música (sala, praia, rua, celular).

# Modelo da ferramenta `plano`

`movenet-thunder.onnx` (os ombros e o quadril de quem está na cena; é por eles que `proporcao.py` sabe se a cabeça é
grande demais para o corpo): MoveNet SinglePose Thunder, do Google (Apache-2.0), o ONNX que
huggingface.co/Xenova/movenet-singlepose-thunder publica em `onnx/model.onnx` (revisão
`38296077a99667cdad67af5096ce7eeb9b327453`, baixado em 2026-12-26), byte a byte. sha256
`3dca9f6e5f8a64dc9935a5be06fd8bf81bf01e696c9c05c6f2a650e0a401b763`. 25 MB: não mora no git, a imagem do pedido baixa com o
sha256 fixo (`container/Dockerfile`); para rodar fora dela, baixe para esta pasta. Sem ele, `plano` diz que não mediu.
