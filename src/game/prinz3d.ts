/** Der Kerzenprinz nach dem Drehblatt des Auftraggebers (25.12.): schwarzer Mantel mit goldener Kante, darunter Weste mit spitzem Saum, silberne Raute am Kragen, verbrannter und zerrissener Mantelsaum, zottiges Haar von dunkler Pflaume, gerades Breitschwert. Haltungen und Hiebe bleiben in haltung.ts. */
import * as T from 'three';
import { flach, flaeche } from './faenger3d.ts';
import { Held3D, Mantel } from './held3d.ts';
import type { Pose, V, WaffenId } from './haltung.ts';
import { haende, krone, KURZ, type Kurz, type Tracht } from './prinz.ts';
type RGB = [number, number, number]; const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), v = (a: V) => new T.Vector3(...a);
const TUCH: RGB = [33, 32, 40], REVERS: RGB = [40, 39, 48], WESTE: RGB = [42, 38, 46], HEMD: RGB = [22, 20, 28], GOLD: RGB = [190, 142, 66], HOSE: RGB = [24, 23, 30], RUSS: RGB = [74, 56, 40], WACHS: RGB = [186, 184, 194];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Abstand zu einem Linienzug. */
const zug = (x: number, y: number, P: number[][]): number => { let m = 1; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1]!, P[i]!], dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, t = clamp(((x - a[0]!) * dx + (y - a[1]!) * dy) / (dx * dx + dy * dy)); m = Math.min(m, Math.hypot(x - a[0]! - dx * t, y - a[1]! - dy * t)); } return m; };
/** Revers: vom Kragen zur Spitze, mit Kerbe, dann hinunter zur Taille. Darunter läuft die Mantelkante offen weiter. */
const REV = [[.070, 1.470], [.122, 1.446], [.136, 1.424], [.058, 1.190], [.058, 1.150]];
/** Ausschnitt der Weste und ihr spitzer Saum. */
const WEST = [[.050, 1.392], [.034, 1.344], [.0, 1.290]], SAUM = [[0, 1.012], [.030, .966], [.080, 1.020]];
const revX = (y: number) => y > 1.424 ? .136 - (y - 1.424) / .046 * .066 : y > 1.19 ? .058 + (y - 1.19) / .234 * .078 : .058, innenX = (y: number) => .058 - .004 * clamp((y - 1.19) / .25), westY = (x: number) => x < .034 ? 1.29 + x / .034 * .054 : 1.344 + (x - .034) * 3, saumY = (x: number) => x < .030 ? 1.012 - x / .030 * .046 : .966 + (x - .030) * 1.08;
const rausch = (x: number, y: number) => { const f = (i: number, j: number) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - w) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * w; };
/** Oberteil: Hemd, Weste mit drei Knöpfen und spitzem Saum, Revers mit Goldkante, Ruß und Wachs auf den Schultern. Kanten laufen weich aus, damit sie klein gezeichnet nicht flimmern. */
const jacke = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y, k = (d: number, b: number) => clamp((b + .0012 - d) / .0024); let f = TUCH;
  const r = rausch(p.x * 34 + 7, y * 26 + p.z * 20) * .65 + rausch(p.x * 90, y * 80) * .35; if (y > 1.30 && x > .135) f = mix(f, RUSS, .55 * clamp((r - .60) / .07));
  if (y > 1.36 && x > .135 && x < .215) { const lauf = 1.452 - .070 * rausch(p.x * 130 + 5, 3) ** 3 + Math.abs(p.z) * .25; f = mix(f, WACHS, clamp((y - lauf) / .003) * clamp((.026 - Math.abs(x - .165)) / .004)); }
  if (p.z > -.01 && x < .2) {
    const o = revX(y), i = innenX(y); if (y < 1.470) { if (x < i || (y > 1.40 && x < .052)) { f = y > westY(x) ? HEMD : y > saumY(x) ? WESTE : HOSE; if (y <= westY(x) + .004) { f = mix(f, GOLD, .85 * k(zug(x, y, WEST), .0015)); f = mix(f, GOLD, .9 * k(zug(x, y, SAUM), .0020)); if (y < 1.29 && y > 1.012) f = mix(f, [18, 16, 22], .8 * k(x, .0008)); for (const h of [1.248, 1.182, 1.116]) f = mix(f, GOLD, k(Math.hypot(x, y - h), .0058)); } } else if (x < o) f = REVERS; f = mix(f, GOLD, k(zug(x, y, REV), .0024)); } }
  return f; };
