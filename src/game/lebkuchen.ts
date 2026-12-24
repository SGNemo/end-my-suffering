/** Angriff der Knusperhexe: Sie hält das Opfer als Lebkuchenfigur in der Luft und bricht sie durch. Der Riss läuft im selben Augenblick durch das Opfer.
 *  Die Figur entsteht aus dem Umriss des Opfers (Atlas oder gezeichneter Held), deshalb stimmt sie auch bei neuen Truppen und Helden. */
import * as N from './natur.ts';
import { ATLAS, BILD } from './assets.ts';
import { gefaehrtBild } from './gefaehrten.ts';
import { HB } from './gl.ts';
import { KRUME, ZUCKER } from './ofen.ts';
import { K } from './shaders.ts';
import { clamp } from './stage.ts';
import type { Actor, Stage } from './stage.ts';

type Punkt = [number, number];
/** Mitte des Bilds, größte Breite und Höhe der Figur darin, Plätze der beiden Hälften und der ganzen Figur (die Hexe steht nie mit dem Irrlicht im selben Kampf). */
const MX = 320, MY = 290, BREIT = 430, HOCH = 400, PLATZ = [HB.n + 15, HB.n + 16, HB.n + 17];
/** Verlauf des Bruchs von oben nach unten, x als Abstand zur Mitte. Oben und unten über den Rand hinaus. */
const BRUCH: Punkt[] = [[34, -290], [26, -200], [-22, -138], [20, -84], [-30, -30], [24, 22], [-18, 74], [30, 130], [-10, 200], [6, 290]];
const leer = (w = HB.w, h = HB.h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const zufall = (x: number, y: number) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Höhenbild des Teigs, sechs Stufen Rauschen, einmal gerechnet: grobe Beulen bis feine Krume. */
let teig: Float32Array | null = null;
function relief(): Float32Array {
  if (teig) return teig; const W = HB.w, H = HB.h, o = new Float32Array(W * H); for (let s = 0, p = 64, a = .5; s < 6; s++, p /= 2, a *= .62) for (let y = 0; y < H; y++) { const v = y / p, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f); for (let x = 0; x < W; x++) { const u = x / p, i = Math.floor(u), e = u - i, fx = e * e * (3 - 2 * e), n = i + s * 57, m = j + s * 31; o[y * W + x]! += a * ((zufall(n, m) * (1 - fx) + zufall(n + 1, m) * fx) * (1 - fy) + (zufall(n, m + 1) * (1 - fx) + zufall(n + 1, m + 1) * fx) * fy); } }
  return teig = o;
}
/** Aus einem Umriss (Deckkraft) wird Gebäck: runde Kanten, dunkler Rand, Zuckerguss auf der Linie, Krumen. `innen`: Zeichnung des Opfers als Prägung. */
function backen(form: HTMLCanvasElement, innen: HTMLCanvasElement | null, augen: Punkt[] = []): HTMLCanvasElement {
  const w = leer(), g = w.getContext('2d', { willReadFrequently: true })!, lies = (blur: number, q: HTMLCanvasElement) => { g.clearRect(0, 0, HB.w, HB.h); g.filter = blur ? `blur(${blur}px)` : 'none'; g.drawImage(q, 0, 0); g.filter = 'none'; return g.getImageData(0, 0, HB.w, HB.h); };
  const rund = lies(7, form), tief = lies(15, form).data, praeg = innen ? lies(1.2, innen).data : null, H = relief(), A = rund.data, r = new Uint8ClampedArray(A), W = HB.w;
  const st = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  for (let y = 1; y < HB.h - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = (y * W + x) * 4, a = r[i + 3]! / 255, da = st(.30, .40, a); if (da <= 0) { A[i + 3] = 0; continue; }
    // Licht von links oben über die runde Kante, dazu grobe Poren
    const licht = (r[i + 3 + 4 * W + 4]! - r[i + 3 - 4 * W - 4]!) / 255 * 5, n = y * W + x, beule = (H[n + W * 2 + 2]! - H[n - W * 2 - 2]!) * 1.5 + (H[n + W + 1]! - H[n - W - 1]!) * 1.7, pore = beule - .55 * st(.50, .38, H[n]!) - .1, m = praeg ? (praeg[i]! + praeg[i + 1]! + praeg[i + 2]!) / 765 : 0;
    const hell = clamp(.50 + .30 * st(.35, .95, tief[i + 3]! / 255) + .55 * licht + pore + .55 * (m - .22)), guss = st(.70, .76, a) * (1 - st(.84, .90, a));
    const f = .55 + .9 * H[n]! / 1.3, c = [22 + 132 * hell * f, 9 + 62 * hell * f, 5 + 27 * hell * f], gl = clamp(.62 + 1.4 * licht * (a < .8 ? -1 : 1) + .3 * beule), z = [250 * gl, 226 * gl, 232 * gl]; for (let k = 0; k < 3; k++) A[i + k] = c[k]! + (z[k]! - c[k]!) * guss; A[i + 3] = 255 * da;
  }
  g.putImageData(rund, 0, 0);
  // Augen aus Zuckerguss: zwei Kreuze
  g.lineCap = 'round'; g.lineWidth = 3.5; g.strokeStyle = '#ffe4f0'; g.shadowColor = '#ff4f94'; g.shadowBlur = 8; const mitte = augen.reduce((n, a) => n + a[0] / augen.length, 0); for (const [u, y] of augen) { const e = 5, x = mitte + Math.sign(u - mitte) * 12; g.beginPath(); g.moveTo(x - e, y - e); g.lineTo(x + e, y + e); g.moveTo(x + e, y - e); g.lineTo(x - e, y + e); g.stroke(); } return w;
}
/** Zeichnet `q` (Ausschnitt x, y, b, h) mittig und so groß wie möglich. `um`: gespiegelt. */
function einpassen(q: CanvasImageSource, x: number, y: number, b: number, h: number, um: boolean): HTMLCanvasElement {
  const c = leer(), g = c.getContext('2d')!, m = Math.min(BREIT / b, HOCH / h); g.translate(MX, MY); g.scale(um ? -m : m, m); g.drawImage(q, x, y, b, h, -b / 2, -h / 2, b, h); return c;
}
/** Zerschneidet die Figur am Bruch. Die Bruchkante glüht. */
function brechen(ganz: HTMLCanvasElement): HTMLCanvasElement[] {
  return [...[-1, 1].map(s => { const c = leer(), g = c.getContext('2d')!, weg = () => BRUCH.forEach(([x, y], i) => i ? g.lineTo(MX + x, MY + y) : g.moveTo(MX + x, MY + y));
    g.save(); g.beginPath(); weg(); g.lineTo(MX + s * 400, MY + 290); g.lineTo(MX + s * 400, MY - 290); g.closePath(); g.clip(); g.drawImage(ganz, 0, 0); g.restore();
    g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round'; for (const [w, f] of [[16, 'rgba(60,16,14,.75)'], [7, '#e8a868']] as const) { g.beginPath(); weg(); g.lineWidth = w; g.strokeStyle = f; g.stroke(); } return c; }), ganz];
}
const fertig = new Map<string, HTMLCanvasElement[]>(); let umriss: HTMLImageElement | null = null, farbe: HTMLImageElement | null = null;
/** Umriss einer Truppe aus dem Atlas: Weiß auf Schwarz wird zu Deckkraft. */
function ausAtlas(sprite: string): [HTMLCanvasElement, HTMLCanvasElement] | null {
  const neu = gefaehrtBild(sprite); if (neu) return [einpassen(neu.bild, 0, 0, neu.bild.width, neu.bild.height, false), einpassen(neu.bild, 0, 0, neu.bild.width, neu.bild.height, false)];
  const F = ATLAS.fig!, f = F.f[`${sprite}_r0`]; if (!f || !umriss || !farbe) return null; const [x, y, b, h] = f, k = umriss.width / F.w, m = farbe.width / F.w, c = leer(Math.round(b * k), Math.round(h * k)), g = c.getContext('2d')!; g.drawImage(umriss, x * k, y * k, b * k, h * k, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i]!; g.putImageData(d, 0, 0); return [einpassen(c, 0, 0, c.width, c.height, false), einpassen(farbe, x * m, y * m, b * m, h * m, false)];
}
/** Der gewählte Held in seiner Ruhehaltung, auf den Körper zugeschnitten. */
function ausHeld(st: Stage): [HTMLCanvasElement, HTMLCanvasElement, Punkt[]] {
  const { bild: q, augen } = st.heldGespreizt(), c = leer(q.width, q.height), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(q, 0, 0); const D = g.getImageData(0, 0, c.width, c.height).data; let a = c.width, b = 0, o = c.height, u = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (D[(y * c.width + x) * 4 + 3]! > 90) { a = Math.min(a, x); b = Math.max(b, x); o = Math.min(o, y); u = Math.max(u, y); }
  const p = einpassen(c, a, o, b - a, u - o, false), m = Math.min(BREIT / (b - a), HOCH / (u - o)); return [p, p, augen.map(([x, y]) => [MX + (HB.x + x - (a + b) / 2) * m, MY + (HB.y + y - (o + u) / 2) * m])];
}
/** Vor dem Kampf: alle Figuren backen, damit beim Angriff nichts stockt. */
export async function vorbacken(st: Stage, sprites: string[]): Promise<void> {
  if (!umriss) { const hole = async (n: string) => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; }; [umriss, farbe] = await Promise.all([hole('fig_s'), hole('fig_c')]); }
  for (const s of sprites) { if (fertig.has(s)) continue; const q = ausAtlas(s); if (q) fertig.set(s, brechen(backen(...q))); } umriss = farbe = null; fertig.delete('held'); fertig.set('held', brechen(backen(...ausHeld(st))));
}

/** Gezackter Riss, gibt es an der Figur und am Opfer. `k`: wie weit er schon läuft. */
function riss(st: Stage, x: number, y: number, m: number, k: number, al: number, halb = 200): void {
  const n = BRUCH.length - 1; for (let i = 0; i < n; i++) { const u = clamp(k * n - i); if (u <= 0) break; const [a, b] = [BRUCH[i]!, BRUCH[i + 1]!]; if (Math.max(Math.abs(a[1]), Math.abs(b[1])) > halb) continue; st.r.lines.seg(K.LINE, x + a[0] * m, y + a[1] * m, x + (a[0] + (b[0] - a[0]) * u) * m, y + (a[1] + (b[1] - a[1]) * u) * m, 2.4, 14, ...ZUCKER, al); }
}
/** Der Angriff: Figur erscheint, bricht nach `hit` Sekunden, die Hälften fallen. */
export function durchbrechen(st: Stage, hexe: Actor, z: Actor, hit: number): void {
  const paar = fertig.get(z === st.hero ? 'held' : z.sprite) ?? fertig.get('held'); if (!paar) return; paar.forEach((c, i) => st.r.heroPic(PLATZ[i]!, c));
  const [hx, hy] = hexe.at(0), oben = hy - 262, X = hx - 46, Y = hy - 128, M = .56, nach = .72, da = Math.min(.14, hit * .5);
  st.run(hit + nach, q => {
    const auf = clamp(q / da), k = 1 - (1 - auf) ** 3, n = Math.max(0, q - hit), los = clamp(n / nach), zitter = q > da && n <= 0 && !st.calm ? 2.2 * Math.sin(q * 95) : 0, m = M * (.55 + .45 * k), al = k * clamp((nach - n) / .25), s_ = clamp((q / hit - .80) / .16), Y_ = Y + (oben - Y) * (1 - s_ * s_); // erst hoch über ihrem Kopf, dann übers Knie
    st.r.lights.push({ x: X, y: Y_, r: 330, s: .6 * al * (1 - .5 * los), c: [1, .42, .52] }); st.r.add.glow(X, Y_, 190, ZUCKER[1], .15 * al * (1 - los));
    for (const s of n > 0 ? [0, 1] : [2]) { const w = s === 2 ? 0 : s ? 1 : -1, weg = 16 * clamp(n / .07) + 70 * los, fall = 420 * n * n; st.r.sprites.push({ atlas: 'hero', f: String(PLATZ[s]!), x: X + w * weg + zitter + (HB.x - MX) * m, y: Y_ + fall + (HB.y - MY) * m, z: 1e4, rot: w * (.10 * clamp(n / .07) + .55 * los), sq: 1, scale: m, flip: 1, al, hi: 1, wh: n > 0 && n < .05 ? .5 : 0, die: 0, tint: [0, 0, 0, 0], rim: [1, .30, .56], left: false, ghost: 0 }); }
    if (n <= 0) riss(st, X + zitter, Y_, m, clamp((q - da) / Math.max(.01, hit - da)), 1, z === st.hero ? 200 : 140);
    else if (n < .55) { const [x, y] = z.at(z.size * .52), g = z.size * z.scale * 62 / 290; riss(st, x, y, g, clamp(n / .06), clamp((.55 - n) / .35), 140); st.r.add.glow(x, y, 130, ZUCKER[1], .5 * clamp((.55 - n) / .55)); }
  });
  st.after(hit, () => { const b = hexe.at(0)[1], [x, y] = z.at(z.size * .5), u = z.at(0)[1]; st.licht(X, Y, 620, ZUCKER[1], 1.4, .5); N.splitter(st, X, Y, b, 54, { stoff: 'krume', k: 1.35, r: [6, 30], liegt: 1.3 }); N.rauch(st, X, Y, { r: 90, weit: 80, n: 4, al: .5, dur: 1.3, farbe: [.66, .54, .42] });
    // Dasselbe geschieht am Opfer: Der Bruch reißt Krümel und Staub heraus
    N.splitter(st, x, y, u, 34, { stoff: 'krume', k: 1.2, r: [6, 24] }); N.staub(st, x, u, { r: 240, al: .6, dur: 1.2, farbe: [.55, .42, .32] }); st.welle(x, y, 420, 12, .35); st.licht(x, y, 520, [1, .30, .56], 1.1, .4); });
}

/** Ausschnitt des Figurenbilds, der gebacken wird: Breite, Höhe, Mitte über dem Fuß. */ const TEIL = { b: 250, h: 236, mitte: -106 };
/** Backt eine fertige Zeichnung (Figurenbild bei Schärfe 1) für `selbstBrechen`. */
export function backeFigur(name: string, q: HTMLCanvasElement): void { const p = einpassen(q, HB.x - TEIL.b / 2, HB.y + TEIL.mitte - TEIL.h / 2, TEIL.b, TEIL.h, false); fertig.set(name, brechen(backen(p, p))); }
/** Die Hexe wird selbst zu Gebäck: ab `da` hart, Risse bis `ab`, dann fallen die Hälften und zerspringen am Boden. */
export function selbstBrechen(st: Stage, a: Actor, da: number, ab: number): void {
  const paar = fertig.get(a.sprite); if (!paar) return; paar.forEach((c, i) => st.r.heroPic(PLATZ[i]!, c)); const m = a.scale / Math.min(BREIT / TEIL.b, HOCH / TEIL.h), [x, b] = a.at(0), y = b + TEIL.mitte * a.scale, FALLT = .42;
  st.run(ab + FALLT, q => { if (q < da) return; const n = Math.max(0, q - ab), al = clamp((q - da) / .22), bebt = !st.calm && n <= 0 && q > ab - .3 ? 1.6 * Math.sin(q * 90) : 0;
    for (const s of n > 0 ? [0, 1] : [2]) { const w = s === 2 ? 0 : s ? 1 : -1, k = clamp(n / FALLT); st.r.sprites.push({ atlas: 'hero', f: String(PLATZ[s]!), x: x + w * (10 * clamp(n / .06) + 74 * k) + bebt + (HB.x - MX) * m, y: y + 58 * k * k + (HB.y - MY) * m, z: b + 2 + (s === 1 ? 1 : 0), rot: w * (.06 * clamp(n / .06) + 1.0 * k * k), sq: 1, scale: m, flip: 1, al, hi: .85, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [.7, .24, .30], left: false, ghost: 0 }); }
    if (n <= 0) riss(st, x + bebt, y, m, clamp((q - da - .2) / (ab - da - .2)), .9, 200); });
}
