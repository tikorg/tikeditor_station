import { useCurrentFrame } from "remotion";
import { F, fadeIn, SPRINGS, spr } from "../../take";
import { c, fonts } from "../../theme";
import { marcaDaCaixa, useBloco } from "../../peca/contexto";
import { Pedaco, tonsDoCartao, useEntrada, useEscala, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";
import { useLayout } from "../../theme";
import { cabeNaLinha } from "../../take/letra";
import { LetterDrop, LetterDropWords } from "../../take/Motion";

export type TituloProps = TelaBase & {
  /** a palavra-chave em caixa alta, curta (1 a 4 palavras) */
  texto?: string;
  /** no lugar de `texto`: o título em partes, cada uma (uma a três palavras) caindo na palavra em que é dita,
      na cor "ruim", "marca" ou "bom" quando tem uma */
  partes?: { texto: string; em: number; cor?: "ruim" | "marca" | "bom" }[];
  /** "pilula": a placa branca à esquerda, no alto, com a letra escura (lê-se sobre qualquer foto) */
  forma?: "pilula";
  /** a cor da palavra inteira (sem `forma`): "#FFD400", ou "ruim", "marca", "bom"; sem ela, branca */
  cor?: string;
  /** false: sem o traço da marca embaixo (a palavra gigante sozinha) */
  traco?: boolean;
  /** (2026-12-06) "letra": cada palavra (ou parte) entra letra por letra, cada letra caindo no lugar dela;
      sem dizer (ou "palavra"), a palavra inteira sobe de uma vez */
  entrada?: "palavra" | "letra";
};

// (2026-11-21, a palavra gigante do reel de autoridade: amarela, vermelha) uma cor escrita ("#FFD400") vale como está
const tinta = (cor: string | undefined) => (cor === "ruim" ? c.bad : cor === "bom" ? c.good : cor === "marca" ? c.accent : typeof cor === "string" && /^#[0-9a-f]{3,8}$/i.test(cor) ? cor : undefined);

/** A palavra-chave grande no alto da tela, com um traço na cor da marca embaixo: por cima de uma imagem de apoio. */
export const Titulo: React.FC<TituloProps> = ({ em, ate, texto, partes, forma, cor, traco, entrada }) => {
  const s = useEscala();
  const frame = useCurrentFrame();
  const ditas = (Array.isArray(partes) ? partes : []).filter(p => p && typeof p.texto === "string" && Number.isFinite(p.em));
  const layout = useLayout();
  const bloco = useBloco();
  // (ponto 3) o peso da ficha da marca; com a letra fina o contorno escuro da casa empasta a palavra: só na grossa
  const ficha = useIdentidade();
  const peso = pesoDoTitulo(ficha, 800);
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  const { visivel, e, opacidade } = useEntrada(em, ate);
  if (!visivel) return null;
  // no alto, sob a margem segura (no celular nascia na faixa dos cartões, em cima do assunto da imagem)
  const top = layout.id === "youtube" ? s(120) : layout.margem.top;
  // num cartão com x e y no documento (o editor), o centro do título fica ali
  const posto = bloco && bloco.x !== undefined && bloco.y !== undefined;
  const k = (bloco?.tamanho ?? 100) / 100;
  const lugar: React.CSSProperties = posto ? { left: `${bloco.x}%`, top: `${bloco.y}%`, width: "max-content", maxWidth: layout.width, translate: "-50% -50%", scale: String(k) } : { left: 0, right: 0, top };
  const letra = entrada === "letra";
  const palavra = (parte: { texto: string; em: number; cor?: string }, i: number, sobe: number) => {
    // cada parte guarda o lugar dela antes de ser dita: o título não pula
    const e = spr(frame, F(parte.em), SPRINGS.pop);
    // (2026-12-06) letra por letra: as letras da parte caem uma depois da outra a partir da palavra dita
    if (letra)
      return (
        <Pedaco key={i} id={`partes.${(partes ?? []).findIndex(p => p.em === parte.em)}`} como="span" em={parte.em} style={{ display: "inline-block", marginRight: i === ditas.length - 1 ? 0 : "0.26em" }}>
          <LetterDrop text={parte.texto} frame={frame} at={F(parte.em)} stagger={1.1} from={-sobe * 1.75} tilt={-8} style={{ color: tinta(parte.cor) }} />
        </Pedaco>
      );
    // (peças) cada parte é um item da lista `partes` (o índice dela lá)
    return (
      <Pedaco key={i} id={`partes.${(partes ?? []).findIndex(p => p.em === parte.em)}`} como="span" em={parte.em} style={{ display: "inline-block", marginRight: i === ditas.length - 1 ? 0 : "0.26em" }}>
        <span style={{ display: "inline-block", color: tinta(parte.cor), opacity: frame < F(parte.em) ? 0 : fadeIn(e), transform: `translateY(${(1 - e) * -sobe}px) scale(${0.7 + 0.3 * Math.min(1, e)})` }}>
          {parte.texto}
        </span>
      </Pedaco>
    );
  };
  if (forma === "pilula") {
    // a placa do título do filme do Selfie antigo: branca, à esquerda, no alto (sob o selo da conta quando
    // há um), uma linha só, a letra escura e as partes na cor delas; o corpo encolhe para a linha caber
    const escrito = ditas.length ? ditas.map(p => p.texto).join(" ") : (texto ?? "");
    const largura = Math.min(layout.coluna.width, layout.width - layout.margem.left - layout.margem.right);
    const esquerda = layout.id === "youtube" ? layout.margem.left : Math.max(layout.margem.left, (layout.width - layout.coluna.width) / 2);
    const corpo = cabeNaLinha(escrito, s(64), largura - s(64) - (ditas.length - 1) * s(4), fonts.display);
    // (põe-se sozinha, como a `lista` em etiqueta: o x e o y do cartão não a movem; `lugarProprioSe` no tela.json)
    const placa: React.CSSProperties = { left: esquerda, top: top + (layout.id === "youtube" ? 0 : s(96)), scale: k === 1 ? undefined : String(k) };
    return (
      <div {...marcaDaCaixa(bloco?.id, k)} data-forma="pilula" style={{ position: "absolute", ...placa, width: "max-content", maxWidth: largura, boxSizing: "border-box", padding: `${s(10)}px ${s(30)}px ${s(13)}px`, borderRadius: s(34), background: pele ? pele.fundo : "#ffffff", border: `${s(1.6)}px solid ${pele ? pele.linha : "#e3e3ea"}`, boxShadow: pele?.sombra ?? "0 24px 60px rgba(8,10,20,.16), 0 4px 14px rgba(8,10,20,.08)", fontFamily: fonts.display, fontWeight: peso, fontSize: corpo, lineHeight: 1.1, letterSpacing: "-0.02em", whiteSpace: "nowrap", color: pele ? pele.texto : c.ink, opacity: opacidade, transform: `translateY(${(1 - e) * s(30)}px) scale(${0.92 + 0.08 * e})`, transformOrigin: "left top" }}>
        {ditas.length ? ditas.map((parte, i) => palavra(parte, i, s(40))) : letra && texto ? <LetterDropWords text={texto} frame={frame} at={F(em)} stagger={1.1} from={-s(70)} tilt={-8} /> : texto}
      </div>
    );
  }
  return (
    <div {...(posto ? marcaDaCaixa(bloco.id, k, { x: bloco.x!, y: bloco.y! }) : marcaDaCaixa(bloco?.id))} style={{ position: "absolute", ...lugar, display: "flex", flexDirection: "column", alignItems: "center", opacity: opacidade, transform: `translateY(${(1 - e) * s(30)}px) scale(${0.92 + 0.08 * e})` }}>
      <div style={{ fontFamily: fonts.display, fontWeight: peso, fontSize: s(layout.id === "youtube" ? 92 : 78), lineHeight: 1.05, color: tinta(cor) ?? "#ffffff", textTransform: "uppercase", textAlign: "center", padding: `0 ${s(60)}px`, ...(peso >= 700 ? { WebkitTextStroke: `${s(3)}px ${c.card}`, paintOrder: "stroke fill" } : {}), textShadow: `0 ${s(6)}px ${s(24)}px rgba(0,0,0,.55)` }}>
        {ditas.length
          ? // uma parte que começa com uma quebra ("\nKLOW") abre uma linha nova: a palavra gigante empilhada
            ditas.flatMap((parte, i) => (parte.texto.startsWith("\n") ? [<br key={`q${i}`} />, palavra({ ...parte, texto: parte.texto.slice(1) }, i, s(40))] : [palavra(parte, i, s(40))]))
          : <Pedaco id="texto">{letra && texto ? <LetterDropWords text={texto} frame={frame} at={F(em)} stagger={1.1} from={-s(70)} tilt={-8} /> : texto}</Pedaco>}
      </div>
      {traco === false ? null : (
        <Pedaco id="@traco" style={{ marginTop: s(22) }}>
          <div style={{ height: s(10), width: s(420) * e, borderRadius: 999, background: c.accent, boxShadow: `0 ${s(4)}px ${s(14)}px rgba(0,0,0,.35)` }} />
        </Pedaco>
      )}
    </div>
  );
};
