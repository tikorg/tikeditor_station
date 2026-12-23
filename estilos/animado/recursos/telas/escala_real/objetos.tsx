import React from "react";

/* OS DESENHOS DA ESCALA. Cada um cabe numa caixa de 100 de altura: o pé em y = 0, o topo exatamente em y = -100 (é a
   altura que o número diz), o meio em x = 0. `w` é a largura ÷ altura de verdade. A luz vem sempre da esquerda.
   Falta um para o seu pedido? Escreva aqui embaixo do mesmo jeito, ou use a foto recortada em `imagem`. */

export type Objeto = { w: number; Desenho: React.FC<{ id: string }> };

const Tom: React.FC<{ id: string; cores: string[]; deitado?: boolean }> = ({ id, cores, deitado }) => (
  <linearGradient id={id} x1="0" y1="0" x2={deitado ? 1 : 0} y2={deitado ? 0 : 1}>
    {cores.map((cor, i) => <stop key={i} offset={i / (cores.length - 1)} stopColor={cor} />)}
  </linearGradient>
);
const fila = (n: number) => Array.from({ length: n }, (_, i) => i);

const Pessoa: Objeto = {
  w: 0.3,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#f0f1f6", "#c3c8dc"]} deitado /><Tom id={`${id}b`} cores={["#3f4d7c", "#26305a"]} deitado /></defs>
      <path d="M-13.4 -78.5C-15.6 -70 -16 -62 -14.6 -49" fill="none" stroke="#d9dcea" strokeWidth={5} strokeLinecap="round" />
      <path d="M13.2 -78.5C15.6 -70 16 -62 14.4 -49" fill="none" stroke="#aeb4cd" strokeWidth={5} strokeLinecap="round" />
      <circle cx={-14.4} cy={-46.6} r={2.7} fill="#d99a72" /><circle cx={14.2} cy={-46.6} r={2.7} fill="#c0835f" />
      <path d="M-9.6 -52L-8.6 -3.4L-2 -3.4L-0.4 -43L0.6 -43L2.4 -3.4L9 -3.4L9.8 -52Z" fill={`url(#${id}b)`} />
      <path d="M-10.4 0V-1.6C-10.4 -3.6 -8.6 -4.4 -6.4 -4.4H-1.8V0Z M2.2 0V-4.4H6.8C9 -4.4 11 -3.6 11 -1.6V0Z" fill="#f4f5f9" />
      <path d="M-3 -88H3.2V-81H-3Z" fill="#c98a64" />
      <path d="M-14.6 -77C-14 -81.6 -9 -83.6 -4 -84.2C-2 -82 2.2 -82 4.2 -84.2C9 -83.6 14 -81.6 14.6 -77L10.6 -72L10.4 -49.4H-10.2L-10.4 -72Z" fill={`url(#${id}a)`} />
      <ellipse cx={0} cy={-92} rx={5.3} ry={6.7} fill="#e2a47c" />
      <path d="M-5.8 -91C-7 -97 -4 -100 0.4 -100C5 -100 7 -96.6 5.8 -90.6C5 -93 4.4 -94.4 3 -95.2C0.6 -94.2 -2.8 -94.4 -4.4 -95C-5.2 -94 -5.6 -92.6 -5.8 -91Z" fill="#2b1d1a" />
    </g>
  ),
};

