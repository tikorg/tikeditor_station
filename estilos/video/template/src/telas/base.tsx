import { createContext, useContext } from "react";
import { Img, spring, useCurrentFrame } from "remotion";
import { fonteDaMarca } from "../fonts";
import { F, fadeIn, ramp, SPRINGS, spr } from "../take";
import { initials, MARCA } from "../marca";
import { MarcaCtx, marcaDaCaixa, useArquivo, useBloco, useLinha } from "../peca/contexto";
import { BORRAO_DO_SOCO, forcaValida, SOCO, socoDaForca } from "../peca/soco";
import type { PedacoDoCartao } from "../peca/tipos";
import { alpha, c, desfoqueDoVidro, FPS, fonts, logoDaMarca, luminance, mix, shadow, sombraComBrilho, sombraDaLetraNua, useLayout, visualDaPeca, type EstiloDaConta, type Layout } from "../theme";
import { useAparencia, useAumento, useEmTelaCheia } from "./aparencia";
import { Fita } from "./papel";
import { cantoDa, useIdentidade } from "./identidade";
import { Icone } from "./icones";

/* O que toda tela da biblioteca usa: o tempo dela (em, ate), o lugar (lado), a entrada e a saída, o
   cartão escuro e os ícones. Uma tela nova importa daqui e só desenha o que é dela.

   Contrato de uma tela (src/telas/<id>/index.tsx + tela.json):
   - recebe `em` e `ate` (segundos no relógio do vídeo), `lado` e os campos dela;
   - desenha só entre `em` e `ate` (fora disso, null) e sai sozinha no fim;
   - as cores só de `c` e as fontes só de `fonts` (a marca da conta: quando ela tem uma fonte, é a de
     toda tela); o logo dela, com `LogoDaMarca`; nenhum texto fixo de cliente;
   - cada item que entra com a fala tem o seu `em` (segundos) e entra nele. */

/** Onde a tela fica. No YouTube: "esquerda" e "direita" são os terços; no celular, tudo vai para a faixa de baixo. */
export type Lado = "esquerda" | "direita" | "centro" | "embaixo";

export type TelaBase = {
  /** quando entra (segundos no vídeo; no projeto: fala:"palavras ditas") */
  em: number;
  /** quando sai (fim("palavras") + uma folga) */
  ate: number;
  lado?: Lado;
};

/** Quanto a saída leva (s). */
const SAIDA = 0.35;

/** Entra numa mola, sai num fade curto. `visivel` falso: a tela não desenha nada.
    Num cartão do editor, a passagem que o documento pede: entrar "empurrar" é esta entrada de sempre
    (desliza numa mola e aparece), "esmaecer" só aparece em 0,4 s, "corte" já está; sair "esmaecer" é o
    fade de sempre, "corte" some no `ate`, "empurrar" sai deslizando (`empurra`). */
