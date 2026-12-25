/** Der Rußgänger: spielbarer Held auf demselben Grundkörper wie der Kerzenprinz, Aussehen nach den beiden Bildern der Person:
 *  hoher schiefer Zylinder mit grauem Band, kurzes schwarzes Haar, weißer Schal, schwarze Zweireiher-Jacke mit Silberknöpfen, Rußflecken, Besen. Farbe nur im violetten Licht der Augen und Kanten. */
import { Held3D } from './held3d.ts';
import { ART_RUSS } from './intro_russ.ts';
import { flach, flaeche } from './faenger3d.ts';
import { bemale, type Tracht } from './prinz.ts';
import { WAFFEN, type Pose, type V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), clamp = (x: number) => Math.min(1, Math.max(0, x)); type RGB = [number, number, number];

export const RUSS_RUHE: Pose = WAFFEN.besen.ruhe;

const TUCH: RGB = [30, 29, 40], NAHT: RGB = [66, 62, 88], TIEF: RGB = [18, 17, 26], HOSE: RGB = [25, 24, 34], SILBER: RGB = [158, 160, 172], DUNKEL: RGB = [78, 80, 94], LEDER: RGB = [44, 36, 34], RUSS: RGB = [70, 52, 50], HAUT: RGB = [214, 172, 150], HAUTTIEF: RGB = [128, 90, 88];
/** Fleckiges Muster 0..1 für Ruß. */
const fleck = (x: number, y: number, z: number) => { const r = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return q - Math.floor(q); }, n = (u: number, w: number) => { const i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, F = f * f * (3 - 2 * f), H = g * g * (3 - 2 * g); return (r(i, j) * (1 - F) + r(i + 1, j) * F) * (1 - H) + (r(i, j + 1) * (1 - F) + r(i + 1, j + 1) * F) * H; }; return .55 * n(x * 260 + z * 90 + 50, y * 230 + 50) + .45 * n(x * 640 + 9, y * 600 + z * 300 + 9); };
/** Zweireiher: breites Revers bis zur Brust, Vorderkante links übereinandergeschlagen, zwei Reihen Silberknöpfe. x > 0 ist seine linke Seite. */
const KNOPF = [1.365, 1.31, 1.255, 1.20];
const jacke = (p: T.Vector3): RGB => { const x = p.x, a = Math.abs(x), y = p.y; if (p.z < 0 || a > .17) return TUCH;
  for (const [i, h] of KNOPF.entries()) { const q = Math.hypot(a - (.078 - .006 * i), y - h); if (q < .0100) return q < .0026 || q > .0066 && q < .0080 ? DUNKEL : SILBER; if (q < .0128) return TIEF; }
  const o = Math.max(0, y - 1.335) * .52; /* Ausschnitt */ if (y > 1.335 && a < o) return [198, 200, 214];
  const r = o + .046 * clamp((y - 1.335) / .06) * (y > 1.44 ? 1 + (1.47 - y) * 3 : 1); /* Revers */ if (y > 1.335 && y < 1.49 && Math.abs(a - r) < .0026 || y > 1.33 && Math.abs(a - o) < .0024) return NAHT; if (y > 1.425 && y < 1.43 && a > o && a < r) return NAHT;
  if (y < 1.338 && Math.abs(x + .045 - (1.338 - y) * .05) < .0022) return NAHT; return TUCH; };
