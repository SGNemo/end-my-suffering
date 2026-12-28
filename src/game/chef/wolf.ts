/** Der Lahme Wolf im Kampf: gezeichnete Posen (`WOLF_P` in `bossposen.ts`), dazu Augenglut, weißer Rauch, Wunde und seine drei eigenen Schritte. */
import { zerfaellt } from '../zerfall.ts';
import { sfx, toeneLaden } from '../audio.ts';
import { Blattfigur } from '../bossblatt.ts';
import type { Blattpose } from '../bossblatt.ts';
import { WOLF_P as WP, wolfRuhe } from '../bossposen.ts';
import { bluten } from '../fx.ts';
import { HB } from '../gl.ts';
import { K } from '../shaders.ts';
import * as N from '../natur.ts';
import { w2s } from '../stage.ts';
import { bewege, bis, takte } from '../posen.ts';
import type { Ort } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { INTRO_WOLF } from '../intro_wolf.ts';
import type { Actor, Stage } from '../stage.ts';
import type { Chefbild } from './art.ts';
type V3 = [number, number, number];
/** Aura fahlweiß statt lila. */ const FAHL = [.34, .10, .42, .37, .10, .50, .42, .12, .58];
const BLASS: V3 = [.72, .86, 1], ROT: V3 = [1, .10, .10], klemm = (x: number): number => Math.min(1, Math.max(0, x));
let laedt: Promise<Blattfigur> | null = null, figur: Blattfigur | null = null;
type P2 = [number, number];
/** Orte der gezeigten Pose: Augen, Maul, Wunde, die Stiche der Naht. */ let augen: P2[] = [], maul: P2 = [-233, -87], wunde: P2 = [48, -217], naht: P2[] = [];
/** Mit offener Naht steht er in der rasenden Pose, wo er sonst lauert. */ const wut = (p: Blattpose): Blattpose => offen !== undefined && (p.b === 'k1' || p.b === 'a1' || p.b === 'a3') ? { ...p, b: 'r2' } : offen !== undefined && p.b === 'a2' ? WP.rast : p;
/** Stand der Naht, nur aus den gezeigten Schritten. */ let auf = 0, riss = -9, offen: number | undefined, leckt: { t0: number; hit: number } | null = null, blatt = '';

/** Seine Bewegungen sind gehaltene Bilder: `p` steht, bis `bis` vorbei ist. `wisch`: das vorige Bild bleibt als Schatten hinter ihm. */
interface Bild extends Ort { p: keyof typeof WP; wisch?: boolean }
let lauf: { t0: number; T: Bild[]; tot: boolean } | null = null, art = 0, laune = 0;
/** Spur der letzten beiden Orte, für den Schatten im Sprung. */ let spur: [number, number][] = [];
const VORBILD = HB.n + 113, NACH = 1 / 6;
function zeige(st: Stage, a: Actor, T: Bild[], weg: [number, number] = [0, 0], nach = NACH): void { lauf = { t0: st.t, T, tot: !!a.dead }; if (a.dead) a.mods = []; bewege(st, a, T, weg, nach); }
const ENDE: Bild[] = [{ bis: .16, p: 'treffA', zittert: 1.6 }, { bis: .34, p: 'treffB' }, { bis: .82, p: 'kniet', sq: .95 }, { bis: 1.9, p: 'liegt', sq: .95 }, { bis: 9, p: 'ruht' }], AUGEN_AUS = 2.3, GEHT = 4.8;
/** Was er gerade zeigt. Löst Treffer und Ende aus. */
function jetzt(st: Stage, a: Actor): { b: Bild; i: number; k: number; key: string } | null {
  const t = st.t; if (a.dead && !lauf?.tot) { zeige(st, a, ENDE); letzterAtem(st, a); zerfaellt(st, a, { stoff: 'licht', pal: [[1, 1, 1], [.66, .82, 1], [.10, .18, .36]], ab: 1.9, dur: 2.3, zieht: [-1, 0], wind: [40, -120], rauch: [.42, .50, .62], hell: 1.35, n: 720 }); }
  if (!a.dead && a.clip?.n === 't' && t - a.clip.t0 < .1 && !(lauf && t - lauf.t0 < lauf.T.at(-1)!.bis)) zeige(st, a, [{ bis: .12, p: 'treffA', sq: 1.05 }, { bis: .30, p: 'treffB', sq: .94 }]);
  if (!lauf) return null; const q = t - lauf.t0, ende = lauf.T.at(-1)!.bis; if (q >= ende + NACH) { lauf = null; return null; }
  let i = lauf.T.findIndex(s => q < s.bis); if (i < 0) i = lauf.T.length - 1; return { b: lauf.T[i]!, i, k: q < ende ? 1 : q < ende + NACH / 2 ? .6 : .25, key: `${lauf.t0}|${i}|${q < ende ? '' : q < ende + NACH / 2 ? 'a' : 'b'}` };
}
/** Der Rauch in seinen Augen ist aus, da geht noch ein Atem in die kalte Luft und steigt davon. */
function letzterAtem(st: Stage, a: Actor): void {
  const b = a.at(0)[1]; st.after(.36, () => N.staub(st, a.at(0)[0] - 110, b, { r: 130, al: .55, dur: 1.2, farbe: WALD, k: .8 })); st.after(.84, () => { const x = a.at(0)[0]; N.staub(st, x, b + 6, { r: 260, al: .75, dur: 1.7, farbe: WALD }); N.druck(st, x, b, 420, .7, WALD); if (!st.calm) st.shake(5); });
  st.after(2.55, () => { const [x, y] = schnauze(a); for (let i = 0; i < 3; i++) N.rauch(st, x - 14, y + 4, { r: 46 + 14 * i, weit: 26, n: 3, al: .5, steig: 60 + 46 * i, zieht: -34 - 10 * i, dur: 2.1, delay: .14 * i, farbe: HAUCH, sanft: true }); st.licht(x - 40, y - 30, 420, BLASS, .9, 1.9); });
}

