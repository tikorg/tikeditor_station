import { createContext, useContext } from "react";
import { fonteDaMarca, PLAYFAIR_ITALICA, serifaDoPapel } from "../fonts";
import { alpha, luminance, mix, paletaDaMarca, type EstiloDaConta, type Paleta, type TintaDoCartao } from "../theme";
import type { Aparencia, AparenciaValendo, Cartao, ChegadaDoCartao, VisualDoCartao } from "../peca/tipos";

/* (2026-12-20, CONTRATO_PEDIDOS 192) A APARÊNCIA DOS CARTÕES QUE A PESSOA ESCOLHEU, vendo o exemplo, antes de montar ou
   dentro do editor (o dono, 12-20: "tem que deixar o usuário decidir isso mostrando exemplos … tudo sempre sai igual
   parece"). São três escolhas: o `visual` (a pele), `entra` (como chega) e `letra` (a palavra forte). Ela mora no
   documento: na peça (`PecaVideo.aparencia`: "Todos") e no cartão (`Cartao.aparencia`: "Só este", que vence a da peça).

   Quem vence quem, sempre igual: "Só este" > "Todos" > o que o agente escreveu no cartão (`casca`, `tom`,
   `identidade`) > a ficha da conta > a casa. O dono: "a pessoa ganha sempre". Sem nenhuma escolha, nada disto roda: o
   cartão sai como sempre.

   A escolha vale para TODA tela, pelos dois caminhos que elas já leem:
   - a FICHA (`useIdentidade`): as caixas prontas (`Caixa`, `Cartao`, `Folha`) e as telas que já seguem a ficha da conta;
   - a TINTA (`c` e `fonts`, theme.ts): as que pintam direto com as cores da marca.
   Uma tela que é um desenho próprio (a chuva, o mascote, a legenda) declara `"visuais": []` no tela.json e fica como é;
   uma que só aceita alguns declara quais. O painel lê o mesmo tela.json. */

export const VISUAIS: readonly VisualDoCartao[] = ["tela", "claro", "cor", "escuro", "vidro", "papel", "palavras"];
export const CHEGADAS: readonly ChegadaDoCartao[] = ["desliza", "sobe", "vira", "estoura", "seco"];
/** Como cada visual chega quando a pessoa não escolheu outro jeito. */
export const CHEGADA_DO_VISUAL: Record<VisualDoCartao, ChegadaDoCartao> = { tela: "desliza", claro: "sobe", cor: "estoura", escuro: "desliza", vidro: "sobe", papel: "vira", palavras: "seco" };

/* ---------- o que vale em cada cartão (a linha resolve uma vez: peca/linha.ts) ---------- */

type Fatos = { veste?: unknown; visuais?: unknown; visualPadrao?: unknown; chaoNaCor?: unknown; moldura?: unknown; cheia?: unknown; cheiaSe?: unknown; sobreAImagem?: unknown; campos?: Record<string, unknown> } | undefined;
/** Os visuais que uma tela aceita: os do tela.json (`visuais`). Uma que não declara fica como é. */
export const visuaisDaTela = (fatos: Fatos): readonly VisualDoCartao[] => (Array.isArray(fatos?.visuais) ? VISUAIS.filter(v => (fatos!.visuais as unknown[]).includes(v)) : []);
/** (2026-12-20) O visual com que uma tela nasce quando ninguém escolheu (`visualPadrao` no tela.json: a família de
    cartões nasce em "tela cheia"). As outras não dizem: nascem como sempre. */
export const visualDeNascenca = (fatos: Fatos): VisualDoCartao | undefined => visuaisDaTela(fatos).find(v => v === fatos?.visualPadrao);
/** Com "Todos" num visual que uma tela não aceita, o parente mais perto dele, para o vídeo continuar de uma família só. */
const PARENTE: Record<VisualDoCartao, readonly VisualDoCartao[]> = { tela: ["escuro"], palavras: ["escuro"], vidro: ["escuro"], papel: ["claro"], cor: [], claro: [], escuro: [] };
/** O cartão da marca que é a versão dela de um nosso (`veste`): com um visual escolhido sai o NOSSO, o do exemplo que a
    pessoa viu ("a pessoa ganha sempre"), com os mesmos campos. Sem escolha, o da marca. */
