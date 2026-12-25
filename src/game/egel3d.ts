/** Der Blutegel als 3D-Modell nach den Posenblättern des Auftraggebers (egel_kampf, egel_reaktion, egel_nah_neu): ein Schlauch aus Ringen entlang einer Linie von achtzehn Punkten. Die Linien sind aus den gezeichneten Posen abgelesen, dazwischen federt der Körper wirklich im Raum. */
import * as T from 'three';
import { Federn, Haut, Modell3D, PX, aus, flaeche3d, kurve, stufe, type Tun } from './modell3d.ts';
/** Bildpunkte des Posenblatts in Modellmaßen, Fuß bei (319, 297). */ const M = .516 / PX, ab = (P: number[][]): number[] => P.flatMap(([x, y, z]) => [(x! - 319) * M, (297 - y!) * M, z! * M]);
/** Der liegende Teil bleibt in jeder Pose am Boden, nur der vordere richtet sich auf. */
const LIEGT = [[104, 230, -40], [100, 251, -44], [112, 270, -44], [137, 273, -38], [167, 261, -28], [202, 235, -14], [242, 224, 2], [282, 240, 14], [313, 261, 22], [345, 266, 26]];
const POSEN = {
  ruhe: ab([...LIEGT, [370, 243, 24], [372, 203, 18], [352, 160, 8], [333, 118, 0], [343, 78, 2], [376, 60, 14], [408, 74, 36], [430, 104, 68]]),
  holt: ab([...LIEGT, [368, 245, 24], [366, 206, 18], [330, 164, 6], [280, 128, -4], [262, 86, 0], [298, 56, 12], [345, 68, 34], [376, 106, 68]]),
  los: ab([...LIEGT.slice(0, 9), [330, 254, 24], [358, 232, 24], [386, 204, 22], [418, 176, 20], [452, 154, 20], [488, 144, 22], [522, 142, 32], [556, 146, 48], [590, 160, 78]]),
  treff: ab([...LIEGT, [380, 243, 24], [380, 203, 16], [344, 164, 2], [298, 130, -8], [274, 92, -6], [290, 58, 8], [322, 54, 34], [352, 70, 72]]),
  matt: ab([...LIEGT, [364, 246, 24], [360, 202, 18], [328, 152, 8], [310, 110, 2], [328, 80, 4], [366, 84, 16], [396, 116, 34], [414, 160, 62]]),
  liegt: ab([...LIEGT.slice(0, 8), [306, 255, 20], [328, 244, 24], [354, 236, 26], [384, 234, 28], [414, 240, 32], [442, 250, 36], [470, 260, 40], [500, 268, 44], [532, 273, 56], [564, 279, 74]]),
  moment: ab([...LIEGT, [384, 240, 26], [386, 194, 20], [362, 144, 8], [336, 98, 0], [338, 56, 4], [370, 34, 18], [408, 40, 42], [442, 62, 78]]),
};
/** Halbmesser an jedem Stützpunkt, der letzte ist die Lippe. */ const DICK = [2.5, 8.5, 13.5, 18, 22.5, 28, 32, 34, 35, 38, 42, 41, 37, 33.5, 32, 32.5, 36, 20.5];
const N = 24, RING = 176, MAUL = 9, ENDE = 17, K = 18, LEUCHT = 10.6, AUGE = 16.2;
/** Ort jedes Rings auf der Linie, und welcher Ringel dort sitzt: nach der Länge in der Ruhe, damit das Muster beim Strecken am Körper bleibt. */
const LAUF = Array.from({ length: RING + 1 }, (_, i) => ENDE * i / RING), RINGEL = (() => { const o: number[] = [], a = new T.Vector3(), b = new T.Vector3(); let s = 0; LAUF.forEach((t, i) => { kurve(POSEN.ruhe, t, a); if (i) s += a.distanceTo(b); b.copy(a); o.push(s / (23 * M)); }); return o; })(), KOPF = RINGEL[Math.round(RING * 15.55 / ENDE)]!, HERZ = RINGEL[Math.round(RING * LEUCHT / ENDE)]!, SEHT = RINGEL[Math.round(RING * AUGE / ENDE)]!;

