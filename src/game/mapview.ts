/** Die Wegkarte: echter Boden im Dunkeln (`wegboden.ts`), darauf eine geschmiedete Münze je Feld. Form, Zeichen und Farbe sind je Feldart immer gleich.
 *  Hell und groß ist nur, was jetzt geht. Am Ende des Wegs steht der Boss selbst. */
import { GLUT } from './brand.ts';
import { TROOPS } from '../core/data.ts';
import { aktName } from './akte.ts';
import { chef, etappe, felder, paths } from '../core/run.ts';
import type { MapNode, Run } from '../core/run.ts';
import type { NodeKind } from '../core/map.ts';
import { BILD } from './assets.ts';
import { CHEFTEXT } from './chef/texte.ts';
import { leisteHtml } from './leiste.ts';
import type { Muenze, Wegboden, Weglicht, Wegort } from './wegboden.ts';

type P = [number, number]; type Ctx = CanvasRenderingContext2D;
export const NAME: Record<NodeKind, string> = { kampf: 'Kampf', besonders: 'Besonderer Gegner', ereignis: 'Ereignis', shop: 'Shop', feuer: 'Lagerfeuer', boss: 'Boss' };
/** Reihenfolge im Streifen `weg_muenze_*` (tools/art/wege/muenzen.py). */
const STREIFEN: NodeKind[] = ['kampf', 'besonders', 'ereignis', 'shop', 'feuer', 'boss'];
/** Licht, das eine Münze jeder Art abgibt. */
const FARBE: Record<NodeKind, readonly [number, number, number]> = { kampf: [.72, .82, 1], besonders: [1, .26, .16], ereignis: [.62, .36, 1], shop: [1, .36, .72], feuer: [1, .52, .16], boss: [1, .24, .14] };
const START: P = [132, 490], WEG: Record<string, Wegort> = { /* Dielen: der Speicherboden passt */ kueste: 'speicher', wald: 'wald', machandel: 'wald', moor: 'wald', schloss: 'schloss', dach: 'dach', stadt: 'stadt', lebkuchen: 'lebkuchen', hoehle: 'hoehle', schlaf: 'schlaf', theater: 'theater', hoelle: 'hoelle', winter: 'winter', hohlweg: 'hohlweg', gruft: 'gruft', dorn: 'dorn', teich: 'teich', thronsaal: 'thronsaal', speicher: 'speicher', ballsaal: 'ballsaal', /* spart Platz: der Waldboden passt */ birken: 'wald', rosen: 'winter', /* ebenso der Uferboden des Teichs */ brunnen: 'teich', /* ebenso das Pflaster der Stadt */ dorf: 'stadt' };
/** Felder liegen auf festen Linien, damit jeder Weg auf einen Blick zu verfolgen ist. */
export const pos = (n: MapNode): P => n.kind === 'boss' ? [1484, 490] : [298 + n.col * 1036 / (n.von - 2), 490 + (n.row - 1.5) * 178];
/** Feldart, wie sie auf der Karte steht: Die Zahnfee tarnt ihr Bossfeld als Kiosk. */
const art = (n: MapNode): NodeKind => n.tarnung ?? n.kind;
/** Großes Bild des Bosses am Ziel: am liebsten die Nahaufnahme aus seinem Intro. */
const NAH: Record<string, string> = { altwolf: 'wolf', dasirrlicht: 'irrlicht', /* noch verkleidet */ hexe: 'hexe_oma' };
export const zielbild = (c: string): [string, boolean] => { const n = `p_intro_${NAH[c] ?? c}_nah`; return BILD[n] ? [BILD[n]!, true] : [BILD['p_' + c] ?? '', false]; };

const imgs = new Map<string, HTMLImageElement>();
async function img(n: string): Promise<HTMLImageElement> { let i = imgs.get(n); if (!i) { i = new Image(); i.src = BILD[n]!; imgs.set(n, i); } await i.decode().catch(() => {}); return i; }

