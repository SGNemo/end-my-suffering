/** Der Sandmann: 1 erst öffnet sich das trübe Auge, dann glimmt das andere in der Augenfarbe des Helden auf, der gerade gegen ihn kämpft, und Sand rinnt heraus, 2 harter Schnitt auf Mund und Hand, Sand rieselt aus dem Ärmel, 3 langsam nach außen, 4 ganze Figur auf dem Dach, die Augen im Sack gehen nacheinander auf, Name.
 *  Beide Bilder stammen von der Person und bleiben unverändert, unsere sind nur die Augen (Orte in Bildpunkten der Vorlage), der Sand und das Licht. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { Augenbild, HELD, RUHIG, augenart, irisAus, malIris } from './auge.ts';
import type { Augenart } from './auge.ts';
import { H, W, ladeBild, lage, nebel, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, NACHT: RGB = [3, 6, 11], DUNST: RGB = [120, 140, 158], SAND: RGB = [214, 184, 132];
const rgb = (h: string): [number, number, number] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
/** Sein Gesicht: aschgrau, kahl, keine Brauen. */
const GESICHT = { falten: .35, form: { hoch: 1.05, schraeg: -.18, wimpern: .1, braue: 0 }, haut: { licht: '#8b959d', schatten: '#434d56', tief: '#0b1016', glut: '#76828c' }, weiss: { oben: '#252b32', unten: '#c6ced4' }, haar: { dunkel: '#0b0b10', bahn: '#1b1c26', hell: '#3a3c4c', kante: '#8a8ca0' }, frisur: 'keine', schimmer: '#5a6670' } as const;
/** Sein eigenes Auge: weißlich trüb, leuchtet nie. */
export const SAND_TRUEB = augenart({ ...GESICHT, iris: irisAus('#8f918c', '#6c7680'), pupille: 'oval', licht: ['#8a8c88', '#565a5c', '#2c3034'] });
/** Das andere sieht aus wie das des Helden, der vor ihm steht. */
export const sandAuge = (art: Augenart): Augenart => augenart({ ...GESICHT, iris: art.iris, pupille: art.pupille, licht: art.licht });
let gegner: Augenart = HELD;
/** Beim Wählen des Helden: wessen Auge er trägt, im Intro und im Kampf. */
export const sandHeld = (art: Augenart): void => { gegner = art; };
export const sandGegner = (): Augenart => gegner;

const AUGEN: { x: number; y: number; R: number; trueb: boolean; m: P[] }[] = [
  { x: 318.6, y: 398.2, R: 17.4, trueb: true, m: [[273.5, 390.5], [300, 398.6], [321, 404], [335, 408], [345, 413.4], [351.4, 418.6], [340, 421], [325, 423.8], [310, 423], [298, 417], [285, 405], [277, 396]] },
  { x: 454.8, y: 401.8, R: 17.4, trueb: false, m: [[419, 420.4], [428, 414.6], [438, 411], [455, 406.6], [472, 403], [500, 397.8], [499, 404], [492, 412], [480, 421], [465, 427], [450, 427], [437, 424], [426, 421.4]] }];
const AUGEN_GANZ: { x: number; y: number; R: number; trueb: boolean; m: P[] }[] = [
  { x: 278.5, y: 524.6, R: 5, trueb: true, m: [[268.6, 525.2], [276, 525.4], [285.2, 526.2], [282, 528.2], [278, 529], [273.6, 528.6]] },
  { x: 314.6, y: 511.6, R: 6.6, trueb: false, m: [[303.8, 518.4], [308.6, 513.8], [314, 510.6], [319.6, 507.8], [323.2, 506.8], [322.6, 511], [320.4, 515], [316, 518], [311, 519.2]] }];
/** Öffnung des Sacks in der ganzen Figur. */
const SACK: P[] = [[303, 343], [328, 349], [352, 363], [385, 363], [400, 375], [412, 368], [442, 369], [470, 356], [500, 352], [526, 371], [527, 349], [553, 329], [570, 302], [573, 276], [560, 259], [548, 273], [524, 275], [508, 254], [493, 247], [452, 251], [430, 264], [430, 279], [404, 288], [396, 275], [370, 272], [356, 285], [346, 296], [350, 302], [341, 316], [330, 326], [306, 336]];
/** Augen im Sack: x, y, Halbmesser der Iris, Neigung, Farbe. In dieser Reihenfolge gehen sie auf. */
const IM_SACK: readonly (readonly [number, number, number, number, string])[] = [[446, 330, 11.5, -.1, '#ff9a1c'], [500, 318, 9.5, .22, '#2f8cff'], [394, 336, 9, -.3, '#ff3a4a'], [476, 284, 8.5, .1, '#2fe0b8'], [354, 334, 6.6, .3, '#c25cff'], [544, 300, 7, -.35, '#ff5cc4'], [424, 303, 6.8, .25, '#8fe03a'], [376, 298, 6, -.15, '#ffd23a'], [519, 345, 6.2, .5, '#8a6cff'], [450, 266, 5, .1, '#ff6a2a'], [408, 358, 5.4, .1, '#4ad0ff'], [505, 281, 5, -.3, '#ffe9c0']];