/** Schwarze, nasse Ringe, vorn der rote Bauch, in dem das Blut leuchtet. u.x: rundum, 0 und 1 mitten auf dem Bauch; u.y: Ringel, ab 90 die Innenseite des Mauls. */
const HAUT = `float w=min(u.x,1.-u.x)*6.2832,seg=u.y,f=fract(seg),kopf=step(kopfab,seg);float rand=(1.22-.15*pow(abs(f-.5)*2.,3.))*(1.-smoothstep(kopfab-.2,kopfab+1.9,seg));float bauch=step(w,rand)*step(1.6,seg);
 if(seg>89.){float t=seg-90.;a=mix(vec3(.66,.27,.28),vec3(.24,.05,.07),smoothstep(.2,.6,t));b=a*.62;if(t>.72){a=vec3(.05,.01,.015);b=a;}if(t<.12){a=vec3(.17,.16,.20);b=vec3(.08,.075,.10);}}
 else if(bauch>.5){a=vec3(.44,.165,.175);b=vec3(.225,.075,.095);float z=exp(-pow((seg-herz)/(2.3+4.6*lad),2.))*(.30+.70*lad)*(1.-.55*smoothstep(.55,1.,w/rand));float ader=smoothstep(.10,.0,abs(sin(w*5.+seg*2.1+1.3*sin(seg*1.7+zeit*.6))*sin(w*3.-seg*1.4)))*.35;glut=vec4(mix(vec3(.92,.13,.13),vec3(1.,.44,.38),clamp(z*1.15-.35+ader*z,0.,1.)),clamp(z*(1.05+.08*sin(zeit*2.6)),0.,1.)*leben);}
 else {a=vec3(.105,.102,.128);b=vec3(.050,.048,.066);if(stark>.5){float r=smoothstep(.16,.03,min(f,1.-f))*(1.-kopf);a+=vec3(.34,.03,.03)*r;b+=vec3(.22,.02,.02)*r;}}`;
const NACH = `if(seg<89.){float naht=smoothstep(.075,.03,min(f,1.-f))*(1.-kopf);if(bauch<.5){float m=(f-.5)*(1.-kopf),fetz=.045*weichrau(w*26.+floor(seg)*7.)+.03*weichrau(w*61.+floor(seg)*3.);float mitte=smoothstep(.36,.26,abs(m)*(1.+.5*weichrau(w*19.+floor(seg)*5.)));c=mix(c,vec3(.20,.197,.24),step(.86+fetz,g)*mitte*.7);c=mix(c,vec3(.50,.49,.56),step(.955+fetz*.8,g)*mitte*.8*(1.-.75*kopf));c=mix(c,vec3(.24,.225,.27),smoothstep(.05,.0,abs(w-rand-.05))*step(w,rand+.12)*(1.-kopf)*d);}
 else {float fetz=.05*weichrau(w*14.+floor(seg)*9.);float fl=step(.90+fetz,g)*step(.16,f)*step(f,.62);c=mix(c,vec3(.86,.56,.55),fl*.8);glut.a*=1.-naht*.65;glut.rgb=mix(glut.rgb,vec3(1.,.80,.76),fl*step(.25,glut.a));}
 c=mix(c,vec3(.018,.014,.026),naht*.9);c=mix(c,vec3(.02,.014,.026),smoothstep(.055,.02,abs(w-rand))*step(.05,rand));
 if(kopf>.5){vec2 q=vec2((seg-auge)*23.,(w-1.80)*35.);q=vec2(q.x*.92+q.y*.38,q.y*.92-q.x*.38);float zu=mix(.12,1.,leben)*(1.-.35*eng),oben=5.6*zu*(1.-pow(abs(q.x-1.5)/12.5,2.)),unten=4.4*zu*(1.-pow(abs(q.x+1.)/12.5,2.)),in_=min(oben-q.y,unten+q.y);
  c=mix(c,vec3(.02,.012,.02),smoothstep(-3.2,-2.4,min(in_-1.2*step(0.,q.y),13.5-abs(q.x))));float e=smoothstep(-.5,.3,in_);float kern=1.-smoothstep(.2,1.,length(q/vec2(7.5,4.2)));vec3 rot=mix(vec3(.95,.05,.06),vec3(1.,.90,.84),kern);rot=mix(rot,vec3(.55,.0,.03),smoothstep(1.1,.5,abs(q.x-.4))*.8);
  float hof=exp(-max(0.,-in_)*.32)*(1.-e)*.42*leben;glut=vec4(mix(vec3(.95,.06,.07),rot,e),max(e*max(.25,leben),hof));if(q.y>3.)c=mix(c,vec3(.34,.33,.39),smoothstep(1.2,.6,abs(q.y-oben-5.2))*step(abs(q.x),9.)*d);}}`;

