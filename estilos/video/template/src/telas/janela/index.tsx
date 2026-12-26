import { Img } from "remotion";
import { useArquivo, useLinha } from "../../peca/contexto";
import { VideoDaMidia } from "../../peca/cor";
import { anel, lim, mola, Palco, seg, solta, some, useLetras, useTintas, useVolta, vai, type ArrastoProps, type Tintas } from "../arrasto";
import { Pedaco } from "../base";

export type AgendaDaJanela = { dias: string[]; horas: string[]; marcados?: { dia: number; hora: number; altura?: number; nome: string }[]; novo: { dia: number; hora: number; nome: string; quando?: string }; recado?: { nome: string; texto: string } };

/** O que está dentro é o campo que veio, um só: `midia`, `mensagens`, `linhas`, `agenda` ou `numeros`. */
export type JanelaProps = ArrastoProps & {
  /** o que a barra de cima diz: o nome da tela, do arquivo, do passo */
  barra?: string;
  /** as três bolinhas da janela de um computador (padrão: sim) */
  bolinhas?: boolean;
  /** uma imagem ou um vídeo do projeto, enchendo a janela */
  midia?: string;
  mensagens?: { texto: string; eu?: boolean; hora?: string }[];
  /** o alto da lista */
  titulo?: string;
  detalhe?: string;
  linhas?: { rotulo: string; texto?: string; selo?: string }[];
  agenda?: AgendaDaJanela;
  numeros?: { valor: string; rotulo: string }[];
};

const ALTO = 806;
const DURA = 5;
type Partes = { t: number; k: Tintas; f: ReturnType<typeof useLetras> };

/** As linhas entram uma a uma, no tempo da volta: `i` de `n`. A primeira fica sempre. */
const linha = (t: number, i: number, n: number): React.CSSProperties => {
  if (!i) return {};
  const passo = Math.min(0.75, (DURA - 2) / Math.max(1, n));
  const v = some(t, 0.1 + i * passo, 0.5 + i * passo);
  return { opacity: v, translate: `0 ${t < 0.3 ? 0 : ((1 - v) * 34).toFixed(2)}px` };
};

const Selo: React.FC<{ k: Tintas; children: React.ReactNode }> = ({ k, children }) => <span style={{ flex: "none", background: k.tom, color: k.tinta, borderRadius: 99, padding: "8px 20px", fontSize: 26, fontWeight: 700, whiteSpace: "nowrap" }}>{children}</span>;

const Conversa: React.FC<Partes & { mensagens: { texto: string; eu?: boolean; hora?: string }[] }> = ({ t, k, mensagens }) => {
  const lista = mensagens.slice(0, 5);
  return (
    <div style={{ position: "absolute", inset: 0, background: "#efe9f6", padding: 32, display: "flex", flexDirection: "column", gap: 20, justifyContent: "center" }}>
      {lista.map((m, i) => (
        <div key={i} style={{ alignSelf: m.eu ? "flex-end" : "flex-start", maxWidth: 660, background: m.eu ? "#d6f7cf" : "#ffffff", borderRadius: m.eu ? "26px 26px 6px 26px" : "26px 26px 26px 6px", padding: "20px 26px", fontSize: 35, lineHeight: 1.28, ...linha(t, i, lista.length) }}>
          <Pedaco id={`mensagens.${i}`} como="span">
            <span>{m.texto}</span>
          </Pedaco>
          {m.hora && <span style={{ float: "right", margin: "14px 0 0 22px", fontSize: 22, color: k.suave }}>{m.hora}</span>}
        </div>
      ))}
    </div>
  );
};

const Lista: React.FC<Partes & { titulo?: string; detalhe?: string; linhas: { rotulo: string; texto?: string; selo?: string }[] }> = ({ t, k, f, titulo, detalhe, linhas }) => {
  const lista = linhas.slice(0, 5);
  const topo = titulo ? 1 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, padding: "36px 40px", display: "flex", flexDirection: "column" }}>
      {titulo && (
        <div style={{ marginBottom: 20 }}>
          <Pedaco id="titulo">
            <div style={{ fontFamily: f.titulo, fontWeight: 800, fontSize: 54, letterSpacing: "-.03em", lineHeight: 1.1 }}>{titulo}</div>
          </Pedaco>
          {detalhe && <div style={{ fontSize: 30, color: k.suave, marginTop: 6 }}>{detalhe}</div>}
        </div>
      )}
      {lista.map((l, i) => (
        <div key={i} style={{ flex: "1 1 0", maxHeight: 150, minHeight: 0, display: "flex", alignItems: "center", gap: 20, borderTop: `2px solid ${k.linha}`, ...linha(t, i + topo, lista.length + topo) }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Pedaco id={`linhas.${i}`}>
              <div style={{ fontSize: l.texto ? 26 : 36, fontWeight: 600, color: l.texto ? k.suave : k.letra, lineHeight: 1.25 }}>{l.rotulo}</div>
            </Pedaco>
            {l.texto && <div style={{ fontSize: 34, lineHeight: 1.25 }}>{l.texto}</div>}
          </div>
          {l.selo && <Selo k={k}>{l.selo}</Selo>}
        </div>
      ))}
    </div>
  );
};

