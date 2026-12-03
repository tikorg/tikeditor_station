# Quem fala é o clone ou uma voz pronta

Abra quando o `PEDIDO.md` diz que quem fala é o clone (voz, rosto ou os dois) ou uma voz pronta, e não há
gravação do cliente. Os comandos estão no `AGENTS.md`, "O clone e a voz". Aqui fica o que é do vídeo de
vendas.

## Escrever a fala

Só neste caso você escreve a venda.

- Em primeira pessoa, como a pessoa da conta fala com o público dela. Uma voz pronta não é ninguém da
  conta: ela narra, nunca se apresenta como o dono.
- Na ordem de `referencias/estrutura.md`. Dentro do que `referencias/conselhos.md` deixa.
- Só fatos, números, ofertas e garantias que o pedido, os anexos ou o `CONTEXTO.md` dão.
- Umas 2,5 palavras por segundo: 3 minutos são cerca de 450 palavras.
- Frases curtas. Uma ideia por frase. Uma frase por chamada da `voz`.
- Números por extenso na fala ("trezentas garrafas"), em algarismos na tela ("300").
- Sem cara de texto gerado: nada de "Não é X, é Y", "Sem X, sem Y", pergunta que responde a si mesma,
  travessão.

## A ordem do trabalho

1. Crie a peça de vídeo. Diga com `avisar` o que vai usar (a voz, o rosto, os dois).
2. Uma `voz "<frase>" --trecho` por frase, na ordem da venda: o gancho, o problema, a causa, a solução, a
   prova, a oferta, a chamada. A ferramenta põe a pausa curta entre as frases.
3. O rosto só nas três frases abaixo: `rosto --audio voz-N --trecho <o trecho daquela frase>`.
4. Daí em diante é um vídeo de vendas como outro: os capítulos, os cartões e as lâminas
   (`referencias/cartoes.md`), com `fala:"…"` sobre a narração.
5. Olhe a folha: nenhuma frase ficou só com o fundo.

## Onde o rosto aparece

O rosto leva de 1 a 2 minutos por frase e custa por frase. Num vídeo de vendas ele aparece em três frases:

1. a 1ª (o gancho);
2. a virada (a 1ª frase da solução);
3. a chamada.

O resto do vídeo é a voz com frases-chave, cartões e lâminas.

- **Só a voz, ou voz pronta**: nenhuma frase tem rosto. A abertura, a virada e o fim ficam com um cartão
  ou uma lâmina sobre o fundo. Nunca uma foto parada.
- **Só o rosto** (o cliente mandou um áudio): a fala é o áudio dele, inteiro e na ordem. Você não escreve
  nada e não chama `voz`. O rosto dubla só a 1ª frase, a virada e a chamada: `rosto --de entrada/<áudio>
  --inicio <s> --fim <s> --trecho`, uma frase por chamada, com os segundos da transcrição.
- **O rosto falhou numa frase**: ela fica sem rosto, com um cartão ou uma lâmina por cima. Diga na
  resposta ("a frase 1 saiu sem o rosto").
- **Toda frase sem rosto** ganha uma frase-chave, um cartão ou uma lâmina. Nenhum trecho fica só com o
  fundo.

## Na resposta

- Diga o que usou (a voz, o rosto, os dois) e em quais frases o rosto aparece.
- Uma frase que saiu sem o rosto: diga qual.