/** Sprung und Biss sind so breit, dass die Rute am Rand des üblichen Bilds abgeschnitten wäre: Sein Bild zeigt ein Viertel mehr und wird dafür größer gezeichnet. */
const WEIT = 1.25, PLATZ = { w: HB.w * WEIT, h: HB.h * WEIT, x: HB.x * WEIT, y: HB.y * WEIT };
let art2 = false;
function zeichne(st: Stage, a: Actor, x: number, y: number, sy: number, o: { rot: number; sq: number; hi: number; wh: number; tint: [number, number, number, number] }, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, J = jetzt(st, a), wild0 = offen !== undefined; die = 0;
  if (leckt && t > leckt.t0 + leckt.hit + 2) leckt = null;
  // In Ruhe zwölf Blätter je Sekunde, im Kampf stehen einzelne Bilder
  const b = J ? `${J.key}|${+wild0}|${Math.floor(t * 12)}` : `${Math.floor(t * 12)}`; if (b !== blatt) {
    blatt = b; const S = Math.max(.6, 1.5 * st.r.quality), p = wut(J && J.k === 1 ? WP[J.b.p] : wolfRuhe(t, wild0));
    if (J?.b.wisch) st.r.heroPic(VORBILD, F.male(wut(WP[lauf!.T[Math.max(0, J.i - 1)]!.p]), x, y, 0, t, .8 * st.r.quality, PLATZ)); st.r.heroPic(HB.n + 2, F.male(p, x, y, 1 / 12, t, S, PLATZ));
    augen = F.augen(); maul = F.ort('maul', maul); wunde = F.ort('wunde', wunde); naht = [0, 1, 2, 3, 4, 5].map(i => F.ort(`naht${i}`, wunde)); }
  // Selten: Er hebt den kranken Lauf an und sieht hin, oder er scharrt mit der gesunden Pranke den Boden auf
  if (!J && !a.dead && !st.calm && !a.clip && !leckt && t > laune) { laune = t + 8.5; if (art2 = !art2) zeige(st, a, [{ bis: .7, p: 'leckt' }, { bis: .85, p: 'leckt2' }, { bis: 1.0, p: 'leckt' }, { bis: 1.15, p: 'leckt2' }, { bis: 1.8, p: 'leckt' }]); else { zeige(st, a, [{ bis: .3, p: 'scharrt' }, { bis: .5, p: 'scharrt2' }, { bis: .75, p: 'scharrt' }, { bis: .95, p: 'scharrt2' }, { bis: 1.5, p: 'geduckt' }]); for (const d of [.3, .75]) st.after(d, () => { if (a.dead) return; const [X, Y] = a.at(0); N.splitter(st, X - 90, Y, Y + 8, 8, { stoff: 'krume', winkel: [-1.4, -.3], kraft: .8, k: .9 }); N.staub(st, X - 70, Y, { r: 90, al: .5, dur: .9, farbe: WALD, k: .7 }); }); } }
  const m = a.scale, tot = a.dead ? t - a.dead : 0, lebt = !a.dead || tot < AUGEN_AUS, matt = a.dead ? klemm((AUGEN_AUS - tot) / 1.6) : 1, geht = a.dead ? klemm((GEHT - tot) / 1.1) : 1, k = born * matt, wild = wild0 && !a.dead, puls = st.calm ? 1 : .86 + .14 * Math.sin(t * (wild ? 7 : 3.4));
  if (lebt) augen.forEach(([u, v], i) => {
    const X = x + u * m, Y = y + v * m, g = i ? .7 : 1; st.r.add.glow(X, Y, 30 * g, BLASS, .5 * puls * k, .7); st.r.add.glow(X, Y, 9 * g, [.9, .97, 1], .5 * puls * k, .7);
    // Weißer Rauch: zwei sich windende Fahnen je Auge, die aufsteigen, nach hinten ziehen und ausfransen
    const n = 22, hoch = wild ? 190 : 150; for (let f = 0; f < 2; f++) for (let j = 0; j < n; j++) {
      const q = ((t * (wild ? .62 : .42) + j / n) % 1 + 1) % 1, w = Math.sin(q * 6.5 - t * 1.7 + f * 2.4 + i) * (3 + 17 * q) * g, zf = Math.abs(Math.sin(j * 91.7 + f * 47.3 + i * 13) * 43758.5) % 1, r = (3.2 + 17 * q * (.6 + .8 * zf)) * g;
      st.r.add.glow(X + (i ? -1 : 1) * (4 + (30 + 44 * f) * q ** 1.2) * g + w, Y - hoch * q ** .85 * g * (f ? .72 : 1), r * 1.7, [.80, .90, 1], (wild ? .46 : .36) * Math.min(1, q * 9) * (1 - q) * (.5 + zf) * k, 1.15); }
  });
  // Jeder gerissene Stich lässt Mondlicht durch, ist die Naht ganz auf, bricht es aus ihm heraus wie in der Zeichnung
  if (!a.dead && (wild || auf)) { const n = wild ? 6 : auf / 14 * 6; naht.forEach(([u, v], i) => { const s = klemm(n - i); if (s) { st.r.add.glow(x + u * m, y + v * m, wild ? 26 : 20, BLASS, .5 * s * puls * k, .8); st.r.add.glow(x + u * m, y + v * m, 6, [.9, .97, 1], .8 * s * puls * k, .7); } });
    if (wild) { const X = x + wunde[0] * m, Y = y + wunde[1] * m; st.r.add.glow(X, Y, 80, BLASS, .55 * puls * k, .8); st.r.add.glow(X, Y, 26, [.9, .97, 1], .8 * puls * k, .7); st.r.lights.push({ x: X, y: Y, r: 420, s: .8 * puls * k, c: BLASS }); } }
  st.r.lights.push({ x: x - 70, y: y - 150, r: 430, s: .26 * born * geht, c: BLASS }); st.r.add.glow(x, y + 4, 210, BLASS, .10 * born * geht, .14);
  const rot = J ? o.rot : o.rot * .5, al = a.al * born; if (J?.b.wisch && spur.length) spur.forEach(([u, v], i) => st.r.sprites.push({ atlas: 'hero', f: String(VORBILD), x: u, y: v, z: sy - 2 + i, rot, sq: 1, scale: m * WEIT, flip: 1, al: .22 + .16 * i, hi: .4, wh: 0, die: 0, tint: [.02, .03, .05, .75], rim: BLASS, left: false, ghost: 0, aura: 0, auraM: FAHL }));
  spur = [...spur.slice(-1), [x, y]];
  st.r.sprites.push({ atlas: 'hero', f: String(HB.n + 2), x, y, z: sy, rot, sq: o.sq, scale: m * WEIT, flip: 1, al, hi: Math.max(o.hi, .5), wh: o.wh, die, tint: o.tint, rim: BLASS, left: false, ghost: 0, aura: a.dead ? .15 * geht + .35 * matt : (wild ? .95 : .7) + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: FAHL });
}

