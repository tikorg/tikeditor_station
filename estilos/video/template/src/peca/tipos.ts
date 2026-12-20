import type { Escuro } from "./escuro";
import type { SlideElemento, SlideFace, SlideSlide } from "./slide_desenho";

export type { Escuro } from "./escuro";

/* O documento que a composição desenha: `{ peca, midias, pecas }` nas formas do contrato do editor
   (resources/contracts/projeto.ts da API, v2). É o mesmo JSON no player do editor e no render: o que
   toca é o que sai. Nada aqui é lido de um arquivo do projeto.

   Unidades: tempos em segundos no relógio da peça; volume 0..200 (%, 100 = o arquivo como é);
   x, y = o centro, em % do quadro; tamanho = % do tamanho padrão; escala 1..4.

   2026-11-11 (um formato para todo vídeo): nada aqui diz de que estilo a peça é. Um trecho é de um vídeo,
   de um áudio (uma narração: toca o som sobre o fundo da peça), de uma imagem (fica parada o tempo dele)
   ou de nada (só o fundo). */

export type Seg = number;

export type Midia = {
  id: string;
  tipo: "video" | "imagem" | "audio" | "fonte";
  nome?: string;
  duracao?: Seg;
  largura?: number;
  altura?: number;
  /** a cópia leve: o player toca esta quando existe */
  previa?: string;
  /** o arquivo: um link, ou um caminho dentro de public/ do projeto ("gravado.mp4") */
  url?: string;
  /** só o MOTOR do render escreve (nunca o documento): o vídeo é de 8 bits, 4:2:0 e faixa limitada, e a
      extração de quadros o entrega mais escuro (peca/cor.tsx desfaz) */
  faixaLimitada?: boolean;
  /** só o MOTOR do render escreve (2026-11-27, `container/render/desfoque.mjs`): o fundo de um trecho sobre o próprio
      desfoque já pronto (o arquivo cobrindo o quadro, 1,15× maior, desfocado e escurecido, em 1/4 do tamanho, no
      mesmo relógio): a página só estica, em vez de desfocar o vídeo inteiro a cada quadro */
  desfocado?: string;
  /** os picos do som, 0..1, ~8 por segundo (um áudio, um vídeo com som): o nível de um efeito que é arquivo */
  onda?: number[];
  /** (2026-12-08, CONTRATO_PEDIDOS 151) a pessoa recortada de pedaços DESTE vídeo, feita uma vez (`recortar <gravação>
      --pessoa`) e guardada: `de`/`ate` em segundos do arquivo (não da peça: corte, ordem e velocidade não desalinham),
      `url` = um H.264 comum com a pessoa sobre preto numa metade e a máscara na outra (peca/recorte.ts, `metades`).
      Lido pelos blocos `pessoas` da peça; o que faltar, o motor do render faz antes de desenhar. */
  pessoaRecortada?: { de: Seg; ate: Seg; url: string }[];
  /** (2026-12-11, CONTRATO_PEDIDOS 175) a luz melhorada DESTE vídeo: `feitas` = os pedaços já iluminados, `de`/`ate` em
      segundos do arquivo, `url` = a imagem da gravação quadro a quadro (o relógio do arquivo dela começa em `de`), só
      com a luz mudada, sem som. Lido pelos trechos com `luz` (peca/luz_feita.ts); o que faltar, o motor do render faz
      antes de desenhar. O resto (a receita, as fotos da janela) só o editor e a estação leem. */
  luz?: { feitas?: { tipo: LuzDoTrecho; de: Seg; ate: Seg; url?: string }[] };
};

/** (175) A luz de um trecho: `gratis` (a conta feita na estação) ou `ia` (a da prévia paga). */
export type LuzDoTrecho = "gratis" | "ia";

/** `soco`: entra 10% mais perto e assenta; `clarao`: um clarão branco na virada; `descida`: a `viagem` para baixo (o bloco seguinte sobe de baixo: a câmera desce até ele); `viagem`: desliza com
    borrão, entre dois blocos que enchem o quadro. */
