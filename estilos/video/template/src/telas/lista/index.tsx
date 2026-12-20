import { useCurrentFrame } from "remotion";
import { bump, ease, F, fadeIn, ramp, SPRINGS, spr, squash } from "../../take";
import { marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { c, fonts, useLayout } from "../../theme";
import { Cartao, Lugar, Pedaco, Selo, useEscala, useItem, type IconeId, type TelaBase, TomDoCartaoCtx, tonsDoCartao, useTomDoCartao, useTons, type TomDoCartao } from "../base";
import { useEmTelaCheia, useLetraDeMao } from "../aparencia";
import { useIdentidade } from "../identidade";
import { pesoDoTexto, pesoDoTitulo } from "../peso_da_ficha";

export type ListaItem = {
  texto: string;
  /** quando a pessoa diz este item (no projeto: fala:"palavras do item") */
  em: number;
  /** o selo deste item; sem ele, o da lista */
  icone?: IconeId;
};

export type ListaProps = TelaBase & {
  /** só som (tela.json, `sons`): true: o item que entra junto com o cartão também toca o chip dele */
  chipNoPrimeiro?: boolean;
  titulo?: string;
  itens: ListaItem[];
  /** o selo de todos os itens: "numero" (1, 2, 3), "check", "x", "ponto" */
  icone?: IconeId;
  /** o mesmo que `icone`, com as palavras de quem conta passos: "numero", "certo" (check verde), "erro" (x vermelho) */
  marca?: "numero" | "certo" | "erro";
  /** true (padrão): todos os itens aparecem apagados quando o cartão entra e cada um acende quando é dito; false: cada item só entra quando é dito */
  antecipar?: boolean;
  /** true: UM item por vez, grande; o cartão troca de item na palavra, com a conta ("2/3") e os pontos embaixo */
  umPorVez?: boolean;
  /** quando a fala diz que os itens estão resolvidos: todos ganham o check verde, um depois do outro */
  marcarEm?: number;
  /** de onde a lista vem, numa linha em cima: o rótulo apagado e o valor forte ("Segundo a" · "pesquisa de 2025") */
  fonte?: { rotulo?: string; valor: string };
  /** "claro": o cartão branco com letra escura (padrão "escuro", o cartão da casa) */
  tom?: TomDoCartao;
  /** "etiqueta": compacta, no alto à esquerda da área segura, cresce item a item com o da vez aceso (x, y e lado não a movem) */
  forma?: "cartao" | "etiqueta";
};

/** A lista como ETIQUETA no alto (a do documentário): cada linha chega na palavra dela (a que está sendo
    dita na cor da marca) e a etiqueta cresce com ela; em `marcarEm` todas ganham o check e ela clareia. Nada
    guarda o lugar de uma linha que ainda vem. Deixa o quadro livre para a imagem e para os outros cartões. */
const Etiqueta: React.FC<ListaProps> = ({ em, ate, titulo, itens, marcarEm }) => {
  const f = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const linha = useLinha();
  // (ponto 3) numa marca com ficha a etiqueta é o cartão da marca (fundo, letra, linha), não o vidro escuro da casa
  const ficha = useIdentidade();
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  const lista = (Array.isArray(itens) ? itens : []).filter(i => i && typeof i.texto === "string");
  const start = Math.max(F(em), Math.min(...lista.map(item => F(item.em) - 2), Infinity) === Infinity ? F(em) : Math.min(...lista.map(item => F(item.em) - 2)));
  // (K8) uma tela cheia que entra quando a etiqueta acaba: ela não fica esmaecendo por cima da tela que chegou
  // (ficava 1 quadro sobre o fechamento)
  const corta = linha?.cheias.find(o => F(o.em) >= F(ate) - 1 && F(o.em) <= F(ate) + 8);
  if (f < start || f > F(ate) + 8 || (corta && f >= F(corta.em))) return null;
  const e = spr(f, start, SPRINGS.soft);
  const sai = ramp(f, F(ate), F(ate) + 8, ease.in);
  const mostra = lista.filter(item => f >= F(item.em) - 2);
  const atual = mostra.length - 1;
  const marcando = marcarEm !== undefined && f >= F(marcarEm);
  // as medidas são as do Reels de onde ela vem (1,12 lá; 0,82 no Feed; 0,8 no YouTube)
  const k = (layout.id === "reels" ? 1.12 : layout.id === "youtube" ? 0.8 : 0.82) * ((bloco?.tamanho ?? 100) / 100);
  const topo = layout.id === "reels" ? layout.margem.top : layout.id === "youtube" ? 50 : 36;
  return (
    <div {...marcaDaCaixa(bloco?.id, k)} style={{ position: "absolute", left: layout.id === "reels" ? layout.margem.left : 50, top: topo, transform: `translateY(${(1 - e) * -40 - sai * 40}px) scale(${k})`, transformOrigin: "top left", opacity: fadeIn(e) * (1 - sai) }}>
      <div style={{ display: "flex", flexDirection: "column", padding: "18px 22px", borderRadius: 24, background: pele ? pele.fundo : marcando ? "rgba(255,255,255,.94)" : "rgba(12,10,18,.74)", border: pele ? `1.5px solid ${pele.linha}` : "1.5px solid rgba(255,255,255,.12)", boxShadow: pele?.sombra ?? "0 16px 40px rgba(0,0,0,.35)" }}>
        {titulo && (
          <Pedaco id="titulo">
            <div style={{ fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 700), fontSize: 24, letterSpacing: ".08em", textTransform: "uppercase", color: pele ? pele.suave : marcando ? "#6b6878" : "rgba(255,255,255,.6)", marginBottom: 10 }}>{titulo}</div>
          </Pedaco>
        )}
        {mostra.map((item, i) => {
          const pop = spr(f, F(item.em) - 2, SPRINGS.pop);
          const cresce = Math.min(1, pop);
          const agora = i === atual && !marcando;
          const tiqueEm = marcarEm === undefined ? Infinity : F(marcarEm) + 4 + i * 8;
          const tique = spr(f, tiqueEm, SPRINGS.pop);
          return (
            <Pedaco key={i} id={`itens.${(itens as ListaItem[]).indexOf(item)}`} style={{ marginTop: i === 0 ? 0 : 8 * cresce }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, height: 46 * cresce, overflow: "hidden" }}>
              <span style={{ width: 54, height: 42, flexShrink: 0, borderRadius: 12, display: "grid", placeItems: "center", background: f >= tiqueEm ? c.good : agora ? c.accent : pele ? pele.trilho : marcando ? "#ececf1" : "rgba(255,255,255,.14)", color: f >= tiqueEm || agora ? "#fff" : pele ? pele.suave : !marcando ? "#fff" : "#6b6878", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: 26, transform: `scale(${agora ? 1 + 0.12 * bump(f, F(item.em), 10) : f >= tiqueEm ? 0.8 + 0.2 * tique : 1})` }}>
                {f >= tiqueEm ? "✓" : String(i + 1).padStart(2, "0")}
              </span>
              <span style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: 34, color: pele ? (marcando || agora ? pele.texto : pele.apagado) : marcando ? c.ink : agora ? "#fff" : "rgba(255,255,255,.62)", whiteSpace: "nowrap", opacity: fadeIn(pop), transform: `translateX(${(1 - pop) * -24}px)` }}>{item.texto}</span>
            </div>
            </Pedaco>
          );
        })}
      </div>
    </div>
  );
};

