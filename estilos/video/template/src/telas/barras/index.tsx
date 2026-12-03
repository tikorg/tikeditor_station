import { useCurrentFrame } from "remotion";
import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Coluna, Folha, tons, useFolha } from "../numero/folha";

export type BarrasItem = {
  /** o nome da barra, curto ("Janeiro", "Quem treina com plano") */
  texto: string;
  valor: number;
  /** quando a pessoa diz este valor (no projeto: fala:"palavras") */
  em: number;
  /** só em "colunas": esta barra na cor da marca (as outras ficam cinza) */
  destaque?: boolean;
};

export type BarrasProps = TelaBase & {
  titulo: string;
  itens: BarrasItem[];
  /** "linhas" (padrão): valores em sequência, cada barra em proporção ao MAIOR valor, o número salta
      quando é dito. "colunas": uma comparação numa escala de 0 a 100, as barras crescem contando até o
      valor e a que importa vai na cor da marca */
  orientacao?: "linhas" | "colunas";
  /** o que vem colado antes e depois de cada valor ("R$ ", "%", " mil") */
  prefixo?: string;
  sufixo?: string;
  /** (2026-11-27, o 7,0% × 7,3% do estudo TRAVERSE: "7%" ao lado de "7,3%") casas depois da vírgula em TODOS os
      valores (opcional; sem ele cada valor sai como é: 7 e 7,3) */
  casas?: number;
  /** de onde os valores vêm, como o cliente disse (opcional) */
  fonte?: string;
};

const escritoCom = (casas: number | undefined) => (n: number) =>
  casas === undefined ? n.toLocaleString("pt-BR") : n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Valores lado a lado como barras: uma sequência que cresce (linhas) ou uma comparação de 0 a 100 (colunas). */
export const Barras: React.FC<BarrasProps> = ({ em, ate, lado, titulo, itens, orientacao = "linhas", prefixo = "", sufixo, casas, fonte }) => {
  const frame = useCurrentFrame();
  const escrito = escritoCom(casas);
  // colunas: conta até o valor com as casas pedidas (sem elas, inteiros, como sempre)
  const contado = (v: number) => (casas === undefined ? Math.round(v) : Math.round(v * 10 ** casas) / 10 ** casas);
  const { p } = useFolha();
  const t = tons();
  const compara = orientacao === "colunas";
  const maior = Math.max(0, ...itens.map(item => item.valor)) || 1;
  const depois = sufixo ?? (compara ? "%" : "");
  // a coluna dos números tem a largura do mais comprido deles: as barras começam e acabam juntas
  const largo = Math.max(...itens.map(item => `${prefixo}${escrito(item.valor)}${depois}`.length), 2);
  const corpo = Math.min(76, Math.floor(560 / largo));
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <Folha style={{ padding: compara ? `${p(38)}px ${p(46)}px ${p(40)}px` : `${p(34)}px ${p(44)}px ${p(40)}px` }}>
        <Pedaco id="titulo">
          <div style={{ fontSize: p(30), fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: c.muted }}>{titulo}</div>
        </Pedaco>
        {itens.map((item, i) => {
          const at = F(item.em);
          // linhas: a barra enche em 14 quadros a partir da palavra e o número salta; colunas: enche nos 12 quadros ANTES e o número conta junto
          const q = compara ? ramp(frame, at - 12, at, ease.out) : ramp(frame, at - 2, at + 12, ease.out);
          const salta = spr(frame, at + 4, SPRINGS.pop);
          const cheio = compara ? Math.min(100, item.valor) * q : Math.max(3, (item.valor / maior) * 100) * q;
          const cor = compara && !item.destaque ? "#8b8797" : c.accent;
          return (
            <Pedaco key={i} id={`itens.${i}`}>
            <div style={{ marginTop: compara ? p(30) : i === 0 ? p(24) : p(26) }}>
              <div style={{ fontSize: p(compara ? 40 : 38), fontWeight: 700, lineHeight: 1.2, marginBottom: p(compara ? 12 : 10), opacity: compara || frame >= at - 2 ? 1 : 0.3 }}>{item.texto}</div>
              <div style={{ display: "flex", alignItems: "center", gap: p(22) }}>
                <div style={{ flex: 1, height: p(compara ? 64 : 58), borderRadius: p(compara ? 18 : 16), background: t.inset, overflow: "hidden" }}>
                  <div style={{ width: `${cheio}%`, height: "100%", borderRadius: p(compara ? 18 : 16), background: cor }} />
                </div>
                <span
                  style={{
                    minWidth: p(compara ? 170 : 90),
                    textAlign: compara ? "right" : "center",
                    fontFamily: fonts.display,
                    fontWeight: 800,
                    fontSize: p(corpo),
                    lineHeight: 1,
                    color: compara && !item.destaque ? c.ink : c.accent,
                    fontVariantNumeric: "tabular-nums",
                    whiteSpace: "nowrap",
                    ...(compara ? { opacity: frame >= at - 12 ? 1 : 0.25 } : { transform: `scale(${salta})`, opacity: fadeIn(salta) }),
                  }}
                >
                  {prefixo}
                  {escrito(compara ? contado(item.valor * q) : item.valor)}
                  {depois}
                </span>
              </div>
            </div>
            </Pedaco>
          );
        })}
        {fonte && (
          <Pedaco id="fonte">
            <div style={{ marginTop: p(26), fontSize: p(28), fontWeight: 500, color: c.muted }}>{fonte}</div>
          </Pedaco>
        )}
      </Folha>
    </Coluna>
  );
};
