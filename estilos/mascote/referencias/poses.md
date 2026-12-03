# As poses

## As 4 de sempre

Sem pedido de outras poses, a ficha já traz estas, e outros estilos contam com elas pelo nome:

| `arquivo` | `rotulo` | O gesto | Para quê |
| --- | --- | --- | --- |
| `acenando` | Acenando | uma mão bem alta, acenando | abertura, boas-vindas |
| `apontando` | Apontando | um braço esticado para a DIREITA da imagem | ao lado de um texto (o texto à direita dele) |
| `comemorando` | Comemorando | os dois braços para cima, um pulinho, confete nas cores da marca | resultado, novidade, chamada final |
| `pensando` | Pensando | a mão no queixo, olhos para cima, um balão vazio | pergunta, dúvida |

Nunca mude o `arquivo` dessas 4: é o nome do slide e do arquivo que o cliente baixa, e outra peça procura a pose por ele. Para mudar o gesto de uma delas a
pedido do cliente, mude só o campo `pose`.

## Pose pedida pelo cliente

- Some ao fim de `poses` (no máximo 8 no total): `arquivo` em minúsculas sem acento (`sacola`,
  `cortando-cabelo`), `rotulo` curto em português (`Sacola`), `pose` em inglês com o gesto, de 15 a 40
  palavras, e `usar` (opcional) com o para quê, em português.
- O pedido nomeia poses ("acenando e segurando uma sacola"): a ficha tem SÓ as poses nomeadas (uma de
  sempre com o `arquivo` de sempre). Não nomeia: as 4 de sempre. A base vem sempre primeiro (é dela
  que cada pose copia o personagem).
- O gesto se entende pela silhueta: diga onde ficam os braços, para onde olha, o que segura.
- No máximo UM objeto, e só se a pose pede ("holding a big shopping bag"). Objeto sem letras.
- A mesma câmera da base: de frente ou quase, corpo inteiro.

Exemplo:

```json
{ "arquivo": "sacola", "rotulo": "Sacola", "usar": "promoção da semana",
  "pose": "holding a big shopping bag with both hands in front of the chest, a proud happy smile" }
```

## Uma pose saiu errada

Compare com a base pela lista "O mesmo personagem" do `GOSTO.md`. Depois:

| O que errou | O que fazer |
| --- | --- |
| Outra roupa, outra cor, um acessório a mais ou a menos | Gere de novo só aquela pose (o texto já pede a mesma roupa; o gerador erra às vezes). |
| Um objeto que a pose não pede | Gere de novo. Se voltar, acrescente no `pose`: `hands empty`. |
| O gesto não se entende | Reescreva a frase da pose mais concreta (onde fica cada braço) e gere de novo. |
| Mão, dedo, asa ou olho a mais | Gere de novo. |
| Fundo cheio (o `projeto midia por` avisa) | Gere de novo. |

No máximo 2 refações por pose. Errou de novo: deixe a pose de fora e diga na
resposta qual ficou de fora.