export const useEntrada = (em: number, ate: number, capa = false) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  // (192) o vidro sai andando (peca/Chega.tsx), nunca esmaecendo: dentro de uma opacidade o desfoque de trás some
  const aparencia = useAparencia();
  const vidro = aparencia?.visual === "vidro";
  // (2026-12-20) outra tela cheia entra logo depois: esta espera parada (peca/Chega.tsx segura o chão dela também)
  const emenda = aparencia?.emenda;
  const entra = bloco?.entra ?? "empurrar";
  const sai = bloco?.sai ?? "esmaecer";
  const at = F(em);
  const out = F(ate);
  // (motion, 2026-11-14) a duração que o cartão pede (`entraDur`, `saiDur`); sem ela, os números de sempre
  const entraDur = bloco?.entraDur;
  const saida = bloco?.saiDur ?? SAIDA;
  // as passagens de 2026-11-11 num cartão: "viagem" desliza como "empurrar"; "soco" e "clarao" entram e
  // saem no corte (o soco entra 10% maior e assenta: `soco`; o clarão é da peça inteira, peca/Peca.tsx)
  const desliza = (p: string) => p === "empurrar" || p === "viagem" || p === "descida";
  // (2026-11-17) os véus (preto, queimado, luz) entram e saem no corte como o clarão: o véu é da peça; o
  // "dissolver" num cartão aparece e some como o "esmaecer"
  // (2026-12-07, CONTRATO_PEDIDOS 152) as que nascem da peça também: quem as desenha é a camada em volta do cartão
  // (peca/passa.tsx); a tela entra e sai no corte
  const seco = (p: string) => p === "corte" || p === "soco" || p === "clarao" || p === "preto" || p === "queimado" || p === "luz" || p === "forma"
    || p === "vira" || p === "quadradinhos" || p === "amassar"
    // (CONTRATO_PEDIDOS 150) os véus de luz com desfoque também; e o bloco que se desfaz em pontinhos some inteiro no
    // `ate` (a saída dele é o último segundo DENTRO do bloco: peca/luz_do_bloco.tsx)
    || p === "estouro" || p === "holofote" || p === "lampejo" || p === "particulas";
  const visivel = frame >= at && frame < (emenda !== undefined ? F(emenda) : out + (seco(sai) ? 0 : F(saida)));
  // `capa` (H2): quem começa com o vídeo já está inteiro no quadro 0, que é a capa padrão de quem posta (a
  // faixa do título de um corte entrava animada a partir de 0 e a capa saía sem ela)
  const pronto = capa && at <= 0;
  // a mola esticada até a duração pedida (a mesma mola, mais rápida ou mais lenta)
  const mola = pronto ? 1 : entraDur && frame >= at ? spring({ frame: frame - at, fps: FPS, config: SPRINGS.soft, durationInFrames: Math.max(1, F(entraDur)) }) : spr(frame, at, SPRINGS.soft);
  const e = desliza(entra) ? mola : 1;
  const aparece = pronto ? 1 : desliza(entra) ? fadeIn(mola) : entra === "esmaecer" || entra === "dissolver" ? ramp(frame, at, at + F(entraDur ?? 0.4)) : 1;
  const x = seco(sai) || emenda !== undefined ? 0 : ramp(frame, out, out + F(saida));
  // (2026-11-25) a força dita (`entraForca`, senão 1,1×) e, acima da de sempre, o borrão que some em ~0,1 s (em
  // larguras do quadro)
  const forte = socoDaForca(forcaValida(bloco?.entraForca), SOCO);
  const soco = entra === "soco" && !pronto ? forte * (1 - ramp(frame, at, at + F(entraDur ?? 0.3))) : 0;
  const borrao = entra === "soco" && !pronto && forte > SOCO ? BORRAO_DO_SOCO.largura * (forte - SOCO) * (1 - ramp(frame, at, at + F(BORRAO_DO_SOCO.dura))) : 0;
  return { frame, visivel, e, x, opacidade: vidro ? 1 : aparece * (1 - x), empurra: desliza(sai), soco, borrao };
};

/** A tela no lugar dela, com a entrada (desliza do lado de onde vem) e a saída. Num cartão com x e y no
    documento (o editor), o centro dela fica ali, no tamanho pedido; `abraca`: a largura é a do conteúdo. */
