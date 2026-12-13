import { useEffect, useState, useSyncExternalStore } from "react";
import { continueRender, delayRender, getRemotionEnvironment, OffthreadVideo, staticFile } from "remotion";
import type { Midia } from "./tipos";
import { useFalhaDaMidia } from "./falhas";

/* A COR DA GRAVAÇÃO NO RENDER (G4, 2026-11-11). No render, cada quadro de um vídeo chega à página como
   uma imagem que o Remotion extrai do arquivo, e essa extração converte YUV em RGB com as tabelas rápidas
   do swscale: toda gravação de faixa limitada (quase todas) chegava 2 níveis mais escura (cinza 128 → 126,
   branco 255 → 253; medido no mesmo quadro com uma cor da própria página ao lado, que não muda). O motor
   antigo tinha o mesmo desvio (o mesmo Remotion, o mesmo <OffthreadVideo>).

   O conserto não chuta o número: a página MEDE a conversão, uma vez por aba, numa rampa de cinzas sem perda
   (`public/cor/rampa.mp4`: 256 quadrados, Y de 0 a 255, faixa limitada) que passa pela mesma extração, e
   desfaz o que mediu com uma tabela nível a nível (um filtro SVG) SÓ sobre o vídeo. Se um dia a extração
   vier certa, a tabela medida é a identidade e nenhum filtro é posto.

   Só entra numa mídia que o MOTOR do render marcou (`faixaLimitada`: 8 bits, 4:2:0, faixa limitada; a de
   faixa cheia já chega certa). O player e os quadros de conferência não marcam nada: nada muda neles. */

const RAMPA = "cor/rampa.mp4";
const LADO = 128;
const FILTRO_ID = "tik-cor-da-gravacao";

/** O valor certo de um Y de faixa limitada, em RGB. */
const certoDe = (y: number) => Math.min(255, Math.max(0, Math.round(((y - 16) * 255) / 219)));

/** Do que a extração devolveu para cada Y (0 a 255), a tabela "valor que chegou → valor certo". `null`: a
    extração já está certa, ou a medida não faz sentido (nada é corrigido). */
export const tabelaDaExtracao = (chegou: number[]): number[] | null => {
  const porValor = new Map<number, number[]>();
  for (let y = 16; y <= 235; y++) {
    const v = chegou[y]!;
    if (y > 16 && v < chegou[y - 1]!) return null;
    porValor.set(v, [...(porValor.get(v) ?? []), certoDe(y)]);
  }
  const vistos = [...porValor.keys()].sort((a, b) => a - b);
  const [menor, maior] = [vistos[0]!, vistos.at(-1)!];
  const tabela: number[] = [];
  for (let v = 0; v < 256; v++) {
    const certos = porValor.get(v);
    if (v <= menor) tabela.push(0);
    else if (v >= maior) tabela.push(255);
    else if (certos) tabela.push(certos[Math.floor((certos.length - 1) / 2)]!);
    else {
      // um valor que nenhum Y deu: entre os dois vizinhos que deram
      const antes = vistos.filter(x => x < v).at(-1)!;
      const depois = vistos.find(x => x > v)!;
      const [a, b] = [porValor.get(antes)!.at(-1)!, porValor.get(depois)![0]!];
      tabela.push(Math.round(a + ((b - a) * (v - antes)) / (depois - antes)));
    }
  }
  // uma medida absurda (a rampa não chegou como rampa) não corrige nada
  if (tabela.some((t, v) => Math.abs(t - v) > 12)) return null;
  return tabela.every((t, v) => t === v) ? null : tabela;
};

// `undefined`: ainda não medida nesta aba
let medida: number[] | null | undefined;
const ouvintes = new Set<() => void>();
const guardar = (tabela: number[] | null) => {
  medida = tabela;
  ouvintes.forEach(avisar => avisar());
};
const ouvir = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
};
const useTabela = () =>
  useSyncExternalStore(
    ouvir,
    () => medida,
    () => medida,
  );

const lerRampa = (imagem: CanvasImageSource) => {
  try {
    const tela = document.createElement("canvas");
    tela.width = LADO;
    tela.height = LADO;
    const ctx = tela.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(imagem, 0, 0, LADO, LADO);
    const { data } = ctx.getImageData(0, 0, LADO, LADO);
    const chegou: number[] = [];
    for (let y = 0; y < 256; y++) {
      const [x0, y0] = [(y % 16) * 8 + 4, Math.floor(y / 16) * 8 + 4];
      chegou.push(data[(y0 * LADO + x0) * 4 + 1]!);
    }
    return tabelaDaExtracao(chegou);
  } catch {
    return null;
  }
};

