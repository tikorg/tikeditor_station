import { Fragment, useId } from "react";
import { fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Aviso, Cabecalho, Cenario, letraDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { chega, meio, pousa } from "../escuro";
import { BOCA, CILIOS, CONTORNO, LADO, OLHO, REGIOES, SOBRANCELHA, type Musculo, type Regiao } from "./rosto";

/* REGIÕES DO ROSTO (2026-12-20): um rosto de frente que se desenha em linha e mostra, uma por vez, as regiões que a
   fala cita: a mira chega na região, a câmera se aproxima dela, o músculo debaixo aparece (se pedido) e o nome sai
   pelo fio. É um desenho de livro, nunca uma foto nem o paciente; não ensina onde aplicar nada. */

export type RegioesRostoProps = TelaBase & {
  /** "cartao" (padrão): um painel; "cheia": o quadro inteiro */
  forma?: FormaDaCena;
  /** a linha pequena e o título no alto (opcionais) */
  rotulo?: string;
  nome?: string;
  /** as regiões, cada uma na palavra dela */
  itens?: { regiao: Regiao; nome: string; nota?: string; em: number }[];
  /** o músculo debaixo de cada região aparece com ela */
  musculos?: boolean;
  /** a câmera chega perto da região da vez (padrão sim) */
  aproxima?: boolean;
  /** o tom da pele do desenho */
  pele?: "clara" | "media" | "escura";
  aviso?: string;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const PELES = {
  clara: { luz: "#ffffff", meio: "#fbf3ef", borda: "#f0dfd8", fio: "#1a2235", pelo: "#39322f", boca: "#d9a79c" },
  media: { luz: "#ecc9a8", meio: "#dfb48d", borda: "#c99a72", fio: "#2b1c14", pelo: "#2b211c", boca: "#b8705c" },
  escura: { luz: "#9a6a4b", meio: "#85573b", borda: "#69422b", fio: "#1c100a", pelo: "#170f0b", boca: "#6d3a30" },
} as const;

const Par: React.FC<{ so?: boolean; children: React.ReactNode }> = ({ so, children }) =>
  so ? (
    <>{children}</>
  ) : (
    <>
      <g>{children}</g>
      <g transform="scale(-1 1)">{children}</g>
    </>
  );

export const RegioesRosto: React.FC<RegioesRostoProps> = ({ em, ate, lado, forma, rotulo, nome, itens, musculos = false, aproxima = true, pele = "clara", aviso = "ilustração", cor, letra, entrada, saida }) => {
  const id = useId().replace(/[^\w-]/g, "");
  const k = tonsDaCena(cor);
  const tom = PELES[pele] ?? PELES.clara;
  // o fio da mira se lê no chão claro e na pele
  const mira = mix(k.base, "#1b3f9c", 0.45);
  const tinta = "#141c2e";
  const chao = mix(k.base, "#f4f7fb", 0.96);
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.nome === "string" && Object.hasOwn(REGIOES, i.regiao)).slice(0, 6);
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} claro cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        const alta = H > 1000;
        const titulo = Boolean(rotulo || nome);
        const topo = titulo && alta ? 120 : 0;
        // deitado: o rosto à esquerda e os nomes à direita; em pé (quadro inteiro de Reels): o nome embaixo do rosto
        const base = alta ? 1.14 : 1.12;
        // em pé o rosto inteiro fica à vista (o nome vai embaixo dele); deitado a câmera chega perto de verdade
        const perto = alta ? 0 : 0.62;
        const [cx, cy] = alta ? [W / 2, topo + 432] : [290, topo + (H - topo) / 2 + 6];
        const forca = lista.map((it, i) => chega(t, it.em, 0.5) * (lista[i + 1] ? 1 - chega(t, lista[i + 1]!.em - 0.1, 0.35) : 1));
        let [z, dx, dy] = [1, 0, 0];
        if (aproxima)
          for (const it of lista) {
            const a = REGIOES[it.regiao];
            const q = meio(t, it.em - 0.15, 0.9);
            z = mix2(z, 1 + (a.zoom - 1) * (alta ? 0.12 : perto), q);
            dx = mix2(dx, (a.par ? a.cx * 0.5 : a.cx) * perto, q);
            dy = mix2(dy, a.cy * perto, q);
          }
        const s = base * z * (1 + 0.004 * Math.sin(t * 0.9));
        const ponto = (x: number, y: number): [number, number] => [cx + (x - dx) * s, cy + (y - dy) * s];
        const risca = (d: string, i: number, w: number, cor: string = tom.fio) => {
          const q = meio(t, em + 0.15 + i * 0.045, 0.8);
          return q <= 0 ? null : <path key={i} d={d} fill="none" stroke={cor} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - q} />;
        };
        const corpo = chega(t, em + 0.6, 0.7);
        const carne = (m: Musculo, q: number, chave: number) => (
          <Par key={chave} so={m.meio}>
            <g opacity={q}>
              {m.forma && <path d={m.forma} fill={`url(#${id}m)`} />}
              {m.faixa?.map(([d, w], i) => <path key={i} d={d} fill="none" stroke="#c9705f" strokeWidth={w} strokeLinecap="round" opacity={0.92} />)}
              {m.fibras?.map((d, i) => <path key={i} d={d} fill="none" stroke={i % 2 ? "#f3c9bd" : "#8f3f35"} strokeWidth={1.5} opacity={0.6} />)}
            </g>
          </Par>
        );
        return (
          <>
            <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              <defs>
                <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#e3a08f" />
                  <stop offset=".55" stopColor="#c9705f" />
                  <stop offset="1" stopColor="#a94e42" />
                </linearGradient>
                <radialGradient id={`${id}p`} cx=".5" cy=".42" r=".62">
                  <stop offset="0" stopColor={tom.luz} />
                  <stop offset=".72" stopColor={tom.meio} />
                  <stop offset="1" stopColor={tom.borda} />
                </radialGradient>
                <radialGradient id={`${id}i`}>
                  <stop offset="0" stopColor="#6b5646" />
                  <stop offset=".7" stopColor="#84694f" />
                  <stop offset="1" stopColor="#3b2c22" />
                </radialGradient>
                {/* o pescoço some para baixo: um corte reto ficava solto no ar */}
                {[["c", tom.borda], ["f", tom.fio]].map(([k, cor]) => (
                  <linearGradient key={k} id={`${id}${k}`} gradientUnits="userSpaceOnUse" x1="0" y1="262" x2="0" y2="338">
                    <stop offset="0" stopColor={cor} />
                    <stop offset="1" stopColor={cor} stopOpacity="0" />
                  </linearGradient>
                ))}
                <clipPath id={`${id}o`}>
                  <path d={OLHO} />
                </clipPath>
              </defs>
              <g transform={`translate(${(cx - dx * s).toFixed(2)} ${(cy - dy * s).toFixed(2)}) scale(${s.toFixed(4)})`}>
                <path d="M-124 204 C -122 260, -128 300, -150 340 L 150 340 C 128 300, 122 260, 124 204 Z" fill={`url(#${id}c)`} opacity={corpo * 0.7} />
                <Par>
                  <path d={LADO.orelha} fill={tom.borda} opacity={corpo} />
                </Par>
                <path d={CONTORNO} fill={`url(#${id}p)`} opacity={corpo} />
                {musculos && lista.map((it, i) => (REGIOES[it.regiao].musculo && forca[i]! > 0 ? carne(REGIOES[it.regiao].musculo!, forca[i]!, i) : null))}
                {/* a região, pintada de leve, quando o músculo não aparece */}
                {lista.map((it, i) => {
                  const a = REGIOES[it.regiao];
                  return forca[i]! > 0 && !(musculos && a.musculo) ? (
                    <Par key={i} so={!a.par}>
                      <ellipse cx={a.cx} cy={a.cy} rx={a.rx * 0.94} ry={a.ry * 0.94} fill={mira} opacity={forca[i]! * 0.2} />
                    </Par>
                  ) : null;
                })}
                <Par>
                  <path d={SOBRANCELHA} fill={tom.pelo} opacity={corpo} />
                  <g opacity={corpo}>
                    <path d={OLHO} fill="#ffffff" />
                    <g clipPath={`url(#${id}o)`}>
                      <circle cx={89} cy={-8} r={19} fill={`url(#${id}i)`} />
                      <circle cx={89} cy={-8} r={8.5} fill="#10151f" />
                      <path d="M38 -14 C 60 -38, 110 -40, 140 -10 L 140 -40 L 38 -40 Z" fill="#1a2235" opacity={0.14} />
                    </g>
                  </g>
                  {Object.values(LADO).map((d, i) => risca(d, i, i < 2 ? 3.6 : 2.8, d === LADO.pescoco ? `url(#${id}f)` : tom.fio))}
                  {risca(CILIOS, 12, 2.2)}
                </Par>
                <g opacity={corpo}>
                  {[82, -96].map(x => (
                    <circle key={x} cx={x + 13} cy={-15} r={4} fill="#ffffff" />
                  ))}
                </g>
                <path d={BOCA} fill={tom.boca} opacity={corpo * 0.75} />
                <path d="M-74 180 C -48 184, 48 184, 74 180" fill="none" stroke={mix(tom.boca, tom.fio, 0.45)} strokeWidth={2.6} opacity={corpo} />
                {/* a mira */}
                {lista.map((it, i) => {
                  const a = REGIOES[it.regiao];
                  const q = forca[i]!;
                  if (q <= 0) return null;
                  const [rx, ry] = [a.rx * (1.3 - 0.3 * q), a.ry * (1.3 - 0.3 * q)];
                  const g = 13 / Math.max(1, z);
                  return (
                    <Par key={i} so={!a.par}>
                      <g opacity={q} stroke={mira} strokeWidth={3 / Math.max(1, z * 0.8)} fill="none">
                        <ellipse cx={a.cx} cy={a.cy} rx={rx} ry={ry} strokeDasharray="11 8" strokeDashoffset={-t * 14} />
                        <path d={`M${a.cx} ${a.cy - ry - g}v${g * 1.5}M${a.cx} ${a.cy + ry + g}v${-g * 1.5}M${a.cx - rx - g} ${a.cy}h${g * 1.5}M${a.cx + rx + g} ${a.cy}h${-g * 1.5}`} />
                      </g>
                    </Par>
                  );
                })}
              </g>
            </svg>
            {alta ? (
              // o rosto some antes do título, e o pescoço antes do nome
              <div style={{ position: "absolute", inset: -900, background: `linear-gradient(180deg, ${chao} ${900 + (topo ? 160 : 0)}px, transparent ${900 + (topo ? 178 : 10)}px), linear-gradient(0deg, ${chao} ${900 + 215}px, transparent ${900 + 330}px)` }} />
            ) : (
              <div style={{ position: "absolute", left: 530, right: -900, top: -900, bottom: -900, background: `linear-gradient(90deg, transparent, ${chao} 66px)` }} />
            )}
            <div style={{ position: "absolute", left: alta ? 0 : 554, top: alta ? 0 : 56 }}>
              <Cabecalho t={t} em={em} rotulo={rotulo} nome={nome} k={{ ...k, fio: mira, texto: tinta }} letra={letra} largura={alta ? 560 : 280} />
            </div>
            {lista.map((it, i) => {
              const a = REGIOES[it.regiao];
              const q = pousa(t, it.em + 0.12, 0.45);
              if (q <= 0) return null;
              const vez = forca[i]!;
              const [px, py] = ponto(a.cx + a.rx, a.cy);
              if (alta) {
                // um nome por vez, embaixo do rosto, com o fio subindo até a região
                if (vez <= 0.01) return null;
                const y = H - 190;
                const [fx, fy] = ponto(a.cx, a.cy + a.ry);
                return (
                  <Fragment key={i}>
                    <Fio de={[fx, fy]} para={[W / 2, y - 14]} q={vez} cor={mira} W={W} H={H} />
                    <div style={{ position: "absolute", left: 0, width: W, top: y, textAlign: "center", opacity: vez, transform: `translateY(${((1 - Math.min(1, q)) * 22).toFixed(1)}px)` }}>
                      <Nome i={i} nome={it.nome} nota={it.nota} letra={letra} tinta={tinta} corpo={66} />
                    </div>
                  </Fragment>
                );
              }
              // deitado: a lista à direita guarda os nomes já ditos; o da vez tem o fio e a nota
              const teto = titulo ? 190 : 60;
              const passo = Math.min(150, (H - teto - 70) / lista.length);
              const y = teto + (H - teto) / 2 + (i - (lista.length - 1) / 2) * passo;
              return (
                <Fragment key={i}>
                  <Fio de={[px, py]} para={[588, y]} q={vez} cor={mira} W={W} H={H} />
                  <div style={{ position: "absolute", left: 606, width: W - 606 - 34, top: y, opacity: Math.min(1, q * 1.6) * (0.5 + 0.5 * vez), transform: `translateY(-50%) translateX(${((1 - Math.min(1, q)) * 24).toFixed(1)}px)` }}>
                    <Nome i={i} nome={it.nome} nota={it.nota} letra={letra} tinta={tinta} corpo={Math.min(46, 280 / (0.56 * Math.max(5, Math.max(...it.nome.split(" ").map(p => p.length)))))} />
                  </div>
                </Fragment>
              );
            })}
            <Aviso t={t} em={em} texto={aviso} cor="#5a6782" ponto={mira} />
          </>
        );
      }}
    </Cenario>
  );
};

const mix2 = (a: number, b: number, q: number) => a + (b - a) * q;

const Fio: React.FC<{ de: [number, number]; para: [number, number]; q: number; cor: string; W: number; H: number }> = ({ de, para, q, cor, W, H }) =>
  q <= 0 ? null : (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d={`M${de[0].toFixed(1)} ${de[1].toFixed(1)} L${para[0].toFixed(1)} ${para[1].toFixed(1)}`} fill="none" stroke={cor} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - q} />
      <circle cx={de[0]} cy={de[1]} r={9 * q} fill="#ffffff" stroke={cor} strokeWidth={4} />
    </svg>
  );

const Nome: React.FC<{ i: number; nome: string; nota?: string; letra?: LetraDaCena; tinta: string; corpo: number }> = ({ i, nome, nota, letra, tinta, corpo }) => (
  <>
    <Pedaco id={`itens.${i}`}>
      <div style={{ fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: corpo, lineHeight: 1.08, letterSpacing: "-.02em", color: tinta }}>{nome}</div>
    </Pedaco>
    {nota && <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 26, lineHeight: 1.25, marginTop: 8, color: "#4e5d7b" }}>{nota}</div>}
  </>
);
