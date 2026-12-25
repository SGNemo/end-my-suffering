/** Der Kerzenprinz nach dem Drehblatt des Auftraggebers (25.12., alte Kleidung): schwarzer offener Mantel mit Goldkanten und gestickten Dornenranken, breites Revers, große Sternbrosche mit Bernstein, Gürtel mit Rosenschnalle, Weste mit spitzem Saum, wehende Bänder mit Goldspitzen, langes violettes Haar, gerades Breitschwert. Kleidung, Haar und Gesicht sind die Zeichnung selbst, abgewickelt auf den Körper (tools/art/figur3d/f_prinz.py, Bausteine in gewand3d.ts). Haltungen und Hiebe bleiben in haltung.ts. */
import * as T from 'three';
import { flach, flaeche } from './faenger3d.ts';
import { Held3D, Mantel } from './held3d.ts';
import type { V, WaffenId } from './haltung.ts';
import { haende, krone, type Tracht } from './prinz.ts';
import { feiner, gesicht, hautbild, Haartuch, lochform, ohneKleid, rohr, schale, schossstoff, schuh, stoff, weich, type Haut, type Ring, type Schuhform, type Sprosse } from './gewand3d.ts';
import haut from './haut/prinz.json' with { type: 'json' };
const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), v = (a: V) => new T.Vector3(...a);
/** Mantel, der vorn offen steht, mit Stickerei und zwei losen Bändern vom Gürtel. */
class Offen extends Mantel {
  private band: { p: T.Vector3[]; o: T.Vector3[] }[] = []; private bg = new T.BufferGeometry(); private wehen = 0; private uebrig = 0; private static N = 11; baender!: T.Mesh;
  constructor(F: ConstructorParameters<typeof Mantel>[0]) { super(F, 33, 15); const N = Offen.N, U: number[] = [], I: number[] = [];
    for (let b = 0; b < 2; b++) { this.band.push({ p: Array.from({ length: N }, () => new T.Vector3()), o: Array.from({ length: N }, () => new T.Vector3()) }); for (let i = 0; i < N; i++) { U.push(0, i / (N - 1), 1, i / (N - 1)); if (i < N - 1) { const a = (b * N + i) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
    this.bg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 12), 3)); this.bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); this.bg.setIndex(I); const o = this.baender = new T.Mesh(this.bg, new T.MeshBasicMaterial()); o.frustumCulled = false; this.mesh.add(o); }
  protected override anker(h: T.Matrix4, s: number, z: number) { const { SP, ZE } = this, k = z / (ZE - 1), w = 159 - 5 * Math.min(1, k * 2.5), a = (-w + 2 * w * s / (SP - 1)) * D, r = (1 + 1.05 * k) * ([.90, .98][z] ?? 1); return new T.Vector3(Math.sin(a) * .165 * r, .082 - k * this.len, .005 - Math.cos(a) * .128 * r).applyMatrix4(h); }
  override mit(x: number, y: number): void { super.mit(x, y); for (const b of this.band) for (const q of [b.p, b.o]) for (const p of q) { p.x += x; p.y += y; } }
  override schritt(H: Held3D, dt: number, wind: number, formen = true): void {
    const neu = !this.init, N = Offen.N, L = .78 / (N - 1), h = this.traeger(H), q = new T.Vector3(); super.schritt(H, dt, wind, formen);
    this.band.forEach((b, i) => { const s = i ? 1 : -1, P = b.p, O = b.o, a = new T.Vector3(s * .158, .150, .045).applyMatrix4(h); if (neu) for (let k = 0; k < N; k++) { P[k]!.set(a.x + s * .035 * k, a.y - L * k, a.z); O[k]!.copy(P[k]!); } });
    this.uebrig += Math.min(dt, .1); const e = 1 / 90; while (this.uebrig >= e) { this.uebrig -= e; this.wehen += e; this.band.forEach((b, i) => { const s = i ? 1 : -1, P = b.p, O = b.o; P[0]!.set(s * .158, .150, .045).applyMatrix4(h); O[0]!.copy(P[0]!);
      for (let k = 1; k < N; k++) { const p = P[k]!, o = O[k]!, w = 1 + .7 * Math.sin(this.wehen * 2.4 + i * 1.9 - k * .6); q.copy(p).sub(o).multiplyScalar(.97).clampLength(0, .02); o.copy(p); p.add(q); p.y -= 5.5 * e * e; p.x += (-wind * .42 * w + s * 2.6 * (1 - .35 * k / N)) * e * e; p.z += .8 * (w - 1) * e * e; if (p.y < H.boden + .03) p.y = H.boden + .03; }
      for (let r = 0; r < 5; r++) for (let k = 1; k < N; k++) { const A = P[k - 1]!, B = P[k]!; q.copy(B).sub(A); const l = q.length() || 1e-5, f = (l - L) / l; if (k === 1) B.addScaledVector(q, -f); else { A.addScaledVector(q, f * .5); B.addScaledVector(q, -f * .5); } } }); }
    if (!formen) return; const G = this.bg.getAttribute('position') as T.BufferAttribute, t = new T.Vector3(), n = new T.Vector3();
    this.band.forEach((b, i) => { for (let k = 0; k < N; k++) { const p = b.p[k]!; t.copy(b.p[Math.min(N - 1, k + 1)]!).sub(b.p[Math.max(0, k - 1)]!).normalize(); n.set(-t.y, t.x, .35 * Math.sin(k * .7 + i)).normalize(); const br = k === N - 1 ? .001 : k === N - 2 ? .023 : .013 + .006 * k / N, j = (i * N + k) * 2; G.setXYZ(j, p.x + n.x * br, p.y + n.y * br, p.z + n.z * br); G.setXYZ(j + 1, p.x - n.x * br, p.y - n.y * br, p.z - n.z * br); } }); G.needsUpdate = true; this.bg.computeVertexNormals();
  }
}
/** Gerades, zweischneidiges Breitschwert: Klinge mit Grat, goldene Parierstange, Griff mit dunkelroter Wicklung. y entlang der Klinge (0 = rechte Hand). */
function breitschwert(): T.Group {
  const g = new T.Group(), M = (c: number, e = 0, k = 1) => new T.MeshToonMaterial({ color: c, emissive: e, emissiveIntensity: k }), an = (o: T.Mesh) => { g.add(o); return o; }, gold = M(0xb98a3c, 0x3a2608), teil = (P: [number, number][], d: number, m: T.Material) => { const s = new T.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const o = an(new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m)); o.position.z = -d / 2; return o; };
  // Umriss einer Seite: Ansatz mit kleiner Hohlkehle, gleich breite Klinge, lange Spitze
  const U: [number, number][] = [[.026, .10], [.028, .15], [.040, .185], [.043, .23], [.041, 1.12], [.0, 1.33]], flach4 = (s: number, z: number, m: T.Material, innen: number) => { const p: number[] = [], q = (x: number, y: number, h: number) => p.push(s * x, y, z * h); for (let i = 1; i < U.length; i++) { const [a, b] = [U[i - 1]!, U[i]!], h = (y: number) => y > 1.12 ? .010 * (1.33 - y) / .21 : .010; const tri = [[a[0], a[1], 0], [b[0], b[1], 0], [a[0] * innen, a[1], h(a[1])], [b[0], b[1], 0], [b[0] * innen, b[1], h(b[1])], [a[0] * innen, a[1], h(a[1])]] as V[]; for (const [x, y, t] of s * z > 0 ? tri : [tri[0]!, tri[2]!, tri[1]!, tri[3]!, tri[5]!, tri[4]!]) q(x, y, t); if (innen) { const r = [[a[0] * innen, a[1], h(a[1])], [b[0] * innen, b[1], h(b[1])], [0, a[1], h(a[1])], [b[0] * innen, b[1], h(b[1])], [0, b[1], h(b[1])], [0, a[1], h(a[1])]] as V[]; for (const [x, y, t] of r) q(x, y, t); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.computeVertexNormals(); an(new T.Mesh(G, m)); };
  const F = (c: number, e: number) => { const m = M(c, e); m.side = T.DoubleSide; return m; }; for (const z of [1, -1]) { flach4(1, z, F(0xaeb0c4, 0x3c3850), .30); flach4(-1, z, F(0x70728a, 0x1c1a2a), .30); }
  // Schmale helle Schneiden: Sie leuchten im Dunkeln, daran ist er zu erkennen
  for (const s of [1, -1]) teil([[s * .036, .20], [s * .0455, .23], [s * .0435, 1.12], [0, 1.345], [0, 1.325], [s * .036, 1.115]], .004, M(0xffffff, 0xc9b4ff, s > 0 ? 1 : .55));
  const st = an(new T.Mesh(new T.CylinderGeometry(.017, .019, .33, 10), M(0x35141c, 0x0c0406))); st.position.y = -.09; for (let i = 0; i < 9; i++) { const r = an(new T.Mesh(new T.TorusGeometry(.0185, .0032, 5, 14), M(0x5c2430, 0x14060a))); r.position.y = .045 - i * .033; r.rotation.set(Math.PI / 2, i % 2 ? .28 : -.28, 0); r.userData.ohneLinie = true; }
  // Parierstange: verdickte Enden, in der Mitte eine Spitze, die auf die Klinge läuft
  const seite: [number, number][] = [[.0, .245], [.014, .165], [.030, .118], [.085, .104], [.120, .114], [.140, .100], [.146, .084], [.132, .070], [.110, .074], [.040, .066], [.018, .052], [.0, .050]]; teil([...seite, ...seite.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])], .034, gold);
  for (const z of [.018, -.018]) { const r = an(new T.Mesh(new T.OctahedronGeometry(.017), M(0xe2b45c, 0x5a3c10))); r.scale.set(.8, 1.3, .4); r.position.set(0, .096, z); r.userData.ohneLinie = true; }
  const kn = an(new T.Mesh(new T.CylinderGeometry(.013, .029, .058, 6), gold)); kn.position.y = -.275; kn.rotation.x = Math.PI; const sp = an(new T.Mesh(new T.ConeGeometry(.029, .020, 6), gold)); sp.position.y = -.313; sp.rotation.x = Math.PI; return g;
}


