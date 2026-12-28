/** Das Schwarze Einhorn im Kampf. Alles dreht sich um seine Bahn: Nimmt es Anlauf, glühen am Boden Hufspuren auf und zeigen, wohin es rennen wird. Jede deiner Ketten biegt die Spur weiter zur nächsten Birke, bis es sich mit dem Horn darin festrennt.
 *  Solange es steckt, treibt jede Kette einen der drei alten Jagdspeere in seinem Rücken tiefer. Dann reißt es sich los, und der Baum fällt wirklich um. Nie ein Balken: Die Spur und die Länge der Speere sagen alles.
 *  Birken sind echt (`tools/art/quellen/birke.py`), die Speere sind aus den Bildern des Auftraggebers geschnitten (`tools/art/posen/speere.py`) und werden hier auf die Figur gemalt. Hufspuren, fallende Bäume und der Sturmlauf durch alle hindurch gehören nur ihm. */
import { B } from '../../core/data.ts';
import { toeneLaden } from '../audio.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import { EINHORN_P, einhornRuhe } from '../bossposen.ts';
import { bluten } from '../fx.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_EINHORN } from '../intro_einhorn.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import type { Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
/** Blasses Mondlicht mit einem Hauch Rosa: so glühen Augen, Hufspuren und Wunden. */ const MOND: Pal = [[1, .97, .95], [1, .68, .74], [.36, .12, .18]], LAUB: readonly [V3, V3] = [[.24, .14, .03], [.72, .50, .14]], HOLZ: readonly [V3, V3] = [[.30, .19, .09], [.86, .64, .36]], ERDE: V3 = [.36, .31, .26];
const AURA = [1, 0, 0, .70, 0, 0, .77, 0, 0], FIGUR = HB.n + 230, STAMM = HB.n + 231, STUMPF = HB.n + 232, BAUMGANZ = HB.n + 233;
/** Die drei Birken, die auf dem Platz stehen: Ort in der Welt, in dieser Reihenfolge rennt es hinein. `platz/birken.py` lässt dort Lücken. */ const BAUM: readonly P2[] = [[-2.6, 4.0], [.1, 4.1], [2.8, 4.0]];
/** Der Stamm bricht auf Höhe des Horns (Welteinheiten). */ const BRUCH = 2.75;
/** Ein Bildpunkt des Posenblatts in Figurenpunkten, Schaft im Bild: Einstich und Länge. */ const FEIN = 320 / 1145, SCHAFT = { x: 10, y: 60, l: 352 };
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

interface Birke { /** Beginn des Falls, sonst unendlich */ faellt: number; dir: number; bebt: number; /** landet */ lag: boolean }
interface Stand { augen: P2[]; horn: P2; speer: { an: P2; aus: P2 }[]; /** 0 lose, 1 tief */ tief: number[]; soll: number; birken: Birke[]; /** Nummer der Birke, auf die es gerade zuläuft */ naechste: number; /** Beginn des Anlaufs */ lauf: number; bahn: number; bahnSoll: number; stiess: number; stuermt: number; treffer: number; fest: P2 | null; /** steht gerade wirklich am Baum */ dort: boolean; saat: number; erklaert: boolean; zeit: number; frei: number }
const neu = (): Stand => ({ augen: [], horn: [-190, -327], speer: [], tief: [0, 0, 0], soll: 0, birken: BAUM.map(() => ({ faellt: Infinity, dir: -1, bebt: -9, lag: false })), naechste: 0, lauf: -1, bahn: 0, bahnSoll: 0, stiess: -9, stuermt: -9, treffer: 0, fest: null, dort: false, saat: 1, erklaert: false, zeit: 0, frei: Infinity });
let S = neu(), laedt: Promise<void> | null = null, figur: Blattfigur | null = null, schaft: HTMLImageElement | null = null, holz: HTMLImageElement | null = null, blatt = '', art = 0;

const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.gemalt?.[0] ? [a.gemalt[0].x, a.gemalt[0].y] : a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };
/** Wie weit sein Horn vor ihm ist, in Welteinheiten. */ const reich = (a: Actor): number => 199 * a.scale / 69;
const laub = (st: Stage, x: number, y: number, n: number, kraft = .7, winkel?: P2): void => { N.splitter(st, x, y - 8, y + 6, n, { stoff: 'fetzen', farbe: LAUB, kraft, r: [4, 9], ...(winkel ? { winkel } : {}) }); };

