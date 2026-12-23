/**
 * Der Held als gezeichnete Anime-Figur. Wird in jedem Bild neu aus Flächen und Linien gezeichnet,
 * Haare, Schal und Mantel schwingen mit. Einheit: Bildpunkte des Spiels, (0,0) = Fußpunkt, x nach vorn, y nach unten.
 */
type P = [number, number];
type G = CanvasRenderingContext2D;
const R = Math.PI / 180, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rot = (p: P, a: number): P => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)], add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];

export const C = {
  ink: '#120a26', haar: '#f6f7ff', haarS: '#9a93f0', haarT: '#5b46d8', haut: '#ffdfc8', hautS: '#d98494', auge: '#ffb01f', augeS: '#c2480a',
  mantel: '#3a3fd6', mantelS: '#17165c', futter: '#16e0cf', futterS: '#0a7f9a', schal: '#1ff0d8', schalS: '#0b93b0',
  hemd: '#fbfaff', hemdS: '#b3b2ea', hose: '#34306e', hoseS: '#17133c', stiefel: '#f4f4ff', stiefelS: '#a5a4e6', gold: '#ffcf3a', goldS: '#d2761a',
  stahl: '#e8f3ff', stahlS: '#8398dc', stahlD: '#3a4494', schneide: '#ffffff', stiel: '#5b3a8c', stielS: '#33205c',
};

/** Eine Haltung. Winkel in Grad, 0 = nach vorn, -90 = nach oben. */
export interface Haltung {
  /** Hüfte gegenüber dem Stand. */ hx: number; hy: number; /** Neigung nach vorn. */ lean: number; /** Kopf relativ zum Körper. */ head: number;
  /** Füße: nah (n) und fern (f), Höhe nach oben negativ, Fußwinkel. */ nx: number; ny: number; na: number; fx: number; fy: number; fa: number;
  /** Hintere Hand am Stiel, relativ zur Brust, Winkel der Axt, Abstand der Hände, Drehung des Blatts (-1..1). */ gx: number; gy: number; ax: number; sep: number; bl: number;
  /** 1 = Axt hinter dem Körper, .5 = zwischen Körper und Kopf (auf der Schulter), 0 = davor. */ back: number; /** Zorn: 0 ruhig, 1 Kampfschrei. */ rage: number; /** Drehung der ganzen Figur (Wirbel). */ spin: number;
  /** Wie weit die hintere Hand am Stiel nach vorn gerutscht ist. */ sl: number; /** 1 = ferne Hand lässt los und geht nach (ux, uy), relativ zur Brust. */ frei: number; ux: number; uy: number;
}
const H0: Haltung = { hx: -4, hy: 15, lean: 13, head: -10, nx: -38, ny: 0, na: 0, fx: 30, fy: 0, fa: 0, gx: -14, gy: 40, ax: 11, sep: 36, bl: .92, back: 0, rage: .15, spin: 0, sl: 0, frei: 0, ux: 30, uy: 46 };
const h = (o: Partial<Haltung>): Haltung => ({ ...H0, ...o });
type Key = [number, Haltung];
/** Jede Waffe bringt ihre eigene Ruhehaltung, ihre Hiebe und ihr Aussehen mit. Neue Waffe = neuer Eintrag. */
export interface Waffe { ruhe: Haltung; /** Kunststück in der Ruhe, Sekunden ab Beginn. */ kunst: Key[]; hiebe: Key[][]; ende: Key[]; male: (g: G, bl: number, glut: number) => void; }
export type WaffenId = 'axt';
/** Axt geschultert, eine Hand frei, breiter Stand, Kinn unten. */
const AXT_RUHE = h({ hx: -2, hy: 7, lean: -3, head: 7, nx: -34, fx: 26, gx: 19, gy: 19, ax: 211, sl: 16, bl: .95, back: .5, rage: .3, frei: 1, ux: 35, uy: 50 });
const AXT_KUNST: Key[] = [[0, AXT_RUHE], [.22, { ...AXT_RUHE, hy: 13, lean: 5, gx: 26, gy: 26, ax: 205, sl: 46 }], [.50, { ...AXT_RUHE, hy: 5, lean: -5, gx: 40, gy: 10, ax: 330, sl: 60, back: 0, ux: 16, uy: 50, rage: .5 }],
  [.74, { ...AXT_RUHE, hy: 7, lean: 0, gx: 42, gy: 12, ax: 520, sl: 60, back: 0, ux: 14, uy: 50, rage: .5 }], [.98, { ...AXT_RUHE, hy: 5, lean: -4, gx: 38, gy: 6, ax: 700, sl: 58, back: 0, ux: 16, uy: 50, rage: .5 }], [1.30, { ...AXT_RUHE, hy: 5, lean: -7, gx: 24, gy: 2, ax: 930, sl: 46 }], [1.42, { ...AXT_RUHE, hy: 14, lean: 2, gx: 21, gy: 25, ax: 933 }], [1.75, { ...AXT_RUHE, ax: 931 }]];
/** Drei Hiebe über derselben Zeitachse: 1.13 Anlauf, 1.30 Absprung, 1.74 Einschlag, 2.40 Rücksprung, 3.15 Stand. */
const ENDE: Key[] = [
  [2.42, h({ hx: 2, hy: 26, lean: 22, head: -12, nx: -34, fx: 34, gx: 2, gy: 46, ax: 40, sep: 38 })],
  [2.62, h({ hx: 0, hy: -8, lean: -8, head: 4, nx: -14, ny: -30, na: 40, fx: 22, fy: -44, fa: 10, gx: 0, gy: 40, ax: 10, sep: 38 })],
  [2.87, h({ hx: -6, hy: 26, lean: 20, head: -14, nx: -40, fx: 30, gx: -6, gy: 44, ax: 30 })], [3.15, AXT_RUHE]];
