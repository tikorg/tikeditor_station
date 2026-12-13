import {
  ACESFilmicToneMapping,
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LoadingManager,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Object3D,
  type Texture,
  type WebGLRenderer
} from 'three'
import {
  GLTFLoader,
  type GLTF,
  type GLTFParser
} from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * The 3D piece's scene, ONE file in two repos, byte for byte (owner,
 * 2026-12-11: the 3D edit of the editor, "o giro tem que ser pra todos os
 * lados", "o ideal seria sempre começar sem fundo nenhum"; what he turns in
 * the editor is what the video turns):
 * - tikeditor's panel: `resources/app/editor/objeto3d/cena.ts`, under the
 *   editor's stage (`palco.ts`: the person's drag, "De frente", "Imagem neste
 *   ângulo");
 * - the station: `estilos/por_dentro/recursos/telas/objeto3d/cena.ts`, under
 *   the `objeto3d` screen (`index.tsx`: one turn over the card's time).
 * The object opened as the station's cena3d opens one (`modelo.js`:
 * straightened, standing on y = 0, the long side along z, `girar`, `tamanho`,
 * the photo's label cut onto its front like `kit.modelo.rotulo`), the light,
 * the reflections, the tone and where the camera stands for an angle. Each
 * side only adds what moves the camera. three 0.160.0 on both. Change it
 * here, copy it to the other: the panel's `objeto3d/copia.test.ts` fails
 * while they differ.
 */

/** Where the photo's label goes: the product's box and the label's, in the photo's pixels. */
export type Objeto3d = {
  /** The `.glb`. */
  modelo: string
  /** The photo whose label is laid on the front; none = the object as generated. */
  foto?: string | null
  /** The product's box in the photo, `[x0, y0, x1, y1]`. */
  caixa?: Quad | null
  /** The label's box in the photo, `[x0, y0, x1, y1]`. */
  rotulo?: Quad | null
  /** The turn that puts the front to the camera, radians. */
  girar?: number
  /** The largest side, in the scene's units (only the framing reads it). */
  tamanho?: number
}

export type Quad = [number, number, number, number]

/**
 * Where the camera looks from: degrees from straight above (`polar`, 0 to
 * 180), degrees around the object (`azimute`, 0 = the front), and how far as
 * a share of the front's distance (`zoom`, 1 = the front's framing).
 */
export type Angulo = { polar: number; azimute: number; zoom: number }

/** The framing's share of the object's height, and how far above its middle the camera sits. */
export const ENQUADRA = 0.62
export const ACIMA = 0.06
export const FOV = 26

/** The front: level with the object, a hair above its middle, at the framing's distance. */
export const DE_FRENTE: Angulo = {
  polar:
    90 -
    (Math.atan((ACIMA * Math.tan((FOV * Math.PI) / 360)) / ENQUADRA) * 180) /
      Math.PI,
  azimute: 0,
  zoom: 1
}

export const ZOOM_MIN = 0.55
export const ZOOM_MAX = 1.6

/** Two angles the eye cannot tell apart (the front's button goes off). */
export function mesmoAngulo(a: Angulo, b: Angulo) {
  const volta = ((((a.azimute - b.azimute) % 360) + 540) % 360) - 180

  return (
    Math.abs(a.polar - b.polar) < 0.6 &&
    Math.abs(volta) < 0.6 &&
    Math.abs(a.zoom - b.zoom) < 0.01
  )
}

/** modelo.js `endireitar`: the turn about y that leaves the smallest box on the floor. */
function endireitar(cena: Object3D) {
  const pontos: number[] = []
  const v = new Vector3()

  cena.traverse((o: Object3D) => {
    if (!(o as Mesh).isMesh) return

    const posicao = (o as Mesh).geometry.attributes.position!
    const passo = Math.max(1, Math.floor(posicao.count / 4000))

    for (let i = 0; i < posicao.count; i += passo) {
      v.fromBufferAttribute(posicao, i).applyMatrix4(o.matrixWorld)
      pontos.push(v.x, v.z)
    }
  })

  const area = (giro: number) => {
    const c = Math.cos(giro)
    const s = Math.sin(giro)
    let x0 = Infinity
    let x1 = -Infinity
    let z0 = Infinity
    let z1 = -Infinity

    for (let i = 0; i < pontos.length; i += 2) {
      const x = pontos[i]! * c + pontos[i + 1]! * s
      const z = -pontos[i]! * s + pontos[i + 1]! * c

      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      z0 = Math.min(z0, z)
      z1 = Math.max(z1, z)
    }

    return (x1 - x0) * (z1 - z0)
  }

  const reta = area(0)
  let melhor = 0
  let menor = reta

  for (let grau = 1; grau < 90; grau++) {
    const a = area((grau * Math.PI) / 180)

    if (a < menor) {
      menor = a
      melhor = (grau * Math.PI) / 180
    }
  }

  return menor < reta * 0.93 ? melhor : 0
}

/** modelo.js `fazerModelo`, the part a product uses. */
function montarModelo(cena: Object3D, tamanho: number, girar: number) {
  cena.updateMatrixWorld(true)

  let raiz = cena
  const giro = endireitar(cena)

  if (giro) {
    raiz = new Group()
    raiz.add(cena)
    raiz.rotation.y = giro
    raiz.updateMatrixWorld(true)
  }

  const caixa = new Box3().setFromObject(raiz, true)
  const lados = caixa.getSize(new Vector3())
  const centro = caixa.getCenter(new Vector3())
  const escala = tamanho / Math.max(lados.x, lados.y, lados.z)

  raiz.position.set(-centro.x, -caixa.min.y, -centro.z)

  const alinhado = new Group()

  alinhado.add(raiz)
  alinhado.rotation.y = (lados.x > lados.z ? Math.PI / 2 : 0) + girar
  alinhado.scale.setScalar(escala)

  const grupo = new Group()

  grupo.add(alinhado)

  return { grupo, altura: lados.y * escala }
}

/** modelo.js `rotulo` (`kit.modelo.rotulo`): the photo's label laid on the triangles of the front inside its box. */
function colarRotulo(alvo: Group, textura: Texture, caixa: Quad, rotulo: Quad) {
  alvo.updateMatrixWorld(true)

  const volta = new Matrix4().copy(alvo.matrixWorld).invert()
  const malhas: BufferGeometry[] = []

  alvo.traverse((o: Object3D) => {
    if (!(o as Mesh).isMesh || o.userData.rotulo) return

    const geometria = (o as Mesh).geometry
      .clone()
      .applyMatrix4(new Matrix4().multiplyMatrices(volta, o.matrixWorld))

    if (!geometria.index) {
      geometria.setIndex(
        Array.from(
          { length: geometria.attributes.position!.count },
          (_, i) => i
        )
      )
    }

    malhas.push(geometria)
  })

  const imagem = textura.image as HTMLImageElement
  const largura = imagem.naturalWidth || imagem.width
  const altura = imagem.naturalHeight || imagem.height
  const caixa3d = new Box3()

  for (const geometria of malhas) {
    geometria.computeBoundingBox()
    caixa3d.union(geometria.boundingBox!)
  }

  const L = caixa3d.max.x - caixa3d.min.x
  const A = caixa3d.max.y - caixa3d.min.y
  const [c0, c1, c2, c3] = caixa
  // a little more of the same photo around the box asked (modelo.js ROTULO_FOLGA:
  // 6% of the product's box on each side, never past it): the generator does not
  // put its letters exactly where the photo has them, and a tight box let its
  // garbled ones show just outside (an "ISDIN" above the label, 2026-12-11)
  const fx = (c2 - c0) * 0.06
  const fy = (c3 - c1) * 0.06
  const r0 = Math.max(c0, 0, rotulo[0] - fx)
  const r1 = Math.max(c1, 0, rotulo[1] - fy)
  const r2 = Math.min(c2, largura, rotulo[2] + fx)
  const r3 = Math.min(c3, altura, rotulo[3] + fy)
  const X0 = caixa3d.min.x + (L * (r0 - c0)) / (c2 - c0)
  const X1 = caixa3d.min.x + (L * (r2 - c0)) / (c2 - c0)
  const Y0 = caixa3d.min.y + (A * (c3 - r3)) / (c3 - c1)
  const Y1 = caixa3d.min.y + (A * (c3 - r1)) / (c3 - c1)
  const meio = (caixa3d.min.z + caixa3d.max.z) / 2

  type Eixo = 'x' | 'y'

  const cortar = (
    poligono: Vector3[],
    eixo: Eixo,
    limite: number,
    dentroSeMaior: boolean
  ) => {
    const fica: Vector3[] = []
    const dentro = (v: Vector3) =>
      dentroSeMaior ? v[eixo] >= limite : v[eixo] <= limite

    poligono.forEach((p, k) => {
      const q = poligono[(k + 1) % poligono.length]!
      const ep = dentro(p)

      if (ep) fica.push(p)
      if (ep !== dentro(q))
        fica.push(p.clone().lerp(q, (limite - p[eixo]) / (q[eixo] - p[eixo])))
    })

    return fica
  }

  const posicoes: number[] = []
  const uvs: number[] = []
  const a = new Vector3()
  const b = new Vector3()
  const d = new Vector3()
  const n = new Vector3()
  const e = new Vector3()

  for (const geometria of malhas) {
    const posicao = geometria.attributes.position!
    const indice = geometria.index!

    for (let i = 0; i + 2 < indice.count; i += 3) {
      a.fromBufferAttribute(posicao, indice.getX(i))
      b.fromBufferAttribute(posicao, indice.getX(i + 1))
      d.fromBufferAttribute(posicao, indice.getX(i + 2))

      if (a.z < meio || b.z < meio || d.z < meio) continue
      if (Math.max(a.x, b.x, d.x) <= X0 || Math.min(a.x, b.x, d.x) >= X1)
        continue
      if (Math.max(a.y, b.y, d.y) <= Y0 || Math.min(a.y, b.y, d.y) >= Y1)
        continue

      n.subVectors(b, a).cross(e.subVectors(d, a))

      if (n.lengthSq() === 0 || n.normalize().z < 0.05) continue

      let poligono = [a.clone(), b.clone(), d.clone()]

      for (const [eixo, limite, maior] of [
        ['x', X0, true],
        ['x', X1, false],
        ['y', Y0, true],
        ['y', Y1, false]
      ] as Array<[Eixo, number, boolean]>) {
        poligono = cortar(poligono, eixo, limite, maior)
        if (poligono.length < 3) break
      }

      if (poligono.length < 3) continue

      for (let k = 1; k + 1 < poligono.length; k++) {
        for (const v of [poligono[0]!, poligono[k]!, poligono[k + 1]!]) {
          // on the surface itself, never lifted: a label lifted off the front sticks out past the
          // object's edge seen side on (a line down the whole bottle at 90°, 2026-12-12); the
          // material's polygonOffset keeps it in front of the surface it lies on
          posicoes.push(v.x, v.y, v.z)
          uvs.push((v.x - X0) / (X1 - X0), (v.y - Y0) / (Y1 - Y0))
        }
      }
    }
  }

  for (const geometria of malhas) geometria.dispose()
  if (!posicoes.length) return

  const geometria = new BufferGeometry()

  geometria.setAttribute('position', new Float32BufferAttribute(posicoes, 3))
  geometria.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometria.computeVertexNormals()

  const mapa = textura.clone()

  mapa.offset.set(r0 / largura, 1 - r3 / altura)
  mapa.repeat.set((r2 - r0) / largura, (r3 - r1) / altura)
  mapa.anisotropy = 8
  mapa.needsUpdate = true

  // the label's edge fades over 3% of its shorter side (modelo.js ROTULO_BORDA)
  const lado = Math.min(r2 - r0, r3 - r1) * 0.03
  const bx = lado / (r2 - r0)
  const by = lado / (r3 - r1)
  const tela = document.createElement('canvas')

  tela.width = tela.height = 128

  const contexto = tela.getContext('2d')!
  const pixels = contexto.createImageData(128, 128)

  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const u = (x + 0.5) / 128
      const v = (y + 0.5) / 128
      const k = Math.max(
        0,
        Math.min(1, u / bx, (1 - u) / bx, v / by, (1 - v) / by)
      )
      const o = (y * 128 + x) * 4

      pixels.data[o] =
        pixels.data[o + 1] =
        pixels.data[o + 2] =
          Math.round(k * 255)
      pixels.data[o + 3] = 255
    }
  }

  contexto.putImageData(pixels, 0, 0)

  const malha = new Mesh(
    geometria,
    new MeshPhysicalMaterial({
      map: mapa,
      alphaMap: new CanvasTexture(tela),
      transparent: true,
      depthWrite: false,
      roughness: 0.38,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  )

  malha.renderOrder = 1
  malha.userData.rotulo = true
  alvo.add(malha)
}

/**
 * The `.glb`, as the station's `modelo.js` `ler` opens it: the pictures
 * inside the file come as `<img>` of a `blob:`, never `fetch(blob:)` (the
 * loader's default where `createImageBitmap` exists), which the panel's
 * policy does not let out (`connect-src` has no `blob:`) and would leave the
 * object white; and a picture that failed fails the object (the loader
 * only warns and hands over a white one).
 */
async function lerModelo(
  endereco: string,
  aoCarregar?: (lido: number, total: number) => void
) {
  const falhas: string[] = []
  const gerente = new LoadingManager()

  gerente.onError = (url: string) => falhas.push(url)

  const leitor = new GLTFLoader(gerente)

  leitor.register((parser: GLTFParser) => {
    parser.textureLoader = new TextureLoader(gerente)

    // (a plugin that only swaps the loader: it handles nothing itself)
    return { beforeRoot: () => null }
  })

  const gltf = await leitor.loadAsync(endereco, (e: ProgressEvent) =>
    aoCarregar?.(e.loaded, e.total || 0)
  )

  if (falhas.length) throw new Error('a pintura do objeto não abriu')

  return gltf
}

export const rad = (graus: number) => (graus * Math.PI) / 180
export const graus = (rad: number) => (rad * 180) / Math.PI

/** The object's files, opened: the `.glb` and, when the card has its boxes, the label's photo. */
export type ObjetoAberto = { gltf: GLTF; foto: Texture | null }

/** Opens the card's files (rejects when the `.glb` or a picture of it does not open). */
export async function abrirObjeto(
  objeto: Objeto3d,
  aoCarregar?: (lido: number, total: number) => void
): Promise<ObjetoAberto> {
  const [gltf, foto] = await Promise.all([
    lerModelo(objeto.modelo, aoCarregar),
    objeto.foto && objeto.caixa && objeto.rotulo
      ? new TextureLoader().loadAsync(objeto.foto)
      : Promise.resolve(null)
  ])

  return { gltf, foto }
}

/** The renderer's colour and tone (the canvas stays see-through: the piece's ground is drawn behind it). */
export function prepararRender(render: WebGLRenderer) {
  render.outputColorSpace = SRGBColorSpace
  render.toneMapping = ACESFilmicToneMapping
  render.toneMappingExposure = 1.05
  render.setClearColor(0x000000, 0)
}

export type CenaDoObjeto = {
  cena: Scene
  camera: PerspectiveCamera
  /** What the camera looks at: the object's middle. */
  alvo: Vector3
  /** The object itself: turn it (`rotation.y`) to show its other sides under the same light. */
  objeto: Group
  /** Where the camera stands for an angle (the zoom kept between ZOOM_MIN and ZOOM_MAX). */
  posicaoDe(angulo: Angulo): Vector3
  /** The angle of a camera standing at `posicao`. */
  anguloDe(posicao: Vector3): Angulo
  /** Puts the camera at `angulo`, looking at the object. */
  olhar(angulo: Angulo): void
  descartar(): void
}

/** The scene: the reflections, the lights, the object (and its label) and the camera at `angulo`. */
export function montarCena(
  render: WebGLRenderer,
  aberto: ObjetoAberto,
  objeto: Objeto3d,
  angulo: Angulo = DE_FRENTE,
  fundo?: string | null
): CenaDoObjeto {
  const cena = new Scene()
  const pmrem = new PMREMGenerator(render)

  cena.background = fundo ? new Color(fundo) : null
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  const chave = new DirectionalLight(0xffffff, 1.1)
  const contra = new DirectionalLight(0xffffff, 0.9)
  // (it turns over: the bottom is seen too) a light from under it
  const baixo = new DirectionalLight(0xffffff, 0.7)

  chave.position.set(2.5, 4, 5)
  contra.position.set(-2, 3, -5)
  baixo.position.set(0.5, -5, 2)
  cena.add(chave, contra, baixo, new HemisphereLight(0xffffff, 0xe9e9ee, 0.6))

  const { grupo, altura } = montarModelo(
    aberto.gltf.scene,
    objeto.tamanho ?? 2.5,
    objeto.girar ?? 0
  )

  if (aberto.foto && objeto.caixa && objeto.rotulo) {
    aberto.foto.colorSpace = SRGBColorSpace
    colarRotulo(grupo, aberto.foto, objeto.caixa, objeto.rotulo)
  }

  cena.add(grupo)

  const camera = new PerspectiveCamera(FOV, 1, 0.05, 100)
  const alvo = new Vector3(0, altura / 2, 0)
  const distancia = (altura * ENQUADRA) / Math.tan(rad(FOV / 2))

  const posicaoDe = (a: Angulo) => {
    const p = rad(a.polar)
    const z = rad(a.azimute)
    const r = distancia * Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, a.zoom))

    return new Vector3(
      alvo.x + r * Math.sin(p) * Math.sin(z),
      alvo.y + r * Math.cos(p),
      alvo.z + r * Math.sin(p) * Math.cos(z)
    )
  }

  const anguloDe = (posicao: Vector3): Angulo => {
    const v = posicao.clone().sub(alvo)
    const r = v.length()

    return {
      polar: graus(Math.acos(Math.min(1, Math.max(-1, v.y / r)))),
      azimute: ((graus(Math.atan2(v.x, v.z)) % 360) + 360) % 360,
      zoom: r / distancia
    }
  }

  const olhar = (a: Angulo) => {
    camera.position.copy(posicaoDe(a))
    camera.lookAt(alvo)
  }

  olhar(angulo)

  return {
    cena,
    camera,
    alvo,
    objeto: grupo,
    posicaoDe,
    anguloDe,
    olhar,
    descartar() {
      pmrem.dispose()
      cena.environment?.dispose()
    }
  }
}
