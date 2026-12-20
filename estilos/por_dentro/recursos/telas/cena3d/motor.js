/*
 * O motor da tela cena3d: toca o que montar(THREE, kit) devolve com o palco do estúdio e desenha por cima os rótulos
 * com fio, o painel (barra, relógio, pílula, velocidade) e a legenda das falas. É o mesmo arquivo na estação (a tela
 * cena3d) e na página de teste. Tudo é calculado a partir do segundo: o mesmo segundo dá o mesmo quadro.
 */
import * as THREE from 'three';
import kit from './estudio.js';
import { criarPalco } from './palco.js';
import { lugar } from './lugar.js';
import { fumaca } from './fumaca.js';
import { montagem } from './montagem.js';
import { ModeloPendente, fazerModelo, fazerTextura } from './modelo.js';
import { desenho } from './desenho/index.js';

/* tamanhos em --u (1% da largura): o menor texto fica em 2,6 % (28 px num Reels de 1080), o mínimo legível da estação */
const CSS = `.stage{--u:4px;position:relative;overflow:hidden;background:#000}
.stage > *{position:absolute;inset:0}
.stage .gl,.stage .vel,.stage .fus{width:100%;height:100%;display:block}
.stage .fios,.stage .rots,.stage .painel,.stage .fus{pointer-events:none}
.stage .fios,.stage .rots,.stage .painel,.stage .leg{z-index:2}
.stage.so3d .fios,.stage.so3d .rots,.stage.so3d .painel,.stage.so3d .leg{visibility:hidden}
.rot{position:absolute;left:0;top:0;white-space:nowrap;font-family:Montserrat,"Arial Black",system-ui,sans-serif;padding-bottom:calc(var(--u)*0.7);opacity:0}
.rot.abaixo{padding-bottom:0;padding-top:calc(var(--u)*0.7)}
.rot.esq{text-align:right}
.rot b{display:block;font-weight:900;font-size:calc(var(--u)*4.6);line-height:1.05;text-shadow:0 1px 3px rgba(0,0,0,.6);-webkit-text-stroke:calc(var(--u)*0.34) rgba(8,6,14,.82);paint-order:stroke fill}
.rot span{display:block;font-weight:600;font-size:calc(var(--u)*2.6);letter-spacing:.06em;text-transform:uppercase;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7);-webkit-text-stroke:calc(var(--u)*0.22) rgba(8,6,14,.82);paint-order:stroke fill}
.painel{font-family:Montserrat,"Arial Black",system-ui,sans-serif;color:#fff}
.pcol{position:absolute;left:calc(var(--u)*5);top:calc(var(--u)*6);display:flex;flex-direction:column;gap:calc(var(--u)*1.4);width:calc(var(--u)*46)}
.pbar{display:flex;align-items:center;gap:calc(var(--u)*2);padding:calc(var(--u)*1.6) calc(var(--u)*2.2);border-radius:calc(var(--u)*2);background:rgba(12,9,24,.74);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.pbar span{font-weight:900;font-size:calc(var(--u)*2.9);letter-spacing:.06em;white-space:nowrap}
.pbar .trk{flex:1;height:calc(var(--u)*2);border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
.pbar .fil{height:100%;width:0;border-radius:99px}
.prel{position:absolute;right:calc(var(--u)*5);top:calc(var(--u)*6);display:flex;flex-direction:column;gap:calc(var(--u)*1.4);align-items:flex-end}
.prelo{padding:calc(var(--u)*1.4) calc(var(--u)*2.6);border-radius:calc(var(--u)*2);background:rgba(10,6,12,.74);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);text-align:right}
.prelo b{display:block;font-weight:900;font-size:calc(var(--u)*5);line-height:1;color:#ffd43b}
.prelo span{display:block;font-weight:800;font-size:calc(var(--u)*2.6);letter-spacing:.08em;text-transform:uppercase;opacity:.9}
.ppil{position:absolute;right:calc(var(--u)*5);top:44%;display:flex;flex-direction:column;gap:calc(var(--u)*1.2);align-items:flex-end}
.ppl{font-weight:800;font-size:calc(var(--u)*3);padding:calc(var(--u)*0.8) calc(var(--u)*2);border-radius:99px;background:#fff;color:#1a1424;white-space:nowrap}
.ppl.v{background:#e3262e;color:#fff}
.ptopo{position:absolute;left:0;right:0;top:8%;display:flex;flex-direction:column;gap:calc(var(--u)*1.4);align-items:center}
.pmeio{position:absolute;left:0;right:0;top:30%;display:flex;flex-direction:column;gap:calc(var(--u)*1.2);align-items:center}
.pct,.pmeio .ppl{font-weight:800;font-size:calc(var(--u)*3.2);letter-spacing:.04em;text-transform:uppercase;padding:calc(var(--u)*0.9) calc(var(--u)*2.6);border-radius:99px;background:#fff;color:#000;white-space:nowrap;box-shadow:0 calc(var(--u)*0.4) 0 rgba(0,0,0,.5)}
.pmeio .ppl.v{background:#e3262e;color:#fff}
.stage .leg{position:absolute;inset:auto 0 auto 0;top:63%;text-align:center;font-family:Montserrat,"Arial Black",system-ui,sans-serif;font-weight:800;font-size:calc(var(--u)*6.4);color:#fff;-webkit-text-stroke:calc(var(--u)*0.55) rgba(0,0,0,.85);paint-order:stroke fill;pointer-events:none;opacity:0}
.stage .leg.key{color:#ffd43b}
.stage .erro{z-index:3;inset:auto 0 0 0;padding:14px;font-size:13px;background:rgba(80,10,20,.9);color:#fff;font-family:system-ui}
`;
function estilo() { if (typeof document === 'undefined' || document.getElementById('cena3d-estilo')) return; const s = document.createElement('style'); s.id = 'cena3d-estilo'; s.textContent = CSS; document.head.appendChild(s); }

