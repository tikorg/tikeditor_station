import React from "react";
import { alpha, luminance, mix } from "../../theme";
import { Icone } from "../icones";
import { MidiaDoCartao } from "../videos/midia";
import { acaso, BOCA, daBoca, lerNumero, mola, pr, rolo, sai, suave, vai, type Chao, type Item } from "./conta";

/* As peças que as cenas da pasta repartem: a pasta, o que sai dela, a placa de um item, o número que corre, o cursor. */

export type Tintas = { chao: string; escuro: boolean; tinta: string; apagada: string; cor: string; sobreCor: string; placa: string; pasta: { luz: string; meio: string; sombra: string; tras: string; risco: string; simbolo: string } };

/** A cor da marca que se lê neste chão: a apagada demais clareia, a clara demais escurece. */
const legivel = (cor: string, chao: string) => {
  const contraste = (x: string) => { const [a, b] = [luminance(x), luminance(chao)].sort((m, n) => n - m) as [number, number]; return (a + 0.05) / (b + 0.05); };
  const para = luminance(chao) > 0.35 ? "#000000" : "#ffffff";
  let q = cor;
  for (let i = 0; i < 12 && contraste(q) < 3.4; i++) q = mix(q, para, 0.12);
  return q;
};
export const tintas = (qual: Chao, cor: string, daPasta: string, noite: string, papel: string): Tintas => {
  const chao = qual === "escuro" ? noite : qual === "claro" ? papel : cor, escuro = luminance(chao) < 0.35, tinta = escuro ? "#ffffff" : "#14110e";
  // na cor da marca, o destaque é o branco (ou o preto): a marca sobre ela mesma some
  const viva = qual === "marca" ? tinta : legivel(cor, chao), base = qual === "marca" && daPasta === cor ? mix(cor, escuro ? "#ffffff" : "#000000", 0.55) : legivel(daPasta, chao);
  return {
    chao, escuro, tinta, apagada: alpha(tinta, 0.6), cor: viva, sobreCor: luminance(viva) > 0.36 ? "#14110e" : "#ffffff", placa: mix(chao, tinta, escuro ? 0.11 : 0.06),
    pasta: { luz: mix(base, "#ffffff", 0.2), meio: base, sombra: mix(base, "#000000", 0.1), tras: mix(base, "#000000", 0.24), risco: mix(base, "#000000", 0.3), simbolo: mix(base, "#000000", 0.42) },
  };
};

export const Em: React.FC<{ x: number; y: number; w?: number; h?: number; z?: number; o?: number; t?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, w = 0, h = 0, z, o, t, style, children }) =>
  o !== undefined && o <= 0.002 ? null : <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: z, opacity: o, transform: t, ...style }}>{children}</div>;

/** Borrão numa direção só (px), para o que passa depressa. */
export const Borrao: React.FC<{ id: string; x?: number; y?: number }> = ({ id, x = 0, y = 0 }) => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden><filter id={id} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} /></filter></svg>
);