// ---------- Birken ----------
/** Legt die zwei Hälften der Birke so in den Bildspeicher, dass der Bruch auf dem Drehpunkt liegt. */
function legeBirken(st: Stage): void {
  if (!holz) return; const w = 200, h = 620; [BAUMGANZ, STAMM, STUMPF].forEach((n, i) => { const m = 600 / HB.y, c = document.createElement('canvas'); c.width = Math.round(HB.w * m); c.height = Math.round(HB.h * m); c.getContext('2d')!.drawImage(holz!, i * w, 0, w, h, HB.x * m - w / 2, 0, w, h); (c as Zeichnung).gemalt = true; /* ohne Flächen: gilt als Foto */ st.r.heroPic(n, c); });
}
/** Solange ein Einschlagbild steht, sind Birken und Hufspur aus: Dort zählen nur die Umrisse. */ const imBild = (st: Stage): boolean => !!st.einschlag && performance.now() - st.einschlag.t0 <= st.einschlag.dur;
function birken(st: Stage): void {
  const scale = 600 / HB.y; S.birken.forEach((b, i) => {
    const [wx, wy] = BAUM[i]!, [x, y] = w2s(wx, wy), Y = y - (w2s(0, 0)[1] - w2s(0, 0, BRUCH)[1]), q = st.t - b.faellt, naechste = S.lauf >= 0 && i === S.naechste ? S.bahn : 0; if (imBild(st)) return;
    const teil = (f: number, X: number, Yy: number, rot: number, al: number, z: number) => st.r.sprites.push({ atlas: 'hero', f: String(f), x: X, y: Yy, z, rot, sq: 1, scale, flip: i === 1 ? -1 : 1, al, hi: .34 + .5 * naechste, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [naechste * 1, naechste * .68, naechste * .74], left: false, ghost: 0 });
    if (q >= 0) teil(STUMPF, x, y, 0, 1, y); const beb = .035 * Math.exp(-(st.t - b.bebt) * 3.2) * Math.sin((st.t - b.bebt) * 31);
    if (q < 0) teil(BAUMGANZ, x, y, beb * .6 + .003 * Math.sin(st.t * .8 + i * 2), 1, y);
    else { // Erst knarzt er langsam zur Seite, dann schlägt er auf, federt nach und versinkt im Dunst
      const k = klemm(q / 1.15), w = 1.53 * k ** 2.6 - (q > 1.15 ? .07 * Math.exp(-(q - 1.15) * 5) * Math.abs(Math.sin((q - 1.15) * 11)) : 0), al = 1 - weich((q - 2.6) / 1.5); if (al > .01) teil(STAMM, x + b.dir * 26 * k, Y + (y - Y - 12) * k ** 3, b.dir * w, al, y + 1);
      if (k >= 1 && !b.lag) { b.lag = true; if (!st.calm) st.shake(9); for (let j = 0; j < 7; j++) { const X = x + b.dir * (60 + 86 * j); N.staub(st, X, y, { r: 80 + 8 * j, al: .5, farbe: ERDE, delay: .015 * j }); laub(st, X, y, 7, .8); } N.splitter(st, x + b.dir * 30, y - 20, y + 8, 14, { stoff: 'holz', farbe: HOLZ, kraft: .8, r: [5, 16] }); st.welle(x + b.dir * 260, y, 420, 12, .4); } // TON: Aufprall des Stamms
    }
    if (naechste > .02) st.r.add.glow(x, Y, 60 + 90 * naechste, MOND[1], .20 * naechste);
  });
}

// ---------- Hufspuren ----------
/** Ein Hufabdruck aus Licht, flach auf dem Boden, offen nach hinten. */
function huf(st: Stage, x: number, y: number, w: number, r: number, k: number): void {
  if (k < .02) return; const c = Math.cos(w), s = Math.sin(w), p = (a: number): P2 => { const u = Math.cos(a) * r, v = Math.sin(a) * r * .82; return [x + c * u - s * v, y + (s * u + c * v) * .56]; }; for (let j = 0; j < 6; j++) st.r.lines.seg(K.LINE, ...p(-2.35 + 4.7 * j / 6), ...p(-2.35 + 4.7 * (j + 1) / 6), r * .24, r * .5, MOND[0], MOND[1], MOND[2], .9 * k); st.r.add.glow(x, y, r * 2.4, MOND[1], .16 * k, .5);
}
const kurve = (a: P2, b: P2, c: P2, u: number): P2 => { const v = 1 - u; return [v * v * a[0] + 2 * u * v * b[0] + u * u * c[0], v * v * a[1] + 2 * u * v * b[1] + u * u * c[1]]; };
/** Die Bahn, die es laufen wird: von seinen Hufen zum Helden, von den Ketten zur Birke gebogen. */
function spur(st: Stage, A: Actor): void {
  if (S.lauf < 0 || A.dead || imBild(st)) return; const q = st.t - S.lauf, an = weich(q / .5), [ax, ay] = A.at(0), H = st.hero.at(0), baum = S.birken[S.naechste] ? w2s(...BAUM[S.naechste]!) : w2s(-3.5, 5.6), b = weich(S.bahn), T: P2 = [H[0] + (baum[0] - H[0]) * b, H[1] + (baum[1] - H[1]) * b], a: P2 = [ax - 190, ay + 4], m: P2 = [a[0] + (T[0] - a[0]) * .62, a[1] + (T[1] - a[1]) * .12 + 30 * (1 - b)];
  const lang = Math.hypot(T[0] - a[0], (T[1] - a[1]) * 1.6), n = Math.max(6, Math.round(lang / 40)), welle = q * (1.0 + .25 * q) % 1.35, zuckt = Math.exp(-(st.t - S.stiess) * 5), druck = klemm(q / B.einhorn.anlauf);
  for (let i = 0; i < n; i++) { const u = (i + .6) / n, da = weich((an * 1.25 - u) / .22); if (da <= 0) continue; const p = kurve(a, m, T, u), v = kurve(a, m, T, u + .02), w = Math.atan2((v[1] - p[1]) / .56, v[0] - p[0]), s = (i % 2 ? 1 : -1) * 10, z = Math.exp(-((u - welle) ** 2) / .008); huf(st, p[0] - Math.sin(w) * s, p[1] + Math.cos(w) * s * .56, w, 9.5, da * (.26 + .30 * druck + .75 * z + .7 * zuckt) * (st.calm ? .7 : 1)); }
  // Wo sie endet, steht ein großer Huf: über dem Helden oder am Fuß der Birke
  huf(st, T[0], T[1] + 2, Math.PI, 44 + 5 * Math.sin(q * 6), an * (.35 + .55 * druck + .4 * zuckt)); st.r.lights.push({ x: T[0], y: T[1] - 40, r: 300, s: .5 * an * (.4 + .6 * druck), c: MOND[1] });
}

