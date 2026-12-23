/** Der Lahme Wolf im Kampf: Figur aus `altwolf.ts`, dazu Augenglut, weißer Rauch, Wunde und seine drei eigenen Schritte. */
import { sfx } from '../audio.ts';
import { Altwolf } from '../altwolf.ts';
import type { Wolfslage } from '../altwolf.ts';
import { bluten } from '../fx.ts';
import { HB } from '../gl.ts';
import { K } from '../shaders.ts';
import * as N from '../natur.ts';
import { w2s } from '../stage.ts';
import { INTRO_WOLF } from '../intro_wolf.ts';
import type { Actor, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';
type V3 = [number, number, number];
/** Aura fahlweiß statt lila. */ const FAHL = [.34, .10, .42, .37, .10, .50, .42, .12, .58];
const BLASS: V3 = [.72, .86, 1], ROT: V3 = [1, .10, .10], klemm = (x: number): number => Math.min(1, Math.max(0, x));
let laedt: Promise<Altwolf> | null = null, figur: Altwolf | null = null;
/** Stand der Naht, nur aus den gezeigten Schritten. */ let auf = 0, riss = -9, offen: number | undefined, leckt: Wolfslage['leckt'] = null, blatt = '', blattLage: Wolfslage | null = null;

function zeichne(st: Stage, a: Actor, x: number, y: number, sy: number, o: { rot: number; sq: number; hi: number; wh: number; tint: [number, number, number, number] }, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, biss = c?.n === 'a' ? { t0: c.t0, hit: c.hit, back: c.back } : blattLage?.biss && t - blattLage.biss.t0 < blattLage.biss.hit + blattLage.biss.back + .55 ? blattLage.biss : null;
  if (leckt && t > leckt.t0 + leckt.hit + 2) leckt = null;
  const L: Wolfslage = { t, biss, auf, riss, ruhig: st.calm, leckt, ...(c?.n === 't' ? { treffer: c.t0 } : {}), ...(a.dead ? { tod: a.dead } : {}), ...(offen !== undefined ? { offen } : {}) };
  // In Ruhe zwölf Blätter je Sekunde, in schnellen Bewegungen doppelt so viele
  const schnell = !!c || !!a.dead || !!biss || leckt || offen !== undefined && t - offen < 1.6, b = `${Math.floor(t * (schnell ? 24 : 12))}|${auf}|${schnell ? 1 : 0}`; if (b !== blatt || !blattLage) { blatt = b; blattLage = L; st.r.heroPic(HB.n + 2, F.male(L, Math.max(.6, 1.5 * st.r.quality), HB)); }
  if (!biss && !a.dead) x += Altwolf.haltung(blattLage).x * .60 * a.scale;
  const m = a.scale, lebt = !a.dead, k = (1 - die) * born, wild = offen !== undefined, puls = st.calm ? 1 : .86 + .14 * Math.sin(t * (wild ? 7 : 3.4));
  if (lebt) F.augen.forEach(([u, v], i) => {
    const X = x + u * m, Y = y + v * m, g = i ? .7 : 1; st.r.add.glow(X, Y, 30 * g, BLASS, .5 * puls * k, .7); st.r.add.glow(X, Y, 9 * g, [.9, .97, 1], .5 * puls * k, .7);
    // Weißer Rauch: zwei sich windende Fahnen je Auge, die aufsteigen, nach hinten ziehen und ausfransen
    const n = 22, hoch = wild ? 190 : 150; for (let f = 0; f < 2; f++) for (let j = 0; j < n; j++) {
      const q = ((t * (wild ? .62 : .42) + j / n) % 1 + 1) % 1, w = Math.sin(q * 6.5 - t * 1.7 + f * 2.4 + i) * (3 + 17 * q) * g, zf = Math.abs(Math.sin(j * 91.7 + f * 47.3 + i * 13) * 43758.5) % 1, r = (3.2 + 17 * q * (.6 + .8 * zf)) * g;
      st.r.add.glow(X + (i ? -1 : 1) * (4 + (30 + 44 * f) * q ** 1.2) * g + w, Y - hoch * q ** .85 * g * (f ? .72 : 1), r * 1.7, [.80, .90, 1], (wild ? .46 : .36) * Math.min(1, q * 9) * (1 - q) * (.5 + zf) * k, 1.15); }
  });
  if (lebt && (wild || auf)) { const [u, v] = F.wunde, s = wild ? 1 : auf / 14 * .5; st.r.add.glow(x + u * m, y + v * m, 70, ROT, .5 * s * puls * k, .8); if (wild) st.r.lights.push({ x: x + u * m, y: y + v * m, r: 300, s: .55 * puls * k, c: ROT }); }
  st.r.lights.push({ x: x - 70, y: y - 150, r: 430, s: .26 * k, c: BLASS }); st.r.add.glow(x, y + 4, 210, BLASS, .10 * k, .14);
  st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: a.dead ? 0 : o.rot * .5, sq: o.sq, scale: m, flip: 1, al: a.al * born, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: BLASS, left: false, ghost: 0, aura: a.dead ? .15 : (wild ? .85 : .5) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: FAHL });
}

