/** Der Froschkönig: 1 seine moosgrünen Augen gehen auf (unsere gemalten Augen), 2 harter Schnitt in die goldene Kugel: Darin spiegelt sich ein Auge, langsam zurück, bis er dahinter hervorsieht, 3 er hockt auf dem Rand seines Brunnens, die Hand auf der Kugel, 4 der Brunnen im verwilderten Garten: Aus dem Dunkel rollt die Kugel heran, bleibt liegen, und er steigt ihr nach aus dem Wasser, dann der Name.
 *  Alle Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/froschkoenig/bilder.py` legt nur die Kugel als eigene Lage daneben), nur die Augen sind unsere. Orte in Bildpunkten einer 768 breiten Vorlage, in der Szene 1920 breit. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [112, 236, 104], KERN: RGB = [214, 255, 196], GOLD: RGB = [255, 190, 74], NEBEL: RGB = [56, 92, 66], NACHT: RGB = [2, 5, 4], FARBE: [number, number, number] = [.42, .92, .36];
export const FROSCH_AUGEN = augenart({ iris: irisAus('#5fd84a', '#d2ffb0'), pupille: 'punkt', form: { hoch: .60, schraeg: .15, wimpern: .28, braue: 1.15 }, haut: { licht: '#cfc9bf', schatten: '#6d6f69', tief: '#0c120f', glut: '#7dff6a' }, weiss: { oben: '#5c6a66', unten: '#e6efe8' }, haar: { dunkel: '#07090a', bahn: '#101517', hell: '#27333a', kante: '#8ef07c' }, frisur: 'straehnen', schimmer: '#2c6a34', licht: ['#f0ffe6', '#96f07c', '#48c83c'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. */ interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[]; /** Spiegelbild im Gold: durchscheinend. */ al?: number }
const AUGEN: Auge[] = [{ x: 257, y: 604, R: 16.4, s: -1, w: .06, m: [[212.5, 607], [225, 606.6], [238, 606.4], [252, 606], [264, 607], [273, 609], [281, 613.5], [276, 617.5], [268, 620.5], [256, 624.5], [246, 626.5], [236, 625.5], [226, 620], [218, 613]] }];
const SPIEGEL: Auge[] = [{ x: 434.6, y: 568.6, R: 18, s: 1, w: -.14, al: .72, m: [[395.6, 594.4], [398.8, 590], [405, 583.7], [416, 578], [425, 573], [436, 568.5], [448.8, 565], [471, 560.6], [467.5, 568.7], [461, 580], [451, 588.7], [438.8, 593.7], [418.8, 596]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 309.7, y: 374.8, R: 5.3, s: -1, w: .08, m: [[295.6, 375.6], [305, 374.7], [314, 374.7], [317, 377], [315, 379], [309, 381], [302.8, 380.9], [298.3, 378.3]] },
  { x: 361.8, y: 361.2, R: 6, s: 1, w: -.14, m: [[349, 370.5], [351.7, 366], [357, 362.8], [367, 359.4], [374, 357], [371, 363.3], [367, 367], [359.4, 370]] }];
const AUGEN_SZENE: Auge[] = [
  { x: 1121.6, y: 355, R: 5.6, s: -1, w: .08, m: [[1106.9, 354.7], [1115, 354.4], [1126, 354.4], [1129.4, 356.9], [1126.3, 359.4], [1119.4, 361], [1111, 359.4]] },
  { x: 1178, y: 343, R: 6, s: 1, w: -.14, m: [[1165, 350.6], [1171, 345.6], [1181, 341.9], [1190, 339.4], [1187, 345.6], [1181, 349.4], [1172.5, 351]] }];
/** Wo die Kugel in der Szene liegen bleibt, und ihr Halbmesser samt Rand der Lage. */ const KX = 783, KY = 865, KR = 112, LAGE = 120;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, szene, kugel] = await Promise.all(['nah', 'ganz', 'auftritt', 'kugel'].map(n => ladeBild(BILD[`p_intro_froschkoenig_${n}`]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement, HTMLImageElement]; feiner.set(nah, nah.width / 768); feiner.set(ganz, ganz.width / 768); feiner.set(szene, szene.width / 1920);
  const film = new Augenfilm(1920, 560, false, FROSCH_AUGEN), faden = new Augenfilm(64, 64, true, FROSCH_AUGEN), [streif, so] = blatt(1920, 560), puls = (t: number) => .88 + .12 * Math.sin(t * 2.3);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', FROSCH_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(2,24,8,.62)'); v.addColorStop(1, 'rgba(2,24,8,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.globalAlpha = a.al ?? 1; g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.4, LICHT, .36 * k * stark); schein(g, X, Y, R * 1.1, KERN, .20 * k * stark, .7); if (a.al) continue;
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .6 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), funken = (g: Ctx, t: number, n: number, seed: number, k = .6) => glut(g, t, n, 2.6, seed, k, [150, 230, 120], '#f0ffd8');
  const leer = (g: Ctx) => { g.fillStyle = '#020403'; g.fillRect(0, 0, W, H); };
  const setze = (g: Ctx, b: HTMLImageElement, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, b, L); else { seiten(g, b, L, 90); breit(g, b, L, 90); } };
  /** Ein Glanz wandert über die Kugel, als läge sie im Wasser. */ const glanz = (g: Ctx, x: number, y: number, r: number, t: number, k: number) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); const u = (t * .32) % 1; schein(g, x - r * 1.2 + 2.4 * r * u, y - r * .5 + r * .5 * u, r * .55, [255, 236, 170], .42 * k * Math.sin(u * Math.PI)); g.restore(); };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { void t; const auf = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - auf)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.6, ein: 'schnitt', male(g, t, q) { const u = sanft(.12, 1, q), s = 3.9 * Math.pow(1.45 / 3.9, u), L = lage(436 - 40 * u, 610 - 6 * u, W / 2, H / 2 + 20 * u, s); setze(g, nah, L); const [kx, ky] = L.p(546, 624), kr = 175 * s; schein(g, kx, ky, kr * 1.5, GOLD, .20 + .06 * Math.sin(t * 3)); glanz(g, kx, ky, kr, t + .4, 1);
      augen(g, L, t, SPIEGEL, .55 + .45 * sanft(.0, .3, q)); augen(g, L, t, AUGEN, sanft(.25, .7, q)); rand(g, .5, NACHT); dunst(g, t, H * .74, H * .46, .34, 40); funken(g, t, 9, 17); } },
    { s: 1.3, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 2.7 * Math.pow(1.62 / 2.7, u), L = lage(150 + 190 * u, 950 - 490 * u, W / 2 - 60 * (1 - u), H / 2, s); setze(g, ganz, L); const [kx, ky] = L.p(149, 965); schein(g, kx, ky, 150 * s, GOLD, .22); glanz(g, kx, ky, 90 * s, t, .9); augen(g, L, t, AUGEN_GANZ, sanft(.3, .8, q));
      const [bx, by] = L.p(320, 1030); schein(g, bx, by, 300 * s, LICHT, .10 + .03 * Math.sin(t * 2.1)); rand(g, .44, NACHT); dunst(g, t, H * .72, H * .48, .42, 34); funken(g, t, 12, 29); } },
    { s: 3.0, ein: 'dunkel', kurz: { s: 1.6, ab: .85 }, male(g, t, u) {
      // Sie rollt von links heran, wird langsamer, wippt einmal nach und liegt. Erst dann ist es hell genug, um ihn zu sehen
      const z = u * 3, r = Math.min(1, z / 1.25), weg = 1 - (1 - r) ** 2.4, wipp = r >= 1 ? 7 * Math.exp(-(z - 1.25) * 3.4) * Math.sin((z - 1.25) * 7) : 0, auf = sanft(.24, .52, u), fl = .92 + .08 * Math.sin(t * 2.7), v = sanft(0, 1, .1 + .8 * u), L = lage(960, 560, 960 - 14 * v, 560 - 6 * v, 1.012 + .035 * v);
      leer(g); male(g, szene, L); g.fillStyle = `rgba(2,5,4,${.70 * (1 - auf)})`; g.fillRect(0, 0, W, H);
      const kx = KX - 900 * (1 - weg) - wipp, ky = KY + 96 * (1 - weg), gr = L.s * (1 + .22 * (1 - weg)), [X, Y] = L.p(kx, ky), w = -900 * (1 - weg) / KR * .35 - wipp / KR; // glattes Gold: ihr Glanz steht fast still, nur die feinen Kratzer wandern
      g.save(); g.translate(X - 6, Y + KR * .93 * gr); g.scale(1, .20); const S = g.createRadialGradient(0, 0, 0, 0, 0, KR * 1.25 * gr); S.addColorStop(0, 'rgba(0,0,0,.85)'); S.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = S; g.fillRect(-300, -300, 600, 600); g.restore();
      schein(g, X, Y + 60, 300, GOLD, .16 + .05 * fl); g.save(); g.translate(X, Y); g.rotate(w * .12); g.imageSmoothingQuality = 'high'; g.drawImage(kugel, -LAGE * gr, -LAGE * gr, 2 * LAGE * gr, 2 * LAGE * gr); g.restore(); glanz(g, X, Y, KR * gr, z * 1.3, .9);
      const [bx, by] = L.p(1300, 610); g.save(); g.translate(bx, by); g.scale(1, .42); schein(g, 0, 0, 620, LICHT, .26 * auf * fl); g.restore(); augen(g, L, t, AUGEN_SZENE, .85 * auf);
      seite(g, W * .46, .56, NACHT); rand(g, .46, NACHT); dunst(g, t, H * .30, H * .34, .30, 22); dunst(g, t + 5, H * .86, H * .26, .32, 48); funken(g, t, 14, 23, .6 * auf); name(g, 'Der', 'Froschkönig', sanft(.46, .64, u), [130, 240, 110], '#eef6e2'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_FROSCHKOENIG: Intro = { id: 'froschkoenig', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
