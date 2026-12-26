/** Die Marionette: 1 das dunkle Theater von den Sitzen aus, der Scheinwerfer geht an, die Fäden straffen sich und ihre Augen leuchten auf, 2 harter Schnitt auf das eine Auge zwischen den Fingern, es geht auf, das Licht läuft durch die Risse im Porzellan, 3 die ganze Figur hängt im leeren Theater, ein Ruck geht durch die Fäden, dann der Name.
 *  Alle Bilder stammen vom Auftraggeber und bleiben unverändert (`tools/art/posen/nah.py intro`, `marionette_auftritt.py`), nur die Augen sind unsere. Orte in Punkten der 768 breiten Vorlage, im Theaterbild der 1920 breiten. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { H, W, breit, feiner, glut, ladeBild, lage, male, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const LICHT: RGB = [40, 232, 170], NACHT: RGB = [1, 5, 6], DUNST: RGB = [40, 104, 94];
export const MARIONETTE_AUGEN = augenart({ iris: irisAus('#19d69a', '#8dffe0'), pupille: 'punkt', form: { hoch: .74, schraeg: .10, wimpern: .5, braue: 1 }, haut: { licht: '#d8dcd8', schatten: '#7c8886', tief: '#1a2426', glut: '#3ff0b4' }, weiss: { oben: '#4a6a66', unten: '#e8fff8' }, haar: { dunkel: '#0a0d12', bahn: '#141a22', hell: '#36465a', kante: '#7fe8cc' }, frisur: 'straehnen', schimmer: '#2fcf9c', licht: ['#f0fffa', '#6dffd2', '#12b884'] });
/** Vorlage 1512 × 2688, oben 50 abgeschnitten, auf 768 verkleinert. */ const o = (x: number, y: number): P => [x * 768 / 1512, (y - 50) * 768 / 1512];
interface Auge { m: P; R: number; w: number; rand: P[] }
const nah4 = (x: number, y: number): P => o(640 + x / 4, 820 + y / 4), ganz5 = (x: number, y: number): P => o(540 + x / 5, 640 + y / 5);
const AUGE: Auge = { m: nah4(657, 484), R: 17.6, w: -.10, rand: [[372, 636], [398, 556], [530, 508], [660, 474], [790, 442], [912, 418], [884, 520], [806, 598], [700, 640], [560, 650]].map(([x, y]) => nah4(x!, y!)) };
const AUGEN_GANZ: Auge[] = [
  { m: ganz5(318, 572), R: 5.6, w: -.35, rand: [[205, 610], [270, 565], [340, 537], [390, 532], [375, 566], [312, 618]].map(([x, y]) => ganz5(x!, y!)) },
  { m: ganz5(672, 312), R: 5.6, w: -.5, rand: [[587, 403], [602, 350], [650, 304], [738, 252], [732, 312], [700, 355]].map(([x, y]) => ganz5(x!, y!)) }];
/** Risse unter dem Auge, vom Lid nach unten. */
const RISSE: P[][] = [[[315, 395], [322, 510], [335, 645], [380, 708], [425, 800], [370, 965], [350, 1070], [275, 1135], [312, 1445]], [[380, 708], [462, 785], [505, 862], [540, 1010], [555, 1175]]].map(r => r.map(([x, y]) => o(700 + x! / 2.5, 820 + y! / 2.5)));
/** Fäden der ganzen Figur: oben, unten. */
const FAEDEN: [P, P][] = ([[[238, 540], [434, 1402]], [[490, 280], [586, 1718]], [[598, 0], [602, 540]], [[1270, 520], [1140, 1295]], [[1030, 200], [914, 1790]]] as [P, P][]).map(([a, b]) => [o(...a), o(...b)]);
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

