/** Der Kerzenprinz: Kleidung, Haar und Krone für das Modell in held3d.ts. Vorlage ist das Bild der Person (schlichter Mantel, Goldkanten, Stiefel). */
import * as T from 'three';
import type { V } from './haltung.ts';
import type { Augenart } from './auge.ts';
const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), w3 = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
type RGB = [number, number, number];
const STOFF: RGB = [36, 34, 54], GOLD: RGB = [222, 164, 66];


/** Malt ein Kleidungsstück neu: farbe() bekommt den Ort am stehenden Körper (vorn = +z), die durchsichtigen Stellen der alten Textur bleiben. null oder grund = false: alte Farbe behalten. */
export function bemale(m: T.Mesh, alt: T.Texture, farbe: (p: T.Vector3) => RGB | null, G = 1024, grund = true): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = G; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(alt.image as CanvasImageSource, 0, 0, G, G); const B = g.getImageData(0, 0, G, G), P = m.geometry.getAttribute('position'), U = m.geometry.getAttribute('uv'), ix = m.geometry.index!;
  if (grund) for (let i = 0; i < G * G; i++) { B.data[i * 4] = STOFF[0]; B.data[i * 4 + 1] = STOFF[1]; B.data[i * 4 + 2] = STOFF[2]; }
  const p = [w3(0, 0, 0), w3(0, 0, 0), w3(0, 0, 0)], q = w3(0, 0, 0), u = [[0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < ix.count; i += 3) { for (let k = 0; k < 3; k++) { const j = ix.getX(i + k); p[k]!.fromBufferAttribute(P, j).applyMatrix4(m.matrixWorld); u[k] = [U.getX(j) * G, U.getY(j) * G]; }
    const [a, b, d] = u as [number[], number[], number[]], F = (b[0]! - a[0]!) * (d[1]! - a[1]!) - (d[0]! - a[0]!) * (b[1]! - a[1]!); if (Math.abs(F) < 1e-6) continue;
    const x0 = Math.floor(Math.min(a[0]!, b[0]!, d[0]!)) - 1, x1 = Math.ceil(Math.max(a[0]!, b[0]!, d[0]!)) + 1, y0 = Math.floor(Math.min(a[1]!, b[1]!, d[1]!)) - 1, y1 = Math.ceil(Math.max(a[1]!, b[1]!, d[1]!)) + 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5, Y = y + .5, s = ((X - a[0]!) * (d[1]! - a[1]!) - (d[0]! - a[0]!) * (Y - a[1]!)) / F, t = ((b[0]! - a[0]!) * (Y - a[1]!) - (X - a[0]!) * (b[1]! - a[1]!)) / F, rand = 1.2 / Math.sqrt(Math.abs(F)); if (s < -rand || t < -rand || s + t > 1 + rand) continue;
      q.copy(p[0]!).multiplyScalar(1 - s - t).addScaledVector(p[1]!, s).addScaledVector(p[2]!, t); const f = farbe(q); if (!f) continue; const o = ((((y % G) + G) % G) * G + (((x % G) + G) % G)) * 4; B.data[o] = f[0]; B.data[o + 1] = f[1]; B.data[o + 2] = f[2]; } }
  g.putImageData(B, 0, 0); const n = new T.CanvasTexture(c); n.flipY = alt.flipY; n.colorSpace = alt.colorSpace; n.channel = alt.channel; n.wrapS = alt.wrapS; n.wrapT = alt.wrapT; n.anisotropy = 8; return n;
}
const strecke = (x: number, y: number, a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
/** Oberteil: Kragenkante, Mittellinie, doppelte Linien von den Schultern zur Taille, Streifen auf der Schulter. */
export const jacke = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y; if (y > 1.512) return y > 1.53 ? GOLD : STOFF;
  if (p.z > .0) { if (x < .0058 && y > 1.2 && y < 1.53) return GOLD; for (const d of [0, .017]) if (y < 1.47 && strecke(x, y, [.104 + d, 1.45], [.004 + d * .7, 1.17]) < .0042) return GOLD; }
  if (y > 1.33 && x > .15 && x < .2 && ((x > .158 && x < .165) || (x > .174 && x < .181))) return GOLD; return STOFF; };
