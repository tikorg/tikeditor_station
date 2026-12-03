import { useCurrentFrame } from "remotion";
import { bump, ease, F, fadeIn, LetterDrop, ramp, SPRINGS, spr } from "../../take";
import { ESCONDIDO, useLeva, useLinha } from "../../peca/contexto";
import { c, fonts, FPS, useLayout } from "../../theme";
import { Lugar, Pedaco, type TelaBase } from "../base";
import { faixaDaLegenda, Passos, SeloDaMarca, TitulosDaEstacao, useColunaAlta, type Passo } from "../estacao";
import { Cheia } from "../lamina/cheia";
import { Coluna, sombraDaFolha, tons, useFolha } from "../numero/folha";
import type { SfxKind } from "../../sfx/kit";
import { Celular, medidas, TelaDaConversa, Vistos } from "./celular";

/** As cores de um aviso ou de uma parte do título: "ruim" vermelho (o problema), "marca" (o que se faz), "bom" verde (o resultado). */
export type Tom = "ruim" | "marca" | "bom";
const tom = (cor: Tom | undefined) => (cor === "ruim" ? c.bad : cor === "bom" ? c.good : cor === "marca" ? c.accent : undefined);

/** O som de um item no lugar do balão: um som do kit, ou "nenhum" (tela.json, `doItem` na linha dos sons). */
export type SomDoItem = SfxKind | "nenhum";

export type Mensagem = { som?: SomDoItem } & (
  /** uma mensagem: "eu" (o dono do celular, à direita) ou "outro" (à esquerda, branca); `hora` = a hora na bolha */
  | { de: "eu" | "outro"; texto: string; em: number; hora?: string }
  /** a pílula cinza do dia ("Hoje", "Ontem", "Sábado") */
  | { dia: string; em: number }
  /** uma pílula colorida que pode trocar de texto: "Sem resposta" → { em, texto: "1 dia depois", cor: "marca" } */
  | { aviso: string; em: number; cor?: Tom; trocas?: { em: number; texto: string; cor?: Tom }[] }
  /** o outro lado digitando (os três pontos) de `em` até `ate` */
  | { digitando: true; em: number; ate: number }
);

export type TituloDaConversa = {
  /** uma a três palavras cada, caindo cada uma no seu segundo ("Perguntou" … "e sumiu?") */
  partes: { texto: string; em: number; cor?: Tom }[];
  /** um check verde que pousa depois da última parte */
  checkEm?: number;
};

export type ConversaProps = TelaBase & {
  /** "whatsapp": o papel de parede e o verde dele, só quando a fala diz WhatsApp; "neutro" (padrão): um aplicativo de mensagens qualquer */
  app?: "neutro" | "whatsapp";
  /** o contato no alto da conversa, e a linha embaixo do nome ("online") */
  nome?: string;
  status?: string;
  /** a hora no alto do celular: "09:41", ou uma lista quando o tempo passa na conversa */
  relogio?: string | { em: number; hora: string }[];
  mensagens: Mensagem[];
  /** uma linha cinza embaixo da conversa ("lida às 18:06"), e quando entra */
  rodape?: string;
  rodapeEm?: number;
  /** as frases grandes em cima do celular, uma depois da outra */
  titulo?: TituloDaConversa[];
  /** false: sem o aparelho, só as bolhas grandes sobre a imagem (padrão true) */
  celular?: boolean;
  /** "cheia": a conversa toma o quadro inteiro, sobre o chão claro da marca, com o aparelho grande saindo
      pelo pé (uma estação: outra tela cheia pode entrar no meio dela e a conversa continua na volta);
      "sobre" (padrão): o aparelho sobre a imagem */
  forma?: "sobre" | "cheia";
  /** só na forma cheia: os passos numa fila de pílulas acima do aparelho, cada um verde na palavra dele */
  passos?: Passo[];
  /** só na forma cheia: o selo da conta (o logo ou as iniciais, e o nome) no alto */
  marca?: boolean;
  /** true: os ícones de vídeo e de ligação no cabeçalho da conversa (padrão: sem eles) */
  chamadas?: boolean;
};