const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
const zug = (g: Ctx, L: Lage, m: P[]): void => { g.beginPath(); m.forEach(([x, y], i) => i ? g.lineTo(...L.p(x, y)) : g.moveTo(...L.p(x, y))); g.closePath(); };
/** Fertige Iris, oben im Schatten des Lids. trueb: milchiger Schleier, kein Glanz. */
/** Iris als Bild, Halbmesser 60 in der Mitte von 180 Punkten. */
export function irisbild(art: Augenart, trueb: boolean): HTMLCanvasElement {
  const R = 60, [c, g] = blatt(R * 3, R * 3); g.translate(R * 1.5, R * 1.5); malIris(g, R, 'alles', art); const kreis = (f: string | CanvasGradient) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); };
  if (trueb) { const m = g.createRadialGradient(0, R * .1, 0, 0, 0, R); m.addColorStop(0, 'rgba(222,228,228,.74)'); m.addColorStop(.6, 'rgba(192,200,202,.58)'); m.addColorStop(1, 'rgba(40,46,52,.5)'); kreis(m); }
  const v = g.createLinearGradient(0, -R, 0, R * .35); v.addColorStop(0, 'rgba(4,6,12,.62)'); v.addColorStop(1, 'rgba(4,6,12,0)'); kreis(v);
  if (!trueb) { g.fillStyle = '#fff'; for (const [x, y, r] of [[-.42, .06, .12], [.42, .46, .08]] as const) { g.beginPath(); g.ellipse(x * R, y * R, r * R, r * 1.25 * R, .3, 0, TAU); g.fill(); } }
  g.strokeStyle = 'rgba(6,8,12,.9)'; g.lineWidth = R * .09; g.beginPath(); g.arc(0, 0, R * .98, 0, TAU); g.stroke(); return c;
}
const KORN = ['#fff1cf', '#e6c994', '#c9a468', '#a57f4a'] as const;
/** Sand, der von (x, y) nach unten rieselt, b: Breite, h: Fallhöhe, k: Stärke, weht: seitlicher Zug. */
export function riesel(g: Ctx, t: number, x: number, y: number, b: number, h: number, n: number, k: number, weht = 0, gr = 1): void {
  g.save(); const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, `rgba(${SAND},${.30 * k})`); v.addColorStop(.7, `rgba(${SAND},${.12 * k})`); v.addColorStop(1, `rgba(${SAND},0)`); g.fillStyle = v; g.beginPath(); g.moveTo(x - b * .35, y); g.quadraticCurveTo(x - b * .2 + weht * .3, y + h * .5, x - b * .6 + weht, y + h); g.lineTo(x + b * .6 + weht, y + h); g.quadraticCurveTo(x + b * .2 + weht * .3, y + h * .5, x + b * .35, y); g.fill();
  for (let i = 0; i < n; i++) { const p = (zf(i, 1) + t * (.75 + .5 * zf(i, 2))) % 1, q = p ** 1.7, a = k * Math.min(1, p * 9) * (1 - sanft(.72, 1, p)) * (.45 + .55 * zf(i, 5)), s = (zf(i, 3) + zf(i, 4) - 1) * b * (.35 + .85 * p), r = gr * (.8 + 1.7 * zf(i, 6) ** 3); if (a < .03) continue;
    g.globalAlpha = a; g.fillStyle = KORN[i & 3]!; g.fillRect(x + s + weht * p * p, y + h * q - (zf(i, 7) - .3) * b * .5 * (1 - p), r, r * (1.2 + 5 * p)); } g.restore();
}
/** Feiner Sand in der Luft: zieht schräg nach oben rechts wie in der Vorlage. */
export function flug(g: Ctx, t: number, n: number, seed: number, k: number): void {
  g.save(); for (let i = 0; i < n; i++) { const nah = zf(i, seed + 3), p = (zf(i, seed) + t * (.07 + .16 * nah)) % 1, x = -80 + p * (W + 160), y = zf(i, seed + 1) * H * 1.2 - (p - .5) * 420 + 26 * Math.sin(t * 1.7 + i), r = .7 + 2.6 * nah ** 3; g.globalAlpha = k * Math.sin(Math.PI * p) * (.35 + .65 * zf(i, seed + 4)); g.fillStyle = KORN[i & 3]!; g.save(); g.translate(x, y); g.rotate(-.5); g.fillRect(0, 0, r * (2 + 3.5 * nah), r); g.restore(); } g.restore();
}
/** Loses Auge ohne Gesicht: dunkler Augapfel im Dunkel des Sacks, nur die Iris leuchtet. auf: 0 zu, 1 offen. */
export function sackauge(g: Ctx, iris: HTMLCanvasElement, f: RGB, x: number, y: number, R: number, w: number, auf: number, k: number): void {
  g.save(); g.translate(x, y); g.rotate(w); const form = (z: number) => { g.beginPath(); g.moveTo(-2.05 * R, .12 * R); g.quadraticCurveTo(-.2 * R, -2.05 * R * z, 2.05 * R, -.10 * R); g.quadraticCurveTo(.2 * R, 1.75 * R * z, -2.05 * R, .12 * R); g.closePath(); };
  const hof = g.createRadialGradient(0, 0, R * .3, 0, 0, R * 2.7); hof.addColorStop(0, 'rgba(4,4,8,.94)'); hof.addColorStop(.6, 'rgba(4,4,8,.78)'); hof.addColorStop(1, 'rgba(4,4,8,0)'); g.fillStyle = hof; g.fillRect(-3 * R, -3 * R, 6 * R, 6 * R);
  if (auf > .04) { g.save(); form(auf); g.clip(); const v = g.createRadialGradient(0, 0, R * .8, 0, 0, R * 2.1); v.addColorStop(0, `rgb(${f.map(c => Math.round(120 + c * .5))})`); v.addColorStop(1, `rgb(${f.map(c => Math.round(14 + c * .12))})`); g.fillStyle = v; g.fillRect(-2.2 * R, -2.2 * R, 4.4 * R, 4.4 * R); g.imageSmoothingQuality = 'high'; g.drawImage(iris, -1.5 * R, -1.5 * R, 3 * R, 3 * R); g.restore(); }
  form(Math.max(.03, auf)); g.lineJoin = 'round'; g.lineWidth = Math.max(1.1, R * .17); g.strokeStyle = '#050509'; g.stroke(); g.restore(); if (auf > .04) { schein(g, x, y, R * 4.2, f, .42 * k * auf); schein(g, x, y, R * 1.2, f, .30 * k * auf, .8); }
}
const HIMMEL = [[0, '#0f1317'], [.12, '#0e1218'], [.27, '#141a22'], [.40, '#212c36'], [.52, '#26323e'], [.66, '#232f3a'], [.80, '#2c3a45'], [.95, '#3a4a55'], [1, '#1a232b']] as const;
let ebene: [HTMLCanvasElement, Ctx] | undefined;
/** Vorlage, deren linker (und auf Wunsch rechter) Rand sich verliert. */
function verliert(g: Ctx, b: CanvasImageSource, L: Lage, l: number, r: number): void {
  const [c, o] = ebene ??= blatt(W, H), w = 768 * L.s, h = 1280 * L.s; o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); o.imageSmoothingQuality = 'high'; o.drawImage(b, L.x, L.y, w, h);
  const v = o.createLinearGradient(L.x, 0, L.x + w, 0); for (let i = 0; i <= 12; i++) { const k = i / 12, a = `rgba(0,0,0,${sanft(0, 1, k)})`; if (l) v.addColorStop(l * k / 768, a); if (r) v.addColorStop(1 - r * k / 768, a); } if (!l) v.addColorStop(0, '#000'); if (!r) v.addColorStop(1, '#000'); o.globalCompositeOperation = 'destination-in'; o.fillStyle = v; o.fillRect(0, 0, W, H); g.drawImage(c, 0, 0);
}

