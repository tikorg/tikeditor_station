/**
 * projeto <coisa> <verbo> … [--passo "<o que você está fazendo, para o cliente>"]
 *
 * The editor (2026-11-10): the one way to write the order's editable
 * project (`/work/projeto.json`). Each call is one change, checked and
 * shown in the customer's editor at once. The station does the work
 * (`src/gateway/tools/projeto.ts`); this command turns the words into one
 * request, measures a file it is given (`midia por`, `medir`: ffprobe and
 * ffmpeg, here in the container) and prints what came back.
 *
 * Times are never typed when there is speech: every time takes seconds
 * (12.5), fala:"palavras ditas", fim:"palavras", fala:"hoje"#2, +1.5 / -0.3
 * at the end, fonte:<second of the recording>, momento:<n>, inicio, fim.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

import type { ProjetoRequest } from '../../../src/gateway/protocol.ts'

import {
  absoluteWorkPath,
  callTool,
  type Env,
  progressPrinter,
  run,
  toWorkPath,
  UsageError,
  workDir
} from './lib.ts'

export const USAGE = `projeto <comando> … [--passo "<o que você está fazendo>"]
Cada chamada é UMA mudança, conferida e mostrada no editor do cliente. Com mais de um vídeo no projeto, diga --peca <id>.
Tempo (<t>): segundos do vídeo (12.5), fala:"palavras ditas" (onde começam), fim:"palavras" (onde acabam), fala:"hoje"#2
(a 2ª vez), +1.5 / -0.3 no fim, inicio, fim. Num trecho, --de e --ate são segundos DA GRAVAÇÃO (ou fala:"…").

  VER E CONFERIR
  ver [--peca <id>]                         a linha do tempo, com os ids de tudo
  conferir [--peca <id>]                    o que está errado (ERROS) e o que fica fraco (AVISOS)
  estilo                                    o estilo do produto em que todo cartão sai (o da conta, ou o que este pedido mediu)
  estilo campo=valor …                      acerta o estilo que este pedido mediu (só quando a marca do pedido não trouxe o dela da conta; campo=null tira):
                                            moldura=celular|computador · chao.cor=#… · chao.degrade="linear-gradient(…)" · chao.desenho=grade · cartao.fundo|texto|suave=#…
                                            · cartao.linha=#… ou "rgba(…)" · cartao.sombra="…" · cartao.canto=24|pilula · botao.fundo|texto=#… · botao.canto= · titulo.peso=600 · texto.peso=400
  marca                                     a marca deste pedido e as marcas da conta (id · nome · principal · em uso)
  marca usar <id|nome>                      o pedido passa a usar outra marca da conta (nome, cores, logo e estilo dela em todo cartão)
  marca nova "<nome>" [--principal] [--cores "#0b1020,#22c55e"] [--site <endereço>] [--fonte "<fonte>"] [--logo entrada/<arquivo>]
                                            cria uma marca (só quando o cliente pediu outra identidade): o pedido já usa ela, o estilo começa vazio
                                            --fonte: Sora, Inter, Manrope, "Playfair Display", "Bebas Neue" ou Caveat · --logo: a imagem da logo que o CLIENTE mandou (png, jpg ou webp em entrada/), nunca uma feita por você
                                            (pesquisa site ou projeto estilo põem) e ela fica salva na conta na entrega; --principal só se ele pediu
  falas [--peca <id>]                       a fala, nos segundos do vídeo
  falas --midia <id>                        a fala de um arquivo, nos segundos DELE (✂ = fora do vídeo)
  falas --fora [--midia <id>]               só o que de cada arquivo ficou FORA do vídeo, e o comando que devolve
  falas --midia <id> --de <transcricao.json>     guarda a transcrição do arquivo (aí os tempos aceitam fala:"…")
  tela --midia <id> --de <out/tela.json>    guarda o que o \`tela\` leu da gravação de tela
  pessoa --midia <id> --de <pessoa.json>    guarda onde a pessoa está (recortar --onde)

  MÍDIAS
  midia por <arquivo> [--nome "…"] [--id <id>]   um arquivo seu entra no projeto (vídeo, imagem, áudio, ou a fonte do cliente: .ttf .otf .woff .woff2)
  medir <mídia> [<arquivo>]                 mede o volume do arquivo

  PEÇAS
  peca nova --formato youtube|reels|feed|quadrado [--nome "…"] [--id <id>] [--fundo "#0f172a" | transparente | <mídia de imagem ou vídeo>]
            [--saida gif [--fundo-do-gif "#eaf7f6"] [--primeiro 1.6]] [--efeitos 145] [--visual brilho] [--modelo jornal] [--aparencia claro] [--nota 8.5 --motivo "por que este corte"]
            (--modelo: o vídeo pronto que o pedido disse com palavras ("no estilo documentário"); o que a pessoa escolheu no cartão já entra sozinho.
             --aparencia: como os cartões do vídeo inteiro são: visual tela, claro, cor, escuro, vidro, papel, palavras ou misturado; entra desliza, sobe, vira, estoura ou seco; letra italica ou marca. Ganha do que cada cartão diz.)
            (--visual brilho: o vídeo inteiro escuro com brilho, folhas e cartões escuros com fio e halo da cor da marca, telas cheias num chão escuro com pontos; --visual normal tira.
            --primeiro: só com --saida gif; o segundo do laço em que o GIF, a figurinha e a capa abrem: o gesto no auge. --efeitos: o nível dos efeitos sonoros da peça, 100 = o da biblioteca)
            (--fundo-do-gif: só com --saida gif e só quando o pedido pede uma cor; sem ele o GIF sai sobre branco; é a cor atrás do GIF e do vídeo do laço de uma peça transparente; a figurinha continua sem fundo)
  peca nova --tipo slides --formato feed|quadrado|stories|youtube|livre [--tamanho 1000x260] [--nome "…"] [--id <id>] [--unica] [--fundo …] [--estilo <id>]
            [--cores '<json>'] [--papel logo|mascote] [--grupo <nome>] [--pontos "#111,50,95" | "marca,8,93.5,esquerda"]
  peca copiar <id> --formato <formato> [--tamanho LxA] [--nome "…"] [--id <id>] [--grupo <nome>]   (imagem: copia e reescala, NÃO rearruma: abra o quadro da cópia e redistribua; as duas ficam no mesmo grupo)
  peca mudar <id> [--nome "…"] [--formato <formato>]
            vídeo:  [--fundo "#0f172a" | vivo | vivo:escuro (a luz da marca andando devagar, sobre claro ou escuro) | transparente | <mídia>] [--saida gif|mp4] [--fundo-do-gif "#eaf7f6" | --fundo-do-gif "" (tira)] [--primeiro 1.6 | --primeiro 0 (tira)] [--efeitos 145] [--visual brilho|normal] [--modelo jornal (só outro da mesma família; outro tipo de vídeo é outra peça)] [--aparencia claro | --aparencia '{"visual":"papel","entra":"vira"}' | --aparencia null] [--nota 8.5 --motivo "…"]
            imagem: [--tamanho LxA] [--cores '<json>'] [--papel logo|mascote] [--grupo <nome>] [--pontos …] [--dados '<json>']
  peca tirar <id>

  PEÇAS DE UM CARTÃO (cada coisa dentro dele: o logo, o nome, o botão, o ícone do botão, a frase; projeto ver diz as de cada cartão)
  peca trocar <cartão>:<peça> (--texto "…" | --imagem <mídia de imagem> | --icone <ícone> | --logo-da-conta)
            (um texto numa peça que é campo escreve o campo; ex.: peca trocar c11:botao.@icone --icone message)
  peca remover <cartão>:<peça>             tira a peça (o lugar dela fecha); um item de lista (c5:itens.2) sai da lista
  peca mover <cartão>:<peça> [--dx 30] [--dy -40]    px de onde a tela a põe (negativo: esquerda / para cima)
  peca tamanho <cartão>:<peça> <%>         % do que a tela desenha (100 = como está; 140 = maior), em volta do centro
  peca cor <cartão>:<peça> [<cor>] [--fundo <cor>]   a cor da peça (o traço do ícone, as letras do texto) e o fundo do ícone (o disco atrás dele);
            "#rrggbb", marca, marca2, branco, preto, laranja, vermelho, verde… ou padrao (ex.: peca cor c4:icone branco --fundo verde)
  peca fonte <cartão>:<peça> <fonte>       a fonte de um texto: marca, Sora, Inter, Manrope, "Bebas Neue", Anton… ou padrao
  peca sombra <cartão>:<peça> <sombra>     a sombra de um texto: nenhuma (tira até a da tela), suave, forte, em-volta, dura,
            "x,y,borrão,cor" em px (ex.: "0,3,26,rgba(0,0,0,.72)") ou padrao (ex.: peca sombra c1:texto em-volta)
  peca voltar <cartão>:<peça>              a peça como a tela desenha (desfaz troca, remoção, posição, tamanho, cor, fonte e sombra)
  (um vídeo que toca com um pacote de antes das peças recusa: aí mude o campo do cartão)

  VÍDEO
  trecho por --midia <vídeo> [--de <s> --ate <s>] [--velocidade 2] [--volume 80]      um pedaço da gravação (sem --de/--ate: ela inteira)
  trecho por --midia <áudio>                 a narração, sobre o fundo da peça      ·      trecho por --midia <imagem> --ate 4   (parada por 4 s)
  trecho por --midia <áudio> --de 0 --ate 6 --imagem <imagem>     a narração sobre um print (tutorial narrado): a fala é a do áudio (fala:"…", legenda),
                                             a imagem é o que se vê (zoom por --caixa/--na-gravacao e cartao --segue imagem valem nela); um trecho por print
  trecho partir <trecho> --em 'fala:"isso pode ser"'   um trecho vira dois naquela palavra (ou num segundo da gravação): a frase forte sozinha, para a tela cheia
  trecho por --vazio 0.35                    uma pausa só com o fundo, por 0,35 s
             em todos: [--encaixe inteiro|cobrir] [--filtro pb|noite|sepia] [--escuro baixo|cima|ambos] [--antes <trecho>]
  trechos --de-cortes <out/cortado/trechos.json> [--midia <id>] [--velocidade 1.15]     (a lista do \`cortar --trechos\`; --velocidade: a fala toda mais rápida, o som junto)
  trechos --de <lista.json> [--midia <id>]                          ([{ "de", "ate", "velocidade"? }], segundos da gravação)
  zoom por --em <t> [--ate <t>] [--chegada 0.6] [--volta 1 (segundos para voltar ao quadro inteiro; sem ela, a chegada)] [--nome "…"] [--som <som do kit> | --som false] e um destes:
           (sobre uma tela ou um print o zoom soa sozinho: um sopro na ida e outro na volta; sobre uma pessoa não soa)
           --na-gravacao x,y[,zoom]   o ponto da gravação (ou da imagem do trecho) que fica no meio do quadro, em % dela, e quantas vezes aproxima (30,45,1.6)
           --caixa x,y,l,a | --alvo x,y --escala 2          (pixels da gravação: o canto, a largura e a altura; ou o ponto)
           --caixa <a caixa do TEXTO> --letra 18            (a altura da letra em px da gravação: aproxima até ela se ler, 3% da altura do quadro, e mostra o começo do texto)
           --pessoa direita|esquerda|meio [--escala 1.16]   ·   --x 50 --y 40 --escala 1.2
           [--conjunto | --conjunto=s1,s2]  os "por cima" que ficam do começo ao fim (todos, ou esses) crescem junto com a imagem,
                                         partidos no --em e no --ate: a tela e o círculo da câmera aproximam juntos. Só seco
                                         (--chegada 0 --volta 0) e calado (o pulo pede uma passagem, que tem o som dela)
  zoom alternar [--escalas 1,1.1]            dois enquadramentos trocando a cada corte
  zoom alternar --jeito animado|seco         o zoom no rosto de um jeito, pela fala e pelos cortes (o rosto fica parado):
                                             animado = parado, um empurrão animado antes de cada gráfico, volta seca na pausa,
                                             abre na volta do gráfico; seco = aberto e fechado trocados secos nos cortes e nas
                                             pausas. Refaz só os zooms de um jeito; os feitos à mão ficam. O cliente troca o
                                             jeito no editor
  zoom seguir [--midia <gravação>] [--em <t> --ate <t>] [--escala 1.3]
                                             a câmera da gravação de tela segue os cliques e os campos digitados que o
                                             tela leu: chega em 0,4 s, passa de um ponto ao outro em 0,3 s e abre quando
                                             a tela muda, num corte ou numa parada. Calada. Rodar de novo refaz só os
                                             zooms "segue a tela"; os outros ficam e nenhum passa por cima deles
  cartao por --tela <tela> --em <t> --ate <t> (--campos '<json>' | --campos-de <arquivo.json>) [--lado esquerda|direita|centro|embaixo]
             [--x 50 --y 40] [--tamanho 120] [--entra <passagem>] [--sai <passagem>] [--escurece] [--segue imagem|quadro] [--sem-som | --cala <som,som>] [--devolve <cartão>:<item>:<alvo>] [--leva <cartão>:<item>:<alvo>] [--grupo "<nome>"]
             (--atras auto|<t>|nao: o cartão entra na frente da pessoa e passa para TRÁS dela (a pessoa recortada na frente dos cartões a partir da troca). auto acha o momento: quando ela sai da frente do cartão, num corte seco que já está ali, ou na pausa da fala com um zoom seco no rosto que esconde a troca (--sem-zoom: sem ele). A titulo_brilho faz isso sozinha; --atras nao: fica na frente)
             (as telas e os campos de cada uma: biblioteca/src/telas/CATALOGO.md; --segue imagem pede --x e --y, em % da imagem do trecho, e acompanha o zoom)
             (--leva c3:mensagens.7:horarios.1: numa tela cheia que chega em --entra viagem e tem o campo leva, o item do cartão c3 voa durante a viagem e pousa no alvo deste;
              --leva s2:imagem:blocos.0: a FOTO da imagem em tela cheia s2 voa e pousa no bloco imagem deste cartão)
             (--devolve c1:horarios.1:mensagens.9: a VOLTA; quando esta tela cheia PARTE em --sai viagem, o item dela voa e pousa no alvo do cartão c1, que fica)
  cartao legenda [--em <t>] [--ate <t>] [--trocas '{"nucleofit":"Núcleo Fit"}'] [--vozes '{"C":"motorista","B":"Bruna"}'] [--campos '<json>'] [--x --y --tamanho]
            (--vozes: só a fala dessas vozes, as letras da transcrição do clipe; cada pessoa numa cor, a mesma na peça inteira; uma legenda por clipe)
  sobre por (--midia <id> | --slides <peça> [--slide <id>]) --em <t> --ate <t> [--entra <passagem>] [--sai <passagem>] [--inicio <s>] [--som <som do kit> | --som false]
            [--solta --x 50 --y 40 --tamanho 40] [--forma circulo|retangulo] [--filtro pb|noite|sepia] [--escuro baixo|cima|ambos] [--aproxima 7] [--credito "…"] [--sem-som]
            [--largura 100 [--borda degrade|rasgada|seca]]   a caixa com essa largura (% do quadro), a imagem cortada para cobrir e solta; sem --y/--tamanho ela
                                                        enche a parte que a gravação deixa livre (a tela dividida: projeto mudar <trecho> quadro=embaixo);
                                                        sobre uma faixa da gravação ela já some em degradê na emenda e entra com um sopro (--borda seca: linha reta)
            [--vai 28,27,30 | --vai-para <pílula> [--vai-tamanho 47]] --vai-em <t> [--vai-dur 0.55]] [--grupo "<nome>"]
            (--vai x,y,tamanho: em --vai-em ele vai UMA vez, num arco, para esse lugar e tamanho e fica lá até o fim do bloco; soa um sopro na saída e um bloop no pouso.
             --vai-para <cartão>: o lugar embaixo da pílula, a estação calcula: um abaixo do outro na coluna dela, no grupo dela.
             --grupo "<nome>": junta blocos que são uma coisa só na linha do tempo, que fecha o grupo numa linha; o grupo nasce com o primeiro bloco que o nomeia)
  sobre partir <por cima> --em 'fala:"…"'    um "por cima" vira dois nesse segundo do vídeo (o vídeo dele continua de onde estava): mude só um
            dos dois (projeto mudar <o novo> filtro=pb, outro x/y/tamanho); entre os dois, um corte seco
  logo por --em <t> --ate <t> [--x 88 --y 12 --tamanho 30] [--entra esmaecer] [--sai esmaecer]    o logo da conta solto sobre o vídeo
  logo animar --movimento pulo|entrada --em <t> --ate <t> [--logo <peça de logo do projeto>] [--x --y --tamanho]
  musica por --midia <id> [--em <t>] [--ate <t>] [--volume 20 | --abaixo 18 | --abaixa-na-fala] [--inicio <s>] [--entra-dur 0] [--sai-dur 0]   (0 = corte seco)
            (numa peça do YouTube, música com direito autoral é recusada: banco buscar … --tipo musica --sem-direito; --com-direito-autoral só quando o cliente pediu essa música)
  musica calar --em <t> --ate <t>            a música some nesse pedaço e volta, em corte seco, no ponto em que estaria (a batida não se perde): o momento ouvido com o som dele
  bipe por --palavra <palavra> [--depois-de <começo dito>] [--vez N]   o bipe de TV em cada vez que a palavra é dita (só o resto dela com --depois-de)
  bipe por --em <t> --ate <t>                o bipe de TV num pedaço: a fala some, toca o tom de 1 kHz, a imagem segue (nada é cortado)
  pessoa por --em <t> --ate <t> [--escurece 78] [--desfoque 12] [--cor 0] [--frente] [--entra 0.9] [--sai 0.8]
            a pessoa recortada da gravação: o fundo escurece (78 = fica com 22% da luz; ela fica acesa), desfoca ou perde a cor; --frente = ela na frente dos cartões. A estação recorta só esse pedaço (~17 s de máquina por segundo), uma vez
  luz <trecho…> gratis|ia|nenhuma [--peca <id>]
            a luz melhorada da gravação nesses trechos (só a luz: rosto, boca e cenário ficam os da gravação). gratis = sem custo;
            ia = a da prévia paga (luz previas, só em câmera parada); nenhuma = a gravação como veio. A estação mede a luz se ninguém
            mediu (de graça) e ilumina cada trecho (4 a 9 s de máquina por segundo, até 120 s por chamada); o que não ilumina, o render ilumina
  efeito por --nome <som> --em <t> [--volume 100]
  efeito por --midia <id> --em <t> [--nome <som do kit mais parecido>] [--volume 100]   um som do banco (banco buscar … --tipo efeito)
  efeitos teclas [--midia <id>]              as teclas e os cliques que o \`tela\` leu da gravação
  efeitos digitar <cartão>                   uma tecla por letra de um cartão que digita o texto (busca, digitado)
  tela nova <id> [--de <pasta>]              registra uma tela: a que você escreveu em biblioteca/src/telas/<id>/, ou uma pronta (--de estilos/<skill>/recursos/telas/<id>)
  passagem: corte | empurrar | esmaecer | soco | clarao | viagem | descida | preto | queimado | luz | dissolver | apagao | forma | vira | quadradinhos | amassar | estouro | holofote | lampejo | particulas | tunel | varredura
            (cartao por e sobre por: [--entra-de <bloco>[:<peça>] | x,y] de onde nasce o vira ou a íris da forma; [--entra-cor marca2 | #hex] a cor da forma)
            (estouro, holofote, lampejo: luz com desfoque do quadro inteiro, nas cores da marca, no corte; particulas: só num bloco, ele se desfaz em pontinhos no último segundo, ou chega deles no primeiro)
            (tunel: só num trecho, projeto mudar <trecho> entra=tunel: a gravação vem de longe, esticada, sobre riscos que saem do meio, e assenta em 0,5 s; no 1º trecho é a abertura do vídeo)
            (varredura: só entre dois trechos, projeto mudar <trecho> entra=varredura: uma linha de luz desce em 0,5 s e troca a imagem por onde passa; é a troca de roupa do clone)

  IMAGEM (slides). Unidades: x, y, largura, altura em % do slide (o canto de cima à esquerda da caixa); tamanho, raio,
  contorno, borda e sombra em px de um slide de 1080 de largura. Toda resposta traz a CAIXA MEDIDA do que entrou.
  slide por --peca <id> [--fundo "#fff" | transparente | <imagem> | "linear-gradient(…)"] [--foco x,y] [--nome <arquivo>] [--nota "…"] [--cores '<json>']
  cena --peca <id> [--slide <sl>] (--dados '{"pecas":[…]}' | --dados-de <cenas.json>)
        (só nas peças de um estilo desenhado, post_papel, post_caneta, post_neon, post_cartaz e post_estudio: a estação DESENHA o fundo do slide com as peças da tela cena,
         sem tempo nenhum; os textos vão por cima, com elemento por. Vários slides de uma vez, muito mais rápido: um arquivo {"sl1":{"pecas":[…]},"sl2":{"pecas":[…]}};
         sem --dados: desenha de novo os que a peça já tem, depois de copiar a peça para outro formato ou de trocar o --estilo ou as cores)
  cena --peca <id> [--slide <sl>] --tela leque|esteira|janela|convite|resumo (--dados '{…campos…}' | --dados-de <cenas.json>) [--em-video | --parado]
        (em qualquer estilo: o fundo do slide é uma dessas telas do vídeo, parada; com --em-video o slide também se mexe, e o Instagram aceita imagem e vídeo no mesmo
         carrossel. Só quando o cliente pediu ou escolheu em vídeo. Vários de uma vez: {"sl1":{"tela":"leque","emVideo":true,…},"sl2":{"tela":"janela",…}}. --parado volta a ser imagem sem perder o vídeo.
         O que é vídeo continua vídeo e o que é imagem continua imagem quando você desenha de novo: só mude com --em-video ou --parado se o cliente pediu)
  elemento por --peca <id> [--slide <id>] [--x --y --largura] [--abaixo-de <id> [--folga 3]] [--atras-de <id>] [--rotacao -4] [--opacidade 60] e um destes:
      --texto "…" [--partes '<json>'] [--tamanho 96 --peso 800 --cor "#111" --fonte Anton --alinhamento centro --entrelinha 1.05
                   --espacamento 0.02 --caixa-alta --italico --fundo-do-texto "#ffe500" --raio 12 --contorno "#000,10" --sombra "0,6,18,#0005"
                   --degrade '{"tipo":"linear","angulo":180,"paradas":[…]}' (as letras num degradê: o dourado de uma arte)]
      --midia <imagem> [--altura 40 --encaixe cobrir|conter --foco 50,30] [--raio 24] [--contorno "#fff,12"] [--sombra …] [--ajuste '{"brilho":110}']
      --forma retangulo|elipse|linha --altura 20 --fundo "#fff" (ou um degradê em JSON) [--borda "#111,2"] [--raio 32] [--sombra "0,8,24,#0003" | "0,18,40,-24,#17131f4d" (4º número: espalhar; negativo = curta, só embaixo)]
      --icone <nome> [--cor "#fff"] [--traco 2]
      --marca logo [--altura 5 (a logo com 5% da ALTURA do slide; sem ela enche a --largura) --alinhamento centro]
      --marca nome [--cor --tamanho --peso --alinhamento centro --espacamento 0.05 --caixa-alta --fonte Sora --degrade '<json>']
      --tipo vetor --de <arquivo.svg>                     (um SVG simples; cor1 e cor2 viram cor:cor1 e cor:cor2 da paleta)
      --tipo vetor --caixa 100x100 --formas '<json>'      (as formas à mão: [{"tipo":"circle","geo":{"cx":50,"cy":50,"r":40},"fill":"cor:cor1"}])
  bloco lista|passos|numeros|chips|comparacao|tabela|conversa --peca <id> --slide <id> (--dados '<json>' | --dados-de <arquivo.json>) [--x --y | --abaixo-de <id> [--folga 3]] [--largura 84] [--altura 40] [--tamanho 40]
        [--cor "#111" --cor-suave "#6b7280" --destaque marca --fundo "#fff" --borda "#e5e7eb"] [--id b1] (sem --destaque: a cor1 da paleta da peça, quando ela tem; senão a da conta)
        (--altura 40, ou --ate 88 = até esse y: o bloco ENCHE; sem --tamanho a letra e as linhas crescem juntas, até 1,3× e só enquanto cada linha continua numa linha; o cartão de um número para em 1,3× a altura dele e o bloco diz quanto sobrou. Chave que o bloco não lê em --dados é recusada)
        (numa marca com a peça dela, lista|passos|numeros|chips saem na versão da marca; numa marca com peças e sem a daquele bloco, o bloco é recusado: faça a peça)
  bloco guardar <amostra> --peca <id> --slide <id> --veste lista|passos|numeros|chips [--nome "Lista dourada"]
        (a PEÇA DA MARCA de um bloco: desenhe no slide DOIS itens com elementos comuns, ids <amostra>-titulo, <amostra>-texto, <amostra>-icone (ou -numero, -rotulo, -valor;
         outro nome = enfeite igual em todo item, ex. <amostra>-anel), o 2º item <amostra>-2-titulo…; <amostra>-fundo = um cartão atrás de todos; <amostra>-divisoria = a linha entre dois itens.
         Os itens desenhados viram o bloco feito pela peça, e daqui em diante bloco <veste> sai assim nesta marca, em qualquer formato)
  bloco marca --peca <id> --slide <id> [--alinhamento esquerda|centro|direita] [--y 91.7] [--tamanho 32] [--cor "#111"] [--dados '{"empilhado":true}']
        (a marca da conta: a logo, ou o disco com as iniciais, e o nome ao lado, no rodapé; empilhado = a logo grande e o nome embaixo, para o fechamento)
  logo montar --simbolo <simbolo.svg> | --so-nome --nome "…" [--complemento "…"] --cores '{"cor1":"…","cor2":"…","texto":"…","escuro":"…"}' --fonte "<família>"
        (escreve as 4 peças da logo: horizontal, vertical, ícone, avatar; 13 slides com o nome do arquivo)
  mascote folha --peca <id> [--titulo "…" [--destaque "<pedaço do título na cor da marca>"]] [--cores "#14a3a0,#ffb648"]
        (a folha do kit de um mascote: um slide a mais, o 1º, com a base grande, cada pose com o nome e as cores)
  mascote ficha --dados-de <ficha.json> [--peca <id>] [--pose <nome>]
        (confere a ficha do personagem, recusa a incompleta, escreve o texto de cada imagem pelo molde em out/mascote/<nome>.txt e diz os comandos imagem gerar, na ordem; não gera imagem)
  mudar <elemento ou slide> campo=valor … --peca <id> [--slide <id>]      (slide: fundo= foco= nome= nota= cores=)
  mudar <grupo> rotacao=-4 --peca <id> [--slide <id>]                     (gira JUNTOS os elementos <grupo>-…: um bloco (b1), ou os postos com --id <grupo>-<nome>)
  tirar <elemento, slide ou bloco> --peca <id>
  O MESMO EM VÁRIOS SLIDES, num comando: --slide sl2,sl3,sl4,sl5 em elemento por, bloco …, mudar e tirar
        (o rodapé de todos: bloco marca --peca <id> --slide sl2,sl3,sl4,sl5,sl6 --alinhamento direita;
         o mesmo ajuste em todos: mudar el4 y=44 altura=40 --peca <id> --slide sl2,sl3,sl4,sl5,sl6; tudo ou nada)

  MUDAR, TIRAR, MOVER (vídeo)
  mudar <id> campo=valor … [--peca <id>] [--tipo trecho|zoom|cartão|"por cima"|música|efeito]
        (ex.: mudar c2 ate='fim:"o terceiro"+1.5' campos.titulo="Novo" lado=direita off=true)
        cartão:     em= ate= (segundos do vídeo ou fala:"…") · x=50 y=30 (o centro, em % do quadro) · tamanho=120 (% do tamanho padrão: 100 = como está)
                    · lado= · campos.<campo>= · tela= · entra= sai= (passagem) · escurece=true · segue=imagem · off=true · grupo="<nome>"
                    · luzApagaEm=1.2 (o segundo, do começo do cartão, em que a luz apaga: o claro e sem cor vai ao escuro da marca e fica; o mesmo cartão segue, nada pula)
                    · atras=auto (o cartão que já está no vídeo passa para TRÁS da pessoa, como em cartao por --atras; atras=3.2 nesse segundo; sem-zoom=true sem o zoom seco; atras=nao volta para a frente)
        cartão: aparencia.visual=papel aparencia.entra=vira (o visual SÓ dele) · aparencia=null (volta ao do vídeo)
        cartão e "por cima": sob=claro (com escurece: o vídeo embaixo vira vidro fosco) · sob.desfoque=60 sob.luz=40 (50 = o de sempre) · sob=null
                    · troca='fala:"…"' (vai para o lado, menor e inclinado; a seguinte volta ao centro) · trocas=12.4,15.1 · trocas=null · aoLado.x=25 aoLado.inclina=-3
        "por cima": em= ate= x= y= tamanho= (% da largura do quadro) entra= sai= off= · midia= peca= slide= · inicio=3 (s do arquivo) · solta=true
                    · escurece=true (o vídeo embaixo desfoca e escurece, como num cartão) · filtro=pb · escuro=baixo|cima|ambos (escuro=baixo:70:40 = força e altura; escuro=null tira) · aproxima=7 (0 a 20) · forma=circulo · largura=100 · borda=degrade|rasgada (borda=null = seca) · vai=28,27,30 (ou vai-para=<pílula>) vai-em=<t> vai-dur=0.55 (vai=null tira) · grupo="<nome>" (grupo=null tira)
                    · luzApagaEm=1.2 (o segundo, do começo do bloco, em que a luz apaga; luzApagaEm=null tira)
        trecho:     de= ate= (segundos DA GRAVAÇÃO; de='fala:"para minimizar"' começa na palavra, com o respiro) · velocidade=2 · volume=80 (0 a 100)
                    · midia= · encaixe=inteiro|cobrir · filtro=pb|noite|sepia (filtro=null tira) · escuro=baixo|cima|ambos (a imagem escurece aos poucos a partir da beira; escuro=baixo:70:40 = força e altura; escuro=null tira) · trecho vazio: só ate=0.5 (quanto dura)
                    · trecho de áudio: imagem=<id de uma imagem> (o que se vê enquanto a narração toca; imagem=null tira)
                    · quadro=embaixo (a gravação na metade de baixo, cortada para cobrir: a tela dividida) · embaixo:40 · emcima[:45] · x,y,l,a (% do quadro)
                      · quadro=null (o quadro inteiro) · canto=5 (a caixa com canto redondo, 0 a 50; só com folga dos lados: quadro=50,67,88,60 canto=5; canto=null tira) · foco=50,30 (o ponto da gravação à vista na caixa, % dela; sem ele, a estação mede a pessoa e põe o rosto no meio da largura e o alto da cabeça logo abaixo de onde a imagem de cima some)
                    · entra=soco (a passagem no corte onde ele começa: corte, preto, queimado, apagao, luz, clarao, soco, forma, estouro, holofote, lampejo; o do 1º abre o vídeo) · sai= (onde ele acaba)
                      · queimado, apagao, lampejo, clarao e soco põem o som do corte na faixa Som: um efeito com grupo entra:<trecho> ou sai:<trecho> (troque nome= ou volume=, ou tire, como qualquer efeito; ele segue o corte)
        zoom:       em= ate= · escala=1.4 (vezes: 1 = sem zoom) · x= y= (o ponto da gravação no centro, %) · chegada=0.5 (s) · curva=suave|direta|constante · volta=0.4 (s para voltar; 0 = seca) · nome=
        música:     em= ate= · volume=40 (0 a 100) · inicio=12 (s da música) · midia=
        efeito:     em= · nome=pop · volume=80 (0 a 200) · off=true
        uma chave que não existe é recusada com as que existem e a unidade de cada uma
  tirar <id> [--peca <id>]    ·    mover <trecho> [--antes <trecho>]
  aplicar <ops.json>          várias operações de uma vez, tudo ou nada`

type Args = { pos: string[]; flags: Record<string, string | true> }

/** `--flag valor`, `--flag=valor`, `--flag` (true), and the rest in order. */
export function parse(argv: string[]): Args {
  const pos: string[] = []
  const flags: Record<string, string | true> = {}
  // a flag with no value: one missing here would swallow the next argument
  const SIM_NAO = new Set([
    'sem-som',
    'unica',
    'so-nome',
    'tira',
    'folha',
    'solta',
    'caixa-alta',
    'italico',
    'escurece',
    'abaixa-na-fala',
    'com-direito-autoral',
    // (2026-11-20) `falas --fora`
    'fora',
    // (peças) the account's logo in the place of a piece
    'logo-da-conta',
    // (107) `marca nova "<nome>" --principal`
    'principal',
    // (154, B7) `zoom por --conjunto` (the blocks by name: --conjunto=s1,s2)
    'conjunto',
    // (224) `cena --tela … --em-video | --parado`
    'em-video',
    'parado',
    // (2026-12-08, CONTRATO_PEDIDOS 151) `pessoa por --frente`
    'frente',
    // (2026-12-11) `cartao por --atras … --sem-zoom`
    'sem-zoom'
  ])

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!

    if (!arg.startsWith('--') || arg === '--') {
      pos.push(arg)
      continue
    }

    const [nome, junto] = arg.slice(2).split(/=(.*)/s) as [string, string?]

    if (junto !== undefined) flags[nome] = junto
    else if (SIM_NAO.has(nome) || argv[i + 1] === undefined) flags[nome] = true
    else flags[nome] = argv[++i]!
  }

  return { pos, flags }
}