const BLOCOS = [
  ["#ece2fb", "#4d2276"],
  ["#ddf3e5", "#14542f"],
  ["#e4edfb", "#1f4377"],
] as const;

/** A semana, e um horário que nasce do recado: ele aparece, vai até o dia e vira o bloco na cor da marca. */
const Agenda: React.FC<Partes & AgendaDaJanela> = ({ t, k, dias, horas, marcados = [], novo, recado }) => {
  const colunas = dias.slice(0, 5);
  const linhas = horas.slice(0, 5);
  const largo = (920 - 90) / Math.max(1, colunas.length);
  const x = (d: number) => 84 + lim(d, 0, colunas.length - 1) * largo;
  const y = (h: number) => 108 + h * 112;
  const v = some(t, 2, 2.5, mola);
  const aparece = seg(t, 0.6, 1) * (1 - seg(t, 1.7, 2.05));
  const viaja = vai(seg(t, 1.65, 2.05));
  const de = { x: 210, y: 140 };
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {colunas.map((d, i) => (
        <span key={`d${i}`} style={{ position: "absolute", left: x(i), top: 26, width: largo - 8, textAlign: "center", fontSize: 28, fontWeight: 600, color: i === novo.dia ? k.tinta : k.suave }}>
          <span style={i === novo.dia ? { background: k.tom, borderRadius: 99, padding: "6px 18px" } : undefined}>{d}</span>
        </span>
      ))}
      {linhas.map((h, i) => (
        <span key={`h${i}`}>
          <span style={{ position: "absolute", left: 16, top: y(i) - 16, fontSize: 23, fontWeight: 500, color: k.suave }}>{h}</span>
          <span style={{ position: "absolute", left: 80, right: 0, top: y(i), height: 2, background: k.linha }} />
        </span>
      ))}
      {marcados.slice(0, 12).map((m, i) => {
        const [fundo, letra] = BLOCOS[i % BLOCOS.length]!;
        return (
          <span key={`m${i}`} style={{ position: "absolute", boxSizing: "border-box", left: x(m.dia), top: y(m.hora), width: largo - 8, height: Math.max(0.5, m.altura ?? 1) * 112 - 8, borderRadius: 14, padding: 13, background: fundo, color: letra, fontSize: 25, fontWeight: 600, lineHeight: 1.2, overflow: "hidden" }}>{m.nome}</span>
        );
      })}
      <span style={{ position: "absolute", boxSizing: "border-box", left: x(novo.dia), top: y(novo.hora), width: largo - 8, height: 120, borderRadius: 14, padding: 13, background: k.marca, color: k.tinta, fontSize: 25, fontWeight: 700, lineHeight: 1.2, display: "flex", flexDirection: "column", opacity: lim(v * 2), scale: `${0.6 + 0.4 * v}`, boxShadow: anel(k.marca, seg(t, 2.2, 3.4)) }}>
        {novo.nome}
        {novo.quando && <span style={{ fontWeight: 600, fontSize: 23 }}>{novo.quando}</span>}
      </span>
      {recado && (
        <div style={{ position: "absolute", left: de.x, top: de.y, maxWidth: 560, background: "#d6f7cf", color: "#12351a", borderRadius: "24px 24px 24px 6px", padding: "20px 28px", fontSize: 31, lineHeight: 1.25, boxShadow: "0 18px 44px rgba(0,0,0,.27)", opacity: aparece, transformOrigin: "0 0", transform: `translate(${((x(novo.dia) - de.x) * viaja).toFixed(2)}px, ${((y(novo.hora) - de.y) * viaja - (1 - solta(seg(t, 0.6, 1))) * 60).toFixed(2)}px) scale(${1 - 0.6 * viaja})` }}>
          <b style={{ display: "block", fontSize: 26, color: "#1c7a3b" }}>{recado.nome}</b>
          {recado.texto}
        </div>
      )}
    </div>
  );
};

