/** Die Map: Nachtlandschaft als schwarzer Stich unter echtem Himmel. Jedes Feld ist ein kleines Fenster. Ereignis und Shop zeigen darin schon ihren eigenen Stil,
 *  aber nur dort und nur in Farbe, solange sie erreichbar sind. Form, Rahmen und Zeichen sind für jede Feldart immer gleich, damit der Weg lesbar bleibt. */
import { TROOPS } from '../core/data.ts';
import { chef, etappe, felder, paths } from '../core/run.ts';
import type { MapNode, Run } from '../core/run.ts';
import type { NodeKind } from '../core/map.ts';
import { BILD } from './assets.ts';
import type { Licht, Ort, Orte } from './orte.ts';

type P = [number, number]; type Ctx = CanvasRenderingContext2D;
const LAGER: P = [222, 548], HELD0: P = [138, 652], WARM = [1, .62, .26] as const, TINTE = '#060509', BEIN = '#d9d1c3', GOLD = '#ffc46a', GLUT = '#ff9a3a';
/** Ort und Farbe jedes Ereignisses und des Shops. Gilt nur im Ereignis, nicht auf der Map. */
export const STILE: Record<string, { ort: Ort; hex: string; /** Ausschnitt für das Fenster auf der Map: Mitte und Breite im Bild. */ fenster: [number, number, number] }> = {
  brunnen: { ort: 'brunnen', hex: '#ffd884', fenster: [750, 560, 420] }, riesenkind: { ort: 'riesenkind', hex: '#d8c39a', fenster: [680, 610, 560] }, suppe: { ort: 'suppe', hex: '#a6e85a', fenster: [720, 420, 480] }, fuchs: { ort: 'fuchs', hex: '#ff9a3a', fenster: [690, 400, 440] }, galgen: { ort: 'galgen', hex: '#b09aff', fenster: [850, 420, 420] },
  // Platzhalter: Diese Ereignisse haben noch kein eigenes Bild und leihen sich eins.
  schuster: { ort: 'suppe', hex: '#e0774a', fenster: [720, 420, 480] }, grab: { ort: 'galgen', hex: '#a9c4ea', fenster: [850, 420, 420] }, wiege: { ort: 'riesenkind', hex: '#d99aa6', fenster: [680, 610, 560] }, ritter: { ort: 'galgen', hex: '#7fa3c9', fenster: [850, 420, 420] }, markt: { ort: 'fuchs', hex: '#9a6cff', fenster: [690, 400, 440] },
  beichte: { ort: 'brunnen', hex: '#e8a050', fenster: [750, 560, 420] }, karren: { ort: 'suppe', hex: '#c3cf62', fenster: [720, 420, 480] }, kerze: { ort: 'brunnen', hex: '#fff0d2', fenster: [750, 560, 420] }, hochzeit: { ort: 'galgen', hex: '#c2435a', fenster: [850, 420, 420] }, uhrmacher: { ort: 'fuchs', hex: '#d8b25a', fenster: [690, 400, 440] },
  shop: { ort: 'shop', hex: '#ff5ac0', fenster: [1215, 455, 440] },
};
export const NAME: Record<NodeKind, string> = { kampf: 'Kampf', besonders: 'Besonderer Gegner', ereignis: 'Ereignis', shop: 'Shop', feuer: 'Lagerfeuer', boss: 'Boss' };
const RAD: Record<NodeKind, number> = { kampf: 47, besonders: 50, ereignis: 50, shop: 46, feuer: 48, boss: 96 };
/** Felder liegen auf festen Linien, damit jeder Weg auf einen Blick zu verfolgen ist. */
/** Landschaft je Schauplatz. */
const LAND = { wald: 'karte', schloss: 'schloss', stadt: 'stadt', lebkuchen: 'lebkuchen', hoehle: 'hoehle', schlaf: 'schlaf', dach: 'schloss' } as const;
export const pos = (n: MapNode): P => n.kind === 'boss' ? [1738, 506] : [344 + n.col * 1162 / (n.von - 2), 506 + (n.row - 1.5) * 164];