const Casa: Objeto = {
  w: 1.42,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#fbeedd", "#e7c9a8"]} deitado /><Tom id={`${id}b`} cores={["#c9573f", "#8c3329"]} deitado /></defs>
      <path d="M30 -96H43V-60H30Z" fill="#a8654f" /><path d="M28 -100H45V-94H28Z" fill="#8a4c3c" />
      <path d="M-58 0V-52H58V0Z" fill={`url(#${id}a)`} />
      <path d="M-71 -50L-40 -92H40L71 -50Z" fill={`url(#${id}b)`} />
      {fila(5).map(i => <path key={i} d={`M${-63.5 + i * 6.2} ${-58 - i * 8.4}H${63.5 - i * 6.2}`} stroke="#00000022" strokeWidth={1.2} />)}
      <path d="M-58 -50H58V-45H-58Z" fill="#00000022" />
      <path d="M-11 0V-36H11V0Z" fill="#5a3526" /><circle cx={6.5} cy={-17} r={1.5} fill="#f0c46a" />
      {[-46, 24].map(x => <g key={x}><rect x={x} y={-37} width={22} height={19} fill="#ffd98f" /><path d={`M${x + 11} -37V-18M${x} -27.5H${x + 22}`} stroke="#fff7e8" strokeWidth={2} /><rect x={x - 1.5} y={-18} width={25} height={2.6} fill="#fff7e8" /></g>)}
    </g>
  ),
};

const Arvore: Objeto = {
  w: 0.78,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#7a5138", "#4b2f22"]} deitado /></defs>
      <path d="M-5.4 0C-3.4 -14 -4 -28 -4 -46H4.4C4.4 -28 4 -12 6.4 0Z" fill={`url(#${id}a)`} />
      <path d="M0 -34L17 -52M0 -28L-16 -46" stroke="#5d3b29" strokeWidth={3} strokeLinecap="round" />
      <path d="M0 -100C13 -100 21 -93 23 -85C34 -82 39 -72 37 -62C38 -48 26 -40 15 -42C8 -36 -8 -36 -15 -42C-28 -39 -39 -48 -38 -60C-41 -72 -33 -82 -23 -84C-21 -93 -12 -100 0 -100Z" fill="#2f6b4a" />
      <path d="M-4 -97C-14 -95 -19 -89 -20 -81C-31 -79 -36 -70 -34 -60C-31 -51 -22 -48 -13 -50C-20 -62 -12 -74 -2 -76C-8 -84 -6 -92 -4 -97Z" fill="#5b9a5f" />
      <path d="M8 -90C16 -88 19 -82 19 -77C12 -76 6 -80 8 -90Z M22 -68C30 -68 33 -62 32 -56C26 -56 21 -60 22 -68Z" fill="#478653" />
    </g>
  ),
};

const Onibus: Objeto = {
  w: 3.5,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#ff8b5a", "#d9482f"]} /><Tom id={`${id}b`} cores={["#cfe6f5", "#6f97b8"]} /></defs>
      <path d="M-175 -14V-84C-175 -94 -168 -100 -158 -100H156C167 -100 172 -94 173 -84L175 -48V-14Z" fill={`url(#${id}a)`} />
      <path d="M-175 -30H175V-24H-175Z" fill="#fff3e4" />
      {fila(6).map(i => <rect key={i} x={-164 + i * 45} y={-86} width={39} height={33} rx={4} fill={`url(#${id}b)`} />)}
      <path d="M112 -86H160C164 -86 166 -83 166.5 -79L169 -53H112Z" fill={`url(#${id}b)`} />
      <rect x={72} y={-52} width={34} height={38} fill="#00000018" />
      <path d="M168 -22H176V-14H168Z" fill="#ffe3a6" />
      {[-112, 118].map(x => <g key={x}><circle cx={x} cy={-15} r={21} fill="#7f2a1e" /><circle cx={x} cy={-15} r={15} fill="#1d1f29" /><circle cx={x} cy={-15} r={7} fill="#aeb4c4" /></g>)}
    </g>
  ),
};