export type Passagem = "corte" | "empurrar" | "esmaecer" | "soco" | "clarao" | "viagem" | "descida" | "preto" | "queimado" | "luz" | "dissolver" | "apagao" | "forma"
  // (2026-12-07, CONTRATO_PEDIDOS 152, a edição dinâmica) `vira`: só entrada, o bloco cresce de `entraDe`; `quadradinhos`:
  // entra ou sai quadradinho a quadradinho; `amassar`: só saída, o bloco vira uma bolinha de papel
  | "vira" | "quadradinhos" | "amassar"
  // (2026-12-07, CONTRATO_PEDIDOS 150) a luz: `estouro`, `holofote`, `lampejo` (no corte) e `particulas` (só num bloco)
  | "estouro" | "holofote" | "lampejo" | "particulas"
  // (2026-12-11, CONTRATO_PEDIDOS 163) `tunel`: só no corte de um trecho (no 1º, a abertura): a gravação vem de longe,
  // esticada, sobre riscos que saem do meio, e assenta
  | "tunel"
  // (2026-12-20, CONTRATO_PEDIDOS 191) `varredura`: só no corte entre dois trechos na mesma caixa: uma linha de luz desce
  // e deixa a gravação nova acima dela (a troca de roupa)
  | "varredura";

/** (2026-12-07, CONTRATO_PEDIDOS 152) De onde uma entrada nasce: um bloco no quadro naquele segundo (um cartão ou uma
    imagem por cima) e, se quiser, uma peça do cartão (a chave do `data-pedaco`); ou um ponto do quadro (% dele). O
    `vira` cresce dessa caixa; a `forma` cobre o quadro a partir do meio dela e deixa a peça parada por cima. */
export type EntraDe = { bloco: string; peca?: string } | { x: number; y: number };

/** Um jeito de ver a imagem: preto e branco, ou escura e fria. */
export type Filtro = "pb" | "noite" | "sepia";

/** Um pedaço de uma mídia, em ordem. O relógio da peça é a soma de (ate - de) / velocidade. Sem `midia`:
    um trecho vazio (só o fundo da peça). */
export type Trecho = {
  id: string;
  midia?: string;
  de: Seg;
  ate: Seg;
  velocidade: number;
  volume: number;
  /** "inteiro": a imagem inteira sobre o próprio desfoque; "cobrir": enche o quadro; ausente: o do formato */
  encaixe?: "cobrir" | "inteiro";
  filtro?: Filtro;
  escuro?: Escuro;
  /** só num trecho de ÁUDIO: a mídia de imagem que se vê enquanto a narração toca (ausente: o fundo da peça) */
  imagem?: string;
  /** (2026-11-19, os reels do Cliente B) a passagem no corte em que este trecho começa (no 1º: como o vídeo abre) e
      no corte em que ele acaba (no último: como o vídeo fecha). Só as que cobrem um corte seco (`PASSAGEM_DO_TRECHO`). */
  entra?: Passagem;
  sai?: Passagem;
  /** (2026-11-25, o reel do Cliente E) a força do `soco` em cada ponta, 5 a 100: a imagem entra `forca / 200` mais
      perto (`socoDaForca`). Só o `soco` que o corte toca a lê; ausente = a da peça. */
  entraForca?: number;
  saiForca?: number;
  /** (2026-12-07, CONTRATO_PEDIDOS 152) de onde nasce a `forma` do corte em que ele começa, e a cor dela */
  entraDe?: EntraDe;
  entraCor?: string;
  /** (2026-11-20, CONTRATO_PEDIDOS 96, a tela dividida) a caixa do quadro em que a imagem é desenhada, cobrindo-a: o
      meio e o tamanho em % do quadro; `foco` = o ponto da imagem que fica à vista (% dela). Ausente = a do formato.
      (2026-12-20, CONTRATO_PEDIDOS 191) `canto` = o canto redondo da caixa, em % do menor lado dela (0 a 50), com a
      sombra de um cartão. Ausente = reta. */
  quadro?: { x: number; y: number; l: number; a: number; foco?: { x: number; y: number }; canto?: number };
  /** (2026-11-22, o filme de lançamento) a imagem (um print da tela do produto) numa JANELA solta no quadro: canto
      redondo, sombra e inclinada em 3D, com o fundo da peça em volta. A câmera (os zooms) move a JANELA inteira: o
      ponto do zoom (em % dela) vai para o meio do quadro e, de perto, ela fica de frente (a inclinação zera a partir
      de 2×). `inclina`: os graus em repouso (x = para trás, y = de lado; ausente: 7 e −14). Sem `quadro`, a janela
      ocupa 74% da largura, no meio. */
  janela?: { inclina?: { x: number; y: number } };
  /** (2026-12-11, CONTRATO_PEDIDOS 175) a luz melhorada neste trecho: a imagem é a do arquivo iluminado (só a luz muda:
      rosto, boca e cenário são os da gravação), o som o da gravação. Ausente: a gravação como veio. */
  luz?: LuzDoTrecho;
};