const texto = (flags: Args['flags'], nome: string) =>
  typeof flags[nome] === 'string' ? (flags[nome] as string) : undefined

function json(valor: string, oQue: string): unknown {
  try {
    return JSON.parse(valor)
  } catch (error) {
    throw new UsageError(
      `${oQue}: não é um JSON (${(error as Error).message}). Entre aspas simples: --campos '{"titulo": "…"}'`
    )
  }
}

/** `campo=valor` pairs: a JSON value when it parses (a number, true, null, an object), else the text; `campos.x=…` nests. */
export function valores(pares: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const par of pares) {
    const corte = par.indexOf('=')

    if (corte < 1) throw new UsageError(`"${par}": use campo=valor`)

    const chave = par.slice(0, corte)
    const bruto = par.slice(corte + 1)
    let valor: unknown = bruto

    // a time in words stays a text (fala:"x" is not JSON; 12.5 is)
    try {
      valor = JSON.parse(bruto)
    } catch {}

    const partes = chave.split('.')
    let onde = out

    for (const parte of partes.slice(0, -1)) {
      onde[parte] ??= {}
      onde = onde[parte] as Record<string, unknown>
    }

    onde[partes.at(-1)!] = valor
  }

  return out
}

/** The flags of an operation as its fields (`--sem-som` → `som: false`, `--campos` parsed). */
function campos(flags: Args['flags'], env: Env): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  for (const [nome, valor] of Object.entries(flags)) {
    if (nome === 'passo') continue

    if (nome === 'sem-som') out.som = false
    else if (nome === 'campos') out.campos = json(String(valor), '--campos')
    else if (nome === 'campos-de') out.camposDe = toWorkPath(String(valor), env)
    else if (nome === 'fundo-do-texto') out.fundoDoTexto = valor
    else if (nome === 'dados-de') out.dadosDe = toWorkPath(String(valor), env)
    else out[nome] = valor
  }

  return out
}

