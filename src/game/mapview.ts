/** Die Map: schwarze Landschaft, auf der Wege und Ereignisfelder in ihrem eigenen Stil liegen. */
import { ENEMIES, TROOPS } from '../core/data.ts';
import type { EnemyId } from '../core/data.ts';
import { paths } from '../core/run.ts';
import type { MapNode, Run } from '../core/run.ts';
import { BILD } from './assets.ts';
import type { Licht, Ort, Orte } from './orte.ts';

type P = [number, number]; type Ctx = CanvasRenderingContext2D;
const START: P = [150, 500], WARM = [1, .62, .26] as const;
/** Bildausschnitt für das Feld eines Ereignisses: Mitte und Kantenlänge im 1920er-Bild. */
export const STILE: Record<string, { ort: Ort; cut: [number, number, number]; c: readonly [number, number, number]; hex: string }> = {
  brunnen: { ort: 'brunnen', cut: [668, 690, 330], c: [.30, .62, 1], hex: '#ffd884' }, riesenkind: { ort: 'riesenkind', cut: [370, 640, 400], c: [1, .62, .45], hex: '#ff9ac0' },
  suppe: { ort: 'suppe', cut: [470, 420, 400], c: [.45, 1, .25], hex: '#9aff4a' }, fuchs: { ort: 'fuchs', cut: [660, 340, 380], c: [1, .55, .18], hex: '#ff9a3a' }, galgen: { ort: 'galgen', cut: [800, 600, 370], c: [.55, .42, 1], hex: '#b09aff' },
};
const rnd = (s: number) => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((s ^ s >>> 14) >>> 0) / 2 ** 32; };
export function pos(n: MapNode, seed: number): P {
  if (n.kind === 'boss') return [1738, 470]; const r = rnd(seed * 31 + n.id * 977 + 7); r(); const j = n.col === 7 ? 0 : 1;
  return [340 + n.col * 166 + (r() - .5) * 40 * j, 262 + n.row * 163 + (r() - .5) * 26 * j];
}
const bend = (a: P, b: P, seed: number): P[] => {
  const r = rnd(seed), k = (r() - .5) * 46, o: P[] = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(8, Math.round(L / 4));
  for (let i = 0; i <= n; i++) { const t = i / n, s = t * t * (3 - 2 * t), w = Math.sin(t * Math.PI) * k; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * (.35 * t + .65 * s) + w]); } return o;
};
const trim = (p: P[], a: P, b: P, ra: number, rb: number): P[] => p.filter(q => Math.hypot(q[0] - a[0], q[1] - a[1]) > ra && Math.hypot(q[0] - b[0], q[1] - b[1]) > rb);
function every(p: P[], d: number, f: (x: number, y: number, an: number, i: number) => void): void { let acc = d / 2, i = 0; for (let k = 1; k < p.length; k++) { const a = p[k - 1]!, b = p[k]!; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc >= d) { acc -= d; f(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), i++); } } }
const line = (g: Ctx, p: P[], w: number, c: string, dash: number[] = []) => { if (p.length < 2) return; g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = c; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); g.setLineDash([]); };