const imgs = new Map<string, HTMLImageElement>();
async function img(n: string): Promise<HTMLImageElement> { let i = imgs.get(n); if (!i) { i = new Image(); i.src = BILD[n]!; imgs.set(n, i); } await i.decode().catch(() => {}); return i; }

/** Umriss eines Felds: Kampf rund, Ereignis Raute, besonderer Gegner gezackt, Shop eckig, Feuer und Boss rund. */
function shape(g: Ctx, k: NodeKind, R: number): void {
  g.beginPath();
  if (k === 'ereignis') { const q = R * 1.16; g.moveTo(0, -q); g.lineTo(q, 0); g.lineTo(0, q); g.lineTo(-q, 0); }
  else if (k === 'shop') g.roundRect(-R, -R, R * 2, R * 2, 9);
  else if (k === 'besonders') for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, q = i % 2 ? R * .93 : R * 1.22; g.lineTo(Math.sin(a) * q, -Math.cos(a) * q); }
  else g.arc(0, 0, R, 0, 7);
  g.closePath();
}
/** Zeichen im Feld, gezeichnet für einen Radius von 40. */
function mark(g: Ctx, k: NodeKind, c: string): void {
  g.fillStyle = g.strokeStyle = c; g.lineCap = g.lineJoin = 'round';
  if (k === 'kampf') for (const s of [1, -1]) {
    g.save(); g.scale(s, 1); g.rotate(.72); g.strokeStyle = TINTE; g.lineWidth = 12; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 22); g.stroke();
    g.beginPath(); g.moveTo(0, -31); g.lineTo(4.5, -23); g.lineTo(3.6, 10); g.lineTo(-3.6, 10); g.lineTo(-4.5, -23); g.fill(); g.fillRect(-11, 10, 22, 4.5); g.fillRect(-2.6, 13, 5.2, 12); g.beginPath(); g.arc(0, 27, 4.2, 0, 7); g.fill(); g.restore();
  } else if (k === 'besonders') {
    g.beginPath(); g.moveTo(-15, -8); g.quadraticCurveTo(-31, -11, -28, -31); g.quadraticCurveTo(-19, -20, -8, -20); g.lineTo(8, -20); g.quadraticCurveTo(19, -20, 28, -31); g.quadraticCurveTo(31, -11, 15, -8); g.fill();
    g.beginPath(); g.arc(0, -3, 19, Math.PI * .85, Math.PI * 2.15); g.lineTo(11, 13); g.lineTo(11, 24); g.lineTo(-11, 24); g.lineTo(-11, 13); g.fill();
    g.fillStyle = TINTE; for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * 8, -1, 5.4, 6, s * .3, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 6); g.lineTo(3.4, 13); g.lineTo(-3.4, 13); g.fill(); for (const x of [-5.5, 0, 5.5]) g.fillRect(x - .9, 17, 1.8, 8);
  } else if (k === 'ereignis') { g.font = "700 64px 'Grenze Gotisch',Georgia,serif"; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('?', 0, 20); }
  else if (k === 'shop') { g.beginPath(); g.moveTo(-15, -27); g.quadraticCurveTo(-7, -29, 0, -24); g.quadraticCurveTo(7, -29, 15, -27); g.bezierCurveTo(28, -23, 24, -4, 18, 5); g.bezierCurveTo(16, 14, 16, 28, 10, 28); g.bezierCurveTo(4, 28, 7, 8, 0, 8); g.bezierCurveTo(-7, 8, -4, 28, -10, 28); g.bezierCurveTo(-16, 28, -16, 14, -18, 5); g.bezierCurveTo(-24, -4, -28, -23, -15, -27); g.fill(); g.strokeStyle = TINTE; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -17); g.quadraticCurveTo(-18, -10, -14, -4); g.stroke(); }
  else if (k === 'feuer') {
    g.beginPath(); g.moveTo(2, -31); g.bezierCurveTo(5, -15, 24, -8, 18, 9); g.quadraticCurveTo(12, 19, 0, 19); g.quadraticCurveTo(-13, 19, -18, 8); g.bezierCurveTo(-22, -5, -9, -9, -9, -18); g.quadraticCurveTo(-3, -14, -2, -9); g.quadraticCurveTo(5, -18, 2, -31); g.fill();
    g.fillStyle = TINTE; g.beginPath(); g.moveTo(1, -5); g.bezierCurveTo(3, 2, 11, 5, 8, 12); g.quadraticCurveTo(0, 20, -8, 12); g.bezierCurveTo(-10, 5, -1, 3, 1, -5); g.fill(); g.strokeStyle = BEIN; g.lineWidth = 5; g.beginPath(); g.moveTo(-22, 27); g.lineTo(22, 21); g.moveTo(22, 27); g.lineTo(-22, 21); g.stroke();
  }
}
/** Was im Fenster zu sehen ist: der stärkste Gegner oder der Ort in seinem eigenen Stil. */
const STARK: Record<string, number> = { riese: 4, moorkroete: 3, scheuche: 2, ratte: 1, ritter: 4, kerze: 3, apfel: 2, nussknacker: 4, gummi: 3, lebmann: 2 };
const gegner = (n: { enemies?: string[]; reward?: string; kind: NodeKind }): string => n.kind === 'boss' ? 'p_' + (n.enemies?.at(-1) ?? 'gloeckner') : n.kind === 'besonders' ? n.reward === 'wolf' ? 'p_wolf' : 'p_irrlichtG' : 'p_' + ([...n.enemies ?? []].sort((a, b) => (STARK[b] ?? 9) - (STARK[a] ?? 9))[0] ?? 'ratte');
/** Feldart, wie sie auf der Karte steht: Die Zahnfee tarnt ihr Bossfeld als Kiosk. */
const art = (n: MapNode): NodeKind => n.tarnung ?? n.kind, radius = (n: MapNode): number => n.tarnung ? 74 : RAD[n.kind];
const bilder = (n: MapNode): string[] => n.kind === 'feuer' || n.raetsel ? [] : [n.event || art(n) === 'shop' ? 'ort_' + STILE[n.event ?? 'shop']!.ort : gegner(n), ...n.reward ? ['p_' + n.reward] : []];
/** `hell` 0 bis 1: wie deutlich ein Feld zu sehen ist. `an`: jetzt wählbar oder auf dem gezeigten Weg. */
function field(g: Ctx, n: MapNode, [x, y]: P, hell: number, an: boolean, done = false, gross = 1): void {
  const k = art(n), R = radius(n), c = done ? '#a08a6a' : an ? GOLD : BEIN, matt = hell < .5; g.save(); g.translate(x, y); g.scale(gross, gross); g.lineJoin = 'round'; g.globalAlpha = matt ? hell : 1;
  // Fenster
  g.shadowColor = an ? '#ff9a3a' : '#000'; g.shadowBlur = an ? 34 : 18; shape(g, k, R); if (k !== 'feuer') { g.fillStyle = TINTE; g.fill(); } g.shadowBlur = 0;
  g.save(); shape(g, k, R); g.clip(); const ton = done ? 'sepia(.7) brightness(.45)' : matt ? 'grayscale(1) brightness(.75)' : an ? 'none' : 'saturate(.62) brightness(.74)';
  if (n.raetsel) { const f = g.createRadialGradient(0, 0, 2, 0, 0, R * 1.2); f.addColorStop(0, matt || done ? '#26242e' : '#4a3a63'); f.addColorStop(1, '#07060c'); g.fillStyle = f; g.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6); g.save(); g.scale(1.05, 1.05); mark(g, 'ereignis', c); g.restore(); }
  else if (k === 'ereignis' || k === 'shop') { const st = STILE[n.event ?? 'shop']!, i = imgs.get('ort_' + st.ort), [fx, fy, fb] = st.fenster, q = R * 1.22; if (i?.naturalWidth) { g.filter = ton; g.imageSmoothingEnabled = st.ort !== 'fuchs'; const v = i.naturalWidth / 1920; g.drawImage(i, (fx - fb / 2) * v, (fy - fb / 2) * v, fb * v, fb * v, -q, -q, q * 2, q * 2); g.filter = 'none'; } }
  else {
    const f = g.createRadialGradient(R * .2, -R * .45, R * .05, 0, 0, R * 1.3), rot = k === 'besonders' || k === 'boss'; f.addColorStop(0, k === 'feuer' ? '#1a0d0600' : matt || done ? '#33333c' : rot ? '#8a4a3a' : '#5a6788'); f.addColorStop(1, k === 'feuer' ? '#090507b0' : '#08080f'); g.fillStyle = f; g.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
    if (k !== 'feuer') {
      g.strokeStyle = matt ? '#ffffff10' : '#dfe6ff1c'; g.lineWidth = 1.2; for (let i = -R * 2; i < R * 1.4; i += 5) { g.beginPath(); g.moveTo(i, -R * 1.2); g.lineTo(i + R * .9, R * 1.2); g.stroke(); }
      const i = imgs.get(gegner(n)); if (i?.naturalWidth) { const m = Math.max(i.naturalWidth * .72, i.naturalHeight), q = R * (k === 'boss' ? 1.78 : 1.92) / m, w = i.naturalWidth * q, h = i.naturalHeight * q; g.filter = ton === 'none' ? 'brightness(1.15)' : ton; g.drawImage(i, -w / 2, R * (k === 'boss' ? .82 : .9) - h, w, h); g.filter = 'none'; }
    }
  }
  const v = g.createRadialGradient(0, 0, R * .55, 0, 0, R * 1.25); v.addColorStop(0, '#00000000'); v.addColorStop(1, '#000000b8'); if (k !== 'feuer') { g.fillStyle = v; g.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6); } g.restore();
  // Rahmen: dunkler Rand, heller Ring, feine Linie innen
  shape(g, k, R); g.strokeStyle = TINTE; g.lineWidth = 11; g.stroke(); g.strokeStyle = c; g.lineWidth = an ? 5.5 : 3.6; g.stroke(); shape(g, k, R - 6.5); g.lineWidth = 1.2; g.globalAlpha *= .55; g.stroke(); g.globalAlpha = matt ? hell : 1;
  if (k === 'boss') { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R + 12, 0, 7); g.stroke(); for (let i = 0; i < 24; i++) { const w = i * Math.PI / 12; g.beginPath(); g.moveTo(Math.cos(w) * (R + 15), Math.sin(w) * (R + 15)); g.lineTo(Math.cos(w) * (R + (i % 6 ? 20 : 28)), Math.sin(w) * (R + (i % 6 ? 20 : 28))); g.stroke(); } }
  // Siegel unten: das feste Zeichen der Feldart
  if (!n.raetsel) siegel(g, k, k === 'boss' ? 0 : 0, R * (k === 'ereignis' ? 1.16 : k === 'besonders' ? 1.08 : 1), c, k === 'boss' ? 25 : 19);
  const t = n.reward && k === 'kampf' ? imgs.get('p_' + n.reward) : undefined;
  if (t?.naturalWidth) { const q = 42 / Math.max(t.naturalWidth, t.naturalHeight); g.translate(R * .82, -R * .74); g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fillStyle = '#1b2436'; g.fill(); g.strokeStyle = TINTE; g.lineWidth = 7; g.stroke(); g.strokeStyle = matt ? BEIN : '#7fe0d0'; g.lineWidth = 2.6; g.stroke(); g.filter = ton; g.drawImage(t, -t.naturalWidth * q / 2, -t.naturalHeight * q / 2, t.naturalWidth * q, t.naturalHeight * q); }
  g.restore();
}
function siegel(g: Ctx, k: NodeKind, x: number, y: number, c: string, r: number): void {
  g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#0d0b12'; g.fill(); g.strokeStyle = TINTE; g.lineWidth = 6; g.stroke(); g.strokeStyle = c; g.lineWidth = 2.4; g.stroke(); const q = r / 40; g.scale(q, q); mark(g, k === 'boss' ? 'besonders' : k, k === 'feuer' ? GLUT : c); g.restore();
}
/** Leicht unruhiger Strich von Rand zu Rand, wie mit der Feder gezogen. Der Bogen bleibt klein, damit man ihm auf einen Blick folgt. */
interface Bahn { a: P; b: P; m: P; L: number; }
function bahn(a: P, b: P, ra: number, rb: number, seed: number): Bahn {
  const w = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x0 = ra + 9, x1 = L - rb - 9, c = Math.cos(w), s = Math.sin(w), k = ((seed * 37 % 11) - 5) * 1.5, mx = (x0 + x1) / 2;
  return { a: [a[0] + c * x0, a[1] + s * x0], b: [a[0] + c * x1, a[1] + s * x1], m: [a[0] + c * mx - s * k, a[1] + s * mx + c * k], L: x1 - x0 };
}
const punkt = (w: Bahn, u: number): P => [(1 - u) ** 2 * w.a[0] + 2 * u * (1 - u) * w.m[0] + u * u * w.b[0], (1 - u) ** 2 * w.a[1] + 2 * u * (1 - u) * w.m[1] + u * u * w.b[1]];
type Aussehen = 'gold' | 'hell' | 'normal' | 'matt' | 'war';
function way(g: Ctx, w: Bahn, look: Aussehen): void {
  if (w.L < 6) return; const [c, b, al] = { gold: [GOLD, 7, 1], hell: ['#fff0d2', 5, .95], normal: ['#cfd4e6', 4, .78], matt: [BEIN, 2.5, .2], war: ['#a8713a', 5, .85] }[look] as [string, number, number];
  const strich = () => { g.beginPath(); g.moveTo(...w.a); g.quadraticCurveTo(...w.m, ...w.b); g.stroke(); }; g.save(); g.lineCap = 'round'; g.globalAlpha = al;
  if (look !== 'matt') { g.strokeStyle = '#060509d0'; g.lineWidth = b + 9; strich(); } else g.setLineDash([3, 9]);
  if (look === 'gold') { g.shadowColor = '#ff7a1a'; g.shadowBlur = 22; } g.strokeStyle = c; g.lineWidth = b; strich(); g.shadowBlur = 0; g.setLineDash([]);
  if (look === 'gold') { g.strokeStyle = '#fff6dc'; g.lineWidth = 2.4; strich(); }
  if (look !== 'matt') { const [x, y] = w.b, [px, py] = punkt(w, .9), r = Math.atan2(y - py, x - px), s = 6 + b; g.translate(x, y); g.rotate(r); g.fillStyle = c; g.strokeStyle = TINTE; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 0); g.lineTo(-s, -s * .72); g.lineTo(-s * .55, 0); g.lineTo(-s, s * .72); g.closePath(); g.stroke(); g.fill(); } g.restore();
}
/** Zeichenerklärung, mit denselben Zeichen wie auf der Map. */
function legende(): HTMLElement {
  const d = document.createElement('div'); d.className = 'legende';
  for (const k of ['kampf', 'besonders', 'feuer', 'ereignis', 'shop'] as const) { const s = document.createElement('span'), c = document.createElement('canvas'); c.width = c.height = 112; const g = c.getContext('2d')!; siegel(g, k, 56, 56, BEIN, 44); s.append(c, NAME[k]); d.append(s); } return d;
}