const pedirVerbo = (
  coisa: string,
  verbo: string | undefined,
  quais: string[]
) => {
  if (!verbo || !quais.includes(verbo))
    throw new UsageError(
      `${coisa}: ${quais.map(v => `${coisa} ${v}`).join(', ')}`
    )

  return verbo
}

/** (peças) The verbs of a piece INSIDE a card (`projeto peca <verbo> <cartão>:<peça>`). */
export const PEDACO_VERBOS = [
  'trocar',
  'remover',
  'mover',
  'tamanho',
  'cor',
  'fonte',
  'sombra',
  'forma',
  'voltar'
]

/** The id the account's logo takes as a media of the project. */
export const LOGO_MIDIA = 'logo'

/** The account's logo in /work (`conta/marca.json` names it), or null. */
export function logoDaConta(env: Env): string | null {
  const conta = path.join(workDir(env), 'conta')

  try {
    const { logo } = JSON.parse(
      readFileSync(path.join(conta, 'marca.json'), 'utf8')
    )
    const arquivo =
      typeof logo === 'string' && logo ? path.join(conta, logo) : null

    return arquivo && existsSync(arquivo) ? arquivo : null
  } catch {
    return null
  }
}

/** The account's name (`conta/marca.json`), or null. */
export function nomeDaConta(env: Env): string | null {
  try {
    const { nome } = JSON.parse(
      readFileSync(path.join(workDir(env), 'conta', 'marca.json'), 'utf8')
    )

    return typeof nome === 'string' && nome.trim() ? nome.trim() : null
  } catch {
    return null
  }
}

