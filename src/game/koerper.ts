/** Eigener Körper für Figuren, denen der Heldenkörper nicht passt (Glöckner): Muskeln und Knochen als weiche Kugeln und Keulen, zu einer Haut verschmolzen und an die Knochen des Grundmodells gehängt. Alle Haltungen aus `haltung.ts` gelten damit weiter. */
import * as T from 'three';
import type { V } from './haltung.ts';
/** Keule von a nach b mit den Halbmessern r. `k` ist der Knochen, `s` staucht je Achse (1 = rund), `hart` klebt weniger mit den Nachbarn zusammen. */
export interface Muskel { k: string; a: V; b?: V; r: [number, number] | number; s?: V; hart?: boolean }

const abstand = (m: Muskel, x: number, y: number, z: number): number => {
  const a = m.a, b = m.b ?? m.a, s = m.s ?? EINS, r0 = typeof m.r === 'number' ? m.r : m.r[0], r1 = typeof m.r === 'number' ? m.r : m.r[1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], l = ux * ux + uy * uy + uz * uz, t = l ? Math.min(1, Math.max(0, ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / l)) : 0;
  return Math.hypot((x - a[0] - ux * t) / s[0], (y - a[1] - uy * t) / s[1], (z - a[2] - uz * t) / s[2]) - (r0 + (r1 - r0) * t);
};
const EINS: V = [1, 1, 1];
/** Verschmilzt die Muskeln zu einer Haut (Oberflächennetz) und verteilt sie auf die Knochen `namen`. weich: wie breit Übergänge sind, zelle: Feinheit in Metern. */
export function haut(M: Muskel[], namen: string[], weich = .035, zelle = .02): T.BufferGeometry {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const m of M) for (const p of [m.a, m.b ?? m.a]) for (let i = 0; i < 3; i++) { const r = Math.max(...[m.r].flat()) * (m.s?.[i] ?? 1) + 2 * zelle; lo[i] = Math.min(lo[i]!, p[i]! - r); hi[i] = Math.max(hi[i]!, p[i]! + r); }
  const N = lo.map((q, i) => Math.ceil((hi[i]! - q) / zelle) + 1) as [number, number, number], F = new Float32Array(N[0] * N[1] * N[2]).fill(1), id = (i: number, j: number, k: number) => i + N[0] * (j + N[1] * k);
  // Weiche Vereinigung, jeder Muskel nur in seiner Umgebung
  for (const m of M) { const w = m.hart ? weich * .35 : weich, von: number[] = [], nach: number[] = []; for (let i = 0; i < 3; i++) { const r = Math.max(...[m.r].flat()) * (m.s?.[i] ?? 1) + weich + 2 * zelle, b = m.b ?? m.a; von[i] = Math.max(0, Math.floor((Math.min(m.a[i]!, b[i]!) - r - lo[i]!) / zelle)); nach[i] = Math.min(N[i]! - 1, Math.ceil((Math.max(m.a[i]!, b[i]!) + r - lo[i]!) / zelle)); }
    for (let k = von[2]!; k <= nach[2]!; k++) for (let j = von[1]!; j <= nach[1]!; j++) for (let i = von[0]!; i <= nach[0]!; i++) { const o = id(i, j, k), d = abstand(m, lo[0]! + i * zelle, lo[1]! + j * zelle, lo[2]! + k * zelle), f = F[o]!, h = Math.max(0, w - Math.abs(d - f)) / w; F[o] = Math.min(d, f) - h * h * w * .25; } }
  // Je Zelle mit Vorzeichenwechsel ein Punkt
  const P: number[] = [], I: number[] = [], V = new Int32Array(F.length).fill(-1); for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let n = 0, x = 0, y = 0, z = 0; const e = (a: number, b: number, c: number) => F[id(i + a, j + b, k + c)]!;
    for (let q = 0; q < 12; q++) { const [a, b] = KANTEN[q]!, f = e(a![0]!, a![1]!, a![2]!), g = e(b![0]!, b![1]!, b![2]!); if (f < 0 === g < 0) continue; const t = f / (f - g); n++; x += a![0]! + (b![0]! - a![0]!) * t; y += a![1]! + (b![1]! - a![1]!) * t; z += a![2]! + (b![2]! - a![2]!) * t; }
    if (n) { V[id(i, j, k)] = P.length / 3; P.push(lo[0]! + (i + x / n) * zelle, lo[1]! + (j + y / n) * zelle, lo[2]! + (k + z / n) * zelle); } }
  const vier = (a: number, b: number, c: number, d: number, um: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (um) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); };
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const f = F[id(i, j, k)]! < 0; if (f !== F[id(i + 1, j, k)]! < 0) vier(V[id(i, j - 1, k - 1)]!, V[id(i, j, k - 1)]!, V[id(i, j - 1, k)]!, V[id(i, j, k)]!, !f); if (f !== F[id(i, j + 1, k)]! < 0) vier(V[id(i - 1, j, k - 1)]!, V[id(i, j, k - 1)]!, V[id(i - 1, j, k)]!, V[id(i, j, k)]!, f); if (f !== F[id(i, j, k + 1)]! < 0) vier(V[id(i - 1, j - 1, k)]!, V[id(i, j - 1, k)]!, V[id(i - 1, j, k)]!, V[id(i, j, k)]!, !f); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  // Gewichte: Wer am nächsten liegt, zieht am stärksten
  const S: number[] = [], W: number[] = []; for (let v = 0; v < P.length; v += 3) { const D = namen.map(() => 9); for (const m of M) { const n = namen.indexOf(m.k), d = abstand(m, P[v]!, P[v + 1]!, P[v + 2]!); if (d < D[n]!) D[n] = d; } const min = Math.min(...D), O = D.map((d, i) => [Math.exp(-(d - min) / .028), i] as const).sort((a, b) => b[0] - a[0]).slice(0, 4), sum = O.reduce((a, q) => a + q[0], 0); for (let i = 0; i < 4; i++) { S.push(O[i]?.[1] ?? 0); W.push((O[i]?.[0] ?? 0) / sum); } }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(S, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(W, 4)); return g;
}
const E = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], KANTEN = ([[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const).map(([a, b]) => [E[a], E[b]]);
/** Hängt die Haut an die Knochen. Die Knochen müssen in der Grundstellung stehen, in der die Muskeln beschrieben sind. */
export function gehaengt(g: T.BufferGeometry, m: T.Material, knochen: T.Object3D[]): T.SkinnedMesh { const o = new T.SkinnedMesh(g, m); o.frustumCulled = false; o.bind(new T.Skeleton(knochen as T.Bone[]), new T.Matrix4()); return o; }