const HIEBE: Key[][] = [
  [ // Sprung und Hieb von oben
    [1.13, h({ hx: -12, hy: 28, lean: 26, head: -16, nx: -44, fx: 20, gx: -16, gy: 24, ax: 204, sep: 32, bl: .8, back: 1 })],
    [1.29, h({ hx: -20, hy: 42, lean: 36, head: -24, nx: -58, fx: 22, gx: -30, gy: 20, ax: 186, sep: 32, bl: .7, back: 1 })],
    [1.38, h({ hx: 4, hy: -6, lean: 6, head: -6, nx: -46, ny: -26, na: 62, fx: 26, fy: -46, fa: 24, gx: -16, gy: -8, ax: 208, sep: 32, bl: 1, back: 1, rage: .4 })],
    [1.52, h({ hx: 4, hy: -10, lean: -24, head: 14, nx: -44, ny: -50, na: 78, fx: 30, fy: -58, fa: 30, gx: -4, gy: -40, ax: 218, sep: 30, bl: 1, back: 1, rage: 1 })],
    [1.64, h({ hx: 2, hy: -2, lean: 4, head: 6, nx: -44, ny: -22, na: 60, fx: 36, fy: -20, fa: -8, gx: 18, gy: -34, ax: 292, sep: 30, bl: 1, rage: 1 })],
    [1.70, h({ hx: 6, hy: 22, lean: 26, head: -4, nx: -54, ny: -4, na: 34, fx: 42, gx: 38, gy: 2, ax: 344, sep: 32, bl: 1, rage: 1 })],
    [1.76, h({ hx: 8, hy: 38, lean: 42, head: -18, nx: -62, na: 30, fx: 48, gx: 30, gy: 26, ax: 384, sep: 36, bl: 1, rage: 1 })],
    [1.90, h({ hx: 8, hy: 42, lean: 45, head: -22, nx: -62, na: 30, fx: 48, gx: 24, gy: 32, ax: 392, sep: 36, bl: 1, rage: .7 })],
    [2.28, h({ hx: 8, hy: 38, lean: 40, head: -22, nx: -60, na: 26, fx: 46, gx: 20, gy: 36, ax: 392, sep: 36, bl: 1, rage: .2 })]],
  [ // Tief durch, Hieb von unten nach oben
    [1.13, h({ hx: -10, hy: 30, lean: 30, head: -18, nx: -44, fx: 24, gx: -24, gy: 32, ax: 188, sep: 32, bl: .2, back: 1 })],
    [1.29, h({ hx: -14, hy: 46, lean: 48, head: -34, nx: -64, na: 20, fx: 26, gx: -34, gy: 30, ax: 166, sep: 30, bl: -1, back: 1 })],
    [1.45, h({ hx: 6, hy: 30, lean: 56, head: -42, nx: -66, ny: -14, na: 52, fx: 44, fy: -10, fa: -14, gx: -34, gy: 26, ax: 176, sep: 30, bl: -1, back: 1, rage: .5 })],
    [1.62, h({ hx: 6, hy: 38, lean: 40, head: -24, nx: -58, na: 24, fx: 46, gx: -22, gy: 44, ax: 134, sep: 30, bl: -1, rage: 1 })],
    [1.69, h({ hx: 10, hy: 24, lean: 16, head: -6, nx: -48, na: 26, fx: 44, gx: 22, gy: 40, ax: 30, sep: 32, bl: -1, rage: 1 })],
    [1.75, h({ hx: 12, hy: 6, lean: -12, head: 6, nx: -40, na: 38, fx: 36, gx: 30, gy: -8, ax: -48, sep: 32, bl: -1, rage: 1 })],
    [1.90, h({ hx: 10, hy: 0, lean: -22, head: 10, nx: -36, na: 42, fx: 32, gx: 14, gy: -32, ax: -104, sep: 30, bl: -1, rage: .8 })],
    [2.28, h({ hx: 8, hy: 6, lean: -14, head: 6, nx: -36, na: 26, fx: 32, gx: 8, gy: -22, ax: -96, sep: 30, bl: -.8, rage: .2 })]],
  [ // Wirbel: eine volle Drehung, waagerechter Hieb
    [1.13, h({ hx: -10, hy: 30, lean: 22, head: -10, nx: -42, fx: 22, gx: -22, gy: 26, ax: 200, sep: 32, bl: .8, back: 1 })],
    [1.29, h({ hx: -16, hy: 40, lean: 30, head: -18, nx: -58, fx: 24, gx: -32, gy: 14, ax: 186, sep: 30, bl: .8, back: 1 })],
    [1.40, h({ hx: 2, hy: -4, lean: 14, head: -6, nx: -34, ny: -34, na: 60, fx: 20, fy: -40, fa: 20, gx: -10, gy: 10, ax: 196, sep: 30, bl: 1, back: 1, rage: .5, spin: 30 })],
    [1.52, h({ hx: 4, hy: -8, lean: 10, head: 0, nx: -26, ny: -52, na: 70, fx: 24, fy: -46, fa: 24, gx: 10, gy: 6, ax: 250, sep: 30, bl: 1, rage: 1, spin: 190 })],
    [1.64, h({ hx: 4, hy: 2, lean: 14, head: 0, nx: -40, ny: -24, na: 56, fx: 34, fy: -18, fa: -6, gx: 24, gy: -4, ax: 290, sep: 30, bl: 1, rage: 1, spin: 345 })],
    [1.70, h({ hx: 8, hy: 24, lean: 22, head: -4, nx: -54, na: 32, fx: 44, gx: 38, gy: 12, ax: 344, sep: 32, bl: 1, rage: 1, spin: 360 })],
    [1.76, h({ hx: 10, hy: 34, lean: 30, head: -12, nx: -60, na: 28, fx: 48, gx: 34, gy: 26, ax: 372, sep: 34, bl: 1, rage: 1, spin: 360 })],
    [1.92, h({ hx: 10, hy: 36, lean: 32, head: -16, nx: -60, na: 28, fx: 48, gx: 16, gy: 38, ax: 402, sep: 34, bl: 1, rage: .7, spin: 360 })],
    [2.28, h({ hx: 10, hy: 32, lean: 28, head: -16, nx: -58, na: 24, fx: 46, gx: 14, gy: 40, ax: 402, sep: 36, bl: 1, rage: .2, spin: 360 })]],
];
export const mische = (a: Haltung, b: Haltung, k: number): Haltung => { const o = { ...a }; for (const f of Object.keys(a) as (keyof Haltung)[]) o[f] = mix(a[f], b[f], k); o.back = k < .5 ? a.back : b.back; return o; };
function spur(K: Key[], t: number): Haltung {
  if (t <= K[0]![0]) return { ...K[0]![1] }; const e = K[K.length - 1]!; if (t >= e[0]) return { ...e[1] };
  let i = 0; while (K[i + 1]![0] < t) i++; const [t0, a] = K[i]!, [t1, b] = K[i + 1]!, k = clamp((t - t0) / (t1 - t0)); return mische(a, b, t1 <= 1.76 && t0 >= 1.6 ? k : k * k * (3 - 2 * k));
}
/** Haltung zur Zeit t der Hieb-Zeitachse. */
export function haltung(w: Waffe, hieb: number, t: number): Haltung {
  // Nach dem Hieb zurück in die Ruhe, die Axt nimmt dabei den Weg über den Kopf
  const H = w.hiebe[hieb % w.hiebe.length]!, l = H[H.length - 1]![1]; let ax = l.ax; const near = (x: number, to: number) => x + 360 * Math.round((to - x) / 360);
  return spur([...H, ...w.ende.map(([q, z], i): Key => { ax = i === w.ende.length - 1 ? near(z.ax, ax - 170) : near(z.ax, ax); return [q, { ...z, ax, spin: l.spin }]; })], t);
}
/** Ruhe mit Atem und Wind; kunst = Sekunden seit Beginn des Kunststücks oder -1. */
export function ruhe(w: Waffe, t: number, kunst = -1): Haltung {
  const o = kunst >= 0 ? spur(w.kunst, kunst) : { ...w.ruhe }, b = Math.sin(t * 2.1), c = Math.sin(t * 2.1 - .8);
  o.hy += 2 * b; o.lean += 1.3 * b; o.head += 1.8 * Math.sin(t * 1.05) - .8 * b; o.gy += 1.7 * c; o.ax += 1.8 * c; o.uy += 1.6 * c; o.ux += 1.2 * Math.sin(t * 1.4); return o;
}

