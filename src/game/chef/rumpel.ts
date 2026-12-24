/** Rumpelstilzchen im Kampf: Figur mit Spinnrad, seine drei eigenen Schritte und sein Hieb mit dem Goldfaden. */
import { eigenesEnde, jetzt, maleSatz, wach } from '../posen.ts';
import { ding, ladeDinge, legeDinge, wirf } from '../dinge.ts';
import * as N from '../natur.ts';
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx } from '../audio.ts';
import { FALL } from '../figures.ts';
import { HB } from '../gl.ts';
import { COL } from '../icons.ts';
import { INTRO_RUMPEL } from '../intro_rumpel.ts';
import { GROESSE, R_POSEN, Rumpel3D, TEILUNG } from '../rumpel3d.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const FADEN: Pal = [[1, .97, .80], [1, .74, .20], [.55, .30, .04]], ELFENBEIN: Pal = [[1, .98, .92], [.95, .86, .66], [.45, .34, .20]];
/** Flüssiges Gold. */ const GOLD: [number, number, number] = [1, .66, .13], HITZE: [number, number, number] = [.42, .34, .22];
/** Farbe seiner Aura als Matrix, wie LIMETTE und ROSA in stage.ts. */ const AURA = [0, 0, .589, 0, 0, .384, 0, 0, .062];
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x);

/** Was er gerade tut. `fuelle`: wie voll die Spule wird, je mehr Zähne, desto voller. */
interface Stand { spinnt: boolean; seit: number; fuelle: number; voll: number; winkel: number; tempo: number; zuletzt: number; nabe: P2; hand: P2; /** Hand im letzten Blatt, geglättet für den Faden. */ glatt: P2; }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { spinnt: false, seit: 0, fuelle: 0, voll: 0, winkel: 0, tempo: 0, zuletzt: 0, nabe: [-80, -50], hand: [-20, -80], glatt: [-20, -80] }); return s; };
const nabe = (a: Actor): P2 => { const [x, y] = a.at(0), s = von(a); return [x + s.nabe[0] * a.scale, y + s.nabe[1] * a.scale]; }, hand = (a: Actor): P2 => { const [x, y] = a.at(0), s = von(a); return [x + s.glatt[0] * a.scale, y + s.glatt[1] * a.scale]; };

/** Ein Zahn aus Licht: Krone und zwei Wurzeln. */
export function zahn(st: Stage, x: number, y: number, s: number, c: Pal, amp: number, rot: number): void {
  const u = Math.cos(rot), v = Math.sin(rot), q = (a: number, b: number): P2 => [x + (a * u - b * v) * s, y + (a * v + b * u) * s], A = st.r.add, L = st.r.lines, z = (a: P2, b: P2, w: number) => L.seg(K.LINE, a[0], a[1], b[0], b[1], s * w, 5, ...c, amp); A.glow(x, y, s * 3.2, c[1], .30 * amp);
  z(q(-.42, -.45), q(.42, -.45), .85); z(q(-.40, .15), q(.40, .15), .75); for (const d of [-1, 1]) { z(q(.50 * d, .3), q(.58 * d, 1.0), .48); z(q(.58 * d, 1.0), q(.46 * d, 1.55), .26); }
}
/** Zähne fliegen nacheinander von a nach b. `gold`: Sie werden unterwegs golden, sonst umgekehrt. */
function zaehne(st: Stage, a: P2, b: () => P2, n: number, dur: number, gold: boolean): void {
  const Z = Array.from({ length: n }, (_, i) => ({ d: n > 1 ? .4 * i / (n - 1) : 0, h: 90 + 70 * ((i * .618) % 1), o: (i * .381 % 1 - .5) * 70, w: 3 + 3 * ((i * .53) % 1) }));
  st.run(dur, (_, p) => { const e = b(); for (const z of Z) { const k = (p - z.d) / .6; if (k <= 0 || k >= 1) continue; const w = weich(k), g = gold ? w : 1 - w, al = Math.min(1, 7 * k, 7 * (1 - k)), x = a[0] + (e[0] - a[0]) * w + z.o * (1 - w), y = a[1] + (e[1] - a[1]) * w - z.h * Math.sin(k * Math.PI), m = weich(klemm((g - .3) / .3)); if (m < 1) ding(st, 'zahn', 0, x, y, 74, z.w * k * 2, { rot: z.w * k, al: al * (1 - m), rand: [.4, .3, .14] }); if (m > 0) ding(st, 'muenze', 0, x, y, 70, z.w * k * 3, { rot: z.w * k * .5, al: al * m, rand: GOLD }); st.r.add.glow(x, y, 60, GOLD, .5 * al * 4 * m * (1 - m) + .12 * al * m); } });
}
/** Durchhängender Faden zwischen zwei Punkten. */
function faden(st: Stage, a: P2, b: P2, hang: number, amp: number, w = 1.5): void { const f = (u: number): P2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + hang * 4 * u * (1 - u)]; for (let i = 0; i < 14; i++) { const p = f(i / 14), q = f((i + 1) / 14); st.r.lines.seg(K.LINE, p[0], p[1], q[0], q[1], w, 11, ...FADEN, amp); } }

