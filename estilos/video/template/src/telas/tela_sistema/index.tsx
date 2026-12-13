import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { enderecoDe, ESCONDIDO, useLeva, useLinha } from "../../peca/contexto";
import { bump, count, F, fadeIn, LetterDrop, ramp, SPRINGS, spr, squash, typed } from "../../take";
import { alpha, c, fonts, luminance, mix } from "../../theme";
import { Pedaco, type TelaBase } from "../base";
import { Icone, ICONES } from "../icones";
import { useIdentidade } from "../identidade";
import { GradeDaFicha } from "../vida_do_cartao";
import { SeloDaMarca } from "../estacao";
import { Cheia, ColunaCheia } from "../lamina/cheia";
import { tons } from "../numero/folha";

/* A tela de um sistema, montada com blocos: o que um negócio vê no painel dele (os pedidos do dia, a
   ficha de um cliente, as vendas do mês, um contrato que se assina), reconstruído em vez de filmado. Toma
   o quadro inteiro, com o fundo claro da marca: as frases grandes em cima e, embaixo, UM cartão com
   cabeçalho e os blocos em fila. O desenho é o de uma coluna de 900 px; ela encolhe para caber na área
   livre do formato pelo que o cartão tem dentro, e o `y` e o `tamanho` do cartão a sobem e a encolhem
   (lamina/cheia.tsx). Todo bloco com `em` entra nele e guarda o lugar antes. */

export type Tom = "ruim" | "marca" | "bom";

export type Bloco =
  /** uma linha de lista: uma coluna de rótulo (hora, data, nº), o texto e o detalhe; à direita um valor ou uma etiqueta.
      `feitoEm`: vira verde aí, com o selo ("Pronto", "Pago"); `livre`: uma vaga tracejada com esse texto até `feitoEm`;
      `destaqueEm`: um anel na cor da marca em volta dela */
  | { tipo: "linha"; rotulo?: string; texto?: string; detalhe?: string; valor?: string; valorEm?: number; etiqueta?: string; cor?: Tom; icone?: string; em?: number; feitoEm?: number; selo?: string; livre?: string; destaqueEm?: number }
  /** a foto do assunto dentro da tela (o produto, o prato, o lugar): uma mídia de imagem do projeto, cobrindo
      uma faixa da largura da coluna com `altura` px do desenho (padrão 300) */
  /* (`som`: o som de a foto pousar, quando ela tem `em`; quem lê é a regra de sons do tela.json, `doItem`) */
  | { tipo: "imagem"; midia: string; altura?: number; em?: number; som?: "pop" | "chip" | "click" | "tap" | "nenhum" }
  /** uma pessoa: as iniciais, o nome e uma linha embaixo */
  | { tipo: "pessoa"; nome: string; detalhe?: string }
  /** as abas de uma tela: a primeira acende em `em` */
  | { tipo: "abas"; itens: string[]; em?: number; icone?: string }
  /** um campo que se escreve sozinho a partir de `em` */
  | { tipo: "campo"; rotulo: string; valor: string; em: number; destaque?: boolean }
  /** uma gravação: a onda viva de `em` a `ate`, depois pronta, com o check */
  | { tipo: "onda"; rotulo: string; feito: string; em: number; ate: number }
  /** um número grande que conta de `em` e pousa em `ate` */
  | { tipo: "numero"; valor: number; prefixo?: string; sufixo?: string; casas?: number; rotulo?: string; em: number; ate: number }
  /** barras que crescem em `em`, a última na cor da marca */
  | { tipo: "barras"; valores: number[]; rotulos?: string[]; em: number }
  /** um selo verde que pousa ("Assinado", "Entregue") */
  | { tipo: "selo"; texto: string; em: number }
  /** o botão da tela, que salta em `em` */
  | { tipo: "acao"; texto: string; em: number }
  /** uma assinatura que se desenha de `em` a `ate`, sobre a linha com o nome */
  | { tipo: "assinatura"; nome: string; em: number; ate: number }
  /** as etapas numa fila de pílulas: cinza até acontecer, verde com check na palavra */
  | { tipo: "passos"; itens: { texto: string; em: number }[] };

export type TituloDaTela = { partes: { texto: string; em: number; cor?: Tom }[]; checkEm?: number };

