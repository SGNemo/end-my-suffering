/** Angriff der Zahnfee: Solange die Zange zupackt, ist das Opfer als Röntgenbild zu sehen, mit Knochen im Umriss seiner Figur.
 *  Beim Helden kommen die Knochen aus seinem 3D-Modell und seiner Haltung, bei Truppen stehen sie unten als Zahlen. Eine neue Truppe ohne Eintrag zeigt nur ihren Umriss. */
import { ATLAS, BILD } from './assets.ts';
import { gefaehrtBild } from './gefaehrten.ts';
import { HB } from './gl.ts';
import type { Stage } from './stage.ts';

type P = [number, number];
/** Alle Orte als Anteil am Bild der Figur (0..1). schaedel: Mitte, Größe, Blickrichtung (0 von vorn), Schnauze. rippen: von, bis auf der Wirbelsäule, Länge. metall: was Metall ist, leuchtet am hellsten. */
interface Skelett { schaedel: [x: number, y: number, r: number, seite: number, schnauze?: number]; wirbel: P[]; rippen: [number, number, number]; glieder: P[][]; metall?: P[][] }
const TRUPPEN: Record<string, Skelett> = {
  egel: { schaedel: [.886, .115, .055, 1], wirbel: [[.80, .08], [.71, .10], [.69, .22], [.73, .42], [.76, .62], [.69, .77], [.58, .85], [.42, .83], [.25, .80], [.10, .90]], rippen: [.12, .62, .05], glieder: [] },
  priesterin: { schaedel: [.665, .175, .085, 1], wirbel: [[.665, .27], [.65, .39], [.65, .525]], rippen: [.08, .62, .10], glieder: [[[.62, .54], [.63, .75], [.65, .96]], [[.70, .54], [.74, .75], [.82, .96]], [[.50, .33], [.53, .53], [.55, .62]], [[.72, .33], [.79, .43], [.87, .39]]], metall: [[[.87, .39], [.44, .14], [.13, .33]], [[.44, .14], [.25, .35]], [[.44, .14], [.83, .11]]] },
  knecht: { schaedel: [.40, .074, .12, 1], wirbel: [[.35, .18], [.33, .30], [.35, .45]], rippen: [.08, .7, .13], glieder: [[[.28, .46], [.26, .70], [.26, .95]], [[.42, .46], [.44, .70], [.47, .93], [.55, .94]], [[.22, .23], [.33, .35], [.62, .375]], [[.45, .25], [.56, .33], [.68, .35]]], metall: [[[.68, .42], [.66, .79], [.57, .86], [.57, .95], [.66, .95], [.92, .97], [.97, .83], [.90, .72], [.81, .76], [.79, .86], [.70, .86], [.69, .79]]] },
  kroete: { schaedel: [.79, .26, .13, 1], wirbel: [[.62, .36], [.45, .30], [.28, .36], [.16, .55]], rippen: [.1, .8, .10], glieder: [[[.18, .60], [.26, .75], [.12, .80], [.20, .95]], [[.52, .55], [.47, .72], [.66, .95]], [[.76, .60], [.80, .76], [.90, .88]]] },
  wolf: { schaedel: [0.857, 0.24, .062, 1, 2], wirbel: [[0.793, 0.251], [0.71, 0.229], [0.608, 0.208], [0.449, 0.219], [0.283, 0.219], [0.174, 0.316], [0.123, 0.499], [0.028, 0.746]], rippen: [.14, .48, .20], glieder: [[[0.595, 0.316], [0.563, 0.499], [0.56, 0.682], [0.57, 0.929], [0.614, 0.967]], [[0.633, 0.337], [0.627, 0.52], [0.637, 0.703], [0.669, 0.929], [0.723, 0.951]], [[0.238, 0.283], [0.206, 0.499], [0.127, 0.736], [0.127, 0.929], [0.168, 0.962]], [[0.27, 0.283], [0.315, 0.509], [0.248, 0.757], [0.302, 0.919], [0.343, 0.942]]], metall: [[[0.704, 0.159], [0.7, 0.262], [0.716, 0.359], [0.742, 0.439], [0.739, 0.542], [0.739, 0.66]]] },
  kraehe: { schaedel: [.45, .13, .085, 1], wirbel: [[.45, .22], [.45, .34], [.45, .46]], rippen: [.08, .62, .10], glieder: [[[.42, .48], [.38, .72], [.36, .95]], [[.50, .48], [.60, .72], [.66, .95]], [[.34, .26], [.24, .34], [.10, .32]], [[.56, .26], [.62, .40], [.62, .54]]], metall: [[[.05, .10], [.10, .50], [.13, .94]]] },
  knochen: { schaedel: [.46, .12, .10, 1], wirbel: [[.42, .20], [.42, .32], [.42, .44]], rippen: [.08, .72, .13], glieder: [[[.36, .48], [.32, .72], [.26, .95]], [[.48, .48], [.58, .72], [.66, .93]], [[.28, .24], [.26, .36], [.48, .34]], [[.56, .24], [.62, .36], [.52, .34]]], metall: [[[.50, .38], [.50, .97]], [[.38, .42], [.62, .42]]] },
  schwan: { schaedel: [.61, .09, .10, 1], wirbel: [[.58, .18], [.58, .32], [.58, .46]], rippen: [.08, .66, .11], glieder: [[[.54, .48], [.42, .72], [.30, .96]], [[.62, .48], [.80, .70], [.88, .94]], [[.68, .24], [.72, .38], [.80, .52]], [[.50, .20], [.32, .06], [.12, .20], [.06, .45]], [[.32, .06], [.24, .40], [.36, .72]], [[.32, .06], [.34, .36], [.58, .76]]] },
  reh: { schaedel: [.80, .28, .09, 1, 1.4], wirbel: [[.75, .36], [.72, .46], [.55, .44], [.38, .44], [.20, .45], [.10, .50]], rippen: [.28, .72, .13], glieder: [[[.18, .50], [.12, .70], [.06, .95]], [[.26, .50], [.32, .72], [.42, .94]], [[.66, .54], [.60, .76], [.64, .97]], [[.74, .54], [.86, .72], [.72, .88]], [[.74, .20], [.60, .10], [.58, .02]], [[.84, .20], [.92, .12], [.96, .08]]] },
  falada: { schaedel: [.78, .28, .15, 1, 2.2], wirbel: [[.62, .30], [.50, .45], [.46, .62], [.44, .80], [.45, .95]], rippen: [0, 0, 0], glieder: [] },
  zinn: { schaedel: [.66, .17, .15, 1], wirbel: [[.64, .22], [.62, .32], [.62, .43]], rippen: [.08, .74, .20], glieder: [[[.54, .46], [.56, .70], [.60, .96]], [[.70, .46], [.62, .70], [.66, .96]], [[.44, .24], [.12, .29], [.46, .32]], [[.84, .25], [.92, .40], [.95, .57]]], metall: [[[.26, .30], [.22, .55], [.16, .80], [.06, .97]], [[.48, .02], [.48, .12]]] },
  maeher: { schaedel: [.50, .16, .10, 1], wirbel: [[.52, .23], [.52, .35], [.50, .48]], rippen: [.08, .72, .14], glieder: [[[.46, .50], [.44, .68], [.56, .78], [.44, .94]], [[.58, .50], [.72, .70], [.86, .94]], [[.42, .25], [.38, .40], [.32, .54]], [[.68, .22], [.82, .38], [.76, .58]]], metall: [[[.04, .70], [.16, .80], [.36, .85]]] },
  ranke: { schaedel: [0, 0, 0, 0], wirbel: [[.55, .92], [.52, .72], [.36, .56], [.20, .38], [.24, .16], [.40, .08], [.55, .18], [.70, .30], [.86, .22], [.98, .32]], rippen: [0, 0, 0], glieder: [[[.50, .86], [.30, .92], [.08, .97]], [[.56, .86], [.76, .92], [.95, .97]]] },
  irrlicht: { schaedel: [.468, .555, .13, 1], wirbel: [[.468, .65], [.468, .69], [.468, .72]], rippen: [0, .8, .09], glieder: [], metall: [[[.10, .36], [.86, .36], [.72, .70], [.22, .70], [.10, .36]], [[.52, .13], [.70, .23], [.85, .32], [.93, .45], [.92, .63], [.87, .75], [.83, .95]]] },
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
  const F = ATLAS.fig!, k = umriss.width / F.w; for (const s of sprites) { const neu = gefaehrtBild(s), q = neu ? [0, 0, neu.b, neu.h, neu.ax, neu.ay] : F.f[`${s}_r0`]; if (fertig.has(s) || !q) continue; const [x, y, b, h, ax, ay] = q as [number, number, number, number, number, number], X = (HB.x - ax) * S, Y = (HB.y - ay) * S;
    const u = leer(b * S, h * S), z = u.getContext('2d', { willReadFrequently: true })!; if (neu) z.drawImage(neu.bild, 0, 0, b * S, h * S); else { z.drawImage(umriss, x * k, y * k, b * k, h * k, 0, 0, b * S, h * S); const D = z.getImageData(0, 0, u.width, u.height); for (let i = 0; i < D.data.length; i += 4) D.data[i + 3] = D.data[i]!; z.putImageData(D, 0, 0); } const form = leer(); form.getContext('2d')!.drawImage(u, X, Y);
    const T = TRUPPEN[s], p = ([m, n]: P): P => [X + m * b * S, Y + n * h * S], g_ = b * S; fertig.set(s, T ? skelett(form, { schaedel: [...p([T.schaedel[0], T.schaedel[1]]), T.schaedel[2] * g_, T.schaedel[3], T.schaedel[4]], wirbel: T.wirbel.map(p), rippen: T.rippen, glieder: T.glieder.map(e => e.map(p)), metall: (T.metall ?? []).map(e => e.map(p)) }, h * S * .030, g_) : fleisch(form)); }
  umriss = null;
}
export const aufnahme = (id: string): HTMLCanvasElement | undefined => fertig.get(id);
