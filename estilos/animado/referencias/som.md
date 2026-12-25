# O som de um vídeo animado

Abra sempre. Num vídeo sem ninguém falando, o som é metade do vídeo: a música dá o ritmo e cada coisa
que acontece na tela tem o seu som. É o contrário do vídeo falado (lá: baixo e pouco). O pedido manda:
"sem música", "sem esses barulhinhos", "a música que mandei" valem mais que tudo aqui.

## A música

- **Sempre**, do primeiro ao último quadro, a não ser que o pedido diga outra coisa. A do cliente (em
  `entrada/`) vem antes de qualquer banco.
- **Qual**: animada e moderna, sem voz cantada ("upbeat", "modern tech", "corporate", "electronic pop";
  para saúde e serviços, "bright", "hopeful"). Nunca trilha épica de filme. `banco buscar "upbeat modern
  tech" --tipo musica`: a folha desenha a onda de cada faixa; escolha uma que cresce ou se mantém.
- **Volume**: sem voz a música é o som do vídeo: `projeto musica por --midia <id> --volume 45` (40 a 60);
  `--abaixo` não vale sem fala.
- **Ela cresce no primeiro resultado.** A mesma música em dois blocos seguidos: o primeiro, da abertura ao
  primeiro resultado, a 40; o segundo, dali ao fim, a 55 (`projeto musica por` duas vezes, o segundo
  começando onde o primeiro acaba: o volume desliza sozinho e a faixa não reinicia).
- **Termina na logo**: o último bloco da música vai até o fim da peça (ela sai em 1,5 s sozinha).

## Os efeitos: um por ação

- Cada tela da biblioteca já traz os sons dela (um cartão que pousa, uma mensagem que chega, um número que
  conta). Confira com `projeto ver` que ficaram, e não os tire.
- **Digitação**: `projeto efeitos digitar <cartão>` em todo `digitado` e `busca` (uma tecla por letra, do
  teclado da biblioteca, no máximo 16 por segundo).
- **Clique**: o `cursor` já toca um clique em cada ponto dele; o `som` de um ponto troca esse clique
  (`success` no clique que fecha a ação, `nenhum` para calar). Não ponha outro `tap` por cima.
- **Um filme de marca ou de muito movimento** tem sons próprios (`glass`, `drop`, `note`, `glide`, `climb`, `implode`, `sub`, `thud`,
  `glitter`, `lock`, `lens`): a tabela de qual serve para quê está no `som.md` da skill `video`.
- **O que se move**: um `whoosh-soft` quando a câmera viaja ou um bloco empurra outro (`zoom por … --som
  whoosh-soft`; num `sobre por`, `--som whoosh-soft`).
- **O resultado**: `success` ou `done` no "Agendado!", no "Pago", no número que pousa.
- Dois sons a menos de 60 ms um do outro: o segundo anda sozinho. Uma enxurrada de sons iguais (dez `pop`
  seguidos) vira ruído: um por coisa que acontece, nunca um por letra fora de um texto que se digita.
- Falta um som que o kit não tem (um aviso de celular, uma caixa registradora)? `banco buscar "<o som, em
  inglês>" --tipo efeito`, quando o banco de efeitos estiver ligado nesta estação. O arquivo entra como
  mídia do projeto.
- Nunca um efeito de comédia (buzina, risada, "boing") num vídeo de saúde ou de serviço, a não ser que o
  pedido peça.

## Conferir

`projeto ver` lista a música e cada efeito no segundo dele. Você não ouve: confie na lista. Toda ação
visível tem um efeito perto do segundo dela (até 0,1 s antes), a música cobre o vídeo inteiro e cresce no
primeiro resultado.
