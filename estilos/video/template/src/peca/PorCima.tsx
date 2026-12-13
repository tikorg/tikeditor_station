import { AbsoluteFill, getRemotionEnvironment, Img, Sequence, useCurrentFrame } from "remotion";
import { VideoDaMidia } from "./cor";
import { FPS, useLayout } from "../theme";
import { ESCONDIDO, marcaDaCaixa, useEnderecoFixo, useLeva, useLinha, usePremontando } from "./contexto";
import { ChaoDaMarca } from "../telas/lamina/cheia";
import { Shutter } from "../take";
import { borraoDoPlano, caixaDaSobreEm, emViagem, escalaDoPlano, FILTRO, PASSAGEM, sementeDe, sobreNoQuadro, type Linha, type SobreNaLinha } from "./linha";
import { slideTamanhoDaPeca } from "./slide_desenho";
import { ChaoDoSlide, SlideHtml } from "./Slide";
import { Escurecido } from "./Escurecer";
import { erroDoEscuro } from "./escuro";
import { eSeloSolto, quadrosDaSobre, sobreDoFfmpeg, type Parada } from "./camadas";
import { NoLado } from "./NoLado";
import { PassaSobre, temPassagemDaPeca } from "./passa";
import { LuzDoBloco } from "./luz_do_bloco";

/* "Por cima": uma imagem, um vídeo ou um slide de uma peça de slides, no tempo dele (o som da gravação
   continua por baixo). Uma que enche o quadro é a imagem de apoio de sempre: entra e sai por corte,
   empurrando a gravação ou esmaecendo, e uma foto se aproxima devagar. Uma menor fica onde o documento
   diz (x, y, tamanho), sobre o vídeo escurecido; uma `solta` (o logo da marca, um selo) fica ali sem
   escurecer nada: o vídeo continua em volta dela. */

const F = (s: number) => Math.round(s * FPS);

/* (2026-11-20, CONTRATO_PEDIDOS 96, a tela dividida) A beira da imagem que encontra o vídeo: a de baixo numa
   imagem na metade de cima do quadro, a de cima numa da metade de baixo. `degrade`: ela some num degradê ali;
   `rasgada`: papel rasgado ali, com a tira do papel aparecendo atrás. O rasgo é o mesmo em todo quadro (a
   semente é o id do bloco). */
const RASGO_PONTOS = 28;
const RASGO_FUNDO = 2.4; // % da altura da caixa: quanto o rasgo entra
const PAPEL = "#f4efe6";
const rasgo = (semente: number, embaixo: boolean, recuo: number) => {
  let h = semente % 233280;
  const pts: string[] = [];
  for (let i = 0; i <= RASGO_PONTOS; i++) {
    h = (h * 9301 + 49297) % 233280;
    const d = recuo + (h / 233280) * RASGO_FUNDO;
    pts.push(`${((i / RASGO_PONTOS) * 100).toFixed(2)}% ${(embaixo ? 100 - d : d).toFixed(2)}%`);
  }
  return `polygon(${(embaixo ? ["0 0", "100% 0", ...pts.reverse()] : [...pts, "100% 100%", "0 100%"]).join(", ")})`;
};
/** (2026-11-21, o reel de um editor humano medido: "ainda tem uma linha visível") Quanto da altura do QUADRO a imagem
    passa da emenda, por cima da gravação, sumindo: ela fica inteira até a emenda (cobre a beira reta da gravação) e
    some dali em diante, como no reel medido (~9% da altura). A sombra é leve e fica do lado da gravação. */
export const SANGRA_DA_EMENDA = 0.09;
export const SOMBRA_DA_EMENDA = 0.12;
/** (2026-11-27, o caminho rápido do render) Um degradê de alfa como paradas em px do ALTO da caixa (camadas.ts,
    `Parada`): as % de um `linear-gradient` "to bottom" ou "to top" numa caixa de `altura` px. */
const paradasEmPx = (porcento: [number, number][], altura: number, descendo: boolean): Parada[] =>
  descendo ? porcento.map(([p, a]) => [(p / 100) * altura, a]) : porcento.map(([p, a]): Parada => [altura - (p / 100) * altura, a]).reverse();
