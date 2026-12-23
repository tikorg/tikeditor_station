import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, getRemotionEnvironment } from "remotion";
import { AmbientLight, Color, DirectionalLight, Group, HemisphereLight, NoToneMapping, OrthographicCamera, PCFSoftShadowMap, PointLight, Scene, SRGBColorSpace, WebGLRenderer, type MeshBasicMaterial } from "three";
import { clamp01 } from "../../take";
import { mix } from "../../theme";
import { semFoto, textura } from "../palco_3d";
import { CAIXA, LADO, PAREDE, porteDe, pousando, type Agenda, type Posta } from "./conta";
import { comodo, nomeEscrito, oficina, peca, type Paleta } from "./pecas";

/* O palco da miniatura: uma câmera isométrica (sem perspectiva), o sol com sombra macia e, de noite, as lâmpadas. Cada
   segundo dá sempre o mesmo quadro. */

export type Quadro = { t: number; /** 0 = dia, 1 = noite */ noite: number; volta: number; /** px por metro, e onde o meio do cômodo cai no quadro */ escala: number; cx: number; cy: number };
/** De que altura a peça cai (metros). */
const ALTURA = 2.6;
const LAMPADAS = 6;

class Miniatura {
  private r: WebGLRenderer;
  private cena = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  private o;
  private sol = new DirectionalLight("#fff1dc", 2.5);
  private ceu = new HemisphereLight("#ffffff", "#d9c3a8", 1.55);
  private geral = new AmbientLight("#ffffff", 0.25);
  private postas: { q: Posta; g: Group }[] = [];
  private lampadas: { luz: PointLight; id: string; forca: number }[] = [];
  private feito = "";

  constructor(private caixa: HTMLElement, postas: Posta[], private agenda: Agenda, cor: Paleta, placa: { arte: import("three").Texture; proporcao: number } | undefined) {
    const r = (this.r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }));
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFSoftShadowMap;
    Object.assign(r.domElement.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    caixa.appendChild(r.domElement);
    this.o = { ...oficina(cor), placa };
    this.cena.add(comodo(this.o, LADO, PAREDE), this.ceu, this.geral, this.sol, this.sol.target);
    // o sol vem da frente, da direita e do alto: as duas paredes ficam em tons diferentes
    this.sol.position.set(LADO / 2 + 3.2, 8.5, LADO / 2 + 6);
    this.sol.target.position.set(LADO / 2, 0.4, LADO / 2);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.radius = 5;
    this.sol.shadow.bias = -0.0006;
    this.sol.shadow.normalBias = 0.02;
    Object.assign(this.sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 24 });
    for (const q of postas) {
      const { grupo, luz } = peca(q.peca, this.o, q.cor);
      const g = new Group();
      g.add(grupo);
      g.position.set(q.x, q.y, q.z);
      g.rotation.y = (q.giro * Math.PI) / 180;
      this.cena.add(g);
      this.postas.push({ q, g });
      if (luz && this.lampadas.length < LAMPADAS) {
        const l = new PointLight("#ffbf73", 0, 6, 1.1);
        l.position.set(luz.x, luz.y, luz.z);
        g.add(l);
        this.lampadas.push({ luz: l, id: q.id, forca: luz.forca });
      }
    }
  }

  desenha({ t, noite, volta, escala, cx, cy }: Quadro, w: number, h: number) {
    const px = Math.min(2, Math.max(0.25, window.devicePixelRatio || 1));
    const chave = [t, noite, volta, escala, cx, cy, w, h, px].join(" ");
    if (chave === this.feito) return;
    this.feito = chave;
    const r = this.r;
    r.setPixelRatio(px);
    r.setSize(w, h, false);
    for (const { q, g } of this.postas) {
      const u = t - (this.agenda.cai[q.id] ?? 0);
      const { alto, tamanho, amassa } = pousando(u);
      g.visible = u > 0;
      if (!g.visible) continue;
      const parede = porteDe(q.peca)!.parede;
      const s = Math.max(0.001, tamanho);
      if (parede) {
        // a da parede chega de frente e bate nela
        const giro = (q.giro * Math.PI) / 180;
        g.position.set(q.x + Math.sin(giro) * alto * 1.3, q.y, q.z + Math.cos(giro) * alto * 1.3);
        g.scale.set(s * (1 + amassa * 0.6), s * (1 + amassa * 0.6), s);
      } else {
        g.position.set(q.x, q.y + alto * ALTURA, q.z);
        g.scale.set(s * (1 + amassa * 0.55), s * (1 - amassa), s * (1 + amassa * 0.55));
      }
    }
    // a noite: o sol vira lua, as lâmpadas acendem uma a uma, as telas brilham
    this.sol.intensity = 2.5 - 2.05 * noite;
    this.sol.color.set(mix("#fff1dc", "#8ea2ff", noite));
    this.ceu.intensity = 1.55 - 1.0 * noite;
    this.ceu.color.set(mix("#ffffff", "#7b86e0", noite));
    this.ceu.groundColor.set(mix("#d9c3a8", "#2b2358", noite));
    this.geral.intensity = 0.25 - 0.05 * noite;
    // com uma lâmpada só, ela ilumina por duas
    const cada = 3.2 * Math.max(1, 2.1 / Math.max(0.1, this.lampadas.reduce((soma, l) => soma + l.forca, 0)));
    this.lampadas.forEach(({ luz, id, forca }, i) => {
      const liga = clamp01((noite - 0.35 - i * 0.09) / 0.18) * (t > (this.agenda.cai[id] ?? 0) ? 1 : 0);
      luz.intensity = liga * forca * cada;
    });
    const pinta = (m: MeshBasicMaterial, dia: string, deNoite: string, f: number) => m.color.set(new Color(mix(dia, deNoite, clamp01(f))));
    pinta(this.o.lampada, "#fbf1dd", "#ffd793", (noite - 0.35) / 0.25);
    pinta(this.o.tela, "#33404f", "#8fd0ff", (noite - 0.25) / 0.3);
    pinta(this.o.ceu, "#bfe3f5", "#232a63", noite);

    // a câmera: o meio do cômodo cai em (cx, cy)
    const g = (volta * Math.PI) / 180;
    const inc = (35.264 * Math.PI) / 180;
    const alvo = [LADO / 2, PAREDE / 2, LADO / 2] as const;
    this.cam.position.set(alvo[0] + Math.sin(g) * Math.cos(inc) * 20, alvo[1] + Math.sin(inc) * 20, alvo[2] + Math.cos(g) * Math.cos(inc) * 20);
    this.cam.lookAt(...alvo);
    const meioY = cy - CAIXA.meio * escala;
    this.cam.left = -cx / escala;
    this.cam.right = (w - cx) / escala;
    this.cam.top = meioY / escala;
    this.cam.bottom = -(h - meioY) / escala;
    this.cam.updateProjectionMatrix();
    r.render(this.cena, this.cam);
  }

  fecha() {
    this.o.geo.forEach(g => g.dispose());
    this.o.placa?.arte.dispose();
    this.sol.shadow.map?.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    void this.caixa;
  }
}