// ---------- Figur ----------
const papier = document.createElement('canvas'), richtung = document.createElement('canvas'), dunkel = document.createElement('canvas');
/** Malt die drei Speere in seinen Rücken, jeder so weit draußen, wie er noch heraussteht. Wer frisch getroffen wurde, zittert. */
function speere(F: Blattfigur, c: HTMLCanvasElement, M: number, t: number): HTMLCanvasElement {
  if (!schaft || t > S.frei) return c; const roh = c as Zeichnung; if (papier.width !== c.width || papier.height !== c.height) { papier.width = c.width; papier.height = c.height; }
  const m = M * FEIN, male_ = (g: CanvasRenderingContext2D, bild: CanvasImageSource) => S.speer.forEach(({ an, aus }, i) => {
    const k = S.tief[i]!, w = Math.atan2(aus[1] - an[1], aus[0] - an[0]) + .05 * Math.sin(t * 37 + i * 2) * Math.exp(-(t - S.stiess) * 4) * (i < S.soll ? .4 : 1), L = SCHAFT.l * .60 * weich(k); g.save(); g.setTransform(M, 0, 0, M, HB.x * M, HB.y * M); g.translate(an[0], an[1]); g.rotate(w); g.scale(m / M, m / M); g.beginPath(); g.rect(-6, -90, 460, 180); g.clip(); g.drawImage(bild, -SCHAFT.x - L, -SCHAFT.y); g.restore();
  });
  const g = papier.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0); male_(g, schaft);
  const n = papier as Zeichnung; n.gemalt = true; n.eng = roh.eng ?? false; n.form = roh.form && (() => { const f = roh.form!(), h = richtung.getContext('2d')!; if (richtung.width !== f.width || richtung.height !== f.height) { richtung.width = f.width; richtung.height = f.height; } h.clearRect(0, 0, f.width, f.height); h.drawImage(f, 0, 0); male_(h, dunkel); return richtung; }); return n;
}
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, matt = t < a.benommen && !a.dead, J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), laeuft = S.lauf >= 0 && !a.dead, zuckt = a.clip?.n === 't' && t - a.clip.t0 < a.clip.hit + a.clip.back, dt = klemm(t - S.zeit, 0, .1); S.zeit = t;
  S.tief.forEach((k, i) => { S.tief[i] = i < S.soll ? Math.min(1, k + dt * 7) : k; }); S.bahn += (S.bahnSoll - S.bahn) * Math.min(1, dt * 7);
  const los = S.tief.some(k => k > .01 && k < .99) || t - S.stiess < .6, b = J?.key ?? String(Math.floor(t * (laeuft || los ? 24 : 12)) * 8 + (matt ? 1 : laeuft ? 2 : zuckt ? 3 : 0)); if (b !== blatt || los) {
    blatt = b; const P = EINHORN_P, M = Math.max(.6, 1.5 * st.r.quality), q = t - S.lauf, R = matt ? Math.floor(t * 1.5) % 2 ? P.matt : P.matt2 : laeuft ? q < .45 ? P.baeumt : Math.floor(Math.min(q * 2.6 + q * q * .25, q * 4.4)) % 2 ? P.zielt : P.zielt2 : zuckt ? P.treff2 : st.calm ? P.ruhe : einhornRuhe(t);
    const c = J ? maleSatz(F, J, x, y, 1 / 12, t, M, HB) : F.male(R, x, y, 1 / 12, t, M, HB); S.augen = F.augen(); S.horn = F.ort('horn', S.horn); if (F.hat('sp0')) S.speer = [0, 1, 2].map(i => ({ an: F.ort('sp' + i, [0, -200]), aus: F.ort('se' + i, [60, -260]) })); st.r.heroPic(FIGUR, speere(F, c, M, t));
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, rot = J ? o.rot : o.rot * .3, voll = laeuft ? klemm((t - S.lauf) / B.einhorn.anlauf) : 0, zorn = S.birken.every(q => q.faellt < Infinity) ? 1 : 0;
  if (wach(st, a)) for (const [u, v] of S.augen) { st.r.add.glow(x + u * m, y + v * m, 12 + 6 * voll + 4 * zorn, MOND[1], (matt ? .22 : .60 + .5 * voll) * k, .5); st.r.add.glow(x + u * m, y + v * m, 3, MOND[0], (matt ? .4 : 1.1) * k, .7); }
  if (!a.dead && k > .1) { const [u, v] = S.horn, h = voll + .35 * zorn; if (h > .05) { st.r.add.glow(x + u * m, y + v * m, 20 + 36 * h, MOND[1], .5 * h * k); st.r.add.glow(x + u * m, y + v * m, 4, MOND[0], 1.1 * h * k); } }
  // Aus jeder tiefen Wunde sickert Licht
  if (t < S.frei) S.speer.forEach(({ an }, i) => { const f = S.tief[i]! * (a.dead ? nachglut(st, a) : .75 + .25 * Math.sin(t * 2.3 + i * 2)); if (f > .05) { st.r.add.glow(x + an[0] * m, y + an[1] * m, 26, [1, .30, .40], .55 * f * k); st.r.add.glow(x + an[0] * m, y + an[1] * m, 7, MOND[0], .8 * f * k); } });
  st.r.lights.push({ x, y: y - 150, r: 430, s: (.40 + .45 * voll) * k, c: [1, .74, .80] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : rot, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .54), wh: o.wh * .3, die, tint: o.tint, rim: [1, .72, .78], left: false, ghost: 0, aura: a.dead ? .8 * nachglut(st, a) : matt ? .42 : .82 + .3 * voll + .14 * zorn + (st.calm ? 0 : .04 * Math.sin(t * 1.7)), auraM: AURA });
}

