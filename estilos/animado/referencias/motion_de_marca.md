# Motion de marca: a marca inteira num filme só

Abra quando o pedido apresenta uma MARCA, um negócio ou tudo o que uma empresa faz: a identidade nova, a agência, a clínica, a
loja, o perfil, os serviços. Um ponto termina a frase da abertura e vira o cartão da logo; em volta dele cresce a parede das
peças; o cartão vira o celular; as fotos disparam; a palavra pousa; os serviços se ligam; tudo volta para o ponto, e o ponto vira o
botão. Um produto só, enorme, é de `produto_em_destaque`; um sistema por dentro, das tomadas.

**Cada cena é opcional.** Sem o segundo dela (`marcaEm`, `perfilEm`, `fotos`, `palavraEm`, `rede`), ela não existe e as vizinhas
se emendam sozinhas. Escolha as que contam ESTE negócio: quem não vive de Instagram não precisa do celular; quem não mandou foto e
não tem uma boa no banco não tem os disparos. De 3 a 5 cenas entre a abertura e o fim.

## A ordem

1. **O que esta marca quer que lembrem?** Uma frase. Ela vira o `titulo` (a promessa) e o que as `frases` vão dizendo.
2. **Junte o que é dela**: a logo, a cor, a letra, as fotos, os serviços, o @. Abra cada foto. Nada é inventado: um serviço, um
   número, um preço ou um @ que o cliente não deu fica de fora. Seguidores e curtidas não aparecem na tela.
3. **As fotos.** As do cliente primeiro; faltando, `banco buscar` do assunto dele, todas com a mesma luz. As melhores em `fotos` (elas
   enchem o quadro em pé E deitado: o assunto no meio), e as mesmas ou outras em `pecas` e `posts`.
4. **`icone`**: um símbolo da biblioteca que diga o ramo (`xicara`, `coracao`, `tesoura`, `balanca`, `predio`, `utensils`…). Ele se
   repete nas peças, e faz de logo quando a conta não tem uma.
5. `projeto tela nova motion_de_marca --de estilos/animado/recursos/telas/motion_de_marca --passo "<…>"`, com os SEUS dados. Nada do
   exemplo vai para o cliente: nem a frase, nem as palavras das peças, nem a ordem das cenas.
6. Com narração, cada `…Em` é o segundo em que a voz diz aquela coisa.

## Quanto dura

| Trecho | Segundos |
| --- | --- |
| a abertura, até `marcaEm` | 3 a 3,6 (de 4 a 9 palavras) |
| de `marcaEm` à primeira peça | 0,8 |
| as `pecas`, uma da outra | 0,1 a 0,16 |
| `deitaEm` | 0,3 a 0,5 depois da última peça; no mínimo 1,8 antes da próxima cena |
| de `perfilEm` ao primeiro post | 0,9; entre um post e outro, 0,06 a 0,12 |
| `arrumaEm` | 0,4 depois do último post |
| os `cartoes` | 0,5 um do outro, e 1,5 para ler o último; com `itens`, o `itensEm` 0,35 depois do `em` |
| `fotosEm` | 0,4 antes da primeira foto: é quando a íris abre |
| cada foto de `fotos` | 0,4 a 0,9; a última, 0,7 até a próxima cena |
| `palavraEm` | 0,4 depois de a cena anterior acabar; 1,6 a 2 na tela |
| `redeEm` | 0,5 a 0,6 antes do primeiro serviço |
| os serviços da `rede` | 0,4 um do outro, e 1,5 com todos ligados |
| de `juntaEm` a `assinaEm` | 0,4 a 0,8: só o ponto na tela, em silêncio |
| `botaoEm` | 1 a 1,3 depois de `assinaEm`; o botão fica 1,8 |

Com todas as cenas: 24 a 28 s. Um de 15 s: abertura, marca, UMA cena do meio, rede e fim.

## As palavras

- `titulo`: a parte entre *asteriscos* é a que muda o sentido, e vem por último. Sem ponto no fim: o ponto do filme cai ali.
- `pecas` e `posts` com `frase`: de 2 a 4 palavras do que a marca realmente diz. `numero` só com um número dado pelo cliente.
- `palavra`: uma só, a do negócio (o que se sente, o que se ganha). Até 10 letras ela fica enorme.
- `rede`: o nome de cada serviço em 1 ou 2 palavras.
- `frases`: até 3 no filme, na parede ou na rede. Nunca com o celular cheio de cartões.

## O som

Já vem: um por coisa que se mexe, e ele anda junto quando você muda o segundo dela. Uma cena sem o campo dela (`fotosEm`, `redeEm`,
`arrumaEm`, `itensEm`) se move calada: ponha todos. Não ponha outros por cima. A música: uma cama
moderna e leve, sem voz (`referencias/som.md`), a 35 ou 40, para os sons aparecerem. Se der, a batida que abre cai em `perfilEm`.

## Em pé e deitado

Os mesmos dados servem aos dois. Olhe nos dois: a frase inteira com o ponto, a parede deitada, o celular cheio, cada foto (o assunto
ficou no quadro?), a rede ligada e o fim. E o movimento das trocas: `frame --peca <id> --movimento 3-6`.