type Borda = {
  imagem: React.CSSProperties; papel: React.CSSProperties | null; sombra: React.CSSProperties | null; sangra: number; embaixo: boolean;
  /** (o caminho rápido) o alfa da imagem que sangra (px do alto da caixa esticada) e a sombra da emenda (a caixa dela e o alfa) */
  mascara?: Parada[];
  sombraDaEmenda?: { top: number; height: number; paradas: Parada[] };
};
const SEM_BORDA: Borda = { imagem: {}, papel: null, sombra: null, sangra: 0, embaixo: true };
const bordaDe = (s: SobreNaLinha, top: number, height: number, H: number): Borda => {
  if (!s.borda) return SEM_BORDA;
  const embaixo = top + height / 2 <= H / 2;
  if (s.borda === "degrade") {
    const sangra = SANGRA_DA_EMENDA * H;
    // a emenda em % da caixa esticada; dali ao fim a imagem some numa curva macia
    const e = (height / (height + sangra)) * 100;
    const em = (f: number) => (e + (100 - e) * f).toFixed(2);
    const g = `linear-gradient(${embaixo ? "to bottom" : "to top"}, #000 ${em(0.04)}%, rgba(0,0,0,.78) ${em(0.28)}%, rgba(0,0,0,.42) ${em(0.55)}%, rgba(0,0,0,.14) ${em(0.8)}%, transparent 100%)`;
    const a = SOMBRA_DA_EMENDA * H;
    const emenda = embaixo ? top + height : top;
    return {
      imagem: { WebkitMaskImage: g, maskImage: g },
      papel: null,
      sombra: { top: embaixo ? emenda : emenda - a, height: a, background: `linear-gradient(${embaixo ? "to bottom" : "to top"}, rgba(0,0,0,.38) 0%, rgba(0,0,0,.2) 45%, transparent 100%)` },
      sangra,
      embaixo,
      // (as mesmas paradas dos dois degradês acima, em números)
      mascara: paradasEmPx([[Number(em(0.04)), 1], [Number(em(0.28)), 0.78], [Number(em(0.55)), 0.42], [Number(em(0.8)), 0.14], [100, 0]], height + sangra, embaixo),
      sombraDaEmenda: { top: embaixo ? emenda : emenda - a, height: a, paradas: paradasEmPx([[0, 0.38], [45, 0.2], [100, 0]], a, embaixo) },
    };
  }
  const semente = sementeDe(s.id);
  return { imagem: { clipPath: rasgo(semente, embaixo, 1.2) }, papel: { clipPath: rasgo(semente + 7, embaixo, 0), background: PAPEL }, sombra: null, sangra: 0, embaixo };
};

const Conteudo: React.FC<{ s: SobreNaLinha; cobrir?: boolean; sangra?: { px: number; embaixo: boolean } }> = ({ s, cobrir, sangra }) => {
  const linha = useLinha()!;
  // (2026-11-19) o endereço com que montou (antes de qualquer saída: é um hook)
  const src = useEnderecoFixo(s.desenho ? undefined : s.arquivo);
  if (s.desenho) {
    const { largura: w, altura: h } = slideTamanhoDaPeca(s.desenho.peca)!;
    const k = s.caixa.height / h;
    const desenho = (
      <div style={{ width: w, height: h, transform: `scale(${k.toFixed(6)})`, transformOrigin: "0 0" }}>
        <SlideHtml peca={s.desenho.peca} slide={s.desenho.slide} midias={linha.midias} semFundo={!!sangra} />
      </div>
    );
    if (!sangra) return desenho;
    // (2026-11-27) na emenda da tela dividida o slide sangra como um vídeo: o chão dele na caixa inteira, que passa
    // da emenda e some no degradê; o desenho no lugar de sempre (no alto da caixa, ou embaixo da sangria), no meio
    // da largura quando é mais estreito que ela
    const largura = s.caixa.width ?? w * k;
    return (
      <div style={{ position: "absolute", inset: 0 }}>
        <ChaoDoSlide peca={s.desenho.peca} slide={s.desenho.slide} midias={linha.midias} />
        <div style={{ position: "absolute", left: Math.max(0, (largura - w * k) / 2), top: sangra.embaixo ? 0 : sangra.px }}>{desenho}</div>
      </div>
    );
  }
  if (!src) return null;
  // sem a proporção do arquivo, a altura manda e a largura é a dele (o centro continua em x)
  const estilo: React.CSSProperties = s.caixa.width === null ? { height: "100%", width: "auto", maxWidth: "none", display: "block" } : { width: "100%", height: "100%", maxWidth: "none", display: "block", objectFit: cobrir ? "cover" : "fill" };
  return s.arquivo!.tipo === "imagem" ? <Img src={src} style={estilo} /> : <VideoDaMidia midia={s.arquivo} src={src} muted trimBefore={F(s.inicio)} pauseWhenBuffering style={estilo} />;
};