export type TelaSistemaProps = TelaBase & {
  /** as frases grandes em cima, uma depois da outra (a mesma forma da tela `conversa`) */
  titulo?: TituloDaTela[];
  /** o cabeçalho do cartão ("Pedidos de hoje") e a pílula cinza à direita ("Outubro") */
  cabecalho?: string;
  pilula?: string;
  blocos: Bloco[];
  /** (K7) a FOTO que voa: a imagem em tela cheia `cartao` que está no quadro quando este cartão chega em viagem
      sai de lá e pousa no bloco `alvo` ("blocos.0") deste; `item` é "imagem". Quem lê é a linha do tempo
      (peca/linha.ts, `levasDe`) e o bloco `imagem`, por `useLeva()`; a tela não desenha nada com isto */
  leva?: { cartao: string; item: string; alvo: string };
  /** um aviso que cai embaixo do cartão em `avisoEm`: { icone, rotulo, valor, detalhe } */
  aviso?: { icone?: string; rotulo: string; valor: string; detalhe?: string };
  avisoEm?: number;
  /** true: o selo da conta (o logo ou as iniciais, e o nome) no alto da tela */
  marca?: boolean;
};

const W = 900;
const LINHA = "#e3e3ea";
const tom = (cor: Tom | undefined) => (cor === "ruim" ? c.bad : cor === "bom" ? c.good : c.accent);
const SOMBRA = "0 24px 60px rgba(8,10,20,.16), 0 4px 14px rgba(8,10,20,.08)";

/* A PELE da tela (2026-11-24): com o estilo do produto da conta (`useIdentidade()`), o chão, o cartão, as linhas
   de dentro, o botão e o peso dos títulos saem na cara do produto; os tons de dentro (o trilho de uma linha, a
   etiqueta, o verde de "feito") são misturados com o fundo do CARTÃO da ficha, não com branco, para um produto
   escuro não sair com remendos claros. Sem ficha (`identidade: "livre"`, ou a conta não tem), cada valor é o
   literal de sempre: a tela sai exatamente como antes.
   O canto: o do cartão do produto no lugar dos 40 da casa (uma pílula = 72), e os de dentro na mesma proporção. */
const usePele = () => {
  const ficha = useIdentidade();
  const k = ficha?.cartao;
  const t = tons();
  const chao = ficha?.chao;
  const baseDoChao = chao?.cor ?? /#[0-9a-f]{6}\b/i.exec(chao?.degrade ?? "")?.[0];
  const b = ficha?.botao;
  const comum = {
    /** o chão do produto por cima do da casa, ou undefined */
    chao: chao ? (chao.degrade ?? chao.cor) : undefined,
    /** a tinta do que fica direto sobre o chão (as frases grandes) */
    noChao: baseDoChao && luminance(baseDoChao) < 0.4 ? "#ffffff" : c.ink,
    botao: b?.fundo ?? c.accent,
    noBotao: b?.texto ?? (b?.fundo ? (luminance(b.fundo) > 0.55 ? "#17151f" : "#ffffff") : c.onAccent),
    cantoDoBotao: b?.canto === undefined || b.canto === "pilula" ? 999 : Math.min(45, b.canto * 2),
    /** o peso de um título: o do produto, ou o da casa (`n`) */
    peso: (n: number) => ficha?.titulo?.peso ?? n,
  };
  if (!k) return { ...comum, fundo: c.light, tinta: c.ink, suave: c.muted, linha: LINHA, inset: t.inset, tinte: t.accentTint, pessoa: "#f4f4f8", trilho: "#c9c4dc", traco: "#cfcbdc", sombra: SOMBRA, sombraDoAviso: "0 24px 60px rgba(8,10,20,.16)", sobre: (cor: string, q: number) => mix(cor, "#ffffff", q), forte: (cor: string, q: number) => mix(cor, "#000000", q), r: (n: number) => n };
  const fundo = k.fundo ?? c.light;
  const tinta = k.texto ?? c.ink;
  const escuro = luminance(fundo) < 0.5;
  const f = k.canto === undefined ? 1 : k.canto === "pilula" ? 1.8 : Math.min(1.8, k.canto / 40);
  return { ...comum, fundo, tinta, suave: k.suave ?? mix(tinta, fundo, 0.42), linha: k.linha ?? alpha(tinta, 0.1), inset: mix(tinta, fundo, 0.93), tinte: mix(c.accent, fundo, 0.88), pessoa: mix(tinta, fundo, 0.94), trilho: mix(tinta, fundo, 0.75), traco: mix(tinta, fundo, 0.78), sombra: k.sombra ?? "none", sombraDoAviso: k.sombra ?? "0 0 0 0 transparent", sobre: (cor: string, q: number) => mix(cor, fundo, q), forte: (cor: string, q: number) => mix(cor, escuro ? "#ffffff" : "#000000", q), r: (n: number) => Math.round(n * f) };
};
const titulo = (corpo: number, peso = 700): React.CSSProperties => ({ fontFamily: fonts.display, fontWeight: peso, fontSize: corpo, letterSpacing: "-0.02em", lineHeight: 1.15 });
const icone = (pedido: string | undefined, padrao: string) => (pedido && Object.hasOwn(ICONES, pedido) ? pedido : padrao);

