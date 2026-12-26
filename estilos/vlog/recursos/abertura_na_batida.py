"""abertura_na_batida.py <plano.json> <ops.json>: a abertura cortada na batida da música, pronta para `projeto aplicar`.

Você escolhe os momentos; ele faz as contas: ouve a batida (`batida`), dá a cada plano batidas inteiras, põe a música
entrando numa batida forte, cala a música em corte seco nos momentos com som e a traz de volta no corte, sem perder a
batida. A peça tem que estar vazia: a abertura é o começo dela.

plano.json:
{ "peca": "vlog",                                 (opcional: a peça aberta)
  "fecha": true,                                  (só quando a peça inteira é isto, sem um vlog depois)
  "musica": { "midia": "mus1", "arquivo": "entrada/banco/x.mp3", "inicio": 12.3 },
                                                  (inicio, opcional: o segundo da música em que ela entra; sem ele, a
                                                   primeira batida forte de onde ela cresce; o volume dela e o de cada
                                                   frase ele acerta pelo som; "volume" aqui manda na música)
  "falas": { "c5": "out/fala-5.json" },           (a transcrição dos clipes que têm um momento com som)
  "titulo": { "texto": "dia", "italico": "de praia", "apoio": "Maceió, dia 2",
              "planos": 3, "cresce": 2, "pessoa": [1, 2] },
                                                  (planos: fica nos 3 primeiros; cresce: no corte do 2º; pessoa: os
                                                   planos em que há UMA pessoa na frente dele: ele passa atrás dela)
  "planos": [ { "midia": "c3", "de": 104.2, "mostra": "ela põe o chapéu e ri" },
                                                  (segundos DO CLIPE; uma batida; mostra: quem faz o quê, do que você VIU)
              { "midia": "c1", "de": 12, "batidas": 2, "rotulo": "praia do francês" },
              { "midia": "c5", "de": 40.2, "ate": 42.6, "som": true, "mira": [30, 45] } ] }
                                                  (rotulo: o nome do lugar, pequeno, embaixo, enquanto o plano dura)
                                                  (som: a música cala e se ouve o clipe; de/ate = a frase)
                                                  (mira: o ponto do clipe, em %, que vai para o meio do quadro, e quanto
                                                   aproxima se houver um 3º número; clipe deitado em vídeo em pé pede)
"""
import array, json, math, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

sys.dont_write_bytecode = True  # (ele usa o momentos.py do lado: nada escrito na pasta do estilo)
# (com `python -I` a pasta deste arquivo não entra sozinha no caminho, e o momentos.py sumia sem ninguém saber)
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
MINIMO = 0.45  # s: um plano mais curto que isto não se lê


def batida(arquivo, de, ate):
    r = subprocess.run(['batida', arquivo, '--de', f'{de:.2f}', '--ate', f'{ate:.2f}'], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f'batida: {(r.stderr or r.stdout).strip()}')
    lista = lambda nome: [float(x) for x in (re.search(nome + r'[^:\n]*: ([0-9. ]+)', r.stdout) or [0, ''])[1].split()]
    return {'clara': 'ATENÇÃO' not in r.stdout, 'fortes': lista('tempos fortes'), 'todas': lista('todas'), 'cresce': lista('cresce em')}


def palavras(arquivo):
    d = json.load(open(arquivo, encoding='utf-8'))
    ps = d.get('palavras') or [p for f in d.get('frases', []) for p in f.get('palavras', [])]
    return sorted((p['s'], p['e'], p.get('w', '')) for p in ps)


