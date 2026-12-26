/** Der Gestiefelte Kater: 1 im Dunkeln kratzt eine Kralle vier Striche und einen quer in Stein, jeder leuchtet kurz auf, 2 harter Schnitt auf seine Augen, 3 langsam zurück, bis er unter der Hutkrempe hervorlächelt und ein Glanz die Klinge hinabläuft, 4 seine Szene am Thron des Riesen: von den Stiefeln am Degen hinauf, bis er ganz dasteht. Ein Glanz läuft mit nach oben, sein Schwanz schwingt, hinter ihm geht das Fenster auf, dann der Name.
 *  Beide Bilder stammen vom Auftraggeber und bleiben unverändert, nur die Augen sind unsere (Orte in AUGEN, in Bildpunkten einer 768 breiten Vorlage). */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [255, 168, 44], KERN: RGB = [255, 232, 170], NEBEL: RGB = [98, 80, 48], KALT: RGB = [40, 48, 62], NACHT: RGB = [5, 5, 6], FARBE: [number, number, number] = [1, .68, .16];
export const KATER_AUGEN = augenart({ iris: irisAus('#ffae1c', '#ffe880'), pupille: 'schlitz', form: { hoch: .80, schraeg: .22, wimpern: .15, braue: .5 }, haut: { licht: '#34302e', schatten: '#1b191b', tief: '#070608', glut: '#ffae3a' }, weiss: { oben: '#a8701c', unten: '#ffcf5a' }, haar: { dunkel: '#050506', bahn: '#101012', hell: '#2c2b30', kante: '#ffb450' }, frisur: 'keine', schimmer: '#b07818', licht: ['#fff6d8', '#ffc254', '#ff9a18'] });
/** Iris (Mitte, Halbmesser, Seite, Neigung) und die Öffnung zwischen den Lidern. Bei einer Katze füllt sie das ganze Auge. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; w: number; m: P[] }
const AUGEN: Auge[] = [{ x: 450, y: 506, R: 40, s: 1, w: -.12, m: [[412.5, 521], [415, 512], [430, 500], [443, 493], [452, 488.5], [468, 482], [484, 477], [484, 490], [480, 502], [472, 514], [460, 523], [445, 529], [430, 530.8], [420, 528.5], [414, 524]] }];
const AUGEN_GANZ: Auge[] = [
  { x: 347, y: 290.5, R: 17, s: -1, w: .10, m: [[330, 285], [340, 286], [345, 287.3], [350, 289], [354, 293], [356.6, 296.5], [352, 299], [345, 300], [339, 298.6], [334, 293]] },
  { x: 410, y: 279, R: 18, s: 1, w: -.12, m: [[394, 285], [399, 280], [408, 274.8], [415, 272], [425, 268.5], [424.5, 275], [421, 282], [415, 287], [408, 289.6], [398, 289.8]] }];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
/** Ein Kratzer im Stein, von oben nach unten gezogen: dunkle Furche mit heller Bruchkante, frisch glüht sie. `k` 0 bis 1 gezogen, `heiss` 0 bis 1. */
function kratzer(g: Ctx, a: P, b: P, w: number, k: number, heiss: number, saat: number): void {
  if (k <= 0) return; const n = 26, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, L: P[] = [], R: P[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n * k, d = w * Math.sin(Math.min(1, u * 1.1 + .03) * Math.PI) ** .6 * (.90 + .10 * Math.sin(u * 11 + saat)), q = 14 * Math.sin(u * 3.1 + saat), x = a[0] + dx * u + nx * q, y = a[1] + dy * u + ny * q; L.push([x - nx * d, y - ny * d]); R.push([x + nx * d * (.86 + .12 * Math.sin(u * 17 + saat * 3) + .07 * Math.sin(u * 43 + saat * 7)), y + ny * d]); }
  const form = () => { g.beginPath(); for (const p of L) g.lineTo(...p); for (const p of R.slice().reverse()) g.lineTo(...p); g.closePath(); };
  g.save(); g.shadowColor = `rgba(255,150,30,${heiss})`; g.shadowBlur = 60; g.fillStyle = '#070504'; form(); g.fill(); g.shadowBlur = 0; g.strokeStyle = `rgba(${190 + 65 * heiss},${140 + 70 * heiss},${80 + 60 * heiss},${.30 + .7 * heiss})`; g.lineWidth = 3; g.stroke(); g.clip(); g.globalAlpha = Math.min(1, heiss * 1.2); const v = g.createLinearGradient(a[0], a[1], b[0], b[1]); v.addColorStop(0, '#ff9a20'); v.addColorStop(.5, '#fff0c0'); v.addColorStop(1, '#ff9a20'); g.fillStyle = v; form(); g.fill(); g.restore();
}
async function baue(): Promise<Einstellung[]> {
  const [nah, ganz, schwanz] = await Promise.all(['nah', 'ganz', 'schwanz'].map(n => ladeBild(BILD[`p_intro_kater_${n}`]!))); for (const b of [nah!, ganz!]) feiner.set(b, b.width / 768);
  const film = new Augenfilm(1920, 560, false, KATER_AUGEN), faden = new Augenfilm(64, 64, true, KATER_AUGEN), [streif, so] = blatt(1920, 560), puls = (t: number) => .88 + .12 * Math.sin(t * 2.7);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  const RI = 60, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', KATER_AUGEN); { const v = ig.createLinearGradient(0, -RI, 0, RI * .4); v.addColorStop(0, 'rgba(70,30,2,.55)'); v.addColorStop(1, 'rgba(70,30,2,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const augen = (g: Ctx, L: Lage, t: number, A: Auge[], stark: number) => { for (const a of A) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s, k = puls(t); g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.translate(X, Y); g.rotate(a.w); g.drawImage(iris, -R * 1.5, -R * 1.5, R * 3, R * 3); g.restore();
    schein(g, X, Y, R * 3.6, LICHT, .40 * k * stark); schein(g, X, Y, R * 1.1, KERN, .20 * k * stark, .7);
    g.save(); g.translate(X + a.s * R * .7, Y); faden.faeden(g, { zu: 0, x: -a.s * .95, y: 0, pup: 1, dreh: 0 }, t, 1, k * .7 * stark, FARBE, 0, 56, [{ x: 0, y: 0, s: a.s, R: R * 1.15 }]); g.restore(); } };
  const funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 3.0, seed, k, [255, 176, 70], '#ffe9bc');
  const leer = (g: Ctx) => { g.fillStyle = '#050407'; g.fillRect(0, 0, W, H); };
  /** Nahaufnahme: Ist sie schmaler als der Schirm, laufen ihre Seiten in die Farben des Rands aus. */
  const setze = (g: Ctx, L: Lage) => { leer(g); if (L.x <= 0 && L.x + 768 * L.s >= W) male(g, nah!, L); else { seiten(g, nah!, L, 90); breit(g, nah!, L, 90); } };
  /** Sein Schwanz liegt als eigene Lage (Kasten in Bildpunkten der 1536 breiten Vorlage) über dem Bild. Er biegt sich von der Wurzel zur Spitze: Der Bogen pendelt, die Spitze kommt später nach und zuckt. */
  const SX = 912, SY = 1500, SW = 512, SH = 600, RD = 40, [zw, zg] = blatt(SW + 2 * RD, SH + 2 * RD), [sw, sg] = blatt(SW + 2 * RD, SH + 2 * RD);
  const wedelt = (g: Ctx, L: Lage, t: number) => {
    const ruck = Math.max(0, Math.sin(t * 2.3 - .9)) ** 4, bogen = 17 * Math.sin(t * 1.7), spitze = -9 * Math.sin(t * 1.7 - .9) - 20 * ruck;
    zg.clearRect(0, 0, zw.width, zw.height); sg.clearRect(0, 0, sw.width, sw.height);
    for (let x = 0; x < SW; x += 2) { const k = Math.max(0, (x - 130) / 350); zg.drawImage(schwanz!, x, 0, 2, SH, x + RD, RD + spitze * k * k, 2, SH); }
    for (let y = 0; y < sw.height; y += 2) { const k = Math.max(0, (y - RD - 60) / 500); sg.drawImage(zw, 0, y, sw.width, 2, bogen * k * k, y, sw.width, 2); }
    const [X, Y] = L.p((SX - RD) / 2, (SY - RD) / 2); g.imageSmoothingQuality = 'high'; g.drawImage(sw, X, Y, sw.width / 2 * L.s, sw.height / 2 * L.s);
  };
  return [
    { s: 1.5, ein: 'dunkel', male(g, t, u) { // Stein aus dem dunklen Pfeiler seines eigenen Bilds, darin die Strichliste
      const L = lage(97, 430, W / 2, H / 2, 10.2 + .3 * u); leer(g); male(g, ganz!, L); g.fillStyle = 'rgba(4,4,5,.42)'; g.fillRect(0, 0, W, H); const z = u * 1.5;
      for (let i = 0; i < 5; i++) { const ab = .16 + i * .19 + (i === 4 ? .12 : 0), q = z - ab, heiss = Math.exp(-Math.max(0, q - .06) * 3.2); if (q <= 0) continue; const x = W / 2 + (i - 1.5) * 190, a: P = i < 4 ? [x + 34, 210 + 24 * Math.sin(i * 5)] : [W / 2 + 440, 300], b: P = i < 4 ? [x - 40, 850 + 30 * Math.sin(i * 3)] : [W / 2 - 440, 800]; schein(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 520, LICHT, .34 * heiss); kratzer(g, a, b, 21, sanft(0, .10, q), .18 + .82 * heiss, i * 2.1); }
      rand(g, .7, NACHT); nebel(g, t, H * .74, H * .46, .3, 38, KALT); funken(g, t, 12, 31, .6); } },
    { s: 1.0, ein: 'schnitt', male(g, t, u) { void t; const an = sanft(.0, .5, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, FARBE, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, NACHT); } },
    { s: 1.45, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), s = 3.0 * Math.pow(1.42 / 3.0, u), L = lage(448 - 70 * u, 506 + 60 * u, W / 2, H / 2 - 20 * u, s); setze(g, L); augen(g, L, t, AUGEN, .6 + .4 * sanft(.2, .7, q)); { const w = sanft(.52, .92, q); if (w > 0 && w < 1) { const [X, Y] = L.p(82 - 78 * w, 850 + 380 * w), al = Math.sin(w * Math.PI); schein(g, X, Y, 90, KERN, .7 * al); schein(g, X, Y, 260, LICHT, .22 * al); } } rand(g, .46, NACHT); nebel(g, t, H * .74, H * .46, .4, 42, NEBEL); funken(g, t, 12, 17); } },
    { s: 3.0, ein: 'dunkel', kurz: { s: 1.5, ab: .5 }, male(g, t, u) { const v = sanft(0, .5, u), nahe = 1 - v, s = .80 * Math.pow(2.75 / .80, nahe) + .022 * u, L = lage(392 - 12 * nahe, 698 + 407 * Math.sin(nahe * Math.PI / 2), W * (.735 - .235 * nahe), H / 2 + 8 * v, s), auf = sanft(.30, .56, u), fl = (.94 + .06 * Math.sin(t * 5.1)) * (.35 + .65 * auf);
      leer(g); if (L.x <= 0 && L.x + 768 * s >= W) male(g, ganz!, L); else { seiten(g, ganz!, L, 70); breit(g, ganz!, L, 70); } wedelt(g, L, t);
      { const [X, Y] = L.p(430, 1130); schein(g, X, Y, 620 * L.s, LICHT, .09); }
      { const w = sanft(.04, .40, u); if (w > 0 && w < 1) { const [X, Y] = L.p(198 - 61 * w, 1262 - 470 * w), al = Math.sin(w * Math.PI), G = L.s / .8; schein(g, X, Y, 42 * G, KERN, al); schein(g, X, Y, 120 * G, LICHT, .24 * al); } }
      // Hinter ihm reißt der Dunst vor dem Fenster auf, das Licht fällt schräg auf den Thron
      g.fillStyle = `rgba(4,4,5,${.34 * (1 - auf)})`; g.fillRect(0, 0, W, H); const [fx, fy] = L.p(646, 270), [bx, by] = L.p(560, 520); schein(g, fx, fy, 330, LICHT, .34 * fl); schein(g, fx, fy, 130, KERN, .30 * fl); schein(g, bx, by, 460, LICHT, .13 * fl); augen(g, L, t, AUGEN_GANZ, .85);
      seite(g, W * .56, .74 * v, NACHT); rand(g, .3, NACHT); nebel(g, t, H * .74, H * .38, .5, 34, NEBEL); nebel(g, t + 5, H * .86, H * .28, .5, 54, KALT); funken(g, t, 18, 23, .8 * (.4 + .6 * auf)); name(g, 'Der', 'Gestiefelte Kater', sanft(.52, .68, u), [255, 172, 60], '#f6ecd6'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_KATER: Intro = { id: 'kater', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