export interface MapUi { orte: Orte; /** Bild und Farbe des Helden. */ held: { karte: string; farbe: string }; info: (n: MapNode) => string; karten: () => void; auto: () => boolean; tick: (f: (dt: number) => boolean) => void; }
/** Zeigt die Map und wartet auf die Wahl des nächsten Felds. */
export async function showMap(run: Run, o: MapUi): Promise<MapNode> {
  const el = document.createElement('div'); el.className = 'screen map'; const at = run.way.at(-1), platz = (n: MapNode): P => [pos(n)[0], pos(n)[1] + 50], now: P = at === undefined ? HELD0 : platz(run.map[at]!), open = paths(run), openIds = new Set(open.map(n => n.id)), done = new Set(run.way);
  /** Alle Felder, die von hier aus noch zu erreichen sind. */
  const after = (from: MapNode[]) => { const s = new Set<number>(), go = (n: MapNode) => { if (s.has(n.id)) return; s.add(n.id); n.next.forEach(i => go(run.map[i]!)); }; from.forEach(go); return s; }, reach = after(open);
  el.innerHTML = `<header><h2>${at === undefined ? 'Wo gehst du los?' : 'Wohin gehst du?'}</h2><p>${etappe(chef(run)).name} · Station ${open[0]!.col + 1} von ${felder(chef(run))} · Leben ${run.hp} von ${run.maxHp} · ${run.zaehne} ${run.zaehne === 1 ? 'Zahn' : 'Zähne'}</p></header><canvas width="1920" height="1080"></canvas><canvas class="glut" width="960" height="540"></canvas><div class="felder"></div><img class="ich" style="--h:${o.held.farbe}" src="${BILD[o.held.karte]}" alt=""><button class="ecke deck">Karten</button><div class="tafel"></div>`;
  const g = el.querySelector('canvas')!.getContext('2d')!, box = el.querySelector('.felder')!, ich = el.querySelector<HTMLElement>('.ich')!, tafel = el.querySelector('.tafel')!, knopf = new Map<number, HTMLElement>();
  const put = (p: P) => { ich.style.transform = `translate(${p[0]}px,${p[1]}px)`; }; put(now); el.querySelector<HTMLButtonElement>('.deck')!.onclick = o.karten;
  const edges = [...run.map.filter(n => n.col === 0).map(n => ({ from: -1, n })), ...run.map.flatMap(f => f.next.map(i => ({ from: f.id, n: run.map[i]! })))], here = at ?? -1;
  const lights = (hot?: MapNode, me: P = now) => {
    const L: Licht[] = [{ x: LAGER[0] - 8, y: LAGER[1] + 6, r: 210, s: .95, c: WARM }, { x: me[0], y: me[1] - 40, r: 130, s: .7, c: [.62, .42, 1] }]; for (const n of open) { const [x, y] = pos(n); L.push({ x, y: y + 20, r: n === hot ? 210 : 140, s: n === hot ? 1.2 : .6, c: WARM }); }
    for (const n of run.map) if (n.kind === 'feuer' && (reach.has(n.id) || done.has(n.id))) { const [x, y] = pos(n); L.push({ x, y: y + 10, r: 120, s: .55, c: WARM }); } if (hot && !openIds.has(hot.id)) { const [x, y] = pos(hot); L.push({ x, y, r: 160, s: .7, c: WARM }); } o.orte.licht = L;
  };
  /** Ohne `hot`: was geht jetzt, was kommt später. Mit `hot`: welche Wege zu diesem Feld führen und welche von dort weiter. */
  let gold: Bahn[] = [];
  const paint = (hot?: MapNode) => {
    const h = hot && reach.has(hot.id) ? hot : undefined, on = h && after([h]), to = h && new Set([...reach].filter(i => after([run.map[i]!]).has(h.id)));
    gold = []; g.clearRect(0, 0, 1920, 1080); const sh = g.createLinearGradient(0, 0, 1920, 0); sh.addColorStop(.1, '#04030700'); sh.addColorStop(.2, '#0403074d'); sh.addColorStop(.76, '#0403074d'); sh.addColorStop(.86, '#04030700'); g.fillStyle = sh; g.fillRect(0, 0, 1920, 1080);
    const ordered = edges.map(e => {
      const i = run.way.indexOf(e.n.id), walked = i >= 0 && (i ? run.way[i - 1] : -1) === e.from, start = e.from === here && openIds.has(e.n.id), live = start || (reach.has(e.from) && reach.has(e.n.id));
      const look = walked ? 'war' : !live ? 'matt' : !h ? (start ? 'gold' : 'normal') : to!.has(e.n.id) && (start || to!.has(e.from)) ? 'gold' : on!.has(e.from) ? 'hell' : 'matt'; return { ...e, look } as const;
    }).sort((a, b) => +(a.look !== 'matt') - +(b.look !== 'matt'));
    for (const e of ordered) { const w = bahn(e.from < 0 ? LAGER : pos(run.map[e.from]!), pos(e.n), e.from < 0 ? 26 : radius(run.map[e.from]!), radius(e.n) + (art(e.n) === 'boss' ? 28 : 4), e.from * 7 + e.n.id); way(g, w, e.look); if (e.look === 'gold') gold.push(w); }
    for (const n of run.map) {
      const zu = !!to?.has(n.id), an = h ? zu : openIds.has(n.id), hell = done.has(n.id) ? .7 : !reach.has(n.id) ? .2 : h && !zu && !on!.has(n.id) ? .34 : 1; field(g, n, pos(n), hell, an, done.has(n.id), n === hot ? 1.13 : 1); knopf.get(n.id)?.classList.toggle('zu', !h || zu);
    }
  };
  await Promise.all([o.orte.show(LAND[etappe(chef(run)).ort]), ...[...new Set(run.map.flatMap(bilder))].map(img), document.fonts.load("700 64px 'Grenze Gotisch'", '?')]); lights();
  o.orte.feuer = [[LAGER[0] - 8, LAGER[1] + 14, 86, 1], ...run.map.filter(n => n.kind === 'feuer').map(n => { const [x, y] = pos(n); return [x, y + 30, 62, reach.has(n.id) ? 1 : .28] as [number, number, number, number]; })];
  // Glut wandert auf den goldenen Wegen in Laufrichtung.
  const gl = el.querySelector<HTMLCanvasElement>('.glut')!.getContext('2d')!, funke = document.createElement('canvas'); funke.width = funke.height = 32; { const f = funke.getContext('2d')!, v = f.createRadialGradient(16, 16, 0, 16, 16, 16); v.addColorStop(0, '#fff3cf'); v.addColorStop(.18, '#ffb648'); v.addColorStop(.5, '#ff5a1440'); v.addColorStop(1, '#ff5a1400'); f.fillStyle = v; f.fillRect(0, 0, 32, 32); }
  let zeit = 0; o.tick(dt => {
    zeit += dt; gl.clearRect(0, 0, 960, 540); gl.globalCompositeOperation = 'lighter'; const rnd = (i: number) => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); };
    gold.forEach((w, j) => { const n = Math.max(3, Math.round(w.L / 16)); for (let i = 0; i < n; i++) { const s = rnd(i + j * 31), u = (zeit * (.32 + .22 * s) + s * 7) % 1, [x, y] = punkt(w, u), auf = u * (1 - u) * 4, d = (rnd(i * 3 + j) - .5) * 16, q = (5 + 9 * rnd(i + 9)) * (.4 + .6 * auf); gl.globalAlpha = auf * (.6 + .4 * Math.sin(zeit * 11 + i * 3)); gl.drawImage(funke, (x + d * .4) / 2 - q / 2, (y - auf * (4 + 14 * s) + d * .5) / 2 - q / 2, q, q); } });
    return !el.classList.contains('weg');
  });
  const ruhe = () => { const t = document.createElement('p'); t.className = 'leer'; t.textContent = 'Goldene Felder kannst du jetzt betreten. Zeig auf ein Feld, um den Weg dorthin zu sehen.'; tafel.replaceChildren(t, legende()); };
  return new Promise(res => {
    let taken = false;
    const pick = (n: MapNode) => {
      if (taken || !openIds.has(n.id)) return; taken = true; const to = platz(n); let t = 0; el.classList.add('geht');
      o.tick(dt => { t = Math.min(1, t + dt / .7); const p: P = [now[0] + (to[0] - now[0]) * t, now[1] + (to[1] - now[1]) * t]; put([p[0], p[1] - Math.abs(Math.sin(t * Math.PI * 4)) * 12]); lights(n, p); if (t < 1) return true; el.classList.add('weg'); setTimeout(() => { el.remove(); o.orte.hide(); res(n); }, 240); return false; });
    };
    for (const n of run.map) {
      const b = document.createElement('button'), [x, y] = pos(n), can = openIds.has(n.id); b.className = `feld ${can ? 'opt' : ''} ${n.kind}`; b.style.left = `${x}px`; b.style.top = `${y}px`; knopf.set(n.id, b);
      b.setAttribute('aria-label', `${NAME[art(n)]}${n.reward ? ` mit ${TROOPS[n.reward].name}` : ''}, Station ${n.col + 1}${can ? '' : ', noch nicht erreichbar'}`);
      const show = () => { if (!taken) { tafel.innerHTML = o.info(n); lights(n); paint(n); } }, off = () => { if (!taken) { ruhe(); lights(); paint(); } };
      b.onpointerenter = b.onfocus = show; b.onpointerleave = b.onblur = off; b.onclick = () => can ? pick(n) : show(); box.append(b);
    }
    paint(); ruhe(); document.querySelector('#screens')!.append(el);
    if (o.auto()) setTimeout(() => pick(open[Math.floor(Math.random() * open.length)]!), 60);
  });
}