export const Lugar: React.FC<{ em: number; ate: number; lado?: Lado; largura?: number; /** em "Tela cheia", até onde a coluna abre num quadro deitado */ cheiaAte?: number; abraca?: boolean; solta?: boolean; children: React.ReactNode }> = ({ em, ate, lado = "esquerda", largura, cheiaAte = 1240, abraca, solta, children }) => {
  const layout = useLayout();
  const bloco = useBloco();
  const emTelaCheia = useEmTelaCheia();
  const { visivel, e, x, opacidade, empurra, soco, borrao } = useEntrada(em, ate);
  if (!visivel) return null;
  const dist = 70 * layout.escala;
  const borrado = borrao > 0 ? `blur(${(borrao * layout.width).toFixed(1)}px)` : undefined;
  if (bloco && bloco.x !== undefined && bloco.y !== undefined) {
    const k = (bloco.tamanho ?? 100) / 100;
    // (192) em "Tela cheia" a coluna é a do quadro inteiro, dentro da área segura
    const w = emTelaCheia && !abraca ? Math.min(cheiaAte, layout.width - layout.margem.left - layout.margem.right) : abraca || lado === "embaixo" ? "max-content" : layout.id === "youtube" && largura ? Math.round(largura * layout.escala) : layout.coluna.width;
    const de = bloco.x > 50 ? dist : -dist;
    // embaixo a tela abraça o conteúdo, mas nunca passa da coluna do formato (um texto comprido quebra a linha)
    const teto = lado === "embaixo" && !abraca ? layout.coluna.width : layout.width;
    const dentro = <div style={{ opacity: opacidade, transform: `translate(${(1 - e) * de + (empurra ? x * de : 0)}px, ${empurra ? 0 : x * 20}px) scale(${0.96 + 0.04 * e + soco})`, filter: borrado }}>{children}</div>;
    // No celular o pé de um cartão nunca passa da margem segura do pé (a interface do Reels, a borda do Feed):
    // o centro fica no `y` do documento enquanto ele cabe; um cartão alto fica com o PÉ na margem e cresce para
    // CIMA (ancorado pelo meio, um gráfico descia para fora do quadro). A caixa de fora vai do espelho da
    // margem até ela, com o `y` no meio: as margens automáticas centram quem cabe; quem não cabe fica no começo
    // (margem automática não vale com sobra negativa), e o começo de uma coluna invertida é o pé. Um `y` abaixo da margem (posto ali à mão) fica como está.
    const pe = layout.height - layout.margem.bottom;
    const yPx = (bloco.y / 100) * layout.height;
    // (`solta`: uma tela mais alta que a faixa de propósito, o celular da conversa, fica centrada no `y`)
    if (!solta && layout.id !== "youtube" && yPx < pe - 1)
      return (
        // (sem `transform` para pôr no lugar e sem `data-centro`: a caixa medida é a de verdade, com o pé já na margem)
        <div style={{ position: "absolute", left: `${Math.max(0, 2 * bloco.x - 100)}%`, right: `${Math.max(0, 100 - 2 * bloco.x)}%`, top: 2 * yPx - pe, height: 2 * (pe - yPx), display: "flex", flexDirection: "column-reverse", alignItems: "center", pointerEvents: "none" }}>
          <div {...marcaDaCaixa(bloco.id, k)} style={{ flex: "none", width: w, maxWidth: teto, marginTop: "auto", marginBottom: "auto", transform: `scale(${k})`, pointerEvents: "auto" }}>
            {dentro}
          </div>
        </div>
      );
    return (
      <div {...marcaDaCaixa(bloco.id, k, { x: bloco.x, y: bloco.y })} style={{ position: "absolute", left: `${bloco.x}%`, top: `${bloco.y}%`, width: w, maxWidth: teto, transform: `translate(-50%, -50%) scale(${k})` }}>
        {dentro}
      </div>
    );
  }
  const pos = posicao(layout, lado, largura);
  const de = lado === "direita" ? dist : lado === "esquerda" ? -dist : 0;
  const sobe = lado === "centro" || lado === "embaixo" || layout.id !== "youtube" ? dist * 0.6 : 0;
  return (
    <div {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", ...pos, opacity: opacidade, transform: `translate(${(1 - e) * de}px, ${(1 - e) * sobe + x * 20}px) scale(${0.96 + 0.04 * e + soco})`, transformOrigin: lado === "direita" ? "100% 0%" : "0% 0%", filter: borrado }}>
      {children}
    </div>
  );
};

/** O canto de cada lado, dentro da margem do formato. */
export const posicao = (layout: Layout, lado: Lado, largura?: number): React.CSSProperties => {
  // `largura` é em px de desenho (multiplicada pela escala do formato); no celular, a coluna inteira
  const w = layout.id === "youtube" ? (largura ? Math.round(largura * layout.escala) : layout.coluna.width) : layout.coluna.width;
  const { margem } = layout;
  if (layout.id !== "youtube") {
    // no celular a pessoa ocupa o meio: as telas vão para a faixa de baixo, centradas, com o PÉ na margem
    // segura (ancorada pelo topo, a tela crescia para baixo e subia para o meio da pessoa)
    if (lado === "embaixo") return { left: margem.left, bottom: margem.bottom };
    return { left: (layout.width - w) / 2, bottom: margem.bottom, width: w };
  }
  // em pé no YouTube: tudo no painel ao lado da pessoa
  if (layout.painel) {
    const p = layout.painel;
    if (lado === "embaixo") return { left: p.left, bottom: margem.bottom };
    return { left: p.left + (p.width - Math.min(w, p.width)) / 2, top: p.top + 60, width: Math.min(w, p.width) };
  }
  if (lado === "direita") return { right: margem.right, top: layout.coluna.top, width: w };
  if (lado === "centro") return { left: (layout.width - w) / 2, top: layout.coluna.top, width: w };
  if (lado === "embaixo") return { left: margem.left, bottom: margem.bottom };
  return { left: margem.left, top: layout.coluna.top, width: w };
};

/** O tamanho de uma medida do YouTube no formato que renderiza. */
export const useEscala = () => {
  const layout = useLayout();
  // (CONTRATO_PEDIDOS 192) sem caixa em volta (a pessoa escolheu "Tela cheia" ou "Só palavras") a letra cresce
  const vezes = useAumento("escala");
  return (px: number) => Math.round(px * layout.escala * vezes);
};

/** O tom de um cartão: "escuro" (o da casa: a cor da marca bem escura, letra branca) ou "claro" (branco,
    letra escura: o cartão dos vídeos de vendas, que não pesa sobre a pessoa). É o campo `tom` das telas
    que usam o `Cartao` (destaque, lista, chips). */
export type TomDoCartao = "escuro" | "claro";
export const TomDoCartaoCtx = createContext<TomDoCartao>("escuro");
/** As cores de um cartão no tom dele. */
export const tonsDoCartao = (tom?: TomDoCartao, ficha?: EstiloDaConta | null) => {
  // o estilo do produto da conta vale por cima do tom (identidade.tsx, `useIdentidade`)
  const k = ficha?.cartao;
  if (k) {
    const fundo = k.fundo ?? c.light;
    const texto = k.texto ?? c.ink;
    return { claro: luminance(fundo) > 0.5, fundo, linha: k.linha ?? alpha(texto, 0.12), texto, apagado: alpha(texto, 0.34), suave: k.suave ?? mix(texto, fundo, 0.42), trilho: alpha(texto, 0.14), sombra: k.sombra as string | undefined, canto: k.canto };
  }
  return tom === "claro"
    ? { claro: true, fundo: c.light, linha: "#e3e3ea", texto: c.ink, apagado: alpha(c.ink, 0.34), suave: c.muted, trilho: "rgba(23,21,31,.14)", sombra: undefined as string | undefined, canto: undefined as number | "pilula" | undefined }
    : { claro: false, fundo: c.card, linha: c.cardLine, texto: c.cardText, apagado: c.cardMuted, suave: c.cardSoft, trilho: "rgba(255,255,255,.2)", sombra: undefined as string | undefined, canto: undefined as number | "pilula" | undefined };
};
/** (I1) O tom de um cartão: o que ele diz (`tom`); sem dizer, o do CHÃO no instante em que ele entra
    (`linha.cartaoClaroEm`): claro sobre uma tela clara ou no painel claro do YouTube em pé, o da casa
    (escuro) sobre a gravação. Uma regra só para toda tela que usa o `Cartao` (destaque, lista, chips). */
export const useTomDoCartao = (tom: TomDoCartao | undefined, em: number): TomDoCartao => {
  const linha = useLinha();
  return tom === "claro" || tom === "escuro" ? tom : linha?.cartaoClaroEm(em + 0.07) ? "claro" : "escuro";
};

/** As cores do cartão em que este componente está (a tela põe o tom com `TomDoCartaoCtx.Provider`). */
export const useTons = () => tonsDoCartao(useContext(TomDoCartaoCtx), useIdentidade());

/** O cartão da casa (escuro: a cor da marca bem escura; ou claro, pelo tom), com título opcional. */
export const Cartao: React.FC<{ titulo?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({ titulo, children, style }) => {
  const s = useEscala();
  const k = useTons();
  const ficha = useIdentidade();
  const visualPapel = useAparencia()?.visual === "papel";
  return (
    <div style={{ background: k.fundo, borderRadius: k.canto === undefined ? s(22) : s(cantoDa(ficha, 22)), padding: `${s(26)}px ${s(28)}px`, boxShadow: k.canto !== undefined || k.sombra ? (k.sombra ?? "none") : visualDaPeca() === "brilho" ? sombraComBrilho(s(100) / 100) : shadow, border: `1px solid ${k.linha}`, color: k.texto, fontFamily: fonts.text, display: "flex", flexDirection: "column", gap: s(16), ...(ficha?.escolhida ? { position: "relative" as const } : {}), ...desfoqueDoVidro(ficha), ...sombraDaLetraNua(ficha, s(100) / 100), ...style, ...(ficha?.cartao?.nu ? { padding: 0, border: 0 } : {}) }}>
      {ficha?.escolhida && <Fita u={s(100) / 130} />}
      {visualPapel && <span aria-hidden style={{ height: 0 }} />}
      {titulo && (
        <Pedaco id="titulo">
          <div style={{ fontFamily: fonts.display, fontWeight: ficha?.titulo?.peso ?? 800, fontSize: s(34), lineHeight: 1.12, letterSpacing: 0 }}>{titulo}</div>
        </Pedaco>
      )}
      {children}
    </div>
  );
};

/** O logo da conta num disco branco (como um avatar), ou nada quando a conta não tem logo. Toda tela que
    mostra a marca usa este: o mesmo arquivo no player do editor e no render. */
export const LogoDaMarca: React.FC<{ tamanho: number; style?: React.CSSProperties }> = ({ tamanho, style }) => {
  const src = logoDaMarca();
  if (!src) return null;
  return (
    <span data-logo-da-marca="1" style={{ width: tamanho, height: tamanho, borderRadius: 999, background: "#ffffff", display: "grid", placeItems: "center", overflow: "hidden", flex: "none", ...style }}>
      <Img src={src} style={{ width: "78%", height: "78%", objectFit: "contain", display: "block" }} />
    </span>
  );
};

export type IconeId = "numero" | "check" | "x" | "ponto" | "pergunta" | "alerta";

/** O selo de um item: número, check, x, ponto, pergunta ou alerta, na cor da marca (check verde, x vermelho). */
export const Selo: React.FC<{ icone: IconeId; n?: number; tamanho: number; aceso?: boolean; /** (192) sobre uma linha já na cor da marca */ naMarca?: boolean }> = ({ icone, n = 1, tamanho, aceso = true, naMarca = false }) => {
  const claro = useTons().claro;
  // (192) no visual escolhido: no papel um quadradinho à mão, no vidro um disco branco, na cor um disco escuro; em
  // "Só palavras", só o desenho, sem disco. O certo e o errado seguem verde e vermelho onde há disco
  const visual = useAparencia()?.visual;
  const deDizer = icone === "check" || icone === "x" || icone === "alerta";
  const nu = visual === "papel" || visual === "palavras";
  const fundo = naMarca ? c.onAccent : nu ? "transparent" : !aceso ? (claro ? "rgba(23,21,31,.10)" : "rgba(255,255,255,.14)") : icone === "check" ? c.good : icone === "x" || icone === "alerta" ? c.bad : visual === "vidro" ? "rgba(255,255,255,.92)" : visual === "cor" ? c.second : c.accent;
  const cor = naMarca ? c.accent : nu && aceso ? (icone === "check" ? c.good : deDizer ? c.bad : c.accent) : !aceso ? (claro ? "rgba(23,21,31,.45)" : "rgba(255,255,255,.55)") : deDizer ? "#ffffff" : visual === "cor" ? "#ffffff" : c.onAccent;
  const t = tamanho;
  const traco = Math.max(2, t * 0.11);
  const desenho =
    icone === "numero" ? (
      <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: t * 0.52, lineHeight: 1 }}>{n}</span>
    ) : icone === "check" ? (
      <svg width={t * 0.56} height={t * 0.56} viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke={cor} strokeWidth={traco * 1.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
    ) : icone === "x" ? (
      <svg width={t * 0.5} height={t * 0.5} viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke={cor} strokeWidth={traco * 1.6} strokeLinecap="round" /></svg>
    ) : icone === "pergunta" ? (
      <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: t * 0.6, lineHeight: 1 }}>?</span>
    ) : icone === "alerta" ? (
      <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: t * 0.6, lineHeight: 1 }}>!</span>
    ) : (
      <span style={{ width: t * 0.3, height: t * 0.3, borderRadius: 999, background: cor }} />
    );
  return (
    <span data-fundo-da-peca="" style={{ width: t, height: t, borderRadius: icone === "pergunta" ? t * 0.28 : visual === "papel" ? t * 0.22 : 999, ...(visual === "papel" ? { boxShadow: `inset 0 0 0 ${Math.max(2, t * 0.09)}px ${alpha(c.ink, aceso ? 1 : 0.3)}` } : visual === "palavras" ? { transform: "scale(1.35)" } : {}), background: fundo, color: cor, display: "grid", placeItems: "center", flex: "none" }}>
      {desenho}
    </span>
  );
};