const Cristo: Objeto = {
  w: 0.74,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#f4ecdc", "#cbbfae", "#8f8579"]} deitado /><Tom id={`${id}b`} cores={["#a39a90", "#5e5753"]} deitado /></defs>
      {/* o pedestal: 8 dos 38 metros */}
      <path d="M-9.6 0L-8.2 -21H8.2L9.6 0Z" fill={`url(#${id}b)`} /><path d="M-9.4 -21H9.4V-19H-9.4Z" fill="#b9b0a4" />
      <path d="M-37 -85.4L-33 -86.6L-9 -88.4H9L33 -86.6L37 -85.4L36.6 -82.6L32 -82.4L30 -77.4C22 -74 14 -74 8 -72L8.6 -48L9.2 -21H-9.2L-8.6 -48L-8 -72C-14 -74 -22 -74 -30 -77.4L-32 -82.4L-36.6 -82.6Z" fill={`url(#${id}a)`} />
      <path d="M-3.6 -88L-1 -72L-5 -21M3.4 -88C3 -70 5.4 -50 4.4 -21M0.4 -70C-0.4 -50 1 -40 0 -21M-30 -78C-22 -80 -14 -80 -8 -78M30 -78C22 -80 14 -80 8 -78" fill="none" stroke="#6f665d" strokeOpacity={0.5} strokeWidth={0.9} />
      <path d="M-7.6 -62C-2 -58 4 -58 8 -61" fill="none" stroke="#6f665d" strokeOpacity={0.55} strokeWidth={1.1} />
      <path d="M-2 -90H2V-86.6H-2Z" fill="#b5aa9a" />
      <path d="M0 -100C2.9 -100 4 -98 4 -95.6C4 -93 4.6 -91 5 -88.4C3.8 -87 2.8 -87.4 2.4 -88.6L-2.4 -88.6C-2.8 -87.4 -3.8 -87 -5 -88.4C-4.6 -91 -4 -93 -4 -95.6C-4 -98 -2.9 -100 0 -100Z" fill="#c4b8a6" />
      <path d="M0 -98.6C2 -98.4 2.8 -97 2.7 -95L2.3 -91C1.8 -88.8 0.9 -87.4 0 -87.2C-0.9 -87.4 -1.8 -88.8 -2.3 -91L-2.7 -95C-2.8 -97 -2 -98.4 0 -98.6Z" fill="#f1e9da" />
      <path d="M-2.35 -92L-1.2 -91.6L0 -92L1.2 -91.6L2.35 -92L2.2 -90.6C1.7 -88.6 0.9 -87.2 0 -87C-0.9 -87.2 -1.7 -88.6 -2.2 -90.6Z" fill="#cfc3b1" />
      <path d="M-1.9 -95.3H-0.6M0.6 -95.3H1.9M-0.6 -90.9H0.6M0 -95L-0.3 -92.8H0.3" fill="none" stroke="#7d7367" strokeWidth={0.4} strokeLinecap="round" />
    </g>
  ),
};

const Piramide: Objeto = {
  w: 1.66,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#f6cf8a", "#d59a52"]} /><Tom id={`${id}b`} cores={["#a87348", "#6f4a33"]} /><clipPath id={`${id}c`}><path d="M0 -100L-83 0L-14 3Z" /></clipPath><clipPath id={`${id}d`}><path d="M0 -100L-14 3L83 0Z" /></clipPath></defs>
      <path d="M0 -100L-83 0L-14 3Z" fill={`url(#${id}a)`} /><path d="M0 -100L-14 3L83 0Z" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`} stroke="#8a5a2c" strokeOpacity={0.28} strokeWidth={0.5}>
        {fila(24).map(i => <path key={i} d={`M-90 ${-96 + i * 4.1}L0 ${-94.6 + i * 4.24}`} />)}
        {fila(70).map(i => { const y = -92 + (i % 23) * 4.1; return <path key={`v${i}`} d={`M${-78 + ((i * 29) % 74)} ${y}v4.1`} />; })}
      </g>
      <g clipPath={`url(#${id}d)`} stroke="#3f2618" strokeOpacity={0.25} strokeWidth={0.5}>{fila(24).map(i => <path key={i} d={`M-14 ${-94 + i * 4.24}L90 ${-96 + i * 4.1}`} />)}</g>
      <path d="M0 -100L-14 3" stroke="#ffe6b5" strokeWidth={0.7} />
    </g>
  ),
};