type NoTempo = { id: string; em: Seg; ate: Seg; off?: boolean };

export type Zoom = NoTempo & {
  nome?: string;
  escala: number;
  /** o ponto do quadro (sem zoom) que vai para o meio, em % dele; nunca aparece borda */
  x: number;
  y: number;
  /** segundos para chegar (0 = corte seco) */
  chegada: Seg;
  /** (2026-11-19) o jeito de andar, na ida e na volta: `suave` (ausente: devagar no começo e no fim), `direta` (anda
      logo e assenta devagar) ou `constante` (sempre no mesmo passo: o zoom bem devagar) */
  curva?: CurvaDoZoom;
  /** segundos para voltar ao quadro inteiro no `ate` (ausente: a `chegada`; 0 = volta seca) */
  volta?: Seg;
  /** (2026-12-08, CONTRATO_PEDIDOS 154) o jeito de zoom no rosto que fez este zoom (`animado`, `seco`); só o painel
      e a ferramenta leem (trocar o jeito refaz só os que têm). O player não lê */
  jeito?: "animado" | "seco";
};
export type CurvaDoZoom = "suave" | "direta" | "constante";

/** (2026-12-20, CONTRATO_PEDIDOS 192) A aparência que a PESSOA escolheu para os cartões, vendo o exemplo: o visual (a
    pele), como entra e a letra da palavra forte. Na peça vale para todos; num cartão, só nele, e vence a da peça.
    Vence também a casca, o tom e a ficha da conta (telas/aparencia.ts). Ausente: o cartão de sempre. */
export type VisualDoCartao = "tela" | "claro" | "cor" | "escuro" | "vidro" | "papel" | "palavras";
export type ChegadaDoCartao = "desliza" | "sobe" | "vira" | "estoura" | "seco";
/** `misturado` (só na peça): um visual por cartão, sorteado pelo id dele, nunca dois iguais seguidos */
export type Aparencia = { visual?: VisualDoCartao | "misturado"; entra?: ChegadaDoCartao; letra?: "italica" | "marca"; /** (só na peça) o tom de toda imagem e gravação dela que não diz um `filtro` */ imagens?: "sepia" };
export type AparenciaValendo = { visual?: VisualDoCartao; entra?: ChegadaDoCartao; letra: "italica" | "marca"; /** a tela já tomava o quadro sozinha */ jaCheia?: true; /** a tela enche a altura da área livre: sem a marca e as barrinhas em volta */ semMoldura?: true; /** o chão da tela cheia é a cor da marca (a palavra riscada) */ naCor?: true; /** outra tela cheia entra logo que esta acaba: até que segundo esta espera parada (a outra já cobriu) */ emenda?: number; /** qual das telas cheias escolhidas é esta */ ordem?: { i: number; de: number } };