export const Palco: React.FC<{ chave: string; postas: Posta[]; agenda: Agenda; cor: Paleta; logo?: string; nome: string; pilha: string; pronta: boolean; quadro: Quadro; largura: number; altura: number }> = ({ chave, postas, agenda, cor, logo, nome, pilha, pronta, quadro, largura, altura }) => {
  const caixa = useRef<HTMLDivElement>(null);
  const cena = useRef<Miniatura | null>(null);
  const [espera] = useState(() => delayRender("miniatura: a cena 3D", { timeoutInMilliseconds: 120_000 }));
  const solto = useRef(false);
  const desenhar = useRef(() => {});
  desenhar.current = () => cena.current?.desenha(quadro, largura, altura);
  useEffect(() => {
    if (semFoto()) { if (!solto.current) { solto.current = true; continueRender(espera); } return; }
    if (!pronta) return;
    let vivo = true;
    (async () => {
      const arte = logo ? await textura(logo) : undefined;
      if (!vivo || !caixa.current) return;
      const im = arte?.image as { naturalWidth?: number; naturalHeight?: number; width: number; height: number } | undefined;
      const placa = arte && im ? { arte, proporcao: (im.naturalWidth || im.width) / (im.naturalHeight || im.height) } : nome ? nomeEscrito(nome, pilha, cor.preto) : undefined;
      cena.current = new Miniatura(caixa.current, postas, agenda, cor, placa);
      desenhar.current();
    })()
      .catch((erro: unknown) => { if (vivo && !getRemotionEnvironment().isPlayer) cancelRender(new Error(`miniatura: a cena não abriu: ${erro instanceof Error ? erro.message : String(erro)}`)); })
      .finally(() => { if (!solto.current) { solto.current = true; continueRender(espera); } });
    return () => { vivo = false; cena.current?.fecha(); cena.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, pronta]);
  useLayoutEffect(() => desenhar.current());
  return <div ref={caixa} style={{ position: "absolute", inset: 0 }} />;
};
