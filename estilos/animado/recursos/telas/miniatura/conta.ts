/* A CONTA da miniatura: o tamanho de cada peça, os cômodos prontos, quando cada peça cai e como ela pousa. Nada aqui
   desenha (os testes leem daqui). Medidas em metros: a parede da direita é z = 0, a da esquerda é x = 0, e a câmera olha do
   canto da frente. `giro` 0 = de costas para a parede da direita; 90 = de costas para a da esquerda. */

export const LADO = 4.8;
export const PAREDE = 2.7;

/** [largura, fundo, altura] e, quando algo pode ficar em cima, a altura do tampo. */
type Porte = { t: [number, number, number]; tampo?: number; /** fica na parede (`y` = a altura do meio dela) */ parede?: true; /** pode ter coisa em cima, no chão */ raso?: true };
export const PORTES = {
  sofa: { t: [1.9, 0.85, 0.8] },
  poltrona: { t: [0.85, 0.8, 0.85] },
  cadeira: { t: [0.48, 0.5, 0.9] },
  cadeira_giratoria: { t: [0.62, 0.62, 1.05] },
  banqueta: { t: [0.38, 0.38, 0.72] },
  mesa: { t: [1.5, 0.7, 0.75], tampo: 0.75 },
  mesa_redonda: { t: [0.85, 0.85, 0.74], tampo: 0.74 },
  mesa_de_centro: { t: [0.8, 0.8, 0.38], tampo: 0.38 },
  balcao: { t: [2, 0.6, 1.05], tampo: 1.05 },
  bancada: { t: [1.6, 0.55, 0.88], tampo: 0.88 },
  estante: { t: [1.1, 0.34, 1.95] },
  armario: { t: [0.95, 0.45, 1.9] },
  gaveteiro: { t: [0.5, 0.45, 0.62], tampo: 0.62 },
  vitrine: { t: [1.2, 0.6, 1.2], tampo: 1.2 },
  geladeira: { t: [0.7, 0.65, 1.75] },
  cama: { t: [1.55, 2.05, 1] },
  maca: { t: [0.72, 1.9, 0.95] },
  cadeira_odontologica: { t: [0.75, 1.75, 1.15] },
  equipo: { t: [0.55, 0.55, 1.95] },
  cadeira_de_barbeiro: { t: [0.7, 0.85, 1.15] },
  lavatorio: { t: [0.62, 1.15, 1] },
  pia: { t: [0.75, 0.48, 0.88], tampo: 0.88 },
  biombo: { t: [1.35, 0.3, 1.7] },
  balanca: { t: [0.45, 0.55, 1.4] },
  suporte_de_soro: { t: [0.45, 0.45, 1.85] },
  esteira: { t: [0.75, 1.7, 1.35] },
  bicicleta: { t: [0.5, 1.15, 1.25] },
  halteres: { t: [1.3, 0.45, 0.8] },
  bola: { t: [0.65, 0.65, 0.65] },
  colchonete: { t: [0.65, 1.7, 0.04], raso: true },
  tapete: { t: [2.3, 1.7, 0.02], raso: true },
  tapete_redondo: { t: [2, 2, 0.02], raso: true },
  planta: { t: [0.4, 0.4, 0.8] },
  planta_grande: { t: [0.65, 0.65, 1.6] },
  balde_de_flores: { t: [0.42, 0.42, 0.85] },
  expositor_de_flores: { t: [1.3, 0.75, 1.25] },
  luminaria_de_pe: { t: [0.45, 0.45, 1.65] },
  ring_light: { t: [0.55, 0.45, 1.75] },
  camera: { t: [0.5, 0.5, 1.45] },
  caixa_de_som: { t: [0.32, 0.32, 1] },
  // em cima de alguma coisa (`sobre`)
  computador: { t: [0.62, 0.42, 0.5] },
  notebook: { t: [0.36, 0.3, 0.25] },
  abajur: { t: [0.28, 0.28, 0.46] },
  vaso: { t: [0.2, 0.2, 0.36] },
  flores: { t: [0.26, 0.26, 0.42] },
  livros: { t: [0.26, 0.2, 0.16] },
  cafeteira: { t: [0.5, 0.36, 0.42] },
  xicara: { t: [0.12, 0.1, 0.09] },
  bolos: { t: [0.7, 0.3, 0.24] },
  registradora: { t: [0.34, 0.32, 0.32] },
  microfone: { t: [0.2, 0.2, 0.42] },
  frascos: { t: [0.42, 0.14, 0.24] },
  televisao_de_mesa: { t: [1, 0.2, 0.62] },
  // na parede
  janela: { t: [1.3, 0.1, 1.2], parede: true },
  porta: { t: [0.95, 0.08, 2.1], parede: true },
  quadro: { t: [0.62, 0.05, 0.8], parede: true },
  diploma: { t: [0.5, 0.04, 0.38], parede: true },
  relogio: { t: [0.36, 0.05, 0.36], parede: true },
  prateleira: { t: [1.1, 0.24, 0.4], parede: true },
  televisao: { t: [1.35, 0.07, 0.8], parede: true },
  espelho: { t: [0.75, 0.05, 1.05], parede: true },
  placa: { t: [1.7, 0.05, 0.6], parede: true },
} as const satisfies Record<string, Porte>;
export type TipoDePeca = keyof typeof PORTES;
export const porteDe = (p: string): Porte | undefined => (PORTES as Record<string, Porte>)[p];

