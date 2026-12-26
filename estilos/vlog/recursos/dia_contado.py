"""dia_contado.py <dia.json> <ops.json>: o dia depois da abertura, pronto para `projeto aplicar`.

Você escolhe as partes, as falas e as imagens; ele faz o que é conta: tira as pausas de dentro da fala sem cortar
palavra, acerta o volume das falas entre si, põe as rajadas de imagem na batida, a música baixa debaixo da fala e
presente nas rajadas, o nome do lugar com o som dele, e barra o que deixa um vlog parado e o que mostra uma cena antes
da hora dela. Rode com a abertura já aplicada: o dia entra depois dela.

dia.json:
{ "peca": "vlog",                                   (opcional: a peça aberta)
  "musica": { "midia": "mus2", "arquivo": "entrada/banco/y.mp3" },     (outra que não a da abertura, de batida clara)
  "falas": { "c1": "out/fala-1.json", … },          (a transcrição de TODO clipe usado)
  "duracao": 180,                                   (os segundos que o pedido quer no vídeo INTEIRO, com a abertura; null se
                                                     o pedido não diz)
  "inscrever": "Inscreva-se",                       (ou "Seguir"; sem ele, sem botão)
  "partes": [
    { "itens": [                                    (a 1ª parte é o começo do dia; a 1ª fala dela toca sem música)
        { "fala": "c1", "de": 0, "ate": 3.2 },      (segundos DO CLIPE, frases inteiras)
        { "fala": "c1", "de": 9.3, "ate": 15.7,
          "cobre": [ { "midia": "c1", "de": 5.0, "em": 12.5, "dura": 2.5 } ] } ] },
                                                    (cobre: a imagem do que ele conta, por cima, com a voz seguindo; só
                                                     de algo que o vídeo JÁ viveu; em = o segundo da FALA em que ela entra)
    { "rotulo": "Café da manhã", "itens": [
        { "rajada": [ { "midia": "c2", "de": 23.5 }, { "midia": "c2", "de": 36.3, "batidas": 3 } ] },
                                                    (imagens com a música, 2 batidas cada; de 3 a 8 por rajada)
        { "acelera": "c5", "de": 100, "ate": 124, "vezes": 6 },       (o trajeto)
        { "fala": "c5", "de": 186.8, "ate": 189.7, "legenda": true } ] } ] }   (legenda: quem fala longe do microfone)
"""
import io, json, os, re, subprocess, sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
import abertura_na_batida as ab

PAUSA = 0.55      # s: uma pausa maior que isto dentro da fala sai
PARADO = 9.0      # s da mesma câmera falando, sem nenhuma outra imagem
PARADO_NO_COMECO = 13.0  # a primeira parte: o dia ainda não tem nada para mostrar por cima
ADIANTE = 5.0     # s: até aqui, uma cena à frente é o mesmo instante
SEM_RAJADA = 32.0  # s de vlog sem uma rajada
TAMANHO = (0.88, 1.15)  # o vídeo inteiro, contra a duração pedida
ROSTO_FALANDO = 0.13  # da largura do quadro: um rosto deste tamanho para cima, no meio de uma palavra, é a boca mexendo sem som
BAIXA, CHEIA, AMBIENTE = -17, -3, -11  # dB, pela altura da fala


def pedacos(item, ditas, arquivo):
    """A fala em pedaços sem as pausas: [(de, ate)], em segundos do clipe. Uma pausa só sai se ali o som cai de verdade: a
    transcrição estica palavras, e um corte pelo relógio dela comeria uma sílaba."""
    de, ate = float(item['de']), float(item['ate'])
    dentro = [w for w in ditas if w[1] > de + 0.05 and w[0] < ate - 0.05]
    if not dentro:
        return [(de, ate)]
    k, z = ditas.index(dentro[0]), ditas.index(dentro[-1])
    antes = ditas[k - 1][1] if k else 0
    depois = ditas[z + 1][0] if z + 1 < len(ditas) else 1e9
    a = max(0, antes, ab.ouvida(dentro[0]) - 0.1)
    fim = max(dentro[-1][1], min(dentro[-1][1] + 0.18, depois - 0.03))
    corpo = ab.nivel(arquivo, a, fim - a, True)
    saem = []
    for x, y in zip(dentro, dentro[1:]):
        p, q = x[1] + 0.12, ab.ouvida(y) - 0.12
        if q - p < PAUSA - 0.24:
            continue
        ali = ab.nivel(arquivo, p, q - p, True)
        if corpo is None or ali is None or ali > corpo - 7:
            continue
        saem.append((round(a, 3), round(p, 3)))
        a = q
    return saem + [(round(a, 3), round(fim, 3))]


