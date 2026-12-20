/*
 * O kit do Desenho animado na tela cena3d: `kit.desenho` dentro de `montar(THREE, kit)`. Uma cena de desenho chama
 * `kit.desenho.mundo(cena, …)` (isso liga o acabamento do desenho no palco: contorno de tinta, foco, a cor final do
 * desenho) e monta o lugar com `cenario`, os personagens com `elenco` e a câmera com `camera`.
 * Os arquivos de desenho de personagens, pinturas e luz vêm do kit MIT de mromidev
 * (LICENCA-MIT.txt nesta pasta).
 */
import { criarMundo, camera, tinta, sombras, semTinta, luz, NOMES_DE_LUZ, JEITOS } from './mundo.js';
import { criarLuminarias } from './luminarias.js';
import { lugarPronto, LUGARES_PRONTOS, HORAS } from './lugares.js';
import { anima } from './anima.js';
import { conferirPlanos } from './conferir.js';
import { COISAS } from './corpo.js';
import { criarElenco, ROUPAS } from './elenco.js';
import { criarCorpos, CORPOS } from './corpo.js';
import { CorpoFofinho } from './fofinho_corpo.js';
import { CorpoQuadro } from './quadro_corpo.js';
import { cenario, pinturas } from './cenario.js';
import { massa, junta, tira, cruza, ovo, bastao } from './massa.js';

/* A biblioteca de peças prontas (telas/cena3d/pecas/<pacote>.glb, CC0 de Kenney: LICENCA-CC0.txt ao lado delas), pintadas
   como o resto do desenho (os dois tons e o contorno de tinta). `PACOTES` diz o que cada pacote tem. */
CORPOS.fofinho = CorpoFofinho; CORPOS.quadro = CorpoQuadro;

export const PACOTES = ['cidade', 'carros', 'natureza', 'casa'];
const pintadas = new Map();
function pintar(m) {
  let t = pintadas.get(m.uuid);
  if (!t) { const cor = '#' + (m.color ? m.color.getHexString() : 'ffffff'); t = tinta(cor, { mapa: m.map || null }); t.userData.pronta = true; pintadas.set(m.uuid, t); }
  return t;
}
/** `kit.desenho.pecas(kit, 'cidade')`: devolve `peca(nome, { x, y, z, rumo, escala })` de um pacote, já pintada. */
function pecas(kit, pacote) {
  if (!PACOTES.includes(pacote)) throw new Error('Pacote de peças "' + pacote + '" não existe. Os pacotes: ' + PACOTES.join(', ') + '.');
  return kit.modelo.pecas('telas/cena3d/pecas/' + pacote + '.glb', { material: pintar });
}

export const desenho = { mundo: criarMundo, formas: { massa, junta, tira, cruza, ovo, bastao }, luz, luminarias: criarLuminarias, lugarPronto, LUGARES_PRONTOS, HORAS, COISAS, anima, conferirPlanos, elenco: criarCorpos, elencoDeCartao: criarElenco, ROUPAS, cenario, pinturas, pecas, PACOTES, tinta, sombras, semTinta, camera, LUZES: NOMES_DE_LUZ, JEITOS };
export default desenho;