/** Verlauf längs der Strähnen, dunkel am Ansatz, eine gebrochene Glanzbahn über der Stirn, zu den Spitzen kaum heller. u: Strähne, v: Ansatz bis Spitze. */
function verlauf(): T.CanvasTexture {
  const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, B = g.createImageData(W, H), r = (n: number) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); };
  const S: [number, RGB][] = [[0, [50, 34, 62]], [.45, [62, 42, 76]], [.75, [70, 47, 86]], [1, [84, 58, 102]]];
  for (let x = 0; x < W; x++) { const a = r(x >> 1), b = r((x >> 2) + 40), s = .86 + .22 * a; for (let y = 0; y < H; y++) { const t = y / (H - 1); let i = 0; while (i < S.length - 2 && t > S[i + 1]![0]) i++; const [t0, f0] = S[i]!, [t1, f1] = S[i + 1]!; let f = mix(f0, f1, (t - t0) / (t1 - t0));
    const mb = .335 + .03 * Math.sin(x * .39), glanz = .42 * clamp(1.6 - Math.abs(t - mb) / (.018 + .022 * a)) * (.55 + .45 * b); f = mix(f, [150, 108, 160], clamp(glanz)); const o = (y * W + x) * 4; for (let q = 0; q < 3; q++) B.data[o + q] = Math.min(255, f[q]! * s); B.data[o + 3] = 255; } }
  g.putImageData(B, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t;
}
/** Stirnhaar mit Mittelscheitel, an den Seiten stehen kurze Spitzen ab. */
const ZOTTEL: Kurz = [...[-1, 1].flatMap(s => ([
  [.026, [s * 5, 86, 1.0], [s * 9, 62, 1.16], [s * 17, 36, 1.27], [s * 21, 8, 1.31], [s * 15, -17, 1.30]], [.028, [s * 7, 86, 1.0], [s * 24, 62, 1.16], [s * 33, 34, 1.27], [s * 36, 4, 1.29], [s * 31, -30, 1.27]], [.028, [s * 6, 86, 1.0], [s * 42, 62, 1.15], [s * 52, 32, 1.25], [s * 56, 0, 1.26], [s * 50, -40, 1.28]],
  [.032, [0, 85, 1.0], [s * 62, 60, 1.16], [s * 73, 26, 1.26], [s * 78, -10, 1.32], [s * 84, -30, 1.72]], [.024, [0, 85, 1.0], [s * 70, 58, 1.17], [s * 84, 34, 1.32], [s * 92, 10, 1.52], [s * 97, 2, 1.86]], [.028, [180, 80, 1.0], [s * 98, 48, 1.22], [s * 100, 14, 1.42], [s * 102, -14, 1.84]], [.028, [180, 80, 1.0], [s * 114, 40, 1.26], [s * 116, 0, 1.44], [s * 114, -30, 1.90]], [.032, [180, 82, 1.0], [s * 134, 44, 1.24], [s * 136, 4, 1.40], [s * 134, -30, 1.72]]] as Kurz)), ...KURZ.slice(9)];
