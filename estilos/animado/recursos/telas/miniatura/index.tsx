import React from "react";
import { useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { c, fonts, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Assinatura, caber, claro, hex, larguraDe, Linhas, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { agenda, arruma, CAIXA, quantasEm, type Grupo, type Peca } from "./conta";
import { Palco } from "./palco";
import type { Paleta } from "./pecas";

/* A MINIATURA: o lugar do cliente numa maquete isométrica, montado peça por peça enquanto a pessoa fala. O contador diz
   quantas já estão no lugar, a noite cai, as luzes acendem. Medidas em px de um quadro cujo lado menor tem 1080. */

export type MiniaturaProps = TelaBase & {
  titulo?: string;
  sala?: string;
  grupos?: Grupo[];
  mais?: Peca[];
  sem?: string[];
  contador?: string;
  anoiteceEm?: number;
  fecho?: { em: number; texto: string };
  fonte?: string;
  fundo?: string;
  assinaEm?: number;
  letra?: FonteDaMarca;
  marca?: string;
  logo?: string;
};

const CHAO = { papel: ["#f6efe3", "#17151a"], branco: ["#ffffff", "#14151b"], cor: ["", "#17151a"] } as const;
const NOITE = "#1a1436";

export const Miniatura: React.FC<MiniaturaProps> = ({ em, ate, titulo = "", sala, grupos, mais, sem, contador = "peças", anoiteceEm, fecho, fonte, fundo = "papel", assinaEm, letra, marca, logo }) => {
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;

  const daLetra = fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f";
  const logo_ = logo ? arquivo(logo) : (logoDaMarca() ?? undefined);

  const cena = React.useMemo(() => {
    const postas = arruma(sala ?? (mais?.length ? "vazia" : "consultorio"), mais ?? [], sem ?? []);
    return { postas, agenda: agenda(postas, sala ?? "consultorio", grupos ?? []) };
  }, [sala, grupos, mais, sem]);
  const cor = React.useMemo((): Paleta => {
    // uma marca quase branca ou quase preta não pinta uma poltrona: ela puxa para o meio
    const l = luminance(acento);
    const viva = l > 0.8 ? mix(acento, "#000000", 0.18) : l < 0.04 ? mix(acento, "#ffffff", 0.22) : acento;
    return { marca: viva, tecido: mix(viva, "#ece4d6", 0.62), madeira: "#c98f5a", escura: "#7a5236", claro: "#fbf7ef", preto: "#2b2a33", metal: "#b4b9c4", verde: "#4d9a5c", barro: "#d07a52", parede: "#f3e9da", faixa: mix(viva, "#f3e9da", 0.55), piso: "#dcab74" };
  }, [acento]);

  const noite = anoiteceEm === undefined ? 0 : passa(t, anoiteceEm, 1.6, "meio");
  const papel = fundo === "cor" ? mix(acento, "#ffffff", 0.78) : CHAO[fundo === "branco" ? "branco" : "papel"][0];
  const chao = mix(papel, NOITE, noite);
  const tinta = mix(CHAO.papel[1], "#f8f5ff", clamp01((noite - 0.35) / 0.3));
  const viva = noite > 0.5 ? (luminance(acento) < 0.3 ? mix(acento, "#ffffff", 0.5) : acento) : luminance(acento) > 0.45 ? mix(acento, "#000000", 0.35) : acento;

  /* ---- o quadro ---- */
  const [x0, x1] = deitado ? [110, W - 90] : [70, W - 70];
  const col = deitado ? 620 : x1 - x0;
  const topo = deitado ? 0 : margem.top + 10;
  const pe = deitado ? 60 : margem.bottom;
  const area = deitado ? { x: x0 + col + 20, y: 50, w: W - x0 - col - 70, h: H - 100 } : { x: 24, y: topo + 250, w: W - 48, h: H - pe - 175 - topo - 250 };
  const cheia = Math.min(area.w / (CAIXA.l * 1.03), area.h / (CAIXA.a * 1.03));
  // a câmera começa um pouco perto, abre enquanto o cômodo se monta e balança devagar
  const abre = passa(t, 0, Math.max(1.5, cena.agenda.pronto), "meio");
  const chega = 0.92 + 0.08 * abre;
  const volta = 45 + 7 * Math.sin((t / Math.max(6, ate - em)) * Math.PI * 1.5 - Math.PI * 0.75);
  const quadro = { t, noite, volta, escala: cheia * chega * k, cx: (area.x + area.w / 2) * k, cy: (area.y + area.h / 2) * k };

  /* ---- o texto ---- */
  const lista = cena.agenda.grupos;
  const total = cena.postas.length;
  const quantas = quantasEm(cena.agenda, t);
  const primeiro = lista[0]?.em ?? 0;
  const some = Math.max(0.6, primeiro - 0.3);
  const fechou = fecho ? passa(t, fecho.em, 0.5, "saida") : 0;
  const comecou = passa(t, primeiro - 0.15, 0.45, "saida");
  const larg = deitado ? col : x1 - x0;
  const grande = titulo && t < some + 0.4 ? caber(titulo, pilha, larg, deitado ? 5 : 3, deitado ? 84 : 84, 42) : null;
  const pequeno = titulo ? caber(titulo.replace(/\*/g, ""), pilha, larg, 2, 34, 26, 600) : null;
  const vez = lista.filter(g => t >= g.em - 0.05).length - 1;
  const nome = vez >= 0 && lista[vez]!.nome ? caber(lista[vez]!.nome, pilha, larg, deitado ? 3 : 2, deitado ? 74 : 68, 38) : null;
  const oFecho = fecho && fechou > 0 ? caber(fecho.texto, pilha, larg, deitado ? 5 : 3, deitado ? 78 : 74, 40) : null;
  const aFonte = fonte ? caber(/^(fonte|conta):/i.test(fonte) ? fonte : `Fonte: ${fonte}`, pilha, larg, 2, 24, 20, 500) : null;
  const deu = total > 0 && quantas >= total;
  const bate = passa(t, cena.agenda.pronto, 0.5, "mola");
  const pontos = Math.min(40, total);
  const rotulo = `/ ${total} ${contador}`;
  const corpoN = 64;
  const larguraN = larguraDe(String(total).replace(/\d/g, "0"), corpoN, pilha);

  const assina = assinaEm === undefined ? 0 : passa(t, assinaEm, 0.8, "expo");
  const chaoFim = logo_ ? "#ffffff" : acento;

  const conta = (
    <div style={{ opacity: comecou, display: "flex", flexDirection: "column", alignItems: deitado ? "flex-start" : "center", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14, fontVariantNumeric: "tabular-nums", lineHeight: 1, transform: deu ? `scale(${(1 + 0.08 * Math.sin(Math.min(1, bate) * Math.PI)).toFixed(4)})` : undefined, transformOrigin: deitado ? "0 60%" : "50% 60%" }}>
        <span style={{ minWidth: larguraN, textAlign: deitado ? "left" : "right", fontSize: corpoN, fontWeight: 800, letterSpacing: "-0.03em", color: viva }}>{quantas}</span>
        <span style={{ fontSize: 34, fontWeight: 600, opacity: 0.7 }}>{rotulo}</span>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {Array.from({ length: pontos }, (_, i) => { const cheio = quantas >= ((i + 1) * total) / pontos; return <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: cheio ? viva : tinta, opacity: cheio ? 1 : 0.18 }} />; })}
      </div>
    </div>
  );

  return (
    <TelaCheia em={em} ate={ate} style={{ background: chao }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", inset: 0 }}>
        <Palco chave={JSON.stringify([sala, grupos, mais, sem, acento, logo_, pilha])} postas={cena.postas} agenda={cena.agenda} cor={cor} logo={logo_} nome={MARCA.nome} pilha={pilha} pronta={pronta || letraNaPagina(pilha)} quadro={quadro} largura={width} altura={height} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha, color: tinta }}>
        <div style={{ position: "absolute", left: x0, top: topo, width: larg, height: deitado ? H : 260, display: "flex", flexDirection: "column", justifyContent: deitado ? "center" : "flex-start", textAlign: deitado ? "left" : "center" }}>
          {grande && <div style={{ fontSize: grande.corpo, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em", opacity: 1 - passa(t, some, 0.3, "entrada"), transform: `translateY(${(-40 * passa(t, some, 0.3, "entrada")).toFixed(1)}px)` }}><Linhas bloco={grande} tinta={tinta} forte={viva} /></div>}
          {!grande && !oFecho && (
            <div style={{ opacity: comecou * (fecho ? 1 - passa(t, fecho.em - 0.2, 0.2, "entrada") : 1) }}>
              {pequeno && <div style={{ fontSize: pequeno.corpo, fontWeight: 600, lineHeight: 1.2, opacity: 0.66, marginBottom: 14 }}><Linhas bloco={pequeno} tinta={tinta} forte={tinta} /></div>}
              {nome && <div key={vez} style={{ minHeight: deitado ? nome.corpo * 1.06 * 3 : undefined, fontSize: nome.corpo, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em", opacity: passa(t, lista[vez]!.em - 0.05, 0.25, "saida"), transform: `translateY(${((1 - passa(t, lista[vez]!.em - 0.05, 0.35, "saida")) * 26).toFixed(1)}px)` }}><Linhas bloco={nome} tinta={tinta} forte={viva} /></div>}
            </div>
          )}
          {oFecho && <div style={{ fontSize: oFecho.corpo, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em", opacity: fechou, transform: `translateY(${((1 - fechou) * 36).toFixed(1)}px)` }}><Linhas bloco={oFecho} tinta={tinta} forte={viva} /></div>}
          {deitado && <div style={{ marginTop: 44 }}>{conta}</div>}
        </div>
        {!deitado && <div style={{ position: "absolute", left: x0, bottom: pe + 40, width: larg }}>{conta}</div>}
        {aFonte && <div style={{ position: "absolute", left: x0, bottom: deitado ? 50 : pe - 36, width: larg, textAlign: deitado ? "left" : "center", fontSize: aFonte.corpo, fontWeight: 500, lineHeight: 1.3, opacity: 0.6 }}><Linhas bloco={aFonte} tinta={tinta} forte={tinta} /></div>}
        {assina > 0 && <div style={{ position: "absolute", left: W / 2, top: H / 2, width: Math.hypot(W, H) * 1.05, height: Math.hypot(W, H) * 1.05, borderRadius: "50%", background: chaoFim, transform: `translate(-50%, -50%) scale(${assina.toFixed(4)})` }} />}
        {assinaEm !== undefined && <Assinatura logo={logo_} nome={MARCA.nome} u={t - assinaEm} em={0.5} W={W} H={H} pilha={pilha} tinta={claro(chaoFim) ? "#15151a" : "#ffffff"} />}
      </div>
    </TelaCheia>
  );
};
