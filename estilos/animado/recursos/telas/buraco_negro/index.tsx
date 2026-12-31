import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { c, FPS, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { ICONES } from "../icones";
import { hex, useLetra } from "../letreiro";
import { semFoto } from "../palco_3d";
import { TelaCheia } from "../pecas_do_cartao";
import { CenaDoFilme, type Montagem } from "./cena";
import { erros, olhoDe, OLHARES, type CenaDoBuraco, type Olhar } from "./roteiro";

/* O BURACO NEGRO: a luz que faz a curva de verdade em volta de uma sombra, feita só com código. As coisas do pedido caem nele, os cartões
   giram em volta e param na batida, a câmera atravessa, e o anel de luz vira a marca. O filme é a lista `cenas`, na ordem de quem escreve:
   cada `jeito` é uma peça solta. `roteiro.ts` faz as contas, `cena.ts` desenha, `buraco.ts` é a luz. */

export type BuracoNegroProps = TelaBase & {
  cenas?: CenaDoBuraco[];
  /** os segundos de uma batida da música; sem ele, nada pulsa */
  passo?: number;
  /** de onde se olha o buraco, e onde fica a frase; sem eles, saem do nome da marca */
  olhar?: Olhar;
  frase?: "em cima" | "embaixo";
  /** o nome que assina, o pedaço dele na cor da marca e a etiqueta ao lado; sem eles, o nome da conta */
  nome?: string;
  nomeEmCor?: string;
  selo?: string;
  /** um arquivo de logo sem fundo, no lugar do nome (a letra escura dela é clareada) */
  logo?: string;
  letra?: FonteDaMarca;
  marca?: string;
  acento?: string;
};

const limpa = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== null && v !== "")) as T;
/** Os segundos do vídeo viram segundos do cartão, e um campo esvaziado no editor (`null`) é um campo que não veio. */
const doCartao = (cenas: CenaDoBuraco[], em: number) => cenas.map(x => ({ ...limpa(x), em: x.em - em, itens: x.itens?.map(k => ({ ...limpa(k), em: k.em - em })) }));

/** O disco é feito de luz: uma marca escura sobe até brilhar, e a que já é clara demais desce um pouco para ter cor. */
const queBrilha = (cor: string) => { let x = cor; for (let i = 0; i < 12 && luminance(x) < 0.24; i++) x = mix(x, "#ffffff", 0.12); return luminance(x) > 0.7 ? mix(x, "#c98a3a", 0.35) : x; };

const Palco: React.FC<{ chave: string; montagem: Montagem; t: number }> = ({ chave, montagem, t }) => {
  const caixa = useRef<HTMLDivElement>(null), cena = useRef<CenaDoFilme | null>(null), solto = useRef(false), desenhar = useRef(() => {});
  const [espera] = useState(() => delayRender("buraco_negro: a cena", { timeoutInMilliseconds: 120_000 }));
  desenhar.current = () => cena.current?.desenha(t, montagem.largura, montagem.altura, getRemotionEnvironment().isPlayer);
  useEffect(() => {
    const larga = () => { if (!solto.current) { solto.current = true; continueRender(espera); } };
    if (semFoto()) return larga();
    let vivo = true;
    const nova = new CenaDoFilme(caixa.current!, montagem);
    nova.monta()
      .then(() => { if (!vivo) return; cena.current = nova; desenhar.current(); })
      .catch((erro: unknown) => { if (vivo && !getRemotionEnvironment().isPlayer) cancelRender(new Error(`buraco_negro: a cena não abriu: ${erro instanceof Error ? erro.message : String(erro)}`)); })
      .finally(larga);
    return () => { vivo = false; cena.current = null; nova.fecha(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  useLayoutEffect(() => desenhar.current());
  return <div ref={caixa} style={{ position: "absolute", inset: 0 }} />;
};

export const BuracoNegro: React.FC<BuracoNegroProps> = ({ em, ate, cenas: pedidas, passo, olhar, frase, nome, nomeEmCor, selo, logo, letra, marca, acento }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS - em;
  const familia = fonteDaMarca(letra) ?? fonteDaMarca("Manrope")!;
  const chegou = useLetra(`"${familia}"`);
  const id = JSON.stringify(pedidas ?? []), ritmo = typeof passo === "number", batida = ritmo ? passo : 0.5;
  const cenas = React.useMemo(() => {
    const l = doCartao(JSON.parse(id) as CenaDoBuraco[], em), falhas = erros(l, ate - em, batida);
    for (const [i, x] of l.entries()) for (const k of x.itens ?? []) {
      if (k.icone && !Object.hasOwn(ICONES, k.icone)) falhas.push(`cena ${i + 1}: \`icone\` é um da biblioteca (${Object.keys(ICONES).join(", ")})`);
      if (k.cor && !hex(k.cor)) falhas.push(`cena ${i + 1}: \`cor\` é "#rrggbb"`);
    }
    if (olhar && !OLHARES.includes(olhar)) falhas.push(`\`olhar\` é um destes: ${OLHARES.join(", ")}`);
    if (frase && frase !== "em cima" && frase !== "embaixo") falhas.push('`frase` é "em cima" ou "embaixo"');
    if (falhas.length) throw new Error(`buraco_negro: ${falhas.slice(0, 4).join(" · ")}`);
    return l;
  }, [id, em, ate, batida, olhar, frase]);
  const m0 = hex(marca) ? marca : hex(c.accent) ? c.accent : "#f97225", a0 = hex(acento) ? acento : hex(c.second) ? c.second : mix(m0, "#ffffff", 0.3), viva = queBrilha(m0);
  const tintas = { marca: m0, acento: a0, viva, clara: mix(viva, "#ffffff", 0.82), funda: mix(viva, "#000000", 0.42), letra: "#fdf4ea" };
  const quem = { nome: nome || nomeEmCor ? nome ?? "" : MARCA.nome, emCor: nomeEmCor ?? "", selo: selo ?? "", logo: logo ? arquivo(logo) : null };
  const imagens = Object.fromEntries(cenas.flatMap(x => x.itens ?? []).flatMap(x => (x.imagem ? [[x.imagem, arquivo(x.imagem)]] : [])));
  const montagem: Montagem = { cenas, ate: ate - em, passo: batida, ritmo, deitado: width > height, largura: width, altura: height, familia, tintas, marca: quem, imagens, olho: olhoDe(quem.nome + quem.emCor, olhar || undefined, frase || undefined) };
  const chave = JSON.stringify([montagem, chegou]);
  return (
    <TelaCheia em={em} ate={ate} style={{ background: "#000000" }}>
      <Palco key={chave} chave={chave} montagem={montagem} t={t} />
    </TelaCheia>
  );
};