/** A sobreposta no instante: onde está no deslize, quanto aparece, quão perto. Lê o próprio quadro: dentro
    do borrão de uma `viagem` cada amostra está num ponto do deslize. */
const Movida: React.FC<{ s: SobreNaLinha }> = ({ s }) => {
  const layout = useLayout();
  const premontando = usePremontando();
  const t = (F(s.em) + useCurrentFrame()) / FPS;
  const { x, opacidade } = sobreNoQuadro(s, t);
  const escala = escalaDoPlano(s, t);
  // (2026-11-25) o soco mais forte que o de sempre chega borrado
  const borrao = borraoDoPlano(s, t) * layout.width;
  const eixo = useLinha()!.eixoEm(t) === "y" ? "Y" : "X";
  const passa: React.CSSProperties = { transform: x ? `translate${eixo}(${(x * 100).toFixed(3)}%)` : undefined, opacity: opacidade };
  // (CONTRATO_PEDIDOS 84) a caixa no instante: parada, no caminho do movimento, ou no lugar novo
  const agora = caixaDaSobreEm(s, t, layout);
  const marca = premontando ? {} : marcaDaCaixa(s.id, 1, { x: agora.x, y: agora.y });
  /* (K7) A foto que VOA para a tela cheia que chega (`campos.leva` do cartão, linha.ts): do começo do voo em
     diante a foto não é desenhada aqui (quem aparece é a caixa de Levados.tsx) e o que fica no lugar dela
     é o chão claro da casa, o mesmo da tela que chega (no filme de onde vem a câmera ia de uma estação à
     outra sobre o mesmo chão). O chão fica PARADO: é liso, e deslizando com o borrão da viagem a emenda
     dele com a tela que chega deixava ver o fundo, uma risca escura de alto a baixo. A imagem fica na página, sem aparecer, até o voo pousar: é a caixa PARADA
     dela que o voo mede (`data-tela-do-item`: o que enche o quadro e desliza; a imagem cresce dentro). */
  const voa = useLeva().daSobre(s.id, F(s.em) + useCurrentFrame());
  const partiu = !!voa?.fora;
  const passou = t >= s.ate + (s.levada ? PASSAGEM.viagem : 0) + (s.fica ?? 0);
  const { caixa } = agora;
  // um círculo: a menor medida da caixa, do meio dela (a pessoa num canto, o rosto do clone)
  const circulo = s.forma === "circulo";
  const lado = Math.min(caixa.width ?? caixa.height, caixa.height);
  const forma: React.CSSProperties = circulo
    ? { left: caixa.left + ((caixa.width ?? lado) - lado) / 2, top: caixa.top + (caixa.height - lado) / 2, width: lado, height: lado, borderRadius: "50%" }
    : { left: caixa.left, top: caixa.top, width: caixa.width ?? undefined, height: caixa.height, transform: caixa.width === null ? "translateX(-50%)" : undefined, borderRadius: s.cobre || s.solta ? 0 : 8 * layout.escala };
  // dentro do círculo o arquivo cobre (o meio dele), em vez de esticar
  const dentro: React.CSSProperties | undefined = circulo && caixa.width !== null ? { position: "absolute", left: (lado - caixa.width) / 2, top: (lado - caixa.height) / 2, width: caixa.width, height: caixa.height } : undefined;
  // (CONTRATO_PEDIDOS 96) com `largura` a caixa tem a largura dita e a imagem a cobre; a beira dela (`borda`)
  const cobreACaixa = s.largura !== undefined;
  const borda = circulo ? SEM_BORDA : bordaDe(s, caixa.top, caixa.height, layout.height);
  return (
    <>
    {/* (2026-11-19, CONTRATO_PEDIDOS 84) a sobreposta que vai pra outro lugar: as duas caixas dela, de onde sai e onde
        pousa, medidas como qualquer bloco (`<id>@inicio`, `<id>@destino`) e nunca desenhadas: o editor põe nelas as
        alças de cada lugar, em qualquer instante */}
    {s.vai && !premontando && (
      <AbsoluteFill style={{ visibility: "hidden", pointerEvents: "none" }}>
        {([["inicio", s.caixa, { x: s.x, y: s.y }], ["destino", s.vai.caixa, { x: s.vai.x, y: s.vai.y }]] as const).map(([lugar, c, centro]) => (
          <div
            key={lugar}
            {...marcaDaCaixa(`${s.id}@${lugar}`, 1, centro)}
            style={{ position: "absolute", left: c.left, top: c.top, width: c.width ?? c.height, height: c.height, transform: c.width === null ? "translateX(-50%)" : undefined }}
          />
        ))}
      </AbsoluteFill>
    )}
    {partiu && !passou && (
      <AbsoluteFill>
        <ChaoDaMarca />
      </AbsoluteFill>
    )}
    {/* (CONTRATO_PEDIDOS 153) a que `escurece` não tem fundo escuro: o vídeo embaixo escurece e desfoca (Peca.tsx) */}
    <AbsoluteFill {...(voa ? { "data-tela-do-item": s.id } : null)} style={{ background: partiu ? undefined : s.cobre ? "#000" : s.solta || s.escurece === true ? undefined : "rgba(16,14,19,.9)", ...passa, ...(voa && passou ? { visibility: "hidden" } : null) }}>
      <AbsoluteFill style={escala === 1 && !borrao ? undefined : { ...(escala === 1 ? null : { transform: `scale(${escala.toFixed(5)})` }), ...(borrao ? { filter: `blur(${(borrao / escala).toFixed(1)}px)` } : null) }}>
        <NoLado aoLado={s.aoLado} em={s.em} x={agora.x} y={agora.y} t={t}>
        {borda.papel && <div style={{ position: "absolute", ...forma, ...borda.papel }} />}
        {/* a sombra fica POR BAIXO da imagem que sangra: escurece só o alto da gravação */}
        {borda.sombra && <div data-sombra-da-emenda style={{ position: "absolute", left: caixa.left, width: caixa.width ?? undefined, pointerEvents: "none", ...borda.sombra }} />}
        <div {...marca} data-forma={s.forma ?? "retangulo"} style={{ position: "absolute", overflow: borda.sangra ? "visible" : "hidden", filter: s.filtro ? FILTRO[s.filtro] : undefined, ...forma, ...(borda.sangra ? null : borda.imagem) }}>
          {borda.sangra ? (
            // a caixa medida (as alças do editor) é a de sempre; a imagem é desenhada mais alta, passando da emenda
            <div data-sangra-da-emenda style={{ position: "absolute", left: 0, width: "100%", top: borda.embaixo ? 0 : -borda.sangra, height: caixa.height + borda.sangra, overflow: "hidden", ...borda.imagem }}>
              <Conteudo s={s} cobrir={cobreACaixa} sangra={{ px: borda.sangra, embaixo: borda.embaixo }} />
            </div>
          ) : dentro ? (
            <div style={dentro}>
              <Conteudo s={s} />
            </div>
          ) : voa ? (
            <div {...voa.marca} style={{ width: "100%", height: "100%", ...(partiu ? ESCONDIDO : null) }}>
              <Conteudo s={s} cobrir />
            </div>
          ) : (
            <Conteudo s={s} cobrir={cobreACaixa} />
          )}
          {s.escuro && !erroDoEscuro(s.escuro) && <Escurecido escuro={s.escuro} />}
        </div>
        </NoLado>
      </AbsoluteFill>
    </AbsoluteFill>
    </>
  );
};