/** Wege im Stil des Felds, zu dem sie führen. */
function way(g: Ctx, p: P[], to: MapNode, seed: number): void {
  const r = rnd(seed); g.lineCap = g.lineJoin = 'round';
  const s = to.kind === 'ereignis' ? to.event : to.kind;
  if (s === 'brunnen') { line(g, p, 9, '#1c4aa066'); line(g, p, 2.5, '#ffd884', [2, 7]); every(p, 46, (x, y) => star(g, x, y, 5 + r() * 6)); }
  else if (s === 'riesenkind') { ['#ffe07a', '#ff7aa8', '#5ac8ff'].forEach((c, k) => { for (let q = 0; q < 3; q++) { g.globalAlpha = .55; const o = r() * 9; line(g, p.map(([x, y], i) => [x + Math.sin(i * .5 + o) * 1.6 + (r() - .5) * 2, y + (k - 1) * 8 + Math.sin(i * .37 + o) * 2.4 + (r() - .5) * 2.4]), 2.6 + r() * 2, c); } }); g.globalAlpha = 1; }
  else if (s === 'suppe') { line(g, p, 24, '#07020c'); line(g, p, 16, '#7dff2e'); every(p, 15, (x, y, _, i) => { g.fillStyle = '#c81a8a'; g.beginPath(); g.arc(x, y + (i % 2 ? 3 : -3), 3.4, 0, 7); g.fill(); }); }
  else if (s === 'fuchs') { let last = ''; const cells: P[] = []; for (const [x, y] of p) { const k = `${Math.round(x / 12)},${Math.round(y / 12)}`; if (k !== last) { last = k; cells.push([Math.round(x / 12) * 12, Math.round(y / 12) * 12]); } } g.fillStyle = '#1a0f1c'; for (const [x, y] of cells) g.fillRect(x - 12, y - 12, 24, 24); cells.forEach(([x, y], i) => { g.fillStyle = i % 4 < 2 ? '#ff8a2a' : '#ffd23a'; g.fillRect(x - 6, y - 6, 12, 12); }); }
  else if (s === 'galgen') { line(g, p, 26, '#07050d'); const col = ['#6a48d0', '#d8344a', '#2a8ad8', '#ffb83a', '#2f9a6a', '#8a3ab8']; every(p, 21, (x, y, a, i) => { g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * .25); g.fillStyle = col[(i * 5 + (seed & 3)) % 6]!; g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, -8); g.lineTo(9, 9); g.lineTo(-8, 8); g.fill(); g.fillStyle = '#ffffff40'; g.fillRect(-7, -8, 5, 15); g.restore(); }); }
  else if (s === 'besonders') { for (const [w, c, a] of [[16, '#1fd8c8', .16], [7, '#1fd8c8', .4], [2.6, '#d8fff8', 1]] as const) { const q = rnd(seed); g.globalAlpha = a; const z: P[] = []; every(p, 17, (x, y, an, i) => { const k = (i % 2 ? 1 : -1) * (4 + q() * 7); z.push([x - Math.sin(an) * k, y + Math.cos(an) * k]); }); line(g, [p[0]!, ...z, p.at(-1)!].filter(Boolean), w, c); } g.globalAlpha = 1; }
  else if (s === 'feuer') every(p, 13, (x, y) => { const k = 2 + r() * 4, ox = (r() - .5) * 12, oy = (r() - .5) * 12, f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, k * 3); f.addColorStop(0, '#fff0c0'); f.addColorStop(.25, '#ff9a3a'); f.addColorStop(1, '#ff4a0000'); g.fillStyle = f; g.fillRect(x + ox - 14, y + oy - 14, 28, 28); });
  else if (s === 'boss') every(p, 24, (x, y, a, i) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#0a0610'; g.lineWidth = 10; g.beginPath(); if (i % 2) g.ellipse(0, 0, 15, 8, 0, 0, 7); else { g.moveTo(-13, 0); g.lineTo(13, 0); } g.stroke(); g.strokeStyle = '#d8983a'; g.lineWidth = 5; g.stroke(); g.restore(); });
  else every(p, 21, (x, y, a, i) => { const k = i % 2 ? 6 : -6; g.save(); g.translate(x - Math.sin(a) * k, y + Math.cos(a) * k); g.rotate(a + (i % 2 ? .18 : -.18)); g.fillStyle = '#d6cfc4'; g.beginPath(); g.ellipse(0, 0, 7, 3.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-8.5, 0, 2.6, 2.6, 0, 0, 7); g.fill(); g.restore(); });
}
function star(g: Ctx, x: number, y: number, r: number): void { g.fillStyle = '#fff6d8'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? r * .22 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fill(); }

