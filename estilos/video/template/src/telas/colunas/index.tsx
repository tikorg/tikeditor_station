import { Img, useCurrentFrame } from "remotion";
import { marcaDaCaixa, useArquivo, useBloco } from "../../peca/contexto";
import { ease, F, fadeIn, ramp, SPRINGS, spr } from "../../take";
import { c, fonts, mix, useLayout } from "../../theme";
import { Pedaco, useEntrada, type Lado, type TelaBase } from "../base";
import { blocoDasColunas, vaga } from "./lugar";

/* Colunas que enchem com a fala (2026-11-18, CONTRATO_PEDIDOS 78): cabeçalhos no alto (2 ou 3 pílulas,
   cada uma com o título e a cor dela: "NÃO COMPRO" laranja, "COMPRO" verde) que ficam do começo ao fim do
   cartão; cada item é uma IMAGEM (o produto recortado, sem fundo) que aparece grande perto da pessoa no
   `em` dele e, no `vaiEm`, voa para a coluna dele e fica pequeno lá, empilhando na ordem em que chegou. No
   fim, as colunas mostram todos. Genérica: "pode / não pode", "mito / verdade", "antes / depois".

   Veio do pedido de ped_83a8e273 (o vídeo de exemplo: uma voz fora da câmera diz o nome de cada leite, a
   caixa aparece grande perto da nutricionista, ela responde e a caixa vai para a coluna certa no alto):
   o agente fez um selo por resposta e nada acumulava.

   O x e o y do cartão são o MEIO DO ALTO do bloco das colunas (as pílulas e as vagas; `lugar.ts`, a mesma conta que o
   gateway escreve num cartão novo): mover o cartão no editor move as colunas, e o item grande fica onde `lado` diz, ao
   lado da pessoa. O `tamanho` do cartão escala o bloco inteiro em volta desse ponto (e o item grande);
   `tamanhoDosItens` (%) muda só as imagens das colunas, todas juntas (o editor escreve ele quando se puxa o canto de
   qualquer item): elas empilham para baixo. `altura` é até onde as vagas cabem sem mudar o tamanho (% do quadro).
   A caixa medida (`marcaDaCaixa`) é a do bloco: o que fica na tela o tempo todo. */

export type Tom = "verde" | "laranja" | "vermelho" | "azul" | "marca" | "cinza";

export type ColunaDaTela = {
  /** o título da coluna, curto ("COMPRO", "NÃO COMPRO") */
  titulo: string;
  /** a cor da pílula (padrão: a primeira laranja, a segunda verde, a terceira azul) */
  cor?: Tom;
};

export type ItemDaColuna = {
  /** a imagem: o id de uma mídia do projeto (o produto recortado, de fundo transparente) */
  midia: string;
  /** a coluna dele: o número dela, a partir de 1 (1 = a da esquerda) */
  coluna: number;
  /** quando aparece grande (segundos do vídeo; no projeto: fala:"…") */
  em: number;
  /** quando voa para a coluna (segundos do vídeo; no projeto: fala:"…") */
  vaiEm: number;
};

export type ColunasProps = TelaBase & {
  colunas: ColunaDaTela[];
  itens: ItemDaColuna[];
  /** onde a área das colunas termina, em % da altura do quadro (padrão 30 no celular, 42 no YouTube) */
  altura?: number;
  /** o tamanho das imagens nas colunas, em % do que cabe (padrão 100; de 40 a 300): todas juntas */
  tamanhoDosItens?: number;
};

const PADRAO: Tom[] = ["laranja", "verde", "azul"];

const corDe = (tom: Tom | undefined, i: number) => {
  const t = tom ?? PADRAO[i % PADRAO.length]!;
  return t === "verde"
    ? "#16a34a"
    : t === "laranja"
      ? "#f97316"
      : t === "vermelho"
        ? c.bad
        : t === "azul"
          ? "#2563eb"
          : t === "cinza"
            ? "#52525b"
            : c.accent;
};

/** O voo da imagem até a coluna (s). */
const VOO = 0.55;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A coluna de um item: o número (a partir de 1); um documento escrito à mão com o título também vale; fora delas, a primeira. */
const colunaDe = (item: ItemDaColuna, colunas: ColunaDaTela[]) => {
  if (typeof item.coluna === "number" && Number.isFinite(item.coluna)) return Math.min(colunas.length - 1, Math.max(0, Math.round(item.coluna) - 1));
  const titulo = String((item as { coluna?: unknown }).coluna ?? "").trim().toLowerCase();
  const achada = colunas.findIndex(col => String(col.titulo ?? "").trim().toLowerCase() === titulo);
  return achada >= 0 ? achada : 0;
};

