import { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, Img, staticFile } from "remotion";
import { marcaDaCaixa, useArquivo, useBloco } from "../../peca/contexto";
import { FPS, c, useLayout } from "../../theme";
import { useEntrada, type TelaBase } from "../base";
import { Efeitos, type Efeito, type EfeitoTipo, type Palco } from "./efeitos";
import { LADO, lugares, poseNo, type Pose, type Tamanho } from "./lugar";
import { corpo, wrap, type MovimentoTipo, type Trecho } from "./movimentos";
import { FundoDaLuz, luzNo, SombraDaLuz, type Luz } from "./luz";

export { LADO, lugares, poseNo, type Pose } from "./lugar";

/* Um personagem (o mascote da conta, um personagem do cliente) que faz um gesto: troca de pose no quadro
   certo, o corpo se mexe sempre com o pivô nos pés, uma sombra embaixo, efeitos em volta. É a composição
   do motor `animacao` (estilos/gif/template/src/Animacao.tsx, 2026-10-29) como tela da biblioteca: as
   poses são mídias do projeto, os tempos são segundos do vídeo e o cartão inteiro (`em` → `ate`) é UMA
   volta do laço.

   - O palco é um quadrado de 512 unidades (o lado menor do quadro; `tamanho` do cartão encolhe): toda
     posição e todo tamanho dos campos é nessas unidades, o que no GIF de 512 px é o próprio pixel.
   - A pose de cada quadro vem de `trocas` (antes da primeira, a da última: é um laço).
   - Uma pose com o tamanho de arquivo da base (feita por `colar` a partir da base) fica EXATAMENTE onde a
     base fica, tenha ou não `caixa` (a caixa de uma pata para fora é mais larga que a da base: centrar por
     ela fazia o corpo andar de lado, 5 a 6 px medidos): só a parte que mudou (um olho, uma pata) se mexe.
   - Uma pose inteira nova (outro tamanho de arquivo, ou a que diz `olhos`: agachada, pulando) fica sobre
     os mesmos pés pela `caixa` dela, com a cabeça do tamanho da base quando as duas dizem `olhos`.
   - O corpo se move por `movimentos` (movimentos.ts) e inclina atrás de uma pose que tem `inclina` (um a
     três quadros depois: o corpo segue a pata).
   - Tudo é função do quadro dentro da volta: o último quadro emenda no primeiro quando o gesto termina
     em repouso na pose em que começou. */

export type PersonagemProps = TelaBase & Luz & {
  /** `base` é obrigatória; as outras são as posições do gesto */
  poses: Record<string, Pose>;
  /** a partir de `em`, essa pose */
  trocas?: { em: number; pose: string }[];
  movimentos?: { tipo: MovimentoTipo; em: number; ate: number; forca?: number; vezes?: number; graus?: number }[];
  efeitos?: { tipo: EfeitoTipo; em: number; ate?: number; x?: number; y?: number; cores?: string[]; quantos?: number; tamanho?: number; frente?: boolean }[];
  /** os pés: o meio do desenho da base, na horizontal (0–512) */
  centro?: number;
  /** os pés: onde o pé do desenho da base pisa (0–512) */
  pe?: number;
  /** a altura do desenho da base (unidades do palco) */
  altura?: number;
  /** a altura de um pulo (subir, no_ar, descer, quicar) */
  pulo?: number;
  /** false: sem a sombra macia sob os pés */
  sombra?: boolean;
};