export type Cartao = NoTempo & {
  /** uma tela da biblioteca (src/telas) */
  tela: string;
  /** os campos dela; um tempo dentro deles (`em`, `ate`, `…Em`) conta a partir do `em` do cartão */
  campos: Record<string, unknown>;
  /** o centro, em % do quadro, e o tamanho em % do padrão da tela */
  x: number;
  y: number;
  tamanho: number;
  entra: Passagem;
  sai: Passagem;
  /** o vídeo escurece e desfoca embaixo do cartão */
  escurece?: boolean;
  /** "imagem": x, y e tamanho são da imagem do trecho e acompanham o zoom; ausente = "quadro" */
  segue?: "quadro" | "imagem";
  /** (motion, 2026-11-14) uma batida de atenção com o cartão inteiro, uma vez; `em` conta do `em` do cartão (enfase.ts) */
  enfase?: { tipo: import("./enfase").EnfaseTipo; em: Seg };
  /** (2026-11-24) só no documento que o render do "Baixar" lê, nunca no projeto: os quadros da versão final de um
      `personagem` (public/<pasta>/q_00000.png em diante), postos pelo motor do render (baixar_motor.ts) */
  finalQuadros?: { pasta: string; quadros: number };
  /** quanto a entrada e a saída levam (s), onde a passagem tem duração; ausente = a de sempre */
  entraDur?: Seg;
  saiDur?: Seg;
  /** (2026-11-25) a força do `soco` de entrada, 5 a 100 (`soco.ts`); ausente = a de sempre (1,1×) */
  entraForca?: number;
  /** (2026-12-07, CONTRATO_PEDIDOS 152) de onde a entrada nasce (`vira`, `forma`) e a cor da `forma`: CSS, `marca`,
      `marca2`; ausente = do meio, na cor da marca */
  entraDe?: EntraDe;
  entraCor?: string;
  /** (peças, 2026-11-15) o que a pessoa mudou numa peça DENTRO do cartão, pela chave da peça (telas/base.tsx, `Pedaco`) */
  pedacos?: Record<string, PedacoDoCartao>;
  /** (CONTRATO_PEDIDOS 153) como o vídeo fica por baixo dele, com `escurece` (sob.ts) */
  sob?: Sob;
  /** (CONTRATO_PEDIDOS 153) a troca centro ↔ lado no tempo (ao_lado.ts) */
  aoLado?: AoLado;
  /** (CONTRATO_PEDIDOS 150) a luz apaga: dali (s, do `em` do bloco) o que é claro e sem cor no bloco vai ao
      escuro da marca em `LUZ_APAGA.dura`; o que tem cor ou já é escuro fica (luz_do_bloco.tsx) */
  luzApagaEm?: Seg;
  /** (CONTRATO_PEDIDOS 192) "Só este": a aparência deste cartão */
  aparencia?: Omit<Aparencia, "imagens"> & { visual?: VisualDoCartao };
  /** (192) só a LINHA escreve (nunca o documento): a aparência que vale neste cartão, resolvida (telas/aparencia.ts) */
  vale?: AparenciaValendo;
};

/** (CONTRATO_PEDIDOS 153) O vídeo por baixo de um bloco com `escurece`. Sem ele, o de sempre (`SOB`, linha.ts):
    8 quadros, 14 px, brilho ×0,5. Com ele, o desfoque anda com a passagem do bloco (`entraDur`/`saiDur`, senão a da
    passagem; no mínimo 4 quadros) e a luz leva o dobro (medido na referência a 1080p). `tom` "claro": o vidro fosco (desfoca,
    clareia até um cinza claro e tira a cor). `desfoque` e `luz`: 0..100, 50 = o de sempre (14 px; ×0,5). */
export type Sob = { tom?: "escuro" | "claro"; desfoque?: number; luz?: number };

