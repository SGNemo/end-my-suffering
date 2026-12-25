/** Der Kerzenprinz nach dem Drehblatt des Auftraggebers (25.12., alte Kleidung): schwarzer offener Mantel mit Goldkanten und gestickten Dornenranken, breites Revers, große Sternbrosche mit Bernstein, Gürtel mit Rosenschnalle, Weste mit spitzem Saum, wehende Bänder mit Goldspitzen, langes violettes Haar, gerades Breitschwert. Haltungen und Hiebe bleiben in haltung.ts. */
import * as T from 'three';
import { flach, flaeche } from './faenger3d.ts';
import { Held3D, Mantel } from './held3d.ts';
import type { Pose, V, WaffenId } from './haltung.ts';
import { haende, krone, KURZ, type Kurz, type Tracht } from './prinz.ts';
type RGB = [number, number, number]; const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), v = (a: V) => new T.Vector3(...a);
const TUCH: RGB = [32, 30, 42], REVERS: RGB = [54, 50, 72], WESTE: RGB = [20, 18, 27], GOLD: RGB = [218, 164, 80], HOSE: RGB = [23, 21, 31];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Abstand zu einem Linienzug. */
const zug = (x: number, y: number, P: number[][]): number => { let m = 1; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1]!, P[i]!], dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, t = clamp(((x - a[0]!) * dx + (y - a[1]!) * dy) / (dx * dx + dy * dy)); m = Math.min(m, Math.hypot(x - a[0]! - dx * t, y - a[1]! - dy * t)); } return m; };
/** Revers: vom Kragen zur breiten Spitze, mit Kerbe, dann hinunter zur Taille, wo die Mantelkante weiterläuft. */
const REV = [[.052, 1.482], [.104, 1.470], [.112, 1.452], [.146, 1.440], [.062, 1.200], [.056, 1.140]], INNEN = [[.040, 1.500], [.044, 1.380], [.050, 1.140]];
const revX = (y: number) => y > 1.470 ? .104 - (y - 1.470) / .012 * .052 : y > 1.440 ? .146 - (y - 1.440) / .030 * .036 : y > 1.2 ? .062 + (y - 1.2) / .24 * .084 : .056 + (y - 1.14) / .06 * .006, innenX = (y: number) => .050 - .010 * clamp((y - 1.14) / .36);
/** Stickerei auf dem Revers: Stiel mit Dornen. */
const STIEL = [[.128, 1.428], [.108, 1.404], [.096, 1.360], [.080, 1.310], [.066, 1.262]], DORNEN = [[[.108, 1.404], [.088, 1.420], [.070, 1.418]], [[.108, 1.404], [.118, 1.390]], [[.096, 1.360], [.076, 1.374]], [[.096, 1.360], [.104, 1.344]], [[.080, 1.310], [.064, 1.322]]];
const SAUM = [[0, 1.030], [.034, .972], [.080, 1.034]], saumY = (x: number) => x < .034 ? 1.030 - x / .034 * .058 : .972 + (x - .034) * 1.35;
/** Schultermuster in Ruhehaltung von oben: Raute mit Spitzen und Ranken, x entlang des Arms, z quer. */
const SCHULTER = [[[.196, 0], [.222, .017], [.262, 0]], [[.186, .010], [.214, .030], [.238, .022]], [[.214, .030], [.206, .042]], [[.238, .022], [.268, .026], [.292, .012]], [[.262, 0], [.318, 0]], [[.268, .026], [.280, .038]]];
/** Oberteil: Weste mit goldener Mittellinie und spitzem Saum, Revers mit Goldkante und Ranke, Stickerei auf den Schultern. Kanten laufen weich aus, damit sie klein gezeichnet nicht flimmern. */
const jacke = (p: T.Vector3): RGB => { const x = Math.abs(p.x), y = p.y, k = (d: number, b: number) => clamp((b + .0012 - d) / .0024); let f = TUCH;
  if (p.z > -.01 && x < .2 && y < 1.5) { const i = innenX(y), o = revX(y);
    if (x < i) { f = y > saumY(x) ? WESTE : HOSE; if (y > 1.03) f = mix(f, GOLD, .85 * k(x, .0013)); if (y < 1.1) f = mix(f, GOLD, k(zug(x, y, SAUM), .0024)); }
    else if (x < o && y < 1.482) { f = REVERS; f = mix(f, GOLD, .75 * k(zug(x, y, STIEL), .0013)); for (const d of DORNEN) f = mix(f, GOLD, .7 * k(zug(x, y, d), .0010)); }
    f = mix(f, GOLD, Math.max(k(zug(x, y, REV), .0026), .8 * k(zug(x, y, INNEN), .0014))); }
  if (y > 1.34 && x > .150 && x < .33) { f = mix(f, GOLD, k(Math.abs(x - .158), .0024)); const z = Math.abs(p.z + .005); if (y > 1.40) for (const s of SCHULTER) f = mix(f, GOLD, .9 * k(zug(x, z, s), .0014)); }
  return f; };