/** Kurzes, zerzaustes Haar: [Breite, Punkte als Winkel zur Seite, Höhe, Abstand]. Oben sitzt der Hut, deshalb zählen Pony, Schläfen und Nacken. */
const KURZ: [number, ...V[]][] = [
  [.024, [4, 80, 1.0], [2, 52, 1.16], [-3, 24, 1.26], [-7, -2, 1.29], [-3, -20, 1.27]], [.019, [4, 80, 1.0], [-12, 52, 1.16], [-17, 26, 1.25], [-22, 4, 1.27], [-20, -8, 1.27]], [.019, [4, 80, 1.0], [15, 52, 1.16], [18, 26, 1.25], [17, 6, 1.27], [10, -10, 1.28]],
  [.022, [2, 80, 1.0], [-28, 50, 1.16], [-34, 24, 1.24], [-39, 0, 1.24], [-34, -14, 1.24]], [.022, [2, 80, 1.0], [30, 50, 1.16], [35, 24, 1.24], [40, 2, 1.24], [33, -16, 1.24]], [.024, [0, 80, 1.0], [-48, 50, 1.16], [-55, 20, 1.23], [-61, -10, 1.23], [-54, -30, 1.26]], [.024, [0, 80, 1.0], [48, 50, 1.16], [56, 20, 1.23], [62, -12, 1.23], [54, -34, 1.27]],
  [.012, [-20, 70, 1.1], [-46, 30, 1.27], [-50, 2, 1.27], [-44, -22, 1.30]], [.012, [20, 70, 1.1], [44, 30, 1.27], [49, 0, 1.27], [42, -20, 1.31]],
  ...[-1, 1].flatMap(s => ([[.026, 72, 14, -20, -38, 1.34], [.030, 86, 12, -16, -30, 1.48], [.030, 100, 12, -24, -44, 1.40], [.018, 94, 18, -4, -12, 1.70], [.032, 116, 8, -28, -52, 1.36], [.018, 110, 14, -14, -28, 1.72], [.034, 134, 6, -32, -60, 1.38], [.020, 128, 10, -26, -44, 1.70], [.036, 154, 4, -36, -64, 1.36], [.020, 146, 4, -36, -56, 1.62], [.036, 174, 2, -38, -66, 1.34]] as number[][]).map(([b, w, h1, h2, h3, q], i): [number, ...V[]] => [b!, [180, 78, 1.0], [s * w!, 46, 1.15], [s * w!, h1!, 1.22], [s * (w! + 2), h2!, 1.20 + (q! - 1.3) * .45], [s * (w! + (i % 2 ? 6 : -3) * (s > 0 ? 1 : .7)), h3! + (s > 0 ? 0 : 4), q!]])) ];

