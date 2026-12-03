import { useCurrentFrame } from "remotion";
import { bump, F } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, tonsDoCartao, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";
import { Icone, ICONES, type IconeDaBiblioteca } from "../icones";
import { Coluna, sombraDaFolha, useFolha } from "../numero/folha";

export type SeloProps = TelaBase & {
  /** a condição ou a garantia, curta ("Envio em até 3 dias úteis") */
  texto: string;
  /** um ícone da biblioteca (padrão "check") */
  icone?: IconeDaBiblioteca;
};

/** Uma condição ou garantia que a fala dá: uma pílula branca com o ícone num disco na cor da marca, que bate quando pousa. */
export const Selo: React.FC<SeloProps> = ({ em, ate, lado, texto, icone = "check" }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  // (ponto 3) numa marca com ficha a pílula é o cartão da marca, com o peso dela
  const ficha = useIdentidade();
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  const bate = bump(frame, F(em) + 3, 12);
  // uma linha só: um texto comprido desce a letra até caber na coluna
  const corpo = Math.min(52, Math.floor(1440 / Math.max(1, texto.length)));
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: p(22), maxWidth: "100%", padding: `${p(16)}px ${p(44)}px ${p(16)}px ${p(16)}px`, borderRadius: 999, background: pele ? pele.fundo : c.light, border: `2px solid ${pele ? pele.linha : "#e3e3ea"}`, boxShadow: pele?.sombra ?? sombraDaFolha, color: pele ? pele.texto : c.ink }}>
          <Pedaco id="icone" style={{ display: "grid", flex: "none" }} icone={nome => <span data-fundo-da-peca="" style={{ width: p(92), height: p(92), borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", flex: "none", transform: `scale(${1 + 0.2 * bate})` }}><Icone nome={nome} tamanho={p(52)} cor={c.onAccent} traco={2.8} /></span>}>
            <span data-fundo-da-peca="" style={{ width: p(92), height: p(92), borderRadius: 999, background: c.accent, display: "grid", placeItems: "center", flex: "none", transform: `scale(${1 + 0.2 * bate})` }}>
              <Icone nome={Object.hasOwn(ICONES, icone) ? icone : "check"} tamanho={p(52)} cor={c.onAccent} traco={2.8} />
            </span>
          </Pedaco>
          <Pedaco id="texto" como="span" style={{ display: "flex" }}>
            <span style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(corpo), lineHeight: 1.2, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>{texto}</span>
          </Pedaco>
        </div>
      </div>
    </Coluna>
  );
};