def previas(partes, arquivos):
    """As cenas mostradas antes da hora: depois da abertura o vídeo já começou, e quem assiste vive o dia na ordem. Uma
    imagem de mais tarde estraga a chegada ("vou mostrar o café pra vocês", com o café já mostrado). A ordem é a dos nomes
    dos clipes, quando têm número, e a do segundo dentro de cada um. Lembrar algo que já passou pode."""
    nome = lambda x: os.path.splitext(os.path.basename(arquivos[x]))[0].removesuffix('-em-pe')
    cenas = []  # (hora, o que é, parte, é lembrança possível)
    for n, parte in enumerate(partes):
        for i in parte['itens']:
            if 'fala' in i:
                cenas.append((i['fala'], float(i['de']), float(i['ate']), 'fala', n))
                cenas += [(c['midia'], float(c['de']), float(i['ate']), i, n) for c in i.get('cobre', [])]
            elif 'rajada' in i:
                cenas += [(p['midia'], float(p['de']), 0, 'rajada', n) for p in i['rajada']]
            else:
                cenas.append((i['acelera'], float(i['de']), 0, 'acelera', n))
    if len({re.sub(r'\d+', '#', nome(c[0])) for c in cenas}) != 1 or not re.search(r'\d', nome(cenas[0][0])):
        return []
    clipe = lambda x: [int(d) for d in re.findall(r'\d+', nome(x))]
    adiante = lambda x, s, y, t: clipe(x) > clipe(y) or (clipe(x) == clipe(y) and s > t + ADIANTE)
    ditos = []
    for k, (x, s, _, tipo, n) in enumerate(cenas):
        if isinstance(tipo, dict):
            if adiante(x, s, tipo['fala'], float(tipo['ate'])):
                ditos.append(f'a imagem de {x} em {s:.0f} s, por cima da fala de {tipo["fala"]} em {float(tipo["de"]):.0f} s, é de mais tarde no dia: '
                             'uma prévia só na abertura. Cubra com algo que já apareceu, ou deixe a pessoa')
            continue
        # (o fim do dia pode lembrar: uma rajada de volta, na última parte, não faz do resto uma prévia)
        depois = next((c for c in cenas[k + 1:] if not isinstance(c[3], dict) and not (c[3] == 'rajada' and c[4] == len(partes) - 1)
                       and adiante(x, s, c[0], c[1])), None)
        if depois:
            ditos.append(f'{x} em {s:.0f} s (parte {n + 1}) aparece antes de {depois[0]} em {depois[1]:.0f} s (parte {depois[4] + 1}), que aconteceu primeiro: '
                         'ponha na ordem do dia')
    return ditos


def boca_sem_som(arquivo, de, dura, ditas, rostos):
    """Uma imagem de rajada é muda: um rosto grande no meio de uma frase vira uma boca mexendo sem som."""
    dito = sum(max(0, min(w[1], de + dura) - max(w[0], de)) for w in ditas)
    if dito < 0.4 * dura:
        return False
    from PIL import Image
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{de + dura / 2:.2f}', '-i', arquivo, '-frames:v', '1', '-vf', 'scale=640:-2',
                        '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True, stdin=subprocess.DEVNULL)
    if not r.stdout:
        return False
    q = Image.open(io.BytesIO(r.stdout)).convert('RGB')
    return max(((c[2] - c[0]) / q.width for c in rostos(q)), default=0) >= ROSTO_FALANDO