// ---------- a pasta ----------
/** `w`: a largura da frente; `cheia` (0 a 1) estufa os lados; `abre` (0 a 1) deita a frente; `brilho`: a luz em volta. O pé fica em (x, pe). */
export const Pasta: React.FC<{ id: string; x: number; pe: number; w: number; h?: number; cheia?: number; abre?: number; brilho?: number; o?: number; z?: number; tintas: Tintas; simbolo?: string; children?: React.ReactNode }> = ({ id, x, pe, w, h = w * 0.76, cheia: f = 0, abre = 0, brilho = 0, o = 1, z, tintas, simbolo, children }) => {
  if (o <= 0.002 || w < 1) return null;
  const p = tintas.pasta, u = w / 396, r = 16 * u, topo = -h, meia = w / 2, baixo = meia * (1 - 0.115 * f), boj = 14 * u * f, larg = meia * (1 - 0.165 * f), y0 = topo + 46 * u - f * 2 * u + abre * h * 0.3, ax = meia * (1 + abre * 0.04), aba = larg * 0.62;
  const frente = `M${-ax + r} ${y0} Q0 ${y0 - 26 * u * f} ${ax - r} ${y0} Q${ax} ${y0} ${ax + boj * 0.4} ${y0 + r + 6 * f * u} Q${ax * (1 + 0.035 * f)} ${y0 * 0.4} ${baixo} ${-r} Q${baixo - 2} 0 ${baixo - r} 0 Q0 ${18 * u * f} ${-baixo + r} 0 Q${-baixo + 2} 0 ${-baixo} ${-r} Q${-ax * (1 + 0.035 * f)} ${y0 * 0.4} ${-ax - boj * 0.4} ${y0 + r + 6 * f * u} Q${-ax} ${y0} ${-ax + r} ${y0}Z`;
  const tras = `M${-larg} ${topo + r} Q${-larg} ${topo} ${-larg + r} ${topo} H${-aba + 30 * u} q${12 * u} 0 ${20 * u} ${10 * u} l${14 * u} ${15 * u} q${7 * u} ${7 * u} ${18 * u} ${7 * u} H${larg - r} Q${larg} ${topo + 32 * u} ${larg} ${topo + 32 * u + r} V${-r * 2} H${-larg}Z`;
  const folha = (k: React.ReactNode, zi: number, filter?: string) => <svg viewBox={`${-w} ${-h * 2} ${w * 2} ${h * 2.6}`} width={w * 2} height={h * 2.6} style={{ position: "absolute", left: -w, top: -h * 2, overflow: "visible", zIndex: zi, filter }}>{k}</svg>;
  const s = 96 * u * (1 + 0.25 * f);
  return (
    <div style={{ position: "absolute", left: x, top: pe, width: 0, height: 0, opacity: o, zIndex: z }}>
      {brilho > 0 && folha(<g fill={p.meio} stroke={p.meio} strokeWidth={14 * u}><path d={tras} /><path d={frente} /></g>, 0, `blur(${(28 * u).toFixed(1)}px) opacity(${brilho.toFixed(3)})`)}
      {folha(<><defs><linearGradient id={`${id}t`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={p.luz} /><stop offset=".3" stopColor={p.sombra} /><stop offset="1" stopColor={p.tras} /></linearGradient></defs><path d={tras} fill={`url(#${id}t)`} /></>, 1)}
      <div style={{ position: "absolute", zIndex: 2 }}>{children}</div>
      {folha(
        <>
          <defs>
            <linearGradient id={`${id}f`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={p.luz} /><stop offset=".14" stopColor={p.meio} /><stop offset=".84" stopColor={p.meio} /><stop offset="1" stopColor={p.sombra} /></linearGradient>
            <radialGradient id={`${id}b`} cx=".5" cy=".18" r=".75"><stop offset="0" stopColor="#fff" stopOpacity={0.05 + 0.2 * f} /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          </defs>
          <path d={frente} fill={`url(#${id}f)`} /><path d={frente} fill={`url(#${id}b)`} /><path d={frente} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth={2 * u} />
          {[7, 14, 21].map(k => <path key={k} d={`M${-baixo + 4 * u} ${-k * u} Q0 ${-k * u + 18 * u * f} ${baixo - 4 * u} ${-k * u}`} stroke={p.risco} strokeOpacity=".5" strokeWidth={1.6 * u} fill="none" />)}
        </>, 3)}
      {simbolo && <div style={{ position: "absolute", zIndex: 4, left: -s / 2, top: y0 / 2 - s / 2 }}><Icone nome={simbolo} tamanho={s} cor={p.simbolo} traco={2.2} /></div>}
    </div>
  );
};

/** Uma palavra curta numa placa, no maior corpo que cabe sem ser medida: por letras. */
const corpoDe = (texto: string, w: number, max: number) => Math.min(max, (w * 1.55) / Math.max(4, ...texto.split(/\s+/).map(p => p.length), texto.length * 0.52));

/** O item numa placa: a imagem ou o vídeo dele; sem nenhum, o ícone e a palavra nas cores da marca. */
export const Placa: React.FC<{ item: Item; n: number; w: number; h: number; de: number; ate: number; tintas: Tintas; pilha: string; parado?: boolean; raio?: number; borda?: string; nua?: boolean; style?: React.CSSProperties }> = ({ item, n, w, h, de, ate, tintas, pilha, parado, raio = 0.05, borda, nua, style }) => {
  const cheiaDeCor = n % 3 === 1, fundo = cheiaDeCor ? tintas.pasta.meio : n % 3 === 2 ? mix(tintas.placa, tintas.pasta.meio, 0.22) : tintas.placa, letra = luminance(fundo) > 0.36 ? "#14110e" : "#ffffff", r = Math.min(w, h) * raio * 2;
  const corpo = item.texto ? corpoDe(item.texto, w * 0.82, h * (item.icone ? 0.17 : 0.24)) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: r, overflow: "hidden", background: fundo, ...style }}>
      {item.midia ? <MidiaDoCartao midia={item.midia} de={de} ate={ate} parado={parado} n={n} cauda={false} /> : (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: h * 0.07, padding: "0 7%", boxSizing: "border-box", color: letra }}>
          {item.icone && <Icone nome={item.icone} tamanho={h * (item.texto && !nua ? 0.32 : 0.46)} cor={cheiaDeCor ? letra : n % 3 === 0 ? tintas.cor : letra} traco={1.9} />}
          {item.texto && !(nua && item.icone) && <div style={{ fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1.06, letterSpacing: -corpo * 0.025, textAlign: "center", textWrap: "balance" }}>{item.texto}</div>}
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, borderRadius: r, boxShadow: `inset 0 0 0 ${Math.max(1, Math.min(w, h) * 0.008)}px ${borda ?? alpha(tintas.tinta, 0.2)}` }} />
    </div>
  );
};

