/** Bühne: Figuren, Posen und Effekte über der Zeit. Kennt keine Spielregeln. */
import { K } from './shaders.ts';
import { Renderer } from './gl.ts';
import { FALL, ZERFALL, clipOver, frameOf } from './figures.ts';
import { World } from './world.ts';
import type { Clip } from './figures.ts';
import type { Atlas, Sprite, V3 } from './gl.ts';

const EL = 33 * Math.PI / 180, SE = Math.sin(EL), CE = Math.cos(EL), PPU = 69;
export const w2s = (x: number, y: number, z = 0): [number, number] => [960 + PPU * x, 540 - PPU * (y * SE + (z - 1.3) * CE)];
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (t: number) => t * t * (3 - 2 * t);
const rnd = (a = 0, b = 1) => a + (b - a) * Math.random();

type Pal = readonly [V3, V3, V3];
export const GOLD: Pal = [[1, .95, .80], [1, .62, .16], [.95, .22, .05]], ICE: Pal = [[.92, .98, 1], [.25, .62, 1], [.16, .14, .95]],
  STORM: Pal = [[1, .97, .88], [1, .68, .28], [.80, .24, .10]], TEAL: Pal = [[.88, 1, .98], [.10, .88, .80], [.03, .38, .55]],
  LEAF: Pal = [[.95, 1, .82], [.45, .95, .38], [.10, .45, .16]], RED: Pal = [[1, .82, .74], [1, .16, .10], [.62, .02, .06]], MIST: Pal = [[.92, 1, .96], [.45, .95, .82], [.20, .30, .75]];
export const FIRE = w2s(-10.2, 2.6, .35);

/** Vorübergehende Bewegung einer Figur. */
interface Mod { t0: number; dur: number; f: (p: number, q: number, o: Pose) => void; }
interface Pose { x: number; y: number; z: number; rot: number; sq: number; wh: number; hi: number; tint: [number, number, number, number]; }
export class Actor {
  key: string; sprite: string; x: number; y: number; scale: number; flip: number; left: boolean; size: number; float: boolean;
  mods: Mod[] = []; dead = 0; born = -9; phase = rnd(0, 6); al = 1; shadow: number; hi = 0; clip: Clip | null = null;
  constructor(o: { key: string; sprite: string; x: number; y: number; left: boolean; size?: number; scale?: number; flip?: number; float?: boolean; shadow?: number }) {
    this.key = o.key; this.sprite = o.sprite; this.x = o.x; this.y = o.y; this.left = o.left; this.size = o.size ?? 1.9; this.scale = o.scale ?? 1; this.flip = o.flip ?? 1; this.float = !!o.float; this.shadow = o.shadow ?? 48;
  }
  /** Bildpunkt auf Höhe z. */
  at(z: number): [number, number] { return w2s(this.x, this.y, z); }
}
/** Der Held: Bildfolge aus dem Look-Clip, in Clip-Sekunden. */
interface HeroMove { t0: number; from: number; tx: number; ty: number; hit: number; leave: number; speed: number; chainFrom: { x: number; y: number } | null; back: number; }
/** Spitze des Schirms der Priesterin, wenn sie ihn hebt (aus dem Modell abgelesen). */
const TIPX = -.19, TIPY = -.69, TIPZ = 3.72;
interface Fx { t0: number; dur: number; f: (q: number, p: number) => void; }

const HERO = { x: -5, y: -.3 };
export const TROOP_POS: [number, number][] = [[-7.4, 1.5], [-7.2, -2.8], [-9.6, -1.0]];
export const ENEMY_POS: [number, number][] = [[4.2, -.3], [6.2, 2.4], [6.6, -2.7], [8.8, 2.5], [9.7, -.9]];

export class Stage {
  r: Renderer; world: World; t = 0; actors = new Map<string, Actor>(); fx: Fx[] = []; hero: Actor; atlas: Record<string, Atlas>;
  calm = false; dimTo = 0; private dimNow = 0; private shakes: { t0: number; s: number }[] = []; private punch: { t0: number; a: number; x: number; y: number }[] = [];
  private move: HeroMove | null = null; private heroFrames: number[]; heroAlive = true; heroVisible = true; shield = 0; charge = 0; ready = false; stageTint: V3 = [1, 1, 1];
  veil = 0; private veilNow = 0; stains: [number, number, number, number][] = []; heroDown = 0; fire = 1;