/** Um item que acende quando é dito (`em`): antes, apagado (se `antecipar`) ou fora da tela. */
export const useItem = (em: number) => {
  const frame = useCurrentFrame();
  const at = F(em);
  const dito = frame >= at;
  const e = spr(frame, at, SPRINGS.pop);
  return { dito, e };
};

/** Uma tela que tem o nome no registro e ainda não tem desenho: o nome dela num cartão, para ninguém a
    confundir com uma tela pronta num quadro. (As pastas com `"vazia": true` no tela.json.) */
export const TelaVazia: React.FC<TelaBase & { id: string }> = ({ id, em, ate, lado = "centro" }) => {
  const s = useEscala();
  return (
    <Lugar em={em} ate={ate} lado={lado} largura={520}>
      <Cartao>
        <div data-tela-vazia={id} style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: s(30) }}>{id}</div>
        <div style={{ fontSize: s(20), color: c.cardSoft }}>tela ainda não desenhada</div>
      </Cartao>
    </Lugar>
  );
};

/* ---------- (peças, 2026-11-15) as peças de um cartão ----------

   Cada coisa que uma tela desenha DENTRO do cartão (o logo, o nome, o botão, o ícone do botão, a frase, um item
   de lista) vai num <Pedaco id="<caminho>">, e o tela.json dela declara a peça em `pedacos` (nome, tipo, o campo
   que ela mostra, o que o Remover escreve). O <Pedaco> marca a caixa (`data-pedaco="<cartão>:<caminho>"`: o player
   mede só as do cartão que o editor pede, parado) e aplica o que a pessoa mudou nela (`Cartao.pedacos`):

   - `apagado`: não desenha, e o lugar dela fecha (como um campo tirado); fica um marco sem tamanho no lugar
     (`data-apagado`), para o editor ainda achar a peça;
   - `troca` texto: o texto no lugar do que ela desenhava (a tela diz como, `texto`; sem isso, o texto puro, com a
     letra de onde está); imagem, ícone ou o logo da conta: a peça fica no lugar sem aparecer (a caixa não muda) e
     o novo é desenhado por cima, no tamanho dela (a tela pode dizer como, `imagem`/`icone`), entrando no `em` dela;
   - `dx`, `dy` (px do PAI da peça) e `tamanho` (%, em volta do centro): um transform, nada reflui;
   - (cores, 2026-11-18) `cor`, `fundo` e `fonte`: o MESMO caminho para toda tela. O <Pedaco> põe na caixa dele
     as variáveis `--pc-cor`, `--pc-fundo`, `--pc-fonte` (já resolvidas: `marca` vira a cor da marca; um valor
     que não é cor ou fonte cai fora) e uma regra escrita uma vez (`REGRA_DA_APARENCIA`) pinta tudo dentro dela:
     as letras e o traço/preenchimento dos SVG com a cor, a fonte em todo texto, e o fundo SÓ no elemento que a
     tela marca com `data-fundo-da-peca` (o disco ou a caixa atrás de um ícone). Sem nada disso no cartão, nem
     variável nem atributo: o cartão desenha como antes. Uma tela que desenha um disco atrás de um ícone marca o
     disco (também no `icone` da troca) e declara `"cores": ["cor", "fundo"]` no tela.json; um texto declara
     `"cores": ["cor"], "fonte": true`; uma peça de item de lista não declara nada (não tem chave);
   - (sombra, 2026-11-20) `sombra`: o mesmo caminho, uma variável a mais. O <Pedaco> põe `--pc-sombra` (já em CSS:
     `x y borrão cor` em px da escala do formato, o `s()` das telas, ou `none` para "nenhuma") e `data-pc-sombra`;
     a regra pinta a sombra das letras de tudo dentro dela com `!important`, que vence a sombra que a própria tela
     escreve no `style` (o Título tem uma): "nenhuma" TIRA a sombra da tela. Um valor que não é sombra cai fora (a
     da tela fica). Um texto com chave declara `"sombra": true` (todo texto que declara `"fonte": true`).
   - (forma, 2026-12-02) `forma: "circulo"`: o <Pedaco> põe `data-pc-forma` e a mesma regra corta em círculo a
     IMAGEM dentro da peça (`img`, `video`: cheia, o meio dela, como o "Por cima" redondo), nunca a caixa: o anel do
     logo, a placa e o disco das iniciais ficam inteiros, e nada reflui. Uma imagem que a tela desenha como figura
     (o logo do fechamento) declara `"forma": true`; uma peça trocada por imagem ou pelo logo leva sem declarar.

   Regras de quem escreve uma tela: o <Pedaco> vai FORA da animação própria da peça (o salto do logo, o respiro
   do botão), para a caixa medida ser a dela parada e o movimento andar junto com toda animação; `style` é o
   papel dele no layout de quem o contém (o `flex: "none"` que a peça tinha), para nada mudar num cartão sem peça
   mudada. Um item de lista leva o índice no caminho (`linhas.${i}`); ele nunca tem chave em `pedacos` (o índice
   muda quando a lista muda): só o campo dele se troca, e o item inteiro se remove. */

