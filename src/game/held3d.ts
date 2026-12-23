/** Der Held als 3D-Anime-Figur: lädt das Modell, formt es um, stellt es in eine Haltung und zeichnet es in eine eigene Leinwand. */
import { BLICK, MITTE, PPM, WAFFEN, klinge, type Pose, type V, type WaffenId } from './haltung.ts';
import { iris } from './auge.ts';
import type { Szene } from './haltung.ts';
import { Tusche, bogen, schraffur } from './tusche.ts';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, type VRM } from '@pixiv/three-vrm';
const D = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const v = (a: V) => new T.Vector3(...a), eul = (a: V) => new T.Quaternion().setFromEuler(new T.Euler(a[1] * D, a[0] * D, a[2] * D, 'YXZ'));
const basis = (d: T.Vector3, p: T.Vector3) => { const x = d.clone().normalize(), y = p.clone().addScaledVector(x, -p.dot(x)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); };
const aus = (d: T.Vector3, p: T.Vector3, d0: V, p0: V) => basis(d, p).multiply(basis(v(d0), v(p0)).invert());

export class Held3D {
  scene = new T.Scene(); root = new T.Group(); vrm!: VRM; cam: T.OrthographicCamera | T.PerspectiveCamera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); r: T.WebGLRenderer; axt = new T.Group(); mantel!: Mantel;
  private W = new Map<string, T.Quaternion>(); private X = new Map<string, T.Vector3>(); licht = new T.DirectionalLight(0xffffff, 3);
  leinwand: HTMLCanvasElement; private basis = new T.Vector3(); private w = 0; private hh = 0; get boden() { return this.basis.y; }
  constructor(c = document.createElement('canvas')) { this.leinwand = c; this.r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.setClearColor(0, 0); this.licht.position.set(-1.9, 2.4, 1.7); this.scene.add(this.licht, new T.AmbientLight(0xb9b4ff, .55), this.root); }
  async lade(buf: ArrayBuffer) {
    const l = new GLTFLoader(); l.register(p => new VRMLoaderPlugin(p)); l.register(p => { p.textureLoader = new T.TextureLoader(); return { name: 'bilder' }; }); // Bilder als <img> laden: Im Demo-Link ist fetch gesperrt, sonst bleibt der Held weiß.
    const g = await l.parseAsync(buf, ''); this.vrm = g.userData.vrm; const s = this.vrm.scene; s.rotation.y = Math.PI; this.root.add(s); s.traverse(o => { o.frustumCulled = false; });
    this.form(); this.root.add(this.axt); this.nimm(this.waffe); this.mantel = new Mantel(this.stoff); this.scene.add(this.mantel.mesh, this.mantel.innen, this.mantel.rand, this.mantel.gurt);
  }
  /** Farben des Mantels, andere Figuren überschreiben sie. */ protected stoff: Stoff = STOFF;
  waffe: WaffenId = 'schwert'; nimm(w: WaffenId): void { this.waffe = w; this.axt.clear(); this.axt.add(w === 'axt' ? axt() : schwert()); }
  /** Macht aus dem Grundmodell unsere Figur: schmale Ärmel und Hose, stachliges Haar, glühende Augen. */
  protected form() {
    const s = this.vrm.scene; s.updateMatrixWorld(true); const roh = (n: string) => this.vrm.humanoid.getRawBoneNode(n as 'hips')!.getWorldPosition(new T.Vector3());
    const ax: [T.Vector3, T.Vector3, number][] = []; for (const q of ['left', 'right']) { ax.push([roh(q + 'UpperArm'), roh(q + 'Hand'), .74], [roh(q + 'UpperLeg').setY(1), roh(q + 'Foot').setY(0), .86]); }
    const kopf = roh('head'), fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
    s.traverse(o => { const m = o as T.SkinnedMesh; if (!m.isMesh) return; const mt = (Array.isArray(m.material) ? m.material : [m.material]) as (T.Material & Record<string, unknown>)[], nm = mt[0].name, P = m.geometry.getAttribute('position') as T.BufferAttribute;
      const ix = m.geometry.index!, ids = new Set<number>(); for (let i = 0; i < ix.count; i++) ids.add(ix.getX(i)); const mm = m.matrixWorld, inv = mm.clone().invert(), done = (this.done.get(P) ?? this.done.set(P, new Set()).get(P)!);
      for (const i of ids) { if (done.has(i)) continue; p.fromBufferAttribute(P, i).applyMatrix4(mm);
        if (/Tops|Bottoms/.test(nm)) { done.add(i); for (const [A, B, f] of ax) { const arm = f < .8; if (/Tops/.test(nm) !== arm) continue; if (arm ? Math.abs(p.x) < Math.abs(A.x) + .02 || Math.sign(p.x) !== Math.sign(A.x) : Math.sign(p.x) !== Math.sign(A.x)) continue; a.copy(B).sub(A); const u = p.clone().sub(A).dot(a) / a.lengthSq(), c = A.clone().addScaledVector(a, u), k = arm ? clamp((Math.abs(p.x) - Math.abs(A.x) - .02) / .12) : clamp((.8 - p.y) / .3), F = 1 - (1 - f) * k; p.sub(c).multiplyScalar(F).add(c); } 
          if (/Tops/.test(nm) && Math.abs(p.x) < .2 && p.y < 1.3) { const k = clamp((1.3 - p.y) / .2); p.x *= 1 - .1 * k; p.z *= 1 - .06 * k; } }
        else if (/HAIR/.test(nm)) { done.add(i); b.copy(p).sub(kopf); b.y -= .1; const L = b.length(), k = clamp((L - .1) / .1); const st = Math.sin(Math.atan2(b.x, b.z) * 9) * .5 + .5; p.addScaledVector(b.normalize(), k * .03 * st); p.y += k * .014; }
        else continue; p.applyMatrix4(inv); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true;
      for (const q of mt) { const M = q as unknown as { shadeColorFactor?: T.Color; parametricRimColorFactor?: T.Color; parametricRimFresnelPowerFactor?: number; parametricRimLiftFactor?: number; rimLightingMixFactor?: number; shadingToonyFactor?: number; shadingShiftFactor?: number; emissive?: T.Color; emissiveMap?: T.Texture; map?: T.Texture; outlineColorFactor?: T.Color; outlineWidthFactor?: number; name: string };
        if (!M.shadeColorFactor) continue; const haut = /SKIN/.test(M.name), haar = /HAIR/.test(M.name); M.shadingToonyFactor = .96; M.shadingShiftFactor = haut ? .02 : -.02; if (/_EYE|FaceMouth|Brow|Eyel/.test(M.name)) { M.shadeColorFactor.set(0xffffff); const C = (M as unknown as { color: T.Color }).color; if (/Iris/.test(M.name)) { const alt = M.map!, t = new T.CanvasTexture(iris()); t.flipY = alt.flipY; t.colorSpace = alt.colorSpace; t.channel = alt.channel; t.anisotropy = 8; M.map = t; (M as unknown as { shadeMultiplyTexture: T.Texture }).shadeMultiplyTexture = t; C.set(0); M.shadeColorFactor.set(0); M.emissive!.set(0xffffff); M.emissiveMap = t; } else if (/Highlight/.test(M.name)) (M as unknown as T.Material).visible = false; else if (/Eyeline|Eyelash|Brow/.test(M.name)) { C.set(0x3a2030); M.shadeColorFactor.set(0x3a2030); } else if (/EyeWhite/.test(M.name)) { C.set(0xd8cdea); M.shadeColorFactor.set(0xb79fd0); } continue; }
        const F = M as unknown as { color: T.Color; shadeMultiplyTexture: T.Texture | null; matcapTexture: T.Texture | null }; M.shadingToonyFactor = 1; F.matcapTexture = null; if (haut) M.shadeColorFactor.set(0x9a62a8); if (haar) { M.map = undefined; F.shadeMultiplyTexture = null; F.color.set(0x5230b4); M.shadeColorFactor.set(0x200f54); M.shadingShiftFactor = -.56; } if (/CLOTH/.test(M.name)) { F.color.setRGB(2.3, 2.1, 2.5); M.shadeColorFactor.setRGB(.52, .42, .92); M.shadingShiftFactor = -.52; } M.parametricRimColorFactor!.set(0); M.parametricRimLiftFactor = 0; M.rimLightingMixFactor = 0; M.outlineColorFactor?.set(0x080414); } });
    this.stacheln(kopf);
  }
  private done = new Map<T.BufferAttribute, Set<number>>();
  /** Zusätzliche Haarstacheln, nach hinten und oben gerissen. */
  protected stacheln(k: T.Vector3) {
    let hm: T.Material | undefined; this.vrm.scene.traverse(o => { const m = o as T.Mesh; if (m.isMesh) for (const q of [m.material].flat()) if (/HAIR/.test(q.name) && !/Outline/.test(q.name)) hm ??= q as T.Material; }); if (!hm) return;
    const pos: number[] = [], uv: number[] = [], ix: number[] = []; const N = 7, Q = 5;
    // [Seite, Höhe, Länge, Breite, Neigung]: Winkel um den Kopf (0 = vorn), Winkel nach oben
    const dorn: V[] = [], extra: number[] = []; const add = (s: number, o: number, l: number, w: number, n: number) => { dorn.push([s, o, l]); extra.push(w, n); };
    for (const s of [-1, 1]) { add(s * 168, -6, .13, .04, .9); add(s * 146, 14, .13, .042, .75); add(s * 124, -4, .11, .036, .8); add(s * 118, 30, .1, .036, .6); add(s * 152, 40, .12, .042, .5); add(s * 100, 52, .075, .03, .4); add(s * 160, 66, .09, .038, .3); } add(180, 28, .15, .046, .7); add(180, 54, .12, .044, .4); add(150, 82, .08, .036, .2); add(-60, 74, .06, .03, .1);
    dorn.forEach(([s, o, l], i) => { const w = extra[i * 2], n = extra[i * 2 + 1], ri = v([Math.sin(s * D) * Math.cos(o * D), Math.sin(o * D), Math.cos(s * D) * Math.cos(o * D)]), c = v([k.x, k.y + .115, k.z - .005]).addScaledVector(ri, .07), up = Math.abs(ri.y) > .9 ? v([0, 0, 1]) : v([0, 1, 0]), se = up.clone().cross(ri).normalize(), hb = ri.clone().cross(se), b0 = pos.length / 3;
      for (let z = 0; z <= N; z++) { const t = z / N, m = c.clone().addScaledVector(ri, t * l).add(v([0, -n * .07 * t * t, -.055 * t * t])), r = w * Math.pow(1 - t, .75) * (t < .15 ? .85 + t : 1); for (let q = 0; q < Q; q++) { const a = q / Q * Math.PI * 2; const x = m.clone().addScaledVector(se, Math.cos(a) * r).addScaledVector(hb, Math.sin(a) * r * .5); pos.push(x.x, x.y, x.z); uv.push(.05 + .4 * (q % 2), .35 + .6 * t); if (z < N) { const A = b0 + z * Q + q, B = b0 + z * Q + (q + 1) % Q; ix.push(A, B, A + Q, B, B + Q, A + Q); } } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, hm); m.frustumCulled = false; this.root.updateMatrixWorld(true); this.scene.add(m); this.vrm.humanoid.getRawBoneNode('head')!.attach(m);
  }
  bone(n: string) { return this.vrm.humanoid.getNormalizedBoneNode(n as 'hips'); }
  /** Setzt die Weltdrehung eines Knochens (Figurraum) und merkt sich, wo er sitzt. */
  private set(n: string, q: T.Quaternion, par?: string) {
    const b = this.bone(n); if (!b) return; const pq = par ? this.W.get(par)! : new T.Quaternion(), l = pq.clone().invert().multiply(q); b.quaternion.set(-l.x, l.y, -l.z, l.w); this.W.set(n, q.clone());
    if (par) this.X.set(n, new T.Vector3(-b.position.x, b.position.y, -b.position.z).applyQuaternion(pq).add(this.X.get(par)!));
  }
  private ort(n: string, par: string) { const b = this.bone(n)!; return new T.Vector3(-b.position.x, b.position.y, -b.position.z).applyQuaternion(this.W.get(par)!).add(this.X.get(par)!); }
  private glied(a: string, b: string, c: string, par: string, ziel: T.Vector3, pol: T.Vector3, d0: V, p0: V) {
    const S = this.ort(a, par), la = this.bone(b)!.position.length(), lb = this.bone(c)!.position.length(), d = ziel.clone().sub(S), L = clamp(d.length(), .05, (la + lb) * .998); d.normalize(); const x = (la * la - lb * lb + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, la * la - x * x)), p = pol.clone().addScaledVector(d, -pol.dot(d)).normalize(), E = S.clone().addScaledVector(d, x).addScaledVector(p, hh), Z = S.clone().addScaledVector(d, L);
    this.set(a, aus(E.clone().sub(S), p, d0, p0), par); this.set(b, aus(Z.clone().sub(E), p, d0, p0), a);
  }
  setze(p: Pose, t: number) {
    this.root.rotation.set(p.x * D, p.y * D, 0, 'YXZ'); const u = p.x * D; this.root.position.copy(this.basis).add(v([0, MITTE - MITTE * Math.cos(u), -MITTE * Math.sin(u)]).applyAxisAngle(v([0, 1, 0]), p.y * D));
    const hip = this.bone('hips')!, atem = Math.sin(t * 1.9), H = eul(p.hr), C = eul([p.cr[0], p.cr[1] - atem * .8, p.cr[2]]), mid = H.clone().slerp(C, .5);
    this.hy ??= hip.position.y; const hy = this.hy, hp = new T.Vector3(p.h[0], hy + p.h[1] - .003 * atem, p.h[2]); hip.position.set(-hp.x, hp.y, -hp.z); this.X.set('hips', hp); this.set('hips', H);
    this.set('spine', mid, 'hips'); this.set('chest', C, 'spine'); const top = this.bone('upperChest') ? (this.set('upperChest', C, 'chest'), 'upperChest') : 'chest'; const K = eul(p.kr);
    this.set('neck', C.clone().slerp(K, .5), top); this.set('head', K, 'neck');
    const foot = (s: 'left' | 'right', f: V, r: V) => { const Q = eul(r), k = new T.Vector3(f[0], f[1] + .095, f[2]), kn = v([0, 0, 1]).applyQuaternion(eul([r[0] * .85 + p.hr[0] * .15, 0, 0])); this.glied(s + 'UpperLeg', s + 'LowerLeg', s + 'Foot', 'hips', k, kn, [0, -1, 0], [0, 0, 1]); this.set(s + 'Foot', Q, s + 'LowerLeg'); };
    foot('right', p.fr, p.frr); foot('left', p.fl, p.flr);
    const ce = Math.cos(p.el * D), se = Math.sin(p.el * D), ca = Math.cos(p.az * D), sa = Math.sin(p.az * D), s = v([sa * ce, se, ca * ce]), bl = v([sa * se, -ce, ca * se]).applyAxisAngle(s, p.ro * D), g = v(p.g).add(v([0, -.004 * atem, 0]));
    this.axt.position.copy(g); this.axt.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(bl, s, bl.clone().cross(s)));
    this.set('rightShoulder', eul([p.cr[0], p.cr[1], p.cr[2] - 2]), top); this.set('leftShoulder', eul([p.cr[0], p.cr[1], p.cr[2] + 2]), top);
    const griff = (sd: 'left' | 'right', ziel: T.Vector3, ach: T.Vector3, pol: V) => { const x0: V = sd === 'left' ? [1, 0, 0] : [-1, 0, 0], arm = ziel.clone().sub(this.ort(sd + 'UpperArm', sd + 'Shoulder')); let w = ziel; let Q = aus(ach, arm, [0, 0, 1], x0);
      for (let i = 0; i < 6; i++) { w = ziel.clone().sub(v([x0[0] * .085, -.028, 0]).applyQuaternion(Q)); this.glied(sd + 'UpperArm', sd + 'LowerArm', sd + 'Hand', sd + 'Shoulder', w, v(pol), x0, [0, 0, -1]); Q = aus(ach, v(x0).applyQuaternion(this.W.get(sd + 'LowerArm')!), [0, 0, 1], x0); }
      this.set(sd + 'Hand', Q, sd + 'LowerArm'); this.finger(sd, 1); return v([x0[0] * .085, -.028, 0]).applyQuaternion(Q).add(this.X.get(sd + 'Hand')!); };
    g.copy(griff('right', g, s, p.er)); this.axt.position.copy(g);
    if (p.lf < .5) { const S = this.ort('leftUpperArm', 'leftShoulder'); let q = p.sep; while (q > -.2 && g.clone().addScaledVector(s, q).distanceTo(S) > .53) q -= .01; if (q < .1 && q > -.2 + .011) q = Math.min(q, -.1); griff('left', g.clone().addScaledVector(s, q), s, p.elb); }
    else { this.glied('leftUpperArm', 'leftLowerArm', 'leftHand', 'leftShoulder', v(p.l), v(p.elb), [1, 0, 0], [0, 0, -1]); this.set('leftHand', this.W.get('leftLowerArm')!, 'leftLowerArm'); this.finger('left', p.faust); }
    this.vrm.expressionManager?.setValue('angry', p.wut);
  }
  private hy?: number;
  private finger(s: 'left' | 'right', k: number) { const z = s === 'left' ? -1 : 1; for (const f of ['Index', 'Middle', 'Ring', 'Little']) ['Proximal', 'Intermediate', 'Distal'].forEach((g, i) => { const b = this.bone(s + f + g); if (b) b.quaternion.setFromAxisAngle(new T.Vector3(0, 0, -1), z * k * [68, 82, 50][i] * D); });
    for (const [g, a] of [['Metacarpal', 18], ['Proximal', 34], ['Distal', 40]] as const) { const b = this.bone(s + 'Thumb' + g); if (b) b.quaternion.setFromAxisAngle(new T.Vector3(0, -1, 0), -z * k * a * D); } }
  /** Zeichnet die Figur so, dass ihr Fußpunkt im Ausschnitt bei (fx, fy) liegt. x, y: Ort im Spielbild, davon wehen Haare und Mantel. */
  /** dehnt die Waffe für Wischbild und Einschlag. */ dehn = 1; /** Unruhe der Linien, 0 = sauber. */ wackel = 0; private wurf = 0;
  male(p: Pose, x: number, y: number, dt: number, t: number, S: number, a: { w: number; h: number; x: number; y: number }, blink: number): HTMLCanvasElement {
    const W = Math.round(a.w * S), H = Math.round(a.h * S); if (W !== this.w || H !== this.hh) { this.w = W; this.hh = H; this.r.setPixelRatio(1); this.r.setSize(W, H, false); }
    const nx = x / PPM, ny = -y / PPM, dx = nx - this.basis.x, dy = ny - this.basis.y; if (Math.hypot(dx, dy) > 6) this.mantel.init = false;
    const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 1; i <= n; i++) { this.basis.set(nx - dx * (1 - i / n), ny - dy * (1 - i / n), 0); const weit = Math.hypot(dx, dy) > .25; this.mantel.mit(dx / n * (weit ? .95 : .82), dy / n * (weit ? 1 : .9)); this.setze(p, t); this.vrm.expressionManager?.setValue('blink', blink); this.schritt(dt / n, 2.4); }
    const c = this.cam as T.OrthographicCamera; c.left = -a.x / PPM; c.right = (a.w - a.x) / PPM; c.top = a.y / PPM; c.bottom = (a.y - a.h) / PPM; c.position.set(nx, ny + 20 * Math.sin(BLICK), 20 * Math.cos(BLICK)); c.rotation.set(-BLICK, 0, 0); c.updateProjectionMatrix(); this.bild(Math.max(1, S * .8)); return this.leinwand;
  }
  private weit = new T.PerspectiveCamera(60, 16 / 9, .06, 20);
  /** Ein Bild mit Weitwinkel für die Nahaufnahmen vor kritischen Hieben. Danach muss male() den Mantel neu fallen lassen. */
  szene(ziel: HTMLCanvasElement, s: Szene, farbe: number): void {
    const W = ziel.width, H = ziel.height, L = this.licht.position.clone(), I = this.licht.intensity, a = this.scene.children.find(o => (o as T.AmbientLight).isAmbientLight) as T.AmbientLight, A = a.intensity, F = a.color.clone(), alt = this.cam, B = this.basis.clone(); this.basis.set(0, 0, 0);
    this.mantel.init = false; this.setze(s.p, 0); this.vrm.expressionManager?.setValue('blink', s.zu); this.vrm.expressionManager?.setValue('angry', 1); for (let i = 0; i < 26; i++) this.schritt(1 / 60, s.wind ?? 6); this.licht.position.set(...(s.licht ?? [2.6, 2.4, 1.6])); this.licht.intensity = 2.7; a.intensity = .42; a.color.set(farbe);
    const c = this.weit; c.fov = s.fov; c.aspect = W / H; c.up.set(Math.sin(s.roll * D), Math.cos(s.roll * D), 0); c.position.set(...s.von); c.lookAt(v(s.nach)); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.cam = c;
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.w = 0; const d = this.dehn; this.dehn = 1; this.bild(s.dicke ?? 4); this.dehn = d; const g = ziel.getContext('2d')!; g.clearRect(0, 0, W, H); g.drawImage(this.leinwand, 0, 0);
    this.cam = alt; this.vrm.expressionManager?.setValue('angry', 0); this.basis.copy(B); this.mantel.init = false; this.licht.position.copy(L); this.licht.intensity = I; a.intensity = A; a.color.copy(F);
  }
  /** Kopfmitte im Bild, bezogen auf den Fußpunkt. */
  /** Was selbst leuchtet, in Bildpunkten vom Fußpunkt aus: beide Augen und die Schneide von unten nach oben, 0 als dritter Wert heißt hinter dem Kopf verborgen. */
  leuchten(): { augen: [number, number][]; schneide: [number, number, number][] } {
    const punkt = (q: T.Vector3): [number, number] => { q.sub(this.basis); return [q.x * PPM, -(q.y * Math.cos(BLICK) - q.z * Math.sin(BLICK)) * PPM]; };
    const K = this.welt('head').getWorldPosition(new T.Vector3()); return { augen: ['leftEye', 'rightEye'].map(n => punkt(this.welt(n).getWorldPosition(new T.Vector3()))), schneide: Array.from({ length: 17 }, (_, i) => { const k = i / 16.5, q = this.axt.localToWorld(new T.Vector3(.024 - .075 * k * k, .09 + 1.24 * k, 0)), frei = q.z > K.z || Math.hypot(q.x - K.x, q.y - K.y - .06) > .125 ? 1 : 0; return [...punkt(q), frei]; }) };
  }
  kopf(): [number, number] { const q = this.welt('head').getWorldPosition(new T.Vector3()).sub(this.basis); return [q.x * PPM, -((q.y + .08) * Math.cos(BLICK) - q.z * Math.sin(BLICK)) * PPM]; }
  schritt(dt: number, wind = 0) { this.vrm.update(dt); this.root.updateMatrixWorld(true); this.mantel.schritt(this, dt, wind); }
  private tusche = new Tusche();
  bild(dicke = 1) { const q = this.r.getSize(new T.Vector2()); this.axt.scale.set(1, this.dehn, 1); this.tusche.male(this.r, this.scene, this.cam, q.x, q.y, dicke, this.wackel, this.wurf++ % 97); }
  private blatt = document.createElement('canvas');
  /** Wischbild: frühere Haltungen als Schraffur, der Weg der Waffe als gemalter Bogen, darüber die Figur. */
  wische(p: Pose, alt: Pose[], weg: Pose[], x: number, y: number, t: number, S: number, a: { w: number; h: number; x: number; y: number }, farben: [string, string, string], wild = false): HTMLCanvasElement {
    const c = this.blatt, W = Math.round(a.w * S), H = Math.round(a.h * S); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d')!; g.clearRect(0, 0, W, H);
    alt.forEach((q, i) => { g.drawImage(this.male(q, x, y, 1 / 60, t, S, a, 0), 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(schraffur(W, H, S, .5 + .5 * i / alt.length, i), 0, 0); g.globalCompositeOperation = 'source-over'; });
    const ort = ([u, v]: [number, number]): [number, number] => [(a.x + u) * S, (a.y + v) * S]; bogen(g, weg.map(q => { const [i, o] = klinge(q, WAFFEN[this.waffe]); return [ort(i), ort(o)]; }), farben, wild);
    g.drawImage(this.male(p, x, y, 1 / 60, t, S, a, 0), 0, 0); return c;
  }
  welt(n: string) { return this.vrm.humanoid.getRawBoneNode(n as 'hips')!; }
}
/** Langer offener Mantel als Stoff: Punkte mit Abstand, Schwerkraft, Wind; Beine und Boden schieben ihn weg. */
const SP = 25, ZE = 13, LEN = .82;
/** Farben als GLSL. muster: Zeilen, die `c` außen verändern (u = Ort im Stoff, d = 1 im Licht). */
export interface Stoff { aussen: string; aussenTief: string; innen: string; innenTief: string; naht: string; muster?: string; }
const STOFF: Stoff = { aussen: 'vec3(.24,.205,.46)', aussenTief: 'vec3(.085,.068,.18)', innen: 'vec3(.52,.24,.98)', innenTief: 'vec3(.24,.08,.56)', naht: 'vec3(.96,.75,.30)' };
class Mantel {
  p: T.Vector3[] = []; o: T.Vector3[] = []; mesh: T.Mesh; innen: T.Mesh; rand: T.Mesh; private geo = new T.BufferGeometry(); init = false; private rest = 0;
  constructor(f: Stoff = STOFF) {
    for (let i = 0; i < SP * ZE; i++) { this.p.push(new T.Vector3()); this.o.push(new T.Vector3()); }
    const ix: number[] = [], uv: number[] = [], id = (s: number, z: number) => z * SP + s; for (let z = 0; z < ZE; z++) for (let s = 0; s < SP; s++) { uv.push(s / (SP - 1), z / (ZE - 1)); if (z < ZE - 1 && s < SP - 1) ix.push(id(s, z), id(s, z + 1), id(s + 1, z), id(s + 1, z), id(s, z + 1), id(s + 1, z + 1)); }
    this.geo.setAttribute('position', new T.BufferAttribute(new Float32Array(SP * ZE * 3), 3)); this.geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); this.geo.setIndex(ix);
    const mat = (c: string, tf: string, side: T.Side, naht: string, vz = side === T.BackSide ? '-1.' : '1.') => new T.ShaderMaterial({ side, uniforms: { L: { value: new T.Vector3(-.52, .62, .58).normalize() } }, vertexShader: 'varying vec3 n,w;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=cameraPosition-q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec3 n,w;varying vec2 u;uniform vec3 L;void main(){vec3 N=normalize(n)*${vz};float falte=.30*max(0.,sin(u.x*41.+1.3*sin(u.y*5.)))*smoothstep(.0,.9,abs(u.y-.42)*1.7+.15); float d=step(.62,dot(N,L)-falte);vec3 c=mix(${tf},${c},d);float e=min(min(u.x,1.-u.x)*3.,1.-u.y);c=mix(${naht},c,smoothstep(.006,.014,abs(e-.035)));${side === T.BackSide ? f.muster ?? '' : ''}gl_FragColor=vec4(c,1.);}` });
    this.mesh = new T.Mesh(this.geo, mat(f.aussen, f.aussenTief, T.BackSide, f.naht)); this.innen = new T.Mesh(this.geo, mat(f.innen, f.innenTief, T.FrontSide, f.naht));
    this.rand = new T.Mesh(this.geo, new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'void main(){vec4 q=modelMatrix*vec4(position+normal*.004,1.);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'void main(){gl_FragColor=vec4(.01,.005,.03,1.);}' })); this.rand.visible = false;
    for (const m of [this.mesh, this.innen, this.rand]) m.frustumCulled = false;
  }
  gurt = (() => { const p: number[] = [], ix: number[] = [], n = 40; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; for (const y of [.128, .17]) p.push(Math.sin(a) * .168, y, .005 - Math.cos(a) * .134); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const G = new T.Group(); G.add(new T.Mesh(g, new T.MeshToonMaterial({ color: 0x15111f, side: T.DoubleSide }))); const b = new T.Mesh(new T.BoxGeometry(.05, .05, .02), new T.MeshToonMaterial({ color: 0xffc94a, emissive: 0x6a4200 })); b.name = 'schnalle'; b.position.set(0, .149, .142); G.add(b); G.matrixAutoUpdate = false; return G; })();
  private anker(h: T.Matrix4, s: number, z: number) { const a = (-157 + 314 * s / (SP - 1)) * D, k = z / (ZE - 1), r = 1 + .75 * k; return new T.Vector3(Math.sin(a) * .162 * r, .15 - k * LEN, .005 - Math.cos(a) * .128 * r).applyMatrix4(h); }
  schritt(H: Held3D, dt: number, wind: number) {
    const hb = H.bone('hips')!, m = new T.Matrix4().multiplyMatrices(H.root.matrixWorld, new T.Matrix4().compose(new T.Vector3(-hb.position.x, hb.position.y, -hb.position.z), new T.Quaternion(-hb.quaternion.x, hb.quaternion.y, -hb.quaternion.z, hb.quaternion.w), new T.Vector3(1, 1, 1)));
    this.gurt.matrix.copy(m); if (!this.init) { this.init = true; for (let z = 0; z < ZE; z++) for (let s = 0; s < SP; s++) { const q = this.anker(m, s, z); this.p[z * SP + s].copy(q); this.o[z * SP + s].copy(q); } }
    const bein: [T.Vector3, T.Vector3, number][] = []; for (const s of ['left', 'right']) { const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); H.welt(s + 'UpperLeg').getWorldPosition(a); H.welt(s + 'LowerLeg').getWorldPosition(b); H.welt(s + 'Foot').getWorldPosition(c); bein.push([a, b, .108], [b, c, .092]); }
    this.rest += Math.min(dt, .1); const h = 1 / 120, dy = LEN / (ZE - 1), ab = new T.Vector3(), q = new T.Vector3();
    while (this.rest >= h) { this.rest -= h; this.t += h;
      for (let z = 0; z < ZE; z++) for (let s = 0; s < SP; s++) { const i = z * SP + s, p = this.p[i], o = this.o[i]; if (z < 2) { p.copy(this.anker(m, s, z)); o.copy(p); continue; }
        const w = Math.sin(this.t * 2.3 + s * .35 - z * .5) * .5 + Math.sin(this.t * 3.7 + s * .8) * .3 + 1; q.copy(p).sub(o).multiplyScalar(.985).clampLength(0, .015); /* Haltungen springen von Blatt zu Blatt, der Stoff soll dabei nicht über den Kopf schlagen */ if (q.y > .006) q.y = .006; o.copy(p); p.add(q); p.y -= 7.5 * h * h; p.x -= (wind * w + .25 * (w - 1)) * h * h; p.z += .5 * (w - 1) * h * h; }
      const zug = (a: number, b: number, L: number, hart: number, fa: boolean) => { const A = this.p[a], B = this.p[b]; ab.copy(B).sub(A); const l = ab.length() || 1e-5, f = (l - L) / l * hart; if (fa) B.addScaledVector(ab, -f); else { A.addScaledVector(ab, f * .5); B.addScaledVector(ab, -f * .5); } };
      for (let k = 0; k < 4; k++) { for (let z = 2; z < ZE; z++) for (let s = 0; s < SP; s++) { const i = z * SP + s; zug(i - SP, i, dy, 1, z === 2); if (s) zug(i - 1, i, (1 + .75 * z / (ZE - 1)) * .148 * 314 * D / (SP - 1), .5, false); if (s > 1) zug(i - 2, i, (1 + .75 * z / (ZE - 1)) * .148 * 628 * D / (SP - 1), .15, false); if (z > 3) zug(i - 2 * SP, i, 2 * dy, .12, false); }
        for (let z = 2; z < ZE; z++) for (let s = 0; s < SP; s++) { const p = this.p[z * SP + s]; for (const [a, b, r] of bein) { ab.copy(b).sub(a); const u = clamp(q.copy(p).sub(a).dot(ab) / ab.lengthSq()); q.copy(a).addScaledVector(ab, u); const d = p.distanceTo(q); if (d < r) p.sub(q).multiplyScalar(r / Math.max(d, .001)).add(q); } if (p.y < H.boden + .03) p.y = H.boden + .03; } } }
    const a = this.geo.getAttribute('position') as T.BufferAttribute; this.p.forEach((p, i) => a.setXYZ(i, p.x, p.y, p.z)); a.needsUpdate = true; this.geo.computeVertexNormals();
  }
  /** Wird die Figur versetzt, geht der Mantel großteils mit, sonst schlägt er bei schnellen Sprüngen über den Kopf. */
  mit(x: number, y: number): void { for (const q of [this.p, this.o]) for (const p of q) { p.x += x; p.y += y; } }
  private t = 0;
}
/** Schwert: lange, leicht gebogene Klinge, dunkler Rücken, helle Schneide. y entlang der Klinge (0 = rechte Hand), x zur Schneide. */
function schwert() {
  const g = new T.Group(), M = (c: number, e = 0, k = 1) => new T.MeshToonMaterial({ color: c, emissive: e, emissiveIntensity: k }), teil = (P: [number, number][], d: number, m: T.Material) => { const s = new T.Shape(); P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m); o.position.z = -d / 2; g.add(o); };
  const N = 33, L = 1.24, bieg = (t: number) => -.075 * t * t, rand = (x: number, t: number) => bieg(t) - .034 + (x + .034) * (t > .88 ? Math.sqrt(Math.max(0, 1 - ((t - .88) / .12) ** 2)) : 1), zug = (a: number, b: number): [number, number][] => { const P: [number, number][] = []; for (let i = 0; i <= N; i++) P.push([rand(a, i / N), .09 + L * i / N]); for (let i = N; i >= 0; i--) P.push([rand(b, i / N), .09 + L * i / N]); return P; };
  teil(zug(-.034, .012), .022, M(0x3b3270)); teil(zug(.010, .040), .012, M(0xffffff, 0xc9b4ff, 1)); 
  const st = new T.Mesh(new T.CylinderGeometry(.019, .021, .34, 10), M(0x1b1430)); st.position.y = -.10; g.add(st); for (let i = 0; i < 4; i++) { const r = new T.Mesh(new T.CylinderGeometry(.0225, .0225, .014, 10), M(0x7a4fd0)); r.position.y = -.02 - i * .062; g.add(r); }
  const kn = new T.Mesh(new T.CylinderGeometry(.027, .024, .045, 10), M(0xffc94a, 0x7a4a00)); kn.position.y = -.285; g.add(kn);
  teil([[-.085, .105], [-.05, .072], [.05, .072], [.11, .125], [.06, .100], [-.04, .098]], .035, M(0xffc94a, 0x7a4a00)); return g;
}
/** Axt: y entlang des Stiels (0 = rechte Hand), x zur Schneide. */
function axt() {
  const g = new T.Group(), M = (c: number, e = 0, k = 1) => new T.MeshToonMaterial({ color: c, emissive: e, emissiveIntensity: k }), dick = (pts: [number, number][], d: number, m: T.Material, z = 0) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1 }), m); o.position.z = z - d / 2; g.add(o); return o; };
  const st = new T.Mesh(new T.CylinderGeometry(.015, .018, 1.28, 10), M(0x2a2140)); st.position.y = .4; g.add(st);
  const ringe = (y: number, r = .024, h = .03) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), M(0xffc94a, 0x7a4a00)); o.position.y = y; g.add(o); }; ringe(-.23, .026, .05); ringe(.1); ringe(.45); ringe(.7, .03, .05);
  const bg = (cx: number, cy: number, r: number, a: number, b: number, n = 14): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n) * D; return [cx + r * Math.cos(w), cy + r * Math.sin(w)]; });
  // Blatt mit geschwungenen Hörnern, Schneide und Runen glühen
  dick([[.0, .78], [.09, .77], [.13, .66], ...bg(.02, .86, .33, -58, 50), [.15, 1.0], [.1, .95], [.0, .97]], .03, M(0x3a3358)); dick([...bg(.02, .86, .335, -60, 53), ...bg(-.005, .86, .315, 50, -57)], .014, M(0xffffff, 0xa06bff, 2));
  for (const z of [.024, -.024]) { dick([...bg(.03, .86, .235, -44, 38), ...bg(.03, .86, .222, 38, -44)], .004, M(0x7a4fd0, 0x7a3cff, .8), z); dick([[.09, .86], [.13, .9], [.17, .86], [.13, .82]], .006, M(0xd9b8ff, 0x9a5cff, 2), z); }
  dick([[0, .8], [-.1, .83], [-.24, .8], [-.13, .9], [0, .94]], .024, M(0x3a3358)); dick([[-.03, .74], [.05, .74], [.05, .98], [0, 1.18], [-.03, .98]], .05, M(0x5a4f86)); return g;
}
