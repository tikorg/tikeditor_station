import { useCurrentFrame } from "remotion";
import { marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { ease, F, ramp } from "../../take";
import { alpha, c, fonts, mix, tintaDoCartao, useLayout } from "../../theme";
import { Pedaco, useEntrada, type TelaBase } from "../base";
import { SERIFADA } from "../manchete";
import { Coluna, Folha, MarcaTexto, useFolha } from "../numero/folha";
import { useTomDoChao } from "../pecas_do_cartao";
import { pesoDoTitulo } from "../peso_da_ficha";
import { useIdentidade } from "../identidade";

export type CitacaoProps = TelaBase & {
  /** o que a pessoa disse, com as palavras dela (até o trecho marcado, quando há um). Na grande, a frase
      inteira, com o trecho que o marca-texto pinta entre *asteriscos* */
  texto: string;
  /** um trecho que o marca-texto pinta, e o que vem depois dele (opcionais) */
  marcado?: string;
  depois?: string;
  /** quando o marca-texto passa (a palavra em que o trecho é citado) */
  marcadoEm?: number;
  /** quem disse (na grande, opcional) */
  nome?: string;
  /** o que a pessoa é ("Presidente da associação") e onde ou quando disse ("em entrevista, 2025") */
  cargo?: string;
  fonte?: string;
  /** (dynamic edit E7) true: sem cartão, a frase grande entra palavra por palavra quando é dita, e a citação grande de antes
      esmaece quando a próxima entra (sem ele, o cartão branco de sempre) */
  grande?: boolean;
  /** grande: o segundo em que cada palavra de `texto` entra, na ordem ([{ em }]); a ferramenta preenche pela fala */
  palavrasEm?: { em: number }[];
  /** grande: o segundo em que esta citação, apagada pela seguinte, volta a acender (opcional) */
  acendeEm?: number;
  /** grande: o corpo da letra, em % do lado menor do quadro (padrão 5,2) */
  corpo?: number;
};

/** O que alguém disse, entre aspas, com quem, o que é e onde disse: as palavras dela, nunca a foto. */
export const Citacao: React.FC<CitacaoProps> = props => (props.grande === true ? <CitacaoGrande {...props} /> : <CitacaoNoCartao {...props} />);

const CitacaoNoCartao: React.FC<CitacaoProps> = ({ em, ate, lado, texto, marcado, depois, marcadoEm, nome, cargo, fonte }) => {
  const { p } = useFolha();
  const quem = [cargo, fonte].filter(Boolean).join(" · ");
  return (
    <Coluna em={em} ate={ate} lado={lado}>
      <Folha style={{ padding: `${p(34)}px ${p(46)}px ${p(40)}px`, color: tintaDoCartao() ? c.ink : "#16161a" }}>
        <Pedaco id="@aspas">
          <div style={{ fontFamily: SERIFADA, fontWeight: 700, fontSize: p(150), lineHeight: 0.8, height: p(76), color: c.accent }}>“</div>
        </Pedaco>
        <Pedaco id="@citacao">
        <div style={{ fontFamily: SERIFADA, fontWeight: 600, fontSize: p(54), lineHeight: 1.22 }}>
          {texto}
          {marcado && (
            <>
              {" "}
              <MarcaTexto em={marcadoEm}>{marcado}</MarcaTexto>
              {depois ? (/^[,.;:]/.test(depois) ? depois : ` ${depois}`) : ""}
            </>
          )}
        </div>
        </Pedaco>
        <div style={{ marginTop: p(28), display: "flex", flexDirection: "column", gap: p(4) }}>
          <Pedaco id="nome" como="span" style={{ display: "flex" }}>
            <span style={{ fontSize: p(40), fontWeight: 700, lineHeight: 1.2 }}>{nome}</span>
          </Pedaco>
          {quem && (
            <Pedaco id="@quem" como="span" style={{ display: "flex" }}>
              <span style={{ fontSize: p(30), fontWeight: 500, lineHeight: 1.25, color: c.muted }}>{quem}</span>
            </Pedaco>
          )}
        </div>
      </Folha>
    </Coluna>
  );
};

/** As palavras de uma citação grande, cada uma com o trecho marcado (entre *asteriscos*) ou não. A pontuação
    colada fica com a palavra; uma palavra sem letra nem número ("—") cola na anterior e não conta. */
export const palavrasDaCitacao = (frase: string) => {
  const out: { w: string; marca: boolean; conta: boolean }[] = [];
  let dentro = false;
  for (const cru of frase.split(/\s+/).filter(Boolean)) {
    const abre = cru.startsWith("*");
    if (abre) dentro = true;
    const fecha = /\*[.,:;!?…"”)]*$/.test(cru);
    out.push({ w: cru.replace(/\*/g, ""), marca: dentro, conta: /[\p{L}\p{N}]/u.test(cru) });
    if (fecha) dentro = false;
  }
  return out;
};

/** Quadros que cada palavra leva de cinza borrada a acesa (o medido: ~2). */
const ACENDE = 3;
/** Sem os segundos ditos, uma palavra a cada 5 quadros (a mesma conta da `destaque`). */
const PASSO = 5;

/* (2026-12-07, dynamic edit E7) A citação grande: sem cartão, as aspas na cor da marca e a frase em letra grossa, grande;
   cada palavra entra de cinza e borrada para acesa no segundo em que é dita (`palavrasEm`, que a ferramenta
   preenche pela fala); o marca-texto varre o trecho marcado da esquerda para a direita; quando a próxima citação
   grande entra, esta esmaece para cinza (e volta em `acendeEm`). */
const CitacaoGrande: React.FC<CitacaoProps> = ({ em, ate, texto, marcado, depois, marcadoEm, nome, cargo, fonte, palavrasEm, acendeEm, corpo = 5.2 }) => {
  const frame = useCurrentFrame();
  const bloco = useBloco();
  const linha = useLinha();
  const layout = useLayout();
  const ficha = useIdentidade();
  const tom = useTomDoChao(em);
  const { visivel, opacidade } = useEntrada(em, ate);
  if (!visivel) return null;
  // a frase inteira: `texto`, ou (o jeito do cartão) texto + *marcado* + depois
  const cheia = marcado && !texto.includes("*") ? `${texto} *${marcado.trim()}*${depois ? (/^[,.;:]/.test(depois) ? depois : ` ${depois}`) : ""}` : texto;
  const palavras = palavrasDaCitacao(cheia);
  const contadas = palavras.filter(p => p.conta).length;
  const ditas = Array.isArray(palavrasEm) ? palavrasEm.filter(p => p && Number.isFinite(p.em)).map(p => F(p.em)) : [];
  // a palavra i (das que contam) entra no segundo dito dela; as que a fala não deu, 5 quadros depois da anterior
  const quando: number[] = [];
  for (let i = 0; i < contadas; i++) quando.push(i < ditas.length ? Math.max(ditas[i]!, i ? quando[i - 1]! : F(em)) : (i ? quando[i - 1]! : F(em)) + (i ? PASSO : 0));
  const ultima = quando.length ? quando[quando.length - 1]! : F(em);
  // o marca-texto: no segundo dito, ou logo depois da última palavra (o medido: no fim da frase)
  const varre = marcadoEm !== undefined ? F(marcadoEm) : ultima + 4;
  const marca = ramp(frame, varre, varre + 9, ease.out);
  // esmaece quando a próxima citação grande entra enquanto esta está na tela; volta em `acendeEm`
  const proxima = (linha?.cartoes ?? [])
    .filter(o => o.id !== bloco?.id && !o.off && o.tela === "citacao" && (o.campos as { grande?: unknown })?.grande === true && o.em > em + 0.05 && o.em < ate)
    .reduce((m, o) => Math.min(m, o.em), Infinity);
  const apaga = Number.isFinite(proxima) ? ramp(frame, F(proxima), F(proxima) + 6, ease.out) : 0;
  const volta = acendeEm !== undefined ? ramp(frame, F(acendeEm), F(acendeEm) + 6, ease.out) : 0;
  const apagado = apaga * (1 - volta);
  const claro = tom === "claro";
  const tinta = claro ? "#16161a" : "#ffffff";
  const cinza = claro ? mix("#16161a", "#ffffff", 0.62) : mix("#ffffff", "#16161a", 0.58);
  const menor = Math.min(layout.width, layout.height);
  const letra = (Math.max(2, corpo) / 100) * menor;
  const tamanho = (bloco?.tamanho ?? 100) / 100;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 50;
  // a largura: a metade do quadro deitado (o cartão fica do outro lado), quase toda no em pé
  const largura = layout.width > layout.height ? layout.width * 0.42 : layout.width * 0.8;
  const quem = [nome, cargo, fonte].filter(Boolean).join(" · ");
  const fundoDaMarca = alpha(c.accent, claro ? 0.3 : 0.42);
  let k = 0;
  const desenhadas = palavras.map((p, i) => {
    const at = p.conta ? quando[k++]! : (quando[Math.max(0, k - 1)] ?? F(em));
    const acende = ramp(frame, at, at + ACENDE, ease.out);
    const cor = mix(cinza, tinta, acende * (1 - apagado));
    return (
      <span key={i} style={{ display: "inline", opacity: frame < at ? 0 : 0.35 + 0.65 * acende, color: cor, filter: acende < 1 ? `blur(${((1 - acende) * letra * 0.12).toFixed(2)}px)` : undefined }}>
        {p.w}
      </span>
    );
  });
  // os grupos contíguos marcados recebem o fundo que varre; o resto vai solto, com um espaço entre as palavras
  const pedacos: React.ReactNode[] = [];
  for (let i = 0; i < palavras.length; ) {
    if (!palavras[i]!.marca) {
      pedacos.push(desenhadas[i], " ");
      i++;
      continue;
    }
    const j0 = i;
    while (i < palavras.length && palavras[i]!.marca) i++;
    const grupo: React.ReactNode[] = [];
    for (let j = j0; j < i; j++) grupo.push(desenhadas[j], j < i - 1 ? " " : "");
    pedacos.push(
      <span key={`m${j0}`} data-marca-texto="" style={{ backgroundImage: `linear-gradient(${fundoDaMarca}, ${fundoDaMarca})`, backgroundRepeat: "no-repeat", backgroundSize: `${(marca * 100).toFixed(2)}% 100%`, opacity: 1 - apagado * 0.55, padding: `0 ${(letra * 0.12).toFixed(1)}px`, borderRadius: letra * 0.12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>
        {grupo}
      </span>,
      " ",
    );
  }
  const fechaEm = ultima;
  return (
    <div {...marcaDaCaixa(bloco?.id, tamanho, { x, y })} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: largura, transform: `translate(-50%, -50%) scale(${tamanho})`, opacity: opacidade }}>
      <Pedaco id="@citacao">
        <div style={{ position: "relative", paddingLeft: letra * 0.95, fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: letra, lineHeight: 1.28, color: tinta }}>
          <Pedaco id="@aspas" style={{ position: "absolute", left: 0, top: -letra * 0.32 }}>
            <span style={{ fontFamily: SERIFADA, fontWeight: 700, fontSize: letra * 2.3, lineHeight: 1, color: c.accent, opacity: 1 - apagado * 0.5 }}>“</span>
          </Pedaco>
          {pedacos}
          <span style={{ fontFamily: SERIFADA, fontWeight: 700, color: c.accent, opacity: frame < fechaEm ? 0 : (1 - apagado * 0.5) * ramp(frame, fechaEm, fechaEm + ACENDE) }}>”</span>
        </div>
      </Pedaco>
      {quem && (
        <Pedaco id="@quem">
          <div style={{ marginTop: letra * 0.4, paddingLeft: letra * 0.95, fontFamily: fonts.text, fontWeight: 600, fontSize: letra * 0.48, color: cinza, opacity: ramp(frame, fechaEm + 4, fechaEm + 12) }}>{quem}</div>
        </Pedaco>
      )}
    </div>
  );
};