/** (CONTRATO_PEDIDOS 153) O bloco troca de lugar no tempo: a 1ª troca (segundos do `em` do bloco) vai para o
    LADO (menor e inclinado, com a pessoa nítida), a 2ª volta para o centro (o lugar do bloco), e assim por diante.
    `x`, `y`: o meio do lado em % do quadro; `tamanho`: % do tamanho do bloco; `inclina`: graus. Ausentes: os do
    formato (`LADO_DO_FORMATO`, ao_lado.ts). */
export type AoLado = { trocas: { em: Seg }[]; x?: number; y?: number; tamanho?: number; inclina?: number };

/** (peças) Uma peça mudada dentro de um cartão: o `Pedaco` do contrato (contracts/projeto.ts da estação). */
export type PedacoDoCartao = {
  troca?: { tipo: "texto"; texto: string } | { tipo: "imagem"; midia: string } | { tipo: "icone"; nome: string } | { tipo: "logo" };
  apagado?: true;
  dx?: number;
  dy?: number;
  tamanho?: number;
  /** (cores, 2026-11-18) a cor da peça (o traço do ícone, as letras do texto): CSS, `marca`, `marca2` */
  cor?: string;
  /** (cores) o fundo do ícone (o disco, a caixa), só onde a tela desenha um */
  fundo?: string;
  /** (cores) a fonte do texto, uma das FONTES do contrato (`marca` = a da conta) */
  fonte?: string;
  /** (sombra, 2026-11-20) a sombra do texto: "nenhuma" ou { x, y, borrao, cor } em px da escala do formato */
  sombra?: "nenhuma" | { x: number; y: number; borrao: number; cor: string };
  /** (forma, 2026-12-02) "circulo": a imagem dentro da peça cortada em círculo */
  forma?: "circulo";
};

/** "Por cima": uma mídia, ou um slide de uma peça de slides do mesmo projeto. */
export type Sobreposta = NoTempo & {
  midia?: string;
  peca?: string;
  slide?: string;
  inicio: Seg;
  x: number;
  y: number;
  /** 100 = a altura é 34% da do quadro */
  tamanho: number;
  entra: Passagem;
  sai: Passagem;
  /** (2026-11-25) a força do `soco` de entrada, 5 a 100 (`soco.ts`); ausente = a de sempre (1,1×) */
  entraForca?: number;
  /** (2026-12-07, CONTRATO_PEDIDOS 152) quanto a entrada e a saída levam (s), como no cartão; ausente = a de sempre */
  entraDur?: Seg;
  saiDur?: Seg;
  /** (2026-12-07, CONTRATO_PEDIDOS 152) como no cartão */
  entraDe?: EntraDe;
  entraCor?: string;
  /** solta sobre o vídeo: sem o fundo escuro atrás nem o canto arredondado (um logo, um selo) */
  solta?: boolean;
  filtro?: Filtro;
  escuro?: Escuro;
  /** 0..20: quanto cresce enquanto aparece, em %; ausente = 7 numa foto que enche o quadro, 0 no resto */
  aproxima?: number;
  forma?: "retangulo" | "circulo";
  /** (CONTRATO_PEDIDOS 96) a caixa tem esta largura (% do quadro) e a altura do `tamanho`, e a imagem a cobre (cortada);
      ausente = a proporção da imagem */
  largura?: number;
  /** (CONTRATO_PEDIDOS 96) a beira que encontra o vídeo: some num degradê, ou papel rasgado; ausente = seca */
  borda?: "degrade" | "rasgada";
  /** (2026-11-19, CONTRATO_PEDIDOS 84) vai UMA vez para outro lugar e tamanho e fica lá: `em` conta do `em` do bloco */
  movimento?: { em: Seg; x: number; y: number; tamanho: number; dur?: Seg };
  /** (CONTRATO_PEDIDOS 84) o grupo da linha do tempo em que está (só o painel lê) */
  emGrupo?: string;
  /** (CONTRATO_PEDIDOS 153) o vídeo escurece e desfoca embaixo dele, como embaixo de um cartão: ele fica nítido */
  escurece?: boolean;
  sob?: Sob;
  aoLado?: AoLado;
  /** (CONTRATO_PEDIDOS 150) a luz apaga, como no cartão */
  luzApagaEm?: Seg;
};

