# Letras na batida: o filme que é só texto

Abra quando a força do vídeo é o que se DIZ: provocação, campanha, inauguração, convite, uma verdade em poucas
palavras. Não há tela a mostrar nem objeto a girar: a letra enche o quadro, e cada frase chega de um jeito, no
instante em que a música bate.

## A ordem

1. **O texto primeiro.** Uma ideia por frase, 1 a 5 palavras, na língua de quem assiste. Leia só as frases, em
   sequência: elas têm que contar a história sem imagem nenhuma. A que não faz falta sai.
2. **A música depois, a batida dela por último.** Escolha com `banco` uma de ritmo marcado e tire os segundos:

   ```bash
   node estilos/animado/recursos/batida.mjs <a música> --ate 40
   ```

   Cada `em` da lista cai num **tempo forte** ou numa batida, nunca entre duas. A frase maior, a que vira o vídeo,
   cai onde a música cresce. Se ele disser que a batida é pouco clara, troque de música.
3. **Os jeitos por último**, um para cada frase, pelo que ela diz (a tabela).
4. `projeto tela nova letras_na_batida --de estilos/animado/recursos/telas/letras_na_batida --passo "<…>"`, com as SUAS
   `batidas`. O texto, a ordem e os jeitos do exemplo são de uma academia inventada: nada dele vai para o cliente.

| `jeito` | A frase… | Quanto dura |
| --- | --- | --- |
| `bate` | afirma: cai inteira e o quadro treme | 1 a 2 s |
| `parede` | é uma palavra só, repetida até cansar: a rotina, a insistência | 1 a 1,5 s |
| `uma` | conta, lista ou pergunta: uma palavra por batida, o chão troca a cada uma | 0,5 s por palavra |
| `corta` | nega ou parte em dois: "não existe", "antes e depois" | 1 a 2 s |
| `acende` | revela: escuro, e a palavra liga | 1,5 a 2 s |
| `estica` | é UMA palavra curta (até 6 letras) que merece o quadro inteiro | 1 a 1,5 s |
| `atravessa` | abre caminho: a câmera entra na letra, e a cor dela vira o chão da próxima | 1,5 s |
| `volume` | chama: a palavra vira um bloco que gira | 1,5 a 2 s |
| `sobe` | explica com calma, linha por linha, entre duas fortes | 1,5 a 2 s |
| `logo` | assina: a marca, parada, até a última nota | 1,5 a 2,5 s |

## O que não muda

- **Nunca o mesmo jeito em duas frases seguidas**, nem três chãos iguais seguidos. Dois filmes do mesmo cliente não
  repetem a sequência.
- **Três cores:** a da marca, um chão escuro e um claro. O contraste a tela acerta sozinha.
- **Uma letra no filme inteiro**, a que combina com o assunto: `Anton` e `Archivo Black` gritam, `Bebas Neue` é
  cartaz, `Montserrat` e `Sora` são modernas, `Playfair Display` e `DM Serif Display` são elegantes.
- **Um respiro** a cada três ou quatro frases fortes: uma que fica parada mais tempo. Tudo no máximo é tudo igual.
- **Um `|` quebra a linha onde a fala respira**, e os *asteriscos* vão na palavra que muda o sentido, uma por frase.
- **A última frase antes da marca é o convite**: o que fazer agora, com o que o pedido disse. Preço, data, endereço e
  telefone só os do pedido.
- **Um som por frase, abaixo da música.** Ela é que bate; o carimbo só confirma. `"som": "nenhum"` cala a frase.
- **Com narração**, o `em` é o segundo em que a voz diz a palavra, e a batida é a da voz.

## Em pé e deitado

A mesma lista serve aos dois: a tela escolhe a quebra que mais enche cada quadro. Com `|` a quebra é a sua nos dois, e
no deitado três linhas curtas ficam pequenas: prefira duas. Olhe os dois antes do final:
`frame --peca <id> --movimento 0-4`, em cada peça.
