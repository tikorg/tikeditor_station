import React from "react";
import { useCurrentFrame } from "remotion";
import { c, FPS, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Formas, Letras, Plano, pousou, Risco, Roleta, useMeio, type Cena, type Linha } from "../transforma";
import { TelaCheia } from "../pecas_do_cartao";

/* UM FILME QUE SE TRANSFORMA, inteiro, para você ler e trocar pelo do pedido. O que fica de um filme para outro é a
   ESTRUTURA (uma lista de cenas, uma forma que atravessa todas, os textos por cima); a sequência é do assunto.

   Aqui a forma é o AVISO de mensagem: ele vira a janela da roleta → a bolha de quem responde → os três pontinhos
   viram o chão → o chão vira um horário → o horário vira a agenda → a agenda vira o traço → e o traço, o aviso. */

export type FilmeContinuoProps = TelaBase & {
  /** as falas do filme, na ordem das cenas: `fina` (pequena) e `forte` (a palavra que manda) */
  falas?: { fina?: string; forte?: string }[];
  /** as respostas da roleta; ela para na última */
  opcoes?: string[];
  /** os horários escritos nas células */
  horarios?: string[];
  /** a cor do chão em que a tela anterior acabou (a `abertura_3d` acaba no `papel` dela): o aviso nasce desse chão */
  chao?: string;
};

const linhas = (f?: { fina?: string; forte?: string }): Linha[] => [{ texto: f?.fina ?? "" }, { texto: f?.forte ?? "", forte: true }];

export const FilmeContinuo: React.FC<FilmeContinuoProps> = props => {
  const { width, height } = useLayout();
  const t = useCurrentFrame() / FPS - props.em;
  // duas cores e o branco: a noite da marca (o chão) e a cor dela (a forma)
  const noite = mix(c.accent, "#0b0b0d", 0.97);
  return (
    <TelaCheia em={props.em} ate={props.ate}>
      <Plano largura={width} altura={height} t={t} cor={noite}>
        <Cenas {...props} t={t} noite={noite} />
      </Plano>
    </TelaCheia>
  );
};

