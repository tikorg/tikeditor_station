import { useCallback, useEffect, useMemo, useState } from "react";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment } from "remotion";
import { c, fonts, luminance } from "../../theme";
import { fonteDaMarca, serifaDoPapel } from "../../fonts";
import { useArquivo } from "../../peca/contexto";
import type { TelaBase } from "../base";
import { TelaCheia } from "../pecas_do_cartao";
import { useLetra } from "../letreiro";
import { ehEfeito, PINTAR, type Efeito, type Ficha, type Tema } from "./efeitos";
import { NA_PAREDE, type Desenho } from "./na_sala";
import { Quadros, type Cena } from "./quadros";

/* A PESSOA VIVA (2026-12-27): por um segundo ou dois, a própria gravação vira o efeito. A pessoa que está falando é recortada
   e a cena em volta dela muda: a sala vira papel, ela se multiplica, o quadro se abre em camadas, ela se desfaz em pontinhos.
   São trinta e cinco (efeitos.ts e na_sala.ts), todos com a pessoa viva, falando no tempo certo, e todos voltam para a gravação sozinhos.
   Precisa do recorte (`Midia.pessoaRecortada`): a tela diz `"recorta": true` no tela.json e a estação faz. */

export type PessoaVivaProps = TelaBase & {
  efeito?: Efeito;
  /** a palavra do efeito (a etiqueta do cursor, a palavra do anel, a manchete…) */
  texto?: string;
  /** a segunda linha: a linha à mão, o nome do jornal, a resposta do comentário, "Entregue" */
  apoio?: string;
  /** `texto`; `imagem` (orbita, mural, solta, tela, recortes); `valor` (grafico); `desenho` (giz) */
  itens?: { texto?: string; imagem?: string; valor?: number; desenho?: Desenho }[];
  numero?: number;
  cor?: string;
  /** a foto do lugar sem a pessoa, no mesmo enquadramento (sem ela, a parede é completada) */
  vazio?: string;
};

/** As imagens de uma lista de endereços (um por linha; linha vazia: sem imagem); `null` enquanto não chegam. No render cada quadro
    se pinta uma vez só: a tela espera por elas para montar o efeito (pintado antes, o quadro sairia sem as imagens), e a trava só
    solta depois de o efeito montado, já com as travas dos vídeos dele. Uma que não abre para o render com o motivo. */
const useImagens = (enderecos: string): (HTMLImageElement | null)[] | null => {
  const [prontas, setProntas] = useState<{ de: string; imagens: (HTMLImageElement | null)[] }>({ de: "", imagens: NENHUMA });
  const chegaram = !enderecos.trim() || prontas.de === enderecos;
  useEffect(() => {
    if (chegaram) return;
    let vale = true;
    const trava = delayRender("as imagens do efeito");
    const uma = (src: string) => new Promise<HTMLImageElement | null>(pronto => {
      if (!src) return pronto(null);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => pronto(img);
      img.onerror = () => { if (getRemotionEnvironment().isRendering) cancelRender(new Error("uma imagem do efeito na pessoa não abriu")); pronto(null); };
      img.src = src;
    });
    void Promise.all(enderecos.split("\n").map(uma)).then(imagens => { if (vale) setProntas({ de: enderecos, imagens }); });
    // (solta aqui: a limpeza roda quando `chegaram` muda, com o efeito já montado)
    return () => { vale = false; continueRender(trava); };
  }, [enderecos, chegaram]);
  return !enderecos.trim() ? NENHUMA : chegaram ? prontas.imagens : null;
};
const NENHUMA: (HTMLImageElement | null)[] = [];

const daLista = (lista: string, imagens: (HTMLImageElement | null)[]): { itens: string[]; fichas: Ficha[] } => {
  const crua = JSON.parse(lista) as Omit<Ficha, "imagem">[];
  return { itens: crua.map(f => f.texto).filter(Boolean), fichas: crua.map((f, i) => ({ ...f, imagem: imagens[i] ?? null })).filter(f => f.texto || f.imagem || f.desenho || f.valor !== null) };
};

export const PessoaViva: React.FC<PessoaVivaProps> = ({ em, ate, efeito, texto = "", apoio = "", itens, numero, cor, vazio }) => {
  const arquivo = useArquivo();
  const lugar = useImagens(vazio ? arquivo(vazio) : ""), foto = lugar?.[0] ?? null;
  const imagens = useImagens((itens ?? []).map(i => (i?.imagem ? arquivo(i.imagem) : "")).join("\n"));
  const titulo = fonts.display, corpo = fonts.text;
  const mao = `"${fonteDaMarca("Caveat") ?? "cursive"}", cursive`, mono = `"${fonteDaMarca("Space Mono") ?? "monospace"}", monospace`, serifa = `"${serifaDoPapel()}", serif`;
  const letras = [useLetra(titulo), useLetra(corpo), useLetra(mao), useLetra(mono), useLetra(serifa)], prontas = letras.map(String).join();
  // (no render o quadro não se pinta de novo quando a letra chega: espera por ela, como pelas imagens; no editor ele se repinta)
  const comLetra = !getRemotionEnvironment().isRendering || letras.every(Boolean);
  const marca = typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : c.accent;
  const tema: Tema = useMemo(() => ({ marca, noite: "#0f0f14", papel: "#f4f0e6", tinta: luminance(c.ink) < 0.1 ? c.ink : "#17171c", titulo, texto: corpo, mono, mao, serifa }), [marca, titulo, corpo, mono, mao, serifa]);
  const qual: Efeito = ehEfeito(efeito) ? efeito : "selecao";
  // (a lista chega nova a cada quadro: vira texto para o pintor só mudar quando ela muda)
  const lista = JSON.stringify((itens ?? []).map(i => ({ texto: String(i?.texto ?? ""), valor: typeof i?.valor === "number" && Number.isFinite(i.valor) ? i.valor : null, desenho: String(i?.desenho ?? "") })));
  const pintar = useCallback(
    (cena: Cena) => PINTAR[qual](cena, { texto, apoio, ...daLista(lista, imagens ?? NENHUMA), numero: typeof numero === "number" && Number.isFinite(numero) ? numero : null }, tema),
    // (`prontas`: a letra que acabou de chegar pinta o quadro de novo)
    [qual, texto, apoio, lista, imagens, numero, tema, prontas],
  );
  return (
    <TelaCheia em={em} ate={ate}>
      {lugar && imagens && comLetra && <Quadros em={em} ate={ate} vazio={foto} naGravacao={NA_PAREDE.has(qual)} noCorte={qual === "atravessa"} pintar={pintar} />}
    </TelaCheia>
  );
};