const imgs = new Map<string, HTMLImageElement>();
async function img(n: string): Promise<HTMLImageElement> { let i = imgs.get(n); if (!i) { i = new Image(); i.src = BILD[n]!; imgs.set(n, i); } await i.decode().catch(() => {}); return i; }

const R0 = 45;
/** Form eines Ereignisfelds. */
function shape(g: Ctx, e: string, R: number, seed: number): void {
  const r = rnd(seed); g.beginPath();
  if (e === 'fuchs') { const u = R / 5; for (const [x, y] of [[-3, -5], [3, -5], [3, -4], [4, -4], [4, -3], [5, -3], [5, 3], [4, 3], [4, 4], [3, 4], [3, 5], [-3, 5], [-3, 4], [-4, 4], [-4, 3], [-5, 3], [-5, -3], [-4, -3], [-4, -4], [-3, -4]] as P[]) g.lineTo(x * u, y * u); }
  else if (e === 'suppe') for (let i = 0; i < 26; i++) { const a = i * Math.PI / 13, k = R * (i % 2 ? .86 : 1.18 + .12 * r()); g.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
  else if (e === 'galgen') { g.moveTo(-R * .82, R); g.lineTo(-R * .82, -R * .2); g.quadraticCurveTo(-R * .7, -R * .95, 0, -R * 1.28); g.quadraticCurveTo(R * .7, -R * .95, R * .82, -R * .2); g.lineTo(R * .82, R); }
  else if (e === 'riesenkind') for (let i = 0; i <= 40; i++) { const a = i * Math.PI / 20, k = R * (1 + .05 * Math.sin(a * 3 + seed) + .035 * Math.sin(a * 7)); g.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
  else g.arc(0, 0, R, 0, 7);
  g.closePath();
}
async function field(g: Ctx, n: MapNode, [x, y]: P, far: boolean, done: boolean, seed: number): Promise<void> {
  const ev = n.event && STILE[n.event], R = n.kind === 'boss' ? 92 : n.kind === 'besonders' ? 50 : n.kind === 'ereignis' ? 53 : R0;
  const pic = ev ? await img('ort_' + ev.ort) : n.kind === 'feuer' ? null : await img('p_' + lead(n)); g.save(); g.translate(x, y); g.globalAlpha = far ? .4 : 1; g.lineJoin = 'round';
  if (ev) {
    const e = n.event!, [cx, cy, s] = ev.cut, k = pic!.naturalWidth / 1920; g.save(); shape(g, e, R, seed); g.fillStyle = '#000'; g.fill(); g.clip(); g.imageSmoothingEnabled = e !== 'fuchs'; g.drawImage(pic!, (cx - s / 2) * k, (cy - s / 2) * k, s * k, s * k, -R * 1.3, -R * 1.3, R * 2.6, R * 2.6); g.restore();
    if (e === 'brunnen') { g.strokeStyle = '#ffd884'; g.lineWidth = 3; g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, R + 8, 0, 7); g.stroke(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.beginPath(); g.moveTo(Math.cos(a) * (R + 8), Math.sin(a) * (R + 8)); g.lineTo(Math.cos(a) * (R + (i % 6 ? 13 : 20)), Math.sin(a) * (R + (i % 6 ? 13 : 20))); g.stroke(); } for (let i = 0; i < 4; i++) star(g, Math.cos(i * 1.571) * (R + 21), Math.sin(i * 1.571) * (R + 21), 9); }
    if (e === 'riesenkind') ['#ffe07a', '#ff7aa8', '#5ac8ff', '#fff4dc'].forEach((c, i) => { g.save(); g.rotate(i * .9); shape(g, e, R + 1 + i * 3, seed + i); g.strokeStyle = c; g.lineWidth = 3.4; g.globalAlpha *= .85; g.stroke(); g.restore(); });
    if (e === 'suppe') { shape(g, e, R, seed); g.strokeStyle = '#07020c'; g.lineWidth = 15; g.stroke(); g.strokeStyle = '#ffe83a'; g.lineWidth = 6; g.stroke(); }
    if (e === 'fuchs') { shape(g, e, R, seed); g.lineJoin = 'miter'; g.strokeStyle = '#1a0f1c'; g.lineWidth = 16; g.stroke(); g.strokeStyle = '#ff9a3a'; g.lineWidth = 7; g.stroke(); }
    if (e === 'galgen') { shape(g, e, R, seed); g.strokeStyle = '#07050d'; g.lineWidth = 17; g.stroke(); g.strokeStyle = '#6d7396'; g.lineWidth = 6; g.stroke(); }
  } else {
    const col = n.kind === 'boss' ? '#ffb84a' : n.kind === 'besonders' ? '#1fd8c8' : n.kind === 'feuer' ? '#ff9a3a' : '#cfc7bb'; const f = g.createRadialGradient(0, -R * .3, 0, 0, 0, R); f.addColorStop(0, n.kind === 'feuer' ? '#4a1c08' : n.kind === 'besonders' ? '#0f3a3a' : n.kind === 'boss' ? '#3a2410' : '#26222e'); f.addColorStop(1, '#07060b'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
    g.save(); g.clip(); g.strokeStyle = '#ffffff12'; g.lineWidth = 1.4; for (let i = -R * 2; i < R * 2; i += 6) { g.beginPath(); g.moveTo(i, -R); g.lineTo(i + R * .7, R); g.stroke(); } g.restore();
    if (n.kind === 'feuer') { for (const [k, c] of [[1, '#ff6a1a'], [.68, '#ffb03a'], [.36, '#fff0b0']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -36 * k + 6); g.bezierCurveTo(8 * k, -14 * k, 30 * k, -4, 21 * k, 20); g.quadraticCurveTo(0, 36 - 6 * (1 - k), -21 * k, 20); g.bezierCurveTo(-32 * k, 0, -8 * k, -8, 0, -36 * k + 6); g.fill(); } g.strokeStyle = '#8a5a34'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, 32); g.lineTo(28, 24); g.moveTo(28, 32); g.lineTo(-28, 24); g.stroke(); }
    else { const k = Math.min(R * 1.62 / pic!.naturalWidth, R * 1.62 / pic!.naturalHeight), w = pic!.naturalWidth * k, h = pic!.naturalHeight * k; g.filter = n.kind === 'kampf' ? 'grayscale(.75) brightness(1.15)' : 'none'; g.drawImage(pic!, -w / 2, -h / 2, w, h); g.filter = 'none'; }
    g.strokeStyle = '#050409'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = n.kind === 'kampf' ? 3 : 5; g.stroke();
    if (n.kind === 'besonders') for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; g.fillStyle = col; g.beginPath(); g.moveTo(Math.cos(a - .13) * (R + 3), Math.sin(a - .13) * (R + 3)); g.lineTo(Math.cos(a) * (R + 19), Math.sin(a) * (R + 19)); g.lineTo(Math.cos(a + .13) * (R + 3), Math.sin(a + .13) * (R + 3)); g.fill(); }
    if (n.kind === 'boss') { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R + 11, 0, 7); g.stroke(); }
  }
  if (n.reward && n.kind === 'kampf') { const t = await img('p_' + n.reward), q = 30; g.translate(R * .72, R * .72); g.fillStyle = '#0a2a2a'; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.strokeStyle = '#5fe0c8'; g.lineWidth = 4; g.stroke(); const k = q * 1.55 / Math.max(t.naturalWidth, t.naturalHeight); g.drawImage(t, -t.naturalWidth * k / 2, -t.naturalHeight * k / 2, t.naturalWidth * k, t.naturalHeight * k); g.translate(-R * .72, -R * .72); }
  if (done) { g.globalAlpha = 1; g.strokeStyle = '#050409'; g.lineWidth = 15; g.lineCap = 'round'; for (const [w, c] of [[15, '#050409'], [7, '#ffb45a']] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-26, 2); g.lineTo(-7, 22); g.lineTo(29, -20); g.stroke(); } }
  g.restore();
}
const lead = (n: MapNode): string => { const e = n.kind === 'boss' ? 'gloeckner' : ([...n.enemies].sort((a, b) => ENEMIES[b].hp - ENEMIES[a].hp)[0] as EnemyId); return e === 'wolfG' ? 'wolf' : e; };
const NAME: Record<string, string> = { kampf: 'Kampf', besonders: 'Besonderer Gegner', feuer: 'Lagerfeuer', boss: 'Boss' };