const Sobre: React.FC<{ s: SobreNaLinha }> = ({ s }) => {
  const t = (F(s.em) + useCurrentFrame()) / FPS;
  // (2026-12-07, CONTRATO_PEDIDOS 152) a passagem que nasce da peça, em volta da imagem; sem ela, o de sempre
  const passa = temPassagemDaPeca(s);
  // o borrão de movimento só existe no render (várias amostras por quadro); o player desliza limpo
  const corpo = !getRemotionEnvironment().isPlayer && emViagem(s, t) ? (
    <Shutter>
      {passa ? (
        <PassaSobre s={s}>
          <Movida s={s} />
        </PassaSobre>
      ) : (
        <Movida s={s} />
      )}
    </Shutter>
  ) : passa ? (
    <PassaSobre s={s}>
      <Movida s={s} />
    </PassaSobre>
  ) : (
    <Movida s={s} />
  );
  // (CONTRATO_PEDIDOS 150) o bloco que se desfaz em pontinhos e a luz que apaga, por fora do borrão: luz_do_bloco.tsx
  return <LuzDoBloco b={s} quadro0={F(s.em)}>{corpo}</LuzDoBloco>;
};

/** `escurecem` (CONTRATO_PEDIDOS 153): só as que escurecem o vídeo embaixo, desenhadas FORA do desfoque
    (Peca.tsx); sem ele, só as outras. */
