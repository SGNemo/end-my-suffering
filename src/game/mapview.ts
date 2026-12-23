/** Die Map: ein schwarzer Stich mit einheitlichen Zeichen und Wegen. Der Stilbruch eines Ereignisses kommt erst im Ereignis selbst. */
import { TROOPS } from '../core/data.ts';
import { paths } from '../core/run.ts';
import type { MapNode, Run } from '../core/run.ts';
import type { NodeKind } from '../core/map.ts';
import { BILD } from './assets.ts';
import type { Licht, Ort, Orte } from './orte.ts';

type P = [number, number]; type Ctx = CanvasRenderingContext2D;
const START: P = [150, 506], WARM = [1, .62, .26] as const, TINTE = '#060509', BEIN = '#d9d1c3', GOLD = '#ffc46a', GLUT = '#ff9a3a';
/** Ort und Farbe jedes Ereignisses und des Shops. Gilt nur im Ereignis, nicht auf der Map. */
export const STILE: Record<string, { ort: Ort; hex: string }> = {
  brunnen: { ort: 'brunnen', hex: '#ffd884' }, riesenkind: { ort: 'riesenkind', hex: '#ff9ac0' }, suppe: { ort: 'suppe', hex: '#9aff4a' }, fuchs: { ort: 'fuchs', hex: '#ff9a3a' }, galgen: { ort: 'galgen', hex: '#b09aff' }, shop: { ort: 'shop', hex: '#ff5ac0' },
};
export const NAME: Record<NodeKind, string> = { kampf: 'Kampf', besonders: 'Besonderer Gegner', ereignis: 'Ereignis', shop: 'Shop', feuer: 'Lagerfeuer', boss: 'Boss' };
const RAD: Record<NodeKind, number> = { kampf: 40, besonders: 46, ereignis: 46, shop: 41, feuer: 44, boss: 92 };
/** Felder liegen auf festen Linien, damit jeder Weg auf einen Blick zu verfolgen ist. */
export const pos = (n: MapNode): P => n.kind === 'boss' ? [1738, 506] : [344 + n.col * 166, 506 + (n.row - 1.5) * 164];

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
/** `hell` 0 bis 1: wie deutlich ein Feld zu sehen ist. `an`: jetzt wählbar oder auf dem gezeigten Weg. */
function field(g: Ctx, n: { kind: NodeKind; reward?: string }, [x, y]: P, hell: number, an: boolean, done = false, R = RAD[n.kind]): void {
  const k = n.kind, c = done ? '#8f8577' : k === 'feuer' ? GLUT : an || k === 'boss' ? '#fff0d2' : BEIN, z = R / RAD[k];
  g.save(); g.translate(x, y); g.lineJoin = 'round'; shape(g, k, R); g.fillStyle = TINTE; g.fill(); g.globalAlpha = hell;
  const f = g.createRadialGradient(0, -R * .4, 0, 0, 0, R * 1.2); f.addColorStop(0, an ? '#3a2c1c' : '#221f29'); f.addColorStop(1, '#0a090e'); g.fillStyle = f; g.fill();
  g.save(); g.clip(); g.strokeStyle = '#ffffff14'; g.lineWidth = 1.4; for (let i = -R * 2; i < R * 2; i += 6) { g.beginPath(); g.moveTo(i, -R * 1.2); g.lineTo(i + R * .8, R * 1.2); g.stroke(); } g.restore();
  if (k === 'boss') { const p = imgs.get('p_gloeckner'); if (p?.naturalWidth) { const q = R * 1.6 / Math.max(p.naturalWidth, p.naturalHeight); g.filter = 'grayscale(.85) brightness(1.25)'; g.drawImage(p, -p.naturalWidth * q / 2, -p.naturalHeight * q / 2, p.naturalWidth * q, p.naturalHeight * q); g.filter = 'none'; } }
  else { g.save(); const q = R / 40 * (k === 'besonders' ? .84 : k === 'ereignis' ? .87 : .9); g.scale(q, q); mark(g, k, c); g.restore(); }
  shape(g, k, R); g.strokeStyle = TINTE; g.lineWidth = 11 * z; g.stroke(); g.strokeStyle = an ? GOLD : c; g.lineWidth = (an ? 5 : 3.2) * z; g.stroke(); if (k === 'boss') { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R + 11, 0, 7); g.stroke(); }
  const t = n.reward && k === 'kampf' ? imgs.get('p_' + n.reward) : undefined;
  if (t?.naturalWidth) { const q = 40 / Math.max(t.naturalWidth, t.naturalHeight); g.translate(31, 31); g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fillStyle = '#17141d'; g.fill(); g.strokeStyle = TINTE; g.lineWidth = 8; g.stroke(); g.strokeStyle = c; g.lineWidth = 2.6; g.stroke(); g.filter = 'grayscale(1) brightness(1.7)'; g.drawImage(t, -t.naturalWidth * q / 2, -t.naturalHeight * q / 2, t.naturalWidth * q, t.naturalHeight * q); }
  g.restore();
}
/** Ein Weg ist ein gerader Strich mit Pfeilspitze, von Rand zu Rand. */
function way(g: Ctx, a: P, b: P, ra: number, rb: number, look: 'gold' | 'hell' | 'normal' | 'matt' | 'war'): void {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x0 = ra + 11, x1 = L - rb - 11; if (x1 - x0 < 8) return;
  const [c, w, al] = { gold: [GOLD, 8, 1], hell: ['#fff0d2', 6, 1], normal: [BEIN, 4, .72], matt: [BEIN, 3, .13], war: ['#a8713a', 5, .9] }[look] as [string, number, number], s = 7 + w * 1.3;
  g.save(); g.translate(...a); g.rotate(an); g.globalAlpha = al; g.lineCap = 'round'; g.lineJoin = 'round';
  const draw = () => { g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1 - s, 0); g.stroke(); g.beginPath(); g.moveTo(x1, 0); g.lineTo(x1 - s * 1.35, -s * .72); g.lineTo(x1 - s * 1.35, s * .72); g.closePath(); g.stroke(); g.fill(); };
  if (look !== 'matt') { g.strokeStyle = g.fillStyle = TINTE; g.lineWidth = w + 9; draw(); }
  g.strokeStyle = g.fillStyle = c; g.lineWidth = w; if (look === 'gold') { g.shadowColor = '#ff9a3a'; g.shadowBlur = 18; } g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1 - s, 0); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(x1, 0); g.lineTo(x1 - s * 1.35, -s * .72); g.lineTo(x1 - s * 1.35, s * .72); g.closePath(); g.stroke(); g.fill(); g.restore();
}
/** Zeichenerklärung, mit denselben Zeichen wie auf der Map. */
function legende(): HTMLElement {
  const d = document.createElement('div'); d.className = 'legende';
  for (const k of ['kampf', 'besonders', 'feuer', 'ereignis', 'shop'] as const) { const s = document.createElement('span'), c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d')!; g.scale(2, 2); field(g, { kind: k }, [36, 36], 1, false, false, 27); s.append(c, NAME[k]); d.append(s); } return d;
}

export interface MapUi { orte: Orte; info: (n: MapNode) => string; karten: () => void; auto: () => boolean; tick: (f: (dt: number) => boolean) => void; }
/** Zeigt die Map und wartet auf die Wahl des nächsten Felds. */
export async function showMap(run: Run, o: MapUi): Promise<MapNode> {
  const el = document.createElement('div'); el.className = 'screen map'; const at = run.way.at(-1), now: P = at === undefined ? START : pos(run.map[at]!), open = paths(run), openIds = new Set(open.map(n => n.id)), done = new Set(run.way);
  /** Alle Felder, die von hier aus noch zu erreichen sind. */
  const after = (from: MapNode[]) => { const s = new Set<number>(), go = (n: MapNode) => { if (s.has(n.id)) return; s.add(n.id); n.next.forEach(i => go(run.map[i]!)); }; from.forEach(go); return s; }, reach = after(open);
  el.innerHTML = `<header><h2>${at === undefined ? 'Wo gehst du los?' : 'Wohin gehst du?'}</h2><p>Etappe ${open[0]!.col + 1} von 9 · Leben ${run.hp} von ${run.maxHp} · ${run.zaehne} ${run.zaehne === 1 ? 'Zahn' : 'Zähne'}</p></header><canvas width="1920" height="1080"></canvas><div class="felder"></div><img class="ich" src="${BILD.p_held}" alt=""><button class="ecke deck">Karten</button><div class="tafel"></div>`;
  const g = el.querySelector('canvas')!.getContext('2d')!, box = el.querySelector('.felder')!, ich = el.querySelector<HTMLElement>('.ich')!, tafel = el.querySelector('.tafel')!, knopf = new Map<number, HTMLElement>();
  const put = (p: P) => { ich.style.transform = `translate(${p[0]}px,${p[1]}px)`; }; put(now); el.querySelector<HTMLButtonElement>('.deck')!.onclick = o.karten;
  const edges = [...run.map.filter(n => n.col === 0).map(n => ({ from: -1, n })), ...run.map.flatMap(f => f.next.map(i => ({ from: f.id, n: run.map[i]! })))], here = at ?? -1;
  const lights = (hot?: MapNode, me: P = now) => {
    const L: Licht[] = [{ x: me[0], y: me[1], r: 190, s: .8, c: WARM }]; for (const n of open) { const [x, y] = pos(n); L.push({ x, y, r: n === hot ? 200 : 125, s: n === hot ? 1.1 : .55, c: WARM }); } if (hot && !openIds.has(hot.id)) { const [x, y] = pos(hot); L.push({ x, y, r: 150, s: .6, c: WARM }); } o.orte.licht = L;
  };
  /** Ohne `hot`: was geht jetzt, was kommt später. Mit `hot`: welche Wege zu diesem Feld führen und welche von dort weiter. */
  const paint = (hot?: MapNode) => {
    const h = hot && reach.has(hot.id) ? hot : undefined, on = h && after([h]), to = h && new Set([...reach].filter(i => after([run.map[i]!]).has(h.id)));
    g.clearRect(0, 0, 1920, 1080); const sh = g.createLinearGradient(0, 0, 1920, 0); sh.addColorStop(0, '#04030700'); sh.addColorStop(.14, '#04030788'); sh.addColorStop(1, '#04030788'); g.fillStyle = sh; g.fillRect(0, 0, 1920, 1080);
    const ordered = edges.map(e => {
      const i = run.way.indexOf(e.n.id), walked = i >= 0 && (i ? run.way[i - 1] : -1) === e.from, start = e.from === here && openIds.has(e.n.id), live = start || (reach.has(e.from) && reach.has(e.n.id));
      const look = walked ? 'war' : !live ? 'matt' : !h ? (start ? 'gold' : 'normal') : to!.has(e.n.id) && (start || to!.has(e.from)) ? 'gold' : on!.has(e.from) ? 'hell' : 'matt'; return { ...e, look } as const;
    }).sort((a, b) => +(a.look !== 'matt') - +(b.look !== 'matt'));
    for (const e of ordered) way(g, e.from < 0 ? START : pos(run.map[e.from]!), pos(e.n), e.from < 0 ? 66 : RAD[run.map[e.from]!.kind], RAD[e.n.kind] + (e.n.kind === 'boss' ? 11 : e.n.kind === 'kampf' ? 0 : 4), e.look);
    for (const n of run.map) {
      const zu = !!to?.has(n.id), an = h ? zu : openIds.has(n.id), hell = done.has(n.id) ? .7 : !reach.has(n.id) ? .16 : h && !zu && !on!.has(n.id) ? .3 : 1; field(g, n, pos(n), hell, an, done.has(n.id)); knopf.get(n.id)?.classList.toggle('zu', !h || zu);
    }
  };
  await Promise.all([o.orte.show('karte'), ...['held', 'gloeckner', ...run.map.flatMap(n => n.reward ?? [])].map(n => img('p_' + n)), document.fonts.load("700 64px 'Grenze Gotisch'", '?')]); lights();
  const ruhe = () => { const t = document.createElement('p'); t.className = 'leer'; t.textContent = 'Goldene Felder kannst du jetzt betreten. Zeig auf ein Feld, um den Weg dorthin zu sehen.'; tafel.replaceChildren(t, legende()); };
  return new Promise(res => {
    let taken = false;
    const pick = (n: MapNode) => {
      if (taken || !openIds.has(n.id)) return; taken = true; const to = pos(n); let t = 0; el.classList.add('geht');
      o.tick(dt => { t = Math.min(1, t + dt / .7); const p: P = [now[0] + (to[0] - now[0]) * t, now[1] + (to[1] - now[1]) * t]; put([p[0], p[1] - Math.abs(Math.sin(t * Math.PI * 4)) * 12]); lights(n, p); if (t < 1) return true; el.classList.add('weg'); setTimeout(() => { el.remove(); o.orte.hide(); res(n); }, 240); return false; });
    };
    for (const n of run.map) {
      const b = document.createElement('button'), [x, y] = pos(n), can = openIds.has(n.id); b.className = `feld ${can ? 'opt' : ''} ${n.kind}`; b.style.left = `${x}px`; b.style.top = `${y}px`; knopf.set(n.id, b);
      b.setAttribute('aria-label', `${NAME[n.kind]}${n.reward ? ` mit ${TROOPS[n.reward].name}` : ''}, Etappe ${n.col + 1}${can ? '' : ', noch nicht erreichbar'}`);
      const show = () => { if (!taken) { tafel.innerHTML = o.info(n); lights(n); paint(n); } }, off = () => { if (!taken) { ruhe(); lights(); paint(); } };
      b.onpointerenter = b.onfocus = show; b.onpointerleave = b.onblur = off; b.onclick = () => can ? pick(n) : show(); box.append(b);
    }
    paint(); ruhe(); document.querySelector('#screens')!.append(el);
    if (o.auto()) setTimeout(() => pick(open[Math.floor(Math.random() * open.length)]!), 60);
  });
}