const Item: React.FC<{ item: ListaItem; n: number; i: number; icone: IconeId; antecipar: boolean; marcadoEm?: number; daVez?: boolean }> = ({ item, n, i, icone, antecipar, marcadoEm, daVez }) => {
  const s = useEscala();
  const k = useTons();
  const ficha = useIdentidade();
  const frame = useCurrentFrame();
  const { dito, e } = useItem(item.em);
  if (!antecipar && !dito) return null;
  const surge = antecipar ? 1 : e;
  // o check de quando a fala dá a lista por resolvida: cada item 8 quadros depois do anterior
  const marcado = marcadoEm !== undefined && frame >= marcadoEm;
  const tique = marcadoEm === undefined ? 1 : spr(frame, marcadoEm, SPRINGS.pop);
  const mao = useLetraDeMao();
  if (daVez !== undefined) {
    // (192) em "Tela cheia": a linha inteira é um bloco alto, e a da vez acende na cor da marca
    const acesa = daVez && !marcado;
    return (
      <Pedaco id={`itens.${i}`} em={item.em}>
        <div style={{ display: "flex", alignItems: "center", gap: s(16), minHeight: s(69), padding: `${s(8)}px ${s(20)}px`, borderTop: i ? `${s(1.5)}px solid rgba(255,255,255,.1)` : undefined, background: acesa ? c.accent : "transparent", color: acesa ? c.onAccent : "#ffffff", opacity: Math.min(1, surge * 1.5), transform: `translateX(${(1 - surge) * s(26)}px)` }}>
          <Selo icone={marcado ? "check" : (item.icone ?? icone)} n={n} tamanho={s(34)} aceso={marcado || dito} naMarca={acesa} />
          <div style={{ fontWeight: pesoDoTexto(ficha, 700), fontSize: s(28), lineHeight: 1.14, opacity: dito || marcado ? 1 : 0.42 }}>{item.texto}</div>
        </div>
      </Pedaco>
    );
  }
  return (
    <Pedaco id={`itens.${i}`} em={item.em}>
    <div style={{ display: "flex", alignItems: "center", gap: s(16), opacity: Math.min(1, surge * 1.5), transform: `translateY(${(1 - surge) * s(18)}px)` }}>
      <div style={{ transform: `scale(${marcado ? 0.8 + 0.2 * tique : dito ? 0.85 + 0.15 * e : 0.85})` }}>
        <Selo icone={marcado ? "check" : (item.icone ?? icone)} n={n} tamanho={s(38)} aceso={dito || marcado} />
      </div>
      <div style={{ fontWeight: pesoDoTexto(ficha, 650), fontSize: s(27), lineHeight: 1.22, color: dito || marcado ? k.texto : k.apagado, ...(mao ? { ...mao, fontSize: s(39) } : {}) }}>{item.texto}</div>
    </div>
    </Pedaco>
  );
};