/** (2026-12-11, CONTRATO_PEDIDOS 165) `entraDur` / `saiDur`: quanto a música leva para entrar e para sair (s; sem dizer,
    1 e 1,5; 0 = corte seco), só nas pontas que não emendam com outro bloco da mesma música (`descida_da_musica.ts`). */
export type Musica = NoTempo & { midia: string; inicio: Seg; volume: number; entraDur?: Seg; saiDur?: Seg };
/** (2026-11-29, CONTRATO_PEDIDOS 134) O bipe de TV: de `em` a `ate` (no relógio da peça) nenhum trecho soa e toca o tom
    de 1 kHz (`BIPE`, linha.ts); a imagem segue. */
export type Bipe = NoTempo;
/** (2026-12-08, CONTRATO_PEDIDOS 151) Um bloco da pessoa recortada: de `em` a `ate`, a pessoa da gravação e o que fica
    atrás dela tratados de jeitos diferentes. `fundo` e `pessoa`: `luz` em % do que era (0 a 100; 100 = igual),
    `desfoque` em px (0 a 40), `cor` em % (0 = preto e branco, 100 = igual, até 200). `nivel: "frente"`: a pessoa sobe
    acima dos cartões (o cartão fica atrás dela); ausente, ela fica no lugar da gravação. `entra`/`sai`: segundos para
    chegar e para voltar, dentro do bloco (ausente: 0,9 e 0,8; na frente, 0). Ex.: o fundo escurece com a pessoa acesa
    = `{ fundo: { luz: 22 }, pessoa: { luz: 92 } }`; a pessoa na frente de uma tela = `{ nivel: "frente" }`. */
export type AjusteDaPessoa = { luz?: number; desfoque?: number; cor?: number };
export type Pessoa = NoTempo & { fundo?: AjusteDaPessoa; pessoa?: AjusteDaPessoa; nivel?: "frente"; entra?: Seg; sai?: Seg };
/** `midia` (2026-11-18): um áudio de `midias` (um som de um banco) que toca no lugar do arquivo do kit; `nome` é o
    som do kit mais parecido, o que toca quando o arquivo não veio. */
export type Efeito = { id: string; nome: string; midia?: string; grupo: string; em: Seg; volume: number; off?: boolean };

export type FormatoVideo = "youtube" | "reels" | "feed" | "quadrado";

export type PecaVideo = {
  id: string;
  tipo: "video";
  nome: string;
  formato: FormatoVideo;
  saida?: "mp4" | "gif";
  /** só numa peça que sai como GIF: o segundo do laço em que os ARQUIVOS abrem (o motor gira os quadros) */
  primeiro?: number;
  /** o nível dos efeitos sonoros da peça, em % do da biblioteca (ausente = 100) */
  volumeDosEfeitos?: number;
  /** o que fica atrás de tudo: uma cor CSS, "transparente" ou "midia:<id>"; ausente = preto */
  fundo?: string;
  /** (2026-12-11, CONTRATO_PEDIDOS 164) o visual da peça inteira: "brilho" = o escuro com brilho (theme.ts); ausente = o de sempre */
  visual?: "brilho";
  /** (2026-12-20, CONTRATO_PEDIDOS 192) a aparência que a pessoa escolheu para todos os cartões; ausente = a de sempre */
  aparencia?: Aparencia;
  nota?: number;
  motivo?: string;
  pacote?: string;
  trechos: Trecho[];
  zooms: Zoom[];
  cartoes: Cartao[];
  sobre: Sobreposta[];
  musicas: Musica[];
  efeitos: Efeito[];
  /** (CONTRATO_PEDIDOS 134) os bipes de TV; ausente = nenhum */
  bipes?: Bipe[];
  /** (CONTRATO_PEDIDOS 151) os blocos da pessoa recortada; ausente = nenhum */
  pessoas?: Pessoa[];
};

