/*
 * O objeto de verdade na cena: `kit.modelo('telas/cena3d/modelos/carro.glb')` devolve um arquivo .glb (o carro exato, a cafeteira,
 * a cadeira) pronto para pôr na cena como qualquer outra peça do estúdio: de pé, pousado no chão (y = 0), centrado,
 * com o lado comprido ao longo de z e o maior lado medindo `tamanho`.
 *
 * Abrir um arquivo demora e o `montar` da cena não espera: na primeira vez que a cena pede um modelo que ainda não
 * chegou, `kit.modelo` interrompe o `montar` (ModeloPendente), o motor abre o arquivo e monta a cena de novo. Quem
 * escreve a cena não vê nada disso: chama `kit.modelo(...)` e usa o que volta.
 *
 * Um arquivo que não abre nunca vira um palco vazio: o `montar` quebra com a frase do motivo.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** O `montar` pediu um arquivo (um modelo, uma imagem) que ainda não chegou: o motor o abre com `abrir` e monta de novo. */
export class ModeloPendente extends Error {
  constructor(arquivo, endereco, abrir = abrirModelo) { super(arquivo + ' ainda está abrindo'); this.name = 'ModeloPendente'; this.arquivo = arquivo; this.endereco = endereco; this.abrir = abrir; }
}

/* endereço → { cena, caixa } (abriu) ou { erro } (não abriu). Vale para a página inteira: um motor novo (mudou o
   tamanho, a escala) não abre o arquivo de novo. */
const abertos = new Map();
const abrindo = new Map();

/* O leitor de .glb engole a falha de uma textura (só avisa no console) e entrega o modelo todo branco: aqui a falha
   é contada pelo gerente de carga, e um modelo sem a pintura dele não é um modelo aberto. */
function ler(endereco) {
  const falhas = [], gerente = new THREE.LoadingManager();
  gerente.onError = url => falhas.push(url);
  // a pintura que vem dentro do .glb é aberta como <img>, não com fetch(blob:): a página do editor do cliente só deixa
  // buscar arquivo do próprio pacote (connect-src), e o leitor padrão buscava o blob e entregava o modelo sem pintura
  const leitor = new GLTFLoader(gerente);
  leitor.register(parser => { parser.textureLoader = new THREE.TextureLoader(gerente); return { name: 'TIK_pintura_por_img' }; });
  return leitor.loadAsync(endereco).then(gltf => ({ gltf, falhas }));
}

/* O giro (radianos, em volta do eixo de pé) que deixa a menor caixa no chão; 0 quando o modelo já está reto. */
function endireitar(cena) {
  const pts = [], v = new THREE.Vector3();
  cena.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, passo = Math.max(1, Math.floor(p.count / 4000)); for (let i = 0; i < p.count; i += passo) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push(v.x, v.z); } });
  const area = g => { const c = Math.cos(g), s = Math.sin(g); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < pts.length; i += 2) { const x = pts[i] * c + pts[i + 1] * s, z = -pts[i] * s + pts[i + 1] * c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return (x1 - x0) * (z1 - z0); };
  let melhor = 0, menor = area(0); const reta = menor;
  for (let grau = 1; grau < 90; grau++) { const a = area(grau * Math.PI / 180); if (a < menor) { menor = a; melhor = grau * Math.PI / 180; } }
  return menor < reta * 0.93 ? melhor : 0;
}

/** Abre um .glb e guarda. Nunca rejeita: o que deu errado fica guardado como a frase que o `kit.modelo` vai dizer.
    A pintura que não veio é tentada mais uma vez (medido 2026-11-23: a mesma página ora abre a textura, ora não). */
export function abrirModelo(arquivo, endereco) {
  if (abertos.has(endereco)) return Promise.resolve();
  if (abrindo.has(endereco)) return abrindo.get(endereco);
  const p = ler(endereco).then(r => (r.falhas.length ? ler(endereco) : r)).then(({ gltf, falhas }) => {
    if (falhas.length) { abertos.set(endereco, { erro: 'O modelo ' + arquivo + ' abriu sem a pintura (a textura dele não carregou).' }); return; }
    const cena = gltf.scene || (gltf.scenes && gltf.scenes[0]);
    let malhas = 0; if (cena) { cena.updateMatrixWorld(true); cena.traverse(o => { if (o.isMesh) malhas++; }); }
    if (!malhas) { abertos.set(endereco, { erro: 'O modelo ' + arquivo + ' abriu vazio (nenhuma peça dentro).' }); return; }
    const caixa = new THREE.Box3().setFromObject(cena);
    if (caixa.isEmpty() || !isFinite(caixa.min.x + caixa.max.x)) { abertos.set(endereco, { erro: 'O modelo ' + arquivo + ' não tem tamanho (a caixa dele saiu vazia).' }); return; }
    // um modelo gerado pode vir em diagonal (feito de fotos de 3/4, ele nasce virado ~45°): acha o giro em que a caixa
    // dele no chão fica menor e endireita, para "o lado comprido ao longo de z" valer de verdade
    // um pacote de peças (`kit.modelo.pecas`) fica como veio: as peças moram todas na origem e o giro viraria todas
    const giro = cena.userData && cena.userData.medidas ? 0 : endireitar(cena);
    if (giro) { const reto = new THREE.Group(); reto.add(cena); reto.rotation.y = giro; reto.updateMatrixWorld(true); abertos.set(endereco, { cena: reto, caixa: new THREE.Box3().setFromObject(reto, true) }); return; }
    abertos.set(endereco, { cena, caixa });
  }).catch(e => {
    const m = (e && e.message) || '';
    const motivo = /responded with (\d+)/.test(m) ? 'o arquivo não está lá (resposta ' + m.match(/responded with (\d+)/)[1] + ')' : /JSON|magic|glTF|Unexpected/i.test(m) ? 'o arquivo não é um .glb' : m || 'o arquivo não chegou';
    abertos.set(endereco, { erro: 'O modelo ' + arquivo + ' não abriu: ' + motivo + '.' });
  }).then(() => { abrindo.delete(endereco); });
  abrindo.set(endereco, p);
  return p;
}