/** A rampa pelo MESMO caminho de um quadro de vídeo (o servidor de quadros do Remotion), pedida à mão: um
    arquivo que falta, um servidor que não responde ou 10 s sem resposta = nada é corrigido, o render segue. */
let medindo: Promise<void> | null = null;
const medir = () =>
  (medindo ??= (async () => {
    try {
      const porta = (window as unknown as { remotion_proxyPort?: number }).remotion_proxyPort;
      if (!porta) throw new Error("sem servidor de quadros");
      const arquivo = new URL(staticFile(RAMPA), window.origin).href;
      const pedido = `http://localhost:${porta}/proxy?src=${encodeURIComponent(arquivo)}&time=0&transparent=false&toneMapped=true`;
      const corte = new AbortController();
      const prazo = setTimeout(() => corte.abort(), 10_000);
      const resposta = await fetch(pedido, { signal: corte.signal });
      clearTimeout(prazo);
      if (!resposta.ok) throw new Error(String(resposta.status));
      guardar(lerRampa(await createImageBitmap(await resposta.blob())));
    } catch {
      guardar(null);
    }
  })());

/** Mede (uma vez por aba) e põe o filtro na página. Fica na raiz da gravação, fora de tudo que desliza. */
export const CorDaGravacao: React.FC<{ midias: Record<string, Midia> }> = ({ midias }) => {
  // (2026-12-11, CONTRATO_PEDIDOS 175) um pedaço com a luz feita é sempre de faixa limitada (peca/Gravacao.tsx,
  // `LUZ_FEITA`), também sobre uma gravação de faixa cheia ou de 10 bits, que o motor não marca
  const precisa = !getRemotionEnvironment().isPlayer && Object.values(midias).some(m => m?.faixaLimitada || m?.luz?.feitas?.some(f => f.url));
  const tabela = useTabela();
  const [espera] = useState(() => (precisa && medida === undefined ? delayRender("a cor da gravação (a rampa de cinzas)") : null));
  useEffect(() => {
    if (precisa && medida === undefined) void medir();
  }, [precisa]);
  // o quadro só segue depois de a tabela estar na página
  useEffect(() => {
    if (espera !== null && tabela !== undefined) continueRender(espera);
  }, [espera, tabela]);
  if (!tabela) return null;
  // (um quarto de nível acima: quem trunca e quem arredonda chegam ao mesmo valor)
  const valores = tabela.map(v => ((v + 0.25) / 255).toFixed(6)).join(" ");
  return (
    <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
      <filter id={FILTRO_ID} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues={valores} />
          <feFuncG type="discrete" tableValues={valores} />
          <feFuncB type="discrete" tableValues={valores} />
        </feComponentTransfer>
      </filter>
    </svg>
  );
};

/** O <OffthreadVideo> de uma mídia do documento: no render, com a cor da extração desfeita quando a mídia é
    de faixa limitada. */
export const VideoDaMidia: React.FC<React.ComponentProps<typeof OffthreadVideo> & { midia: Pick<Midia, "faixaLimitada"> | undefined }> = ({ midia, style, ...resto }) => {
  const tabela = useTabela();
  // (2026-11-18) no player, um arquivo que falhou sai por um tempo (falhas.ts): o Remotion pediria de novo sem parar
  const { fora, aoFalhar } = useFalhaDaMidia(resto.src);
  const corrige = !!midia?.faixaLimitada && !!tabela && !getRemotionEnvironment().isPlayer;
  const filtro = corrige ? [`url(#${FILTRO_ID})`, style?.filter].filter(Boolean).join(" ") : style?.filter;
  if (fora) return null;
  return <OffthreadVideo {...resto} {...(aoFalhar ? { onError: aoFalhar } : {})} style={filtro ? { ...style, filter: filtro } : style} />;
};

/** (2026-12-08, CONTRATO_PEDIDOS 151) O mesmo conserto num DESENHO feito dos quadros de um vídeo da mídia (a tela da
    pessoa recortada, Pessoa.tsx: o recorte sai na faixa da gravação, então o conserto da gravação é o dele): o filtro
    a pôr no desenho, ou nada. */
export const useCorDoQuadro = (midia: Pick<Midia, "faixaLimitada"> | undefined) => {
  const tabela = useTabela();
  return !!midia?.faixaLimitada && !!tabela && !getRemotionEnvironment().isPlayer ? `url(#${FILTRO_ID})` : undefined;
};