def nivel(arquivo, de, dura, frase):
    """O volume do som ali, em dB. De uma frase, o corpo dela (dois terços dos décimos de segundo não passam disso: uma
    sílaba gritada não a faz parecer alta); da música, a energia média."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{de:.3f}', '-t', f'{dura:.3f}', '-i', arquivo, '-vn', '-ac', '1',
                        '-ar', '8000', '-f', 's16le', '-'], capture_output=True, stdin=subprocess.DEVNULL)
    x = array.array('h', r.stdout[:len(r.stdout) // 2 * 2])
    d = sorted(math.sqrt(sum(v * v for v in x[i:i + 800]) / 800) for i in range(0, len(x) - 799, 800))
    if not d:
        return None
    v = d[int(0.65 * (len(d) - 1))] if frase else math.sqrt(sum(y * y for y in d) / len(d))
    return 20 * math.log10(max(v, 1) / 32768)


def equilibrio(momentos, musica):
    """Nada toca mais alto que o arquivo (100): as frases altas descem até a mais baixa, e a música toca na mesma
    altura delas (medido no reel de referência: o que se sente é ela sumir, não ela gritar); o render sobe tudo junto.
    Uma frase 12 dB abaixo da mais alta já é som ruim: ela não puxa as outras para baixo."""
    lidos = [m for m in momentos if m is not None]
    if not lidos:
        return [100] * len(momentos), None
    alvo = max(min(lidos), max(lidos) - 12)
    volume = lambda db: 100 if db is None else max(5, min(100, round(100 * 10 ** ((alvo - db) / 20))))
    return [volume(m) for m in momentos], volume(None if musica is None else musica)


def folha(planos, ops, arquivos, formato, saida):
    """Cada plano como vai aparecer (o corte do formato e a `mira`), na ordem, 6 por linha."""
    l, a = {'youtube': (320, 180), 'feed': (200, 250), 'quadrado': (220, 220)}.get(formato, (180, 320))
    os.makedirs(os.path.dirname(saida), exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        def quadro(item):
            i, (p, op) = item
            x, y, *z = p.get('mira') or [50, 50]
            z = z[0] if z else 1
            corta = (f"crop='min(iw,ih*{l}/{a})/{z}':'min(ih,iw*{a}/{l})/{z}'"
                     f":'clip(iw*{x / 100}-ow/2,0,iw-ow)':'clip(ih*{y / 100}-oh/2,0,ih-oh)'")
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f"{(op['de'] + op['ate']) / 2:.3f}", '-i', arquivos[p['midia']],
                            '-frames:v', '1', '-vf', f'{corta},scale={l}:{a}', f'{tmp}/{i:03d}.jpg'],
                           capture_output=True, stdin=subprocess.DEVNULL)
        with ThreadPoolExecutor(3) as filas:
            list(filas.map(quadro, enumerate(zip(planos, ops))))
        # (um quadro que não saiu deslocaria os outros: sem todos, sem folha)
        sem = [i for i in range(len(planos)) if not os.path.exists(f'{tmp}/{i:03d}.jpg')]
        if sem:
            return [f'plano {i + 1}: {planos[i]["midia"]} não tem imagem em {ops[i]["de"]:.1f} s (o clipe acaba antes?): escolha outro segundo. Sem ele não há folha' for i in sem], True, False
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{tmp}/%03d.jpg', '-vf',
                            f'tile=6x{math.ceil(len(planos) / 6)}:padding=4', '-frames:v', '1', saida],
                           capture_output=True, stdin=subprocess.DEVNULL)
        ditos, barra = gente_da(tmp, planos, ops, arquivos)
    return ditos, barra, r.returncode == 0


def gente_da(tmp, planos, ops, arquivos):
    """O que falta de gente nos planos mudos, vistos como vão aparecer. Só a conta de todos: um plano sozinho não se julga
    assim (o mar, a comida e a placa do lugar contam o dia; no vídeo que serviu de medida, 12 de 32 não tinham rosto)."""
    mudos = [i for i, p in enumerate(planos) if not p.get('som')]
    if not mudos:
        return [], False
    try:
        import momentos
        from PIL import Image
        rostos = momentos.detector()
        if rostos is None:
            return [], False
        sem = [i + 1 for i in mudos if not rostos(Image.open(f'{tmp}/{i:03d}.jpg').convert('RGB'))]
    except (Exception, SystemExit) as erro:
        return [f'não consegui ver se há gente nos planos ({erro}): olhe um por um em quadros/abertura.jpg'], False
    if len(sem) * 2 < len(mudos):
        return [], False
    # por quais trocar: os instantes com gente que a folha de momentos achou e nenhum plano usa, espalhados pelo dia
    livres = []
    if os.path.exists('quadros/momentos.json'):
        for m in json.load(open('quadros/momentos.json', encoding='utf-8')):
            usado = any(os.path.basename(arquivos[p['midia']]) == m['clipe'] and o['de'] - 3 < m['de'] < o['ate'] + 3 for p, o in zip(planos, ops))
            if m['gente'] and not usado:
                livres.append(f'{m["clipe"]} em {m["de"]}')
    n = min(len(livres), max(6, len(sem)))
    faltam = len(sem) - len(mudos) * 3 // 8
    troca = f'Com gente, e ainda sem uso: {"; ".join(livres[k * len(livres) // n] for k in range(n))}' if n else 'Procure gente fazendo algo em quadros/momentos-*.jpg'
    return [f'não vi rosto em {len(sem)} dos {len(mudos)} planos mudos ({", ".join(map(str, sem))}): o lugar vazio só entre um momento de gente e outro. '
            f'Troque pelo menos {faltam}. {troca}'], len(livres) >= faltam


def pediu_lugares(palavras):
    limpo = lambda t: ' '.join(re.findall(r'\w+', t.lower()))
    if not isinstance(palavras, str) or len(limpo(palavras)) < 8 or not os.path.exists('PEDIDO.md'):
        return False
    return limpo(palavras) in limpo(open('PEDIDO.md', encoding='utf-8').read())


def fora_da(planos, arquivos):
    """Os clipes do dia que não aparecem em nenhum plano: os vizinhos, na mesma pasta e com o mesmo jeito de nome."""
    jeito = lambda a: re.sub(r'\d+', '#', os.path.basename(a))
    usados = {arquivos[p['midia']] for p in planos if p['midia'] in arquivos}
    if len({(os.path.dirname(a), jeito(a)) for a in usados}) != 1:
        return [], 0
    um = next(iter(usados))
    if '#' not in os.path.splitext(jeito(um))[0]:
        return [], 0
    todos = [n for n in os.listdir(os.path.dirname(um) or '.') if jeito(n) == jeito(um)]
    fora = set(todos) - {os.path.basename(a) for a in usados}
    return sorted(fora, key=lambda n: [int(x) for x in re.findall(r'\d+', n)]), len(todos)


def ouvida(palavra):
    """Quando a palavra começa a ser ouvida: a transcrição estica uma palavra por cima da pausa de antes dela, então ela
    começa no máximo este tanto antes do fim."""
    s, e, w = palavra
    return max(s, e - max(0.5, 0.09 * len(w)))


def janela(p, passo, falas):
    """O pedaço do clipe de um momento com som, em batidas inteiras, sem palavra cortada."""
    de, ate = float(p['de']), float(p['ate'])
    ditas = palavras(falas[p['midia']]) if p['midia'] in falas else []
    dentro = [w for w in ditas if w[1] > de + 0.05 and w[0] < ate - 0.05]
    if dentro:
        # a frase vai até o fim dela: "se for até 20 reais eu" não é nada sem o "compro" dito logo depois
        k = ditas.index(dentro[-1])
        while (k + 1 < len(ditas) and not re.search(r'[.?!…]$', ditas[k][2].strip())
               and ditas[k + 1][0] - ditas[k][1] < 0.12 and ditas[k + 1][1] < ate + 1.5):
            k += 1
        # a frase entra colada no corte, sem vazio, e sai antes da palavra seguinte
        seguinte = ditas[k + 1][0] - 0.02 if k + 1 < len(ditas) else 1e9
        de, ate = ouvida(dentro[0]) - 0.06, max(ditas[k][1], min(max(ate, ditas[k][1] + 0.08), seguinte))
    de = max(0, de)
    n = max(1, math.ceil((ate - de) / passo - 0.03))
    sobra = n * passo - (ate - de)
    antes = max([w[1] for w in ditas if w[1] <= de + 0.07], default=0)
    depois = min([w[0] for w in ditas if w[0] >= ate - 0.01], default=1e9)
    # a sobra vai para depois da frase; o que ali já seria outra palavra vai para antes dela
    fim = max(ate, min(ate + sobra, depois - 0.04))
    comeco = fim - n * passo
    aviso = None
    if ditas and comeco < antes - 0.02:
        # a fala emendada dali: do silêncio de antes ao de depois
        i = min(range(len(ditas)), key=lambda x: abs(ditas[x][0] - de))
        j = i
        while i > 0 and ouvida(ditas[i]) - ditas[i - 1][1] < 0.25:
            i -= 1
        while j + 1 < len(ditas) and ouvida(ditas[j + 1]) - ditas[j][1] < 0.25:
            j += 1
        aviso = (f'entra o fim de outra palavra ({p["midia"]} em {comeco:.2f} s). Quem fala ali só para antes e depois disto: '
                 f'de {ouvida(ditas[i]):.2f} a {ditas[j][1]:.2f} s, "{" ".join(w[2] for w in ditas[i:j + 1])[:120]}". '
                 'Use essa fala inteira, se couber em 4 s, ou outra frase')
    if comeco < 0:
        comeco = 0
    return comeco, n, bool(dentro), aviso


def em_ordem(plano, arquivos):
    """Os planos mudos na ordem em que o dia aconteceu: a dos nomes dos clipes, quando os nomes têm número, e dentro de um
    clipe a do segundo. Os planos do título (a capa) e os momentos com som ficam onde estão. Um ou dois fora do lugar
    são escolha; mais que isso é descuido."""
    planos = plano['planos']
    t = plano.get('titulo')
    fixos = max(1, int(t.get('planos', 3))) if t else 1
    onde = [i for i, p in enumerate(planos) if i >= fixos and not p.get('som')]
    if any(planos[i]['midia'] not in arquivos for i in onde):
        return planos, False
    nome = lambda i: os.path.splitext(os.path.basename(arquivos[planos[i]['midia']]))[0]
    if len({re.sub(r'\d+', '#', nome(i)) for i in onde}) != 1:
        return planos, False
    hora = lambda i: ([int(x) for x in re.findall(r'\d+', nome(i))], float(planos[i]['de']))
    if sum(hora(a)[0] > hora(b)[0] for a, b in zip(onde, onde[1:])) <= 2:
        return planos, False
    novos = planos[:]
    for lugar, i in zip(onde, sorted(onde, key=hora)):
        novos[lugar] = planos[i]
    return novos, True


def main():
    if len(sys.argv) != 3:
        sys.exit('uso: python3 estilos/vlog/recursos/abertura_na_batida.py <plano.json> <ops.json>')
    plano = json.load(open(sys.argv[1], encoding='utf-8'))
    m, planos, falas = plano['musica'], plano['planos'], plano.get('falas', {})
    onde = {'peca': plano['peca']} if plano.get('peca') else {}
    avisos = []
    for i, p in enumerate(planos, 1):
        if p.get('som') and not float(p.get('ate', 0)) > float(p['de']):
            sys.exit(f'plano {i}: um momento com som diz "de" e "ate" (a frase inteira, em segundos do clipe)')

    inicio = m.get('inicio')
    if inicio is None:
        b = batida(m['arquivo'], 0, 75)
        if b['clara'] and b['fortes']:
            # (a abertura inteira tem que caber depois dali: onde a música só acaba não é onde ela cresce)
            cresce = [t for t in b['cresce'] if t <= b['todas'][-1] - 30]
            alvo = cresce[0] if cresce else b['fortes'][0]
            inicio = min(b['fortes'], key=lambda t: abs(t - alvo))
    b = batida(m['arquivo'], max(0, float(inicio or 0) - 0.3), float(inicio or 0) + 40)
    if not b['clara'] or len(b['todas']) < 12:
        sys.exit('a batida desta música é pouco clara: escolha outra, com bumbo marcado (banco buscar), ou faça a abertura "No vídeo de hoje" (GOSTO.md)')
    todas = b['todas']
    passo = (todas[-1] - todas[0]) / (len(todas) - 1)
    # a música ouvida do começo tem que dar a mesma batida: em algumas a caixa pesa como o bumbo, e um trecho sai meia
    # batida deslocado (medido em 2 de 5 faixas: todos os cortes cairiam fora do tempo)
    outra = batida(m['arquivo'], 0, 60)['todas']
    if len(outra) > 12:
        p2 = (outra[-1] - outra[0]) / (len(outra) - 1)
        desvio = abs((todas[0] - outra[0] + p2 / 2) % p2 - p2 / 2)
        if abs(p2 - passo) > 0.01 or desvio > 0.09:
            sys.exit('a batida desta música é ambígua (ouvida de dois jeitos, ela dá dois tempos): escolha outra, com bumbo marcado (banco buscar)')
    entra = min(todas, key=lambda t: abs(t - float(inicio)))

    # onde está cada mídia: o índice do projeto (ou "arquivos" no plano)
    arquivos = dict(plano.get('arquivos', {}))
    if os.path.exists('dados/indice.json'):
        arquivos = {**json.load(open('dados/indice.json', encoding='utf-8')).get('arquivos', {}), **arquivos}
    sumidos = [x for x in dict.fromkeys(p['midia'] for p in planos) if not os.path.exists(arquivos.get(x, ''))]
    arquivos = {x: a for x, a in arquivos.items() if x not in sumidos}
    planos, mexidos = em_ordem(plano, arquivos)
    if mexidos:
        plano['planos'] = planos
        json.dump(plano, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    niveis, sons = [], []
    ops, miras, silencios, legendas, cortes = [], [], [], [], [0.0]
    k = 0
    minimo = math.ceil(MINIMO / passo)
    for i, p in enumerate(planos, 1):
        if p.get('som'):
            de, n, fala, aviso = janela(p, passo, falas)
            if aviso:
                avisos.append(f'plano {i}: {aviso}')
        else:
            de, n, fala = float(p['de']), max(minimo, int(p.get('batidas', 1))), False
        # (no milésimo, e o plano é a diferença: a soma dos planos é o fim da música, nunca um milésimo a menos)
        t0, t1 = round(k * passo, 3), round((k + n) * passo, 3)
        ops.append({'op': 'trecho.por', **onde, 'midia': p['midia'], 'de': round(de, 3), 'ate': round(round(de, 3) + t1 - t0, 3), 'volume': 100 if p.get('som') else 0})
        if p.get('som'):
            arquivo = arquivos.get(p['midia'])
            sons.append(ops[-1])
            niveis.append(nivel(arquivo, de, n * passo, True) if arquivo else None)
            if arquivo is None:
                avisos.append(f'plano {i}: não achei o arquivo de {p["midia"]}: o volume desta frase não foi acertado')
        if p.get('mira'):
            x, y, *z = p['mira']
            miras.append({'op': 'zoom.por', **onde, 'em': round(t0, 3), 'ate': round(t1, 3), 'na-gravacao': f'{x},{y},{z[0] if z else 1}', 'chegada': 0, 'volta': 0, 'som': False})
        if p.get('som'):
            if silencios and abs(silencios[-1][1] - t0) < 1e-6:
                silencios[-1][1] = t1
            else:
                silencios.append([t0, t1])
            if fala:
                legendas.append((t0, t1))
            elif p['midia'] not in falas:
                avisos.append(f'plano {i}: sem a transcrição de {p["midia"]} em "falas": se alguém fala ali, a frase fica sem legenda')
        k += n
        cortes.append(t1)
    total = cortes[-1]

    if total < 3:
        sys.exit(f'a abertura dá {total:.1f} s: pelo menos 3 s de planos')
    volumes, da_musica = equilibrio(niveis, nivel(m['arquivo'], entra, total, False))
    for op, v in zip(sons, volumes):
        op['volume'] = v
    volume = m.get('volume', da_musica or 70)
    if niveis and None not in niveis and max(niveis) - min(niveis) > 12:
        avisos.append(f'plano {[i for i, p in enumerate(planos, 1) if p.get("som")][niveis.index(min(niveis))]}: a frase está muito baixa na gravação: escolha outra, ou ouça antes de deixar')
    cenas = ops[:]
    # Ela sempre acaba no preto, com a música sumindo junto: ou a peça termina ali (`fecha`), ou o vídeo começa do outro
    # lado, no começo do dia (dono, 25/12: "daí depois transiciona pro início do vídeo").
    # Sem um trecho preto no fim: ele tira a peça do caminho rápido do render (de menos de 1 min para uns 7)
    fecha = plano.get('fecha') or planos[-1].get('fecha')
    some = round(min(2 * passo, total - (silencios[-1][1] if silencios else 0)), 3)
    [o for o in ops if o['op'] == 'trecho.por'][-1]['id'] = 'fecha'
    ops.append({'op': 'bloco.mudar', **onde, 'id': 'fecha', 'valores': {'sai': 'preto'}})
    ops += miras
    ops.append({'op': 'musica.por', **onde, 'midia': m['midia'], 'em': 0, 'ate': round(total, 3), 'inicio': round(entra, 3), 'volume': volume, 'entra-dur': 0, 'sai-dur': some})
    ops += [{'op': 'musica.calar', **onde, 'em': round(a, 3), 'ate': round(z, 3)} for a, z in silencios]
    # a legenda da abertura é discreta: a frase em pedaços inteiros, pequena, e o mesmo jeito no nome do lugar
    jeito = {'grupo': 'inteiro', 'porVez': 8, 'tamanho': 44}
    ops += [{'op': 'cartao.legenda', **onde, 'em': round(a, 3), 'ate': round(z, 3), 'campos': jeito} for a, z in legendas]
    # o nome do lugar aparece com o som de uma câmera, como o título (medido no reel de referência e no episódio de antes
    # dele: o mesmo som em todo texto que aparece, 9 de 9, e nenhum nas falas nem nos cortes)
    nomes = []
    for p, a, z in zip(planos, cortes, cortes[1:]):
        if p.get('rotulo') and not p.get('som'):
            if nomes and nomes[-1][0] == p['rotulo'] and abs(nomes[-1][2] - a) < 1e-6:
                nomes[-1][2] = z
            else:
                nomes.append([p['rotulo'], a, z])
    for k, (texto, a, z) in enumerate(nomes, 1):
        ops.append({'op': 'cartao.por', **onde, 'id': f'nome{k}', 'tela': 'legenda', 'em': round(a, 3), 'ate': round(z, 3),
                    'campos': {**jeito, 'texto': texto}, 'entra': 'corte', 'sai': 'corte'})
        ops.append({'op': 'efeito.por', **onde, 'nome': 'shutter', 'em': round(a, 3), 'grupo': f'cartao:nome{k}'})
    t = plano.get('titulo')
    if t:
        fica = min(len(planos), int(t.get('planos', 3)))
        campos = {c: t[c] for c in ('texto', 'italico', 'apoio', 'cor') if t.get(c)}
        if t.get('cresce'):
            campos['cresceEm'] = round(cortes[int(t['cresce']) - 1], 3)
        ops.append({'op': 'cartao.por', **onde, 'tela': 'titulo_capa', 'em': 0, 'ate': round(cortes[fica], 3), 'campos': campos})
        com = sorted(int(x) for x in t.get('pessoa', []) if 1 <= int(x) <= fica)
        while com:
            z = com[0]
            while z + 1 in com:
                z += 1
            ops.append({'op': 'pessoa.por', **onde, 'em': round(cortes[com[0] - 1], 3), 'ate': round(cortes[z], 3), 'frente': True, 'entra': 0, 'sai': 0})
            com = [x for x in com if x > z]

    if not fecha and not 18 <= total <= 27:
        avisos.append(f'a abertura dá {total:.1f} s: antes de um vlog, de 20 a 25 s. ' + ('Tire planos' if total > 27 else 'Ponha mais momentos'))
    com_som = sum(z - a for a, z in silencios)
    if silencios and total - silencios[-1][1] < 2 * passo - 1e-6:
        avisos.append('a abertura acaba sem a música: feche com 2 planos ou mais depois do último momento com som')
    if silencios and silencios[0][0] < 4 * passo - 1e-6:
        avisos.append('o primeiro momento com som chega antes de 4 batidas: quem assiste ainda não sentiu a música')
    if com_som > total / 2:
        avisos.append(f'a música está calada em {com_som:.1f} s de {total:.1f}: menos da metade, senão vira conversa')
    if not silencios:
        avisos.append('nenhum momento com som: a música lisa do começo ao fim prende menos; procure 1 a 3 frases ou reações que valham ser ouvidas')

    mudos = [z - a for p, a, z in zip(planos, cortes, cortes[1:]) if not p.get('som')]
    if mudos and sum(mudos) / len(mudos) > 0.8:
        avisos.append(f'os planos mudos duram {sum(mudos) / len(mudos):.1f} s em média: ficou lento. Quase todos com 1 batida, alguns com 2, e mais momentos')
    fora, clipes = fora_da(planos, arquivos)
    if clipes >= 4 and len(fora) * 3 > clipes:
        avisos.append(f'nenhum plano de {", ".join(fora)} ({len(fora)} de {clipes} clipes): a abertura mostra o dia inteiro, da saída ao fim. Ponha um momento de cada um que tiver algo para mostrar')
    if not plano.get('titulo'):
        avisos.append('sem título: é ele que diz do que é o vídeo nos primeiros segundos (GOSTO.md, "O título")')
    sem = [str(i) for i, p in enumerate(planos, 1) if not p.get('som') and not p.get('mostra')]
    if sem:
        avisos.append(f'plano {", ".join(sem)}: falta "mostra" (quem faz o quê ali). Olhe a folha: se não dá para dizer, o plano não conta nada; troque')
    if sumidos and os.path.exists('dados'):
        avisos.append(f'não achei o arquivo de {", ".join(sumidos)}: sem ele não há folha dos planos. Rode na pasta do pedido, depois de `projeto midia por`')
    # a legenda sai da fala guardada no projeto: sem ela o lote inteiro é recusado
    faltam = [x for x in dict.fromkeys(p['midia'] for p in planos if p.get('som') and p['midia'] in falas)
              if legendas and os.path.exists('dados') and not os.path.exists(f'dados/falas.{x}.json')]

    json.dump(ops, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{60 / passo:.0f} batidas por minuto (uma a cada {passo:.3f} s); a música entra em {entra:.2f} s dela')
    print(f'{len(planos)} planos, {total:.2f} s; cortes em: {" ".join(f"{c:.2f}" for c in cortes[1:-1])}')
    print(f'volumes: música {volume}; frases {" ".join(map(str, volumes)) or "nenhuma"}')
    for a, z in silencios:
        print(f'a música cala de {a:.2f} a {z:.2f} s')
    if mexidos:
        print(f'pus os planos mudos na ordem do dia, também em {sys.argv[1]}: os números daqui em diante são os de lá')
    for a in avisos:
        print(f'ATENÇÃO: {a}')
    abertos = len(avisos)
    barra = False
    if all(p['midia'] in arquivos for p in planos):
        formato = plano.get('formato')
        if not formato and os.path.exists('projeto.json'):
            pecas = json.load(open('projeto.json', encoding='utf-8')).get('pecas', [])
            formato = next((q.get('formato') for q in pecas if plano.get('peca') in (None, q.get('id'))), None)
        ditos, barra, saiu = folha(planos, cenas, arquivos, formato, 'quadros/abertura.jpg')
        for d in ditos:
            abertos += 1
            print(f'ATENÇÃO: {d}')
        if saiu:
            print('olhe quadros/abertura.jpg antes de aplicar: os planos na ordem, 6 por linha, já no corte do formato. Troque o '
                  'segundo ou a "mira" de um plano sem rosto inteiro, só de roupa, tremido ou igual ao vizinho; nos planos do '
                  'título, o rosto fica abaixo dele. Rode de novo até estar bom')
    # um plano sem imagem, ou lugar vazio demais havendo gente para pôr: nada para aplicar. Só o cliente, com as
    # palavras dele, dispensa a gente
    if barra and not pediu_lugares(plano.get('lugares')):
        if os.path.exists(sys.argv[2]):
            os.remove(sys.argv[2])
        sys.exit(f'não escrevi {sys.argv[2]}: troque os planos ditos acima em {sys.argv[1]} e rode de novo '
                 '(só se o cliente pediu lugares sem gente: "lugares": "<as palavras dele no pedido>" no plano)')
    if not fecha:
        print(f'em {total:.2f} s ela escurece e o vlog começa: o próximo trecho é o começo do dia, a primeira cena do primeiro '
              'clipe, com a primeira frase dela. (Se a peça acaba aqui, sem um vlog depois: "fecha": true no plano)')
    antes = ''.join(f'projeto falas --midia {x} --de {falas[x]} && ' for x in faltam)
    if abertos:
        print(f'{abertos} ATENÇÃO acima: resolva no plano e rode de novo antes de aplicar')
    print(f'{"depois" if abertos else "agora"}: {antes}projeto aplicar {sys.argv[2]}')


if __name__ == '__main__':
    main()