const Numeros: React.FC<Partes & { itens: { valor: string; rotulo: string }[] }> = ({ t, k, f, itens }) => {
  const lista = itens.slice(0, 4);
  return (
    <div style={{ position: "absolute", inset: 0, padding: 24, display: "grid", gap: 20, gridTemplateColumns: lista.length > 2 ? "1fr 1fr" : "1fr", gridAutoRows: "1fr" }}>
      {lista.map((n, i) => {
        // com três, o último ocupa a linha de baixo inteira: nunca um canto vazio
        const inteiro = lista.length < 3 || (lista.length === 3 && i === 2);
        const corpo = Math.min(lista.length > 2 ? 104 : 150, Math.floor((inteiro ? 780 : 370) / Math.max(1, n.valor.length * 0.56)));
        return (
          <div key={i} style={{ gridColumn: lista.length === 3 && i === 2 ? "1 / -1" : undefined, background: i % 2 ? k.linha : k.tom, borderRadius: 22, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 16, minWidth: 0, ...linha(t, i, lista.length) }}>
            <Pedaco id={`numeros.${i}`}>
              <div style={{ fontFamily: f.titulo, fontWeight: 800, fontSize: corpo, letterSpacing: "-.03em", lineHeight: 1, whiteSpace: "nowrap" }}>{n.valor}</div>
            </Pedaco>
            <div style={{ fontSize: 33, fontWeight: 600, color: k.suave, marginTop: 12, lineHeight: 1.2 }}>{n.rotulo}</div>
          </div>
        );
      })}
    </div>
  );
};

/** Uma foto que se aproxima e volta, ou um vídeo que corre desde o começo da tela. */
const Imagem: React.FC<{ midia: string; t: number }> = ({ midia, t }) => {
  const linhaDoTempo = useLinha();
  const arquivo = useArquivo();
  const m = linhaDoTempo?.midias[midia];
  const enche: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
  if (m?.tipo === "video") return <VideoDaMidia midia={m} src={arquivo(midia)} muted trimBefore={0} pauseWhenBuffering style={enche} />;
  const perto = (1 - Math.cos((t / DURA) * Math.PI * 2)) / 2;
  return <Img src={arquivo(midia)} style={{ ...enche, transform: `scale(${(1 + 0.07 * perto).toFixed(5)})` }} />;
};

/** Uma janela de computador com uma coisa só dentro: a tela do sistema, a conversa, a agenda, a foto do cliente. */
export const Janela: React.FC<JanelaProps> = props => {
  const { em, dura, letra, cores, barra, bolinhas = true, midia, mensagens, titulo, detalhe, linhas, agenda, numeros } = props;
  const t = useVolta(em, dura, DURA);
  const k = useTintas(cores);
  const f = useLetras(letra);
  const partes = { t, k, f };
  const tem = (v: unknown): v is unknown[] => Array.isArray(v) && v.length > 0;
  return (
    <Palco {...props} alto={ALTO} padrao={61.3} tintas={k}>
      <div style={{ position: "absolute", left: 54, right: 54, top: 0, height: ALTO, borderRadius: 32, background: k.janela, color: k.claro, fontFamily: f.texto, boxShadow: props.chao === "nenhum" ? "0 40px 90px -20px rgba(0,0,0,.6)" : undefined }}>
        <div style={{ height: 112, display: "flex", alignItems: "center", gap: 14, padding: "0 26px" }}>
          {bolinhas && ["#ff5f57", "#febc2e", "#28c840"].map((cor, i) => <span key={cor} style={{ width: 22, height: 22, borderRadius: "50%", background: cor, flex: "none", marginRight: i === 2 ? 18 : 0 }} />)}
          <Pedaco id="barra" style={{ flex: 1, minWidth: 0 }}>
            <div style={{ background: k.barra, borderRadius: 12, padding: "14px 24px", fontSize: 31, fontWeight: 600, lineHeight: 1.2, minHeight: 37, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{barra}</div>
          </Pedaco>
        </div>
        <div style={{ position: "absolute", left: 26, right: 26, top: 112, bottom: 26, borderRadius: 18, background: k.folha, color: k.letra, overflow: "hidden" }}>
          {midia ? (
            <Imagem midia={midia} t={t} />
          ) : tem(mensagens) ? (
            <Conversa {...partes} mensagens={mensagens} />
          ) : agenda && tem(agenda.dias) && tem(agenda.horas) && agenda.novo ? (
            <Agenda {...partes} {...agenda} />
          ) : tem(numeros) ? (
            <Numeros {...partes} itens={numeros} />
          ) : tem(linhas) ? (
            <Lista {...partes} titulo={titulo} detalhe={detalhe} linhas={linhas} />
          ) : null}
        </div>
      </div>
    </Palco>
  );
};