const WALD: V3 = [.30, .25, .20], HAUCH: V3 = [.80, .88, 1];
const schnauze = (A: Actor): [number, number] => { const [x, y] = A.at(0), m = maul; return [x + m[0] * A.scale, y + m[1] * A.scale]; };
/** Drei Krallen reißen den Boden auf, von rechts nach links durch (x, y). Die Furchen bleiben eine Weile offen. */
function furchen(st: Stage, x: number, y: number, k: number): void {
  const S = [-1, 0, 1].map(i => ({ dx: 26 * i, dy: 31 * i, l: 340 + 50 * (1 - Math.abs(i)), w: .06 * i - .05 })), zug = .14;
  st.run(4.2, (q, p) => { const al = Math.min(1, (1 - p) * 4); for (const s of S) { const n = 11, bis = Math.min(1, q / zug) * n; for (let j = 0; j < bis; j++) { const u = j / (n - 1), X = x + s.dx + s.l * (.55 - u), Y = y + s.dy + s.w * s.l * (u - .5) + 5 * Math.sin(u * 7 + s.dy), r = 14 * k * Math.sin(Math.PI * (.12 + .82 * u)) + 2;
    st.r.img.box(K.FLECK, X, Y - r * .75, 30, r * .8, 1, 1, [j + s.dx], [.34, .24, .15], [.20, .13, .08], undefined, .75 * al); st.r.img.box(K.FLECK, X, Y, 27, r, 1, 1, [j * 3 + s.dy], [0, 0, 0], [0, 0, 0], undefined, .95 * al); } } });
  for (let j = 0; j < 5; j++) st.after(zug * j / 5, () => { const X = x + 170 - 75 * j; N.splitter(st, X, y, y + 14, 13, { stoff: 'krume', k, winkel: [-2.9, -1.2], r: [7, 26], kraft: 1.05, liegt: 1.4 }); if (j % 2 === 0) N.splitter(st, X, y, y + 14, 4, { stoff: 'stein', k, winkel: [-2.8, -1.3], liegt: 1.4 }); N.rauch(st, X - 20, y - 40, { r: 74 * k, weit: 50, n: 2, al: .75, steig: 40, zieht: -110, dur: 1.4, farbe: WALD }); });
}