export type Peca = {
  /** como os grupos a chamam; sem ele, o nome da peça ("cadeira", "cadeira_2"…) */
  id?: string;
  peca: string;
  x?: number;
  z?: number;
  y?: number;
  giro?: number;
  /** o `id` da peça que a segura */
  sobre?: string;
  cor?: string;
};
export type Grupo = { em: number; nome?: string; pecas?: string[]; som?: string };
export type Posta = { id: string; peca: TipoDePeca; x: number; y: number; z: number; giro: number; cor?: string; sobre?: string };

/** Na parede da direita: `x` diz onde. Na da esquerda: `z`, e o giro 90. */
const dir = (peca: TipoDePeca, x: number, y: number): Peca => ({ peca, x, y, z: 0, giro: 0 });
const esq = (peca: TipoDePeca, z: number, y: number): Peca => ({ peca, x: 0, y, z, giro: 90 });
const p = (peca: TipoDePeca, x: number, z: number, giro = 0, cor?: string): Peca => ({ peca, x, z, giro, cor });
const em = (peca: TipoDePeca, sobre: string, x = 0, z = 0, giro = 0): Peca => ({ peca, sobre, x, z, giro });

type Sala = { pecas: Peca[]; grupos: { nome: string; pecas: string[] }[] };
export const SALAS: Record<string, Sala> = {
  consultorio: {
    pecas: [
      esq("janela", 1.5, 1.5), p("tapete", 2.85, 2.5), p("mesa", 2.75, 1.75), p("cadeira_giratoria", 2.75, 0.95), em("computador", "mesa", -0.35, 0, 160), em("abajur", "mesa", 0.55, -0.1),
      p("cadeira", 2.35, 2.7, 180), p("cadeira", 3.2, 2.7, 180), p("maca", 0.55, 3.55), p("biombo", 1.55, 4.3, 90), p("balanca", 4.4, 1.5, 270), p("estante", 1.05, 0.22), p("pia", 4.2, 0.3),
      dir("diploma", 2.35, 1.95), dir("diploma", 3.0, 1.95), dir("placa", 2.7, 1.4), esq("quadro", 3.5, 1.65), p("planta_grande", 0.45, 1.5 - 0.75), p("luminaria_de_pe", 0.4, 2.2), p("planta", 4.45, 4.4),
    ],
    grupos: [
      { nome: "A mesa de atendimento", pecas: ["janela", "tapete", "mesa", "cadeira_giratoria", "computador"] },
      { nome: "Lugar para quem vem junto", pecas: ["cadeira", "cadeira_2", "planta"] },
      { nome: "A maca do exame", pecas: ["maca", "biombo", "quadro", "balanca"] },
      { nome: "Tudo no lugar", pecas: ["estante", "pia", "planta_grande", "luminaria_de_pe", "abajur"] },
      { nome: "O nome na parede", pecas: ["diploma", "diploma_2", "placa"] },
    ],
  },
  dentista: {
    pecas: [
      esq("janela", 2.3, 1.55), p("cadeira_odontologica", 2.35, 2.4, 45), p("equipo", 3.45, 1.75, 270), p("banqueta", 1.35, 3.05), p("bancada", 1.35, 0.3), p("bancada", 2.98, 0.3), em("frascos", "bancada", 0.2, 0), em("computador", "bancada_2", 0.3, 0, 20), em("vaso", "bancada", -0.6, 0),
      dir("prateleira", 1.35, 1.7), dir("placa", 3.45, 1.95), p("armario", 0.27, 0.95, 90), p("planta_grande", 0.5, 3.6), p("poltrona", 4.2, 3.9, 270), p("mesa_de_centro", 3.3, 4.2), em("vaso", "mesa_de_centro"), p("luminaria_de_pe", 4.4, 0.4), esq("quadro", 3.75, 1.7), dir("relogio", 2.2, 1.95),
    ],
    grupos: [
      { nome: "A cadeira", pecas: ["janela", "cadeira_odontologica", "banqueta"] },
      { nome: "O equipo", pecas: ["equipo", "bancada", "bancada_2", "computador"] },
      { nome: "Tudo esterilizado e à mão", pecas: ["frascos", "armario", "prateleira", "relogio", "vaso"] },
      { nome: "Um canto para esperar", pecas: ["poltrona", "mesa_de_centro", "vaso_2", "planta_grande", "quadro", "luminaria_de_pe"] },
      { nome: "O nome na parede", pecas: ["placa"] },
    ],
  },
  estudio: {
    pecas: [
      esq("janela", 1.1, 1.6), p("tapete_redondo", 2.2, 2.9), p("sofa", 0.55, 2.9, 90), p("mesa", 3.55, 0.45), p("cadeira_giratoria", 3.55, 1.2, 180), em("computador", "mesa", -0.1, -0.1), em("microfone", "mesa", 0.5, 0.05), em("abajur", "mesa", -0.6, -0.12),
      p("estante", 1.42, 0.22), p("ring_light", 2.6, 3.9, 200), p("camera", 3.25, 3.35, 235), p("planta_grande", 0.5, 0.5), p("luminaria_de_pe", 0.45, 4.3), dir("prateleira", 2.75, 1.9), dir("quadro", 4.1, 1.75), esq("placa", 3, 1.75), p("caixa_de_som", 4.5, 0.35), p("banqueta", 1.75, 2.1), p("gaveteiro", 4.4, 1.5, 270),
    ],
    grupos: [
      { nome: "A mesa", pecas: ["janela", "mesa", "cadeira_giratoria", "computador", "gaveteiro"] },
      { nome: "O canto da conversa", pecas: ["tapete_redondo", "sofa", "banqueta", "planta_grande"] },
      { nome: "Câmera e luz", pecas: ["ring_light", "camera", "microfone"] },
      { nome: "O cenário", pecas: ["estante", "prateleira", "quadro", "caixa_de_som", "abajur", "luminaria_de_pe"] },
      { nome: "A marca na parede", pecas: ["placa"] },
    ],
  },
  salao: {
    pecas: [
      dir("espelho", 1.2, 1.45), dir("espelho", 2.5, 1.45), dir("espelho", 3.8, 1.45), p("bancada", 1.2, 0.3), p("bancada", 3.1, 0.3), p("cadeira_de_barbeiro", 1.2, 1.35, 180), p("cadeira_de_barbeiro", 2.5, 1.35, 180), p("cadeira_de_barbeiro", 3.8, 1.35, 180), em("frascos", "bancada", -0.3), em("frascos", "bancada_2", 0.35), em("vaso", "bancada", 0.6),
      p("lavatorio", 0.62, 2.85, 90), p("lavatorio", 0.62, 3.7, 90), esq("placa", 2.9, 1.95), p("sofa", 3.1, 4.3, 180), p("mesa_de_centro", 3.1, 3.2), em("livros", "mesa_de_centro"), p("planta_grande", 0.45, 4.42), p("luminaria_de_pe", 4.45, 3.3), p("planta", 0.35, 1.5),
    ],
    grupos: [
      { nome: "Espelho e bancada", pecas: ["espelho", "espelho_2", "espelho_3", "bancada", "bancada_2"] },
      { nome: "Três cadeiras", pecas: ["cadeira_de_barbeiro", "cadeira_de_barbeiro_2", "cadeira_de_barbeiro_3"] },
      { nome: "O lavatório", pecas: ["lavatorio", "lavatorio_2", "frascos", "frascos_2"] },
      { nome: "Um café enquanto espera", pecas: ["sofa", "mesa_de_centro", "livros", "planta_grande", "luminaria_de_pe", "vaso", "planta"] },
      { nome: "A marca na parede", pecas: ["placa"] },
    ],
  },
  cafeteria: {
    pecas: [
      p("balcao", 1.75, 1.35), em("cafeteira", "balcao", -0.6, 0, 180), em("registradora", "balcao", 0.75, 0, 180), em("bolos", "balcao", 0.1, 0.05), p("bancada", 1.1, 0.3), em("frascos", "bancada", 0.2), p("geladeira", 2.4, 0.36), dir("prateleira", 1.1, 1.75), dir("placa", 3.75, 1.85), p("vitrine", 3.55, 0.35), em("vaso", "vitrine", 0.35),
      p("mesa_redonda", 1.1, 3.3), p("cadeira", 1.1, 2.61), p("cadeira", 1.1, 3.99, 180), p("mesa_redonda", 3.2, 3.3), p("cadeira", 3.2, 2.61), p("cadeira", 3.2, 3.99, 180), em("xicara", "mesa_redonda", 0.1, 0.1), em("xicara", "mesa_redonda_2", -0.1, 0.1), esq("janela", 3, 1.6), p("planta_grande", 0.42, 2.2), p("luminaria_de_pe", 4.4, 2.3), p("planta", 4.45, 4.4),
    ],
    grupos: [
      { nome: "O balcão", pecas: ["balcao", "registradora", "bancada", "geladeira"] },
      { nome: "O café", pecas: ["cafeteira", "frascos", "prateleira"] },
      { nome: "A vitrine", pecas: ["vitrine", "bolos", "vaso"] },
      { nome: "Mesa para dois", pecas: ["janela", "mesa_redonda", "cadeira", "cadeira_2", "mesa_redonda_2", "cadeira_3", "cadeira_4", "xicara", "xicara_2"] },
      { nome: "A marca na parede", pecas: ["planta_grande", "luminaria_de_pe", "planta", "placa"] },
    ],
  },
  floricultura: {
    pecas: [
      p("balcao", 1.75, 1.35), em("registradora", "balcao", 0.75, 0, 180), em("flores", "balcao", -0.5), p("expositor_de_flores", 1, 0.5), p("geladeira", 2.4, 0.36), p("expositor_de_flores", 3.6, 0.5), dir("prateleira", 1.1, 1.75), dir("placa", 3.75, 1.85),
      p("mesa_redonda", 1.1, 3.3), p("cadeira", 1.1, 2.61), p("cadeira", 1.1, 3.99, 180), em("xicara", "mesa_redonda", 0.1, 0.1), em("flores", "mesa_redonda", -0.15), esq("janela", 3, 1.6), p("planta_grande", 0.42, 2.2), p("balde_de_flores", 3.2, 3.2), p("balde_de_flores", 2.4, 3.9), p("balde_de_flores", 3.3, 4.3), p("luminaria_de_pe", 4.4, 2.3), p("planta", 4.45, 4.4),
    ],
    grupos: [
      { nome: "O balcão", pecas: ["balcao", "registradora", "prateleira", "geladeira"] },
      { nome: "As flores do dia", pecas: ["expositor_de_flores", "expositor_de_flores_2", "flores"] },
      { nome: "Mais flores", pecas: ["balde_de_flores", "balde_de_flores_2", "balde_de_flores_3", "planta"] },
      { nome: "Um café enquanto escolhe", pecas: ["janela", "mesa_redonda", "cadeira", "cadeira_2", "xicara", "flores_2", "planta_grande", "luminaria_de_pe"] },
      { nome: "A marca na parede", pecas: ["placa"] },
    ],
  },
  academia: {
    pecas: [
      esq("janela", 2.6, 1.55), p("esteira", 1.16, 1.1), p("esteira", 2.16, 1.1), p("bicicleta", 3, 0.85), p("bicicleta", 3.75, 0.85), dir("televisao", 1.55, 1.9), p("halteres", 0.4, 2.95, 90), p("colchonete", 2.2, 3.5, 90), p("colchonete", 2.2, 2.7, 90), p("bola", 3.9, 3.1), p("bola", 4.35, 2.45, 0), dir("placa", 3.55, 1.95), p("banqueta", 0.45, 4.35), p("planta_grande", 0.4, 0.42), p("caixa_de_som", 4.5, 0.35), p("luminaria_de_pe", 4.4, 1.5), p("planta", 4.4, 4.4),
    ],
    grupos: [
      { nome: "Esteira", pecas: ["janela", "esteira", "esteira_2", "televisao"] },
      { nome: "Bicicleta", pecas: ["bicicleta", "bicicleta_2", "caixa_de_som"] },
      { nome: "Peso livre", pecas: ["halteres", "banqueta"] },
      { nome: "Solo e mobilidade", pecas: ["colchonete", "colchonete_2", "bola", "bola_2", "planta_grande", "luminaria_de_pe", "planta"] },
      { nome: "A marca na parede", pecas: ["placa"] },
    ],
  },
  casa: {
    pecas: [
      esq("janela", 2.6, 1.6), p("tapete", 2.4, 2.6, 90), p("sofa", 0.6, 2.6, 90), p("poltrona", 2.45, 4.1, 180), p("mesa_de_centro", 2.2, 2.6), em("vaso", "mesa_de_centro"), p("bancada", 3.4, 0.35), dir("televisao", 3.4, 1.65), em("livros", "bancada", -0.5), p("estante", 1.6, 0.22), p("planta_grande", 0.5, 0.5), p("luminaria_de_pe", 0.45, 4.1), p("mesa_redonda", 4, 2.3), p("cadeira", 4, 1.6), p("cadeira", 4, 3, 180), em("xicara", "mesa_redonda", 0.1, 0.1), esq("quadro", 4.1, 1.7), p("planta", 4.45, 0.4), p("gaveteiro", 0.35, 1.3, 90), em("abajur", "gaveteiro"),
    ],
    grupos: [
      { nome: "A sala", pecas: ["janela", "tapete", "sofa", "mesa_de_centro", "poltrona"] },
      { nome: "A TV", pecas: ["bancada", "televisao", "livros", "estante"] },
      { nome: "O café da manhã", pecas: ["mesa_redonda", "cadeira", "cadeira_2", "xicara"] },
      { nome: "O jeito da casa", pecas: ["quadro", "planta_grande", "planta", "vaso", "gaveteiro", "abajur", "luminaria_de_pe"] },
    ],
  },
  vazia: { pecas: [], grupos: [] },
};

