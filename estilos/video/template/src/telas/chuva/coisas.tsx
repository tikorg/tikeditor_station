import { fonts, mix } from "../../theme";

/* O QUE CHOVE (2026-12-10): os desenhos próprios da chuva, cada um um <symbol> desenhado UMA vez por cartão
   (`Simbolos`) e usado por todas as peças que caem (`<use>`): 40 notas não repetem 40 degradês. Uma nota genérica
   (verde, de nenhum país: sem rosto, sem brasão, sem nome de banco), uma moeda dourada, um comprimido, uma cápsula
   na cor da marca e um confete nas cores da marca. Os desenhos dos adesivos (estrela, coração, brilho…) e a imagem
   do cliente vêm de fora (index.tsx). */

export const COISAS_PROPRIAS = ["nota", "moeda", "comprimido", "capsula", "confete"] as const;
export type CoisaPropria = (typeof COISAS_PROPRIAS)[number];

/** A caixa de cada desenho (largura × altura do viewBox): a peça que cai guarda a proporção. */
export const CAIXA: Record<CoisaPropria, [number, number]> = {
  nota: [220, 100],
  moeda: [100, 100],
  comprimido: [100, 100],
  capsula: [160, 64],
  confete: [40, 16],
};

/** O canto de cada desenho, para a luz que muda quando a peça vira (`Face`): o mesmo contorno, em CSS. */
export const CANTO: Record<CoisaPropria, string> = { nota: "2.3% / 5%", moeda: "50%", comprimido: "50%", capsula: "999px", confete: "15%" };

/** Vira de costas enquanto cai (uma folha, um disco fino) ou só inclina (um sólido: a cápsula e o comprimido, de
    lado, viravam um risco fino na prova do dia 10). */
export const VIRA: Record<CoisaPropria, boolean> = { nota: true, moeda: true, comprimido: false, capsula: false, confete: true };

/** Cai pesado (acelera, gira rápido, quase não balança) ou leve (plana, balança de um lado para o outro). */
export const PESADA: Record<CoisaPropria, boolean> = { nota: false, moeda: true, comprimido: true, capsula: true, confete: false };

const nota = (p: string) => (
  <symbol id={`${p}nota`} viewBox="0 0 220 100">
    <defs>
      <linearGradient id={`${p}nc`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#b9e2c0" />
        <stop offset="0.55" stopColor="#86c494" />
        <stop offset="1" stopColor="#5d9f70" />
      </linearGradient>
      <pattern id={`${p}nh`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#2f6b45" strokeWidth="1" opacity="0.13" />
      </pattern>
      <linearGradient id={`${p}nb`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.32" />
        <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="218" height="98" rx="5" fill={`url(#${p}nc)`} stroke="#3d7a52" strokeWidth="1.6" />
    <rect x="1" y="1" width="218" height="98" rx="5" fill={`url(#${p}nh)`} />
    <rect x="8" y="8" width="204" height="84" rx="3" fill="none" stroke="#2f6b45" strokeWidth="1.3" opacity="0.55" />
    <rect x="12" y="12" width="196" height="76" rx="2" fill="none" stroke="#2f6b45" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.4" />
    {/* o fio de segurança */}
    <rect x="128" y="8" width="7" height="84" fill="#3f8558" opacity="0.35" />
    {/* o medalhão: uma flor de oito pétalas, nunca um rosto */}
    <ellipse cx="66" cy="50" rx="27" ry="31" fill="#e3f3e6" stroke="#3d7a52" strokeWidth="1.6" />
    <ellipse cx="66" cy="50" rx="21" ry="25" fill="none" stroke="#3d7a52" strokeWidth="0.9" opacity="0.6" />
    <g fill="#7db98c" stroke="#2f6b45" strokeWidth="0.9">
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cx="66" cy="38.5" rx="4.6" ry="10" transform={`rotate(${i * 45} 66 50)`} />
      ))}
    </g>
    <circle cx="66" cy="50" r="4.5" fill="#e3f3e6" stroke="#2f6b45" strokeWidth="1.1" />
    {/* a roseta */}
    <g opacity="0.5" stroke="#2f6b45" fill="none">
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse key={i} cx="172" cy="50" rx="22" ry="8" strokeWidth="0.8" transform={`rotate(${i * 15} 172 50)`} />
      ))}
      <circle cx="172" cy="50" r="6" strokeWidth="1.2" />
    </g>
    <text x="18" y="29" fontFamily={fonts.display} fontWeight={800} fontSize="17" fill="#25573a">100</text>
    <text x="202" y="86" textAnchor="end" fontFamily={fonts.display} fontWeight={800} fontSize="17" fill="#25573a">100</text>
    <rect x="1" y="1" width="218" height="98" rx="5" fill={`url(#${p}nb)`} />
  </symbol>
);