/** A chave de `Cartao.pedacos` (o contrato: `PEDACO_CHAVE`); um caminho com índice nunca tem uma. */
const PEDACO_CHAVE = /^@?[a-z]\w{0,39}(\.@?[a-z]\w{0,39}){0,3}$/;

/** O que a pessoa mudou nesta peça do cartão em que a tela está, ou nada. */
export const usePedaco = (caminho: string): PedacoDoCartao | null => {
  const bloco = useBloco();
  const p = PEDACO_CHAVE.test(caminho) ? bloco?.pedacos?.[caminho] : undefined;
  return p && typeof p === "object" ? p : null;
};

/** A troca que muda o que a peça É (imagem, ícone, logo), não só o texto: com ela uma frase falada não entra palavra a palavra. */
export const trocaQueNaoETexto = (p: PedacoDoCartao | null) => !!p?.troca && p.troca.tipo !== "texto";

const numero = (v: unknown, padrao: number) => (typeof v === "number" && Number.isFinite(v) ? v : padrao);

/** O contrato (`COR_SEGURA`): nada que leia outra coisa (`url(`, `var(`…) entra numa cor. */
const COR_SEGURA = /^(?!.*(url|image|image-set|element|var|env|attr|expression)\s*\()[#A-Za-z0-9(),.%\s/_+-]{1,300}$/i;

/** (cores) A cor de uma peça como CSS: `marca`/`marca2` as da conta; `cor:<nome>` (um vídeo não tem paleta), um texto
    que não é cor ou um valor que o navegador não pinta = null (a peça fica com a cor da tela: descartada, nunca recusada). */
export const corDaPeca = (valor: unknown): string | null => {
  if (typeof valor !== "string" || !valor.trim()) return null;
  if (valor === "marca") return c.accent;
  if (valor === "marca2") return c.second;
  if (valor.startsWith("cor:") || !COR_SEGURA.test(valor)) return null;
  if (typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("color", valor)) return null;
  return valor.trim();
};

/** (cores) A família de uma fonte do contrato (`marca` = a da conta; sem uma, a da casa para a marca), carregada no
    primeiro uso; null para um nome fora da lista. */
export const fonteDaPeca = (valor: unknown): string | null => {
  const familia = valor === "marca" ? fonts.brand : fonteDaMarca(valor);
  return familia ? `"${familia}", sans-serif` : null;
};

/** (sombra, 2026-11-20) Os limites do contrato (`LIMITES_DE_SLIDE`): x e y de uma `Sombra`, e o borrão dela. */
const SOMBRA_XY: readonly [number, number] = [-2000, 2000];
const SOMBRA_BORRAO: readonly [number, number] = [0, 2000];

/** (sombra, 2026-11-20) A sombra de um texto como CSS: `none` para "nenhuma"; `x y borrão cor`, cada px na escala do
    formato (`s`: o mesmo valor lê igual no Reels e no YouTube); null para o que não é uma `Sombra` do contrato (só
    x, y, borrao e cor, dentro dos limites; uma cor que o navegador não pinta; um `espalhar`, que é de uma forma):
    descartada, nunca recusada, e a peça fica com a sombra da tela. Nunca uma variável que o CSS não lê: uma assim
    deixaria a peça HERDAR a sombra da tela, nunca tirá-la. */
export const sombraDaPeca = (valor: unknown, s: (px: number) => number): string | null => {
  if (valor === "nenhuma") return "none";
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return null;
  const v = valor as Record<string, unknown>;
  const chaves = Object.keys(v);
  if (chaves.length !== 4 || !["x", "y", "borrao", "cor"].every(k => chaves.includes(k))) return null;
  const px = (k: string, [menor, maior]: readonly [number, number]) => {
    const n = v[k];
    return typeof n === "number" && Number.isFinite(n) && n >= menor && n <= maior ? n : null;
  };
  const x = px("x", SOMBRA_XY);
  const y = px("y", SOMBRA_XY);
  const borrao = px("borrao", SOMBRA_BORRAO);
  const cor = corDaPeca(v.cor);
  if (x === null || y === null || borrao === null || !cor) return null;
  return `${s(x)}px ${s(y)}px ${s(borrao)}px ${cor}`;
};

/** (cores) A regra que pinta o que está dentro de uma peça com cor, fundo, fonte, (sombra) sombra ou (forma) forma (o bloco acima). */
const REGRA_DA_APARENCIA = [
  "[data-pc-cor],[data-pc-cor] *{color:var(--pc-cor)!important;-webkit-text-fill-color:var(--pc-cor)!important}",
  '[data-pc-cor] svg[stroke]:not([stroke="none"]),[data-pc-cor] svg [stroke]:not([stroke="none"]){stroke:var(--pc-cor)!important}',
  '[data-pc-cor] svg [fill]:not([fill="none"]){fill:var(--pc-cor)!important}',
  "[data-pc-fundo][data-fundo-da-peca],[data-pc-fundo] [data-fundo-da-peca]{background:var(--pc-fundo)!important}",
  "[data-pc-fonte],[data-pc-fonte] *{font-family:var(--pc-fonte)!important}",
  "[data-pc-sombra],[data-pc-sombra] *{text-shadow:var(--pc-sombra)!important}",
  "[data-pc-forma] img,[data-pc-forma] video{object-fit:cover!important;clip-path:circle(closest-side)!important}",
].join("");

/** (cores) O que a peça pinta: os atributos e as variáveis da caixa dela, ou null quando não muda nada. Uma imagem, um ícone
    ou o logo POR CIMA dela não muda de cor (uma imagem é como é). `s`: a escala do formato (a sombra). */
const aparenciaDe = (p: PedacoDoCartao, s: (px: number) => number) => {
  if (p.troca?.tipo === "imagem" || p.troca?.tipo === "logo") return null;
  const cor = corDaPeca(p.cor);
  const fundo = corDaPeca(p.fundo);
  const fonte = fonteDaPeca(p.fonte);
  const sombra = sombraDaPeca(p.sombra, s);
  if (!cor && !fundo && !fonte && !sombra) return null;
  return {
    atributos: { ...(cor ? { "data-pc-cor": "" } : {}), ...(fundo ? { "data-pc-fundo": "" } : {}), ...(fonte ? { "data-pc-fonte": "" } : {}), ...(sombra ? { "data-pc-sombra": "" } : {}) },
    variaveis: { ...(cor ? { "--pc-cor": cor } : {}), ...(fundo ? { "--pc-fundo": fundo } : {}), ...(fonte ? { "--pc-fonte": fonte } : {}), ...(sombra ? { "--pc-sombra": sombra } : {}) } as React.CSSProperties,
  };
};

/** O logo da conta no lugar de uma peça: o arquivo, ou um disco na cor da marca com as iniciais. */
const LogoNoLugar: React.FC = () => {
  const marca = useContext(MarcaCtx);
  const nome = (typeof marca?.nome === "string" && marca.nome.trim()) || MARCA.nome;
  const logo = logoDaMarca();
  return logo ? (
    <Img src={logo} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
  ) : (
    // (sem logo: o disco com as iniciais, num SVG que cresce com a caixa da peça)
    <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%", display: "block" }}>
      <circle cx={50} cy={50} r={50} fill={c.accent} />
      <text x={50} y={50} textAnchor="middle" dominantBaseline="central" fill={c.onAccent} style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 40 }}>
        {initials(nome)}
      </text>
    </svg>
  );
};