let laedt: Promise<void> | null = null, figur: Rumpel3D | null = null, blatt = '', augen: P2[] = [];
/** Bilder des Rads von einer Speiche zur nächsten, einmal beim Laden gezeichnet. */ const RAD = 12;
/** Die Figur bekommt alle 1/12 Sekunde ein neues Blatt, beim Spinnen alle 1/24. Rad und Faden laufen in jedem Bild weiter, sonst ruckeln die Speichen. */
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), schlag = !!c && c.n === 'a' && t - c.t0 > c.hit * .3, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, spinnt = s.spinnt && !a.dead;
  const dt = klemm(t - s.zuletzt, 0, .1); s.zuletzt = t; s.tempo += ((spinnt ? st.calm ? 1.6 : 3.4 : 0) - s.tempo) * Math.min(1, dt * (spinnt ? 3 : 1.6)); s.winkel -= s.tempo * dt; s.voll += ((spinnt ? s.fuelle * (1 - Math.exp(-(t - s.seit) * .9)) : 0) - s.voll) * Math.min(1, dt * 6);
  const fps = spinnt ? 24 : 12, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), b = J?.key ?? String(Math.floor(t * fps) * 8 + (matt ? 1 : schlag ? 3 : zuckt ? 4 : spinnt ? 2 : 0)); if (b !== blatt) {
    blatt = b; const w = Math.sin(t * 1.9), R = R_POSEN.ruhe, N = R_POSEN.spinn, z = Math.sin(t * 3.4); F.spinnt = spinnt && !schlag; F.gerissen = matt;
    const p = matt ? R_POSEN.matt : schlag ? R_POSEN.zieh : zuckt ? R_POSEN.zuck : spinnt ? { ...N, g: [N.g[0] + .05 * z, N.g[1] + .03 * Math.cos(t * 3.4), N.g[2]] as typeof N.g, l: [N.l[0] - .06 * z, N.l[1] + .05 * z, N.l[2]] as typeof N.l, kr: [N.kr[0] + 3 * z, N.kr[1], N.kr[2]] as typeof N.kr } : { ...R, cr: [R.cr[0], R.cr[1] + 2 * w, R.cr[2]] as typeof R.cr, kr: [R.kr[0], R.kr[1], R.kr[2] + 4 * Math.sin(t * .8)] as typeof R.kr };
    st.r.heroPic(HB.n + 2, J ? maleSatz(F, J, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB) : F.male(p, x, y, 1 / fps, t, Math.max(.6, 1.5 * st.r.quality), HB, a.dead || (t + 1.3) % 4.1 < .09 ? 1 : 0)); augen = F.leuchten().augen; const q = F.orte(); s.nabe = q.nabe; s.hand = q.hand; }
  { const k = Math.min(1, dt * 14); s.glatt = [s.glatt[0] + (s.hand[0] - s.glatt[0]) * k, s.glatt[1] + (s.hand[1] - s.glatt[1]) * k]; }
  if (eigen) die = 0; const L: [number, number, number] = [.90, .62, .14], k = (1 - die) * born * da, m = a.scale, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * 4.2);
  if (wach(st, a) && (J || !matt)) for (const [u, v] of augen) { st.r.add.glow(x + u * m, y + v * m, 11, [1, .74, .08], .55 * puls, .45); st.r.add.glow(x + u * m, y + v * m, 3.2, [1, .96, .6], 1.4 * puls, .7); }
  if (s.voll > .02 && !a.dead) { const g = s.voll * (.9 + .1 * Math.sin(t * 7)), X = x + s.nabe[0] * m, Y = y + s.nabe[1] * m; const G: Pal[1] = FADEN[1]; st.r.add.glow(X, Y, 60 + 90 * s.voll, G, 1.1 * g); st.r.add.glow(X, Y, 14 + 22 * s.voll, [1, .86, .42], 1.9 * g); if (spinnt && !schlag) faden(st, [X, Y - 6], hand(a), 5 + 4 * Math.sin(t * 13), .8 * Math.min(1, s.voll * 4), 1.2); st.r.lights.push({ x: X, y: Y, r: 300 + 160 * s.voll, s: 1.1 * g * k, c: L }); }
  st.r.lights.push({ x, y: y - 100, r: 400, s: (.34 + (spinnt ? .2 : 0)) * k, c: L }); st.r.add.glow(x, y + 4, 170, L, .15 * k, .16);
  // Das Rad steht fest auf dem Boden, nur im Tod kippt es mit
  { const [rx, ry] = a.at(0), w = ((s.winkel / TEILUNG) % 1 + 1) % 1; st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 3 + Math.floor(w * RAD) % RAD), x: rx, y: ry, z: sy - 1, rot: a.dead && !eigen ? -.9 * klemm((t - a.dead) / FALL) : 0, sq: 1, scale: m, flip: 1, al: a.al * born, hi: .5, wh: 0, die, tint: [0, 0, 0, 0], rim: L, left: false, ghost: 0, aura: a.dead ? 0 : matt ? .2 : .55 + .4 * s.voll, auraM: AURA }); }
  st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot: o.rot - (a.dead && !eigen ? -.9 * klemm((t - a.dead) / FALL) : 0), sq: o.sq, scale: a.scale * (J?.gross ?? 1), flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? 0 : matt ? .2 : .6 + (spinnt ? .25 : 0) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA });
}