const Check: React.FC<{ t: number; style?: React.CSSProperties }> = ({ t, style }) => (
  <span style={{ width: t, height: t, borderRadius: 999, background: c.good, display: "grid", placeItems: "center", flex: "none", ...style }}>
    <Icone nome="check" tamanho={t * 0.62} cor="#fff" traco={3.4} />
  </span>
);

/** Entra em `em` subindo um pouco; antes guarda o lugar (nada pula). */
const Entra: React.FC<{ em?: number; children: React.ReactNode }> = ({ em, children }) => {
  const f = useCurrentFrame();
  if (em === undefined) return <>{children}</>;
  const e = spr(f, F(em), SPRINGS.snap);
  return <div style={{ opacity: f < F(em) ? 0 : fadeIn(e), transform: `translateY(${(1 - e) * 24}px)` }}>{children}</div>;
};

/** A linha de tabela: tem valor e não há coluna de rótulo. */
const linhaDeTabela = (b: Extract<Bloco, { tipo: "linha" }>) => !!b.valor && b.rotulo === undefined;

const Linha: React.FC<{ b: Extract<Bloco, { tipo: "linha" }> }> = ({ b }) => {
  const f = useCurrentFrame();
  const p = usePele();
  const feito = b.feitoEm !== undefined && f >= F(b.feitoEm);
  const e = b.feitoEm !== undefined ? spr(f, F(b.feitoEm), SPRINGS.pop) : 0;
  const bate = b.feitoEm !== undefined ? squash(f, F(b.feitoEm), 0.06, 14) : { sx: 1, sy: 1 };
  const brilho = b.feitoEm !== undefined ? bump(f, F(b.feitoEm), 16) : 0;
  const anel = b.destaqueEm === undefined ? 0 : spr(f, F(b.destaqueEm), SPRINGS.pop);
  const vaga = b.livre !== undefined && !feito;
  const chega = b.em === undefined ? 1 : spr(f, F(b.em), SPRINGS.soft);
  const pousa = b.valorEm === undefined ? 1 : spr(f, F(b.valorEm), SPRINGS.pop);
  const bateValor = b.valorEm === undefined ? { sx: 1, sy: 1 } : squash(f, F(b.valorEm), 0.1, 12);
  const cor = tom(b.cor);
  // a linha de uma TABELA (um nome e o valor dele à direita, sem a coluna de rótulo): mais alta e com o valor
  // maior (G4; a linha de lista continua a de sempre). Vale com o valor pousando na palavra (o quadro de
  // preços do filme de onde vem: 134 px, valor 56) e com o valor já escrito (o painel da série de onde vem:
  // 138 px, valor 50): conferido contra os dois no G5, `prova/g5/serie/painel-antigo-g4-g5.png`
  const tabela = linhaDeTabela(b);
  return (
    <div style={{ display: "flex", alignItems: "stretch", gap: 18, minHeight: 116, opacity: b.em !== undefined && f < F(b.em) ? 0 : fadeIn(chega), transform: `translateX(${(1 - chega) * 140}px)` }}>
      {b.rotulo !== undefined && <span style={{ width: 104, paddingTop: 16, fontSize: 32, fontWeight: 500, color: p.suave, fontVariantNumeric: "tabular-nums", flex: "none" }}>{b.rotulo}</span>}
      <div style={{ flex: 1, minWidth: 0, borderRadius: p.r(tabela ? 18 : 20), padding: tabela ? "18px 26px" : "16px 22px", display: "flex", alignItems: "center", gap: tabela ? 20 : 18, background: vaga ? "transparent" : feito ? p.sobre(c.good, 0.88) : anel > 0.01 ? p.tinte : p.inset, border: vaga ? `3px dashed ${p.linha}` : "none", borderLeft: vaga ? `3px dashed ${p.linha}` : b.rotulo !== undefined || feito ? `7px solid ${feito ? c.good : p.trilho}` : "none", transform: feito ? `scale(${(0.85 + 0.15 * e) * bate.sx}, ${(0.85 + 0.15 * e) * bate.sy})` : undefined, boxShadow: brilho > 0 ? `0 0 0 ${12 * brilho}px ${alpha(c.good, 0.22)}` : anel > 0.01 ? `0 0 0 ${5 * anel}px ${c.accent}` : "none" }}>
        {vaga ? (
          <span style={{ fontSize: 32, color: p.suave }}>{b.livre}</span>
        ) : (
          <>
            {b.icone && Object.hasOwn(ICONES, b.icone) && (
              <span style={{ width: 80, height: 80, borderRadius: 999, background: p.fundo, display: "grid", placeItems: "center", flex: "none" }}>
                <Icone nome={b.icone} tamanho={44} cor={c.second} traco={2.2} />
              </span>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: tabela ? 4 : 2, minWidth: 0, flex: 1 }}>
              <span style={{ fontWeight: tabela ? 700 : 600, fontSize: tabela ? 38 : 36, lineHeight: tabela ? 1.37 : 1.2 }}>{b.texto}</span>
              {b.detalhe && <span style={{ fontSize: 30, lineHeight: tabela ? 1.37 : 1.25, color: p.suave }}>{b.detalhe}</span>}
            </div>
            {/* o valor pousa na palavra (`valorEm`): antes disso guarda o lugar, sem aparecer */}
            {b.valor && <span style={{ fontFamily: fonts.display, fontWeight: p.peso(800), fontSize: tabela ? 56 : 46, whiteSpace: "nowrap", color: b.cor ? cor : p.tinta, opacity: b.valorEm === undefined ? 1 : f < F(b.valorEm) ? 0 : fadeIn(pousa), transform: b.valorEm === undefined ? undefined : `scale(${(0.6 + 0.4 * pousa) * bateValor.sx}, ${(0.6 + 0.4 * pousa) * bateValor.sy})`, transformOrigin: "right center" }}>{b.valor}</span>}
            {b.etiqueta && <span style={{ background: p.sobre(cor, 0.88), color: cor, borderRadius: 999, padding: "8px 22px", fontSize: 32, fontWeight: 700, whiteSpace: "nowrap" }}>{b.etiqueta}</span>}
            {feito && b.selo && (
              <span style={{ display: "flex", alignItems: "center", gap: 8, background: c.good, color: "#fff", borderRadius: 999, padding: "6px 18px 6px 12px", fontWeight: 700, fontSize: 30, whiteSpace: "nowrap", transform: `scale(${e})`, transformOrigin: "right center" }}>
                <Icone nome="check" tamanho={28} cor="#fff" traco={2.8} />
                {b.selo}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const iniciais = (nome: string) => nome.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]!.toUpperCase()).join("");

/** A foto do assunto: a mídia do projeto cobrindo a faixa, com os cantos do cartão. `emCima`: fora do
    cartão, com a moldura dela (a sombra e o canto).

    (K7) A foto pode ser o ALVO do que a tela leva de outra quando chega em viagem (`campos.leva` do cartão,
    `caminho` = "blocos.<índice>": a foto que sai de uma imagem em tela cheia e pousa aqui). Aí ela está no
    lugar desde o começo da viagem (o `em` dela não a faz entrar de novo), sem aparecer enquanto a caixa de
    peca/Levados.tsx voa: a moldura inteira some junto, nunca uma vaga vazia. */
const Foto: React.FC<{ b: Extract<Bloco, { tipo: "imagem" }>; caminho: string; emCima?: boolean }> = ({ b, caminho, emCima }) => {
  const linha = useLinha();
  const p = usePele();
  const pouso = useLeva().alvo(caminho);
  const src = enderecoDe(linha?.midias[b.midia]);
  const altura = Math.max(120, Math.min(700, typeof b.altura === "number" ? b.altura : 300));
  const some = pouso?.voando ? ESCONDIDO : null;
  const foto = (
    <Entra em={pouso ? undefined : b.em}>
      <div {...(emCima ? null : pouso?.marca)} style={{ height: emCima && pouso ? "100%" : altura, borderRadius: p.r(26), overflow: "hidden", background: p.inset, ...(emCima ? null : some) }}>{src && <Img src={src} style={{ width: "100%", height: "100%", maxWidth: "none", objectFit: "cover", display: "block" }} />}</div>
    </Entra>
  );
  if (!emCima) return foto;
  return (
    <div {...pouso?.marca} style={{ marginBottom: 16, borderRadius: p.r(30), overflow: "hidden", boxShadow: p.sombra, ...(pouso ? { height: altura } : null), ...some }}>
      {foto}
    </div>
  );
};

const UmBloco: React.FC<{ b: Bloco; caminho: string }> = ({ b, caminho }) => {
  const f = useCurrentFrame();
  const p = usePele();
  if (b.tipo === "linha") return <Linha b={b} />;
  if (b.tipo === "imagem") return <Foto b={b} caminho={caminho} />;
  if (b.tipo === "pessoa")
    return (
      <div style={{ borderRadius: p.r(22), background: p.pessoa, display: "flex", alignItems: "center", gap: 20, padding: "20px 24px" }}>
        <span style={{ width: 84, height: 84, borderRadius: 999, background: p.tinte, color: c.accent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: 32, flex: "none" }}>{iniciais(b.nome)}</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ fontWeight: 700, fontSize: 40, lineHeight: 1.2 }}>{b.nome}</span>
          {b.detalhe && <span style={{ fontSize: 30, lineHeight: 1.25, color: p.suave }}>{b.detalhe}</span>}
        </div>
      </div>
    );
  if (b.tipo === "abas") {
    const acesa = b.em !== undefined && f >= F(b.em);
    const bate = b.em !== undefined ? squash(f, F(b.em), 0.12, 12) : { sx: 1, sy: 1 };
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        {b.itens.map((aba, i) => (
          <span key={i} style={{ height: 68, padding: "0 28px", borderRadius: 999, display: "flex", alignItems: "center", gap: 10, fontSize: 32, fontWeight: 600, whiteSpace: "nowrap", background: i === 0 && acesa ? c.accent : p.inset, color: i === 0 && acesa ? c.onAccent : p.suave, transform: i === 0 ? `scale(${bate.sx}, ${bate.sy})` : undefined }}>
            {i === 0 && <Icone nome={icone(b.icone, "file")} tamanho={32} cor={acesa ? c.onAccent : p.suave} traco={2.4} />}
            {aba}
          </span>
        ))}
      </div>
    );
  }
  if (b.tipo === "campo") {
    const n = typed(b.valor.length, f, F(b.em) + 2, 70);
    return (
      <Entra em={b.em}>
        <div style={{ minHeight: 92, borderRadius: p.r(18), background: b.destaque ? p.tinte : p.inset, display: "flex", alignItems: "baseline", gap: 14, padding: "22px 26px", fontSize: 36, lineHeight: 1.25 }}>
          <b style={{ fontWeight: 700, color: b.destaque ? c.accent : p.tinta, whiteSpace: "nowrap" }}>{b.rotulo}:</b>
          {/* o valor inteiro, para a sonda do rascunho (take/sonda.ts): ficou inteiro na tela? O que falta digitar guarda o lugar */}
          <span style={{ minWidth: 0 }}>
            <span data-inteiro={b.valor} data-rotulo={b.rotulo}>{b.valor.slice(0, n)}</span>
            <span style={{ visibility: "hidden" }}>{b.valor.slice(n)}</span>
          </span>
        </div>
      </Entra>
    );
  }
  if (b.tipo === "onda") {
    const viva = f >= F(b.em) && f < F(b.ate);
    const pronta = f >= F(b.ate);
    return (
      <Entra em={b.em}>
        <div style={{ minHeight: 140, borderRadius: p.r(24), border: `3px solid ${pronta ? p.sobre(c.good, 0.6) : p.sobre(c.bad, 0.7)}`, background: pronta ? p.sobre(c.good, 0.88) : p.sobre(c.bad, 0.95), display: "flex", alignItems: "center", gap: 22, padding: "0 26px" }}>
          {pronta ? (
            <Check t={80} style={{ transform: `scale(${spr(f, F(b.ate), SPRINGS.pop)})` }} />
          ) : (
            <span style={{ width: 80, height: 80, borderRadius: 999, background: c.bad, display: "grid", placeItems: "center", flex: "none", boxShadow: `0 0 0 ${viva ? 8 + 8 * Math.abs(Math.sin(f * 0.25)) : 8}px ${alpha(c.bad, 0.18)}` }}>
              <Icone nome="mic" tamanho={44} cor="#fff" traco={2.6} />
            </span>
          )}
          <span style={{ fontWeight: 700, fontSize: 36, lineHeight: 1.2, color: pronta ? c.good : p.tinta, minWidth: 0, flex: 1 }}>{pronta ? b.feito : b.rotulo}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 7, height: 90, flex: "none" }}>
            {Array.from({ length: 14 }, (_, i) => {
              const h = viva ? 0.25 + 0.75 * Math.abs(Math.sin(f * 0.42 + i * 1.7) * Math.cos(f * 0.17 + i * 0.6)) : 0.18;
              return <i key={i} style={{ width: 9, height: 90 * h, borderRadius: 5, background: pronta ? p.sobre(c.good, 0.45) : c.bad, opacity: pronta ? 0.7 : 0.9 }} />;
            })}
          </div>
        </div>
      </Entra>
    );
  }
  if (b.tipo === "numero") {
    const pousa = squash(f, F(b.ate), 0.1, 14);
    const casas = b.casas ?? 0;
    const n = count(f, F(b.em), F(b.ate), 0, b.valor).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
    return (
      <Entra em={b.em}>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: "0 6px" }}>
          {b.rotulo && <span style={{ fontSize: 32, color: p.suave }}>{b.rotulo}</span>}
          <span style={{ fontFamily: fonts.display, fontWeight: p.peso(800), fontSize: 104, letterSpacing: "-0.04em", lineHeight: 1.1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", transform: `scale(${pousa.sx}, ${pousa.sy})`, transformOrigin: "left bottom", alignSelf: "flex-start" }}>
            {b.prefixo}
            {n}
            {b.sufixo}
          </span>
        </div>
      </Entra>
    );
  }
  if (b.tipo === "barras") {
    const maior = Math.max(1e-9, ...b.valores);
    return (
      <Entra em={b.em}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ height: 200, display: "flex", alignItems: "flex-end", gap: 26 }}>
            {b.valores.map((v, i) => {
              const g = spr(f, F(b.em) + i * 2, SPRINGS.soft);
              const ultima = i === b.valores.length - 1;
              return <div key={i} style={{ flex: 1, height: 200 * Math.max(0.05, Math.min(1, v / maior)) * g, borderRadius: p.r(14), background: ultima ? c.accent : p.tinte, border: ultima ? "none" : `2px solid ${p.linha}` }} />;
            })}
          </div>
          {b.rotulos && (
            <div style={{ display: "flex", gap: 26 }}>
              {b.valores.map((_, i) => (
                <span key={i} style={{ flex: 1, textAlign: "center", fontSize: 30, color: p.suave }}>{b.rotulos![i]}</span>
              ))}
            </div>
          )}
        </div>
      </Entra>
    );
  }
  if (b.tipo === "selo") {
    const e = spr(f, F(b.em), SPRINGS.pop);
    return (
      <div style={{ display: "flex", justifyContent: "center", opacity: f < F(b.em) ? 0 : fadeIn(e) }}>
        <span style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 24px 10px 12px", borderRadius: 999, background: p.sobre(c.good, 0.88), border: `2.5px solid ${p.sobre(c.good, 0.6)}`, fontSize: 32, fontWeight: 600, color: p.forte(c.good, 0.25), transform: `scale(${0.4 + 0.6 * e}) rotate(${(1 - e) * -6}deg)` }}>
          <Check t={42} />
          {b.texto}
        </span>
      </div>
    );
  }
  if (b.tipo === "acao") {
    const e = spr(f, F(b.em), SPRINGS.pop);
    return (
      <div style={{ display: "flex", justifyContent: "center", opacity: f < F(b.em) ? 0 : fadeIn(e) }}>
        <span style={{ display: "flex", alignItems: "center", minHeight: 90, padding: "0 40px", borderRadius: p.cantoDoBotao, background: p.botao, color: p.noBotao, fontFamily: fonts.display, fontWeight: p.peso(700), fontSize: 38, textAlign: "center", transform: `scale(${e})` }}>{b.texto}</span>
      </div>
    );
  }
  if (b.tipo === "assinatura") {
    const q = ramp(f, F(b.em), F(b.ate));
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <svg width={340} height={120} viewBox="0 0 340 120" fill="none">
          <path d="M10 80 C 40 20, 70 20, 60 70 S 100 110, 120 60 S 150 20, 170 70 S 210 90, 230 50 S 270 40, 330 70" stroke={p.tinta} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - q} />
        </svg>
        <div style={{ width: 520, height: 3, background: p.linha }} />
        <span style={{ fontSize: 30, color: p.suave }}>{b.nome}</span>
      </div>
    );
  }
  // passos
  const k = b.itens.length > 4 ? 0.85 : 1;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14 * k }}>
      {b.itens.map((passo, i) => {
        const feito = f >= F(passo.em);
        const e = spr(f, F(passo.em), SPRINGS.pop);
        const bate = squash(f, F(passo.em), 0.14, 12);
        return (
          <div key={i} style={{ height: 72 * k, padding: `0 ${24 * k}px 0 ${15 * k}px`, borderRadius: 999, display: "flex", alignItems: "center", gap: 12 * k, background: feito ? p.sobre(c.good, 0.88) : p.fundo, border: `2.5px solid ${feito ? p.sobre(c.good, 0.6) : p.linha}`, fontWeight: 600, fontSize: 32 * k, color: feito ? p.tinta : p.suave, whiteSpace: "nowrap", transform: `scale(${bate.sx}, ${bate.sy})` }}>
            {feito ? <Check t={42 * k} style={{ transform: `scale(${e})` }} /> : <span style={{ width: 42 * k, height: 42 * k, borderRadius: 99, border: `3px dashed ${p.traco}`, boxSizing: "border-box" }} />}
            {passo.texto}
          </div>
        );
      })}
    </div>
  );
};