/* A janela da tela em cada formato, em px do quadro: a largura do aparelho e quanto dele aparece (com o
   título em cima). O aparelho tem 2,06 × a largura: o pé dele fica sempre fora da janela, como no filme
   de onde ele vem (lá ele passava do pé do quadro). */
const JANELA = { reels: { w: 860, h: 1400 }, feed: { w: 800, h: 1180 }, quadrado: { w: 640, h: 940 }, youtube: { w: 560, h: 920 } } as const;
const W = 860;
const HEAD = 120;
const TITULO = 150;

const bolha = (eu: boolean, whatsapp: boolean): React.CSSProperties => ({
  background: eu ? (whatsapp ? "#d9fdd3" : tons().bolhaEu) : "#fff",
  borderRadius: 24,
  borderBottomRightRadius: eu ? 8 : 24,
  borderBottomLeftRadius: eu ? 24 : 8,
  padding: "16px 22px 14px",
  fontFamily: fonts.text,
  fontSize: 40,
  lineHeight: 1.25,
  color: "#111b21",
  boxShadow: "0 2px 1px rgba(11,20,26,.13)",
});

const pilula: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: 10, fontFamily: fonts.text, fontSize: 30, fontWeight: 500, color: "#54656f", background: "rgba(255,255,255,.96)", borderRadius: 14, padding: "8px 20px", boxShadow: "0 2px 1px rgba(11,20,26,.08)", whiteSpace: "nowrap" };

/** Uma linha do fio: abre até a altura dela em poucos quadros, e as mensagens em volta deslizam em vez de pular. */
const Linha: React.FC<{ f: number; at: number; out?: number; eu?: boolean; centro?: boolean; gap?: number; children: React.ReactNode }> = ({ f, at, out, eu, centro, gap = 14, children }) => {
  if (f < at || (out !== undefined && f >= out + 6)) return null;
  const q = ramp(f, at, at + 6, ease.out) * (out === undefined ? 1 : 1 - ramp(f, out, out + 6, ease.out));
  return (
    <div style={{ display: "grid", gridTemplateRows: `${q}fr`, marginTop: gap * q, flex: "none" }}>
      <div style={{ minHeight: 0, overflow: q < 1 ? "hidden" : "visible", display: "flex", justifyContent: centro ? "center" : eu ? "flex-end" : "flex-start" }}>{children}</div>
    </div>
  );
};

/** O aviso: a pílula colorida, que dá um pulo quando troca de texto. */
const Aviso: React.FC<{ f: number; at: number; msg: Extract<Mensagem, { aviso: string }>; estilo?: React.CSSProperties }> = ({ f, at, msg, estilo }) => {
  const trocas = msg.trocas ?? [];
  const k = trocas.filter(t => f >= F(t.em)).length;
  const pulo = trocas.length ? Math.max(...trocas.map(t => bump(f, F(t.em), 10))) : 0;
  const agora = k === 0 ? { texto: msg.aviso, cor: msg.cor ?? ("ruim" as Tom) } : { texto: trocas[k - 1]!.texto, cor: trocas[k - 1]!.cor ?? ("marca" as Tom) };
  return <span style={{ ...pilula, fontSize: 34, fontWeight: 600, color: tom(agora.cor), transform: `scale(${(0.6 + 0.4 * spr(f, at, SPRINGS.pop)) * (1 + 0.18 * pulo)})`, ...estilo }}>{agora.texto}</span>;
};

