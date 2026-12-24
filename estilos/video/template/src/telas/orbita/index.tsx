import { useCurrentFrame } from "remotion";
import { ease, F, ramp, SPRINGS, spr } from "../../take";
import { alpha, c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useIdentidade } from "../identidade";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, type CascaPedida, type Saida } from "../cascas";
import { CursorDoCartao, DiscoDaMarca } from "../pecas_do_cartao";

export type OrbitaProps = TelaBase & {
  /** a pele dos satélites e das pílulas: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como o conjunto sai */
  saida?: Saida;
  /** de 3 a 6 coisas em volta da marca: o ícone, o nome curto e o segundo em que ela se liga */
  itens: { icone?: IconeDaBiblioteca; nome?: string; em: number }[];
  /** o satélite que o cursor aperta (a partir de 1), quando, e a frase que aparece no alto */
  apertado?: number;
  apertoEm?: number;
  rotulo?: string;
  /** a frase do fim e o segundo em que todos voltam para o centro */
  feito?: string;
  feitoEm?: number;
};

/** A marca no centro e o que se liga a ela em volta: os fios se traçam um a um, o cursor aperta um, todos voltam ao centro. */
export const Orbita: React.FC<OrbitaProps> = ({ em, ate, lado, casca, saida, itens, apertado, apertoEm, rotulo, feito, feitoEm }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  // (2026-12-24) sem caixa ("só palavras", "tela cheia") o disco sumia e o fio parava no vazio, entre o ícone e o nome
  // (o dono: "quebrou o componente"). Aqui o disco é o próprio desenho: ele fica, no escuro da marca com o anel dela
  const ficha = useIdentidade();
  const nua = !!ficha?.cartao?.nu;
  const disco: React.CSSProperties = nua ? { background: ficha?.chao?.cor ?? c.second, borderRadius: 999 } : {};
  const mov = useMovimento(em - 1, ate, "montar", saida);
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && Number.isFinite(i.em)).slice(0, 6);
  const n = lista.length;
  const W = 880;
  const H = 720;
  const cx = W / 2;
  const cy = 350;
  const nucleo = spr(frame, F(em), SPRINGS.pop);
  const alvo = apertado !== undefined && apertoEm !== undefined ? Math.max(0, Math.min(n - 1, apertado - 1)) : -1;
  const pulso = alvo < 0 ? 0 : spr(frame, F(apertoEm!), SPRINGS.pop);
  const fim = feitoEm === undefined ? null : F(feitoEm);
  // no fim tudo volta para o centro: o que estava em volta passa a estar dentro da marca
  const volta = fim === null ? 0 : ramp(frame, fim, fim + 16, ease.inOut);
  const visto = fim === null ? 0 : spr(frame, fim + 12, SPRINGS.pop);
  const fala = alvo < 0 || !rotulo ? 0 : spr(frame, F(apertoEm!) + 3, SPRINGS.pop) * (fim === null ? 1 : 1 - ramp(frame, fim - 4, fim));
  const lugar = (i: number) => {
    const a = ((-135 + (i * 360) / Math.max(1, n)) * Math.PI) / 180;
    return { x: Math.cos(a) * 310, y: Math.sin(a) * 235 };
  };
  const anel = (r: number, atraso: number) => {
    const q = ramp(frame, F(em + atraso), F(em + atraso) + 32, ease.out) * (1 - volta);
    const comp = 2 * Math.PI * r;
    return <circle cx={cx} cy={cy} r={r} fill="none" stroke={k.vidro ? "rgba(255,255,255,.4)" : alpha(c.accent, 0.35)} strokeWidth={2} strokeDasharray={comp} strokeDashoffset={comp * (1 - q)} transform={`rotate(-90 ${cx} ${cy})`} />;
  };
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={W}>
      {/* (2026-12-24) sem caixa a letra cresce 6% e a coluna não: os anéis (que seguem a coluna) e a marca (que segue a
          letra) tinham centros diferentes. O desenho tem a largura dele, centrado na coluna: os dois medem igual */}
      <div style={{ ...mov.style, position: "relative", width: p(W), marginLeft: `calc(50% - ${p(W) / 2}px)`, height: p(H), fontFamily: fonts.text }}>
        <CursorDoCartao toques={[{ em: alvo < 0 ? undefined : apertoEm, x: ((cx + lugar(Math.max(0, alvo)).x) / W) * 100 + 1, y: ((cy + lugar(Math.max(0, alvo)).y) / H) * 100 + 1 }]} tamanho={p(58)} />
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          {anel(190, 0.25)}
          {anel(330, 0.45)}
          {lista.map((item, i) => {
            const d = lugar(i);
            const q = ramp(frame, F(item.em), F(item.em) + 12, ease.out);
            return <line key={i} x1={cx} y1={cy} x2={cx + d.x * q * (1 - volta)} y2={cy + d.y * q * (1 - volta)} stroke={c.accent} strokeWidth={i === alvo ? 3 + 3 * pulso : 3} strokeLinecap="round" opacity={q > 0 ? 1 - volta : 0} />;
          })}
        </svg>
        {lista.map((item, i) => {
          const d = lugar(i);
          const m = spr(frame, F(item.em) + 6, SPRINGS.pop);
          const nome = item.icone && Object.hasOwn(ICONES, item.icone) ? item.icone : "layers";
          const aceso = i === alvo ? pulso : 0;
          return (
            <div key={i} style={{ position: "absolute", left: p(cx + d.x * (1 - volta)), top: p(cy + d.y * (1 - volta)), transform: `translate(-50%, -50%) scale(${(0.3 + 0.7 * m) * (1 - 0.7 * volta) * (1 + 0.08 * aceso)})`, opacity: Math.min(1, m * 2.5) * (1 - volta), display: "flex", flexDirection: "column", alignItems: "center", gap: p(10) }}>
              <Caixa casca={pele} raio={999} style={{ width: p(116), height: p(116), display: "grid", placeItems: "center", ...disco, boxShadow: nua ? `0 0 0 ${p(3 + 5 * aceso)}px ${c.accent}` : `0 0 0 ${p(7) * aceso}px ${c.accent}, ${k.sombra}, ${k.borda}` }}>
                <Icone nome={nome} tamanho={p(50)} cor={k.texto} traco={2.2} />
              </Caixa>
              {item.nome && (
                <Pedaco id={`itens.${i}`}>
                  <Caixa casca={pele} raio={999} style={{ padding: `${p(6)}px ${p(16)}px`, fontWeight: 600, fontSize: p(21), whiteSpace: "nowrap", ...disco, boxShadow: nua ? "none" : k.borda }}>{item.nome}</Caixa>
                </Pedaco>
              )}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: p(cx), top: p(cy), transform: `translate(-50%, -50%) scale(${(0.4 + 0.6 * nucleo) * (1 + 0.1 * visto)})`, opacity: Math.min(1, nucleo * 2.5), borderRadius: 999, boxShadow: `0 0 0 ${p(16)}px ${alpha(c.accent, 0.22)}, 0 0 ${p(90)}px ${alpha(c.accent, 0.7)}` }}>
          <div style={{ opacity: 1 - Math.min(1, visto * 2) }}>
            <DiscoDaMarca tamanho={p(190)} />
          </div>
          {visto > 0 && (
            <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", opacity: Math.min(1, visto * 2) }}>
              <Icone nome="check" tamanho={p(96)} cor={c.onAccent} traco={2.6} />
            </div>
          )}
        </div>
        {fala > 0 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: p(6), display: "grid", placeItems: "center", opacity: Math.min(1, fala * 2), transform: `scale(${0.6 + 0.4 * fala})` }}>
            <div>
              <Caixa casca={pele} raio={999} style={{ padding: `${p(14)}px ${p(28)}px`, fontWeight: 700, fontSize: p(28), whiteSpace: "nowrap" }}>{rotulo}</Caixa>
            </div>
          </div>
        )}
        {feito && visto > 0 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: p(cy + 150), display: "grid", placeItems: "center", opacity: Math.min(1, visto * 2), transform: `translateY(${(1 - visto) * p(24)}px)` }}>
            <div>
              <Caixa casca={pele} raio={999} style={{ padding: `${p(16)}px ${p(34)}px`, fontFamily: fonts.display, fontWeight: 700, fontSize: p(40), whiteSpace: "nowrap" }}>{feito}</Caixa>
            </div>
          </div>
        )}
      </div>
    </Moldura>
  );
};
