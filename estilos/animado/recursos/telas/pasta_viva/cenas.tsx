import React from "react";
import { alpha } from "../../theme";
import { caber, larguraDe, Linhas } from "../letreiro";
import { acaso, AFASTA, cheia, CHEGA, CLIQUE, CAI, CONTADO, distancia, entra, escolhido, ESTOURO, fechouEm, GRADE, grade, MERGULHO, mola, mural, NA_MAO, pares, pr, sai, suave, vai, zoomDoMural, type Cena, type Item, type Regiao } from "./conta";
import { aperto, Boca, Borrao, Cai, Certo, Corre, Cursor, Em, Pasta, Placa, Xis, type Tintas } from "./pecas";

/* As sete cenas. Cada uma recebe o segundo dela (`s`) e a caixa em que se desenha (`q`: o quadro inteiro ou a metade; `b`: a parte dela
   que a interface do aplicativo e a legenda não cobrem), e escolhe a composição pela forma da caixa. */

export type NaCena = { c: Cena; s: number; q: Regiao; b: Regiao; metade: boolean; tintas: Tintas; pilha: string; id: string; simbolo?: string; logo?: string; em: number };
type P = React.FC<NaCena>;

const meio = (r: Regiao) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const larga = (r: Regiao) => r.w > r.h * 1.3;
const noTempo = (p: NaCena) => ({ de: p.em + p.c.de, ate: p.em + p.c.ate });
/** Um texto de uma linha no maior corpo que cabe. */
const corpoDe = (texto: string, pilha: string, larg: number, max: number) => Math.min(max, (larg * 0.97) / Math.max(0.01, larguraDe(texto, 1, pilha)));

/** Onde a pasta mora em `enche` e `assina`: o tamanho cheio dela e as linhas de baixo. A `pastas` que vem depois parte daqui. */
const casa = (p: Pick<NaCena, "b">, c: Pick<Cena, "numero" | "jeito">) => {
  const { b } = p, lado = larga(b) && !!c.numero && c.jeito === "enche", linhas = c.jeito === "assina" ? 210 : c.numero && !lado ? 250 : 90, total = 300 + 430 + linhas;
  const u = Math.min(b.w / (lado ? 1500 : 760), b.h / total), x = lado ? b.x + b.w * 0.7 : meio(b).x, topo = meio(b).y - (total * u) / 2;
  return { u, x, pe: topo + 730 * u, w: 570 * u, lado, nome: topo + 785 * u };
};

