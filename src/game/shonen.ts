/** Macht aus der Spielfigur ein großes Shonen-Bild: mehr und größere Haarstacheln mit scharfem Grat, schwarze Schattenflächen, dicke Linien. */
import * as T from 'three';
const D = Math.PI / 180, v = (a: readonly number[]) => new T.Vector3(a[0], a[1], a[2]);
/** Ein Haarstachel: seite und hoch = wo er am Kopf sitzt (Grad, 0 = vorn), dann Richtung, in die er zeigt (rechts, hoch, vorn), Länge, Breite und wie er sich krümmt. */
export interface Dorn { seite: number; hoch: number; ri: [number, number, number]; l: number; w: number; bieg?: [number, number, number]; }
/** Klingenförmiger Stachel mit Grat: Querschnitt ist eine Raute, dadurch hat jede Strähne eine helle und eine schwarze Seite. */
export function haarNetz(k: T.Vector3, dorn: Dorn[], mat: T.Material): T.Mesh {
  const pos: number[] = [], nor: number[] = [], ix: number[] = [], N = 12;
  for (const d of dorn) {
    const n = v([Math.sin(d.seite * D) * Math.cos(d.hoch * D), Math.sin(d.hoch * D), Math.cos(d.seite * D) * Math.cos(d.hoch * D)]), c = v([k.x, k.y + .105, k.z + .002]).add(n.clone().multiply(v([.082, .098, .092]))), ri = v(d.ri).normalize(), b = v(d.bieg ?? [0, -.25, 0]);
    let se = ri.clone().cross(n); if (se.lengthSq() < .02) se = ri.clone().cross(v([0, 0, 1])); se.normalize(); const P: T.Vector3[][] = [];
    for (let i = 0; i <= N; i++) { const t = i / N, m = c.clone().addScaledVector(ri, t * d.l).addScaledVector(b, d.l * t * t), r = d.w * (t < .3 ? .62 + .38 * Math.sin(t / .3 * Math.PI / 2) : (1 - (t - .3) / .7) ** .85), tan = ri.clone().addScaledVector(b, 2 * t).normalize(), q = se.clone().addScaledVector(tan, -se.dot(tan)).normalize(), h = q.clone().cross(tan).normalize(); if (h.dot(n) < 0) h.negate();
      P.push([m.clone().addScaledVector(q, r), m.clone().addScaledVector(h, r * .55), m.clone().addScaledVector(q, -r), m.clone().addScaledVector(h, -r * .4)]); }
    // Jede der vier Seiten hat eine einzige Richtung zum Licht: eine Seite hell, eine schwarz, der Grat dazwischen bleibt scharf
    for (let s = 0; s < 4; s++) { const f = new T.Vector3(), teil: number[][] = []; for (let i = 0; i < N; i++) { const a = P[i]![s]!, e = P[i]![(s + 1) % 4]!, u = P[i + 1]![s]!, g = P[i + 1]![(s + 1) % 4]!, F = e.clone().sub(a).cross(u.clone().sub(a)), M = a.clone().add(e).multiplyScalar(.5).sub(P[i]![0]!.clone().add(P[i]![2]!).multiplyScalar(.5)), um = F.dot(M) > 0; if (!um) F.negate(); if (i > 1 && i < 8) f.add(F.normalize()); const o = pos.length / 3; for (const x of [a, e, u, g]) pos.push(x.x, x.y, x.z); teil.push(um ? [o, o + 1, o + 2, o + 1, o + 3, o + 2] : [o, o + 2, o + 1, o + 1, o + 2, o + 3]); }
      f.normalize(); for (let i = 0; i < N * 4; i++) nor.push(f.x, f.y, f.z); for (const q of teil) ix.push(...q); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); const m = new T.Mesh(g, mat); m.frustumCulled = false; return m;
}
const paar = (d: Dorn): Dorn[] => [d, { ...d, seite: -d.seite, ri: [-d.ri[0], d.ri[1], d.ri[2]], bieg: d.bieg && [-d.bieg[0], d.bieg[1], d.bieg[2]] }];
/** Frisur des Helden: alles nach oben und hinten gerissen, vorn schwere Strähnen ins Gesicht. */
export const MAEHNE: Dorn[] = [
  { seite: 4, hoch: 70, ri: [.10, 1, .05], l: 0.148, w: 0.041, bieg: [.35, -.15, -.35] }, { seite: -30, hoch: 70, ri: [-.30, 1, .0], l: 0.178, w: 0.043, bieg: [-.1, -.15, -.35] },
  { seite: 44, hoch: 62, ri: [.55, .9, .0], l: 0.178, w: 0.041, bieg: [.15, -.2, -.3] }, { seite: -62, hoch: 56, ri: [-.8, .72, 0], l: 0.170, w: 0.039, bieg: [-.05, -.3, -.2] },
  { seite: 72, hoch: 42, ri: [.92, .5, .05], l: 0.170, w: 0.038, bieg: [.05, -.4, -.25] }, { seite: -84, hoch: 34, ri: [-.95, .34, 0], l: 0.178, w: 0.038, bieg: [0, -.4, -.15] },
  { seite: 90, hoch: 20, ri: [.96, .14, -.05], l: 0.141, w: 0.034, bieg: [-.05, -.45, -.2] }, { seite: -98, hoch: 10, ri: [-.95, -.02, -.1], l: 0.148, w: 0.034, bieg: [.05, -.45, -.1] },
  { seite: 98, hoch: -4, ri: [.8, -.3, -.1], l: 0.156, w: 0.031, bieg: [-.2, -.5, -.05] }, { seite: -104, hoch: -12, ri: [-.8, -.4, -.1], l: 0.156, w: 0.031, bieg: [.2, -.5, 0] },
  ...paar({ seite: 128, hoch: 60, ri: [.55, .85, -.5], l: 0.222, w: 0.045, bieg: [.15, -.2, -.1] }), ...paar({ seite: 122, hoch: 34, ri: [.85, .45, -.4], l: 0.215, w: 0.043, bieg: [.05, -.3, -.1] }), ...paar({ seite: 128, hoch: 6, ri: [.85, 0, -.5], l: 0.192, w: 0.041, bieg: [0, -.35, 0] }), ...paar({ seite: 130, hoch: -24, ri: [.6, -.6, -.4], l: 0.163, w: 0.037, bieg: [0, -.3, .05] }),
  // Pony: vom Scheitel nach vorn, Spitzen bis an die Augen
  { seite: 14, hoch: 56, ri: [.16, -.30, .75], l: .185, w: .026, bieg: [-.10, -.60, -.66] }, { seite: -8, hoch: 58, ri: [-.02, -.26, .75], l: .205, w: .027, bieg: [-.06, -.62, -.66] }, { seite: -26, hoch: 56, ri: [-.24, -.28, .72], l: .175, w: .028, bieg: [-.06, -.60, -.62] },
  { seite: 32, hoch: 54, ri: [.42, -.30, .66], l: .175, w: .027, bieg: [-.06, -.62, -.56] }, { seite: -46, hoch: 52, ri: [-.50, -.30, .62], l: .18, w: .029, bieg: [.02, -.66, -.5] },
  { seite: 50, hoch: 48, ri: [.68, -.34, .50], l: .185, w: .028, bieg: [-.20, -.70, -.36] }, { seite: -62, hoch: 46, ri: [-.72, -.36, .46], l: .195, w: .029, bieg: [.22, -.72, -.30] },
  { seite: 70, hoch: 36, ri: [.72, -.5, .36], l: .20, w: .027, bieg: [-.36, -.6, -.14] }, { seite: -78, hoch: 34, ri: [-.70, -.52, .34], l: .215, w: .028, bieg: [.36, -.6, -.10] },
  { seite: 24, hoch: 58, ri: [.30, -.28, .72], l: .16, w: .022, bieg: [.02, -.62, -.6] },
  { seite: 4, hoch: 62, ri: [.40, -.12, .7], l: .15, w: .014, bieg: [.16, -.62, -.6] }, { seite: -36, hoch: 58, ri: [-.40, -.16, .7], l: .15, w: .013, bieg: [.34, -.66, -.55] },
];