/** O selo grande do item da vez: o número na cor da marca, o check verde ou o x vermelho. */
const Grande: React.FC<{ icone: IconeId; n: number; tamanho: number }> = ({ icone, n, tamanho: t }) => {
  const ficha = useIdentidade();
  const fundo = icone === "check" ? c.good : icone === "x" || icone === "alerta" ? c.bad : c.accent;
  const letra = icone === "check" || icone === "x" || icone === "alerta" ? "#ffffff" : c.onAccent;
  return (
    <span style={{ width: t, height: t, borderRadius: 999, background: fundo, color: letra, display: "grid", placeItems: "center", flex: "none", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: t * 0.52, lineHeight: 1 }}>
      {icone === "check" || icone === "x" ? (
        <svg width={t * 0.58} height={t * 0.58} viewBox="0 0 24 24" fill="none" stroke={letra} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
          <path d={icone === "check" ? "M5 12.5l4.2 4.2L19 7" : "M6 6l12 12M18 6L6 18"} />
        </svg>
      ) : icone === "alerta" ? "!" : icone === "pergunta" ? "?" : icone === "ponto" ? "•" : n}
    </span>
  );
};

/** Um item por vez: o selo grande bate, o texto sobe, a conta e os pontos dizem onde a lista está. */
const UmPorVez: React.FC<{ titulo?: string; itens: ListaItem[]; icone: IconeId; em: number }> = ({ titulo, itens, icone, em }) => {
  const s = useEscala();
  const k = useTons();
  const ficha = useIdentidade();
  const frame = useCurrentFrame();
  let atual = 0;
  itens.forEach((item, i) => {
    if (frame >= F(item.em)) atual = i;
  });
  const at = F(itens[atual]?.em ?? em);
  const e = spr(frame, at, SPRINGS.soft);
  const bate = squash(frame, at, 0.16, 14);
  const item = itens[atual];
  if (!item) return null;
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: s(20) }}>
        <span style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 700), fontSize: s(30), lineHeight: 1.2, color: k.suave }}>{titulo ?? ""}</span>
        <span style={{ fontWeight: pesoDoTexto(ficha, 700), fontSize: s(27), color: k.suave, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", flex: "none" }}>
          {atual + 1}/{itens.length}
        </span>
      </div>
      <Pedaco id={`itens.${atual}`} em={itens[atual]?.em}>
      <div style={{ display: "flex", alignItems: "center", gap: s(22), minHeight: s(115) }}>
        <span style={{ display: "grid", flex: "none", transform: `scale(${bate.sx * (0.6 + 0.4 * e)}, ${bate.sy * (0.6 + 0.4 * e)}) rotate(${(1 - e) * -20}deg)` }}>
          <Grande icone={item.icone ?? icone} n={atual + 1} tamanho={s(80)} />
        </span>
        <span style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: s(44), lineHeight: 1.18, opacity: fadeIn(e), transform: `translateY(${(1 - e) * s(26)}px)` }}>{item.texto}</span>
      </div>
      </Pedaco>
      <div style={{ display: "flex", gap: s(8), justifyContent: "center" }}>
        {itens.map((_, i) => (
          <span key={i} style={{ width: i === atual ? s(28) : s(10), height: s(10), borderRadius: 999, background: i <= atual ? c.accent : k.trilho }} />
        ))}
      </div>
    </>
  );
};