/** Bloße Hände statt der Handschuhe des Grundmodells. */
export const haende = (p: T.Vector3): RGB | null => Math.abs(p.x) > .5 && p.y > 1.2 ? [247, 214, 196] : null;
export const schlicht = (): RGB => STOFF;

const toon = (c: number, e = 0, k = 1, side: T.Side = T.FrontSide) => new T.MeshToonMaterial({ color: c, emissive: e, emissiveIntensity: k, side });
/** Rohr mit wechselnder Dicke zwischen zwei Punkten, r je Stelle [t, r]. */
export const schaft = (a: T.Vector3, b: T.Vector3, R: [number, number][], m: T.Material, tief = 1): T.Mesh => { const g = new T.LatheGeometry(R.map(([t, r]) => new T.Vector2(r, t * a.distanceTo(b))), 28), o = new T.Mesh(g, m); o.position.copy(a); o.quaternion.setFromUnitVectors(w3(0, 1, 0), b.clone().sub(a).normalize()); o.scale.z = tief; return o; };
/** Stiefelschäfte mit Umschlag und Ärmelaufschläge, fest an Unterschenkel und Unterarm. */
export function besatz(roh: (n: string) => T.Object3D, szene: T.Scene, stoff = 0x181722, kante = 0xe0a63c, glut = 0x3a2400, fein = false): void {
  const ort = (n: string) => roh(n).getWorldPosition(w3(0, 0, 0)), st = toon(stoff, 0, 1, T.DoubleSide), go = toon(kante, glut, 1, T.DoubleSide);
  for (const s of ['left', 'right']) { const f = ort(s + 'Foot'), k = ort(s + 'LowerLeg'), a = f.clone().lerp(k, -.06), B = roh(s + 'LowerLeg'); a.z += .004; const r = (t: number, q: number): [number, number] => [t, q];
    for (const [R, m] of [[fein ? [r(0, .053), r(.15, .049), r(.4, .055), r(.66, .061), r(.80, .063)] : [r(0, .056), r(.15, .053), r(.4, .060), r(.66, .068), r(.78, .069)], st], [fein ? [r(.78, .062), r(.79, .067), r(.93, .071), r(.935, .062)] : [r(.70, .070), r(.72, .083), r(.90, .092), r(.905, .080)], st], ...(fein ? [[[r(.918, .0715), r(.930, .072)], go]] : []), [fein ? [r(.79, .0675), r(.80, .0682)] : [r(.70, .0835), r(.722, .0845)], go]] as [[number, number][], T.Material][]) { const o = schaft(a, k, R, m, 1.12); szene.add(o); o.updateMatrixWorld(true); B.attach(o); }
    const h = ort(s + 'Hand'), e = ort(s + 'LowerArm'), A = roh(s + 'LowerArm'); for (const [R, m] of [[fein ? [r(.70, .038), r(.705, .047), r(.955, .051), r(.96, .038)] : [r(.66, .040), r(.665, .052), r(.955, .056), r(.96, .040)], st], [fein ? [r(.710, .0476), r(.722, .0482)] : [r(.665, .0535), r(.70, .0545)], go], [fein ? [r(.938, .0515), r(.952, .0520)] : [r(.915, .0565), r(.955, .0575)], go]] as [[number, number][], T.Material][]) { const o = schaft(e, h, R, m, 1); szene.add(o); o.updateMatrixWorld(true); A.attach(o); } }
}
/** Dornenkrone aus Gold mit Kerzen. Gibt die Gruppe und die Orte der Flammen zurück. */
export function krone(blaetter = false): { g: T.Group; flammen: T.Vector3[] } {
  const g = new T.Group(), go = toon(0xc88a34, 0x4a2c06, 1), hell = toon(0xf0c870, 0x6a4410, 1), wa = toon(0xfff3dc, 0x8a7258, 1), fl = new T.MeshBasicMaterial({ color: 0xffd27a }), kern = new T.MeshBasicMaterial({ color: 0xfff6dc }), rx = .108, rz = .118, flammen: T.Vector3[] = [];
  const rohr = (P: T.Vector3[], r: number, zu = false) => { g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P, zu), zu ? 90 : 10, r, 6, zu), go)); };
  for (let k = 0; k < 3; k++) rohr(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2, q = a * 9 + k * 2.09; return w3(Math.cos(a) * (rx + .005 * Math.cos(q)), .008 * Math.sin(q), Math.sin(a) * (rz + .005 * Math.cos(q))); }), blaetter ? .0068 : .0046, true);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + .1, u = i % 2 ? 1 : -.45, n = w3(Math.cos(a), 0, Math.sin(a)), o = new T.Mesh(new T.ConeGeometry(blaetter ? .0085 : .0056, blaetter ? .058 : .036, 5), i % 3 || !blaetter ? go : hell); o.position.set(n.x * (rx + .009), .012 * u, n.z * (rz + .009)); o.quaternion.setFromUnitVectors(w3(0, 1, 0), n.clone().multiplyScalar(.9).add(w3(-n.z * .5, u, n.x * .5)).normalize()); g.add(o); }
  // Spitze Goldblätter zwischen den Kerzen, vorn am höchsten
  if (blaetter) for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + Math.PI / 2, vorn = .5 + .5 * Math.sin(a), gross = i % 2 ? .6 : 1, h = (.040 + .034 * vorn) * gross, o = new T.Mesh(new T.ConeGeometry(.0105 * (.7 + .3 * gross), h, 4), i % 2 ? go : hell), n = w3(Math.cos(a), 0, Math.sin(a)); o.scale.z = .45; o.quaternion.setFromUnitVectors(w3(0, 1, 0), n.clone().multiplyScalar(.42 + .25 * (i % 2)).add(w3(-n.z * .22 * (i % 4 - 1.5), 1, n.x * .22 * (i % 4 - 1.5))).normalize()); o.position.set(n.x * (rx + .006 + h * .16), h * .42, n.z * (rz + .006 + h * .16)); g.add(o); }
  for (const [w, h, r] of [[90, .098, .0175], [58, .080, .016], [124, .088, .016], [30, .056, .0145], [152, .062, .0145], [2, .040, .013], [180, .042, .013], [-60, .06, .014], [-120, .06, .014]] as V[]) { const a = w * D, x = Math.cos(a) * rx * .87, z = Math.sin(a) * rz * .87, c = new T.Mesh(new T.CylinderGeometry(r * .92, r * 1.08, h, 14), wa); c.position.set(x, h / 2 - .004, z); g.add(c);
    for (let i = 0; i < 3; i++) { const b = w * 1.7 + i * 2.2, t = new T.Mesh(new T.SphereGeometry(r * .34, 8, 6), wa); t.scale.y = 2.2 + i; t.userData.ohneLinie = true; t.position.set(x + Math.cos(b) * r * .9, h * (.86 - .07 * i), z + Math.sin(b) * r * .9); g.add(t); }
    const form = (k: number) => new T.LatheGeometry([[0, 0], [.55, .10], [.82, .26], [.72, .46], [.40, .72], [.12, .92], [0, 1]].map(([q, y]) => new T.Vector2(q! * r * .78 * k, y! * r * 3.3 * k)), 12), f = new T.Mesh(form(1), fl), i = new T.Mesh(form(.62), kern); f.position.set(x, h, z); i.position.set(x, h + .002, z + .004); g.add(f, i); flammen.push(w3(x, h + r * 1.3, z)); }
  g.traverse(o => { o.frustumCulled = false; const m = (o as T.Mesh).material; if (m === fl || m === kern || m === go || m === hell) o.userData.ohneLinie = true; }); return { g, flammen };
}