/* As imagens de `kit.textura`: endereço → { textura } (abriu) ou { erro } (não abriu), como os modelos. */
const imagens = new Map();
const abrindoImagem = new Map();

function lerImagem(endereco) {
  // o leitor de imagem do three abre com <img>, que a página do editor do cliente deixa (só o fetch é preso ao pacote)
  return new Promise(ok => new THREE.TextureLoader().load(endereco, t => ok(t), undefined, () => ok(null)));
}

/** Abre uma imagem e guarda. Nunca rejeita: a falha fica guardada como a frase que o `kit.textura` vai dizer.
    A que não abriu é tentada mais uma vez, como a pintura de um modelo. */
export function abrirTextura(arquivo, endereco) {
  if (imagens.has(endereco)) return Promise.resolve();
  if (abrindoImagem.has(endereco)) return abrindoImagem.get(endereco);
  const p = lerImagem(endereco).then(t => t || lerImagem(endereco)).then(t => {
    if (!t || !t.image || !t.image.width) { imagens.set(endereco, { erro: 'A imagem ' + arquivo + ' não abriu: o arquivo não está lá ou não é uma imagem (png, jpg ou webp).' }); return; }
    t.colorSpace = THREE.SRGBColorSpace;
    imagens.set(endereco, { textura: t });
  }).then(() => { abrindoImagem.delete(endereco); });
  abrindoImagem.set(endereco, p);
  return p;
}

/**
 * A função `kit.textura` de uma cena: uma imagem de public/ do projeto para pintar uma peça desenhada com o estúdio.
 *
 * kit.textura(arquivo, { repetir })
 *   arquivo  a imagem (png, jpg, webp) em public/ do projeto ('telas/cena3d/texturas/rotulo.png') ou um endereço inteiro
 *   repetir  [vezes na largura, vezes na altura]: a imagem repetida na peça (um piso, um tecido); sem ele, uma vez só
 * Devolve uma THREE.Texture em cores sRGB, o alto da imagem no alto da peça. Num cilindro (`THREE.CylinderGeometry`) ou
 * num torno a largura da imagem dá a volta inteira (começa em `thetaStart`) e a altura sobe; numa caixa, cada face mostra
 * a imagem inteira. Use em `map` de um material: `kit.material.plastico(0xffffff, { map: kit.textura('telas/cena3d/texturas/rotulo.png') })`.
 * Cada chamada devolve uma cópia (mudar `offset` de uma não muda a outra). Abrir demora: como o `kit.modelo`, a primeira
 * chamada interrompe o `montar`, o motor abre a imagem e monta de novo. Uma imagem que não abre quebra o `montar` com o motivo.
 */
export function fazerTextura(endereco) {
  return function textura(arquivo, op = {}) {
    if (typeof arquivo !== 'string' || !arquivo) throw new Error('kit.textura pede o arquivo da imagem, por exemplo kit.textura("telas/cena3d/texturas/rotulo.png").');
    const onde = endereco ? endereco(arquivo) : arquivo;
    const aberta = imagens.get(onde);
    if (!aberta) throw new ModeloPendente(arquivo, onde, abrirTextura);
    if (aberta.erro) throw new Error(aberta.erro);
    const t = aberta.textura.clone();
    t.anisotropy = 8;
    if (op.repetir) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(op.repetir[0] || 1, op.repetir[1] || 1); }
    t.needsUpdate = true;
    return t;
  };
}

/**
 * A função `kit.modelo` de uma cena. `endereco(arquivo)` diz onde o arquivo está na rede (a tela cena3d: public/ do
 * projeto; a página de teste: ao lado dela).
 *
 * kit.modelo(arquivo, { tamanho, girar })
 *   arquivo  o .glb em public/ do projeto ('telas/cena3d/modelos/carro.glb') ou um endereço inteiro (https://…)
 *   tamanho  quanto mede o maior lado, nas unidades da cena (4)
 *   verniz   0 a 1: brilho de pintura envernizada por cima da cor do modelo (carro, eletrodoméstico, celular); sem ele, fosco
 *   girar    radianos em volta do eixo de pé, depois de alinhado (Math.PI vira a frente para o outro lado)
 * Devolve um THREE.Group: pousado em y = 0, centrado em x e z, o lado comprido ao longo de z. `userData.modelo.dim`
 * traz { largura (x), altura (y), comprimento (z) } já no tamanho pedido. Cada chamada devolve uma cópia com os
 * materiais próprios (mudar a cor de uma não muda a outra); a geometria e as texturas são as mesmas.
 */
