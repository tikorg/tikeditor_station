import { alpha, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import type { Entrada, Saida } from "../cascas";
import { Cenario, letraDaCena, tonsDaCena, type FormaDaCena, type LetraDaCena } from "../cenario";
import { MidiaDaMesa } from "../claro";
import { chega, meio, pousa } from "../escuro";
import { sorte } from "../espaco";
import { alturaDoTitulo, itensDaCena, seg, TituloDaCena } from "../titulo_da_cena";

/* FOTO TRANCADA (2026-12-27): um mosaico inclinado de fotos em que a maior está trancada, com o nome em código. Na
   palavra o cadeado abre, as letras se decifram e a foto sai do desfoque enquanto o mosaico se endireita. */

export type RevelacaoProps = TelaBase & {
  forma?: FormaDaCena;
  rotulo?: string;
  nome?: string;
  /** a primeira é a trancada; as outras já estão à vista */
  itens: { midia?: string; nome?: string; detalhe?: string }[];
  abreEm?: number;
  cor?: string;
  letra?: LetraDaCena;
  entrada?: Entrada;
  saida?: Saida;
};

const SINAIS = "*#+×?%&§=";
/** O nome em código: cada letra se acerta na vez dela, da esquerda para a direita; antes, um sinal que troca. */
const decifrar = (nome: string, p: number, t: number) =>
  [...nome].map((l, i) => (l === " " ? " " : p * (nome.length + 3) > i + 3 || p >= 1 ? l : SINAIS[Math.floor(sorte(i * 13.7 + (p > 0 ? Math.floor(t * 18) * 3.1 : 0)) * SINAIS.length)])).join("");

type Casa = { x: number; y: number; w: number; h: number };
/** Onde cada foto fica: a trancada é sempre a maior. */
const casasDe = (n: number, W: number, H: number): Casa[] => {
  const v = 18;
  if (n <= 1) return [{ x: 0, y: 0, w: W, h: H }];
  const L = Math.round((W - v) * 0.56), R = W - v - L;
  const cima = n >= 5 ? Math.round(H * 0.28) : 0;
  const daDireita = n >= 5 ? 3 : n - 1;
  const h = (H - v * (daDireita - 1)) / daDireita;
  const direita = Array.from({ length: daDireita }, (_, i) => ({ x: L + v, y: i * (h + v), w: R, h }));
  return [{ x: 0, y: cima ? cima + v : 0, w: L, h: H - (cima ? cima + v : 0) }, ...(cima ? [{ x: 0, y: 0, w: L, h: cima }] : []), ...direita];
};

const Cadeado: React.FC<{ aberto: number; cor: string }> = ({ aberto, cor }) => (
  <svg width={92} height={104} viewBox="0 0 46 52" fill="none" stroke={cor} strokeWidth={3} strokeLinecap="round" style={{ overflow: "visible" }}>
    <rect x={6} y={22} width={34} height={26} rx={6} />
    <path d="M13 22v-8a10 10 0 0 1 20 0v8" style={{ transform: `translateY(${(-5 * aberto).toFixed(2)}px) rotate(${(-26 * aberto).toFixed(2)}deg)`, transformOrigin: "13px 22px" }} />
    <path d="M23 32v6" />
  </svg>
);

export const Revelacao: React.FC<RevelacaoProps> = ({ em, ate, lado, forma, rotulo, nome, itens, abreEm, cor, letra, entrada, saida }) => {
  const k = tonsDaCena(cor);
  const lista = itensDaCena(itens, 5);
  const abre = seg(abreEm, em + Math.min(1.2, (ate - em) * 0.4));
  return (
    <Cenario em={em} ate={ate} lado={lado} forma={forma} cor={cor} entrada={entrada} saida={saida}>
      {({ t, W, H }) => {
        const alto = alturaDoTitulo({ rotulo, nome, largura: W - 104 }) || 20;
        const [gw, gh] = [W - 150, Math.min(H - alto - 100, 900)];
        const casas = casasDe(lista.length, gw, gh);
        const [cadeado, le, foto] = [pousa(t, abre, 0.35), meio(t, abre + 0.12, 0.55), meio(t, abre + 0.4, 0.45)];
        const reto = meio(t, abre + 0.2, 0.8);
        const treme = t > abre - 0.3 && t < abre ? Math.sin((t - abre) * 60) * 5 : 0;
        return (
          <>
            <TituloDaCena t={t} em={em} rotulo={rotulo} nome={nome} k={k} letra={letra} largura={W - 104} />
            <div style={{ position: "absolute", left: 75, top: alto + 44 + (H - alto - 100 - gh) / 2, width: gw, height: gh, perspective: 1700 }}>
              <div style={{ position: "absolute", inset: 0, transform: `rotateX(${(10 - 7 * reto).toFixed(2)}deg) rotateY(${(17 - 13 * reto).toFixed(2)}deg) rotateZ(${(-6 + 4.6 * reto).toFixed(2)}deg) scale(${(0.92 + 0.06 * reto).toFixed(4)})` }}>
                {lista.map((it, i) => {
                  const { x, y, w, h } = casas[i]!;
                  const p = pousa(t, em + 0.08 + i * 0.07, 0.45);
                  if (p <= 0) return null;
                  const trancada = i === 0;
                  const corpo = Math.min(trancada ? 52 : 34, (w - 50) / (0.6 * Math.max(1, (it.nome ?? "").length)));
                  const detalhe = trancada ? chega(t, abre + 0.8, 0.3) : 1;
                  return (
                    <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, overflow: "hidden", opacity: Math.min(1, p * 2), transform: `scale(${(0.86 + 0.14 * p).toFixed(4)})`, background: mix(k.base, "#08080c", 0.86), boxShadow: "0 24px 60px rgba(0,0,0,.45)" }}>
                      {(!trancada || foto > 0) && (
                        <div style={{ position: "absolute", inset: trancada ? -30 * (1 - foto) : 0, opacity: trancada ? Math.min(1, foto * 2.4) : 1, filter: trancada && foto < 1 ? `blur(${(30 * (1 - foto)).toFixed(1)}px)` : undefined }}>
                          <MidiaDaMesa midia={it.midia} de={trancada ? abre : em} ate={ate} n={i} cauda />
                        </div>
                      )}
                      {trancada && foto < 1 && (
                        <div style={{ position: "absolute", inset: 0, opacity: 1 - foto, borderRadius: 26, border: `2px solid ${alpha(k.fio, 0.6)}`, boxSizing: "border-box", background: `radial-gradient(70% 45% at ${20 + 14 * Math.sin(t * 1.3)}% 20%, ${alpha(k.base, 0.85)} 0%, ${alpha(k.base, 0)} 100%)`, display: "grid", placeItems: "center" }}>
                          <div style={{ transform: `rotate(${treme.toFixed(2)}deg) scale(${(1 + 0.12 * Math.sin(Math.min(1, cadeado) * Math.PI)).toFixed(3)})` }}><Cadeado aberto={cadeado} cor={k.texto} /></div>
                        </div>
                      )}
                      {(it.nome || it.detalhe) && (
                        <Pedaco id={`itens.${i}`} style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "60px 24px 18px", display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, background: `linear-gradient(180deg, transparent, rgba(0,0,0,${trancada ? 0.66 * foto : 0.66}))` }}>
                          {it.nome && <div style={{ fontFamily: trancada ? letraDaCena(letra) : fonts.text, fontWeight: 700, fontSize: corpo, lineHeight: 1.1, color: "#ffffff", whiteSpace: "nowrap" }}>{trancada && le < 1 ? decifrar(it.nome, le, t) : it.nome}</div>}
                          {it.detalhe && detalhe > 0 && w - 48 > ((it.nome ?? "").length * corpo + it.detalhe.length * 25) * 0.6 && <div style={{ fontFamily: fonts.text, fontWeight: 600, fontSize: 25, color: "rgba(255,255,255,.85)", whiteSpace: "nowrap", opacity: detalhe }}>{it.detalhe}</div>}
                        </Pedaco>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        );
      }}
    </Cenario>
  );
};
