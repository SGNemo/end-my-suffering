/** Der Totengräber als geformtes 3D-Modell (Probe): eine Figur aus einem Stück, aus dem Drehblatt des Auftraggebers geformt und bemalt (`tools/art/modell3d/bauen.py`, Datei `modell_grab.glb`).
 *  Sie hängt an den Knochen des Grundmodells, die dafür auf ihre eigenen Gelenke rücken. Haltungen, Abläufe, Waffe und Effekte bleiben deshalb dieselben. Der Umhang ist Stoff: Seine Punkte hängen an einem Gitter, das fällt, weht und an Armen und Beinen anstößt.
 *  Im Kampf zu sehen mit `#allesmodell3d` (`MODELL3D=1` vor den Werkzeugen). */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { datei } from './assets.ts';
import { stoff } from './gewand3d.ts';
import { Graeber3D } from './graeber3d.ts';
import type { Pose } from './haltung.ts';
import { Mantel, type Held3D } from './held3d.ts';

type V3 = [number, number, number];
interface Bau { knochen: string[]; gelenke: Record<string, V3>; tuch: { spalten: number; reihen: number; orte: V3[] } }
interface Roh { mesh: T.Mesh; bau: Bau }
const v = (a: readonly number[]) => new T.Vector3(a[0], a[1], a[2]);
async function ladeRoh(name: string): Promise<Roh> {
  const l = new GLTFLoader(); l.register(p => { p.textureLoader = new T.TextureLoader(); return { name: 'bilder' }; }); const g = await l.parseAsync(datei(name), ''); let mesh!: T.Mesh; g.scene.traverse(o => { if ((o as T.Mesh).isMesh) mesh = o as T.Mesh; });
  // Orte sind auf 16 Bit gepackt: wieder in Meter
  const u = mesh.userData as unknown as Bau & { lage: number[] }, [x, y, z, k] = u.lage as [number, number, number, number], P = mesh.geometry.getAttribute('position'), a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { a[i * 3] = x + P.getX(i) * k; a[i * 3 + 1] = y + P.getY(i) * k; a[i * 3 + 2] = z + P.getZ(i) * k; } mesh.geometry.setAttribute('position', new T.BufferAttribute(a, 3)); return { mesh, bau: u };
}
/** Länge entlang eines Glieds und seine Richtung in der T-Haltung des Grundmodells. */
const RUHT: Record<string, [string, V3]> = { leftUpperArm: ['leftLowerArm', [1, 0, 0]], leftLowerArm: ['leftHand', [1, 0, 0]], rightUpperArm: ['rightLowerArm', [-1, 0, 0]], rightLowerArm: ['rightHand', [-1, 0, 0]], leftUpperLeg: ['leftLowerLeg', [0, -1, 0]], leftLowerLeg: ['leftFoot', [0, -1, 0]], rightUpperLeg: ['rightLowerLeg', [0, -1, 0]], rightLowerLeg: ['rightFoot', [0, -1, 0]] };
/** Knochen, die auf die Gelenke des Modells rücken, Eltern zuerst. */
const REIHE: [string, string | null][] = [['hips', null], ['spine', 'hips'], ['chest', 'spine'], ['upperChest', 'chest'], ['neck', 'upperChest'], ['head', 'neck'], ...['left', 'right'].flatMap((s): [string, string][] => [[s + 'Shoulder', 'upperChest'], [s + 'UpperArm', s + 'Shoulder'], [s + 'LowerArm', s + 'UpperArm'], [s + 'Hand', s + 'LowerArm'], [s + 'UpperLeg', 'hips'], [s + 'LowerLeg', s + 'UpperLeg'], [s + 'Foot', s + 'LowerLeg'], [s + 'Toes', s + 'Foot'], [s + 'Eye', 'head']])];