/** Absprung oder Landung: Erde und Staub unter den Pfoten. */
const erde = (st: Stage, x: number, y: number, k: number, winkel: [number, number]): void => { N.splitter(st, x, y, y + 10, Math.round(14 * k), { stoff: 'krume', winkel, k: 1.2 * k }); N.staub(st, x, y + 6, { r: 200 * k, al: .7, dur: 1.2, farbe: WALD }); };
/** Sprung: tief geduckt gehalten, lang gestreckt durch die Luft, dann fällt die Pranke. Er landet auf dem kranken Lauf und knickt ein. */
function springt(st: Stage, a: Actor, ziel: Actor, hit: number, voll: boolean): void {
  const w = bis(a, ziel, 2.7), s = hit / .5, von = a.at(0), b = w2s(ziel.x, ziel.y)[1];
  zeige(st, a, takte([{ bis: .19, p: 'geduckt', weg: -.05, sq: .93, zittert: 1 }, { bis: .25, p: 'stoesst', wisch: true, weg: .12, z: .5, rot: .10, sq: 1.06 }, { bis: .40, p: 'fliegt', weg: .80, z: 1.9, rot: .03, fliegt: true }, { bis: .47, p: 'holtAus', weg: .95, z: .9, rot: -.03, fliegt: true },
    { bis: .82, p: 'pranke', wisch: true, weg: 1, sq: .88, zittert: 1 }, { bis: 1.08, p: 'l2', weg: .97, sq: .95 }, { bis: 1.20, p: 'hoppelt', weg: .66, z: .5, fliegt: true }, { bis: 1.28, p: 'knickt', weg: .62 }, { bis: 1.42, p: 'hoppelt', weg: .24, z: .5, fliegt: true }, { bis: 1.50, p: 'knickt', weg: .2 }, { bis: 1.62, p: 'hoppelt', weg: 0, z: .3, fliegt: true }], hit), w, .02);
  st.after(.19 * s, () => erde(st, von[0] + 60, von[1], 1, [-1.5, -.2]));
  st.after(Math.max(0, hit - .05), () => { const x = ziel.at(0)[0]; if (voll) furchen(st, x + 90, b + 40, 1.25); else N.splitter(st, x + 60, b, b + 10, 12, { stoff: 'krume' }); });
  st.after(hit, () => { const x = ziel.at(0)[0]; st.stoss(.03, x, b - 90); N.druck(st, x + 60, b + 8, 560, .9, WALD); st.licht(x + 90, b - 150, 760, BLASS, 1.1, .8); bossbild(st, x, b - 110, BLASS, 'kralle', 2.5); });
  if (voll) for (const d of [1.20, 1.42]) st.after(d * s, () => { const [x, y] = a.at(0); N.staub(st, x - 60, y, { r: 90, al: .45, dur: .8, farbe: WALD, k: .7 }); });
}
/** Biss: schleicht flach heran, schnappt zu, stemmt sich dagegen und schüttelt das Opfer dreimal, dann reißt er los. */
function beisst(st: Stage, a: Actor, ziel: Actor, hit: number): void {
  const w = bis(a, ziel, 3.0), s = hit / .5;
  zeige(st, a, takte([{ bis: .12, p: 'l1', weg: .10 }, { bis: .24, p: 'l1b', weg: .34 }, { bis: .34, p: 'l1', weg: .56 }, { bis: .40, p: 'geduckt', weg: .60, sq: .94 }, { bis: .48, p: 'schnappt', wisch: true, weg: .96, fliegt: true, sq: 1.05 },
    { bis: .62, p: 'packt', weg: 1, zittert: 1.2 }, { bis: .71, p: 'schuettelt', wisch: true, weg: 1.03 }, { bis: .80, p: 'schuettelt2', wisch: true, weg: .97 }, { bis: .89, p: 'schuettelt', wisch: true, weg: 1.03 }, { bis: .98, p: 'schuettelt2', wisch: true, weg: .97 }, { bis: 1.08, p: 'reisst', wisch: true, weg: .92, sq: 1.04 }, { bis: 1.22, p: 'l2', weg: .92 },
    { bis: 1.28, p: 'hoppelt', weg: .60, z: .45, fliegt: true }, { bis: 1.36, p: 'knickt', weg: .56 }, { bis: 1.50, p: 'hoppelt', weg: .16, z: .45, fliegt: true }, { bis: 1.58, p: 'knickt', weg: .12 }], hit), w, .12);
  st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1]; bossbild(st, x, y, BLASS, 'kralle', 3.0); N.druck(st, x + 50, b + 6, 380, .7, WALD); st.licht(x + 60, y - 30, 700, BLASS, 1.1, .7); });
  // Das Opfer hängt im Maul und geht mit
  if (st.calm) return; st.mod(ziel, .5 * s, (_, q, o) => { const i = Math.floor((q / s - .12) / .09); if (i < 0 || q > .5 * s) return; const h = i % 2 ? -1 : 1; o.x += .22 * h; o.rot += -.16 * h; if (h > 0) o.z += .32; }, hit);
  for (const d of [.62, .80, .98]) st.after(d * s, () => { const [x, y] = schnauze(a), b = ziel.at(0)[1]; N.staub(st, x, b, { r: 110, al: .5, dur: .8, farbe: WALD, k: .7 }); N.splitter(st, x, y, b, 5, { stoff: 'krume', k: .8, r: [3, 8] }); st.kamera.ruck(st.t, d === .80 ? 0 : 3.1, 9); });
  st.after(1.0 * s, () => { const [x, y] = schnauze(a); N.rauch(st, x - 10, y, { r: 54, weit: 40, n: 3, al: .5, steig: 40, zieht: -60, dur: 1.3, farbe: HAUCH, sanft: true }); });
}