/** As frases grandes em cima do celular: cada uma sai 8 quadros antes de a seguinte entrar; a última fica. */
const Titulos: React.FC<{ f: number; titulos: TituloDaConversa[]; claro: boolean }> = ({ f, titulos, claro }) => (
  <>
    {titulos.map((t, i) => {
      const partes = t.partes.filter(parte => parte && typeof parte.texto === "string");
      if (!partes.length) return null;
      const proximo = titulos[i + 1]?.partes[0];
      const out = proximo ? F(proximo.em) - 8 : undefined;
      if (f < F(partes[0]!.em) || (out !== undefined && f >= out + 6)) return null;
      const x = out === undefined ? 0 : ramp(f, out, out + 6);
      const check = t.checkEm === undefined ? 0 : spr(f, F(t.checkEm), SPRINGS.pop);
      // a frase inteira cabe na largura do aparelho: a letra desce de 96 até caber
      const letras = partes.reduce((n, parte) => n + parte.texto.length + 1, t.checkEm === undefined ? 0 : 3);
      const size = Math.min(96, Math.floor((W * 1.72) / Math.max(1, letras)));
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: W, height: TITULO - 20, display: "flex", alignItems: "center", justifyContent: "center", gap: size * 0.26, fontFamily: fonts.display, fontWeight: 800, fontSize: size, lineHeight: 1.1, color: claro ? c.ink : "#ffffff", whiteSpace: "nowrap", textShadow: claro ? undefined : "0 4px 18px rgba(0,0,0,.55), 0 1px 3px rgba(0,0,0,.6)", opacity: 1 - x, transform: `translateY(${-50 * x}px)` }}>
          {partes.map((parte, j) => (
            <LetterDrop key={j} text={parte.texto} frame={f} at={F(parte.em)} stagger={1.1} from={-70} style={{ color: tom(parte.cor) }} />
          ))}
          {t.checkEm !== undefined && (
            <span style={{ width: size * 0.94, height: size * 0.94, borderRadius: 999, background: c.good, display: "grid", placeItems: "center", flex: "none", transform: `scale(${check})`, opacity: fadeIn(check) }}>
              <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          )}
        </div>
      );
    })}
  </>
);

/** As bolhas soltas sobre a imagem, sem aparelho: grandes, cada uma na palavra; uma mensagem que ainda não chegou guarda o lugar dela. */
const Solta: React.FC<ConversaProps> = ({ em, ate, lado, mensagens, rodape, rodapeEm }) => {
  const f = useCurrentFrame();
  const { p } = useFolha();
  const escuro: React.CSSProperties = { padding: `${p(4)}px ${p(16)}px`, borderRadius: 99, background: "rgba(12,10,18,.72)", color: "#fff", fontFamily: fonts.text, fontWeight: 700, fontSize: p(28) };
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <div style={{ display: "flex", flexDirection: "column", gap: p(18) }}>
        {mensagens.map((m, i) => {
          const at = F(m.em);
          const e = spr(f, at, SPRINGS.snap);
          if ("digitando" in m) return null;
          if ("dia" in m) return <span key={i} style={{ ...escuro, alignSelf: "center", opacity: f < at ? 0 : fadeIn(e) }}>{m.dia}</span>;
          if ("aviso" in m) return <div key={i} style={{ alignSelf: "center", opacity: f < at ? 0 : 1, zoom: p(1) }}><Aviso f={f} at={at} msg={m} /></div>;
          const eu = m.de === "eu";
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: eu ? "flex-end" : "flex-start", opacity: f < at ? 0 : fadeIn(e), transform: `scale(${0.6 + 0.4 * e})`, transformOrigin: eu ? "bottom right" : "bottom left" }}>
              <div style={{ maxWidth: p(760), padding: `${p(18)}px ${p(26)}px ${p(14)}px`, borderRadius: p(30), borderBottomLeftRadius: eu ? p(30) : p(8), borderBottomRightRadius: eu ? p(8) : p(30), background: eu ? tons().bolhaEu : c.light, color: c.ink, fontFamily: fonts.text, fontSize: p(50), lineHeight: 1.25, boxShadow: "0 18px 50px rgba(0,0,0,.35)" }}>
                {m.texto}
                {m.hora && <span style={{ float: "right", margin: `${p(22)}px 0 0 ${p(20)}px`, fontSize: p(28), color: c.muted }}>{m.hora}</span>}
              </div>
            </div>
          );
        })}
        {rodape && (
          <div style={{ ...escuro, alignSelf: "center", marginTop: p(10), padding: `${p(8)}px ${p(22)}px`, color: "rgba(255,255,255,.9)", fontWeight: 600, fontSize: p(32), opacity: f < F(rodapeEm ?? em) ? 0 : fadeIn(spr(f, F(rodapeEm ?? em), SPRINGS.soft)) }}>{rodape}</div>
        )}
      </div>
    </Coluna>
  );
};