const oNosso = (tela: string, telas: Record<string, unknown> | undefined): string | undefined => {
  const veste = (telas?.[tela] as Fatos)?.veste;
  return typeof veste === "string" && telas && veste in telas ? veste : undefined;
};
const sorteio = (id: string) => [...id].reduce((h, x) => Math.imul(h ^ x.charCodeAt(0), 16777619) >>> 0, 2166136261);
const objeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** O que há de errado numa `aparencia` do documento, ou null. */
export const erroDaAparencia = (a: unknown, daPeca: boolean): string | null => {
  if (a === undefined) return null;
  const visuais = daPeca ? [...VISUAIS, "misturado"] : [...VISUAIS];
  if (!objeto(a)) return `aparencia ${JSON.stringify(a)}; {"visual": "claro", "entra": "sobe", "letra": "italica"}`;
  if (a.visual !== undefined && !visuais.includes(a.visual as string)) return `aparencia: visual "${String(a.visual)}"; ${visuais.map(v => `"${v}"`).join(", ")}`;
  if (a.entra !== undefined && !CHEGADAS.includes(a.entra as ChegadaDoCartao)) return `aparencia: entra "${String(a.entra)}"; ${CHEGADAS.map(v => `"${v}"`).join(", ")}`;
  if (a.letra !== undefined && a.letra !== "italica" && a.letra !== "marca") return `aparencia: letra "${String(a.letra)}"; "italica" ou "marca"`;
  if (a.imagens !== undefined && (!daPeca || a.imagens !== "sepia")) return `aparencia: imagens "${String(a.imagens)}"; "sepia", só na peça`;
  return null;
};

/** O campo `chao` do cartão no tom do visual: uma tela cheia que pinta o chão claro ou escuro por um campo dela obedece também. */
const noTomDoVisual = (c: Cartao, fatos: Fatos, visual: VisualDoCartao): Cartao["campos"] => {
  const tom = visual === "claro" || visual === "papel" ? "claro" : "escuro";
  return "chao" in (fatos?.campos ?? {}) ? { ...c.campos, chao: tom } : c.campos;
};

/** Os cartões com a aparência que vale em cada um (`vale`), na ordem do tempo. Sem escolha nenhuma, a MESMA lista.
    `jaCheia`: a tela já toma o quadro sozinha (`cheiaDe`, peca/linha.ts): "tela cheia" só troca o chão dela. */
export const comAparencia = (cartoes: Cartao[], daPeca: Aparencia | undefined, telas: Record<string, unknown> | undefined, jaCheia: (c: Cartao) => boolean): Cartao[] => {
  if (!daPeca?.visual && !daPeca?.entra && !cartoes.some(c => c.aparencia || visualDeNascenca(telas?.[c.tela] as Fatos))) return cartoes;
  let antes: VisualDoCartao | null = null;
  const vale = new Map<string, AparenciaValendo>();
  const nossos = new Map<string, string>();
  for (const c of [...cartoes].sort((a, b) => a.em - b.em)) {
    const nosso = oNosso(c.tela, telas);
    const fatos = telas?.[nosso ?? c.tela] as Fatos;
    const aceita = visuaisDaTela(fatos);
    if (!aceita.length) continue;
    const pedido = c.aparencia?.visual ?? daPeca?.visual ?? (nosso ? undefined : visualDeNascenca(fatos));
    let visual: VisualDoCartao | undefined;
    if (pedido === "misturado") {
      // um de cada vez, sorteado pelo id (o player e o render dão o mesmo), nunca igual ao do cartão de antes
      let i = sorteio(c.id) % aceita.length;
      if (aceita[i] === antes) i = (i + 1) % aceita.length;
      visual = aceita[i];
      antes = visual ?? antes;
    } else if (pedido) visual = [pedido, ...PARENTE[pedido]].find(v => aceita.includes(v));
    const entra = c.aparencia?.entra ?? daPeca?.entra ?? (visual ? CHEGADA_DO_VISUAL[pedido && pedido !== "misturado" && !daPeca?.entra ? pedido : visual] : undefined);
    if (!visual && !entra) continue;
    if (visual && nosso) nossos.set(c.id, nosso);
    vale.set(c.id, { ...(visual ? { visual } : {}), ...(entra ? { entra } : {}), letra: c.aparencia?.letra ?? daPeca?.letra ?? "italica", ...(jaCheia(visual && nosso ? { ...c, tela: nosso } : c) ? { jaCheia: true as const } : {}), ...(fatos?.moldura === false ? { semMoldura: true as const } : {}), ...(visual === "tela" && fatos?.chaoNaCor === true ? { naCor: true as const } : {}) });
  }
  // as telas cheias escolhidas contam entre si: a moldura delas diz qual é a da vez (peca/Chega.tsx)
  const cheias = [...vale.values()].filter(v => v.visual === "tela" && !v.jaCheia);
  cheias.forEach((v, i) => (v.ordem = { i, de: cheias.length }));
  // uma tela cheia logo depois da outra: a que sai espera parada até a que chega cobrir o quadro. Esmaecendo, ela
  // deixava a gravação aparecer por baixo no meio da troca
  for (const c of cartoes) {
    const v = vale.get(c.id);
    if (v?.visual !== "tela" || v.jaCheia) continue;
    const outra = cartoes.find(o => o !== c && (vale.get(o.id)?.visual === "tela" || jaCheia(o)) && o.em >= c.ate - 0.05 && o.em <= c.ate + 0.15);
    // (0,6 s: a chegada mais longa, peca/Chega.tsx)
    if (outra) v.emenda = Number((outra.em + 0.6).toFixed(3));
  }
  // quem chega é a camada em volta do cartão (peca/Chega.tsx): a passagem do documento vira corte
  return cartoes.map(c => {
    const v = vale.get(c.id);
    if (!v) return c;
    const { entraDur: _, entraForca: __, entraDe: ___, entraCor: ____, ...resto } = c;
    const tela = nossos.get(c.id) ?? c.tela;
    const campos = v.visual ? noTomDoVisual(c, telas?.[tela] as Fatos, v.visual) : c.campos;
    return v.entra ? { ...resto, tela, campos, entra: "corte" as const, vale: v } : { ...c, tela, campos, vale: v };
  });
};

