import { alpha, c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { chega, Chip, comNumero, contar, Foto, imagemDa, Lupa, meio, midiasDe, milhar, PalcoEscuro, pousa } from "../escuro";

/* MINIATURAS (dynamic edit F15 + F16, 2026-12-07): uma grade de quadros pequenos (as imagens do pedido, repetidas até encher)
   que nasce e CONTA, sobre o palco escuro:
   - `enche: "fila"`: as casas nascem uma a uma na ordem de leitura (medido: ~1,15 por quadro, cada uma em ~3 quadros), a
     chave com o rótulo aparece em cima depois (o grupo "= 1 segundo"); calado.
   - `enche: "meio"`: as casas enchem do meio para fora em 1 s enquanto o chip conta até o total e freia no fim.
   - `lupaEm`: a grade apaga e perde a cor (0,27 s); a lupa SALTA de casa em casa (0,28 s cada: anda ~5 quadros, para ~3);
     cada casa visitada acende e fica. `apagaEm`: as não visitadas vão quase ao preto e a lupa sai.
   - `recolheEm`: as casas somem em escada ao contrário (0,37 s) e a primeira visitada (ou a primeira) fica: vai para o
     meio e cresce até virar o cartão. */

type Imagem = { midia?: string };
export type MiniaturasProps = TelaBase & {
  /** as imagens (quadros do vídeo do cliente, fotos): se repetem até encher a grade */
  imagens?: Imagem[];
  /** o número do chip (30, 900); padrão: quantas casas a grade tem */
  total?: number;
  /** quantas colunas (padrão: 10 no YouTube, 5 em pé; com "meio", 16 e 8) */
  colunas?: number;
  /** quantas linhas (padrão: 3 no YouTube, 6 em pé; com "meio", 9 e 14) */
  linhas?: number;
  /** como enche: "fila" (uma a uma, padrão) ou "meio" (do meio para fora, contando) */
  enche?: "fila" | "meio";
  /** o texto do chip, com {n} no lugar do número ("{n} quadros") */
  rotulo?: string;
  /** o rótulo da chave em cima da grade ("1 segundo") (opcional) */
  chave?: string;
  /** o segundo em que a grade começa a encher (padrão: ao entrar) */
  contaEm?: number;
  /** o segundo em que a lupa começa a passar (opcional) */
  lupaEm?: number;
  /** quantas casas a lupa visita (padrão 8) */
  visitas?: number;
  /** o segundo em que as casas não visitadas apagam (opcional) */
  apagaEm?: number;
  /** o segundo em que a grade recolhe até um cartão (opcional) */
  recolheEm?: number;
};

/** As casas que a lupa visita: espalhadas pela grade, em zigue-zague de linha em linha. */
const visitadas = (n: number, cols: number, quantas: number) => {
  const out: number[] = [];
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < quantas; i++) {
    const p = (i + 0.5) / quantas;
    const r = Math.min(rows - 1, Math.floor(p * rows));
    const dentro = (p * rows - r) * cols;
    const col = Math.min(cols - 1, Math.floor(r % 2 === 0 ? dentro : cols - 1 - dentro));
    const idx = r * cols + col;
    if (idx < n && !out.includes(idx)) out.push(idx);
  }
  return out;
};

