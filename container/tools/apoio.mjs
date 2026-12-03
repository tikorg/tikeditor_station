// apoio <arquivo> <nome> [--de 0] [--ate 6] [--formato youtube|reels|feed|quadrado] [--x 0.5] [--y 0.5] [--zoom 1]
//
// A support picture for a piece of the order's project (WP4, 2026-11-11: it was the video template's
// `apoio.mjs`; now a tool of the station, so no order needs a template's script): a stretch of a file of
// the bank (entrada/banco/…), of the Galeria (entrada/galeria/…) or of the customer, cut ONCE here, light,
// in the window of the format of the video it goes into:
//   video → midias/<nome>.mp4 (30 frames/s, no sound)
//   photo → midias/<nome>.jpg
// --de/--ate: the seconds of the FILE that stay (a video; the first 8 by default). Cut ~1.5× the time the
//   picture stays on screen. --formato: the piece's (default: youtube). --x/--y: the middle of the window,
//   0..1 of the picture (0 = left/top edge, 1 = right/bottom). --zoom: times, 1 or more (closer).
// A file with black bars (a film inside 16:9, a phone video with bands) is cut from its picture, never
// from the bars.
//
// It puts NOTHING in the project: it prints the two lines that do (the media, and it over the video),
// with the credit when the file's licence asks for it (<arquivo>.licenca.json, written by `banco pegar`).
// Run from the order's folder (/work): `midias/` is where what the agent makes is kept between orders.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";

const argv = process.argv.slice(2);
const [source, nome] = argv.filter((a, i) => !a.startsWith("--") && !argv[i - 1]?.startsWith("--"));
const txt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : fallback;
};
const opt = (name, fallback) => Number(txt(name, fallback));
const FORMATOS = { youtube: [1920, 1080], reels: [1080, 1920], feed: [1080, 1350], quadrado: [1080, 1080] };
const formato = txt("formato", "youtube");
const USO = "apoio <arquivo> <nome> [--de 0] [--ate 6] (segundos DO ARQUIVO) [--formato youtube|reels|feed|quadrado] [--x 0.5] [--y 0.5] (o meio da janela: 0 a 1 da imagem) [--zoom 1] (vezes)";
if (!source || !nome) {
  console.error(`uso: ${USO}\nex.: apoio entrada/banco/px_123.mp4 h1-balcao --de 2 --ate 8 --formato reels`);
  process.exit(2);
}
if (!fs.existsSync(source)) {
  console.error(`apoio: não achei ${source} (um arquivo do banco, da Galeria ou do cliente, nesta pasta)`);
  process.exit(2);
}
if (!FORMATOS[formato]) {
  console.error(`apoio: --formato "${formato}": ${Object.keys(FORMATOS).join(", ")} (o formato da peça em que a imagem entra)`);
  process.exit(2);
}
for (const [flag, min, max, oQue] of [["x", 0, 1, "o meio da janela, de 0 (borda esquerda) a 1 (direita)"], ["y", 0, 1, "o meio da janela, de 0 (topo) a 1 (base)"], ["zoom", 1, 8, "vezes: 1 = a janela inteira, 2 = duas vezes mais perto"]]) {
  const dado = txt(flag);
  if (dado !== undefined && !(Number(dado) >= min && Number(dado) <= max)) {
    console.error(`apoio: --${flag} ${dado}: ${oQue}`);
    process.exit(2);
  }
}
if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(nome)) {
  console.error(`apoio: nome "${nome}": só letras minúsculas, números e hífen (ex.: h1-balcao); é o id da mídia no projeto`);
  process.exit(2);
}
const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", source]).toString());
const FW = probe.streams?.[0]?.width;
const FH = probe.streams?.[0]?.height;
if (!FW || !FH) {
  console.error(`apoio: ${source} não tem imagem (um vídeo ou uma foto)`);
  process.exit(2);
}
const foto = /\.(jpe?g|png|webp)$/i.test(source);
const total = Number(probe.format?.duration ?? 0);
const de = opt("de", 0);
const ate = opt("ate", foto ? 0 : Math.min(total || 8, de + 8));
const fx = opt("x", 0.5);
const fy = opt("y", 0.5);
const zoom = Math.max(1, opt("zoom", 1));
if (!foto && !(ate > de)) {
  console.error(`apoio: --ate (${ate}) tem que vir depois de --de (${de}); são segundos do arquivo, que tem ${total.toFixed(1)} s`);
  process.exit(2);
}
fs.mkdirSync("midias", { recursive: true });
const input = foto ? ["-i", source] : ["-ss", String(de), "-i", source, ...(ate > de ? ["-t", (ate - de).toFixed(3)] : [])];