export const RUMPEL_BILD: Chefbild = {
  look: { sprite: 'rumpel', size: 2.5, scale: 1.17 * GROESSE, shadow: 60 }, platz: id => id === 'rumpel' ? [9.4, .8] : undefined, intro: INTRO_RUMPEL,
  lade: st => laedt ??= (async () => { await Promise.all([ladeDinge('muenze'), ladeDinge('zahn')]); const f = new Rumpel3D(); await f.lade(datei('held.glb')); f.radbilder(RAD, 1.25, HB, (i, c) => st.r.heroPic(HB.n + 3 + i, c)); figur = f; st.maler.set('rumpel', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  aufbau(f) {
    const st = f.st, A = [...st.actors.values()].find(a => a.sprite === 'rumpel'); legeDinge(st, 'muenze'); legeDinge(st, 'zahn'); if (!A) return; let naechst = 0;
    // Beim Spinnen tropft geschmolzenes Gold vom Rad und bleibt als Pfütze liegen
    st.run(1e9, () => { const z = von(A); if (A.dead || !z.spinnt || z.voll < .1 || st.t < naechst) return; naechst = st.t + (st.tempo < 4 ? .16 : .5); const p = nabe(A), b = A.at(0)[1]; N.funken(st, p[0], p[1] + 8, 3, { pal: FADEN, tempo: [60, 340], winkel: [1.9, 4.2], boden: b, leben: [.4, .9], w: 4.5 }); if (Math.random() < .3) st.fleck(p[0] - 20 + 90 * (Math.random() - .5), b + 14 * Math.random(), 9 + 12 * Math.random(), 0, .3, GOLD); });
  },
  schlag(f, A, ziel, hit) {
    const st = f.st, von_ = () => hand(A), nach = () => ziel.at(ziel.size * .5); st.act(A, hit, .45); sfx.peitsche(hit);
    // Der Faden schnellt vor, trifft und schnurrt zurück
    st.run(hit + .3, q => { const k = q < hit ? klemm((q - hit * .45) / (hit * .55)) ** 2 : 1 - weich(klemm((q - hit) / .3)); if (k <= 0) return; const a = von_(), b = nach(), e: P2 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; faden(st, a, e, (q < hit ? -70 : 60) * k * (1 - k) - 14 * Math.sin(q * 40) * (1 - k), 1, 2.6); st.r.add.glow(e[0], e[1], 26, FADEN[1], .9); });
    st.after(hit, () => { const [x, y] = nach(); const b = ziel.at(0)[1]; N.spritzer(st, x, y, { r: 230, farbe: GOLD, glanz: 1, dir: -1, durch: .7, boden: b }); N.spritzer(st, x, y, { r: 150, farbe: GOLD, glanz: 1, dir: 1, durch: .7, boden: b, rot: -.5 }); st.licht(x, y, 760, FADEN[1], 1.5, .6); st.welle(x, y, 380, 10, .35); N.funken(st, x, y, 20, { pal: FADEN, boden: b }); wirf(st, 'muenze', x, y, b, st.tempo < 4 ? 8 : 3, { kraft: .8, hoch: [44, 66], rand: GOLD, liegt: 1.3 }); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, z = von(A), n = s.wert ?? 0, wort = `${n} ${n === 1 ? 'Zahn' : 'Zähne'}`, stueck = Math.min(9, n), taschen: P2 = [st.hero.at(1.1)[0] + 20, st.hero.at(1.1)[1]];
    if (s.was === 'klau') {
      st.act(A, vor, .3); sfx.klau(stueck); const dur = 1.15;
      if (n) { st.run(vor + .35, q => { const k = q < vor ? weich(klemm(q / vor)) : 1 - klemm((q - vor) / .35), a = hand(A); faden(st, a, [a[0] + (taschen[0] - a[0]) * k, a[1] + (taschen[1] - a[1]) * k], -60 * k, .9 * Math.min(1, k * 3)); }); st.after(vor, () => { st.flash(taschen[0], taschen[1], 90, ELFENBEIN[1], 1, .3, .7); zaehne(st, taschen, () => nabe(A), stueck, dur, true); f.ui.pop(st.hero.at(3.3), `−${wort}`, { name: '', icon: '', col: '#f0dcae' }, true); }); }
      else st.after(vor, () => { st.stream([A.at(0)[0] + 90, A.at(0)[1]], () => nabe(A), [[1, .92, .60], [.62, .48, .18], [.25, .18, .06]], 12, .9); f.ui.pop(A.at(A.size + .5), 'nur Stroh', { name: '', icon: '', col: '#c9b26a' }, false); });
      st.after(vor + .25, () => { z.spinnt = true; z.seit = st.t; z.fuelle = n ? klemm(.35 + n * .045) : .15; sfx.spinnen(); });
      if (n) f.ui.banner('Er spinnt deine Zähne', 'Kritische Treffer reißen den Faden, bevor er sich mit dem Gold heilt.');
    } else if (s.was === 'fadenriss') st.after(vor, () => {
      const h = hand(A), r = nabe(A), p: P2 = [(h[0] + r[0]) / 2, (h[1] + r[1]) / 2]; z.spinnt = false; A.benommen = st.t + B.rumpel.baff * WAIT; A.clip = null;
      if (st.darfBlitzen()) st.flash(p[0], p[1], 220, FADEN[1], 1.3, .32, 1.6); st.halt(.10); st.stoss(.035, p[0], p[1]); st.welle(p[0], p[1], 460, 9, .45); const b = A.at(0)[1]; for (const d of [-1, 1]) N.spritzer(st, p[0], p[1], { r: 270, farbe: GOLD, glanz: 1, dir: d, durch: .7, boden: b }); N.funken(st, p[0], p[1], 40, { pal: FADEN, boden: b }); wirf(st, 'muenze', r[0], r[1], b, st.tempo < 4 ? 12 : 4, { kraft: 1, hoch: [46, 72], rand: GOLD, liegt: 1.7 }); st.flinch(A, 1.5); st.shake(10); sfx.fadenriss();
      // Zwei lose Enden peitschen auseinander
      st.run(.55, (q, u) => { for (const [e, d] of [[h, 1], [r, -1]] as [P2, number][]) { const l = 95 * (1 - u) ** .7, w = 1.2 * d * Math.sin(q * 26) * (1 - u) + (d > 0 ? 2.6 : .5) * u; faden(st, e, [e[0] - d * l * Math.cos(w), e[1] + l * Math.sin(w) + 40 * u], 22 * Math.sin(q * 34), 1 - u); } });
      if (n) { zaehne(st, p, () => taschen, stueck, 1.05, false); st.after(.95, () => { sfx.zaehne(stueck); f.ui.pop(st.hero.at(3.3), `+${wort}`, { name: '', icon: '', col: '#fff0cc' }, true); }); }
      f.ui.banner('Der Faden reißt', `${n ? `${wort} ${n === 1 ? 'kommt' : 'kommen'} zurück. ` : ''}Er ist verdutzt, jetzt trifft alles härter.`);
    }); else if (s.was === 'gold') st.after(vor, () => {
      const p = nabe(A); z.spinnt = false; st.flash(p[0], p[1], 190, FADEN[1], 1.2, .45, 1.2); const b = A.at(0)[1]; wirf(st, 'muenze', p[0], p[1], b, st.tempo < 4 ? 20 : 6, { kraft: .95, hoch: [48, 78], rand: GOLD, winkel: [-2.5, -.7], liegt: 2.2 }); N.spritzer(st, p[0], p[1], { r: 210, farbe: GOLD, glanz: 1, dir: -1, durch: .8, boden: b }); N.rauch(st, p[0], p[1], { r: 70, weit: 60, n: 3, al: .4, dur: 1.4, steig: 60, farbe: HITZE }); st.licht(p[0], p[1], 900, FADEN[1], 1.7, 1.6); N.glut(st, p[0], p[1], 24, { pal: FADEN, weit: 120 }); st.stream(p, () => A.at(1.3), FADEN, 12, .8); st.after(.35, () => { st.heal(A); if (s.amount) f.ui.pop(A.at(A.size + .5), `+${s.amount}`, { name: '', icon: 'herz', col: COL.heilung }, true); }); sfx.gold();
    });
  },
};