const WALD: V3 = [.30, .25, .20], HAUCH: V3 = [.80, .88, 1];
const schnauze = (A: Actor): [number, number] => { const [x, y] = A.at(0), m = figur?.maul ?? [-150, -150]; return [x + m[0] * A.scale, y + m[1] * A.scale]; };
/** Drei Krallen reißen den Boden auf, von rechts nach links durch (x, y). Die Furchen bleiben eine Weile offen. */
function furchen(st: Stage, x: number, y: number, k: number): void {
  const S = [-1, 0, 1].map(i => ({ dx: 26 * i, dy: 31 * i, l: 340 + 50 * (1 - Math.abs(i)), w: .06 * i - .05 })), zug = .14;
  st.run(4.2, (q, p) => { const al = Math.min(1, (1 - p) * 4); for (const s of S) { const n = 11, bis = Math.min(1, q / zug) * n; for (let j = 0; j < bis; j++) { const u = j / (n - 1), X = x + s.dx + s.l * (.55 - u), Y = y + s.dy + s.w * s.l * (u - .5) + 5 * Math.sin(u * 7 + s.dy), r = 14 * k * Math.sin(Math.PI * (.12 + .82 * u)) + 2;
    st.r.img.box(K.FLECK, X, Y - r * .75, 30, r * .8, 1, 1, [j + s.dx], [.34, .24, .15], [.20, .13, .08], undefined, .75 * al); st.r.img.box(K.FLECK, X, Y, 27, r, 1, 1, [j * 3 + s.dy], [0, 0, 0], [0, 0, 0], undefined, .95 * al); } } });
  for (let j = 0; j < 5; j++) st.after(zug * j / 5, () => { const X = x + 170 - 75 * j; N.splitter(st, X, y, y + 14, 13, { stoff: 'krume', k, winkel: [-2.9, -1.2], r: [7, 26], kraft: 1.05, liegt: 1.4 }); if (j % 2 === 0) N.splitter(st, X, y, y + 14, 4, { stoff: 'stein', k, winkel: [-2.8, -1.3], liegt: 1.4 }); N.rauch(st, X - 20, y - 40, { r: 74 * k, weit: 50, n: 2, al: .75, steig: 40, zieht: -110, dur: 1.4, farbe: WALD }); });
}

