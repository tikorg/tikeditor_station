import { useCurrentFrame } from "remotion";
import { F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { initials } from "../../marca";
import { c, fonts, logoDaMarca, useLayout } from "../../theme";
import { cabeNaLinha } from "../../take/letra";
import { useNomeDaMarca } from "../estacao";
import { Cartao, LogoDaMarca, Lugar, Pedaco, TomDoCartaoCtx, tonsDoCartao, useEscala, useItem, useTomDoCartao, useTons, type TelaBase, type TomDoCartao } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTexto, pesoDoTitulo } from "../peso_da_ficha";

export type DestaqueProps = TelaBase & {
  /** a linha pequena antes ("Existe um") (opcional) */
  rotulo?: string;
  /** a ideia principal, curta: vai com o fundo na cor da marca */
  frase: string;
  /** uma frase de apoio embaixo (opcional) */
  texto?: string;
  /** quando a frase acende (o segundo em que é dita); sem ele, com o cartão */
  fraseEm?: number;
  /** true: as palavras da frase entram uma a uma; o trecho entre *asteriscos* é o que a marca pinta */
  palavras?: boolean;
  /** com `palavras`: quando a última palavra é dita; sem ele, uma palavra a cada 5 quadros */
  fraseFimEm?: number;
  /** com `palavras`: o segundo em que cada palavra entra, na ordem (a ferramenta preenche pela fala) */
  palavrasEm?: { em: number }[];
  /** "claro": o cartão branco com letra escura (padrão "escuro", o cartão da casa) */
  tom?: TomDoCartao;
  /** true: a marca da conta (o logo dela, ou um disco na cor da marca com as iniciais) na frente da frase, dentro
      do cartão: a pílula de abertura de um vídeo em que a pessoa fala para a câmera */
  marca?: boolean;
};