const PERNA = "M-19 0C-14.6 -7 -11.6 -14 -10 -17.3H-10.6V-19H-9.4C-7.4 -25 -6 -30.6 -5.2 -34.8H-6V-36.6H-4.6C-3 -48 -1.9 -66 -1.4 -83.6H-2.4V-86H-1.2L-0.5 -92L-0.16 -100H0.16L0.5 -92L1.2 -86H2.4V-83.6H1.4C1.9 -66 3 -48 4.6 -36.6H6V-34.8H5.2C6 -30.6 7.4 -25 9.4 -19H10.6V-17.3H10C11.6 -14 14.6 -7 19 0H11.4C10.6 -8.6 6 -12.8 0 -12.8C-6 -12.8 -10.6 -8.6 -11.4 0Z M-5.6 -19H5.6C4.4 -24.6 3.4 -30 2.7 -34.8H-2.7C-3.4 -30 -4.4 -24.6 -5.6 -19Z M-1.7 -36.6H1.7C1.1 -44 0.7 -52 0.4 -60H-0.4C-0.7 -52 -1.1 -44 -1.7 -36.6Z";
const Eiffel: Objeto = {
  w: 0.38,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#c58f68", "#8a5b43", "#51352e"]} deitado /><clipPath id={`${id}c`}><path d={PERNA} clipRule="evenodd" /></clipPath></defs>
      <path d={PERNA} fillRule="evenodd" fill={`url(#${id}a)`} />
      <g clipPath={`url(#${id}c)`} stroke="#2e1c1a" strokeOpacity={0.42} strokeWidth={0.32} fill="none">
        {fila(46).map(i => { const y = -i * 2; return <path key={i} d={`M-20 ${y}L20 ${y - 13}M20 ${y}L-20 ${y - 13}`} />; })}
      </g>
      <path d="M-11 -17.2H11V-19.2H-11ZM-6.3 -34.7H6.3V-36.7H-6.3ZM-2.4 -83.6H2.4V-86H-2.4Z" fill="#6d4636" /><path d="M-11 -19.2H11V-18.5H-11ZM-6.3 -36.7H6.3V-36H-6.3Z" fill="#e2ab80" />
    </g>
  ),
};

const TorreDeVidro: Objeto = {
  w: 0.17,
  Desenho: ({ id }) => (
    <g>
      <defs><clipPath id={`${id}d`}><path d="M-8.4 -10L-4.6 -77.6H4.6L8.4 -10Z" /></clipPath><Tom id={`${id}a`} cores={["#aab7e4", "#8f9fd2", "#e2a98c"]} /><Tom id={`${id}b`} cores={["#7f97cc", "#5b74b4", "#3c4a86"]} /><Tom id={`${id}c`} cores={["#4a5f9f", "#2c3870"]} /></defs>
      <path d="M-0.35 -80L-0.12 -100H0.12L0.35 -80Z" fill="#f3f4fb" /><path d="M-1.3 -80.6H1.3V-79H-1.3Z" fill="#c9cfe8" />
      <path d="M-8.4 -10L-4.6 -77.6L0 -10Z" fill={`url(#${id}a)`} /><path d="M-4.6 -77.6H4.6L0 -10Z" fill={`url(#${id}b)`} /><path d="M4.6 -77.6L8.4 -10H0Z" fill={`url(#${id}c)`} />
      <path d="M-4.7 -79.2H4.7V-77.4H-4.7Z" fill="#c5cdf0" />
      <g clipPath={`url(#${id}d)`} stroke="#ffffff" strokeOpacity={0.14} strokeWidth={0.18}>{fila(32).map(i => <path key={i} d={`M-8.4 ${-12 - i * 2}H8.4`} />)}</g>
      <path d="M-8.4 0V-10H0V0Z" fill="#33437e" /><path d="M0 0V-10H8.4V0Z" fill="#1f2a5a" />
      <g stroke="#8fa0dc" strokeOpacity={0.35} strokeWidth={0.2}>{fila(16).map(i => <path key={i} d={`M${-7.9 + i * 1.05} 0V-10`} />)}</g>
    </g>
  ),
};