/** Uma ficha miúda, das que aparecem na boca da pasta. */
const Ficha: React.FC<{ item: Item; n: number; u: number; tintas: Tintas; pilha: string; de: number; ate: number }> = ({ item, n, u, tintas, pilha, de, ate }) => {
  if (item.midia) return <div style={{ position: "relative", width: 118 * u, height: 78 * u }}><Placa item={item} n={0} w={118 * u} h={78 * u} de={de} ate={ate} parado tintas={tintas} pilha={pilha} raio={0.06} borda={alpha("#ffffff", 0.4)} /></div>;
  const curto = item.texto && item.texto.length <= 12 ? item.texto : null, comIcone = !!item.icone && (n % 2 === 0 || !curto);
  const fundo = ["#ffffff", mix(tintas.pasta.meio, "#ffffff", 0.78), tintas.escuro ? "#26221f" : "#2b2622"][n % 3]!, letra = n % 3 === 2 ? "#ffffff" : "#1b1714";
  return (
    <div style={{ background: fundo, color: letra, borderRadius: 11 * u, padding: comIcone ? `${13 * u}px` : `${11 * u}px ${17 * u}px`, boxShadow: `0 ${4 * u}px ${12 * u}px rgba(0,0,0,.22)`, whiteSpace: "nowrap", fontFamily: pilha, fontWeight: 800, fontSize: 24 * u, lineHeight: 1.1 }}>
      {comIcone ? <Icone nome={item.icone!} tamanho={48 * u} cor={n % 3 === 0 ? tintas.pasta.sombra : letra} traco={2} /> : curto ?? <div>{[74, 74, 46].map((l, i) => <div key={i} style={{ width: l * u, height: 7 * u, borderRadius: 4 * u, margin: `${5 * u}px 0`, background: alpha(letra, i ? 0.28 : 0.7) }} />)}</div>}
    </div>
  );
};

/** O leque na boca: as fichas do que já caiu. `caiu(k)`: há quantos segundos o item k caiu (negativo: ainda não). `sobe` (0 a 1): o quanto a pasta cheia as empurra. */
export const Boca: React.FC<{ itens: Item[]; caiu: (k: number) => number; w: number; h: number; sobe: number; tintas: Tintas; pilha: string; de: number; ate: number }> = ({ itens, caiu, w, h, sobe, tintas, pilha, de, ate }) => {
  const u = w / 560;
  if (!itens.length) return null;
  return (
    <>
      {Array.from({ length: BOCA }, (_, j) => {
        const k = daBoca(j, itens.length), x = pr(caiu(k) - 0.03 * (j % 4), 0, 0.42);
        if (x <= 0) return null;
        const fila = j < 8 ? 0 : j < 16 ? 1 : 2, c = (j % 8) / 7 - 0.5, passa = 1 + 0.14 * Math.sin(Math.PI * x);
        const px = c * (400 - (2 - fila) * 46) * u, alto = -h + vai([26, 34, 44][fila]!, 26 - [104, 58, 10][fila]!, sobe) * u + c * c * 170 * u * vai(0.35, 1, sobe), py = vai(-h * 0.45, alto, sai(x)) - (passa - 1) * 90 * u;
        return <div key={j} style={{ position: "absolute", left: px, top: py, zIndex: fila, transform: `translate(-50%,-50%) rotate(${(c * (34 - fila * 4) + (acaso(j) - 0.5) * 7).toFixed(2)}deg)` }}><Ficha item={itens[k]!} n={j + k} u={Math.max(0.5, u)} tintas={tintas} pilha={pilha} de={de} ate={ate} /></div>;
      })}
    </>
  );
};

