import { useCurrentFrame } from "remotion";
import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { initials } from "../../marca";
import { c, fonts, logoDaMarca, sombraDaLetraNua, useLayout } from "../../theme";
import { cabeNaLinha } from "../../take/letra";
import { useNomeDaMarca } from "../estacao";
import { Cartao, LogoDaMarca, Lugar, Pedaco, TomDoCartaoCtx, tonsDoCartao, useEscala, useItem, useTomDoCartao, useTons, type TelaBase, type TomDoCartao } from "../base";
import { useAparencia, useForteNaCaixa, useLetraForte } from "../aparencia";
import { Risco } from "../papel";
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

/** (CONTRATO_PEDIDOS 192) Sem caixa em volta ("Tela cheia" e "Só palavras"): o rótulo e o resto da frase grandes, a palavra
    forte maior ainda, na letra que a pessoa escolheu. As palavras sobem de trás da linha; a forte é escrita da esquerda
    para a direita. Os tempos são os de sempre (`fraseEm`, `palavrasEm`). */
const Solta: React.FC<DestaqueProps & { forte?: NonNullable<ReturnType<typeof useLetraForte>>; naCaixa?: NonNullable<ReturnType<typeof useForteNaCaixa>> }> = ({ em, lado, rotulo, frase, texto, fraseEm, palavras, fraseFimEm, palavrasEm, marca: comMarca, forte, naCaixa }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const ficha = useIdentidade();
  const cheia = useAparencia()?.visual === "tela";
  const u = Math.min(layout.width, layout.height) / 1080;
  const s = useEscala();
  const tons = useTons();
  const largura = (naCaixa ? layout.coluna.width - 2 * s(28) - 4 : Math.min(1240, layout.width - layout.margem.left - layout.margem.right)) * 0.97;
  // (a pontuação colada na palavra forte vai na letra dela: nunca sozinha na linha de baixo)
  const grupos = trechos(frase).reduce<ReturnType<typeof trechos>>((juntos, g) => {
    const antes = juntos[juntos.length - 1];
    if (antes && g.palavras.length === 1 && !/[\p{L}\p{N}]/u.test(g.palavras[0]!)) antes.palavras[antes.palavras.length - 1] += g.palavras[0]!;
    else juntos.push(g);
    return juntos;
  }, []);
  const semMarca = !frase.includes("*");
  const { vezes, ...letra } = forte ?? { vezes: 1, color: naCaixa?.cor };
  // quanto mais texto, menor: a frase inteira cabe em umas quatro linhas e a palavra mais comprida numa só
  const letras = (rotulo?.length ?? 0) * 0.6 + frase.length;
  const teto = naCaixa ? (letras <= 16 ? 132 : letras <= 30 ? 116 : letras <= 48 ? 94 : 74) * Math.min(1, layout.coluna.width / (900 * u)) * u : (letras <= 16 ? 212 : letras <= 30 ? 168 : letras <= 48 ? 132 : 100) * (cheia ? 1 : 0.8) * u;
  const maior = (pilha: string, gs: { palavras: string[] }[], corpo: number) => gs.flatMap(g => g.palavras).reduce((n, w) => Math.min(n, cabeNaLinha(w, corpo, largura, pilha)), corpo);
  // a palavra forte fica numa linha só enquanto dá (até 60% do tamanho); uma mais comprida quebra entre as palavras
  const fortes = grupos.filter(g => g.pinta || semMarca);
  const pilhaForte = letra.fontFamily ?? fonts.display;
  const numaLinha = Math.min(...fortes.map(g => cabeNaLinha(g.palavras.join(" "), Math.round(teto * vezes), largura * 0.94, pilhaForte)));
  const corpoForte = numaLinha >= teto * vezes * 0.6 ? numaLinha : maior(pilhaForte, fortes, Math.round(teto * vezes));
  const corpo = maior(fonts.display, [...grupos.filter(g => !g.pinta && !semMarca), { palavras: (rotulo ?? "").split(/\s+/) }], Math.round(teto * (naCaixa ? 0.86 : 0.7)));
  const total = grupos.reduce((n, g) => n + g.palavras.filter(p => /[\p{L}\p{N}]/u.test(p)).length, 0);
  const de = fraseEm ?? em + 0.2;
  const passo = palavras && fraseFimEm !== undefined && total > 1 ? (fraseFimEm - de) / (total - 1) : 0.14;
  const ditas = palavras && Array.isArray(palavrasEm) && palavrasEm.length === total && palavrasEm.every(p => p && Number.isFinite(p.em)) ? palavrasEm.map(p => p.em) : null;
  const quando = (i: number) => (ditas ? ditas[Math.min(i, total - 1)]! : de + i * passo);
  const sobe = (palavra: string, at: number, key: React.Key) => {
    const x = ramp(frame, F(at), F(at) + 11, ease.out);
    return (
      <span key={key} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", padding: "0.1em 0.04em 0.12em", margin: "-0.1em 0.2em -0.12em -0.04em" }}>
        <span style={{ display: "inline-block", transform: `translateY(${((1 - x) * 112).toFixed(2)}%)` }}>{palavra}</span>
      </span>
    );
  };
  let k = 0;
  const centro = lado === "centro" && !cheia;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: centro ? "center" : "flex-start", textAlign: centro ? "center" : "left", gap: 10 * u, color: naCaixa ? tons.texto : "#ffffff", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: corpo, lineHeight: 1.04, letterSpacing: naCaixa?.jeito === "risco" ? "-0.015em" : "-0.045em", ...sombraDaLetraNua(cheia || naCaixa ? null : ficha, u) }}>
      {comMarca && (
        <Pedaco id="marca" style={{ display: "grid", marginBottom: 14 * u }}>
          <MarcaNaFrase em={em} tamanho={84 * u} />
        </Pedaco>
      )}
      {rotulo && (
        <Pedaco id="rotulo">
          <div>{rotulo.split(/\s+/).map((w, i) => sobe(w, em + 0.15 + i * 0.1, i))}</div>
        </Pedaco>
      )}
      <Pedaco id="frase" em={de}>
        <div>
          {grupos.map((g, gi) => {
            const cola = g.palavras.length === 1 && !/[\p{L}\p{N}]/u.test(g.palavras[0]!);
            const pinta = g.pinta || semMarca;
            if (cola) return <span key={gi} style={{ marginLeft: "-0.2em", marginRight: "0.2em", opacity: ramp(frame, F(quando(Math.max(0, k - 1))), F(quando(Math.max(0, k - 1))) + 4) }}>{g.palavras[0]}</span>;
            return (
              <span key={gi} style={pinta ? { ...letra, fontSize: corpoForte, lineHeight: naCaixa?.jeito === "chip" ? 1.18 : 0.98, ...(naCaixa?.jeito === "risco" ? { position: "relative", display: "inline-block", paddingBottom: "0.1em" } : {}), ...(naCaixa?.jeito === "chip" ? { backgroundImage: `linear-gradient(${naCaixa.risco}, ${naCaixa.risco})`, backgroundRepeat: "no-repeat", backgroundSize: `${(ramp(frame, F(quando(k)), F(quando(k)) + 12, ease.out) * 100).toFixed(1)}% 100%`, borderRadius: 16 * u, padding: "0.02em 0.16em 0.06em", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" } : {}) } : undefined}>
                {pinta && naCaixa?.jeito === "risco" && <Risco cor={naCaixa.risco} p={ramp(frame, F(quando(k + g.palavras.length - 1)) + 8, F(quando(k + g.palavras.length - 1)) + 23, ease.out)} />}
                {g.palavras.map((w, wi) => {
                  const at = quando(k++);
                  if (!pinta) return sobe(w, at, wi);
                  // a forte é escrita: aparece da esquerda para a direita, com a ponta macia
                  const x = ramp(frame, F(at), F(at) + 12, ease.out) * 118;
                  const mascara = x < 118 ? `linear-gradient(90deg, #000 ${(x - 16).toFixed(1)}%, transparent ${x.toFixed(1)}%)` : undefined;
                  return (
                    <span key={wi} style={{ display: "inline-block", padding: "0.06em 0.08em 0.16em", margin: `-0.06em ${wi === g.palavras.length - 1 && naCaixa?.jeito === "chip" ? "-0.08em" : "0.14em"} -0.16em -0.08em`, ...(mascara ? { WebkitMaskImage: mascara, maskImage: mascara } : {}) }}>
                      {w}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </div>
      </Pedaco>
      {texto && (
        <Pedaco id="texto">
          <div style={{ marginTop: 18 * u, fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 600), fontSize: (cheia ? 52 : naCaixa ? 42 : 46) * u, lineHeight: 1.22, letterSpacing: "-0.015em", color: naCaixa ? tons.suave : "rgba(255,255,255,.82)", opacity: ramp(frame, F(quando(total - 1)) + 6, F(quando(total - 1)) + 14) }}>{texto}</div>
        </Pedaco>
      )}
    </div>
  );
};

export const Destaque: React.FC<DestaqueProps> = props => {
  const forte = useLetraForte();
  const naCaixa = useForteNaCaixa();
  if (forte)
    return (
      <Lugar em={props.em} ate={props.ate} lado={props.lado}>
        <Solta {...props} forte={forte} />
      </Lugar>
    );
  // com caixa, a mesma frase grande dentro dela, com a palavra forte do jeito do visual; a pílula de abertura (a marca na
  // frente de uma linha só) continua a de sempre, na pele dele
  if (naCaixa && !(props.marca && props.palavras && !props.rotulo && !props.texto))
    return (
      <Lugar em={props.em} ate={props.ate} lado={props.lado}>
        <Cartao>
          <Solta {...props} naCaixa={naCaixa} />
        </Cartao>
      </Lugar>
    );
  return <NoCartao {...props} />;
};

const NoCartao: React.FC<DestaqueProps> = ({ em, ate, lado, rotulo, frase, texto, fraseEm, palavras = false, fraseFimEm, palavrasEm, tom: tomDito, marca: comMarca = false }) => {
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