export const Colunas: React.FC<ColunasProps> = ({ em, ate, lado = "direita", colunas, itens, altura, tamanhoDosItens }) => {
  const frame = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const arquivo = useArquivo();
  const { visivel, e, opacidade } = useEntrada(em, ate);
  const cols = (Array.isArray(colunas) ? colunas : []).filter(col => col && typeof col.titulo === "string").slice(0, 3);
  if (!visivel || !cols.length) return null;
  const k = (bloco?.tamanho ?? 100) / 100;
  const lista = (Array.isArray(itens) ? itens : []).map((item, i) => ({ item, i })).filter(({ item }) => item && typeof item.midia === "string");
  // a ordem em cada coluna é a da chegada (`vaiEm`)
  const porColuna = cols.map((_, n) =>
    lista
      .filter(({ item }) => colunaDe(item, cols) === n)
      .sort((a, b) => a.item.vaiEm - b.item.vaiEm || a.i - b.i)
      .map(({ i }) => i),
  );
  const posto = bloco && typeof bloco.x === "number" && typeof bloco.y === "number";
  const b = blocoDasColunas({
    layout,
    n: cols.length,
    lado,
    altura,
    k,
    tamanhoDosItens,
    maisCheia: Math.max(...porColuna.map(lista => lista.length)),
    ponto: posto ? { x: bloco.x!, y: bloco.y! } : undefined,
  });
  const { g, v, P, caixa, pilula, grande } = b;
  const u = Math.min(layout.width, layout.height) / 1080;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: opacidade }}>
      {/* as colunas: o que fica na tela o tempo todo (a caixa medida do cartão). Já em px com a escala do cartão e
          posta onde está: medida como está (sem `data-centro`: o x e o y do cartão são o alto dela, não o meio) */}
      <div {...marcaDaCaixa(bloco?.id)} style={{ position: "absolute", left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h }} />
      {cols.map((col, n) => {
        const cor = corDe(col.cor, n);
        const pop = spr(frame, F(em) + n * 3, SPRINGS.pop);
        const lugar = P(g.area.x + n * (g.larguraDaColuna + g.vao), g.topo);
        return (
          <Pedaco key={n} id={`colunas.${n}`} style={{ position: "absolute", left: lugar.x, top: lugar.y, width: g.larguraDaColuna * k, height: pilula, display: "grid", placeItems: "center" }}>
            <div style={{ height: pilula, maxWidth: "100%", padding: `0 ${Math.round(pilula * 0.42)}px`, borderRadius: 999, background: cor, color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 ${Math.round(10 * u)}px ${Math.round(28 * u)}px ${mix(cor, "#000000", 0.55)}66`, transform: `translateY(${(1 - Math.min(1, e)) * -30 * u}px) scale(${0.7 + 0.3 * Math.min(1, pop)})`, opacity: fadeIn(pop) }}>
              <span style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: Math.round(pilula * 0.46), letterSpacing: "0.02em", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "clip" }}>{col.titulo}</span>
            </div>
          </Pedaco>
        );
      })}
      {lista.map(({ item, i }) => {
        const coluna = colunaDe(item, cols);
        const ordem = porColuna[coluna]!.indexOf(i);
        const base = vaga(g, v, coluna, ordem, porColuna[coluna]!.length);
        const centro = P(base.x, base.y);
        const destino = { x: centro.x, y: centro.y, lado: base.lado * k };
        // um item que entrou antes do cartão aparece com ele; um que voa antes de aparecer, já pousado
        const entra = Math.max(F(em), F(item.em));
        const voa = Math.max(entra, F(item.vaiEm));
        if (frame < entra) return null;
        const src = arquivo(item.midia);
        const chegou = spr(frame, entra, SPRINGS.soft);
        const tv = ramp(frame, voa, voa + F(VOO), ease.inOut);
        const pousa = spr(frame, voa + F(VOO), SPRINGS.pop);
        // o pequeno bate ao pousar
        const bate = tv >= 1 ? 1 + 0.12 * Math.sin(Math.min(1, pousa) * Math.PI) : 1;
        // enquanto grande, respira devagar
        const respira = tv <= 0 ? 1 + 0.015 * Math.sin((frame - entra) / 9) : 1;
        const lado = lerp(grande.lado, destino.lado, tv) * (tv <= 0 ? 0.6 + 0.4 * Math.min(1, chegou) : 1) * bate * respira;
        // o voo faz um arco para cima
        const x = lerp(grande.x, destino.x, tv);
        const y = lerp(grande.y, destino.y, tv) - Math.sin(tv * Math.PI) * 60 * u;
        return (
          <Pedaco key={i} id={`itens.${i}`} em={item.em} style={{ position: "absolute", left: x - lado / 2, top: y - lado / 2, width: lado, height: lado, opacity: fadeIn(chegou), zIndex: tv > 0 && tv < 1 ? 3 : tv >= 1 ? 1 : 2 }}>
            {src ? <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", filter: `drop-shadow(0 ${Math.round(lerp(18, 6, tv) * u)}px ${Math.round(lerp(30, 10, tv) * u)}px rgba(0,0,0,.45))` }} /> : null}
          </Pedaco>
        );
      })}
    </div>
  );
};