export function fazerModelo(endereco, kit) {
  function modelo(arquivo, op = {}) {
    if (typeof arquivo !== 'string' || !arquivo) throw new Error('kit.modelo pede o arquivo do modelo, por exemplo kit.modelo("telas/cena3d/modelos/carro.glb").');
    const onde = endereco ? endereco(arquivo) : arquivo;
    const aberto = abertos.get(onde);
    if (!aberto) throw new ModeloPendente(arquivo, onde);
    if (aberto.erro) throw new Error(aberto.erro);
    const copia = aberto.cena.clone(true);
    copia.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); });
    const tam = aberto.caixa.getSize(new THREE.Vector3()), centro = aberto.caixa.getCenter(new THREE.Vector3());
    const deitar = tam.x > tam.z; // o lado comprido vai para z
    const maior = Math.max(tam.x, tam.y, tam.z), esc = (op.tamanho || 4) / maior;
    // de dentro para fora: leva o centro do pé à origem, alinha o lado comprido a z, põe no tamanho, gira a pedido
    copia.position.set(-centro.x, -aberto.caixa.min.y, -centro.z);
    const alinhado = new THREE.Group(); alinhado.add(copia); alinhado.rotation.y = (deitar ? Math.PI / 2 : 0) + (op.girar || 0); alinhado.scale.setScalar(esc);
    // o `girar` fica DENTRO do grupo devolvido: `frente` das rodas e as medidas do recorte já valem para o objeto girado,
    // e a cena pode mexer em `rotation.y` do grupo sem desfazer o giro (11-23: fumaça na roda da frente, roda girando de ré)
    // `verniz` de 0 a 1: a camada brilhante por cima da pintura (carro, eletrodoméstico, celular, louça); 0 = como veio
    if (op.verniz) copia.traverse(o => { if (!o.isMesh) return; const de = o.material, m = new THREE.MeshPhysicalMaterial({ map: de.map || null, color: de.color, normalMap: de.normalMap || null, roughness: 0.42, metalness: 0.1, clearcoat: op.verniz, clearcoatRoughness: 0.08, envMapIntensity: 1.1 }); o.material = m; });
    const g = new THREE.Group(); g.add(alinhado);
    g.userData.modelo = { arquivo, dim: { largura: (deitar ? tam.z : tam.x) * esc, altura: tam.y * esc, comprimento: (deitar ? tam.x : tam.z) * esc } };
    return g;
  }
  /**
   * kit.modelo.pecas(arquivo): um PACOTE de peças (um .glb com muitas peças prontas, cada uma já em metros; os da
   * biblioteca ficam em telas/cena3d/pecas/). Devolve `peca(nome, { x, y, z, rumo, escala })`: uma cópia da peça
   * pousada onde pedido (`rumo` em graus em volta do eixo de pé), com sombra. `peca.nomes` lista as peças e
   * `peca.medidas(nome)` dá [largura x, altura y, fundo z] em metros.
   */
  modelo.pecas = (arquivo, op = {}) => {
    const onde = endereco ? endereco(arquivo) : arquivo;
    const aberto = abertos.get(onde);
    if (!aberto) throw new ModeloPendente(arquivo, onde);
    if (aberto.erro) throw new Error(aberto.erro);
    const raiz = aberto.cena, medidas = (raiz.userData && raiz.userData.medidas) || {};
    const peca = (nome, o = {}) => {
      const fonte = raiz.children.find(c => c.name === 'peca_' + nome);
      if (!fonte) throw new Error('O pacote ' + arquivo + ' não tem a peça "' + nome + '". Tem: ' + Object.keys(medidas).join(', ') + '.');
      const c = fonte.clone(true); c.position.set(0, 0, 0);
      c.traverse(m => { if (m.isMesh) { m.castShadow = o.sombra !== false; m.receiveShadow = true; if (op.material) m.material = op.material(m.material); } });
      const g = new THREE.Group(); g.add(c); g.name = nome;
      g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = THREE.MathUtils.degToRad(o.rumo || 0);
      if (o.escala) g.scale.setScalar(o.escala);
      return g;
    };
    peca.nomes = Object.keys(medidas);
    peca.medidas = nome => medidas[nome] || null;
    return peca;
  };
  modelo.vidro = (alvo, op) => vidro(alvo, kit, op);
  modelo.recortar = recortar;
  modelo.rodas = rodas;
  modelo.rotulo = (alvo, arquivo, op) => rotulo(alvo, arquivo, op, endereco);
  return modelo;
}

/**
 * kit.modelo.vidro(alvo, { cor, opaco, borda })
 * O acabamento de "ver por dentro": o alvo (um modelo inteiro, ou o `resto` de um recorte) vira vidro leitoso com a
 * borda acesa, e o que estiver dentro dele (uma peça do estúdio, uma parte recortada) aparece sólido. `opaco` de 0 a 1
 * (0,2); `borda` = a força do brilho da borda (0,16). Devolve o alvo. Ponha na cena o que fica dentro ANTES do vidro.
 */
