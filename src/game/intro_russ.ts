/** Der Rußgänger: 1 Augenstreifen unter der Hutkrempe, 2 harter Schnitt auf die Münze, 3 langsam nach außen, Rauch steigt vom Hut, 4 auf dem Dach mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert. Orte (Augen, Münze, Hut) in Bildpunkten der Vorlage. */
import { BILD } from './assets.ts';
import { H, W, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, zf } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type RGB = readonly [number, number, number]; const TAU = Math.PI * 2, LICHT: RGB = [150, 60, 255], KERN: RGB = [235, 150, 255], NEBEL: RGB = [132, 122, 168], GRAU: RGB = [166, 162, 176], GOLD: RGB = [255, 214, 130];
const AUGEN = [[317, 501], [463, 471]] as const, AUGEN_GANZ = [[353, 326], [392, 320]] as const, MUENZE = [418, 815] as const, HUT = [514, 226] as const, HUT_GANZ = [352, 204] as const;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_russ_nah']!), ladeBild(BILD['p_intro_russ_ganz']!)]), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  /** Seiten neben dem Hochformat: der Rand der Vorlage, an der Bildkante gespiegelt, also ohne Naht, nach außen gedehnt und zunehmend unscharf. putz räumt weg, was sich nicht wiederholen darf. */
  const flanke = (b: HTMLImageElement, breite: number, dehn: number, unscharf: number, putz: (q: Ctx, rechts: boolean) => void) => [false, true].map(rechts => {
    const h = b.height, [r, q] = blatt(breite, h); if (rechts) { q.translate(breite, 0); q.scale(-1, 1); } q.drawImage(b, rechts ? b.width - breite : 0, 0, breite, h, 0, 0, breite, h); q.setTransform(1, 0, 0, 1, 0, 0); putz(q, rechts); // Spalte 0 liegt immer an der Bildkante
    const w = breite * dehn, [c, o] = blatt(w * 2, h), [d, e] = blatt(w * 2, h); o.drawImage(r, 0, 0, w, h); o.translate(w * 2, 0); o.scale(-1, 1); o.drawImage(r, 0, 0, w, h); o.setTransform(1, 0, 0, 1, 0, 0);
    e.filter = `blur(${unscharf}px)`; e.drawImage(c, 0, 0); e.filter = 'none'; e.globalCompositeOperation = 'destination-in'; const v = e.createLinearGradient(0, 0, 110, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); e.fillStyle = v; e.fillRect(0, 0, w * 2, h); o.drawImage(d, 0, 0); return c; }) as [HTMLCanvasElement, HTMLCanvasElement];
  /** Zeile y (6 hoch) über den Bereich a bis b ziehen. */
  const zeile = (q: Ctx, y: number, a: number, b: number) => q.drawImage(q.canvas, 0, y, q.canvas.width, 6, 0, a, q.canvas.width, b - a);
  // Nahaufnahme: ohne Rauch oben rechts und ohne Schultern
  const FN = flanke(nah, 110, 4, 10, (q, rechts) => { if (rechts) zeile(q, 172, 0, 172); zeile(q, 738, 744, 1280); const v = q.createLinearGradient(0, 744, 0, 1000); v.addColorStop(0, 'rgba(6,5,12,0)'); v.addColorStop(1, 'rgba(6,5,12,.9)'); q.fillStyle = v; q.fillRect(0, 744, 110, 536); });
  // Dach: Himmel nur aus der äußersten Spalte, Schornsteine und Rauch bleiben
  const FG = flanke(ganz, 268, 2.3, 6, (q, rechts) => { const [c, o] = blatt(268, 930); o.filter = 'blur(6px)'; o.drawImage(ganz, rechts ? 740 : 8, 0, 20, 930, -20, 0, 308, 930); o.filter = 'none'; o.globalCompositeOperation = 'destination-in'; const v = o.createLinearGradient(0, 860, 0, 926); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = v; o.fillRect(0, 0, 268, 930); q.drawImage(c, 0, 0); });
  // Die Schultern reichen bis an die Bildkante: dort laufen sie weich ins Dunkel aus
  const [weich, wo] = blatt(nah.width, nah.height); wo.drawImage(nah, 0, 0); wo.globalCompositeOperation = 'destination-out'; for (const rechts of [false, true]) { const [c, o] = blatt(130, 1280), v = o.createLinearGradient(0, 0, 130, 0), a = rechts ? 740 : 800, u = o.createLinearGradient(0, a, 0, a + 70); v.addColorStop(rechts ? 1 : 0, '#000'); v.addColorStop(.5, 'rgba(0,0,0,.4)'); v.addColorStop(rechts ? 0 : 1, 'rgba(0,0,0,0)'); o.fillStyle = v; o.fillRect(0, 0, 130, 1280); o.globalCompositeOperation = 'destination-in'; u.addColorStop(0, 'rgba(0,0,0,0)'); u.addColorStop(1, '#000'); o.fillStyle = u; o.fillRect(0, 0, 130, 1280); wo.drawImage(c, rechts ? nah.width - 130 : 0, 0); }
  /** Vorlage samt Seiten. */
  const szene = (g: Ctx, F: [HTMLCanvasElement, HTMLCanvasElement], b: HTMLImageElement | HTMLCanvasElement, L: Lage) => { const s = L.s, w = F[0].width * s, h = b.height * s; g.save(); g.translate(L.x + 1, 0); g.scale(-1, 1); g.drawImage(F[0], 0, L.y, w, h); g.restore(); g.drawImage(F[1], L.x + b.width * s - 1, L.y, w, h); g.imageSmoothingQuality = 'high'; g.fillStyle = '#06050c'; if (b === weich) g.fillRect(L.x, L.p(0, 780)[1], b.width * s, h); g.drawImage(b, L.x, L.y, b.width * s, h); };
  // Rauchballen: viele kleine weiche Flecken, einmal gerechnet
  const BALLEN = [0, 1, 2].map(n => { const [c, o] = blatt(256, 256); for (let i = 0; i < 70; i++) { const a = zf(i, n * 7 + 1) * TAU, d = 86 * Math.sqrt(zf(i, n * 7 + 2)), r = 12 + 34 * zf(i, n * 7 + 3), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .8, h = zf(i, n * 7 + 4) > .4, v = o.createRadialGradient(x, y, 0, x, y, r), f = h ? GRAU : [70, 66, 84]; v.addColorStop(0, `rgba(${f.join()},.20)`); v.addColorStop(1, `rgba(${f.join()},0)`); o.fillStyle = v; o.fillRect(0, 0, 256, 256); } return c; });
  /** Grauer Rauch als eigene Ebene: steigt von (x, y) auf, weht nach rechts oben und löst sich auf. */
  const rauch = (g: Ctx, t: number, x: number, y: number, hoch: number, weht: number, dick: number, k: number) => { const N = 26; for (let i = 0; i < N; i++) { const p = (i / N + t * .16) % 1, a = k * Math.min(1, p * 9) * (1 - p) ** 1.3, r = dick * (.22 + 1.5 * p ** .8), X = x + weht * p ** 1.25 + dick * .55 * p * Math.sin(p * 8 - t * 1.6) + dick * .4 * p * (zf(i, 3) - .5), Y = y - hoch * p;
    g.save(); g.globalAlpha = a; g.translate(X, Y); g.rotate(zf(i, 5) * TAU + t * (zf(i, 6) - .5)); g.drawImage(BALLEN[i % 3]!, -r, -r, 2 * r, 2 * r); g.restore(); } };
  const augen = (g: Ctx, O: readonly (readonly [number, number])[], L: Lage, r: number, k: number) => { for (const [x, y] of O) { const [X, Y] = L.p(x, y); schein(g, X, Y, r * L.s * 3.4, LICHT, .5 * k); schein(g, X, Y, r * L.s, KERN, .42 * k, .7); } };
  const [maske, mo] = blatt(W, H);
  return [
    { s: 1.15, ein: 'schnitt', male(g, t, u) { const an = sanft(.08, .75, u), L = lage(390, 486, W / 2, H / 2, 3.2 + .12 * u), hh = 200; g.save(); g.beginPath(); g.rect(0, H / 2 - hh, W, 2 * hh); g.clip(); male(g, nah, L);
      // Erst glimmt nur die Iris, dann kommt das Gesicht aus dem Dunkel
      mo.globalCompositeOperation = 'copy'; mo.fillStyle = `rgba(2,1,6,${1 - .62 * sanft(.35, 1, u)})`; mo.fillRect(0, 0, W, H); mo.globalCompositeOperation = 'destination-out'; const r = 230 * an; if (r > 2) for (const [x, y] of AUGEN) { const [X, Y] = L.p(x, y); mo.save(); mo.translate(X, Y); mo.rotate(-.12); mo.scale(1.3, .62); const v = mo.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, `rgba(0,0,0,${an})`); v.addColorStop(.45, `rgba(0,0,0,${an * .9})`); v.addColorStop(1, 'rgba(0,0,0,0)'); mo.fillStyle = v; mo.beginPath(); mo.arc(0, 0, r, 0, TAU); mo.fill(); mo.restore(); } g.drawImage(maske, 0, 0);
      augen(g, AUGEN, L, 20, an * puls(t)); nebel(g, t, H * .42, H * .30, .22 * an, 60, NEBEL); g.restore();
      for (const [a, b] of [[H / 2 - hh - 1, 1], [H / 2 + hh + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 84); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 84), W, 84); } rand(g, .85); } },
    { s: .7, ein: 'schnitt', male(g, t, u) { const L = lage(384, 872, W / 2, H / 2, 2.56 - .04 * u); male(g, nah, L); rand(g, .72);
      // Der eine harte Akzent: die Münze blitzt auf und verglimmt
      const [X, Y] = L.p(...MUENZE), k = Math.min(1, .55 + u * 5) * (1 - sanft(.16, .8, u)), z = L.s; schein(g, X, Y, 210 * z * (.6 + .4 * k), GOLD, .42 * k, .4); schein(g, X + 12 * z, Y - 6 * z, 20 * z, [255, 246, 220], k, .95);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.translate(X + 12 * z, Y - 6 * z); g.rotate(-.10); g.scale(1, .018); const v = g.createRadialGradient(0, 0, 0, 0, 0, 250 * z); v.addColorStop(0, 'rgba(255,250,232,.95)'); v.addColorStop(.3, 'rgba(255,222,150,.45)'); v.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 250 * z, 0, TAU); g.fill(); g.restore();
      nebel(g, t, H * .60, H * .6, .20, 70, NEBEL); } },
    { s: 1.0, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 1.5 - .655 * u, L = lage(384, 560 + 80 * u, W / 2, H / 2, s); szene(g, FN, weich, L); augen(g, AUGEN, L, 18, puls(t)); const [X, Y] = L.p(...HUT); rauch(g, t, X, Y, 330 * s, 230 * s, 105 * s, 1); rand(g, .6); nebel(g, t, H * .56, H * .6, .42, 60, NEBEL); glut(g, t, 9, 4, 17, .5, LICHT, '#cdb8f0'); } },
    { s: 1.4, ein: 'dunkel', male(g, t, u) { const z = .885 + .02 * u, L = lage(384, 1275, W * .665, H, z); szene(g, FG, ganz, L); augen(g, AUGEN_GANZ, L, 8, puls(t)); const [X, Y] = L.p(...HUT_GANZ); rauch(g, t, X, Y, 250, 90, 80, .7); seite(g, W * .56, .9); rand(g, .45);
      nebel(g, t, H * .66, H * .5, .42, 46, NEBEL); nebel(g, t + 5, H * .78, H * .36, .35, 80, NEBEL); glut(g, t, 10, 4, 23, .5, LICHT, '#cdb8f0'); name(g, 'Der', 'Rußgänger', sanft(.10, .42, u), [150, 90, 255], '#ece8f4'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_RUSS: Intro = { id: 'russ', lade: () => fertig ??= baue() };
