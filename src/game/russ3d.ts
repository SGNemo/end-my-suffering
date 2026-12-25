/** Der Rußgänger: spielbarer Held auf demselben Grundkörper wie der Kerzenprinz, Aussehen nach den beiden Bildern der Person:
 *  hoher schiefer Zylinder mit grauem Band, kurzes schwarzes Haar, weißer Schal, schwarze Zweireiher-Jacke mit Silberknöpfen, Rußflecken, Besen. Farbe nur im violetten Licht der Augen und Kanten. */
import { Held3D } from './held3d.ts';
import { ART_RUSS } from './intro_russ.ts';
import { flach, flaeche } from './faenger3d.ts';
import type { Tracht } from './prinz.ts';
import { belege, feiner, gesicht, hautbild, lochform, ohneKleid, rohr, schuh, stoff, weich, type Haut, type Ring, type Schuhform, type Sprosse } from './gewand3d.ts';
import haut from './haut/russ.json' with { type: 'json' };
import { WAFFEN, type Pose, type V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, TAU = Math.PI * 2, v = (a: V) => new T.Vector3(...a), clamp = (x: number) => Math.min(1, Math.max(0, x)); type RGB = [number, number, number];

export const RUSS_RUHE: Pose = WAFFEN.besen.ruhe;

const HAUT: RGB = [214, 172, 150], HAUTTIEF: RGB = [128, 90, 88], RUSS: RGB = [70, 52, 50], HT = haut as unknown as Haut & Record<'jacke' | 'arm' | 'bein' | 'schaft', Sprosse[]>;
/** Fleckiges Muster 0..1 für Ruß. */
const fleck = (x: number, y: number, z: number) => { const r = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return q - Math.floor(q); }, n = (u: number, w: number) => { const i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, F = f * f * (3 - 2 * f), H = g * g * (3 - 2 * g); return (r(i, j) * (1 - F) + r(i + 1, j) * F) * (1 - H) + (r(i, j + 1) * (1 - F) + r(i + 1, j + 1) * F) * H; }; return .55 * n(x * 260 + z * 90 + 50, y * 230 + 50) + .45 * n(x * 640 + 9, y * 600 + z * 300 + 9); };
/** Kurzes, zerzaustes Haar: [Breite, Punkte als Winkel zur Seite, Höhe, Abstand]. Oben sitzt der Hut, deshalb zählen Pony, Schläfen und Nacken. */
const KURZ: [number, ...V[]][] = [
  [.024, [4, 80, 1.0], [2, 52, 1.16], [-3, 24, 1.26], [-7, -2, 1.29], [-3, -20, 1.27]], [.019, [4, 80, 1.0], [-12, 52, 1.16], [-17, 26, 1.25], [-22, 4, 1.27], [-20, -8, 1.27]], [.019, [4, 80, 1.0], [15, 52, 1.16], [18, 26, 1.25], [17, 6, 1.27], [10, -10, 1.28]],
  [.022, [2, 80, 1.0], [-28, 50, 1.16], [-34, 24, 1.24], [-39, 0, 1.24], [-34, -14, 1.24]], [.022, [2, 80, 1.0], [30, 50, 1.16], [35, 24, 1.24], [40, 2, 1.24], [33, -16, 1.24]], [.024, [0, 80, 1.0], [-48, 50, 1.16], [-55, 20, 1.23], [-61, -10, 1.23], [-54, -30, 1.26]], [.024, [0, 80, 1.0], [48, 50, 1.16], [56, 20, 1.23], [62, -12, 1.23], [54, -34, 1.27]],
  [.012, [-20, 70, 1.1], [-46, 30, 1.27], [-50, 2, 1.27], [-44, -22, 1.30]], [.012, [20, 70, 1.1], [44, 30, 1.27], [49, 0, 1.27], [42, -20, 1.31]],
  ...[-1, 1].flatMap(s => ([[.026, 72, 14, -20, -38, 1.34], [.030, 86, 12, -16, -30, 1.48], [.030, 100, 12, -24, -44, 1.40], [.018, 94, 18, -4, -12, 1.70], [.032, 116, 8, -28, -52, 1.36], [.018, 110, 14, -14, -28, 1.72], [.034, 134, 6, -32, -60, 1.38], [.020, 128, 10, -26, -44, 1.70], [.036, 154, 4, -36, -64, 1.36], [.020, 146, 4, -36, -56, 1.62], [.036, 174, 2, -38, -66, 1.34]] as number[][]).map(([b, w, h1, h2, h3, q], i): [number, ...V[]] => [b!, [180, 78, 1.0], [s * w!, 46, 1.15], [s * w!, h1!, 1.22], [s * (w! + 2), h2!, 1.20 + (q! - 1.3) * .45], [s * (w! + (i % 2 ? 6 : -3) * (s > 0 ? 1 : .7)), h3! + (s > 0 ? 0 : 4), q!]])) ];