/** O aparelho com o fio da conversa: cada mensagem entra no `em` dela e o fio rola sozinho. `fio`: onde o
    fio fica dentro da tela do aparelho (px do desenho de 860). */
const Aparelho: React.FC<{ f: number; hora: string; fio: { top: number; height: number }; em: number; nome: string; status?: string; whatsapp: boolean; chamadas?: boolean; mensagens: Mensagem[]; rodape?: string; rodapeEm?: number }> = ({ f, hora, fio, em, nome, status, whatsapp, chamadas, mensagens, rodape, rodapeEm }) => {
  // uma mensagem pode ser LEVADA para outra tela cheia numa viagem (`leva` do cartão que chega: linha.ts)
  const leva = useLeva();
  return (
    <Celular w={W} hora={hora}>
      <TelaDaConversa w={W} head={HEAD} nome={nome} status={status} whatsapp={whatsapp} chamadas={chamadas}>
        <div style={{ position: "absolute", left: 0, right: 0, top: fio.top, height: fio.height, overflow: "hidden", display: "flex", flexDirection: "column-reverse" }}>
          <div style={{ flex: "none", marginBottom: "auto", padding: "16px 20px 90px", display: "flex", flexDirection: "column" }}>
            {mensagens.map((msg, i) => {
              const at = F(msg.em);
              if ("digitando" in msg) {
                return (
                  <Linha key={i} f={f} at={at} out={F(msg.ate)}>
                    <div style={{ ...bolha(false, whatsapp), padding: "26px 28px", display: "flex", gap: 10, transform: `scale(${0.5 + 0.5 * spr(f, at, SPRINGS.snap)})`, transformOrigin: "bottom left" }}>
                      {[0, 1, 2].map(n => (
                        <i key={n} style={{ width: 16, height: 16, borderRadius: 99, background: "#8696a0", transform: `translateY(${Math.sin((f - at) * 0.7 - n * 0.9) * 6}px)` }} />
                      ))}
                    </div>
                  </Linha>
                );
              }
              if ("dia" in msg) {
                // (H2) a pílula do dia pode ser o ALVO do que outra tela cheia devolve quando parte (`devolve` do
                // cartão que sai: o selo "1 dia antes" que vinha da agenda): desenhada e escondida durante o voo
                const pouso = leva.alvo(`mensagens.${i}`);
                return (
                  <Linha key={i} f={f} at={pouso ? Math.min(at, pouso.pousa - 30) : at} centro gap={i === 0 ? 0 : 14}>
                    <span {...pouso?.marca} style={{ ...pilula, ...(pouso?.voando ? ESCONDIDO : null) }}>{msg.dia}</span>
                  </Linha>
                );
              }
              if ("aviso" in msg) {
                // (H2) o aviso também pode ser o alvo do que a outra tela devolve (o "1 dia antes" que vem da agenda)
                const pouso = leva.alvo(`mensagens.${i}`);
                return (
                  <Linha key={i} f={f} at={pouso ? Math.min(at, pouso.pousa - 30) : at} centro gap={20}>
                    <span {...pouso?.marca} style={{ display: "inline-flex", borderRadius: 999, ...(pouso?.voando ? ESCONDIDO : null) }}>
                      <Aviso f={f} at={pouso ? Math.min(at, pouso.pousa) : at} msg={msg} />
                    </span>
                  </Linha>
                );
              }
              const eu = msg.de === "eu";
              const e = spr(f, at, SPRINGS.snap);
              // (levada: fica no lugar sem aparecer até a tela de destino sair; a caixa que voa é de peca/Levados.tsx)
              const levado = leva.item(`mensagens.${i}`);
              return (
                <Linha key={i} f={f} at={at} eu={eu}>
                  {/* (o balão continua um item de flex: a hora que flutua à direita fica dentro dele) */}
                  <Pedaco id={`mensagens.${i}`} em={msg.em} style={{ display: "flex" }}>
                  <div {...levado?.marca} style={{ ...bolha(eu, whatsapp), maxWidth: 660, transform: `scale(${0.5 + 0.5 * e})`, transformOrigin: eu ? "bottom right" : "bottom left", opacity: fadeIn(e), ...(levado?.fora ? ESCONDIDO : null) }}>
                    {msg.texto}
                    {msg.hora && (
                      <span style={{ float: "right", margin: "16px 0 0 18px", fontSize: 24, color: "#667781", display: "inline-flex", gap: 6, alignItems: "center" }}>
                        {msg.hora}
                        {eu && whatsapp && <Vistos size={30} />}
                      </span>
                    )}
                  </div>
                  </Pedaco>
                </Linha>
              );
            })}
            {rodape && (
              <Linha f={f} at={F(rodapeEm ?? em)} centro gap={20}>
                <Pedaco id="rodape" como="span" em={rodapeEm ?? em} style={{ display: "flex" }}>
                  <span style={{ ...pilula, background: "rgba(12,10,18,.72)", color: "rgba(255,255,255,.92)", fontWeight: 600, boxShadow: "none" }}>{rodape}</span>
                </Pedaco>
              </Linha>
            )}
          </div>
        </div>
      </TelaDaConversa>
    </Celular>
  );
};