/** The piece `logo por` makes for an account with no logo file. */
export const MARCA_PECA = 'marca-da-conta'

/**
 * The brand of an account with no logo, as the operations that make a small
 * image piece: a white pill with the monogram (`--marca logo` with no file
 * draws the disc with the initials) and the name, the old corner brand of
 * the sales video. As wide as the name asks (an estimate of its letters).
 */
export function selinhoDaMarca(nome: string) {
  const H = 76
  const disco = 56
  const letra = 32
  const W = Math.round(10 + disco + 12 + nome.length * letra * 0.62 + 30)
  const pct = (n: number, de: number) => Math.round((n / de) * 10000) / 100

  return [
    {
      op: 'peca.nova',
      tipo: 'slides',
      formato: 'livre',
      tamanho: `${W}x${H}`,
      nome: 'Marca da conta',
      id: MARCA_PECA,
      unica: true,
      fundo: 'transparente'
    },
    {
      op: 'elemento.por',
      peca: MARCA_PECA,
      id: 'fundo',
      forma: 'retangulo',
      x: 0.3,
      y: 1.5,
      largura: 99.4,
      altura: 97,
      fundo: '#fffffff2',
      borda: '#e6e5ee,2',
      raio: 999
    },
    {
      op: 'elemento.por',
      peca: MARCA_PECA,
      id: 'monograma',
      marca: 'logo',
      x: pct(10, W),
      y: pct((H - disco) / 2, H),
      largura: pct(disco, W)
    },
    {
      op: 'elemento.por',
      peca: MARCA_PECA,
      id: 'nome',
      marca: 'nome',
      x: pct(10 + disco + 12, W),
      y: pct((H - letra * 1.12) / 2, H),
      largura: pct(W - (10 + disco + 12) - 8, W),
      // (px of a slide 1080 wide)
      tamanho: Math.round(((letra * 1080) / W) * 10) / 10,
      peso: 800,
      cor: '#17151f'
    }
  ]
}