/* ---------- a pele de cada visual, tirada da marca da conta ---------- */

/** O escuro da marca: a 2ª cor quando ela já é bem escura, senão a 1ª puxada para a noite. */
export const noiteDaMarca = (p: Paleta = paletaDaMarca()) => (luminance(p.second) < 0.06 ? p.second : mix(p.accent, "#0b0716", 0.9));
/** A marca clareada até se ler sobre o escuro. */
const acesa = (p: Paleta) => (luminance(p.accent) < 0.12 ? mix(p.accent, "#ffffff", 0.45) : luminance(p.accent) < 0.22 ? mix(p.accent, "#ffffff", 0.22) : p.accent);
/** A marca escurecida até se ler sobre o claro. */
const firme = (p: Paleta) => (luminance(p.accent) > 0.62 ? mix(p.accent, "#000000", 0.42) : p.accent);
const sobre = (cor: string, noite: string) => (luminance(cor) > 0.3 ? noite : "#ffffff");

export const PAPEL = { claro: "#fbf5e8", escuro: "#f3ead6", tinta: "#2b211b" };
export type Pele = { tinta: TintaDoCartao; ficha: EstiloDaConta };

/** O chão de uma tela que já toma o quadro (o fechamento, a lâmina), no visual escolhido: CSS de `background`. */
const chaoDoVisual = (visual: VisualDoCartao, p: Paleta, noite: string) =>
  visual === "claro"
    ? `radial-gradient(90% 46% at 28% 20%, ${mix(p.accent, "#ffffff", 0.84)}, rgba(255,255,255,0) 72%), linear-gradient(#ffffff, #fbfbfd)`
    : visual === "papel"
      ? `linear-gradient(${PAPEL.claro}, ${PAPEL.escuro})`
      : visual === "cor"
        ? `linear-gradient(160deg, ${mix(p.accent, "#ffffff", 0.16)}, ${p.accent} 58%, ${mix(p.accent, "#000000", 0.1)})`
        : visual === "escuro"
          ? noite
          : `radial-gradient(80% 40% at 26% 46%, ${alpha(acesa(p), 0.2)}, transparent 70%), linear-gradient(170deg, ${noite}, ${mix(noite, p.accent, 0.14)})`;
/** Uma cor sólida do mesmo chão: é dela que sai o tom (claro ou escuro) de quem fica por cima. */
const corDoChao = (visual: VisualDoCartao, p: Paleta, noite: string) => (visual === "claro" ? "#ffffff" : visual === "papel" ? PAPEL.claro : visual === "cor" ? p.accent : noite);

const doEscuro = (p: Paleta, fundo: string, texto = "#f6f3fb"): Paleta => {
  const accent = acesa(p);
  return { ...p, good: "#4ade80", bad: "#ff7a7a", accent, onAccent: sobre(accent, noiteDaMarca(p)), light: fundo, ink: texto, muted: "#b3abc4", card: fundo, cardText: texto, cardLine: "rgba(255,255,255,.12)", cardMuted: "rgba(255,255,255,.4)", cardSoft: "rgba(255,255,255,.72)" };
};
const doClaro = (p: Paleta, fundo: string, texto: string, suave: string): Paleta => {
  const accent = firme(p);
  return { ...p, accent, onAccent: sobre(accent, noiteDaMarca(p)), light: fundo, ink: texto, muted: suave, card: fundo, cardText: texto, cardLine: alpha(texto, 0.12), cardMuted: alpha(texto, 0.36), cardSoft: suave };
};