async function baue(art: Augenart): Promise<Einstellung[]> {
  const sein = sandAuge(art);
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_sandmann_nah']!), ladeBild(BILD['p_intro_sandmann_ganz']!)]), [KERN, LICHT, TIEF] = sein.licht.map(rgb) as unknown as [RGB, RGB, RGB];
  const links = new Augenbild(1920, 560, false, SAND_TRUEB), rechts = new Augenbild(1920, 560, false, sein), [tb, to] = blatt(1920, 560), [streif, so] = blatt(1920, 560);
  const TI = irisbild(SAND_TRUEB, true), LI = irisbild(sein, false), sack = IM_SACK.map(([, , , , f]) => irisbild(augenart({ iris: irisAus(f) }), false)), puls = (t: number) => .85 + .15 * Math.sin(t * 3.6);
  const augen = (g: Ctx, L: Lage, A: typeof AUGEN, t: number, k = 1) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s; g.save(); zug(g, L, a.m); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(a.trueb ? TI : LI, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); if (a.trueb) continue; const y = Y + R * .45, p = puls(t) * k; schein(g, X, y, R * 5.2, TIEF, .42 * p); schein(g, X, y, R * 1.6, KERN, .26 * p, .7); } };
  /** Beide Augen im Streifen. zu: Lid, licht: wie stark das rechte leuchtet. */
  const paar = (o: Ctx, b: Augenbild, zu: number, licht: number) => { o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.save(); b.stell(o); o.scale(1.07, 1.07); b.gesicht(o, { ...RUHIG, zu, x: .04, pup: 1 - .3 * licht }, .3); o.restore(); o.fillStyle = 'rgba(6,10,16,.40)'; o.fillRect(0, 0, 1920, 560); };
  return [
    { s: 1.3, ein: 'schnitt', male(g, t, u) { const s = Math.min(1, u) * 1.3, z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z;
      // Links das trübe Auge: das Lid geht einfach auf, nichts leuchtet
      const lid = (a: number, b: number) => 1.02 - 1.06 * sanft(a, b, s) + .14 * sanft(b + .12, b + .5, s), zu = lid(.08, .34), zu2 = lid(.42, .62), hell = sanft(.02, .34, s), glimmt = sanft(.44, .80, s) + .5 * sanft(.50, .60, s) * (1 - sanft(.62, 1.0, s)); paar(to, links, zu, 0);
      { const a = links.augen[1]!, X = 960 + a.x * 1.28 * 1.07, Y = 280 + a.y * 1.28 * 1.07; if (zu < .8) { const m = to.createRadialGradient(X, Y + 8, 0, X, Y + 8, 112); m.addColorStop(0, 'rgba(214,222,224,.66)'); m.addColorStop(.75, 'rgba(172,182,188,.46)'); m.addColorStop(1, 'rgba(120,130,136,0)'); to.save(); to.beginPath(); to.ellipse(X + 4, Y + 44, 116, 66 * Math.min(1, 1.1 - zu), 0, 0, TAU); to.clip(); to.fillStyle = m; to.fillRect(X - 130, Y - 100, 260, 240); to.restore(); } }
      // Rechts das des Helden: geht danach auf, glimmt, Sand rinnt über das Unterlid
      paar(so, rechts, zu2, glimmt); { const a = rechts.augen[0]!, X = 960 + a.x * 1.28 * 1.07, Y = 280 + a.y * 1.28 * 1.07 + 34; { const v = so.createRadialGradient(X, Y - 6, 0, X, Y - 6, 128); v.addColorStop(0, `rgba(${LICHT},${.48 * Math.min(1, glimmt)})`); v.addColorStop(.72, `rgba(${LICHT},${.40 * Math.min(1, glimmt)})`); v.addColorStop(1, `rgba(${LICHT},.2)`); so.save(); so.beginPath(); so.moveTo(X - 126, Y - 22 + 130 * Math.max(0, zu2)); so.quadraticCurveTo(X, Y - 62 + 130 * Math.max(0, zu2), X + 126, Y - 72 + 130 * Math.max(0, zu2)); so.lineTo(X + 126, Y + 64); so.quadraticCurveTo(X, Y + 76, X - 126, Y + 66); so.clip(); so.beginPath(); so.arc(X + 9, Y - 28, 113, 0, TAU); so.clip(); so.globalCompositeOperation = 'color-dodge'; so.fillStyle = v; so.fillRect(X - 130, Y - 140, 260, 270); so.globalCompositeOperation = 'source-over'; so.fillStyle = `rgba(8,8,16,${.82 * Math.min(1, glimmt)})`; so.beginPath(); so.ellipse(X + 6, Y - 32, 20, 29, 0, 0, TAU); so.fill(); so.restore(); } schein(so, X, Y, 620, TIEF, .5 * glimmt); schein(so, X, Y, 230, LICHT, .42 * glimmt); schein(so, X, Y + 14, 105, KERN, .42 * glimmt, .8); const an = sanft(.72, .95, s); if (an > 0) { riesel(so, t, X + 92, Y + 68, 30, 290 * an, 1700, .95 * an, 16, .9); riesel(so, t + 3, X - 26, Y + 78, 13, 260 * an, 460, .8 * an, 5, .9); } }
      so.globalCompositeOperation = 'destination-in'; const m = so.createLinearGradient(860, 0, 1060, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); so.fillStyle = m; so.fillRect(0, 0, 1920, 560); so.globalCompositeOperation = 'source-over';
      g.drawImage(tb, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.97 * (1 - hell)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 80); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 80), W, 80); } rand(g, .5, NACHT); flug(g, t, 60, 5, .35 * hell); } },
    { s: .7, ein: 'schnitt', male(g, t, u) { const L = lage(384, 746 + 14 * u, W / 2, H / 2, 2.16 + .03 * u), k = 1 - sanft(0, .8, u); g.fillStyle = '#04070b'; g.fillRect(0, 0, W, H); verliert(g, nah, L, 150, 150);
      // Der eine Akzent: kaltes Licht springt auf die Finger und klingt ab
      const [X, Y] = L.p(382, 640); schein(g, X, Y, 620, [214, 228, 240], .05 + .26 * k); rand(g, .66, NACHT); const [x, y] = L.p(276, 922); schein(g, x - 10, y + 60, 210, SAND, .30); riesel(g, t, x, y, 62, 520, 3400, .85, -52, .95); flug(g, t, 170, 11, .8); nebel(g, t, H * .72, H * .5, .22, 60, DUNST); } },
    { s: 1.0, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.6 - 1.32 * u, L = lage(388 - 4 * u, 424 + 36 * u, W / 2, H / 2, s); { const v = g.createLinearGradient(0, L.y, 0, L.y + 1280 * s); for (const [y, f] of [[0, '#01040a'], [.19, '#02070e'], [.28, '#030a14'], [.36, '#0a141f'], [.43, '#1a242d'], [.50, '#20272d'], [.62, '#0a0f14'], [1, '#04070b']] as const) v.addColorStop(y, f); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      verliert(g, nah, L, 170, 170); augen(g, L, AUGEN, t); rand(g, .55, NACHT); { const v = g.createLinearGradient(0, H * .82, 0, H); v.addColorStop(0, 'rgba(3,6,11,0)'); v.addColorStop(1, 'rgba(3,6,11,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H); } nebel(g, t, H * .70, H * .5, .30, 50, DUNST); flug(g, t, 210, 17, .75); } },
    { s: 1.3, ein: 'dunkel', male(g, t, u) { const s = u * 1.5, z = 1.05 - .018 * u, L = lage(768, 16, W + 4, 0, z); { const v = g.createLinearGradient(0, L.y, 0, L.y + 1080 * z); for (const [y, f] of HIMMEL) v.addColorStop(y, f); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      verliert(g, ganz, L, 165, 0);
      // Sack: erst dunkel, dann schlägt ein Auge nach dem anderen auf
      const an = sanft(.1, .9, s); g.save(); zug(g, L, SACK); g.clip(); g.fillStyle = `rgba(5,5,10,${.86 - .30 * an})`; g.fillRect(L.x, 0, 768 * z, H);
      IM_SACK.forEach(([x, y, R, w, f], i) => { const ab = .12 + i * .065, blinz = (t * .9 + zf(i, 8) * 3) % 2.6, auf = sanft(ab, ab + .16, s) * (blinz < .16 && s > ab + .3 ? Math.abs(blinz / .08 - 1) : 1), [X, Y] = L.p(x, y); sackauge(g, sack[i]!, rgb(f), X, Y, R * z, w, auf, 1 + .5 * (1 - sanft(ab + .1, ab + .4, s))); }); g.restore();
      { const [X, Y] = L.p(440, 300); schein(g, X, Y - 20, 240, SAND, .12 * an); } augen(g, L, AUGEN_GANZ, t, 1.15);
      for (const [x, y, b, h, n] of [[169, 728, 13, 305, 150], [213, 742, 5, 290, 60]] as const) { const [X, Y] = L.p(x, y); riesel(g, t, X, Y, b * z, h * z, n, .75, -6, .9); }
      seite(g, W * .60, .72, NACHT); rand(g, .30, NACHT); nebel(g, t, H * .60, H * .52, .22, 34, DUNST); nebel(g, t + 5, H * .76, H * .40, .30, 60, DUNST); flug(g, t, 190, 23, .6); } },
  ];
}
let fertig: { art: Augenart; E: Promise<Einstellung[]> } | undefined;
export const INTRO_SANDMANN: Intro = { id: 'sandmann', lade: () => (fertig?.art === gegner ? fertig : fertig = { art: gegner, E: mitAuftritt(baue(gegner), 'sandmann', SAND_TRUEB) }).E, frei: () => { auftrittFrei('sandmann'); fertig = undefined; } };