def main():
    if len(sys.argv) != 3:
        sys.exit('uso: python3 estilos/vlog/recursos/dia_contado.py <dia.json> <ops.json>')
    dia = json.load(open(sys.argv[1], encoding='utf-8'))
    onde = {'peca': dia['peca']} if dia.get('peca') else {}
    m, partes = dia['musica'], dia['partes']
    itens = [(n, i) for n, p in enumerate(partes) for i in p['itens']]
    arquivos = dict(dia.get('arquivos', {}))
    if os.path.exists('dados/indice.json'):
        arquivos = {**json.load(open('dados/indice.json', encoding='utf-8')).get('arquivos', {}), **arquivos}
    usados = []
    for _, i in itens:
        tipos = [t for t in ('fala', 'rajada', 'acelera') if t in i]
        if len(tipos) != 1:
            sys.exit(f'cada item é uma fala, uma rajada ou um acelera: {json.dumps(i, ensure_ascii=False)[:120]}')
        usados += [i['fala'], *(c['midia'] for c in i.get('cobre', []))] if 'fala' in i else [p['midia'] for p in i['rajada']] if 'rajada' in i else [i['acelera']]
    usados = list(dict.fromkeys(usados))
    sumidos = [x for x in usados if not os.path.exists(arquivos.get(x, ''))]
    if sumidos:
        sys.exit(f'não achei o arquivo de {", ".join(sumidos)}: projeto midia por <arquivo> --id <id>, e rode na pasta do pedido')
    falas = {x: ab.palavras(a) for x, a in dia.get('falas', {}).items()}
    mudas = [x for x in dict.fromkeys(i['fala'] for _, i in itens if 'fala' in i) if x not in falas]
    if mudas:
        sys.exit(f'falta a transcrição de {", ".join(mudas)} em "falas": sem ela a fala é cortada no meio e a música toca por cima')
    erros, avisos, rostos = [], [], None
    if 'duracao' not in dia:
        erros.append('diga em "duracao" quantos segundos o pedido quer no vídeo inteiro (3 minutos = 180), ou null se ele não diz')
    try:
        import momentos
        rostos = momentos.detector()
        if not rostos:
            avisos.append(momentos.SEM_DETECTOR.removeprefix('ATENÇÃO: '))
        for x in usados:
            giro = momentos.de_lado(arquivos[x], rostos) if rostos else 0
            if giro:
                erros.append(f'{x} está DE LADO (as pessoas deitadas): faça a cópia em pé e troque o arquivo dele: {momentos.comando_em_pe(arquivos[x], giro)}')
    except (ImportError, SystemExit):
        pass

    erros += previas(partes, arquivos)

    b = ab.batida(m['arquivo'], 0, 170)
    if not b['clara'] or len(b['todas']) < 12:
        sys.exit('a batida desta música é pouco clara: escolha outra, com bumbo marcado (banco buscar)')
    passo = (b['todas'][-1] - b['todas'][0]) / (len(b['todas']) - 1)
    fortes = b['fortes'] or b['todas'][::4]

    comeca = dia.get('comeca')
    if comeca is None:
        comeca = 0
        if os.path.exists('projeto.json'):
            pecas = json.load(open('projeto.json', encoding='utf-8')).get('pecas', [])
            q = next((q for q in pecas if dia.get('peca') in (None, q.get('id'))), {})
            comeca = sum((t['ate'] - t['de']) / (t.get('velocidade') or 1) for t in q.get('trechos', []))
    # as falas na mesma altura: a gravação de um clipe chega a ficar 16 dB abaixo da de outro
    cortadas = {id(i): pedacos(i, falas[i['fala']], arquivos[i['fala']]) for _, i in itens if 'fala' in i}
    lidos = {k: ab.nivel(arquivos[i['fala']], v[0][0], v[-1][1] - v[0][0], True) for _, i in itens if 'fala' in i for k, v in [(id(i), cortadas[id(i)])]}
    altos = [v for v in lidos.values() if v is not None]
    alvo = max(min(altos), max(altos) - 12) if altos else -20
    volume = lambda db, acima=0: 100 if db is None else max(3, min(100, round(100 * 10 ** ((alvo + acima - db) / 20))))
    da_musica = ab.nivel(m['arquivo'], fortes[0], 60, False)

    ops, extras, blocos, planos, cenas = [], [], [], [], []
    t = float(comeca)
    trocas, imagem = [], []   # (segundo, clipe) de cada imagem nova; (de, ate, clipe) de cada pedaço de fala na tela
    rajadas = [t]
    ultima = None             # (clipe, zoom) do pedaço de antes: a emenda no mesmo clipe troca de enquadramento
    rotulos = 0
    primeira = True

    def trecho(midia, de, ate, vol, vel=1, mostra=True):
        nonlocal t
        ops.append({'op': 'trecho.por', **onde, 'midia': midia, 'de': round(de, 3), 'ate': round(ate, 3), 'volume': vol, **({'velocidade': vel} if vel != 1 else {})})
        inicio = t
        t = round(t + (round(ate, 3) - round(de, 3)) / vel, 3)
        if mostra:
            planos.append({'midia': midia, 'som': True})
            cenas.append(ops[-1])
        return inicio

    for n, parte in enumerate(partes):
        abre = t
        for i in parte['itens']:
            comeco = t
            if 'fala' in i:
                x, vol = i['fala'], volume(lidos[id(i)])
                mapa = []
                for de, ate in cortadas[id(i)]:
                    zoom = 1.12 if ultima == (x, 1) else 1
                    a = trecho(x, de, ate, vol)
                    mapa.append((de, ate, a))
                    if zoom != 1:
                        extras.append({'op': 'zoom.por', **onde, 'em': round(a, 3), 'ate': t, 'na-gravacao': f'50,45,{zoom}', 'chegada': 0, 'volta': 0, 'som': False})
                    ultima = (x, zoom)
                cobertas = []
                for c in i.get('cobre', []):
                    s = float(c.get('em', mapa[0][0]))
                    de, ate, a = next((q for q in mapa if s <= q[1]), mapa[-1])
                    em = max(comeco, min(a + max(0, s - de), t - 0.8))
                    ate = min(t, em + float(c.get('dura', 2.5)))
                    # (menos de 0,6 s da fala à mostra na ponta é um piscar)
                    em, ate = comeco if em - comeco < 0.6 else em, t if t - ate < 0.6 else ate
                    extras.append({'op': 'sobre.por', **onde, 'midia': c['midia'], 'em': round(em, 3), 'ate': round(ate, 3), 'inicio': float(c['de']), 'aproxima': 0, 'som': False})
                    cobertas.append((em, ate))
                    planos.append({'midia': c['midia'], 'som': True})
                    cenas.append({'de': float(c['de']), 'ate': float(c['de']) + ate - em})
                imagem.append((comeco, t, x, cobertas, PARADO if n else PARADO_NO_COMECO))
                if i.get('legenda') or i.get('vozes'):
                    extras.append({'op': 'cartao.legenda', **onde, 'em': round(comeco, 3), 'ate': t,
                                   **({'vozes': i['vozes']} if i.get('vozes') else {}), 'campos': {'grupo': 'inteiro', 'porVez': 8, 'tamanho': 44}})
                blocos.append([comeco, t, None if primeira else 'fala'])
                primeira = False
            else:
                ultima = None
                if 'rajada' in i:
                    k, mudos = 0, []
                    for p in i['rajada']:
                        nb = max(1, int(p.get('batidas', 2)))
                        dura = round(comeco + (k + nb) * passo, 3) - t
                        de = float(p['de'])
                        # o som do lugar (o mar, a rua) segue por baixo da música; onde alguém fala, não
                        fala = p['midia'] not in falas or any(w[0] < de + dura + 0.4 and w[1] > de - 0.2 for w in falas[p['midia']])
                        db = None if fala else ab.nivel(arquivos[p['midia']], de, dura, False)
                        if rostos and boca_sem_som(arquivos[p['midia']], de, dura, falas.get(p['midia'], []), rostos):
                            mudos.append(f'{p["midia"]} em {de:.1f} s')
                        trecho(p['midia'], de, de + dura, 0 if db is None else volume(db, AMBIENTE))
                        k += nb
                    # (uma no meio das outras passa; duas viram a conversa sem o som dela)
                    if len(mudos) > 1:
                        erros.append(f'na rajada de {comeco:.0f} s, {len(mudos)} imagens são alguém falando para a câmera sem som ({", ".join(mudos)}): '
                                     'troque por imagens do lugar, das coisas ou das pessoas sem falar')
                    if len(i['rajada']) < 3:
                        avisos.append(f'a rajada de {comeco:.0f} s tem {len(i["rajada"])} imagem(ns): de 3 a 8')
                else:
                    vezes = float(i.get('vezes', 4))
                    # (acaba na batida: o corte seguinte cai nela)
                    nb = max(2, round((float(i['ate']) - float(i['de'])) / vezes / passo))
                    trecho(i['acelera'], float(i['de']), float(i['de']) + nb * passo * vezes, 0, vezes)
                    if nb * passo > 8:
                        avisos.append(f'o acelerado de {comeco:.0f} s dura {nb * passo:.0f} s: de 3 a 8')
                rajadas.append(t)
                blocos.append([comeco, t, 'rajada'])
        if n:
            extras.append({'op': 'efeito.por', **onde, 'nome': 'swell-short', 'em': round(abre, 3), 'volume': 70})
        if parte.get('rotulo'):
            rotulos += 1
            nome = f'lugar{rotulos}'
            em, ate = round(abre + 0.3, 3), round(min(t, abre + 3), 3)
            extras.append({'op': 'cartao.por', **onde, 'id': nome, 'tela': 'titulo', 'em': em, 'ate': ate, 'x': 50, 'y': 78, 'campos': {'texto': parte['rotulo']}, 'som': False})
            extras.append({'op': 'efeito.por', **onde, 'nome': 'shutter', 'em': em, 'grupo': f'cartao:{nome}'})
            dela = list(dict.fromkeys(i.get('fala') or i.get('acelera') or i['rajada'][0]['midia'] for i in parte['itens']))
            if not n and len(dela) > 1:
                erros.append(f'o rótulo "{parte["rotulo"]}" está no começo do dia, em cima de {dela[0]}, antes de se chegar em {dela[1]}: '
                             'deixe a 1ª parte só com o começo, sem rótulo, e abra outra parte onde o lugar aparece')
            if re.search(r'\d|R\$|[.!?]$', parte['rotulo']) or len(parte['rotulo'].split()) > 4:
                erros.append(f'o rótulo "{parte["rotulo"]}": só o lugar ou a etapa do dia, de 1 a 4 palavras')

    ops[-1]['id'] = 'fim_do_dia'
    ops.append({'op': 'bloco.mudar', **onde, 'id': 'fim_do_dia', 'valores': {'sai': 'preto'}})
    # a música: a primeira fala do dia sem ela; baixa nas falas; e cada rajada entra num tempo forte dela
    tocam = []
    for a, z, tipo in blocos:
        if tipo and tocam and tocam[-1][2] == tipo == 'fala':
            tocam[-1][1] = z
        elif tipo:
            tocam.append([a, z, tipo])
    onde_esta = fortes[0]
    limite = b['todas'][-1] - 2 * passo
    for k, (a, z, tipo) in enumerate(tocam):
        if onde_esta + (z - a) > limite:
            onde_esta = fortes[0]
        if tipo == 'rajada':
            onde_esta = next((f for f in fortes if f >= onde_esta - 0.02), fortes[0])
        extras.append({'op': 'musica.por', **onde, 'midia': m['midia'], 'em': round(a, 3), 'ate': round(z, 3), 'inicio': round(onde_esta, 3),
                       'volume': volume(da_musica, CHEIA if tipo == 'rajada' else BAIXA), 'entra-dur': 0.6 if not k and tipo == 'fala' else 0,
                       'sai-dur': 1.2 if k == len(tocam) - 1 else 0})
        onde_esta += z - a
    if dia.get('inscrever') and len(blocos) > 1:
        em = round(blocos[1][0] + 0.4, 3)
        extras.append({'op': 'cartao.por', **onde, 'tela': 'inscrever', 'em': em, 'ate': round(em + 4.2, 3), 'lado': 'embaixo',
                       'campos': {'inscrever': dia['inscrever'], **({'inscrito': 'Seguindo'} if dia['inscrever'] == 'Seguir' else {})}})

    # o que deixa um vlog parado
    dica = 'encurte, ou ponha em "cobre" a imagem do que ele conta, se ela já aconteceu no dia'
    corrido = None
    for a, z, x, cobertas, limite in imagem:
        if not corrido or corrido[2] != x or a - corrido[1] > 0.05:
            corrido = [a, z, x]
        for c, d in sorted(cobertas):
            if c - corrido[0] > limite:
                erros.append(f'de {corrido[0]:.0f} a {c:.0f} s é a mesma câmera falando ({x}): {dica}')
            corrido = [d, z, x]
        corrido[1] = z
        if z - corrido[0] > limite:
            erros.append(f'de {corrido[0]:.0f} a {z:.0f} s é a mesma câmera falando ({x}): {dica}')
            corrido[0] = z
    for a, z in zip(rajadas, [*rajadas[1:], t]):
        if z - a > SEM_RAJADA:
            erros.append(f'de {a:.0f} a {z:.0f} s é só conversa: falta uma rajada de imagens do lugar (GOSTO.md, "O ritmo")')
    pedida = dia.get('duracao')
    if pedida and not pedida * TAMANHO[0] <= t <= pedida * TAMANHO[1]:
        falta = pedida - t
        erros.append(f'o vídeo inteiro ficou com {t:.0f} s e o pedido é de {pedida:.0f} s: ' + (
            f'ponha mais uns {falta:.0f} s do dia (uma conversa boa que ficou de fora, uma história contada até o fim, imagens de cada lugar), sem esticar o que já está'
            if falta > 0 else f'tire uns {-falta:.0f} s: as partes que menos acrescentam'))
    if not rotulos:
        avisos.append('nenhuma parte tem "rotulo": o nome do lugar ou da etapa é o que situa quem assiste')

    print(f'{len(cenas)} imagens em {t - comeca:.1f} s ({len(cenas) / (t - comeca) * 60:.0f} por minuto), de {comeca:.1f} a {t:.1f} s; {60 / passo:.0f} batidas por minuto')
    print(f'volumes: falas {" ".join(str(volume(v)) for v in lidos.values())}; música {volume(da_musica, BAIXA)} debaixo da fala e {volume(da_musica, CHEIA)} nas rajadas')
    vistos = 0
    for n, parte in enumerate(partes):
        print(f'parte {n + 1}{" (" + parte["rotulo"] + ")" if parte.get("rotulo") else ""}: a partir de {blocos[vistos][0]:.1f} s')
        vistos += len(parte['itens'])
    formato = dia.get('formato')
    if not formato and os.path.exists('projeto.json'):
        pecas = json.load(open('projeto.json', encoding='utf-8')).get('pecas', [])
        formato = next((q.get('formato') for q in pecas if dia.get('peca') in (None, q.get('id'))), None)
    ditos, sem_imagem, saiu = ab.folha(planos, cenas, arquivos, formato, 'quadros/dia.jpg')
    erros += ditos if sem_imagem else []
    if saiu:
        print('olhe quadros/dia.jpg antes de aplicar: cada imagem na ordem, 6 por linha. Troque a tremida, a cortada, a igual à vizinha')
    for a in avisos:
        print(f'ATENÇÃO: {a}')
    if erros:
        if os.path.exists(sys.argv[2]):
            os.remove(sys.argv[2])
        for e in erros:
            print(f'FALTA: {e}')
        sys.exit(f'não escrevi {sys.argv[2]}: resolva cada FALTA em {sys.argv[1]} e rode de novo')
    json.dump(ops + extras, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    antes = ''.join(f'projeto falas --midia {x} --de {dia["falas"][x]} && ' for x in usados
                    if x in dia.get('falas', {}) and os.path.exists('dados') and not os.path.exists(f'dados/falas.{x}.json'))
    print(f'agora: {antes}projeto aplicar {sys.argv[2]}')


if __name__ == '__main__':
    main()