const teil = (G: T.Group, g: T.BufferGeometry, m: T.Material, glatt = false) => { const o = new T.Mesh(g, m); if (glatt) o.userData.ohneLinie = true; G.add(o); return o; };
/** Hoher schiefer Zylinder: nach oben weiter, leicht geknickt, seitlich aufgebogene Krempe, zerknittertes graues Band. rauch: Ort, an dem der Rauch austritt. */
function zylinder(): { g: T.Group; rauch: T.Vector3 } {
  const G = new T.Group(), F: [number, number] = [0x211f2c, 0x0b0a11], H = .235, rohr = (w: number) => .110 - .006 * Math.sin(w * 2.8) + .014 * w * w, neig = (w: number) => -.012 * w ** 1.25;
  teil(G, flaeche(64, 10, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), r = .106 + .062 * w; return [s * r * 1.05, (.036 * s * s - .012 * c * c) * w * w + .010 * Math.sin(w * 3.1), c * r * 1.06]; }), flach(...F, 'c=mix(vec3(.46,.34,.80)*(.35+.65*d),c,smoothstep(.0,.045,1.-u.y));'));
  teil(G, flaeche(48, 16, (u, w) => { const a = u * TAU, r = rohr(w) + .0014 * Math.sin(a * 5 + w * 9); return [Math.sin(a) * r + neig(w), H * w + .010 * w * Math.sin(a), Math.cos(a) * r * 1.05]; }), flach(...F, 'c=mix(vec3(.46,.34,.80)*(.35+.65*d),c,smoothstep(.0,.022,1.-u.y));c+=vec3(.05,.04,.09)*smoothstep(.93,1.,sin(u.x*6.283+4.6))*d;'));
  teil(G, flaeche(48, 5, (u, w) => { const a = u * TAU, r = rohr(1) * (1 - w) + .0005; return [Math.sin(a) * r + neig(1), H + .010 * Math.sin(a) * (1 - w) - .016 * Math.min(1, w * 4), Math.cos(a) * r * 1.05]; }), flach(0x15141e, 0x07060c));
  teil(G, flaeche(64, 8, (u, w) => { const a = u * TAU, q = w * .25, r = rohr(q) + .0065 + .0035 * Math.sin(w * 15 + 1.4 * Math.sin(a * 2)); return [Math.sin(a) * r + neig(q), .004 + H * q + .005 * Math.sin(a * 2 + 1), Math.cos(a) * r * 1.05]; }), flach(0x6f6f80, 0x3a3a4a, 'float f=u.y*3.+.35*sin(u.x*12.566+1.);c*=1.-.34*smoothstep(.10,.03,abs(fract(f)-.5));'));
  return { g: G, rauch: v([.10, H * .30, .03]) };
}
/** Dick gewickelter Schal: drei schräg übereinanderliegende Lagen mit Falten. */
function schal(): T.Group {
  const G = new T.Group(), M = flach(0xf0f0f8, 0x8d8ba8, 'float f=u.y*2.+.5*sin(u.x*12.566)+.25*sin(u.x*31.);float k=smoothstep(.07,.02,abs(fract(f)-.5));c=mix(c,vec3(.36,.34,.48),k*.75);', .30);
  const lage = (y: number, rx: number, rz: number, d: number, kipp: number, dreh: number) => teil(G, flaeche(60, 14, (u, w) => { const a = u * TAU, b = w * TAU, s = Math.sin(a), c = Math.cos(a), q = d * (1 + .16 * Math.sin(a * 3 + dreh) + .07 * Math.sin(a * 7 + dreh * 2)), r = q * (.72 + .05 * Math.sin(b * 3 + a * 2)); return [s * (rx + r * Math.cos(b)), y + q * Math.sin(b) + kipp * s + .016 * Math.sin(a * 2 + dreh) - .020 * Math.max(0, c), c * (rz + r * Math.cos(b))]; }), M);
  lage(.000, .098, .092, .036, .012, 0); lage(.036, .086, .080, .033, -.014, 2.2); lage(.068, .074, .070, .026, .010, 4.1); return G;
}
/** Besen, y entlang des Stiels (0 = rechte Hand), Borsten oben als breiter Fächer in x. */
function besen(): T.Group {
  const G = new T.Group(), holz = flach(0x6b4729, 0x3a2519, 'c*=1.-.18*step(.8,sin(u.x*30.+u.y*9.));', .2), dunkel = flach(0x2b2836, 0x121019), st = new T.Mesh(new T.CylinderGeometry(.0125, .0145, 1.42, 10), holz); st.position.y = .37; G.add(st);
  const kopf = new T.Mesh(new T.BoxGeometry(.20, .045, .058), dunkel); kopf.position.y = 1.08; G.add(kopf); const hals = new T.Mesh(new T.CylinderGeometry(.021, .018, .07, 10), dunkel); hals.position.y = 1.03; G.add(hals);
  const B = flach(0xa87440, 0x6a4326, 'float h=fract(sin(floor(u.x*170.)*12.99)*437.5);c*=.66+.46*h;c*=.72+.34*u.y;if(u.y>.955+.045*h)discard;', .1);
  teil(G, flaeche(96, 10, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), f = 1 + 1.05 * Math.sin(w * 1.5) ** .9; return [s * .097 * f, 1.10 + .245 * w - .055 * w * s * s, c * .026 * (1 + .9 * w)]; }), B); const deckel = teil(G, flaeche(40, 4, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), q = 1 - w; return [s * .19 * q, 1.318 - .050 * s * s * q * q, c * .047 * q]; }), flach(0x9a6c3a, 0x5c3a22, 'c*=.8+.4*fract(sin(floor(u.x*110.)*7.3+floor(u.y*6.)*3.1)*91.7);', .1)); deckel.userData.ohneLinie = true; return G;
}