function vidro(alvo, kit, op = {}) {
  const leite = new THREE.MeshPhysicalMaterial({ color: op.cor != null ? op.cor : 0xe9f1ff, transparent: true, opacity: op.opaco != null ? op.opaco : 0.2, roughness: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const borda = kit.material.raiox(op.cor != null ? op.cor : 0xcfe4ff, { forca: op.borda != null ? op.borda : 0.16 });
  const malhas = []; alvo.traverse(o => { if (o.isMesh && !o.userData.bordaDoVidro && !o.userData.rotulo) malhas.push(o); });
  for (const m of malhas) {
    m.material = leite; m.renderOrder = 2;
    const b = new THREE.Mesh(m.geometry, borda); b.renderOrder = 3; b.userData.bordaDoVidro = true; m.add(b);
  }
  return alvo;
}

/**
 * kit.modelo.rotulo(modelo, arquivo, { caixa, rotulo })
 * O rótulo da FOTO na frente do objeto gerado. O gerador de 3D troca as letras de um rótulo (medido em 2026-12-11: um
 * frasco de "ISDIN" saiu "ISIDIN"); esta peça põe por cima, na frente do modelo, o pedaço da foto onde está o rótulo,
 * como a foto mostra, com a borda esfumada. Vale numa frente reta ou quase (um frasco chato, uma caixa, uma bisnaga
 * de frente); o produto redondo segue "O produto redondo de uma foto só" (referencias/objeto.md).
 *   modelo   o que kit.modelo(...) devolveu, com a frente olhando para +z (a câmera): o `girar` certo
 *   arquivo  a foto em public/ do projeto ('telas/cena3d/texturas/frente.jpg'): a MESMA foto que gerou o objeto
 *   caixa    [x0, y0, x1, y1] em pixels da foto: o produto inteiro, de uma borda à outra e da tampa à base
 *   rotulo   [x0, y0, x1, y1] em pixels da foto: o pedaço que vai por cima, com uma folga em volta de todo o texto e
 *            os desenhos da frente (o kit ainda põe uma folga dele em volta, e a borda esfumada fica nela)
 * O pedaço vai no mesmo lugar do produto: a caixa da foto é a frente do modelo. Devolve a malha do rótulo, já dentro do
 * modelo (gira e anda com ele). A foto abre como a do kit.textura: a primeira chamada interrompe o `montar`.
 * Em volta do rotulo vai mais um pouco da mesma foto (ROTULO_FOLGA da caixa de cada lado, sem passar da caixa): o
 * gerador não põe as letras dele exatamente onde a foto põe, e um rotulo justo deixava as letras trocadas aparecerem
 * logo fora dele (2026-12-11: um "ISDIN" borrado em cima do rótulo, com o rotulo 25 pixels acima do texto).
 */
const ROTULO_BORDA = 0.03, ROTULO_FOLGA = 0.06;
function rotulo(alvo, arquivo, op = {}, endereco) {
  if (typeof arquivo !== 'string' || !arquivo) throw new Error('kit.modelo.rotulo pede a foto, por exemplo kit.modelo.rotulo(frasco, "telas/cena3d/texturas/frente.jpg", { caixa, rotulo }).');
  const quatro = v => Array.isArray(v) && v.length === 4 && v.every(n => typeof n === 'number' && isFinite(n)) && v[2] > v[0] && v[3] > v[1];
  const c = op.caixa, pedido = op.rotulo;
  if (!quatro(c) || !quatro(pedido)) throw new Error('kit.modelo.rotulo pede caixa e rotulo, cada um [x0, y0, x1, y1] em pixels da foto (x1 > x0, y1 > y0).');
  if (pedido[0] < c[0] || pedido[1] < c[1] || pedido[2] > c[2] || pedido[3] > c[3]) throw new Error('kit.modelo.rotulo: o rotulo tem que caber dentro da caixa do produto (os dois em pixels da mesma foto).');
  const malhas = assar(alvo, 'kit.modelo.rotulo');
  const onde = endereco ? endereco(arquivo) : arquivo;
  const aberta = imagens.get(onde);
  if (!aberta) throw new ModeloPendente(arquivo, onde, abrirTextura);
  if (aberta.erro) throw new Error(aberta.erro);
  const img = aberta.textura.image, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (pedido[2] > iw + 0.5 || pedido[3] > ih + 0.5) throw new Error('kit.modelo.rotulo: o rotulo passa da foto (' + iw + ' × ' + ih + ' pixels): confira se a caixa e o rotulo são desta foto.');
  const fx = (c[2] - c[0]) * ROTULO_FOLGA, fy = (c[3] - c[1]) * ROTULO_FOLGA;
  const r = [Math.max(c[0], 0, pedido[0] - fx), Math.max(c[1], 0, pedido[1] - fy), Math.min(c[2], iw, pedido[2] + fx), Math.min(c[3], ih, pedido[3] + fy)];
  // a caixa da foto é a frente do modelo: o rótulo vai na mesma fração da largura e da altura (a altura de baixo para cima)
  const box = new THREE.Box3();
  for (const m of malhas) { m.geo.computeBoundingBox(); box.union(m.geo.boundingBox); }
  const L = box.max.x - box.min.x, A = box.max.y - box.min.y;
  const X0 = box.min.x + L * (r[0] - c[0]) / (c[2] - c[0]), X1 = box.min.x + L * (r[2] - c[0]) / (c[2] - c[0]);
  const Y0 = box.min.y + A * (c[3] - r[3]) / (c[3] - c[1]), Y1 = box.min.y + A * (c[3] - r[1]) / (c[3] - c[1]);
  const meio = (box.min.z + box.max.z) / 2;
  // os triângulos da frente (olhando para +z, na metade da frente), cortados nas bordas do rótulo (um modelo de poucas
  // faces também leva: a frente de uma caixa são 2 triângulos), na própria superfície: levantado da frente, o rótulo
  // passava da borda do objeto visto de lado (uma linha do frasco inteiro entre 80° e 95°, medido em 2026-12-12), e
  // empurrado pela normal de cada triângulo abria frestas (2026-12-11); o polygonOffset do material o segura na frente
  const pos = [], uv = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const cortar = (poli, eixo, lim, dentroSeMaior) => {
    const fora = [], em = v => (dentroSeMaior ? v[eixo] >= lim : v[eixo] <= lim);
    for (let k = 0; k < poli.length; k++) {
      const p = poli[k], q = poli[(k + 1) % poli.length], ep = em(p), eq = em(q);
      if (ep) fora.push(p);
      if (ep !== eq) { const s = (lim - p[eixo]) / (q[eixo] - p[eixo]); fora.push(p.clone().lerp(q, s)); }
    }
    return fora;
  };
  for (const { geo } of malhas) {
    const p = geo.attributes.position, idx = geo.index;
    for (let i = 0; i + 2 < idx.count; i += 3) {
      a.fromBufferAttribute(p, idx.getX(i)); b.fromBufferAttribute(p, idx.getX(i + 1)); d.fromBufferAttribute(p, idx.getX(i + 2));
      if (a.z < meio || b.z < meio || d.z < meio) continue;
      if (Math.max(a.x, b.x, d.x) <= X0 || Math.min(a.x, b.x, d.x) >= X1 || Math.max(a.y, b.y, d.y) <= Y0 || Math.min(a.y, b.y, d.y) >= Y1) continue;
      n.subVectors(b, a).cross(e.subVectors(d, a));
      if (n.lengthSq() === 0) continue;
      n.normalize(); if (n.z < 0.05) continue;
      let poli = [a.clone(), b.clone(), d.clone()];
      poli = cortar(poli, 'x', X0, true); if (poli.length < 3) continue;
      poli = cortar(poli, 'x', X1, false); if (poli.length < 3) continue;
      poli = cortar(poli, 'y', Y0, true); if (poli.length < 3) continue;
      poli = cortar(poli, 'y', Y1, false); if (poli.length < 3) continue;
      for (let k = 1; k + 1 < poli.length; k++) for (const v of [poli[0], poli[k], poli[k + 1]]) {
        pos.push(v.x, v.y, v.z); uv.push((v.x - X0) / (X1 - X0), (v.y - Y0) / (Y1 - Y0));
      }
    }
  }
  if (!pos.length) throw new Error('kit.modelo.rotulo não achou a frente do modelo dentro do rótulo: a frente tem que olhar para a câmera (+z; confira o `girar` na vistoria) e a caixa e o rotulo têm que ser da foto que gerou o modelo.');
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  // o pedaço da foto pela própria foto (offset e repeat), sem ler os pixels: a página do editor do cliente deixa pintar a
  // foto mas não deixa lê-la; a borda esfumada vem de um desenho nosso (alphaMap)
  const mapa = aberta.textura.clone();
  mapa.offset.set(r[0] / iw, 1 - r[3] / ih); mapa.repeat.set((r[2] - r[0]) / iw, (r[3] - r[1]) / ih);
  mapa.anisotropy = 8; mapa.needsUpdate = true;
  const lado = Math.min(r[2] - r[0], r[3] - r[1]) * ROTULO_BORDA, bx = lado / (r[2] - r[0]), by = lado / (r[3] - r[1]);
  const tela = document.createElement('canvas'); tela.width = tela.height = 128;
  const ctx = tela.getContext('2d'), px = ctx.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const u = (x + 0.5) / 128, v = (y + 0.5) / 128, k = Math.max(0, Math.min(1, u / bx, (1 - u) / bx, v / by, (1 - v) / by));
    const o = (y * 128 + x) * 4; px.data[o] = px.data[o + 1] = px.data[o + 2] = Math.round(k * 255); px.data[o + 3] = 255;
  }
  ctx.putImageData(px, 0, 0);
  const borda = new THREE.CanvasTexture(tela);
  const malha = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: mapa, alphaMap: borda, transparent: true, depthWrite: false, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  malha.renderOrder = 1; malha.userData.rotulo = true;
  alvo.add(malha);
  return malha;
}

/* As malhas de um modelo com a geometria já no espaço do modelo (pousado, alinhado, no tamanho, já com o `girar`). */
function assar(g, quem = 'kit.modelo.recortar') {
  if (!g || !g.userData || !g.userData.modelo) throw new Error(quem + ' pede o que kit.modelo(...) devolveu.');
  g.updateMatrixWorld(true);
  const volta = new THREE.Matrix4().copy(g.matrixWorld).invert(), malhas = [];
  g.traverse(o => {
    if (!o.isMesh || o.userData.bordaDoVidro || o.userData.rotulo) return;
    const geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(volta, o.matrixWorld));
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i));
    malhas.push({ geo, material: o.material });
  });
  return malhas;
}

