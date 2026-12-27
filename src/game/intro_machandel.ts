/** Der Vogel vom Machandelbaum: 1 ganz nah ein Mühlstein, der im Dunkeln langsam hin und her schwingt, wie im Takt eines Lieds. Die Kamera steigt am Schnabel hinauf, ein Auge geht an, dann sieht man, wer da im Wacholder sitzt, 2 harter Schnitt auf das Auge, 3 langsam zurück bis zum Stein um seinen Hals, Glutfedern treiben vorbei, 4 ganze Figur: Die Glut läuft einmal über beide Schwingen und den Schweif, dann der Name.
 *  Alle Bilder stammen von der Person, der Stein aus der Szene ist nur eine eigene Ebene (`tools/art/machandel/bilder.py`). In die glühende Fläche des Auges ist unsere Iris gemalt (Orte in Bildpunkten der Vorlage bei 768 Breite). */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 138, 52], KERN: RGB = [255, 226, 170], NEBEL: RGB = [92, 108, 132], NACHT: RGB = [4, 5, 9];
export const MACHANDEL_AUGEN = augenart({ iris: irisAus('#ff8a34', '#ffe2a8'), pupille: 'oval', licht: ['#ffffff', '#ffe6bd', '#ff9a44'] });
const AUGE: P = [343.5, 419.5], LID: P[] = [[321.7, 440], [323.7, 430], [330, 418.3], [341.7, 405], [351.7, 396.7], [360, 392.8], [362.8, 395.8], [363.7, 408.3], [361.7, 421.7], [353.3, 433.3], [341.7, 441.7], [330, 444.2], [323.7, 443.3]], AUGE_GANZ: P = [237, 276];
/** Orte in der Szene, Bildpunkte bei 2000 Breite: Mond, Auge, Ecke des Steins, wo er am Schnabel hängt, der Schnabel davor. */
const MOND: P = [643, 286], AUGE_BAUM: P = [944, 450.7], ECKE: P = [792, 520], HAKEN: P = [919.7, 590], SCHNABEL: P[] = [[911.3, 477], [913.3, 546], [914.3, 590], [919.7, 619.5], [927.5, 590], [937, 543], [947, 493]];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Nur die glühenden Kanten der Zeichnung, als eigene Lichtebene. */
function kanten(b: HTMLImageElement): (g: Ctx, L: Lage, k: number, von?: P, bis?: P, wo?: number, weit?: number) => void {
  const w = 768, h = Math.round(768 * b.height / b.width), [c, o] = blatt(w, h), [q, v] = blatt(w, h), [z, y] = blatt(w, h); o.drawImage(b, 0, 0, w, h); const D = o.getImageData(0, 0, w, h), a = D.data; for (let i = 0; i < a.length; i += 4) a[i + 3] = 255 * sanft(34, 90, a[i]! - a[i + 1]!) * sanft(80, 170, a[i]!); o.putImageData(D, 0, 0); v.filter = 'blur(6px)'; v.drawImage(c, 0, 0); v.filter = 'none'; v.globalCompositeOperation = 'lighter'; v.drawImage(c, 0, 0);
  return (g, L, k, von, bis, wo = 0, weit = .2) => { if (k <= 0) return; let B = q; if (von && bis) { y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.drawImage(q, 0, 0); y.globalCompositeOperation = 'destination-in'; const m = y.createLinearGradient(...von, ...bis), s = (x: number) => Math.max(0, Math.min(1, x)); m.addColorStop(s(wo - weit), 'rgba(0,0,0,0)'); m.addColorStop(s(wo), '#000'); m.addColorStop(s(wo + weit), 'rgba(0,0,0,0)'); y.fillStyle = m; y.fillRect(0, 0, w, h); B = z; } g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, k); const [X, Y] = L.p(0, 0); g.drawImage(B, X, Y, w * L.s, h * L.s); g.restore(); };
}
/** Glimmende Federchen, die langsam und taumelnd sinken: ein Kiel, zwei Fahnen, an der Spitze Glut. */
function federn(g: Ctx, t: number, n: number, k: number, gr = 1): void {
  for (let i = 0; i < n; i++) {
    const z = .5 + .9 * zf(i, 3), q = (t * (.045 + .04 * zf(i, 5)) + zf(i, 2)) % 1, x = W * zf(i, 1) + 90 * Math.sin(t * .9 + i * 2.1) * z - 60 * q, y = -60 + (H + 120) * q, w = 1.2 * Math.sin(t * 1.3 + i * 1.7) + .5, l = 30 * z * gr, a = k * Math.sin(Math.PI * q) ** .5 * (.45 + .4 * zf(i, 4)); if (a < .02) continue;
    schein(g, x, y, l * 1.6, LICHT, .22 * a); g.save(); g.translate(x, y); g.rotate(w); g.scale(1, .55 + .45 * Math.cos(t * 1.9 + i)); g.globalAlpha = a; const v = g.createLinearGradient(-l, 0, l, 0); v.addColorStop(0, '#2c313b'); v.addColorStop(.55, '#7a4a35'); v.addColorStop(1, '#ffb365'); g.fillStyle = v; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .2, -l * .34, l, 0); g.quadraticCurveTo(-l * .1, l * .30, -l, 0); g.fill(); g.strokeStyle = '#ffd9a0'; g.lineWidth = 1.1 * z; g.beginPath(); g.moveTo(-l * 1.25, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore();
  }
}
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, baum, stein] = await Promise.all(['nah', 'ganz', 'baum', 'stein'].map(n => ladeBild(BILD['p_intro_machandel_' + n]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement, HTMLImageElement]; for (const b of [nah, ganz]) feiner.set(b, b.width / 768); feiner.set(baum, baum.width / 2000);
  const kn = kanten(nah), kg = kanten(ganz), puls = (t: number) => .9 + .1 * Math.sin(t * 2.3), RI = 70, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', MACHANDEL_AUGEN);
  const leer = (g: Ctx) => { g.fillStyle = '#040509'; g.fillRect(0, 0, W, H); };
  const setze = (g: Ctx, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah, L); else { seiten(g, nah, L, 90); breit(g, nah, L, 90); } };
  /** Unsere Iris in der glühenden Fläche. `zu`: wie weit das Lid noch geschlossen ist, es schließt schräg wie die Form. */
  const auge = (g: Ctx, L: Lage, t: number, zu: number, stark = 1) => { const [X, Y] = L.p(...AUGE), s = L.s; g.save(); g.beginPath(); for (const p of LID) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); g.globalAlpha = .72; const R = 19 * s; g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.globalAlpha = 1;
    if (zu > .01) { const e: P = [Math.cos(.83), Math.sin(.83)] /* quer zum Auge, von oben links nach unten rechts */, w = 52 * s, d = (-26 + 52 * zu) * s; g.fillStyle = '#23262e'; g.filter = `blur(${.9 * s}px)`; g.beginPath(); g.moveTo(X - e[0] * w - e[1] * w, Y - e[1] * w + e[0] * w); g.lineTo(X - e[0] * w + e[1] * w, Y - e[1] * w - e[0] * w); g.lineTo(X + e[0] * d + e[1] * w, Y + e[1] * d - e[0] * w); g.quadraticCurveTo(X + e[0] * (d + 9 * s * (1 - zu)), Y + e[1] * (d + 9 * s * (1 - zu)), X + e[0] * d - e[1] * w, Y + e[1] * d + e[0] * w); g.closePath(); g.fill(); } g.restore();
    const k = (1 - zu) * puls(t) * stark; schein(g, X, Y, 60 * s, LICHT, .30 * k); schein(g, X, Y, 17 * s, KERN, .24 * k, .7); };
  return [
    { s: 3.3, ein: 'dunkel', male(g, t, q) { const u = sanft(.22, .74, q), s = 2.9 * Math.pow(.985 / 2.9, u) * (1 + .03 * sanft(.72, 1, q)), L = lage(926 + 74 * u, 655 - 98 * u, W * .5, H * (.52 - .02 * u), s), hell = sanft(.36, .86, q);
      leer(g); male(g, baum, L);
      // Der Stein schwingt am Schnabel, der liegt wieder davor
      const w = .050 * Math.sin(t * 2.15) * (1 - .35 * u), [hx, hy] = L.p(...HAKEN); g.save(); g.translate(hx, hy); g.rotate(w); g.drawImage(stein, (ECKE[0] - HAKEN[0]) * s, (ECKE[1] - HAKEN[1]) * s, stein.width * s, stein.height * s); g.restore(); g.save(); g.beginPath(); for (const p of SCHNABEL) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); male(g, baum, L); g.restore();
      // Erst liegt nur ein schmaler Streifen Mondlicht auf dem Stein, dann kommt der Hof dazu
      g.fillStyle = `rgba(3,4,9,${.62 * (1 - hell) + .10})`; g.fillRect(0, 0, W, H); const st = L.p(930, 640), lauf = sanft(.02, .34, q); schein(g, st[0] - 340 + 560 * lauf, st[1] - 160 + 120 * lauf, 520, [150, 178, 220], .34 * Math.sin(Math.PI * Math.min(1, lauf)) ** .7 + .05); const [mx, my] = L.p(...MOND); schein(g, mx, my, 560 * s, [140, 170, 214], .26 * hell);
      const auf = sanft(.40, .47, q) * (1 - .9 * Math.max(0, 1 - Math.abs(q - .56) / .016)) * puls(t), [ax, ay] = L.p(...AUGE_BAUM); schein(g, ax, ay, 58 * s, LICHT, .42 * auf); schein(g, ax, ay, 9 * s, KERN, .9 * auf, .7);
      nebel(g, t, H * .84, H * .34, .40 * hell, 30, NEBEL); federn(g, t + 3, 9, hell * .9); rand(g, .62, NACHT); } },
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const L = lage(346, 420, W / 2, H * .5, 8.2 - .5 * u); leer(g); male(g, nah, L); const zu = 1 - sanft(.04, .32, u) + .4 * Math.max(0, 1 - Math.abs(u - .64) / .05); g.fillStyle = `rgba(3,4,8,${.5 * (1 - sanft(.05, .4, u))})`; g.fillRect(0, 0, W, H); auge(g, L, t, Math.min(1, Math.max(0, zu))); rand(g, .62, NACHT); glut(g, t, 16, 2.2, 5, .8, LICHT, '#ffd9a0'); } },
    { s: 1.6, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 3.6 * Math.pow(1.5 / 3.6, u), L = lage(346 + 40 * u, 424 + 176 * u, W * (.5 + .05 * u), H * (.5 + .01 * u), s); setze(g, L); kn(g, L, .26 * puls(t)); auge(g, L, t, 0, .8); rand(g, .5, NACHT); nebel(g, t, H * .78, H * .42, .32, 38, [110, 84, 70]); federn(g, t + 8, 8, .9, 1.3); glut(g, t, 30, 2.6, 9, .8, LICHT, '#ffd9a0'); } },
    { s: 2.3, ein: 'dunkel', kurz: { s: 1.4, ab: .5 }, male(g, t, u) { const L = lage(400, 420, W * .725, H * .47, 1.18 + .03 * u), auf = sanft(.04, .40, u); leer(g); seiten(g, ganz, L, 70); breit(g, ganz, L, 70);
      g.fillStyle = `rgba(3,4,8,${.62 * (1 - auf)})`; g.fillRect(0, 0, W, H); kg(g, L, .22 * auf * puls(t)); const w = (u - .10) / .46; if (w > 0 && w < 1.3) { kg(g, L, 1, [440, 300], [30, 520], w, .24); kg(g, L, 1, [420, 260], [740, 1060], w, .22); }
      const [ax, ay] = L.p(...AUGE_GANZ); schein(g, ax, ay, 54, LICHT, .5 * puls(t)); schein(g, ax, ay, 12, KERN, .6, .7);
      seite(g, W * .52, .70, NACHT); rand(g, .3, NACHT); nebel(g, t, H * .82, H * .34, .42, 30, [86, 74, 78]); federn(g, t + 14, 10, auf); glut(g, t, 34, 2.6, 13, auf, LICHT, '#ffd9a0'); name(g, 'Der Vogel vom', 'Machandelbaum', sanft(.40, .62, u), [255, 138, 52], '#f6e8d6'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_MACHANDEL: Intro = { id: 'machandel', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
