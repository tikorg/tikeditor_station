import { alpha, c, desfoqueDoVidro, fonts, mix, shadow, useLayout } from "../../theme";
import { Lugar, Pedaco, Selo, tonsDoCartao, useEscala, useItem, useTomDoCartao, type IconeId, type TelaBase, type TomDoCartao } from "../base";
import { cantoDa, useIdentidade } from "../identidade";
import { pesoDoTexto, pesoDoTitulo } from "../peso_da_ficha";
import { Icone } from "../icones";

export type ChipsItem = {
  texto: string;
  /** quando a pessoa diz (no projeto: fala:"palavras") */
  em: number;
  icone?: IconeId;
};

export type ChipsProps = TelaBase & {
  /** a etiqueta pequena em cima (opcional) */
  titulo?: string;
  itens: ChipsItem[];
  icone?: IconeId;
  /** "claro": UM cartão branco com o título grande no meio e as pílulas lado a lado, cada uma com um check
      na cor da marca (o cartão dos vídeos de vendas); padrão "escuro": as pílulas soltas, empilhadas */
  tom?: TomDoCartao;
};

/** As pílulas num cartão claro: o título grande, centrado, e as pílulas lado a lado, cada uma na palavra. */
const NoCartao: React.FC<ChipsProps> = ({ em, ate, lado, titulo, itens }) => {
  const s = useEscala();
  const layout = useLayout();
  // (ponto 3) numa marca com ficha o cartão claro é o cartão da marca
  const ficha = useIdentidade();
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  // (H2) o cartão claro entra no `em`, só com o título, e as pílulas chegam uma a uma (o cartão do vídeo de
  // vendas de onde vem; o som da entrada toca no `em`: esperando a 1ª pílula ele tocava com a tela vazia).
  // Sem título não há o que mostrar antes da 1ª pílula: aí ele espera por ela, como as pílulas soltas
  const inicio = titulo ? em : Math.max(em, (itens[0]?.em ?? em) - 0.1);
  // a letra do vídeo de vendas: 40 px num Reels (as pílulas soltas têm 30 × a escala)
  const corpo = s(layout.id === "youtube" ? 26 : 31);
  return (
    <Lugar em={inicio} ate={ate} lado={lado}>
      <div style={{ background: pele ? pele.fundo : c.light, border: `2px solid ${pele ? pele.linha : "#e3e3ea"}`, borderRadius: s(pele ? cantoDa(ficha, 26) : 26), boxShadow: pele?.sombra ?? shadow, color: pele ? pele.texto : c.ink, ...desfoqueDoVidro(ficha), fontFamily: fonts.text, padding: `${s(22)}px ${s(26)}px ${s(26)}px`, display: "flex", flexDirection: "column", alignItems: "center", gap: s(18) }}>
        {titulo && (
          <Pedaco id="titulo" como="span" style={{ display: "flex" }}>
            <span style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: corpo * 1.35, lineHeight: 1.15, letterSpacing: "-0.01em", textAlign: "center" }}>{titulo}</span>
          </Pedaco>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: s(12) }}>
          {itens.map((item, i) => (
            <ChipClaro key={i} item={item} i={i} corpo={corpo} />
          ))}
        </div>
      </div>
    </Lugar>
  );
};

const ChipClaro: React.FC<{ item: ChipsItem; i: number; corpo: number }> = ({ item, i, corpo }) => {
  const ficha = useIdentidade();
  const { dito, e } = useItem(item.em);
  if (!dito) return null;
  return (
    <Pedaco id={`itens.${i}`} como="span" em={item.em} style={{ display: "flex" }}>
    <span style={{ display: "inline-flex", alignItems: "center", gap: corpo * 0.3, padding: `${corpo * 0.35}px ${corpo * 0.7}px ${corpo * 0.35}px ${corpo * 0.45}px`, borderRadius: 999, background: mix(c.accent, "#ffffff", 0.88), border: `2px solid ${alpha(c.accent, 0.35)}`, fontWeight: pesoDoTexto(ficha, 700), fontSize: corpo, color: c.ink, whiteSpace: "nowrap", opacity: Math.min(1, e * 1.6), transform: `scale(${0.6 + 0.4 * e}) translateY(${(1 - e) * 20}px)` }}>
      <Icone nome="check" tamanho={corpo * 0.95} cor={c.accent} traco={3} />
      {item.texto}
    </span>
    </Pedaco>
  );
};

const Chip: React.FC<{ item: ChipsItem; n: number; icone: IconeId }> = ({ item, n, icone }) => {
  const s = useEscala();
  const ficha = useIdentidade();
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  const { dito, e } = useItem(item.em);
  if (!dito) return null;
  return (
    <Pedaco id={`itens.${n - 1}`} em={item.em} style={{ alignSelf: "flex-start" }}>
    <div style={{ display: "flex", alignItems: "center", gap: s(14), background: pele ? pele.fundo : c.card, color: pele ? pele.texto : c.cardText, borderRadius: 999, padding: `${s(12)}px ${s(28)}px ${s(12)}px ${s(12)}px`, boxShadow: pele?.sombra ?? shadow, border: `1px solid ${pele ? pele.linha : c.cardLine}`, ...desfoqueDoVidro(ficha), opacity: Math.min(1, e * 1.6), transform: `translateX(${(1 - e) * -s(30)}px) scale(${0.9 + 0.1 * e})`, transformOrigin: "0% 50%" }}>
      <Selo icone={item.icone ?? icone} n={n} tamanho={s(40)} />
      <span style={{ fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 650), fontSize: s(30), lineHeight: 1.2 }}>{item.texto}</span>
    </div>
    </Pedaco>
  );
};

/** Tamanhos (2026-11-10): o texto da pílula em 30 (37 px num quadro de YouTube), acima do item da lista (27).
    Em 25 a pílula, que abraça o texto e não enche a coluna de 700 px, ficava pequena num quadro de YouTube. */
/** Pílulas que entram uma a uma, empilhadas, sem cartão em volta: dados, características, números de um estudo. */
export const Chips: React.FC<ChipsProps> = props => {
  const { em, ate, lado, titulo, itens, icone = "ponto" } = props;
  const s = useEscala();
  const ficha = useIdentidade();
  // (I1) sem `tom`, o do chão (base.tsx, useTomDoCartao)
  const tom = useTomDoCartao(props.tom, em);
  if (tom === "claro") return <NoCartao {...props} tom="claro" />;
  // a etiqueta nunca fica sozinha na tela: entra com a primeira pílula
  const inicio = Math.max(em, (itens[0]?.em ?? em) - 0.1);
  return (
    <Lugar em={inicio} ate={ate} lado={lado}>
      <div style={{ display: "flex", flexDirection: "column", gap: s(14) }}>
        {titulo && (
          <Pedaco id="titulo" style={{ alignSelf: "flex-start" }}>
            <div style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: s(24), color: ficha?.cartao ? c.onAccent : "#ffffff", background: ficha?.cartao ? c.accent : c.card, borderRadius: s(10), padding: `${s(7)}px ${s(16)}px`, boxShadow: shadow }}>{titulo}</div>
          </Pedaco>
        )}
        {itens.map((item, i) => (
          <Chip key={i} item={item} n={i + 1} icone={icone} />
        ))}
      </div>
    </Lugar>
  );
};