export const WOLF_BILD: Chefbild = {
  look: { sprite: 'altwolf', size: 3.6, shadow: 150 }, platz: id => id === 'altwolf' ? [8.6, .8] : undefined, intro: INTRO_WOLF,
  async lade(st) { laedt ??= (toeneLaden('wolf'), new Blattfigur('altwolf').lade()); figur = await laedt; void st; },
  raeume() { figur?.frei(); },
  aufbau(f) { toeneLaden('wolf'); auf = 0; riss = -9; offen = undefined; leckt = null; blatt = ''; lauf = null; spur = []; laune = f.st.t + 5; for (const a of f.st.actors.values()) if (a.sprite === 'altwolf') {
    a.zeichner = zeichne; a.geht = GEHT; const st = f.st; let naechst = st.t + 1;
    // Sein Atem steht in der kalten Luft, mit offener Naht hechelt er
    st.run(1e9, () => { if (a.dead || st.t < naechst) return; const wild = offen !== undefined; naechst = st.t + (wild ? .85 : 2.3); const [x, y] = schnauze(a); N.rauch(st, x - 16, y + 4, { r: wild ? 50 : 40, weit: 38, n: 3, al: wild ? .46 : .36, steig: 16, zieht: wild ? -90 : -58, dur: wild ? 1.3 : 1.9, farbe: HAUCH, sanft: true }); st.licht(x - 60, y, 210, BLASS, .55, 1.2); });
  } },
  hit: .5, abschied: 4.8,
  /** Zwei Angriffe im Wechsel: der Sprung mit der Pranke und der Biss. */
  schlag(f, A, ziel, hit) {
    const st = f.st, voll = st.tempo < 4 && !st.calm; art = voll ? 1 - art : 1; const s = hit / .5; if (art) springt(st, A, ziel, hit, voll); else beisst(st, A, ziel, hit);
    laune = Math.max(laune, st.t + 1.6 * s + 2);
  },
  schritt(f, s, A, vor) {
    const st = f.st, stelle = (): [number, number] => { const w = wunde; return [A.at(0)[0] + w[0] * A.scale, A.at(0)[1] + w[1] * A.scale]; };
    if (s.was === 'naht') { const w = s.wert ?? 0; st.after(vor, () => { auf = 14 - w; riss = st.t; const p = stelle(); st.sparks(p[0], p[1], 9, [[1, .95, .9], [.9, .2, .2], [.4, .02, .04]], { sp: [60, 420] }); st.flinch(A, .5); sfx.naht(); }); }
    else if (s.was === 'offen') { offen = st.t; auf = 14; leckt = null; sfx.heult(); zeige(st, A, [{ bis: Math.max(.08, vor * .85), p: 'holtLuft', sq: .94 }, { bis: vor + .45, p: 'heult', sq: 1.03, zittert: .9 }, { bis: vor + 1.2, p: 'mond', wisch: true, zittert: .9 }, { bis: vor + 1.4, p: 'mond2' }]); st.after(vor, () => { const p = stelle(); sfx.naht(); bluten(st, A, .9, 1, 1.1); st.flash(p[0], p[1], 220, ROT, 1.1, .5, 1.1); const m = schnauze(A), b = A.at(0)[1]; N.druck(st, m[0], b, 900, 1.2, WALD); for (let i = 0; i < 4; i++) N.rauch(st, m[0] - 10, m[1] - 20, { r: 60 + 16 * i, weit: 30, n: 3, al: .42, steig: 110 + 50 * i, zieht: -50 - 30 * i, dur: 2, delay: .12 * i, farbe: HAUCH, sanft: true }); st.licht(m[0] - 40, m[1] - 60, 720, BLASS, 1.4, 1.6); N.splitter(st, m[0], b, b + 10, 20, { stoff: 'krume', k: 1.2 }); st.shake(12); }); }
    else if (s.was === 'leckt') { offen = undefined; leckt = { t0: st.t, hit: Math.max(.2, vor) }; sfx.leckt(); { const T: Bild[] = [{ bis: leckt.hit * .4, p: 'leckt' }]; for (let i = 0; i < 7; i++) T.push({ bis: leckt.hit * .4 + .24 * (i + 1), p: i % 2 ? 'leckt2' : 'leckt' }); zeige(st, A, T); } st.after(vor, () => { auf = 0; st.heal(A, .1); f.ui.pop(A.at(A.size), `+${s.amount}`, { name: '', icon: 'herz', col: '#7dff9a' }, false); }); }
  },
};
