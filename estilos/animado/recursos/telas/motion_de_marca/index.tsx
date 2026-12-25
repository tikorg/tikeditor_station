import React from "react";
import { Img, useCurrentFrame } from "remotion";
import { fonteDaMarca, type FonteDaMarca } from "../../fonts";
import { MARCA } from "../../marca";
import { useArquivo } from "../../peca/contexto";
import { clamp01 } from "../../take";
import { letraNaPagina } from "../../take/letra";
import { alpha, c, fonts, FPS, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import type { TelaBase } from "../base";
import { Icone } from "../icones";
import { caber, hex, larguraDe, Linhas, montar, passa, useLetra } from "../letreiro";
import { TelaCheia } from "../pecas_do_cartao";
import { acaso, aoRedor, celular, cenas, enche, lugarDoPost, MARCA_LADO, nos, PONTO_ANTES, quantasCasas, vagas, type Cena, type CenaId } from "./conta";
import { DA_CASA, LogoOuNome, UmaPeca, type Marca, type Peca } from "./pecas";

/* O MOTION DE MARCA: um ponto termina a frase e vira o cartão da marca; em volta dele cresce a parede das peças; o cartão
   vira o celular, as publicações caem nele; as fotos disparam; a palavra pousa; os serviços se ligam, tudo é sugado de volta
   para o ponto, e o ponto vira o botão. Uma cena sem o segundo dela não existe. Medidas em px de um quadro cujo lado menor tem 1080. */

export type MotionDeMarcaProps = TelaBase & {
  titulo?: string;
  marcaEm?: number;
  pecas?: Peca[];
  deitaEm?: number;
  perfilEm?: number;
  perfil?: { arroba?: string; nome?: string; linha?: string; botoes?: string[] };
  posts?: (Peca & { em: number })[];
  arrumaEm?: number;
  cartoes?: { em: number; titulo?: string; texto?: string; itens?: string[]; itensEm?: number }[];
  fotosEm?: number;
  fotos?: { em: number; imagem: string }[];
  palavra?: string;
  palavraEm?: number;
  redeEm?: number;
  rede?: { em: number; nome: string; icone?: string }[];
  juntaEm?: number;
  frases?: { em: number; ate?: number; texto: string }[];
  chamada?: string;
  botaoEm?: number;
  assinaEm?: number;
  icone?: string;
  letra?: FonteDaMarca;
  marca?: string;
  logo?: string;
};

const n1 = (v: number) => v.toFixed(1);
const vai = (a: number, b: number, u: number) => a + (b - a) * u;
/** O vaivém depois de pousar: some em meio segundo. */
const treme = (u: number) => (u <= 0 ? 0 : Math.exp(-9 * u) * Math.sin(24 * u));

/** Um campo esvaziado no editor chega como `null`: vale como um campo que não veio. */
const semNulos = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)) as T;
const tem = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export const MotionDeMarca: React.FC<MotionDeMarcaProps> = cheias => {
  const props = semNulos(cheias);
  const { em, ate, titulo = "", pecas = [], perfil: dado = {}, posts = [], cartoes = [], fotos = [], palavra = "", rede = [], frases = [], chamada, letra, marca, logo } = props;
  const { width, height, margem } = useLayout();
  const arquivo = useArquivo();
  const perfil = semNulos(dado);
  const t = useCurrentFrame() / FPS;
  const k = Math.min(width, height) / 1080;
  const [W, H] = [width / k, height / k];
  const deitado = W > H;

  const daLetra = fonteDaMarca(letra);
  const pilha = daLetra ? `"${daLetra}"` : fonts.display;
  const pronta = useLetra(pilha);
  const acento = hex(marca) ? marca : hex(c.accent) ? c.accent : "#e85d1f";
  // uma marca quase branca ou quase preta não acende nada: puxa para o meio
  const l_ = luminance(acento);
  const viva = l_ > 0.62 ? mix(acento, "#000000", 0.28) : l_ < 0.03 ? mix(acento, "#ffffff", 0.25) : acento;
  const m: Marca = {
    nome: perfil.nome ?? MARCA.nome,
    logo: logo ? arquivo(logo) : (logoDaMarca() ?? undefined),
    icone: props.icone ?? "spark",
    pilha,
    tons: [mix(viva, "#0e0c0a", 0.8), viva, mix(viva, "#ffffff", 0.45), mix(viva, "#fdf9f1", 0.86)],
    arquivo,
  };
  const tinta = "#17150f";

  const lista = cenas(em, ate, { ...props, palavraEm: palavra ? props.palavraEm : undefined });
  const cena = (id: CenaId): (Cena & { depois?: CenaId; antes?: CenaId }) | undefined => {
    const i = lista.findIndex(x => x.id === id);
    return i < 0 ? undefined : { ...lista[i]!, depois: lista[i + 1]?.id, antes: lista[i - 1]?.id };
  };
  const [abre, daMarca, doPerfil, dasFotos, daPalavra, daRede, doFim] = (["abertura", "marca", "perfil", "fotos", "palavra", "rede", "fim"] as const).map(cena);
  const SAI = 0.36;
  /** Quanto uma cena já saiu (0 a 1), por cima da entrada da próxima. */
  const saindo = (x?: Cena) => (x && x.ate < ate ? passa(t, x.ate - 0.06, SAI, "entrada") : 0);
  const naTela = (x?: Cena): x is Cena => !!x && t >= x.de && (x.ate >= ate ? t <= ate + 0.5 : t < x.ate + SAI);

  /* ---- 1. a frase e o ponto ---- */
  const larg = deitado ? W * 0.72 : W - 150;
  const frase = caber(titulo.replace(/[.\s]+$/, ""), pilha, larg, deitado ? 3 : 5, deitado ? 150 : 132, 64);
  const altura = frase.corpo * 1.08;
  const fimDaAbertura = abre!.ate;
  const todas = frase.linhas.flat();
  // a frase se diz até o ponto cair nela, sempre um segundo antes de ele virar o cartão
  const pousaEm = Math.max(em + 1.4, fimDaAbertura - PONTO_ANTES);
  const fala = Math.min(0.45, (pousaEm - 0.42 - em - 0.85) / Math.max(1, todas.length - 1));
  const ditaEm = (i: number) => em + 0.85 + i * fala;
  const ultima = frase.linhas.at(-1) ?? [];
  const largUltima = larguraDe(ultima.map(p => p.w).join(" "), frase.corpo, pilha) * 0.965;
  const pontoFinal = { x: W / 2 + largUltima / 2 + frase.corpo * 0.12, y: H / 2 + (frase.linhas.length * altura) / 2 - altura * 0.24 };
  const desce = passa(t, pousaEm - 0.32, 0.32, "entrada");
  const solta = passa(t, fimDaAbertura - 0.2, 0.55, "freia");
  const raioP = frase.corpo * 0.085;
  const guias = passa(t, em + 0.2, 0.9, "saida") * (1 - passa(t, ditaEm(0) + 0.2, 0.6, "meio"));

  /* ---- 2. o cartão da marca e a parede ---- */
  const cresce = daMarca ? passa(t, daMarca.de - 0.12, 0.46, "meio") : 0;
  const aFrente = daMarca?.depois === "perfil";
  const deita = daMarca && tem(props.deitaEm) ? passa(t, props.deitaEm, 0.75, "meio") * (1 - passa(t, daMarca.ate - 0.95, 0.85, "meio")) : 0;
  const recua = daMarca ? passa(t, daMarca.de + 0.75, 1.1, "meio") * (1 - passa(t, daMarca.ate - 0.95, 0.9, "meio")) : 0;
  const perto = deitado ? 0.86 : 0.98;
  const escalaP = vai(vai(perto, deitado ? 0.62 : 0.68, recua), deitado ? 0.56 : 0.54, deita);
  const inclina = `rotateX(${n1(48 * deita)}deg) rotateZ(${n1(-13 * deita + 3 * deita * Math.sin((t - (props.deitaEm ?? 0)) * 0.7))}deg)`;
  const total = daMarca ? Math.min(60, Math.max(pecas.length, quantasCasas(W, H, 0.54))) : 0;
  const casas = React.useMemo(() => vagas(total, W, H), [total, W, H]);
  const tipos = React.useMemo(() => enche(casas, pecas.map(p => p.tipo ?? (p.imagem ? "foto" : "logo")), DA_CASA), [casas, pecas]);
  const ultimaPeca = Math.max(daMarca?.de ?? em, ...pecas.map(p => p.em ?? 0));
  const some = daMarca ? passa(t, daMarca.ate - 0.42, 0.4, "entrada") : 0;
  const marcaSai = aFrente ? 0 : saindo(daMarca);

  /* ---- 3. o celular ---- */
  const fone = celular(W, H);
  const f = doPerfil ? passa(t, doPerfil.de, 0.6, "meio") : 0;
  const deCartao = doPerfil?.antes === "marca";
  const foneSai = saindo(doPerfil);
  const ladoM = MARCA_LADO * perto;
  const cx = { l: vai(deCartao ? ladoM : fone.l * 0.7, fone.l, f), a: vai(deCartao ? ladoM : fone.a * 0.7, fone.a, f), y: vai(H / 2, fone.y, f) };
  const aparece = (quando: number, dura = 0.35): React.CSSProperties => ({ opacity: passa(t, quando, dura, "saida"), transform: `translateY(${n1((1 - passa(t, quando, dura, "saida")) * 18)}px)` });
  const abriu = (doPerfil?.de ?? 0) + 0.45;
  const alinha = tem(props.arrumaEm) ? passa(t, props.arrumaEm - 0.12, 0.3, "meio") : 1;
  const topoGrade = 330;

  /* ---- 4. as fotos ---- */
  const iris = dasFotos ? passa(t, dasFotos.de, 0.5, "meio") : 0;
  const fotoVez = fotos.filter(x => t >= x.em).length - 1;
  const fotoSai = saindo(dasFotos);

  /* ---- 5. a palavra ---- */
  const bloco = palavra ? montar(palavra.replace(/\s+/g, " "), pilha, 800, W * 0.9, H * (deitado ? 0.62 : 0.42), deitado ? 1.1 : 1.5, deitado ? 2 : 3) : null;
  const batePalavra = props.palavraEm ?? 0;

  /* ---- 6. a rede ---- */
  const lugares = nos(rede.length, W, H);
  const suga = tem(props.juntaEm) ? passa(t, props.juntaEm - 0.6, 0.6, "entrada") : 0;
  const redeSai = tem(props.juntaEm) ? 0 : saindo(daRede);
  const redeCentro = { x: W / 2, y: deitado ? H * 0.5 : H * 0.51 };

  /* ---- 7. o fim ---- */
  const fimEm = doFim?.de ?? ate;
  const botao = caber(chamada || " ", pilha, W * 0.7, 1, deitado ? 44 : 50, 26, 700);
  const largBotao = chamada ? larguraDe(botao.linhas[0]?.map(p => p.w).join(" ") ?? "", botao.corpo, pilha, 700) + 110 : 0;
  const abreBotao = chamada ? passa(t, props.botaoEm ?? fimEm + 0.7, 0.55, "expo") : 0;
  const pontoFim = { y: H / 2 + (deitado ? 200 : 260) };
  const caiFim = passa(t, fimEm - 0.02, 0.34, "entrada");
  const temPontoNoFim = !!doFim && t >= (tem(props.juntaEm) ? props.juntaEm - 0.08 : fimEm - 0.3);
  const nasceFim = tem(props.juntaEm) ? 1 : passa(t, fimEm - 0.3, 0.28, "mola");

  /* ---- as frases de vidro ---- */
  const vez = frases.filter(x => t >= x.em).length - 1;
  const dita = frases[vez];
  const ateDita = dita ? Math.min(dita.ate ?? dita.em + 2.6, frases[vez + 1]?.em ?? Infinity, ate) : 0;
  const entraDita = dita ? passa(t, dita.em, 0.42, "saida") * (1 - passa(t, ateDita - 0.25, 0.25, "entrada")) : 0;
  const emCima = !!dita && [doPerfil, daRede].some(x => x && dita.em >= x.de - 0.3 && dita.em < x.ate);
  const blocoDita = dita ? caber(dita.texto, pilha, deitado ? W * 0.56 : W - 260, 2, deitado ? 58 : 62, 36, 700) : null;

  const luz = (r: number) => <div style={{ position: "absolute", left: "50%", top: "50%", width: r * 13, height: r * 13, transform: `translate(-50%, -50%) scale(${(1 + 0.1 * Math.sin(t * 5)).toFixed(3)})`, borderRadius: "50%", background: `radial-gradient(circle, ${alpha(viva, 0.42)} 0%, ${alpha(viva, 0.13)} 30%, ${alpha(viva, 0)} 68%)` }} />;
  const bola: React.CSSProperties = { background: `radial-gradient(circle at 36% 30%, ${mix(viva, "#ffffff", 0.35)}, ${viva} 58%, ${mix(viva, "#000000", 0.18)})` };
  let conta = -1;

  return (
    <TelaCheia em={em} ate={ate} style={{ background: `radial-gradient(120% 72% at 50% 34%, ${mix(viva, "#f6f4ee", 0.965)} 0%, ${mix(viva, "#e9e6dd", 0.94)} 52%, ${mix(viva, "#ddd8cd", 0.9)} 100%)` }}>
      <div data-medindo={pronta || letraNaPagina(pilha) ? undefined : ""} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `scale(${k})`, overflow: "hidden", fontFamily: pilha, color: tinta }}>
        {/* 1. a frase, o desenho das guias e o ponto */}
        {guias > 0.002 && (
          <svg viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`} style={{ position: "absolute", inset: 0, width: W, height: H, opacity: guias }}>
            <g fill="none" stroke={mix(viva, "#a9a498", 0.8)} strokeWidth="1.8">
              <path d={`M${(-W / 2) * guias} 0H${(W / 2) * guias}M0 ${-H * 0.4 * guias}V${H * 0.4 * guias}`} />
              {[150, 420].map((r, i) => <circle key={r} r={r} pathLength={1} strokeDasharray={`${guias} 1`} transform={`rotate(${-90 + t * (i ? -14 : 22)})`} opacity={i ? 0.6 : 1} />)}
              {Array.from({ length: 8 }, (_, i) => <rect key={i} x={-8} y={-8} width={16} height={16} fill="#efece4" transform={`rotate(${i * 45 - t * 14}) translate(420 0) rotate(45) scale(${passa(t, em + 0.35 + i * 0.05, 0.3, "mola").toFixed(3)})`} />)}
            </g>
          </svg>
        )}
        {t < fimDaAbertura + 0.3 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: H / 2 - (frase.linhas.length * altura) / 2, textAlign: "center", fontSize: frase.corpo, fontWeight: 800, lineHeight: `${altura}px`, letterSpacing: "-0.035em" }}>
            {frase.linhas.map((linha, j) => (
              <div key={j} style={{ whiteSpace: "nowrap" }}>
                {linha.map((p, q) => {
                  const i = ++conta;
                  const sobe = passa(t, ditaEm(i), 0.42, "saida");
                  return (
                    <span key={q} style={{ display: "inline-block", whiteSpace: "pre", clipPath: sobe < 1 ? "inset(-14% -12% 0 -12%)" : undefined, color: p.forte ? viva : tinta }}>
                      {q ? " " : ""}
                      <span style={{ display: "inline-block", opacity: sobe > 0 ? 1 : 0, transform: `translateY(${n1((1 - sobe) * 104)}%)` }}>
                        {solta <= 0 ? p.w : [...p.w].map((ch, z) => {
                          const g = i * 17 + z;
                          const a = acaso(g) * Math.PI * 2;
                          const d = (40 + 150 * acaso(g, 1)) * solta;
                          return <span key={z} style={{ display: "inline-block", opacity: clamp01(1.25 - solta * 1.25), transform: `translate(${n1(Math.cos(a) * d)}px, ${n1(Math.sin(a) * d - 40 * solta)}px) rotate(${n1((acaso(g, 3) - 0.5) * 80 * solta)}deg) scale(${(1 - 0.5 * solta).toFixed(3)})` }}>{ch}</span>;
                        })}
                      </span>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {t < fimDaAbertura + (daMarca ? 0 : 0.3) && (
          <div style={{ position: "absolute", left: vai(W / 2, pontoFinal.x, passa(t, pousaEm - 0.6, 0.6, "meio")), top: vai(vai(H / 2, H / 2 - (frase.linhas.length * altura) / 2 - 90, passa(t, ditaEm(0) - 0.25, 0.4, "meio")), pontoFinal.y, desce) - 26 * Math.abs(treme(t - pousaEm)), transform: `scale(${passa(t, em + 0.12, 0.4, "mola").toFixed(3)})`, opacity: daMarca && cresce > 0.02 ? 0 : 1 }}>
            {luz(raioP)}
            <div style={{ position: "absolute", left: -raioP, top: -raioP, width: raioP * 2, height: raioP * 2, borderRadius: "50%", ...bola }} />
          </div>
        )}

        {/* 2. a marca e a parede */}
        {daMarca && t >= daMarca.de - 0.12 && t < daMarca.ate + (aFrente ? 0 : SAI) && (
          <div style={{ position: "absolute", inset: 0, perspective: 2400, perspectiveOrigin: "50% 42%", opacity: 1 - marcaSai }}>
            <div style={{ position: "absolute", left: vai(pontoFinal.x, W / 2, cresce), top: vai(pontoFinal.y, H / 2, cresce), width: 0, height: 0, transform: `${inclina} scale(${(escalaP * (1 + marcaSai * 0.7)).toFixed(4)})` }}>
              {casas.map((v, i) => {
                const p: Peca = pecas[i] ?? { tipo: tipos[i] };
                const quando = pecas[i]?.em ?? ultimaPeca + 0.12 + (v.longe - (casas[pecas.length]?.longe ?? 0)) * 0.9 + acaso(i) * 0.1;
                const u = passa(t, quando - 0.06, 0.5, "saida");
                if (u <= 0 || some >= 1) return null;
                const junto = pecas[i] ? 0.35 : 0.9;
                return (
                  <div key={i} style={{ position: "absolute", left: v.x * vai(junto, 1, u) - 165, top: v.y * vai(junto, 1, u) - 165, width: 330, height: 330, borderRadius: 18, overflow: "hidden", opacity: Math.min(1, u * 2.2) * (1 - some), transform: `scale(${vai(0.8, 1, u).toFixed(3)})`, boxShadow: "0 12px 28px rgba(45,32,16,.15)" }}>
                    <UmaPeca m={m} p={p} l={330} a={330} />
                  </div>
                );
              })}
              <div style={{ position: "absolute", left: (-MARCA_LADO / 2) * vai(0.03, 1, cresce), top: (-MARCA_LADO / 2) * vai(0.03, 1, cresce), width: MARCA_LADO * vai(0.03, 1, cresce), height: MARCA_LADO * vai(0.03, 1, cresce), borderRadius: vai(MARCA_LADO / 2, 22, cresce), overflow: "hidden", background: mix(viva, "#fffdf8", clamp01((cresce - 0.35) / 0.4)), boxShadow: "0 26px 64px rgba(55,40,18,.2)", display: "grid", placeItems: "center" }}>
                <div style={{ opacity: clamp01((cresce - 0.6) / 0.4), transform: `scale(${passa(t, daMarca.de + 0.12, 0.6, "mola").toFixed(3)})` }}><LogoOuNome m={m} l={MARCA_LADO * 0.68} a={MARCA_LADO * 0.46} cor={m.tons[0]} /></div>
              </div>
            </div>
          </div>
        )}

        {/* 3. o celular, as publicações e os cartões em volta */}
        {naTela(doPerfil) && (
          <div style={{ position: "absolute", inset: 0, opacity: 1 - foneSai, transform: `scale(${(1 + foneSai * 0.5).toFixed(3)})` }}>
            <div style={{ position: "absolute", left: fone.x - cx.l / 2, top: cx.y - cx.a / 2, width: cx.l, height: cx.a, borderRadius: vai(22, 74, f), background: "#fffdf8", overflow: "hidden", opacity: deCartao ? 1 : f, boxShadow: `0 ${n1(vai(26, 44, f))}px ${n1(vai(64, 96, f))}px rgba(45,32,16,${vai(0.2, 0.3, f).toFixed(2)})` }}>
              {deCartao && f < 0.6 && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 1 - f / 0.6 }}><LogoOuNome m={m} l={ladoM * 0.68} a={ladoM * 0.46} cor={m.tons[0]} /></div>}
              <div style={{ position: "absolute", left: "50%", top: 24, width: 140, height: 36, marginLeft: -70, borderRadius: 30, background: "#0d0c0b", opacity: f }} />
              <div style={{ position: "absolute", left: 26, right: 26, top: 78 }}>
                {perfil.arroba && <div style={{ fontSize: 25, fontWeight: 700, ...aparece(abriu) }}>{perfil.arroba.replace(/^@/, "")}</div>}
                <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 18 }}>
                  <div style={{ width: 112, height: 112, flex: "none", borderRadius: "50%", boxSizing: "border-box", border: `4px solid ${viva}`, background: "#fff", display: "grid", placeItems: "center", overflow: "hidden", transform: `scale(${passa(t, abriu, 0.45, "mola").toFixed(3)})` }}>{m.logo ? <Img src={m.logo} style={{ width: "74%", height: "74%", objectFit: "contain" }} /> : <Icone nome={m.icone} tamanho={58} cor={viva} />}</div>
                  <div style={{ minWidth: 0, ...aparece(abriu + 0.1) }}>
                    <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.15 }}>{m.nome}</div>
                    {perfil.linha && <div style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.3, opacity: 0.66, marginTop: 4 }}>{perfil.linha}</div>}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 20, ...aparece(abriu + 0.2) }}>
                  {(perfil.botoes ?? ["Seguir", "Mensagem"]).slice(0, 2).map((b, i) => <div key={i} style={{ flex: 1, height: 44, lineHeight: "44px", borderRadius: 12, textAlign: "center", fontSize: 19, fontWeight: 700, background: i ? "#ece8de" : viva, color: i ? tinta : luminance(viva) > 0.45 ? tinta : "#ffffff" }}>{b}</div>)}
                </div>
              </div>
              <div style={{ position: "absolute", left: 20, top: topoGrade }}>
                {posts.map((p, i) => {
                  const cai = passa(t, p.em - 0.4, 0.4, "entrada");
                  if (cai <= 0) return null;
                  const { x, y } = lugarDoPost(i, fone.post);
                  const torto = 1 - alinha;
                  const bate = treme(t - p.em) * 13;
                  return (
                    <div key={i} style={{ position: "absolute", left: x + (acaso(i, 5) - 0.5) * 42 * torto - fone.post / 2, top: y + (acaso(i, 6) - 0.4) * 36 * torto + bate - (1 - cai) * (y + 900) - fone.post / 2, width: fone.post, height: fone.post, overflow: "hidden", borderRadius: 4, transform: `rotate(${n1((acaso(i, 7) - 0.5) * 22 * torto + (1 - cai) * (acaso(i, 8) - 0.5) * 150)}deg)`, boxShadow: torto > 0.02 ? "0 12px 22px rgba(30,20,10,.24)" : undefined }}>
                      <UmaPeca m={m} p={p} l={fone.post} a={fone.post} />
                    </div>
                  );
                })}
              </div>
              <div style={{ position: "absolute", inset: 0, borderRadius: vai(22, 74, f), boxShadow: `inset 0 0 0 ${n1(f * 11)}px #12110f` }} />
            </div>
            {cartoes.slice(0, 4).map((x, i) => {
              const u = passa(t, x.em, 0.5, "saida");
              if (u <= 0) return null;
              const g = aoRedor(i, W, H);
              const lc = deitado ? 430 : 350;
              const b = x.texto ? caber(x.texto, pilha, lc - 56, 3, 40, 24) : null;
              return (
                <div key={i} style={{ position: "absolute", left: g.x - lc / 2 + g.lado * (1 - u) * 190 + Math.sin(t * 0.8 + i) * 4, top: g.y + Math.cos(t * 0.7 + i * 2) * 5, width: lc, transform: `translateY(-50%) rotate(${n1(g.giro * (1 + (1 - u) * 2))}deg)`, opacity: u, boxSizing: "border-box", padding: "24px 28px 26px", borderRadius: 28, background: "rgba(23,20,17,.9)", color: "#ffffff", boxShadow: "0 30px 60px rgba(30,20,10,.32), inset 0 0 0 1.5px rgba(255,255,255,.1)" }}>
                  {x.titulo && <div style={{ fontSize: 20, fontWeight: 700, color: m.tons[2], marginBottom: b || x.itens ? 10 : 0 }}>{x.titulo}</div>}
                  {b && <div style={{ fontSize: b.corpo, fontWeight: 800, lineHeight: 1.12, letterSpacing: "-0.02em" }}><Linhas bloco={b} tinta="#ffffff" forte={m.tons[2]} /></div>}
                  {x.itens?.slice(0, 4).map((it, j) => {
                    const ac = passa(t, (x.itensEm ?? x.em + 0.35) + j * 0.22, 0.4, "mola");
                    return <div key={j} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12, fontSize: 25, fontWeight: 600 }}><div style={{ width: 32, height: 32, flex: "none", borderRadius: "50%", background: viva, display: "grid", placeItems: "center", transform: `scale(${ac.toFixed(3)})` }}><Icone nome="check" tamanho={20} cor={luminance(viva) > 0.45 ? tinta : "#ffffff"} traco={3} /></div><span style={{ opacity: 0.45 + 0.55 * clamp01(ac) }}>{it}</span></div>;
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* 5. a palavra (por baixo das fotos: é ela que aparece quando a última encolhe) */}
        {bloco && naTela(daPalavra) && (
          <div style={{ position: "absolute", inset: 0, opacity: 1 - saindo(daPalavra), transform: `scale(${(1 + saindo(daPalavra) * 0.5).toFixed(3)})` }}>
            {Array.from({ length: 5 }, (_, i) => {
              const u = passa(t, batePalavra - 0.3 + i * 0.05, 0.75, "mola");
              const r = [120, 74, 96, 58, 84][i]!;
              const a = (i / 5) * Math.PI * 2 + 0.6 + (t - batePalavra) * 0.35;
              return <div key={i} style={{ position: "absolute", left: W / 2 + Math.cos(a) * W * (deitado ? 0.4 : 0.36) * u - r, top: H / 2 + Math.sin(a) * H * (deitado ? 0.36 : 0.3) * u - r, width: r * 2, height: r * 2, borderRadius: "50%", background: `radial-gradient(circle at 34% 28%, ${mix(m.tons[i % 3 === 0 ? 1 : 2], "#ffffff", 0.4)}, ${m.tons[i % 3 === 0 ? 1 : 2]} 62%)`, transform: `scale(${u.toFixed(3)})`, boxShadow: "0 24px 44px rgba(45,32,16,.18)" }} />;
            })}
            <svg viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`} style={{ position: "absolute", inset: 0, width: W, height: H, overflow: "visible", fontFamily: pilha, fontWeight: 800 }}>
              {bloco.letras.map((l, i) => {
                const u = passa(t, batePalavra - 0.34 + (i % 12) * 0.012, 0.42, "saida");
                const pulo = treme(t - batePalavra - i * 0.02) * 16;
                return <text key={i} fontSize={l.corpo} fill={l.forte ? viva : tinta} opacity={Math.min(1, u * 2)} transform={`translate(${n1(l.x * vai(3.2, 1, u))} ${n1(l.y + pulo)}) scale(${vai(2.4, 1, u).toFixed(3)} ${bloco.ky.toFixed(3)})`}>{l.ch}</text>;
              })}
            </svg>
          </div>
        )}

        {/* 6. a rede */}
        {daRede && t >= daRede.de && t < (props.juntaEm ?? daRede.ate + SAI) && (
          <div style={{ position: "absolute", left: redeCentro.x, top: vai(redeCentro.y, H / 2, suga), width: 0, height: 0, opacity: 1 - redeSai, transform: `rotate(${n1(suga * 50)}deg) scale(${(Math.max(0.02, 1 - suga) * (1 + redeSai * 0.4)).toFixed(4)})` }}>
            <svg viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`} style={{ position: "absolute", left: -W / 2, top: -H / 2, width: W, height: H, overflow: "visible" }}>
              {rede.map((r, i) => {
                const g = lugares[i]!;
                const u = passa(t, r.em - 0.3, 0.42, "meio");
                const d = `M0 0Q${n1(g.x * 0.5 - g.y * 0.16)} ${n1(g.y * 0.5 + g.x * 0.16)} ${n1(g.x)} ${n1(g.y)}`;
                const anda = ((t - r.em) * 0.55 + i * 0.21) % 1;
                return u > 0 && <g key={i} fill="none" strokeLinecap="round"><path d={d} pathLength={1} strokeDasharray={`${u} 1`} stroke={mix(viva, "#ffffff", 0.35)} strokeWidth={5} />{t > r.em + 0.15 && <path d={d} pathLength={1} strokeDasharray="0.07 1" strokeDashoffset={-anda * 0.93} stroke={viva} strokeWidth={9} />}</g>;
              })}
            </svg>
            {(() => {
              const u = passa(t, daRede.de + 0.02, 0.55, "mola");
              const r = deitado ? 150 : 165;
              return <div style={{ position: "absolute", left: -r, top: -r, width: r * 2, height: r * 2, borderRadius: "50%", background: "#fffdf8", border: `7px solid ${viva}`, boxSizing: "border-box", boxShadow: "0 26px 60px rgba(45,32,16,.22)", display: "grid", placeItems: "center", transform: `scale(${u.toFixed(3)})` }}><LogoOuNome m={m} l={r * 1.3} a={r * 0.95} cor={m.tons[0]} /></div>;
            })()}
            {rede.map((r, i) => {
              const g = lugares[i]!;
              const u = passa(t, r.em - 0.04, 0.5, "mola");
              if (u <= 0) return null;
              const b = caber(r.nome, pilha, deitado ? 330 : 290, 2, 36, 24, 700);
              return (
                <div key={i} style={{ position: "absolute", left: g.x + Math.sin(t * 0.9 + i * 2) * 5, top: g.y + Math.cos(t * 0.8 + i) * 6, width: 0, height: 0 }}>
                  <div style={{ position: "absolute", left: -70, top: -70, width: 140, height: 140, borderRadius: 42, background: i % 2 ? m.tons[0] : viva, display: "grid", placeItems: "center", boxShadow: "0 18px 36px rgba(45,32,16,.22)", transform: `scale(${u.toFixed(3)})` }}><Icone nome={r.icone ?? m.icone} tamanho={70} cor={!(i % 2) && luminance(viva) > 0.45 ? tinta : "#ffffff"} traco={1.8} /></div>
                  <div style={{ position: "absolute", left: -170, width: 340, top: 84, textAlign: "center", fontSize: b.corpo, fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em", opacity: clamp01(u) }}><Linhas bloco={b} tinta={tinta} forte={viva} /></div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. as fotos: a íris abre, cada disparo pisca, a última encolhe */}
        {naTela(dasFotos) && (
          <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0d0c0b", clipPath: iris < 1 ? `circle(${n1(iris * Math.hypot(W, H) * 0.52)}px at 50% 50%)` : fotoSai > 0 ? `inset(${n1(fotoSai * 42)}% ${n1(fotoSai * 40)}% round ${n1(fotoSai * 60)}px)` : undefined, opacity: 1 - passa(fotoSai, 0.7, 0.3, "saida") }}>
            {fotoVez < 0 && <svg viewBox="-100 -100 200 200" style={{ position: "absolute", left: W / 2 - 460, top: H / 2 - 460, width: 920, height: 920 }}><circle r="98" fill="#161514" stroke="#3c3a37" strokeWidth="1.2" /><g transform={`rotate(${n1((t - dasFotos.de) * 190)})`}>{Array.from({ length: 60 }, (_, i) => <path key={i} d="M0 -94V-87" stroke={i % 5 ? "#5d5a55" : "#efece4"} strokeWidth={i % 5 ? 0.7 : 1.3} transform={`rotate(${i * 6})`} />)}</g><circle r="70" fill={m.tons[0]} />{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M0 ${n1(-60 * (1 - iris * 0.6))}L70 -34L36 60Z`} fill={mix(m.tons[0], "#000000", 0.35)} stroke="#4a4742" strokeWidth=".7" transform={`rotate(${i * 51.4 + iris * 60})`} />)}</svg>}
            {fotoVez >= 0 && (() => {
              const x = fotos[fotoVez]!;
              const u = t - x.em;
              const pisca = u < 0.04 || (u > 0.075 && u < 0.11);
              return (
                <>
                  <Img src={arquivo(x.imagem)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${(1.09 - 0.05 * passa(t, x.em, 0.5, "saida") + u * 0.012).toFixed(4)})` }} />
                  <div style={{ position: "absolute", inset: 0, background: pisca ? "#0b0a09" : "#ffffff", opacity: pisca ? 1 : 0.55 * clamp01(1 - (u - 0.11) / 0.16) }} />
                </>
              );
            })()}
            {[0, 1, 2, 3].map(i => { const v = `3px solid rgba(255,255,255,.8)`; return <div key={i} style={{ position: "absolute", width: 74, height: 74, [i % 2 ? "right" : "left"]: W * 0.07, [i > 1 ? "bottom" : "top"]: deitado ? 80 : margem.top + 40, [i % 2 ? "borderRight" : "borderLeft"]: v, [i > 1 ? "borderBottom" : "borderTop"]: v }} />; })}
          </div>
        )}

        {/* 7. o ponto, a marca que assina e o botão */}
        {doFim && t >= fimEm && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: pontoFim.y - 110, display: "flex", alignItems: "flex-end", justifyContent: "center", clipPath: `inset(-60px ${n1((1 - passa(t, fimEm + 0.16, 0.75, "meio")) * 100)}% -60px 0)` }}><LogoOuNome m={m} l={Math.min(W * 0.72, 900)} a={deitado ? 330 : 420} cor={m.tons[0]} /></div>
        )}
        {temPontoNoFim && (
          <div style={{ position: "absolute", left: W / 2, top: vai(H / 2, pontoFim.y, caiFim) - 30 * Math.abs(treme(t - fimEm - 0.32)), transform: `scale(${nasceFim.toFixed(3)})` }}>
            <div style={{ opacity: 1 - abreBotao }}>{luz(15)}</div>
            <div style={{ position: "absolute", left: -vai(15, largBotao / 2, abreBotao), top: -vai(15, 52, abreBotao), width: vai(30, largBotao, abreBotao), height: vai(30, 104, abreBotao), borderRadius: 60, overflow: "hidden", display: "grid", placeItems: "center", ...(abreBotao > 0.3 ? { background: viva } : bola), boxShadow: abreBotao > 0.5 ? `0 20px 44px ${alpha(viva, 0.35)}` : undefined }}>
              {chamada && abreBotao > 0.4 && <div style={{ whiteSpace: "nowrap", fontSize: botao.corpo, fontWeight: 700, letterSpacing: "-0.01em", color: luminance(viva) > 0.45 ? tinta : "#ffffff", opacity: clamp01((abreBotao - 0.6) / 0.4) }}>{chamada}</div>}
            </div>
          </div>
        )}

        {/* a frase de vidro */}
        {blocoDita && entraDita > 0 && (
          <div style={{ position: "absolute", left: 0, right: 0, ...(emCima ? { top: deitado ? 44 : margem.top + 6 } : { bottom: deitado ? 70 : margem.bottom + 20 }), display: "flex", justifyContent: "center", opacity: Math.min(1, entraDita * 1.5), transform: `translateY(${n1((1 - entraDita) * 34)}px)` }}>
            <div style={{ padding: "20px 38px 24px", borderRadius: 28, textAlign: "center", fontSize: blocoDita.corpo, fontWeight: 700, lineHeight: 1.12, letterSpacing: "-0.03em", background: "rgba(250,247,241,.86)", backdropFilter: "blur(24px)", boxShadow: "0 18px 50px rgba(40,30,15,.16), inset 0 0 0 1.5px rgba(255,255,255,.55)" }}><Linhas bloco={blocoDita} tinta={tinta} forte={viva} /></div>
          </div>
        )}
      </div>
    </TelaCheia>
  );
};