/** What ffprobe and ffmpeg say of a file the agent hands in. */
export const EXTENSOES_DE_FONTE = ['.ttf', '.otf', '.woff', '.woff2']

export function medirArquivo(arquivo: string) {
  const ext = path.extname(arquivo).toLowerCase()

  // a font file of the client: nothing to probe (the station checks its bytes)
  if (EXTENSOES_DE_FONTE.includes(ext))
    return {
      tipo: 'fonte' as const,
      duracao: null,
      largura: null,
      altura: null,
      lufs: null,
      semTransparencia: null
    }

  const imagem = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext)
  let probe: {
    streams?: Array<{ codec_type?: string; width?: number; height?: number }>
    format?: { duration?: string }
  } = {}

  try {
    probe = JSON.parse(
      execFileSync(
        'ffprobe',
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,width,height:format=duration',
          '-of',
          'json',
          arquivo
        ],
        { stdio: ['ignore', 'pipe', 'ignore'] }
      ).toString()
    )
  } catch {
    throw new UsageError(`não consegui ler ${arquivo} (o ffprobe recusou)`)
  }

  const video = probe.streams?.find(s => s.codec_type === 'video')
  const audio = probe.streams?.some(s => s.codec_type === 'audio')
  const duracao = Number(probe.format?.duration)
  const tipo = imagem ? 'imagem' : video ? 'video' : 'audio'

  return {
    tipo: tipo as 'video' | 'imagem' | 'audio' | 'fonte',
    duracao: !imagem && Number.isFinite(duracao) ? duracao : null,
    largura: video?.width ?? null,
    altura: video?.height ?? null,
    lufs: !imagem && audio ? volumeDe(arquivo) : null,
    // a PNG or a WebP whose every pixel is opaque (MA4: a pose that came with a full ground)
    semTransparencia:
      ext === '.png' || ext === '.webp' ? !temTransparencia(arquivo) : null
  }
}