/** O chão que a peça ocupa: [x0, z0, x1, z1]. Num giro quebrado, a caixa que a cerca. */
export const pegada = (q: { peca: string; x: number; z: number; giro: number }): [number, number, number, number] => {
  const [l, f] = porteDe(q.peca)!.t;
  const g = (q.giro * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(g)), Math.abs(Math.sin(g))];
  const [a, b] = [(l * c + f * s) / 2, (l * s + f * c) / 2];
  return [q.x - a, q.z - b, q.x + a, q.z + b];
};
export const noChao = (q: { peca: string; sobre?: string }) => { const d = porteDe(q.peca)!; return !d.parede && !d.raso && !q.sobre; };
/** Os quatro cantos da peça no chão, com o giro dela. */
const cantos = (q: Posta) => {
  const [l, f] = porteDe(q.peca)!.t;
  const g = (q.giro * Math.PI) / 180;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const [u, v] = [(a! * l) / 2, (b! * f) / 2]; return [q.x + u * Math.cos(g) + v * Math.sin(g), q.z - u * Math.sin(g) + v * Math.cos(g)] as const; });
};
/** Duas peças ocupam o mesmo chão? Pelos lados de cada uma: uma cadeira na diagonal só ocupa o que é dela. */
export const batem = (a: Posta, b: Posta, folga = 0.02) => {
  const [ca, cb] = [cantos(a), cantos(b)];
  return [a.giro, a.giro + 90, b.giro, b.giro + 90].every(graus => {
    const g = (graus * Math.PI) / 180;
    const [ma, mb] = [ca, cb].map(cs => cs.map(([x, z]) => x * Math.cos(g) - z * Math.sin(g)));
    return Math.min(...ma!) < Math.max(...mb!) - folga && Math.min(...mb!) < Math.max(...ma!) - folga;
  });
};