/** Hinterkopf: zottig bis unter die Schulterblätter, vorn je zwei Strähnen bis auf die Brust. */
const LANG: [number, number, number, number][] = [-1, 1].flatMap(s => ([[64, .017, .30, .25], [71, .012, .24, .5], [84, .016, .20, 1.6], [104, .024, .27, 2.4], [116, .030, .34, 2.2], [128, .034, .41, 1.8], [141, .038, .45, 1.2], [155, .040, .49, .5], [169, .040, .52, .05], [110, .008, .30, 3.6], [134, .008, .38, 3.0], [150, .007, .44, 2.0]] as number[][]).map(([w, b, l, a], i): [number, number, number, number] => [s * (w! + (s > 0 ? 1 : 0)), b!, l! * (1 + s * .05 * (i % 3 - 1)), a!]));
/** Mantel, der vorn offen steht und den Blick auf Weste und Hose freigibt. */
class Offen extends Mantel { protected override anker(h: T.Matrix4, s: number, z: number) { const { SP, ZE } = this, k = z / (ZE - 1), w = 157 - 4 * Math.min(1, k * 2.5), a = (-w + 2 * w * s / (SP - 1)) * D, r = (1 + .75 * k) * ([.84, .98][z] ?? 1); return new T.Vector3(Math.sin(a) * .162 * r, .17 - k * this.len, .005 - Math.cos(a) * .128 * r).applyMatrix4(h); } }
/** Gerades, zweischneidiges Breitschwert: Klinge mit Grat, goldene Parierstange, Griff mit dunkelroter Wicklung. y entlang der Klinge (0 = rechte Hand). */
function breitschwert(): T.Group {
  const g = new T.Group(), M = (c: number, e = 0, k = 1) => new T.MeshToonMaterial({ color: c, emissive: e, emissiveIntensity: k }), an = (o: T.Mesh) => { g.add(o); return o; }, gold = M(0xb98a3c, 0x3a2608), teil = (P: [number, number][], d: number, m: T.Material) => { const s = new T.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const o = an(new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m)); o.position.z = -d / 2; return o; };
  // Umriss einer Seite: Ansatz mit kleiner Hohlkehle, gleich breite Klinge, lange Spitze
  const U: [number, number][] = [[.026, .10], [.028, .15], [.040, .185], [.043, .23], [.041, 1.12], [.0, 1.33]], flach4 = (s: number, z: number, m: T.Material, innen: number) => { const p: number[] = [], q = (x: number, y: number, h: number) => p.push(s * x, y, z * h); for (let i = 1; i < U.length; i++) { const [a, b] = [U[i - 1]!, U[i]!], h = (y: number) => y > 1.12 ? .010 * (1.33 - y) / .21 : .010; const tri = [[a[0], a[1], 0], [b[0], b[1], 0], [a[0] * innen, a[1], h(a[1])], [b[0], b[1], 0], [b[0] * innen, b[1], h(b[1])], [a[0] * innen, a[1], h(a[1])]] as V[]; for (const [x, y, t] of s * z > 0 ? tri : [tri[0]!, tri[2]!, tri[1]!, tri[3]!, tri[5]!, tri[4]!]) q(x, y, t); if (innen) { const r = [[a[0] * innen, a[1], h(a[1])], [b[0] * innen, b[1], h(b[1])], [0, a[1], h(a[1])], [b[0] * innen, b[1], h(b[1])], [0, b[1], h(b[1])], [0, a[1], h(a[1])]] as V[]; for (const [x, y, t] of r) q(x, y, t); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.computeVertexNormals(); an(new T.Mesh(G, m)); };
  const F = (c: number, e: number) => { const m = M(c, e); m.side = T.DoubleSide; return m; }; for (const z of [1, -1]) { flach4(1, z, F(0xaeb0c4, 0x3c3850), .30); flach4(-1, z, F(0x70728a, 0x1c1a2a), .30); }
  // Schmale helle Schneiden: Sie leuchten im Dunkeln, daran ist er zu erkennen
  for (const s of [1, -1]) teil([[s * .036, .20], [s * .0455, .23], [s * .0435, 1.12], [0, 1.345], [0, 1.325], [s * .036, 1.115]], .004, M(0xffffff, 0xc9b4ff, s > 0 ? 1 : .55));
  const st = an(new T.Mesh(new T.CylinderGeometry(.017, .019, .33, 10), M(0x4a2036, 0x12060c))); st.position.y = -.09; for (let i = 0; i < 9; i++) { const r = an(new T.Mesh(new T.TorusGeometry(.0185, .0032, 5, 14), M(0x7a3a58, 0x1c0a14))); r.position.y = .045 - i * .033; r.rotation.set(Math.PI / 2, i % 2 ? .28 : -.28, 0); r.userData.ohneLinie = true; }
  // Parierstange: verdickte Enden, in der Mitte eine Spitze, die auf die Klinge läuft
  const seite: [number, number][] = [[.0, .245], [.014, .165], [.030, .118], [.085, .104], [.120, .114], [.140, .100], [.146, .084], [.132, .070], [.110, .074], [.040, .066], [.018, .052], [.0, .050]]; teil([...seite, ...seite.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])], .034, gold);
  for (const z of [.018, -.018]) { const r = an(new T.Mesh(new T.OctahedronGeometry(.017), M(0xe2b45c, 0x5a3c10))); r.scale.set(.8, 1.3, .4); r.position.set(0, .096, z); r.userData.ohneLinie = true; }
  const kn = an(new T.Mesh(new T.CylinderGeometry(.013, .029, .058, 6), gold)); kn.position.y = -.275; kn.rotation.x = Math.PI; const sp = an(new T.Mesh(new T.ConeGeometry(.029, .020, 6), gold)); sp.position.y = -.313; sp.rotation.x = Math.PI; return g;
}

