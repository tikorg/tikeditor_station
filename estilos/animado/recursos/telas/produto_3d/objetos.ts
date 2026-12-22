import { type BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Object3D, PlaneGeometry, TorusGeometry, Vector2, Vector3, type CanvasTexture, type Material, type Texture } from "three";
import { beira, canto, chapa, metal, tela2d } from "../pecas_3d";

/* AS EMBALAGENS, feitas só com código: pote, frasco, garrafa, lata e caixa. O corpo e a tampa têm a cor que se pede; o
   rótulo é a arte do cliente, enrolada no corpo sem esticar. Tudo de pé em y = 0. */

export type Forma = "pote" | "frasco" | "garrafa" | "lata" | "caixa";
export type Embalagem = { grupo: Group; tampa: Group; alto: number; largo: number; /** o rótulo: o meio e a altura dele */ rotulo: { y: number; alto: number } };
/** O corpo de cada uma: raio, onde começa e acaba o rótulo, e o contorno [raio, altura]. */
const FORMAS = {
  pote: { raio: 0.92, rotulo: [0.2, 1.36], ombro: [[0.92, 1.44], [0.905, 1.52], [0.86, 1.565], [0.82, 1.58], [0.82, 1.7]], tampa: { raio: 0.945, y: 1.6, alto: 0.44, dentes: 90 } },
  frasco: { raio: 0.66, rotulo: [0.22, 1.62], ombro: [[0.66, 1.74], [0.645, 1.86], [0.58, 1.98], [0.44, 2.07], [0.33, 2.1], [0.31, 2.13], [0.31, 2.3]], tampa: { raio: 0.385, y: 2.13, alto: 0.56, dentes: 54 } },
  garrafa: { raio: 0.5, rotulo: [0.5, 1.6], ombro: [[0.5, 1.86], [0.49, 2.04], [0.43, 2.24], [0.31, 2.46], [0.21, 2.66], [0.18, 2.84], [0.18, 3.06], [0.2, 3.08], [0.2, 3.13]], tampa: { raio: 0.215, y: 3.06, alto: 0.27, dentes: 40 } },
  lata: { raio: 0.58, rotulo: [0.13, 1.95], ombro: [[0.58, 1.97], [0.57, 2.02], [0.505, 2.12], [0.5, 2.15], [0.52, 2.165], [0.515, 2.185], [0.49, 2.18], [0.475, 2.12]], tampa: { raio: 0.475, y: 2.12, alto: 0, dentes: 0 } },
} as const;

/** Um lado liso ou serrilhado, com as beiras em volta. */
const tampinha = (raio: number, alto: number, dentes: number, m: Material) => {
  const g = new Group();
  const b = Math.min(0.05, alto * 0.14);
  const perfil = [[0, alto], [raio - b, alto], ...Array.from({ length: 7 }, (_, i) => { const a = (Math.PI / 2) * (i / 6); return [raio - b + b * Math.sin(a), alto - b + b * Math.cos(a)]; }), [raio, 0.03], [raio - 0.012, 0], [raio - 0.06, 0]];
  // de baixo para cima: é o que deixa a face de fora para fora
  const geo = new LatheGeometry(perfil.reverse().map(([x, y]) => new Vector2(x, y)), dentes * 4);
  const p = geo.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < 0.02 || y > alto - b * 0.9) continue;
    // pela coluna, não pelo ângulo: a última coluna fecha em cima da primeira
    const k = Math.floor(i / perfil.length) % 4 < 2 ? 1.013 : 0.987;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const nn = geo.attributes.normal!;
  for (let j = 0, fim = p.count - perfil.length; j < perfil.length; j++) {
    const n = new Vector3(nn.getX(j) + nn.getX(fim + j), nn.getY(j) + nn.getY(fim + j), nn.getZ(j) + nn.getZ(fim + j)).normalize();
    nn.setXYZ(j, n.x, n.y, n.z);
    nn.setXYZ(fim + j, n.x, n.y, n.z);
  }
  g.add(new Mesh(geo, m));
  return g;
};

const plastico = (cor: string, aspero = 0.34) => new MeshPhysicalMaterial({ color: new Color(cor), roughness: aspero, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.22 });

export const sombraDe = (l: number, a: number) => {
  const m = new Mesh(new PlaneGeometry(l * 2.1, a * 2.1), new MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela2d(256, 256, q => { const g = q.createRadialGradient(128, 128, 20, 128, 128, 122); g.addColorStop(0, "rgba(0,0,0,.62)"); g.addColorStop(0.42, "rgba(0,0,0,.4)"); g.addColorStop(0.75, "rgba(0,0,0,.1)"); g.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = g; q.fillRect(0, 0, 256, 256); }) }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.002;
  m.renderOrder = -1;
  return m;
};

