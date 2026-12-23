/** Der Rattenfänger: Anime-Boss auf demselben Grundkörper wie der Held (assets/held.glb), aber mit eigenem Haar, Hut, Umhang, Augen und Flöte. */
import { Held3D, type Stoff } from './held3d.ts';
import { augenart, irisAus, malGlanz, malIris } from './auge.ts';
import type { Pose, V } from './haltung.ts';
import * as T from 'three';
const D = Math.PI / 180, v = (a: V) => new T.Vector3(...a);
const LIME = 0xc6ff3a;

const P0: Pose = { x: 0, y: -40, h: [-.04, -.02, 0], hr: [14, -4, -4], cr: [6, -8, 5], kr: [20, 8, 7], fr: [-.15, 0, .10], frr: [-22, 0, 0], fl: [.12, 0, -.06], flr: [34, 0, 0], g: [-.17, 1.19, .27], az: -14, el: 142, ro: 0, l: [.21, .93, .10], lf: 1, sep: .3, er: [-.8, -.7, .1], elb: [.9, 0, -.6], faust: .8, wut: .1 };
/** Haltungen des Rattenfängers: lässig, Flöte spielen, zeigen. */
export const F_POSEN = {
  ruhe: P0,
  spiel: { ...P0, h: [0, -.02, 0], hr: [8, 0, 0], cr: [2, -2, 2], kr: [10, 10, -8], g: [-.24, 1.475, .20], az: 88, el: 3, lf: 0, sep: .2, er: [-.8, -.6, .2], elb: [.8, -.8, .3], fr: [-.12, 0, .12], fl: [.12, 0, -.08] },
  zeig: { ...P0, h: [0, -.05, .04], hr: [-6, 2, 0], cr: [-10, 4, -4], kr: [4, 6, 6], g: [-.34, 1.28, .42], az: -10, el: 10, l: [.24, .92, -.02], fr: [-.16, 0, .22], fl: [.14, 0, -.14] },
} satisfies Record<string, Pose>;