export class Egel3D extends Modell3D {
  private lad = { value: 0 }; private leben = { value: 1 }; /** Zugekniffene Augen. */ private eng = { value: 0 }; private linie = new Federn(K * 3); private maul = new Federn(1); private ziel = new Float32Array(K * 3); private haut: Haut; private fuss: Haut; private zaehne = new T.BufferGeometry(); private herz = new T.Vector3(); private blick = new T.Vector3(); private bauch = new T.Vector3();
  constructor(stark = false) {
    super(stark, stark ? [.42, .06, .08] : [.17, .16, .23]); const mat = flaeche3d(HAUT, NACH, { lad: this.lad, leben: this.leben, eng: this.eng, herz: { value: HERZ }, auge: { value: SEHT }, kopfab: { value: KOPF }, stark: { value: stark ? 1 : 0 } });
    this.haut = new Haut(N, RING + MAUL, (i, j) => [i / N, j <= RING ? RINGEL[j]! : 90 + (j - RING) / MAUL], mat); this.scene.add(this.haut.mesh);
    // Hinter dem Körper das zweite Ende mit dem Saugnapf
    const F = [[372, 262, -46], [398, 236, -44], [428, 234, -34], [448, 252, -26], [455, 272, -22], [457, 288, -20], [458, 295, -20]], f0 = ab(F), dick = [20, 24, 23, 21, 23, 33, 41]; this.fuss = new Haut(N, 40, (i, j) => [(i / N + .5) % 1 * .5 + .25, j / 40 * 7 + .5], mat);
    { const a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), q = new T.Vector3(), s = new T.Vector3(); for (let j = 0; j <= 40; j++) { const k = 6 * j / 40; kurve(f0, k, a); kurve(f0, Math.min(6, k + .05), b); kurve(f0, Math.max(0, k - .05), t); t.subVectors(b, t).normalize(); q.set(0, 0, 1); q.addScaledVector(t, -q.dot(t)).normalize(); s.crossVectors(t, q); const y = (j / 40 * 7 + .5) % 1, r = aus(dick, k) * M * (.92 + .08 * Math.sqrt(Math.sin(Math.PI * y))); for (let i = 0; i <= N; i++) { const w = i / N * 6.2832, o = (j * (N + 1) + i) * 3; this.fuss.P[o] = a.x + r * (q.x * Math.cos(w) + s.x * Math.sin(w)); this.fuss.P[o + 1] = Math.max(.002, a.y + r * (q.y * Math.cos(w) + s.y * Math.sin(w))); this.fuss.P[o + 2] = a.z + r * (q.z * Math.cos(w) + s.z * Math.sin(w)); } } this.fuss.fertig(); this.scene.add(this.fuss.mesh); }
    this.zaehne.setAttribute('position', new T.BufferAttribute(new Float32Array(18 * 9 * 3), 3)); const z = new T.Mesh(this.zaehne, flaeche3d('a=vec3(.93,.87,.76);b=vec3(.66,.56,.52);')); z.frustumCulled = false; z.userData.ohneLinie = true; this.scene.add(z);
  }
  protected override forme(q: Tun, dt: number): void {
    const { ziel } = this, wach = 1 - q.aus, ruhig = wach * (1 - Math.max(q.holt, q.los, q.moment)), Z: [number[], number][] = [[POSEN.holt, q.holt], [POSEN.los, q.los * (1 - q.moment)], [POSEN.treff, q.au], [POSEN.moment, q.moment], [POSEN.liegt, q.aus]]; this.lad.value = Math.max(q.lad, q.moment) * wach; this.leben.value = wach; this.eng.value = Math.max(q.au, q.holt * .6, Math.sin(q.t * 1.7) > .985 ? 2 : 0);
    // Ruhe: wiegt sich, sucht mit dem Kopf in der Runde, wittert ab und zu in die Luft
    const wit = stufe(.72, .84, Math.sin(q.t * .53)) * ruhig, such = Math.sin(q.t * .8) + .5 * Math.sin(q.t * 1.31 + 1), matt = .35 * (1 - q.lad) * 0;
    for (let i = 0; i < K; i++) { const o = i * 3, h = Math.max(0, (i - 9) / 8), v = i * .42; for (let c = 0; c < 3; c++) { let x = POSEN.ruhe[o + c]! + matt; x += (POSEN.treff[o + c]! - x) * .55 * wit; for (const [P, k] of Z) x += (P[o + c]! - x) * k; ziel[o + c] = x; }
      ziel[o] = ziel[o]! + ruhig * h * h * .10 * Math.sin(q.t * 1.15 - v * .5) - h * q.vx * .018; ziel[o + 1] = ziel[o + 1]! + ruhig * (h * .035 * Math.sin(q.t * 1.15 * 2 - v * .5) + (i < 9 && i > 3 ? .022 * Math.sin(q.t * 1.7 - i * 1.1) : 0)) - h * q.vy * .012; ziel[o + 2] = ziel[o + 2]! + ruhig * h * h * .20 * such; }
    const zug = Math.max(q.los, q.holt * .55, q.moment * .5, q.au * .8), f = (i: number): number => { const h = Math.floor(i / 3) / K; return 2.0 - .7 * h + 8.5 * zug; }; this.linie.zu(ziel, dt, f, .42 + .25 * zug); const P = this.linie.x;
    this.maul.zu([Math.max(.10 * wit, q.los, q.moment, .55 * q.au, .10 * q.aus)], dt, () => 5.5, .5); const auf = Math.max(0, this.maul.x[0]!);
    const a = new T.Vector3(), b = new T.Vector3(), t = new T.Vector3(), q0 = new T.Vector3(), s0 = new T.Vector3(), H = this.haut.P, W = N + 1;
    for (let j = 0; j <= RING + MAUL; j++) {
      const innen = j - RING, k = LAUF[Math.min(j, RING)]!; if (innen <= 0) { kurve(P, k, a); kurve(P, Math.min(ENDE, k + .1), b); kurve(P, Math.max(0, k - .1), t); t.subVectors(b, t).normalize();
        // Der Bauch zeigt liegend zum Boden, aufgerichtet nach vorn und zum Betrachter
        const hoch = stufe(7.5, 11.5, k) * (1 - q.aus); q0.set(t.y * (.25 + .75 * hoch), -Math.max(Math.abs(t.x) * (1 - hoch), t.x * hoch) - .3 * (1 - hoch), .20 + (.52 + .25 * stufe(9, 11, k)) * hoch * (1 - .9 * stufe(13, 16, k))); q0.addScaledVector(t, -q0.dot(t)).normalize(); s0.crossVectors(t, q0); }
      const y = RINGEL[Math.min(j, RING)]! % 1, kopf = stufe(15.2, 15.9, k), puls = 1 + (1 - q.aus) * .028 * Math.sin(RINGEL[Math.min(j, RING)]! * .55 - q.t * 2.4) + .07 * this.lad.value * Math.exp(-(((k - LEUCHT) / 1.4) ** 2)) * (1 + .25 * Math.sin(q.t * 2.6));
      let r = aus(DICK, k) * M * puls * (1 - (1 - kopf) * .085 * (1 - Math.sqrt(Math.sin(Math.PI * y)))), vor = 0; if (k > 16.55) r *= 1 + .10 * 2.6 * stufe(16.70, 16.84, k) * (1 - .35 * stufe(16.95, 17, k)); if (innen > 0) { const u = innen / MAUL; r *= 1 - .20 * Math.min(1, u * 5) - .42 * u; vor = u < .12 ? .012 : .012 - .26 * (u - .12); }
      const w0 = stufe(16.05, 17, k) * auf * (1 - .55 * Math.max(0, innen) / MAUL), ruht = 1 - auf, braue = Math.exp(-(((k - AUGE - .05) / .42) ** 2));
      for (let i = 0; i <= N; i++) { const w = i / N * 6.2832, c = Math.cos(w), s = Math.sin(w), o = (j * W + i) * 3, ww = Math.min(w, 6.2832 - w), wulst = innen > 0 ? 1 : 1 + braue * (.13 * Math.exp(-(((ww - 2.18) / .24) ** 2)) - .07 * Math.exp(-(((ww - 1.78) / .22) ** 2))), u = wulst * r * c * (1 + 1.05 * w0 - .10 * kopf * ruht) + .10 * w0, v = wulst * r * s * (1 + .30 * w0 + .10 * kopf * (1 - stufe(16.5, 17, k))), x = vor - .10 * w0 * c; H[o] = a.x + q0.x * u + s0.x * v + t.x * x; H[o + 1] = Math.max(.004, a.y + q0.y * u + s0.y * v + t.y * x); H[o + 2] = a.z + q0.z * u + s0.z * v + t.z * x; }
      if (Math.abs(k - LEUCHT) < .05) { this.herz.copy(a).addScaledVector(q0, r * .8); this.bauch.copy(q0); }
      if (k <= AUGE) this.blick.copy(a).addScaledVector(q0, r * Math.cos(1.75)).addScaledVector(s0, r * Math.sin(1.75) * (s0.z > 0 ? 1 : -1));
    }
    this.haut.fertig();
    // Zähne sitzen rundum an der Innenkante und zeigen zur Mitte
    const J = RING + 2, m = new T.Vector3(); for (let i = 0; i < N; i++) { const o = (J * W + i) * 3; m.x += H[o]! / N; m.y += H[o + 1]! / N; m.z += H[o + 2]! / N; } const Q = this.zaehne.getAttribute('position') as T.BufferAttribute, punkt = (u: number, z: T.Vector3) => { const x = ((u % 1) + 1) % 1 * N, i = Math.floor(x), f = x - i, o = (J * W + i) * 3; return z.set(H[o]! + (H[o + 3]! - H[o]!) * f, H[o + 1]! + (H[o + 4]! - H[o + 1]!) * f, H[o + 2]! + (H[o + 5]! - H[o + 2]!) * f); }, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3();
    for (let z = 0; z < 18; z++) { const u = z / 18, l = .30 + .10 * ((z * 7) % 3) / 2; punkt(u - .021, A); punkt(u + .021, B); punkt(u, C); D.copy(C).lerp(m, l * (1 - .25 * auf)).addScaledVector(t, .030 + .035 * auf); C.addScaledVector(t, .024); [A, B, D, A, C, D, C, B, D].forEach((p, i) => Q.setXYZ(z * 9 + i, p.x, p.y, p.z)); } Q.needsUpdate = true; this.zaehne.computeVertexNormals();
  }
  protected override lichter(): [T.Vector3, number][] { return [[this.herz, 44], [this.blick, 14], [this.haut ? this.herz.clone().add(new T.Vector3(-.05, -.25, 0)) : this.herz, 30]]; }
}