/** O personagem: poses de um gesto, o corpo com o pivô nos pés, a sombra e os efeitos, numa volta que fecha. */
export const Personagem: React.FC<PersonagemProps> = ({ em, ate, poses, trocas = [], movimentos = [], efeitos = [], centro = 256, pe = 470, altura = 400, pulo = 60, sombra = true, luz, apagaEm, sombraEm, solEm, solFimEm }) => {
  const layout = useLayout();
  const bloco = useBloco();
  // a versão final do personagem, em QUADROS (o render do "Baixar", onde a estação tem o EffectCraft): quem a põe
  // é o motor do render, no CARTÃO do documento que ele lê, nunca nos campos (não é coisa que a pessoa edita)
  const finalQuadros = bloco?.finalQuadros;
  const arquivo = useArquivo();
  const { frame, visivel, opacidade } = useEntrada(em, ate);
  const nomes = useMemo(() => Object.keys(poses ?? {}).filter(n => poses[n] && typeof poses[n]!.midia === "string"), [poses]);
  const fontes = useMemo(() => Object.fromEntries(nomes.map(n => [n, arquivo(poses[n]!.midia)])), [nomes, poses, arquivo]);
  // o tamanho de cada arquivo de pose: o quadro só sai quando todos chegaram (uma pose nunca pisca ao trocar)
  const [tamanhos, setTamanhos] = useState<Record<string, Tamanho>>({});
  const [espera] = useState(() => delayRender("as poses do personagem"));
  const prontas = nomes.every(n => tamanhos[n]);
  useEffect(() => {
    if (prontas) continueRender(espera);
    return () => continueRender(espera);
  }, [prontas, espera]);

  // os tempos dos campos (segundos do vídeo) em quadros da volta
  const q = (t: number) => (t - em) * FPS;
  const n = Math.max(1, Math.round((ate - em) * FPS));
  const noLaco = useMemo(
    () => ({
      trocas: trocas.filter(t => t && poses[t.pose]).map(t => ({ de: Math.round(q(t.em)), pose: t.pose })).sort((a, b) => a.de - b.de),
      movimentos: movimentos.map((m): Trecho => ({ ...m, de: q(m.em), ate: q(m.ate) })),
      efeitos: efeitos.map(({ em: de, ate: fim, ...e }): Efeito => ({ ...e, de: q(de), ...(fim === undefined ? {} : { ate: q(fim) }) })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trocas, movimentos, efeitos, poses, em],
  );
  if (!poses?.base) return null;

  const f = wrap(frame - Math.round(em * FPS), n);
  const onde = lugares(poses, tamanhos, { x: centro, pe, altura });
  const nome = poseNo(noLaco.trocas, f);
  const corpoNo = corpo(noLaco.movimentos, f, pulo);
  // a ação que se sobrepõe: o corpo inclina com a pose de um e de três quadros atrás
  const inclina = (quadro: number) => poses[poseNo(noLaco.trocas, wrap(quadro, n))]?.inclina ?? 0;
  const lean = (inclina(f - 1) + inclina(f - 3)) / 2;
  const palco: Palco = { x: centro, pe, altura, lado: LADO, cores: [c.accent, c.second] };
  const lift = pulo > 0 ? Math.min(1, Math.max(0, -corpoNo.y / pulo)) : 0;
  const shadowW = altura * 0.58 * (1 - 0.45 * lift) * corpoNo.sx;

  // (dynamic edit F35) a luz: o fundo do quadro, o sol e a sombra que gira; no tempo do vídeo, nunca no laço
  const estado = luz === "sol" ? luzNo(frame / FPS, { luz, apagaEm, sombraEm, solEm, solFimEm }, em) : null;
  const lugarDaPose = onde[nome];

  const menor = Math.min(layout.width, layout.height);
  const k = (bloco?.tamanho ?? 100) / 100;
  const x = bloco?.x ?? 50;
  const y = bloco?.y ?? 50;
  const cartao = (
    // fora do tempo dele o cartão não desenha nada, mas as poses continuam montadas (carregadas uma vez só)
    <div {...(visivel ? marcaDaCaixa(bloco?.id, k, bloco?.x !== undefined && bloco?.y !== undefined ? { x, y } : undefined) : {})} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: menor, height: menor, transform: `translate(-50%, -50%) scale(${k})`, display: visivel ? undefined : "none" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: LADO, height: LADO, transformOrigin: "0 0", transform: `scale(${menor / LADO})`, opacity: prontas ? opacidade : 0 }}>
        {sombra && (
          <div style={{ position: "absolute", left: centro - shadowW / 2, top: pe + 2 - shadowW * 0.08, width: shadowW, height: shadowW * 0.16, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(20,20,40,0.26), rgba(20,20,40,0))", opacity: 1 - 0.5 * lift }} />
        )}
        {estado && <SombraDaLuz estado={estado} src={fontes[nome]} lugar={lugarDaPose && { ...lugarDaPose, left: lugarDaPose.left + corpoNo.x, top: lugarDaPose.top + corpoNo.y }} centro={centro + corpoNo.x} pe={pe + corpoNo.y} />}
        <Efeitos efeitos={noLaco.efeitos} f={f} palco={palco} frente={false} />
        {finalQuadros && (
          <Img src={staticFile(`${finalQuadros.pasta}/q_${String(Math.min(finalQuadros.quadros - 1, Math.round(f))).padStart(5, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: LADO, height: LADO }} />
        )}
        {nomes.map(pose => {
          const lugar = onde[pose];
          return (
            <div
              key={pose}
              style={{
                position: "absolute",
                left: (lugar?.left ?? 0) + corpoNo.x,
                top: (lugar?.top ?? 0) + corpoNo.y,
                width: lugar?.w,
                height: lugar?.h,
                transformOrigin: lugar ? `${centro - lugar.left}px ${pe - lugar.top}px` : undefined,
                // sempre numa camada própria: um quadro exatamente em repouso (transformação identidade) era
                // desenhado por outro caminho, um fio diferente, e o laço pulava nele (medido no motor antigo)
                willChange: "transform",
                transform: `rotate(${corpoNo.rot + lean}deg) scale(${corpoNo.sx * corpoNo.vira}, ${corpoNo.sy})`,
                // todas as poses ficam montadas (já carregadas); só a do quadro aparece. "inherit", nunca "visible":
                // um filho "visible" aparece mesmo dentro de um pai escondido, e a cópia parada que a legenda mede
                // (legenda/index.tsx, `Fantasma`) desenhava a última pose do cartão por trás do boneco seguinte
                // (2026-12-02, ped_848d7ade: dois bonecos no quadro)
                visibility: lugar && pose === nome && !finalQuadros ? "inherit" : "hidden",
              }}
            >
              <Img
                src={fontes[pose]!}
                onLoad={e => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                  setTamanhos(t => (t[pose]?.w === w && t[pose]?.h === h ? t : { ...t, [pose]: { w, h } }));
                }}
                style={{ width: "100%", height: "100%", display: "block" }}
              />
            </div>
          );
        })}
        <Efeitos efeitos={noLaco.efeitos} f={f} palco={palco} frente />
      </div>
    </div>
  );
  if (!estado) return cartao;
  return (
    <>
      {visivel && <FundoDaLuz estado={estado} w={layout.width} h={layout.height} opacidade={prontas ? opacidade : 0} />}
      {cartao}
    </>
  );
};