/** A frase em trechos: o que a marca pinta (entre asteriscos) e o resto. A pontuação colada num trecho pintado fica fora dele. */
const trechos = (frase: string) => {
  const out: { palavras: string[]; pinta: boolean }[] = [];
  let dentro = false;
  const por = (palavra: string, pinta: boolean) => {
    if (!palavra) return;
    const ultimo = out[out.length - 1];
    if (ultimo && ultimo.pinta === pinta) ultimo.palavras.push(palavra);
    else out.push({ palavras: [palavra], pinta });
  };
  for (const cru of frase.split(/\s+/).filter(Boolean)) {
    const m = cru.match(/^(\*?)(.*?)(\*?)([.,:;!?…"”)]*)$/)!;
    if (m[1]) dentro = true;
    if (m[3]) {
      por(m[2]!, dentro);
      dentro = false;
      if (m[4]) out.push({ palavras: [m[4]], pinta: false });
    } else por(m[2]! + m[4]!, dentro);
  }
  return out;
};

/** A frase palavra a palavra: cada uma cresce no lugar quando é dita, e a marca passa pelo trecho dela. */
const Falada: React.FC<{ frase: string; de: number; ate?: number; cada?: { em: number }[]; centro?: boolean; corpo?: number }> = ({ frase, de, ate, cada, centro, corpo }) => {
  const s = useEscala();
  const tons = useTons();
  const ficha = useIdentidade();
  const frame = useCurrentFrame();
  const grupos = trechos(frase);
  const semMarca = !frase.includes("*");
  const total = grupos.reduce((n, g) => n + g.palavras.filter(p => /[\p{L}\p{N}]/u.test(p)).length, 0);
  const passo = ate !== undefined && total > 1 ? (F(ate) - F(de)) / (total - 1) : 5;
  // cada palavra no segundo em que é dita (`palavrasEm`, uma por palavra); sem isso, espalhadas por igual
  const ditas = Array.isArray(cada) && cada.length === total && cada.every(p => p && Number.isFinite(p.em)) ? cada.map(p => F(p.em)) : null;
  const quando = (i: number) => (ditas ? ditas[Math.min(i, total - 1)]! : F(de) + Math.round(i * passo));
  let k = 0;
  return (
    <div style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: corpo ?? s(47), lineHeight: 1.3, textAlign: centro ? "center" : undefined, whiteSpace: corpo ? "nowrap" : undefined }}>
      {grupos.map((grupo, gi) => {
        const cola = grupo.palavras.length === 1 && !/[\p{L}\p{N}]/u.test(grupo.palavras[0]!);
        const inicio = quando(Math.max(0, cola ? k - 1 : k));
        const pinta = grupo.pinta || (semMarca && !cola);
        const passa = pinta ? ramp(frame, inicio + 2, inicio + 10) : 0;
        return (
          <span key={gi} style={pinta ? { display: "inline-block", padding: `0 ${s(8)}px`, margin: `0 ${s(6)}px 0 0`, borderRadius: s(8), backgroundImage: `linear-gradient(${c.accent}, ${c.accent})`, backgroundRepeat: "no-repeat", backgroundSize: `${passa * 100}% 100%`, color: passa > 0.55 ? c.onAccent : tons.texto } : { marginLeft: cola ? -s(6) : 0 }}>
            {grupo.palavras.map((palavra, wi) => {
              const at = cola ? inicio : quando(k++);
              const e = spr(frame, at, SPRINGS.pop);
              const ultima = wi === grupo.palavras.length - 1;
              return (
                <span key={wi} style={{ display: "inline-block", marginRight: ultima && pinta ? 0 : "0.24em", opacity: frame < at ? 0 : fadeIn(e), transform: `scale(${0.7 + 0.3 * Math.min(1, e)})` }}>
                  {palavra}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

/** Uma ideia-chave com a frase marcada na cor da marca: o conceito que a pessoa quer que fique. */
/** A marca da conta na frente da frase: o logo num disco branco, ou as iniciais num disco na cor da marca. Salta ao entrar. */
const MarcaNaFrase: React.FC<{ em: number; tamanho: number }> = ({ em, tamanho }) => {
  const frame = useCurrentFrame();
  const nome = useNomeDaMarca();
  const salto = 1 + 0.22 * Math.sin(Math.PI * ramp(frame, F(em) + 2, F(em) + 14));
  return (
    <span data-marca-na-frase="1" style={{ display: "grid", flex: "none", transform: `scale(${salto})` }}>
      {logoDaMarca() !== null ? (
        <LogoDaMarca tamanho={tamanho} />
      ) : (
        <span style={{ width: tamanho, height: tamanho, borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.brand, fontWeight: 800, fontSize: tamanho * 0.4, letterSpacing: 0 }}>{initials(nome)}</span>
      )}
    </span>
  );
};

export const Destaque: React.FC<DestaqueProps> = ({ em, ate, lado, rotulo, frase, texto, fraseEm, palavras = false, fraseFimEm, palavrasEm, tom: tomDito, marca: comMarca = false }) => {
  const s = useEscala();
  // (I1) sem `tom`, o do chão: claro sobre tela clara ou no painel claro, o da casa sobre a gravação
  const tom = useTomDoCartao(tomDito, em);
  const ficha = useIdentidade();
  const k = tonsDoCartao(tom, ficha);
  const { dito, e } = useItem(fraseEm ?? em);
  const marca = dito ? e : 0;
  // no meio do quadro (`lado: "centro"`) a frase fica centrada no cartão, como a frase-chave do vídeo de vendas
  const centro = lado === "centro";
  // (K8) a pílula de abertura (a frase palavra a palavra com a marca na frente, sem rótulo nem apoio): UMA linha,
  // como a do filme antigo. O cartão abraça a frase até a largura segura do quadro (não só a coluna dos cartões)
  // e o corpo encolhe até caber; uma frase que nem com a letra menor cabe numa linha quebra, como antes
  const layout = useLayout();
  const livre = layout.width - layout.margem.left - layout.margem.right - s(46) - s(64) - s(16);
  const pintados = trechos(frase).filter(g => g.pinta).length;
  const corpoDaLinha = comMarca && palavras && !rotulo && !texto && layout.id !== "youtube" ? cabeNaLinha(frase.replace(/\*/g, ""), s(47), (livre - pintados * s(22)) * 0.97, fonts.display) : 0;
  const pilula = corpoDaLinha >= s(34);
  const fraseDesenhada = palavras ? (
          <Falada frase={frase} de={fraseEm ?? em} ate={fraseFimEm} cada={palavrasEm} centro={centro} corpo={pilula ? corpoDaLinha : undefined} />
        ) : (
          <div style={{ position: "relative", alignSelf: centro ? "center" : "flex-start", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: s(40), lineHeight: 1.12, padding: `${s(4)}px ${s(12)}px`, color: marca > 0.5 ? c.onAccent : k.texto }}>
            <span style={{ position: "absolute", inset: 0, background: c.accent, borderRadius: s(8), transform: `scaleX(${Math.min(1, marca)})`, transformOrigin: "0% 50%" }} />
            <span style={{ position: "relative" }}>{frase}</span>
          </div>
        );
  return (
    <TomDoCartaoCtx.Provider value={tom === "claro" ? "claro" : "escuro"}>
    <Lugar em={em} ate={ate} lado={lado} abraca={pilula}>
      <Cartao style={pilula ? { borderRadius: s(64), padding: `${s(12)}px ${s(30)}px ${s(12)}px ${s(16)}px` } : undefined}>
        {/* (peças) rotulo, marca, frase e texto: cada um é uma peça do cartão (tela.json `pedacos`) */}
        {rotulo && (
          <Pedaco id="rotulo">
            <div style={{ fontWeight: pesoDoTexto(ficha, 600), fontSize: s(24), color: k.suave, lineHeight: 1.2, textAlign: centro ? "center" : undefined }}>{rotulo}</div>
          </Pedaco>
        )}
        {comMarca ? (
          <div style={{ display: "flex", alignItems: "center", gap: s(16) }}>
            <Pedaco id="marca" style={{ display: "grid", flex: "none" }}>
              <MarcaNaFrase em={em} tamanho={s(palavras ? 64 : 56)} />
            </Pedaco>
            <Pedaco id="frase" em={fraseEm ?? em} style={{ minWidth: 0 }}>
              {fraseDesenhada}
            </Pedaco>
          </div>
        ) : (
          <Pedaco id="frase" em={fraseEm ?? em} style={palavras ? undefined : { alignSelf: centro ? "center" : "flex-start" }}>
            {fraseDesenhada}
          </Pedaco>
        )}
        {texto && (
          <Pedaco id="texto">
            <div style={{ fontWeight: pesoDoTexto(ficha, 650), fontSize: s(26), lineHeight: 1.25, textAlign: centro ? "center" : undefined }}>{texto}</div>
          </Pedaco>
        )}
      </Cartao>
    </Lugar>
    </TomDoCartaoCtx.Provider>
  );
};