const moeda = (p: string) => (
  <symbol id={`${p}moeda`} viewBox="0 0 100 100">
    <defs>
      <radialGradient id={`${p}mc`} cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#fff2a8" />
        <stop offset="0.45" stopColor="#f2c23a" />
        <stop offset="1" stopColor="#b8820f" />
      </radialGradient>
    </defs>
    <circle cx="50" cy="50" r="47" fill={`url(#${p}mc)`} stroke="#94650b" strokeWidth="3" />
    <circle cx="50" cy="50" r="37" fill="none" stroke="#c48d14" strokeWidth="2.4" />
    <path d="M50 27 L56.5 42 L72 43 L60 53 L64 69 L50 60.5 L36 69 L40 53 L28 43 L43.5 42 Z" fill="#e3ad25" stroke="#a5740d" strokeWidth="1.6" strokeLinejoin="round" />
    <ellipse cx="36" cy="30" rx="14" ry="7" fill="#ffffff" opacity="0.45" transform="rotate(-35 36 30)" />
  </symbol>
);

const comprimido = (p: string) => (
  <symbol id={`${p}comprimido`} viewBox="0 0 100 100">
    <defs>
      <radialGradient id={`${p}cc`} cx="0.38" cy="0.34" r="0.8">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.7" stopColor="#eef2f5" />
        <stop offset="1" stopColor="#cdd6de" />
      </radialGradient>
    </defs>
    <circle cx="50" cy="50" r="46" fill={`url(#${p}cc)`} stroke="#b9c3cc" strokeWidth="2" />
    <path d="M15 50 H85" stroke="#b3bec8" strokeWidth="3.4" strokeLinecap="round" />
    <ellipse cx="36" cy="30" rx="13" ry="6" fill="#ffffff" opacity="0.8" transform="rotate(-30 36 30)" />
  </symbol>
);

const capsula = (p: string, cor: string) => (
  <symbol id={`${p}capsula`} viewBox="0 0 160 64">
    <defs>
      <linearGradient id={`${p}ka`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={mix(cor, "#ffffff", 0.35)} />
        <stop offset="0.5" stopColor={cor} />
        <stop offset="1" stopColor={mix(cor, "#000000", 0.35)} />
      </linearGradient>
      <linearGradient id={`${p}kb`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.55" stopColor="#eef1f4" />
        <stop offset="1" stopColor="#c6cdd4" />
      </linearGradient>
    </defs>
    <path d="M32 2 H80 V62 H32 A30 30 0 0 1 32 2 Z" fill={`url(#${p}ka)`} />
    <path d="M80 2 H128 A30 30 0 0 1 128 62 H80 Z" fill={`url(#${p}kb)`} />
    <rect x="2" y="2" width="156" height="60" rx="30" fill="none" stroke={mix(cor, "#000000", 0.45)} strokeWidth="2" opacity="0.5" />
    <rect x="22" y="12" width="110" height="9" rx="4.5" fill="#ffffff" opacity="0.5" />
  </symbol>
);

const confete = (p: string, cor: string) => (
  <symbol id={`${p}confete-${cor.replace("#", "")}`} viewBox="0 0 40 16">
    <rect x="1" y="1" width="38" height="14" rx="2.5" fill={cor} />
    <rect x="1" y="1" width="38" height="5" rx="2.5" fill="#ffffff" opacity="0.28" />
  </symbol>
);

/** Os símbolos de UM cartão (o prefixo é dele): só o desenho que chove, e os confetes em cada cor. */
export const Simbolos: React.FC<{ prefixo: string; coisa: CoisaPropria; cor: string; cores: string[] }> = ({ prefixo, coisa, cor, cores }) => (
  <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
    {coisa === "nota" && nota(prefixo)}
    {coisa === "moeda" && moeda(prefixo)}
    {coisa === "comprimido" && comprimido(prefixo)}
    {coisa === "capsula" && capsula(prefixo, cor)}
    {coisa === "confete" && cores.map(k => <g key={k}>{confete(prefixo, k)}</g>)}
  </svg>
);

/** Uma peça que cai: o símbolo no tamanho dela (os dois lados iguais: quando ela vira, aparece o mesmo desenho). */
export const UsaSimbolo: React.FC<{ prefixo: string; coisa: CoisaPropria; cor?: string; largura: number }> = ({ prefixo, coisa, cor, largura }) => {
  const [w, h] = CAIXA[coisa];
  const id = coisa === "confete" ? `${prefixo}confete-${(cor ?? "#ffffff").replace("#", "")}` : `${prefixo}${coisa}`;
  return (
    <svg width={largura} height={(largura * h) / w} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      <use href={`#${id}`} />
    </svg>
  );
};