const dentro = {
  // um cilindro deitado: `eixo` é a direção em que ele é comprido ('x': uma roda de carro; 'y': um botão, uma tampa)
  cilindro(r, x, y, z) {
    const [cx, cy, cz] = r.centro, e = r.eixo || 'x', meia = (r.largura != null ? r.largura : r.raio) / 2;
    const [ao, a, b] = e === 'x' ? [x - cx, y - cy, z - cz] : e === 'y' ? [y - cy, x - cx, z - cz] : [z - cz, x - cx, y - cy];
    return Math.abs(ao) <= meia && a * a + b * b <= r.raio * r.raio;
  },
  caixa(r, x, y, z) { return x >= r.min[0] && x <= r.max[0] && y >= r.min[1] && y <= r.max[1] && z >= r.min[2] && z <= r.max[2]; },
  esfera(r, x, y, z) { const [cx, cy, cz] = r.centro; return (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 <= r.raio * r.raio; }
};

/**
 * kit.modelo.recortar(objeto, regioes)
 * Um modelo gerado de foto vem numa peça só. O recorte tira dele as partes que a cena precisa mexer, acender ou
 * deixar sólidas dentro do vidro (uma roda, a alça, a tampa, o bico, o assento): cada triângulo cujo centro cai numa
 * região sai do corpo e vira daquela parte. As medidas são as do modelo já pousado e no tamanho (x de lado, y de pé a
 * partir do chão, z ao longo do comprido), as mesmas de `userData.modelo.dim`.
 *   regioes  [{ nome, tipo: 'cilindro', centro: [x,y,z], raio, largura, eixo: 'x'|'y'|'z' },
 *             { nome, tipo: 'caixa', min: [x,y,z], max: [x,y,z] }, { nome, tipo: 'esfera', centro, raio }]
 * Devolve { resto, partes: { nome: Group } }: `resto` é o corpo sem as partes; cada parte é um grupo com a origem no
 * centro da região (numa caixa, no meio do que ela pegou): girar a parte gira em volta do centro dela, e
 * `parte.position` é onde ela está no modelo (some a ela para levantar, afastar, encaixar). Tudo continua dentro do `objeto`.
 * Uma região que não pegou nada quebra o `montar` com o nome dela (a medida estava errada).
 */
function recortar(objeto, regioes) {
  if (!Array.isArray(regioes) || !regioes.length) throw new Error('kit.modelo.recortar pede a lista de regiões.');
  regioes.forEach(r => { if (!r || !r.nome || !dentro[r.tipo]) throw new Error('kit.modelo.recortar: cada região tem `nome` e `tipo` (cilindro, caixa ou esfera).'); });
  const malhas = assar(objeto), dim = objeto.userData.modelo;
  const resto = new THREE.Group(), partes = {}, contagem = regioes.map(() => 0);
  // a origem de cada parte: o centro da região (o eixo de um cilindro, o meio de uma esfera); numa caixa, o meio do
  // que ela de fato pegou (uma caixa folgada, "tudo acima de y", não leva a origem para fora do modelo)
  const somas = regioes.map(() => [0, 0, 0]), malhasDasPartes = regioes.map(() => []);
  for (const { geo, material } of malhas) {
    const pos = geo.attributes.position, idx = geo.index.array, listas = regioes.map(() => []), corpo = [];
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
      // `inteiro: true` na região: só leva o triângulo que cabe inteiro nela (a roda sem lascas do para-lama em volta)
      const cabe = (R, i) => dentro[R.tipo](R, pos.getX(i), pos.getY(i), pos.getZ(i));
      let dono = -1; for (let i = 0; i < regioes.length; i++) { const R = regioes[i]; if (R.inteiro ? cabe(R, a) && cabe(R, b) && cabe(R, c) : dentro[R.tipo](R, x, y, z)) { if (R.fica && !R.fica(geo, a, b, c, Math.hypot(y - R.centro[1], z - R.centro[2]))) continue; dono = i; break; } }
      (dono < 0 ? corpo : listas[dono]).push(a, b, c);
      if (dono >= 0) { somas[dono][0] += x; somas[dono][1] += y; somas[dono][2] += z; }
    }
    const fatia = lista => { const g = new THREE.BufferGeometry(); for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.attributes[k]); g.setIndex(lista); return g; };
    if (corpo.length) resto.add(new THREE.Mesh(fatia(corpo), material));
    listas.forEach((lista, i) => {
      if (!lista.length) return;
      contagem[i] += lista.length / 3;
      malhasDasPartes[i].push(new THREE.Mesh(fatia(lista), material.clone()));
    });
  }
  regioes.forEach((r, i) => {
    const c = r.centro ? r.centro : somas[i].map(v => v / Math.max(1, contagem[i]));
    const g = new THREE.Group(); g.position.set(c[0], c[1], c[2]);
    malhasDasPartes[i].forEach(m => { m.position.set(-c[0], -c[1], -c[2]); g.add(m); });
    partes[r.nome] = g;
  });
  const vazia = regioes.findIndex((R, i) => !contagem[i] && !R.opcional);
  if (vazia >= 0) throw new Error('kit.modelo.recortar: a região "' + regioes[vazia].nome + '" não pegou nada do modelo. O modelo mede ' + ['largura', 'altura', 'comprimento'].map(k => k + ' ' + dim.dim[k].toFixed(2)).join(', ') + ' (x de lado, y a partir do chão, z ao longo do comprido).');
  objeto.clear(); objeto.add(resto); Object.values(partes).forEach(p => objeto.add(p));
  objeto.userData.modelo.recorte = Object.fromEntries(regioes.map((r, i) => [r.nome, contagem[i]]));
  return { resto, partes };
}

