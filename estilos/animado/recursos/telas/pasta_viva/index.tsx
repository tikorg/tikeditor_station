import React, { useId, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { useArquivo } from "../../peca/contexto";
import { c, FPS, fonts, luminance, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { ICONES } from "../icones";
import { hex, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { DESENHO } from "./cenas";
import { cenas, erros, pr, sai, type Dados, type Regiao } from "./conta";
import { tintas } from "./pecas";

/* A PASTA QUE SE ENCHE: uma pasta engole o que a fala cita, estufa, abre numa grade de pastas; uma lista se confere, um mural se afasta e
   mergulha no escolhido, folhas saem do meio com o número correndo, dois cartões se comparam, a pasta fecha e assina. O filme é a lista
   `cenas`, na ordem de quem escreve; uma só já serve de cartão em qualquer vídeo, no quadro todo ou na metade (a pessoa na outra). `conta.ts` faz as contas, `cenas.tsx`
   desenha cada jeito, `pecas.tsx` é o que eles repartem. */

export type PastaVivaProps = TelaBase & Dados & { /** "cheio" (padrão) ou "metade": em cima, em pé; à esquerda, deitado */ lugar?: "cheio" | "metade"; marca?: string; pasta?: string; papel?: string; noite?: string; letra?: FonteDaMarca; simbolo?: string; logo?: string };

/** Os segundos do vídeo viram segundos do cartão, e um campo esvaziado no editor (`null`) é um campo que não veio. */
const doCartao = (v: unknown, em: number, chave = ""): unknown => {
  if (Array.isArray(v)) return v.map(x => doCartao(x, em));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null && x !== "").map(([k, x]) => [k, doCartao(x, em, k)]));
  return typeof v === "number" && (chave === "em" || chave === "forteEm") ? v - em : v;
};

/** Quanto uma cena leva para sair (s). A `pastas` com escolha já sai mergulhando, e a `enche` entrega a pasta à `pastas`. */
const SAI = 0.2;

export const PastaViva: React.FC<PastaVivaProps> = ({ em, ate, lado: _lado, lugar, marca, pasta, papel, noite, letra, simbolo, logo, ...resto }) => {
  const { width: W, height: H, margem } = useLayout();
  const t = useCurrentFrame() / FPS - em, arquivo = useArquivo();
  const id = `pv${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const daLetra = fonteDaMarca(letra), pilha = daLetra ? `"${daLetra}"` : fonts.display;
  useLetra(pilha);
  const dados = doCartao(resto, em) as Dados, chave = JSON.stringify(dados);
  const falhas = useMemo(() => erros(dados, ate - em, ICONES), [chave, em, ate]);
  if (falhas.length) throw new Error(`pasta_viva: ${falhas.slice(0, 4).join(" · ")}`);
  const cor = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff571c", escuro = hex(noite) && luminance(noite) < 0.1 ? noite : "#0c0a09", claro = hex(papel) && luminance(papel) > 0.55 ? papel : "#f4f1ec";
  const metade = lugar === "metade", deitado = W > H, q: Regiao = metade ? { x: 0, y: 0, w: deitado ? W / 2 : W, h: deitado ? H : H / 2 } : { x: 0, y: 0, w: W, h: H };
  // na metade a legenda mora na emenda: ela fica livre
  const b: Regiao = metade
    ? deitado ? { x: 70, y: 80, w: q.w - 130, h: H - 200 } : { x: 60, y: Math.min(110, H * 0.06), w: W - 120, h: q.h - Math.min(110, H * 0.06) - 80 }
    : deitado || W === H ? { x: 80, y: 70, w: W - 160, h: H - 160 } : { x: 60, y: margem.top * 0.85, w: W - 120, h: H - margem.top * 0.85 - margem.bottom * 0.85 };
  const lista = useMemo(() => cenas(dados, ate - em), [chave, em, ate]);
  const cena = lista.find(x => t < x.ate - 1e-6) ?? lista.at(-1)!, antes = lista[cena.i - 1], s = t - cena.de, Cena = DESENHO[cena.jeito];
  const cores = tintas(cena.chao, cor, hex(pasta) ? pasta : cor, escuro, claro), chaoAntes = antes && antes.chao !== cena.chao ? tintas(antes.chao, cor, cor, escuro, claro).chao : null;
  const some = cena.depois && !(cena.jeito === "pastas" && cena.forte) && !(cena.jeito === "enche" && cena.depois === "pastas") ? pr(cena.dura - s, SAI, 0) : 0;
  return (
    // a caixa do cartão é só a parte dela: a pessoa da outra metade não conta como coberta
    <TelaCheia em={em} ate={ate} style={{ right: "auto", bottom: "auto", width: q.w, height: q.h }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: q.w, height: q.h, overflow: "hidden", background: chaoAntes && s < 0.35 ? chaoAntes : cores.chao }}>
        {/* o chão novo abre do meio, por cima do anterior */}
        {chaoAntes && s < 0.35 && <div style={{ position: "absolute", inset: 0, background: cores.chao, clipPath: `circle(${(sai(pr(s, 0, 0.35)) * 75).toFixed(2)}% at 50% 50%)` }} />}
        <div style={{ position: "absolute", inset: 0, opacity: 1 - some, transform: some > 0 ? `scale(${(1 + 0.06 * some).toFixed(4)})` : undefined }}>
          <Cena key={cena.i} c={cena} s={s} q={q} b={b} metade={metade} tintas={cores} pilha={pilha} id={id} simbolo={simbolo} logo={logo ? arquivo(logo) : undefined} em={em} />
        </div>
      </div>
    </TelaCheia>
  );
};