/** Getroffen wirft es den Kopf hoch. Am Ende bäumt es sich noch einmal auf, geht in die Knie, und die Speere fallen aus ihm heraus. Es löst sich in Mondlicht auf, und eine Hufspur führt von ihm fort in den Wald. */
bewegt('einhorn', {
  geht: 5.4, augenAus: 2.3,
  treff: () => [{ bis: .17, p: EINHORN_P.treff1, sq: 1.02 }, { bis: .40, p: EINHORN_P.treff2 }],
  stirbt(st, a) {
    const P = EINHORN_P, w = S.fest ? 1 : 0, W: P2 = S.fest ?? [0, 0]; S.lauf = -1; S.stuermt = -9; S.frei = st.t + 1.25; const hier = (): P2 => { const [x, y] = w2s(a.x + W[0] * w, a.y + W[1] * w); return [x, y]; }, [x, y] = hier();
    zeige(st, a, [{ bis: .22, p: P.treff1, weg: w }, { bis: .62, p: w ? P.reisst : P.baeumt, weg: w, sq: 1.02 }, { bis: 1.05, p: P.wankt, weg: w, zittert: .6 }, { bis: 1.8, p: P.steckt, weg: w, sq: .95 }, { bis: 9, p: P.liegt, weg: w }], W, .02);
    st.after(1.06, () => { if (!st.calm) st.shake(7); N.staub(st, x, y + 4, { r: 190, al: .5, farbe: ERDE }); laub(st, x, y, 22, .8); });
    st.after(1.25, () => S.speer.forEach(({ an, aus }, i) => { const p: P2 = [x + (an[0] + aus[0]) / 2 * a.scale, y + (an[1] + aus[1]) / 2 * a.scale], r = Math.atan2(aus[1] - an[1], aus[0] - an[0]); faelltHeraus(st, p, r, y + 14 + 16 * i, 26 + 30 * i); }));
    // Ein Mondstrahl findet es, danach geht es als Hufspur davon
    st.run(4.6, (q, u) => { const k = weich(q / 1.2) * (1 - weich((u - .78) / .22)); st.r.add.glow(x + 20, y - 210, 300, [.95, .78, .84], .12 * k, 1.5); st.r.lights.push({ x: x + 60, y: y - 260, r: 900, s: .9 * k, c: [.96, .80, .86] }); }, .7);
    st.run(3.6, (q, u) => { const A: P2 = [x - 60, y + 26], C = w2s(7.4, 11.5), M: P2 = [x + 330, y + 30]; for (let i = 0; i < 24; i++) { const v = (i + .5) / 24, an = klemm((q - v * 2.0) * 6), p = kurve(A, M, C, v), e = kurve(A, M, C, v + .02), w_ = Math.atan2((e[1] - p[1]) / .56, e[0] - p[0]), s = (i % 2 ? 1 : -1) * 10; if (an > 0) huf(st, p[0] - Math.sin(w_) * s, p[1] + Math.cos(w_) * s * .56, w_, 10 - 4 * v, an * Math.exp(-Math.max(0, q - v * 2.0) * .9) * (1 - weich((u - .85) / .15))); } }, 2.0);
    st.after(1.7, () => leuchte(st, 'schild', x, y - 80, MOND, { r: 1200, s: 1.1, lang: 2.6 })); zerfaellt(st, a, { stoff: 'licht', pal: MOND, ab: 2.1, dur: 2.2, zieht: [.86, -.5], wind: [64, -58], rauch: [.34, .28, .32], hell: 1.2, eigen: .35, n: 800 }); // TON: Zusammenbrechen, danach Stille
  },
});
/** Ein Speer rutscht aus der Wunde, fällt und bleibt liegen. */
function faelltHeraus(st: Stage, p: P2, r: number, boden: number, weit: number): void {
  if (!schaft) return; const F = 116, dreh = rnd(.7, 1.3); st.run(3.4, (q, u) => { const t = Math.min(q, .42), k = t / .42, y = p[1] + (boden - p[1]) * k * k - 50 * Math.sin(Math.PI * k) * .6, w = r + dreh * k, x = p[0] + weit * k, c = Math.cos(w) * F / 2, s = Math.sin(w) * F / 2 * (1 - .75 * k * k), al = 1 - klemm((u - .8) * 5); st.r.img.box(K.FLECK, x, boden + 4, 56, 7, 1, 1, [weit], [0, 0, 0], [0, 0, 0], undefined, .5 * al * k); st.r.img.box(K.STUECK, x, y, F / 2, 4.2, 1, 1, [1, .08, r, 1], [.20, .12, .06], [.66, .46, .28], undefined, al, Math.atan2(s, c)); });
  st.after(.42, () => N.staub(st, p[0] + weit, boden, { r: 34, al: .35, farbe: ERDE }));
}