/**
 * kit.modelo.rodas(objeto, { raio, largura })
 * Para o que anda sobre rodas (carro, moto de 4 apoios, carrinho, caminhão de 2 eixos): acha as 4 manchas em que o
 * modelo encosta no chão e recorta uma roda em cada. `raio` = o raio da roda como fração do comprimento (0,072).
 * Devolve { resto, rodas: [{ eixo, gira, lado, frente }] }: `gira.rotation.x` roda a roda, `eixo.rotation.y` esterça;
 * `lado` é 1 (x positivo) ou -1, `frente` é 1 (z positivo) ou -1.
 */
/* O círculo da roda: centro (z, r) encostado no chão, raio r. Procura em volta do chute o que tem mais pontos na banda. */
function medirRoda(malhas, cx, cz, L, chute) {
  const lado = Math.sign(cx) || 1; let pts = [];
  for (const { geo } of malhas) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.sign(x) === lado && Math.abs(x) > Math.abs(cx) - 0.05 * L && Math.abs(z - cz) < 0.14 * L && y < 0.27 * L) pts.push(z, y); } }
  const passo = Math.max(1, Math.ceil(pts.length / 2 / 6000)); if (passo > 1) { const menos = []; for (let i = 0; i < pts.length; i += 2 * passo) menos.push(pts[i], pts[i + 1]); pts = menos; }
  // o centro fica a um raio do chão, ou um pouco acima (a roda de um modelo gerado pode estar milímetros no ar)
  let melhor = { r: chute, z: cz, y: chute, nota: -1 };
  for (let r = 0.045 * L; r <= 0.115 * L; r += 0.001 * L) for (let dz = -0.025 * L; dz <= 0.0251 * L; dz += 0.0025 * L) for (let dy = 0; dy <= 0.0161 * L; dy += 0.004 * L) {
    let n = 0; const z0 = cz + dz, y0 = r + dy, folga = 0.03 * r;
    for (let i = 0; i < pts.length; i += 2) if (Math.abs(Math.hypot(pts[i] - z0, pts[i + 1] - y0) - r) < folga) n++;
    const nota = n / r; if (nota > melhor.nota) melhor = { r, z: z0, y: y0, nota };
  }
  return melhor;
}
/* Na borda da roda, o que não tem a cor do pneu é lasca do para-lama (num modelo gerado a lataria encosta no pneu e
   entra no recorte): `corDoPneu` lê a pintura do modelo e devolve o teste "este triângulo fica na roda?". Do meio da
   Limite conhecido: lataria branca, prata ou preta não tem cor e passa por pneu; aí a lasca do para-lama some junto com o
   pneu velho (um entalhe pequeno na caixa de roda) em vez de ficar na lataria. Medido só em carro azul e branco. */