/** A arte cobre tudo, sem nada transparente? (a que o navegador não deixa ler conta como transparente) */
const fechada = (arte: Texture) => {
  try {
    const q = document.createElement("canvas");
    q.width = q.height = 64;
    const x = q.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(arte.image as CanvasImageSource, 0, 0, 64, 64);
    return x.getImageData(0, 0, 64, 64).data.every((v, i) => i % 4 !== 3 || v > 250);
  } catch {
    return false;
  }
};
/** O rótulo. O fechado é desenhado ANTES do corpo: o corpo atrás dele nem é pintado (sem placa de vídeo, o reflexo é o que
    mais pesa no quadro). O que tem transparência vai por cima, como sempre. */
const papelDoRotulo = (geo: BufferGeometry, arte: Texture, como: object) => {
  const m = new Mesh(geo, new MeshPhysicalMaterial({ map: arte, ...como }));
  if (fechada(arte)) m.renderOrder = -2;
  else (m.material as Material).transparent = true;
  return m;
};

/** Monta a embalagem. `arte` = a textura do rótulo; `volta` = largura ÷ altura dela (quanto do corpo ela dá a volta). */
export const embalagem = (forma: Forma, corpo: string, tampaCor: string, arte: Texture): Embalagem => {
  const g = new Group();
  const tampa = new Group();
  const im = arte.image as { width: number; height: number };
  const volta = im.width / Math.max(1, im.height);
  if (forma === "caixa") {
    const a = 2.3;
    const l = Math.min(2.2, Math.max(1.1, a * volta));
    const f = 0.74;
    const m = plastico(corpo, 0.5);
    const b = 0.018;
    const caixa = new Group();
    caixa.position.y = a / 2;
    const frente = new Mesh(chapa(l - 2 * b, a - 2 * b, 0.03), m);
    frente.position.z = f / 2;
    const tras = frente.clone();
    tras.rotation.y = Math.PI;
    tras.position.z = -f / 2;
    const rotulo = papelDoRotulo(new PlaneGeometry(l - 2 * b, a - 2 * b), arte, { roughness: 0.46, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 });
    rotulo.position.z = f / 2 + 0.002;
    caixa.add(new Mesh(beira(l, a, 0.045, [...canto(b, f / 2, 1), ...canto(b, -f / 2, -1)]), m), frente, tras, rotulo);
    g.add(caixa, tampa);
    return { grupo: g, tampa, alto: a, largo: Math.hypot(l, f) * 0.96, rotulo: { y: a / 2, alto: a } };
  }
  const f = FORMAS[forma];
  const deMetal = forma === "lata";
  const m = deMetal ? metal(corpo, 0.3) : plastico(corpo);
  const pe = [[0, 0.03], [f.raio - 0.16, 0.03], [f.raio - 0.13, 0.0], [f.raio - 0.09, 0.0], ...Array.from({ length: 7 }, (_, i) => { const a = (Math.PI / 2) * (i / 6); return [f.raio - 0.09 + 0.09 * Math.sin(a), 0.09 - 0.09 * Math.cos(a)]; })];
  g.add(new Mesh(new LatheGeometry([...pe, ...f.ombro].map(([x, y]) => new Vector2(x, y)), 160), m));
  const [de, ate] = f.rotulo;
  const altoDoRotulo = ate - de;
  const giro = Math.min(Math.PI * 1.985, (altoDoRotulo * volta) / f.raio);
  const altura = Math.min(altoDoRotulo, (giro * f.raio) / volta);
  const geo = new CylinderGeometry(f.raio + 0.005, f.raio + 0.005, altura, 160, 1, true, -giro / 2, giro);
  const rotulo = papelDoRotulo(geo, arte, { roughness: deMetal ? 0.34 : 0.42, metalness: deMetal ? 0.25 : 0, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  rotulo.position.y = (de + ate) / 2;
  g.add(rotulo);
  let topo = f.ombro[f.ombro.length - 1]![1];
  if (forma === "lata") {
    const prata = metal("#d5d7da", 0.26);
    const disco = new Mesh(new LatheGeometry([[0, 2.115], [0.36, 2.115], [0.4, 2.1], [0.45, 2.105], [0.48, 2.13]].map(([x, y]) => new Vector2(x, y)), 96), prata);
    const anel = new Mesh(new TorusGeometry(0.095, 0.022, 10, 40), prata);
    anel.scale.set(0.85, 1.25, 1);
    anel.rotation.x = -Math.PI / 2;
    anel.position.set(0, 2.135, 0.05);
    const lingua = new Mesh(new CapsuleGeometry(0.05, 0.09, 4, 14), prata);
    lingua.rotation.x = Math.PI / 2;
    lingua.scale.y = 1;
    lingua.position.set(0, 2.13, -0.1);
    g.add(disco, anel, lingua);
  } else {
    const t = f.tampa;
    tampa.add(tampinha(t.raio, t.alto, t.dentes, plastico(tampaCor, 0.42)));
    tampa.position.y = t.y;
    topo = t.y + t.alto;
    // a boca, que aparece quando a tampa sai
    const boca = f.ombro[f.ombro.length - 1]!;
    const aro = new Mesh(new TorusGeometry(boca[0] - 0.03, 0.03, 12, 90), m);
    aro.rotation.x = Math.PI / 2;
    aro.position.y = boca[1];
    const fundo = new Mesh(new CylinderGeometry(boca[0] - 0.03, boca[0] - 0.03, 0.01, 72), new MeshBasicMaterial({ color: new Color(corpo).multiplyScalar(0.12) }));
    fundo.position.y = boca[1] - 0.05;
    g.add(aro, fundo);
  }
  g.add(tampa);
  return { grupo: g, tampa, alto: topo, largo: f.raio * 2, rotulo: { y: (de + ate) / 2, alto: altura } };
};

/** O rótulo escrito, para quem não mandou a arte: o nome bem grande, uma linha e um detalhe, na cor dele. */
export const rotuloEscrito = (o: { nome: string; linha?: string; detalhe?: string; cor: string; tinta: string; marca: string; pilha: string; volta: number }): CanvasTexture => {
  const a = 1100;
  const l = Math.round(a * o.volta);
  return tela2d(l, a, q => {
    q.fillStyle = o.cor;
    q.fillRect(0, 0, l, a);
    const meio = l / 2;
    const cabe = Math.min(l * 0.9, a * 1.02);
    q.textAlign = "center";
    q.textBaseline = "alphabetic";
    const partes = o.nome.split("|");
    let corpo = 330;
    const fonte = (n: number, peso = 800) => { q.font = `${peso} ${n}px ${o.pilha}`; };
    fonte(corpo);
    corpo *= Math.min(1.25, cabe / Math.max(...partes.map(p => q.measureText(p).width), 1), 620 / (partes.length * corpo * 0.92));
    fonte(corpo);
    q.fillStyle = o.tinta;
    const alto = partes.length * corpo * 0.92;
    const y0 = a * 0.47 - alto / 2 + corpo * 0.78;
    partes.forEach((p, i) => q.fillText(p, meio, y0 + i * corpo * 0.92));
    q.fillStyle = o.marca;
    q.beginPath();
    q.arc(meio, 128, 52, 0, 7);
    q.fill();
    if (o.linha) { fonte(62, 600); q.fillStyle = o.tinta; q.fillText(o.linha, meio, y0 + (partes.length - 1) * corpo * 0.92 + 108); }
    q.fillStyle = o.marca;
    q.fillRect(0, a - 150, l, 150);
    if (o.detalhe) { fonte(56, 700); q.fillStyle = o.cor; q.fillText(o.detalhe, meio, a - 56); }
  });
};

/** Uma linha de medida: a barra que cresce, os dois traços da ponta e o número ao lado. */
export const medida = (texto: string, comprido: number, cor: string, pilha: string) => {
  const g = new Group();
  const m = new MeshBasicMaterial({ color: cor });
  const barra = new Mesh(new PlaneGeometry(0.012, 1), m);
  const ponta = [0, 1].map(() => new Mesh(new PlaneGeometry(0.14, 0.012), m));
  const t = tela2d(620, 170, q => { q.font = `800 128px ${pilha}`; q.textAlign = "right"; q.textBaseline = "middle"; q.fillStyle = cor; q.fillText(texto, 612, 90); });
  const numero = new Mesh(new PlaneGeometry(1.25, 1.25 * (170 / 620)), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  numero.position.set(-0.72, comprido / 2, 0);
  g.add(barra, ...ponta, numero);
  const fim = new Object3D();
  g.add(fim);
  return {
    grupo: g,
    cresce: (v: number, n: number) => {
      const a = comprido * v;
      barra.scale.y = Math.max(0.001, a);
      barra.position.y = comprido / 2;
      ponta[0]!.position.y = comprido / 2 - a / 2;
      ponta[1]!.position.y = comprido / 2 + a / 2;
      fim.position.y = comprido / 2 + a / 2;
      (numero.material as MeshBasicMaterial).opacity = n;
      numero.position.x = -0.72 - 0.12 * (1 - n);
      g.visible = v > 0.002;
    },
  };
};