/** Zwei harte Töne nach dem Licht, wie beim Mantel. zusatz: GLSL, das c ändert (u = uv, d = 1 im Licht). */
const flach = (hell: number, dunkel: number, zusatz = '', schwelle = .5) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { L: { value: v([-.52, .62, .58]).normalize() }, a: { value: new T.Color(hell).convertLinearToSRGB() }, b: { value: new T.Color(dunkel).convertLinearToSRGB() } },
  vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 n;varying vec2 u;uniform vec3 L,a,b;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=step(${schwelle.toFixed(2)},dot(N,L));vec3 c=mix(b,a,d);${zusatz}gl_FragColor=vec4(c,1.);}` });

/** Seine Augen, für die Figur und für die gemalte Großaufnahme: Ringe wie Schallwellen, müde und spöttisch. */
export const F_AUGEN = augenart({ iris: irisAus('#b4f01e', '#0f5a3c'), pupille: 'ringe', form: { hoch: .80, schraeg: .42, wimpern: 1.1, braue: .75 }, haut: { licht: '#f3d9d2', schatten: '#5b4c78', tief: '#241c3c', glut: '#b4f01e' }, haar: { dunkel: '#6a6c92', bahn: '#c9cbe0', hell: '#ffffff', kante: '#15121f' }, frisur: 'straehnen', licht: ['#ffffff', '#d8ff6a', '#6fc21a'] });

/** Iris als Textur fürs Modell: zwei Augen nebeneinander. */
function irisbild(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d')!, R = 214;
  for (const [x, y] of [[522, 484], [1526, 484]] as const) { g.save(); g.translate(x, y); g.scale(.96, 1); malIris(g, R, 'alles', F_AUGEN); malGlanz(g, R, F_AUGEN); g.restore(); }
  return c;
}

export class Faenger3D extends Held3D {
  protected override stoff: Stoff = { aussen: 'vec3(.17,.175,.21)', aussenTief: 'vec3(.055,.055,.085)', innen: 'vec3(.74,.95,.20)', innenTief: 'vec3(.30,.46,.10)', naht: 'vec3(.80,1.,.25)',
    muster: 'vec2 z=vec2(u.x*17.,u.y*8.5);vec2 q=abs(fract(z)-.5);float rt=step(q.x+q.y,.36)*smoothstep(.52,.56,u.y+.10*sin(u.x*23.));c=mix(c,mix(vec3(.38,.52,.14),vec3(.80,1.,.25),d),rt*step(u.y,.93));' };
  private haar?: Haar;
  override nimm(): void { this.axt.clear(); this.axt.add(floete()); }
  protected override stacheln(k: T.Vector3): void {
    this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; for (const q of [m.material].flat()) { const M = q as unknown as { name: string; color: T.Color; shadeColorFactor?: T.Color; map?: T.Texture; emissiveMap?: T.Texture; shadeMultiplyTexture?: T.Texture; shadingShiftFactor: number }; if (!M.shadeColorFactor) continue;
      if (/HAIR/.test(M.name)) { M.color.set(0xf1eee6); M.shadeColorFactor.set(0x8d8fb4); M.shadingShiftFactor = -.42; }
      else if (/Iris/.test(M.name)) { const t = new T.CanvasTexture(irisbild()), alt = M.map!; t.flipY = alt.flipY; t.colorSpace = alt.colorSpace; t.channel = alt.channel; t.anisotropy = 8; M.map = M.emissiveMap = M.shadeMultiplyTexture = t; }
      else if (/SKIN/.test(M.name)) { M.color.set(0xfff0ea); M.shadeColorFactor.set(0x8b7bb0); }
      else if (/CLOTH/.test(M.name)) { M.color.setRGB(1.5, 1.5, 1.6); M.shadeColorFactor.setRGB(.44, .45, .60); M.map = M.shadeMultiplyTexture = stoffbild(M.map!); }
      else if (/Eyeline|Eyelash|Brow/.test(M.name)) { M.color.set(0x2a2433); M.shadeColorFactor.set(0x2a2433); } } });
    this.root.updateMatrixWorld(true); const kopf = this.vrm.humanoid.getRawBoneNode('head')!, brust = (this.vrm.humanoid.getRawBoneNode('upperChest') ?? this.vrm.humanoid.getRawBoneNode('chest'))!;
    const an = (b: T.Object3D, o: T.Object3D) => { o.traverse(q => { q.frustumCulled = false; }); this.scene.add(o); o.updateMatrixWorld(true); b.attach(o); };
    const h = hut(); h.position.set(k.x, k.y + .165, k.z - .012); h.rotation.set(-9 * D, 0, -9 * D, 'YXZ'); an(kopf, h);
    const hals = this.vrm.humanoid.getRawBoneNode('neck')!.getWorldPosition(new T.Vector3()), kr = kragen(); kr.position.copy(hals); an(brust, kr);
    // Raute unter dem Auge, sein Zeichen
    const z = new T.Mesh(new T.ShapeGeometry(new T.Shape([[0, .017], [.0065, 0], [0, -.024], [-.0065, 0]].map(([x, y]) => new T.Vector2(x, y)))), new T.MeshBasicMaterial({ color: 0x9fe01c, side: T.DoubleSide })); z.position.set(k.x + .036, k.y + .017, k.z + .097); z.rotation.set(0, .42, 0); an(kopf, z);
    this.haar = new Haar(kopf, k); this.scene.add(this.haar.mesh); kopf.scale.setScalar(.95);
  }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); const s = this.mantel.gurt.getObjectByName('schnalle') as T.Mesh; s.material = new T.MeshToonMaterial({ color: LIME, emissive: 0x3a5a00 }); }
  override setze(p: Pose, t: number): void { super.setze(p, t); this.vrm.expressionManager?.setValue('fun', .55); }
  override schritt(dt: number, wind = 0): void { super.schritt(dt, wind); this.haar?.schritt(this, dt, wind); }
}

/** Jacke ohne Blau: grau, und was beim Helden golden ist, wird limettengelb. */
function stoffbild(t: T.Texture): T.Texture {
  const i = t.image as HTMLImageElement, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); const B = g.getImageData(0, 0, c.width, c.height), d = B.data;
  for (let k = 0; k < d.length; k += 4) { const R = d[k]!, G = d[k + 1]!, b = d[k + 2]!, l = (R + G + b) / 3, gold = R - b > 40; d[k] = gold ? l * .85 : l; d[k + 1] = gold ? l * 1.15 : l; d[k + 2] = gold ? l * .2 : l * 1.12; }
  g.putImageData(B, 0, 0); const n = new T.CanvasTexture(c); n.flipY = t.flipY; n.colorSpace = t.colorSpace; n.channel = t.channel; n.wrapS = t.wrapS; n.wrapT = t.wrapT; return n;
}

/** Langes Haar: jede Strähne ist eine Kette aus Punkten mit Schwerkraft und Wind, gezeichnet als flaches, spitzes Band. */
const GL = 13;
class Haar {
  mesh: T.Mesh; private geo = new T.BufferGeometry(); private S: { a: T.Vector3; l: number; b: number; p: T.Vector3[]; o: T.Vector3[] }[] = []; private init = false; private alt = new T.Vector3(); private t = 0; private rest = 0;
  private kopf: T.Object3D;
  constructor(kopf: T.Object3D, k: T.Vector3) {
    this.kopf = kopf;
    kopf.updateWorldMatrix(true, false); const add = (s: number, h: number, r: number, l: number, b: number) => { const a = kopf.worldToLocal(v([k.x + Math.sin(s * D) * r, k.y + h, k.z - .012 + Math.cos(s * D) * r * 1.05])); this.S.push({ a, l, b, p: Array.from({ length: GL }, () => new T.Vector3()), o: Array.from({ length: GL }, () => new T.Vector3()) }); };
    for (let i = 0; i < 11; i++) { const s = 180 + (i - 5) * 16; add(s, .05 + .02 * (i % 2), .092, .74 + .10 * Math.sin(i * 2.7) - .02 * Math.abs(i - 5), .050); }
    for (let i = 0; i < 5; i++) add(180 + (i - 2) * 24, .03, .075, .86 + .05 * Math.sin(i * 5), .048);
    for (const s of [-1, 1]) { add(s * 88, .06, .098, .27, .026); add(s * 76, .07, .102, .20, .018); }
    const n = this.S.length, ix: number[] = [], uv: number[] = []; for (let s = 0; s < n; s++) for (let z = 0; z < GL; z++) for (let q = 0; q < 4; q++) { uv.push(q / 4, z / (GL - 1)); if (z < GL - 1) { const A = (s * GL + z) * 4 + q, B = (s * GL + z) * 4 + (q + 1) % 4; ix.push(A, B, A + 4, B, B + 4, A + 4); } }
    this.geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * GL * 12), 3)); this.geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); this.geo.setIndex(ix); this.mesh = new T.Mesh(this.geo, flach(0xf1eee6, 0x8d8fb4, 'c=mix(c,vec3(.72,.90,.42)*(.62+.38*d),smoothstep(.72,1.,u.y)*.75);', .38)); this.mesh.frustumCulled = false;
  }
  schritt(H: Held3D, dt: number, wind: number): void {
    this.kopf.updateWorldMatrix(true, false); const w0 = H.root.position, m = w0.clone().sub(this.alt); this.alt.copy(w0); const K = this.kopf.getWorldPosition(new T.Vector3()), hin = v([0, 0, -1]).applyQuaternion(H.root.quaternion);
    const hals = H.welt('neck').getWorldPosition(new T.Vector3()), huf = H.welt('hips').getWorldPosition(new T.Vector3()), ab = new T.Vector3(), q = new T.Vector3();
    const raus = (p: T.Vector3, a: T.Vector3, b: T.Vector3, r: number) => { ab.copy(b).sub(a); const u = Math.min(1, Math.max(0, q.copy(p).sub(a).dot(ab) / ab.lengthSq())); q.copy(a).addScaledVector(ab, u); const d = p.distanceTo(q); if (d < r) p.sub(q).multiplyScalar(r / Math.max(d, 1e-3)).add(q); };
    for (const s of this.S) { const W = this.kopf.localToWorld(s.a.clone()); if (!this.init) for (let i = 0; i < GL; i++) { s.p[i]!.copy(W).addScaledVector(hin, .05 * Math.sin(i / GL * 1.5)).y -= i / (GL - 1) * s.l; s.o[i]!.copy(s.p[i]!); } else for (let i = 0; i < GL; i++) { s.p[i]!.addScaledVector(m, .9); s.o[i]!.addScaledVector(m, .9); } } this.init = true;
    this.rest += Math.min(dt, .1); const h = 1 / 120; while (this.rest >= h) { this.rest -= h; this.t += h; this.S.forEach((s, j) => { const W = this.kopf.localToWorld(s.a.clone()), d = s.l / (GL - 1), hinaus = W.clone().sub(K).setY(0).normalize();
      for (let i = 0; i < GL; i++) { const p = s.p[i]!, o = s.o[i]!; if (i < 2) { p.copy(W).addScaledVector(hinaus, .012 * i).y -= i * d; o.copy(p); continue; } const b = Math.sin(this.t * 1.9 + j * .8 - i * .45) * .5 + 1; q.copy(p).sub(o).multiplyScalar(.978).clampLength(0, .012); o.copy(p); p.add(q); p.y -= 7 * h * h; p.x += wind * .55 * b * (i / GL) * h * h; }
      for (let k = 0; k < 4; k++) for (let i = 2; i < GL; i++) { const A = s.p[i - 1]!, B = s.p[i]!; raus(B, hals, huf, j < 16 ? .150 : .125); { const tief = B.clone().sub(K).dot(hin), unter = Math.min(1, Math.max(0, (K.y - .02 - B.y) / .10)); if (j < 16) { const T0 = .06 + .125 * unter; if (tief < T0) B.addScaledVector(hin, (T0 - tief) * .5); } } if (i > 2) { const C = s.p[i - 2]!; ab.copy(B).sub(C); const e = ab.length() || 1e-5; if (e < 1.9 * d) B.addScaledVector(ab, (1.9 * d - e) / e * .6); } ab.copy(B).sub(A); const l = ab.length() || 1e-5; B.addScaledVector(ab, -(l - d) / l); } }); }
    const P = this.geo.getAttribute('position') as T.BufferAttribute; let n = 0; const z = new T.Vector3(), se = new T.Vector3(), di = new T.Vector3(), c = new T.Vector3(); for (const s of this.S) { let Q = s.p.map(p => p.clone()); for (let k = 0; k < 5; k++) Q = Q.map((p, i) => i && i < GL - 1 ? p.clone().multiplyScalar(.5).addScaledVector(Q[i - 1]!, .25).addScaledVector(Q[i + 1]!, .25) : p); for (let i = 0; i < GL; i++) { const p = Q[i]!, t = i / (GL - 1); z.copy(Q[Math.min(GL - 1, i + 1)]!).sub(Q[Math.max(0, i - 1)]!).normalize(); c.copy(p).sub(K).setY(0).normalize(); se.copy(z).cross(c).normalize(); di.copy(se).cross(z).normalize(); const b = s.b * Math.pow(1 - t, .6) * (.65 + .55 * Math.min(1, t * 3)), e = b * .32; for (const [x, y] of [[-1, 0], [0, 1], [1, 0], [0, -1]] as const) { P.setXYZ(n++, p.x + se.x * x * b + di.x * y * e, p.y + se.y * x * b + di.y * y * e, p.z + se.z * x * b + di.z * y * e); } } }
    P.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

/** Fläche aus Ringen: f(Winkel 0..1, Höhe 0..1) liefert den Ort. */
const flaeche = (n: number, m: number, f: (u: number, w: number) => V) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { P.push(...f(i / n, j / m)); U.push(i / n, j / m); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
/** Breitkrempiger Reisehut mit geknickter Spitze, Band und langer Feder. */
function hut(): T.Group {
  const G = new T.Group(), TAU = Math.PI * 2, stoff = () => flach(0x34353f, 0x101019);
  G.add(new T.Mesh(flaeche(48, 8, (u, w) => { const a = u * TAU, r = .112 + (.17 + .035 * Math.sin(a * 2 + .7)) * w, s = Math.sin(a), c = Math.cos(a); return [s * r, .012 * w + (.05 * s * s - .035 * Math.max(0, c)) * w * w + .008 * Math.sin(a * 5) * w, c * r * 1.06]; }), flach(0x34353f, 0x101019, 'c=mix(vec3(.80,1.,.25)*(.5+.5*d),c,smoothstep(.02,.03,abs(u.y-.93)));')));
  G.add(new T.Mesh(flaeche(32, 14, (u, w) => { const a = u * TAU, r = (.120 * (1 - w) ** .75 + .004) * (1 + .05 * Math.sin(a * 3 + w * 5)), k = Math.max(0, w - .45) / .55; return [Math.sin(a) * r + .13 * k * k, .26 * w - .10 * k * k, Math.cos(a) * r * 1.06 - .12 * w * w]; }), stoff()));
  G.add(new T.Mesh(flaeche(32, 1, (u, w) => { const a = u * TAU, r = .124 - .008 * w; return [Math.sin(a) * r, .006 + .036 * w, Math.cos(a) * r * 1.06 - .002]; }), flach(LIME, 0x5d8a1c)));
  const F = (l: number, b: number, n: number, z: number) => { const m = new T.Mesh(flaeche(2, 22, (u, w) => { const x = .112 + .05 * w, y = .03 + l * .42 * Math.sin(w * 2.1), Z = z - l * .95 * w, q = b * Math.sin(Math.PI * Math.min(1, w * .92 + .06)) ** .7 * (1 + .14 * Math.sin(w * 44)) * (u - .5) * 2; return [x + .25 * Math.abs(q), y + q * .8, Z + q * .45 * n]; }), flach(0xf6ffd8, 0xa8c85a, 'c=mix(c,vec3(.30,.44,.10),smoothstep(.03,.0,abs(u.x-.5))*.9);', .2)); G.add(m); }; F(.40, .034, 1, -.01); F(.28, .024, 1, .02);
  return G;
}
/** Hochgestellter Kragen und kurzer Schulterumhang. */
function kragen(): T.Group {
  const G = new T.Group(), a0 = (u: number) => (22 + 316 * u) * D;
  G.add(new T.Mesh(flaeche(30, 6, (u, w) => { const a = a0(u), h = Math.sin(u * Math.PI) ** .5, r = .085 + .062 * w; return [Math.sin(a) * r * 1.08, -.05 + (.07 + .085 * h) * w, Math.cos(a) * r - .012]; }), flach(0x3a3b46, 0x13131d, 'if(!gl_FrontFacing)c=mix(vec3(.30,.46,.10),vec3(.74,.95,.20),d);c=mix(vec3(.80,1.,.25),c,smoothstep(.02,.05,abs(u.y-.95)));')));
  G.add(new T.Mesh(flaeche(40, 9, (u, w) => { const a = a0(u), s = Math.sin(a), c = Math.cos(a), r = .085 + .165 * Math.sin(Math.min(1, w * 1.15) * 1.57); return [s * r * 1.02, .0 - .045 * w - .23 * w * w * w, c * r * (.74 - .1 * w) - .015]; }), flach(0x3a3b46, 0x13131d, 'float za=abs(fract(u.x*11.)-.5)*2.;if(u.y>.80+.2*za)discard;c=mix(vec3(.80,1.,.25)*(.45+.55*d),c,smoothstep(.0,.035,.80+.2*za-u.y-.02));')));
  const s = new T.Mesh(new T.OctahedronGeometry(.02), flach(0xf4ffc0, LIME)); s.position.set(0, -.05, .10); s.scale.set(1, 1.35, .6); G.add(s); return G;
}
/** Lange Knochenflöte, y entlang des Rohrs (0 = rechte Hand). */
function floete(): T.Group {
  const G = new T.Group(), rohr = (r0: number, r1: number, y0: number, y1: number, m: T.Material) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r0, y1 - y0, 14), m); o.position.y = (y0 + y1) / 2; G.add(o); };
  rohr(.017, .015, -.30, .74, flach(0xf3ecd8, 0x9a8fa8)); for (const y of [-.29, -.16, .30, .62, .735]) rohr(.022, .022, y - .012, y + .012, flach(0x2a2a36, 0x0d0d16)); rohr(.017, .030, .74, .80, flach(0xf3ecd8, 0x9a8fa8));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(.0085, 8, 6), new T.MeshBasicMaterial({ color: LIME })); o.position.set(.0, -.10 + .062 * i, s * .0145); G.add(o); }
  return G;
}