export const Miniaturas: React.FC<MiniaturasProps> = ({ em, ate, imagens, total, colunas, linhas, enche = "fila", rotulo = "{n} quadros", chave, contaEm, lupaEm, visitas = 8, apagaEm, recolheEm }) => (
  <PalcoEscuro em={em} ate={ate}>
    {({ t, deitado, area }) => {
      const midias = midiasDe(imagens);
      const doMeio = enche === "meio";
      const cols = Math.max(2, Math.min(40, Math.round(colunas ?? (doMeio ? (deitado ? 16 : 8) : deitado ? 10 : 5))));
      const rows = Math.max(1, Math.min(40, Math.round(linhas ?? (doMeio ? (deitado ? 9 : 14) : deitado ? 3 : 6))));
      const n = cols * rows;
      // a grade: casas 16:9 no maior tamanho que cabe (com lugar para a chave em cima e o chip embaixo)
      const gap = Math.max(3, Math.min(area.w, area.h) * (doMeio ? 0.004 : 0.008));
      const maxW = area.w * (deitado ? 0.86 : 0.96);
      const maxH = area.h * (deitado ? 0.64 : 0.66);
      const cw = Math.min((maxW - gap * (cols - 1)) / cols, ((maxH - gap * (rows - 1)) / rows) * (16 / 9));
      const ch = cw * (9 / 16);
      const gw = cols * cw + (cols - 1) * gap;
      const gh = rows * ch + (rows - 1) * gap;
      const gx = area.x + (area.w - gw) / 2;
      const gy = area.y + (area.h - gh) / 2;
      const u = Math.min(area.w, area.h) / 1000;

      // o nascer de cada casa
      const c0 = (contaEm ?? em) - em;
      const encher = doMeio ? 1.0 : Math.min(1.6, n * 0.029);
      const meioX = (cols - 1) / 2;
      const meioY = (rows - 1) / 2;
      const dMax = Math.hypot(meioX, meioY) || 1;
      const nasce = (i: number) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        // do meio: pela distância ao centro, os de perto primeiro (o tempo como raiz: enche depressa e freia na borda)
        const ordem = doMeio ? Math.sqrt(Math.hypot(col - meioX, row - meioY) / dMax) : i / Math.max(1, n - 1);
        return c0 + ordem * encher;
      };
      const contado = doMeio ? contar(t, 0, total ?? n, c0, encher) : Math.round(((total ?? n) * Math.min(n, Math.max(0, Math.floor((t - c0) / (encher / Math.max(1, n - 1))) + 1))) / n);
      const cheio = c0 + encher;

      // a lupa
      const temLupa = lupaEm !== undefined;
      const l0 = temLupa ? lupaEm - em : Infinity;
      const passos = temLupa ? visitadas(n, cols, Math.max(1, Math.min(n, Math.round(visitas)))) : [];
      const SALTO = 0.28;
      const ANDA = 5 / 30;
      const lupaT = t - l0;
      const noPasso = Math.max(0, Math.min(passos.length - 1, Math.floor(lupaT / SALTO)));
      const dentroDoPasso = lupaT - noPasso * SALTO;
      const visitou = (idx: number) => {
        const k = passos.indexOf(idx);
        return k >= 0 && lupaT >= k * SALTO + ANDA;
      };
      const apaga = temLupa ? chega(t, l0, 0.27) : 0;
      const somem = apagaEm !== undefined ? chega(t, apagaEm - em, 0.4) : 0;

      // o recolher: a que fica é a primeira visitada (ou a primeira casa)
      const r0 = recolheEm !== undefined ? recolheEm - em : Infinity;
      const fica = passos[0] ?? 0;
      const caixa = (i: number) => ({ x: gx + (i % cols) * (cw + gap), y: gy + Math.floor(i / cols) * (ch + gap) });
      const vai = pousa(t, r0 + 0.3, 0.55);
      const cardW = Math.min(area.w * (deitado ? 0.6 : 0.92), area.h * 0.62 * (16 / 9));

      const casas = [];
      for (let i = 0; i < n; i++) {
        const b = nasce(i);
        // cada casa nasce em ~3 quadros, numa mola pequena (passa um pouco e assenta)
        const p = pousa(t, b, doMeio ? 0.22 : 0.16);
        if (p <= 0) continue;
        const { x, y } = caixa(i);
        let some = 0;
        if (i !== fica && t >= r0) {
          // escada ao contrário: a última primeiro, todas em 0,37 s
          const ordem = 1 - i / Math.max(1, n - 1);
          some = chega(t, r0 + ordem * 0.3, 0.07);
          if (some >= 1) continue;
        }
        const acesa = visitou(i);
        const brilho = acesa ? 1 : (1 - 0.45 * apaga) * (1 - 0.85 * somem);
        const cor = acesa ? 1 : 1 - 0.65 * apaga;
        let estilo: React.CSSProperties = { position: "absolute", left: x, top: y, width: cw, height: ch };
        if (i === fica && t >= r0) {
          const w = cw + (cardW - cw) * vai;
          const h = w * (9 / 16);
          estilo = { position: "absolute", left: x + (area.x + (area.w - w) / 2 - x) * vai, top: y + (area.y + (area.h - h) / 2 - y) * vai, width: w, height: h, zIndex: 2 };
        }
        casas.push(
          <div key={i} style={{ ...estilo, opacity: Math.min(1, p * 1.4) * (1 - some), transform: `scale(${(0.55 + 0.45 * p) * (1 - 0.4 * some)})` }}>
            <Foto midia={imagemDa(midias, i)} semente={i} raio={Math.max(2, Math.min(estilo.width as number, estilo.height as number) * 0.06)} filtro={`brightness(${brilho.toFixed(3)}) saturate(${cor.toFixed(3)})`} style={{ position: "absolute", inset: 0, boxShadow: acesa ? `0 0 0 ${Math.max(2, 3 * u)}px ${c.accent}, 0 0 ${18 * u}px ${alpha(c.accent, 0.6)}` : undefined }} />
          </div>,
        );
      }

      // as casas que um círculo de diâmetro `d` em volta de (x, y) alcança (o que a lupa mostra aumentado)
      const perto = (x: number, y: number, d: number) => {
        const out: number[] = [];
        const c1 = Math.max(0, Math.floor((x - d / 2 - gx) / (cw + gap)));
        const c2 = Math.min(cols - 1, Math.floor((x + d / 2 - gx) / (cw + gap)));
        const r1 = Math.max(0, Math.floor((y - d / 2 - gy) / (ch + gap)));
        const r2 = Math.min(rows - 1, Math.floor((y + d / 2 - gy) / (ch + gap)));
        for (let r = r1; r <= r2; r++) for (let cc = c1; cc <= c2; cc++) out.push(r * cols + cc);
        return out;
      };
      // a lupa: anda ~5 quadros (devagar-depressa-devagar), para ~3; sai quando as outras apagam ou a grade recolhe
      let lupa = null;
      if (temLupa && passos.length && t >= l0) {
        const de = passos[Math.max(0, noPasso - (dentroDoPasso < ANDA ? 1 : 0))]!;
        const para = passos[noPasso]!;
        const k = noPasso === 0 ? pousa(t, l0, 0.3) : meio(dentroDoPasso, 0, ANDA);
        const A = caixa(dentroDoPasso < ANDA && noPasso > 0 ? de : para);
        const B = caixa(para);
        const cx = A.x + (B.x - A.x) * (noPasso === 0 ? 1 : k) + cw / 2;
        const cy = A.y + (B.y - A.y) * (noPasso === 0 ? 1 : k) + ch / 2;
        const d = Math.max(ch * 1.9, 70 * u);
        const sai = Math.max(somem, t >= r0 ? 1 : 0);
        const entra = noPasso === 0 ? Math.min(1, k) : 1;
        const z = 1.8;
        lupa = (
          <div style={{ position: "absolute", left: cx - d / 2, top: cy - d / 2, width: d, height: d, opacity: entra * (1 - sai), transform: `scale(${(0.7 + 0.3 * entra) * (1 - 0.3 * sai)})`, zIndex: 3 }}>
            <Lupa d={d}>
              {/* a grade embaixo, aumentada em volta do centro da lupa */}
              <div style={{ position: "absolute", left: d / 2 - (cx - gx) * z, top: d / 2 - (cy - gy) * z, width: gw * z, height: gh * z }}>
                {perto(cx, cy, d / z).map(i => {
                  const q = caixa(i);
                  return <Foto key={i} midia={imagemDa(midias, i)} semente={i} raio={4} style={{ position: "absolute", left: (q.x - gx) * z, top: (q.y - gy) * z, width: cw * z, height: ch * z }} />;
                })}
              </div>
            </Lupa>
          </div>
        );
      }

      // a chave em cima: desenha-se depois que a grade encheu
      const pChave = chave ? chega(t, cheio + 0.15, 0.45) : 0;
      const chaveY = gy - 18 * u;
      const fimFoi = t >= r0 ? 1 - chega(t, r0, 0.2) : 1;
      return (
        <>
          {casas}
          {lupa}
          {pChave > 0 && (
            <div style={{ position: "absolute", left: gx, top: chaveY - 70 * u, width: gw, height: 70 * u, opacity: Math.min(1, pChave * 1.4) * fimFoi }}>
              <svg width={gw} height={34 * u} viewBox={`0 0 ${gw} ${34 * u}`} style={{ position: "absolute", left: 0, bottom: 0, overflow: "visible" }}>
                <path
                  d={`M 0 ${32 * u} Q 0 ${16 * u} ${16 * u} ${16 * u} L ${gw / 2 - 16 * u} ${16 * u} Q ${gw / 2} ${16 * u} ${gw / 2} 0 Q ${gw / 2} ${16 * u} ${gw / 2 + 16 * u} ${16 * u} L ${gw - 16 * u} ${16 * u} Q ${gw} ${16 * u} ${gw} ${32 * u}`}
                  fill="none"
                  stroke={mix(c.accent, "#ffffff", 0.2)}
                  strokeWidth={Math.max(2, 4 * u)}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - pChave}
                />
              </svg>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 40 * u, textAlign: "center", color: "#ffffff", fontFamily: fonts.display, fontWeight: 700, fontSize: 34 * u, transform: `translateY(${((1 - pChave) * 10 * u).toFixed(2)}px)` }}>
                <Pedaco id="chave" como="span">{chave}</Pedaco>
              </div>
            </div>
          )}
          <div style={{ position: "absolute", left: area.x, width: area.w, top: gy + gh + 22 * u, display: "flex", justifyContent: "center", opacity: fimFoi }}>
            <Chip p={pousa(t, c0 + 0.05, 0.35)} tamanho={Math.max(20, 28 * u)} texto={<Pedaco id="rotulo" como="span">{comNumero(rotulo, milhar(contado))}</Pedaco>} />
          </div>
        </>
      );
    }}
  </PalcoEscuro>
);