  constructor(r: Renderer, atlas: Record<string, Atlas>) {
    this.r = r; this.atlas = atlas; this.world = new World(atlas.umg!, w2s); this.heroFrames = Object.keys(atlas.hero!.f).map(Number).filter(f => f < 180).sort((a, b) => a - b);
    this.hero = new Actor({ key: 'main', sprite: '180', x: HERO.x, y: HERO.y, left: true, size: 2.95, shadow: 62 });
  }
  reset(): void { this.actors.clear(); this.fx = []; this.move = null; this.heroDown = 0; this.heroAlive = true; this.shield = 0; this.charge = 0; this.stains = []; this.hero.mods = []; this.dimTo = 0; this.shakes = []; this.punch = []; this.hero.x = HERO.x; this.hero.y = HERO.y; }
  actor(key: string): Actor { return key === 'main' ? this.hero : this.actors.get(key) ?? this.hero; }
  /** Angriffsbewegung: `hit` Sekunden bis zum Einschlag, danach `hold` halten und `back` zurueck. */
  act(a: Actor, hit: number, back = .35, hold = .08): void { a.clip = { n: 'a', t0: this.t, hit, back, hold }; }
  mod(a: Actor, dur: number, f: Mod['f'], delay = 0): void { a.mods.push({ t0: this.t + delay, dur, f }); }
  run(dur: number, f: Fx['f'], delay = 0): void { this.fx.push({ t0: this.t + delay, dur, f }); }
  after(delay: number, f: () => void): void { let done = false; this.fx.push({ t0: this.t + delay, dur: 1e-3, f: () => { if (!done) { done = true; f(); } } }); }
  shake(s: number, delay = 0): void { this.shakes.push({ t0: this.t + delay, s: this.calm ? s * .35 : s }); }

  // ---------- Held ----------
  /** Startet einen Hieb. Liefert die Sekunden bis zum Einschlag. */
  strike(target: Actor, speed: number): number {
    const tx = target.x - 2.35 - (target.size > 3 ? .7 : 0), ty = target.y, away = this.move && this.t - this.move.t0 < this.move.leave + .15 ? { x: this.hero.x, y: this.hero.y } : null;
    const from = away ? 1.36 : 1.13, v = 1.75 * speed, hit = (1.74 - from) / v;
    this.move = { t0: this.t, from, tx, ty, hit, leave: hit + .42 / speed, speed: v, chainFrom: away, back: .62 / Math.max(1, speed * .8) };
    if (!away) this.dust(HERO.x, HERO.y, (1.3 - from) / v);
    // Aufladen der Klinge
    this.run(hit * .55, (q, p) => { const [x, y] = w2s(this.hero.x, this.hero.y, 1.0); this.r.add.glow(x - 30, y + 40, 110, [1, .4, .1], 1.0 * p); });
    return hit;
  }
  private heroPose(): { f: string; x: number; y: number; z: number; ghost: boolean } {
    const idle = () => ({ f: String(180 + Math.floor((this.t % 2) * 5) % 10 * 6), x: HERO.x, y: HERO.y, z: 0, ghost: false });
    const m = this.move; if (!m) return idle();
    const q = this.t - m.t0; let tq: number, x: number, y: number, z = 0; const sx = m.chainFrom?.x ?? HERO.x, sy = m.chainFrom?.y ?? HERO.y;
    if (q < m.leave) {
      tq = Math.min(m.from + q * m.speed, q < m.hit ? 1.74 : 1.74 + (q - m.hit) * .9);
      const p = seg(tq, m.chainFrom ? 1.36 : 1.3, 1.64); x = sx + (m.tx - sx) * p; y = sy + (m.ty - sy) * p; z = (m.chainFrom ? 1.2 : 2.2) * 4 * p * (1 - p);
    } else {
      const p = (q - m.leave) / m.back; if (p >= 1) { if (p < 1.5) { this.move = null; this.dust(HERO.x, HERO.y, 0); } return idle(); }
      tq = 2.40 + p * .78; const k = seg(tq, 2.45, 2.87), e = ease(k); x = m.tx + (HERO.x - m.tx) * e; y = m.ty + (HERO.y - m.ty) * e; z = 1.3 * 4 * k * (1 - k);
    }
    const want = tq * 30; let best = this.heroFrames[0]!; for (const f of this.heroFrames) if (Math.abs(f - want) < Math.abs(best - want)) best = f;
    return { f: String(best), x, y, z, ghost: z > .4 };
  }