/** Kette aus Punkten, die nachschwingt (Schal, Mantel). */
class Band {
  p: P[] = []; o: P[] = []; n: number; l: number; dir: P; grav: number; wind: number; steif: number;
  constructor(n: number, l: number, dir: P, grav: number, wind: number, steif: number) { this.n = n; this.l = l; this.dir = dir; this.grav = grav; this.wind = wind; this.steif = steif; }
  step(a: P, dt: number, t: number, ph: number, rest: P = this.dir): void {
    if (!this.p.length || Math.hypot(a[0] - this.p[0]![0], a[1] - this.p[0]![1]) > 500) { this.p = Array.from({ length: this.n }, (_, i) => [a[0] + this.dir[0] * this.l * i, a[1] + this.dir[1] * this.l * i]); this.o = this.p.map(q => [...q]); }
    const drag = Math.exp(-dt * 5.5); this.p[0] = [...a]; this.o[0] = [...a];
    for (let i = 1; i < this.n; i++) {
      const q = this.p[i]!, u = this.o[i]!, k = i / this.n; let vx = (q[0] - u[0]) * drag, vy = (q[1] - u[1]) * drag; const m = 60; vx = Math.max(-m, Math.min(m, vx)); vy = Math.max(-m, Math.min(m, vy)); this.o[i] = [...q];
      q[0] += vx + (-this.wind * (1 + .55 * Math.sin(t * 5.1 + ph - i * .75)) + 60 * Math.sin(t * 9 + ph * 2 - i)) * k * dt * dt; q[1] += vy + (this.grav + this.wind * .75 * Math.sin(t * 4.3 + ph - i * .95)) * dt * dt;
    }
    for (let it = 0; it < 6; it++) for (let i = 1; i < this.n; i++) {
      const A = this.p[i - 1]!, B = this.p[i]!, dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, c = (d - this.l) / d; if (i === 1) { B[0] -= dx * c; B[1] -= dy * c; } else { A[0] += dx * c * .5; A[1] += dy * c * .5; B[0] -= dx * c * .5; B[1] -= dy * c * .5; }
      if (it === 0 && this.steif) { const s = this.steif * (1 - i / this.n) * Math.min(1, dt * 60); B[0] += (A[0] + rest[0] * this.l - B[0]) * s; B[1] += (A[1] + rest[1] * this.l - B[1]) * s; }
    }
    this.p[0] = [...a];
  }
}
export class Schwung {
  schal = [new Band(9, 15, [-.95, .3], 420, 1500, .10), new Band(8, 14, [-.9, .45], 520, 1250, .10)];
  saum = [new Band(6, 17, [-.72, .72], 800, 620, .30), new Band(6, 17, [-.45, .9], 900, 420, .32), new Band(6, 16, [-.12, 1], 1000, 260, .40), new Band(5, 16, [.42, .9], 1000, 120, .46)];
  haar: P = [0, 0]; hv: P = [0, 0]; private last: P | null = null; private t = 0;
  /** x,y: Fußpunkt der Figur im Bild, damit Schwung aus der echten Bewegung kommt. */
  step(z: Haltung, x: number, y: number, dt: number): void {
    const n = Math.min(6, Math.max(1, Math.ceil(dt / .009))), d = Math.min(.05, dt) / n; const from = this.last ?? [x, y]; if (Math.hypot(from[0] - x, from[1] - y) > 700) { from[0] = x; from[1] = y; }
    const J = gelenke(z);
    for (let i = 1; i <= n; i++) {
      this.t += d; const px = mix(from[0], x, i / n), py = mix(from[1], y, i / n), W = (p: P): P => [p[0] + px, p[1] + py], b = z.lean * R;
      this.schal.forEach((s, k) => s.step(W(add(J.hals, rot([-7, 3 + k * 4], b))), d, this.t, k * 1.9)); const A: P[] = [[-14, -3], [-6, -1], [5, 0], [13, -2]];
      this.saum.forEach((s, k) => s.step(W(add(J.taille, rot(A[k]!, b))), d, this.t, k * .8));
      const vx = d > 0 ? (x - from[0]) / n / d : 0, vy = d > 0 ? (y - from[1]) / n / d : 0; const tx = -clamp(vx / 60, -14, 14) + 2.2 * Math.sin(this.t * 3.1) - 1.5, ty = -clamp(vy / 60, -12, 12) + 1.4 * Math.sin(this.t * 4.3);
      this.hv[0] += ((tx - this.haar[0]) * 190 - this.hv[0] * 15) * d; this.hv[1] += ((ty - this.haar[1]) * 190 - this.hv[1] * 15) * d; this.haar[0] = clamp(this.haar[0] + this.hv[0] * d, -18, 18); this.haar[1] = clamp(this.haar[1] + this.hv[1] * d, -16, 16);
    }
    this.last = [x, y];
  }
}

