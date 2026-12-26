"""momentos.py <clipe>… [--saida quadros/momentos]: os melhores instantes de cada clipe, em folhas, para escolher.

Divide cada clipe em pedaços iguais e fica com UM quadro de cada pedaço: o nítido, com gente de rosto inteiro (duas
pessoas valem mais que uma) e com coisas para ver. Perdem a vez o borrado, o rosto cortado pela borda, a cara
colada na câmera e o vazio (só areia, só chão, só parede), quando há algo melhor perto. Cada quadro sai com o nome do clipe e o segundo DELE: é o "de" de um plano mudo.
E a mesma cena não se repete. Os clipes entram na ordem do dia: é a ordem das folhas."""
import argparse, io, json, math, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

try:
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    outro = os.environ.get('TIK_PYTHON') or '/opt/venv/bin/python'
    if os.path.realpath(outro) == os.path.realpath(sys.executable) or not os.path.exists(outro):
        raise
    os.execv(outro, [outro, *sys.argv])

LARGO, ALTO = 480, 270
COLUNAS, POR_FOLHA = 6, 48
PRAZO = 240  # s, por clipe


def detector():
    """O detector de rosto da estação (`rostos`); sem ele (None), a escolha é só pela nitidez e pelo que há no quadro."""
    comando = shutil.which('rostos')
    pasta = os.path.dirname(os.path.dirname(os.path.realpath(comando))) if comando else None
    if not pasta or not os.path.exists(os.path.join(pasta, 'rostos.py')):
        return None
    sys.path.insert(0, pasta)
    try:
        import rostos
        sessao = rostos.detector()
    except (Exception, SystemExit):
        return None
    def achar(im):
        return [caixa for _, caixa, *_ in rostos.faces_of(sessao, im)]

    def nota(im):
        """A confiança do rosto mais certo do quadro. Os pontos do rosto não servem para saber o lado: o detector acha um
        rosto de cabeça para baixo e põe os olhos em cima da boca; a confiança, não (0,92 em pé, 0,81 virado)."""
        return max((float(n) for n, *_ in rostos.faces_of(sessao, im)), default=0)
    achar.nota = nota
    return achar


SEM_DETECTOR = ('ATENÇÃO: sem o detector de rostos (o comando `rostos`), ninguém conferiu se há clipe gravado de lado: olhe um quadro de cada '
                'clipe e, se as pessoas estiverem deitadas, faça a cópia em pé com ffmpeg (transpose) antes de usar')


def de_lado(clipe, rostos):
    """Quanto girar um clipe gravado de lado para as pessoas ficarem em pé (90, 180 ou 270, no sentido do relógio); 0 se
    está em pé. O arquivo não diz (o celular marcou a orientação errada): em cada quadro, o lado em que o rosto é mais
    certo ganha o voto."""
    if not hasattr(rostos, 'nota'):
        return 0
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clipe], capture_output=True, text=True)
    try:
        dura = float(r.stdout.strip())
    except ValueError:
        return 0
    votos = {0: 0, 90: 0, 180: 0, 270: 0}
    for k in range(12):
        q = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{dura * (k + 0.5) / 12:.2f}', '-i', clipe, '-frames:v', '1', '-vf',
                            "scale='if(gt(iw,ih),640,-2)':'if(gt(iw,ih),-2,640)'", '-f', 'image2pipe', '-c:v', 'png', '-'],
                           capture_output=True, stdin=subprocess.DEVNULL)
        if not q.stdout:
            continue
        im = Image.open(io.BytesIO(q.stdout)).convert('RGB')
        notas = {giro: rostos.nota(im.rotate(-giro, expand=True) if giro else im) for giro in votos}
        lado = max(notas, key=notas.get)
        votos[lado] += notas[lado] > 0
        if votos[0] >= 4:
            return 0
    giro = max((90, 180, 270), key=votos.get)
    return giro if votos[giro] >= 3 and votos[giro] >= 3 * votos[0] else 0


GIROS = {90: 'transpose=1', 180: 'hflip,vflip', 270: 'transpose=2'}


def em_pe(clipe):
    return os.path.join('midias', os.path.splitext(os.path.basename(clipe))[0] + '-em-pe.mp4')


def comando_em_pe(clipe, giro):
    return f'ffmpeg -v error -y -i {clipe} -vf {GIROS[giro]} -c:a copy {em_pe(clipe)}'