/** As frases grandes em cima: cada uma sai 8 quadros antes de a seguinte entrar; a última fica. (O desenho das da `conversa`.) */
const Titulos: React.FC<{ titulos: TituloDaTela[] }> = ({ titulos }) => {
  const f = useCurrentFrame();
  const p = usePele();
  return (
    <div style={{ position: "relative", height: 130, marginBottom: 36 }}>
      {titulos.map((t, i) => {
        const partes = (t.partes ?? []).filter(parte => parte && typeof parte.texto === "string");
        if (!partes.length) return null;
        const proximo = titulos[i + 1]?.partes?.[0];
        const out = proximo ? F(proximo.em) - 8 : undefined;
        if (f < F(partes[0]!.em) || (out !== undefined && f >= out + 6)) return null;
        const x = out === undefined ? 0 : ramp(f, out, out + 6);
        const check = t.checkEm === undefined ? 0 : spr(f, F(t.checkEm), SPRINGS.pop);
        // a frase inteira cabe na coluna: a letra desce de 104 até caber
        const letras = partes.reduce((n, parte) => n + parte.texto.length + 1, t.checkEm === undefined ? 0 : 3);
        const corpo = Math.min(104, Math.floor((W * 1.72) / Math.max(1, letras)));
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, width: W, height: 130, display: "flex", alignItems: "center", gap: corpo * 0.26, fontFamily: fonts.display, fontWeight: p.peso(800), fontSize: corpo, lineHeight: 1.1, letterSpacing: "-0.03em", color: p.noChao, whiteSpace: "nowrap", opacity: 1 - x, transform: `translateY(${-50 * x}px)` }}>
            {partes.map((parte, j) => (
              <LetterDrop key={j} text={parte.texto} frame={f} at={F(parte.em)} stagger={1.1} from={-70} style={{ color: parte.cor ? tom(parte.cor) : undefined }} />
            ))}
            {t.checkEm !== undefined && <Check t={corpo * 0.9} style={{ transform: `scale(${check})`, opacity: fadeIn(check) }} />}
          </div>
        );
      })}
    </div>
  );
};