interface Gelenke { huefte: P; taille: P; brust: P; hals: P; kopf: P; kw: number; sn: P; sf: P; hn: P; hf: P; en: P; ef: P; kn: P; kf: P; fn: P; ff: P; ln: P; lf: P; grip: P; axt: number; }
const ik = (a: P, b: P, l1: number, l2: number, side: number): [P, P] => {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01; const m = (l1 + l2) * .995; if (d > m) { dx *= m / d; dy *= m / d; d = m; } const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), w = Math.atan2(dy, dx) + side * Math.acos(c);
  return [[a[0] + l1 * Math.cos(w), a[1] + l1 * Math.sin(w)], [a[0] + dx, a[1] + dy]];
};
export function gelenke(z: Haltung): Gelenke {
  const b = z.lean * R, huefte: P = [z.hx, -98 + z.hy], taille = add(huefte, rot([0, -13], b)), brust = add(huefte, rot([0, -47], b)), hals = add(huefte, rot([3, -61], b)), kw = b * .55 + z.head * R, kopf = add(hals, rot([2, -5], kw));
  const sn = add(brust, rot([-13, -1], b)), sf = add(brust, rot([12, -3], b)), griff = add(brust, [z.gx, z.gy]), w = z.ax * R, dir: P = [Math.cos(w), Math.sin(w)];
  const [en, hn] = ik(sn, griff, 33, 33, 1), an = add(griff, [dir[0] * z.sep, dir[1] * z.sep]), los = add(brust, [z.ux, z.uy]), [ef, hf] = ik(sf, [mix(an[0], los[0], z.frei), mix(an[1], los[1], z.frei)], 32, 33, 1);
  const g2: P = [hn[0] - dir[0] * z.sl, hn[1] - dir[1] * z.sl], ln = add(huefte, [-6, 2]), lf = add(huefte, [6, 1]), [kn, fn] = ik(ln, [z.nx, z.ny - 8], 47, 46, -1), [kf, ff] = ik(lf, [z.fx, z.fy - 9], 46, 46, -1);
  return { huefte, taille, brust, hals, kopf, kw, sn, sf, hn, hf, en, ef, kn, kf, fn, ff, ln, lf, grip: g2, axt: w };
}