/** Das lose Ende des Schals: ein Band, das ihm nachweht und bei jedem Satz ausschwingt. */
class Schalende {
  private p: T.Vector3[] = []; private o: T.Vector3[] = []; private g: T.BufferGeometry; private t = 0; private alt = new T.Vector3(); private static N = 10; mesh: T.Mesh;
  constructor(s: T.Scene) { this.g = flaeche(4, Schalende.N, () => [0, 0, 0]); this.mesh = new T.Mesh(this.g, flach(0xf0f0f8, 0x8d8ba8, 'float k=smoothstep(.16,.04,abs(fract(u.x*2.+.3*sin(u.y*9.))-.5));c=mix(c,vec3(.36,.34,.48),k*.6);if(u.y>.93&&fract(u.x*7.)>.62)discard;', .3)); this.mesh.frustumCulled = false; s.add(this.mesh); }
  lege(anker: T.Vector3, basis: T.Vector3, hinten: T.Vector3, dt: number, wind: number): void {
    const { N } = Schalende, L = .48 / N, P = this.p, O = this.o; if (!P.length) { for (let i = 0; i <= N; i++) { P.push(anker.clone().add(v([-.6 * L * i, -.8 * L * i, 0]))); O.push(P[i]!.clone()); } this.alt.copy(basis); }
    const d = basis.clone().sub(this.alt).multiplyScalar(.86); this.alt.copy(basis); for (let i = 0; i <= N; i++) { P[i]!.add(d); O[i]!.add(d); }
    const n = Math.max(1, Math.min(6, Math.ceil(dt / .017))), h = Math.min(.02, dt / n), q = new T.Vector3();
    for (let k = 0; k < n; k++) { this.t += h; for (let i = 1; i <= N; i++) { const p = P[i]!, o = O[i]!; q.copy(p).sub(o).multiplyScalar(.965).clampLength(0, .02); o.copy(p); p.add(q); p.y -= 5 * h * h; p.x -= (3.2 + wind * .9 + 2.2 * Math.sin(this.t * 3.1 - i * .55)) * h * h; p.z += (-.6 + 1.8 * Math.sin(this.t * 2.3 - i * .7)) * h * h; }
      P[0]!.copy(anker); for (let r = 0; r < 5; r++) for (let i = 1; i <= N; i++) { const a = P[i - 1]!, b = P[i]!; q.copy(b).sub(a); const l = q.length() || 1e-6, f = (l - L) / l; if (i > 1) { a.addScaledVector(q, f * .5); b.addScaledVector(q, -f * .5); } else b.addScaledVector(q, -f); } /* nie nach vorn durch den Rücken */ for (let i = 1; i <= N; i++) { const s = q.copy(P[i]!).sub(anker).dot(hinten); if (s < .02) P[i]!.addScaledVector(hinten, .02 - s); } }
    const a = this.g.getAttribute('position') as T.BufferAttribute, breit = new T.Vector3(); for (let j = 0; j <= N; j++) { q.copy(P[Math.min(N, j + 1)]!).sub(P[Math.max(0, j - 1)]!).normalize(); breit.set(-q.y, q.x, .55).normalize(); const w = .030 + .012 * j / N; for (let i = 0; i <= 4; i++) { const u = i / 2 - 1, c = P[j]!; a.setXYZ(j * 5 + i, c.x + breit.x * w * u, c.y + breit.y * w * u, c.z + breit.z * w * u + .006 * Math.cos(u * 3)); } }
    a.needsUpdate = true; this.g.computeVertexNormals();
  }
}