/** Does this image have at least one pixel that is not fully opaque? */
export function temTransparencia(arquivo: string): boolean {
  const medido = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-v',
      'info',
      '-i',
      arquivo,
      '-vf',
      'alphaextract,signalstats,metadata=print:key=lavfi.signalstats.YMIN',
      '-frames:v',
      '1',
      '-f',
      'null',
      '-'
    ],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  )
  const minimo = /lavfi\.signalstats\.YMIN=(\d+)/.exec(
    `${medido.stderr ?? ''}${medido.stdout ?? ''}`
  )

  // no alpha plane at all (alphaextract refuses) = no transparency
  return !!minimo && Number(minimo[1]) < 255
}

/** The integrated loudness of a file's sound (LUFS), or null. */
export function volumeDe(arquivo: string): number | null {
  const medido = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostats',
      '-i',
      arquivo,
      '-vn',
      '-af',
      'ebur128=framelog=quiet',
      '-f',
      'null',
      '-'
    ],
    { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
  )
  const achado = /I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g
  let ultimo: number | null = null

  for (const m of (medido.stderr ?? '').matchAll(achado)) ultimo = Number(m[1])

  return ultimo !== null && Number.isFinite(ultimo) && ultimo > -70
    ? ultimo
    : null
}

/** The request of a command line (the part with no file to measure). */
export function pedidoDe(argv: string[], env: Env): ProjetoRequest {
  const { pos, flags } = parse(argv)
  const [coisa, verbo, ...resto] = pos
  const passo = texto(flags, 'passo') ?? null
  // (K4; the paid round E2, c07: the same footer and the same adjustment
  // written slide by slide, 5 commands each) `--slide sl2,sl3,sl4`: the same
  // operation on each of those slides, in one command, all or nothing
  const slides =
    ['elemento', 'bloco', 'mudar', 'tirar'].includes(coisa ?? '') &&
    typeof flags.slide === 'string' &&
    flags.slide.includes(',')
      ? [
          ...new Set(
            flags.slide
              .split(',')
              .map(slide => slide.trim())
              .filter(Boolean)
          )
        ]
      : null

  if (slides && slides.length > 30)
    throw new UsageError('--slide: até 30 slides numa chamada')

  const op = (nome: string, extra: Record<string, unknown> = {}) =>
    ({
      comando: 'aplicar',
      ops: (slides ?? [null]).map(slide => ({
        op: nome,
        ...campos(flags, env),
        ...extra,
        ...(slide ? { slide } : {})
      })),
      passo
    }) satisfies ProjetoRequest

  switch (coisa) {
    case 'ver':
      return { comando: 'ver', peca: texto(flags, 'peca') ?? null }
    case 'conferir':
      return { comando: 'conferir', peca: texto(flags, 'peca') ?? null }
    case 'estilo': {
      // `estilo` alone reads; `estilo campo=valor …` sets (the station checks each value)
      const pares = pos.slice(1)

      if (!pares.length) return { comando: 'estilo' }

      const dados: Record<string, unknown> = {}

      for (const par of pares) {
        const corte = par.indexOf('=')

        if (corte < 1)
          throw new UsageError(
            `"${par}": use campo=valor (projeto estilo cartao.canto=24 moldura=celular)`
          )

        const bruto = par.slice(corte + 1)

        // (flat, by its dotted name: the station knows the fields)
        dados[par.slice(0, corte)] =
          bruto === 'null'
            ? null
            : /^\d+(\.\d+)?$/.test(bruto)
              ? Number(bruto)
              : bruto
      }

      return { comando: 'estilo', valores: dados }
    }
    case 'marca': {
      // `marca` alone shows; `marca usar <id|nome>`; `marca nova "<nome>"`
      if (!verbo) return { comando: 'marca' }

      // (a name typed without quotes still is one name)
      const dito = resto.join(' ').trim()

      if (verbo === 'usar') {
        if (!dito)
          throw new UsageError(
            'marca usar <id|nome> (projeto marca mostra as marcas da conta)'
          )

        return { comando: 'marca', acao: 'usar', alvo: dito }
      }

      if (verbo !== 'nova' || !dito)
        throw new UsageError(
          'marca · marca usar <id|nome> · marca nova "<nome>" [--principal] [--cores "#0b1020,#22c55e"] [--site <endereço>] [--fonte "<fonte>"] [--logo entrada/<arquivo>]'
        )

      // (a `#` that opens a word starts a comment in the shell: without the
      // quotes the colours never arrive)
      if (flags.cores === true || flags.site === true)
        throw new UsageError(
          flags.cores === true
            ? '--cores pede as cores entre aspas: --cores "#0b1020,#22c55e"'
            : '--site pede o endereço: --site https://exemplo.com.br'
        )

      if (flags.fonte === true || flags.logo === true)
        throw new UsageError(
          flags.fonte === true
            ? '--fonte pede o nome da fonte: --fonte "Bebas Neue"'
            : '--logo pede o arquivo que o cliente mandou: --logo entrada/logo.png'
        )

      return {
        comando: 'marca',
        acao: 'nova',
        nome: dito,
        ...(texto(flags, 'cores')
          ? {
              cores: texto(flags, 'cores')!
                .split(',')
                .map(cor => cor.trim())
                .filter(Boolean)
            }
          : {}),
        ...(texto(flags, 'site') ? { site: texto(flags, 'site')! } : {}),
        ...(texto(flags, 'fonte') ? { fonte: texto(flags, 'fonte')! } : {}),
        ...(texto(flags, 'logo') ? { logo: texto(flags, 'logo')! } : {}),
        ...(flags.principal === true ? { principal: true } : {})
      }
    }
    case 'falas':
      if (texto(flags, 'de')) {
        if (!texto(flags, 'midia'))
          throw new UsageError(
            'falas --de <transcricao.json> pede --midia <id>'
          )

        return {
          comando: 'dados',
          tipo: 'falas',
          midia: texto(flags, 'midia')!,
          arquivo: toWorkPath(texto(flags, 'de')!, env)
        }
      }

      return {
        comando: 'falas',
        peca: texto(flags, 'peca') ?? null,
        midia: texto(flags, 'midia') ?? null,
        ...(flags.fora === true ? { fora: true } : {})
      }
    case 'tela':
      // `tela nova <id>`: a screen written in the order's project (the other
      // `tela` keeps what the screen reader found in a recording)
      if (verbo === 'nova') {
        if (!resto[0])
          throw new UsageError(
            'tela nova <id> [--de estilos/<skill>/recursos/telas/<id>]'
          )

        return {
          comando: 'tela_nova',
          tela: resto[0],
          // a ready screen of a skill's resources: the station copies it in
          de: texto(flags, 'de') ? toWorkPath(texto(flags, 'de')!, env) : null,
          passo
        }
      }
    // falls through
    case 'pessoa':
      // (2026-12-08, CONTRATO_PEDIDOS 151) the person cut out of the recording, on the piece's clock
      if (coisa === 'pessoa' && verbo === 'por') {
        // `--escurece` takes no value in `cartao por`, so the reader left the number apart: here it is the %
        const numero = resto.length === 1 && /^\d+([.,]\d+)?$/.test(resto[0]!)

        if (resto.length && !(flags.escurece === true && numero))
          throw new UsageError(
            'pessoa por --em <t> --ate <t> [--escurece 78] [--desfoque 12] [--cor 0] [--frente] [--entra 0.9] [--sai 0.8]'
          )

        return op('pessoa.por', numero ? { escurece: resto[0] } : {})
      }

      if (!texto(flags, 'midia') || !texto(flags, 'de'))
        throw new UsageError(`${coisa} --midia <id> --de <arquivo.json>`)

      return {
        comando: 'dados',
        tipo: coisa,
        midia: texto(flags, 'midia')!,
        arquivo: toWorkPath(texto(flags, 'de')!, env)
      }
    case 'luz': {
      // (2026-12-11, CONTRATO_PEDIDOS 175) the light of trechos of the recording: `luz t1 t2 gratis|ia|nenhuma`
      const palavras = [verbo, ...resto].filter(
        (p): p is string => typeof p === 'string' && p !== ''
      )
      const tipo = palavras.at(-1)

      if (
        palavras.length < 2 ||
        !['gratis', 'ia', 'nenhuma'].includes(tipo ?? '')
      )
        throw new UsageError(
          'luz <trecho…> gratis|ia|nenhuma [--peca <id>] (ex.: projeto luz t1 t2 gratis)'
        )

      return op('luz.por', { trechos: palavras.slice(0, -1), tipo })
    }
    case 'peca': {
      const v = pedirVerbo('peca', verbo, [
        'nova',
        'copiar',
        'mudar',
        'tirar',
        ...PEDACO_VERBOS
      ])

      // (peças, 2026-11-15) a piece INSIDE a card: <cartão>:<peça> (`c11:botao.@icone`). A piece of the
      // project (a video, an image) never has a ":" in its id, and a card's piece always has one
      if (PEDACO_VERBOS.includes(v)) {
        const alvo = resto[0]

        if (!alvo || !alvo.includes(':'))
          throw new UsageError(
            `peca ${v} <cartão>:<peça> (ex.: projeto peca ${v} ${v === 'cor' ? 'c4:icone branco --fundo verde' : v === 'fonte' ? 'c4:texto "Bebas Neue"' : v === 'sombra' ? 'c1:texto em-volta' : v === 'forma' ? 'c6:@logo circulo' : `c11:botao.@icone${v === 'trocar' ? ' --icone message' : v === 'mover' ? ' --dx 0 --dy -40' : v === 'tamanho' ? ' 140' : ''}`}; as peças de cada cartão: projeto ver)`
          )

        const { 'logo-da-conta': logo, ...outros } = flags

        if (v === 'tamanho' && resto[1] === undefined)
          throw new UsageError(
            `peca tamanho ${alvo} <%> (100 = como a tela desenha; 140 = 40% maior)`
          )

        if (v === 'cor' && resto[1] === undefined && flags.fundo === undefined)
          throw new UsageError(
            `peca cor ${alvo} <cor> [--fundo <cor>] (o traço do ícone ou as letras do texto; --fundo: o disco atrás do ícone; uma cor "#rrggbb" vai entre aspas, senão o shell a apaga)`
          )

        if (v === 'fonte' && resto[1] === undefined)
          throw new UsageError(
            `peca fonte ${alvo} <fonte> (marca, Sora, Inter, Manrope, "Bebas Neue"…; padrao volta à da tela)`
          )

        if (v === 'sombra' && resto[1] === undefined)
          throw new UsageError(
            `peca sombra ${alvo} <sombra> (nenhuma, suave, forte, em-volta, dura, "x,y,borrão,cor" entre aspas, ou padrao: a da tela)`
          )

        if (v === 'forma' && resto[1] === undefined)
          throw new UsageError(
            `peca forma ${alvo} <circulo|padrao> (circulo: a imagem da peça cortada em círculo; padrao: como a tela desenha)`
          )

        return {
          comando: 'aplicar',
          ops: [
            {
              op: `pedaco.${v}`,
              ...campos(outros, env),
              pedaco: alvo,
              ...(logo === true ? { logo: true } : {}),
              ...(v === 'tamanho' ? { tamanho: Number(resto[1]) } : {}),
              ...(v === 'cor' && resto[1] !== undefined
                ? { cor: resto[1] }
                : {}),
              ...(v === 'fonte' ? { fonte: resto[1] } : {}),
              // (sombra) the words as written: "em volta", or a colour with spaces left unquoted
              ...(v === 'sombra' ? { sombra: resto.slice(1).join(' ') } : {}),
              ...(v === 'forma' ? { forma: resto[1] } : {})
            }
          ],
          passo
        }
      }

      if (resto[0]?.includes(':'))
        throw new UsageError(
          `"${resto[0]}" é uma peça DENTRO de um cartão: projeto peca trocar|remover|mover|tamanho|cor|fonte|sombra|forma|voltar ${resto[0]} (peca ${v} é de uma peça do projeto, um vídeo ou uma imagem)`
        )

      if (v === 'nova') return op('peca.nova')

      if (!resto[0]) throw new UsageError(`peca ${v} <id>`)

      return op(
        `peca.${v}`,
        v === 'copiar' ? { de: resto[0] } : { peca: resto[0] }
      )
    }
    case 'trecho':
      pedirVerbo('trecho', verbo, ['por', 'partir'])

      if (verbo === 'partir') {
        if (!resto[0])
          throw new UsageError('trecho partir <trecho> --em <s | fala:"…">')

        return op('trecho.partir', { id: resto[0] })
      }

      return op('trecho.por')
    case 'trechos': {
      const lista = texto(flags, 'de-cortes') ?? texto(flags, 'de')

      if (!lista)
        throw new UsageError(
          'trechos --de-cortes <out/cortado/trechos.json> | trechos --de <lista.json>'
        )

      const { 'de-cortes': _c, de: _d, ...outros } = flags

      return {
        comando: 'aplicar',
        ops: [
          {
            op: 'trechos.de',
            ...campos(outros, env),
            arquivo: toWorkPath(lista, env),
            // a screen recording's sped-up stretch plays without its sound
            mudoAcelerado: true
          }
        ],
        passo
      }
    }
    case 'zoom':
      // (154, B7) `--conjunto s1,s2` would leave the list behind as a loose
      // word and grow every block: the list goes joined, `--conjunto=s1,s2`
      if (flags.conjunto === true && resto.length)
        throw new UsageError(
          `--conjunto ${resto.join(' ')}: os por cima vão juntos, com =: --conjunto=${resto.join(',').replace(/\s+/g, '')} (sem lista, todos os que ficam do começo ao fim do zoom)`
        )

      return op(
        `zoom.${pedirVerbo('zoom', verbo, ['por', 'alternar', 'seguir'])}`
      )
    case 'cartao':
      return op(`cartao.${pedirVerbo('cartao', verbo, ['por', 'legenda'])}`)
    case 'sobre':
      pedirVerbo('sobre', verbo, ['por', 'partir'])

      // (CONTRATO_PEDIDOS 153) one "por cima" becomes two at a second of the video
      if (verbo === 'partir') {
        if (!resto[0])
          throw new UsageError('sobre partir <por cima> --em <s | fala:"…">')

        return op('sobre.partir', { id: resto[0] })
      }

      return op('sobre.por')
    case 'musica':
      return op(
        pedirVerbo('musica', verbo, ['por', 'calar']) === 'calar'
          ? 'musica.calar'
          : 'musica.por'
      )
    case 'efeito':
      pedirVerbo('efeito', verbo, ['por'])

      return op('efeito.por')
    case 'bipe':
      pedirVerbo('bipe', verbo, ['por'])

      return op('bipe.por')
    case 'efeitos':
      return op(
        `efeitos.${pedirVerbo('efeitos', verbo, ['teclas', 'digitar'])}`,
        verbo === 'digitar' && resto[0] ? { cartao: resto[0] } : {}
      )
    case 'slide':
      pedirVerbo('slide', verbo, ['por'])

      return op('slide.por')
    case 'elemento':
      pedirVerbo('elemento', verbo, ['por'])

      // a `vetor` from a simple SVG of the folder: the station reads the file
      return op(
        'elemento.por',
        texto(flags, 'de') ? { de: toWorkPath(texto(flags, 'de')!, env) } : {}
      )
    case 'bloco': {
      const BLOCOS = [
        'lista',
        'passos',
        'numeros',
        'chips',
        'comparacao',
        'tabela',
        'conversa',
        'marca'
      ]

      // (CONTRATO_PEDIDOS 115) the brand's piece of a block, read from a sample drawn on the slide
      if (verbo === 'guardar') {
        if (!resto[0])
          throw new UsageError(
            'bloco guardar <amostra> --peca <id> --slide <id> --veste lista|passos|numeros|chips [--nome "Lista dourada"]'
          )

        return op('bloco.guardar', { amostra: resto[0] })
      }

      if (!verbo || !BLOCOS.includes(verbo))
        throw new UsageError(
          `bloco: ${BLOCOS.map(b => `bloco ${b}`).join(', ')} (--peca <id> --slide <id> --dados '<json>')`
        )

      return op('bloco.por', { bloco: verbo })
    }
    case 'cena': {
      // (CONTRATO_PEDIDOS 197) the drawing under a slide's texts
      const dadosDe = texto(flags, 'dados-de')

      return {
        comando: 'cena',
        peca: texto(flags, 'peca') ?? null,
        slide: texto(flags, 'slide') ?? null,
        // (CONTRATO_PEDIDOS 224) a screen of the video under the texts, still or moving
        ...(texto(flags, 'tela') ? { tela: texto(flags, 'tela') } : {}),
        ...(flags['em-video'] ? { emVideo: true } : {}),
        ...(flags.parado ? { parado: true } : {}),
        ...(dadosDe
          ? { dadosDe: toWorkPath(dadosDe, env) }
          : flags.dados !== undefined
            ? {
                dados: json(String(flags.dados), '--dados') as Record<
                  string,
                  unknown
                >
              }
            : {}),
        passo
      }
    }
    case 'mascote':
      return op(
        pedirVerbo('mascote', verbo, ['folha', 'ficha']) === 'ficha'
          ? 'mascote.ficha'
          : 'mascote.folha'
      )
    case 'logo': {
      // (`logo por` puts the ACCOUNT's logo over a video: it uploads a file, in main)
      const v = pedirVerbo('logo', verbo, ['por', 'montar', 'animar'])

      if (v === 'animar') return op('logo.animar')

      // (CONTRATO_PEDIDOS 197) a logo of letters alone
      if (flags['so-nome']) return op('logo.montar')

      if (!texto(flags, 'simbolo'))
        throw new UsageError(
          'logo montar --simbolo <simbolo.svg> (ou --so-nome, uma logo só de letras) --nome "…" [--complemento "…"] --cores \'{"cor1":"#2f5d9e","cor2":"#e88a3c","texto":"#1a2433","escuro":"#111a27"}\' --fonte "<família>"'
        )

      return op('logo.montar', {
        simbolo: toWorkPath(texto(flags, 'simbolo')!, env)
      })
    }
    case 'mudar': {
      if (!verbo) throw new UsageError('mudar <id> campo=valor …')

      return op('bloco.mudar', { id: verbo, valores: valores(resto) })
    }
    case 'tirar':
      if (!verbo) throw new UsageError('tirar <id>')

      return op('bloco.tirar', { id: verbo })
    case 'mover':
      if (!verbo) throw new UsageError('mover <trecho> [--antes <trecho>]')

      return op('bloco.mover', { id: verbo })
    case 'aplicar':
      if (!verbo) throw new UsageError('aplicar <ops.json>')

      return { comando: 'aplicar', opsDe: toWorkPath(verbo, env), passo }
    default:
      throw new UsageError(
        coisa ? `comando desconhecido: ${coisa}` : 'diga o comando'
      )
  }
}

