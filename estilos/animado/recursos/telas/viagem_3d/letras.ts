import { Group, Mesh, PlaneGeometry, type ShaderMaterial, type Vector2 } from "three";
import { tela2d } from "../pecas_3d";
import { folha } from "./objetos";

/* O TÍTULO, letra por letra (e a linha de baixo, palavra por palavra): cada uma sobe um pouco, sai do desfoque e pousa.
   As medidas são as do quadro (1 = um px de um quadro de 540 de altura), o x de cada letra é o do texto inteiro escrito. */

export type Trecho = { s: string; cor: string | string[] };
export type Titulo = { grupo: Group; /** `t` = quadros (de 60) desde o começo; `a` = a saída; `tom` = quanto o degradê já correu */ poe: (t: number, a?: number, foco?: number) => void; largura: number };

export function titulo(trechos: Trecho[], o: { t: number; familia: string; p?: number; junta?: number; por?: "letra" | "palavra"; passo: number; dura: number; sobe: number; /** de quantos px à esquerda cada letra vem */ corre?: number; foco: number; nitidez?: number }): Titulo {
  const k = o.nitidez ?? 3, junta = (o.junta ?? -0.05) * o.t;
  const fonte = `${o.p ?? 600} ${o.t}px "${o.familia}", Inter, sans-serif`;
  const regua = document.createElement("canvas").getContext("2d")!;
  regua.font = fonte; regua.letterSpacing = `${junta}px`;
  const tudo = trechos.map(t => t.s).join("");
  const mede = (s: string) => regua.measureText(s).width;
  const g = new Group();
  const partes: { m: ShaderMaterial; malha: Mesh; x: number; l: number; a: number; ordem: number }[] = [];
  let i = 0, ordem = 0;
  for (const tr of trechos) {
    const ini = i, x0 = mede(tudo.slice(0, ini)), larg = mede(tr.s);
    const pedacos = o.por === "palavra" ? tr.s.match(/\S+\s*/g) ?? [] : [...tr.s];
    for (const p of pedacos) {
      // (o fim dela no texto inteiro menos a largura dela: o "o" de "To" entra por baixo do T)
      const x = mede(tudo.slice(0, i) + p) - mede(p); i += p.length;
      if (!p.trim()) { ordem += 0.4; continue; }
      const l = mede(p.trimEnd()), m = o.foco * 1.6 + 4, L = l + 2 * m, A = o.t * 1.3 + 2 * m;
      const mapa = tela2d(Math.ceil(L * k), Math.ceil(A * k), q => {
        q.scale(k, k); q.font = fonte; q.letterSpacing = `${junta}px`; q.textBaseline = "alphabetic";
        if (Array.isArray(tr.cor)) { const gr = q.createLinearGradient(m + x0 - x, 0, m + x0 - x + larg, 0); tr.cor.forEach((c, j, v) => gr.addColorStop(j / (v.length - 1), c)); q.fillStyle = gr; } else q.fillStyle = tr.cor;
        q.fillText(p.trimEnd(), m, m + o.t);
      });
      const mat = folha(mapa), malha = new Mesh(new PlaneGeometry(L, A), mat);
      malha.renderOrder = 30;
      mat.depthTest = false;
      partes.push({ m: mat, malha, x: x - m + L / 2, l: L, a: A, ordem: ordem++ });
      g.add(malha);
    }
  }
  return {
    grupo: g, largura: mede(tudo),
    poe: (t, a = 1, foco = 0) => {
      g.visible = a > 0.004 && t > 0;
      for (const p of partes) {
        // aparece logo e assenta devagar: a queda é exponencial, sem tranco no fim
        const q = Math.max(0, t - p.ordem * o.passo) * (27 / o.dura), u = q, e = 1 - Math.exp(-Math.pow(q / 6.6, 2)), ve = 1 - Math.exp(-Math.pow(q / 2.6, 1.6)), f = o.foco * Math.exp(-q / 3.4) + foco;
        p.malha.visible = u > 0.002;
        // a linha de base fica em y = 0
        p.malha.position.set(p.x - (o.corre ?? 0) * (1 - e), -(p.a / 2 - (o.foco * 1.6 + 4) - o.t) - o.sobe * (1 - e), 0);
        p.m.uniforms.a!.value = a * ve;
        (p.m.uniforms.foco!.value as Vector2).set(f / p.l, f / p.a);
      }
    },
  };
}
