"""fala_dificil.py <clipe> <transcrição.json>: as vozes difíceis de ouvir de um clipe, que ganham legenda no vlog.

Mede o volume de cada frase e separa as vozes pela transcrição (`falante`: A, B…):
- QUEM GRAVA é a voz mais alta (a mediana das frases dela), entre as vozes com 3 frases ou mais: quem segura a
  câmera fala perto do microfone. A fala dele fica sem legenda.
- LONGE: outra voz que, na mediana, fica 5 dB ou mais abaixo de quem grava. O motorista, o vendedor, o garçom,
  quem anda atrás. Conta a voz inteira: quem está longe está longe em todas as frases. (Medido nos clipes de
  uma viagem em 2026-11-20: quem estava longe ficou de 6 a 14 dB abaixo de quem grava; quem estava do lado,
  no máximo 3.)
Imprime as vozes e os TRECHOS em que as vozes de longe falam (frases a menos de 4 s uma da outra), com os
segundos DO CLIPE e as letras para `projeto cartao legenda --vozes`. Uma transcrição sem `falante` não separa
as vozes: aí não há o que dizer."""
import json, re, statistics, subprocess, sys

clipe, tr = sys.argv[1], sys.argv[2]
frases = json.load(open(tr, encoding='utf-8')).get('frases', [])


def volume(s, e):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-ss', f'{s:.2f}', '-to', f'{e:.2f}', '-i', clipe, '-vn',
                        '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.search(r'mean_volume: (-?[0-9.]+)', r)
    return float(m.group(1)) if m else None


if not any(f.get('falante') for f in frases):
    sys.exit('a transcrição não separou quem fala (sem "falante"): transcreva com o `transcrever` do pedido')

vozes = {}
for f in frases:
    if f['e'] - f['s'] < 0.6 or not f.get('falante'):
        continue
    v = volume(f['s'], f['e'])
    if v is not None:
        vozes.setdefault(f['falante'], []).append(v)
if not vozes:
    sys.exit('nenhuma frase para medir')

mediana = {k: statistics.median(vs) for k, vs in vozes.items()}
candidatas = [k for k, vs in vozes.items() if len(vs) >= 3] or list(vozes)
quem_grava = max(candidatas, key=lambda k: mediana[k])
ref = mediana[quem_grava]
longe = sorted(k for k in vozes if k != quem_grava and mediana[k] - ref <= -5)


def sobre(k):
    if k == quem_grava:
        return 'quem grava'
    return f'{mediana[k] - ref:+.0f} dB, ' + ('LONGE' if k in longe else 'perto')


print('vozes: ' + ', '.join(f'{k} ({sobre(k)}, {len(vozes[k])} frases)' for k in sorted(vozes)))
if not longe:
    print('nenhuma voz de longe neste clipe: nada a legendar')
    sys.exit(0)

trechos = []
for f in frases:
    if f.get('falante') not in longe:
        continue
    if trechos and f['s'] - trechos[-1][1] < 4:
        trechos[-1][1] = max(trechos[-1][1], f['e'])
        trechos[-1][2].append(f)
    else:
        trechos.append([f['s'], f['e'], [f]])

for s, e, fs in trechos:
    letras = sorted({f['falante'] for f in fs})
    print(f'TRECHO {s:7.1f}–{e:7.1f}  vozes {",".join(letras)}  ({len(fs)} frases)')
    for f in fs[:6]:
        print(f"   {f['s']:7.1f}  {f['falante']}: {f['texto'][:70]}")
    if len(fs) > 6:
        print(f'   … mais {len(fs) - 6}')
nomes = ','.join(f'"{k}":"<quem é>"' for k in longe)
print(f"{len(trechos)} trechos · legenda só de {', '.join(longe)}: --vozes '{{{nomes}}}' (um nome por pessoa, o mesmo em todos os clipes)")