/** O que tem copa: duas encostadas viram uma planta em cima da outra, vistas daqui. Entre elas, um passo de folga. */
const COPAS = ["planta", "planta_grande", "balde_de_flores"];
const perto = (a: Posta, b: Posta) => batem(a, b, COPAS.includes(a.peca) && COPAS.includes(b.peca) ? -0.5 : 0.02);

/** As peças do cômodo com o lugar final de cada uma. O que é nosso fica onde está; uma peça a mais que cairia em cima de
    outra vai para o vão livre mais perto (sem vão, fica de fora), e nenhuma atravessa a parede. */
export const arruma = (sala: string | undefined, mais: Peca[] = [], sem: string[] = []): Posta[] => {
  const vistos = new Map<string, number>();
  const postas: Posta[] = [];
  const poe = (q: Peca, nossa: boolean) => {
    const d = porteDe(q.peca);
    if (!d) return;
    const vez = (vistos.get(q.peca) ?? 0) + 1;
    vistos.set(q.peca, vez);
    const id = q.id ?? (vez > 1 ? `${q.peca}_${vez}` : q.peca);
    if (sem.includes(id)) return;
    const base = q.sobre ? postas.find(b => b.id === q.sobre) : undefined;
    if (q.sobre && !base) return;
    let r: Posta = { id, peca: q.peca as TipoDePeca, x: q.x ?? 0, y: q.y ?? 0, z: q.z ?? 0, giro: q.giro ?? 0, cor: q.cor, sobre: q.sobre };
    if (base) {
      const g = (base.giro * Math.PI) / 180;
      const [dx, dz] = [r.x, r.z];
      r = { ...r, x: base.x + dx * Math.cos(g) + dz * Math.sin(g), z: base.z - dx * Math.sin(g) + dz * Math.cos(g), y: base.y + (porteDe(base.peca)!.tampo ?? porteDe(base.peca)!.t[2]), giro: base.giro + r.giro };
    } else if (d.parede) {
      const naEsquerda = Math.abs((r.giro % 360) - 90) < 45;
      const meio = d.t[0] / 2 + 0.05;
      const onde = Math.min(LADO - meio, Math.max(meio, naEsquerda ? r.z : r.x));
      r = { ...r, giro: naEsquerda ? 90 : 0, x: naEsquerda ? 0 : onde, z: naEsquerda ? onde : 0, y: r.peca === "porta" ? 1.05 : Math.min(PAREDE - d.t[2] / 2 - 0.08, Math.max(d.t[2] / 2 + 0.1, q.y ?? 1.6)) };
    } else {
      const cabe = (x: number, z: number) => {
        const [x0, z0, x1, z1] = pegada({ ...r, x: 0, z: 0 });
        return { ...r, x: Math.min(LADO - x1 - 0.02, Math.max(0.03 - x0, x)), z: Math.min(LADO - z1 - 0.02, Math.max(0.03 - z0, z)) };
      };
      r = cabe(r.x, r.z);
      const livre = (c: Posta) => !noChao(c) || postas.every(o => !noChao(o) || !perto(o, c));
      if (!nossa && !livre(r)) {
        const vaos: Posta[] = [];
        for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) { const c = cabe((i * LADO) / 24, (j * LADO) / 24); if (livre(c)) vaos.push(c); }
        const de = r;
        const longe = (c: Posta) => Math.hypot(c.x - de.x, c.z - de.z);
        const melhor = vaos.sort((a, b) => longe(a) - longe(b))[0];
        if (!melhor) return;
        r = melhor;
      }
    }
    postas.push(r);
  };
  (SALAS[sala ?? ""]?.pecas ?? []).forEach(q => poe(q, true));
  mais.forEach(q => q && poe(q, false));
  return postas;
};