const Enche: P = p => {
  const { c, s, b, tintas, pilha, id, simbolo } = p, k = casa(p, c), itens = c.itens ?? [], { u } = k, q = cheia(c, s), quando = itens.map(it => (it.em ?? 0) - c.de), fim = fechouEm(c), t = noTempo(p);
  // nasce no meio, dá lugar à primeira coisa e cresce com cada uma que engole
  const desce = suave(pr(s, quando[0]! - 0.3, quando[0]! + 0.12)), salto = tranco2(s - fim);
  const w = k.w * (vai(0.72, 0.5 + 0.5 * q.f, desce) * mola(s + 0.06, 10, 14) * (1 + 0.07 * q.tranco + 0.05 * salto)), h = w * (0.79 - 0.05 * q.f - 0.09 * q.tranco), pe = vai(meio(b).y + h * 0.42, k.pe - (1 - q.f) * 40 * u, desce) - 34 * u * salto;
  const corpo = corpoDe(c.texto!, pilha, b.w * (k.lado ? 0.5 : 0.94), 54 * u), brilho = 0.75 * pr(s, fim + 0.05, fim + 0.35) * (0.9 + 0.1 * Math.sin(3 * s));
  const larg = 480 * u, alt = 276 * u, num = c.numero ? corpoDe(c.numero, pilha, k.lado ? b.w * 0.44 : b.w * 0.96, (k.lado ? 250 : 150) * u) : 0;
  return (
    <>
      <Pasta id={`${id}p`} x={k.x} pe={pe} w={w} h={h} cheia={q.f} brilho={brilho} tintas={tintas} simbolo={simbolo}>
        <Boca itens={itens} caiu={i => s - quando[i]! - NA_MAO - CAI + 0.06} w={w} h={h} sobe={Math.min(1.08, q.f * 0.9 + 0.1 * q.f + 0.06 * salto)} tintas={tintas} pilha={pilha} {...t} />
        {itens.map((it, i) => {
          const x = s - quando[i]!, cai = pr(x, NA_MAO, NA_MAO + CAI);
          if (x <= 0 || cai >= 1) return null;
          // a de baixo cede o lugar à que chega antes de ela cair
          const prox = i + 1 < itens.length ? sai(pr(s, quando[i + 1]! - 0.05, quando[i + 1]! + 0.2)) : 0, y = vai(-h - 175 * u, -h * 0.5, entra(cai)) + prox * 46 * u * (1 - cai), e = vai(0.55, 1, mola(x, 9, 12)) * (1 - 0.12 * prox) * vai(1, 0.34, entra(cai));
          return <Em key={i} x={0} y={y} w={larg} h={alt} z={10 + i} o={Math.min(1, x * 9)} t={`scale(${e.toFixed(4)}) rotate(${((i % 2 ? 1 : -1) * (2 + 7 * entra(cai))).toFixed(2)}deg)`}><Placa item={it} n={i} w={larg} h={alt} tintas={tintas} pilha={pilha} de={p.em + c.de + quando[i]!} ate={p.em + c.de + quando[i]! + NA_MAO + CAI} style={{ boxShadow: `0 ${16 * u}px ${40 * u}px rgba(0,0,0,.3)` }} /></Em>;
        })}
      </Pasta>
      <Em x={k.x} y={vai(meio(b).y + h * 0.42 + 60 * u, k.nome, desce)} w={b.w} o={pr(s, 0.12, 0.3)} style={{ textAlign: "center", fontFamily: pilha, fontWeight: 700, fontSize: corpo, lineHeight: 1, letterSpacing: -corpo * 0.02, color: tintas.tinta, whiteSpace: "nowrap" }}>{c.texto}</Em>
      {c.numero && (
        <Em x={k.lado ? b.x + b.w * 0.22 : k.x} y={k.lado ? meio(b).y - num * 0.6 : k.nome + 82 * u} w={k.lado ? b.w * 0.44 : b.w} o={pr(s, quando[0]! - 0.1, quando[0]! + 0.12)}>
          <Corre id={`${id}n`} numero={c.numero} s={s - quando[0]!} dura={Math.max(0.8, fim - quando[0]!)} corpo={num} cor={tintas.cor} pilha={pilha} />
          {c.linha && <Cai texto={c.linha} s={s} em={quando[0]! + 0.15} de={24 * u} style={{ marginTop: 16 * u, fontFamily: pilha, fontWeight: 600, fontSize: corpoDe(c.linha, pilha, k.lado ? b.w * 0.42 : b.w * 0.9, 42 * u), color: tintas.apagada }} />}
        </Em>
      )}
    </>
  );
};
/** O salto de quando a pasta fecha: sobe, volta, e um resto. */
const tranco2 = (x: number) => (x <= 0 || x > 1 ? 0 : Math.exp(-4.5 * x) * Math.sin(12 * x));