/** Verlauf längs der Strähnen, dunkel am Ansatz, eine gebrochene Glanzbahn über der Stirn, fahle Spitzen. u: Strähne, v: Ansatz bis Spitze. */
function verlauf(): T.CanvasTexture {
  const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, B = g.createImageData(W, H), r = (n: number) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); };
  const S: [number, RGB][] = [[0, [56, 40, 80]], [.45, [70, 50, 98]], [.75, [92, 68, 126]], [1, [136, 110, 168]]];
  for (let x = 0; x < W; x++) { const a = r(x >> 1), b = r((x >> 2) + 40), s = .86 + .22 * a; for (let y = 0; y < H; y++) { const t = y / (H - 1); let i = 0; while (i < S.length - 2 && t > S[i + 1]![0]) i++; const [t0, f0] = S[i]!, [t1, f1] = S[i + 1]!; let f = mix(f0, f1, (t - t0) / (t1 - t0));
    const mb = .335 + .03 * Math.sin(x * .39), glanz = .42 * clamp(1.6 - Math.abs(t - mb) / (.018 + .022 * a)) * (.55 + .45 * b); f = mix(f, [186, 142, 196], clamp(glanz)); const o = (y * W + x) * 4; for (let q = 0; q < 3; q++) B.data[o + q] = Math.min(255, f[q]! * s); B.data[o + 3] = 255; } }
  g.putImageData(B, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t;
}
/** Eine abstehende Spitze je Seite zum kurzen Haar, wie auf dem Drehblatt. */
const SPITZEN: Kurz = [...KURZ, ...[-1, 1].flatMap(s => ([[.030, [0, 85, 1.0], [s * 74, 56, 1.20], [s * 86, 26, 1.40], [s * 94, 6, 1.72]]] as Kurz))];
/** Lange Strähnen bis zur Hüfte, hinten breit und dicht, dazwischen einzelne feine Haare, die weiter abstehen. */
const LANG: [number, number, number, number][] = [-1, 1].flatMap(s => ([[60, .020, .40, .25], [66, .015, .50, .35], [74, .022, .34, .7], [84, .026, .52, .9], [92, .036, .62, 1.5], [101, .042, .69, 1.9], [110, .048, .75, 2.1], [120, .050, .79, 1.9], [131, .052, .82, 1.5], [143, .054, .84, 1.0], [156, .056, .86, .3], [169, .054, .86, .05], [97, .007, .56, 2.6], [115, .008, .66, 3.0], [127, .006, .52, 3.6], [148, .007, .76, 2.4]] as number[][]).map(([w, b, l, a], i): [number, number, number, number] => [s * (w! + (s > 0 ? 1 : 0)), b!, l! * (1 + s * .02 * (i % 3 - 1)), a!]));
/** Goldstickerei des Mantels als Bild (weiß auf schwarz): Dornenranken über dem Saum, an den vorderen Ecken und am Schlitz hinten wachsen sie hoch, darüber einzelne Blätter. x rundum, y von oben nach unten. */
function stickerei(): T.CanvasTexture {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; let n = 7; const z = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  // Ein Bildpunkt ist waagerecht .70 mm, senkrecht .95 mm: Winkel und Längen in Millimetern
  const X = (mm: number) => mm / .70, Y = (mm: number) => mm / .95, dorn = (x: number, y: number, a: number, l: number, b: number) => { g.beginPath(); g.moveTo(x + X(Math.cos(a + 1.57) * b), y + Y(Math.sin(a + 1.57) * b)); g.lineTo(x + X(Math.cos(a) * l), y + Y(Math.sin(a) * l)); g.lineTo(x - X(Math.cos(a + 1.57) * b), y - Y(Math.sin(a + 1.57) * b)); g.fill(); };
  const ranke = (x: number, y: number, a: number, l: number, b: number, dreh: number, tief: number) => { const N = Math.round(l / 9); let s = z() < .5 ? 1 : -1; for (let i = 0; i < N; i++) { const q = i / N, d = b * (1 - .7 * q), nx = x + X(Math.cos(a) * 9), ny = y + Y(Math.sin(a) * 9); g.lineWidth = d * 1.9; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; if (i % 3 === 1) { s = -s; dorn(x, y, a + s * (.9 + .4 * z()), 15 + 10 * z(), d * .62); } if (tief && i > 1 && i % 5 === 3) ranke(x, y, a + s * (.6 + .4 * z()), l * (.35 + .3 * z()), d * .8, -dreh * 1.4, tief - 1); a += dreh + (z() - .5) * .22; } dorn(x, y, a, 18, b * .3); };
  const boden = H - Y(48);
  for (const s of [-1, 1]) { const U = (u: number) => s < 0 ? u * W : W - u * W, w = (a: number) => s < 0 ? a : Math.PI - a;
    for (const [u, a, l, d] of [[.028, -1.45, 250, .012], [.050, -1.15, 210, -.03], [.085, -1.75, 170, .03], [.115, -1.0, 150, -.05], [.15, -1.5, 120, .04]] as number[][]) ranke(U(u!), boden, w(a!), l!, 7, d! * -s, 2);
    // Liegende Ranke am Saum bis zum Schlitz, dort steigt sie auf
    for (const [u, d] of [[.17, .10], [.27, -.09], [.36, .10]] as number[][]) ranke(U(u!), boden - Y(20), w(-.25), 150, 6, d! * -s, 1); ranke(U(.478), boden, w(-1.7), 270, 7, .02 * -s, 1); ranke(U(.455), boden, w(-2.2), 170, 6, .05 * -s, 1);
    for (let i = 0; i < 16; i++) { const u = .03 + .20 * z(), y = H - Y(210 + 210 * z()), a = z() * 6.28; dorn(U(u), y, a, 13, 4); dorn(U(u), y, a + 3.14, 9, 4); } }
  const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; return t;
}
/** Mantel, der vorn offen steht, mit Stickerei und zwei losen Bändern vom Gürtel. */
class Offen extends Mantel {
  private band: { p: T.Vector3[]; o: T.Vector3[] }[] = []; private bg = new T.BufferGeometry(); private wehen = 0; private uebrig = 0; private static N = 11;
  constructor(F: ConstructorParameters<typeof Mantel>[0]) { super(F, 33, 15); const N = Offen.N, m = this.mesh.material as T.ShaderMaterial, U: number[] = [], I: number[] = []; m.uniforms.stick = { value: stickerei() }; m.fragmentShader = 'uniform sampler2D stick;' + m.fragmentShader;
    for (let b = 0; b < 2; b++) { this.band.push({ p: Array.from({ length: N }, () => new T.Vector3()), o: Array.from({ length: N }, () => new T.Vector3()) }); for (let i = 0; i < N; i++) { U.push(0, i / (N - 1), 1, i / (N - 1)); if (i < N - 1) { const a = (b * N + i) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
    this.bg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 12), 3)); this.bg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); this.bg.setIndex(I); const o = new T.Mesh(this.bg, flach(0x2b2838, 0x15131d, 'c=mix(c,vec3(.80,.59,.28)*(.55+.45*d),step(.87,u.y));', .3)); o.frustumCulled = false; this.mesh.add(o); }
  protected override anker(h: T.Matrix4, s: number, z: number) { const { SP, ZE } = this, k = z / (ZE - 1), w = 159 - 5 * Math.min(1, k * 2.5), a = (-w + 2 * w * s / (SP - 1)) * D, r = (1 + .75 * k) * ([.86, .98][z] ?? 1); return new T.Vector3(Math.sin(a) * .162 * r, .17 - k * this.len, .005 - Math.cos(a) * .128 * r).applyMatrix4(h); }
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
  const st = an(new T.Mesh(new T.CylinderGeometry(.017, .019, .33, 10), M(0x3c1c42, 0x100614))); st.position.y = -.09; for (let i = 0; i < 9; i++) { const r = an(new T.Mesh(new T.TorusGeometry(.0185, .0032, 5, 14), M(0x66356e, 0x180a1c))); r.position.y = .045 - i * .033; r.rotation.set(Math.PI / 2, i % 2 ? .28 : -.28, 0); r.userData.ohneLinie = true; }
  // Parierstange: verdickte Enden, in der Mitte eine Spitze, die auf die Klinge läuft
  const seite: [number, number][] = [[.0, .245], [.014, .165], [.030, .118], [.085, .104], [.120, .114], [.140, .100], [.146, .084], [.132, .070], [.110, .074], [.040, .066], [.018, .052], [.0, .050]]; teil([...seite, ...seite.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])], .034, gold);
  for (const z of [.018, -.018]) { const r = an(new T.Mesh(new T.OctahedronGeometry(.017), M(0xe2b45c, 0x5a3c10))); r.scale.set(.8, 1.3, .4); r.position.set(0, .096, z); r.userData.ohneLinie = true; }
  const kn = an(new T.Mesh(new T.CylinderGeometry(.013, .029, .058, 6), gold)); kn.position.y = -.275; kn.rotation.x = Math.PI; const sp = an(new T.Mesh(new T.ConeGeometry(.029, .020, 6), gold)); sp.position.y = -.313; sp.rotation.x = Math.PI; return g;
}