export const PorCima: React.FC<{ soltas?: boolean; semVideos?: boolean; escurecem?: boolean }> = ({ soltas = false, semVideos = false, escurecem = false }) => {
  const linha = useLinha()!;
  const premontar = getRemotionEnvironment().isPlayer ? FPS : 0;
  // (o caminho rápido do render: `semVideos`) um vídeo por cima é desenhado pelo ffmpeg, por baixo dos cartões
  return (
    <>
      {linha.sobre.filter(s => eSeloSolto(s) === soltas && (s.escurece === true) === escurecem && !(semVideos && sobreDoFfmpeg(s))).map(s => (
        // (K7: a imagem de onde uma foto voa fica na página até o voo pousar, 3 quadros depois da viagem)
        // (152) e até a saída que nasce da peça acabar (`linha.saidasDaPeca`: depois do `ate`)
        <Sequence key={s.id} from={F(s.em)} durationInFrames={Math.max(quadrosDaSobre(s), ...linha.levas.filter(l => l.deSobre && l.cartao === s.id).map(l => F(l.em) + F(l.dura) - F(s.em)), linha.saidasDaPeca[`sobre:${s.id}`] ? F(linha.saidasDaPeca[`sobre:${s.id}`]!.ate) - F(s.em) : 0)} premountFor={premontar} name={`por cima · ${s.desenho ? s.desenho.peca.id : s.midia}`}>
          <Sobre s={s} />
        </Sequence>
      ))}
    </>
  );
};

/* ---------- o caminho rápido do render ---------- */

/** (2026-11-27, `container/render/remotion.mjs`, "FAST PATH") Uma sobreposta de VÍDEO num quadro, como o ffmpeg a
    desenha por baixo dos cartões: em números, o que `Movida` (acima) desenha. Só para as que `foraDoCaminhoRapido`
    (camadas.ts) deixa passar. */
export type DesenhoDaSobre = {
  /** o bloco e a mídia */
  s: string;
  m: string;
  /** o segundo do arquivo neste quadro (o quadro dele mais perto, como o `trimBefore` do <OffthreadVideo>) */
  t: number;
  /** o pedaço do ARQUIVO desenhado: [x0, y0, x1, y1] em frações dele */
  c: [number, number, number, number];
  /** onde esse pedaço cai no quadro: [x, y, largura, altura] em px */
  b: [number, number, number, number];
  /** a opacidade do bloco inteiro */
  o: number;
};

/** O que não muda numa sobreposta de vídeo parada: o filtro, o alfa da caixa da imagem (as paradas de cima a baixo,
    em px do alto dela; o canto redondo, em px) e, por baixo da imagem, o fundo do bloco e a sombra da emenda (cada um
    uma caixa do quadro, em px, de uma cor com um alfa, ou com as paradas do alfa de cima a baixo). */
