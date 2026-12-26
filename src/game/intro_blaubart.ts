/** Blaubart: 1 Augen glimmen tiefblau auf (unsere gemalten Augen), 2 harter Schnitt auf die Finger mit dem kleinen Schlüssel, 3 langsam nach außen, dabei wandert das Blau durch die Bartspitzen, 4 ganze Figur im Gang: Das Licht unter den Türen geht an, eine nach der anderen, dann der Name.
 *  Beide Bilder stammen von der Person und bleiben unverändert (tools/art/blaubart/bilder.py stimmt nur das Blau ab), nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). Türlicht und Bartspitzen sind eigene Ebenen.
 *  Die Hand ist in der Vorlage links abgeschnitten, deshalb liegt ihr linker Rand immer auf oder hinter dem Bildschirmrand. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, male, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [22, 60, 255], KERN: RGB = [176, 194, 255], NEBEL: RGB = [58, 74, 168], NACHT: RGB = [2, 3, 10], FARBE: [number, number, number] = [.10, .26, 1];
export const BLAU_AUGEN = augenart({ iris: irisAus('#1238ff', '#1c5cff'), pupille: 'schlitz', falten: .25, form: { hoch: .82, schraeg: .06, wimpern: .3, braue: 1.35 }, haut: { licht: '#a08c8c', schatten: '#3a3b52', tief: '#0a0d1e', glut: '#2c48ff' }, weiss: { oben: '#26285a', unten: '#dfe2ff' }, haar: { dunkel: '#07081a', bahn: '#10143c', hell: '#28309a', kante: '#8c98ff' }, frisur: 'wenig', schimmer: '#2c3ac0', licht: ['#eef0ff', '#7a88ff', '#2430ff'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 307.5, y: 355.5, R: 16.4, s: -1, w: -.32, m: [[268, 368], [278, 360.8], [291.7, 355], [305.8, 350.2], [320.8, 346.8], [328.3, 347.8], [336, 351.3], [322.5, 356], [310, 360.5], [295, 365.8], [280, 370.2], [270.8, 370]] },
  { x: 473.5, y: 332, R: 17.8, s: 1, w: .02, m: [[436.7, 339.2], [445, 330.6], [455.8, 326.2], [473.3, 324.8], [490.8, 326.8], [505, 330.2], [515, 335.3], [505, 340.2], [490, 340], [456.7, 339.6]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 365.3, y: 250.8, R: 5.6, s: -1, w: .2, m: [[354.6, 247.4], [362.5, 248.4], [370.8, 249.8], [374.8, 252.7], [370.8, 254.3], [364.2, 255.2], [360, 253.8], [356.7, 250.6]] },
  { x: 400.4, y: 251.2, R: 5.6, s: 1, w: -.12, m: [[389.8, 252.1], [395, 249.8], [401.7, 248.7], [409.8, 248], [408.5, 251.4], [405.8, 254.3], [400, 255.6], [393.3, 254.3]] }];
/** Türspalte der Vorlage von der Hinterkante zur Vorderkante, in der Reihenfolge, in der sie angehen: vom Ende des Gangs nach vorn. */
const SPALTE: { a: P; b: P; gr: number }[] = [
  { a: [167, 1083.4], b: [149.4, 1091], gr: .5 }, { a: [601.6, 1081.6], b: [622.4, 1089], gr: .5 },
  { a: [97, 1122.6], b: [58.4, 1137.6], gr: 1 }, { a: [677.6, 1122.6], b: [717, 1137], gr: 1 }];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Blaue Fläche der Bartspitzen in der Nahaufnahme als eigene Ebene, einmal scharf und einmal als Schein. */