export function criarPlayer(stage, opts = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  estilo(); stage.classList.add('stage');
  stage.innerHTML = '<canvas class="gl"></canvas><canvas class="fus"></canvas><canvas class="vel"></canvas><svg class="fios"></svg><div class="rots"></div><div class="painel"><div class="pcol"></div><div class="prel"></div><div class="ppil"></div><div class="ptopo"></div><div class="pmeio"></div></div><div class="leg"></div><div class="erro" hidden></div>';
  const glc = stage.querySelector('.gl'), fus = stage.querySelector('.fus'), vel = stage.querySelector('.vel'), svg = stage.querySelector('.fios'), rots = stage.querySelector('.rots');
  const pcol = stage.querySelector('.pcol'), prel = stage.querySelector('.prel'), ppil = stage.querySelector('.ppil'), ptopo = stage.querySelector('.ptopo'), pmeio = stage.querySelector('.pmeio'), leg = stage.querySelector('.leg'), erroEl = stage.querySelector('.erro');
  let palco = null, W = 1, H = 1, U = 4, obra = null, dur = 1;
  try { palco = criarPalco(glc, { pixelRatio: opts.pixelRatio || Math.min(window.devicePixelRatio || 1, 2), preservar: !!opts.preservar }); }
  catch (e) { mostrarErro('Este navegador não abriu o 3D (WebGL).'); }
  const tmp = new THREE.Vector3();
  function mostrarErro(m) { erroEl.hidden = false; erroEl.textContent = m; }
  // a faixa de um quadro que quebrou é só daquele quadro: o render de cada aba desenha muitos quadros seguidos, e a
  // faixa que ficava ligada saiu em todo quadro depois do que quebrou (a prova paga de 12-10: um quadro aos 35,9 s, a
  // faixa piscando até 40,7 s). A de montar (`falha`) fica.
  let erroDoQuadro = false;
  // o kit desta cena: o do estúdio mais `kit.modelo` e `kit.textura` (modelo.js), que abrem um .glb e uma imagem de public/ do projeto
  // e `kit.desenho` (desenho/index.js): o lugar, os personagens e a câmera do estilo Desenho animado
  const kitDaCena = { ...kit, lugar, fumaca, montagem, desenho, modelo: fazerModelo(opts.endereco, kit), textura: fazerTextura(opts.endereco) };
  // a vistoria de um objeto gerado: 5 planos de 1 s (frente, traseira, um lado, o outro, de cima), claros e sem parede,
  // para olhar ao lado das fotos de onde ele saiu. `frame --segundos 0.5,1.5,2.5,3.5,4.5` dá os cinco numa folha
  kitDaCena.modelo.vistoria = (arquivo, op = {}) => {
    const cena = kit.estudio(new THREE.Scene(), { fundo: ['#5b6068', '#22252b'], luz: 'estudio', ambiente: 1.3, brilho: 0.05, limiar: 1.6, vinheta: 0.15 });
    lugar(cena, { chao: 0x4a4e55, facho: false });
    const objeto = kitDaCena.modelo(arquivo, op); cena.add(objeto);
    const d = objeto.userData.modelo.dim, maior = Math.max(d.largura, d.altura, d.comprimento), alvo = [0, d.altura * 0.5, 0];
    const cam = kit.camera.nova(30), longe = maior * 2.6, alto = d.altura * 0.35;
    const vistas = [['FRENTE', 0], ['TRASEIRA', Math.PI], ['LADO DIREITO', Math.PI / 2], ['LADO ESQUERDO', -Math.PI / 2], ['DE CIMA', 0]];
    return { duracao: vistas.length, planos: vistas.map(([nome, a], i) => ({
      de: i, ate: i + 1, cena, camera: cam,
      atualizar() { if (i === 4) { cam.position.set(0, maior * 3.2, 0.001); cam.lookAt(0, 0, 0); } else kit.camera.orbitar(cam, alvo, Math.abs(Math.sin(a)) > 0.5 ? longe * 1.65 : longe, alto, a, a, 0); },
      painel: [{ tipo: 'pilula', lugar: 'centro', texto: nome, de: i, ate: i + 1 }]
    })) };
  };
  let vez = 0, falta = null, falha = null, espera = Promise.resolve();
  /** Monta a cena. Se ela pede um modelo ou uma imagem que ainda não chegou, abre o arquivo e monta de novo (uma volta por arquivo):
      `pronto()` resolve quando a cena está montada de vez, `pendente()` diz se ainda falta, `erro()` o que quebrou. */
  function carregar(codigo) {
    const minha = ++vez; const r = montarCena(codigo);
    if (falta) espera = (async () => {
      while (falta && minha === vez) { const f = falta; await f.abrir(f.arquivo, f.endereco); if (minha !== vez) return; montarCena(codigo); }
      if (minha === vez && opts.sujo) opts.sujo();
    })();
    else espera = Promise.resolve();
    return r;
  }
  function montarCena(codigo) {
    falta = null; falha = null;
    erroEl.hidden = true; obra = null; rots.innerHTML = ''; svg.innerHTML = ''; pcol.innerHTML = ''; prel.innerHTML = ''; ppil.innerHTML = ''; ptopo.innerHTML = ''; pmeio.innerHTML = '';
    if (!palco) return null;
    try { obra = typeof codigo === 'function' ? codigo(THREE, kitDaCena) : new Function('THREE', 'kit', codigo + '\nreturn montar(THREE, kit);')(THREE, kitDaCena); }
    catch (e) {
      if (e instanceof ModeloPendente) { falta = { arquivo: e.arquivo, endereco: e.endereco, abrir: e.abrir }; return null; }
      falha = 'O código quebrou ao montar: ' + e.message; mostrarErro(falha); return null;
    }
    dur = obra.duracao || obra.planos[obra.planos.length - 1].ate;
    palco.medir(obra);
    obra.planos.forEach(p => {
      p._rots = (p.rotulos || []).map(r => {
        const el = document.createElement('div'); el.className = 'rot'; el.innerHTML = '<b></b><span></span>';
        el.querySelector('b').textContent = r.titulo || ''; el.querySelector('b').style.color = r.cor || '#ffffff'; el.querySelector('span').textContent = r.sub || ''; rots.appendChild(el);
        const line = document.createElementNS(NS, 'polyline'); line.setAttribute('fill', 'none'); line.setAttribute('stroke', r.cor || '#ffffff'); line.setAttribute('pathLength', '1'); line.setAttribute('stroke-dasharray', '1');
        const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('fill', r.cor || '#ffffff'); svg.appendChild(line); svg.appendChild(dot);
        return { r, el, line, dot };
      });
      p._pain = (p.painel || []).map(pn => {
        const el = document.createElement('div');
        if (pn.tipo === 'barra') { el.className = 'pbar'; el.innerHTML = '<span></span><div class="trk"><div class="fil"></div></div>'; el.querySelector('span').textContent = pn.nome || ''; pcol.appendChild(el); }
        else if (pn.tipo === 'relogio') { el.className = 'prelo'; el.innerHTML = '<b></b><span></span>'; el.querySelector('b').textContent = pn.texto || ''; el.querySelector('span').textContent = pn.sub || ''; prel.appendChild(el); }
        // a pílula: à direita com o ponto (como sempre) ou, com `lugar: 'centro'`, no meio em cima do objeto (o nome da
        // peça); `cor: 'vermelha'` = o problema. O contador: a pílula do alto que conta ("PEÇAS 3/7")
        else if (pn.tipo === 'pilula') { const meio = pn.lugar === 'centro'; el.className = 'ppl' + (pn.cor === 'vermelha' ? ' v' : ''); el.textContent = (meio ? '' : '• ') + (pn.texto || ''); (meio ? pmeio : ppil).appendChild(el); }
        else if (pn.tipo === 'contador') { el.className = 'pct'; ptopo.appendChild(el); }
        el.style.display = 'none'; return { pn, el };
      });
    });
    return obra;
  }
  const planoEm = t => { if (!obra) return null; for (const p of obra.planos) if (t >= p.de && t < p.ate) return p; return obra.planos[obra.planos.length - 1]; };
  /* A passagem entre dois planos (`passagem` no plano que ENTRA; sem ela, o corte seco de sempre):
     - 'fusao': os dois planos se misturam por 0,2 s (6 quadros) a partir do começo do novo; o que sai continua andando;
     - 'clarao': um clarão branco no corte (sobe em 2 quadros, apaga em 0,25 s);
     - { tipo: 'fusao', dura: s }: a fusão mais longa (uma passagem de tempo, até 1 s). */
  const PASSAGEM = { fusao: 0.2, clarao: 0.25 };
  function passagemEm(t) {
    if (!obra) return null;
    const ps = obra.planos;
    for (let i = 1; i < ps.length; i++) {
      const q = ps[i], pg = q.passagem; if (!pg) continue;
      const tipo = typeof pg === 'string' ? pg : pg.tipo, dura = Math.min(1, (typeof pg === 'object' && pg.dura) || PASSAGEM[tipo] || 0.2);
      if (tipo === 'fusao' && t >= q.de && t < q.de + dura) return { tipo, k: (t - q.de) / dura, antes: ps[i - 1] };
      if (tipo === 'clarao' && t >= q.de - 2 / 30 && t < q.de + dura) return { tipo, k: t < q.de ? (t - (q.de - 2 / 30)) / (2 / 30) : (1 - (t - q.de) / dura) ** 2 };
    }
    return null;
  }
  /** O plano que sai, desenhado no segundo `t` e guardado como imagem por cima do novo (a fusão). */
  function fundir(pg, t) {
    const x = fus.getContext('2d'); x.clearRect(0, 0, fus.width, fus.height);
    if (!pg) { fus.style.display = 'none'; return false; }
    fus.style.display = '';
    if (pg.tipo === 'clarao') { x.globalAlpha = Math.max(0, Math.min(1, pg.k)); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, fus.width, fus.height); x.globalAlpha = 1; return true; }
    const a = pg.antes; a.camera.aspect = W / H; a.camera.updateProjectionMatrix(); a.atualizar(t, t - a.de); palco.desenhar(a.cena, a.camera, t);
    x.globalAlpha = 1 - (pg.k * pg.k * (3 - 2 * pg.k)); x.drawImage(glc, 0, 0, fus.width, fus.height); x.globalAlpha = 1;
    return true;
  }
  function projetar(a, cam) { if (a && a.isObject3D) a.getWorldPosition(tmp); else if (a && a.isVector3) tmp.copy(a); else return null; tmp.project(cam); if (tmp.z > 1 || !isFinite(tmp.x)) return null; return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; }
  function velocidade(t, on) {
    const x = vel.getContext('2d'); x.clearRect(0, 0, vel.width, vel.height); if (!on) return;
    const w = vel.width, h = vel.height, cx = w / 2, cy = h * 0.45, D = Math.hypot(w, h) / 2; x.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const ang = i * 2.39996, base = (i * 0.618) % 1, r0 = (0.42 + ((base + t * 1.4) % 1) * 0.55) * D, len = (0.08 + (i % 5) * 0.03) * D;
      x.strokeStyle = 'rgba(255,235,240,0.7)'; x.lineWidth = (1.5 + (i % 3)) * w / 540; x.beginPath(); x.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); x.lineTo(cx + Math.cos(ang) * (r0 + len), cy + Math.sin(ang) * (r0 + len)); x.stroke(); }
  }
  const LADOS = [[1, -1], [-1, -1], [1, 1], [-1, 1]];
  /** Os quatro lugares de um rótulo em volta da âncora (acima à direita, acima à esquerda, abaixo à direita, abaixo à
   *  esquerda), cada um com quanto dele sai do quadro. */
  function ladosDe(pos, lw, lh) {
    const mx = 3 * U, topo = 20 * U, pe = H - 40 * U;
    return LADOS.map(([sx, sy]) => {
      const x = sx > 0 ? pos[0] + 9 * U : pos[0] - 9 * U - lw, y = sy < 0 ? pos[1] - 15 * U : pos[1] + 15 * U;
      const sobra = Math.max(0, mx - x) + Math.max(0, x + lw - (W - mx)) + (sy < 0 ? Math.max(0, topo - (y - lh)) : Math.max(0, y + lh - pe));
      return { sx, sy, x, y, sobra };
    });
  }
  /** O lado de um rótulo para o tempo TODO dele no plano: a cena é tocada em 16 instantes desse tempo (só o
   *  `atualizar` e a câmera, nada é desenhado) e ganha o lado que menos sai do quadro na soma. Depende só da cena e do
   *  tamanho do quadro, nunca do quadro em que foi pedido: o render salta no tempo e dá sempre o mesmo lado. Feito uma
   *  vez por rótulo e por tamanho; quem chama toca o `atualizar` do quadro certo logo depois. */
  function ladoDoRotulo(p, R, lw, lh) {
    const chave = W + 'x' + H + ':' + lw + 'x' + lh;
    if (R.lado && R.lado.chave === chave) return R.lado.i;
    const de = Math.max(R.r.de, p.de), ate = Math.min(R.r.ate, p.ate), somas = [0, 0, 0, 0], N = 16;
    for (let k = 0; k < N; k++) {
      const ts = de + (ate - de) * (k + 0.5) / N;
      try { p.atualizar(ts, ts - p.de); p.camera.updateMatrixWorld(); } catch (e) { continue; }
      const pr = projetar(R.r.ancora, p.camera);
      if (!pr || pr[0] < 0 || pr[0] > W || pr[1] < 0 || pr[1] > H) continue;
      ladosDe(pr, lw, lh).forEach((o, i) => { somas[i] += o.sobra; });
    }
    let i = 0; for (let k = 1; k < 4; k++) if (somas[k] < somas[i] - 0.5) i = k;
    R.lado = { chave, i };
    return i;
  }
  function desenhar(t) {
    if (!obra || !palco) return;
    const p = planoEm(t);
    // o lado de cada rótulo do plano, ANTES de tocar o quadro (a escolha mexe a cena no tempo; o `atualizar` abaixo a
    // põe de volta no segundo certo)
    try { p.camera.aspect = W / H; p.camera.updateProjectionMatrix(); for (const R of p._rots) ladoDoRotulo(p, R, R.el.offsetWidth, R.el.offsetHeight); } catch (e) {}
    try {
      const pg = passagemEm(t);
      if (pg && pg.tipo === 'fusao') fundir(pg, t);
      p.camera.aspect = W / H; p.camera.updateProjectionMatrix(); p.atualizar(t, t - p.de); palco.desenhar(p.cena, p.camera, t);
      if (!pg || pg.tipo !== 'fusao') fundir(pg, t);
    }
    catch (e) { mostrarErro('Quebrou no segundo ' + t.toFixed(1) + ': ' + e.message); erroDoQuadro = true; return; }
    if (erroDoQuadro) { erroDoQuadro = false; if (!falha) erroEl.hidden = true; }
    let veloz = false;
    for (const q of obra.planos) {
      const ativo = q === p;
      for (const R of q._rots) {
        const on = ativo && t >= R.r.de && t < R.r.ate, proj = on ? projetar(R.r.ancora, p.camera) : null;
        // a coisa saiu do quadro: o rótulo não aponta para o nada
        const pos = proj && proj[0] >= 0 && proj[0] <= W && proj[1] >= 0 && proj[1] <= H ? proj : null;
        if (!pos) { R.el.style.opacity = 0; R.line.style.display = 'none'; R.dot.style.display = 'none'; continue; }
        // o rótulo vai para o lado em que cabe (acima à direita, acima à esquerda, abaixo à direita, abaixo à esquerda) e
        // o fio chega pela borda de perto: acima, pelo pé (a linha corre embaixo do texto); abaixo, pelo alto. Nunca
        // atravessa as letras (empurrado só para dentro do quadro, o fio cortava o título: "INTESTINO DE GADO")
        // O LADO é um só enquanto o rótulo está na tela (2026-11-24, o dono: "um flickering absurdo nas letras"): escolhido
        // quadro a quadro, um rótulo largo preso a uma coisa que anda (o carro girando) pulava da direita para a
        // esquerda e de volta a cada passo da âncora. `ladoDoRotulo` soma a sobra de cada lado no tempo todo do rótulo
        // e fica com o que menos sai do quadro; a posição segue a âncora, sem pular.
        const lw = R.el.offsetWidth, lh = R.el.offsetHeight, mx = 3 * U, topo = 20 * U, pe = H - 40 * U;
        const L = ladosDe(pos, lw, lh)[ladoDoRotulo(p, R, lw, lh)];
        const lx = Math.max(mx, Math.min(W - lw - mx, L.x)), ly = L.sy < 0 ? Math.max(topo + lh, Math.min(pe, L.y)) : Math.max(topo, Math.min(pe - lh, L.y));
        const perto = L.sx > 0 ? lx : lx + lw, longe = L.sx > 0 ? lx + lw : lx;
        R.el.classList.toggle('abaixo', L.sy > 0); R.el.classList.toggle('esq', L.sx < 0);
        const pl = Math.min(1, (t - R.r.de) / 0.35), pt = Math.max(0, Math.min(1, (t - R.r.de - 0.2) / 0.25));
        R.line.style.display = ''; R.dot.style.display = '';
        R.line.setAttribute('points', pos[0] + ',' + pos[1] + ' ' + perto + ',' + ly + ' ' + longe + ',' + ly);
        R.line.setAttribute('stroke-width', Math.max(1, U * 0.3)); R.line.setAttribute('stroke-dashoffset', 1 - pl);
        R.dot.setAttribute('cx', pos[0]); R.dot.setAttribute('cy', pos[1]); R.dot.setAttribute('r', U * 0.7);
        R.el.style.transform = 'translate(' + lx + 'px,' + ly + 'px)' + (L.sy < 0 ? ' translateY(-100%)' : ''); R.el.style.opacity = pt;
      }
      for (const P of q._pain) {
        const on = ativo && t >= P.pn.de && t < P.pn.ate;
        if (P.pn.tipo === 'velocidade') { if (on) veloz = true; continue; }
        P.el.style.display = on ? '' : 'none';
        if (on && P.pn.tipo === 'contador') {
          // o número vem do segundo (`valor: t => n` ou um número fixo); quando ele muda, a pílula dá um pulo de 0,25 s
          const ler = q => { try { return Math.round(typeof P.pn.valor === 'function' ? P.pn.valor(q) : P.pn.valor || 0); } catch (e) { return 0; } };
          const v = ler(t); P.el.textContent = (P.pn.nome ? P.pn.nome + ' ' : '') + v + (P.pn.total != null ? '/' + P.pn.total : '');
          P.el.style.transform = t - 0.25 >= P.pn.de && ler(t - 0.25) !== v ? 'scale(1.25)' : '';
        }
        if (on && P.pn.tipo === 'barra') { let v = 0; try { v = Math.max(0, Math.min(1, P.pn.valor(t))); } catch (e) {} const f = P.el.querySelector('.fil'); f.style.width = (v * 100) + '%'; f.style.background = P.pn.cor || '#ffd43b'; }
      }
    }
    velocidade(t, veloz);
    let cur = null; for (const w of obra.falas || []) if (w.em <= t) cur = w;
    if (cur && t - cur.em < 1.6 && (!opts.legenda || opts.legenda())) { leg.textContent = cur.palavra; leg.classList.toggle('key', !!cur.destaque); leg.style.opacity = 1; }
    else leg.style.opacity = 0;
  }
  // W×H é o tamanho do LAYOUT (o quadro do vídeo, 1080×1920), nunca o da tela: o player do editor encolhe o quadro com
  // transform: scale, e getBoundingClientRect devolve o tamanho já encolhido (11-23: o 3D saía com ~130×230 pixels
  // esticados e os rótulos encolhiam duas vezes, longe do fio). Quem chama passa o tamanho (a tela cena3d); sem ele,
  // o da caixa. A tela só decide quantos pixels desenhar: nunca mais que o teto (`opts.pixelRatio`) nem mais do que
  // ela mostra (no render, o teto; no player encolhido, o que cabe no quadro pequeno).
  const teto = opts.pixelRatio || Math.min(window.devicePixelRatio || 1, 2);
  let medida = '';
  function tamanho(w, h) {
    const lw = Math.max(1, w || stage.offsetWidth), lh = Math.max(1, h || stage.offsetHeight);
    const r = stage.getBoundingClientRect(), naTela = (r.width / lw) * (window.devicePixelRatio || 1);
    const pr = Math.max(0.1, Math.min(teto, naTela || teto)), nit = Math.max(0.1, Math.min(2, naTela || 1));
    const chave = [lw, lh, pr, nit].join();
    if (chave === medida) return;
    medida = chave; W = lw; H = lh; U = W / 100;
    stage.style.setProperty('--u', U + 'px'); if (palco) palco.tamanho(W, H, pr);
    vel.width = fus.width = Math.round(W * nit); vel.height = fus.height = Math.round(H * nit); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    if (opts.sujo) opts.sujo();
  }
  if (!opts.semObservar) new ResizeObserver(() => tamanho()).observe(stage); tamanho();
  /* A conta dos planos de uma cena do desenho (desenho/conferir.js), para o registro da tela: null numa cena sem o
     mundo do desenho. Amostra cada plano pelo `atualizar` dele: chame antes de `desenhar`, que volta o quadro ao lugar.
     Um plano que quebra num segundo que o quadro do registro não desenha também é dito. */
  function conferir() {
    if (!obra) return null;
    try { return desenho.conferirPlanos(obra); }
    catch (e) { return { linhas: [], avisos: ['a conta dos planos não rodou: ' + String((e && e.message) || e).slice(0, 300) + ' (o mesmo erro quebra o vídeo nesse segundo)'] }; }
  }
  /** (2026-12-20) Os jeitos do desenho que os planos da cena montada usam, sem repetir: 'fofinho', 'quadro' ou
      'traco_preto' (o mundo do desenho sem `jeito`). Um plano sem o mundo do desenho não entra; vazio: nenhum usa. */
  const jeitos = () => [...new Set((obra ? obra.planos : []).map(p => (p.cena && p.cena.userData && p.cena.userData.estudio) || {}).filter(e => e.acabamento === 'desenho').map(e => e.jeito || 'traco_preto'))];
  /** (2026-12-11) O plano desenhado no segundo `t` (o índice) e a passagem em curso ali: um clipe que troca um trecho
      da cena só vale dentro de um plano, fora das passagens (`imagem video --peca`). */
  /** O navegador perdeu o desenho (a placa de vídeo caiu no meio): os quadros dali em diante sairiam vazios. */
  const perdeu = () => !!palco && palco.renderer.getContext().isContextLost();
  const noSegundo = t => { const p = planoEm(t); const pg = passagemEm(t); return { indice: p && obra ? obra.planos.indexOf(p) : -1, passagem: pg ? pg.tipo : null }; };
  return { carregar, desenhar, tamanho, conferir, jeitos, noSegundo, perdeu, pronto: () => espera, pendente: () => !!falta, erro: () => falha, duracao: () => dur, temObra: () => !!obra, planos: () => (obra ? obra.planos.map(p => [p.de, p.ate]) : []) };
}