export type PedacoProps = {
  /** o caminho da peça no cartão, como o tela.json declara (`@logo`, `botao.@icone`, `frase`, `linhas.2`) */
  id: string;
  /** o segundo (do vídeo) em que a peça entra, quando não é com o cartão: o que a troca põe entra aí */
  em?: number;
  /** o elemento que envolve (`span` dentro de uma linha de texto) */
  como?: "div" | "span";
  /** o papel da peça no layout de quem a contém (o que ela tinha: `flex: "none"`, `alignSelf`…) */
  style?: React.CSSProperties;
  /** como a tela desenha um texto trocado (a letra que cai, a pílula); sem isso, o texto puro */
  texto?: (texto: string) => React.ReactNode;
  /** como a tela desenha uma imagem no lugar desta (o logo: a mesma moldura); sem isso, por cima, no tamanho dela */
  imagem?: (src: string) => React.ReactNode;
  /** como a tela desenha outro ícone no lugar deste (a mesma cor e o mesmo traço); sem isso, por cima */
  icone?: (nome: string) => React.ReactNode;
  children?: React.ReactNode;
};

/** Uma peça do cartão: marca a caixa dela e aplica o que a pessoa mudou nela (o bloco acima). */
export const Pedaco: React.FC<PedacoProps> = ({ id, em, como = "div", style, texto, imagem, icone, children }) => {
  const bloco = useBloco();
  const p = usePedaco(id);
  const frame = useCurrentFrame();
  const arquivo = useArquivo();
  // (sombra) a escala do formato, antes de qualquer saída (é um hook)
  const escala = useEscala();
  const El = como;
  const marca = bloco ? { "data-pedaco": `${bloco.id}:${id}` } : {};
  if (!p) return <El {...marca} style={style}>{children}</El>;
  // apagada: o lugar fecha; o marco sem tamanho (fora do fluxo) deixa o editor achar a peça
  if (p.apagado === true) return <span {...marca} data-apagado="1" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }} />;
  const t = Math.min(400, Math.max(10, numero(p.tamanho, 100))) / 100;
  const dx = numero(p.dx, 0);
  const dy = numero(p.dy, 0);
  const aparencia = aparenciaDe(p, escala);
  const move = {
    ...(dx !== 0 || dy !== 0 || t !== 1 ? { transform: `translate(${dx}px, ${dy}px)${t !== 1 ? ` scale(${t})` : ""}` } : {}),
    ...aparencia?.variaveis,
  };
  // (forma) a imagem dentro dela em círculo: um atributo, a mesma regra (vale também sobre uma troca por imagem ou logo)
  const forma = p.forma === "circulo";
  const pinta = { ...(aparencia ? aparencia.atributos : {}), ...(forma ? { "data-pc-forma": "" } : {}) };
  const regra = aparencia || forma ? <style>{REGRA_DA_APARENCIA}</style> : null;
  const troca = p.troca && typeof p.troca === "object" ? p.troca : null;
  let dentro: React.ReactNode = children;
  let porCima: React.ReactNode = null;
  if (troca?.tipo === "texto" && typeof troca.texto === "string") dentro = texto ? texto(troca.texto) : troca.texto;
  else if (troca?.tipo === "imagem" && typeof troca.midia === "string") {
    const src = arquivo(troca.midia);
    if (imagem && src) dentro = imagem(src);
    else if (src) porCima = <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />;
  } else if (troca?.tipo === "icone" && typeof troca.nome === "string") {
    if (icone) dentro = icone(troca.nome);
    else porCima = <Icone nome={troca.nome} tamanho={24} style={{ width: "100%", height: "100%" }} />;
  } else if (troca?.tipo === "logo") porCima = <LogoNoLugar />;
  if (!porCima)
    return (
      <El {...marca} {...pinta} style={{ ...style, ...move }}>
        {regra}
        {dentro}
      </El>
    );
  // o novo por cima, no tamanho da peça (que fica no lugar sem aparecer), entrando no momento dela
  const at = F(em ?? bloco?.em ?? 0);
  const e = spr(frame, at, SPRINGS.pop);
  return (
    <El {...marca} {...pinta} style={{ ...style, ...move, position: style?.position ?? "relative" }}>
      {regra}
      <span style={{ display: "contents", visibility: "hidden" }}>{dentro}</span>
      <span data-troca={troca!.tipo} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", visibility: "visible", opacity: frame < at ? 0 : fadeIn(e), transform: `scale(${0.7 + 0.3 * Math.min(1, e)})` }}>
        {porCima}
      </span>
    </El>
  );
};
