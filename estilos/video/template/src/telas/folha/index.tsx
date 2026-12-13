import { useCurrentFrame } from "remotion";
import { ease, F, ramp } from "../../take";
import { c, fonts, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { useIdentidade } from "../identidade";
import { pesoDoTitulo } from "../peso_da_ficha";
import { Coluna, useFolha } from "../numero/folha";
import { useTomDoChao } from "../pecas_do_cartao";
import { EscritaAMao, larguraDaMao, letrasDe, quadrosDaEscrita, semente, SetaAMao } from "../mao";

/* (2026-12-07, dynamic edit F25) A folha que se preenche: uma folha creme no meio, balançando devagar, que vai sendo escrita
   seção por seção enquanto a fala anda (um roteiro, um plano, um briefing, uma receita). Em cima, se quiser, a
   palavra à mão e a seta ondulada que desce até a folha ("anotações"). Cada seção = um rótulo pequeno em versalete na
   cor da marca e o texto, que aparece palavra por palavra em ~0,4 s no segundo dito. O texto é do pedido. */

/** O papel: creme. */
const CREME = "#f5efe1";
/** Sem o segundo dito, uma seção a cada 0,8 s depois do cabeçalho. */
const ENTRE_SECOES = 0.8;

export type SecaoDaFolha = { rotulo?: string; texto: string; em?: number };

export type FolhaProps = TelaBase & {
  /** a palavra à mão em cima da folha, com a seta ondulada que desce até ela ("anotações") (opcional) */
  palavra?: string;
  /** o cabeçalho pequeno da folha, na cor da marca ("Vídeo 3 · Reels de 30 s") (opcional) */
  cabecalho?: string;
  /** o título da folha (opcional) */
  titulo?: string;
  /** as seções, na ordem: o rótulo ("Gancho"), o texto e quando a fala chega nela */
  secoes: SecaoDaFolha[];
};

/** Quadros que uma seção leva para se escrever: ~0,4 s, um pouco mais num texto longo (até 0,9 s). */
const quadrosDaSecao = (texto: string) => Math.max(8, Math.min(27, Math.round(texto.split(/\s+/).length * 1.4)));

/** Uma folha creme que se escreve seção por seção na fala, com a palavra à mão e a seta ondulada em cima. */
export const FolhaDeRoteiro: React.FC<FolhaProps> = ({ em, ate, lado, palavra, cabecalho, titulo, secoes }) => {
  const frame = useCurrentFrame();
  const { p } = useFolha();
  const ficha = useIdentidade();
  const tom = useTomDoChao(em);
  const lista = (Array.isArray(secoes) ? secoes : []).filter(sc => sc && typeof sc.texto === "string").slice(0, 6);
  const s = semente(`${palavra ?? ""}|${titulo ?? ""}|${lista.map(sc => sc.texto).join("|")}`);
  // a palavra à mão vem primeiro (logo depois de a folha pousar), a seta logo depois dela
  const temPalavra = typeof palavra === "string" && palavra.trim().length > 0;
  const corpo = p(78);
  const escreve = F(em) + 5;
  const escrita = temPalavra ? quadrosDaEscrita(letrasDe(palavra!)) : 0;
  const setaEm = escreve + escrita + 2;
  const tinta = tom === "claro" ? "#16161a" : "#ffffff";
  // o cabeçalho e o título com a folha; cada seção no segundo dito, nunca antes do título
  const base = F(em) + (temPalavra ? escrita + 10 : 6);
  const entradas: number[] = [];
  lista.forEach((sc, i) => {
    const dito = typeof sc.em === "number" && Number.isFinite(sc.em) ? F(sc.em) : base + 8 + F(i * ENTRE_SECOES);
    entradas.push(Math.max(base + 4, i ? entradas[i - 1]! + 4 : 0, dito));
  });
  // a folha balança devagar (±2°, o medido), a vida inteira dela
  const t = frame - F(em);
  const balanco = 2 * Math.sin(t / 38 + s * 6.3) * ramp(frame, F(em), F(em) + 20, ease.inOut);
  const largura = 760;
  const marca = c.accent;
  const rotulo = mix(c.accent, "#2a2418", 0.18);
  const larguraDaPalavra = temPalavra ? larguraDaMao(palavra!, corpo) : 0;
  return (
    <Coluna em={em} ate={ate} lado={lado} largura={largura}>
      <div style={{ position: "relative", paddingTop: temPalavra ? corpo * 1.9 : 0 }}>
        {temPalavra && (
          <div style={{ position: "absolute", left: p(30), top: 0 }}>
            <EscritaAMao texto={palavra!} at={escreve} corpo={corpo} tinta={tinta} style={{ textShadow: tom === "claro" ? undefined : "0 2px 10px rgba(0,0,0,.35)" }} />
            <div style={{ position: "absolute", left: Math.min(larguraDaPalavra + p(14), p(400)), top: corpo * 0.62 }}>
              <SetaAMao fim={{ x: p(120), y: corpo * 1.15 }} at={setaEm} quadros={11} forma="onda" espessura={Math.max(2, corpo * 0.055)} tinta={tinta} s={(s * 7) % 1} />
            </div>
          </div>
        )}
        <div style={{ transform: `rotate(${balanco.toFixed(3)}deg)`, transformOrigin: "50% 8%" }}>
          <div style={{ background: CREME, borderRadius: p(10), minHeight: Math.round(p(largura) * Math.min(1.2, 0.55 + 0.14 * lista.length)), boxShadow: "0 26px 60px rgba(0,0,0,.40), 0 5px 14px rgba(0,0,0,.22)", padding: `${p(54)}px ${p(58)}px ${p(56)}px`, color: "#26221a", fontFamily: fonts.text, boxSizing: "border-box" }}>
            {cabecalho && (
              <Pedaco id="cabecalho">
                <div style={{ fontSize: p(22), fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: marca }}>{cabecalho}</div>
              </Pedaco>
            )}
            {titulo && (
              <Pedaco id="titulo">
                <div style={{ marginTop: cabecalho ? p(14) : 0, fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(44), lineHeight: 1.12 }}>{titulo}</div>
              </Pedaco>
            )}
            {(cabecalho || titulo) && <div style={{ height: Math.max(1, p(2)), background: "rgba(38,34,26,.14)", margin: `${p(24)}px 0 ${p(8)}px` }} />}
            {lista.map((sc, i) => {
              const at = entradas[i]!;
              const palavras = sc.texto.split(/\s+/).filter(Boolean);
              const dura = quadrosDaSecao(sc.texto);
              const passo = palavras.length > 1 ? dura / palavras.length : 0;
              const r = ramp(frame, at - 2, at + 4, ease.out);
              return (
                <div key={i} style={{ marginTop: p(22) }}>
                  {sc.rotulo && (
                    <div style={{ opacity: r, transform: `translateX(${((1 - r) * -p(12)).toFixed(2)}px)`, fontSize: p(21), fontWeight: 800, letterSpacing: ".12em", fontVariant: "all-small-caps", textTransform: "lowercase", color: rotulo }}>{sc.rotulo}</div>
                  )}
                  <Pedaco id={`secoes.${i}`} em={sc.em}>
                    <div style={{ marginTop: p(6), fontSize: p(29), lineHeight: 1.36 }}>
                      {palavras.map((w, j) => {
                        const a = at + 2 + j * passo;
                        const q = ramp(frame, a, a + 3, ease.out);
                        return (
                          <span key={j} style={{ opacity: q, filter: q < 1 ? `blur(${((1 - q) * p(3)).toFixed(2)}px)` : undefined }}>
                            {w}
                            {j < palavras.length - 1 ? " " : ""}
                          </span>
                        );
                      })}
                    </div>
                  </Pedaco>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Coluna>
  );
};