def ler(clipe, pular, prazo=None):
    v = f"select='isnan(prev_selected_t)+gte(t-prev_selected_t,0.95)',scale={LARGO}:{ALTO}:force_original_aspect_ratio=decrease,pad={LARGO}:{ALTO}:(ow-iw)/2:(oh-ih)/2,showinfo"
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-skip_frame', pular, '-skip_loop_filter', 'all', '-i', clipe, '-an', '-vf', v,
                        '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, stdin=subprocess.DEVNULL, timeout=prazo)
    tempos = [float(x) for x in re.findall(r'pts_time:\s*([0-9.]+)', r.stderr.decode('utf-8', 'replace'))]
    n = LARGO * ALTO * 3
    return [(t, Image.frombytes('RGB', (LARGO, ALTO), r.stdout[i * n:(i + 1) * n])) for i, t in enumerate(tempos[:len(r.stdout) // n])]


def quadros(clipe):
    """(segundo, imagem) do clipe, no máximo um por segundo. Os quadros-chave bastam quando são próximos (o celular põe um
    por segundo); a câmera de ação põe um a cada 8 s, e aí o instante bom fica entre dois: lê o clipe inteiro."""
    qs = ler(clipe, 'nokey')
    if len(qs) > 1 and (qs[-1][0] - qs[0][0]) / (len(qs) - 1) <= 2.5:
        return qs
    try:
        return ler(clipe, 'noref', PRAZO) or qs
    except subprocess.TimeoutExpired:
        # (um 4K comprido numa máquina ocupada: melhor os quadros-chave do que esperar sem fim)
        return qs


def medir(im, rostos):
    """(nitidez, quanto do quadro tem o que ver, nota da gente)."""
    x = np.asarray(im.convert('L'), dtype=np.float32)
    # (um clipe em pé tem faixas pretas dos lados: só a imagem conta)
    dentro = np.where(x.max(axis=0) > 12)[0]
    e, d = (int(dentro[0]), int(dentro[-1]) + 1) if len(dentro) else (0, LARGO)
    x = x[:, e:d]
    gx, gy = np.abs(np.diff(x, axis=1))[:-1], np.abs(np.diff(x, axis=0))[:, :-1]
    borda = gx + gy
    nitidez = float(np.percentile(borda, 97))
    # em quantos dos quadradinhos do quadro existe um contorno de verdade: areia, céu e parede não têm
    h, w = borda.shape[0] // 9, max(1, borda.shape[1] // 16)
    casas = [float(np.percentile(borda[a:a + h, b:b + w], 90)) for a in range(0, h * 9, h) for b in range(0, w * 16, w)]
    cheio = sum(c > 24 for c in casas) / len(casas)
    gente = 0.0
    for x0, y0, x1, y1 in rostos:
        a = y1 - y0
        if a < 0.05 * ALTO:
            continue
        cortado = y0 < 0.01 * ALTO or y1 > 0.99 * ALTO or x0 < e + 2 or x1 > d - 2
        gente += -0.6 if cortado else 0.3 if a > 0.5 * ALTO else 1.0
    return nitidez, cheio, max(-0.6, min(gente, 1.8))


def mini(im):
    return np.asarray(im.resize((16, 9), Image.BOX), dtype=np.float32)


def escolher(medidos, quantos):
    """Um quadro por pedaço do clipe, o de melhor nota; de um pedaço inteiro ruim, nenhum."""
    if not medidos:
        return []
    # no fim do clipe não cabe um plano: o último segundo e pouco não se oferece
    medidos = [m for m in medidos if m[0] <= medidos[-1][0] - 1.5] or medidos
    ns = sorted(m[2][0] for m in medidos)
    meio = ns[len(ns) // 2] or 1
    nota = lambda m: min(m[2][0] / meio, 1.2) + 1.2 * m[2][1] + m[2][2]
    fim = medidos[-1][0] + 1e-3
    saem = []
    for k in range(quantos):
        aqui = [m for m in medidos if fim * k / quantos <= m[0] < fim * (k + 1) / quantos]
        # longe do escolhido de antes: dois vizinhos do mesmo segundo são o mesmo momento
        aqui = [m for m in aqui if not saem or m[0] - saem[-1][0] >= 1.5]
        aqui = [m for m in aqui if m[2][0] > 0.55 * meio]
        # a mesma cena de um dos últimos escolhidos não conta nada de novo
        aqui = [m for m in aqui if all(np.abs(mini(m[1]) - mini(v[1])).mean() > 26 for v in saem[-6:])]
        if aqui:
            saem.append(max(aqui, key=nota))
    return saem


def main():
    p = argparse.ArgumentParser(usage='python3 estilos/vlog/recursos/momentos.py <clipe>… [--saida quadros/momentos]')
    p.add_argument('clipes', nargs='+')
    p.add_argument('--saida', default='quadros/momentos')
    p.add_argument('--total', type=int, default=0, help='quantos quadros ao todo (sem ele, de 48 a 144, pela duração)')
    a = p.parse_args()
    rostos = detector() or (lambda im: [])
    if not hasattr(rostos, 'nota'):
        print(SEM_DETECTOR)
    for k, clipe in enumerate(a.clipes):
        giro = de_lado(clipe, rostos)
        if giro:
            os.makedirs('midias', exist_ok=True)
            if subprocess.run(comando_em_pe(clipe, giro).split(' ')).returncode == 0:
                a.clipes[k] = em_pe(clipe)
                print(f'ATENÇÃO: {clipe} foi gravado DE LADO. Fiz a cópia em pé: use {em_pe(clipe)} no lugar dele em tudo (projeto midia por {em_pe(clipe)} --id …)')
    lidos = []
    with ThreadPoolExecutor(2) as filas:
        vistos = filas.map(quadros, a.clipes)
    for clipe, qs in zip(a.clipes, vistos):
        if not qs:
            print(f'ATENÇÃO: não li nenhum quadro de {clipe}')
            continue
        lidos.append((clipe, [(t, im, medir(im, rostos(im))) for t, im in qs]))
        print(f'{clipe}: {len(qs)} quadros vistos', flush=True)
    if not lidos:
        sys.exit('nenhum clipe com imagem')
    dura = {c: m[-1][0] + 1 for c, m in lidos}
    total = a.total or max(48, min(144, round(sum(dura.values()) / 6)))
    saem, lista = [], []
    for clipe, m in lidos:
        # um clipe curto também aparece: pela raiz da duração, um de 10 min não toma a folha de um de 20 s
        parte = math.sqrt(dura[clipe]) / sum(math.sqrt(d) for d in dura.values())
        n = max(3, min(round(total * parte * 1.3), int(dura[clipe] / 2) or 1))
        escolhidos = escolher(m, n)
        saem += [(clipe, t, im) for t, im, _ in escolhidos]
        # (o comando da abertura sugere daqui um momento com gente no lugar de um vazio)
        lista += [{'clipe': os.path.basename(clipe), 'de': round(t, 1), 'gente': medida[2] > 0.2} for t, _, medida in escolhidos]
    if not saem:
        sys.exit('nenhum quadro nítido com algo para ver: escolha pelas folhas dos clipes')
    letra = ImageFont.load_default(size=26)
    os.makedirs(os.path.dirname(a.saida) or '.', exist_ok=True)
    with open(f'{a.saida}.json', 'w', encoding='utf-8') as f:
        json.dump(lista, f, ensure_ascii=False)
    for k in range(0, len(saem), POR_FOLHA):
        s = saem[k:k + POR_FOLHA]
        folha = Image.new('RGB', (COLUNAS * (LARGO // 3 * 2 + 4), math.ceil(len(s) / COLUNAS) * (ALTO // 3 * 2 + 4)))
        for j, (clipe, t, im) in enumerate(s):
            im = im.copy()
            nome = f'{os.path.splitext(os.path.basename(clipe))[0][-14:]} · {t:.1f}'
            d = ImageDraw.Draw(im)
            d.rectangle((0, 0, d.textlength(nome, font=letra) + 12, 34), fill=(0, 0, 0))
            d.text((6, 2), nome, font=letra, fill=(255, 224, 60))
            folha.paste(im.resize((LARGO // 3 * 2, ALTO // 3 * 2), Image.LANCZOS), (j % COLUNAS * (LARGO // 3 * 2 + 4), j // COLUNAS * (ALTO // 3 * 2 + 4)))
        nome = f'{a.saida}-{k // POR_FOLHA + 1}.jpg'
        folha.save(nome, quality=86)
        print(f'folha: {nome} ({len(s)} momentos)')


if __name__ == '__main__':
    main()
