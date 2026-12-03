import { Icone as Desenho } from "../../icones";
import { ou, sombra } from "../jeito";
import { alpha, mix } from "../paleta";

/* The icons of the scene's pieces are the library's (src/telas/icones.json: one table for every
   screen and slide). Any id of that table works as `icone`. */

export type Icone = string;

/** One icon of the library, white strokes by default. */
export const Simbolo: React.FC<{ tipo: Icone; tamanho: number; cor?: string; traco?: number }> = ({ tipo, tamanho, cor = "#fff", traco = 2.2 }) => <Desenho nome={tipo} tamanho={tamanho} cor={cor} traco={traco} />;

/** A coloured tile with an icon, lit from the top-left. */
export const Ladrilho: React.FC<{ tipo: Icone; cor: string; tamanho?: number }> = ({ tipo, cor, tamanho = 84 }) => (
  <div style={{ width: tamanho, height: tamanho, borderRadius: tamanho * 0.26, background: ou(`linear-gradient(155deg, ${mix(cor, "#ffffff", 0.22)} 0%, ${cor} 50%, ${mix(cor, "#000000", 0.18)} 100%)`, cor), display: "flex", alignItems: "center", justifyContent: "center", boxShadow: sombra(`4px 8px 18px ${alpha(cor, 0.35)}`), flexShrink: 0 }}>
    <Simbolo tipo={tipo} tamanho={tamanho * 0.55} />
  </div>
);