// ---------- Zeichenhilfen ----------
/** Fläche mit hartem Zweitonschatten und Tuschelinie. sx,sy: wohin das Licht zeigt. */
function flaeche(g: G, p: Path2D, base: string, shade: string, sx = 4.5, sy = -2.5, lw = 1.7, ink = C.ink): void {
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = ink; g.lineWidth = lw * 2; g.stroke(p); g.fillStyle = shade; g.fill(p); g.save(); g.clip(p); g.translate(sx, sy); g.fillStyle = base; g.fill(p); g.restore();
}
const linie = (g: G, pts: P[], w: number, col = C.ink) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]!); if (pts.length === 3) g.quadraticCurveTo(...pts[1]!, ...pts[2]!); else for (const q of pts.slice(1)) g.lineTo(...q); g.stroke(); };
/** Weicher Weg durch Punkte. */
function weich(p: Path2D, q: P[], move = true): void {
  if (move) p.moveTo(...q[0]!); else p.lineTo(...q[0]!); for (let i = 0; i + 1 < q.length; i++) { const a = q[Math.max(0, i - 1)]!, b = q[i]!, c = q[i + 1]!, d = q[Math.min(q.length - 1, i + 2)]!; p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c); }
}
/** Glied aus drei Gelenken mit Breiten an sechs Stellen. */
function glied(a: P, m: P, e: P, w: [number, number, number, number, number]): Path2D {
  const n = (p: P, q: P): P => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; }, n1 = n(a, m), n2 = n(m, e), nm: P = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2], ml = Math.hypot(...nm) || 1; nm[0] /= ml; nm[1] /= ml;
  const h1: P = [mix(a[0], m[0], .45), mix(a[1], m[1], .45)], h2: P = [mix(m[0], e[0], .4), mix(m[1], e[1], .4)], S = (k: number): P[] => [[a, n1, w[0]], [h1, n1, w[1]], [m, nm, w[2]], [h2, n2, w[3]], [e, n2, w[4]]].map(([p, q, l]) => [(p as P)[0] + (q as P)[0] * (l as number) * k, (p as P)[1] + (q as P)[1] * (l as number) * k]);
  const p = new Path2D(); weich(p, S(1)); weich(p, S(-1).reverse(), false); p.closePath(); return p;
}
function band(q: P[], w: (k: number) => number, zack = false): Path2D {
  const L: P[] = [], Q: P[] = []; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)]!, b = q[Math.min(q.length - 1, i + 1)]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l = w(i / (q.length - 1)), n: P = [-(b[1] - a[1]) / d * l, (b[0] - a[0]) / d * l]; L.push([p[0] + n[0], p[1] + n[1]]); Q.push([p[0] - n[0], p[1] - n[1]]); });
  const p = new Path2D(); weich(p, L); if (zack) { const e = q[q.length - 1]!, f = q[q.length - 2]!; p.lineTo(mix(e[0], f[0], .9), mix(e[1], f[1], .9)); } weich(p, Q.reverse(), false); p.closePath(); return p;
}
/** Zackige Haarfläche: Tal, Spitze, Tal, Spitze … mit gebogenen Kanten. */
function zacken(q: P[], bend: number, close = true): Path2D {
  const p = new Path2D(); p.moveTo(...q[0]!); for (let i = 1; i < q.length; i++) { const a = q[i - 1]!, b = q[i]!, dx = b[0] - a[0], dy = b[1] - a[1], s = i % 2 ? bend : bend * .45; p.quadraticCurveTo((a[0] + b[0]) / 2 + dy * s, (a[1] + b[1]) / 2 - dx * s, ...b); } if (close) p.closePath(); return p;
}