/** Büschel als Rohr, das spitz ausläuft; P in Weltpunkten, m die Kopfmitte. */
const Q = 8;
function huelle(P: T.Vector3[], breite: number, mitte: T.Vector3, pos: Float32Array | number[], von: number, dick = .42, ab = .35): void {
  const n = P.length - 1, tan = w3(0, 0, 0), aus = w3(0, 0, 0), quer = w3(0, 0, 0), p = w3(0, 0, 0);
  for (let i = 0; i <= n; i++) { const t = i / n; tan.copy(P[Math.min(n, i + 1)]!).sub(P[Math.max(0, i - 1)]!).normalize(); aus.copy(P[i]!).sub(mitte); aus.y *= .35; aus.addScaledVector(tan, -aus.dot(tan)); if (aus.lengthSq() < 1e-8) aus.set(0, 0, 1); aus.normalize(); quer.copy(tan).cross(aus).normalize(); const b = breite * Math.min(1, .5 + t * 2.4) * (1 - Math.max(0, (t - ab) / (1 - ab)) ** 1.5) + .0004;
    for (let q = 0; q < Q; q++) { const a = q / Q * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); p.copy(P[i]!).addScaledVector(quer, x * b).addScaledVector(aus, (y * dick - .16 * x * x) * b); const o = von + (i * Q + q) * 3; pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z; } }
}
const netz = (n: number, von: number, ix: number[]) => { for (let i = 0; i < n; i++) for (let q = 0; q < Q; q++) { const a = von + i * Q + q, b = von + i * Q + (q + 1) % Q; ix.push(a, a + Q, b, b, a + Q, b + Q); } };
const kurve = (P: T.Vector3[], n: number) => new T.CatmullRomCurve3(P, false, 'centripetal').getPoints(n);
/** Kurzes Haar, fest am Kopf: Pony mit langer Strähne zwischen den Augen, gezackte Seiten. [Breite, [Seite, Höhe, Abstand]…] in Grad um die Kopfmitte. */
export type Kurz = [number, ...V[]][]; type Lang = [number, number, number, number][];
export const KURZ: Kurz = [
  [.030, [6, 86, 1.0], [3, 62, 1.15], [-2, 34, 1.26], [-3, 6, 1.30], [3, -26, 1.30]], [.026, [4, 86, 1.0], [-14, 62, 1.15], [-22, 34, 1.25], [-24, 8, 1.27], [-20, -12, 1.25]], [.026, [4, 86, 1.0], [24, 62, 1.15], [27, 34, 1.25], [25, 8, 1.27], [19, -14, 1.25]],
  [.030, [2, 86, 1.0], [-34, 62, 1.15], [-46, 32, 1.24], [-49, 2, 1.23], [-42, -22, 1.18]], [.030, [2, 86, 1.0], [40, 62, 1.15], [50, 32, 1.24], [52, 0, 1.23], [45, -24, 1.18]], [.034, [0, 85, 1.0], [-62, 60, 1.15], [-72, 26, 1.24], [-74, -14, 1.22], [-64, -44, 1.24]], [.034, [0, 85, 1.0], [64, 60, 1.15], [74, 26, 1.24], [76, -14, 1.22], [66, -44, 1.24]],
  [.030, [180, 80, 1.0], [-96, 48, 1.2], [-96, 6, 1.32], [-98, -18, 1.52]], [.030, [180, 80, 1.0], [96, 48, 1.2], [96, 6, 1.32], [98, -18, 1.52]], [.026, [180, 80, 1.0], [-112, 30, 1.26], [-110, -14, 1.42], [-108, -30, 1.72]], [.026, [180, 80, 1.0], [112, 30, 1.26], [110, -14, 1.42], [108, -30, 1.72]],
  [.018, [90, 70, 1.05], [-84, 30, 1.27], [-84, 4, 1.40], [-86, -8, 1.66]], [.018, [90, 70, 1.05], [84, 26, 1.27], [84, 0, 1.40], [86, -12, 1.68]], [.020, [180, 70, 1.05], [-100, 20, 1.28], [-98, -28, 1.50], [-96, -42, 1.95]], [.020, [180, 70, 1.05], [102, 18, 1.28], [100, -30, 1.50], [98, -46, 1.98]], [.014, [-20, 70, 1.12], [-58, 30, 1.27], [-60, -6, 1.27], [-52, -34, 1.24]], [.014, [20, 70, 1.12], [60, 30, 1.27], [62, -8, 1.27], [54, -38, 1.24]] ];
