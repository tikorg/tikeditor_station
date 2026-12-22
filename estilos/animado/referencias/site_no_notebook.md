# Site no notebook: a página de verdade, e a câmera entra nela

Abra quando o que se mostra é um site, uma loja virtual, um sistema ou um portfólio que roda no computador. A câmera é uma
só do começo ao fim: o notebook abre, a página rola, ela vira o quadro inteiro e, quando se afasta, é uma entre muitas.

## A ordem

1. **As imagens do site.** `pesquisa site <endereço>` traz as páginas; ou use as que o cliente mandou. Servem as de 1.600 px
   ou mais de largura e COMPRIDAS: é a sobra embaixo que rola. Uma imagem curta funciona, só não rola. Abra cada uma: nada
   de aviso de cookies, janela aberta ou dado de cliente dele na imagem.
2. **O filme**, 5 a 7 cenas em 15 s: `abre` → `rola` ou `lado` → `mergulha` → `anel` → `logo`. O `anel` vem logo depois do
   `mergulha`, com a mesma `pagina` e o mesmo `rola`: é o que faz a passagem não ter corte.
3. **Onde a página para:** `rola` diz até onde ela desce (0 a 1). Pare num pedaço bom de se ver, nunca no meio de um título.
4. **A batida:** `node estilos/animado/recursos/batida.mjs <a música>`; cada `em` num tempo forte.
5. `projeto tela nova site_no_notebook --de estilos/animado/recursos/telas/site_no_notebook --passo "<…>"`, com as suas
   `paginas` e `cenas`. As páginas e as frases do exemplo são de um escritório inventado.

| `gesto` | O que faz | Quanto dura |
| --- | --- | --- |
| `abre` | o notebook chega, a tampa sobe e a tela acende | 2 a 2,5 s |
| `rola` | a página desce, a câmera anda devagar de um lado ao outro | 2 a 3 s |
| `lado` | o notebook visto de lado, mais perto; bom para trocar de página | 2 a 2,5 s |
| `mergulha` | a câmera entra na tela até a página ser o quadro inteiro | 1,3 a 1,8 s |
| `anel` | a página vira uma placa num anel de páginas que gira; a frase fica no meio | 3 a 3,5 s |
| `logo` | o anel vai embora e a marca assina, com o endereço | 2 a 2,5 s |

## O que não muda

- **O site é o dele.** Nunca redesenhe a página nem invente uma que ele não tem. O que aparece legível é verdade.
- **Até 4 palavras por frase**, e uma delas na cor da marca. No `mergulha`, sem frase: a página é que fala.
- **O chão contrasta com o notebook e com a página:** página clara no chão escuro salta mais.
- **Um som por movimento de câmera**, abaixo da música.

## Em pé e deitado

A mesma lista serve aos dois. Em pé, a frase fica em cima e a página cresce para tomar o quadro alto; deitado, a frase fica
à esquerda. Olhe as duas peças antes do final.
