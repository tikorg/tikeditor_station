# Desenho animado

## Quando usar

Ajuda quando o pedido quer uma historinha em desenho animado: um paciente chegando no consultório, a dúvida de
alguém resolvida numa conversa, um antes e depois contado por personagens, uma situação engraçada do dia a dia
da clínica ou da loja. Personagens de traço preto e cor chapada (cabeça grande, corpo de feijão, pernas de
palito) vivem a cena num lugar 3D com cara de pintura: uma sala, uma recepção, uma rua, um parque. A câmera
anda como no cinema, o foco fica em quem fala, a boca mexe nas falas e as reações são exageradas (o susto, a
risada, o estouro atrás da cabeça). Serve ao vídeo todo ou a um trecho dentro de outro vídeo. Não é o Ilustrado
(objetos 2D entrando na palavra, sem história) nem o Por dentro (o mecanismo em 3D realista).

## Como um profissional faz

- **Uma história de três batidas** (`referencias/historia.md`): a situação no primeiro segundo, a virada, a
  reação. Quem assiste entende sem som, pelo que os personagens fazem.
- **Planos de 2 a 4 s, a câmera sempre andando**: abre no lugar e chega em quem age, corta para quem fala, fecha
  no rosto na reação. Um tranco de câmera na batida forte.
- **Quem fala está em foco**; o resto do quadro desfoca. A boca mexe só nos segundos da fala dele.
- **Expressões grandes e trocadas na hora certa**: a cara muda na palavra, com uma piscada escondendo a troca.
  Uma reação forte ganha um efeito (estouro, estrelas, fumaça, nota) e um som.
- **O lugar conta a história**: a sala tem o que a fala cita (a mesa com o computador, a maca, o diploma, a
  janela). Peças prontas no `kit.desenho.cenario`; o que faltar você monta com caixas e cilindros pintados.
- **Personagens da conta**: o médico da conta veste o jaleco; o paciente tem a roupa do público do pedido. Cada
  personagem com a sua `semente` (o rosto não muda entre planos).
- **A fala vem do pedido**, em frases curtas. Com várias vozes (`voz --quem "<papel>"`), cada personagem fala na
  sua; um narrador só quando o pedido pede.

## A cena

A tela é a `cena3d` que esta skill traz (`recursos/telas/cena3d`, a mesma do 3D com o kit do desenho):
`montar(THREE, kit)` devolve `{ duracao, planos }`, e cada plano chama `kit.desenho.mundo(...)` uma vez (isso liga
o acabamento do desenho: contorno de tinta, foco, a cor do desenho), monta o lugar com `kit.desenho.cenario`, os
personagens com `kit.desenho.elenco` e a câmera com `kit.desenho.camera`. No fim de cada `atualizar`: primeiro
`mundo.quadro(...)`, depois `elenco.quadro(...)`. Tudo depende só de `t`: o mesmo segundo dá o mesmo quadro. O
manual de cada peça: `referencias/kit.md`.

## Na estação, passo a passo

1. A peça: `projeto peca nova --formato <o do pedido> --nome "<nome>" --fundo "#e8e4dc"`.
2. As vozes, uma frase por chamada (`voz "<frase>" --trecho`; `voz "<frase>" --quem "<papel>" --trecho` para os
   outros personagens), depois `projeto trecho por --vazio 0.6`. `projeto falas` dá o segundo de cada frase: são
   os trechos de `falando` de cada personagem e os cortes dos planos.
3. A tela: `projeto tela nova cena3d --de estilos/desenho_animado/recursos/telas/cena3d`. Ela chega com a cena do
   consultório no `cena.js`. Se o pedido já tem a `cena3d` (outra cena 3D), não traga de novo: o `--de` troca o
   `cena.js`; as cenas vão juntas nele (`export const cenas = { … }` e o campo `cena` de cada cartão).
4. A cena: reescreva `biblioteca/src/telas/cena3d/cena.js` com `export function montar(THREE, kit)`, no jeito de
   `exemplo/cenas/consultorio.js` (o lugar, os personagens, os planos nos segundos das falas).
5. Registre de novo: `projeto tela nova cena3d` (compila e desenha um quadro; um erro volta com a linha). Toda
   mudança no `cena.js` pede este passo de novo.
6. O cartão: `projeto cartao por --tela cena3d --em 0 --ate <o fim> --campos '{"escala":0.5}'`.
7. Os sons nas batidas (o passo, o estouro, a risada) e a música como em todo vídeo; a legenda só quando o pedido
   pede.
8. `frame --peca <id> --folha`: confira cada plano pelo GOSTO, corrija e registre de novo.

O desenho é feito sem placa de vídeo: ~1 s por quadro num plano aberto, ~2 s com foco raso. Um vídeo de 30 s leva
uns 30 min para baixar; foco raso só nos closes de quem fala deixa mais rápido.

## Antes de responder, olhe

- O primeiro quadro já mostra a situação (é a capa).
- Em cada plano: quem age está inteiro no quadro, de frente ou de perfil, e em foco.
- A boca mexe só quando aquele personagem fala; a cara muda na palavra certa.
- Nenhum personagem atravessa a mesa, a cadeira ou a parede; os pés estão no chão.

## Numa edição

- "Troca a roupa", "muda a sala", "outra expressão": só aquilo.
- "Mais curto": tire planos do meio; a situação, a virada e a reação ficam.
- "Mais um personagem": `elenco.pessoa(...)` com outra semente e o lugar dele no plano.

## O que abrir

| Arquivo | Quando abrir |
| --- | --- |
| `referencias/historia.md` | sempre: as três batidas, os planos, o tempo das reações |
| `referencias/kit.md` | sempre: o mundo, o lugar, os personagens, os efeitos e a câmera, com cada opção |