const Cenas: React.FC<FilmeContinuoProps & { t: number; noite: string }> = ({ em, ate, t, noite, falas = [], opcoes = [], horarios = [], chao }) => {
  const { deitado, cobre } = useMeio();
  const [aviso, pergunta, resposta, agora, marca, fim, nome] = falas.map(linhas);
  const marcaCor = c.accent;
  const sobre = luminance(marcaCor) > 0.45 ? noite : "#ffffff";

  // a agenda: 3 × 4 em pé, 6 × 2 deitada
  const colunas = deitado ? 6 : 3;
  const total = 12;
  const lado = deitado ? 190 : 210;
  const meioDaGrade = { x: 0, y: deitado ? 130 : 190 };
  const casa = (i: number) => ({ x: meioDaGrade.x + ((i % colunas) - (colunas - 1) / 2) * (lado + 26), y: meioDaGrade.y + (Math.floor(i / colunas) - (total / colunas - 1) / 2) * (lado + 26) });
  const primeira = deitado ? 2 : 4;
  const outras = Array.from({ length: total }, (_, i) => i).filter(i => i !== primeira);
  const longe = (i: number) => Math.hypot(casa(i).x - casa(primeira).x, casa(i).y - casa(primeira).y) / (lado + 26);
  const vazia = mix(noite, "#ffffff", 0.09);
  const cheia = (i: number) => 8.55 + ((i * 7) % total) * 0.1;
  const canto = { x: 350, y: -190 };

  const cenas: Cena[] = [
    // o aviso, ainda do tamanho de nada
    { em: 0, formas: { aviso: chao ? { ...cobre, luz: 0, cor: chao, z: 5 } : { ...canto, l: 0, a: 0, raio: 60, cor: marcaCor, z: 5 } } },
    chao ? { em: 0, dura: 0.6, curva: "meio", formas: { aviso: { ...canto, l: 84, a: 84, raio: 42, cor: marcaCor } } } : { em: 0.7, dura: 0.55, curva: "mola", formas: { aviso: { l: 84, a: 84 } } },
    // o aviso abre e vira a janela da roleta
    { em: 1.75, dura: 0.55, formas: { aviso: { x: 0, y: 40, l: 780, a: 176, raio: 50, vidro: 1 } } },
    // a janela encolhe, fica branca e é uma bolha: três pontos saem dela
    { em: 4.45, dura: 0.6, formas: { aviso: { x: 0, y: -40, l: 330, a: 170, raio: 85, vidro: 0, cor: "#ffffff" } } },
    { em: 4.7, dura: 0.5, curva: "mola", formas: { p1: { nasce: "aviso", x: -76, y: -40, l: 40, a: 40, raio: 20, cor: noite, z: 6 }, p2: { nasce: "aviso", x: 0, y: -40, l: 40, a: 40, raio: 20, cor: marcaCor, z: 7 }, p3: { nasce: "aviso", x: 76, y: -40, l: 40, a: 40, raio: 20, cor: noite, z: 6 } } },
    // os três viram um, e ele cobre o quadro: é o chão da próxima cena
    { em: 6.15, dura: 0.3, curva: "entrada", formas: { p1: { funde: "p2" }, p3: { funde: "p2" } } },
    { em: 6.35, dura: 0.7, curva: "meio", formas: { p2: cobre, aviso: { l: 200, a: 100 } } },
    { em: 7.05, dura: 0, formas: { aviso: { funde: "p2" } } },
    // o chão fecha num horário, e dele sai a agenda
    { em: 7.75, dura: 0.75, curva: "meio", formas: { p2: { ...casa(primeira), l: lado, a: lado, raio: 44, luz: 0 } } },
    { em: 8.05, dura: 0.6, curva: "mola", formas: Object.fromEntries(outras.map(i => [`h${i}`, { nasce: "p2", ...casa(i), l: lado, a: lado, raio: 44, cor: vazia, z: 1, atraso: longe(i) * 0.07 }])) },
    // os horários enchem, um a um
    ...outras.map(i => ({ em: cheia(i), dura: 0.22, curva: "saida" as const, formas: { [`h${i}`]: { cor: marcaCor } } })).sort((a, b) => a.em - b.em),
    // a agenda inteira se junta e vira o traço debaixo da palavra
    { em: 10.2, dura: 0.55, formas: { p2: { x: 0, y: 196, l: 640, a: 12, raio: 6 }, ...Object.fromEntries(outras.map(i => [`h${i}`, { funde: "p2", atraso: (3 - longe(i)) * 0.03 }])) } },
    // o traço volta a ser o aviso, no mesmo canto da abertura
    { em: 11.6, dura: 0.3, curva: "saida", formas: { p2: { x: 320, l: 84, a: 84, raio: 42 } } },
    { em: 11.8, dura: 0.6, curva: "mola", formas: { p2: canto } },
  ];

  // a vida de quem espera: os pontinhos sobem um depois do outro, e o horário que enche dá um pulo
  const mexe = (id: string, s: number) => {
    const n = ["p1", "p2", "p3"].indexOf(id);
    if (n >= 0 && s > 5.1 && s < 6.15) return { y: -24 * Math.max(0, Math.sin((s - 5.1 - n * 0.13) * 8.5)) };
    if (id[0] === "h" && s > 8 && s < 10.2) {
      const p = Math.min(1, Math.max(0, (s - cheia(Number(id.slice(1)))) / 0.3));
      return { l: 26 * Math.sin(Math.PI * p), a: 26 * Math.sin(Math.PI * p) };
    }
    if (id === "p2" && s > 12.3) return { l: 14 * Math.sin((s - 12.3) * 5), a: 14 * Math.sin((s - 12.3) * 5) };
  };
  const hora = (i: number) => () => (
    <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
      <div style={{ position: "relative", width: 0, height: 0 }}>{t > 8.1 && t < 10.3 && <Letras t={t} em={8.15 + longe(i) * 0.1} sai={10} linhas={[{ texto: horarios[i % Math.max(1, horarios.length)] ?? "", forte: true }]} corpo={52} largura={lado * 0.8} cor={i === primeira || t > cheia(i) ? sobre : "#ffffff"} />}</div>
    </div>
  );
  const dentro = { p2: hora(primeira), ...Object.fromEntries(outras.map(i => [`h${i}`, hora(i)])) };

  const topo = deitado ? -330 : -560;
  return (
    <>
      <Formas em={em} cenas={cenas} mexe={mexe} dentro={dentro} />
      <Roleta inicio={em} em={2.05} dura={1.75} sai={4.35} itens={opcoes} escolhida={Math.max(0, opcoes.length - 1)} y={40} />
      {aviso && <Letras t={t} em={chao ? 0.36 : 0.12} sai={1.6} linhas={aviso} corpo={270} />}
      {pergunta && <Letras t={t} em={2} sai={4.3} linhas={pergunta} y={-300} corpo={140} />}
      {resposta && <Letras t={t} em={4.95} sai={6.15} linhas={resposta} y={210} corpo={150} />}
      {agora && <Letras t={t} em={6.6} sai={7.7} linhas={agora} corpo={290} cor={sobre} entra="foco" />}
      {marca && <Letras t={t} em={8.2} sai={10.1} linhas={marca} y={topo} corpo={160} />}
      {fim && <Letras t={t} em={10.45} sai={11.6} linhas={fim} corpo={230} />}
      {nome && <Letras t={t} em={11.95} linhas={nome} corpo={240} entra="foco" />}
      {nome && <Risco t={t} em={pousou(11.85, nome)} sai={ate - em} y={150} l={520} cor={marcaCor} />}
    </>
  );
};