export class Russ3D extends Held3D {
  private ende?: Schalende;
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind); this.ende ??= new Schalende(this.scene); this.ende.lege(this.welt('neck').localToWorld(new T.Vector3(-.03, .005, .085)), this.basis, new T.Vector3(0, 0, 1).transformDirection(this.welt('neck').matrixWorld), dt, wind); }
  /** Hier steigt der Rauch auf (Ort am Hut). */ private rauchOrt = new T.Vector3(); private hut!: T.Group;
  protected override tracht: Tracht = { jacke, hose: p => p.y < .16 ? LEDER : HOSE, haar: { licht: 0x1d1b2a, schatten: 0x0b0a12, kurz: KURZ, lang: [] }, iris: ART_RUSS, haut: 0x7d5a62, schultern: 1.2, kopf: .93, brauen: 0x17131f, kante: [.20, .13, .42],
    haende: p => p.y < .16 ? LEDER : p.y < 1 ? HOSE : Math.abs(p.x) > .5 && p.y > 1.2 ? fleck(p.x * .5, p.z * .6, p.y * .3) > .66 ? RUSS : HAUT : null,
    stoff: { aussen: 'vec3(.118,.114,.157)', aussenTief: 'vec3(.055,.050,.085)', innen: 'vec3(.09,.08,.13)', innenTief: 'vec3(.045,.04,.07)', naht: 'c', nahtInnen: 'c', laenge: .235 } };
  override readonly blank = false;
  /** Leuchten der Waffe: läuft an den Spitzen der Borsten entlang, der Stiel bleibt dunkel. */
  protected override schneide(k: number): T.Vector3 { const x = k * 2 - 1; return new T.Vector3(.185 * x, 1.345 - .055 * x * x, 0); }
  override nimm(): void { this.waffe = 'besen'; this.axt.clear(); const b = besen(); b.traverse(q => { q.frustumCulled = false; }); this.axt.add(b); }
  protected override schmuck(k: T.Vector3): void {
    // Ruß im Gesicht und Schatten der Krempe über den Augen
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
      const n = bemale(m, M.map, p => { if (p.z < -.02) return null; const y = p.y - k.y, x = p.x; if (y < -.10 || y > .066 + .06 * x) return HAUTTIEF; for (const [a, b, r] of [[.042, .030, .021], [.052, .002, .018], [-.050, .018, .015], [-.040, -.010, .013], [.030, -.022, .009]] as V[]) { const q = Math.hypot(x - a, (y - b) * .8) / r; if (q < 1 && fleck(x, y, 0) > .44 + .40 * q * q) return RUSS; } return x < -.0015 && x > -.010 && y > .004 && y < .05 ? HAUTTIEF : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
    const an = (o: T.Object3D, b: string) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); this.welt(b).attach(o); }, ort = (n: string) => this.welt(n).getWorldPosition(new T.Vector3());
    const z = zylinder(); this.hut = z.g; this.rauchOrt = z.rauch; z.g.position.set(k.x, k.y + .150, k.z - .006); z.g.rotation.set(-10 * D, 0, 6 * D, 'ZXY'); an(z.g, 'head');
    const s = schal(), h = ort('neck'); s.position.set(h.x, h.y - .004, h.z + .012); s.rotation.x = .10; an(s, 'neck');
    // Das Grundmodell trägt eine enge Hose: Beine schmaler machen, damit sie nirgends durch die neuen Hosenbeine sticht
    const fertig = new Set<T.BufferAttribute>(), q = new T.Vector3(), achse = ['left', 'right'].map(n => [ort(n + 'UpperLeg'), ort(n + 'LowerLeg'), ort(n + 'Foot')] as const);
    const links = (m: T.SkinnedMesh, i: number, x: number) => { /* Weite Hosenbeine reichen über die Mitte: das Bein sagt der Knochen */ if (!m.isSkinnedMesh) return x > 0; const I = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'); let l = 0; for (let k = 0; k < 4; k++) { const n = m.skeleton.bones[I.getComponent(i, k)]!.name, w = W.getComponent(i, k); if (/_L_/.test(n)) l += w; else if (/_R_/.test(n)) l -= w; } return l ? l > 0 : x > 0; };
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Bottoms|Body_00_SKIN/.test([m.material].flat()[0]!.name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); const inv = m.matrixWorld.clone().invert();
      for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (Math.abs(q.x) > .4) continue; const [A, K, F] = achse[links(m as T.SkinnedMesh, i, q.x) ? 0 : 1]!, st = clamp((.80 - q.y) / .10) * clamp((q.y - F.y) / .04); if (!st) continue; const [a, b] = q.y > K.y ? [A, K] : [K, F], w = clamp((a.y - q.y) / (a.y - b.y)), f = 1 - .55 * st, cx = a.x + (b.x - a.x) * w, cz = a.z + (b.z - a.z) * w; q.x = cx + (q.x - cx) * f; q.z = cz + (q.z - cz) * f; q.applyMatrix4(inv); P.setXYZ(i, q.x, q.y, q.z); } P.needsUpdate = true; });
    // Hosenbeine fallen glatt bis über den Schnürstiefel, weiße Manschetten schauen aus den Ärmeln
    const rohr = (a: T.Vector3, b: T.Vector3, R: [number, number][], m: T.Material, bein: string, tief = 1) => { const l = a.distanceTo(b), o = new T.Mesh(new T.LatheGeometry(R.map(([t, r]) => new T.Vector2(r, t * l)), 28), m); o.position.copy(a); o.quaternion.setFromUnitVectors(v([0, 1, 0]), b.clone().sub(a).normalize()); o.scale.z = tief; an(o, bein); };
    const leder = flach(0x3a302c, 0x1a1516, 'float f=abs(u.x-.75);f=min(f,abs(u.x+.25))*9.;float z=u.y*7.;c=mix(c,c*.45,step(f,.62));c=mix(c,vec3(.42,.38,.40),step(f,.55)*step(abs(abs(fract(z)-.5)*2.-f*1.8),.16));'), weiss = flach(0xd6d6e6, 0x77748f), tuch = flach(0x1e1d28, 0x0e0d16);
    for (const q of ['left', 'right']) { const f = ort(q + 'Foot'), n = ort(q + 'LowerLeg'), a = f.clone().lerp(n, -.06); a.z += .004;
      rohr(a, n, [[0, .055], [.12, .050], [.24, .053], [.42, .057], [.425, .053]], leder, q + 'LowerLeg', 1.12); 
      const d = ort(q + 'Hand'), e = ort(q + 'LowerArm'); rohr(e, d, [[.60, .042], [.605, .047], [.90, .047], [.905, .036]], tuch, q + 'LowerArm'); rohr(e, d, [[.89, .036], [.895, .043], [.975, .044], [.98, .034]], weiss, q + 'LowerArm'); }
  }
  /** Hosenbeine: je Seite ein durchgehender Schlauch von der Hüfte bis über den Stiefel, am Knie weich gebogen, jedes Bild neu an die Knochen gelegt. */
  private hosen: T.Mesh[] = [];
  private hosenbeine(): void {
    const NU = 28, NW = 40, o = (n: string) => this.welt(n).getWorldPosition(new T.Vector3());
    if (!this.hosen.length) { const m = flach(0x191822, 0x0d0c14); for (let i = 0; i < 2; i++) { const g = flaeche(NU, NW, () => [0, 0, 0]), q = new T.Mesh(g, m); q.frustumCulled = false; this.hosen.push(q); this.scene.add(q); } }
    ['left', 'right'].forEach((s, i) => { const A = o(s + 'UpperLeg'), K = o(s + 'LowerLeg'), F = o(s + 'Foot'), sg = i ? -1 : 1, k0 = K.clone().lerp(A, .28), k1 = K.clone().lerp(F, .28), P = (w: number, z: T.Vector3) => { /* gerade, Bogen am Knie, gerade */ if (w < .40) return z.lerpVectors(A, k0, w / .40); if (w > .64) return z.lerpVectors(k1, F, (w - .64) / .36 * .70); const t = (w - .40) / .24, a = 1 - t; return z.set(0, 0, 0).addScaledVector(k0, a * a).addScaledVector(K, 2 * a * t).addScaledVector(k1, t * t); };
      const g = this.hosen[i]!.geometry, a = g.getAttribute('position') as T.BufferAttribute, uv = g.getAttribute('uv') as T.BufferAttribute, c = new T.Vector3(), d = new T.Vector3(), x = new T.Vector3(), z = new T.Vector3(), H = v([1, 0, 0]).applyQuaternion(this.welt(s + 'UpperLeg').getWorldQuaternion(new T.Quaternion()));
      for (let n = 0; n < a.count; n++) { const u = uv.getX(n), w = uv.getY(n), t = u * TAU; P(w, c); P(Math.min(1, w + .01), d); P(Math.max(0, w - .01), x); d.sub(x).normalize(); z.crossVectors(H, d).normalize(); x.crossVectors(d, z).normalize();
        const falte = .0035 * Math.sin(t + sg * w * 34) * Math.exp(-(((w - .54) / .09) ** 2)) + .007 * Math.sin(t * 2 + w * 70) * clamp((w - .84) / .10), r = .094 - .030 * clamp(w / .42) - .006 * clamp((w - .5) / .4) + falte;
        a.setXYZ(n, c.x + x.x * r * Math.cos(t) + z.x * r * 1.08 * Math.sin(t), c.y + x.y * r * Math.cos(t) + z.y * r * 1.08 * Math.sin(t), c.z + x.z * r * Math.cos(t) + z.z * r * 1.08 * Math.sin(t)); }
      a.needsUpdate = true; g.computeVertexNormals(); });
  }
  override setze(p: Pose, t: number): void { super.setze(p, t); this.scene.updateMatrixWorld(true); this.hosenbeine(); this.hutfliegt(); this.verbirg(); }
  /** Blendet alles außer dem Hut aus. */ private weg: T.Object3D[] | null = null;
  private verbirg(): void { if (!!this.weg === this.nurHut) return; if (this.weg) { for (const o of this.weg) o.visible = true; this.weg = null; return; } const hut = new Set<T.Object3D>(); this.hut.traverse(o => hut.add(o)); const W: T.Object3D[] = this.weg = []; this.scene.traverse(o => { if ((o as T.Mesh).isMesh && o.visible && !hut.has(o)) W.push(o); }); for (const o of W) o.visible = false; }
  private fest: { p: T.Vector3; q: T.Quaternion } | null = null;
  /** Ein Treffer reißt ihm den Hut vom Kopf: Er fliegt im Bogen hoch, überschlägt sich und landet wieder dort, wo der Kopf dann ist. */
  private hutfliegt(): void {
    const h = this.hut, k = this.los; this.fest ??= { p: h.position.clone(), q: h.quaternion.clone() }; h.position.copy(this.fest.p); h.quaternion.copy(this.fest.q); if (k <= 0 || k >= 1) return;
    const o = h.parent!, ort = o.localToWorld(h.position.clone()), dreh = o.getWorldQuaternion(new T.Quaternion()), b = Math.sin(Math.PI * k); ort.y += .80 * b; ort.x += .22 * b;
    h.position.copy(o.worldToLocal(ort)); h.quaternion.premultiply(dreh).premultiply(new T.Quaternion().setFromAxisAngle(v([0, 0, 1]), TAU * k)).premultiply(dreh.invert()); h.updateMatrixWorld(true);
  }
  /** Wo der Rauch austritt, in Bildpunkten vom Fußpunkt aus. */
  override rauch(): [number, number] { return this.punkt(this.hut.localToWorld(this.rauchOrt.clone())); }
  /** Schwere Lider: müde und gelassen, im Kampf offener. */
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { a[7] = Math.max(a[7], .34 * (1 - a[0].wut)); return super.male(...a); }
}