/** Quanto cada bloco ocupa, mais ou menos, em px do desenho: para a coluna caber na área livre do formato. */
const ALTURA: Record<Bloco["tipo"], number> = { imagem: 300, linha: 116, pessoa: 124, abas: 68, campo: 92, onda: 140, numero: 150, barras: 250, selo: 68, acao: 90, assinatura: 180, passos: 72 };

/** A linha de tabela (um nome e o valor à direita): 38 + 30 px de texto, 18 de respiro em cima e embaixo. */
const LINHA_DE_TABELA = 134;

/** A tela de um sistema reconstruída com blocos, na tela inteira: as frases em cima, o cartão com as linhas que mudam na fala. */
export const TelaSistema: React.FC<TelaSistemaProps> = ({ em, ate, titulo: titulos, cabecalho, pilula, blocos, aviso, avisoEm, marca }) => {
  const f = useCurrentFrame();
  const p = usePele();
  const lista = (Array.isArray(blocos) ? blocos : []).filter(b => b && typeof b.tipo === "string" && b.tipo in ALTURA);
  // (a foto fora do cartão, em cima dele, como no quadro de preços do filme de onde vem: as primeiras `imagem`)
  const fotos = lista.findIndex(b => b.tipo !== "imagem");
  const emCima = lista.slice(0, fotos < 0 ? lista.length : fotos) as Extract<Bloco, { tipo: "imagem" }>[];
  const noCartao = lista.slice(emCima.length);
  // (o lugar do bloco nos campos, como o `leva` de um cartão o nomeia: "blocos.0")
  const caminhoDe = (b: Bloco) => `blocos.${(blocos as Bloco[]).indexOf(b)}`;
  const altura = (b: Bloco) => (b.tipo === "imagem" ? Math.max(120, Math.min(700, typeof b.altura === "number" ? b.altura : 300)) : b.tipo === "linha" && linhaDeTabela(b) ? LINHA_DE_TABELA : ALTURA[b.tipo]);
  const alto = (marca ? 98 : 0) + (titulos?.length ? 166 : 0) + (cabecalho ? 120 : 28) + lista.reduce((n, b) => n + altura(b) + 16, 0) + 12 + (aviso ? 214 : 0);
  const cai = aviso ? spr(f, F(avisoEm ?? em), SPRINGS.soft) : 0;
  const bate = aviso ? squash(f, F(avisoEm ?? em) + 8, 0.08, 14) : { sx: 1, sy: 1 };
  return (
    <Cheia em={em} ate={ate} grade>
      {/* o chão do produto, por cima do da casa (dentro da tela cheia: viaja e esmaece com ela) */}
      {p.chao && <AbsoluteFill style={{ background: p.chao }} />}
      {/* (145) a grade da ficha, por cima do chão do produto (a da tela cheia ficou embaixo dele) */}
      {p.chao && <GradeDaFicha tom={p.noChao === "#ffffff" ? "escuro" : "claro"} />}
      <ColunaCheia largura={W} alto={alto} noAlto>
        <div style={{ fontFamily: fonts.text, color: p.tinta }}>
          {marca && <div style={{ height: 76, marginBottom: 22 }}><Pedaco id="marca" como="span" style={{ display: "inline-flex" }}><SeloDaMarca /></Pedaco></div>}
          {titulos?.length ? <Titulos titulos={titulos} /> : null}
          {emCima.map((b, i) => (
            <Pedaco key={i} id={caminhoDe(b)}>
              <Foto b={b} caminho={caminhoDe(b)} emCima />
            </Pedaco>
          ))}
          <div style={{ background: p.fundo, border: `2px solid ${p.linha}`, boxShadow: p.sombra, borderRadius: p.r(40), display: "flex", flexDirection: "column" }}>
            {cabecalho && (
              <div style={{ minHeight: 120, flex: "none", display: "flex", alignItems: "center", gap: 16, padding: "0 30px" }}>
                <span style={{ width: 7, height: 44, borderRadius: 4, background: c.accent, flex: "none" }} />
                <Pedaco id="cabecalho" como="span" style={{ display: "flex", minWidth: 0 }}>
                  <span style={{ ...titulo(44, p.peso(700)), minWidth: 0 }}>{cabecalho}</span>
                </Pedaco>
                {pilula && (
                  <Pedaco id="pilula" como="span" style={{ display: "flex", marginLeft: "auto" }}>
                    <span style={{ background: p.inset, borderRadius: 999, padding: "8px 22px", fontSize: 30, fontWeight: 600, color: p.suave, whiteSpace: "nowrap" }}>{pilula}</span>
                  </Pedaco>
                )}
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: cabecalho ? "0 28px 28px" : 28 }}>
              {noCartao.map((b, i) => (
                <Pedaco key={i} id={caminhoDe(b)}>
                  <UmBloco b={b} caminho={caminhoDe(b)} />
                </Pedaco>
              ))}
            </div>
          </div>
          {aviso && (
            <Pedaco id="aviso" em={avisoEm ?? em} style={{ marginTop: 24 }}>
            <div style={{ background: p.fundo, border: `2px solid ${p.linha}`, borderRadius: p.r(36), display: "flex", alignItems: "center", gap: 26, padding: 34, opacity: f < F(avisoEm ?? em) ? 0 : fadeIn(cai), transform: `translateY(${(1 - cai) * 160}px) scale(${bate.sx}, ${bate.sy})`, boxShadow: `0 0 0 ${10 * bump(f, F(avisoEm ?? em) + 8, 16)}px ${alpha(c.accent, 0.25)}, ${p.sombraDoAviso}` }}>
              <span style={{ width: 120, height: 120, borderRadius: p.r(30), background: alpha(c.accent, 0.12), display: "grid", placeItems: "center", flex: "none" }}>
                <Icone nome={icone(aviso.icone, "bell")} tamanho={64} cor={c.accent} traco={2.2} />
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 34, fontWeight: 600, color: p.forte(c.good, 0.2) }}>
                  <Check t={36} style={{ transform: `scale(${spr(f, F(avisoEm ?? em) + 6, SPRINGS.pop)})` }} />
                  {aviso.rotulo}
                </span>
                <span style={{ fontFamily: fonts.display, fontWeight: p.peso(800), fontSize: 64, letterSpacing: "-0.03em", lineHeight: 1.1 }}>{aviso.valor}</span>
                {aviso.detalhe && <span style={{ fontSize: 30, lineHeight: 1.25, color: p.suave }}>{aviso.detalhe}</span>}
              </div>
            </div>
            </Pedaco>
          )}
        </div>
      </ColunaCheia>
    </Cheia>
  );
};