export class Prinz3D extends Held3D {
  protected override tracht: Tracht = { jacke, hose: () => HOSE, haende, schultern: 1.2, kopf: .93, haar: { licht: 0xffffff, schatten: 0x6f5f96, kurz: SPITZEN, lang: LANG, verlauf }, brauen: 0x1c1026, haut: 0x8d5a86,
    stoff: { aussen: 'vec3(.128,.120,.170)', aussenTief: 'vec3(.056,.050,.090)', innen: 'vec3(.30,.19,.29)', innenTief: 'vec3(.150,.088,.155)', naht: 'c', nahtInnen: 'c', laenge: 1.0, weit: 5.5, weg: 'abs(u.x-.5)<.022*smoothstep(.52,1.,u.y)', futter: 'c=mix(c,vec3(.74,.54,.26)*(.6+.4*d),smoothstep(.014,.009,abs(min(min(u.x,1.-u.x)*3.2,1.-u.y)-.014)));',
      // Goldkante vorn, unten und am Schlitz hinten, darüber die Stickerei; lange Nähte über den Rücken
      muster: `float ex=min(u.x,1.-u.x)*3.2,ek=min(ex,1.-u.y),es=abs(abs(u.x-.5)-.022*smoothstep(.52,1.,u.y)-.006)*3.2;vec3 gold=mix(vec3(.52,.35,.16),vec3(.88,.66,.33),d);
        c*=1.-.45*smoothstep(.0045,.002,abs(abs(u.x-.5)-.20))-.45*smoothstep(.0045,.002,abs(abs(u.x-.5)-.36));
        float g=max(smoothstep(.022,.016,abs(ek-.021)),smoothstep(.013,.008,es)*step(.54,u.y));g=max(g,.92*smoothstep(.25,.6,texture2D(stick,u).r));c=mix(c,gold,g);` } };
  protected override neuerMantel() { return new Offen(this.tracht.stoff); }
  override nimm(w: WaffenId): void { if (w !== 'schwert') return super.nimm(w); this.waffe = w; this.axt.clear(); this.axt.add(breitschwert()); }
  protected override schneide(k: number): T.Vector3 { return new T.Vector3(.040 * Math.min(1, (1 - k) * 5.5), .12 + 1.20 * k, 0); }
  protected override schmuck(kopf: T.Vector3): void {
    const an = (o: T.Object3D, n: string) => { this.scene.add(o); o.traverse(q => { q.frustumCulled = false; }); o.updateMatrixWorld(true); this.welt(n).attach(o); }; this.stiefel(an);
    this.setzeKrone(krone(true), v([kopf.x, kopf.y + .178, kopf.z - .006]));
    const brust = this.welt('upperChest') ? 'upperChest' : 'chest', gold = flach(0xe6b058, 0x7a4c1e, '', .3), tief = flach(0x8a5a26, 0x4a2c10, '', .3), glut = new T.MeshBasicMaterial({ color: 0xffa62e }), kern = new T.MeshBasicMaterial({ color: 0xffe6a8 }), goldrand = 'c=mix(vec3(.84,.62,.31)*(.6+.4*d),c,smoothstep(.030,.052,min(1.-u.y,min(u.x,1.-u.x)*3.)));';
    // Hoher Mantelkragen, offen und nach außen gebogen, darin der enge Stehkragen mit Goldkante
    const kragen = new T.Mesh(flaeche(40, 6, (u, w) => { const a = (-141 + 282 * u) * D, vorn = Math.max(0, -Math.cos(a)), r = .078 + .038 * w ** 1.5 + .020 * vorn * w; return [Math.sin(a) * r * (1.14 + .22 * vorn * w), 1.462 + (.076 + .014 * vorn) * w - .014 * vorn, -.012 - Math.cos(a) * r]; }), flach(0x292637, 0x120f1a, goldrand, .3)); an(kragen, brust);
    const steh = new T.Mesh(flaeche(32, 4, (u, w) => { const a = u * Math.PI * 2; return [Math.sin(a) * (.060 - .004 * w) * 1.05, 1.448 + (.052 - .012 * Math.max(0, Math.cos(a)) ** 8) * w, -.004 + Math.cos(a) * (.060 - .002 * w)]; }), flach(0x1b1824, 0x0d0b13, 'float m=min(u.x,1.-u.x);c=mix(vec3(.84,.62,.31)*(.6+.4*d),c,smoothstep(.06,.10,min(1.-u.y,m*9.)));', .3)); an(steh, brust);
    // Sternbrosche mit glühendem Bernstein, darunter eine lange Spitze
    const zacken = (R: [number, number][], n: number, m: T.Material, d: number, z: number) => { const s = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = R[i % R.length]!; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r[0], Math.cos(a) * r[1]); } s.closePath(); const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m); o.position.z = z; o.userData.ohneLinie = true; return o; };
    const raute = (r: number, z: number, m: T.Material) => { const o = new T.Mesh(new T.OctahedronGeometry(r), m); o.scale.set(.74, 1.12, .5); o.position.z = z; o.userData.ohneLinie = true; return o; }, B = new T.Group(), spitze = new T.Mesh(new T.ConeGeometry(.0085, .072, 4).rotateX(Math.PI), gold); spitze.position.set(0, -.052, .002); spitze.userData.ohneLinie = true;
    B.add(spitze, zacken([[.062, .066], [.017, .018], [.040, .042], [.017, .018]], 16, gold, .006, 0), zacken([[.028, .034], [.021, .023]], 8, tief, .004, .005), raute(.0235, .010, glut), raute(.011, .020, kern)); B.position.set(0, 1.408, this.vorn(1.408) + .005); B.rotation.x = -.12; B.scale.setScalar(1.25); an(B, brust);
    // Gürtel mit Goldkante, Rautenplatten und einer Rose als Schnalle
    const y0 = 1.130, guertel = new T.Mesh(flaeche(48, 3, (u, w) => { const a = u * Math.PI * 2; return [Math.sin(a) * .152, y0 - .019 + .038 * w, .004 + Math.cos(a) * .121]; }), flach(0x2d2836, 0x131019, 'c=mix(vec3(.62,.43,.20)*(.6+.4*d),c,smoothstep(.04,.08,min(u.y,1.-u.y)));', .3)); an(guertel, 'spine');
    const R = new T.Group(); for (const [r, n, m, z, w] of [[.036, 6, gold, 0, 0], [.029, 6, tief, .005, .5], [.026, 5, gold, .007, .2], [.019, 5, tief, .011, .8], [.016, 4, gold, .013, .3], [.008, 4, tief, .017, .9]] as [number, number, T.Material, number, number][]) { const s = new T.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = r * (.84 + .16 * Math.abs(Math.cos(a * n / 2 + w))); s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .005, bevelEnabled: false }), m); o.position.z = z; o.userData.ohneLinie = true; R.add(o); } R.position.set(0, y0, .122); an(R, 'spine');
    for (const s of [-1, 1]) { const o = raute(.021, 0, gold), i = raute(.012, .006, tief); const g = new T.Group(); g.add(o, i); g.position.set(s * .088, y0, .103); g.rotation.y = s * .62; an(g, 'spine'); }
    this.haar.welle = .55;
  }
  /** Hohe Stiefel: der Schaft endet vorn in einer Spitze mit Goldkante und Raute, eine feine Linie läuft hinunter. Ärmelaufschläge weiten sich zum Ellbogen und tragen Ranken. */
  private stiefel(an: (o: T.Object3D, n: string) => void): void {
    const ort = (n: string) => this.welt(n).getWorldPosition(new T.Vector3()), leder = new T.MeshToonMaterial({ color: 0x16141d, side: T.DoubleSide }), gold = flach(0xd29c4c, 0x744a1e, '', .3), goldD = 'vec3 g=vec3(.82,.60,.30)*(.6+.4*d);';
    const rohr = (a: T.Vector3, b: T.Vector3, R: [number, number][], m: T.Material, tief: number, n: string) => { const o = new T.Mesh(new T.LatheGeometry(R.map(([t, r]) => new T.Vector2(r, t * a.distanceTo(b))), 28), m); o.position.copy(a); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.scale.z = tief; an(o, n); };
    for (const s of ['left', 'right']) { const f = ort(s + 'Foot'), k = ort(s + 'LowerLeg'), a = f.clone().lerp(k, -.06); a.z += .004; const l = a.distanceTo(k), dreh = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), k.clone().sub(a).normalize()), n = s + 'LowerLeg', setze = (o: T.Object3D) => { o.position.copy(a); o.quaternion.copy(dreh); an(o, n); };
      rohr(a, k, [[0, .053], [.10, .050], [.16, .053], [.22, .050], [.4, .055], [.66, .061], [.78, .064]], leder, 1.12, n);
      // Rand des Schafts: außen hoch, vorn eine Kerbe, darunter die goldene Kante
      const rand = (w: number) => .86 - .10 * Math.max(0, Math.cos(w)) ** 6 + .015 * Math.abs(Math.sin(w)); setze(new T.Mesh(flaeche(40, 4, (u, w) => { const q = u * Math.PI * 2, r = .064 + .006 * w; return [Math.sin(q) * r, l * (.74 + (rand(q) - .74) * w), Math.cos(q) * r * 1.12]; }), flach(0x24212e, 0x100e16, goldD + 'c=mix(g,c,smoothstep(.10,.17,abs(u.y-.86)));', .3)));
      const e = new T.Mesh(new T.OctahedronGeometry(.013), gold); e.scale.set(.7, 1.5, .35); e.position.set(0, l * .70, .072); e.userData.ohneLinie = true; const g = new T.Group(); g.add(e); setze(g);
      const h = ort(s + 'Hand'), el = ort(s + 'LowerArm'), L = el.distanceTo(h), c = new T.Mesh(flaeche(32, 4, (u, w) => { const q = u * Math.PI * 2, r = .061 - .009 * w; return [Math.sin(q) * r, L * (.66 + .30 * w), Math.cos(q) * r]; }), flach(0x282534, 0x120f19, goldD + 'float z=abs(fract(u.x*6.)-.5),r=min(abs(u.y-.42-z*.5),abs(u.y-.80+z*.6));c=mix(g,c,min(smoothstep(.05,.09,abs(u.y-.10)),max(smoothstep(.025,.05,r),step(.33,z))));', .3)); c.position.copy(el); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), h.clone().sub(el).normalize()); an(c, s + 'LowerArm'); rohr(el, h, [[.66, .038], [.661, .061]], leder, 1, s + 'LowerArm'); }
  }
  /** Kühler Blick, auch in der Ruhe. */
  override setze(p: Pose, t: number): void { super.setze(p, t); this.vrm.expressionManager?.setValue('angry', Math.max(.4, p.wut)); }
}
