/** 3D-Teile, deren Stoff aus den Drehblättern des Auftraggebers stammt (`p_modell_<name>`, ausgeschnitten mit `tools/art/modelle/<name>.py`). So trägt das Modell genau die Kleidung, die er gezeichnet hat. */
import { BILD } from './assets.ts';
import { ladeBild } from './intro.ts';
import * as T from 'three';
import type { V } from './haltung.ts';
export type Lage = [number, number, number, number]; export interface Modellbild { w: number; h: number; teile: Record<string, number[]> }
type RGB = [number, number, number];

const VS = 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = `varying vec3 n;varying vec2 u;uniform sampler2D bild;uniform vec3 L,innen;uniform vec2 ton;void main(){vec4 c=texture2D(bild,u);if(c.a<.5)discard;vec3 N=normalize(n);if(!gl_FrontFacing){N=-N;if(innen.x>=0.)c.rgb=innen*(.75+.5*dot(c.rgb,vec3(.33)));}
 c.rgb*=mix(ton.x,ton.y,smoothstep(.02,.10,dot(N,L)));gl_FragColor=vec4(c.rgb,1.);}`;

export class Stoffbild {
  private t: T.Texture; private ctx: CanvasRenderingContext2D; private B: Modellbild; private fertig: T.Material[] = [];
  private constructor(b: HTMLImageElement, B: Modellbild) {
    this.B = B; const c = document.createElement('canvas'); c.width = B.w; c.height = B.h; this.ctx = c.getContext('2d', { willReadFrequently: true })!; this.ctx.drawImage(b, 0, 0);
    this.t = new T.Texture(b); this.t.colorSpace = T.NoColorSpace; this.t.anisotropy = 4; this.t.generateMipmaps = true; this.t.minFilter = T.LinearMipmapLinearFilter; this.t.needsUpdate = true;
  }
  static async lade(name: string, B: Modellbild): Promise<Stoffbild> { return new Stoffbild(await ladeBild(BILD['p_modell_' + name]!), B); }
  /** Stoff mit einer harten Schattenstufe. ton: Helligkeit im Schatten und im Licht. innen: Farbe der Rückseite, sonst dasselbe Bild. */
  stoff(ton: [number, number] = [.62, 1.05], innen: V = [-1, 0, 0]): T.Material {
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { bild: { value: this.t }, L: { value: new T.Vector3(-.52, .62, .58).normalize() }, ton: { value: new T.Vector2(...ton) }, innen: { value: new T.Vector3(...innen) } }, vertexShader: VS, fragmentShader: FS });
    (m as unknown as { map: T.Texture }).map = this.t; m.alphaTest = .5; this.fertig.push(m); return m; // map und alphaTest liest tusche.ts, damit ausgeschnittene Ränder keine Linien im Leeren bekommen
  }
  /** Haut eines eigenen Körpers (`koerper.ts`): `grund` liegt von drei Seiten auf (gespiegelt wiederholt, `mass` Meter breit), `gesicht` von vorn im Feld [links, unten, breit, hoch] vor der Tiefe `ab`. Orte in der Grundstellung. */
  hautstoff(grund: string, mass: number, gesicht?: { teil: string; feld: Lage; ab: number }, ton: [number, number, number] = [.42, .74, 1.05]): T.Material {
    const L4 = (n: string) => { const [X, Y, w, h] = this.B.teile[n] as Lage; return new T.Vector4((X + 1) / this.B.w, 1 - (Y + h - 1) / this.B.h, (w - 2) / this.B.w, (h - 2) / this.B.h); }, [, , gw, gh] = this.B.teile[grund] as Lage;
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { bild: { value: this.t }, L: { value: new T.Vector3(-.52, .62, .58).normalize() }, ton: { value: new T.Vector3(...ton) }, A: { value: L4(grund) }, G: { value: gesicht ? L4(gesicht.teil) : new T.Vector4() }, mass: { value: new T.Vector2(1 / mass, gw / gh / mass) }, feld: { value: new T.Vector4(...gesicht?.feld ?? [9, 9, 1, 1]) }, ab: { value: gesicht?.ab ?? 9 } },
      vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 n,p0,n0;void main(){p0=position;n0=normal;vec3 objectNormal=normal,transformed=position;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\nn=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}',
      fragmentShader: `varying vec3 n,p0,n0;uniform sampler2D bild;uniform vec3 L,ton;uniform vec4 A,G,feld;uniform vec2 mass;uniform float ab;
vec3 g(vec2 q){q=abs(fract(q*mass*.5)*2.-1.);return textureLod(bild,A.xy+q*A.zw,.6).rgb;}
void main(){vec3 w=pow(abs(normalize(n0)),vec3(5.));w/=w.x+w.y+w.z;vec3 c=g(p0.zy+vec2(.13,0.))*w.x+g(p0.xz+vec2(0.,.21))*w.y+g(p0.xy+vec2(.067,.03))*w.z;
 vec2 f=(p0.xy-feld.xy)/feld.zw;float k=smoothstep(1.,.86,length(vec2((f.x-.5)*2.,min(0.,f.y-.45)*2.1)))*step(f.y,1.)*smoothstep(ab,ab+.03,p0.z)*smoothstep(.15,.45,normalize(n0).z);c=mix(c,textureLod(bild,G.xy+clamp(f,0.,1.)*G.zw,.4).rgb,k);
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=dot(N,L);c*=mix(ton.x,ton.y,smoothstep(-.30,-.24,d));c*=mix(1.,ton.z/ton.y,smoothstep(.34,.40,d));gl_FragColor=vec4(c,1.);}` });
    this.fertig.push(m); return m;
  }
  /** Ort im Bild: x, y je 0 bis 1 im Stück `teil`. */
  uv(teil: string, x: number, y: number): [number, number] { const [X, Y, w, h] = this.B.teile[teil] as Lage, r = (q: number, n: number) => .5 + q * (n - 1); return [(X + r(Math.min(1, Math.max(0, x)), w)) / this.B.w, 1 - (Y + r(Math.min(1, Math.max(0, y)), h)) / this.B.h]; }
  /** Farbe an einer Stelle, für `bemale` auf Haut und Kleidung des Grundmodells. */
  farbe(teil: string, x: number, y: number): RGB { const [X, Y, w, h] = this.B.teile[teil] as Lage, d = this.ctx.getImageData(X + Math.round(Math.min(1, Math.max(0, x)) * (w - 1)), Y + Math.round(Math.min(1, Math.max(0, y)) * (h - 1)), 1, 1).data; return [d[0]!, d[1]!, d[2]!]; }
  /** Ein Stück als eigenes Bild, das sich wiederholt, etwa Strähnen für das Haar (`verlauf` in der Tracht: Ansatz oben, Spitzen unten). */
  stueck(teil: string): T.Texture { const [X, Y, w, h] = this.B.teile[teil] as Lage, c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(this.ctx.canvas, X, Y, w, h, 0, 0, w, h); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = T.MirroredRepeatWrapping; t.anisotropy = 4; return t; }
  /** Fläche aus n × m Feldern: f gibt je Stelle Ort und Stelle im Bild. */
  schale(n: number, m: number, f: (u: number, w: number) => { p: V; b: [number, number] }): T.BufferGeometry {
    const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const { p, b } = f(i / n, j / m); P.push(...p); U.push(...b); if (i < n && j < m) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  /** Ausgeschnittenes Teil mit Dicke, etwa der Kopf eines Stabs: mehrere Lagen dicht hintereinander. b, h in Metern, Ursprung unten bei `fuss` (0 bis 1 der Breite). */
  platte(teil: string, b: number, h: number, dick: number, fuss = .5): T.Group {
    const G = new T.Group(), n = 7, vorn = this.stoff([.8, 1.1]), tief = this.stoff([.42, .6]); for (let i = 0; i < n; i++) { const z = (i / (n - 1) - .5) * dick, g = this.schale(1, 1, (u, w) => ({ p: [(u - fuss) * b, h * (1 - w), z], b: this.uv(teil, u, w) })), o = new T.Mesh(g, i === 0 || i === n - 1 ? vorn : tief); if (i && i < n - 1) o.userData.ohneLinie = true; G.add(o); } return G;
  }
  /** Ausgeschnittener Stein: vorn und hinten gewölbt, zum Rand hin scharf, von jeder Seite ein Körper. Ursprung unten in der Mitte. */
  stein(teil: string, b: number, h: number, dick: number): T.Group {
    const G = new T.Group(), m = this.stoff([.74, 1.12]); for (const s of [1, -1]) G.add(new T.Mesh(this.schale(6, 8, (u, w) => ({ p: [(u - .5) * b, h * (1 - w), s * dick * .5 * Math.max(0, 1 - Math.abs(2 * u - 1) * .9 - Math.abs(2 * w - 1) * .75)], b: this.uv(teil, u, w) })), m)); return G;
  }
  /** Ringsum geschlossen: vorn das eine, hinten das andere Bild, die Naht liegt an der Seite. `ort(a, q, vorn)`: Winkel (0 = vorn) und Höhe von oben nach unten. */
  rund(n: number, m: number, vorn: string, hinten: string, stoff: T.Material, ort: (a: number, q: number, vorn: boolean) => V): T.Group {
    const G = new T.Group(); for (const vo of [true, false]) G.add(new T.Mesh(this.schale(n, m, (u, q) => { const a = (u - .5) * Math.PI + (vo ? 0 : Math.PI); return { p: ort(a, q, vo), b: this.uv(vo ? vorn : hinten, .5 + .5 * (vo ? Math.sin(a) : -Math.sin(a)), q) }; }), stoff)); return G;
  }
  frei(): void { this.t.dispose(); for (const m of this.fertig) m.dispose(); }
}
export const stufe = (a: number, b: number, x: number): number => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Linear zwischen Stützpunkten [x, y]. */
export const kurve = (P: [number, number][], x: number): number => { if (x <= P[0]![0]) return P[0]![1]; for (let i = 1; i < P.length; i++) { const [a, A] = P[i - 1]!, [b, B] = P[i]!; if (x <= b) return A + (B - A) * (x - a) / (b - a); } return P.at(-1)![1]; };

