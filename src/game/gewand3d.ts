/** Die Zeichnung einer Figur als Stoff auf ihrem 3D-Körper. tools/art/figur3d wickelt das Drehblatt ab (Ärmel, Rumpf, Beine, Mantel, Haar, Gesicht), hier wird daraus Form am Skelett:
 *  Rohre mit den Maßen der Zeichnung, ein Gesicht über dem des Grundmodells und Haar als Tuch, das schwingt. */
import * as T from 'three';
import type { Held3D } from './held3d.ts';
import { Mantel } from './held3d.ts';
import { BILD } from './assets.ts';
import type { V } from './haltung.ts';
const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Eine Sprosse: Stelle auf dem Bild 0..1, Höhe in der Vorlage, halbe Breite, halbe Tiefe. */
export type Sprosse = [number, number, number, number];
export type Ort = [number, number, number, number];
export interface Haut { ort: Record<string, Ort> }

/** Bild aus tools/art/figur3d als Textur, Farben unverändert. */
export async function hautbild(name: string): Promise<T.Texture> { const im = new Image(); im.src = BILD['p_haut_' + name]!; await im.decode(); const t = new T.Texture(im); t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }

const LICHT = new T.Vector3(-.52, .62, .58).normalize();
/** Stoff aus der Zeichnung. Ihr gemalter Schatten bleibt, dazu kommt ein weicher Ton auf der abgewandten Seite. loch: durchsichtige Stellen fehlen. zusatz: GLSL, das c ändert (u = Ort auf dem Bild, w = Ort im Teil 0..1). */
export function stoff(karte: T.Texture, a: { loch?: boolean; schatten?: V; hell?: number; zusatz?: string; seite?: T.Side; werte?: Record<string, T.IUniform>; vor?: string; ort?: Ort } = {}): T.ShaderMaterial {
  const s = a.schatten ?? [.56, .52, .68], o = a.ort ?? [0, 0, 1, 1];
  const m = new T.ShaderMaterial({ side: a.seite ?? T.DoubleSide, uniforms: { karte: { value: karte }, L: { value: LICHT }, ort: { value: new T.Vector4(...o) }, ...a.werte },
    vertexShader: `varying vec3 n;varying vec2 u,w;uniform vec4 ort;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){u=uv;w=(uv-ort.xy)/ort.zw;
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      n=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
    fragmentShader: `varying vec3 n;varying vec2 u,w;uniform sampler2D karte;uniform vec3 L;${a.vor ?? ''}void main(){vec4 t=texture2D(karte,u);${a.loch ? 'if(t.a<.5)discard;' : ''}vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=smoothstep(-.12,.16,dot(N,L)-.12);vec3 c=t.rgb*${(a.hell ?? 1).toFixed(2)};${a.zusatz ?? ''}c*=mix(vec3(${s.map(q => q.toFixed(3)).join()}),vec3(1.),d);gl_FragColor=vec4(c,1.);}` });
  return m;
}
/** Form eines Teils mit durchsichtigen Stellen, für die Tuschelinien. */
export function lochform(karte: T.Texture): T.MeshNormalMaterial { const n = new T.MeshNormalMaterial({ side: T.DoubleSide }); n.onBeforeCompile = h => { h.uniforms.loch = { value: karte }; h.vertexShader = 'varying vec2 vL;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=uv;'); h.fragmentShader = 'varying vec2 vL;uniform sampler2D loch;\n' + h.fragmentShader.replace('void main() {', 'void main() { if(texture2D(loch,vL).a<.5) discard;'); }; n.customProgramCacheKey = () => 'lochform'; return n; }

/** Ein Ring eines Rohrs: Mitte, Richtung nach außen (90 Grad), Richtung nach vorn (0 Grad), halbe Breite, halbe Tiefe, Stelle auf dem Bild. */
export interface Ring { m: T.Vector3; x: T.Vector3; z: T.Vector3; b: number; t: number; v: number }
/** Rohr am Skelett. gewicht: je Punkt bis zu zwei Knochen mit Anteil des zweiten. ecke: 2 = Ellipse, mehr = kantiger. */
export function rohr(ringe: Ring[], ort: Ort, knochen: T.Object3D[], gewicht: (p: T.Vector3, i: number) => [number, number, number], mat: T.Material, N = 36, ecke = 2.3, spiegel = false): T.SkinnedMesh {
  const P: number[] = [], U: number[] = [], I: number[] = [], SI: number[] = [], SW: number[] = [], p = new T.Vector3();
  ringe.forEach((r, j) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** ecke + Math.abs(s) ** ecke) ** (-1 / ecke); p.copy(r.m).addScaledVector(r.x, s * k * r.b).addScaledVector(r.z, c * k * r.t); P.push(p.x, p.y, p.z); U.push(ort[0] + ort[2] * i / N, ort[1] + ort[3] * r.v); const [A, B, w] = gewicht(p, j); SI.push(A, B, 0, 0); SW.push(1 - w, w, 0, 0);
    if (j && i < N) { const q = (j - 1) * (N + 1) + i, z = q + N + 1; if (spiegel) I.push(q, q + 1, z, q + 1, z + 1, z); else I.push(q, z, q + 1, q + 1, z, z + 1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals();
  const n = g.getAttribute('normal'), a = new T.Vector3(), b = new T.Vector3(); for (let j = 0; j < ringe.length; j++) { const l = j * (N + 1), r = l + N; a.fromBufferAttribute(n, l).add(b.fromBufferAttribute(n, r)).normalize(); n.setXYZ(l, a.x, a.y, a.z); n.setXYZ(r, a.x, a.y, a.z); }
  const m = new T.SkinnedMesh(g, mat); m.bind(new T.Skeleton(knochen as T.Bone[]), new T.Matrix4()); m.frustumCulled = false; return m;
}
/** Zwischenringe, damit Rundungen und Gelenke weich laufen. Doppelte Stellen (Kanten) bleiben hart. */
export function feiner(R: Ring[], n: number): Ring[] { const A: Ring[] = []; for (let i = 0; i < R.length - 1; i++) { const a = R[i]!, b = R[i + 1]!; for (let k = 0; k < n; k++) { const t = k / n; A.push({ m: a.m.clone().lerp(b.m, t), x: a.x.clone().lerp(b.x, t).normalize(), z: a.z.clone().lerp(b.z, t).normalize(), b: a.b + (b.b - a.b) * t, t: a.t + (b.t - a.t) * t, v: a.v + (b.v - a.v) * t }); } } A.push(R[R.length - 1]!); return A; }

/** Unter der Kleidung bleibt vom Grundmodell nur der Hals. */
const nurHals = (m: T.SkinnedMesh): void => { const P = m.geometry.getAttribute('position'), ix = m.geometry.index!, p = new T.Vector3(), I: number[] = []; for (let i = 0; i < ix.count; i += 3) { let oben = true; for (let k = 0; k < 3; k++) if (p.fromBufferAttribute(P, ix.getX(i + k)).applyMatrix4(m.matrixWorld).y < 1.47 || Math.abs(p.x) > .1) oben = false; if (oben) I.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); } m.geometry = m.geometry.clone(); m.geometry.setIndex(I); };
export const ohneKleid = (H: Held3D): void => H.vrm.scene.traverse(o => { const m = o as T.SkinnedMesh; if (m.isSkinnedMesh && /Tops|Bottoms|Shoes/.test([m.material].flat()[0]!.name)) m.visible = false; if (m.isSkinnedMesh && /^Bodybaked(_1)?$/.test(m.name)) nurHals(m); });
/** Schuh aus der Seitenansicht. S: von der Ferse zur Spitze Bild x, oben, unten, halbe Breite. x: Knöchel, von/bis: Ausschnitt quer, y: Ausschnitt hoch, spann: Farbe der Oberseite, sohle: Höhe von Bildzeile 0. */
export interface Schuhform { S: number[][]; px: number; x: number; y: [number, number]; von: number; bis: number; spann: [number, number]; sohle: number }
export function schuh(karte: T.Texture, o: Ort, f: T.Vector3, l: number, a: Schuhform): T.Mesh {
  const N = 28, P: number[] = [], U: number[] = [], I: number[] = [];
  a.S.forEach(([x, oben, unten, w], j) => { for (let i = 0; i <= N; i++) { const q = i / N * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), k = (Math.abs(c) ** 2.8 + Math.abs(s) ** 2.8) ** (-1 / 2.8), y = (oben! + unten!) / 2 - c * k * (unten! - oben!) / 2; P.push(f.x + l * (s * k * w! + (a.x - x!) * .10) * a.px, a.sohle - y * a.px, f.z + (a.x - x!) * a.px); const auf = c > .1 && Math.abs(s) * k < .62, ux = auf ? a.spann[0] : x!, uy = auf ? a.spann[1] : clamp(y, oben! + 15, unten! - 3); U.push(o[0] + o[2] * clamp((a.von - ux) / (a.von - a.bis), .02, .98), o[1] + o[3] * (uy - a.y[0]) / (a.y[1] - a.y[0])); if (j && i < N) { const e = (j - 1) * (N + 1) + i, z = e + N + 1; I.push(e, e + 1, z, e + 1, z + 1, z); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(l > 0 ? I : I.map((_, i) => I[i - i % 3 + 2 - i % 3]!)); g.computeVertexNormals(); return new T.Mesh(g, stoff(karte));
}
/** Legt den Ausschnitt ort auf eine Fläche mit eigenen uv (0..1). f: eigene Stelle zu Stelle im Ausschnitt. */
export function belege(g: T.BufferGeometry, ort: Ort, f = (u: number, w: number): [number, number] => [u, w]): void { const U = g.getAttribute('uv') as T.BufferAttribute; for (let i = 0; i < U.count; i++) { const [u, w] = f(U.getX(i), U.getY(i)); U.setXY(i, ort[0] + ort[2] * clamp(u, .004, .996), ort[1] + ort[3] * clamp(w, .004, .996)); } U.needsUpdate = true; }

/** Gesicht aus der Zeichnung: eine Fläche über dem Gesicht des Grundmodells, dessen Augen, Brauen und Mund verschwinden. x0, y0: Augenmitte auf dem Bild, m: Meter je Bildpunkt. zu: Lider schließen (0..1). */
export function gesicht(H: Held3D, karte: T.Texture, ort: Ort, a: { b: number; h: number; x: number; y: number; m: number; augen: [number, number][]; lid: V }): { mesh: T.Mesh; zu: T.IUniform<number> } {
  const NX = 44, NY = 54, X = (i: number) => (i / NX * a.b - a.x) * a.m, Y = (j: number) => 1.603 - (j / NY * a.h - a.y) * a.m, Z = new Float32Array((NX + 1) * (NY + 1)).fill(-9), p = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const kopf = H.welt('head').getWorldPosition(new T.Vector3()), dy = kopf.y - 1.552;
  H.vrm.scene.traverse(o => { const s = o as T.SkinnedMesh; if (!s.isSkinnedMesh || !/^Face/.test(s.name)) return; const mat = [s.material].flat()[0]! as T.Material; if (/EYE|FaceMouth|Brow|Eyel/.test(mat.name) && !/SKIN/.test(mat.name)) { s.visible = false; if (!/White/.test(mat.name)) return; } const P = s.geometry.getAttribute('position'), ix = s.geometry.index!;
    for (let f = 0; f < ix.count; f += 3) { for (let k = 0; k < 3; k++) p[k]!.fromBufferAttribute(P, ix.getX(f + k)).applyMatrix4(s.matrixWorld); const [A, B, C] = p as [T.Vector3, T.Vector3, T.Vector3], F = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y); if (Math.abs(F) < 1e-10) continue;
      const i0 = Math.floor((Math.min(A.x, B.x, C.x) / a.m + a.x) / a.b * NX), i1 = Math.ceil((Math.max(A.x, B.x, C.x) / a.m + a.x) / a.b * NX), j0 = Math.floor(((1.603 + dy - Math.max(A.y, B.y, C.y)) / a.m + a.y) / a.h * NY), j1 = Math.ceil(((1.603 + dy - Math.min(A.y, B.y, C.y)) / a.m + a.y) / a.h * NY);
      for (let j = Math.max(0, j0); j <= Math.min(NY, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NX, i1); i++) { const x = X(i), y = Y(j) + dy, s1 = ((x - A.x) * (C.y - A.y) - (C.x - A.x) * (y - A.y)) / F, t1 = ((B.x - A.x) * (y - A.y) - (x - A.x) * (B.y - A.y)) / F; if (s1 < -.02 || t1 < -.02 || s1 + t1 > 1.02) continue; const z = A.z + (B.z - A.z) * s1 + (C.z - A.z) * t1, q = j * (NX + 1) + i; if (z > Z[q]!) Z[q] = z; } } });
  // Augenhöhlen und Rand glätten: Die Augen sind gemalt und liegen auf der Fläche
  const id = (i: number, j: number) => j * (NX + 1) + i, hol = (i: number, j: number) => Z[id(clamp(i, 0, NX), clamp(j, 0, NY))]!; for (let r = 0; r < 12; r++) { const A = Z.slice(); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) if (A[id(i, j)]! < -1) { let s = 0, n = 0; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const z = A[id(clamp(i + x!, 0, NX), clamp(j + y!, 0, NY))]!; if (z > -1) { s += z; n++; } } if (n) Z[id(i, j)] = s / n - .006; } }
  for (let r = 0; r < 5; r++) { const A = Z.slice(); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const y = Y(j), au = Math.exp(-(((y - 1.606) / .017) ** 2)) * (Math.abs(X(i)) > .012 ? 1 : .2), m = (A[id(clamp(i - 1, 0, NX), j)]! + A[id(clamp(i + 1, 0, NX), j)]! + A[id(i, clamp(j - 1, 0, NY))]! + A[id(i, clamp(j + 1, 0, NY))]!) / 4; Z[id(i, j)] = A[id(i, j)]! + Math.max(0, m - A[id(i, j)]!) * au + (m - A[id(i, j)]!) * .25; } }
  const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { P.push(X(i), Y(j) + dy, hol(i, j) + .0025); U.push(ort[0] + ort[2] * i / NX, ort[1] + ort[3] * j / NY); if (i < NX && j < NY) { const q = id(i, j), z = q + NX + 1; I.push(q, z, q + 1, q + 1, z, z + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  // Fürs Licht zeigt das Gesicht ruhiger nach vorn, sonst zerfällt es in Flecken
  const N = g.getAttribute('normal'), v = new T.Vector3(); for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(N, i); v.set(v.x * .75, v.y * .35 + .12, v.z + .55).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  const zu = { value: 0 }, AU = a.augen.map(([x, y]) => `lid(vec2(${(x / a.b).toFixed(4)},${(y / a.h).toFixed(4)}));`).join('');
  const m = new T.Mesh(g, stoff(karte, { loch: true, ort, schatten: [.78, .66, .76], werte: { zu }, vor: `uniform float zu;vec3 cc;vec2 ww;void lid(vec2 m){vec2 q=(ww-m)*vec2(${(a.b / a.h).toFixed(3)},1.);float x=q.x/.115,b=.052*(1.-x*x);if(abs(x)<1.){float o=mix(-b*.9,b*.55,zu);if(q.y>-b*1.25&&q.y<o)cc=vec3(${a.lid.join()});if(zu>.05&&abs(q.y-o)<.006*(1.-x*x)+.001)cc=vec3(.12,.05,.10);if(zu>.9&&q.y>=o&&q.y<b*1.1)cc=vec3(${a.lid.join()});}}`, zusatz: `if(zu>.02){cc=c;ww=w;${AU}c=cc;}` }));
  m.userData.form = lochform(karte); m.frustumCulled = false; return { mesh: m, zu };
}
/** Schale aus der Zeichnung vor dem Kopf (Stirnhaar): Punkte liegen auf dem Bild gerade nach vorn gesehen richtig und wölben sich um den Schädel. */
export function schale(karte: T.Texture, ort: Ort, a: { x0: number; x1: number; y0: number; y1: number; tiefe: (x: number, y: number) => number }, mat = stoff(karte, { loch: true, ort })): T.Mesh {
  const NX = 40, NY = 20, P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = a.x0 + (a.x1 - a.x0) * i / NX, y = a.y0 + (a.y1 - a.y0) * j / NY; P.push(x, y, a.tiefe(x, y)); U.push(ort[0] + ort[2] * i / NX, ort[1] + ort[3] * j / NY); if (i < NX && j < NY) { const q = j * (NX + 1) + i, z = q + NX + 1; I.push(q, z, q + 1, q + 1, z, z + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.userData.form = lochform(karte); m.frustumCulled = false; return m;
}
/** Haar als Tuch: Reihen von oben nach unten, die obersten sitzen am Kopf, der Rest schwingt und kehrt in seine Form zurück. */
export class Haartuch {
  mesh: T.Mesh; private ruhe: T.Vector3[]; private p: T.Vector3[] = []; private o: T.Vector3[] = []; private geo = new T.BufferGeometry(); init = false; private rest = 0; private t = 0; private kopf: T.Object3D; private rumpf: () => [T.Vector3, T.Vector3, number][]; private NX: number; private NY: number; private fest: number; private halt: number;
  /** f: Ruheort im Kopfraum zu Ort auf dem Bild (0..1). fest: Reihen, die am Kopf sitzen. halt: wie stark es in seine Form zurückkehrt. */
  constructor(kopf: T.Object3D, rumpf: () => [T.Vector3, T.Vector3, number][], karte: T.Texture, ort: Ort, NX: number, NY: number, f: (u: number, w: number) => V, fest: number, halt = 1, mat = stoff(karte, { loch: true, ort }), spiegel = false) {
    this.kopf = kopf; this.rumpf = rumpf; this.NX = NX; this.NY = NY; this.fest = fest; this.halt = halt; this.ruhe = []; const U: number[] = [], I: number[] = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { this.ruhe.push(kopf.worldToLocal(new T.Vector3(...f(i / NX, j / NY)))); this.p.push(new T.Vector3()); this.o.push(new T.Vector3()); U.push(ort[0] + ort[2] * (spiegel ? 1 - i / NX : i / NX), ort[1] + ort[3] * j / NY); if (i < NX && j < NY) { const q = j * (NX + 1) + i, z = q + NX + 1; I.push(q, z, q + 1, q + 1, z, z + 1); } }
    this.geo.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p.length * 3), 3)); this.geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); this.geo.setIndex(I); this.mesh = new T.Mesh(this.geo, mat); this.mesh.userData.form = lochform(karte); this.mesh.frustumCulled = false;
  }
  /** Haar am Rücken bleibt dort: Richtung nach vorn und ein Punkt der Schultern. Sonst schlägt es bei Drehungen durch den Körper nach vorn. */ vorn?: () => [T.Vector3, T.Vector3];
  mit(x: number, y: number): void { for (const q of [this.p, this.o]) for (const p of q) { p.x += x; p.y += y; } }
  schritt(dt: number, wind: number, boden: number, formen = true): void {
    const { NX, NY, p, o } = this, W = NX + 1, R = this.ruhe.map(r => this.kopf.localToWorld(r.clone())), q = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), K = this.rumpf(), V = this.vorn?.(); if (!this.init) { this.init = true; this.rest = 0; R.forEach((r, i) => { p[i]!.copy(r); o[i]!.copy(r); }); }
    this.rest += Math.min(dt, .1); const h = 1 / 90, zug = (a: number, b: number, fa: boolean, hart: number) => { const L = R[a]!.distanceTo(R[b]!); q.copy(p[b]!).sub(p[a]!); const l = q.length() || 1e-5, f = (l - L) / l * hart; if (fa) p[b]!.addScaledVector(q, -f); else { p[a]!.addScaledVector(q, f * .5); p[b]!.addScaledVector(q, -f * .5); } };
    while (this.rest >= h) { this.rest -= h; this.t += h;
      for (let i = 0; i < p.length; i++) { const j = Math.floor(i / W); if (j < this.fest) { p[i]!.copy(R[i]!); o[i]!.copy(R[i]!); continue; } const k = (j - this.fest + 1) / (NY - this.fest + 1), w = Math.sin(this.t * 2.1 - k * 3.4 + i % W * .22) + .5 * Math.sin(this.t * 3.7 - k * 5 + i % W * .5); q.copy(p[i]!).sub(o[i]!).multiplyScalar(.975).clampLength(0, .03); o[i]!.copy(p[i]!); p[i]!.add(q); p[i]!.y -= 1.6 * h * h; p[i]!.x -= wind * (.55 + .5 * w) * k * h * h; p[i]!.z += .5 * w * k * h * h; p[i]!.lerp(R[i]!, clamp((.085 * (1 - k) ** 2 + .006) * this.halt)); }
      for (let r = 0; r < 3; r++) { for (let i = 0; i < p.length; i++) { const j = Math.floor(i / W); if (j >= this.fest) { zug(i - W, i, j === this.fest, 1); if (i % W) zug(i - 1, i, false, .5); } }
        for (let i = this.fest * W; i < p.length; i++) { const a = p[i]!; for (const [A, B, d] of K) { ab.copy(B).sub(A); const u = clamp(q.copy(a).sub(A).dot(ab) / ab.lengthSq()); c.copy(A).addScaledVector(ab, u); const l = a.distanceTo(c); if (l < d) a.sub(c).multiplyScalar(d / Math.max(l, .001)).add(c); } if (V) { const g = q.copy(a).sub(V[1]).dot(V[0]) - .035; if (g > 0) a.addScaledVector(V[0], -g * .35); } if (a.y < boden + .02) a.y = boden + .02; } } }
    if (!formen) return; const G = this.geo.getAttribute('position') as T.BufferAttribute; p.forEach((a, i) => G.setXYZ(i, a.x, a.y, a.z)); G.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
/** Mantelschoß aus der Zeichnung: Das Bild zeigt eine Hälfte von der Vorderkante bis zur Mitte hinten, die andere ist gespiegelt. */
export function schossstoff(m: Mantel, karte: T.Texture, ort: Ort, innen: V, innenTief: V, /** Goldkante am Futter */ gold = true): void {
  const lage = `vec2 ku(vec2 u){return vec2(${ort[0]}+${ort[2]}*clamp(1.-abs(2.*u.x-1.),.004,.996),${ort[1]}+${ort[3]}*clamp(u.y,.002,.998));}`, vs = 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', un = { karte: { value: karte }, L: { value: LICHT } }, v3 = (a: V) => `vec3(${a.map(q => q.toFixed(3)).join()})`;
  m.mesh.material = new T.ShaderMaterial({ side: T.BackSide, uniforms: un, vertexShader: vs, fragmentShader: `varying vec3 n;varying vec2 u;uniform sampler2D karte;uniform vec3 L;${lage}void main(){vec4 t=texture2D(karte,ku(u));if(t.a<.5)discard;float d=smoothstep(-.12,.16,-dot(normalize(n),L)-.12);gl_FragColor=vec4(t.rgb*mix(vec3(.56,.52,.68),vec3(1.),d),1.);}` });
  m.innen.material = new T.ShaderMaterial({ side: T.FrontSide, uniforms: un, vertexShader: vs, fragmentShader: `varying vec3 n;varying vec2 u;uniform sampler2D karte;uniform vec3 L;${lage}void main(){vec4 t=texture2D(karte,ku(u));if(t.a<.5)discard;float d=smoothstep(-.1,.2,dot(normalize(n),L)-.1),f=.5+.5*sin(u.x*46.+1.3*sin(u.y*4.)),e=min(1.-abs(2.*u.x-1.),1.);vec3 c=mix(${v3(innenTief)},${v3(innen)},d*.55+.45*f);${gold ? 'c=mix(vec3(.70,.52,.30),c,smoothstep(.008,.014,e));' : ''}gl_FragColor=vec4(c*(.62+.38*u.y),1.);}` });
  const f = new T.MeshNormalMaterial({ side: T.DoubleSide }); f.onBeforeCompile = h => { h.uniforms.loch = { value: karte }; h.vertexShader = 'varying vec2 vS;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv;'); h.fragmentShader = 'varying vec2 vS;uniform sampler2D loch;' + lage + '\n' + h.fragmentShader.replace('void main() {', 'void main() { if(texture2D(loch,ku(vS)).a<.5) discard;'); }; f.customProgramCacheKey = () => 'schoss' + ort.join(); m.mesh.userData.form = m.innen.userData.form = f;
}
export { D as GRAD, weich };