/** Maße der Vorlage: Bildpunkte in Meter, Höhe der Schulter. Das Drehblatt passt fast genau auf das Skelett. */
const HT = haut as unknown as Haut & { arm: Sprosse[]; rumpf: Sprosse[]; bein: Sprosse[] }, PX = .00132, HOCH = (y: number) => 1.401 - (y - 432) * PX, KX = .00126, kopfY = (y: number) => 1.603 - (y - 273) * KX, kopfX = (x: number) => (x - 372) * KX;
const SCHUH: Schuhform = { S: [[1771, 1440, 1468, 8], [1766, 1400, 1474, 24], [1750, 1384, 1474, 30], [1722, 1380, 1472, 31], [1700, 1386, 1476, 31], [1680, 1408, 1481, 33], [1660, 1426, 1483, 36], [1640, 1438, 1483, 37], [1622, 1446, 1482, 34], [1608, 1454, 1480, 25], [1600, 1464, 1475, 8]], px: PX, x: 1735, y: [1372, 1484], von: 1772, bis: 1598, spann: [1722, 1418], sohle: HOCH(0) };
export class Prinz3D extends Held3D {
  protected override tracht: Tracht = { jacke: () => [40, 37, 46], hose: () => [23, 21, 31], haende, schultern: 1.38, kopf: 1, haar: { licht: 0x4d3c63, schatten: 0x35294a, kurz: [], lang: [] }, brauen: 0x1c1026, haut: 0xb98f9c,
    stoff: { aussen: 'vec3(0.)', aussenTief: 'vec3(0.)', innen: 'vec3(0.)', innenTief: 'vec3(0.)', naht: 'c', nahtInnen: 'c', laenge: .93, weit: 5.5 } };
  private karte!: T.Texture; private tuecher: Haartuch[] = []; private lid?: T.IUniform<number>;
  override async lade(buf: ArrayBuffer): Promise<void> { this.karte = await hautbild('prinz'); await super.lade(buf); }
  protected override neuerMantel() { const m = new Offen(this.tracht.stoff); schossstoff(m, this.karte, HT.ort.rock!, [.44, .32, .44], [.27, .18, .29]); const o = HT.ort.band!; m.baender.material = stoff(this.karte, { ort: [0, 0, 1, 1], vor: `const vec4 bo=vec4(${o.join()});`, zusatz: 't=texture2D(karte,bo.xy+bo.zw*clamp(u,.01,.99));c=t.rgb;' }); return m; }
  override nimm(w: WaffenId): void { if (w !== 'schwert') return super.nimm(w); this.waffe = w; this.axt.clear(); this.axt.add(breitschwert()); }
  protected override schneide(k: number): T.Vector3 { return new T.Vector3(.040 * Math.min(1, (1 - k) * 5.5), .12 + 1.20 * k, 0); }
  protected override schmuck(kopf: T.Vector3): void {
    const an = (o: T.Object3D, n: string) => { this.scene.add(o); o.traverse(q => { q.frustumCulled = false; }); o.updateMatrixWorld(true); this.welt(n).attach(o); }; this.kleid(an); this.haupt(an);
    this.setzeKrone(this.dornen(), v([kopf.x, kopf.y + .178, kopf.z - .006]));
    const brust = 'upperChest', gold = flach(0xe6b058, 0x7a4c1e, '', .3), tief = flach(0x8a5a26, 0x4a2c10, '', .3), glut = new T.MeshBasicMaterial({ color: 0xffa62e }), kern = new T.MeshBasicMaterial({ color: 0xffe6a8 }), goldrand = 'c=mix(vec3(.84,.62,.31)*(.6+.4*d),c,smoothstep(.030,.052,min(1.-u.y,min(u.x,1.-u.x)*3.)));';
    // Hoher Mantelkragen, offen und nach außen gebogen
    const kragen = new T.Mesh(flaeche(40, 6, (u, w) => { const a = (-141 + 282 * u) * D, vorn = Math.max(0, -Math.cos(a)), r = .078 + .038 * w ** 1.5 + .020 * vorn * w; return [Math.sin(a) * r * (1.14 + .22 * vorn * w), 1.462 + (.076 + .014 * vorn) * w - .014 * vorn, -.012 - Math.cos(a) * r]; }), flach(0x35313c, 0x1b1822, goldrand, .3)); an(kragen, brust);
    // Sternbrosche mit glühendem Bernstein, darunter eine lange Spitze
    const zacken = (R: [number, number][], n: number, m: T.Material, d: number, z: number) => { const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = R[i % R.length]!; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r[0], Math.cos(a) * r[1]); } s.closePath(); const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m); o.position.z = z; o.userData.ohneLinie = true; return o; };
    const raute = (r: number, z: number, m: T.Material) => { const o = new T.Mesh(new T.OctahedronGeometry(r), m); o.scale.set(.74, 1.12, .5); o.position.z = z; o.userData.ohneLinie = true; return o; }, B = new T.Group();
    B.add(raute(.0235, .004, glut), raute(.011, .014, kern)); void zacken; void gold; void tief; B.position.set(0, HOCH(450), .098); B.rotation.x = -.12; an(B, brust);
    this.haar.welle = .55;
  }
  /** Mantel, Weste, Hose und Stiefel: Rohre mit den Maßen der Zeichnung, darauf die Zeichnung selbst. */
  private kleid(an: (o: T.Object3D, n: string) => void): void {
    ohneKleid(this);
    const ort = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), X = (x: number, y: number, z: number) => new T.Vector3(x, y, z), ganz = (n: string) => stoff(this.karte, { ort: HT.ort[n]! });
    // Rumpf
    const R: Ring[] = HT.rumpf.map(([q, y, b, t]) => ({ m: X(0, HOCH(y), .004), x: X(1, 0, 0), z: X(0, 0, 1), b: b * PX * .97, t: t * PX, v: q })), kn = ['hips', 'spine', 'chest', 'upperChest'], hoehe = [0, 1.15, 1.231, 1.301];
    this.scene.add(rohr(feiner(R, 3), HT.ort.rumpf!, kn.map(n => this.welt(n)), p => { for (let i = 3; i > 0; i--) if (p.y > hoehe[i]! - .04) return [i - 1, i, weich(hoehe[i]! - .04, hoehe[i]! + .04, p.y)]; return [0, 1, 0]; }, ganz('rumpf'), 56, 2.25));
    for (const s of ['left', 'right']) { const l = s === 'left' ? 1 : -1, A = ort(s + 'UpperArm'), E = ort(s + 'LowerArm'), F = ort(s + 'Hand'), arm = (y: number) => y < 622 ? A.clone().lerp(E, (y - 432) / 190) : E.clone().lerp(F, (y - 622) / 184);
      const ra: Ring[] = HT.arm.map(([q, y, b, t]) => ({ m: arm(y), x: X(0, 1, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: q })), letzt = ra[ra.length - 1]!; ra.push({ ...letzt, b: letzt.b * .75, t: letzt.t * .75, m: letzt.m.clone() }); const eins = ra[0]!; ra.unshift({ ...eins, b: .001, t: .001, m: eins.m.clone().add(X(-l * .004, 0, 0)) });
      this.scene.add(rohr(feiner(ra, 3), HT.ort.arm!, [this.welt(s + 'UpperArm'), this.welt(s + 'LowerArm')], p => [0, 1, weich(-.04, .04, (p.x - E.x) * l)], ganz('arm'), 32, 2.1, l < 0));
      const H = ort(s + 'UpperLeg'), K = ort(s + 'LowerLeg'), f = ort(s + 'Foot'), bx = (y: number) => y > K.y ? K.clone().lerp(H, (y - K.y) / (H.y - K.y)) : f.clone().lerp(K, (y - f.y) / (K.y - f.y)), rb: Ring[] = HT.bein.map(([q, y, b, t]) => { const Y = HOCH(y), m = bx(Y); m.y = Y; return { m, x: X(l, 0, 0), z: X(0, 0, 1), b: b * PX, t: t * PX, v: q }; });
      this.scene.add(rohr(feiner(rb, 3), HT.ort.bein!, ['hips', s + 'UpperLeg', s + 'LowerLeg', s + 'Foot'].map(n => this.welt(n)), p => p.y > H.y - .12 ? [0, 1, weich(H.y + .02, H.y - .12, p.y) || 0] : p.y > .3 ? [1, 2, 1 - weich(K.y - .05, K.y + .05, p.y)] : [2, 3, 1 - weich(f.y - .01, f.y + .05, p.y)], ganz('bein'), 32, 2.1, l < 0));
      an(schuh(this.karte, HT.ort.schuh!, f, l, SCHUH), s + 'Foot'); }
  }
  /** Dornenkrone aus der Nahaufnahme, vorn und hinten um den Kopf gelegt, darin fünf Kerzen vorn und zwei hinten. */
  private dornen(): { g: T.Group; flammen: T.Vector3[] } {
    const g = new T.Group(), flammen: T.Vector3[] = [], o = HT.ort.krone!, k = HT.ort.kerze!, m = .000346, N = 72, P: number[] = [], U: number[] = [], I: number[] = [], M = 8;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, s = Math.sin(a), w = j / M, r = 1 + .10 * (1 - w) ** 2; P.push(s * .116 * r, (590 - 430 - w * 300) * m + .018, Math.cos(a) * .126 * r); U.push(o[0] + o[2] * (.5 + s * .478), o[1] + o[3] * w); if (j < M && i < N) { const q = j * (N + 1) + i, z = q + N + 1; I.push(q, z, q + 1, q + 1, z, z + 1); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); const kr = new T.Mesh(G, stoff(this.karte, { loch: true, ort: o, schatten: [.62, .46, .36], hell: 1.1, zusatz: 'c*=vec3(1.,.90,.74);' })); kr.userData.form = lochform(this.karte); g.add(kr);
    const wachs = stoff(this.karte, { ort: k, schatten: [.80, .70, .74] }), fl = new T.MeshBasicMaterial({ color: 0xffb84a }), kern = new T.MeshBasicMaterial({ color: 0xfff2c8 });
    for (const [a, h, b] of [[0, .088, .0145], [-34, .066, .0125], [34, .066, .0125], [-66, .052, .0105], [66, .052, .0105], [150, .058, .012], [-150, .054, .012]] as V[]) { const x = Math.sin(a * D) * .100, z = Math.cos(a * D) * .106, y0 = -.012, R: Ring[] = [[0, 1.06], [.5, 1], [.93, 1.02], [.985, .92], [1, .55]].map(([t, q]) => ({ m: new T.Vector3(x, y0 + h * t!, z), x: new T.Vector3(1, 0, 0), z: new T.Vector3(0, 0, 1), b: b * q!, t: b * q!, v: 1 - t! }));
      const P2: number[] = [], U2: number[] = [], I2: number[] = [], n = 14; R.forEach((r, j) => { for (let i = 0; i <= n; i++) { const w = i / n * Math.PI * 2; P2.push(r.m.x + Math.sin(w) * r.b, r.m.y, r.m.z + Math.cos(w) * r.t); U2.push(k[0] + k[2] * (.5 + .44 * Math.sin(w)), k[1] + k[3] * (.03 + .94 * r.v)); if (j && i < n) { const q = (j - 1) * (n + 1) + i, e = q + n + 1; I2.push(q, q + 1, e, q + 1, e + 1, e); } } });
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U2, 2)); q.setIndex(I2); q.computeVertexNormals(); g.add(new T.Mesh(q, wachs));
      const tropfen = (r: number, l: number, c: T.Material, zz: number) => { const e = new T.Mesh(new T.LatheGeometry([[0, 0], [.7, .12], [1, .30], [.72, .55], [.3, .82], [0, 1]].map(([x1, y1]) => new T.Vector2(x1! * r, y1! * l)), 10), c); e.position.set(x, y0 + h + .003, z + zz); e.userData.ohneLinie = true; g.add(e); }; tropfen(b * .52, b * 2.7, fl, 0); tropfen(b * .28, b * 1.5, kern, b * .4); flammen.push(new T.Vector3(x, y0 + h + b * 1.3, z)); }
    const a = new T.Group(); g.rotation.x = .20; g.position.y = -.012; g.scale.setScalar(1.1); a.add(g); g.updateMatrix(); for (const f of flammen) f.applyMatrix4(g.matrix); return { g: a, flammen };
  }
  /** Gesicht, Stirnhaar, lange Locken und das Haar am Rücken. */
  private haupt(an: (o: T.Object3D, n: string) => void): void {
    const G = gesicht(this, this.karte, HT.ort.gesicht!, { b: 440, h: 540, x: 220, y: 225, m: .000346, augen: [[106, 230], [335, 230]], lid: [.91, .77, .73] }); an(G.mesh, 'head'); this.lid = G.zu;
    const z0 = -.004, vorn = (y: number) => .137 - .10 * clamp((y - 1.66) / .12) ** 2 - .02 * clamp((1.6 - y) / .1), front = (x: number, y: number) => { const a = .118 - .03 * clamp((y - 1.68) / .08), q = Math.abs(x) / a; return q < .97 ? z0 + (vorn(y) - z0) * Math.sqrt(1 - q * q) : z0 + (vorn(y) - z0) * .243 - (q - .97) * a * .8; };
    an(schale(this.karte, HT.ort.stirn!, { x0: kopfX(270), x1: kopfX(474), y0: kopfY(150), y1: kopfY(326), tiefe: front }), 'head');
    // Schläfen: die Seitenansicht liegt um den Schädel, damit er auch schräg gesehen volles Haar hat
    for (const s of [1, -1]) { const o = HT.ort.seite!, NX = 20, NY = 14, p: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = 1590 + 200 * i / NX, y = 150 + 190 * j / NY, z = .118 - (x - 1605) * KX, h = kopfY(y), q = clamp((z - .002) / .150, -1, 1); p.push(s * ((.104 - .035 * clamp((h - 1.67) / .09) ** 2) * Math.sqrt(1 - q * q * .92) + .006), h, z); U.push(o[0] + o[2] * i / NX, o[1] + o[3] * j / NY); if (i < NX && j < NY) { const e = j * (NX + 1) + i, f = e + NX + 1; I.push(e, f, e + 1, e + 1, f, f + 1); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, stoff(this.karte, { loch: true, ort: o })); m.userData.form = lochform(this.karte); an(m, 'head'); }
    const kopf = this.welt('head'), P = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), rumpf = (): [T.Vector3, T.Vector3, number][] => { const a = P('leftUpperArm'), b = P('rightUpperArm'), o = P('neck'), h = P('hips'); return [[o, h, .118], [a.clone().lerp(b, .12), b.clone().lerp(a, .12), .085], [h, h.clone().add(new T.Vector3(0, -.5, 0)), .17]]; };
    // Rücken: oben um den Schädel gelegt, unten ein breiter Fächer
    const W = [[120, 70], [170, 92], [230, 104], [330, 108], [400, 150], [500, 215], [600, 262], [800, 277]], weite = (y: number) => { for (let i = 1; i < W.length; i++) if (y <= W[i]![0]!) { const [a, b] = [W[i - 1]!, W[i]!]; return a[1]! + (b[1]! - a[1]!) * weich(a[0]!, b[0]!, y); } return 277; };
    this.tuecher.push(new Haartuch(kopf, rumpf, this.karte, HT.ort.hinten!, 18, 16, (u, w) => { const y = 120 + 680 * w, x = (u * 555 - 267), q = clamp(x / weite(y), -1.3, 1.3), t = Math.min(1, Math.abs(q)), tief = .122 - .05 * clamp((190 - y) / 70) ** 2 + .055 * clamp((y - 290) / 110) + .03 * clamp((y - 480) / 200); return [-x * KX * (1 + .22 * clamp((y - 340) / 200)), kopfY(y), .012 - tief * Math.sqrt(1 - t * t) ** .8 + (Math.abs(q) > 1 ? .02 : 0)]; }, 5, 1)); this.tuecher[0]!.vorn = () => { const o = P('neck'); return [P('leftUpperArm').sub(P('rightUpperArm')).cross(o.clone().sub(P('hips'))).normalize(), o]; };
    for (const s of [1, -1]) this.tuecher.push(new Haartuch(kopf, rumpf, this.karte, HT.ort.locke!, 3, 11, (u, w) => { const x = 270 + 66 * u, y = 320 + 192 * w; return [-s * kopfX(x) * -1 * 1, kopfY(y), .098 + .025 * Math.sin(w * 2.2) - Math.abs(kopfX(x)) * .25]; }, 2, .8));
    for (const t of this.tuecher) this.scene.add(t.mesh);
  }
  override schritt(dt: number, wind = 0): void { const neu = !this.mantel.init; super.schritt(dt, wind); for (const t of this.tuecher) { if (neu) t.init = false; t.schritt(dt, wind, this.boden, !this.zwischen); } if (this.lid) this.lid.value = this.vrm.expressionManager?.getValue('blink') ?? 0; }
}