/** Langes Haar: [Seite am Kopf, Breite, Länge, Auslage]. Hängt als Kette von Punkten, weht und schwingt nach. */
const LANG_: Lang = [[-62, 0.026, 0.44, 0.3], [63, 0.026, 0.46, 0.27], [-74, 0.024, 0.3, 1.6], [75, 0.023, 0.28, 1.84], [-90, 0.032, 0.5, 2.6], [91, 0.03, 0.53, 2.34], [-100, 0.049, 0.6, 1.9], [101, 0.046, 0.56, 2.18], [-112, 0.061, 0.7, 2.6], [113, 0.059, 0.73, 2.47], [-118, 0.02, 0.44, 3.4], [119, 0.018, 0.41, 3.91], [-128, 0.066, 0.76, 2.4], [129, 0.063, 0.8, 2.31], [-140, 0.029, 0.58, 2.2], [141, 0.028, 0.54, 2.53], [-148, 0.068, 0.8, 1.8], [149, 0.066, 0.84, 1.75], [-166, 0.068, 0.82, 0.1], [167, 0.066, 0.76, 0.11]];
const KN = 11, FEIN = 30;
/** Was eine Figur ausmacht: Farben je Ort am Körper, Mantelstoff, Haar, Augen. Neue Figuren legen eine eigene Tracht an, statt die des Kerzenprinzen zu ändern. */
export interface Tracht { jacke: (p: T.Vector3) => RGB; hose: (p: T.Vector3) => RGB; haende: (p: T.Vector3) => RGB | null; haar: { licht: number; schatten: number; kurz?: Kurz; lang?: Lang; /** Farbe längs der Strähnen (v: Ansatz bis Spitze), wird mit licht und schatten multipliziert. */ verlauf?: () => T.Texture }; /** Schulterbreite, sonst 1.12. */ schultern?: number; /** Kopfgröße samt Haar, sonst 1. */ kopf?: number; iris?: Augenart; /** Farbe rund um die Iris. */ augweiss?: number; haut?: number; brauen?: number; kante?: V; stoff?: Stoff }
/** Mantelstoff, Farben als GLSL. naht: Doppelkante am Saum. futter: Zeilen, die c innen verändern (u = Ort im Stoff, d = 1 im Licht). weg: Bedingung, unter der der Stoff fehlt (Fetzen). */
export interface Stoff { aussen: string; aussenTief: string; innen: string; innenTief: string; naht: string; nahtInnen: string; futter?: string; /** Dasselbe für außen, etwa Stickerei. */ muster?: string; weg?: string; laenge: number; /** Zieht beide Vorderkanten nach außen, damit der Mantel offen fällt. */ weit?: number }
export const PRINZ: Tracht = { jacke, hose: schlicht, haende, haar: { licht: 0x44308c, schatten: 0x1a1046 } };
export class Haar {
  private mitte: T.Vector3; private p: T.Vector3[][] = []; private o: T.Vector3[][] = []; private fest: T.Vector3[][] = []; private geo = new T.BufferGeometry(); private pos: Float32Array; mesh: T.Mesh; init = false; /** 1 = lockige Spitzen, 0 = glatt. */ welle = 1; /** Dicke eines langen Rocks, über den das Haar fällt, 0 = keiner. */ rock = 0; private rest = 0; private t = 0;
  private lang: Lang; private kopf: T.Object3D; private rumpf: { oben: T.Object3D; unten: T.Object3D; schulter: T.Object3D[] };
  constructor(kopf: T.Object3D, rumpf: { oben: T.Object3D; unten: T.Object3D; schulter: T.Object3D[] }, mat: T.Material, szene: T.Scene, KURZ_: Kurz = KURZ, LANG: Lang = LANG_) {
    this.lang = LANG; this.kopf = kopf; this.rumpf = rumpf;
    const r = kopf.getWorldPosition(w3(0, 0, 0)), M = this.mitte = w3(r.x, r.y + .105, r.z + .002), am = ([s, h, q]: V) => { const c = Math.cos(h * D); return w3(Math.sin(s * D) * c * .086 * q, Math.sin(h * D) * .104 * q, Math.cos(s * D) * c * .098 * q).add(M); };
    const pos: number[] = [], ix: number[] = [], uv: number[] = [], str = (n: number, i: number) => { for (let k = 0; k <= n; k++) for (let q = 0; q < Q; q++) uv.push(i * .137 + .09 * q / Q, k / n); }; for (const [b, ...P] of KURZ_) { str(18, uv.length % 97); const von = pos.length, L = kurve(P.map(am), 18); huelle(L, b, M, pos, von); netz(18, von / 3, ix); }
    const kg = new T.SphereGeometry(1, 30, 20, 0, Math.PI * 2, 0, Math.PI * .60).rotateX(-.72), kp = kg.getAttribute('position'), v0 = pos.length / 3; for (let i = 0; i < kp.count; i++) uv.push(Math.atan2(kp.getX(i), kp.getZ(i)) * 2, .2), pos.push(M.x + kp.getX(i) * .089, M.y + kp.getY(i) * .102, M.z + kp.getZ(i) * .099); for (let i = 0; i < kg.index!.count; i++) ix.push(v0 + kg.index!.getX(i));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const k = new T.Mesh(g, mat); k.frustumCulled = false; szene.add(k); k.updateMatrixWorld(true); kopf.attach(k);
    for (const [s] of LANG) { this.fest.push([[s * .5 + (Math.abs(s) > 90 ? 90 * Math.sign(s) : 0), 78, 1.02], [s, 44, 1.17], [s, 8, 1.24], [s, -22, 1.26]].map(a => kopf.worldToLocal(am(a as V)))); this.p.push(Array.from({ length: KN }, () => w3(0, 0, 0))); this.o.push(Array.from({ length: KN }, () => w3(0, 0, 0))); }
    uv.length = 0; LANG.forEach((_, i) => str(FEIN, i)); const lx: number[] = [], fx: number[] = []; LANG.forEach(([, b], i) => netz(FEIN, i * (FEIN + 1) * Q, b < .01 ? fx : lx)); this.pos = new Float32Array(LANG.length * (FEIN + 1) * Q * 3); this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); this.geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); this.geo.setIndex(lx); this.mesh = new T.Mesh(this.geo, mat); this.mesh.frustumCulled = false; szene.add(this.mesh);
    if (fx.length) { const f = new T.BufferGeometry(); for (const n of ['position', 'uv']) f.setAttribute(n, this.geo.getAttribute(n)); f.setIndex(fx); const m = new T.Mesh(f, new T.MeshBasicMaterial({ color: 0x5b4a80 })); m.frustumCulled = false; m.userData.ohneLinie = true; szene.add(m); } // Einzelne Haare: ohne Tuschelinie, sonst bleibt nur die Linie übrig
  }
  /** Wird die Figur versetzt, geht das Haar großteils mit. */
  mit(x: number, y: number): void { for (const q of [this.p, this.o]) for (const l of q) for (const p of l) { p.x += x; p.y += y; } }
  schritt(dt: number, wind: number, boden: number, formen = true): void {
    const anf = this.fest.map(f => f.map(p => this.kopf.localToWorld(p.clone()))), oben = this.rumpf.oben.getWorldPosition(w3(0, 0, 0)), unten = this.rumpf.unten.getWorldPosition(w3(0, 0, 0)), S = this.rumpf.schulter.map(s => s.getWorldPosition(w3(0, 0, 0))), mk = this.kopf.localToWorld(w3(0, .105, 0)), q = w3(0, 0, 0), ab = w3(0, 0, 0), c = w3(0, 0, 0); 
    const koerper: [T.Vector3, T.Vector3, number][] = [[oben, unten, .135], [S[0]!, S[1]!, .075]]; if (this.rock) koerper.push([S[0]!.clone().lerp(S[1]!, .5), oben, .135], [S[0]!.clone().lerp(S[1]!, .3), S[0]!.clone().lerp(S[1]!, .7), .115], [unten, unten.clone().add(w3(0, -.7, 0)), this.rock]);
    if (!this.init) { this.init = true; this.rest = 0; this.lang.forEach(([s, , L, a], i) => { const e = anf[i]![3]!, h = Math.sign(s); for (let k = 0; k < KN; k++) { this.p[i]![k]!.set(e.x + h * a * .11 * (k / KN), e.y - L * k / (KN - 1), e.z - .02 * k / KN); this.o[i]![k]!.copy(this.p[i]![k]!); } }); }
    this.rest += Math.min(dt, .1); const h = 1 / 90; while (this.rest >= h) { this.rest -= h; this.t += h;
      this.lang.forEach(([s, , L, a], i) => { const P = this.p[i]!, O = this.o[i]!, l = L / (KN - 1), e = anf[i]![3]!; P[0]!.copy(e); O[0]!.copy(e);
        for (let k = 1; k < KN; k++) { const p = P[k]!, o = O[k]!, u = k / KN, w = Math.sin(this.t * 2.1 + i * 1.3 - k * .55) * .5 + Math.sin(this.t * 3.4 + i * 2.1 - k * .3) * .3 + 1; q.copy(p).sub(o).multiplyScalar(.965).clampLength(0, .02); o.copy(p); p.add(q); p.y -= 6 * h * h; p.x += (-wind * .38 * w + Math.sign(s) * a * 2.2 * u) * h * h; p.z -= .5 * u * h * h; }
        for (let r = 0; r < 4; r++) { for (let k = 1; k < KN; k++) { ab.copy(P[k]!).sub(P[k - 1]!); const d = ab.length() || 1e-5, f = (d - l) / d; if (k === 1) P[k]!.addScaledVector(ab, -f); else { P[k - 1]!.addScaledVector(ab, f * .5); P[k]!.addScaledVector(ab, -f * .5); } }
          for (let k = 1; k < KN; k++) { const p = P[k]!; for (const [A, B, R] of koerper) { ab.copy(B).sub(A); const u = clamp(q.copy(p).sub(A).dot(ab) / ab.lengthSq()); c.copy(A).addScaledVector(ab, u); const d = p.distanceTo(c); if (d < R) p.sub(c).multiplyScalar(R / Math.max(d, .001)).add(c); } const d = p.distanceTo(mk); if (d < .112) p.sub(mk).multiplyScalar(.112 / Math.max(d, .001)).add(mk); if (p.y < boden + .03) p.y = boden + .03; } } }); }
    if (!formen) return; const seite = w3(1, 0, 0).transformDirection(this.kopf.matrixWorld), tiefe = w3(0, 0, 1).transformDirection(this.kopf.matrixWorld);
    this.lang.forEach(([, b], i) => { const s0 = this.lang[i]![0], h = Math.sign(s0), P = [...anf[i]!.slice(0, 3), ...this.p[i]!.map((p, k) => { /* Welle und ausgestellte Spitzen: nur im Bild, die Kette selbst bleibt glatt */ const u = k / (KN - 1), w = Math.sin(k * .95 + i * 2.3) * .024 * Math.min(1, u * 2.2) + .05 * u + .06 * u * u * u * (i % 6 > 1 ? 1 : -.8); return p.clone().addScaledVector(seite, h * w * this.welle).addScaledVector(tiefe, Math.cos(k * .8 + i * 1.7) * .016 * u * this.welle); })]; huelle(kurve(P, FEIN), b, mk, this.pos, i * (FEIN + 1) * Q * 3, .5, .62); }); this.geo.getAttribute('position').needsUpdate = true; this.geo.computeVertexNormals();
  }
}
