/** Der Spiegel der Königin: Rahmen aus dem Bild des Auftraggebers, das Glas dahinter wird gemalt, damit es Risse bekommt und bersten kann. Zustand steht in `actor.fest` (`spiegel_0` bis `spiegel_7`, 7 = zerbrochen). */
import { BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { V3 } from './gl.ts';
import { ladeBild } from './intro.ts';
import type { Actor } from './stage.ts';
type P = [number, number];
const PLATZ = HB.n + 200, W = 658, H = 1036, KLEIN = .40, ROT: V3 = [1, .12, .18];
let rahmen: HTMLImageElement | null = null, saal: HTMLImageElement | null = null, laedt: Promise<void> | null = null, blatt = ''; const c = typeof document === 'undefined' ? null : document.createElement('canvas');
export const ladeSpiegel = (): Promise<void> => laedt ??= Promise.all([ladeBild(BILD.p_spiegel_rahmen!), ladeBild(BILD.p_spiegel_glas!)]).then(([b, s]) => { rahmen = b; saal = s; });
export const raeumeSpiegel = (): void => { rahmen = saal = null; laedt = null; blatt = ''; if (c) c.width = c.height = 1; };
const rnd = (i: number): number => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
/** Sechs Risse, jeder mit Sprungpunkt und Ästen. Fest gewürfelt, damit derselbe Riss immer gleich aussieht. */
const RISSE: P[][][] = ([[330, 420], [210, 690], [450, 620], [240, 280], [430, 860], [440, 300]] as P[]).map((m, i) => Array.from({ length: 6 }, (_, k) => { const w0 = k * 1.05 + rnd(i * 9 + k) * .7, L: P[] = [m]; let [x, y] = m, w = w0; for (let j = 0; j < 7; j++) { const l = 26 + 46 * rnd(i * 70 + k * 8 + j); w = w0 + (rnd(i * 50 + k * 13 + j) - .5) * .8; x += Math.cos(w) * l; y += Math.sin(w) * l; L.push([x, y]); } return L; }));
function glas(g: CanvasRenderingContext2D): void { g.beginPath(); g.moveTo(98, 992); g.lineTo(98, 212); g.lineTo(132, 208); g.quadraticCurveTo(170, 108, 328, 92); g.quadraticCurveTo(486, 108, 526, 208); g.lineTo(560, 212); g.lineTo(560, 992); g.closePath(); }
function male(st: number, t: number, ruhig: boolean): void {
  const g = c!.getContext('2d')!, m = KLEIN * c!.width / HB.w; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c!.width, c!.height); g.setTransform(m, 0, 0, m, HB.x * c!.width / HB.w - W / 2 * m, HB.y * c!.width / HB.w - H * m); if (!rahmen) return;
  const zu = st < 7; g.save(); glas(g); g.clip(); const v = g.createLinearGradient(0, 90, 0, 1000); if (zu) { v.addColorStop(0, '#1b1a26'); v.addColorStop(.45, '#3a3846'); v.addColorStop(.8, '#4a1e28'); v.addColorStop(1, '#8a101c'); } else { v.addColorStop(0, '#030205'); v.addColorStop(.7, '#12030a'); v.addColorStop(1, '#4a0610'); } g.fillStyle = v; g.fillRect(90, 80, 480, 920);
  if (zu && saal) { // Im blinden Glas steht der Saal, er wandert ein wenig, als bewegte sich der Blick. Darüber zieht ein weicher Glanz.
    const u = ruhig ? 0 : Math.sin(t * .23); g.drawImage(saal, 105 + 85 * u, 0, 480, 900, 94, 88, 470, 910); const s = 330 + (ruhig ? 0 : 210 * Math.sin(t * .31 + 1)), q = g.createLinearGradient(s - 190, 300, s + 190, 440); q.addColorStop(0, 'rgba(205,215,240,0)'); q.addColorStop(.42, 'rgba(205,215,240,.10)'); q.addColorStop(.5, 'rgba(225,232,250,.17)'); q.addColorStop(.56, 'rgba(205,215,240,.07)'); q.addColorStop(1, 'rgba(205,215,240,0)'); g.fillStyle = q; g.fillRect(90, 80, 480, 920);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 26; g.filter = 'blur(9px)'; glas(g); g.stroke(); g.filter = 'none'; }
  g.lineJoin = 'round'; for (let i = 0; i < Math.min(6, st); i++) if (zu) { for (const [f, b] of [['rgba(4,3,8,.8)', 9], ['#eef1fa', 3.4]] as const) { g.strokeStyle = f; g.lineWidth = b; for (const A of RISSE[i]!) { g.beginPath(); A.forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); } }
    const A = RISSE[i]!; for (const j of [1, 2]) { g.lineWidth = 2.2; g.beginPath(); A.forEach((L, k) => k ? g.lineTo(...L[j]!) : g.moveTo(...L[j]!)); g.closePath(); g.stroke(); } }
  // Zerbrochen: nur am Rand stecken noch Zacken
  if (!zu) for (let i = 0; i < 26; i++) { const u = i / 26, U = u * 4 % 1, s = Math.floor(u * 4), l = 50 + 120 * rnd(i), b = 46 + 30 * rnd(i + 40), [x, y, nx, ny] = s === 0 ? [98, 220 + 770 * U, 1, 0] : s === 1 ? [560, 220 + 770 * U, -1, 0] : s === 2 ? [110 + 440 * U, 992, 0, -1] : [130 + 400 * U, 92 + 110 * Math.abs(U * 2 - 1) ** 2, 0, 1]; g.fillStyle = ['#8d8fa0', '#5c5d6e', '#b9bccb'][i % 3]!; g.strokeStyle = '#f2f4fc'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - ny * b, y - nx * b); g.lineTo(x + nx * l + (rnd(i + 9) - .5) * 60 * ny, y + ny * l + (rnd(i + 9) - .5) * 60 * nx); g.lineTo(x + ny * b, y + nx * b); g.closePath(); g.fill(); g.stroke(); }
  g.restore(); g.imageSmoothingQuality = 'high'; g.drawImage(rahmen, 0, 0);
}
export const spiegelbild: NonNullable<Actor['zeichner']> = (st, a, x, y, sy, o, die, born) => {
  if (!c) return; const n = Number(a.fest.split('_')[1] ?? 0), S = Math.max(.6, 1.4 * st.r.quality), b = `${n}|${Math.floor(st.t * 8)}|${S}`; if (b !== blatt) { blatt = b; const w = Math.round(HB.w * S), h = Math.round(HB.h * S); if (c.width !== w) { c.width = w; c.height = h; } male(n, st.t, st.calm); st.r.heroPic(PLATZ, c); }
  const k = (1 - die) * born, off = n === 7, m = a.scale; st.r.add.glow(x, y - 210 * m, 210, ROT, (off ? .20 : .10 + .012 * n) * k, .5); st.r.lights.push({ x: x - 40, y: y - 160, r: 380, s: (off ? .5 : .22) * k, c: ROT });
  st.r.sprites.push({ atlas: 'hero', f: String(PLATZ), x, y, z: sy, rot: o.rot * .5, sq: o.sq, scale: m, flip: 1, al: a.al * born, hi: Math.max(o.hi, .3), wh: o.wh * .6, die, tint: o.tint, rim: [.12, .015, .02], left: false, ghost: 0, aura: off ? .22 : .07, auraM: [.62, .20, .78, .02, .10, .03, .05, .12, .09] });
};
