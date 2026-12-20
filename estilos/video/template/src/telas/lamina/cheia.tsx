import { AbsoluteFill, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { F, ramp, Shutter } from "../../take";
import { LEVA_DURA, suave, viaja } from "../../peca/linha";
import { c, chaoComBrilho, FPS, mix, useLayout, visualDaPeca } from "../../theme";
import { useAparencia } from "../aparencia";
import { GradeDaFicha, useGradeDaFicha } from "../vida_do_cartao";

/* Uma tela que toma o quadro inteiro (a lâmina, a tela de sistema): o fundo claro da marca e o que vai
   em cima. Corte seco para ela e de volta, como no vídeo de onde vem: a voz continua por baixo. A
   passagem do cartão só muda isso em dois casos: "viagem" (entra deslizando da direita, ou sai pela
   esquerda, em 0,35 s) e "esmaecer" (a tela aparece ou some em 0,35 s). Duas telas cheias seguidas, a
   segunda com `entra: "viagem"` no segundo em que a primeira acaba: a primeira parte junto, na mesma
   curva, e as duas viajam como uma só (a linha do tempo tira a saída de quem passa o lugar, por isso
   quem manda é a que chega). No render a viagem sai com borrão de movimento, como a de uma imagem por
   cima. A caixa do cartão é sempre o quadro. */

const PASSA = 0.35;

type Vizinha = { id: string; em: number; ate: number; entra?: string; sai?: string };

/** O deslize de uma viagem que começa no segundo `de`: 0 → 1 em 0,35 s, na MESMA curva de uma imagem por
    cima (`sobreNoQuadro`): a que chega e a que parte, tela ou imagem, andam coladas. */
const deslize = (frame: number, de: number) => suave((frame / FPS - de) / PASSA);

/** Onde uma tela cheia está num quadro: `x` em larguras (0 no lugar, 1 fora pela direita, -1 pela esquerda),
    a opacidade, se está numa viagem (o render borra o deslize) e se há o que desenhar.

    Ir a outra tela e VOLTAR à mesma (2026-11-11, a conversa do Selfie de sistema: a agenda entra no meio
    dela e a conversa continua de onde estava): uma tela cheia cujo tempo fica DENTRO do de outra é a
    hóspede; a de fora, a anfitriã, fica por baixo (a linha desenha por cima quem entra depois). Com a
    hóspede entrando em `viagem`, a anfitriã parte junto pela esquerda; saindo em `viagem`, a hóspede sai
    pela direita e a anfitriã volta pela esquerda (a câmera foi e voltou). Em corte, corte. Enquanto a
    hóspede cobre o quadro a anfitriã não é desenhada, mas o tempo dela não para: o que entra na fala
    enquanto isso já está lá na volta. */
export const cheiaNoQuadro = (frame: number, eu: { id?: string; em: number; ate: number; entra?: string; sai?: string }, outras: Vizinha[], chegam: number[] = []) => {
  const at = F(eu.em);
  const out = F(eu.ate);
  const n = F(PASSA);
  const viz = outras.filter(o => o.id !== eu.id);
  // a tela que chega viajando no segundo em que esta acaba leva esta junto
  // (outra tela cheia, ou uma imagem que enche o quadro: `linha.chegamViajando`)
  const levada = viz.some(o => viaja(o.entra) && Math.abs(o.em - eu.ate) < 0.06) || chegam.some(t => Math.abs(t - eu.ate) < 0.06);
  const sai = levada ? "viagem" : eu.sai;
  const fora = { visivel: false, x: 0, opacidade: 0, viaja: false };
  if (frame < at || frame >= out + (viaja(sai) || sai === "esmaecer" ? n : 0)) return fora;
  const hospede = viz.some(o => o.em < eu.em - 0.06 && o.ate > eu.ate + 0.06);
  // a mesma curva nas duas: a tela que chega e a que parte (o `ate` de uma = o `em` da outra) andam juntas
  let x = viaja(eu.entra) ? 1 - deslize(frame, eu.em) : 0;
  let viajando = viaja(eu.entra) && frame < at + n;
  if (viaja(sai) && frame >= out) {
    x = (hospede ? 1 : -1) * deslize(frame, eu.ate);
    viajando = true;
  }
  const aparece = eu.entra === "esmaecer" ? ramp(frame, at, at + n) : 1;
  const some = sai === "esmaecer" ? ramp(frame, out, out + n) : 0;
  // as hóspedes desta tela: enquanto uma cobre o quadro, esta não aparece; na viagem dela, esta vai e volta
  for (const h of viz.filter(o => o.em > eu.em + 0.06 && o.ate < eu.ate - 0.06)) {
    const ha = F(h.em);
    const ho = F(h.ate);
    if (frame < ha || frame >= ho + (viaja(h.sai) || h.sai === "esmaecer" ? n : 0)) continue;
    if (viaja(h.entra) && frame < ha + n) {
      x = -deslize(frame, h.em);
      viajando = true;
    } else if (viaja(h.entra) && frame < ha + F(LEVA_DURA)) {
      // (H2) a viagem acabou e a anfitriã já está fora do quadro, mas fica DESENHADA até o item que a hóspede
      // leva dela pousar (o voo dura 3 quadros mais que a viagem e mede a caixa do item aqui: peca/Levados.tsx)
      x = -1;
    } else if (h.entra === "esmaecer" && frame < ha + n) continue;
    else if (frame < ho) return fora;
    else if (viaja(h.sai)) {
      x = -(1 - deslize(frame, h.ate));
      viajando = true;
    }
  }
  return { visivel: true, x, opacidade: aparece * (1 - some), viaja: viajando };
};

/** O chão claro da marca (o de toda tela cheia da casa, e o do painel do YouTube com gravação em pé). Quando a
    ficha da conta pede a grade (`chao.desenho`, CONTRATO_PEDIDOS 145), a grade dela, que anda, no lugar da parada. */
export const ChaoDaMarca: React.FC<{ grade?: boolean }> = ({ grade }) => {
  const daFicha = useGradeDaFicha();
  // (2026-12-11, CONTRATO_PEDIDOS 164) o visual com brilho: o chão escuro dele, com a grade de pontos
  // (192) o visual que a pessoa escolheu: o chão dele, e nada da casa por cima
  const escolhido = useAparencia()?.pele?.ficha.chao?.degrade;
  if (escolhido) return <AbsoluteFill style={{ background: escolhido }} />;
  if (visualDaPeca() === "brilho") return <AbsoluteFill style={{ background: chaoComBrilho() }} />;
  return (
    <>
      <AbsoluteFill style={{ background: "#fbfbfd" }} />
      <AbsoluteFill style={{ background: `radial-gradient(900px 700px at 30% 22%, ${mix(c.accent, "#ffffff", 0.84)} 0%, rgba(255,255,255,0) 70%), radial-gradient(800px 800px at 78% 85%, ${mix(c.second, "#ffffff", 0.88)} 0%, rgba(255,255,255,0) 70%)` }} />
      {grade && !daFicha && <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(23,19,31,.10) 1.6px, transparent 1.6px)", backgroundSize: "44px 44px" }} />}
      {daFicha && <GradeDaFicha tom="claro" />}
    </>
  );
};

/** O chão e o conteúdo de uma tela cheia, no ponto do deslize do SEU quadro (dentro do borrão de uma viagem
    cada amostra está num ponto). */
const Corpo: React.FC<{ em: number; ate: number; grade?: boolean; children: React.ReactNode }> = ({ em, ate, grade, children }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const linha = useLinha();
  const q = cheiaNoQuadro(frame, { id: bloco?.id, em, ate, entra: bloco?.entra, sai: bloco?.sai }, linha?.cheias ?? [], linha?.chegamViajando);
  const daFicha = useGradeDaFicha();
  const escolhido = useAparencia()?.pele?.ficha.chao?.degrade;
  if (!q.visivel) return null;
  // (2026-12-11, CONTRATO_PEDIDOS 164) o visual com brilho: o chão escuro dele (a grade já vem nele), o resto igual
  if (escolhido || visualDaPeca() === "brilho")
    return (
      <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ background: escolhido ?? chaoComBrilho(frame / FPS - em), opacity: q.opacidade, transform: q.x ? `translate${linha?.eixoEm(frame / FPS) === "y" ? "Y" : "X"}(${(q.x * 100).toFixed(3)}%)` : undefined, overflow: "hidden" }}>
        {children}
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ background: "#fbfbfd", opacity: q.opacidade, transform: q.x ? `translate${linha?.eixoEm(frame / FPS) === "y" ? "Y" : "X"}(${(q.x * 100).toFixed(3)}%)` : undefined, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 700px at 30% 22%, ${mix(c.accent, "#ffffff", 0.84)} 0%, rgba(255,255,255,0) 70%), radial-gradient(800px 800px at 78% 85%, ${mix(c.second, "#ffffff", 0.88)} 0%, rgba(255,255,255,0) 70%)` }} />
      {grade && !daFicha && <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(23,19,31,.10) 1.6px, transparent 1.6px)", backgroundSize: "44px 44px" }} />}
      {daFicha && <GradeDaFicha tom="claro" />}
      {children}
    </AbsoluteFill>
  );
};

export const Cheia: React.FC<{ em: number; ate: number; grade?: boolean; children: React.ReactNode }> = ({ em, ate, grade, children }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const linha = useLinha();
  const q = cheiaNoQuadro(frame, { id: bloco?.id, em, ate, entra: bloco?.entra, sai: bloco?.sai }, linha?.cheias ?? [], linha?.chegamViajando);
  if (!q.visivel) return null;
  const corpo = (
    <Corpo em={em} ate={ate} grade={grade}>
      {children}
    </Corpo>
  );
  // o borrão de movimento só existe no render (várias amostras por quadro); o player desliza limpo
  return q.viaja && !getRemotionEnvironment().isPlayer ? <Shutter>{corpo}</Shutter> : corpo;
};

/** A coluna de uma tela cheia: desenhada com `largura` px, encolhe para caber na área livre do formato
    pelo `alto` que o conteúdo tem (px do desenho, mais ou menos), vezes o `tamanho` do cartão. O meio dela
    fica no `y` do cartão (sem ele, no meio da área livre) e nunca sai da área livre: num anúncio, em que a
    plataforma cobre mais, o cartão dá um `y` mais alto e um `tamanho` menor. */
export const ColunaCheia: React.FC<{ largura: number; alto: number; maximo?: number; noAlto?: boolean; children: React.ReactNode }> = ({ largura, alto, maximo = 1.25, noAlto, children }) => {
  const { width, height, margem } = useLayout();
  const bloco = useBloco();
  const livre = { w: width - margem.left - margem.right, h: height - margem.top - margem.bottom };
  const k = Math.min(maximo, livre.w / largura, livre.h / alto) * Math.max(0.4, Math.min(1, (bloco?.tamanho ?? 100) / 100));
  const h = alto * k;
  const meio = bloco?.y === undefined ? margem.top + livre.h / 2 : (bloco.y / 100) * height;
  // `noAlto` (uma ESTAÇÃO: a tela de um sistema): a coluna nasce no ALTO da área livre, como no filme de
  // onde vem (centrada, uma tela curta deixava a metade de cima vazia); o `y` do cartão a sobe ou desce
  // inteira a partir dali (50 = no alto da área livre), sem encolher
  // (nunca acima de 88% da margem do alto: num anúncio de Reels o topo livre começa em 222 px, não em 250)
  const top = noAlto ? Math.max(margem.top * 0.88, Math.min(margem.top + (((bloco?.y ?? 50) - 50) / 100) * height, height - margem.bottom - h)) : Math.max(margem.top, Math.min(meio - h / 2, height - margem.bottom - h));
  return (
    <div style={{ position: "absolute", left: (width - largura * k) / 2, top, width: largura * k, height: h, display: "flex", flexDirection: "column", justifyContent: noAlto ? "flex-start" : "center" }}>
      <div style={{ width: largura, zoom: k }}>{children}</div>
    </div>
  );
};
