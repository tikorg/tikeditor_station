import { useId, useMemo } from "react";
import { fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Aviso, Cabecalho, Cenario, letraDaCena, NumeroDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena, type TonsDaCena } from "../cenario";
import { chega, meio, pousa } from "../escuro";
import { bloco, cilindro, emOrdem, iluminar, olhar, sombra, sorte, traco, type Olhar, type Solido } from "../espaco";
import { COMODOS, MOVEIS, PAREDES, type Comodo, type Movel } from "./casa";

/* PLANTA (2026-12-20): a planta de um apartamento que nasce como desenho técnico azul, levanta as paredes, vira piso
   de madeira e recebe os móveis, um ambiente por vez; as etiquetas dizem cada cômodo na hora em que ele é dito, e a
   metragem conta junto. O número começa grande ao lado e sobe para o canto quando a planta toma o quadro.
   Desenhada com contas (`espaco.ts`), sem WebGL. A casa é a da biblioteca (`casa.ts`). */

export type PlantaProps = TelaBase & {
  /** "cartao" (padrão): um painel; "cheia": o quadro inteiro */
  forma?: FormaDaCena;
  /** a linha pequena e o nome no alto */
  rotulo?: string;
  nome?: string;
  /** a metragem que conta, e a unidade (padrão "m²") */
  area?: number;
  unidade?: string;
  /** quando a metragem é dita (as paredes sobem até aí) e quando os móveis caem no lugar */
  ergueEm?: number;
  mobiliaEm?: number;
  /** as etiquetas dos cômodos, cada uma na palavra dela */
  itens?: { comodo?: Comodo; nome: string; area?: number; em: number }[];
  /** o aviso do canto (padrão "imagem ilustrativa"; "" tira) */
  aviso?: string;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

type Peca = (Solido & { parede: number }) | (Movel & { grupo: number; ordem: number; parede?: undefined });

/** Tudo o que fica em pé, do fundo para a frente (uma vez só: a ordem não muda com a câmera). */
const naOrdem = (): Peca[] => {
  const paredes: Peca[] = PAREDES.map(([x1, z1, x2, z2, alt = 1.25], i) => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, w: Math.abs(x2 - x1) + 0.15, d: Math.abs(z2 - z1) + 0.15, h: alt, cor: "#f2eee7", parede: i }));
  const moveis: Peca[] = MOVEIS.flatMap((g, grupo) => g.map((m, ordem) => ({ ...m, grupo, ordem })));
  const tudo = [...paredes, ...moveis];
  return emOrdem(tudo).map(i => tudo[i]!);
};

const chao = (ver: Olhar, x0: number, z0: number, x1: number, z1: number) => traco([ver(x0, 0, z1), ver(x0, 0, z0), ver(x1, 0, z0), ver(x1, 0, z1)]);

/** As tábuas de um piso, em dois tons (dois desenhos, não duzentos). */
const tabuas = (ver: Olhar, x0: number, z0: number, x1: number, z1: number, semente: number) => {
  const tons = ["", ""];
  const n = Math.round((z1 - z0) / 0.24);
  for (let i = 0; i < n; i++) {
    const a = z0 + ((z1 - z0) * i) / n;
    const b = z0 + ((z1 - z0) * (i + 1)) / n;
    for (let x = x0 - sorte(semente + i) * 1.4; x < x1; x += 1.5) {
      const s = sorte(semente * 7 + i * 3.1 + Math.round(x * 10));
      if (s > 0.34 && s < 0.62) continue;
      tons[s < 0.5 ? 0 : 1] += chao(ver, Math.max(x0, x), a, Math.min(x1, x + 1.47), b - 0.012);
    }
  }
  return tons;
};

