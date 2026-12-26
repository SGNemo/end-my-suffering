/** Der Lahme Wolf: drei Bilder des Auftraggebers (Kopf von nah, Seite im Wald, Umriss vor dem Mond), nur zugeschnitten, bewegt, beleuchtet und vernebelt.
 *  Einzig die Augen sind unsere (wolfsauge.ts): der Streifen am Anfang ganz gemalt, im Kopfbild unsere Iris, überall weißer Rauch aus den Augen. */
import { BILD } from './assets.ts'; import { auftrittFrei, mitAuftritt } from './auftritte.ts'; import { sfx } from './audio.ts'; import { ART as WOLF_ART, Wolfsblick, glanz, iris as malWolf, rauch } from './wolfsauge.ts';
import { H, W, breit, ladeBild, lage, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = [number, number, number];
const TAU = Math.PI * 2, LICHT: RGB = [150, 195, 235], KERN: RGB = [240, 249, 255], NEBEL: RGB = [205, 218, 235], NACHT: RGB = [2, 4, 9];
/** Öffnung zwischen den Lidern im Kopfbild, dazu die Iris: Mitte, Halbmesser, Stauchung und Neigung (das hintere Auge steht schräg zu uns), s: Seite, zu der das Licht weht, ecke: wo es austritt. */
const AUGEN: { x: number; y: number; R: number; q: number; w: number; s: 1 | -1; ecke: P; m: P[] }[] = [
  { x: 374, y: 698, R: 34, q: .94, w: .5, s: -1, ecke: [364, 688], m: [[337, 668.5], [345, 669.5], [356, 673], [366, 679], [376, 687], [386, 696], [394, 704], [400, 712], [403.5, 721], [405, 733], [396, 734], [386, 733.5], [375, 730.5], [364, 724], [353, 713.5], [344, 701], [339, 688], [337, 676]] },
  { x: 578, y: 773, R: 20, q: .84, w: -.5, s: 1, ecke: [578, 777], m: [[594.5, 762.5], [586, 766], [577, 771], [567, 777.5], [554, 785.5], [558, 788.5], [565, 790.5], [574, 790], [582, 786.5], [589, 779.5], [593, 771]] },
];
const AUGE_MOND: P = [254, 869];
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
/** Unscharfer Wald neben dem Hochformat: der rechte und linke Rand der Vorlage, abwechselnd gespiegelt. */
function wald(b: HTMLImageElement, unscharf: number, hell: number, y: number, h: number, l: [number, number], r: [number, number]): HTMLCanvasElement {
  const [c, g] = blatt(W + 400, H), f = H / h; g.filter = `blur(${unscharf}px) brightness(${hell})`; let x = -60;
  for (let i = 0; x < c.width; i++) { const [q, m] = i % 4 < 2 ? l : r, w = m * f; g.save(); if (i % 2) { g.translate(2 * x + w, 0); g.scale(-1, 1); } g.drawImage(b, q, y, m, h, x, -20, w + 2, H + 40); g.restore(); x += w; }
  return c;
}
/** Runde Linie durch die Mitten zwischen den Punkten. */
function weich(g: Ctx, m: P[], zu: boolean): void {
  g.beginPath(); const n = m.length, mitte = (i: number): P => { const a = m[i % n]!, b = m[(i + 1) % n]!; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  g.moveTo(...(zu ? mitte(0) : m[0]!)); for (let i = 1; i < (zu ? n + 1 : n - 1); i++) g.quadraticCurveTo(...m[i % n]!, ...mitte(i)); if (zu) g.closePath();
}
async function baue(): Promise<Einstellung[]> {
  const [nah, seit, mond] = await Promise.all(['nah', 'seite', 'mond'].map(n => ladeBild(BILD['p_intro_wolf_' + n]!))) as [HTMLImageElement, HTMLImageElement, HTMLImageElement];
  const blick = new Wolfsblick(1920, 424), iris = malWolf(200), mondBlatt = blatt(W, H), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  const fern = wald(nah, 46, .34, 60, 420, [690, 78], [640, 60]), hinten = wald(seit, 12, .5, 560, 440, [0, 90], [670, 98]);
  /** Setzt unsere Iris in die Lidöffnungen. an: 0 dunkel .. 1 glimmt. Zeichnet in Bildpunkten der Vorlage, L legt sie auf die Leinwand. */
  const augen = (g: Ctx, t: number, an: number) => { for (const a of AUGEN) { const k = puls(t) * an, form = () => { weich(g, a.m, true); };
    g.save(); form(); g.clip(); g.fillStyle = '#04070d'; g.fillRect(a.x - 60, a.y - 60, 120, 120); g.save(); g.translate(a.x, a.y); g.rotate(a.w); g.scale(a.q, 1); g.imageSmoothingQuality = 'high'; g.drawImage(iris, -a.R * 1.5, -a.R * 1.5, a.R * 3, a.R * 3); g.restore();
    // Schatten des Oberlids: entlang der Lidkante, darunter bleibt es hell
    g.lineJoin = 'round'; for (const [d, h] of [[.62, .30], [.36, .45]] as const) { g.strokeStyle = `rgba(2,6,14,${h})`; g.lineWidth = a.R * d; weich(g, a.m.slice(0, a.s < 0 ? 9 : 5), false); g.stroke(); }
    g.fillStyle = `rgba(1,2,6,${.96 * (1 - an)})`; g.fillRect(a.x - 60, a.y - 60, 120, 120); g.restore();
    schein(g, a.x, a.y, a.R * 2.6, LICHT, .40 * k); schein(g, a.x, a.y + a.R * .25, a.R * 1.2, KERN, .42 * k, .7);
    // Pupille und ein einzelner Lichtpunkt liegen über dem Leuchten
    g.save(); form(); g.clip(); g.globalAlpha = an; g.translate(a.x, a.y); g.rotate(a.w); g.scale(a.q, 1); g.fillStyle = '#03060c'; g.beginPath(); g.arc(0, 0, a.R * .30, 0, TAU); g.fill(); g.rotate(-a.w); glanz(g, a.R * .82); g.restore(); } for (const a of AUGEN) rauch(g, ...a.ecke, a.s, a.R * .9, t, 1.35 * an, 7); };
  const boden = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, NEBEL), auf = (g: Ctx, L: Lage) => { g.translate(L.x, L.y); g.scale(L.s, L.s); };
  return [
    // Augenstreifen, ganz gemalt wie bei allen unseren Figuren: die Lider gehen auf, dann kommt der Rauch
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.12, .8, u), z = 1.03 + .04 * u, hoch = 212 * z; g.drawImage(blick.male(t + 2, sanft(.05, .42, u), an), W / 2 - 960 * z, H / 2 - hoch, 1920 * z, hoch * 2);
      for (const [a, b] of [[H / 2 - hoch - 1, 1], [H / 2 + hoch + 1, -1]] as const) { const w = g.createLinearGradient(0, a, 0, a + b * 90); w.addColorStop(0, '#000'); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.fillRect(0, Math.min(a, a + b * 90), W, 90); } rand(g, .8, NACHT); g.save(); g.translate(W / 2 - 960 * z, H / 2 - hoch); g.scale(z, z); blick.dampf(g, t + 2, 1.15 * an); g.restore(); } },
    // Naht oben, verbundenes Hinterbein unten; der Kopf bleibt links im Dunkeln
    { s: .75, ein: 'schnitt', ton: () => sfx.knurrt(), male(g, t, u) { const L = lage(545, 893, W / 2, H / 2, 2.42 - .05 * u); g.drawImage(hinten, -200, 0); breit(g, seit, L, 150); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#7f93ab'; g.fillRect(0, 0, W, H); g.restore(); { const v = g.createLinearGradient(W * .72, 0, W, 0); v.addColorStop(0, 'rgba(2,4,9,0)'); v.addColorStop(.55, 'rgba(2,4,9,.88)'); v.addColorStop(1, 'rgba(2,4,9,.95)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }
      const [nx, ny] = L.p(488, 762), [bx, by] = L.p(640, 1050); schein(g, nx, ny, 420, [170, 200, 230], .34); schein(g, bx, by, 300, [170, 200, 230], .30);
      seite(g, W * .46, .97, NACHT); rand(g, .7, NACHT); boden(g, t, H * .72, H * .5, .6, 80); boden(g, t + 6, H * .84, H * .34, .7, 130); } },
    { s: .95, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), L = lage(400, 760 - 128 * u, W / 2, H / 2, 1.62 - .74 * u); g.drawImage(fern, -180 + 60 * u, 0); breit(g, nah, L, 150 * L.s); g.save(); auf(g, L); augen(g, t, 1); g.restore(); rand(g, .7, NACHT); boden(g, t, H * .62, H * .6, .7, 60); boden(g, t + 7, H * .80, H * .4, .6, 100); } },
    { s: 1.05, ein: 'dunkel', male(g, t, u) { const z = 1.15 + .02 * u, L = lage(768, 625, W + 2, H / 2, z), k = puls(t); seiten(g, mond, L, 56); { const [c, o] = mondBlatt; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); o.imageSmoothingQuality = 'high'; o.drawImage(mond, L.x, L.y, mond.width * z, mond.height * z); o.globalCompositeOperation = 'destination-in'; const v = o.createLinearGradient(L.x, 0, L.x + 56, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); o.fillStyle = v; o.fillRect(0, 0, W, H); g.drawImage(c, 0, 0); } const [X, Y] = L.p(...AUGE_MOND); schein(g, X, Y, 46, LICHT, .6 * k); schein(g, X, Y, 14, KERN, .6 * k, .8); rauch(g, X, Y - 3, 1, 15, t, 1.1, 8);
      seite(g, W * .60, .6, NACHT); rand(g, .45, NACHT); boden(g, t, H * .70, H * .5, .6, 46); boden(g, t + 5, H * .82, H * .36, .7, 80); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_WOLF: Intro = { id: 'wolf', lade: () => fertig ??= mitAuftritt(baue(), 'wolf', WOLF_ART), frei: () => { auftrittFrei('wolf'); fertig = undefined; } };