// ---------- Angriffe ----------
const brust = (z: Actor): P2 => z.at(z.size * .55);
/** Laub und Erde fliegen auf, wo seine Hufe treffen. */ const huftritte = (st: Stage, a: Actor, T: number[]): void => { for (const d of T) st.after(d, () => { if (a.dead) return; const [x, y] = ort(a, [-60, 0]); laub(st, x + rnd(-60, 90), y, 6, .7, [-1.9, -.2]); N.staub(st, x + 40, y, { r: 54, al: .34, farbe: ERDE }); }); };
/** Das Horn zieht einen feinen hellen Strich durch die Luft. */
function hornzug(st: Stage, a: Actor, ab: number, dur: number): void { let vor: P2 | null = null; const Q: [P2, P2, number][] = []; st.run(dur + .22, q => { const p = ort(a, S.horn); if (q < dur && vor && Math.hypot(p[0] - vor[0], p[1] - vor[1]) > 6) Q.push([vor, p, st.t]); vor = p; for (const [u, v, t] of Q) { const k = 1 - (st.t - t) / .2; if (k > 0) st.r.lines.seg(K.LINE, ...u, ...v, 5 * k + 1, 9, MOND[0], MOND[1], MOND[2], .9 * k); } }, ab); }
/** Es bäumt sich vor dem Opfer auf und stampft beide Vorderhufe neben ihm in den Boden. */
function stampft(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = EINHORN_P, s = hit / .5, W = bis(A, z, 124 * A.scale / 69 + .2, -.05); zeige(st, A, takte([{ bis: .09, p: P.senkt, sq: .97 }, { bis: .15, p: P.l1, weg: .22, fliegt: true }, { bis: .22, p: P.galopp, weg: .55, fliegt: true, wisch: true }, { bis: .30, p: P.baeumt, weg: .92, fliegt: true }, { bis: .43, p: P.baeumt2, weg: 1, z: .35, gross: 1.05 }, { bis: .50, p: P.stampft, weg: 1.02, wisch: true, gross: 1.06 }, { bis: .78, p: P.stampft, weg: 1.02, gross: 1.06 }, { bis: .92, p: P.baeumt, weg: .66, z: .2, wisch: true }, { bis: 1.08, p: P.landet, weg: .30 }, { bis: 1.3, p: P.landet }], hit), W, .03);
  huftritte(st, A, [.04 * s, .16 * s, .92 * s]); st.after(hit, () => { const [x, y] = z.at(0); N.druck(st, x + 70, y + 6, 420, .7, ERDE); N.splitter(st, x + 60, y - 6, y + 8, 16, { kraft: .9 }); laub(st, x + 60, y, 14, 1); for (const d of [-26, 34]) st.run(.8, (_, u) => huf(st, x + 60 + d, y + 6 + d * .2, Math.PI, 24, (1 - u) ** 1.5)); }); // TON: zwei Hufe
}
/** Aus vollem Galopp das Horn voraus, dann wirft es den Kopf hoch. */
function sticht(st: Stage, A: Actor, z: Actor, hit: number): void {
  const P = EINHORN_P, s = hit / .5, W = bis(A, z, reich(A) - .55, -.05); zeige(st, A, takte([{ bis: .08, p: P.scharrt }, { bis: .14, p: P.l1, weg: .14, fliegt: true }, { bis: .20, p: P.galopp, weg: .34, fliegt: true, wisch: true }, { bis: .34, p: P.galopp2, weg: .72, fliegt: true }, { bis: .50, p: P.sticht, weg: 1, fliegt: true, gross: 1.04 }, { bis: .60, p: P.sticht, weg: 1.04, gross: 1.05 }, { bis: .80, p: P.stoesst, weg: 1.0, wisch: true, gross: 1.05 }, { bis: .96, p: P.baeumt, weg: .60, z: .25, wisch: true }, { bis: 1.14, p: P.l2, weg: .22 }, { bis: 1.32, p: P.landet }], hit), W, .03);
  huftritte(st, A, [.10 * s, .22 * s, .34 * s, .96 * s]); hornzug(st, A, .2 * s, .46 * s); if (z !== st.hero) st.after(hit + .10 * s, () => st.mod(z, .5, (_, u, o) => { o.z += .8 * Math.sin(Math.PI * u); o.rot -= .22 * Math.sin(Math.PI * u); })); // TON: Galopp, Stich
}
/** Der Sturmlauf: durch den Ersten hindurch und links aus dem Bild, dann kommt es von rechts wieder und nimmt den Zweiten mit. */
function stuermt(st: Stage, A: Actor, z: Actor, hit: number, erster: boolean): void {
  const P = EINHORN_P, s = hit / .5, W: P2 = [z.x + reich(A) - .7 - A.x, z.y - .05 - A.y]; A.mods = []; hornzug(st, A, .05 * s, .9 * s);
  if (erster) { zeige(st, A, [...takte<Satz>([{ bis: .14, p: P.galopp, weg: .22, fliegt: true, wisch: true }, { bis: .30, p: P.rast, weg: .58, fliegt: true, gross: 1.03 }, { bis: .50, p: P.sticht, weg: 1, fliegt: true, gross: 1.06 }, { bis: .64, p: P.galopp, weg: 1.38, fliegt: true, gross: 1.06 }, { bis: .80, p: P.rast, weg: 1.80, fliegt: true, sicht: [1, .55] }, { bis: .96, p: P.galopp, weg: 2.2, fliegt: true, sicht: [.55, 0] }], hit), { bis: 1.96 * s, p: P.galopp, weg: 2.2, sicht: 0 }, { bis: 2.0 * s, p: P.galopp, weg: -.5, sicht: 0 }, { bis: 2.5 * s, p: P.galopp2, weg: 0, fliegt: true, sicht: [0, 1] }, { bis: 2.8 * s, p: P.landet }], W, .02); huftritte(st, A, [0, .14 * s, .28 * s, .42 * s, .6 * s, .76 * s]); }
  else { zeige(st, A, takte([{ bis: .02, p: P.galopp, weg: -.5, sicht: 0 }, { bis: .16, p: P.galopp, weg: .05, fliegt: true, sicht: [0, 1] }, { bis: .32, p: P.rast2, weg: .54, fliegt: true }, { bis: .50, p: P.sticht, weg: 1, fliegt: true, gross: 1.06 }, { bis: .62, p: P.stoesst, weg: 1.05, wisch: true, gross: 1.06 }, { bis: .86, p: P.baeumt, weg: .72, z: .3, wisch: true }, { bis: 1.08, p: P.l2, weg: .34 }, { bis: 1.3, p: P.landet }], hit), W, .03); huftritte(st, A, [.06 * s, .2 * s, .34 * s, .5 * s]); }
  // Im Boden bleiben seine Spuren kurz stehen
  const [ax, ay] = A.at(0), [zx, zy] = z.at(0); for (let i = 0; i < 16; i++) { const u = i / 15 * (erster ? 1.5 : 1), d = hit * u; st.run(1.1, (_, v) => huf(st, ax - 150 + (zx - ax + 150) * u, ay + (zy - ay) * u + (i % 2 ? 7 : -7), Math.PI, 11, (1 - v) ** 1.6), d); }
  st.after(hit, () => { const [x, y] = z.at(0); N.druck(st, x, y, 520, .8, ERDE); laub(st, x, y, 16, 1.1, [-3.0, -1.6]); }); // TON: Sturmlauf
}