/** Zieht den Rumpf des Grundkörpers zur Achse hin zusammen, damit er unter weiter Kleidung nirgends durchstößt. Orte in der Grundstellung: von `y0` bis `y1`, bis `x` neben der Mitte. */
export function schmal(vrm: T.Object3D, y0: number, y1: number, x: number, f: number, z: number): void {
  const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), m4 = new T.Matrix4(), i4 = new T.Matrix4();
  vrm.traverse(o => { const m = o as T.Mesh; if (!(m as T.SkinnedMesh).isSkinnedMesh || /Face|Hair/i.test(m.name + (m.parent?.name ?? ''))) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); m4.copy(m.matrixWorld); i4.copy(m4).invert();
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m4); const k = 1 - (1 - f) * stufe(y0 - .06, y0, p.y) * stufe(y1 + .05, y1, p.y) * stufe(x + .04, x, Math.abs(p.x)); if (k > .999) continue; p.x *= k; p.z = z + (p.z - z) * k; p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; });
}

/** Kleidung auf den Schultern (Umlage, Koller): sitzt an der Brust, und wo ein Arm darunter liegt, geht sie ein Stück mit ihm. Gebaut in der Grundstellung mit hängenden Armen, Orte in der Welt. */
export class Umlage {
  mesh: T.Mesh; private P: Float32Array; private G: Float32Array; private los: T.Matrix4; private brust: T.Object3D; private arme: { a: T.Object3D; b: T.Object3D; J: T.Vector3; ruhe: T.Vector3 }[];
  /** gewicht: wie stark ein Punkt dem Arm folgt, 0 bis 1. */
  constructor(g: T.BufferGeometry, m: T.Material, brust: T.Object3D, arme: [T.Object3D, T.Object3D][], gewicht: (p: T.Vector3) => number, haengt = .28) {
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.brust = brust; this.los = brust.matrixWorld.clone().invert(); const A = g.getAttribute('position') as T.BufferAttribute; this.P = Float32Array.from(A.array); this.G = new Float32Array(A.count); const p = new T.Vector3();
    this.arme = arme.map(([a, b]) => { const J = a.getWorldPosition(new T.Vector3()), z = Math.sign(b.getWorldPosition(new T.Vector3()).x - J.x); return { a, b, J, ruhe: new T.Vector3(z * haengt, -1, 0).normalize() }; });
    for (let i = 0; i < A.count; i++) { p.fromBufferAttribute(A, i); this.G[i] = gewicht(p) * Math.sign(p.x || 1); }
  }
  setze(): void {
    const M = this.mesh.matrix.multiplyMatrices(this.brust.matrixWorld, this.los), I = M.clone().invert(), p = new T.Vector3(), A = this.mesh.geometry.getAttribute('position') as T.BufferAttribute; this.mesh.matrixWorldNeedsUpdate = true;
    const D = this.arme.map(q => ({ z: Math.sign(q.ruhe.x), J: q.J, q: new T.Quaternion().setFromUnitVectors(q.ruhe, q.b.getWorldPosition(new T.Vector3()).applyMatrix4(I).sub(q.a.getWorldPosition(new T.Vector3()).applyMatrix4(I)).normalize()) })), d = new T.Quaternion();
    for (let i = 0; i < A.count; i++) { p.set(this.P[3 * i]!, this.P[3 * i + 1]!, this.P[3 * i + 2]!); const g = this.G[i]!; if (g) { const k = D.find(k => k.z === Math.sign(g)); if (k) p.sub(k.J).applyQuaternion(d.identity().slerp(k.q, Math.abs(g))).add(k.J); } A.setXYZ(i, p.x, p.y, p.z); }
    A.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}

/** Feine dunkle Strähnen längs im Haar, für `verlauf` in der Tracht. */
export const straehnen = (dunkel: string) => (): T.Texture => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128); g.strokeStyle = dunkel; for (let i = 0; i < 9; i++) { g.globalAlpha = .35 + .15 * (i % 3); g.lineWidth = 1 + i % 3; g.beginPath(); g.moveTo(4 + i * 7, 6 + (i * 37) % 40); g.quadraticCurveTo(i * 7, 64, 5 + i * 7, 128); g.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; return t; };