/** Der Umhang: Gitter in der gezeichneten Form. Oben fest am Rücken, nach unten immer freier. */
class Tuch extends Mantel {
  knochen: T.Bone[]; private ruhe: T.Vector3[]; private rahmen: T.Quaternion[]; private an = new T.Matrix4(); private frei: number[]; private zeit = 0; private rest2 = 0; private netz: [number, number, number, number][] = [];
  constructor(H: Held3D, b: Bau['tuch']) {
    super(undefined, b.spalten, b.reihen); for (const m of [this.mesh, this.innen, this.rand]) m.visible = false; const { SP, ZE } = this; this.ruhe = b.orte.map(v); this.rahmen = this.ruhe.map((_, i) => this.lage(this.ruhe, i)); this.frei = this.ruhe.map((_, i) => { const z = Math.floor(i / SP); return z < 2 ? 1 : .055 * Math.pow(1 - (z - 1) / ZE, 2.2) + .0016; });
    this.knochen = this.ruhe.map(() => { const k = new T.Bone(); k.matrixAutoUpdate = false; k.matrixWorldAutoUpdate = false; return k; }); this.an.copy(H.welt('upperChest').matrixWorld).invert();
    const n = (a: number, c: number, hart: number) => this.netz.push([a, c, this.ruhe[a]!.distanceTo(this.ruhe[c]!), hart]); for (let z = 1; z < ZE; z++) for (let s = 0; s < SP; s++) { const i = z * SP + s; n(i - SP, i, 1); if (s) { n(i - 1, i, .7); n(i - SP - 1, i, .25); } if (s < SP - 1) n(i - SP + 1, i, .25); if (s > 1) n(i - 2, i, .12); if (z > 1) n(i - 2 * SP, i, .1); }
  }
  /** Drehung der Fläche am Gitterpunkt. */
  private lage(P: T.Vector3[], i: number): T.Quaternion { const { SP, ZE } = this, z = Math.floor(i / SP), s = i % SP, x = P[z * SP + Math.min(SP - 1, s + 1)]!.clone().sub(P[z * SP + Math.max(0, s - 1)]!).normalize(), y = P[Math.max(0, z - 1) * SP + s]!.clone().sub(P[Math.min(ZE - 1, z + 1) * SP + s]!), n = x.clone().cross(y).normalize(); y.copy(n).cross(x); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, n)); }
  protected override koerper(H: Held3D): [T.Vector3, T.Vector3, number][] { const o = (n: string) => H.welt(n).getWorldPosition(new T.Vector3()), K: [T.Vector3, T.Vector3, number][] = [[o('upperChest'), o('hips'), .15]]; for (const s of ['left', 'right']) { const a = o(s + 'UpperLeg'), b = o(s + 'LowerLeg'), c = o(s + 'Foot'), d = o(s + 'UpperArm'), e = o(s + 'LowerArm'), f = o(s + 'Hand'); K.push([a, b, .115], [b, c, .095], [d, e, .075], [e, f, .062]); } return K; }
  override schritt(H: Held3D, dt: number, wind: number, formen = true): void {
    const { SP, ZE } = this, M = H.welt('upperChest').matrixWorld.clone().multiply(this.an), N = this.ruhe.length, q = new T.Vector3(), ab = new T.Vector3();
    // Oben folgt er der Brust, weiter unten hängt er lotrecht und dreht sich nur mit ihr
    const vor = new T.Vector3(0, 0, 1).transformDirection(M), gier = Math.atan2(vor.x, vor.z), Y = new T.Matrix4().makeRotationY(gier), A0 = this.ruhe[SP + (SP >> 1)]!, A = A0.clone().applyMatrix4(M);
    const ziel = this.ruhe.map((r, i) => { const z = Math.floor(i / SP), a = r.clone().applyMatrix4(M); if (z < 2) return a; const b = r.clone().sub(A0).applyMatrix4(Y).add(A); return a.lerp(b, Math.min(1, (z - 1) / 4)); });
    if (!this.init) { this.init = true; for (let i = 0; i < N; i++) { this.p[i]!.copy(ziel[i]!); this.o[i]!.copy(ziel[i]!); } }
    const K = this.koerper(H), h = 1 / 120; this.rest2 += Math.min(dt, .1);
    while (this.rest2 >= h) { this.rest2 -= h; this.zeit += h; const t = this.zeit;
      for (let i = 0; i < N; i++) { const p = this.p[i]!, o = this.o[i]!, z = Math.floor(i / SP), s = i % SP; if (z < 2) { o.copy(p); p.copy(ziel[i]!); continue; } const w = .6 + .5 * Math.sin(t * 1.9 + s * .42 - z * .55) + .35 * Math.sin(t * 3.3 + s * .9 - z * .3), k = z / ZE; q.copy(p).sub(o).multiplyScalar(.982).clampLength(0, .03); o.copy(p); p.add(q); p.y -= 8.5 * h * h; p.x -= wind * w * k * h * h * 1.1; p.z += Math.sin(t * 2.4 + s) * .5 * k * h * h; p.lerp(ziel[i]!, this.frei[i]!); }
      for (let r = 0; r < 4; r++) { for (const [a, c, L, hart] of this.netz) { const P = this.p[a]!, Q = this.p[c]!, fa = a < 2 * SP, fc = c < 2 * SP; if (fa && fc) continue; ab.copy(Q).sub(P); const l = ab.length() || 1e-5, f = (l - L) / l * hart; if (fa) Q.addScaledVector(ab, -f); else { P.addScaledVector(ab, f * .5); Q.addScaledVector(ab, -f * .5); } }
        for (let i = 2 * SP; i < N; i++) { const p = this.p[i]!; for (const [a, b, rad] of K) { ab.copy(b).sub(a); const u = Math.min(1, Math.max(0, q.copy(p).sub(a).dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, u); const d = p.distanceTo(q); if (d < rad) p.sub(q).multiplyScalar(rad / Math.max(d, .001)).add(q); } if (p.y < H.boden + .02) p.y = H.boden + .02; } } }
    if (!formen) return; for (let i = 0; i < N; i++) { const Q = this.lage(this.p, i).multiply(this.rahmen[i]!.clone().invert()), r = this.ruhe[i]!.clone().applyQuaternion(Q); this.knochen[i]!.matrixWorld.compose(this.p[i]!.clone().sub(r), Q, EINS); }
  }
}
const EINS = new T.Vector3(1, 1, 1);