/** A hora no alto do aparelho em `f`: a do documento, ou a da lista que já passou. */
const horaEm = (relogio: ConversaProps["relogio"], f: number) => (typeof relogio === "string" ? relogio : ([...(relogio ?? [])].reverse().find(r => f >= F(r.em))?.hora ?? relogio?.[0]?.hora ?? ""));

/* A forma cheia: a ESTAÇÃO da conversa, como no filme de onde ela vem. O chão claro da marca no quadro
   inteiro; uma coluna de 900 px (a área livre do Reels) com o selo da conta, as frases grandes à esquerda
   na tinta escura, os passos que ficam verdes e o aparelho de 860 px, mais alto que o quadro: o fio acaba
   no pé da área livre e o aparelho continua até sair pelo pé. */
const ALTO = 1310;
const NaCheia: React.FC<ConversaProps> = ({ em, ate, app = "neutro", nome = "", status, relogio, mensagens, rodape, rodapeEm, titulo, passos, marca, chamadas }) => {
  const f = useCurrentFrame();
  const layout = useLayout();
  const linha = useLinha();
  const col = useColunaAlta(900, ALTO);
  const m = medidas(W);
  const whatsapp = app === "whatsapp";
  // As alturas do filme de onde a estação vem, medidas nos quadros dele (Reels): o selo em 280 px, as frases
  // em 345, os passos em 480 e o aparelho em 576 (30% do quadro). Com o selo a coluna desce 30 px da margem
  // do alto e as três linhas apertam (com 76 + 130 + 72 e os vãos de antes o aparelho começava 27 px abaixo).
  const linhas = [marca ? { h: 76, gap: 9 } : null, titulo?.length ? { h: marca ? 112 : 130, gap: marca ? 22 : 20 } : null, passos?.length ? { h: 72, gap: marca ? 25 : 24 } : null];
  const sobe = marca ? -30 : 0;
  const topo = linhas.reduce((n, l) => n + (l ? l.h + l.gap : 0), 0);
  // o fio acaba no pé da área livre do formato; o aparelho continua para baixo
  // com uma legenda falando nestes segundos (em pé), o fio acaba uma faixa antes: as mensagens nunca ficam
  // debaixo dela (`faixaDaLegenda`: a legenda desce para o meio dessa faixa)
  const comLegenda = layout.id !== "youtube" && !!linha?.cartoes.some(o => o.tela === "legenda" && !o.off && o.em < ate && o.ate > em);
  const fio = { top: m.status + HEAD, height: Math.max(300, col.livre + sobe - topo - m.bezel - m.status - HEAD - (comLegenda ? faixaDaLegenda(layout.height) / col.k : 0)) };
  return (
    <Cheia em={em} ate={ate}>
      <div style={{ position: "absolute", left: col.left, top: col.top - sobe * col.k, width: 900, height: col.ateOPe + sobe, zoom: col.k, overflow: "hidden" }}>
        {marca && <div style={{ height: 76, marginBottom: 9 }}><Pedaco id="marca" como="span" style={{ display: "inline-flex" }}><SeloDaMarca /></Pedaco></div>}
        {titulo?.length ? <div style={{ marginBottom: marca ? 22 : 20 }}><TitulosDaEstacao titulos={titulo} largura={900} corpoMax={96} altura={marca ? 112 : 130} /></div> : null}
        {passos?.length ? <div style={{ height: 72, marginBottom: marca ? 25 : 24 }}><Passos itens={passos} de={F(em) + 2} escala={passos.length > 3 ? 0.86 : 1} /></div> : null}
        <div style={{ marginLeft: 20, filter: "drop-shadow(0 24px 60px rgba(8,10,20,.22))" }}>
          <Aparelho f={f} hora={horaEm(relogio, f)} fio={fio} em={em} nome={nome} status={status} whatsapp={whatsapp} chamadas={chamadas} mensagens={mensagens} rodape={rodape} rodapeEm={rodapeEm} />
        </div>
      </div>
    </Cheia>
  );
};

