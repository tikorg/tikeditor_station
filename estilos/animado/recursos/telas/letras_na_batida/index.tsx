import React from "react";
import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01, F } from "../../take";
import { alpha, c, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { TelaCheia } from "../pecas_do_cartao";
import { cabe, claro, hex, montar, passa, porDentro, Quadro, Texto, useLetra } from "../letreiro";
import { ehJeitoVivo, LetrasVivas, type JeitoVivo } from "../letras_vivas";
import { Corre, segue, tonsDaLuz } from "../transforma";

/* AS LETRAS NA BATIDA: só texto, enorme, e cada frase chega de um jeito na batida da música. O filme é a lista
   `batidas`: o segundo de cada uma (`em`, o da batida), o texto, o `jeito` e o chão. Nada aqui é fixo: a ordem, os
   jeitos e as cores são de quem escreve. Medidas em px de um quadro cujo lado menor tem 1080, com o zero no MEIO. */

export type JeitoDaqui = "bate" | "estica" | "parede" | "volume" | "acende" | "uma" | "corta" | "atravessa" | "sobe" | "logo";
/** os daqui e os das letras vivas (telas/letras_vivas.tsx), menos a troca e a pilha de palavras: aqui quem faz isso é `uma` */
type Jeito = JeitoDaqui | Exclude<JeitoVivo, "troca" | "empilha">;
export type Batida = {
  em: number;
  /** a frase: `|` quebra a linha, *asteriscos* acendem a palavra que manda */
  texto?: string;
  jeito?: Jeito;
  /** "marca", "noite", "papel" ou "#rrggbb" */
  chao?: string;
  /** a cor do texto; sem ela, a que se lê no chão */
  tinta?: string;
  /** o som deste item, no lugar do da tela ("nenhum" cala) */
  som?: string;
};
export type LetrasNaBatidaProps = TelaBase & {
  batidas?: Batida[];
  letra?: FonteDaMarca;
  marca?: string;
  noite?: string;
  papel?: string;
  logo?: string;
};

type Cores = { marca: string; noite: string; papel: string };
type Pronta = { i: number; em: number; fim: number; jeito: Jeito; texto: string; chao: string; tinta: string; forte: string };
const SOBRA = 0.3;

/** A lista pronta: em ordem, com o fim de cada uma, o chão e as duas cores da letra. Depois de `atravessa` o chão é a cor da
    letra por onde a câmera passou. */
const preparar = (batidas: Batida[], ate: number, cores: Cores): Pronta[] => {
  const cor = (v: string | undefined, sobra: string) => (v === "marca" || v === "noite" || v === "papel" ? cores[v] : hex(v) ? v : sobra);
  const ordem = batidas.filter(b => b && Number.isFinite(b.em)).sort((a, b) => a.em - b.em);
  const prontas: Pronta[] = [];
  ordem.forEach((b, i) => {
    const antes = prontas[i - 1];
    const roda = (["noite", "marca", "papel"] as const)[i % 3]!;
    const chao = antes?.jeito === "atravessa" ? antes.tinta : cor(b.chao, cores[roda]);
    const tinta = cor(b.tinta, claro(chao) ? cores.noite : cores.papel);
    const longe = (x: string) => Math.abs(luminance(x) - luminance(chao));
    const forte = chao.toLowerCase() === cores.marca.toLowerCase() || longe(cores.marca) < 0.12 ? (claro(chao) ? "#ffffff" : cores.noite) : cores.marca;
    prontas.push({ i, em: b.em, fim: ordem[i + 1]?.em ?? ate, jeito: b.jeito ?? "bate", texto: String(b.texto ?? ""), chao, tinta, forte: longe(forte) < 0.1 ? tinta : forte });
  });
  return prontas;
};

type Ctx = { b: Pronta; u: number; d: number; W: number; H: number; pilha: string; peso: number };
/** Cai de muito perto e bate no lugar, linha por linha; a pancada treme o quadro. */
const Bate: React.FC<Ctx> = ({ b, u, d, W, H, pilha, peso }) => {
  const bloco = montar(b.texto, pilha, peso, W * 0.9, H * cabe(W, H, 0.6, 0.8), 1.9);
  const n = bloco.linhas.length;
  const passo = Math.min(0.13, (d * 0.4) / Math.max(1, n));
  const treme = bloco.linhas.reduce((v, _, i) => { const s = u - i * passo - 0.1; return s > 0 ? v + 20 * Math.exp(-s * 13) * Math.sin(s * 78 + i) : v; }, 0);
  return (
    <Quadro W={W} H={H}>
      <g transform={`translate(${treme.toFixed(2)} ${(-treme * 0.6).toFixed(2)}) scale(${(1 + 0.05 * (u / d)).toFixed(4)})`}>
        {bloco.linhas.map((l, i) => {
          const p = passa(u, i * passo, 0.13, "entrada");
          if (u < i * passo) return null;
          const s = 1 + 2.6 * (1 - p);
          return (
            <g key={i} opacity={clamp01(p * 3)} transform={`translate(0 ${l.meio.toFixed(1)}) scale(${s.toFixed(4)}) translate(0 ${(-l.meio).toFixed(1)})`}>
              <Texto bloco={bloco} pilha={pilha} peso={peso} tinta={b.tinta} forte={b.forte} so={i} />
            </g>
          );
        })}
      </g>
    </Quadro>
  );
};

/** As letras nascem achatadas no pé do quadro e se esticam até enchê-lo; paradas, elas ondulam. */
const Estica: React.FC<Ctx> = ({ b, u, d, W, H, pilha, peso }) => {
  const bloco = montar(b.texto, pilha, peso, W * 0.94, H * 0.9);
  const n = bloco.linhas.length;
  const vao = H * 0.022;
  const alto = (H * 0.86 - vao * (n - 1)) / n;
  return (
    <Quadro W={W} H={H}>
      {bloco.linhas.map((l, i) => {
        const cheia = alto / Math.max(1, l.alto);
        const pe = -H * 0.43 + (i + 1) * alto + i * vao;
        const meio = (l.de + l.ate) / 2;
        return (
          <Texto key={i} bloco={bloco} pilha={pilha} peso={peso} tinta={b.tinta} forte={b.forte} so={i}
            cada={j => {
              const at = Math.abs(j - meio) * 0.022 + i * 0.07;
              const p = passa(u, at, 0.42, "mola");
              const onda = 1 + 0.075 * Math.sin(u * 7.2 - (j - l.de) * 0.75 + i) * clamp01((u - at - 0.3) * 4);
              const sai = passa(u, d - 0.22, 0.22, "entrada");
              const k = Math.max(0.02, cheia * p * onda * (1 - 0.85 * sai));
              const cai = l.sobra * k; // (o que desce da linha de base: a cedilha)
              return { t: `translate(0 ${(pe - cai - bloco.letras[j]!.y).toFixed(2)}) scale(1 ${k.toFixed(4)})` };
            }} />
        );
      })}
    </Quadro>
  );
};

/** A parede: a frase repetida em fileiras que correm para lados opostos e freiam; a do meio é a acesa. */
const Parede: React.FC<Ctx> = ({ b, u, W, H, pilha, peso }) => {
  const frase = b.texto.replace(/[|*]/g, " ").replace(/\s+/g, " ").trim();
  const n = W > H ? 5 : 9;
  const alto = (H * 1.32) / n;
  const uma = montar(frase, pilha, peso, 1e6, alto * 0.8, 1, 1);
  const largo = uma.larg + alto * 0.42;
  const vezes = Math.ceil((W * 1.7) / largo) + 2;
  const anda = 1500 * (1 - Math.exp(-3.4 * u)) + 90 * u;
  const meio = (n - 1) / 2;
  return (
    <Quadro W={W} H={H}>
      <g transform={`rotate(-7) scale(${(1.02 + 0.05 * passa(u, 0, 0.8, "saida")).toFixed(4)})`}>
        <rect x={-W * 1.2} width={W * 2.4} y={-alto / 2} height={alto} fill={b.forte} />
        {Array.from({ length: n }, (_, k) => {
          const lado = k % 2 ? 1 : -1;
          const x = ((lado * anda) % largo) - (vezes / 2) * largo + (k % 3) * largo * 0.31;
          const acesa = k === meio;
          const chega = passa(u, Math.abs(k - meio) * 0.035, 0.22, "saida");
          return (
            <g key={k} opacity={chega} transform={`translate(${x.toFixed(1)} ${((k - meio) * alto).toFixed(1)})`}>
              {Array.from({ length: vezes }, (_v, m) => (
                <g key={m} transform={`translate(${(m * largo + uma.larg / 2).toFixed(1)} 0)`}>
                  <Texto bloco={uma} pilha={pilha} peso={peso} tinta={acesa ? (claro(b.forte) ? "#101012" : "#ffffff") : b.tinta} forte={b.tinta} contorno={acesa || (k + m) % 2 ? undefined : alto * 0.018} />
                </g>
              ))}
            </g>
          );
        })}
      </g>
    </Quadro>
  );
};

/** Quanto a perspectiva aperta (px): menor, mais funda. */
const LENTE = 1500;
const FUNDURA = 230;
/** A palavra com volume: gira de lado até ficar de frente e continua virando devagar. As fatias são planos paralelos, e um
    plano paralelo visto do mesmo olho é o mesmo desenho em outro tamanho: todas cabem num desenho só, deitado no plano da
    frente. Uma camada do navegador por fatia, vezes o borrão da câmera, tomaria gigabytes da máquina. */
const Volume: React.FC<Ctx> = ({ b, u, d, W, H, pilha, peso }) => {
  const bloco = montar(b.texto, pilha, peso, W * cabe(W, H, 0.86, 0.72), H * cabe(W, H, 0.5, 0.66), 1.8);
  const camadas = 34;
  const vira = segue(u, -80, [[0, 0.62, 30, "saida"], [0.35, Math.max(0.5, d), -27, "meio"]]);
  const tomba = segue(u, 26, [[0, 0.6, -9, "saida"], [0.4, Math.max(0.5, d), 8, "meio"]]);
  const cresce = segue(u, 0.45, [[0, 0.4, 1, "saida"], [0.4, d, 1.07, "meio"]]);
  const [luz, , beira] = tonsDaLuz(b.tinta, 1.5);
  const rad = Math.PI / 180;
  // onde está o olho, visto da palavra
  const olho = [-LENTE * Math.cos(tomba * rad) * Math.sin(vira * rad), LENTE * Math.sin(tomba * rad), LENTE * Math.cos(tomba * rad) * Math.cos(vira * rad)] as const;
  const frente = FUNDURA / 2;
  return (
    <Quadro W={W} H={H} style={{ transform: `perspective(${LENTE}px) scale(${cresce.toFixed(4)}) rotateX(${tomba.toFixed(3)}deg) rotateY(${vira.toFixed(3)}deg) translateZ(${frente}px)` }}>
      {Array.from({ length: camadas }, (_, k) => {
        const f = k / (camadas - 1); // 0 no fundo, 1 na frente
        const t = (olho[2] - frente) / (olho[2] - (f - 0.5) * FUNDURA);
        const lado = mix(mix(b.tinta, "#000000", 0.62), mix(b.tinta, "#000000", 0.34), f);
        const ladoForte = mix(mix(b.forte, "#000000", 0.62), mix(b.forte, "#000000", 0.34), f);
        return (
          <g key={k} transform={`translate(${(olho[0] * (1 - t)).toFixed(2)} ${(olho[1] * (1 - t)).toFixed(2)}) scale(${t.toFixed(5)})`}>
            <Texto bloco={bloco} pilha={pilha} peso={peso} tinta={f === 1 ? mix(luz, beira, 0.1) : lado} forte={f === 1 ? b.forte : ladoForte} />
          </g>
        );
      })}
    </Quadro>
  );
};

/** O escuro com a palavra só em contorno: um risco de luz atravessa e acende as letras. */
const Acende: React.FC<Ctx> = ({ b, u, d, W, H, pilha, peso }) => {
  const bloco = montar(b.texto, pilha, peso, W * 0.88, H * cabe(W, H, 0.56, 0.78), 1.8);
  const id = React.useId();
  const vai = passa(u, Math.min(0.14, d * 0.12), Math.min(0.5, d * 0.42), "meio");
  const x = -W * 0.62 + vai * W * 1.24;
  const aceso = clamp01((vai - 0.9) * 10);
  const pisca = aceso * (0.88 + 0.12 * Math.sin(u * 23) * Math.exp(-(u - 0.6) * 2));
  const cor = b.forte;
  const letras = (props: Partial<React.ComponentProps<typeof Texto>>) => <Texto bloco={bloco} pilha={pilha} peso={peso} tinta={b.tinta} forte={cor} {...props} />;
  return (
    <>
      <Quadro W={W} H={H}>
        <defs>
          <clipPath id={`${id}a`}><rect x={-W} y={-H} width={x + W} height={2 * H} /></clipPath>
          <radialGradient id={`${id}b`}><stop offset="0" stopColor={cor} stopOpacity={0.5} /><stop offset="1" stopColor={cor} stopOpacity={0} /></radialGradient>
        </defs>
        <ellipse cx={0} cy={0} rx={W * 0.75} ry={H * 0.42} fill={`url(#${id}b)`} opacity={0.75 * vai * (0.9 + 0.1 * Math.sin(u * 3))} />
        <g transform={`scale(${(1 + 0.05 * (u / d)).toFixed(4)})`}>
          {letras({ contorno: 2.5, tinta: alpha(b.tinta, 0.26), forte: alpha(cor, 0.4) })}
          <g clipPath={`url(#${id}a)`}>
            <g style={{ filter: `blur(${(34 * (0.8 + 0.2 * pisca)).toFixed(1)}px)` }} opacity={0.95}>{letras({ tinta: cor })}</g>
            <g style={{ filter: "blur(9px)" }} opacity={0.8}>{letras({ tinta: cor })}</g>
            {letras({ tinta: mix(b.tinta, cor, 0.1), forte: mix("#ffffff", cor, 0.22) })}
          </g>
        </g>
        {vai > 0 && vai < 1 && Array.from({ length: 46 }, (_, k) => {
          const s = (v: number) => { const q = Math.sin(k * 91.7 + v * 47.3) * 43758.5453; return q - Math.floor(q); };
          const nasce = s(1) * 0.95;
          const idade = (vai - nasce) * 0.6;
          if (idade <= 0) return null;
          const px = -W * 0.62 + nasce * W * 1.24 + (s(2) - 0.35) * 900 * idade;
          const py = (s(3) - 0.5) * bloco.alt * 1.1 + (s(4) - 0.6) * 700 * idade + 900 * idade * idade;
          return <circle key={k} cx={px} cy={py} r={(1 - idade / 0.6) * (2 + 5 * s(5))} fill={mix(cor, "#ffffff", 0.6)} />;
        })}
      </Quadro>
      {vai > 0 && vai < 1 && (
        <Quadro W={W} H={H} style={{ mixBlendMode: "screen" }}>
          <g transform={`translate(${x.toFixed(1)} 0) rotate(8)`}>
            <ellipse rx={150} ry={H * 0.7} fill={`url(#${id}b)`} />
            <ellipse rx={7} ry={H * 0.62} fill="#ffffff" style={{ filter: "blur(3px)" }} />
          </g>
        </Quadro>
      )}
    </>
  );
};

/** Uma palavra de cada vez, cheia, no mesmo passo; o chão e a letra trocam de cor a cada uma. */
const Uma: React.FC<Ctx> = ({ b, u, d, W, H, pilha, peso }) => {
  const palavras = b.texto.replace(/\|/g, " ").split(/\s+/).filter(Boolean);
  const passo = Math.max(1 / FPS, d / Math.max(1, palavras.length));
  const i = Math.min(palavras.length - 1, Math.max(0, Math.floor(u / passo + 1e-4)));
  const p = palavras[i] ?? "";
  const forte = p.includes("*");
  const vez = i % 2 === 1;
  const chao = forte ? b.forte : vez ? b.tinta : b.chao;
  const tinta = forte ? (claro(b.forte) ? "#101012" : "#ffffff") : vez ? b.chao : b.tinta;
  const bloco = montar(p.replace(/\*/g, ""), pilha, peso, W * (0.9 - 0.12 * (i % 3 === 1 ? 1 : 0)), H * cabe(W, H, 0.46, 0.56), 2);
  const s = u - i * passo;
  const e = 1 + 0.22 * (1 - passa(s, 0, 0.1, "saida")) + 0.05 * (s / passo);
  return (
    <AbsoluteFill style={{ background: chao }}>
      <Quadro W={W} H={H}>
        <g transform={`scale(${e.toFixed(4)}) rotate(${((i % 2 ? 1 : -1) * 2.2 * (1 - passa(s, 0, 0.16, "saida"))).toFixed(3)})`}>
          <Texto bloco={bloco} pilha={pilha} peso={peso} tinta={tinta} forte={tinta} />
        </g>
      </Quadro>
    </AbsoluteFill>
  );
};

/** Duas metades cortadas na diagonal se encontram na batida; no fim elas se abrem e mostram a próxima cena. */
const Corta: React.FC<Ctx> = ({ b, u, d, W, H, pilha, peso }) => {
  const bloco = montar(b.texto, pilha, peso, W * 0.92, H * cabe(W, H, 0.6, 0.78), 1.9);
  const id = React.useId();
  const chega = passa(u, 0, 0.17, "saida");
  const abre = passa(u, d - 0.02, SOBRA - 0.04, "entrada");
  const g = -14;
  const longe = Math.hypot(W, H);
  const ao = (1 - chega) * longe * 0.9;
  const treme = u > 0.15 ? 14 * Math.exp(-(u - 0.15) * 12) * Math.sin(u * 80) : 0;
  const folga = 9 * passa(u, 0.17, 0.5, "saida");
  return (
    <Quadro W={W} H={H}>
      <defs>
        {[-1, 1].map(l => <clipPath key={l} id={`${id}${l}`}><rect transform={`rotate(${g})`} x={-longe} width={2 * longe} y={l < 0 ? -longe : 0} height={longe} /></clipPath>)}
      </defs>
      {[-1, 1].map(l => {
        const a = (g * Math.PI) / 180;
        const [vx, vy] = [Math.cos(a) * l * (ao + folga), Math.sin(a) * l * (ao + folga)];
        const [nx, ny] = [Math.sin(-a) * l * abre * longe * 0.62, Math.cos(a) * l * abre * longe * 0.62];
        return (
          <g key={l} transform={`translate(${(vx + nx + treme).toFixed(1)} ${(vy + ny).toFixed(1)})`}>
            <g clipPath={`url(#${id}${l})`}>
              <rect x={-longe} y={-longe} width={2 * longe} height={2 * longe} fill={l < 0 ? b.chao : mix(b.chao, claro(b.chao) ? "#000000" : "#ffffff", 0.05)} />
              <g transform={`scale(${(1 + 0.04 * (u / d)).toFixed(4)})`}><Texto bloco={bloco} pilha={pilha} peso={peso} tinta={b.tinta} forte={b.forte} /></g>
            </g>
          </g>
        );
      })}
      {chega > 0.9 && u < 0.42 && <rect transform={`rotate(${g})`} x={-longe} width={2 * longe} y={-5 * (1 - passa(u, 0.17, 0.25, "saida"))} height={10 * (1 - passa(u, 0.17, 0.25, "saida"))} fill="#ffffff" />}
    </Quadro>
  );
};

/** As letras sobem de trás de uma linha; no fim a câmera entra por dentro de uma delas, e a cor dela é o próximo chão. */
const Atravessa: React.FC<Ctx & { entra?: boolean }> = ({ b, u, d, W, H, pilha, peso, entra = true }) => {
  const bloco = montar(b.texto, pilha, peso, W * 0.88, H * cabe(W, H, 0.56, 0.78), 1.8);
  const id = React.useId();
  const alvo = porDentro(bloco, pilha, peso);
  const vai = entra ? passa(u, d - 0.46, 0.46, "entrada") : 0;
  const s = (1 + 0.05 * (u / d)) * Math.exp(vai * Math.log(Math.max(40, (2.6 * Math.hypot(W, H)) / Math.max(4, alvo.r))));
  const m = vai; // o ponto da letra vem para o meio enquanto ela cresce
  return (
    <Quadro W={W} H={H}>
      <defs>{bloco.linhas.map((l, i) => <clipPath key={i} id={`${id}${i}`}><rect x={-W * 4} width={W * 8} y={l.topo - 14} height={l.alto + l.sobra + 26} /></clipPath>)}</defs>
      <g transform={`translate(${(alvo.x * (1 - m)).toFixed(2)} ${(alvo.y * (1 - m)).toFixed(2)}) scale(${s.toFixed(4)}) translate(${(-alvo.x).toFixed(2)} ${(-alvo.y).toFixed(2)})`}>
        {bloco.linhas.map((l, i) => (
          <g key={i} clipPath={u < 0.9 && vai === 0 ? `url(#${id}${i})` : undefined}>
            <Texto bloco={bloco} pilha={pilha} peso={peso} tinta={b.tinta} forte={entra ? b.tinta : b.forte} so={i}
              cada={j => { const p = passa(u, (j - l.de) * 0.022 + i * 0.09, 0.36, "saida"); return p >= 1 ? undefined : { t: `translate(0 ${((1 - p) * (l.alto + l.sobra + 30)).toFixed(2)})` }; }} />
          </g>
        ))}
      </g>
    </Quadro>
  );
};

/** A assinatura: a logo da conta (ou o nome dela) pousa e fica quieta. */
const Logo: React.FC<Ctx & { logo?: string }> = ({ b, u, W, H, pilha, peso, logo }) => {
  const p = passa(u, 0, 0.34, "mola");
  const s = (0.55 + 0.45 * p) * (1 + 0.012 * u);
  if (!logo) return <Quadro W={W} H={H}><g transform={`scale(${s.toFixed(4)})`} opacity={clamp01(u * 14)}><Texto bloco={montar(b.texto || MARCA.nome, pilha, peso, W * 0.74, H * 0.3)} pilha={pilha} peso={peso} tinta={b.tinta} forte={b.forte} /></g></Quadro>;
  return (
    <AbsoluteFill style={{ display: "grid", placeItems: "center", opacity: clamp01(u * 14), transform: `scale(${s.toFixed(4)})` }}>
      <Img src={logo} style={{ maxWidth: Math.min(W * 0.7, 900), maxHeight: H * 0.3, objectFit: "contain" }} />
    </AbsoluteFill>
  );
};

/** Quanto do começo e do fim de cada jeito corre a ponto de borrar. */
const CORRE: Record<JeitoDaqui, [comeco: number, fim: number]> = { bate: [0.6, 0], estica: [0.5, 0.16], parede: [0.9, 0], volume: [0.6, 0], acende: [0, 0], uma: [0, 0], corta: [0.2, 0], atravessa: [0.45, 0.46], sobe: [0.45, 0], logo: [0.25, 0] };

const Cena: React.FC<{ b: Pronta; W: number; H: number; pilha: string; peso: number; logo?: string }> = ({ b, W, H, pilha, peso, logo }) => {
  // (o primeiro quadro do vídeo é a capa: a primeira frase já está no lugar)
  const u = Math.max(0, useCurrentFrame() / FPS - b.em) + (b.i === 0 ? 0.3 : 0);
  const ctx: Ctx = { b, u, d: Math.max(0.2, b.fim - b.em), W, H, pilha, peso };
  const [luz, base, beira] = tonsDaLuz(b.chao, claro(b.chao) ? 0.5 : 1);
  const semChao = b.jeito === "corta";
  return (
    <AbsoluteFill style={{ background: semChao ? undefined : `radial-gradient(circle ${Math.hypot(W, H) * 0.5}px at 50% 50%, ${luz} 0%, ${base} 60%, ${beira} 100%)`, overflow: "hidden" }}>
      {b.jeito === "bate" && <Bate {...ctx} />}
      {b.jeito === "estica" && <Estica {...ctx} />}
      {b.jeito === "parede" && <Parede {...ctx} />}
      {b.jeito === "volume" && <Volume {...ctx} />}
      {b.jeito === "acende" && <Acende {...ctx} />}
      {b.jeito === "uma" && <Uma {...ctx} />}
      {b.jeito === "corta" && <Corta {...ctx} />}
      {b.jeito === "atravessa" && <Atravessa {...ctx} />}
      {b.jeito === "sobe" && <Atravessa {...ctx} entra={false} />}
      {b.jeito === "logo" && <Logo {...ctx} logo={logo} />}
      {ehJeitoVivo(b.jeito) && (
        <Quadro W={W} H={H}>
          <LetrasVivas jeito={b.jeito} texto={b.jeito === "roda" ? b.texto : b.texto.toLocaleUpperCase("pt-BR")} u={u} larg={W * 0.86} alt={H * (b.jeito === "fileiras" ? 0.96 : cabe(W, H, 0.5, 0.7))} quadro={W} pilha={pilha} peso={peso} tinta={b.tinta} forte={b.forte} />
        </Quadro>
      )}
    </AbsoluteFill>
  );
};

export const LetrasNaBatida: React.FC<LetrasNaBatidaProps> = ({ em, ate, batidas = [], letra = "Anton", marca, noite = "#0d0d10", papel = "#f4f1ea", logo }) => {
  const { width, height } = useLayout();
  const arquivo = useArquivo();
  const quadro = useCurrentFrame();
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const cores = { marca: hex(marca) ? marca : hex(c.accent) ? c.accent : "#ff5a1f", noite, papel };
  const prontas = React.useMemo(() => preparar(batidas, ate, cores), [batidas, ate, cores.marca, noite, papel]);
  const pilha = `"${fonteDaMarca(letra) ?? fonteDaMarca("Anton")}"`;
  const peso = letra === "Anton" || letra === "Bebas Neue" || letra === "Archivo Black" || letra === "Space Mono" ? 400 : 900;
  useLetra(pilha);
  const agora = prontas.filter(b => quadro >= F(b.em) && quadro < F(b.fim));
  // quem se abre no fim (`corta`) fica por cima da cena seguinte até sair do quadro
  const saindo = prontas.filter(b => b.jeito === "corta" && quadro >= F(b.fim) && quadro < F(b.fim + SOBRA) && b.fim < ate);
  return (
    <TelaCheia em={em} ate={ate} style={{ background: prontas[0]?.chao ?? noite }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden" }}>
        {[...agora, ...saindo].map(b => {
          const u = quadro / FPS - b.em;
          const [comeco, fim] = ehJeitoVivo(b.jeito) ? [["corre", "eco", "fileiras", "junta"].includes(b.jeito) ? 0.45 : 0, 0] : CORRE[b.jeito];
          const corre = (b.i > 0 && u < comeco) || u > b.fim - b.em - fim;
          return <Corre key={b.i} px={corre ? 9 : 0} amostras={b.jeito === "estica" ? 22 : 10}><Cena b={b} W={W} H={H} pilha={pilha} peso={peso} logo={logo ? arquivo(logo) : logoDaMarca() ?? undefined} /></Corre>;
        })}
      </div>
    </TelaCheia>
  );
};