export class GraeberModell extends Graeber3D {
  private roh!: Roh; private tuch!: Tuch; override readonly fluessig = true; /** Kopf nicht zur Kamera wenden (Drehbild in held.mjs). */ starr = false;
  /** Unter der Kapuze sähe man sonst oft nur Stoff: Der Kopf bleibt höher und so weit zur Kamera gewendet, dass Gesicht und Augen zu sehen sind. Der Hals verdreht sich dabei höchstens um 70 Grad. */
  override setze(p: Pose, t: number): void {
    if (this.starr) return super.setze(p, t); const [a, b, c] = p.kr, w = p.y + b, frei = Math.max(0, 1 - Math.abs(p.x) / 25) * Math.min(1, Math.max(0, (46 + a) / 12)), ziel = Math.min(36, Math.max(16, w)), gier = Math.min(p.cr[1] + 70, Math.max(p.cr[1] - 70, ziel - p.y));
    super.setze({ ...p, kr: [a + (Math.max(a, 2) - a) * frei, b + (gier - b) * frei, c] }, t);
  }
  override async lade(buf: ArrayBuffer): Promise<void> { this.roh = await ladeRoh('modell_grab.glb'); await super.lade(buf); }
  protected override neuerMantel(): Mantel { return this.tuch; }
  protected override schmuck(): void {
    const s = this.vrm.scene, { mesh, bau } = this.roh, J = bau.gelenke; s.traverse(o => { const m = o as T.SkinnedMesh; if (m.isMesh && !/^Bodybaked_2$/.test(m.name)) m.visible = false; }); this.haar.mesh.visible = false;
    // 1. Gelenke in der T-Haltung: Glieder behalten ihre Länge, zeigen aber zur Seite und nach unten
    const Jt = new Map<string, T.Vector3>(), Q = new Map<string, T.Quaternion>(); for (const [n, par] of REIHE) { const g = v(J[n]!), R = par ? RUHT[par] : undefined; Jt.set(n, R && R[0] === n ? Jt.get(par!)!.clone().addScaledVector(v(R[1]), g.distanceTo(v(J[par!]!))) : par ? Jt.get(par)!.clone().add(g).sub(v(J[par]!)) : g); const r = RUHT[n]; if (r) Q.set(n, new T.Quaternion().setFromUnitVectors(v(r[1]), v(J[r[0]]!).sub(g).normalize())); } for (const s of ['left', 'right']) Q.set(s + 'Hand', Q.get(s + 'LowerArm')!);
    // 2. Knochen des Grundmodells dorthin rücken, beide Fassungen (roh und genormt)
    for (const [n, par] of REIHE) { const roh = this.welt(n), z = Jt.get(n)!; roh.parent!.updateWorldMatrix(true, false); roh.position.copy(roh.parent!.worldToLocal(z.clone())); roh.updateMatrixWorld(true); const b = this.bone(n); if (b) { const d = par ? z.clone().sub(Jt.get(par)!) : z; b.position.set(-d.x, d.y, -d.z); } } s.updateMatrixWorld(true);
    // 3. Das Modell an die Knochen binden
    this.tuch = new Tuch(this, bau.tuch); const k = bau.knochen.map(n => this.welt(n)), inv = bau.knochen.map((n, i) => { const g = v(J[n]!), q = Q.get(n)?.clone().invert() ?? new T.Quaternion(); return k[i]!.matrixWorld.clone().invert().multiply(new T.Matrix4().makeTranslation(Jt.get(n)!)).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-g.x, -g.y, -g.z)); });
    const karte = (mesh.material as T.MeshStandardMaterial).map!; karte.colorSpace = T.NoColorSpace; karte.anisotropy = 8; karte.needsUpdate = true;
    const m = new T.SkinnedMesh(mesh.geometry, stoff(karte, { schatten: [.62, .60, .76], zusatz: 'float au=smoothstep(.12,.3,t.b-t.r)*step(.55,t.b);c=mix(c,vec3(.72,.92,1.)*(.7+.6*t.b),au);' })); m.frustumCulled = false; m.name = 'modell'; this.scene.add(m); m.bind(new T.Skeleton([...k, ...this.tuch.knochen] as T.Bone[], [...inv, ...this.tuch.knochen.map(() => new T.Matrix4())]), new T.Matrix4());
  }
}