export type Agenda = { grupos: { em: number; nome: string; pecas: string[] }[]; cai: Record<string, number>; pronto: number };
/** De uma peça à outra do mesmo grupo. */
export const PASSO = 0.13;
/** Quando cada peça cai. Sem `grupos`, os do cômodo, um a cada 1,7 s. As que nenhum grupo cita se repartem entre eles, e a
    placa com o nome vai no último; a que fica em cima de outra só cai depois dela. */
export const agenda = (postas: Posta[], sala: string | undefined, pedidos: Grupo[] = [], comeca = 1.6): Agenda => {
  const daCasa = SALAS[sala ?? ""]?.grupos ?? [];
  const lista = (pedidos.length ? [...pedidos].filter(g => Number.isFinite(g?.em)).sort((a, b) => a.em - b.em) : daCasa.map((g, i) => ({ ...g, em: comeca + i * 1.7 })))
    .map((g, i) => ({ em: g.em, nome: String(g.nome ?? ""), pecas: g.pecas ?? (pedidos.length ? daCasa[i]?.pecas ?? [] : []) }));
  if (!lista.length) lista.push({ em: comeca, nome: "", pecas: [] });
  const existe = new Set(postas.map(q => q.id));
  const usadas = new Set<string>();
  const grupos = lista.map(g => ({ ...g, pecas: g.pecas.filter(id => existe.has(id) && !usadas.has(id) && usadas.add(id)) }));
  const soltas = postas.filter(q => !usadas.has(q.id));
  // a que tem dono (o que está em cima) vai no grupo dele; o resto se reparte, na ordem
  soltas.forEach((q, i) => {
    const dono = q.sobre && grupos.find(g => g.pecas.includes(q.sobre!));
    (dono || (q.peca === "placa" && grupos.at(-1)) || grupos[Math.min(grupos.length - 1, Math.floor((i * Math.max(1, grupos.length - 1)) / soltas.length))]!).pecas.push(q.id);
  });
  const cai: Record<string, number> = {};
  grupos.forEach((g, i) => {
    const vao = (grupos[i + 1]?.em ?? g.em + 3) - g.em;
    const passo = Math.min(PASSO, Math.max(0.03, (vao - 0.5) / Math.max(1, g.pecas.length)));
    g.pecas.forEach((id, j) => { cai[id] = g.em + j * passo; });
  });
  for (const q of postas) if (q.sobre && cai[q.sobre] !== undefined) cai[q.id] = Math.max(cai[q.id]!, cai[q.sobre]! + 0.16);
  return { grupos, cai, pronto: Math.max(0, ...Object.values(cai)) + DESCE };
};