export interface MapUi { orte: Orte; info: (n: MapNode) => string; karten: () => void; auto: () => boolean; tick: (f: (dt: number) => boolean) => void; }
/** Zeigt die Map und wartet auf die Wahl des nächsten Felds. */
export async function showMap(run: Run, o: MapUi): Promise<MapNode> {
  const el = document.createElement('div'); el.className = 'screen map'; const at = run.way.at(-1), now: P = at === undefined ? START : pos(run.map[at]!, run.seed), open = paths(run), openIds = new Set(open.map(n => n.id)), done = new Set(run.way);
  const reach = new Set<number>(); const go = (n: MapNode) => { if (reach.has(n.id)) return; reach.add(n.id); n.next.forEach(i => go(run.map[i]!)); }; open.forEach(go);
  el.innerHTML = `<header><h2>${at === undefined ? 'Wo gehst du los?' : 'Wohin gehst du?'}</h2><p>Etappe ${open[0]!.col + 1} von 9 · Leben ${run.hp} von ${run.maxHp}</p></header><canvas width="1920" height="1080"></canvas><div class="felder"></div><img class="ich" src="${BILD.p_held}" alt=""><button class="ecke deck">Karten</button><div class="tafel"></div>`;
  const g = el.querySelector('canvas')!.getContext('2d')!, box = el.querySelector('.felder')!, ich = el.querySelector<HTMLElement>('.ich')!, tafel = el.querySelector('.tafel')!;
  const put = (p: P) => { ich.style.transform = `translate(${p[0]}px,${p[1]}px)`; }; put(now); el.querySelector<HTMLButtonElement>('.deck')!.onclick = o.karten;
  const edges = [...run.map.filter(n => n.col === 0).map(n => ({ a: START, b: pos(n, run.seed), n, from: -1 })), ...run.map.flatMap(f => f.next.map(i => ({ a: pos(f, run.seed), b: pos(run.map[i]!, run.seed), n: run.map[i]!, from: f.id })))].map(e => ({ ...e, p: bend(e.a, e.b, run.seed + e.from * 41 + e.n.id * 7) }));
  const walked = (e: { from: number; n: MapNode }) => { const i = run.way.indexOf(e.n.id); return i >= 0 && (i === 0 ? e.from === -1 : run.way[i - 1] === e.from); }, next = (e: { from: number; n: MapNode }) => openIds.has(e.n.id) && e.from === (at ?? -1);
  const size = (n: MapNode) => n.kind === 'boss' ? 108 : n.kind === 'besonders' ? 70 : n.kind === 'ereignis' ? 66 : 52;
  const lights = (hot?: MapNode, me: P = now) => {
    const L: Licht[] = [{ x: 122, y: 470, r: 150, s: .9, c: WARM }, { x: me[0], y: me[1], r: 190, s: .9, c: [1, .72, .42] }, { x: 1738, y: 420, r: 190, s: .55, c: [1, .55, .2] }];
    for (const n of run.map) { const [x, y] = pos(n, run.seed); if (done.has(n.id)) L.push({ x, y, r: 105, s: .5, c: WARM }); else if (reach.has(n.id) && (openIds.has(n.id) || n.kind !== 'kampf')) { const c = n.event ? STILE[n.event]!.c : n.kind === 'besonders' ? [.2, .9, .8] as const : n.kind === 'feuer' ? WARM : [.8, .78, .9] as const; L.push({ x, y, r: hot === n ? 210 : openIds.has(n.id) ? 135 : 100, s: hot === n ? 1.25 : openIds.has(n.id) ? .8 : .42, c }); } } o.orte.licht = L;
  };
  await Promise.all([o.orte.show('karte'), img('p_held')]); lights();
  // Erst alle Wege, dann alle Felder darüber.
  const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const q = c.getContext('2d')!;
  for (const e of edges) {
    const p = trim(e.p, e.a, e.b, e.from < 0 ? 62 : size(run.map[e.from]!), size(e.n) + (e.n.event === 'galgen' ? 6 : 0)); if (!p.length) continue; const w = walked(e), nx = next(e);
    g.save(); if (w) { g.shadowColor = '#ff8a2a'; g.shadowBlur = 22; line(g, p, 7, '#ffb45a', [1, 15]); line(g, p, 3, '#fff0cc', [1, 15]); }
    else { g.globalAlpha = 1; const off = nx ? 1 : reach.has(e.n.id) && (e.from < 0 ? at === undefined : reach.has(e.from)) ? .8 : .12; q.clearRect(0, 0, 1920, 1080); way(q, p, e.n, run.seed + e.from * 13 + e.n.id); g.globalAlpha = off; if (nx) { g.shadowColor = '#ffe0a8'; g.shadowBlur = 14; } g.drawImage(c, 0, 0); } g.restore();
  }
  for (const n of run.map) await field(g, n, pos(n, run.seed), !reach.has(n.id) && !done.has(n.id), done.has(n.id), run.seed + n.id);
  const legend = `<p class="leer">Leuchtende Felder kannst du jetzt betreten. Fahr mit der Maus über ein Feld, um zu sehen, was dort wartet.</p>`; tafel.innerHTML = legend;
  document.querySelector('#screens')!.append(el);
  return new Promise(res => {
    let taken = false;
    const pick = (n: MapNode) => {
      if (taken || !openIds.has(n.id)) return; taken = true; const e = edges.find(x => x.n === n && next(x))!, to = pos(n, run.seed); let t = 0; el.classList.add('geht');
      o.tick(dt => { t = Math.min(1, t + dt / .7); const p = e.p[Math.round(t * (e.p.length - 1))] ?? to; put([p[0], p[1] - Math.abs(Math.sin(t * Math.PI * 4)) * 12]); lights(n, p); if (t < 1) return true; el.classList.add('weg'); setTimeout(() => { el.remove(); o.orte.hide(); res(n); }, 240); return false; });
    };
    for (const n of run.map) {
      const b = document.createElement('button'), [x, y] = pos(n, run.seed), can = openIds.has(n.id); b.className = `feld ${can ? 'opt' : ''} ${n.kind}`; b.style.left = `${x}px`; b.style.top = `${y}px`; b.style.setProperty('--c', n.event ? STILE[n.event]!.hex : n.kind === 'besonders' ? '#1fd8c8' : n.kind === 'feuer' ? '#ff9a3a' : '#ffdca0');
      b.setAttribute('aria-label', `${NAME[n.kind] ?? 'Ereignis'}${n.reward ? ` mit ${TROOPS[n.reward].name}` : ''}, Etappe ${n.col + 1}${can ? '' : ', noch nicht erreichbar'}`);
      const show = () => { if (!taken) { tafel.innerHTML = o.info(n); lights(n); } }, off = () => { if (!taken) { tafel.innerHTML = legend; lights(); } };
      b.onpointerenter = b.onfocus = show; b.onpointerleave = b.onblur = off; b.onclick = () => can ? pick(n) : show(); box.append(b);
    }
    if (o.auto()) setTimeout(() => pick(open[Math.floor(Math.random() * open.length)]!), 60);
  });
}