/** O escuro do vidro é da caixa, nunca do desfoque: onde o navegador não desfoca, a letra clara ainda se lê. */
const ESCURECE_O_VIDRO = "linear-gradient(150deg, rgba(255,255,255,.2), rgba(255,255,255,.05)), linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,.5))";

/** A pele de um visual com a marca que vale agora (theme.ts, `paletaDaMarca`). */
export const peleDoVisual = (visual: VisualDoCartao, naCor = false): Pele => {
  const p = paletaDaMarca();
  const noite = noiteDaMarca(p);
  // a tela cheia na cor da marca (`chaoNaCor` no tela.json: a palavra riscada): a tinta da caixa "cor", sem a caixa
  const chao = naCor ? "cor" : visual;
  const { tinta, ficha } = peleDe(chao, p, noite);
  const nua = naCor ? { cartao: { ...ficha.cartao, fundo: "transparent", linha: "rgba(0,0,0,0)", canto: 0, sombra: "none", nu: "chao" as const } } : {};
  return { tinta, ficha: { escolhida: true, ...ficha, ...nua, chao: { cor: corDoChao(chao, p, noite), degrade: chaoDoVisual(chao, p, noite) } } };
};
const peleDe = (visual: VisualDoCartao, p: Paleta, noite: string): Pele => {
  if (visual === "claro") return { tinta: { paleta: doClaro(p, "#ffffff", "#17131f", "#68637a") }, ficha: { cartao: { fundo: "#ffffff", texto: "#17131f", suave: "#68637a", linha: "rgba(23,19,31,0)", canto: 34, sombra: `0 34px 80px -20px ${alpha(noite, 0.45)}, 0 4px 14px ${alpha(noite, 0.12)}` }, botao: { fundo: firme(p), texto: sobre(firme(p), noite) } } };
  if (visual === "cor") {
    const texto = luminance(p.accent) > 0.3 ? noite : "#ffffff";
    const claro = luminance(p.accent) > 0.3;
    const paleta: Paleta = { ...p, good: claro ? "#0b5a30" : "#8df0b4", bad: claro ? "#8f1220" : "#ffc2c2", accent: "#ffffff", onAccent: luminance(p.accent) > 0.3 ? noite : p.accent, second: noite, light: p.accent, ink: texto, muted: alpha(texto, 0.74), card: p.accent, cardText: texto, cardLine: alpha(texto, 0.16), cardMuted: alpha(texto, 0.42), cardSoft: alpha(texto, 0.76) };
    return { tinta: { paleta }, ficha: { cartao: { fundo: `linear-gradient(160deg, ${mix(p.accent, "#ffffff", 0.2)}, ${p.accent} 58%, ${mix(p.accent, "#000000", 0.08)})`, texto, suave: alpha(texto, 0.76), linha: "rgba(0,0,0,0)", canto: 40, sombra: `0 34px 80px -20px ${alpha(mix(p.accent, "#000000", 0.6), 0.6)}` }, botao: { fundo: noite, texto: "#ffffff" } } };
  }
  if (visual === "vidro") return { tinta: { paleta: { ...doEscuro(p, "rgba(34,26,46,.72)", "#ffffff") } }, ficha: { cartao: { fundo: ESCURECE_O_VIDRO, texto: "#ffffff", suave: "rgba(255,255,255,.8)", linha: "rgba(255,255,255,.45)", canto: 46, sombra: "inset 0 2px 30px rgba(255,255,255,.2), 0 34px 80px -26px rgba(0,0,0,.5)", vidro: true }, botao: { fundo: "rgba(255,255,255,.92)", texto: noite } } };
  if (visual === "papel") {
    const paleta = doClaro(p, PAPEL.claro, PAPEL.tinta, "#7b6a5b");
    return { tinta: { paleta, fontes: { display: serifaDoPapel() } }, ficha: { cartao: { fundo: `linear-gradient(${PAPEL.claro}, ${PAPEL.escuro})`, texto: PAPEL.tinta, suave: "#7b6a5b", linha: "rgba(43,33,27,.08)", canto: 8, sombra: "0 40px 70px -22px rgba(40,20,0,.5), 0 3px 8px rgba(40,20,0,.16)" }, botao: { fundo: PAPEL.tinta, texto: PAPEL.claro }, titulo: { peso: 400 } } };
  }
  // sem caixa: a letra direto no vídeo ("palavras") ou no chão da tela cheia ("tela")
  if (visual === "palavras" || visual === "tela") return { tinta: { paleta: doEscuro(p, visual === "tela" ? mix(noite, "#ffffff", 0.08) : alpha(noite, 0.6), "#ffffff") }, ficha: { cartao: { fundo: "transparent", texto: "#ffffff", suave: "rgba(255,255,255,.78)", linha: "rgba(255,255,255,0)", canto: 0, sombra: "none", nu: visual === "palavras" ? "imagem" : "chao" }, botao: { fundo: acesa(p), texto: sobre(acesa(p), noite) } } };
  return { tinta: { paleta: doEscuro(p, noite) }, ficha: { cartao: { fundo: noite, texto: "#f6f3fb", suave: "rgba(255,255,255,.7)", linha: "rgba(255,255,255,.1)", canto: 24, sombra: "0 34px 80px -20px rgba(0,0,0,.6)" }, botao: { fundo: acesa(p), texto: sobre(acesa(p), noite) } } };
};