/* Uma peça de slides, como o desenho de slide a lê (slide_desenho.ts: o mesmo código do editor de imagem
   e do Baixar). Os elementos são os do contrato: texto, imagem, forma, icone, vetor, marca. */
export type Elemento = SlideElemento;
export type Slide = SlideSlide & { nome?: string; nota?: string };

export type PecaSlides = {
  id: string;
  tipo: "slides";
  nome?: string;
  formato: "feed" | "quadrado" | "stories" | "youtube" | "livre";
  /** com "livre": o tamanho em px */
  tamanho?: { largura: number; altura: number };
  slides: Slide[];
  unica?: boolean;
  papel?: "logo" | "mascote";
  cores?: Record<string, string>;
  pontos?: { cor: string; x: number; y: number };
  grupo?: string;
  dados?: Record<string, unknown>;
};

export type Documento = {
  peca: PecaVideo;
  midias: Record<string, Midia>;
  /** as peças de slides usadas por cima */
  pecas?: PecaSlides[];
  /** a marca da conta (fora do contrato; sem ela, a do projeto) */
  marca?: { nome?: string; cores?: string[]; logo?: string | null; fonte?: string | null } | null;
  /** só no player do editor (fora do contrato): o arquivo de cada família do CATÁLOGO que um slide por cima
      usa, pelo endereço inteiro (`{ fonte, url, pesos?, italico? }`). No render a face vem de container/fonts. */
  faces?: SlideFace[] | null;
};

/** O que a composição recebe: o documento e, só no render, o que conferir. */
export type PecaProps = Partial<Documento> & {
  /** "full" = tudo; "sfx" / "voice" / "musica" = uma trilha só, para conferir a mixagem */
  audio?: "full" | "sfx" | "voice" | "musica";
  /** só no render (o caminho rápido de `container/render/remotion.mjs`): desenha SÓ os cartões, sobre nada
      (o quadro sai com alfa); a gravação, o fundo e as sobrepostas não são desenhados, e o som sai inteiro.
      Quem junta os cartões com a gravação é o ffmpeg, que a corta e enquadra direto do arquivo. */
  soCartoes?: boolean;
  /** só no render, com `soCartoes`: a composição tem UM quadro por item, e o quadro i desenha o quadro
      `quadros[i]` da peça (os quadros em que os cartões mudam: o caminho rápido não desenha os iguais) */
  quadros?: number[];
  /** só no render, com `soCartoes`: a composição é só este retângulo do quadro (px do quadro, pares): os
      cartões de um corte ocupam uma faixa, e desenhar e sobrepor só ela custa uma fração do quadro inteiro.
      Quem diz o retângulo é a passada sem foto (`Peca.tsx`, `Camada`: a caixa do que é pintado). */
  faixa?: { x: number; y: number; l: number; a: number };
  /** o render recusa um documento com erro (o player desenha o que dá e avisa) */
  estrito?: boolean;
};

/** A caixa parada de um cartão ou de uma sobreposta: o centro e o tamanho, em % do quadro. */
export type Caixa = { id: string; x: number; y: number; l: number; a: number };
/** (peças, 2026-11-15) A peça de um cartão, como o player a mede PARADO: a caixa como está desenhada agora (com o que a
    pessoa mudou nela), em % do quadro; `k` = quantos px do quadro vale 1 px do PAI dela (dx = Δ px do quadro / k);
    `apagado`: a peça foi tirada (a caixa é um ponto: x, y, l = a = 0). `id` = "<cartão>:<caminho>". */
export type CaixaDePedaco = Caixa & { k: number; apagado?: 1 };