const Casa: React.FC<{ W: number; H: number; t: number; em: number; ergue: number; mobilia: number; k: TonsDaCena; ver: Olhar; escala: number }> = ({ W, H, t, em, ergue, mobilia, k, ver, escala }) => {
  const pecas = useMemo(naOrdem, []);
  const piso0 = `piso${useId().replace(/[^\w-]/g, "")}`;
  const real = meio(t, ergue + 0.35, 0.9);
  const cor = (a: string) => mix(k.azul, a, real);
  const laje = bloco(ver, { x: 0, z: 0, y: -0.32, w: 9.4, d: 8.4, h: 0.31, cor: mix(mix(k.base, "#27386e", 0.6), "#262935", real) });
  const piso = tabuas(ver, -4.5, -2.2, 4.5, 4, 3);
  const quando = (p: Peca) => (p.parede === undefined ? mobilia + p.grupo * 0.11 + p.ordem * 0.03 : 0);
  const chegou = (p: Peca) => (p.parede === undefined ? pousa(t, quando(p), 0.42) : chega(t, em + 0.25 + p.parede * 0.035, 0.45));
  const erguida = (p: Peca) => (p.parede === undefined ? p.h : Math.max(0.05, p.h * meio(t, ergue + p.parede * 0.028, 0.75)));
  const sombras = pecas.filter(p => real > 0.2 && (p.y ?? 0) < 0.1 && p.h > 0.1 && chegou(p) > 0.6).map(p => sombra(ver, { ...p, h: erguida(p) }));
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d={chao(ver, -4.9, -4.4, 4.9, 4.9)} fill="#000000" opacity={0.45} style={{ filter: "blur(26px)" }} />
      {laje.map((f, i) => (
        <path key={i} d={f.d} fill={f.cor} />
      ))}
      <path d={chao(ver, -4.5, -4, 4.5, 4)} fill={cor("#d6a568")} />
      {real > 0 && (
        <g opacity={real}>
          <path d={piso[0]} fill="#b9854a" opacity={0.42} />
          <path d={piso[1]} fill="#ecc48c" opacity={0.42} />
        </g>
      )}
      <path d={chao(ver, -4.5, 2, 0.9, 4)} fill={cor("#97502c")} />
      <path d={tabuas(ver, -4.5, 2, 0.9, 4, 9)[1]} fill="#b9683c" opacity={0.5 * real} />
      <path d={chao(ver, -4.5, -4, 0.9, -2.2)} fill={cor("#dad6cf")} />
      <path d={chao(ver, 0.9, -0.95, 4.5, 0.95)} fill={cor("#e2e1de")} />
      {real < 1 && (
        <path d={Array.from({ length: 17 }, (_, i) => chao(ver, -4 + i * 0.5 - 0.008, -4, -4 + i * 0.5 + 0.008, 4)).join("") + Array.from({ length: 15 }, (_, i) => chao(ver, -4.5, -3.5 + i * 0.5 - 0.008, 4.5, -3.5 + i * 0.5 + 0.008)).join("")} fill={k.fio} opacity={0.34 * (1 - real)} />
      )}
      {sombras.length > 0 && <path d={sombras.join("")} fill="#1b0f06" opacity={0.3 * real} style={{ filter: `blur(${(3 * escala).toFixed(1)}px)` }} clipPath={`url(#${piso0})`} />}
      <defs>
        <clipPath id={piso0}>
          <path d={chao(ver, -4.5, -4, 4.5, 4)} />
        </clipPath>
      </defs>
      {pecas.map((p, i) => {
        const q = chegou(p);
        if (q <= 0.01) return null;
        if (p.parede !== undefined) {
          const h = erguida(p);
          // a parede se risca no chão, da ponta para a outra, e depois sobe
          const deitada = p.w > p.d;
          const w = deitada ? p.w * q : p.w;
          const d = deitada ? p.d : p.d * q;
          const b = { ...p, h, w, d, x: p.x - (deitada ? (p.w - w) / 2 : 0), z: p.z - (deitada ? 0 : (p.d - d) / 2), cor: mix("#e8eeff", "#f2eee7", real) };
          return (
            <g key={i}>
              {bloco(ver, b, mix("#eef2ff", "#2a2e3a", real)).map((f, n) => (
                <path key={n} d={f.d} fill={f.cor} stroke={f.cor} strokeWidth={0.6} strokeLinejoin="round" />
              ))}
            </g>
          );
        }
        const m = p;
        const e = Math.min(1.08, q);
        const y = (m.y ?? 0) + (1 - Math.min(1, q)) * 1.8;
        if (m.forma === "bola") {
          const [x, yy, f] = ver(m.x, y + m.h / 2, m.z);
          const r = (Math.abs(ver(m.x + 1, y, m.z)[0] - ver(m.x, y, m.z)[0]) * m.w * e) / 2;
          return (
            <g key={i} data-fundo={f.toFixed(1)}>
              <circle cx={x} cy={yy} r={r} fill={mix(m.cor, "#0b1a10", 0.35)} />
              <circle cx={x - r * 0.22} cy={yy - r * 0.26} r={r * 0.7} fill={m.cor} />
              <circle cx={x - r * 0.32} cy={yy - r * 0.38} r={r * 0.34} fill={mix(m.cor, "#ffffff", 0.22)} />
            </g>
          );
        }
        const s = { ...m, y, w: m.w * e, d: m.d * e };
        const faces = m.forma === "cilindro" ? cilindro(ver, s) : bloco(ver, s);
        return (
          <g key={i}>
            {m.brilho && q > 0.6 && <circle cx={ver(m.x, y, m.z)[0]} cy={ver(m.x, y + 0.2, m.z)[1]} r={46 * escala} fill="#ffcf8a" opacity={0.28} style={{ filter: `blur(${(14 * escala).toFixed(1)}px)` }} />}
            {faces.map((f, n) => (
              <path key={n} d={f.d} fill={m.brilho ? iluminar(m.cor, 1.2) : f.cor} stroke={m.brilho ? m.cor : f.cor} strokeWidth={0.6} strokeLinejoin="round" />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

export const Planta: React.FC<PlantaProps> = ({ em, ate, lado, forma, rotulo, nome, area, unidade = "m²", ergueEm, mobiliaEm, itens, aviso = "imagem ilustrativa", cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const ergue = ergueEm ?? em + 0.9;
  const mobilia = Math.max(ergue + 0.6, mobiliaEm ?? ergue + 1.5);
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.nome === "string" && i.nome).slice(0, 7);
  const livres = Object.keys(COMODOS) as Comodo[];
  const temArea = Number.isFinite(area) && area! > 0;
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        const toma = temArea ? meio(t, mobilia - 0.35, 0.8) : 1;
        const sobe = meio(t, ergue, 1.1);
        const incl = 0.2 + 0.3 * sobe;
        const giro = 0.3 - 0.37 * meio(t, ergue - 0.3, 2.6) + Math.sin(t * 0.5) * 0.012;
        const alto = Boolean(rotulo || nome) || temArea ? 172 : 40;
        // a planta cabe entre o cabeçalho e o pé, e na largura do painel
        const cabe = Math.min((W - 70) / 9.9, (H - alto - 50) / 8.1);
        const metro = cabe * (0.7 + 0.3 * toma) * (0.97 + 0.03 * chega(t, mobilia, 4));
        const dist = 22.4;
        const ver = olhar({ giro, sobe: Math.PI / 2 - incl, dist, fov: 30, w: W, h: 2 * metro * dist * Math.tan(Math.PI / 12), cx: W * (0.66 - 0.16 * toma), cy: alto + (H - alto - 34) / 2 + 6 });
        return (
          <>
            <Casa W={W} H={H} t={t} em={em} ergue={ergue} mobilia={mobilia} k={k} ver={ver} escala={metro / 76} />
            {toma < 1 && <div style={{ position: "absolute", left: -900, top: -900, bottom: -900, width: 900 + W * 0.46, background: `linear-gradient(90deg, ${k.chao} 30%, transparent)`, opacity: 0.9 * (1 - toma) }} />}
            <Cabecalho t={t} em={em} rotulo={rotulo} nome={nome} k={k} letra={letra} />
            {temArea && (
              <div style={{ position: "absolute", left: 52 + (W - 104) * toma, top: H * 0.38 * (1 - toma) + 88 * toma, transform: `translateX(${(-100 * toma).toFixed(2)}%)` }}>
                <NumeroDaCena t={t} em={em + 0.35} de={em + 0.5} ate={Math.max(em + 1, ergue + 0.4)} valor={area!} unidade={unidade} k={k} letra={letra} corpo={152 - 84 * toma} />
              </div>
            )}
            {lista.map((it, i) => {
              const q = pousa(t, it.em, 0.42);
              if (q <= 0) return null;
              const [x, z] = COMODOS[it.comodo && it.comodo in COMODOS ? it.comodo : livres[i % livres.length]!];
              const [px, py] = ver(x, 0.7, z);
              return (
                <div key={i} style={{ position: "absolute", left: px, top: py, transform: `translate(-50%, -50%) scale(${(0.7 + 0.3 * q).toFixed(3)})`, opacity: Math.min(1, q * 1.8) }}>
                  <Pedaco id={`itens.${i}`}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 11, padding: "9px 20px 11px", borderRadius: 99, background: "rgba(16,15,18,.9)", color: "#f4ead6", whiteSpace: "nowrap", boxShadow: "0 8px 26px rgba(0,0,0,.42)" }}>
                      <span style={{ fontFamily: fonts.text, fontWeight: 700, fontSize: 23, letterSpacing: ".06em", textTransform: "uppercase" }}>{it.nome}</span>
                      {Number.isFinite(it.area) && <span style={{ fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: 31, lineHeight: 1, color: "#ffffff" }}>{`${String(it.area).replace(".", ",")} ${unidade}`}</span>}
                    </div>
                  </Pedaco>
                </div>
              );
            })}
            <Aviso t={t} em={em} texto={aviso} cor={k.suave} ponto={k.fio} />
          </>
        );
      }}
    </Cenario>
  );
};