const TUBOS: [x: number, w: number, topo: number][] = [[-8, 2.7, 30], [8, 2.7, 24], [-5.7, 2.9, 47], [5.7, 2.9, 41], [-3.3, 3, 63], [3.3, 3, 57], [0, 3.6, 76], [-1.9, 2.4, 52], [2, 2.4, 36], [0, 2.6, 20]];
const Burj: Objeto = {
  w: 0.19,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#e9edf9", "#9fb0d6", "#4f5f95"]} deitado /></defs>
      <path d="M-0.9 -76L-0.55 -87L-0.14 -100H0.14L0.55 -87L0.9 -76Z" fill="#dfe5f6" /><path d="M-1.2 -84H1.2V-70H-1.2Z" fill={`url(#${id}a)`} />
      {TUBOS.map(([x, w, topo], i) => (
        <g key={i}>
          <path d={`M${x - w / 2} 0V${-topo + 1.2}Q${x} ${-topo - 1.2} ${x + w / 2} ${-topo + 1.2}V0Z`} fill={`url(#${id}a)`} />
          <path d={`M${x - w / 6} 0V${-topo}M${x + w / 6} 0V${-topo}`} stroke="#2c3768" strokeOpacity={0.35} strokeWidth={0.16} />
          {fila(Math.floor(topo / 1.5)).map(n => <path key={n} d={`M${x - w / 2} ${-n * 1.5}H${x + w / 2}`} stroke="#25305e" strokeOpacity={n % 9 === 8 ? 0.75 : 0.22} strokeWidth={n % 9 === 8 ? 0.55 : 0.16} />)}
        </g>
      ))}
    </g>
  ),
};

const Predio: Objeto = {
  w: 0.46,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#e8c9a6", "#c08a63"]} deitado /></defs>
      <path d="M-23 0V-96H12V0Z" fill={`url(#${id}a)`} /><path d="M12 0V-96L23 -92V0Z" fill="#6c4434" />
      <path d="M-24.4 -98H12.6V-95H-24.4Z" fill="#f4dfc4" /><path d="M12.6 -98L24 -93.6V-91L12.6 -95Z" fill="#8a5a44" /><path d="M-12 -100H2V-98H-12Z" fill="#b08163" />
      {fila(60).map(i => { const [a, b] = [i % 5, Math.floor(i / 5)]; return <rect key={i} x={-20 + a * 6.4} y={-91 + b * 7} width={4} height={4.4} fill={(i * 7) % 5 < 3 ? "#ffd98f" : "#50627f"} />; })}
      {fila(24).map(i => { const [a, b] = [i % 2, Math.floor(i / 2)]; return <path key={i} d={`M${14 + a * 4.4} ${-89.5 + b * 7 + a}l3 1v4.4l-3 -1Z`} fill={(i * 5) % 4 < 2 ? "#e0a85e" : "#33415f"} />; })}
      <path d="M-9 0V-6H-1V0Z" fill="#3a2620" />
    </g>
  ),
};

/** Para o que não tem desenho: um bloco liso, que ainda diz a altura certa. */
const Bloco: Objeto = {
  w: 0.32,
  Desenho: ({ id }) => (
    <g>
      <defs><Tom id={`${id}a`} cores={["#ffffff", "#d5daf0"]} /><Tom id={`${id}b`} cores={["#a4aed6", "#6674ab"]} /></defs>
      <path d="M-16 0V-97L-4 -100H16L6 -97V0Z" fill="#ffffff" /><path d="M-16 0V-97H6V0Z" fill={`url(#${id}a)`} /><path d="M6 0V-97L16 -100V0Z" fill={`url(#${id}b)`} />
    </g>
  ),
};

export const OBJETOS: Record<string, Objeto> = { pessoa: Pessoa, casa: Casa, arvore: Arvore, onibus: Onibus, predio: Predio, cristo: Cristo, piramide: Piramide, torre_eiffel: Eiffel, torre_de_vidro: TorreDeVidro, burj_khalifa: Burj, bloco: Bloco };
export const objetoDe = (desenho?: string): Objeto => (desenho && Object.hasOwn(OBJETOS, desenho) ? OBJETOS[desenho]! : Bloco);
