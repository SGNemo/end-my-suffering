/** Angriff der Zahnfee: Solange die Zange zupackt, ist das Opfer als Röntgenbild zu sehen, mit Knochen im Umriss seiner Figur.
 *  Beim Helden kommen die Knochen aus seinem 3D-Modell und seiner Haltung, bei Truppen stehen sie unten als Zahlen. Eine neue Truppe ohne Eintrag zeigt nur ihren Umriss. */
import { ATLAS, BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { Stage } from './stage.ts';

type P = [number, number];
/** Alle Orte als Anteil am Bild der Figur (0..1). schaedel: Mitte, Größe, Blickrichtung (0 von vorn), Schnauze. rippen: von, bis auf der Wirbelsäule, Länge. metall: was Metall ist, leuchtet am hellsten. */
interface Skelett { schaedel: [x: number, y: number, r: number, seite: number, schnauze?: number]; wirbel: P[]; rippen: [number, number, number]; glieder: P[][]; metall?: P[][] }
const TRUPPEN: Record<string, Skelett> = {
  egel: { schaedel: [.69, .33, .12, 1], wirbel: [[.64, .52], [.62, .70], [.48, .78], [.30, .68], [.12, .56]], rippen: [.15, .8, .10], glieder: [[[.66, .60], [.76, .64], [.82, .60]]] },
  priesterin: { schaedel: [.715, .32, .058, 1], wirbel: [[.70, .41], [.69, .50], [.70, .60]], rippen: [.08, .62, .055], glieder: [[[.67, .63], [.655, .78], [.65, .93]], [[.735, .63], [.76, .78], [.765, .93]], [[.655, .435], [.63, .53], [.70, .52]], [[.75, .435], [.82, .52], [.80, .56]]], metall: [[[.10, .145], [.92, .665]], [[.17, .19], [.45, .03], [.66, .09]], [[.17, .19], [.52, .22], [.64, .20]], [[.17, .19], [.36, .34], [.42, .44]], [[.17, .19], [.10, .36], [.13, .58]]] },
  knecht: { schaedel: [.43, .27, .10, 1], wirbel: [[.42, .42], [.41, .54], [.42, .66]], rippen: [.08, .7, .11], glieder: [[[.36, .69], [.29, .79], [.32, .92]], [[.49, .69], [.55, .78], [.58, .87]], [[.31, .43], [.17, .52], [.32, .62]], [[.53, .43], [.68, .47], [.60, .56]]], metall: [[[.10, .73], [.60, .52]], [[.60, .55], [.72, .49], [.93, .58], [.88, .69], [.70, .69], [.60, .55]]] },
  kroete: { schaedel: [.70, .38, .125, 1], wirbel: [[.52, .38], [.36, .34], [.22, .46], [.20, .66]], rippen: [.1, .8, .10], glieder: [[[.22, .68], [.42, .62], [.30, .82], [.48, .93]], [[.58, .60], [.54, .76], [.67, .94]], [[.74, .60], [.86, .66], [.95, .60]]] },
  wolf: { schaedel: [.815, .33, .062, 1, 2], wirbel: [[.76, .33], [.66, .31], [.48, .30], [.28, .31], [.18, .26], [.05, .16]], rippen: [.10, .42, .20], glieder: [[[.66, .38], [.69, .56], [.655, .70], [.68, .83]], [[.27, .34], [.31, .54], [.25, .68], [.30, .83]], [[.31, .36], [.38, .56], [.31, .68], [.37, .71]]], metall: [[[.62, .40], [.585, .60], [.605, .93]]] },
  irrlicht: { schaedel: [.50, .49, .115, 1], wirbel: [[.47, .64], [.42, .74], [.46, .84]], rippen: [0, .8, .09], glieder: [[[.62, .54], [.78, .53], [.92, .46]]], metall: [[[.44, .80], [.58, .82], [.62, .92], [.52, .97], [.44, .90], [.44, .80]]] },
};
/** Bildpunkte je Spielbildpunkt. */ const S = 2;
const fertig = new Map<string, HTMLCanvasElement>(), leer = (w = HB.w * S, h = HB.h * S) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Fleisch als blasser Schatten, am Rand heller, wie auf einer Aufnahme. `form`: Deckkraft. */
function fleisch(form: HTMLCanvasElement): HTMLCanvasElement {
  const c = leer(), g = c.getContext('2d')!, i = leer(), k = i.getContext('2d')!; k.drawImage(form, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#0c0a24'; k.fillRect(0, 0, i.width, i.height);
  g.drawImage(i, 0, 0); const r = leer(), q = r.getContext('2d')!; q.fillStyle = '#8f9cff'; q.fillRect(0, 0, r.width, r.height); q.globalCompositeOperation = 'destination-out'; q.filter = `blur(${5 * S}px)`; q.drawImage(form, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'destination-in'; q.drawImage(form, 0, 0); g.globalAlpha = .75; g.drawImage(r, 0, 0); return c;
}
const HELL = '#dfe3ff', GRAU = '#98a2e0';
/** Ein Knochen: schmaler Schaft, an beiden Enden Knorren. */
function knochen(g: CanvasRenderingContext2D, a: P, b: P, w: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P = [-u[1], u[0]], p = (k: number, s: number): P => [a[0] + u[0] * k + n[0] * s, a[1] + u[1] * k + n[1] * s];
  g.fillStyle = 'rgba(132,142,214,.72)'; g.beginPath(); g.moveTo(...p(0, w * .8)); g.quadraticCurveTo(...p(l * .5, w * .25), ...p(l, w * .75)); g.lineTo(...p(l, -w * .75)); g.quadraticCurveTo(...p(l * .5, -w * .25), ...p(0, -w * .8)); g.fill();
  g.strokeStyle = HELL; g.lineWidth = Math.max(1.2, w * .28); for (const s of [1, -1]) { g.beginPath(); g.moveTo(...p(0, s * w * .75)); g.quadraticCurveTo(...p(l * .5, s * w * .24), ...p(l, s * w * .7)); g.stroke(); }
  g.fillStyle = HELL; for (const [k, s] of [[0, .5], [0, -.5], [l, .45], [l, -.45]] as const) { g.beginPath(); g.arc(...p(k, s * w), w * .58, 0, 7); g.fill(); }
}
/** Schädel im Dreiviertelprofil, durchscheinend mit hellem Rand und deutlich gezeichneten Zähnen. Ab Schnauze 1,5 ein Hundeschädel von der Seite. */
function schaedel(g: CanvasRenderingContext2D, x: number, y: number, r: number, seite: number, schnauze = 1): void {
  g.save(); g.translate(x, y); g.scale(seite < 0 ? -r : r, r); g.lineJoin = 'round'; const DUNKEL = '#0a0820', knochen_ = (f: () => void, w = .09) => { g.beginPath(); f(); g.fillStyle = 'rgba(132,142,214,.72)'; g.fill(); g.strokeStyle = HELL; g.lineWidth = w; g.stroke(); }, zahn = (X: number, Y: number, b: number, h: number) => { g.beginPath(); g.moveTo(X - b / 2, Y); g.lineTo(X + b / 2, Y); g.lineTo(X + b * .30, Y + h); g.lineTo(X - b * .30, Y + h); g.fill(); };
  if (schnauze > 1.5) {
    knochen_(() => { g.moveTo(-1, .1); g.bezierCurveTo(-1.1, -.7, -.2, -1, .4, -.62); g.bezierCurveTo(1, -.35, 1.7, -.22, 2.35, .0); g.lineTo(2.35, .30); g.lineTo(.5, .42); g.bezierCurveTo(-.1, .7, -.8, .6, -1, .1); }); knochen_(() => { g.moveTo(-.35, .5); g.lineTo(-.05, 1.0); g.lineTo(2.1, .74); g.lineTo(2.2, .58); g.lineTo(.3, .72); g.closePath(); }, .07);
    g.fillStyle = DUNKEL; g.beginPath(); g.ellipse(.42, -.18, .27, .21, .3, 0, 7); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { zahn(.7 + i * .21, .36 - i * .006, .16, i === 6 ? .40 : .17); zahn(.75 + i * .19, .74 - i * .015, .14, i === 6 ? -.34 : -.14); } g.restore(); return;
  }
  // Hirnschale, Unterkiefer, Jochbein
  knochen_(() => { g.moveTo(.62, .32); g.bezierCurveTo(.86, .05, .90, -.55, .48, -.90); g.bezierCurveTo(.05, -1.18, -.80, -1.08, -1.02, -.45); g.bezierCurveTo(-1.14, .0, -.85, .35, -.50, .42); g.lineTo(-.34, .70); g.lineTo(.60, .70); g.closePath(); });
  knochen_(() => { g.moveTo(-.62, .36); g.lineTo(-.46, .98); g.quadraticCurveTo(-.30, 1.30, .10, 1.34); g.lineTo(.48, 1.30); g.quadraticCurveTo(.62, 1.10, .60, .92); g.lineTo(-.22, .92); g.lineTo(-.40, .40); }, .07);
  g.fillStyle = DUNKEL; for (const [X, b, w] of [[-.16, .25, .12], [.46, .17, -.16]] as const) { g.beginPath(); g.ellipse(X, -.06, b, .25, w, 0, 7); g.fill(); } g.beginPath(); g.moveTo(.24, .18); g.lineTo(.12, .46); g.lineTo(.36, .46); g.fill();
  g.strokeStyle = HELL; g.lineWidth = .06; g.beginPath(); g.moveTo(-.78, .16); g.quadraticCurveTo(-.45, .34, -.12, .30); g.stroke();
  g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { zahn(-.24 + i * .125, .66, .115, .20); zahn(-.22 + i * .12, 1.08, .105, -.18); } g.restore();
}
function linie(P: P[], u: number): { p: P; n: P } { const k = Math.min(.9999, Math.max(0, u)) * (P.length - 1), i = Math.floor(k), a = P[i]!, b = P[i + 1]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { p: [a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)], n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; }
/** `w`: Dicke der Gliedmaßen in Bildpunkten. Orte schon in Bildpunkten der Leinwand. */
function skelett(form: HTMLCanvasElement, s: Skelett, w: number, laenge: number): HTMLCanvasElement {
  const o = leer(), g = o.getContext('2d')!; g.lineCap = g.lineJoin = 'round';
  for (const m of s.metall ?? []) { g.strokeStyle = '#ffffff'; g.lineWidth = w * .5; g.beginPath(); m.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
  const L = s.wirbel.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - s.wirbel[i]![0], p[1] - s.wirbel[i]![1]), 0), N = Math.max(6, Math.round(L / (w * 1.15)));
  const [a, b, r] = s.rippen, R = Math.max(4, Math.round((b - a) * N * .62)); g.strokeStyle = GRAU; g.lineWidth = w * .42; for (let i = 0; i <= R; i++) { const u = i / R, { p, n } = linie(s.wirbel, a + (b - a) * u), l = r * laenge * (.62 + .38 * Math.sin(Math.PI * (.2 + .7 * u))); for (const d of [1, -1]) { g.beginPath(); g.moveTo(...p); const t: P = [n[1] * d, -n[0] * d]; void t; g.quadraticCurveTo(p[0] + n[0] * d * l * 1.1 - n[1] * l * .1, p[1] + n[1] * d * l * 1.1 + n[0] * l * .1 - l * .12, p[0] + n[0] * d * l * .75, p[1] + n[1] * d * l * .75 + l * .42); g.stroke(); } }
  for (let i = 0; i <= N; i++) { const { p, n } = linie(s.wirbel, i / N); g.save(); g.translate(...p); g.rotate(Math.atan2(n[1], n[0])); g.fillStyle = HELL; g.beginPath(); g.roundRect(-w * .72, -w * .36, w * 1.44, w * .72, w * .25); g.fill(); g.restore(); }
  for (const K of s.glieder) for (let i = 1; i < K.length; i++) knochen(g, K[i - 1]!, K[i]!, w * (i > 1 ? .72 : .85));
  schaedel(g, ...s.schaedel);
  // Weicher Schein um die Knochen, alles bleibt im Umriss
  const c = fleisch(form), z = c.getContext('2d')!; z.save(); z.globalCompositeOperation = 'source-atop'; z.filter = `blur(${4 * S}px)`; z.globalAlpha = .55; z.drawImage(o, 0, 0); z.filter = 'none'; z.globalAlpha = 1; z.drawImage(o, 0, 0); z.restore(); return c;
}
let umriss: HTMLImageElement | null = null;
/** Vor dem Kampf alle Aufnahmen machen, damit beim Angriff nichts stockt. */
export async function aufnehmen(st: Stage, sprites: string[]): Promise<void> {
  const H = st.heldRuhig(S), f = leer(), g = f.getContext('2d')!; g.drawImage(H.bild, 0, 0, f.width, f.height); const o = (n: string): P => { const [x, y] = H.ort(n); return [(HB.x + x) * S, (HB.y + y) * S]; }, mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const kopf = o('head'), hals = o('neck'), hoch = Math.hypot(kopf[0] - o('hips')[0], kopf[1] - o('hips')[1]), r = hoch * .155, d: P = [kopf[0] - hals[0], kopf[1] - hals[1]], dl = Math.hypot(...d) || 1, au = H.augen, blick = Math.sign((au[0]![0] + au[1]![0]) / 2 - H.ort('head')[0]);
  fertig.set('held', skelett(f, { schaedel: [kopf[0] + d[0] / dl * r * .75 + blick * r * .25, kopf[1] + d[1] / dl * r * .75, r, blick], wirbel: [hals, o('chest'), o('spine'), o('hips')], rippen: [.05, .62, .21],
    glieder: [...['left', 'right'].flatMap(s => [[o(s + 'UpperArm'), o(s + 'LowerArm'), o(s + 'Hand'), o(s + 'MiddleProximal')], [o(s + 'UpperLeg'), o(s + 'LowerLeg'), o(s + 'Foot'), o(s + 'Toes')], [mix(hals, o('chest'), .1), o(s + 'UpperArm')], [o('hips'), o(s + 'UpperLeg')]])], metall: H.klinge.length ? [H.klinge.map(([x, y]) => [(HB.x + x) * S, (HB.y + y) * S] as P)] : [] }, hoch * .055, hoch));
  if (sprites.every(s => fertig.has(s))) return; if (!umriss) { umriss = new Image(); umriss.src = BILD['fig_s']!; await umriss.decode(); }
  const F = ATLAS.fig!, k = umriss.width / F.w; for (const s of sprites) { const q = F.f[`${s}_r0`]; if (fertig.has(s) || !q) continue; const [x, y, b, h, ax, ay] = q as [number, number, number, number, number, number], X = (HB.x - ax) * S, Y = (HB.y - ay) * S;
    const u = leer(b * S, h * S), z = u.getContext('2d', { willReadFrequently: true })!; z.drawImage(umriss, x * k, y * k, b * k, h * k, 0, 0, b * S, h * S); const D = z.getImageData(0, 0, u.width, u.height); for (let i = 0; i < D.data.length; i += 4) D.data[i + 3] = D.data[i]!; z.putImageData(D, 0, 0); const form = leer(); form.getContext('2d')!.drawImage(u, X, Y);
    const T = TRUPPEN[s], p = ([m, n]: P): P => [X + m * b * S, Y + n * h * S], g_ = b * S; fertig.set(s, T ? skelett(form, { schaedel: [...p([T.schaedel[0], T.schaedel[1]]), T.schaedel[2] * g_, T.schaedel[3], T.schaedel[4]], wirbel: T.wirbel.map(p), rippen: T.rippen, glieder: T.glieder.map(e => e.map(p)), metall: (T.metall ?? []).map(e => e.map(p)) }, h * S * .030, g_) : fleisch(form)); }
  umriss = null;
}
export const aufnahme = (id: string): HTMLCanvasElement | undefined => fertig.get(id);
