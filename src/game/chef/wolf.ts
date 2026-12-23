/** Der Lahme Wolf im Kampf: Figur aus `altwolf.ts`, dazu Augenglut, weißer Rauch, Wunde und seine drei eigenen Schritte. */
import { sfx } from '../audio.ts';
import { Altwolf } from '../altwolf.ts';
import type { Wolfslage } from '../altwolf.ts';
import { bluten } from '../fx.ts';
import { HB } from '../gl.ts';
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

export const WOLF_BILD: Chefbild = {
  look: { sprite: 'altwolf', size: 3.6, shadow: 150 }, platz: id => id === 'altwolf' ? [8.6, .8] : undefined, intro: INTRO_WOLF,
  async lade(st) { laedt ??= (async () => { const f = new Altwolf(); await f.lade(); return f; })(); figur = await laedt; void st; },
  aufbau(f) { auf = 0; riss = -9; offen = undefined; leckt = null; blatt = ''; blattLage = null; for (const a of f.st.actors.values()) if (a.sprite === 'altwolf') a.zeichner = zeichne; },
  schritt(f, s, A, vor) {
    const st = f.st, wunde = (): [number, number] => { const w = figur?.wunde ?? [40, -200]; return [A.at(0)[0] + w[0] * A.scale, A.at(0)[1] + w[1] * A.scale]; };
    if (s.was === 'naht') { const w = s.wert ?? 0; st.after(vor, () => { auf = 14 - w; riss = st.t; const p = wunde(); st.sparks(p[0], p[1], 9, [[1, .95, .9], [.9, .2, .2], [.4, .02, .04]], { sp: [60, 420] }); st.flinch(A, .5); sfx.naht(); }); }
    else if (s.was === 'offen') { offen = st.t; auf = 14; leckt = null; sfx.heult(); st.after(vor, () => { const p = wunde(); sfx.naht(); bluten(st, A, .9, 1, 1.1); st.flash(p[0], p[1], 220, ROT, 1.1, .5, 1.1); st.ring(A.at(3)[0] - 90, A.at(3)[1], 30, 640, BLASS, .8, .7, 1); st.shake(8); }); }
    else if (s.was === 'leckt') { offen = undefined; leckt = { t0: st.t, hit: Math.max(.2, vor) }; sfx.leckt(); st.after(vor, () => { auf = 0; st.heal(A, .1); f.ui.pop(A.at(A.size), `+${s.amount}`, { name: '', icon: 'herz', col: '#7dff9a' }, false); }); }
  },
};