export const WOLF_BILD: Chefbild = {
  look: { sprite: 'altwolf', size: 3.6, shadow: 150 }, platz: id => id === 'altwolf' ? [8.6, .8] : undefined, intro: INTRO_WOLF,
  async lade(st) { laedt ??= (async () => { const f = new Altwolf(); await f.lade(); return f; })(); figur = await laedt; void st; },
  aufbau(f) { auf = 0; riss = -9; offen = undefined; leckt = null; blatt = ''; blattLage = null; for (const a of f.st.actors.values()) if (a.sprite === 'altwolf') {
    a.zeichner = zeichne; const st = f.st; let naechst = st.t + 1;
    // Sein Atem steht in der kalten Luft, mit offener Naht hechelt er
    st.run(1e9, () => { if (a.dead || st.t < naechst) return; const wild = offen !== undefined; naechst = st.t + (wild ? .85 : 2.3); const [x, y] = schnauze(a); N.rauch(st, x - 16, y + 4, { r: wild ? 50 : 40, weit: 38, n: 3, al: wild ? .46 : .36, steig: 16, zieht: wild ? -90 : -58, dur: wild ? 1.3 : 1.9, farbe: HAUCH, sanft: true }); st.licht(x - 60, y, 210, BLASS, .55, 1.2); });
  } },
  /** Er springt, die Krallen reißen vor dem Ziel den Waldboden auf. */
  schlag(f, A, ziel, hit) {
    const st = f.st, voll = st.tempo < 4, von = A.at(0), b = w2s(ziel.x, ziel.y)[1]; st.lunge(A, ziel, hit, hit * 1.11, .5, 1.7);
    st.after(hit * .25, () => { N.splitter(st, von[0] + 60, von[1], von[1] + 10, 14, { stoff: 'krume', winkel: [-1.5, -.2], k: 1.2 }); N.staub(st, von[0] + 40, von[1] + 8, { r: 210, al: .7, dur: 1.2, farbe: WALD }); });
    st.after(Math.max(0, hit - .05), () => { const x = ziel.at(0)[0]; if (voll) furchen(st, x + 90, b + 40, 1.25); else N.splitter(st, x + 60, b, b + 10, 12, { stoff: 'krume' }); });
    st.after(hit, () => { const x = ziel.at(0)[0]; st.stoss(.03, x, b - 90); N.druck(st, x + 60, b + 8, 560, .9, WALD); st.licht(x + 90, b - 150, 760, BLASS, 1.1, .8); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, wunde = (): [number, number] => { const w = figur?.wunde ?? [40, -200]; return [A.at(0)[0] + w[0] * A.scale, A.at(0)[1] + w[1] * A.scale]; };
    if (s.was === 'naht') { const w = s.wert ?? 0; st.after(vor, () => { auf = 14 - w; riss = st.t; const p = wunde(); st.sparks(p[0], p[1], 9, [[1, .95, .9], [.9, .2, .2], [.4, .02, .04]], { sp: [60, 420] }); st.flinch(A, .5); sfx.naht(); }); }
    else if (s.was === 'offen') { offen = st.t; auf = 14; leckt = null; sfx.heult(); st.after(vor, () => { const p = wunde(); sfx.naht(); bluten(st, A, .9, 1, 1.1); st.flash(p[0], p[1], 220, ROT, 1.1, .5, 1.1); const m = schnauze(A), b = A.at(0)[1]; N.druck(st, m[0], b, 900, 1.2, WALD); for (let i = 0; i < 4; i++) N.rauch(st, m[0] - 10, m[1] - 20, { r: 60 + 16 * i, weit: 30, n: 3, al: .42, steig: 110 + 50 * i, zieht: -50 - 30 * i, dur: 2, delay: .12 * i, farbe: HAUCH, sanft: true }); st.licht(m[0] - 40, m[1] - 60, 720, BLASS, 1.4, 1.6); N.splitter(st, m[0], b, b + 10, 20, { stoff: 'krume', k: 1.2 }); st.shake(12); }); }
    else if (s.was === 'leckt') { offen = undefined; leckt = { t0: st.t, hit: Math.max(.2, vor) }; sfx.leckt(); st.after(vor, () => { auf = 0; st.heal(A, .1); f.ui.pop(A.at(A.size), `+${s.amount}`, { name: '', icon: 'herz', col: '#7dff9a' }, false); }); }
  },
};