/** Um cartão com título e itens que acendem um a um, junto com a fala (tópicos, passos, prós e contras). */
export const Lista: React.FC<ListaProps> = props => (props.forma === "etiqueta" ? <Etiqueta {...props} /> : <Cartaz {...props} />);

const Cartaz: React.FC<ListaProps> = ({ em, ate, lado, titulo, itens, icone, marca, antecipar = true, umPorVez = false, marcarEm, fonte, tom: tomDito }) => {
  const s = useEscala();
  // (I1) sem `tom`, o do chão (base.tsx, useTomDoCartao)
  const tom = useTomDoCartao(tomDito, em);
  const ficha = useIdentidade();
  const k = tonsDoCartao(tom, ficha);
  const emTelaCheia = useEmTelaCheia();
  const frame = useCurrentFrame();
  const daVez = emTelaCheia ? itens.reduce((v, item, i) => (frame >= F(item.em) ? i : v), -1) : undefined;
  const selo: IconeId = icone ?? (marca === "certo" ? "check" : marca === "erro" ? "x" : "numero");
  const linhas = itens.map((item, i) => <Item key={i} item={item} n={i + 1} i={i} icone={selo} antecipar={antecipar} marcadoEm={marcarEm === undefined ? undefined : F(marcarEm) + 4 + i * 8} daVez={daVez === undefined ? undefined : daVez === i} />);
  return (
    <TomDoCartaoCtx.Provider value={tom === "claro" ? "claro" : "escuro"}>
    <Lugar em={em} ate={ate} lado={lado}>
      <Cartao titulo={umPorVez ? undefined : titulo}>
        {fonte?.valor && (
          <Pedaco id="fonte" style={{ order: -1 }}>
            <div style={{ fontWeight: pesoDoTexto(ficha, 500), fontSize: s(20), lineHeight: 1.25, color: k.suave }}>
              {fonte.rotulo ? `${fonte.rotulo} ` : ""}
              <b style={{ color: k.texto, fontWeight: pesoDoTitulo(ficha, 700) }}>{fonte.valor}</b>
            </div>
          </Pedaco>
        )}
        {umPorVez ? <UmPorVez titulo={titulo} itens={itens} icone={selo} em={em} /> : emTelaCheia ? <div style={{ marginTop: s(8), borderRadius: s(20), overflow: "hidden", background: "rgba(255,255,255,.08)" }}>{linhas}</div> : linhas}
      </Cartao>
    </Lugar>
    </TomDoCartaoCtx.Provider>
  );
};