// ---------- Kopf ----------
/** Kopf in eigenen Einheiten: 100 = Kinn bis Scheitel, (0,0) = Halsansatz. Für das Spiel stark verkleinert, für Bilder groß. */
export function kopf(g: G, haar: P, rage: number, blink: number, lw = 5.4): void {
  const w = (p: P, k: number): P => [p[0] + haar[0] * k * 2.2, p[1] + haar[1] * k * 2.2];
  // Haar hinten: große Zacken nach hinten und oben
  const hinten: P[] = [[36, -84], w([40, -122], .5), [22, -106], w([-4, -158], .8), [-14, -108], w([-66, -146], 1.0), [-34, -92], w([-112, -104], 1.3), [-46, -68], w([-122, -50], 1.4), [-46, -44], w([-104, -4], 1.35), [-36, -26], w([-60, 22], 1.1), [-14, -12], [10, -40]];
  flaeche(g, zacken(hinten, -.10), C.haarS, C.haarT, 9, -9, lw);
  // Hals
  const hals = new Path2D('M-14,-24 L14,-14 L10,16 L-14,16 Z'); flaeche(g, hals, C.hautS, C.hautS, 0, 0, lw * .8);
  // Gesicht im Dreiviertelprofil
  const ges = new Path2D('M-26,-72 C-30,-40 -26,-26 -16,-17 C-6,-8 8,1 19,1 C25,1 31,-7 35,-17 C39,-24 41,-28 41,-34 C41,-39 38,-42 39,-47 C43,-58 42,-74 34,-86 C10,-104 -20,-98 -26,-72 Z');
  flaeche(g, ges, C.haut, C.hautS, 5, -3, lw * .85);
  // Schatten des Ponys auf der Stirn
  g.save(); g.clip(ges); g.fillStyle = C.hautS; g.fill(new Path2D('M-32,-104 L48,-104 L48,-58 L38,-54 L32,-62 L24,-50 L14,-62 L2,-50 L-8,-60 L-18,-34 L-32,-30 Z')); g.restore();
  // Ohr
  flaeche(g, new Path2D('M-24,-50 C-36,-54 -36,-34 -22,-28 Z'), C.haut, C.hautS, 2, -2, lw * .6);
  // Augen
  const zu = clamp(blink), auf = (1 - zu) * (1 + .12 * rage);
  const auge = (cx: number, cy: number, b: number, ho: number, fern: boolean) => {
    // Schmal und schräg: außen hoch, zur Nase hin tief
    const o = ho * auf, k = fern ? -1 : 1, X = (u: number) => cx + b * u * k, Y = (v: number) => cy + o * v, l = new Path2D();
    l.moveTo(X(-1), Y(-.42)); l.quadraticCurveTo(X(-.35), Y(-.98), X(.35), Y(-.56)); l.lineTo(X(1), Y(.02)); l.quadraticCurveTo(X(.72), Y(.74), X(.05), Y(.76)); l.quadraticCurveTo(X(-.72), Y(.62), X(-1), Y(-.42)); l.closePath();
    g.save(); g.fillStyle = '#fff'; g.fill(l); g.clip(l); g.fillStyle = '#b7b0ec'; g.fillRect(cx - b, cy - ho, b * 2, ho * .75);
    const ix = cx + b * (fern ? .02 : .20), iy = cy - ho * .02, ir = ho * .80, V = g.createLinearGradient(0, iy - ir, 0, iy + ir); V.addColorStop(0, '#5a1206'); V.addColorStop(.40, C.augeS); V.addColorStop(.62, C.auge); V.addColorStop(1, '#fff6b8');
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(ix, iy, ir * (fern ? .56 : .80), ir * 1.1, 0, 0, 7); g.fill(); g.fillStyle = V; g.beginPath(); g.ellipse(ix, iy, ir * (fern ? .44 : .66), ir * .95, 0, 0, 7); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(ix, iy, ir * (fern ? .13 : .19) * (1 - .4 * rage), ir * .58, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - ir * .28, iy - ir * .30, ir * .20, ir * .24, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(ix + ir * .24, iy + ir * .42, ir * .11, ir * .13, 0, 0, 7); g.fill(); g.restore();
    const ob = new Path2D(); ob.moveTo(X(-1.32), Y(-.62)); ob.quadraticCurveTo(X(-.4), Y(-1.42), X(.4), Y(-.82)); ob.lineTo(X(1.14), Y(.10)); ob.lineTo(X(.34), Y(-.44)); ob.quadraticCurveTo(X(-.4), Y(-.88), X(-.92), Y(-.36)); ob.closePath(); g.fillStyle = C.ink; g.fill(ob); linie(g, [[X(-.5), Y(.78)], [X(.05), Y(.92)], [X(.6), Y(.74)]], lw * .3);
  };
  auge(4, -35, 13.5, 12.5, false); auge(32, -35.5, 7.4, 12, true);
  // Nase, Mund
  linie(g, [[30, -25], [32.5, -20], [28.5, -18.5]], lw * .34, '#a2485c');
  if (rage > .45) { const m = new Path2D('M12,-14 Q22,-17 31,-13 Q30,-3 21,-3 Q14,-4 12,-14 Z'); g.fillStyle = '#6a1030'; g.fill(m); g.save(); g.clip(m); g.fillStyle = '#fff'; g.fillRect(8, -17, 28, 4.6); g.restore(); g.strokeStyle = C.ink; g.lineWidth = lw * .34; g.stroke(m); } else linie(g, [[15, -9], [22, -8.5], [30, -12]], lw * .42);
  // Pony: lange spitze Strähnen vor dem Gesicht
  const pony: P[] = [[-36, -66], w([-44, -10], .5), [-21, -46], w([-20, -22], .4), [-7, -62], w([9, -38], .35), [12, -70], w([23, -27], .4), [25, -70], w([46, -52], .45), [40, -84], w([48, -104], .5), [28, -104], w([14, -148], .6), [-2, -108], w([-40, -136], .8), [-26, -96], w([-78, -92], .9), [-38, -76]];
  flaeche(g, zacken(pony, -.09), C.haar, C.haarS, 5, -7, lw);
  // Glanzband im Haar
  g.save(); g.clip(zacken(pony, -.09)); linie(g, [[-34, -84], [-14, -96], [8, -92]], lw * .9, '#ffffff'); g.strokeStyle = C.haarS; g.lineWidth = lw * .4; for (const [a, b, c] of [[[-20, -96], [-22, -78], [-24, -62]], [[0, -100], [2, -84], [4, -66]], [[20, -100], [24, -86], [25, -72]]] as [P, P, P][]) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); } g.restore();
  // Brauen liegen im Anime über dem Haar
  const br = 3.5 * rage; g.fillStyle = C.ink; g.fill(new Path2D(`M-15,-58 Q2,${-61 + br * .4} 19,${-49 + br} L18,${-45 + br} Q2,${-54.5 + br * .5} -15,-58 Z`)); g.fill(new Path2D(`M27,${-49 + br} Q34,${-57} 43,-58.5 Q35,${-52 + br * .5} 27.5,${-45 + br} Z`));
}