export type FixoDaSobre = {
  /** o filtro como o CSS que a página desenha (`FILTRO`): o render faz as mesmas contas */
  f?: string;
  k?: Parada[];
  r?: number;
  baixo: { x: number; y: number; l: number; a: number; cor: string; alfa?: number; k?: Parada[] }[];
};

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** A caixa em que a imagem da sobreposta é desenhada, parada (px do quadro): a caixa dela, ou a caixa esticada da imagem que sangra na emenda. */
const caixaDaImagem = (caixa: SobreNaLinha["caixa"], borda: Borda) => ({
  left: caixa.left,
  top: caixa.top - (borda.sangra && !borda.embaixo ? borda.sangra : 0),
  width: caixa.width ?? 0,
  height: caixa.height + borda.sangra,
});

/** Os vídeos por cima no quadro `q`, de baixo para cima (a ordem de `PorCima`: as de baixo dos cartões, depois os selos soltos). */
export const sobresDoQuadro = (linha: Linha, q: number): DesenhoDaSobre[] => {
  const L = linha.layout;
  const t = q / FPS;
  return [...linha.sobre.filter(s => !eSeloSolto(s)), ...linha.sobre.filter(eSeloSolto)]
    .filter(s => sobreDoFfmpeg(s) && q >= F(s.em) && q < F(s.em) + quadrosDaSobre(s))
    .map(s => {
      const m = s.arquivo!;
      const { x, opacidade } = sobreNoQuadro(s, t);
      const escala = escalaDoPlano(s, t);
      const { caixa } = caixaDaSobreEm(s, t, L);
      const img = caixaDaImagem(caixa, bordaDe(s, caixa.top, caixa.height, L.height));
      // a imagem cobre a caixa (`largura`) ou a enche (a caixa tem a proporção dela); o meio do arquivo fica à vista
      const k = s.largura !== undefined ? Math.max(img.width / m.largura!, img.height / m.altura!) : 0;
      const fx = k ? (1 - img.width / (m.largura! * k)) / 2 : 0;
      const fy = k ? (1 - img.height / (m.altura! * k)) / 2 : 0;
      // o plano cresce do meio do quadro; o bloco inteiro desliza (`x` em larguras, ou em alturas numa descida)
      const [dx, dy] = linha.eixoEm(t) === "y" ? [0, x * L.height] : [x * L.width, 0];
      const em = (p: number, c: number) => c + escala * (p - c);
      return {
        s: s.id,
        m: s.midia!,
        t: Math.round(((F(s.inicio) + q - F(s.em)) / FPS) * 1e5) / 1e5,
        c: [r3(fx), r3(fy), r3(1 - fx), r3(1 - fy)],
        b: [r3(em(img.left, L.width / 2) + dx), r3(em(img.top, L.height / 2) + dy), r3(escala * img.width), r3(escala * img.height)],
        o: r3(opacidade),
      };
    });
};

/** O que não muda em cada vídeo por cima da peça, pelo id (o que `Movida` desenha em volta e por baixo da imagem). */
export const fixosDasSobres = (linha: Linha): Record<string, FixoDaSobre> => {
  const L = linha.layout;
  return Object.fromEntries(
    linha.sobre.filter(sobreDoFfmpeg).map(s => {
      const borda = bordaDe(s, s.caixa.top, s.caixa.height, L.height);
      // o fundo do bloco (Movida: preto atrás da que enche o quadro, o escuro atrás da que não é solta)
      const fundo = s.cobre ? [{ x: 0, y: 0, l: L.width, a: L.height, cor: "#000000" }] : s.solta ? [] : [{ x: 0, y: 0, l: L.width, a: L.height, cor: "#100e13", alfa: 0.9 }];
      const sombra = borda.sombraDaEmenda ? [{ x: s.caixa.left, y: borda.sombraDaEmenda.top, l: s.caixa.width ?? 0, a: borda.sombraDaEmenda.height, cor: "#000000", k: borda.sombraDaEmenda.paradas }] : [];
      const fixo: FixoDaSobre = {
        ...(s.filtro ? { f: FILTRO[s.filtro] } : {}),
        ...(borda.mascara ? { k: borda.mascara } : {}),
        // (o canto da caixa corta a imagem só quando ela não sangra: a que sangra fica com o `overflow` visível)
        ...(!borda.sangra && !s.cobre && !s.solta ? { r: 8 * L.escala } : {}),
        baixo: [...fundo, ...sombra],
      };
      return [s.id, fixo];
    }),
  );
};
