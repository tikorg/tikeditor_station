# A ficha do personagem

O personagem é descrito UMA vez, numa ficha (`out/mascote/ficha.json`, um JSON com os campos abaixo). O
texto de cada imagem sai da ficha pelo molde de `referencias/pedidos.md`, sempre do mesmo jeito (quem
escreve é `projeto mascote ficha --dados-de out/mascote/ficha.json`): por isso todas as poses saem com o
mesmo personagem. Nunca rode `imagem gerar` com uma descrição solta.

Os campos `descricao`, `roupa`, `paleta`, `tom` e o `pose` de cada pose vão em INGLÊS (o gerador segue
melhor). Os outros em português.

| Campo | O que vai | Exemplo |
| --- | --- | --- |
| `empresa` | O nome da marca da conta (`conta/marca.json`). | |
| `titulo` | A frase que apresenta o personagem, para a resposta e o `HISTORICO.md` (a peça se chama sempre "Mascote"), até ~40 letras, com o nome da empresa igual ao de `marca.json`. Com nome para o personagem (só se o cliente deu): `Pipo, a coruja da …`. | `A coruja da Livraria Página Viva` |
| `personagem` | O bicho ou objeto, em português, uma ou duas palavras. | `coruja` |
| `descricao` | O CORPO, de 40 a 80 palavras: espécie, formato, proporções, olhos (formato, cor, brilho), boca ou bico, orelhas ou tufos, marcas, mãos/asas/patas, pés. Nada de roupa. | `a small, round, chubby baby owl standing upright: an egg-shaped body with the head merged into it, two big round eyes with dark brown irises and a white sparkle each, …` |
| `roupa` | A roupa e cada acessório (no máximo 2), cada um com a cor e o lugar. Cores da marca aqui. | `a short teal shop apron tied at the back, with one front pocket holding a yellow pencil; a small yellow bow tie at the neck` |
| `paleta` | As cores do corpo, parte por parte. | `soft caramel-brown feathers on the head, back and wings, a cream belly, a yellow-orange beak and feet, dark brown eyes` |
| `tom` | O jeito do personagem, só quando o pedido diz um (debochado, sério, valente). Vazio: simpático e gentil, sorriso calmo. Com `tom`, ajuste a expressão do `pose` de cada pose ao jeito dele. | `cheeky and playful, a confident half smile, one eyebrow slightly raised` |
| `cores` | De 1 a 4, `#RRGGBB`: as da arte que o cliente mandou seguir, tiradas do pixel; sem arte, as de `conta/marca.json`; a conta não tem cores: escolha. | `["#14a3a0", "#ffb648"]` |
| `estilo` | O que o cliente escolheu (`PEDIDO.md`): `3d`, `chapado`, `massinha` ou `pixel`. Sem escolha dele: `3d`; `chapado` quando o pedido diz desenho plano, 2D, vetor, "desenho simples", ou quando o logo é um desenho plano com contorno. | `3d` |
| `referencia` | O desenho ou a foto do personagem que já existe, a partir de `/work` (`entrada/desenho.png`, `entrada/galeria/mascote.png`), ou `null`. Ver `existente.md`. | `null` |
| `poses` | As poses depois da base. Ver `poses.md`. | |

## Como escrever o corpo e a roupa

- Concreto e visual: "two big round eyes with dark brown irises", nunca "cute eyes".
- O que faz o personagem ser ELE: o formato (redondo, alto, gordinho), a marca (uma mancha, um tufo),
  a cor de cada parte. Cada detalhe escrito volta igual em todas as poses.
- Roupa da área: avental (cozinha, padaria, barbearia), jaleco branco ou pijama cirúrgico (clínica),
  macacão (oficina), roupa de ginástica (academia). O pedido manda.
- Cores da marca na roupa e nos acessórios. O corpo nas cores naturais do bicho.
- Nunca escreva letras, número, logo ou nome no corpo ou na roupa: o gerador escreve errado.

## `3d`, `chapado`, `massinha` ou `pixel`

- `3d`: macio, arredondado, luz suave, como um boneco de vinil. Fica bem em post, vídeo e site.
- `chapado`: cores lisas e um contorno grosso igual em volta de tudo, como um adesivo. Use quando o
  cliente pede, ou quando o logo é um desenho plano e o mascote vai ficar ao lado dele.
- `massinha`: um boneco de massa de modelar, com marca de dedo e bordas tortas. Descreva peças grossas e
  poucas: detalhe fino vira risco na massa.
- `pixel`: um personagem de videogame antigo, em quadradinhos. Descreva formas grandes e poucas cores: uma
  estampa ou um acessório pequeno some.