async function main(argv: string[], env: Env) {
  const { pos, flags } = parse(argv)
  let pedido: ProjetoRequest

  if (pos[0] === 'midia') {
    if (pos[1] !== 'por' || !pos[2])
      throw new UsageError('midia por <arquivo> [--nome "…"] [--id <id>]')

    if (!existsSync(pos[2])) throw new UsageError(`não achei ${pos[2]}`)

    pedido = {
      comando: 'midia',
      arquivo: toWorkPath(pos[2], env),
      nome: texto(flags, 'nome') ?? null,
      id: texto(flags, 'id') ?? null,
      fatos: medirArquivo(pos[2]),
      passo: texto(flags, 'passo') ?? null
    }
  } else if (pos[0] === 'logo' && pos[1] === 'por') {
    if (pos[1] !== 'por')
      throw new UsageError(
        'logo por --em <t> --ate <t> [--x 88 --y 12 --tamanho 30] [--entra esmaecer] [--sai esmaecer]   ·   logo montar --simbolo <svg> --nome "…" --cores \'<json>\'   ·   logo animar --movimento pulo|entrada'
      )

    const arquivo = logoDaConta(env)
    const dado = (flag: string) => argv.some(a => a.split('=')[0] === flag)

    if (!arquivo) {
      // an account with no logo file still has a brand: its monogram (a
      // disc of its colour with its initials) and its name, in a white
      // pill, as a small image piece the customer edits like any other
      const nome = nomeDaConta(env)

      if (!nome)
        throw new UsageError(
          'a conta não tem logo nem nome (conta/marca.json): não há o que pôr por cima'
        )

      try {
        const feita = await callTool(
          'projeto',
          { comando: 'aplicar', ops: selinhoDaMarca(nome), passo: null },
          env,
          progressPrinter('projeto')
        )

        for (const linha of feita.linhas) console.log(linha)
      } catch (error) {
        // (made by an earlier `logo por` of this project: the same piece again)
        if (
          !(error instanceof Error) ||
          !error.message.includes(`já existe a peça "${MARCA_PECA}"`)
        )
          throw error
      }

      pedido = pedidoDe(
        [
          'sobre',
          'por',
          '--slides',
          MARCA_PECA,
          // (loose over the video: no dark ground behind it, clear of the
          // right edge. No size here: the station gives it by the shorter
          // side of the piece's frame, 9 in a Reels and 16 in a YouTube)
          '--solta',
          ...(dado('--x') ? [] : ['--x', '80']),
          ...(dado('--y') ? [] : ['--y', '9']),
          ...(dado('--entra') ? [] : ['--entra', 'esmaecer']),
          ...(dado('--sai') ? [] : ['--sai', 'esmaecer']),
          ...argv.slice(2)
        ],
        env
      )
    } else {
      // the account's logo is a media of the project like any other file (the
      // same file again is the same media), then a loose overlay shows it
      const subida = await callTool(
        'projeto',
        {
          comando: 'midia',
          arquivo: toWorkPath(arquivo, env),
          nome: 'Logo',
          id: LOGO_MIDIA,
          fatos: medirArquivo(arquivo),
          passo: null
        },
        env,
        progressPrinter('projeto')
      )

      for (const linha of subida.linhas) console.log(linha)

      if (subida.erros?.length) {
        comErros = true

        return
      }

      pedido = pedidoDe(
        [
          'sobre',
          'por',
          '--midia',
          LOGO_MIDIA,
          '--solta',
          ...(dado('--x') ? [] : ['--x', '88']),
          ...(dado('--y') ? [] : ['--y', '12']),
          // (J1: no size here either: the station gives a loose media the
          // size by the shorter side of the frame, 30 in a Reels, 53.3 in
          // a YouTube: the same 196 px)
          ...(dado('--entra') ? [] : ['--entra', 'esmaecer']),
          ...(dado('--sai') ? [] : ['--sai', 'esmaecer']),
          ...argv.slice(2)
        ],
        env
      )
    }
  } else if (pos[0] === 'medir') {
    if (!pos[1]) throw new UsageError('medir <mídia> [<arquivo>]')

    const onde =
      pos[2] ??
      (await callTool('projeto', { comando: 'arquivo', midia: pos[1] }, env))
        .arquivo

    if (!onde)
      throw new UsageError(
        `não sei onde está o arquivo da mídia "${pos[1]}" nesta pasta: projeto medir ${pos[1]} <arquivo>`
      )

    const arquivo = pos[2] ?? absoluteWorkPath(onde as never, env)

    if (!existsSync(arquivo))
      throw new UsageError(
        `o arquivo da mídia "${pos[1]}" não está nesta pasta (${arquivo}): projeto medir ${pos[1]} <arquivo>`
      )

    const lufs = volumeDe(arquivo)

    // no sound at all is a measure too: the station keeps it, so `projeto
    // musica por` knows the recording is silent instead of asking to measure
    pedido = { comando: 'dados', tipo: 'volume', midia: pos[1], valor: lufs }
  } else {
    pedido = pedidoDe(argv, env)
  }

  const result = await callTool(
    'projeto',
    pedido,
    env,
    progressPrinter('projeto')
  )

  for (const linha of result.linhas) console.log(linha)

  // a conference with errors is a failed check (exit 1): the agent's shell shows it
  comErros = !!result.erros?.length
}

let comErros = false

if (import.meta.main) {
  await run('projeto', USAGE, main)

  if (comErros && !process.exitCode) process.exitCode = 1
}