function corDoPneu(malhas) {
  const lidas = new Map();
  const ler = mat => {
    if (lidas.has(mat)) return lidas.get(mat);
    let d = null; const img = mat.map && mat.map.image;
    try { if (img) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 512, 512); d = { px: x.getImageData(0, 0, 512, 512).data, vira: mat.map.flipY }; } } catch (e) { d = null; }
    lidas.set(mat, d); return d;
  };
  const porGeo = new Map(malhas.map(m => [m.geo, ler(m.material)]));
  if (![...porGeo.values()].some(Boolean)) return null;
  return (geo, a, b, c) => {
    const t = porGeo.get(geo), uv = geo.attributes.uv; if (!t || !uv) return true;
    const u = (uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, v = (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3;
    const px = Math.min(511, Math.max(0, Math.floor((u - Math.floor(u)) * 512))), vv = v - Math.floor(v), py = Math.min(511, Math.max(0, Math.floor((t.vira ? 1 - vv : vv) * 512))), o = (py * 512 + px) * 4;
    const R = t.px[o] / 255, G = t.px[o + 1] / 255, B = t.px[o + 2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    return !(mx - mn > 0.22 && mx > 0.2); // colorido = lataria; cinza, preto ou branco = pneu e aro
  };
}
/* O giro que leva o eixo x ao eixo de verdade de uma roda: a direção em que os pontos do aro menos se espalham (um
   disco é fino na direção do eixo). Só vale de 1,5° a 15° de queda; fora disso, a roda está reta ou a medida falhou. */
function caida(parte) {
  const C = [0, 0, 0, 0, 0, 0], v = new THREE.Vector3(); let n = 0, mx = 0, my = 0, mz = 0; const pts = [];
  parte.traverse(o => { if (!o.isMesh) return; const idx = o.geometry.index.array, p = o.geometry.attributes.position, passo = Math.max(3, Math.floor(idx.length / 9000) * 3); for (let i = 0; i < idx.length; i += passo) { v.fromBufferAttribute(p, idx[i]).add(o.position); pts.push(v.x, v.y, v.z); mx += v.x; my += v.y; mz += v.z; n++; } });
  if (n < 50) return new THREE.Quaternion();
  mx /= n; my /= n; mz /= n;
  for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - mx, y = pts[i + 1] - my, z = pts[i + 2] - mz; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; }
  const t = C[0] + C[3] + C[5]; let a = [1, 0, 0];
  for (let k = 0; k < 80; k++) { const b = [t * a[0] - (C[0] * a[0] + C[1] * a[1] + C[2] * a[2]), t * a[1] - (C[1] * a[0] + C[3] * a[1] + C[4] * a[2]), t * a[2] - (C[2] * a[0] + C[4] * a[1] + C[5] * a[2])], m = Math.hypot(b[0], b[1], b[2]) || 1; a = [b[0] / m, b[1] / m, b[2] / m]; }
  if (a[0] < 0) a = [-a[0], -a[1], -a[2]];
  const ang = Math.acos(Math.min(1, a[0]));
  return ang > 0.026 && ang < 0.26 ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(a[0], a[1], a[2])) : new THREE.Quaternion();
}
/* Um pneu redondo de verdade: perfil de ombro arredondado girado em volta do eixo da roda (x). */
function pneuLimpo(r, aro, largura) {
  const d = aro * r - 0.01 * r, m = largura / 2, o = 0.12 * r, perfil = [[d, -m], [r - o, -m], [r - o * 0.3, -m + o * 0.3], [r, -m + o], [r, m - o], [r - o * 0.3, m - o * 0.3], [r - o, m], [d, m]];
  const g = new THREE.LatheGeometry(perfil.map(([raio, x]) => new THREE.Vector2(raio, x)), 56); g.rotateZ(-Math.PI / 2);
  const pneu = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x101012, roughness: 0.88, metalness: 0, side: THREE.DoubleSide }));
  pneu.userData.pneuLimpo = true; return pneu;
}
function rodas(objeto, op = {}) {
  const malhas = assar(objeto), dim = objeto.userData.modelo.dim;
  const r = (op.raio || 0.072) * dim.comprimento, largura = op.largura != null ? op.largura : r * 1.55;
  // um modelo gerado nem sempre pousa as 4 rodas no mesmo plano (uma fica milímetros no ar): a faixa de "encosta no chão"
  // sobe aos poucos até achar os 4 cantos
  // cada canto fica com a faixa MAIS BAIXA em que ele aparece: a roda que está no ar entra numa faixa mais alta sem que o
  // para-choque e a saia dos outros cantos entrem junto na conta
  const soma = {}, cantos = ['1,1', '-1,1', '1,-1', '-1,-1'], faltam = () => cantos.filter(k => !soma[k]);
  for (const faixa of [0.03, 0.05, 0.08, 0.12]) {
    const nesta = {};
    for (const { geo } of malhas) { const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < faixa * dim.altura) { const k = (Math.sign(pos.getX(i)) || 1) + ',' + (Math.sign(pos.getZ(i)) || 1), m = nesta[k] || (nesta[k] = { x: 0, z: 0, n: 0 }); m.x += pos.getX(i); m.z += pos.getZ(i); m.n++; } }
    for (const k of cantos) if (!soma[k] && nesta[k] && nesta[k].n >= 3) soma[k] = nesta[k];
    if (!faltam().length) break;
  }
  const falta = faltam();
  if (falta.length) throw new Error('kit.modelo.rodas: o modelo não encosta no chão nos 4 cantos (achei ' + (4 - falta.length) + ' de 4). Recorte as rodas com kit.modelo.recortar e as medidas delas.');
  // o raio e o centro de CADA roda saem da malha: o círculo que encosta no chão e passa por mais pontos da banda do
  // pneu. Com o raio chutado (uma fração do comprimento) o eixo ficava fora do centro e a roda girava bamba (11-23).
  const medida = cantos.map(k => op.raio ? { r, y: r, z: soma[k].z / soma[k].n } : medirRoda(malhas, soma[k].x / soma[k].n, soma[k].z / soma[k].n, dim.comprimento, r));
  if (!op.raio) {
    // o raio de cada roda não foge mais de 5 % do raio do meio (uma medida que escapou para o para-lama volta); o centro
    // de cada roda fica o dela: num modelo gerado as rodas dos dois lados não ficam no mesmo z
    const raios = medida.map(m => m.r).sort((a, b) => a - b), rm = (raios[1] + raios[2]) / 2;
    medida.forEach(m => { const novo = Math.max(rm * 0.95, Math.min(rm * 1.05, m.r)); m.y += novo - m.r; m.r = novo; });
  }
  const pneu = corDoPneu(malhas);
  // o aro e os raios do modelo ficam (até 72 % do raio: é o que a foto mostrou inteiro); a faixa do pneu sai e entra um
  // pneu limpo no lugar. Num modelo gerado o pneu não é redondo e a parte de cima vem fundida com o para-lama: girando,
  // a roda bambeia e leva lascas da lataria junto (11-23). Da faixa do pneu só sai o que tem cor de pneu.
  const ARO = 0.72, regioes = [];
  cantos.forEach((k, i) => {
    const centro = [soma[k].x / soma[k].n, medida[i].y, medida[i].z], larg = op.largura != null ? op.largura : medida[i].r * 1.55;
    regioes.push({ nome: 'roda' + i, tipo: 'cilindro', eixo: 'x', centro, raio: medida[i].r * ARO, largura: larg });
    regioes.push({ nome: 'pneu' + i, tipo: 'cilindro', eixo: 'x', centro, raio: medida[i].r * 1.03, largura: larg, opcional: true, fica: pneu && ((geo, a, b, c) => pneu(geo, a, b, c)) });
  });
  objeto.userData.modelo.rodas = medida.map(m => ({ raio: m.r, z: m.z }));
  const { resto, partes } = recortar(objeto, regioes);
  return {
    resto,
    rodas: cantos.map((k, i) => {
      // o grupo da parte vira o eixo (esterça em y); dentro dele, um grupo que gira em x
      // a roda de um carro rebaixado vem caída (inclinada para dentro em cima): ela tem que girar em volta do eixo DELA,
      // não do eixo x da cena, senão o aro bambeia. `caida` acha a direção do eixo pelos pontos do aro; `tombo` deita a
      // roda nessa direção, `gira` roda dentro dele e `reta` devolve o aro à posição em que o modelo o trouxe
      const eixo = partes['roda' + i], gira = new THREE.Group(), tombo = new THREE.Group(), reta = new THREE.Group();
      const q = caida(eixo); tombo.quaternion.copy(q); reta.quaternion.copy(q).invert();
      [...eixo.children].forEach(c => reta.add(c)); gira.add(reta); tombo.add(gira); eixo.add(tombo);
      const velho = partes['pneu' + i]; if (velho && velho.parent) velho.parent.remove(velho);
      gira.add(pneuLimpo(medida[i].r, ARO, medida[i].r * 0.74));
      const [lado, frente] = k.split(',').map(Number);
      return { eixo, gira, lado, frente };
    })
  };
}
