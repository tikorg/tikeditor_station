import React from "react";
import { Img } from "remotion";
import { Icone } from "../icones";
import { mix } from "../../theme";
import { caber, Linhas } from "../letreiro";

/* As peças da marca, desenhadas com a cor, a letra e a logo dela: cabem em qualquer retângulo. A foto do cliente entra em "foto". */

export type Peca = { em?: number; tipo?: string; texto?: string; linha?: string; imagem?: string; icone?: string };
export type Marca = {
  nome: string;
  logo?: string;
  /** o símbolo que se repete: um ícone da biblioteca */
  icone: string;
  pilha: string;
  /** do escuro ao claro: quatro tons da cor da marca */
  tons: [string, string, string, string];
  arquivo: (a: string) => string;
};

const cheio: React.CSSProperties = { position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", boxSizing: "border-box" };

/** A logo (sempre sobre claro) ou, sem ela, o símbolo e o nome escritos. */
export const LogoOuNome: React.FC<{ m: Marca; l: number; a: number; cor: string }> = ({ m, l, a, cor }) => {
  if (m.logo) return <Img src={m.logo} style={{ maxWidth: l, maxHeight: a, objectFit: "contain" }} />;
  const b = caber(m.nome, m.pilha, l, 2, a * 0.5, 12);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: a * 0.05, fontFamily: m.pilha, fontSize: b.corpo, fontWeight: 800, lineHeight: 1.02, letterSpacing: "-0.03em", textAlign: "center" }}>
      <Icone nome={m.icone} tamanho={a * 0.36} cor={cor} traco={1.7} />
      <div><Linhas bloco={b} tinta={cor} forte={cor} /></div>
    </div>
  );
};

/** O que enche a parede depois das peças do pedido, nunca duas iguais lado a lado. */
export const DA_CASA = ["cores", "padrao", "cartao", "recorte", "letra", "simbolo", "logo_escura", "ondas"] as const;

export const UmaPeca: React.FC<{ m: Marca; p: Peca; l: number; a: number }> = ({ m, p, l, a }) => {
  const [noite, forte, media, clara] = m.tons;
  const s = Math.min(l, a);
  const tipo = p.imagem && !p.tipo ? "foto" : (p.tipo ?? "logo");
  if (tipo === "foto" && p.imagem) return <Img src={m.arquivo(p.imagem)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />;
  if (tipo === "cores") return <div style={cheio}>{m.tons.map((c, i) => <div key={c + i} style={{ flex: 4 - i * 0.8, width: "100%", background: c }} />)}</div>;
  if (tipo === "letra")
    return (
      <div style={{ ...cheio, background: "#fbfaf6", alignItems: "flex-start", padding: "0 12%", color: noite, fontFamily: m.pilha }}>
        <div style={{ fontSize: s * 0.46, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.04em" }}>Aa</div>
        <div style={{ fontSize: s * 0.075, fontWeight: 600, marginTop: s * 0.05, color: forte }}>ABCDEFG 0123</div>
      </div>
    );
  if (tipo === "padrao") {
    const [nc, nl] = [Math.max(3, Math.round((l / s) * 4)), Math.max(3, Math.round((a / s) * 4))];
    return (
      <div style={{ ...cheio, background: forte }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${nc}, 1fr)`, gap: s * 0.085 }}>
          {Array.from({ length: nc * nl }, (_, i) => <Icone key={i} nome={m.icone} tamanho={s * 0.15} cor={(i + Math.floor(i / nc)) % 2 ? clara : media} traco={1.8} style={{ transform: `rotate(${(i % 4) * 90}deg)` }} />)}
        </div>
      </div>
    );
  }
  if (tipo === "cartao")
    return (
      <div style={{ ...cheio, background: media }}>
        {[0, 1].map(i => (
          <div key={i} style={{ position: "absolute", width: s * 0.74, height: s * 0.43, left: `calc(50% - ${s * (i ? 0.44 : 0.3)}px)`, top: `calc(50% - ${s * (i ? 0.08 : 0.32)}px)`, transform: `rotate(${i ? -7 : -14}deg)`, background: i ? "#fffdf8" : noite, borderRadius: s * 0.02, boxShadow: "0 14px 26px rgba(0,0,0,.24)", display: "grid", placeItems: "center" }}>
            {i === 1 ? <LogoOuNome m={m} l={s * 0.5} a={s * 0.24} cor={noite} /> : <Icone nome={m.icone} tamanho={s * 0.16} cor={clara} />}
          </div>
        ))}
      </div>
    );
  if (tipo === "recorte")
    return <div style={{ ...cheio, background: clara }}><Icone nome={m.icone} tamanho={s * 1.35} cor={forte} traco={1.1} style={{ transform: `translate(${s * 0.24}px, ${s * 0.2}px) rotate(-12deg)` }} /></div>;
  if (tipo === "ondas")
    return <div style={{ ...cheio, background: noite }}>{[1.7, 1.32, 0.94, 0.56].map((q, i) => <div key={q} style={{ position: "absolute", left: -s * q * 0.5, bottom: -s * q * 0.5, width: s * q, height: s * q, borderRadius: "50%", background: [mix(noite, forte, 0.4), forte, media, clara][i] }} />)}</div>;
  if (tipo === "simbolo")
    return <div style={{ ...cheio, background: `radial-gradient(circle at 34% 26%, ${media}, ${forte} 70%)` }}><Icone nome={p.icone ?? m.icone} tamanho={s * 0.5} cor="#ffffff" traco={1.4} /></div>;
  if (tipo === "frase" || tipo === "numero") {
    const num = tipo === "numero";
    const b = caber(p.texto ?? m.nome, m.pilha, l * 0.8, num ? 1 : 4, s * (num ? 0.5 : 0.17), 12);
    return (
      <div style={{ ...cheio, background: num ? noite : clara, color: num ? "#ffffff" : noite, fontFamily: m.pilha, textAlign: "center", gap: s * 0.04 }}>
        {!num && <div style={{ width: s * 0.09, height: s * 0.09, borderRadius: "50%", background: forte }} />}
        <div style={{ fontSize: b.corpo, fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}><Linhas bloco={b} tinta={num ? "#ffffff" : noite} forte={num ? media : forte} /></div>
        {p.linha && <div style={{ fontSize: s * 0.066, fontWeight: 600, opacity: 0.75, padding: "0 8%" }}>{p.linha}</div>}
      </div>
    );
  }
  // "logo" (sobre claro) e "logo_escura" (o nome sobre o escuro; uma logo em imagem fica num papel claro)
  const escura = tipo === "logo_escura" && !m.logo;
  return <div style={{ ...cheio, background: escura ? noite : "#fffdf8" }}><LogoOuNome m={m} l={l * 0.66} a={a * 0.5} cor={escura ? clara : noite} /></div>;
};
