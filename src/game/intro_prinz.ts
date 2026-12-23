/** Der Kerzenprinz: 1 Augen glimmen auf (unsere gemalten Augen), 2 harter Schnitt auf die Krone, 3 langsam nach außen, 4 ganze Figur mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Augen in der Nahaufnahme sind unsere (Orte in AUGEN, in Bildpunkten der Vorlage). */
import { BILD } from './assets.ts';
import { augenart, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; const TAU = Math.PI * 2, LICHT = [255, 150, 45] as const, KERN = [255, 208, 105] as const;
/** Flammen in der Vorlage: x, Fuß, Breite, Höhe. */
const FLAMMEN_NAH = [[213, 92, 34, 100], [392, 68, 34, 100], [525, 94, 24, 84], [593, 136, 34, 132]] as const, FLAMMEN_GANZ = [[320, 80, 13, 28], [350, 74, 13, 26], [384, 54, 16, 42], [421, 66, 14, 34], [448, 74, 12, 24]] as const;
/** Iris in der Nahaufnahme (Mitte, Halbmesser, Seite) und die Öffnung zwischen den Lidern. */
const AUGEN: { x: number; y: number; R: number; s: 1 | -1; m: P[] }[] = [{ x: 281.5, y: 668.5, R: 19.8, s: -1, m: [[259.5, 664.5], [303.5, 676.5], [303.5, 690], [259.5, 690]] }, { x: 495.4, y: 670, R: 20, s: 1, m: [[472.75, 677.25], [516.5, 666.5], [516.5, 691.25], [472.75, 691.25]] }];
const AUGEN_GANZ = [[361, 201, -1], [413, 196, 1]] as const;
const ART = augenart({ haut: { licht: '#a58792', schatten: '#5d4557', tief: '#1c1226', glut: '#d8643c' }, haar: { dunkel: '#120a22', bahn: '#24153f', hell: '#4c3480', kante: '#e6b4c4' }, schimmer: '#9a4a5c' });
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

async function baue(): Promise<{ intro: Einstellung[]; menue: (g: Ctx, t: number) => void }> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_prinz_nah']!), ladeBild(BILD['p_intro_prinz_ganz']!)]), film = new Augenfilm(1920, 400, false, ART), faden = new Augenfilm(64, 64, true, ART), [streif, so] = blatt(1920, 400);
  // Die Flammen der Vorlage noch einmal, mit weichem Rand, damit sie sich darüber bewegen können
  const flammen = (b: HTMLImageElement, F: readonly (readonly [number, number, number, number])[]) => { const T = F.map(([x, y, w, h]) => { const o = Math.max(0, y - h), hh = y - o, [c, q] = blatt(w * 2, hh); q.drawImage(b, x - w, o, w * 2, hh, 0, 0, w * 2, hh); q.globalCompositeOperation = 'destination-in'; const v = q.createRadialGradient(w, hh * .55, 2, w, hh * .55, Math.max(w, hh * .5)); v.addColorStop(.4, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, 0, w * 2, hh); return c; });
    return (g: Ctx, L: Lage, t: number, k: number) => F.forEach(([x, y, , h], i) => { const f = .82 + .10 * Math.sin(t * 11 + i * 2.1) + .08 * Math.sin(t * 23 + i * 4.7), [X, Y] = L.p(x, y), c = T[i]!, z = L.s; g.save(); g.globalCompositeOperation = 'lighten'; g.globalAlpha = .8 * k; g.translate(X, Y); g.transform(1, 0, .05 * Math.sin(t * 7 + i * 2), .94 + .16 * f, 0, 0); g.drawImage(c, -c.width / 2 * z, -c.height * z, c.width * z, c.height * z); g.restore(); schein(g, X, Y - h * .42 * z, h * 1.2 * z * (.9 + .2 * f), [255, 150, 50], .55 * f * k, .5); }); };
  const feuerNah = flammen(nah, FLAMMEN_NAH), feuerGanz = flammen(ganz, FLAMMEN_GANZ), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  // Unsere Iris, einmal gemalt
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', ART); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(18,3,20,.75)'); v.addColorStop(.6, 'rgba(18,3,20,.22)'); v.addColorStop(1, 'rgba(18,3,20,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.36, .10, .13], [.42, .44, .10]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const faeden = (g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number) => { g.save(); faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, k, [1, .6, .25], 0, 56, [{ x: X, y: Y, s, R }]); g.restore(); };
  const augen = (g: Ctx, L: Lage, t: number) => { for (const a of AUGEN) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y + R * .2, R * 3.2, LICHT, .42 * k); schein(g, X, Y + R * .3, R * 1.1, KERN, .38 * k, .7); faeden(g, X, Y, a.s, R * 1.15, t, .85 * k); } };
  // Hauptmenü: dieselbe Nahaufnahme links, rechts bleibt Platz für die Knöpfe. Das ruhende Bild wird einmal gerechnet
  let ruhend: HTMLCanvasElement | undefined; const ML = lage(384, 0, 478, -6, .96);
  const menue = (g: Ctx, t: number) => { if (!ruhend) { const [c, o] = blatt(W, H); seiten(o, nah, ML, 85); breit(o, nah, ML, 85); const v = o.createLinearGradient(0, 0, W, 0); v.addColorStop(.42, 'rgba(3,4,8,0)'); v.addColorStop(.60, 'rgba(3,4,8,.93)'); o.fillStyle = v; o.fillRect(0, 0, W, H); const u = o.createLinearGradient(0, H * .70, 0, H); u.addColorStop(0, 'rgba(3,4,8,0)'); u.addColorStop(1, 'rgba(3,4,8,.9)'); o.fillStyle = u; o.fillRect(0, 0, W, H); ruhend = c; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(ruhend, 0, 0); feuerNah(g, ML, t, .9); augen(g, ML, t); nebel(g, t, H * .62, H * .55, .30, 26); glut(g, t * .7, 16, 6, 31); };
  return { menue, intro: [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 200 * z, unten = H / 2 + 200 * z; so.clearRect(0, 0, 1920, 400); film.zeichne(so, .34 + .40 * Math.min(1, u), 1.6, [1, .6, .25], false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 400 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 90); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 90), W, 90); } rand(g, .85); nebel(g, t, H * .4, H * .4, .14 * an, 60); glut(g, t, 9, 5, 5, an * .7); } },
    { s: .6, ein: 'schnitt', male(g, t, u) { const L = lage(384, 212, W / 2, H / 2, 2.58 - .05 * u); male(g, nah, L); feuerNah(g, L, t, 1); rand(g, .6); nebel(g, t, H * .62, H * .6, .30, 70); glut(g, t, 22, 8, 11); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(384, 640 - 89 * u, W / 2, H / 2, 1.7 - .72 * u); seiten(g, nah, L, 85); breit(g, nah, L, 85); feuerNah(g, L, t, .9); augen(g, L, t); rand(g, .7); nebel(g, t, H * .55, H * .62, .34, 60); glut(g, t, 26, 7, 17); } },
    { s: 1.4, ein: 'dunkel', male(g, t, u) { const z = 1.34 + .045 * u, L = lage(384, 0, W * .665, 16, z), k = puls(t); seiten(g, ganz, L, 150); breit(g, ganz, L, 150); const v = g.createLinearGradient(0, 14, 0, 36); v.addColorStop(0, '#020306'); v.addColorStop(1, 'rgba(2,3,6,0)'); g.fillStyle = v; g.fillRect(0, 0, W, 36); feuerGanz(g, L, t, .9);
      for (const [x, y, s] of AUGEN_GANZ) { const [X, Y] = L.p(x, y), R = 9 * z; schein(g, X, Y, R * 3.4, LICHT, .5 * k); schein(g, X, Y, R * 1.1, KERN, .5 * k, .75); faeden(g, X, Y, s, R * 1.2, t, .8 * k); }
      seite(g); rand(g, .35); nebel(g, t, H * .60, H * .62, .34, 50); glut(g, t, 24, 7, 23); name(g, 'Der', 'Kerzenprinz', sanft(.10, .42, u)); } },
  ] };
}
let fertig: ReturnType<typeof baue> | undefined; const hol = () => fertig ??= baue();
export const INTRO_PRINZ: Intro = { id: 'prinz', lade: async () => (await hol()).intro };
/** Der Held groß im Hauptmenü, zeichnet die ganze Fläche. */
export const prinzMenue = async (): Promise<(g: Ctx, t: number) => void> => (await hol()).menue;