/** Quanto a peça leva da altura até o chão. */
export const DESCE = 0.3;
/** A pose de uma peça `u` segundos depois de sair: quanto falta para o chão (0 a 1), o tamanho e o amasso do pouso. */
export const pousando = (u: number): { alto: number; tamanho: number; amassa: number } => {
  if (u <= 0) return { alto: 1, tamanho: 0, amassa: 0 };
  const q = Math.min(1, u / DESCE);
  const d = u - DESCE;
  return { alto: 1 - q * q, tamanho: Math.min(1, u / 0.16) ** 0.6, amassa: d <= 0 || d > 0.7 ? 0 : Math.exp(-d * 7.5) * Math.cos(d * 21) * 0.17 };
};
/** Quantas peças já pousaram. */
export const quantasEm = (a: Agenda, t: number) => Object.values(a.cai).filter(s => t >= s + DESCE).length;

/** A câmera isométrica: onde um ponto do cômodo cai no quadro, em metros, a partir do centro dele. */
export const INCLINA = (35.264 * Math.PI) / 180;
export const projeta = (x: number, y: number, z: number, volta = 45): { x: number; y: number } => {
  const g = (volta * Math.PI) / 180;
  const [a, b] = [x - LADO / 2, z - LADO / 2];
  const fundo = a * Math.sin(g) + b * Math.cos(g);
  return { x: a * Math.cos(g) - b * Math.sin(g), y: fundo * Math.sin(INCLINA) - (y - PAREDE / 2) * Math.cos(INCLINA) };
};
/** O tamanho do cômodo inteiro no quadro (metros), com a folga da placa do chão. */
export const CAIXA = (() => {
  const pts = [0, LADO].flatMap(x => [0, LADO].flatMap(z => [-0.3, PAREDE].filter(y => y < 0 || x === 0 || z === 0).map(y => projeta(x, y, z))));
  const [xs, ys] = [pts.map(q => q.x), pts.map(q => q.y)];
  return { l: Math.max(...xs) - Math.min(...xs), a: Math.max(...ys) - Math.min(...ys), meio: (Math.max(...ys) + Math.min(...ys)) / 2 };
})();