// The picture inside the file (2026-11-05: px_47743 and px_34855 put a black band on 7 of 15 bench
// Documentários): bars = near-black on both sides of the same axis, the same size (2% of the side or
// more, within 2%), over the seconds kept; the picture left keeps 60% of each side.
const picture = () => {
  const report = spawnSync("ffmpeg", ["-nostdin", "-hide_banner", ...input, "-vf", `${foto ? "" : "fps=2,"}cropdetect=limit=24:round=2:reset=0:skip=0`, "-f", "null", "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stderr ?? "";
  const found = [...report.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].pop();
  if (!found) return null;
  const [w, h, x, y] = found.slice(1).map(Number);
  if (w > FW || h > FH || w < FW * 0.6 || h < FH * 0.6) return null;
  const bars = (a, b, side) => Math.min(a, b) >= side * 0.02 && Math.abs(a - b) <= side * 0.02;
  const tb = bars(y, FH - y - h, FH);
  const lr = bars(x, FW - x - w, FW);
  if (!tb && !lr) return null;
  return { w: lr ? w : FW, h: tb ? h : FH, x: lr ? x : 0, y: tb ? y : 0 };
};
const pic = picture();
const W = pic?.w ?? FW;
const H = pic?.h ?? FH;
const pre = pic ? `crop=${W}:${H}:${pic.x}:${pic.y},` : "";

// the largest window of the format's shape, tightened by zoom, centred at (fx, fy), inside the picture
const [ow, oh] = FORMATOS[formato];
const ch = Math.min(H, (W * oh) / ow) / zoom;
const cw = (ch * ow) / oh;
const x = Math.min(Math.max(fx * W - cw / 2, 0), W - cw);
const y = Math.min(Math.max(fy * H - ch / 2, 0), H - ch);
const escala = oh / ch;
const vf = `${pre}crop=${Math.floor(cw / 2) * 2}:${Math.floor(ch / 2) * 2}:${Math.floor(x)}:${Math.floor(y)},scale=${ow}:${oh}:flags=lanczos,setsar=1`;
const out = `midias/${nome}.${foto ? "jpg" : "mp4"}`;
execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-y", ...input, "-vf", foto ? vf : `${vf},fps=30`, ...(foto ? ["-frames:v", "1", "-q:v", "2"] : ["-an", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]), out], { stdio: "inherit" });
const segundos = foto ? null : Number(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]).toString().trim()).toFixed(2));

const licence = source.replace(/\.[a-z0-9]+$/i, "") + ".licenca.json";
const lic = fs.existsSync(licence) ? JSON.parse(fs.readFileSync(licence, "utf8")) : null;
const credito = lic?.creditoNaTela ?? null;

// (2026-11-18, owner: "ta repetindo bastante as mesmas imagens") which bank file each media of this order
// came from, kept beside them: the same file cut into a second scene is said, never refused
const DE_ONDE = "midias/.banco.json";
let deOnde = {};
try {
  deOnde = JSON.parse(fs.readFileSync(DE_ONDE, "utf8")) ?? {};
} catch {}
const doBanco = typeof lic?.id === "string" && /^[a-z]+_[A-Za-z0-9]+$/.test(lic.id) ? lic.id : null;
const existe = m => fs.existsSync(`midias/${m}.mp4`) || fs.existsSync(`midias/${m}.jpg`);
const outras = doBanco ? Object.keys(deOnde).filter(m => m !== nome && deOnde[m] === doBanco && existe(m)) : [];
if (doBanco) {
  deOnde[nome] = doBanco;
  fs.writeFileSync(DE_ONDE, JSON.stringify(deOnde, null, 2) + "\n");
}

console.log(`${out}  ${foto ? "foto" : `${segundos} s`} · ${ow}×${oh} (${formato}) · de ${FW}×${FH}${pic ? ` (tarja preta do arquivo fora: imagem ${W}×${H})` : ""}${escala > 1.35 ? `  AMPLIADO ×${escala.toFixed(2)}: vai sair mole; use um arquivo maior` : ""}`);
console.log(`\nNo projeto:`);
console.log(`  projeto midia por ${out} --id ${nome} --nome "${nome}"`);
console.log(`  projeto sobre por --midia ${nome} --em <t> --ate <t>${credito ? ` --credito ${JSON.stringify(credito)}` : ""}   (segundos do vídeo, ou fala:"…"${segundos ? `; ela tem ${segundos} s: fique dentro disso` : ""})`);
if (credito) console.log(`(a licença pede o crédito na tela: o --credito acima põe enquanto a imagem aparece)`);
if (outras.length) console.log(`\nO mesmo arquivo do banco (${doBanco}) já virou ${outras.length === 1 ? "a mídia" : "as mídias"} ${outras.join(", ")} deste pedido: o mesmo arquivo em duas cenas se nota (a mesma pessoa, a mesma sala). Prefira outro do banco; se for de propósito, siga.`);