export class Prinz3D extends Held3D {
  protected override tracht: Tracht = { jacke, hose: () => HOSE, haende, schultern: 1.2, kopf: .93, haar: { licht: 0xffffff, schatten: 0x6f5f86, kurz: ZOTTEL, lang: LANG, verlauf }, brauen: 0x1c1026, haut: 0x8d5a86,
    stoff: { aussen: 'vec3(.130,.126,.158)', aussenTief: 'vec3(.060,.056,.080)', innen: 'vec3(.235,.185,.25)', innenTief: 'vec3(.125,.092,.142)', naht: 'c', nahtInnen: 'c', laenge: .90, weit: 5.5,
      // Zerrissener Saum: spitze Zacken verschiedener Tiefe, einige Löcher, hinten der Schlitz. Vorn hängen zwei lange Spitzen.
      weg: 'u.y>1.-(.03+.10*smoothstep(.02,.16,min(u.x,1.-u.x)))*(.30+.70*fract(sin(floor(u.x*23.)*12.99)*437.5))*(1.-abs(fract(u.x*23.)-.5)*1.7)-.055*smoothstep(.03,.20,min(u.x,1.-u.x))-.03*fract(sin(floor(u.x*61.)*7.1)*91.7)||abs(u.x-.5)<.030*smoothstep(.45,1.,u.y)||length((fract(vec2(u.x*11.,u.y*9.))-vec2(.5,.45))*vec2(1.7,.8))<.17*step(.82,fract(sin(floor(u.x*11.)*3.7+floor(u.y*9.)*8.3)*437.5))*step(.80,u.y)',
      futter: 'c=mix(c,vec3(.20,.12,.07)*(.6+.4*d),smoothstep(.80,.96,u.y+.05*sin(u.x*47.)));',
      // Goldkante nur an den Vorderkanten; unten verbrannt: braune Flecken, am Riss fast schwarz
      muster: `float ek=min(u.x,1.-u.x)*3.2,b1=sin(u.x*37.+2.*sin(u.y*13.))*.5+sin(u.x*83.+u.y*29.)*.3+sin(u.y*51.+u.x*19.)*.2,br=smoothstep(.02,.10,u.y-.80+.09*b1);
        c=mix(c,vec3(.33,.20,.115)*(.45+.55*d),br*.9);c=mix(c,vec3(.075,.05,.045),smoothstep(.0,.08,u.y-.90+.05*sin(u.x*61.+b1*3.)));c=mix(c,vec3(.24,.185,.125)*(.5+.5*d),.6*smoothstep(.62,.74,b1)*smoothstep(.2,.4,u.y));
        vec3 gold=mix(vec3(.42,.29,.12),vec3(.76,.57,.27),d);c=mix(c,gold,smoothstep(.036,.029,abs(ek-.022))*(1.-.75*smoothstep(.86,.98,u.y)));` } };
  protected override neuerMantel() { return new Offen(this.tracht.stoff, 33, 15); }
  override nimm(w: WaffenId): void { if (w !== 'schwert') return super.nimm(w); this.waffe = w; this.axt.clear(); this.axt.add(breitschwert()); }
  protected override schneide(k: number): T.Vector3 { return new T.Vector3(.040 * Math.min(1, (1 - k) * 5.5), .12 + 1.20 * k, 0); }
  protected override schmuck(kopf: T.Vector3): void {
    const an = (o: T.Object3D, n: string) => { this.scene.add(o); o.traverse(q => { q.frustumCulled = false; }); o.updateMatrixWorld(true); this.welt(n).attach(o); };
    this.stiefel(an); this.setzeKrone(krone(true), v([kopf.x, kopf.y + .178, kopf.z - .006]));
    const brust = this.welt('upperChest') ? 'upperChest' : 'chest', goldrand = 'c=mix(vec3(.74,.55,.26)*(.6+.4*d),c,smoothstep(.045,.075,min(1.-u.y,min(u.x,1.-u.x)*3.)));';
    // Hoher Mantelkragen, weit offen und nach außen gebogen, darin der enge Hemdkragen
    const kragen = new T.Mesh(flaeche(40, 6, (u, w) => { const a = (-139 + 278 * u) * D, vorn = Math.max(0, -Math.cos(a)), r = .078 + .044 * w ** 1.5 + .020 * vorn * w; return [Math.sin(a) * r * (1.16 + .26 * vorn * w), 1.460 + (.078 + .020 * vorn) * w - .014 * vorn, -.012 - Math.cos(a) * r]; }), flach(0x26252f, 0x110f17, goldrand, .3)); an(kragen, brust);
    const steh = new T.Mesh(flaeche(32, 4, (u, w) => { const a = u * Math.PI * 2; return [Math.sin(a) * (.060 - .004 * w) * 1.05, 1.448 + .052 * w, -.004 - Math.cos(a) * (.060 - .002 * w)]; }), flach(0x1a1820, 0x0d0b12, '', .3)); an(steh, brust);
    // Raute aus Silber: Rahmen mit Spitzen, darin ein kleiner Stein
    const silber = flach(0xa9acbc, 0x4a4b5c, '', .35), R: [number, number][] = [[0, .040], [.007, .020], [.022, .012], [.013, 0], [.018, -.014], [.006, -.020], [0, -.050]], S = new T.Shape(); [...R, ...R.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])].forEach(([x, y], i) => i ? S.lineTo(x, y) : S.moveTo(x, y)); S.closePath();
    const B = new T.Group(), raute = new T.Mesh(new T.ExtrudeGeometry(S, { depth: .006, bevelEnabled: false }), silber), stein = new T.Mesh(new T.OctahedronGeometry(.0105), flach(0x34333f, 0x15141c, '', .3)); stein.scale.set(.72, 1.35, .4); stein.position.z = .007; raute.userData.ohneLinie = stein.userData.ohneLinie = true; B.add(raute, stein); B.position.set(0, 1.414, this.vorn(1.414) + .006); B.rotation.x = -.12; an(B, brust);
    this.haar.welle = .4;
  }
  /** Stiefel mit umgeschlagenem Schaft ohne Gold, Ärmelaufschläge mit goldener Oberkante. */
  private stiefel(an: (o: T.Object3D, n: string) => void): void {
    const ort = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), leder = new T.MeshToonMaterial({ color: 0x17161e, side: T.DoubleSide }), stulpe = new T.MeshToonMaterial({ color: 0x211f28, side: T.DoubleSide }), tuch = new T.MeshToonMaterial({ color: 0x1b1a22, side: T.DoubleSide }), gold = new T.MeshToonMaterial({ color: 0xb8883c, emissive: 0x241603, side: T.DoubleSide });
    const rohr = (a: T.Vector3, b: T.Vector3, R: [number, number][], m: T.Material, tief: number, n: string) => { const o = new T.Mesh(new T.LatheGeometry(R.map(([t, r]) => new T.Vector2(r, t * a.distanceTo(b))), 28), m); o.position.copy(a); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.scale.z = tief; an(o, n); };
    for (const s of ['left', 'right']) { const f = ort(s + 'Foot'), k = ort(s + 'LowerLeg'), a = f.clone().lerp(k, -.06); a.z += .004; rohr(a, k, [[0, .053], [.10, .050], [.16, .053], [.22, .050], [.4, .055], [.66, .061], [.80, .063]], leder, 1.12, s + 'LowerLeg'); rohr(a, k, [[.70, .066], [.705, .079], [.78, .078], [.90, .072], [.925, .070], [.925, .060]], stulpe, 1.12, s + 'LowerLeg');
      const h = ort(s + 'Hand'), e = ort(s + 'LowerArm'); rohr(e, h, [[.66, .038], [.665, .051], [.80, .053], [.955, .054], [.96, .040]], tuch, 1, s + 'LowerArm'); rohr(e, h, [[.665, .0520], [.700, .0530]], gold, 1, s + 'LowerArm'); }
  }
/** Kühler Blick, auch in der Ruhe. */
  override setze(p: Pose, t: number): void { super.setze(p, t); this.vrm.expressionManager?.setValue('angry', Math.max(.4, p.wut)); }
}