// ---------- letra e número ----------
/** Um texto que cai no lugar, palavra por palavra ou letra por letra. */
export const Cai: React.FC<{ texto: string; s: number; em: number; passo?: number; dura?: number; de?: number; por?: "palavra" | "letra"; style?: React.CSSProperties }> = ({ texto, s, em, passo = 0.05, dura = 0.3, de = 50, por = "palavra", style }) => (
  <div style={{ whiteSpace: "pre-wrap", textAlign: "center", ...style }}>
    {(por === "letra" ? [...texto] : texto.split(/(?<= )/)).map((p, i) => {
      const x = pr(s, em + i * passo, em + i * passo + dura), e = sai(x);
      return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: Math.min(1, x * 2.2), transform: x < 1 ? `translateY(${((1 - e) * de).toFixed(2)}px)` : undefined, filter: x > 0 && x < 1 ? `blur(${((1 - e) * 8).toFixed(2)}px)` : undefined }}>{p}</span>;
    })}
  </div>
);

/** O número que corre: cada algarismo rola até o dele e para, da esquerda para a direita. O resto do texto não se mexe. */
export const Corre: React.FC<{ id: string; numero: string; s: number; dura: number; corpo: number; cor: string; pilha: string }> = ({ id, numero, s, dura, corpo, cor, pilha }) => {
  const { antes, meio, depois } = lerNumero(numero), casas = [...meio].filter(ch => /\d/.test(ch)).length;
  let k = -1;
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1, color: cor, letterSpacing: -corpo * 0.03, whiteSpace: "pre", fontVariantNumeric: "tabular-nums" }}>
      <span>{antes}</span>
      {[...meio].map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i}>{ch}</span>;
        k++;
        const p = rolo(s, +ch, k, casas, dura), v = Math.abs(rolo(s + 0.017, +ch, k, casas, dura) - rolo(s - 0.017, +ch, k, casas, dura)) * corpo, b = Math.floor(p), fr = p - b, d = (n: number) => ((n % 10) + 10) % 10;
        // parado é texto comum: a mesma letra, no mesmo lugar, sem a janela do rolo
        if (fr < 0.001 && v < 0.5) return <span key={i}>{ch}</span>;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block" }}>
            <span style={{ visibility: "hidden" }}>{ch}</span>
            <span style={{ position: "absolute", left: "-10%", right: "-10%", top: 0, height: "100%", overflow: "hidden", WebkitMaskImage: "linear-gradient(transparent,#000 16%,#000 84%,transparent)" }}>
              {v > 2 && <Borrao id={`${id}${i}`} y={Math.min(14, v * 0.1)} />}
              <span style={{ position: "absolute", inset: 0, filter: v > 2 ? `url(#${id}${i})` : undefined }}>{[0, 1].map(z => <span key={z} style={{ position: "absolute", left: 0, right: 0, top: (z - fr) * corpo, textAlign: "center" }}>{d(b + z)}</span>)}</span>
            </span>
          </span>
        );
      })}
      <span>{depois}</span>
    </div>
  );
};

export const Certo: React.FC<{ r: number; x: number; tintas: Tintas }> = ({ r, x, tintas }) => (
  <svg width={r * 2} height={r * 2} viewBox="0 0 100 100" style={{ display: "block" }}><circle cx="50" cy="50" r="50" fill={tintas.cor} /><path d="M28 52L44 67L73 36" fill="none" stroke={tintas.sobreCor} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - x} opacity={x > 0.02 ? 1 : 0} /></svg>
);
export const Xis: React.FC<{ r: number; s: number }> = ({ r, s }) => (
  <svg width={r * 2} height={r * 2} viewBox="0 0 100 100" style={{ position: "absolute", right: r * 0.35, top: r * 0.35, transform: `scale(${mola(s).toFixed(3)})` }}><circle cx="50" cy="50" r="50" fill="#e5484d" /><path d="M32 32L68 68M68 32L32 68" stroke="#fff" strokeWidth="12" strokeLinecap="round" /></svg>
);
export const Cursor: React.FC<{ x: number; y: number; u: number; aperta?: number; o?: number }> = ({ x, y, u, aperta = 0, o = 1 }) => o <= 0.002 ? null : (
  <svg width={58 * u} height={78 * u} viewBox="0 0 28 38" style={{ position: "absolute", left: x, top: y, opacity: o, zIndex: 60, transformOrigin: "0 0", transform: `scale(${(1 - 0.14 * aperta).toFixed(3)})`, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.45))" }}><path d="M2 2V29L8.6 23L13 33.5L18 31.4L13.6 21.2H22.5Z" fill="#0b0b0b" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" /></svg>
);
/** O aperto do cursor em `em`: desce em 0,07 s e solta. */
export const aperto = (s: number, em: number) => suave(pr(s, em - 0.07, em)) - suave(pr(s, em, em + 0.12));