// ---------- Axt ----------
function axt(g: G, bl: number, glut = 0, lw = 1.8): void {
  // Stiel entlang +x ab der hinteren Hand, Blatt bei 104..150
  const st = new Path2D('M-34,-3 L142,-3 L142,3 L-34,3 Z'); flaeche(g, st, C.stiel, C.stielS, 0, -2, lw); for (const x of [-14, -2, 10, 22, 34, 46]) linie(g, [[x, -3], [x + 5, 3]], 1.5, C.gold); flaeche(g, new Path2D('M-44,0 L-34,-6 L-28,0 L-34,6 Z'), C.gold, C.goldS, 1, -1, lw * .8);
  g.save(); g.scale(1, bl >= 0 ? Math.max(.18, bl) : Math.min(-.18, bl));
  // Gegendorn
  flaeche(g, new Path2D('M108,-4 Q104,-22 92,-34 Q116,-28 128,-4 Z'), C.stahl, C.stahlS, 2, 1, lw);
  // Großes Mondblatt (Schneide bei +y)
  const b = new Path2D('M106,2 Q100,24 74,42 Q92,66 124,68 Q160,64 178,30 Q152,30 136,2 Z'); flaeche(g, b, C.stahl, C.stahlS, -3, -5, lw);
  g.save(); g.clip(b); g.fillStyle = C.stahlD; g.fill(new Path2D('M112,0 Q112,20 100,34 Q120,44 146,32 Q134,20 131,0 Z')); g.fillStyle = C.futter; g.fill(new Path2D('M118,4 Q119,18 112,28 Q122,33 134,27 Q127,18 126,4 Z')); g.strokeStyle = C.schneide; g.lineWidth = 9; g.beginPath(); g.moveTo(72, 42); g.quadraticCurveTo(92, 67, 124, 68); g.quadraticCurveTo(160, 64, 180, 30); g.stroke(); if (glut) { g.globalAlpha = glut; g.strokeStyle = '#ffe37a'; g.lineWidth = 16; g.stroke(); } g.restore();
  g.restore(); flaeche(g, new Path2D('M103,-6 L109,-6 L109,6 L103,6 Z M130,-6 L136,-6 L136,6 L130,6 Z'), C.gold, C.goldS, 1, -1, lw * .7);
}

export const WAFFEN: Record<WaffenId, Waffe> = { axt: { ruhe: AXT_RUHE, kunst: AXT_KUNST, hiebe: HIEBE, ende: ENDE, male: axt } };