const Pastas: P = p => {
  const { c, s, q, b, tintas, pilha, id, simbolo, metade } = p, itens = c.itens ?? [], g = grade(itens.length, b.w, b.h), eu = escolhido(c), clique2 = c.forteEm !== undefined ? c.forteEm - c.de : c.dura - MERGULHO - 0.05;
  const m = meio(b), k = casa(p, { jeito: "enche" }), veio = c.antes === "enche", u = Math.min(b.w / 760, b.h / 820);
  // a pasta única, o clique nela e a explosão na grade
  const anda = veio ? suave(pr(s, 0, 0.45)) : 1, abre = suave(pr(s, CLIQUE, CLIQUE + 0.28)), W1 = vai(k.w, 430 * u, anda) * (veio ? 1 : mola(s + 0.05, 10, 14)) * (1 - 0.05 * aperto(s, CLIQUE)), wU = vai(W1, g.larg, abre), peU = vai(vai(k.pe, m.y + 160 * u, anda), m.y + g.larg * 0.38, abre);
  // a rolagem: até a escolhida ficar no meio, ou até o fim
  const alvo = eu >= 0 ? Math.min(g.rola, Math.max(0, g.casas[eu]!.y)) : g.rola, fimRola = eu >= 0 ? clique2 - 0.4 : c.dura - 0.2, rola = (x: number) => alvo * suave(suave(pr(x, GRADE, Math.max(GRADE + 0.5, fimRola)))), y = rola(s), v = Math.abs(rola(s + 0.017) - rola(s - 0.017));
  const mer = eu >= 0 ? pr(s, clique2 + 0.06, clique2 + MERGULHO) : 0, zoom = 1 + 7 * entra(mer), foco = eu >= 0 ? { x: g.casas[eu]!.x, y: g.casas[eu]!.y - y } : { x: 0, y: 0 };
  const maior = itens.reduce((a, it) => Math.max(a, ...(it.texto ?? "").split(/\s+/).map(w => larguraDe(w, 1, pilha, 600))), 1), letra = Math.min(g.passoX * 0.135, (g.passoX * 0.92) / maior, g.passoY * 0.13);
  const cx = [m.x + 330 * u, m.x + 40 * u, m.x + foco.x + g.larg * 0.12], cy = [m.y + 420 * u, m.y + 30 * u, m.y + foco.y - g.larg * 0.2], ida = suave(pr(s, 0.12, CLIQUE - 0.12)), volta = suave(pr(s, clique2 - 0.6, clique2 - 0.12));
  const corpo = corpoDe(c.texto!, pilha, b.w * 0.9, 54 * u);
  return (
    <>
      {v > 3 && <Borrao id={`${id}r`} y={Math.min(12, v * 0.12)} />}
      {s > CLIQUE && (
        <div style={{ position: "absolute", left: 0, top: 0, width: q.w, height: q.h, opacity: 1 - pr(mer, 0.45, 1), transformOrigin: `${m.x + foco.x}px ${m.y + foco.y}px`, transform: mer > 0 ? `scale(${zoom.toFixed(4)})` : undefined, WebkitMaskImage: g.rola && mer <= 0 ? `linear-gradient(transparent ${b.y - (metade ? 40 : 90)}px,#000 ${b.y + 10}px,#000 ${b.y + b.h - 10}px,transparent ${b.y + b.h + (metade ? 40 : 90)}px)` : undefined }}>
          <div style={{ position: "absolute", inset: 0, filter: v > 3 ? `url(#${id}r)` : undefined }}>
            {itens.map((it, i) => {
              const cs = g.casas[i]!, d = Math.hypot(cs.x / g.passoX, Math.min(4, cs.y / g.passoY)), e = sai(pr(s, CLIQUE + 0.08 + 0.04 * d, CLIQUE + 0.5 + 0.04 * d)), X = m.x + cs.x * e, Y = m.y + cs.y * e - y;
              if (e <= 0 || Y < -g.passoY || Y > q.h + g.passoY) return null;
              const sou = i === eu, sel = sou ? pr(s, clique2 - 0.05, clique2 + 0.03) : 0;
              return (
                <React.Fragment key={i}>
                  <Pasta id={`${id}g${i}`} x={X} pe={Y + g.larg * 0.28} w={g.larg * vai(0.7, 1, e)} o={Math.min(1, e * 1.6)} abre={sou ? 0.7 * suave(pr(s, clique2, clique2 + 0.2)) : 0} tintas={tintas} simbolo={it.icone} />
                  <Em x={X} y={Y + g.larg * 0.28 + letra * 0.35} w={g.passoX * 0.97} o={pr(e, 0.6, 1)} style={{ textAlign: "center", fontFamily: pilha, fontWeight: 600, fontSize: letra, lineHeight: 1.08, color: sel > 0.5 ? tintas.sobreCor : tintas.tinta, textWrap: "balance" }}><span style={{ background: sel > 0 ? alpha(tintas.cor, sel) : undefined, borderRadius: letra * 0.25, padding: `0 ${letra * 0.25}px`, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{it.texto}</span></Em>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
      {abre < 1 && <Pasta id={`${id}u`} x={m.x} pe={peU} w={wU} cheia={0.9 * (1 - abre) * (veio ? 1 : 0.35)} o={1 - pr(abre, 0.75, 1)} tintas={tintas} simbolo={abre < 0.3 ? simbolo : undefined} z={20}>{veio && abre < 0.6 && <Boca itens={itens.slice(0, 8)} caiu={() => 9} w={wU} h={wU * 0.76} sobe={1 - abre * 1.6} tintas={tintas} pilha={pilha} {...noTempo(p)} />}</Pasta>}
      <Em x={m.x} y={vai(vai(k.nome, m.y + 215 * u, anda), m.y + 120 * u, abre)} w={b.w} z={21} o={pr(s, 0, veio ? 0.01 : 0.25) * (1 - pr(s, CLIQUE + 0.02, CLIQUE + 0.12))} style={{ textAlign: "center", fontFamily: pilha, fontWeight: 700, fontSize: corpo, lineHeight: 1, letterSpacing: -corpo * 0.02, color: s > CLIQUE - 0.03 ? tintas.sobreCor : tintas.tinta, whiteSpace: "nowrap" }}><span style={{ background: s > CLIQUE - 0.03 ? tintas.cor : undefined, borderRadius: 12 * u, padding: `${5 * u}px ${16 * u}px` }}>{c.texto}</span></Em>
      <Cursor x={vai(vai(cx[0]!, cx[1]!, ida), cx[2]!, eu >= 0 ? volta : 0)} y={vai(vai(cy[0]!, cy[1]!, ida), cy[2]!, eu >= 0 ? volta : 0)} u={u} aperta={aperto(s, CLIQUE) + (eu >= 0 ? aperto(s, clique2) : 0)} o={pr(s, 0.1, 0.22) * (1 - (eu >= 0 ? 0 : pr(s, CLIQUE + 0.3, CLIQUE + 0.5))) * (1 - pr(mer, 0, 0.35))} />
    </>
  );
};

const Confere: P = p => {
  const { c, s, b, tintas, pilha } = p, itens = c.itens ?? [], n = itens.length, lado = larga(b), cb: Regiao = lado ? { ...b, w: b.w * 0.4 } : b;
  const u = Math.min(1.25, b.h / (lado ? 850 : 1050), b.w / (lado ? 1500 : 900)), titulo = caber(c.texto!, pilha, cb.w, lado ? 3 : 2, 150 * u, 40 * u), altoT = titulo.linhas.length * titulo.corpo * 1.04, linha = c.linha ? corpoDe(c.linha, pilha, cb.w, 54 * u) : 0, r = 46 * u;
  const cabeca = r * 2 + 26 * u + altoT + (linha ? linha * 1.2 + 14 * u : 0), lb: Regiao = lado ? { x: b.x + b.w * 0.47, y: b.y, w: b.w * 0.53, h: b.h } : { x: b.x, y: b.y + cabeca + 44 * u, w: b.w, h: b.h - cabeca - 44 * u };
  const col = n > (lado ? 5 : lb.h / (n * 96 * u) < 1 ? 3 : 5) ? 2 : 1, lin = Math.ceil(n / col), passo = Math.min(lb.h / lin, 150 * u), larg = lb.w / col - (col > 1 ? 24 * u : 0), bola = Math.min(passo * 0.27, 30 * u), textoL = larg - bola * 2 - 24 * u;
  const corpo = Math.min(...itens.map(it => caber(it.texto!, pilha, textoL, 2, Math.min(54 * u, passo * 0.4), 18, 700).corpo));
  const altoL = lin * passo, topoL = lado ? meio(b).y - altoL / 2 : lb.y + Math.min(60 * u, Math.max(0, (lb.h - altoL) / 2)), topoC = lado ? meio(b).y - cabeca / 2 : b.y + Math.max(0, (b.h - cabeca - 44 * u - altoL) / 2);
  const desl = lado ? 0 : Math.max(0, topoC + cabeca + 44 * u - topoL), m = meio(b), x0 = lado ? cb.x : m.x, foi = suave(pr(s, 0.42, 0.78));
  const dito = itens.reduce((a, it, i) => (s >= (it.em ?? 0) - c.de ? i : a), -1);
  return (
    <>
      <Em x={m.x} y={m.y} w={b.w} h={b.w} o={0.5 * pr(s, 0, 0.25) * (1 - pr(s, 0.6, 1))} t={`scale(${vai(0.3, 1, sai(pr(s, 0, 0.5))).toFixed(3)})`} style={{ background: `radial-gradient(circle,${alpha(tintas.cor, 0.5)} 0,${alpha(tintas.cor, 0.16)} 30%,transparent 62%)` }} />
      <Em x={vai(m.x, lado ? x0 + r : m.x, foi)} y={vai(m.y, topoC + r, foi)} w={r * 2} h={r * 2} t={`scale(${(mola(s, 9, 14) * vai(2.4, 1, foi)).toFixed(4)})`}><Certo r={r} x={pr(s, 0.12, 0.34)} tintas={tintas} /></Em>
      <div style={{ position: "absolute", left: cb.x, top: topoC + r * 2 + 26 * u, width: cb.w, textAlign: lado ? "left" : "center", fontFamily: pilha, fontWeight: 800, fontSize: titulo.corpo, lineHeight: 1.04, letterSpacing: -titulo.corpo * 0.03, opacity: pr(s, 0.6, 0.78), transform: `translateY(${((1 - sai(pr(s, 0.58, 0.95))) * 70 * u).toFixed(2)}px)` }}><Linhas bloco={titulo} tinta={tintas.cor} forte={tintas.cor} /></div>
      {c.linha && <div style={{ position: "absolute", left: cb.x, top: topoC + r * 2 + 40 * u + altoT, width: cb.w, textAlign: lado ? "left" : "center", fontFamily: pilha, fontWeight: 600, fontSize: linha, lineHeight: 1.2, color: tintas.tinta, opacity: pr(s, 0.78, 0.95) }}>{c.linha}</div>}
      {itens.map((it, i) => {
        const cc = Math.floor(i / lin), ll = i % lin, e = pr(s, 0.72 + 0.05 * ll + 0.06 * cc, 0.98 + 0.05 * ll + 0.06 * cc), x = s - ((it.em ?? 0) - c.de), ok = pr(x, 0, 0.2), eu = i === dito;
        return (
          <div key={i} style={{ position: "absolute", left: lb.x + cc * (lb.w / col), top: topoL + desl + ll * passo, width: larg, height: passo, display: "flex", alignItems: "center", gap: 24 * u, opacity: e, transform: `translateY(${((1 - sai(e)) * 40 * u).toFixed(2)}px)` }}>
            <div style={{ position: "relative", flex: "none", width: bola * 2, height: bola * 2 }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: "50%", boxSizing: "border-box", border: `${2.5 * u}px solid ${alpha(tintas.tinta, 0.45)}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: pilha, fontWeight: 700, fontSize: bola * 0.85, color: tintas.apagada, opacity: 1 - ok }}>{i + 1}</div>
              {x > 0 && <div style={{ position: "absolute", inset: 0, transform: `scale(${mola(x, 9, 15).toFixed(3)})` }}><Certo r={bola} x={pr(x, 0.06, 0.26)} tintas={tintas} /></div>}
            </div>
            <div style={{ position: "relative", flex: 1, fontFamily: pilha, fontWeight: 700, fontSize: corpo, lineHeight: 1.12, letterSpacing: -corpo * 0.015 }}>
              <div style={{ color: eu ? tintas.cor : tintas.tinta, opacity: ok, transform: `translateX(${((1 - sai(ok)) * -14 * u).toFixed(2)}px)` }}>{it.texto}</div>
              {ok < 1 && <div style={{ position: "absolute", left: 0, top: "50%", display: "flex", gap: corpo * 0.3, transform: "translateY(-50%)", opacity: 1 - ok }}>{it.texto!.split(/\s+/).slice(0, 3).map((w, k) => <div key={k} style={{ width: Math.min(textoL * 0.5, w.length * corpo * 0.5), height: corpo * 0.5, borderRadius: corpo * 0.12, background: alpha(tintas.tinta, 0.14 + 0.14 * acaso(i, k)) }} />)}</div>}
            </div>
          </div>
        );
      })}
    </>
  );
};

const Mural: P = p => {
  const { c, s, q, b, tintas, pilha } = p, itens = c.itens ?? [], eu = escolhido(c), g = React.useMemo(() => mural(itens.length, eu, q.w, q.h), [itens.length, eu, q.w, q.h]);
  const mer = eu < 0 ? null : c.forteEm !== undefined ? c.forteEm - c.de : Math.max(AFASTA + 0.9, c.dura - CHEGA - 1.3), nome = c.texto ?? "", corpo = nome ? corpoDe(nome, pilha, b.w * 0.94, Math.min(130, b.h * 0.13)) : 0;
  const corpo2 = nome ? corpoDe(nome, pilha, b.w * 0.86, 120) : 0, alt = b.h - (corpo ? corpo * 1.5 : 0), perto = Math.min((b.w * 0.98) / g.tw, (alt * 0.94) / g.th), z = zoomDoMural(s, perto, mer), foco = mer === null ? 0 : suave(pr(s, mer + 0.15, mer + CHEGA)), m = { x: meio(b).x, y: vai(meio(q).y, b.y + alt / 2, mer !== null && s > mer ? foco : 1 - sai(pr(s, 0, AFASTA))) }, t = noTempo(p), ate = mer ?? c.dura;
  return (
    <>
      {g.casas.map(k => {
        const X = m.x + k.x * z, Y = m.y + k.y * z, w = g.tw * z, h = g.th * z;
        if (Math.abs(X - q.w / 2) > (q.w + w) / 2 || Math.abs(Y - q.h / 2) > (q.h + h) / 2) return null;
        const marca = eu >= 0 && !k.meio && acaso(k.n, 7) < 0.62 ? s - vai(AFASTA * 0.7, Math.max(AFASTA, ate - 0.35), acaso(k.n, 6)) : -1, apaga = pr(marca, 0, 0.2);
        return (
          <Em key={k.n} x={X} y={Y} w={w} h={h} z={k.meio ? 3 : 1} o={k.meio && eu >= 0 ? 1 : (1 - foco) * (nome && eu < 0 ? 1 - 0.55 * pr(s, AFASTA - 0.2, AFASTA + 0.1) : 1)}>
            <Placa item={itens[k.item]!} n={k.meio ? 0 : k.n + k.item} w={w} h={h} {...t} parado={!k.meio} tintas={tintas} pilha={pilha} raio={0.045} borda={k.meio && foco > 0 ? alpha(tintas.cor, foco) : undefined} style={{ filter: k.meio ? undefined : `brightness(${((tintas.escuro ? 0.88 : 1) - 0.42 * apaga).toFixed(3)}) saturate(${(1 - 0.6 * apaga).toFixed(3)})` }} />
            {marca > 0 && <Xis r={h * 0.13} s={marca} />}
          </Em>
        );
      })}
      {nome && mer !== null && <Em x={meio(b).x} y={b.y + b.h - corpo * 0.75} w={b.w} z={5}><Cai texto={nome} s={s} em={mer + CHEGA * 0.75} de={corpo * 0.7} style={{ marginTop: -corpo * 0.5, fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1, letterSpacing: -corpo * 0.03, color: tintas.cor }} /></Em>}
      {/* sem escolhido, a frase pousa numa tarja do chão: sobre o mural ela não se leria */}
      {nome && mer === null && <Em x={meio(b).x} y={meio(b).y} w={b.w} z={5} o={pr(s, AFASTA - 0.2, AFASTA)} style={{ display: "flex", justifyContent: "center", alignItems: "center" }}><div style={{ flex: "none", padding: `${corpo2 * 0.42}px ${corpo2 * 0.7}px`, borderRadius: corpo2 * 0.4, background: tintas.chao, boxShadow: `0 ${corpo2 * 0.2}px ${corpo2 * 0.7}px rgba(0,0,0,.35)` }}><Cai texto={nome} s={s} em={AFASTA - 0.15} de={corpo2 * 0.5} style={{ whiteSpace: "nowrap", fontFamily: pilha, fontWeight: 800, fontSize: corpo2, lineHeight: 1.05, letterSpacing: -corpo2 * 0.03, color: tintas.cor }} /></div></Em>}
    </>
  );
};

/** Uma folha: o título, a linha e a imagem do item, como uma página do material. */
const Folha: React.FC<{ item: Item; n: number; w: number; h: number; p: NaCena }> = ({ item, n, w, h, p }) => {
  const { tintas, pilha } = p, k = w / 900, corpo = Math.min(58 * k, (w * 0.86 * 1.7) / Math.max(8, (item.texto ?? "").length) * 1.25);
  return (
    <div style={{ position: "absolute", inset: 0, borderRadius: 24 * k, background: tintas.placa, border: `${2 * k}px solid ${alpha(tintas.tinta, 0.2)}`, boxSizing: "border-box", padding: `${40 * k}px ${48 * k}px`, overflow: "hidden", fontFamily: pilha, color: tintas.tinta, display: "flex", flexDirection: "column", gap: 20 * k }}>
      {item.linha && <div style={{ color: tintas.cor, fontWeight: 700, fontSize: 24 * k, letterSpacing: 0.4 * k, marginBottom: -12 * k }}>{item.linha}</div>}
      {item.texto && <div style={{ fontWeight: 800, fontSize: corpo, lineHeight: 1.08, letterSpacing: -corpo * 0.02 }}>{item.texto}</div>}
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 22 * k }}>
        {(item.midia || item.icone) && <div style={{ position: "relative", flex: 1.15 }}><Placa item={{ ...item, texto: undefined }} n={n % 2 ? 1 : 2} w={w * 0.45} h={h * 0.5} {...noTempo(p)} parado tintas={tintas} pilha={pilha} raio={0.04} /></div>}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 15 * k }}>{[0.95, 0.8, 0.9, 0.5].map((l, i) => <div key={i} style={{ height: 13 * k, width: `${(l - 0.14 * acaso(n, i)) * 100}%`, borderRadius: 7 * k, background: alpha(tintas.tinta, i ? 0.17 : 0.34) }} />)}</div>
      </div>
    </div>
  );
};

const Folhas: P = p => {
  const { c, s, q, b, tintas, pilha, id } = p, itens = c.itens ?? [], deitado = larga(q), m = meio(b), w = deitado ? b.w * 0.4 : Math.min(b.w * 0.94, b.h * 0.95), h = w * 0.5625, passo = (deitado ? w : h) + 26;
  const largT = deitado ? b.w * 0.42 : b.w, num = corpoDe(c.numero!, pilha, largT, Math.min(330, b.h * (deitado ? 0.34 : 0.27))), corpo = c.texto ? corpoDe(c.texto, pilha, largT, num * 0.5) : 0, altoT = num + corpo * 1.1;
  const ocupa = Math.max(larguraDe(c.numero!, num, pilha), c.texto ? larguraDe(c.texto, corpo, pilha) : 0), perto = deitado ? ocupa / 2 + w / 2 + 50 : altoT / 2 + h / 2 + 34, alcance = (deitado ? q.w : q.h) / 2 + (deitado ? w : h) / 2, quantos = pares(alcance, passo, perto);
  const x = s - ESTOURO, some = pr(x, 0.05, 0.3), v = x > 0 ? Math.abs(distancia(x + 0.017, 0, quantos, passo, perto) - distancia(x - 0.017, 0, quantos, passo, perto)) : 0;
  const folha = (chave: string, item: number, d: number, z: number, o: number) => {
    const X = m.x + (deitado ? d : 0), Y = m.y + (deitado ? 0 : d);
    if (o <= 0 || X < -w || X > q.w + w || Y < -h || Y > q.h + h) return null;
    const gira = (1 - pr(Math.abs(d), perto * 0.2, perto)) * 46 * Math.sign(d);
    return <Em key={chave} x={X} y={Y} w={w} h={h} z={z} o={o} t={deitado ? `rotateY(${gira.toFixed(2)}deg)` : `rotateX(${(-gira).toFixed(2)}deg)`} style={{ filter: v > 4 && x < 0.5 ? `url(#${id}f)` : undefined }}><Folha item={itens[item % itens.length]!} n={item} w={w} h={h} p={p} /></Em>;
  };
  const chega = mola(s + 0.05, 9, 12);
  return (
    <>
      <Borrao id={`${id}f`} {...(deitado ? { x: Math.min(11, v * 0.09) } : { y: Math.min(11, v * 0.09) })} />
      <div style={{ position: "absolute", inset: 0, perspective: 1600, perspectiveOrigin: `${m.x}px ${m.y}px` }}>
        {some < 1 && <Em x={m.x} y={m.y} w={w} h={h} z={40} o={1 - some} t={`scale(${(vai(0.7, 1, chega) * (1 - 0.12 * some)).toFixed(4)})`}><Folha item={itens[0]!} n={0} w={w} h={h} p={p} /></Em>}
        {Array.from({ length: quantos }, (_, j) => { const d = distancia(x, j, quantos, passo, perto), o = pr(d, 8, perto * 0.35); return d < 0 ? null : <React.Fragment key={j}>{folha("a", j * 2 + 1, -d, 30 - j, o)}{folha("b", j * 2 + 2, d, 30 - j, o)}</React.Fragment>; })}
      </div>
      <Em x={m.x} y={m.y} w={largT} z={50} o={pr(x, 0.22, 0.42)} t={`scale(${vai(0.62, 1, sai(pr(x, 0.2, 0.8))).toFixed(4)})`}>
        <div style={{ marginTop: -altoT / 2 }}><Corre id={`${id}n`} numero={c.numero!} s={x - 0.1} dura={CONTADO - ESTOURO - 0.1} corpo={num} cor={tintas.cor} pilha={pilha} />
          {c.texto && <Cai texto={c.texto} s={x} em={0.5} passo={0.03} por="letra" de={corpo * 0.5} style={{ whiteSpace: "nowrap", fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1.1, letterSpacing: -corpo * 0.03, color: tintas.tinta }} />}</div>
      </Em>
    </>
  );
};

const Compara: P = p => {
  const { c, s, b, metade, tintas, pilha } = p, itens = (c.itens ?? []).slice(0, 2), lado = larga(b) || metade, vao = 28, w = lado ? (b.w - vao) / 2 : b.w, h = lado ? Math.min(b.h, w * (metade ? 1.3 : 0.86)) : Math.min((b.h - vao) / 2, w * 0.66), eu = escolhido(c), quando = c.forteEm !== undefined ? c.forteEm - c.de : 0.9, vence = eu < 0 ? 0 : sai(pr(s, quando, quando + 0.3)), m = meio(b), t = noTempo(p);
  return (
    <>
      {itens.map((it, i) => {
        const e = sai(pr(s, 0.12 * i, 0.12 * i + 0.5)), d = i ? 1 : -1, sou = i === eu, corpo = it.texto ? Math.min(h * 0.075, 46, corpoDe(it.texto, pilha, w * 0.8, 60)) : 0, borda = sou ? alpha(tintas.cor, 0.3 + 0.7 * vence) : alpha(tintas.tinta, 0.3);
        return (
          <Em key={i} x={m.x + (lado ? (d * (w + vao)) / 2 : 0) + (lado ? d * (1 - e) * b.w * 0.3 : 0)} y={m.y + (lado ? 0 : (d * (h + vao)) / 2 + d * (1 - e) * b.h * 0.2)} w={w} h={h} z={sou ? 2 : 1} o={pr(s, 0.12 * i, 0.12 * i + 0.16)} t={`scale(${(1 + (sou ? 0.025 : eu >= 0 ? -0.03 : 0) * vence).toFixed(4)})`}>
            {/* o ícone faz o desenho; a palavra dele está na etiqueta */}
            <Placa item={it.midia || it.icone ? { ...it, texto: undefined } : { icone: i ? "check" : "x" }} n={sou ? 1 : 0} w={w} h={h} {...t} tintas={tintas} pilha={pilha} raio={0.04} borda="transparent" style={{ filter: eu >= 0 && !sou ? `grayscale(${(0.85 * vence).toFixed(3)}) brightness(${(1 - 0.3 * vence).toFixed(3)})` : undefined }} />
            <div style={{ position: "absolute", inset: 0, borderRadius: Math.min(w, h) * 0.08, boxShadow: `inset 0 0 0 ${sou ? 3 + 3 * vence : 3}px ${borda}` }} />
            {it.texto && <div style={{ position: "absolute", left: corpo * 0.8, top: corpo * 0.8, padding: `${corpo * 0.22}px ${corpo * 0.6}px`, borderRadius: corpo * 0.35, background: sou && vence > 0.5 ? tintas.cor : "#f1efec", color: sou && vence > 0.5 ? tintas.sobreCor : "#1b1714", fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1.15, whiteSpace: "nowrap" }}>{it.texto}</div>}
          </Em>
        );
      })}
    </>
  );
};

const Assina: P = p => {
  const { c, s, q, b, tintas, pilha, id, simbolo, logo } = p, itens = c.itens ?? [], n = itens.length, k = casa(p, c), { u } = k, cai = (i: number) => 0.3 + i * 0.1 + 0.42, fim = n ? cai(n - 1) : 0.3, f = n ? itens.reduce((a, _, i) => a + sai(pr(s, cai(i) - 0.05, cai(i) + 0.25)), 0) / n : 0.25 * pr(s, 0.1, 0.5), salto = tranco2(s - fim), t = noTempo(p);
  const respira = Math.sin(2.1 * (s - fim)) * pr(s, fim + 0.6, fim + 1.4), w = k.w * (0.55 + 0.4 * (n ? f : 1)) * mola(s + 0.06, 10, 14) * (1 + 0.06 * salto + 0.008 * respira), h = w * 0.75, pe = k.pe - 34 * u * salto - 5 * u * respira;
  const corpo = corpoDe(c.texto!, pilha, b.w * 0.96, 104 * u), larg = 400 * u;
  return (
    <>
      <Pasta id={`${id}p`} x={k.x} pe={pe} w={w} h={h} cheia={f} brilho={pr(s, fim, fim + 0.35) * (0.8 + 0.14 * respira)} tintas={tintas} simbolo={logo ? undefined : simbolo}>
        <Boca itens={itens} caiu={i => s - cai(i) + 0.05} w={w} h={h} sobe={f + 0.06 * salto} tintas={tintas} pilha={pilha} {...t} />
        {itens.map((it, i) => {
          const x = pr(s, cai(i) - 0.42, cai(i));
          if (x <= 0 || x >= 1) return null;
          const lado = i % 2 ? 1 : -1, X = vai(lado * q.w * (0.35 + 0.2 * acaso(i, 2)), 0, sai(x)), Y = vai(-h - q.h * (0.18 + 0.22 * acaso(i, 3)), -h * 0.5, entra(x));
          return <Em key={i} x={X} y={Y} w={larg} h={larg * 0.58} z={10 + i} t={`scale(${vai(1, 0.35, entra(x)).toFixed(3)}) rotate(${(lado * 22 * (1 - x)).toFixed(2)}deg)`}><Placa item={it} n={i} w={larg} h={larg * 0.58} {...t} parado tintas={tintas} pilha={pilha} /></Em>;
        })}
      </Pasta>
      {logo && <Em x={k.x} y={pe - h * 0.42} w={w * 0.42} h={h * 0.4} z={5} o={pr(s, 0.1, 0.3)}><img src={logo} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /></Em>}
      <Em x={k.x} y={k.pe + 62 * u} w={b.w} o={1}>
        <Cai texto={c.texto!} s={s} em={Math.min(0.5, fim)} de={corpo * 0.5} style={{ whiteSpace: "nowrap", fontFamily: pilha, fontWeight: 800, fontSize: corpo, lineHeight: 1, letterSpacing: -corpo * 0.03, color: tintas.tinta }} />
        {c.linha && <Cai texto={c.linha} s={s} em={fim + 0.15} passo={0.04} de={22 * u} style={{ marginTop: 20 * u, whiteSpace: "nowrap", fontFamily: pilha, fontWeight: 600, fontSize: corpoDe(c.linha, pilha, b.w * 0.94, 46 * u), lineHeight: 1.15, color: tintas.cor }} />}
      </Em>
    </>
  );
};

export const DESENHO: Record<Cena["jeito"], P> = { enche: Enche, pastas: Pastas, confere: Confere, mural: Mural, folhas: Folhas, compara: Compara, assina: Assina };