/* O manual (curto: o agente lê isto e o exemplo). */
export const MANUAL = {
  lugarPronto: '`const L = kit.desenho.lugarPronto(kit, cena, nome, { hora })`: um lugar inteiro, cheio e aceso (`rua` (`antiga: true`: a rua de antes de 1950), `sala`, `consultorio`, `farmacia`, `laboratorio` (`calendario: { ano, mes? }`); hora `dia`, `dourado` ou `noite`). `L.mundo` (o mundo), `L.marcas` (onde as pessoas ficam: copie para o `elenco.quadro`), `L.camera(nome, cam)` (um enquadramento para `camera.plano`, no formato do quadro; os nomes em `L.cameras`), `L.pecas`.',
  luminarias: '`const L = kit.desenho.luminarias(cena)`: luzes de verdade que acendem o que está perto (à noite, a cena com luzes fica mais escura em volta e com brilho): `poste`, `lanterna`, `letreiro(texto, op)`, `janela`, `teto`, `tela`, `abajur`, cada uma com `{ x, z, y, rumo, cor, forca, alcance }`. `kit.desenho.luz(cena, { pos, cor, forca, alcance })`: uma luz sem peça.',
  coisas: '`elenco.coisa({ tipo, tamanho, cor })` e `elenco.coisas(n, { tipo, tamanho, semente })`: coisas com rosto e braços (`germe`, `bacilo`, `pilula`, `celula`, `gota`, `coracao`, `dente`, `moeda`). No `elenco.quadro`, como as pessoas: `{ quem, x, y, z, rumo, olhaPara, escala, pulo, estica, gira, inclina, treme, expressao, falando, bracos }` (bracos: `solto`, `acena`, `alto`, `comemora`, `aberto`, `aponta`, `treme`).',
  anima: '`kit.desenho.anima`: números do segundo `t` para os campos de quem aparece: `cresce(t, em)` e `some(t, em)` (a escala com "pop"), `quica(t, em)` ({ pulo, estica }), `treme(t, de, ate)`, `pisca(t, em)`, `voa(t, em, dur, de, para, arco)` ([x, y, z]); e para a coisa agir sozinha: `cai(t, em, { altura })` ({ y, giro }), `enche(t, em, dur)` (0 a 1), `balanca(t, de, ate)` e `gira(t, em, dur, voltas)` (radianos); para nada mudar de um quadro para o outro: `passa(t, em, de, para)` (um número, um ponto ou dois gestos do `bracos`, em 0,3 s) e `caminho(pontos, metros, { rumo })` ({ x, z, direcao, rumo, andou }: andar por pontos virando aos poucos nos cantos).',
  mundo: '`const mundo = kit.desenho.mundo(cena, { luz, sol, sombra, ceu, neblina })`, um por lugar: luz `dia`, `dourado`, `sala` ou `noite`. No fim de cada `atualizar`: `mundo.quadro(cam, t, { foco, desfoque, clarao, luz, sol, corPara, corT })`.',
  jeito: 'O mesmo lugar em outro desenho: `jeito: \'fofinho\'` (filme 3D de criança) ou `jeito: \'quadro\'` (caneta no quadro branco, `acentos`: uma ou duas cores), no `lugarPronto` ou no `mundo` de cada cena, antes do elenco; sem o campo, o traço preto. No quadro branco, `mundo.quadro(cam, t, { desenha })` de 0 a 1 desenha as linhas (em 0 o quadro é vazio: nunca no primeiro quadro do vídeo), e luz, hora e foco não mudam nada. Nos dois, `expressao` também aceita `anima.passa(t, em, \'smile\', \'shock\')`.',
  pecas: '`kit.desenho.pecas(kit, pacote)` (`cidade`, `carros`, `natureza`, `casa`) devolve `peca(nome, { x, y, z, rumo, escala })`; `.nomes`, `.medidas(nome)`.',
  elenco: '`const elenco = kit.desenho.elenco(cena)`: bonecos 3D. `elenco.pessoa({ roupa, semente, pele, cabelo })`, `elenco.multidao(n, { roupas, semente })`; a cada quadro, depois do mundo: `elenco.quadro(cam, t, [{ quem, x, z, rumo, olhaPara (`[x, z]` ou `\'camera\'`: o rosto para quem assiste), modo, andou, direcao, expressao, falando, trocas, bracos, segura }], efeitos)`. Sem pedir, cada boneco vive (olha em volta, respira, troca o peso; o braço sem `bracos` nem `segura` gesticula, mais com `falando`); o braço pedido fica no gesto. `gestos: false` = quieto (dormindo, posando).',
  cenario: '`kit.desenho.cenario.sala({ largura, fundo, altura, parede, reboco, piso, janela: { vista }, porta, azulejo })`, `mesa({ computador, madeira })`, `cadeira()`, `cadeiraGiratoria()`, `maca()`, `armario()`, `planta()`, `quadro({ tipo })`, `relogio({ hora })`, `prateleira()` (vidros), `calendario({ ano, mes? })` (o mês só se a fala disser), `lousa()` (`.userData.escrever(texto, k)`), `folhinha({ dia, topo? })` (`.userData.dias(d)`: os dias voando), `teia({ tamanho, fio })` (`.userData.aranha(k, t)`), `mosca()` (`.userData.voar(t, { centro, raio, pousada })`), `predio({ andares, tijolo })`, `poste({ acesa })`: cada peça com o pé no chão e a frente para +z. Nada liso no quadro: azulejo, tábuas, tijolo, reboco com `reboco: 2.5`.',
  camera: '`kit.desenho.camera.nova(fov)`; `trajeto(cam, pontos, u)`, `segue(cam, alvo, op)`, `orbita(cam, centro, raio, alto, de, ate, u)`, `plano(cam, de, ate, u, curva)`; `tranco(cam, t, em, forca)`; `respira(cam, t, forca)`. Passagens: `passagem: \'fusao\' | \'clarao\'` no plano que entra.',
};
