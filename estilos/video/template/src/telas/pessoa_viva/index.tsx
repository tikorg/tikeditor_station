import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment } from "remotion";
import { c, fonts, luminance } from "../../theme";
import { fonteDaMarca, serifaDoPapel } from "../../fonts";
import { useArquivo } from "../../peca/contexto";
import type { TelaBase } from "../base";
import { TelaCheia } from "../pecas_do_cartao";
import { useLetra } from "../letreiro";
import { ehEfeito, PINTAR, type Efeito, type Tema } from "./efeitos";
import { Quadros, type Cena } from "./quadros";

/* A PESSOA VIVA (2026-12-27): por um segundo ou dois, a própria gravação vira o efeito. A pessoa que está falando é recortada
   e a cena em volta dela muda: a sala vira papel, ela se multiplica, o quadro se abre em camadas, ela se desfaz em pontinhos.
   São vinte (efeitos.ts), todos com a pessoa viva, falando no tempo certo, e todos voltam para a gravação sozinhos.
   Precisa do recorte (`Midia.pessoaRecortada`): a tela diz `"recorta": true` no tela.json e a estação faz. */

export type PessoaVivaProps = TelaBase & {
  efeito?: Efeito;
  /** a palavra do efeito (a etiqueta do cursor, a palavra do anel, a manchete…) */
  texto?: string;
  /** a segunda linha: a linha à mão, o nome do jornal, a resposta do comentário, "Entregue" */
  apoio?: string;
  itens?: { texto: string }[];
  numero?: number;
  cor?: string;
  /** a foto do lugar sem a pessoa, no mesmo enquadramento (sem ela, a parede é completada) */
  vazio?: string;
};

export const PessoaViva: React.FC<PessoaVivaProps> = ({ em, ate, efeito, texto = "", apoio = "", itens, numero, cor, vazio }) => {
  const arquivo = useArquivo();
  const src = vazio ? arquivo(vazio) : undefined;
  const [foto, setFoto] = useState<HTMLImageElement | null>(null);
  const espera = useRef<number | null>(null);
  useEffect(() => {
    if (!src) return setFoto(null);
    const trava = (espera.current = delayRender("a foto do lugar vazio"));
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => { setFoto(img); continueRender(trava); };
    img.onerror = () => (getRemotionEnvironment().isRendering ? cancelRender(new Error("a foto do lugar vazio não abriu")) : continueRender(trava));
    img.src = src;
    return () => { img.onload = img.onerror = null; continueRender(trava); };
  }, [src]);
  const titulo = fonts.display, corpo = fonts.text;
  const mao = `"${fonteDaMarca("Caveat") ?? "cursive"}", cursive`, mono = `"${fonteDaMarca("Space Mono") ?? "monospace"}", monospace`, serifa = `"${serifaDoPapel()}", serif`;
  const prontas = [useLetra(titulo), useLetra(corpo), useLetra(mao), useLetra(mono), useLetra(serifa)].map(String).join();
  const marca = typeof cor === "string" && /^#[0-9a-f]{6}$/i.test(cor) ? cor : c.accent;
  const tema: Tema = useMemo(() => ({ marca, noite: "#0f0f14", papel: "#f4f0e6", tinta: luminance(c.ink) < 0.1 ? c.ink : "#17171c", titulo, texto: corpo, mono, mao, serifa }), [marca, titulo, corpo, mono, mao, serifa]);
  const qual: Efeito = ehEfeito(efeito) ? efeito : "selecao";
  const lista = (itens ?? []).map(i => i?.texto ?? "").filter(Boolean).join("\n");
  const pintar = useCallback(
    (cena: Cena) => PINTAR[qual](cena, { texto, apoio, itens: lista ? lista.split("\n") : [], numero: typeof numero === "number" && Number.isFinite(numero) ? numero : null }, tema),
    // (`prontas`: a letra que acabou de chegar pinta o quadro de novo)
    [qual, texto, apoio, lista, numero, tema, prontas],
  );
  return (
    <TelaCheia em={em} ate={ate}>
      <Quadros em={em} ate={ate} vazio={foto} pintar={pintar} />
    </TelaCheia>
  );
};
