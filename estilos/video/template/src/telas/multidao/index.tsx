import { useCurrentFrame } from "remotion";
import { alpha, c, FPS, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Caixa, Moldura, useCasca, useCoresDaCasca, useMovimento, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { chega, pousa } from "../escuro";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { useFolha } from "../numero/folha";

/* MULTIDÃO (2026-12-20): uma grade de gente apagada, e uma (ou poucas) que acende na palavra certa: "quase ninguém faz
   isso", "só você aparece". É para a fala SEM número; com uma porcentagem ou uma conta dita, o `anel`. */

export type MultidaoProps = TelaBase & {
  casca?: CascaPedida;
  /** o título do alto (opcional) */
  titulo?: string;
  /** quantas pessoas na grade (4 a 30, padrão 12) */
  total?: number;
  /** quantas acendem (padrão 1) */
  acesos?: number;
  /** o segundo em que elas acendem */
  acesoEm?: number;
  /** o que está escrito embaixo, quando acendem ("quem já faz assim") */
  rotulo?: string;
  /** o ícone em cima de quem acende */
  icone?: IconeDaBiblioteca;
  entrada?: Entrada;
  saida?: Saida;
};

/** As colunas de uma grade de n: nunca uma pessoa sozinha na última linha, quando dá. */
const colunasDe = (n: number) => {
  const boas = [6, 5, 7, 4, 8].filter(q => n % q === 0 && n / q >= 2 && n / q <= 5);
  return n <= 5 ? n : (boas[0] ?? [6, 7, 5, 8].find(q => n % q !== 1) ?? 6);
};

export const Multidao: React.FC<MultidaoProps> = ({ em, ate, lado, casca, titulo, total = 12, acesos = 1, acesoEm, rotulo, icone, entrada, saida }) => {
  const t = useCurrentFrame() / FPS;
  const { p } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const n = Math.round(Math.min(30, Math.max(4, Number.isFinite(total) ? total : 12)));
  const colunas = colunasDe(n);
  const quantos = Math.round(Math.min(n, Math.max(1, Number.isFinite(acesos) ? acesos : 1)));
  // quem acende: o primeiro perto do meio da primeira linha, cada outro o mais longe possível dos que já acendem
  const longe = (a: number, b: number) => Math.hypot((a % colunas) - (b % colunas), (Math.floor(a / colunas) - Math.floor(b / colunas)) * 1.3);
  const acende = [Math.min(n - 1, Math.floor(colunas / 2))];
  while (acende.length < quantos) {
    const resto = Array.from({ length: n }, (_, i) => i).filter(i => !acende.includes(i));
    const perto = (i: number) => Math.min(...acende.map(q => longe(i, q)));
    acende.push(resto.reduce((m, i) => (perto(i) > perto(m) ? i : m)));
  }
  const hora = acesoEm ?? em + 1.2;
  const vao = 14;
  const lado1 = (840 - vao * (colunas - 1)) / colunas;
  const alto = lado1 * (n > 12 ? 1.12 : 1.34);
  const ic = icone && Object.hasOwn(ICONES, icone) ? icone : undefined;
  const cinza = mix(k.texto.startsWith("#") ? k.texto : "#ffffff", "#8a8a96", 0.75);
  const ks = chega(t, hora + 0.15, 0.45);
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={900}>
      <div style={mov.style}>
        <Caixa casca={pele} raio={p(40)} style={{ padding: p(30) }}>
          {titulo && (
            <Pedaco id="titulo">
              <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(Math.min(42, 830 / (0.55 * titulo.length))), lineHeight: 1.15, letterSpacing: "-.02em", margin: `${p(2)}px ${p(4)}px ${p(24)}px`, whiteSpace: "nowrap", opacity: chega(t, em + 0.15, 0.45) }}>{titulo}</div>
            </Pedaco>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: p(vao), justifyContent: "center" }}>
            {Array.from({ length: n }, (_, i) => {
              const q = chega(t, em + 0.15 + 0.03 * (i % colunas) + 0.07 * Math.floor(i / colunas), 0.4);
              const on = acende.includes(i) ? pousa(t, hora + acende.indexOf(i) * 0.08, 0.45) : 0;
              const vivo = Math.min(1, on);
              const some = 1 - 0.35 * ks * (1 - vivo);
              return (
                <div key={i} style={{ position: "relative", flex: "none", width: p(lado1), height: p(alto), borderRadius: p(lado1 * 0.17), background: on ? mix(c.accent, pele === "escuro" || pele === "vidro" ? "#000000" : "#ffffff", pele === "escuro" || pele === "vidro" ? 0.45 : 0.78) : k.trilho, boxShadow: `inset 0 0 0 ${p(on ? 3.5 : 1.5)}px ${on ? c.accent : k.linha}${on ? `, 0 ${p(14)}px ${p(34)}px ${alpha(c.accent, 0.4 * vivo)}` : ""}`, opacity: q * some, transform: `scale(${(0.85 + 0.15 * q + on * 0.05).toFixed(4)}) translateY(${(on * -p(5)).toFixed(1)}px)`, zIndex: on ? 2 : undefined }}>
                  <svg viewBox="0 0 100 100" style={{ position: "absolute", left: "12%", bottom: 0, width: "76%", borderRadius: `0 0 ${p(lado1 * 0.1)}px ${p(lado1 * 0.1)}px`, overflow: "hidden", display: "block" }}>
                    <circle cx={50} cy={34} r={22} fill={on ? c.accent : cinza} opacity={on ? 1 : 0.5} />
                    <path d="M8 104C8 76 26 64 50 64C74 64 92 76 92 104Z" fill={on ? c.accent : cinza} opacity={on ? 1 : 0.5} />
                  </svg>
                  {on > 0 && (
                    <div style={{ position: "absolute", right: p(-lado1 * 0.1), top: p(-lado1 * 0.12), width: p(Math.max(40, lado1 * 0.4)), height: p(Math.max(40, lado1 * 0.4)), borderRadius: 99, background: c.accent, display: "grid", placeItems: "center", transform: `scale(${pousa(t, hora + 0.16, 0.4).toFixed(3)})`, boxShadow: `0 0 0 ${p(4)}px ${k.vidro ? "#ffffff" : k.fundo}` }}>
                      <Icone nome={ic ?? "ok"} tamanho={p(Math.max(24, lado1 * 0.23))} cor={c.onAccent} traco={2.8} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {rotulo && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: p(26), opacity: ks, transform: `translateY(${((1 - ks) * p(14)).toFixed(1)}px)` }}>
              <Pedaco id="rotulo">
                <div style={{ display: "flex", alignItems: "center", gap: p(14), fontFamily: fonts.text, fontWeight: 700, fontSize: p(Math.min(34, 780 / (0.54 * rotulo.length))), whiteSpace: "nowrap" }}>
                  <span style={{ width: p(16), height: p(16), borderRadius: 9, background: c.accent, flex: "none" }} />
                  {rotulo}
                </div>
              </Pedaco>
            </div>
          )}
        </Caixa>
      </div>
    </Moldura>
  );
};
