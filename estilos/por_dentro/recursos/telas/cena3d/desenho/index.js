/*
 * O kit do Desenho animado na tela cena3d: `kit.desenho` dentro de `montar(THREE, kit)`. Uma cena de desenho chama
 * `kit.desenho.mundo(cena, …)` (isso liga o acabamento do desenho no palco: contorno de tinta, foco, a cor final do
 * desenho) e monta o lugar com `cenario`, os personagens com `elenco` e a câmera com `camera`.
 * Os arquivos de desenho de personagens, pinturas e luz vêm do kit MIT de mromidev
 * (LICENCA-MIT.txt nesta pasta).
 */
import { criarMundo, camera, tinta, sombras, semTinta, NOMES_DE_LUZ } from './mundo.js';
import { criarElenco, ROUPAS } from './elenco.js';
import { cenario, pinturas } from './cenario.js';

export const desenho = { mundo: criarMundo, elenco: criarElenco, ROUPAS, cenario, pinturas, tinta, sombras, semTinta, camera, LUZES: NOMES_DE_LUZ };
export default desenho;

/* O manual (curto: o agente lê isto e o exemplo). */
export const MANUAL = {
  mundo: '`const mundo = kit.desenho.mundo(cena, { luz, sol, sombra, ceu, neblina })`: luz `dia`, `dourado`, `sala` (interior claro) ou `noite`; sol [x, y, z] (para onde fica o sol); sombra { centro, raio } (a área do lugar); ceu false num interior. No fim de cada `atualizar`: `mundo.quadro(cam, t, { foco, desfoque, clarao, luz, corPara, corT })`.',
  elenco: '`const elenco = kit.desenho.elenco(cena)`; `elenco.pessoa({ roupa, semente, pele, cabelo })` (roupas prontas em `kit.desenho.ROUPAS`: medica, medico, paciente, paciente2, senhora, crianca, atleta); a cada quadro, depois do mundo: `elenco.quadro(cam, t, [{ quem, x, z, modo, expressao, bracos, segura, olhar, virado, direcao, fase, pulo, balanco, trocas }], efeitos)`.',
  cenario: '`kit.desenho.cenario.sala({ largura, fundo, altura, parede, piso, janela, porta })`, `mesa({ computador })`, `cadeira()`, `cadeiraGiratoria()`, `maca()`, `armario()`, `planta()`, `quadro({ tipo })`, `relogio({ hora })`: cada peça com o pé no chão e a frente para +z.',
  camera: '`kit.desenho.camera.nova(fov)`; `plano(cam, { pos, alvo, fov }, { pos, alvo, fov }, u, curva)`; `tranco(cam, t, em, forca)`; `respira(cam, t, forca)`.',
};