const BART = { x: 120, y: 850, w: 560, h: 430 };
function bartspitzen(b: HTMLImageElement): (g: Ctx, L: Lage, q: number, t: number) => void {
  const { x, y, w, h } = BART, [c, o] = blatt(w, h); o.drawImage(b, -x, -y); const d = o.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const X = i / 4 % w, Y = Math.floor(i / 4 / w), saum = Math.min(1, Math.min(X, w - X) / 26, Y / 40); a[i + 3] = 255 * saum * sanft(26, 80, a[i + 2]! - a[i]!); } o.putImageData(d, 0, 0);
  const [q0, v] = blatt(w, h); v.filter = 'blur(12px)'; v.drawImage(c, 0, 0); const [e, z] = blatt(w, h);
  return (g, L, q, t) => { const [X, Y] = L.p(x, y), s = L.s; g.save(); g.imageSmoothingQuality = 'high';
    // Vor der Welle liegen die Spitzen fast schwarz, danach glimmen sie weiter
    const zieh = (bild: HTMLCanvasElement, art: 'dunkel' | 'welle' | 'glimmt') => { z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, w, h); z.drawImage(bild, 0, 0); if (art === 'dunkel') { z.globalCompositeOperation = 'source-in'; z.fillStyle = '#02030a'; z.fillRect(0, 0, w, h); }
      z.globalCompositeOperation = 'destination-in'; const m = -.25 + 1.5 * q, v = z.createLinearGradient(0, h * .3, w, h * .75), k = (p: number, al: number) => v.addColorStop(Math.min(1, Math.max(0, p)), `rgba(0,0,0,${al})`);
      if (art === 'dunkel') { k(m - .1, 0); k(m + .14, 1); } else if (art === 'glimmt') { k(m - .1, 1); k(m + .1, 0); } else { k(m - .26, 0); k(m - .02, 1); k(m + .03, 1); k(m + .14, 0); } z.fillStyle = v; z.fillRect(0, 0, w, h); return e; };
    g.globalAlpha = .8; g.drawImage(zieh(c, 'dunkel'), X, Y, w * s, h * s); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34 + .08 * Math.sin(t * 3); g.drawImage(zieh(q0, 'glimmt'), X, Y, w * s, h * s);
    g.globalAlpha = .85; g.drawImage(zieh(c, 'welle'), X, Y, w * s, h * s); g.globalAlpha = 1; g.drawImage(zieh(q0, 'welle'), X, Y, w * s, h * s); g.restore(); };
}
/** Ein Türspalt: k 0 dunkel, 1 an. Dahinter geht jemand langsam auf und ab, der Schatten beider Füße fällt mit dem Licht auf den Boden. */
const schritt = (i: number, t: number): number => .5 + .4 * Math.sin(t * .6 + i * 1.9);
let sb: HTMLCanvasElement | undefined, so2: Ctx | undefined;
function spalt(g: Ctx, L: Lage, i: number, t: number, k: number, blitz: number): void {
  const { a, b, gr } = SPALTE[i]!, [ax, ay] = L.p(...a), [bx, by] = L.p(...b), z = L.s * gr, mx = (ax + bx) / 2, my = (ay + by) / 2;
  if (k < 1) { const r = 118 * z; g.save(); g.translate(mx, my); g.scale(1, .82); const v = g.createRadialGradient(0, 0, r * .1, 0, 0, r); v.addColorStop(0, `rgba(2,4,12,${.97 * (1 - k)})`); v.addColorStop(.4, `rgba(2,4,12,${.84 * (1 - k)})`); v.addColorStop(1, 'rgba(2,4,12,0)'); g.fillStyle = v; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
  if (k <= 0) return; if (!sb) [sb, so2] = blatt(400, 300); const o = so2!; o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, 400, 300);
  // Boden vor der Tür: Das Licht läuft zur Mitte des Gangs hin aus. Im Blatt steht der Spalt oben, u läuft an ihm entlang
  const f = o.createLinearGradient(0, 20, 0, 300); f.addColorStop(0, 'rgba(52,86,255,.95)'); f.addColorStop(.3, 'rgba(30,54,240,.42)'); f.addColorStop(1, 'rgba(20,36,220,0)'); o.fillStyle = f; o.filter = 'blur(6px)'; o.beginPath(); o.moveTo(110, 20); o.lineTo(290, 20); o.lineTo(390, 300); o.lineTo(10, 300); o.fill(); o.filter = 'none';
  o.globalCompositeOperation = 'destination-out'; o.filter = 'blur(7px)'; { const x = 110 + 180 * schritt(i, t), l = 21; o.fillStyle = 'rgba(0,0,0,.9)'; for (const f2 of [-1, 1]) { const x1 = x + f2 * l; o.beginPath(); o.moveTo(x1 - 12, 12); o.lineTo(x1 + 12, 12); o.lineTo(x1 + (x1 - 200) * .9 + 16, 300); o.lineTo(x1 + (x1 - 200) * .9 - 16, 300); o.fill(); } } o.filter = 'none';
  g.save(); g.globalCompositeOperation = 'lighter'; const nach = i % 2 ? -1 : 1, lang = 100 * z, sx = (bx - ax) / 180, sy = (by - ay) / 180;
  g.save(); g.globalAlpha = Math.min(1, k * (.55 + .5 * blitz)); g.transform(sx, sy, nach * lang * .22 / 280, lang * .6 / 280, ax, ay); g.translate(-110, -20); g.drawImage(sb!, 0, 0); g.restore();
  schein(g, mx, my, 74 * z * (1 + .3 * blitz), LICHT, k * (.55 + .45 * blitz), .8);
  // Der Spalt selbst: Wo jemand steht, wird das Licht weich dunkel
  const hell = (u: number) => { let h = 1; for (const f of [-1, 1]) h *= 1 - .88 * Math.exp(-(((u - schritt(i, t) - f * .12) / .075) ** 2)); return h * sanft(0, .05, u) * sanft(1, .95, u); };
  for (const [br, f, al] of [[8, '30,54,255', .5], [3.6, '92,124,255', .9], [1.3, '206,218,255', .8]] as const) { const v = g.createLinearGradient(ax, ay, bx, by); for (let n = 0; n <= 28; n++) v.addColorStop(n / 28, `rgba(${f},${Math.min(1, hell(n / 28) * al * k * (1 + blitz))})`); g.strokeStyle = v; g.lineWidth = br * Math.max(.6, z); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  g.restore();
}

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_blaubart_nah']!), ladeBild(BILD['p_intro_blaubart_ganz']!)]), film = new Augenfilm(1920, 560, false, BLAU_AUGEN), faden = new Augenfilm(64, 64, true, BLAU_AUGEN), [streif, so] = blatt(1920, 560), bart = bartspitzen(nah);
  const puls = (t: number) => .84 + .16 * Math.sin(t * 3.4);
  // Neben der Nahaufnahme geht der Gang unscharf weiter, genommen aus dem Bild mit den Türen
  const [gang, go] = blatt(W / 2, H / 2); go.filter = 'blur(9px) brightness(1.5)'; go.drawImage(ganz, 588, 430, 180, 720, 370, -190, 440, 920); go.filter = 'none'; { const v = go.createLinearGradient(350, 0, 860, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.35, '#000'); v.addColorStop(.6, '#000'); v.addColorStop(.86, 'rgba(0,0,0,0)'); go.globalCompositeOperation = 'destination-in'; go.fillStyle = v; go.fillRect(0, 0, W, H); }
  const [weich, wo] = blatt(W, H);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', BLAU_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .3); v.addColorStop(0, 'rgba(2,4,34,.6)'); v.addColorStop(1, 'rgba(2,4,34,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.42, -.18, .13], [.42, .26, .08]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number, neig: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.6, LICHT, .42 * k * stark); schein(g, X, Y, R * 1.1, KERN, .26 * k * stark, .7);
    g.save(); g.translate(X + a.s * Math.cos(neig) * R * .7, Y + a.s * Math.sin(neig) * R * .7); g.rotate(neig); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .8, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  /** Nahaufnahme am linken Bildschirmrand, rechts läuft sie weich in den Gang aus. */
  const links = (g: Ctx, L: Lage) => { const r = L.x + 768 * L.s; if (r >= W) { male(g, nah, L); return; } g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(gang, (r - 922) * .4 + 40, 0, W, H);
    wo.globalCompositeOperation = 'source-over'; wo.clearRect(0, 0, W, H); male(wo, nah, L); const v = wo.createLinearGradient(r - 200 * L.s, 0, r, 0); v.addColorStop(0, '#000'); v.addColorStop(.5, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); wo.globalCompositeOperation = 'destination-in'; wo.fillStyle = v; wo.fillRect(0, 0, W, H); g.drawImage(weich, 0, 0); };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), staub = (g: Ctx, t: number, n: number, seed: number, k = .4) => glut(g, t, n, 2.6, seed, k, LICHT, '#c8d2ff');
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: .75, ein: 'schnitt', male(g, t, u) { const L = lage(0, 604, 0, H / 2, 3.72 - .08 * u), k = 1 - sanft(0, .8, u); male(g, nah, L);
      // Der eine Akzent: Licht läuft den Schlüssel hinunter und klingt ab
      const l = sanft(0, .5, u), [X, Y] = L.p(128 + 66 * l, 545 + 170 * l); schein(g, X, Y, 420, LICHT, .16 + .4 * k); schein(g, X, Y, 170, KERN, .06 + .5 * k); rand(g, .72, NACHT); dunst(g, t, H * .70, H * .5, .3, 50); staub(g, t, 8, 11); } },
    { s: 1.35, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.55 * Math.pow(1.1 / 2.55, u), oben = 232 - 60 * u, L = lage(0, oben, 0, 0, s); links(g, L); bart(g, L, sanft(.38, .98, q) * .95, t); augen(g, L, t, AUGEN, 1, -.14); rand(g, .42, NACHT); dunst(g, t, H * .72, H * .48, .34, 46); staub(g, t, 10, 17); } },
    { s: 1.4, ein: 'dunkel', male(g, t, u) { const z = 1.0 + .015 * u, L = lage(384, 1232, W * .675, H, z), an = (i: number) => sanft(.08 + i * .12, .12 + i * .12, u), bl = (i: number) => an(i) * (1 - sanft(.12 + i * .12, .30 + i * .12, u)); g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H); seiten(g, ganz, L, 60); breit(g, ganz, L, 60);
      SPALTE.forEach((_, i) => spalt(g, L, i, t, an(i), bl(i))); augen(g, L, t, AUGEN_GANZ, .9, 0);
      seite(g, W * .5, .7, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .74, H * .36, .34, 36); dunst(g, t + 5, H * .84, H * .28, .42, 58); staub(g, t, 8, 23, .3); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_BLAUBART: Intro = { id: 'blaubart', lade: () => fertig ??= mitAuftritt(baue(), 'blaubart', BLAU_AUGEN), frei: () => { auftrittFrei('blaubart'); fertig = undefined; } };