const teil = (G: T.Group, g: T.BufferGeometry, m: T.Material, glatt = false) => { const o = new T.Mesh(g, m); if (glatt) o.userData.ohneLinie = true; G.add(o); return o; };
/** Hoher schiefer Zylinder: nach oben weiter, leicht geknickt, seitlich aufgebogene Krempe, zerknittertes graues Band. rauch: Ort, an dem der Rauch austritt. */
function zylinder(karte: T.Texture): { g: T.Group; rauch: T.Vector3 } {
  const G = new T.Group(), F: [number, number] = [0x211f2c, 0x0b0a11], H = .235, weit = (w: number) => .110 - .006 * Math.sin(w * 2.8) + .014 * w * w, neig = (w: number) => -.012 * w ** 1.25;
  teil(G, flaeche(64, 10, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), r = .106 + .062 * w; return [s * r * 1.05, (.036 * s * s - .012 * c * c) * w * w + .010 * Math.sin(w * 3.1), c * r * 1.06]; }), flach(...F, 'c=mix(vec3(.46,.34,.80)*(.35+.65*d),c,smoothstep(.0,.045,1.-u.y));'));
  const rand = flaeche(48, 16, (u, w) => { const a = u * TAU, r = weit(w) + .0014 * Math.sin(a * 5 + w * 9); return [Math.sin(a) * r + neig(w), H * w + .010 * w * Math.sin(a), Math.cos(a) * r * 1.05]; }); belege(rand, HT.ort.hut!, (u, w) => [u, 1 - w]); teil(G, rand, stoff(karte, { hell: 1.1 }));
  teil(G, flaeche(48, 5, (u, w) => { const a = u * TAU, r = weit(1) * (1 - w) + .0005; return [Math.sin(a) * r + neig(1), H + .010 * Math.sin(a) * (1 - w) - .016 * Math.min(1, w * 4), Math.cos(a) * r * 1.05]; }), flach(0x15141e, 0x07060c));
  const band = flaeche(64, 8, (u, w) => { const a = u * TAU, q = w * .25, r = weit(q) + .0065 + .0035 * Math.sin(w * 15 + 1.4 * Math.sin(a * 2)); return [Math.sin(a) * r + neig(q), .004 + H * q + .005 * Math.sin(a * 2 + 1), Math.cos(a) * r * 1.05]; }); belege(band, HT.ort.hut!, (u, w) => [u, .965 - .235 * w]); teil(G, band, stoff(karte));
  return { g: G, rauch: v([.10, H * .30, .03]) };
}
/** Schal: vorn die Zeichnung, zwei Wülste übereinander, oben eng am Hals, unten auf den Schultern. */
function schal(karte: T.Texture): T.Group {
  const G = new T.Group(), g = flaeche(72, 22, (u, w) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a), wulst = .017 * Math.abs(Math.sin(w * Math.PI * 1.9 + .35 * Math.sin(a * 2 + 1))) + .012 * Math.sin(Math.min(1, w * 1.08) * Math.PI), r = .062 + .088 * w ** .8 + wulst - .030 * Math.max(0, (w - .9) / .1); return [s * r * 1.06, .080 - .128 * w + .010 * Math.sin(a + .6) - .022 * w * Math.max(0, c) - .012 * Math.max(0, c), c * r * .98]; });
  belege(g, HT.ort.schal!); teil(G, g, stoff(karte, { schatten: [.70, .68, .80] })); return G;
}
/** Besen, y entlang des Stiels (0 = rechte Hand), Borsten oben als breiter Fächer in x. */
function besen(karte: T.Texture): T.Group {
  const G = new T.Group(), st = new T.CylinderGeometry(.0135, .0150, 1.42, 12); belege(st, HT.ort.stiel!, (u, w) => [Math.abs(u * 4 % 2 - 1), Math.abs(w * 9 % 2 - 1)]); const S = teil(G, st, stoff(karte)); S.position.y = .37;
  const holz = new T.BoxGeometry(.205, .046, .060); belege(holz, HT.ort.holz!, (u, w) => [u, 1 - w]); teil(G, holz, stoff(karte)).position.y = 1.08;
  // Zwei gewölbte Lagen Borsten mit der gezeichneten Fransenkante, dazwischen dunkle Tiefe. Ein Bildpunkt sind 1,6 mm
  const M = stoff(karte, { loch: true }), F = lochform(karte); for (const s of [1, -1, .35]) { const g = flaeche(28, 14, (u, w) => { const x = (u - .5) * 230, y = -4 + 176 * w, b = 62 + 48 * w; return [x * .0016 * (Math.abs(s) < 1 ? -1 : 1), 1.10 + y * .0016, s * (.012 + .040 * Math.sqrt(Math.max(0, 1 - (x / b) ** 2)) * (.7 + .5 * w))]; }); belege(g, HT.ort.borsten!, (u, w) => [u, 1 - w]); teil(G, g, M).userData.form = F; }
  return G;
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

/** Maße: Schulter bis Handgelenk in Anteilen. Im Schuhbild ist die Sohle gerade gerückt (y + .15 (x - 300)), am Knöchel sind das SOHLE Bildpunkte. */
const PX = .0017, SOHLE = 15, ARM = [0, .13, .27, .43, .60, .80, .82, .93, .94, .985], SCHUH: Schuhform = { S: [[431, 1345, 1362, 9], [428, 1309, 1364, 25], [415, 1292, 1365, 31], [395, 1286, 1365, 33], [380, 1297, 1366, 32], [365, 1310, 1368, 32], [345, 1325, 1370, 35], [325, 1334, 1370, 36], [305, 1339, 1368, 30], [292, 1349, 1362, 12]], px: PX, x: 400, y: [1262, 1374], von: 284, bis: 436, spann: [372, 1336], sohle: 1370 * PX };
export class Russ3D extends Held3D {
  private ende?: Schalende;
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind); if (this.zu) this.zu.value = this.vrm.expressionManager?.getValue('blink') ?? 0; this.ende ??= new Schalende(this.scene); this.ende.lege(this.welt('neck').localToWorld(new T.Vector3(-.03, .005, .085)), this.basis, new T.Vector3(0, 0, 1).transformDirection(this.welt('neck').matrixWorld), dt, wind); }
  /** Hier steigt der Rauch auf (Ort am Hut). */ private rauchOrt = new T.Vector3(); private hut!: T.Group;
  private karte!: T.Texture; private zu?: T.IUniform<number>;
  override async lade(buf: ArrayBuffer): Promise<void> { this.karte = await hautbild('russ'); await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) m.visible = false; }
  protected override tracht: Tracht = { jacke: () => [30, 29, 40], hose: () => [25, 24, 34], haar: { licht: 0x15141e, schatten: 0x08070d, kurz: KURZ, lang: [] }, iris: ART_RUSS, haut: 0x7d5a62, schultern: 1.2, kopf: .93, brauen: 0x17131f, kante: [.20, .13, .42],
    haende: p => Math.abs(p.x) > .5 && p.y > 1.2 ? fleck(p.x * .5, p.z * .6, p.y * .3) > .76 ? RUSS : HAUT : Math.abs(p.x) < .2 && p.y > 1.3 ? HAUTTIEF : null,
    stoff: { aussen: 'vec3(.118,.114,.157)', aussenTief: 'vec3(.055,.050,.085)', innen: 'vec3(.09,.08,.13)', innenTief: 'vec3(.045,.04,.07)', naht: 'c', nahtInnen: 'c', laenge: .02 } };
  override readonly blank = false;
  /** Leuchten der Waffe: läuft an den Spitzen der Borsten entlang, der Stiel bleibt dunkel. */
  protected override schneide(k: number): T.Vector3 { const x = k * 2 - 1; return new T.Vector3(.185 * x, 1.345 - .055 * x * x, 0); }
  override nimm(): void { this.waffe = 'besen'; this.axt.clear(); const b = besen(this.karte); b.traverse(q => { q.frustumCulled = false; }); this.axt.add(b); }
  protected override schmuck(k: T.Vector3): void {
    ohneKleid(this);
    // Haut an Schläfe, Ohr und Hals im Schatten der Krempe, passend zur Zeichnung
    this.vrm.scene.traverse(o => { const m = o as T.Mesh, M = m.isMesh && [m.material].flat()[0] as unknown as { name: string; color: T.Color; shadeColorFactor?: T.Color }; if (M && /Face_00_SKIN/.test(M.name)) { M.color.multiply(new T.Color(.62, .44, .42)); M.shadeColorFactor?.multiply(new T.Color(.62, .44, .42)); } });
    const an = (o: T.Object3D, b: string) => { this.scene.add(o); o.traverse(q => { q.frustumCulled = false; }); o.updateMatrixWorld(true); this.welt(b).attach(o); }, o = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), X = (x: number, y: number, z: number) => new T.Vector3(x, y, z), B = (...n: string[]) => n.map(b => this.welt(b)), ganz = (n: string) => stoff(this.karte, { ort: HT.ort[n]! });
    const z = zylinder(this.karte); this.hut = z.g; this.rauchOrt = z.rauch; z.g.position.set(k.x, k.y + .150, k.z - .006); z.g.rotation.set(-10 * D, 0, 6 * D, 'ZXY'); an(z.g, 'head');
    const s = schal(this.karte), h = o('neck'); s.position.set(h.x, h.y - .004, h.z + .012); s.rotation.x = .10; an(s, 'neck');
    const G = gesicht(this, this.karte, HT.ort.gesicht!, { b: 400, h: 374, x: 200, y: 167, m: .00051, augen: [[124, 169], [276, 167]], lid: [.62, .47, .45] }); this.zu = G.zu; an(G.mesh, 'head');
    // Jacke: Schulterhöhe bis Saum, der Schoß geht halb mit den Beinen
    const H = o('hips'), R: Ring[] = HT.jacke.map(([w, y, b, t]) => ({ m: X(0, 1.475 - (y - 470) * PX, .004 - .02 * weich(500, 560, 1000 - y)), x: X(1, 0, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: w })); R.unshift({ ...R[0]!, m: X(0, 1.515, -.004), b: .058, t: .055 }); const stufe = [o('hips').y, o('spine').y, o('chest').y, o('upperChest').y];
    this.scene.add(rohr(feiner(R, 4), HT.ort.jacke!, B('hips', 'spine', 'chest', 'upperChest', 'leftUpperLeg', 'rightUpperLeg'), p => { for (let i = 3; i > 0; i--) if (p.y > stufe[i]! - .04) return [i - 1, i, weich(stufe[i]! - .04, stufe[i]! + .04, p.y)]; return [0, p.x > 0 ? 4 : 5, .55 * (1 - weich(H.y - .10, H.y + .02, p.y)) * weich(.0, .07, Math.abs(p.x))]; }, ganz('jacke'), 56, 2.5));
    for (const s of ['left', 'right']) { const l = s === 'left' ? 1 : -1, A = o(s + 'UpperArm'), E = o(s + 'LowerArm'), F = o(s + 'Hand'), arm = (f: number) => f < .5 ? A.clone().lerp(E, f * 2) : E.clone().lerp(F, f * 2 - 1);
      const ra: Ring[] = HT.arm.map(([w, , b, t], i) => ({ m: arm(ARM[i]!), x: X(0, 1, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: w })), e = ra[ra.length - 1]!; ra.push({ ...e, b: e.b * .7, t: e.t * .7, m: e.m.clone() }); /* Schulterkappe */ const q = ra[0]!; for (const [d, r] of [[.030, .93], [.055, .74], [.074, .42], [.080, .02]] as const) ra.unshift({ ...q, m: X(q.m.x - l * d, q.m.y - .004, q.m.z), b: q.b * r, t: q.t * r });
      this.scene.add(rohr(feiner(ra, 3), HT.ort.arm!, B(s + 'UpperArm', s + 'LowerArm'), p => [0, 1, weich(-.04, .04, (p.x - E.x) * l)], ganz('arm'), 28, 2.1, l < 0));
      const O = o(s + 'UpperLeg'), K = o(s + 'LowerLeg'), f = o(s + 'Foot'), bein = (L: Sprosse[]) => L.map(([w, y, b, t]): Ring => { const Y = SCHUH.sohle - (y + SOHLE) * PX, m = Y > K.y ? K.clone().lerp(O, (Y - K.y) / (O.y - K.y)) : f.clone().lerp(K, (Y - f.y) / (K.y - f.y)); m.y = Y; return { m, x: X(l, 0, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: w }; }), KN = B('hips', s + 'UpperLeg', s + 'LowerLeg', s + 'Foot'), wie = (p: T.Vector3): [number, number, number] => p.y > O.y - .12 ? [0, 1, 1 - weich(O.y - .12, O.y + .02, p.y)] : p.y > .3 ? [1, 2, 1 - weich(K.y - .05, K.y + .05, p.y)] : [2, 3, 1 - weich(f.y - .01, f.y + .05, p.y)];
      const oben = bein(HT.bein), hoch = { ...oben[0]!, m: X(oben[0]!.m.x - l * .012, O.y + .06, oben[0]!.m.z) };
      this.scene.add(rohr(feiner([hoch, ...oben], 3), HT.ort.bein!, KN, wie, ganz('bein'), 32, 2.2, l < 0), rohr(feiner(bein(HT.schaft), 3), HT.ort.schaft!, KN, wie, ganz('schaft'), 28, 2.2, l < 0)); an(schuh(this.karte, HT.ort.schuh!, f, l, SCHUH), s + 'Foot'); }
  }
  override setze(p: Pose, t: number): void { super.setze(p, t); this.scene.updateMatrixWorld(true); this.hutfliegt(); this.verbirg(); }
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
  override male(...a: Parameters<Held3D['male']>): HTMLCanvasElement { a[7] = Math.max(a[7], .10 * (1 - a[0].wut)); return super.male(...a); }
}
