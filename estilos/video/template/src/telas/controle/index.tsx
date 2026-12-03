import { useCurrentFrame } from "remotion";
import { bump, F, ramp } from "../../take";
import { c, fonts } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone } from "../icones";
import { useFolha } from "../numero/folha";
import { Caixa, Moldura, useCoresDaCasca, useCasca, useMovimento, usePeca, type CascaPedida, type Entrada, type Saida } from "../cascas";
import { CursorDoCartao } from "../pecas_do_cartao";

export type ControleProps = TelaBase & {
  /** a pele: "claro" (padrão), "cor", "escuro", "vidro" */
  casca?: CascaPedida;
  /** como entra e como sai */
  entrada?: Entrada;
  saida?: Saida;
  /** a linha pequena de cima: o que este controle é ("Gravação", "Forno 2") */
  rotulo?: string;
  /** o estado enquanto roda ("Gravando") e depois do aperto ("Resumo pronto") */
  estado: string;
  estadoDepois?: string;
  /** o relógio que corre enquanto roda: de onde parte, "mm:ss" (opcional) */
  relogio?: string;
  /** true: as ondas de atividade enquanto roda */
  ondas?: boolean;
  /** o botão antes e depois do aperto */
  botao?: string;
  botaoDepois?: string;
  /** o segundo em que o cursor aperta o botão: o estado muda aí */
  apertoEm?: number;
};

const segundos = (v?: string) => {
  const m = /^(\d{1,3}):([0-5]\d)$/.exec(v ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Uma linha da interface, sozinha e grande: o que roda, o relógio dela e o botão que muda o estado. */
export const Controle: React.FC<ControleProps> = ({ em, ate, lado, casca, entrada, saida, rotulo, estado, estadoDepois, relogio, ondas, botao, botaoDepois, apertoEm }) => {
  const frame = useCurrentFrame();
  const { p, layout } = useFolha();
  const pele = useCasca(casca);
  const k = useCoresDaCasca(pele);
  const mov = useMovimento(em, ate, entrada, saida);
  const aperto = apertoEm === undefined ? null : F(apertoEm);
  const depois = aperto !== null && frame >= aperto;
  const afunda = aperto === null ? 0 : bump(frame, aperto, 8);
  const troca = aperto === null ? 0 : ramp(frame, aperto, aperto + 8);
  const base = segundos(relogio);
  // o relógio corre de verdade (1 s por segundo) do começo até o aperto, e para
  const corridos = Math.max(0, Math.floor(((aperto !== null ? Math.min(frame, aperto) : frame) - F(em)) / F(1)));
  const ponto = usePeca(em + 0.3, "cresce");
  const texto = usePeca(em + 0.4, "esquerda");
  const direita = usePeca(em + 0.55, "cresce");
  const cor = depois ? c.good : c.bad;
  return (
    <Moldura em={em} ate={ate} lado={lado} largura={layout.id === "youtube" && ondas && base !== null && botao ? 1080 : 880}>
      <div style={mov.style}>
        <CursorDoCartao toques={[{ em: apertoEm, x: 88, y: 52 }]} tamanho={p(58)} />
        <Caixa casca={pele} raio={p(36)} style={{ display: "flex", alignItems: "center", gap: p(28), padding: `${p(30)}px ${p(34)}px ${p(30)}px ${p(40)}px` }}>
          <span style={{ ...ponto, width: p(22), height: p(22), borderRadius: 999, background: cor, boxShadow: `0 0 0 ${p(10)}px ${cor}38`, flex: "none" }} />
          {/* o texto cede o lugar: um estado comprido quebra em 2 linhas e termina em reticências, nunca passa por baixo do botão */}
          <div style={{ ...texto, display: "flex", flexDirection: "column", minWidth: 0, flex: "1 1 0" }}>
            {rotulo && (
              <Pedaco id="rotulo" como="span" style={{ display: "flex" }}>
                <span style={{ fontSize: p(26), color: k.suave }}>{rotulo}</span>
              </Pedaco>
            )}
            <Pedaco id="estado" como="span" style={{ display: "flex", minWidth: 0 }}>
              <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: p(40), lineHeight: 1.15, minWidth: 0, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflow: "hidden", overflowWrap: "anywhere" }}>{depois && estadoDepois ? estadoDepois : estado}</span>
            </Pedaco>
          </div>
          {ondas && (
            <div style={{ ...direita, display: "flex", alignItems: "center", gap: p(6), height: p(52), flex: "none" }}>
              {Array.from({ length: 9 }, (_, i) => (
                // depois do aperto as ondas baixam e param: o movimento mostra que algo roda, e que parou
                <span key={i} style={{ width: p(6), borderRadius: 99, background: c.accent, height: `${depois ? 18 : 30 + 70 * Math.abs(Math.sin(frame * 0.21 + i * 1.3))}%` }} />
              ))}
            </div>
          )}
          {base !== null && (
            <Pedaco id="relogio" como="span" style={{ display: "flex", flex: "none" }}>
              <span style={{ ...direita, fontFamily: fonts.display, fontWeight: 700, fontSize: p(56), fontVariantNumeric: "tabular-nums" }}>{mmss(base + corridos)}</span>
            </Pedaco>
          )}
          {botao && (
            <Pedaco id="botao" style={{ flex: "none" }}>
              <div data-fundo-da-peca="" style={{ ...direita, transform: `scale(${1 - 0.08 * afunda})`, display: "flex", alignItems: "center", gap: p(12), background: k.botao, color: k.noBotao, borderRadius: 999, padding: `${p(22)}px ${p(38)}px`, fontWeight: 700, fontSize: p(30), whiteSpace: "nowrap", boxShadow: afunda > 0 ? `0 0 0 ${p(14) * afunda}px ${c.accent}55` : undefined }}>
                {troca > 0.5 && botaoDepois ? botaoDepois : botao}
                {troca > 0.5 && botaoDepois && <Icone nome="arrow" tamanho={p(30)} cor={k.noBotao} traco={2.4} />}
              </div>
            </Pedaco>
          )}
        </Caixa>
      </div>
    </Moldura>
  );
};
