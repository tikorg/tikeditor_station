# Produto em 3D: a embalagem dele, com o rótulo dele

Abra quando se vende algo que vem numa embalagem simples (pote, frasco, garrafa, lata, caixa) e há a arte do rótulo, ou o
nome e as cores, mas não uma foto boa. Com uma foto boa, a foto ganha: `referencias/produto_em_destaque.md`.

## A ordem

1. **O rótulo.** A arte plana e aberta que o cliente mandou é o melhor (`rotulo`). Sem ela, `nome`, `linha` e `detalhe`
   escrevem um rótulo com as cores dele. Um rótulo escrito por você é parecido, não é o dele: diga isso ao cliente.
2. **A forma e as cores:** a `forma` mais parecida, a cor do corpo e a da tampa tiradas de uma foto dele, se houver.
3. **As cenas**, 6 ou 7 para 15 s. A frase é curta; no `perto`, sem frase: o rótulo é que se lê.
4. **A batida:** `node estilos/animado/recursos/batida.mjs <a música>`; cada `em` num tempo forte.
5. `projeto tela nova produto_3d --de estilos/animado/recursos/telas/produto_3d --passo "<…>"`, com os seus campos. O mel e
   as frases do exemplo são de uma marca inventada.

| `gesto` | O que faz | Quanto dura |
| --- | --- | --- |
| `chega` | sobe girando e para com o rótulo de frente | 2 a 2,5 s |
| `perto` | a câmera passeia pelo rótulo | 1,8 a 2,2 s |
| `abre` | a tampa sai girando (pote, frasco e garrafa) | 2 a 2,5 s |
| `medida` | uma régua cresce ao lado, com o tamanho de verdade | 2 a 2,5 s |
| `gira` | uma volta inteira; bom para mudar de assunto e de chão | 1,8 a 2,2 s |
| `versoes` | os sabores ou as cores saem de trás da primeira | 2 a 2,5 s |
| `logo` | ela some e a marca assina | 2 a 2,5 s |

## O que não muda

- **Medida, peso, sabor e versão são os dele.** Sem o tamanho no pedido, não use `medida`.
- **O chão contrasta com a embalagem.** Pote claro no chão claro some: troque o chão, nunca a cor do produto.
- **Leia o rótulo no quadro parado do `perto`:** torto, cortado ou com erro de letra não vai.
- **Um som por movimento**, abaixo da música.

## Em pé e deitado

A mesma lista serve aos dois. Em pé, a frase fica em cima; deitado, à esquerda, com a embalagem à direita. Olhe as duas.