const ladeBild = async (n: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; };
export const EINHORN_BILD: Chefbild = {
  hit: .5, abschied: 5.6,
  look: { sprite: 'einhorn', size: 3.9, scale: 1.22, shadow: 170 }, platz: id => id === 'einhorn' ? [8.2, .3] : undefined, intro: INTRO_EINHORN,
  lade: st => laedt ??= (async () => { toeneLaden('einhorn');
    const [f, s, h] = await Promise.all([new Blattfigur('einhorn').lade(), ladeBild('p_einhorn_speer'), ladeBild('p_einhorn_birke')]); figur = f; schaft = s; holz = h;
    dunkel.width = s.width; dunkel.height = s.height; const g = dunkel.getContext('2d')!; g.clearRect(0, 0, s.width, s.height); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(110,190,225)'; /* zeigt nach oben und zum Betrachter */ g.fillRect(0, 0, s.width, s.height); g.globalCompositeOperation = 'source-over';
    st.maler.set('einhorn', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born));
  })(),
  raeume() { if (!laedt) return; laedt = null; figur?.frei(); figur = schaft = holz = null; blatt = ''; papier.width = papier.height = richtung.width = richtung.height = 1; },
  aufbau(f) { toeneLaden('einhorn');
    const st = f.st; S = neu(); S.zeit = st.t; blatt = ''; art = Math.random() < .5 ? 1 : 0; legeBirken(st); antreten(st, 'einhorn'); const M = S, A = [...st.actors.values()].find(a => a.sprite === 'einhorn'); let atem = st.t + 1.2;
    st.run(1e6, () => { if (M !== S) return; birken(st); if (!A) return; spur(st, A); if (!A.dead && st.t > atem && !st.calm) { const eil = S.lauf >= 0 || !!S.fest; atem = st.t + (eil ? .7 : 2.7); const [x, y] = ort(A, figur?.hat('maul') ? figur.ort('maul', [-124, -202]) : [-124, -202]); N.rauch(st, x - 12, y + 6, { r: eil ? 40 : 30, weit: 30, n: 3, al: .34, steig: 10, zieht: eil ? -90 : -46, dur: 1.4, farbe: [.80, .70, .76], sanft: true }); } });
  },
  schlag(f, A, ziel, hit) {
    const st = f.st; S.lauf = -1; if (st.t < S.stuermt) stuermt(st, A, ziel, hit, S.treffer++ === 0); else { art = 1 - art; if (art) stampft(st, A, ziel, hit); else sticht(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, MOND[1], 'horn', Math.PI + (st.t < S.stuermt ? 0 : .22)); });
  },
  toene: { verrannt: 'einhorn.baum', speertief: 'einhorn.speer' },
  schritt(f, s, A, vor) {
    const st = f.st, P = EINHORN_P, stehen = s.von ?? 0; S.naechste = 3 - stehen;
    if (s.was === 'anlauf') { S.fest = null; S.lauf = st.t; S.bahn = S.bahnSoll = 0; st.after(.42, () => { const [x, y] = ort(A, [-90, 0]); if (!st.calm) st.shake(3); N.staub(st, x, y, { r: 90, al: .45, farbe: ERDE }); laub(st, x, y, 10, .8); }); if (!S.erklaert) { S.erklaert = true; f.ui.banner('Es nimmt Anlauf', 'Die Hufspuren zielen auf dich. Jede Kette biegt sie zur Birke.'); } } // TON: Wiehern, Scharren
    if (s.was === 'abgedraengt') st.after(vor, () => { if (S.lauf < 0) return; S.bahnSoll = (s.wert ?? 0) / 100; S.stiess = st.t; const [x, y] = A.at(0); laub(st, x - 170, y, 5, .5, [-1.9, -1.0]); }); // TON: kurzes Schnauben
    if (s.was === 'sturmlauf') { S.stuermt = st.t + 3.2; S.treffer = 0; S.lauf = -1; zeige(st, A, [{ bis: .16, p: P.baeumt2, z: .2 }, { bis: 1.2, p: P.zielt2 }], [0, 0], .02); st.after(.17, () => huftritte(st, A, [0])); }
    if (s.was === 'verrannt') {
      const n = S.naechste, W: P2 = [BAUM[n]![0] + reich(A) - .15 - A.x, BAUM[n]![1] + .06 - A.y], v = Math.max(.3, vor), T: Satz[] = [{ bis: v * .16, p: P.baeumt }, { bis: v * .42, p: P.galopp, weg: .36, fliegt: true, wisch: true }, { bis: v * .72, p: P.galopp2, weg: .74, fliegt: true }, { bis: v, p: P.galopp, weg: 1, fliegt: true }, { bis: v + .1, p: P.galopp, weg: 1 }], F: Satz[] = [{ bis: .34, p: P.steckt, sq: .94, wisch: true }]; S.bahnSoll = 1; A.mods = []; S.fest = W; for (let i = 0; i < 40; i++) F.push({ bis: F.at(-1)!.bis + (i % 3 ? .20 : .52), p: i % 3 === 1 ? P.zerrt : i % 3 === 2 ? P.zerrt2 : P.steckt, zittert: i % 3 ? .8 : 0 });
      zeige(st, A, T, W, .05); huftritte(st, A, [v * .3, v * .5, v * .7, v * .9]); hornzug(st, A, v * .3, v * .7);
      st.after(v, () => { S.lauf = -1; if (A.dead || S.fest !== W) return; A.x += W[0]; A.y += W[1]; S.dort = true; A.mods = []; zeige(st, A, F, [0, 0], .02); /* solange es steckt, steht es wirklich dort: Treffer, Zahlen und Leiste gehören zum Baum */ const [x, y] = w2s(...BAUM[n]!), h = y - 159; S.birken[n]!.bebt = st.t; if (!st.calm) st.shake(13); st.halt(.09); st.stoss(.05, x, h); leuchte(st, 'schlag', x + 20, h, MOND, { r: 900, s: 1.5 }); N.splitter(st, x + 14, h, y + 6, 26, { stoff: 'holz', farbe: HOLZ, kraft: 1.1, r: [5, 18], winkel: [-1.9, .5] }); N.splitter(st, x, h, y + 6, 12, { stoff: 'fetzen', farbe: [[.30, .28, .28], [.92, .88, .85]], kraft: .8 }); N.funken(st, x, h, 14, { pal: MOND, tempo: [90, 520], boden: y }); regnet(st, x, y, 34); st.welle(x, h, 480, 13, .4); f.ui.banner('Es steckt fest', 'Jetzt treibt jede Kette einen Speer tiefer.'); });
    }
    if (s.was === 'speertief') st.after(vor, () => {
      S.soll = Math.max(S.soll, s.tuer ?? 0); S.stiess = st.t; const q = S.speer[S.soll - 1]; if (!q) return; const an = ort(A, q.an), aus = ort(A, q.aus), w = Math.atan2(aus[1] - an[1], aus[0] - an[0]), b = A.at(0)[1]; st.flinch(A, .8); st.stoss(.03, ...an); leuchte(st, 'blut', ...an, [[1, .92, .90], [1, .36, .44], [.4, .04, .08]], { r: 620, s: 1.3 }); bluten(st, A, .7, 1, 1); N.funken(st, ...an, 16, { pal: MOND, tempo: [120, 640], winkel: [w - .5, w + .5], boden: b });
      st.run(.22, (_, u) => { const l = 210 * (1 - u); st.r.lines.seg(K.FUNKE, aus[0] + Math.cos(w) * (l + 90), aus[1] + Math.sin(w) * (l + 90), aus[0] + Math.cos(w) * l * .3, aus[1] + Math.sin(w) * l * .3, 7 * (1 - u) + 1, 12, MOND[0], MOND[1], MOND[2], 1.2 * (1 - u)); }); st.welle(...an, 220, 6, .25);
    });
    if (s.was === 'losgerissen') {
      const n = Math.max(0, 2 - stehen), W = S.fest ?? [0, 0]; S.fest = null; const dort = S.dort; S.dort = false; S.lauf = -1; A.mods = []; const v = Math.max(.24, vor); const heim = (): void => { if (dort) { A.x -= W[0]; A.y -= W[1]; } A.mods = []; zeige(st, A, [{ bis: .20, p: P.reisst, weg: .94, wisch: true }, { bis: .46, p: P.baeumt, weg: .66, z: .3, wisch: true, fliegt: true }, { bis: .72, p: P.galopp2, weg: .28, fliegt: true }, { bis: .95, p: P.landet, weg: 0, fliegt: true }], W, .02); };
      if (dort) zeige(st, A, [{ bis: v * .5, p: P.zerrt2, zittert: 1.2 }, { bis: v + .05, p: P.zerrt, zittert: 1.4 }], [0, 0], .02);
      st.after(v, () => { if (!A.dead) heim(); const b = S.birken[n]; if (!b) return; b.faellt = st.t; b.dir = n === 0 ? 1 : -1; const [x, y] = w2s(...BAUM[n]!), h = y - 159; N.splitter(st, x + 10, h, y + 6, 30, { stoff: 'holz', farbe: HOLZ, kraft: 1.2, r: [5, 20] }); N.staub(st, x, h + 20, { r: 60, al: .4, farbe: [.62, .50, .36] }); regnet(st, x, y, 26); if (!st.calm) st.shake(7); }); // TON: Holz reißt, der Stamm knarrt und fällt
      if (!stehen) f.ui.banner('Die letzte Birke fällt', 'Jetzt hält es nichts mehr auf. Dränge es wenigstens ins Leere.');
    }
    if (s.was === 'vorbei') {
      const v = Math.max(.3, vor), W: P2 = [-22, 3.0]; S.bahnSoll = 1; A.mods = []; zeige(st, A, [{ bis: v * .2, p: P.senkt }, { bis: v * .6, p: P.galopp, weg: .3, fliegt: true, wisch: true }, { bis: v, p: P.galopp2, weg: .62, fliegt: true }, { bis: v * 1.35, p: P.galopp, weg: 1, fliegt: true, sicht: [1, 0] }, { bis: v * 1.7, p: P.galopp, weg: 1, sicht: 0 }, { bis: v * 1.74, p: P.galopp2, weg: -.34, sicht: 0 }, { bis: v * 2.6, p: P.galopp2, weg: 0, fliegt: true, sicht: [0, 1] }], W, .02); huftritte(st, A, [v * .3, v * .5, v * .7, v * .9]);
      st.after(v * .6, () => { S.lauf = -1; }); st.after(v * 2.6, () => { if (!A.dead) { A.benommen = st.t + 1.4; const [x, y] = A.at(0); N.staub(st, x - 60, y, { r: 120, al: .45, farbe: ERDE }); laub(st, x - 60, y, 12, .7); } }); // TON: Galopp vorbei
    }
  },
};
/** Aus der getroffenen Birke regnet es gelbes Laub. */
function regnet(st: Stage, x: number, y: number, n: number): void { for (let i = 0; i < 5; i++) st.after(.12 * i, () => N.splitter(st, x + rnd(-70, 70), y - rnd(330, 520), y + rnd(-10, 20), Math.round(n / 5), { stoff: 'fetzen', farbe: LAUB, kraft: .35, r: [4, 9], liegt: 1.6 })); }