/** Uma conversa de mensagens num celular grande: cada mensagem entra quando é dita, o fio rola sozinho, o relógio anda. */
export const Conversa: React.FC<ConversaProps> = props => {
  const { em, ate, lado = "centro", app = "neutro", nome = "", status, relogio, mensagens, rodape, rodapeEm, titulo, celular = true, forma, chamadas } = props;
  const f = useCurrentFrame();
  const layout = useLayout();
  const linha = useLinha();
  if (!celular) return <Solta {...props} />;
  if (forma === "cheia") return <NaCheia {...props} />;
  // a tinta do título pelo tom do que está por baixo: escura sobre um chão claro (o fundo da peça, uma tela cheia)
  const claro = linha?.tomEm(f / FPS) === "claro";
  const janela = JANELA[layout.id];
  const k = janela.w / W;
  const whatsapp = app === "whatsapp";
  const m = medidas(W);
  const topo = titulo?.length ? TITULO : 0;
  // o fio acaba no pé da janela: dali para baixo o aparelho não aparece
  const fio = { top: m.status + HEAD, height: janela.h / k - topo - m.bezel - m.status - HEAD };
  const hora = horaEm(relogio, f);
  return (
    <Lugar em={em} ate={ate} lado={lado} largura={janela.w / layout.escala} abraca solta>
      <div style={{ width: janela.w, height: janela.h, position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: janela.h / k, transform: `scale(${k})`, transformOrigin: "0 0" }}>
          {titulo?.length ? <Titulos f={f} titulos={titulo} claro={claro} /> : null}
          {/* a janela corta o aparelho no pé, num esmaecer curto: ele continua para baixo */}
          <div style={{ position: "absolute", left: 0, top: topo, width: W, bottom: 0, overflow: "hidden", filter: `drop-shadow(${sombraDaFolha.split(",")[0]})`, WebkitMaskImage: "linear-gradient(#000 calc(100% - 70px), transparent)", maskImage: "linear-gradient(#000 calc(100% - 70px), transparent)" }}>
            <Aparelho f={f} hora={hora} fio={fio} em={em} nome={nome} status={status} whatsapp={whatsapp} chamadas={chamadas} mensagens={mensagens} rodape={rodape} rodapeEm={rodapeEm} />
          </div>
        </div>
      </div>
    </Lugar>
  );
};