// ---------- Ganze Figur ----------
export interface Extra { blink: number; glut: number; }
export function zeichne(g: G, w: Waffe, z: Haltung, s: Schwung, x: number, y: number, e: Extra): void {
  const J = gelenke(z), b = z.lean * R, L = (q: P[]): P[] => q.map(p => [p[0] - x, p[1] - y]), B = (p: P): P => add(J.huefte, rot(p, b));
  g.save(); if (z.spin % 360) { const k = Math.cos(z.spin * R); g.translate(z.hx, 0); g.scale(Math.abs(k) < .2 ? .2 * (k < 0 ? -1 : 1) : k, 1); g.translate(-z.hx, 0); }
  const axe = () => { g.save(); g.translate(...J.grip); g.rotate(J.axt); w.male(g, z.bl, e.glut); g.restore(); };
  const hand = (p: P, v: number) => { g.save(); g.translate(...p); g.rotate(v); flaeche(g, new Path2D('M-7,-6 Q0,-9 7,-6 Q9,0 7,6 Q0,9 -7,6 Q-9,0 -7,-6 Z'), C.hemd, C.hemdS, 1.5, -2, 2); linie(g, [[-1.5, -6], [-1.5, 5]], 1.1); linie(g, [[3, -6], [3, 5]], 1.1); g.restore(); };
  const arm = (a: P, m: P, h_: P, fern: boolean) => {
    flaeche(g, glied(a, m, h_, [7.8, 7.6, 6.2, 7.4, 8.4]), fern ? C.mantelS : C.mantel, fern ? '#12135e' : C.mantelS, 2, -2.5);
    const u: P = [mix(m[0], h_[0], .66), mix(m[1], h_[1], .66)], v: P = [mix(m[0], h_[0], .86), mix(m[1], h_[1], .86)]; flaeche(g, glied(u, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], v, [8.6, 8.8, 9.2, 9.6, 10]), C.gold, C.goldS, 2, -2, 1.8);
  };
  const bein = (a: P, k: P, f: P, w: number, fern: boolean) => {
    flaeche(g, glied(a, k, f, [11.5, 10.5, 7, 7, 5]), fern ? C.hoseS : C.hose, C.hoseS, 3, -1);
    const u: P = [mix(k[0], f[0], .18), mix(k[1], f[1], .18)]; flaeche(g, glied(u, [mix(k[0], f[0], .6), mix(k[1], f[1], .6)], f, [9, 8.5, 7.2, 6.2, 5.6]), fern ? C.stiefelS : C.stiefel, fern ? '#7674c4' : C.stiefelS, 3, -1);
    g.save(); g.translate(...f); g.rotate(w * R); flaeche(g, new Path2D('M-7,-7 L5,-7 Q9,0 22,5 Q25,9 20,9 L-3,8 L-5,9 L-9,9 Q-10,1 -7,-7 Z'), fern ? C.stiefelS : C.stiefel, fern ? '#7674c4' : C.stiefelS, 2, -3); linie(g, [[-8, 8.4], [20, 8.4]], 1.8, C.goldS); g.restore();
    const o: P = [mix(k[0], f[0], .16), mix(k[1], f[1], .16)], o2: P = [mix(k[0], f[0], .28), mix(k[1], f[1], .28)]; flaeche(g, glied(o, [(o[0] + o2[0]) / 2, (o[1] + o2[1]) / 2], o2, [10.5, 10.5, 10.5, 9.8, 9.4]), C.gold, C.goldS, 2, -1, 1.8);
  };
  // Hinten: Schal, Futter des Mantels
  const S1 = L(s.schal[0]!.p), S2 = L(s.schal[1]!.p), M = s.saum.map(q => L(q.p));
  flaeche(g, band(S2, k => 5 + 5 * Math.sin(Math.min(1, k * 1.3) * 2.2), true), C.schalS, '#076a86', 0, -3); flaeche(g, band(S1, k => 5.5 + 7 * Math.sin(Math.min(1, k * 1.2) * 2.1), true), C.schal, C.schalS, 1, -4);
  const tuch = (a: P[], q: P[], zack: number): Path2D => { const p = new Path2D(); weich(p, a); const A = a[a.length - 1]!, Q = q[q.length - 1]!; p.lineTo(mix(A[0], Q[0], .5), mix(A[1], Q[1], .5) - zack); weich(p, q.slice().reverse(), false); p.closePath(); return p; };
  flaeche(g, tuch(M[1]!, M[3]!, 10), C.futterS, '#075a78', 2, 0);
  const hinter = z.back > .75, mitte = !hinter && z.back > .25, fw = z.frei > .5 ? Math.atan2(J.hf[1] - J.ef[1], J.hf[0] - J.ef[0]) + 1.57 : J.axt;
  if (hinter) axe();
  arm(J.sf, J.ef, J.hf, true); if (hinter || z.frei > .5) hand(J.hf, fw);
  bein(J.lf, J.kf, J.ff, z.fa, true); bein(J.ln, J.kn, J.fn, z.na, false);
  // Rumpf: helles Hemd, offener Mantel, goldene Gurte
  const pth = (q: P[], close = true) => { const p = new Path2D(); weich(p, q.map(B)); if (close) p.closePath(); return p; };
  flaeche(g, pth([[-15, 4], [-13, -14], [-20, -44], [-10, -56], [8, -57], [18, -46], [15, -28], [11, -12], [13, 5], [0, 8], [-15, 4]]), C.hemd, C.hemdS, 3, -2);
  linie(g, [B([6, -52]), B([10, -30]), B([6, -8])], 1.4, C.hemdS); 
  // Mantelschoß nah und seitlich
  flaeche(g, tuch(M[0]!, M[2]!, 14), C.mantel, C.mantelS, 4, -1); linie(g, M[1]!.slice(0, 4), 1.4, C.mantelS);
  const kante = M[2]!; g.strokeStyle = C.gold; g.lineWidth = 2.6; g.beginPath(); kante.forEach((p, i) => i ? g.lineTo(p[0] - 1.8, p[1]) : g.moveTo(p[0] - 1.8, p[1])); g.stroke();
  // Mantel oben: Rücken und nahe Schulter, vorn offen
  flaeche(g, pth([[-17, 5], [-15, -14], [-22, -42], [-16, -56], [-2, -58], [-1, -44], [-2, -26], [2, -8], [5, 5], [-6, 8], [-17, 5]]), C.mantel, C.mantelS, 4, -3); linie(g, [B([-1, -56]), B([-3, -28]), B([5, 5])], 2.4, C.gold);
  flaeche(g, pth([[14, -56], [20, -46], [17, -26], [13, -10], [15, 4], [11, 5], [9, -10], [12, -28], [11, -46]]), C.mantel, C.mantelS, 2, -2, 1.8);
  // Gürtel
  flaeche(g, pth([[-17, -7], [-2, -4], [14, -8], [15, 0], [-1, 4], [-17, 0]]), C.stielS, C.ink, 0, -2, 1.8); flaeche(g, pth([[1, -5], [9, -6], [10, 2], [2, 3]]), C.gold, C.goldS, 1, -1, 1.6);
  if (mitte) axe();
  // Kopf
  g.save(); g.translate(...J.kopf); g.rotate(J.kw); g.scale(.43, .43); kopf(g, s.haar, z.rage, e.blink, 3.9); g.restore();
  // Schal um den Hals und Kragen
  const HA = (p: P) => add(J.hals, rot(p, b)), sw = new Path2D(); weich(sw, ([[-17, -2], [-6, -8], [8, -6], [17, -4], [16, 5], [4, 10], [-10, 9], [-18, 5], [-17, -2]] as P[]).map(HA)); sw.closePath(); flaeche(g, sw, C.schal, C.schalS, 2, -4); linie(g, [HA([-13, 1]), HA([0, 5]), HA([13, 0])], 1.6, C.schalS);
  // Schulterplatte und naher Arm mit Axt davor
  if (!hinter && !mitte) { axe(); if (z.frei <= .5) hand(J.hf, J.axt); }
  arm(J.sn, J.en, J.hn, false); hand(J.hn, J.axt);
  g.save(); g.translate(...J.sn); g.rotate(Math.atan2(J.en[1] - J.sn[1], J.en[0] - J.sn[0]) * .6 - .9 + b * .4); flaeche(g, new Path2D('M-14,3 Q-13,-14 3,-14 Q16,-11 16,5 Q2,-1 -14,3 Z'), C.stiefel, C.stiefelS, 3, -3); linie(g, [[-13, 3], [2, -2], [15, 5]], 2.4, C.gold); g.restore();
  g.restore();
}