/** Fäden im Theaterbild: oben, unten. Augen: Mitte. */
const FAEDEN_BUEHNE: [P, P][] = [[[1024, 192], [1087, 469]], [[1063, 0], [1087, 457]], [[1140, 0], [1140, 190]], [[1236, 0], [1235, 270]], [[1283, 0], [1242, 590]], [[1322, 0], [1314, 430]], [[1359, 187], [1316, 425]]], AUGEN_BUEHNE: P[] = [[1141.5, 259], [1164, 243.5]];
async function baue(): Promise<Einstellung[]> {
  const [saal, leer, maske, nah, ganz, haende] = await Promise.all([ladeBild(BILD['p_intro_marionette_auftritt']!), ladeBild(BILD['p_intro_marionette_auftritt_h']!), ladeBild(BILD['p_intro_marionette_auftritt_m']!), ladeBild(BILD['p_intro_marionette_nah']!), ladeBild(BILD['p_intro_marionette_ganz']!), ladeBild(BILD['p_blatt_marionette_haende']!)]); for (const b of [nah, ganz]) feiner.set(b, b.width / 768);
  /** Teile des Theaterbilds, die sich für sich bewegen: die Puppe und die Sitze vorn, weich aus demselben Bild geschnitten. */
  const teil = (kanal: number, dunkel: number): HTMLCanvasElement => { const [m, mg] = blatt(maske.width, maske.height); mg.drawImage(maske, 0, 0); const d = mg.getImageData(0, 0, m.width, m.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i + kanal]!; } mg.putImageData(d, 0, 0); const [c, g] = blatt(saal.width, saal.height); g.drawImage(saal, 0, 0); if (dunkel) { g.fillStyle = `rgba(2,6,8,${dunkel})`; g.fillRect(0, 0, c.width, c.height); } g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0, c.width, c.height); return c; };
  const puppe = teil(0, 0), sitze = teil(1, .5);
  const RI = 80, [iris, ig] = blatt(RI * 3, RI * 3); ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', MARIONETTE_AUGEN);
  /** Unser Auge an der Stelle des gemalten. auf: wie weit es offen ist. */
  const auge = (g: Ctx, L: Lage, a: Auge, auf: number, glanz: number, t: number): void => {
    const [x, y] = L.p(...a.m), r = a.R * L.s; g.save(); g.beginPath(); a.rand.forEach((q, i) => { const [u, v] = L.p(...q); if (i) g.lineTo(u, v); else g.moveTo(u, v); }); g.closePath(); g.clip();
    g.fillStyle = `rgba(196,236,226,${.9 * auf})`; g.fillRect(x - r * 4, y - r * 3, r * 8, r * 6); const z = r / RI * (1 + .02 * Math.sin(t * 5)), d = RI * 3 * z; g.translate(x, y); g.rotate(a.w); g.drawImage(iris, -d / 2, -d / 2, d, d);
    const v = g.createLinearGradient(0, -r, 0, r * .3); v.addColorStop(0, 'rgba(1,14,12,.75)'); v.addColorStop(1, 'rgba(1,14,12,0)'); g.fillStyle = v; g.fillRect(-r * 4, -r * 2, r * 8, r * 4); if (auf < 1) { g.fillStyle = `rgba(1,8,8,${.94 * (1 - auf)})`; g.fillRect(-r * 5, -r * 4, r * 10, r * 8); } g.restore();
    schein(g, x, y, r * (3.4 + 1.6 * glanz), LICHT, auf * (.34 + .5 * glanz), .4); schein(g, x, y, r * 1.1, [210, 255, 240], auf * (.25 + .5 * glanz));
  };
  /** Licht, das an einer Linie entlangläuft. */
  const lauf = (g: Ctx, L: Lage, Q: P[], q: number, br: number, k: number): void => {
    if (q <= 0 || k <= 0) return; const S = Q.map(p => L.p(...p)), n = (S.length - 1) * Math.min(1, q); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    for (const [b, f] of [[br * 5, `rgba(${LICHT},${.18 * k})`], [br * 2.2, `rgba(${LICHT},${.4 * k})`], [br, `rgba(214,255,242,${.85 * k})`]] as const) { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); g.moveTo(...S[0]!); for (let i = 1; i <= Math.ceil(n); i++) { const u = Math.min(1, n - i + 1), a = S[i - 1]!, c = S[i]!; g.lineTo(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u); } g.stroke(); } g.restore();
  };
  /** Die Hände genau auf denen der Vorlage, sie ziehen abwechselnd an. */
  const hand = (g: Ctx, L: Lage, t: number, k: number, zug: number): void => { for (const i of [0, 1]) { const [x, y] = L.p(...o(120 + (i ? 735 : 0), 130)), m = 768 / 1512 * L.s, d = (i ? 1 : -1) * (.012 * Math.sin(t * 2.1 + i * 2) + .035 * zug), X = i ? 540 : 0; g.save(); g.globalAlpha = k; g.translate(x + 270 * m, y); g.rotate(d); g.translate(0, -9 * zug * L.s + 2 * Math.sin(t * 1.7 + i * 1.3) * L.s); g.drawImage(haende, X, 0, 540, 420, -270 * m, 0, 540 * m, 420 * m); g.restore(); } };
  return [
    { s: 1.9, ein: 'dunkel', male(g, t, u) {
      // Die Kamera schiebt sich zwischen den Sitzen durch, vorn schneller als hinten. Erst glimmt nur die Bühne, dann geht mit einem Ruck der Scheinwerfer an.
      const z = 1.03 + .17 * sanft(-.2, 1.25, u), L = lage(1190, 470, 1190 - 130 * sanft(0, 1.2, u), 470 + 20 * u, z), an = sanft(.26, .31, u) * (1 - .55 * Math.exp(-(((u - .355) / .018) ** 2))), q = Math.max(0, u - .46), ruck = u > .46 ? Math.exp(-q * 7) : 0;
      g.fillStyle = '#010304'; g.fillRect(0, 0, W, H); male(g, leer, L);
      { const [x, y] = L.p(1190, 60), d = (.006 * Math.sin(t * 1.5) + .013 * ruck * Math.sin(q * 34)) * (.35 + .65 * an); g.save(); g.translate(x, y - 5 * ruck * L.s); g.rotate(d); g.drawImage(puppe, -1190 * L.s, -60 * L.s, 1920 * L.s, 1080 * L.s); g.restore(); }
      FAEDEN_BUEHNE.forEach((f, i) => lauf(g, L, f, sanft(.42 + .012 * i, .56 + .012 * i, u), 1.1, .85 * (1 - .6 * sanft(.62, .95, u))));
      for (const p of AUGEN_BUEHNE) { const [x, y] = L.p(...p), k = sanft(.60, .70, u); schein(g, x, y - 5 * ruck, 34, LICHT, .75 * k, .4); schein(g, x, y - 5 * ruck, 8, [214, 255, 242], k); }
      nebel(g, t, H * .60, H * .34, .16 + .3 * an, 30, DUNST);
      { const V = lage(1190, 470, 1190 - 175 * sanft(0, 1.2, u), 482 + 40 * u, z * (1.02 + .10 * u)); g.drawImage(sitze, V.x, V.y, 1920 * V.s, 1080 * V.s); }
      g.save(); g.globalCompositeOperation = 'multiply'; const [mx, my] = L.p(1190, 430), v = g.createRadialGradient(mx, my, H * .12, mx, my, H * 1.05), k = (r: number, gr: number, b: number, f: number): string => `rgb(${r + (255 - r) * f},${gr + (255 - gr) * f},${b + (255 - b) * f})`; v.addColorStop(0, k(34, 52, 56, an)); v.addColorStop(.45, k(26, 40, 44, an * .8)); v.addColorStop(1, k(16, 24, 28, an * .5)); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore();
      if (an > 0) { const [x, y] = L.p(1190, -40), [, b] = L.p(0, 850), c = g.createLinearGradient(0, y, 0, b); c.addColorStop(0, `rgba(150,235,205,${.20 * an})`); c.addColorStop(1, 'rgba(90,190,160,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(14px)'; g.fillStyle = c; g.beginPath(); g.moveTo(x - 70 * z, y); g.lineTo(x + 70 * z, y); g.lineTo(x + 330 * z, b); g.lineTo(x - 330 * z, b); g.closePath(); g.fill(); g.restore(); glut(g, t, 14, 3, 57, .5 * an, [150, 220, 200], '#e8fff6'); }
      rand(g, .55, NACHT); } },
    { s: 1.25, ein: 'schnitt', male(g, t, u) {
      const z = 3.25 - .62 * sanft(0, 1, u), L = lage(AUGE.m[0] - 34 * u, AUGE.m[1] + 6 * u, W * .53, H * .47, z), auf = sanft(.10, .26, u), glanz = Math.exp(-(((u - .32) / .16) ** 2)); g.fillStyle = '#010304'; g.fillRect(0, 0, W, H); seiten(g, nah, L, 60); breit(g, nah, L, 60);
      { const [x, y] = L.p(...AUGE.m), v = g.createRadialGradient(x, y, 60, x, y, W * .62); v.addColorStop(0, `rgba(2,10,12,${.62 * (1 - auf)})`); v.addColorStop(.45, `rgba(2,8,10,${.30 + .5 * (1 - auf)})`); v.addColorStop(1, 'rgba(1,4,5,.92)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      auge(g, L, AUGE, auf, glanz, t); RISSE.forEach((r, i) => lauf(g, L, r, sanft(.30 + .06 * i, .78, u), 2.2, .75 * (1 - sanft(.82, 1.02, u) * .5))); glut(g, t, 8, 4, 31, .5, LICHT, '#d8fff2'); rand(g, .45, NACHT); } },
    { s: 1.8, ein: 'dunkel', kurz: { s: 1.3, ab: .5 }, male(g, t, u) {
      const z = .99 + .02 * u, ruck = Math.exp(-Math.max(0, u - .30) * 16) * (u > .30 ? 1 : 0), L = lage(384, 1270 - 5 * ruck, W * .675, H * 1.06, z * .93); g.fillStyle = '#010304'; g.fillRect(0, 0, W, H); seiten(g, ganz, L, 70); breit(g, ganz, L, 70); hand(g, L, t, .55, ruck);
      FAEDEN.forEach((f, i) => lauf(g, L, f, sanft(.12 + .02 * i, .32 + .02 * i, u), 1.1, .9 * (1 - sanft(.34, .62, u)) + .16)); for (const a of AUGEN_GANZ) auge(g, L, a, 1, .3 + .7 * ruck, t);
      seite(g, W * .52, .78, NACHT); rand(g, .35, NACHT); nebel(g, t, H * .70, H * .4, .5, 34, DUNST); glut(g, t, 9, 4, 12, .5, LICHT, '#d8fff2'); name(g, 'Die', 'Marionette', sanft(.38, .60, u), LICHT, '#e6f6f0'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_MARIONETTE: Intro = { id: 'marionette', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
