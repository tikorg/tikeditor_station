import { fonts } from "../theme";
import { Pedaco } from "./base";
import { letraDaCena, type TonsDaCena } from "./cenario";
import { chega, milhar } from "./escuro";

/* O TÍTULO das cenas que abrem com uma frase grande (`conexoes`, `andares`, `planta_azul`, `revelacao`; 2026-12-27): a
   linha pequena espaçada e até duas linhas grandes. `|` quebra a linha; o que está entre *asteriscos* sai na cor da conta. */

export type TituloDaCenaProps = { t: number; em: number; rotulo?: string; nome?: string; k: TonsDaCena; letra?: unknown; largura: number; x?: number; y?: number; corpo?: number; centro?: boolean; cor?: string; corDoRotulo?: string; /** o campo que a frase grande é na tela, quando não é `nome` (o que o editor abre no clique) */
  idDoNome?: string;
  semMarca?: boolean };

/** A peça que o editor acha pelo clique; `sem`: a segunda cópia da mesma frase (a planta azul por cima do papel). */
export const Marca: React.FC<{ id: string; sem?: boolean; children: React.ReactNode }> = ({ id, sem, children }) => (sem ? <>{children}</> : <Pedaco id={id}>{children}</Pedaco>);

const linhasDe = (nome?: string) => String(nome ?? "").split("|").map(l => l.trim()).filter(Boolean).slice(0, 2);
const corpoDe = (nome: string | undefined, largura: number, maximo: number) => Math.min(maximo, largura / (0.56 * Math.max(1, ...linhasDe(nome).map(l => l.replace(/\*/g, "").length))));

/** Quanto o título ocupa, do alto da cena até embaixo dele. */
export const alturaDoTitulo = (o: { rotulo?: string; nome?: string; largura: number; corpo?: number; y?: number }) => {
  const n = linhasDe(o.nome).length;
  return n || o.rotulo ? (o.y ?? 50) + (o.rotulo ? 42 : 0) + n * corpoDe(o.nome, o.largura, o.corpo ?? 82) * 1.08 : 0;
};

export const TituloDaCena: React.FC<TituloDaCenaProps> = ({ t, em, rotulo, nome, k, letra, largura, x = 52, y = 50, corpo = 82, centro, cor, corDoRotulo, semMarca, idDoNome = "nome" }) => {
  const linhas = linhasDe(nome);
  if (!linhas.length && !rotulo) return null;
  const tamanho = corpoDe(nome, largura, corpo);
  const a = chega(t, em + 0.08, 0.4);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: largura, textAlign: centro ? "center" : "left" }}>
      {rotulo && (
        <Marca id="rotulo" sem={semMarca}>
          <div style={{ height: 42, fontFamily: fonts.text, fontWeight: 700, fontSize: 25, letterSpacing: ".2em", textTransform: "uppercase", whiteSpace: "nowrap", color: corDoRotulo ?? k.fio, opacity: a }}>{rotulo}</div>
        </Marca>
      )}
      {linhas.length > 0 && (
        <Marca id={idDoNome} sem={semMarca}>
          <div style={{ fontFamily: letraDaCena(letra), fontWeight: 700, fontSize: tamanho, lineHeight: 1.08, letterSpacing: "-.02em", color: cor ?? k.texto, whiteSpace: "nowrap" }}>
            {linhas.map((l, i) => {
              const p = chega(t, em + 0.12 + i * 0.09, 0.45);
              return (
                <div key={i} style={{ opacity: p, transform: `translateY(${((1 - p) * 22).toFixed(1)}px)` }}>
                  {l.split("*").map((parte, n) => (n % 2 ? <span key={n} style={{ color: cor ? undefined : k.fio, fontStyle: letra === "serifa" ? "italic" : undefined }}>{parte}</span> : parte))}
                </div>
              );
            })}
          </div>
        </Marca>
      )}
    </div>
  );
};

/** "1.280,50": o número do português, com as casas pedidas. */
export const numeroEscrito = (n: number, casas = 0) => {
  const v = Math.abs(n).toFixed(casas).split(".");
  return `${n < 0 ? "-" : ""}${milhar(Number(v[0]))}${v[1] ? `,${v[1]}` : ""}`;
};

/** Um segundo dado no pedido, ou o padrão. */
export const seg = (v: unknown, padrao: number) => (typeof v === "number" && Number.isFinite(v) ? v : padrao);
/** Uma lista do pedido, só com o que é objeto. */
export const itensDaCena = <T extends object>(lista: T[] | undefined, maximo: number): T[] => (Array.isArray(lista) ? lista : []).filter(i => i && typeof i === "object").slice(0, maximo);
