import { useCurrentFrame } from "remotion";
import { F, SPRINGS, spr } from "../../take";
import { c, fonts, FPS, shadow } from "../../theme";
import { Lugar, Pedaco, useEscala, type TelaBase } from "../base";

export type BuscaProps = TelaBase & {
  /** o que é digitado na barra ("citrato de clomifeno") */
  texto: string;
  /** as sugestões que caem embaixo (2 a 4), cada uma começando pelo que foi digitado (opcional) */
  sugestoes?: string[];
  /** quanto tempo leva para digitar, em segundos (padrão 1,2) */
  digitar?: number;
};

/** Quando começa a digitar, depois que a barra entra (s). */
const ESPERA = 0.25;

const Lupa: React.FC<{ t: number; cor: string }> = ({ t, cor }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" style={{ flex: "none" }}>
    <circle cx="10.5" cy="10.5" r="6.2" fill="none" stroke={cor} strokeWidth="2.3" />
    <path d="M15.2 15.2L20 20" stroke={cor} strokeWidth="2.3" strokeLinecap="round" />
  </svg>
);

/** Uma barra de busca que digita o termo e mostra as sugestões: "o que as pessoas procuram", o nome de algo. */
export const Busca: React.FC<BuscaProps> = ({ em, ate, lado = "esquerda", texto, sugestoes = [], digitar = 1.2 }) => {
  const frame = useCurrentFrame();
  const s = useEscala();
  const t = frame / FPS;
  const fim = em + ESPERA + digitar;
  const letras = Math.max(0, Math.min(texto.length, Math.floor(((t - em - ESPERA) / digitar) * texto.length + 0.0001)));
  const cursor = t < fim + 1 && Math.floor((t - em) * 2.2) % 2 === 0;
  const tinta = "#1f1f24";
  const cinza = "#70757a";
  return (
    <Lugar em={em} ate={ate} lado={lado} largura={620}>
      <div style={{ background: "#ffffff", borderRadius: s(30), boxShadow: shadow, overflow: "hidden", border: `${s(2)}px solid ${c.accent}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: s(16), padding: `${s(18)}px ${s(26)}px` }}>
          <Lupa t={s(30)} cor={cinza} />
          <Pedaco id="texto" style={{ minWidth: 0 }}>
            <div style={{ fontFamily: fonts.text, fontWeight: 500, fontSize: s(30), lineHeight: 1.2, color: tinta, whiteSpace: "nowrap", overflow: "hidden" }}>
              {texto.slice(0, letras)}
              <span style={{ display: "inline-block", width: s(3), height: s(32), marginLeft: s(2), verticalAlign: "middle", background: cursor ? c.accent : "transparent" }} />
            </div>
          </Pedaco>
        </div>
        {sugestoes.slice(0, 4).map((sugestao, i) => {
          const at = fim + 0.15 + i * 0.12;
          if (t < at) return null;
          const e = spr(frame, F(at), SPRINGS.soft);
          const comeca = sugestao.toLowerCase().startsWith(texto.toLowerCase());
          return (
            <Pedaco key={i} id={`sugestoes.${i}`} em={at}>
            <div style={{ display: "flex", alignItems: "center", gap: s(16), padding: `${s(12)}px ${s(26)}px`, borderTop: i === 0 ? `1px solid #e3e3e8` : "none", opacity: Math.min(1, e * 1.6), transform: `translateY(${(1 - e) * -s(10)}px)` }}>
              <Lupa t={s(24)} cor={cinza} />
              <div style={{ fontFamily: fonts.text, fontSize: s(27), lineHeight: 1.2, color: tinta, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {comeca ? (
                  <>
                    <span style={{ fontWeight: 400 }}>{sugestao.slice(0, texto.length)}</span>
                    <span style={{ fontWeight: 750 }}>{sugestao.slice(texto.length)}</span>
                  </>
                ) : (
                  <span style={{ fontWeight: 600 }}>{sugestao}</span>
                )}
              </div>
            </div>
            </Pedaco>
          );
        })}
      </div>
    </Lugar>
  );
};
