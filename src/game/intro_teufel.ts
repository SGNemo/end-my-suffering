/** Der Teufel: 1 seine Augen glimmen rot auf (unsere gemalten Augen), 2 harter Schnitt auf die drei goldenen Haare, sie glühen eins nach dem anderen auf, 3 langsam zurück, bis er dich ansieht, 4 seine Halle, fast dunkel: Der Kamin lodert auf, sein Licht wandert über die Steine und zeigt ihn auf dem Sessel, die Haare glühen, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Orte in Bildpunkten: AUGEN einer 768 breiten Vorlage, AUGEN_SZENE einer 1920 breiten). Das Leuchten der Haare ist eine eigene Ebene aus dem Gold der Vorlage. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, SCHRIFT, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 44, 14], KERN: RGB = [255, 190, 130], GOLD: RGB = [255, 196, 60], NEBEL: RGB = [128, 34, 26], NACHT: RGB = [8, 2, 2], FARBE: [number, number, number] = [1, .20, .06];
export const TEUFEL_AUGEN = augenart({ iris: irisAus('#ff2c0c', '#ffb040'), pupille: 'oval', form: { hoch: .72, schraeg: .10, wimpern: .35, braue: 1.15 }, haut: { licht: '#d8c6bc', schatten: '#6c5450', tief: '#1a0c0c', glut: '#ff4a20' }, weiss: { oben: '#5c4a50', unten: '#f6ecea' }, haar: { dunkel: '#08070a', bahn: '#15131a', hell: '#38323c', kante: '#ffcf52' }, frisur: 'straehnen', schimmer: '#a02410', licht: ['#ffe6cc', '#ff6a34', '#ff2408'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [
  { x: 249.5, y: 544.5, R: 12, s: -1, w: .2, m: [[216.5, 531], [226, 534.5], [236, 538], [248, 541.5], [257, 545], [261.5, 550], [261, 557], [252, 556.6], [241, 554.5], [231, 550.5], [222.5, 542.5]] },
  { x: 385, y: 560, R: 17.6, s: 1, w: .04, m: [[340.5, 564], [347, 557.6], [367, 558.6], [385, 559.6], [403, 561.6], [414, 563.2], [408, 570], [400, 575.4], [388, 577.8], [372, 576], [355, 572], [342, 569]] }];
const AUGEN_SZENE: Auge[] = [
  { x: 1161.5, y: 312.2, R: 3.9, s: -1, w: .1, m: [[1146.5, 311.2], [1151, 310.2], [1157.5, 310], [1163.5, 310.2], [1166.5, 311.8], [1164.5, 314], [1161.5, 315.2], [1157, 316], [1153.5, 315], [1150.8, 313]] },
  { x: 1200.2, y: 299.5, R: 4.4, s: 1, w: -.35, m: [[1187.2, 305], [1190, 302.2], [1195.5, 299.6], [1202.5, 296.5], [1208.5, 295], [1206.5, 299.5], [1203, 303], [1198, 305], [1192.5, 305.8]] }];
/** Die drei Haare: vorn, oben, hinten. Mitte des Lichts und die Fläche, in der ihr Gold liegt (x0, y0, x1, y1). */
interface Haar { l: P; f: [number, number, number, number] }
const HAAR: Haar[] = [{ l: [190, 440], f: [120, 362, 282, 590] }, { l: [308, 290], f: [274, 225, 380, 362] }, { l: [575, 450], f: [470, 370, 680, 560] }];
const HAAR_SZENE: Haar[] = [{ l: [1128, 292], f: [1112, 254, 1152, 330] }, { l: [1142, 236], f: [1130, 204, 1158, 264] }, { l: [1236, 242], f: [1206, 230, 1264, 256] }];
/** Feuer im Kamin der Szene: Fläche der Flammen und die Glut, von der alles Licht kommt. */
const FEUER = { x: 800, y: 630, w: 224, h: 200 }, GLUT: P = [930, 750];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Gold der Vorlage je Haar als eigene Ebene: `aus` legt es dunkel, `an` ist sein Leuchten, scharf und weich. */
function gold(b: HTMLImageElement, H3 = HAAR, saumB = 34, weich = 13): { aus: (g: Ctx, L: Lage, i: number, k: number) => void; an: (g: Ctx, L: Lage, i: number, k: number) => void } {
  const Q = feiner.get(b) ?? 1, T = H3.map(({ f }) => {
    const [x, y, x1, y1] = f, w = Math.round((x1 - x) * Q), h = Math.round((y1 - y) * Q), [c, o] = blatt(w, h), [d, p] = blatt(w, h); o.drawImage(b, -x * Q, -y * Q); const D = o.getImageData(0, 0, w, h), a = D.data, E = p.createImageData(w, h), e = E.data;
    for (let i = 0; i < a.length; i += 4) { const X = i / 4 % w, Y = Math.floor(i / 4 / w), saum = Math.min(1, Math.min(X, w - X, Y, h - Y) / saumB), G = Math.min(a[i]!, a[i + 1]! * 1.25), k = saum * sanft(42, 96, G - a[i + 2]!) * sanft(40, 120, a[i + 1]!); a[i + 3] = 255 * k; e[i] = 20; e[i + 1] = 14; e[i + 2] = 12; e[i + 3] = 225 * k; }
    o.putImageData(D, 0, 0); p.putImageData(E, 0, 0); const [q, v] = blatt(w, h); v.filter = `blur(${weich}px)`; v.drawImage(c, 0, 0); return { x, y, w: (x1 - x), h: (y1 - y), c, d, q };
  });
  const setz = (g: Ctx, L: Lage, i: number, c: HTMLCanvasElement) => { const t = T[i]!, [X, Y] = L.p(t.x, t.y); g.drawImage(c, X, Y, t.w * L.s, t.h * L.s); };
  return { aus: (g, L, i, k) => { if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k); setz(g, L, i, T[i]!.d); g.restore(); },
    an: (g, L, i, k) => { if (k <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k * .55); setz(g, L, i, T[i]!.c); g.globalAlpha = Math.min(1, k); setz(g, L, i, T[i]!.q); g.restore(); } };
}
/** Licht des Kamins als eigene Ebenen: `raum` ist die Szene selbst, so wie das Feuer sie trifft, `flammen` ihr gemaltes Feuer, das züngelt. */
function kamin(b: HTMLImageElement): { raum: (g: Ctx, L: Lage, k: number) => void; flammen: (g: Ctx, L: Lage, t: number, k: number) => void } {
  const [c, o] = blatt(960, 540), { x, y, w, h } = FEUER, Q = b.width / 1920, [d, p] = blatt(Math.round(w * Q), Math.round(h * Q)); o.drawImage(b, 0, 0, 960, 540); o.globalCompositeOperation = 'multiply'; const v = o.createRadialGradient(GLUT[0] / 2, GLUT[1] / 2, 10, GLUT[0] / 2, GLUT[1] / 2, 560); for (const [q, f] of [[0, '#ff9a4c'], [.28, '#d8602a'], [.6, '#6e2410'], [1, '#000']] as const) v.addColorStop(q, f); o.fillStyle = v; o.fillRect(0, 0, 960, 540);
  p.drawImage(b, -x * Q, -y * Q); const D = p.getImageData(0, 0, d.width, d.height), a = D.data; for (let i = 0; i < a.length; i += 4) { const X = i / 4 % d.width, Y = Math.floor(i / 4 / d.width), saum = Math.min(1, Math.min(X, d.width - X, Y, d.height - Y) / 26); a[i + 3] = 255 * saum * sanft(110, 210, a[i]!) * sanft(50, 120, a[i]! - a[i + 2]!); } p.putImageData(D, 0, 0); const [zug, f] = blatt(d.width + 60, Math.ceil(d.height * 1.26 / 3) * 3);
  return { raum: (g, L, k) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k); g.drawImage(c, L.x, L.y, 1920 * L.s, 1080 * L.s); g.restore(); },
    // Streifen für Streifen auf eigener Leinwand (ganze Bildpunkte, sonst entstehen helle Linien): unten fest auf den Scheiten, nach oben weicht die Flamme immer weiter aus und streckt sich
    flammen: (g, L, t, k) => { const B = d.width, h0 = d.height, F = zug.height, z = 3; g.save(); g.globalCompositeOperation = 'lighter'; for (const [e, al] of [[0, .6], [2.3, .42]] as const) { const hoch = 1 + .16 * Math.min(1, k) + .07 * Math.sin(t * 9 + e); f.clearRect(0, 0, zug.width, F); for (let Y = 0; Y < F; Y += z) { const q = (F - Y) / (h0 * hoch); if (q > 1) continue; const dx = q * q * (13 * Math.sin(t * 7.3 + e - q * 7) + 6 * Math.sin(t * 13.1 + e * 2 - q * 13)); f.drawImage(d, 0, h0 * (1 - q), B, z / hoch, 30 + dx * Q, Y, B, z); }
      const [X, Y] = L.p(x - 30 / Q, y + h - F / Q); g.globalAlpha = Math.min(1, al * k); g.drawImage(zug, X, Y, zug.width / Q * L.s, F / Q * L.s); } g.restore(); } };
}
async function baue(): Promise<Einstellung[]> {
  const [nah, szene] = await Promise.all([ladeBild(BILD['p_intro_teufel_nah']!), ladeBild(BILD['p_intro_teufel_szene']!)]); feiner.set(nah, nah.width / 768); feiner.set(szene, szene.width / 1920);
  const film = new Augenfilm(1920, 560, false, TEUFEL_AUGEN), faden = new Augenfilm(64, 64, true, TEUFEL_AUGEN), [streif, so] = blatt(1920, 560), haar = gold(nah), strahn = gold(szene, HAAR_SZENE, 5, 6), ofen = kamin(szene), puls = (t: number) => .86 + .14 * Math.sin(t * 3.1);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', TEUFEL_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(40,4,2,.62)'); v.addColorStop(1, 'rgba(40,4,2,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.4, LICHT, .42 * k * stark); schein(g, X, Y, R * 1.1, KERN, .22 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .7 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 3.4, seed, k, [255, 96, 30], '#ffd49a');
  const leer = (g: Ctx) => { g.fillStyle = '#060202'; g.fillRect(0, 0, W, H); };
  /** Nahaufnahme: Ist sie schmaler als der Schirm, laufen ihre Seiten in die Farben des Rands aus. */
  const setze = (g: Ctx, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); } };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.15, ein: 'schnitt', male(g, t, u) { const L = lage(400, 408 - 6 * u, W / 2, H / 2, 2.86 - .10 * u), bl = (i: number) => sanft(.06 + i * .26, .13 + i * .26, u), nach = (i: number) => bl(i) * (1 - sanft(.13 + i * .26, .48 + i * .26, u)); setze(g, L);
      g.fillStyle = 'rgba(4,1,2,.42)'; g.fillRect(0, 0, W, H); HAAR.forEach((h, i) => { haar.aus(g, L, i, 1 - bl(i)); haar.an(g, L, i, .34 * bl(i) + .8 * nach(i)); const [X, Y] = L.p(...h.l); schein(g, X, Y, 520, GOLD, .12 * bl(i) + .42 * nach(i)); }); rand(g, .7, NACHT); dunst(g, t, H * .66, H * .5, .3, 50); funken(g, t, 8, 11, .5); } },
    { s: 1.35, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.7 * Math.pow(1.34 / 2.7, u), L = lage(384 + 14 * (1 - u), 420 + 44 * u, W / 2, H / 2 - 30 * u, s); setze(g, L); HAAR.forEach((_, i) => haar.an(g, L, i, .30 * puls(t + i))); augen(g, L, t, AUGEN, .55 + .45 * sanft(.2, .7, q)); rand(g, .46, NACHT); dunst(g, t, H * .72, H * .48, .4, 46); funken(g, t, 14, 17); } },
    { s: 2.7, ein: 'dunkel', kurz: { s: 1.5, ab: 1.2 }, male(g, t, u) { const L = lage(1150, 470, 1185 + 114 * sanft(0, 1, u), 470 + 25 * sanft(0, 1, u), 1.05 + .08 * sanft(0, 1, u)), auf = sanft(.06, .36, u), fl = 1 + .10 * Math.sin(t * 17) + .07 * Math.sin(t * 29 + 1), licht = fl * (.25 + .75 * auf); leer(g); male(g, szene, L);
      // Erst glimmt nur der Kamin, dann lodert er auf: Sein Licht wandert von ihm aus durch die Halle
      const [fx, fy] = L.p(...GLUT), weit = 180 + 2300 * auf, v = g.createRadialGradient(fx, fy, weit * .25, fx, fy, weit); v.addColorStop(0, 'rgba(6,2,3,0)'); v.addColorStop(1, `rgba(6,2,3,${.93 * (1 - .72 * auf)})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
      ofen.raum(g, L, (.12 + .55 * auf + .34 * auf * (1 - sanft(.3, .6, u))) * fl); ofen.flammen(g, L, t, licht); schein(g, fx, fy, 330, [255, 96, 26], .34 * licht); schein(g, fx, fy - 40, 800, LICHT, .16 * licht);
      const da = sanft(.16, .32, u); augen(g, L, t, AUGEN_SZENE, .9 * da); HAAR_SZENE.forEach((h, i) => { const k = sanft(.30 + i * .07, .34 + i * .07, u), n = k * (1 - sanft(.34 + i * .07, .54 + i * .07, u)); strahn.an(g, L, i, .45 * k * puls(t + i) + .7 * n); const [X, Y] = L.p(...h.l); schein(g, X, Y, 90, GOLD, .10 * k + .34 * n); });
      seite(g, W * .52, .7, NACHT); rand(g, .3, NACHT); dunst(g, t, H * .80, H * .34, .32, 36); dunst(g, t + 5, H * .90, H * .24, .4, 58); funken(g, t, 22, 23, .8 * (.3 + .7 * auf));
      const k = sanft(.40, .60, u); name(g, '', 'Der Teufel', k, [255, 70, 30], '#f7e4d6'); const m = sanft(.50, .70, u); if (m > 0) { g.save(); g.globalAlpha = m; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.shadowColor = 'rgba(255,180,50,.6)'; g.shadowBlur = 26; g.fillStyle = '#ffd777'; g.font = `62px ${SCHRIFT}`; g.fillText('mit den drei goldenen Haaren', 150, 716); g.restore(); } } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_TEUFEL: Intro = { id: 'teufel', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