/** A aparência que vale no cartão em que o componente está (o `UmCartao` põe), ou null: ninguém escolheu. */
export const AparenciaCtx = createContext<(AparenciaValendo & { pele?: Pele }) | null>(null);
export const useAparencia = () => useContext(AparenciaCtx);

/** A letra do cartão escolhido é maior que a da casa (a maquete aprovada), e sem caixa em volta cresce mais: é ela quem
    segura o cartão. `escala`: as telas de `useEscala`; `folha`: as de dados (`useFolha`), que já enchem a coluna. */
const NA_CAIXA = { escala: 1.3, folha: 1 };
const AUMENTO: Record<VisualDoCartao, { escala: number; folha: number }> = { tela: { escala: 1.55, folha: 1.06 }, palavras: { escala: 1.3, folha: 1.06 }, claro: NA_CAIXA, cor: NA_CAIXA, escuro: NA_CAIXA, vidro: NA_CAIXA, papel: NA_CAIXA };
export const useAumento = (de: "escala" | "folha") => {
  const a = useAparencia();
  return a?.visual && !a.jaCheia ? (AUMENTO[a.visual][de]) : 1;
};
/** O cartão solto que a pessoa pôs em "tela cheia" (uma tela que já era cheia não conta). */
export const useEmTelaCheia = () => {
  const a = useAparencia();
  return a?.visual === "tela" && !a.jaCheia;
};

/** A palavra forte onde não há caixa ("Tela cheia" e "Só palavras"): a itálica com serifa, ou a letra da marca, que é
    mais larga e por isso menor. null em todo o resto: lá a marca pinta a palavra, como sempre. */
export const useLetraForte = (): (React.CSSProperties & { vezes: number }) | null => {
  const a = useAparencia();
  if (!a?.pele || (a.visual !== "tela" && a.visual !== "palavras")) return null;
  const cor = a.naCor ? a.pele.tinta.paleta.ink : a.pele.tinta.paleta.accent;
  if (a.letra === "marca") return { vezes: 0.76, color: cor };
  const branca = a.visual === "palavras";
  return { vezes: 1, fontFamily: PLAYFAIR_ITALICA, fontStyle: "italic", fontWeight: 500, letterSpacing: "-0.035em", textTransform: "none", color: branca ? "#ffffff" : cor, ...(branca ? { textShadow: "0 0 46px rgba(255,255,255,.55), 0 4px 30px rgba(0,0,0,.5)" } : {}) };
};

/** Como a palavra forte se destaca DENTRO da caixa de cada visual: `cor` (a palavra na cor), `chip` (o marca-texto atrás
    dela) ou `risco` (o traço à mão embaixo). null: sem escolha, ou sem caixa (lá é a `useLetraForte`). */
export const useForteNaCaixa = (): { jeito: "cor" | "chip" | "risco"; cor: string; risco: string } | null => {
  const a = useAparencia();
  if (!a?.pele || !a.visual || a.visual === "tela" || a.visual === "palavras") return null;
  const { accent, ink, onAccent } = a.pele.tinta.paleta;
  if (a.visual === "escuro") return { jeito: "chip", cor: onAccent, risco: accent };
  if (a.visual === "papel") return { jeito: "risco", cor: ink, risco: accent };
  return { jeito: "cor", cor: a.visual === "vidro" ? "#ffffff" : accent, risco: accent };
};

/** No papel, os itens de uma lista são escritos à mão; null nos outros visuais. */
export const useLetraDeMao = (): React.CSSProperties | null => (useAparencia()?.visual === "papel" ? { fontFamily: `${fonteDaMarca("Caveat") ?? "cursive"}, cursive`, fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 0.98 } : null);