/** Leicht geschwungener Weg von Rand zu Rand. Der Bogen bleibt klein, damit man ihm auf einen Blick folgt. */
interface Bahn { a: P; b: P; m: P; L: number; }
function bahn(a: P, b: P, ra: number, rb: number, seed: number): Bahn {
  const w = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x0 = ra + 8, x1 = L - rb - 8, c = Math.cos(w), s = Math.sin(w), k = ((seed * 37 % 11) - 5) * 2.2, mx = (x0 + x1) / 2;
  return { a: [a[0] + c * x0, a[1] + s * x0], b: [a[0] + c * x1, a[1] + s * x1], m: [a[0] + c * mx - s * k, a[1] + s * mx + c * k], L: x1 - x0 };
}
const punkt = (w: Bahn, u: number): P => [(1 - u) ** 2 * w.a[0] + 2 * u * (1 - u) * w.m[0] + u * u * w.b[0], (1 - u) ** 2 * w.a[1] + 2 * u * (1 - u) * w.m[1] + u * u * w.b[1]];
type Aussehen = 'gold' | 'hell' | 'normal' | 'matt' | 'war';
function way(g: Ctx, w: Bahn, look: Aussehen): void {
  if (w.L < 6) return; const strich = (c: string, b: number) => { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); g.moveTo(...w.a); g.quadraticCurveTo(...w.m, ...w.b); g.stroke(); }; g.save(); g.lineCap = 'round';
  if (look === 'gold') { strich('#0008', 14); g.shadowColor = '#ff7a1a'; g.shadowBlur = 26; strich('#ffb04a', 6); g.shadowBlur = 0; strich('#fff3d6', 2.2); }
  else if (look === 'war') { strich('#0009', 12); g.shadowColor = '#ff5a14'; g.shadowBlur = 12; strich('#9a4a1c', 4); }
  else { // Trittsteine: Punkte in gleichem Abstand
    const n = Math.max(2, Math.round(w.L / 17)), [c, r, al] = look === 'hell' ? ['#ffe9c4', 3.8, .95] as const : look === 'normal' ? ['#cfd6e8', 3.2, .62] as const : ['#aeb4c4', 2.2, .16] as const;
    for (let i = 0; i <= n; i++) { const [x, y] = punkt(w, i / n); g.globalAlpha = al * .8; g.fillStyle = '#000'; g.beginPath(); g.arc(x + 1, y + 2, r + 2, 0, 7); g.fill(); g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  g.restore();
}
/** Zeichen für die Tafel, dieselbe Münze wie auf dem Boden. */
export const muenzeHtml = (k: NodeKind): string => `<i class="mz" style="background-image:url(${BILD.weg_muenze_m});background-position:${STREIFEN.indexOf(k) * 20}% 0"></i>`;
const legende = (): string => `<div class="legende">${(['kampf', 'besonders', 'ereignis', 'shop', 'feuer'] as const).map(k => `<span>${muenzeHtml(k)}${NAME[k]}</span>`).join('')}</div>`;

export interface MapUi { boden: Wegboden; /** Bild und Farbe des Helden. */ held: { bild: string; farbe: string }; info: (n: MapNode) => string; karten: () => void; auto: () => boolean; ruhig: boolean; tick: (f: (dt: number) => boolean) => void; /** Brennt die Karte vom gewählten Feld her weg, und brennt sie am Anfang frei. */ zu?: (x: number, y: number, farbe: readonly [number, number, number]) => Promise<void>; frei?: (x: number, y: number) => void; /** Zum ersten Mal in dieser Etappe: Der Blick geht erst zum Boss. */ neu?: boolean; }
/** Zeigt die Map und wartet auf die Wahl des nächsten Felds. */
export async function showMap(run: Run, o: MapUi): Promise<MapNode> {
  const el = document.createElement('div'); el.className = 'screen map'; const at = run.way.at(-1), now: P = at === undefined ? START : pos(run.map[at]!), open = paths(run), openIds = new Set(open.map(n => n.id)), done = new Set(run.way), c = chef(run), boss = run.map.find(n => n.kind === 'boss')!, kiosk = boss.tarnung === 'shop', [zb, nah] = kiosk ? [BILD.ort_shop!, true] : zielbild(c);
  /** Alle Felder, die von hier aus noch zu erreichen sind. */
  const after = (from: MapNode[]) => { const s = new Set<number>(), go = (n: MapNode) => { if (s.has(n.id)) return; s.add(n.id); n.next.forEach(i => go(run.map[i]!)); }; from.forEach(go); return s; }, reach = after(open);
  const radius = (n: MapNode): number => (n.kind === 'boss' ? 66 : openIds.has(n.id) ? 57 : done.has(n.id) ? 44 : reach.has(n.id) ? 52 : 36) * (art(n) === 'ereignis' ? 1.08 : 1);
  el.innerHTML = `<img class="ziel ${nah ? '' : 'frei'} ${kiosk ? 'kiosk' : ''}" src="${zb}" alt=""><canvas width="1920" height="1080"></canvas><canvas class="glut" width="960" height="540"></canvas><header><h2>${etappe(c).name}</h2><p>${aktName(run.route, run.akt)}<br>Station ${open[0]!.col + 1} von ${felder(c)}</p></header>${leisteHtml(run)}<div class="felder"></div><div class="ich" style="--h:${o.held.farbe}"><img src="${BILD[o.held.bild]}" alt=""></div><div class="zielname"><small>Am Ende des Wegs</small><h3>${kiosk ? 'Der Nachtkiosk' : CHEFTEXT[c].name}</h3></div><div class="tafel"></div>`;
  const g = el.querySelector('canvas')!.getContext('2d')!, box = el.querySelector('.felder')!, ich = el.querySelector<HTMLElement>('.ich')!, tafel = el.querySelector<HTMLElement>('.tafel')!, zielEl = el.querySelector('.ziel')!, knopf = new Map<number, HTMLElement>();
  const put = (p: P) => { ich.style.transform = `translate(${p[0]}px,${p[1]}px)`; }; put(now); el.querySelector<HTMLButtonElement>('.deck')!.onclick = o.karten;
  const edges = [...run.map.filter(n => n.col === 0).map(n => ({ from: -1, n })), ...run.map.flatMap(f => f.next.map(i => ({ from: f.id, n: run.map[i]! })))], here = at ?? -1;
  /** Kamera über dem Weg: Boden und Felder rücken zusammen. (x, y) kommt um `hin` zur Mitte, z ist die Vergrößerung. Über den Rand schaut sie nie hinaus. */
  const kamera = (x: number, y: number, z: number, hin: number): void => { const halt = (v: number, p: number, w: number): number => Math.max((w - p) * (1 - z), Math.min(p * (z - 1), v)), t = z === 1 ? '' : `translate(${halt((960 - x) * hin, x, 1920).toFixed(2)}px,${halt((540 - y) * hin, y, 1080).toFixed(2)}px) scale(${z.toFixed(4)})`; for (const e of [el, o.boden.canvas]) { e.style.transformOrigin = `${x}px ${y}px`; e.style.transform = t; } };
  el.style.setProperty('--nah', String(open[0]!.col / Math.max(1, felder(c) - 1)));
  const hx = o.held.farbe, HELDC = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16) / 255) as [number, number, number];
  const lights = (hot?: MapNode, me: P = now) => {
    const L: Weglicht[] = [{ x: me[0], y: me[1], h: 110, r: 250, s: 1.25, c: HELDC }]; if (hot) { const [x, y] = pos(hot); L.unshift({ x, y: y + 30, h: 90, r: 250, s: 1.7, c: FARBE[art(hot)] }); }
    for (const n of open) if (n !== hot) { const [x, y] = pos(n); L.push({ x, y: y + 26, h: 85, r: 220, s: 1.5, c: FARBE[art(n)] }); }
    for (const n of run.map) if (!openIds.has(n.id) && n !== hot && (reach.has(n.id) && art(n) !== 'kampf' || n.kind === 'boss')) { const [x, y] = pos(n); L.push({ x, y: y + 16, h: 64, r: n.kind === 'boss' ? 210 : art(n) === 'feuer' ? 150 : 110, s: n.kind === 'boss' ? 1.7 : art(n) === 'feuer' ? 1.1 : .55, c: FARBE[art(n)] }); } run.way.slice(0, -1).slice(-6).forEach(i => { const [x, y] = pos(run.map[i]!); L.push({ x, y: y + 20, h: 40, r: 95, s: .7, c: [1, .42, .12] }); }); o.boden.licht = L;
  };
  const zeichen = await img('weg_muenze_g'); await Promise.all([...new Set(run.map.filter(n => n.reward).map(n => 'p_' + n.reward))].map(img));
  /** Ohne `hot`: was geht jetzt, was kommt später. Mit `hot`: welche Wege zu diesem Feld führen und welche von dort weiter. */
  let gold: Bahn[] = [];
  const paint = (hot?: MapNode) => {
    const h = hot && reach.has(hot.id) ? hot : undefined, on = h && after([h]), to = h && new Set([...reach].filter(i => after([run.map[i]!]).has(h.id))); gold = []; g.clearRect(0, 0, 1920, 1080);
    const ordered = edges.map(e => {
      const i = run.way.indexOf(e.n.id), walked = i >= 0 && (i ? run.way[i - 1] : -1) === e.from, start = e.from === here && openIds.has(e.n.id), live = start || (reach.has(e.from) && reach.has(e.n.id));
      const look: Aussehen = walked ? 'war' : !live ? 'matt' : !h ? (start ? 'gold' : 'normal') : to!.has(e.n.id) && (start || to!.has(e.from)) ? 'gold' : on!.has(e.from) ? 'hell' : 'matt'; return { ...e, look };
    }).sort((a, b) => +(a.look !== 'matt') - +(b.look !== 'matt'));
    for (const e of ordered) { const w = bahn(e.from < 0 ? START : pos(run.map[e.from]!), pos(e.n), e.from < 0 && here >= 0 ? 0 : e.from === here ? 58 : radius(run.map[e.from]!), radius(e.n), e.from * 7 + e.n.id); way(g, w, e.look); if (e.look === 'gold') gold.push(w); }
    for (const n of run.map) {
      if (n.id === at) continue; const [x, y] = pos(n), R = radius(n), zu = !!to?.has(n.id), an = h ? zu : openIds.has(n.id), weg = !reach.has(n.id), matt = weg ? done.has(n.id) ? .45 : .74 : h && !zu && !on!.has(n.id) ? .6 : 0, q = R * 2.32, k = STREIFEN.indexOf(art(n));
      if (matt) { const v = g.createRadialGradient(x, y, R * .8, x, y, R * 1.35); v.addColorStop(0, `rgba(4,3,8,${matt})`); v.addColorStop(1, 'rgba(4,3,8,0)'); g.fillStyle = v; g.fillRect(x - R * 1.4, y - R * 1.4, R * 2.8, R * 2.8); }
      if (!weg) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = n === hot ? .9 : an || n === boss ? .62 : matt ? .08 : .30; if (an || n === hot || n === boss) { g.shadowColor = `rgb(${FARBE[art(n)].map(v => v * 255 | 0).join()})`; g.shadowBlur = 30; } g.drawImage(zeichen, k * 240, 0, 240, 240, x - q / 2, y - q / 2, q, q); g.restore(); }
      const t = n.reward ? imgs.get('p_' + n.reward) : undefined;
      if (t?.naturalWidth && !weg) { const s = 58 / Math.max(t.naturalWidth, t.naturalHeight); g.save(); g.globalAlpha = matt ? .4 : 1; g.translate(x + R * .80, y - R * .74); g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fillStyle = '#0b1118'; g.fill(); g.strokeStyle = '#7fe0d0'; g.lineWidth = 2.5; g.stroke(); g.clip(); g.drawImage(t, -t.naturalWidth * s / 2, -t.naturalHeight * s / 2, t.naturalWidth * s, t.naturalHeight * s); g.restore(); }
      knopf.get(n.id)?.classList.toggle('zu', !h || zu); knopf.get(n.id)?.classList.toggle('hot', n === hot);
    }
    zielEl.classList.toggle('an', hot === boss || openIds.has(boss.id));
  };
  await Promise.all([o.boden.show(WEG[etappe(c).ort] ?? 'wald', run.map.filter(n => n.id !== at).map((n): Muenze => { const [x, y] = pos(n); return { x, y, r: radius(n), art: STREIFEN.indexOf(art(n)) }; })), document.fonts.load("700 64px 'Pirata One'", '?')]); lights();
  // Glut wandert auf den goldenen Wegen in Laufrichtung.
  const gl = el.querySelector<HTMLCanvasElement>('.glut')!.getContext('2d')!, funke = document.createElement('canvas'); funke.width = funke.height = 32; { const f = funke.getContext('2d')!, v = f.createRadialGradient(16, 16, 0, 16, 16, 16); v.addColorStop(0, '#fff3cf'); v.addColorStop(.18, '#ffb648'); v.addColorStop(.5, '#ff5a1440'); v.addColorStop(1, '#ff5a1400'); f.fillStyle = v; f.fillRect(0, 0, 32, 32); }
  const bunt = new Map<NodeKind, HTMLCanvasElement>(), funkeIn = (k: NodeKind): HTMLCanvasElement => { let b = bunt.get(k); if (!b) { b = document.createElement('canvas'); b.width = b.height = 32; const f = b.getContext('2d')!, v = f.createRadialGradient(16, 16, 0, 16, 16, 16), c = FARBE[k].map(z => z * 255 | 0).join(); v.addColorStop(0, '#fff'); v.addColorStop(.2, `rgb(${c})`); v.addColorStop(.5, `rgba(${c},.25)`); v.addColorStop(1, `rgba(${c},0)`); f.fillStyle = v; f.fillRect(0, 0, 32, 32); bunt.set(k, b); } return b; };
  const spur: { x: number; y: number; t: number; v: number }[] = []; let zeit = 0; o.tick(dt => {
    zeit += o.ruhig ? 0 : dt; gl.clearRect(0, 0, 960, 540); gl.globalCompositeOperation = 'lighter'; const rnd = (i: number) => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); };
    gold.forEach((w, j) => { const n = Math.max(3, Math.round(w.L / 14)); for (let i = 0; i < n; i++) { const s = rnd(i + j * 31), u = (zeit * (.32 + .22 * s) + s * 7) % 1, [x, y] = punkt(w, u), auf = u * (1 - u) * 4, d = (rnd(i * 3 + j) - .5) * 18, q = (6 + 10 * rnd(i + 9)) * (.4 + .6 * auf); gl.globalAlpha = auf * (.6 + .4 * Math.sin(zeit * 11 + i * 3)); gl.drawImage(funke, (x + d * .4) / 2 - q / 2, (y - auf * (4 + 18 * s) + d * .5) / 2 - q / 2, q, q); } });
    // Über jedem Feld, das jetzt geht, steigen Funken in seiner Farbe auf.
    if (!el.classList.contains('geht')) open.forEach((n, j) => { const [x, y] = pos(n), f = funkeIn(art(n)), R = radius(n); for (let i = 0; i < 16; i++) { const s = rnd(i * 5 + j * 47), u = (zeit * (.16 + .2 * s) + s * 9) % 1, w = rnd(i * 11 + j) * 6.28, auf = Math.min(1, u * 5) * (1 - u), q = (5 + 9 * rnd(i + 3)) * (1 - u * .5); gl.globalAlpha = auf * .9; gl.drawImage(f, (x + Math.cos(w) * R * .95 + Math.sin(zeit * 1.3 + i) * 7 * u) / 2 - q / 2, (y + Math.sin(w) * R * .8 - u * (60 + 70 * s)) / 2 - q / 2, q, q); } });
    // Glut unter den Füßen des Helden, sie steigt auf und verlischt
    for (let i = spur.length - 1; i >= 0; i--) { const q = spur[i]!; q.t += dt; const k = q.t / 1.1; if (k >= 1) { spur.splice(i, 1); continue; } const b = (7 + 9 * q.v) * (1 - k * .7); gl.globalAlpha = (1 - k) * .95; gl.drawImage(funke, (q.x + Math.sin(q.t * 5 + q.v * 9) * 9) / 2 - b, (q.y - q.t * (30 + 80 * q.v)) / 2 - b, b * 2, b * 2); }
    return !el.classList.contains('weg');
  });
  const ruhe = () => { tafel.innerHTML = `<div><h3>${at === undefined ? 'Wo gehst du los?' : 'Wohin gehst du?'}</h3><p>Was leuchtet, geht jetzt. Zeig auf ein Feld, dann siehst du den Weg dorthin.</p></div>${legende()}`; };
  return new Promise(res => {
    let taken = false, fahrt = !o.ruhig && !o.auto();
    const pick = (n: MapNode) => {
      if (taken || !openIds.has(n.id)) return; taken = true; const to = pos(n), w = bahn(now, to, 0, 0, here * 7 + n.id), von: P = [...now], dauer = o.ruhig ? .5 : .95; let t = 0, brennt = false; fahrt = false; el.classList.add('geht');
      const gang = (u: number): P => u <= 0 ? von : u >= 1 ? to : punkt({ ...w, a: von, b: to }, u), weg = (): void => { el.classList.add('weg'); el.remove(); kamera(0, 0, 1, 0); o.boden.hide(); res(n); };
      o.tick(dt => {
        t += dt; const k = Math.min(1, t / dauer), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, p = gang(e); if (!o.ruhig) { const hub = Math.abs(Math.sin(e * Math.PI * 4)) * 9 * Math.sin(k * Math.PI); put([p[0], p[1] - hub]); if (k < 1) for (let i = 0; i < 2; i++) spur.push({ x: p[0] + (Math.random() - .5) * 46, y: p[1] + 40 + Math.random() * 12, t: 0, v: Math.random() }); } else put(p); lights(n, p);
        // Auf halbem Weg senkt sich der Blick, am Feld geht es hinein
        const z = Math.max(0, (t - dauer * .55) / .95), f = z ** 2.2; if (!o.ruhig) kamera(to[0], to[1], 1 + 2.4 * f, Math.min(1, f * 1.1));
        if (k >= 1 && !brennt) { brennt = true; void (o.zu ? o.zu(to[0] + (960 - to[0]) * .55, to[1] + (540 - to[1]) * .55, art(n) === 'kampf' ? GLUT : FARBE[art(n)]) : Promise.resolve()).then(weg); } return !el.classList.contains('weg');
      });
    };
    for (const n of run.map) {
      if (n.id === at) continue; const b = document.createElement('button'), [x, y] = pos(n), can = openIds.has(n.id); b.className = `feld ${can ? 'opt' : ''} ${n.kind}`; b.style.left = `${x}px`; b.style.top = `${y}px`; b.style.setProperty('--f', `rgb(${FARBE[art(n)].map(v => v * 255 | 0).join()})`); knopf.set(n.id, b);
      b.setAttribute('aria-label', `${NAME[art(n)]}${n.reward ? ` mit ${TROOPS[n.reward].name}` : ''}, Station ${n.col + 1}${can ? '' : ', noch nicht erreichbar'}`); if (reach.has(n.id) && n.kind !== 'boss') b.innerHTML = `<span>${n.raetsel ? 'Rätsel' : n.kind === 'besonders' ? 'Besonders' : NAME[art(n)]}</span>`;
      const show = () => { if (!taken) { tafel.innerHTML = o.info(n); lights(n); paint(n); } }, off = () => { if (!taken) { ruhe(); lights(); paint(); } };
      b.onpointerenter = b.onfocus = show; b.onpointerleave = b.onblur = off; b.onclick = () => can ? pick(n) : show(); box.append(b);
    }
    paint(); ruhe(); document.querySelector('#screens')!.append(el); o.frei?.(o.neu && fahrt ? 1500 : now[0], now[1]);
    // Ankommen: in einer neuen Etappe vom Boss den ganzen Weg zurück zum Helden, sonst kurz vom Helden aus aufziehen. Ein Klick kürzt ab
    if (fahrt) {
      let t = 0; const lang = o.neu ? 2.9 : .85, [bx, by]: P = [1500, 470]; if (o.neu) { el.classList.add('schwenk'); kamera(bx, by, 1.75, .9); } else kamera(now[0], now[1], 1.22, .12); const halt = (): void => { t = lang; }; el.addEventListener('pointerdown', halt, { once: true });
      o.tick(dt => { if (!fahrt || taken) { el.classList.remove('schwenk'); return false; } t += dt; const k = Math.min(1, t / lang); if (!o.neu) { const e = (1 - k) ** 3; kamera(now[0], now[1], 1 + .22 * e, .12 * e); }
        else { const q = Math.max(0, Math.min(1, (t - 1.05) / 1.25)), e = q * q * (3 - 2 * q), r = Math.max(0, (t - 2.05) / (lang - 2.05)), a = r * r * (3 - 2 * r); kamera(bx + (now[0] - bx) * e, by + (now[1] - by) * e, 1 + (.75 - .3 * e + .05 * Math.min(1, t)) * (1 - a), .9 * (1 - a)); }
        if (k < 1) return true; fahrt = false; kamera(0, 0, 1, 0); el.classList.remove('schwenk'); return false; });
    }
    if (o.auto()) setTimeout(() => pick(open[Math.floor(Math.random() * open.length)]!), 60);
  });
}