  // ---------- Effekte ----------
  bolt(pts: [number, number][], pal: Pal, amp: number, w: number, jag: number, branches: number): void {
    const L = this.r.lines;
    const md = (a: [number, number], b: [number, number], d: number, r: number): [number, number][] => {
      let P = [a, b]; for (let k = 0; k < d; k++) { const Q = [P[0]!]; for (let i = 0; i + 1 < P.length; i++) { const p = P[i]!, q = P[i + 1]!, o = (Math.random() + Math.random() - 1) * r * 1.6, dx = q[0] - p[0], dy = q[1] - p[1]; Q.push([(p[0] + q[0]) / 2 - dy * o, (p[1] + q[1]) / 2 + dx * o], q); } P = Q; } return P;
    };
    const put = (P: [number, number][], w0: number, a: number) => { for (let i = 0; i + 1 < P.length; i++) L.seg(K.LINE, P[i]![0], P[i]![1], P[i + 1]![0], P[i + 1]![1], w0, 10 + w0 * 7, pal[0], pal[1], pal[2], a); };
    for (let i = 0; i + 1 < pts.length; i++) {
      const M = md(pts[i]!, pts[i + 1]!, pts.length > 2 ? 3 : 6, jag); put(M, w, amp);
      const len = Math.hypot(pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1]), ang = Math.atan2(pts[i + 1]![1] - pts[i]![1], pts[i + 1]![0] - pts[i]![0]);
      for (let b = 0; b < branches; b++) { const p = M[Math.floor(rnd(.1, .86) * (M.length - 1))]!, a = ang + (Math.random() < .5 ? -1 : 1) * rnd(.35, 1), l = len * rnd(.08, .26), e: [number, number] = [p[0] + l * Math.cos(a), p[1] + l * Math.sin(a)]; put(md(p, e, 4, jag * 1.3), w * .34, amp * .85); }
    }
  }
  sparks(x: number, y: number, n: number, pal: Pal, o: { sp?: [number, number]; ang?: [number, number]; life?: [number, number]; grav?: number; w?: number; drag?: number } = {}, delay = 0): void {
    const sp = o.sp ?? [200, 1000], ang = o.ang ?? [0, 6.28], life = o.life ?? [.2, .65], g = o.grav ?? 900, d = o.drag ?? 3.1, w = o.w ?? 3;
    const P = Array.from({ length: n }, () => { const a = rnd(...ang); return { c: Math.cos(a), s: Math.sin(a), v: rnd(...sp), l: rnd(...life), w: rnd(.6, 1) * w }; });
    this.run(life[1], q => { for (const p of P) { if (q > p.l) continue; const f = (z: number) => { const k = p.v * (1 - Math.exp(-d * z)) / d; return [x + p.c * k, y + p.s * k + g * z * z / 2] as const; }; const a = f(Math.max(0, q - .045)), b = f(q); this.r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], Math.max(.8, p.w * (1 - q / p.l)), 12, pal[0], pal[1], pal[2], 1); } }, delay);
  }
  dust(wx: number, wy: number, delay: number): void {
    const [x, y] = w2s(wx, wy), s = rnd(0, 50);
    this.run(.5, (q, p) => { for (let i = 0; i < 4; i++) { const r = 34 + 70 * q; this.r.img.box(K.SMOKE, x + (i - 1.5) * (26 + 120 * q), y - 6 - 14 * q, r, r * .7, 1, 1, [i + s], [.33, .28, .34], undefined, undefined, .5 * (1 - p)); } }, delay);
  }
  smoke(x: number, y: number, dur: number, col: V3, al: number, r0: number, rise: number): void {
    const s = rnd(0, 90); this.run(dur, (q, p) => { for (let j = 0; j < 3; j++) { const r = r0 + 75 * q; this.r.front.box(K.SMOKE, x + (j - 1) * 30, y - 30 - rise * q - j * 18, r, r, 1, 1, [s + j], col, undefined, undefined, al * (1 - p) * Math.min(1, q * 8)); } });
  }
  flash(x: number, y: number, r: number, c: V3, amp: number, dur: number, light = 0, delay = 0, sq = 1): void {
    this.run(dur, (q, p) => { const k = (1 - p) ** 1.6 * (this.calm ? .55 : 1); this.r.add.glow(x, y, r, c, amp * k, sq); if (light) this.r.lights.push({ x, y, r: 620, s: light * k, c }); }, delay);
  }
  ring(x: number, y: number, r0: number, r1: number, c: V3, dur: number, sq = .42, amp = 1.2, delay = 0): void {
    this.run(dur, (q, p) => { const r = r0 + (r1 - r0) * (1 - Math.exp(-p * 3.2)); this.r.add.box(K.RING, x, y, r * 1.2, r * 1.2 * sq, 1.2, 1.2, [.05 + 8 / r], c, undefined, undefined, amp * (1 - p)); }, delay);
  }
  slash(a: Actor, big: boolean, pal: Pal = GOLD): void {
    const [x, y] = w2s(a.x - .9, a.y, Math.min(2.2, a.size * .55 + .55)), R = big ? 262 : 150;
    this.run(.42, q => {
      const p = Math.min(1, q / .08), a1 = -128 + 196 * ease(p), a0 = -128 + 178 * ease(clamp((q - .08) / .34)) * .6, er = seg(q, .17, .42) * 1.05;
      this.r.add.box(K.CRES, x, y, R * 1.35, R * 1.35 * .92, R * 1.35, R * 1.35, [R, a0, a1, er], pal[0], pal[1], pal[2], 1, -.12);
      if (big) this.r.add.box(K.CRES, x + 4, y + 4, 190 * 1.35, 190 * 1.13, 190 * 1.35, 190 * 1.35, [190, a0 + 6, a1 - 5, Math.min(1.05, er * 1.25)], [1, .9, .75], [.9, .87, .8], [.45, .44, .5], .5, -.12);
    });
  }
  impact(a: Actor, power: number, big: boolean): void {
    const [x, y] = a.at(a.size * .5), [gx, gy] = a.at(0);
    this.world.druck(gx, gy, .35 + .5 * power * (big ? 1 : .4), this.t);
    this.flash(x, y, big ? 230 : 130, [1, .55, .2], big ? 2.2 : 1.3, .3, big ? 2.2 : 1.1);
    const rays = Array.from({ length: big ? 12 : 6 }, (_, i) => ({ a: i * 6.28 / (big ? 12 : 6) + rnd(-.2, .2), l: rnd(150, 340) * (big ? 1 : .5) }));
    this.run(.13, q => { for (const r of rays) { const l = r.l * (1 - Math.exp(-q * 22)); for (const z of [.3, .45, .6, .75, .9]) this.r.lines.seg(K.LINE, x + l * z * Math.cos(r.a), y + l * z * Math.sin(r.a) * .8, x + l * (z + .15) * Math.cos(r.a), y + l * (z + .15) * Math.sin(r.a) * .8, 9 * (1 - z) ** 1.3 + .6, 14, ...GOLD, Math.exp(-q * 6)); } });
    this.sparks(x, y, big ? 50 : 18, GOLD, { sp: [260, big ? 1500 : 800], ang: [-2.2, .9], life: [.2, .6], grav: 1100, drag: 3.4 });
    if (big) { this.ring(gx, gy, 60, 360, [1, .5, .2], .35); this.smoke(gx, gy, .6, [.36, .30, .34], .4, 46, 20); }
    this.shake(big ? 17 * power : 6);
    if (big && !this.calm) { const t0 = this.t; this.run(.05, () => { if (this.t - t0 < .05) this.r.impact = [x, y, 1]; }); this.punch.push({ t0: this.t, a: .045, x, y }); }
  }
  flinch(a: Actor, k: number, white = true): void { if (a !== this.hero && !a.dead && (!a.clip || a.clip.n === 't' || clipOver(a.clip, this.t))) a.clip = { n: 't', t0: this.t, hit: .13, back: .13, hold: 0 };
    const d = a.left ? -1 : 1; this.mod(a, .45, (p, q, o) => { o.x += d * .45 * k * Math.exp(-q * 8); o.rot += d * .14 * k * Math.exp(-q * 9) * Math.cos(q * 26); if (white && q < .07 && !this.calm) o.wh = 1; });
  }
  blood(a: Actor, n: number, dir = 1): void {
    const [x, y] = a.at(a.size * .45), fl = w2s(a.x, a.y)[1];
    const P = Array.from({ length: n }, () => { const g = -.62 + (Math.random() + Math.random() + Math.random() - 1.5) * .85; return { c: Math.cos(g) * dir, s: Math.sin(g), v: rnd(100, 960), w: 4 + 12 * Math.random() ** 4, f: fl + rnd(-14, 40) }; });
    this.run(1.0, (q, p) => { for (const d of P) { const f = (z: number) => { const k = d.v * (1 - Math.exp(-2.4 * z)) / 2.4; return [x + d.c * k, y + d.s * k + 525 * z * z] as const; }; const b = f(q), c = f(Math.max(0, q - .03 * Math.max(.15, 1 - q * 1.6))); if (b[1] > d.f) continue; const w = d.w * (1 - .6 * Math.min(1, q)); this.r.front.seg(K.BLOOD, c[0], c[1], b[0], b[1], w, w * .5 + 1, [.62, .02, .04], RED[1], RED[2], 1 - clamp((p - .8) / .2)); } });
    this.stains.push([w2s(a.x + dir * .7, a.y)[0], fl, 70 + n * .5, 1]); if (this.stains.length > 4) this.stains.shift();
  }
  /** Himmelsblitz auf eine Figur. */
  skyBolt(a: Actor, delay = 0, pal: Pal = STORM): void {
    const [x, y] = a.at(a.size * .55), [gx, gy] = a.at(.05), x0 = x - rnd(60, 190), sd = rnd(0, 900);
    this.run(.16, (q, p) => this.r.add.glow(x, y + 30, 110, [1, .6, .2], .9 * p), Math.max(0, delay - .16));
    let salt = 0, last = -1;
    this.run(.42, q => {
      const n = Math.floor(q * 30) >> 1; if (n !== last) { last = n; salt = Math.random(); } const I = Math.exp(-q * 7) * (q < .05 || salt > .3 || this.calm ? 1 : .45) * (this.calm ? .6 : 1);
      if (q < .34) this.bolt([[x0, -40], [x, y + 18]], pal, Math.min(1.25, Math.max(.12, I) * 1.5), q < .07 ? 9 : 6, .13, q < .2 ? 7 : 3); if (q < .1) this.bolt([[x0 + 60, -40], [x, y + 18]], pal, .55, 4, .16, 3);
      this.r.add.box(K.CLOUD, x0, 145, 1200, 145, 1200 / 520, 1, [sd], [1, .62, .34], undefined, undefined, I * 1.25);
      this.r.add.glow(gx, gy, 300, [1, .62, .22], 1.5 * I, .45); this.r.add.glow(x, y + 20, 150, [1, .85, .55], 1.8 * I); this.r.lights.push({ x: x - 20, y: y - 120, r: 820, s: 3 * I, c: [1, .74, .34] });
      for (let j = 0; j < 4; j++) { const an = rnd(0, 6.28), l = rnd(70, 190); this.bolt([[gx, gy], [gx + l * Math.cos(an), gy + l * .42 * Math.sin(an)]], GOLD, .7 * I, 1.6, .2, 0); }
    }, delay);
    this.sparks(gx, gy - 14, 40, GOLD, { sp: [200, 1100], ang: [-3, -.14], life: [.25, .8], grav: 1300, drag: 3 }, delay);
    this.run(1.4, (q, p) => this.r.add.box(K.CRACK, gx, gy, 110, 46, 1, 1, [sd], [1, .36, .08], undefined, undefined, 1.5 * (1 - p)), delay);
    this.after(delay, () => { this.world.druck(gx, gy, 1.5, this.t); this.shake(11); this.smoke(x, y + 20, 1.2, [.17, .15, .22], .36, 50, 130); });
  }
  /** Kettenblitz der Priesterin: vom Schirm zum ersten Ziel und weiter. */
  arc(from: () => [number, number], to: Actor[], stagger: number, hold: number, pal: Pal = ICE): void {
    const pts = to.map(a => a.at(a.size * .5));
    pts.forEach((b, i) => {
      const t0 = i * stagger; this.run(.13 + hold + (pts.length - 1 - i) * stagger, (q) => {
        const p = clamp(q / .13), a = i ? pts[i - 1]! : from(), n = i ? 5 : 9, C: [number, number][] = [];
        for (let k = 0; k <= Math.max(1, Math.round(n * p)); k++) { const u = k / n; C.push(i ? [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 46 * Math.sin(Math.PI * u)] : [a[0] + (b[0] - a[0]) * u, (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * (Math.min(a[1], b[1]) - 215) + u * u * b[1]]); }
        const am = q < .25 ? 1.1 : .6; for (let k = 1; k < C.length - 1; k++) { C[k]![0] += rnd(-9, 9); C[k]![1] += rnd(-9, 9); } this.bolt(C, pal, am, 5.5, .13, 0); this.bolt(C, pal, am * .6, 2, .22, Math.random() < .5 ? 1 : 0);
        const h = C[C.length - 1]!; if (p < 1) this.r.add.glow(h[0], h[1], 120, [.6, .85, 1], 2.4);
        else { const k = Math.exp(-(q - .13) * 8); this.r.add.glow(b[0], b[1], 170, [.3, .6, 1], 2.2 * k + .3); this.r.lights.push({ x: b[0], y: b[1] - 20, r: 520, s: 1.8 * (.35 + .65 * k), c: [.22, .52, 1] }); for (let j = 0; j < 3; j++) { const a1 = rnd(0, 6.28), a2 = a1 + rnd(.8, 2); this.bolt([[b[0] + 44 * Math.cos(a1), b[1] + 62 * Math.sin(a1)], [b[0] + 44 * Math.cos(a2), b[1] + 62 * Math.sin(a2)]], pal, .75, 2, .28, 0); } }
      }, t0);
      this.sparks(b[0], b[1], 36, pal, { sp: [250, 1200], grav: 500, drag: 2.8, life: [.2, .6] }, t0 + .13); this.after(t0 + .13, () => this.shake(6));
    });
  }
  priestCharge(a: Actor, dur: number): void {
    this.act(a, .16, .35, Math.max(.1, dur - .3));
    this.run(dur, (q) => {
      const ch = Math.min(1, q * 7) * (1 - seg(q, dur - .2, dur)), [tx, ty] = this.priestTip(a); const R = 170, R_ = this.r;
      R_.add.box(K.SWIRL, tx, ty, R, R * .62, R, R, [], ...ICE, ch); R_.add.glow(tx, ty, 130, [.25, .5, 1], ch); R_.add.glow(tx, ty, 34, [.8, .95, 1], 2.6 * ch); R_.lights.push({ x: tx, y: ty + 40, r: 520, s: 1.7 * ch, c: [.22, .5, 1] });
      for (let j = 0; j < 4; j++) { const an = rnd(0, 6.28), l = rnd(50, 135) * ch; this.bolt([[tx, ty], [tx + l * Math.cos(an), ty + l * Math.sin(an) * .8]], ICE, .7 * ch, 1.8, .22, 0); }
    });
  }
  /** Schirmspitze in der gehobenen Haltung. */
  priestTip(a: Actor): [number, number] { return w2s(a.x + TIPX, a.y + TIPY, TIPZ); }
  /** Lichtstrom zwischen zwei Punkten, etwa Heilung vom Gegner zum Helden. */
  stream(a: [number, number], b: () => [number, number], pal: Pal, n: number, dur: number, delay = 0): void {
    const P = Array.from({ length: n }, () => ({ d: rnd(0, .4), o: rnd(-120, 40), j: rnd(-26, 26), w: rnd(1.5, 4) }));
    this.run(dur, (_, p) => { const e = b(); for (const s of P) { const f = (z: number): [number, number] => { const u = ease(clamp(z)); return [a[0] + (e[0] - a[0]) * u + s.j * Math.sin(u * 3.14), a[1] + (e[1] - a[1]) * u + s.o * 4 * u * (1 - u) + s.j * (1 - u)]; }; const k = (p - s.d) / .6; if (k <= 0 || k >= 1) continue; const u = f(k - .07), v = f(k); this.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], s.w, 14, ...pal, 1); } }, delay);
  }
  heal(a: Actor, delay = 0): void {
    const [x, y] = w2s(a.x, a.y), P = Array.from({ length: 22 }, () => ({ x: rnd(-60, 60), v: rnd(120, 300), d: rnd(0, .35), w: rnd(1.5, 3.5), h: rnd(-20, 40) }));
    this.run(.9, q => { for (const p of P) { const k = q - p.d; if (k < 0 || k > .55) continue; const Y = y + p.h - p.v * k; this.r.lines.seg(K.LINE, x + p.x, Y + 14, x + p.x, Y, p.w * (1 - k / .55), 12, ...LEAF, 1); } this.r.add.glow(x, y - 60, 170, [.35, .9, .35], .8 * Math.sin(Math.PI * Math.min(1, q / .9))); this.r.lights.push({ x, y: y - 90, r: 420, s: 1.1 * Math.sin(Math.PI * Math.min(1, q / .9)), c: [.45, 1, .45] }); }, delay);
    this.ring(x, y, 30, 130, [.35, .9, .35], .5, .42, .9, delay);
  }
  shieldUp(a: Actor): void { const [x, y] = w2s(a.x, a.y, 1.35); this.flash(x, y, 190, [.1, .8, .75], 1.1, .45, 1.3); this.ring(x, y, 60, 150, [.2, 1, .9], .4, 1, 1.0); }
  shards(from: Actor, to: Actor[]): void {
    const [x, y] = w2s(from.x, from.y, 1.35), T = to.map(a => a.at(a.size * .5)); this.flash(x, y, 260, [.3, .95, .9], 2, .3, 2); this.sparks(x, y, 40, TEAL, { sp: [200, 900] });
    const P = Array.from({ length: 34 }, (_, i) => ({ t: T[i % Math.max(1, T.length)]!, o: rnd(-70, 70), d: rnd(0, .1), w: rnd(5, 12) }));
    this.run(.36, q => { for (const p of P) { const k = clamp((q - p.d) / .24); if (k <= 0 || k >= 1) continue; const px = x + (p.t[0] - x) * k, py = y + (p.t[1] + p.o - y) * k, a = Math.atan2(p.t[1] + p.o - y, p.t[0] - x); this.r.front.seg(K.SHARD, px - 22 * Math.cos(a), py - 22 * Math.sin(a), px, py, p.w, p.w * .5 + 1, [.35, .95, .9], TEAL[1], TEAL[2], 1); this.r.lines.seg(K.LINE, px - 60 * Math.cos(a), py - 60 * Math.sin(a), px, py, 2, 14, ...TEAL, .7); } });
    this.after(.24, () => { for (const p of T) { this.flash(p[0], p[1], 130, [.3, .95, .9], 1.5, .25, 1); this.sparks(p[0], p[1], 16, TEAL, { sp: [150, 800] }); } this.shake(9); });
  }
  /** Truppe springt ein Ziel an und kehrt zurück. */
  lunge(a: Actor, to: Actor, hit: number, back = .32, high = 1.3): void {
    this.act(a, hit, back); const gap = (to.left ? 1 : -1) * (.9 + to.size * .28), tx = to.x + gap - a.x, ty = to.y - a.y - .05;
    this.mod(a, hit + back + .1, (_, q, o) => { const out = q < hit, p = out ? ease(clamp(q / hit)) ** 1.3 : 1 - ease(clamp((q - hit - .1) / back)); o.x += tx * p; o.y += ty * p; o.z += high * 4 * p * (1 - p) * (out ? 1 : .6); o.rot += (a.left ? 1 : -1) * (out ? .09 * Math.sin(p * 3.1) : -.03 * p); o.hi = 1; });
  }
  /** Gegner stößt kurz nach vorn. */
  jab(a: Actor, hit: number, reach: number): void {
    this.act(a, hit); const d = a.left ? 1 : -1; this.mod(a, hit + .35, (_, q, o) => { const back = q < hit * .55 ? ease(q / (hit * .55)) : 0, fw = q >= hit * .55 ? (q < hit ? ease((q - hit * .55) / (hit * .45)) : 1 - ease(clamp((q - hit) / .35))) : 0; o.x += d * (reach * fw - .35 * back); o.rot += d * (.08 * fw - .06 * back); o.sq += -.06 * back + .05 * fw; o.z += .5 * 4 * fw * (1 - fw); o.hi = 1; });
  }
  die(a: Actor, delay = 0): void {
    this.after(delay, () => { a.dead = this.t; a.clip = null; const [x, y] = a.at(a.size * .4), P = Array.from({ length: 70 }, () => ({ b: rnd(FALL - .05, FALL + .5), l: rnd(.35, .75), x: x + rnd(-45, 55) * a.size * .5, y: y + rnd(-60, 70) * a.size * .5, v: rnd(50, 180), s: rnd(0, 6), w: rnd(1.5, 4.5) }));
      this.run(1.6, q => { for (const p of P) { const k = q - p.b; if (k < 0 || k > p.l) continue; const f = (z: number) => [p.x + 30 * z + 18 * Math.sin(p.s + z * 6), p.y - p.v * z] as const, u = f(Math.max(0, k - .05)), v = f(k); this.r.lines.seg(K.LINE, u[0], u[1], v[0], v[1], p.w * (1 - k / p.l), 12, ...GOLD, .9); } }); });
  }

  // ---------- Bild ----------
  update(dt: number): void { this.t += dt; const k = 1 - Math.exp(-dt * 9); this.dimNow += (this.dimTo - this.dimNow) * k; this.veilNow += (this.veil - this.veilNow) * (1 - Math.exp(-dt * 6)); this.fx = this.fx.filter(f => this.t - f.t0 < f.dur || (f.dur <= .001 && this.t - f.t0 < .2)); }
  draw(): void {
    const r = this.r, t = this.t; r.begin(t); r.dim = this.dimNow; r.tint = this.stageTint; r.dark = this.veilNow;
    // Lagerfeuer
    const fl = 1 + .10 * Math.sin(t * 17) + .06 * Math.sin(t * 29 + 1); r.lights.push({ x: FIRE[0], y: FIRE[1] - 20, r: 560 + 120 * (this.fire - 1), s: .95 * fl * (1 - .35 * this.dimNow) * this.fire, c: [1, .46, .14] });
    const fh = 85 * (1 + .25 * (this.fire - 1)); this.fireQuad(FIRE[0], FIRE[1] + 20, 60 * (.8 + .2 * this.fire), fh);
    for (let i = 0; i < 12; i++) { const k = (t * .45 + i * .618) % 1, xo = Math.sin(i * 5.3) * 16, f = (z: number) => [FIRE[0] + xo + 26 * Math.sin(i * 2 + z * 7) * z, FIRE[1] - 30 - 190 * z] as const, a = f(k), b = f(k + .02); r.lines.seg(K.LINE, a[0], a[1], b[0], b[1], 2.6 * (1 - k), 9, [1, .8, .4], [1, .5, .1], [.8, .2, .02], .55); }
    for (const s of this.stains) r.decals.push(s);
        const live = this.fx.slice(); for (const f of live) { const q = t - f.t0; if (q >= 0 && (q < f.dur || f.dur <= .001)) f.f(q, clamp(q / f.dur)); }
    this.world.draw(r, t, this.dimNow, r.lights.reduce((m, l) => Math.max(m, l.r > 500 ? l.s : 0), 0));
    // Figuren
    if (this.heroVisible) this.drawHero(); for (const a of this.actors.values()) this.drawActor(a);
    // Kamera
    let sh = 0, zo = 1; for (const s of this.shakes) { const q = t - s.t0; if (q >= 0 && q < .45) sh += s.s * Math.exp(-q * 10); } this.shakes = this.shakes.filter(s => t - s.t0 < .45);
    for (const p of this.punch) zo += p.a * Math.exp(-(t - p.t0) * 9); this.punch = this.punch.filter(p => t - p.t0 < .6); zo += sh * .0012;
    r.cam = { x: 1060, y: 600, z: zo, dx: sh * Math.sin(t * 72 + 1), dy: sh * .7 * Math.cos(t * 93) }; r.end();
  }
  private fireQuad(x: number, y: number, hw: number, hh: number): void {
    // Lokale Koordinaten: u -1.3..1.3, v von 0 (unten) bis 1.2 (oben)
    const add = this.r.add, n0 = add.n; add.box(K.FIRE, x, y - hh, hw, hh, 1.3, .6, [0], [1, .9, .6], [1, .5, .08], [.9, .14, .02], .9 * this.fire);
    for (let i = n0; i < add.n; i++) { const o = i * 19 + 3; add.a[o] = .6 - add.a[o]!; }
  }
  private pose(a: Actor): Pose {
    const o: Pose = { x: a.x, y: a.y, z: 0, rot: 0, sq: 1, wh: 0, hi: a.hi, tint: [0, 0, 0, 0] };
    a.mods = a.mods.filter(m => this.t - m.t0 < m.dur); for (const m of a.mods) { const q = this.t - m.t0; if (q >= 0) m.f(q / m.dur, q, o); } return o;
  }
  private drawActor(a: Actor): void {
    const t = this.t, o = this.pose(a), fall = a.dead ? t - a.dead : 0, die = fall > FALL ? clamp((fall - FALL) / ZERFALL, .01) : 0; if (fall > FALL + ZERFALL + .03) return; if (a.clip && clipOver(a.clip, t)) a.clip = null;
    const br = Math.sin(t * 2.6 + a.phase), born = clamp((t - a.born) / .5); o.sq *= 1 + .006 * br; if (a.float) o.z += .16 * br;
    const [x, y] = w2s(o.x, o.y, o.z), [sx, sy] = w2s(o.x, o.y); const f = frameOf(a.sprite, t, a.phase, a.clip, a.dead);
    this.r.shadows.push([sx + 8, sy + 2, a.shadow * (1 - .1 * Math.min(4, o.z)), (1 - die) * born]);
    if (a.key === 'irrlicht' || a.sprite === 'irrlichtG') { const g = a.sprite === 'irrlichtG'; const c: V3 = g ? [.55, 1, .35] : [.35, .95, .85]; this.r.lights.push({ x, y: y - 60, r: 280, s: .4 * (1 - die), c }); this.r.add.glow(x, y - 70, 120, c, .38 * (1 - die)); }
    this.r.sprites.push({ atlas: 'fig', f, x, y, z: sy, rot: o.rot, sq: o.sq, scale: a.scale, flip: a.flip, al: a.al * born, hi: o.hi, wh: o.wh, die, tint: o.tint, rim: a.left ? [.35, .68, 1] : [1, .66, .25], left: a.left, ghost: 0 });
  }
  private drawHero(): void {
    const p = this.heroPose(), a = this.hero; a.x = p.x; a.y = p.y; const o = this.pose(a); o.z += p.z; const [x, y] = w2s(o.x, o.y, o.z), [sx, sy] = w2s(o.x, o.y);
    this.r.shadows.push([sx + 8, sy + 2, 62 * (1 - .1 * o.z), 1]); const base: Omit<Sprite, 'x' | 'y' | 'z' | 'ghost'> = { atlas: 'hero', f: p.f, rot: o.rot - 1.35 * ease(this.heroDown), sq: o.sq, scale: 1, flip: 1, al: a.al, hi: o.hi, wh: o.wh, die: 0, tint: o.tint, rim: [.1, .85, .8], left: true };
    if (p.ghost) for (let i = 3; i >= 1; i--) { const m = this.move!, q = this.t - m.t0 - i * .028, s = this.t; this.t = m.t0 + Math.max(0, q); const g = this.heroPose(); this.t = s; const [gx, gy] = w2s(g.x, g.y, g.z); this.r.sprites.push({ ...base, f: g.f, x: gx, y: gy, z: sy - 1 - i, ghost: .34 - .08 * i }); }
    this.r.sprites.push({ ...base, x, y, z: sy, ghost: 0 });
    if (this.shield > 0 && !this.heroDown) { const k = clamp(.45 + this.shield / 45), [cx, cy] = w2s(o.x, o.y, o.z + 1.35); this.r.add.box(K.DOME, cx, cy, 132, 150, 1.15, 1.15, [], TEAL[0], TEAL[1], TEAL[2], .75 * k); this.r.lights.push({ x: cx + 30, y: cy, r: 300, s: .45 * k, c: [.15, .85, .8] }); }
    if (this.charge > 0) { const [cx, cy] = w2s(o.x + .55, o.y, o.z + .35), k = clamp(this.charge / 40, .25); this.r.add.glow(cx, cy, 90 + 50 * k, [1, .7, .2], .9 * k); if (Math.random() < .3 + k * .5) { const an = rnd(0, 6.28), l = rnd(30, 80); this.bolt([[cx, cy], [cx + l * Math.cos(an), cy + l * Math.sin(an)]], GOLD, .7, 1.8, .22, 0); } }
    if (this.ready && !this.move) { const k = .5 + .5 * Math.sin(this.t * 3); this.r.add.box(K.RING, sx, sy, 100, 42, 1.2, 1.2, [.06], [1, .72, .3], undefined, undefined, .35 + .35 * k); }
  }
}
