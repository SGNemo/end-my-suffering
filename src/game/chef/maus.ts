/** Der Mausekönig im Kampf. Sein Zustand sitzt ihm auf den Schultern: In jedem wachen Totenkopf glühen die Augen, ein satter ist dunkel. Hinten im Speicher schauen dazu genauso viele Augenpaare aus den Mauselöchern. Kein Balken.
 *  Totenköpfe und Krone sind echt gerendert (`tools/art/quellen/schaedel.py`), die Mäuse kommen aus dem Atlas `geg_ratte`, er selbst ist gezeichnet (`MAUS_P` in `bossposen.ts`). Schnappende Schädel, Mäuseflut und die liegende Krone gehören nur ihm.
 *  Drei Angriffe: Er sticht mit dem Säbel zu, seine wachen Köpfe lösen sich von den Schultern und beißen zu, und sind genug wach, rollt eine Flut aus Mäusen über alle hinweg.
 *  Eigene Töne fehlen noch (Ton-KI des Auftraggebers), ihre Stellen sind mit TON markiert. */
import { toeneLaden } from '../audio.ts';
import { BILD } from '../assets.ts';
import { Blattfigur } from '../bossblatt.ts';
import { MAUS_P as P } from '../bossposen.ts';
import { gegnerBild } from '../gegnerbild.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import type { Zeichnung } from '../heldlicht.ts';
import { INTRO_MAUS } from '../intro_maus.ts';
import { funken, rauch, splitter, staub } from '../natur.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, nachglut, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import { w2s } from '../stage.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
const GELB: Pal = [[1, .97, .74], [1, .78, .22], [.40, .24, .03]], STAHL: Pal = [[1, 1, 1], [.74, .80, .92], [.12, .14, .22]], TUCH: V3 = [.07, .065, .085];
/** Altes Kerzengelb wie die Augen seiner Köpfe. */ const AURA = [.90, 0, .25, .76, 0, .19, .02, 0, .13];
/** Bildplätze ab HB.n + 240: Figur, dann die Felder aus `p_maus_schaedel`: Maul zu, halb offen, weit offen, Krone allein. */ const FIGUR = HB.n + 240, KOPF = HB.n + 241, KRONE = HB.n + 244;
/** Augen in jedem Feld des Schädels, ab der Mitte des Bilds. */ const SCHAEDELAUGEN: readonly (readonly [P2, P2])[] = [[[34, -17], [-32, -32]], [[37, -27], [-27, -41]], [[44, -37], [-19, -52]]];
const KOEPFE = 7, NAMEN = Array.from({ length: KOEPFE }, (_, i) => ['a', 'b', 'c', 'd'].map(n => `s${i}${n}`)), MASS = 1.24;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random();

/** Alles, was das Spiel von seinem Körper wissen will. Ein echtes 3D-Modell muss nur das hier können, Angriffe, Licht und Ablauf bleiben dann gleich. */
interface Koerper { male(st: Stage, a: Actor, p: Parameters<Blattfigur['male']>[0] | null, x: number, y: number, S: number): HTMLCanvasElement; augen(): P2[]; ort(n: string): P2 | null }
const ausBlatt = (F: Blattfigur): Koerper => ({
  male: (st, a, p, x, y, S) => { const J = p ? null : jetzt(st, a); return J ? maleSatz(F, J, x, y, 1 / 12, st.t, S, HB) : F.male(p ?? P.steht, x, y, 1 / 12, st.t, S, HB); },
  augen: () => F.augen(), ort: n => { const o = F.ort(n, [NaN, NaN]); return Number.isFinite(o[0]) ? o : null; },
});

interface Stand { wach: boolean[]; tot: boolean[]; an: number[]; weg: number[]; kniet: boolean; rudel: number; flut: number; zorn: number; augen: P2[]; koepfe: P2[][]; spitze: P2; hand: P2; krone: P2; erklaert: number; zuletzt: number }
const neu = (): Stand => ({ wach: Array(KOEPFE).fill(true), tot: Array(KOEPFE).fill(false), an: Array(KOEPFE).fill(0), weg: Array(KOEPFE).fill(-9), kniet: false, rudel: 0, flut: -9, zorn: 0, augen: [], koepfe: NAMEN.map(() => []), spitze: [55, -240], hand: [-49, -203], krone: [5, -256], erklaert: 0, zuletzt: -1 });
let S = neu(), laedt: Promise<void> | null = null, figur: Koerper | null = null, blatt = '', knochen: HTMLImageElement | null = null, art = 0;

// ---------- Köpfe ----------
/** Wo ein Kopf gerade auf dem Schirm sitzt. */
const kopfOrt = (A: Actor, i: number): P2 => { const [x, y] = A.at(0), k = S.koepfe[i]!; if (!k.length) return [x + (i - 3) * 14, y - 200 * A.scale]; return [x + k.reduce((s, p) => s + p[0], 0) / k.length * A.scale, y + (k.reduce((s, p) => s + p[1], 0) / k.length) * A.scale]; };
/** Zeichnet einen echten Schädel (Feld 0 bis 2) oder die Krone (3), (x, y) ist die Mitte. */
function schaedel(st: Stage, f: number, x: number, y: number, m: number, o: { rot?: number; al?: number; z?: number; hell?: number; glut?: number; dunkel?: number } = {}): void {
  const rot = o.rot ?? 0, u = 170 * m, al = o.al ?? 1; if (al < .02) return;
  st.r.sprites.push({ atlas: 'hero', f: String(KOPF + f), x: x - Math.sin(rot) * u, y: y + Math.cos(rot) * u, z: o.z ?? 9e3, rot, sq: 1, scale: m, flip: 1, al, hi: o.hell ?? .8, wh: 0, die: 0, tint: [.02, .015, .03, o.dunkel ?? 0], rim: [.5, .42, .22], left: false, ghost: 0 });
  const g = (o.glut ?? 0) * al; if (g > .02 && f < 3) for (const [i, [a, b]] of SCHAEDELAUGEN[f]!.entries()) { const X = x + (a * Math.cos(rot) - b * Math.sin(rot)) * m, Y = y + (a * Math.sin(rot) + b * Math.cos(rot)) * m, k = i ? .55 : 1; st.r.add.glow(X, Y, 62 * m, GELB[1], .85 * g * k); st.r.add.glow(X, Y, 15 * m, GELB[0], 1.5 * g * k, .8); }
}
let leinwand: HTMLCanvasElement | null = null;
/** Sein Bild zum Weitermalen: Farben kopiert, die Flächen fürs Licht bleiben dieselben. */
function kopie(c: Zeichnung): Zeichnung { const l = (leinwand ??= document.createElement('canvas')) as Zeichnung; if (l.width !== c.width || l.height !== c.height) { l.width = c.width; l.height = c.height; } const g = l.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; l.gemalt = c.gemalt; l.form = c.form; l.eng = c.eng; return l; }
/** Glut in einer Augenhöhle, ins Bild selbst gemalt: Licht darüber dämpft der Zeichner auf Figuren, das hier leuchtet immer. */
function glimmt(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number): void {
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [R, a, c] of [[r * 2.1, .55, '255,150,20'], [r, 1, '255,205,70'], [r * .55, 1, '255,250,205']] as const) { const v = g.createRadialGradient(x, y, 0, x, y, R); v.addColorStop(0, `rgba(${c},${a * k})`); v.addColorStop(.45, `rgba(${c},${.75 * a * k})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); } g.restore();
}
/** Schatten auf dem, was dort schon gemalt ist. */
function dunkelt(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number): void { if (k < .02) return; g.save(); g.globalCompositeOperation = 'source-atop'; const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(8,7,12,${k})`); v.addColorStop(.6, `rgba(8,7,12,${k * .9})`); v.addColorStop(1, 'rgba(8,7,12,0)'); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
/** Stoffetzen aus dem Umhang: dunkler Rauch, der zur Seite weht. */
const fetzen = (st: Stage, x: number, y: number, k = 1): void => rauch(st, x, y, { r: 40 * k, weit: 44 * k, n: 3, al: .7, dur: .7, steig: 20, zieht: 90, farbe: TUCH });

// ---------- Angriff 1: der Säbel ----------
/** Ein Ausfallschritt quer über die Dielen, die Klinge zieht einen einzigen kalten Strich. */
function sticht(st: Stage, A: Actor, z: Actor, hit: number): void {
  ton(st, 'maus.saebel', hit);
  const w = bis(A, z, 1.75), s = hit / .5; zeige(st, A, takte([{ bis: .17, p: P.holt, sq: .95 }, { bis: .24, p: P.lauert, weg: .06, sq: .97 }, { bis: .46, p: P.lauert, weg: .74, z: .16, fliegt: true, rot: -.05 }, { bis: .50, p: P.sticht, weg: 1, wisch: true }, { bis: .84, p: P.sticht, weg: 1, sq: .97 }, { bis: 1.04, p: P.zieht, weg: .97 }], hit), w, .34);
  const [bx, by] = A.at(0); st.after(.24 * s, () => { staub(st, bx + 20, by, { r: 90, al: .45, zieht: 60, farbe: [.40, .33, .26] }); fetzen(st, bx + 30, by - 130); }); for (let i = 0; i < 3; i++) st.after((.28 + .07 * i) * s, () => { const [x, y] = A.at(0); staub(st, x + 30, y, { r: 46, al: .35, dur: .7, zieht: 50, farbe: [.40, .33, .26] }); });
  const [ex, ey] = z.at(z.size * .56), b = z.at(0)[1]; // TON: Säbel zieht durch die Luft
  st.run(.30, (_, p) => { const L = 660, k = weich(p * 5), ab = weich((p - .35) / .65), Q: [P2, P2][] = []; for (let i = 0; i <= 22; i++) { const u = i / 22, x = ex + 330 - L * k * u, y = ey - 34 + 58 * u - 46 * Math.sin(Math.PI * u), d = 15 * Math.sin(Math.PI * Math.min(1, u * 1.08)) * (1 - ab); Q.push([[x, y - d], [x, y + d * .55]]); } st.r.add.band(K.SCHWEIF, Q, [3.1, 60, 1], ...STAHL, 2.2 * (1 - ab)); st.r.add.glow(ex, ey, 90 + 150 * (1 - p), STAHL[1], .7 * (1 - p) ** 2, .25); }, hit - .05 * s);
  st.after(hit, () => { funken(st, ex - 20, ey, 26, { pal: STAHL, tempo: [200, 1000], winkel: [2.5, 3.9], boden: b, leben: [.2, .6] }); leuchte(st, 'schlag', ex, ey, STAHL, { r: 820, s: 1.5, vx: -500, h: 80 }); staub(st, ex, b, { r: 110, al: .4, zieht: -110 }); st.shake(8); });
}
// ---------- Angriff 2: die Köpfe ----------
/** Seine wachen Köpfe lösen sich von den Schultern, werden groß und schnappen einer nach dem anderen zu. Der letzte trifft. */
function beisst(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, W = S.wach.flatMap((w, i) => w ? [i] : []).sort(() => Math.random() - .5).slice(0, st.tempo >= 2.5 ? 2 : 4), n = W.length; zeige(st, A, takte([{ bis: .12, p: P.senkt, sq: .97 }, { bis: .20, p: P.befiehlt, z: .05, sq: 1.04 }, { bis: .62, p: P.hetzt }, { bis: 1.0, p: P.befiehlt }], hit));
  const boden = z.at(0)[1], hoch = z.at(0)[1] - z.at(z.size)[1];
  W.forEach((i, j) => { const los = (.10 + .05 * j) * s, da = hit - (n - 1 - j) * .055 * s, seite = j % 2 ? 1 : -1, hier = kopfOrt(A, i), m1 = klemm(hoch / 400, .46, .74) * (1 - .10 * (n - 1 - j)); S.weg[i] = st.t + los; let gebissen = false;
    st.run(da - los + .62, q => {
      const D = da - los, u = klemm(q / D), e = z.at(z.size * (.62 - .16 * j)), zx = e[0] + 74 * m1 + 30 * (j - (n - 1) / 2), zy = e[1] + seite * 20, bogen = Math.sin(Math.PI * u), k = u * u * (2.2 - 1.2 * u);
      let x = hier[0] + (zx - hier[0]) * k, y = hier[1] + (zy - hier[1]) * k - bogen * (130 + 60 * seite * j), m = .10 + (m1 - .10) * weich(u * 1.25), f = u < .28 ? 0 : u < .5 ? 1 : 2, rot = -.30 * seite * bogen + .04 * Math.sin(st.t * 21 + j), al = klemm(q * 14);
      if (q >= D) { const v = q - D; if (!gebissen) { gebissen = true; splitter(st, x - 60 * m, y + 30 * m, boden, 5, { stoff: 'knochen', kraft: .5, r: [2, 7], liegt: .8 }); st.sparks(x - 90 * m, y + 40 * m, 7, GELB, { sp: [90, 420] }); st.licht(x, y, 420, GELB[1], .8, .28); st.shake(j === n - 1 ? 9 : 3); } // TON: Kiefer schnappen zu
        f = v < .10 ? 0 : v < .16 ? 1 : 0; const fort = weich((v - .22) / .36); x += 14 * Math.sin(v * 70) * Math.exp(-v * 16) - 60 * fort; y -= 90 * fort; rot += seite * .5 * fort; al = 1 - fort; if (v > .3 && Math.random() < .3) rauch(st, x, y, { r: 26 * m * 2, weit: 16, n: 1, al: .5, dur: .5, steig: 40, farbe: TUCH }); }
      schaedel(st, f, x, y, m, { rot, al, glut: 1.1, z: boden + 30 + j }); if (q < D) { st.r.add.glow(x + 40 * m, y, 130 * m, GELB[2], .55 * u); st.r.lights.push({ x, y, r: 300, s: .5 * al * u, c: GELB[1] }); }
    }, los);
    st.after(da + .62, () => { if (S.weg[i]! > 0) S.weg[i] = -9; });
  });
  st.after(hit, () => { const [x, y] = z.at(z.size * .55); leuchte(st, 'schlag', x, y, GELB, { r: 760, s: 1.35, vx: -300, h: 90 }); staub(st, x, boden, { r: 110, al: .4 }); });
}
// ---------- Angriff 3: die Mäuseflut ----------
interface Maus { x: number; y: number; s: number; v: number; los: number; ph: number; hat: number }
/** Eine Maus als Schatten mit glühenden Augen. `blick` -1 läuft nach links. */
function eine(st: Stage, m: Maus, q: number, blick: number, al = 1, hoch0 = 0): void {
  const D = .19 + .05 * m.hat, n = q / D + m.ph, k = n - Math.floor(n), hoch = 20 * m.s * Math.sin(Math.PI * k) + hoch0, g = gegnerBild('ratte', st.t, m.ph, null, 0, .2 + .62 * k); if (!g) return;
  st.r.shadows.push([m.x, m.y + 3, 64 * m.s, .6 * al]); st.r.sprites.push({ atlas: 'geg', geg: g, f: '', x: m.x, y: m.y - hoch, z: m.y, rot: blick * -.05, sq: 1, scale: m.s, flip: blick < 0 ? 1 : -1, al, hi: 0, wh: 0, die: 0, tint: [.012, .010, .018, .62], rim: [0, 0, 0], left: false, ghost: 0 });
  const X = m.x + blick * 63 * m.s, Y = m.y - hoch - (77 + 9 * Math.sin(Math.PI * k)) * m.s; st.r.add.glow(X, Y, 15 * m.s + 4, GELB[1], .55 * al); st.r.add.glow(X, Y, 3.4 * m.s + 1, GELB[0], 1.1 * al, .7);
}
/** Unter seinem Umhang und aus allen Löchern strömen sie hervor, über alle hinweg und in die Dunkelheit links. */
function flut(st: Stage, A: Actor, dauer: number): void {
  ton(st, 'maus.flut');
  if (!st.r.hatGegner('ratte')) return; S.flut = st.t; const [hx, hy] = A.at(0), n = st.tempo >= 4 ? 14 : st.calm ? 22 : 62, M: Maus[] = Array.from({ length: n }, (_, i) => { const loch = i % 4 === 3, u = i / n; return { x: loch ? rnd(1180, 1700) : i % 4 === 1 ? 2010 + rnd(0, 120) : hx + rnd(-50, 90), y: loch ? rnd(566, 600) : hy + rnd(-175, 105), s: rnd(.44, .80), v: rnd(1050, 1500), los: u * dauer * .62 + rnd(0, .08), ph: rnd(0, 1), hat: Math.random() }; });
  for (const m of M) m.s *= .72 + .5 * klemm((m.y - 560) / 380); let zuvor = 0; // TON: tausend kleine Füße auf Holz
  st.run(dauer + 1.5, q => { const dt = Math.min(.05, q - zuvor); zuvor = q; for (const m of M) { if (q < m.los || m.x < -160) continue; m.x -= m.v * dt; m.y += Math.sin(q * 5 + m.ph * 9) * 34 * dt + (m.y < 640 ? 120 * dt : 0); eine(st, m, q, -1, klemm((q - m.los) * 9)); }
    if (q < dauer && !st.calm && Math.random() < .5) { const m = M[Math.floor(Math.random() * n)]!; if (q > m.los && m.x > 0) staub(st, m.x + 40, m.y, { r: 34, al: .30, dur: .6, zieht: 40, farbe: [.38, .31, .25] }); } });
}
/** Die Flut steigt an dem hoch, den sie trifft. */
function ueberrannt(st: Stage, z: Actor, hit: number): void {
  const [x, y] = z.at(0), h = y - z.at(z.size)[1]; for (let i = 0; i < (st.tempo >= 4 ? 3 : 7); i++) { const m: Maus = { x: 0, y: 0, s: rnd(.42, .62), v: 0, los: 0, ph: rnd(0, 1), hat: Math.random() }, d = .035 * i, o = rnd(.15, .75); st.run(.52, (q, p) => { m.x = x + 250 - 520 * p + 10 * i; m.y = y + 10 + (i % 3) * 8; eine(st, m, q, -1, klemm(p * 8) * klemm((1 - p) * 6), h * o * Math.sin(Math.PI * p)); }, Math.max(0, hit - .28 + d)); }
  st.after(hit, () => { const [u, v] = z.at(z.size * .4); staub(st, x, y, { r: 150, al: .5, zieht: -150, farbe: [.38, .31, .25] }); leuchte(st, 'schlag', u, v, GELB, { r: 860, s: 1.2, vx: -620, h: 30 }); st.shake(9); });
}

// ---------- Getroffen und Ende ----------
bewegt('maus', {
  geht: 4.9, augenAus: 1.5,
  treff: (st, a) => { const [x, y] = a.at(1.5); if (S.kniet) return [{ bis: .14, p: P.zuckt, zittert: .7 }, { bis: .32, p: P.sucht }]; fetzen(st, x + 36, y, .8); return [{ bis: .13, p: P.treff1, sq: 1.02 }, { bis: .32, p: P.treff2 }]; },
  /** Alle Köpfe reißen noch einmal die Augen auf, er bricht zusammen, und unter dem Umhang rennen die Mäuse davon, nach allen Seiten. Vom König bleiben schwarze Fetzen, von der Macht die Krone im Mondlicht. */
  stirbt(st, a) {
    const [x, y] = a.at(0); S.kniet = true; S.wach.fill(false); S.wach.forEach((_, i) => { if (!S.tot[i]) { S.an[i] = 1.6; } }); S.weg.fill(-9);
    zeige(st, a, [{ bis: .30, p: P.treff1, zittert: 1 }, { bis: .78, p: P.wankt }, { bis: 1.5, p: P.kniet, sq: .94 }, { bis: 9, p: P.sinkt }]);
    st.after(.78, () => { staub(st, x, y, { r: 150, al: .5 }); st.shake(7); }); // TON: Säbel und Krone schlagen auf Holz
    if (st.r.hatGegner('ratte')) { const n = st.calm ? 10 : 26, M: (Maus & { b: number })[] = Array.from({ length: n }, (_, i) => ({ x: x + rnd(-50, 60), y: y + rnd(-26, 20), s: rnd(.38, .62), v: rnd(420, 900), los: 1.55 + rnd(0, 1.0), ph: rnd(0, 1), hat: Math.random(), b: i % 3 ? 1 : -1 })), W = M.map(() => rnd(-.32, .20)); let zuvor = 0;
      st.run(5.2, q => { const dt = Math.min(.05, q - zuvor); zuvor = q; M.forEach((m, i) => { if (q < m.los || m.x < -120 || m.x > 2040) return; m.x += m.b * m.v * dt; m.y = Math.max(568, m.y + m.v * W[i]! * dt); eine(st, m, q, m.b, klemm((q - m.los) * 8)); }); }); }
    zerfaellt(st, a, { stoff: 'sand', pal: [[.50, .47, .52], [.12, .11, .14], [.03, .03, .04]], ab: 1.75, dur: 1.9, zieht: [.4, -.9], wind: [120, -46], schwer: 60, rauch: TUCH, hell: 1.0, eigen: .75, n: 1000 });
    // Genau auf der gezeichneten Krone liegt am Ende die echte. Sie gehört nicht zu ihm, deshalb zerfällt sie nicht mit
    st.run(1e9, q => { const u = weich(q / .7), f = weich((q - 1.5) / 1), X = x + S.krone[0] * a.scale, Y = y + S.krone[1] * a.scale - 4; schaedel(st, 3, X, Y, .125, { al: u, hell: 1.15, z: y + 40, rot: -.05 }); st.r.shadows.push([X, Y + 17, 46, .8 * u]); st.r.add.glow(X, Y - 4, 90, STAHL[1], .20 * f); st.r.add.glow(X - 12, Y - 14, 5 + 4 * Math.sin(st.t * 2.1) ** 8, STAHL[0], .9 * f); st.r.lights.push({ x: X, y: Y - 70, r: 300, s: .75 * f, c: [.70, .82, 1] }); }, 1.6);
  },
});
/** Wie weit die Augen eines Kopfs gerade offen sind: Jeder blinzelt für sich, und wer unterwegs ist, fehlt auf der Schulter. */
const offen = (st: Stage, i: number, t: number, a: Actor): number => S.weg[i]! > 0 && t > S.weg[i]! ? 0 : S.an[i]! * (!st.calm && !a.dead && (t * (.8 + .07 * i) + i * 1.9) % (3.1 + .4 * i) < .11 ? .1 : 1);
/** In der Ruhe steht er wie auf einem Gemälde, nur seine Köpfe sind unruhig. */
const ruhe = (t: number, calm: boolean) => { if (calm) return P.steht; const u = t % 11.4; return u < 3.4 ? P.steht : u < 5.0 ? P.mustert : u < 6.6 ? P.atmet : u < 8.0 ? P.lauscht : u < 10 ? P.steht : P.senkt; };
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, dt = S.zuletzt < 0 || t < S.zuletzt ? 0 : Math.min(.1, t - S.zuletzt); S.zuletzt = t; const J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), key = J?.key ?? `r${Math.floor(t * 12)}|${S.kniet}`, dazu = S.an.map(v => Math.round(v * 4)).join('');
  if (key + dazu !== blatt) { blatt = key + dazu; const c = kopie(F.male(st, a, J ? null : S.kniet ? (t % 2.6 < 1.7 ? P.sucht : P.kniet) : ruhe(t, st.calm), x, y, Math.max(.6, 1.5 * st.r.quality))); S.augen = F.augen(); S.koepfe = NAMEN.map(N => N.flatMap(n => { const p = F.ort(n); return p ? [p] : []; })); S.spitze = F.ort('spitze') ?? S.spitze; S.hand = F.ort('hand') ?? S.hand; S.krone = F.ort('krone') ?? S.krone;
    const g = c.getContext('2d'), z = c.width / HB.w; if (g) for (let i = 0; i < KOEPFE; i++) { const w = offen(st, i, t, a), Q = S.koepfe[i]!; if (!Q.length) continue;
      dunkelt(g, (HB.x + Q.reduce((q, p) => q + p[0], 0) / Q.length) * z, (HB.y + Q.reduce((q, p) => q + p[1], 0) / Q.length + 1) * z, 15 * z, .74 * (1 - klemm(S.an[i]!))); // schläft: der ganze Kopf liegt im Dunkeln
      if (w > .03) for (const [u, v] of Q) { dunkelt(g, (HB.x + u) * z, (HB.y + v) * z, 3.4 * z, .95 * klemm(w)); glimmt(g, (HB.x + u) * z, (HB.y + v) * z, 1.45 * z, klemm(w)); } } st.r.heroPic(FIGUR, c); }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), al = a.al * born * da, k = (1 - die) * al, lebt = wach(st, a); S.zorn += ((S.tot.filter(Boolean).length ? 1 : 0) - S.zorn) * Math.min(1, dt * 2);
  // Die Augen der Köpfe: Jeder wacht für sich, blinzelt für sich, und wer satt ist, dämmert weg
  for (let i = 0; i < KOEPFE; i++) { const soll = S.wach[i] && !a.dead ? 1 : 0; S.an[i]! += (soll - S.an[i]!) * Math.min(1, dt * (soll ? 7 : a.dead ? 1.6 : 3.4)); const w = offen(st, i, t, a) * k; st.world.maeuse[i] = S.an[i]! * (S.flut > 0 && t - S.flut < 2 ? 0 : 1); if (w > .02) for (const [u, v] of S.koepfe[i]!) { const X = x + u * m, Y = y + v * m; st.r.add.glow(X, Y, 8, GELB[1], .55 * w); st.r.add.glow(X, Y, 2, GELB[0], 1.35 * w, .8); } }
  const wacht = S.an.reduce((s, v) => s + v, 0) / KOEPFE; if (lebt && !a.dead || lebt && t - a.dead < 1.2) for (const [u, v] of S.augen) { st.r.add.glow(x + u * m, y + v * m, 9, GELB[1], (S.kniet ? .3 : .6) * k, .6); st.r.add.glow(x + u * m, y + v * m, 2.8, GELB[0], (S.kniet ? .5 : 1.3) * k, .7); }
  st.r.lights.push({ x, y: y - 200, r: 400, s: (.16 + .34 * wacht) * k, c: GELB[1] });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: [.80, .78, .66], left: false, ghost: 0, aura: a.dead ? .72 * nachglut(st, a) : S.kniet ? .34 : .62 + .20 * wacht + .14 * S.zorn + (st.calm ? 0 : .04 * Math.sin(t * 2.0)), auraM: AURA });
}
/** Nimmt `n` Köpfe, auf die `f` zutrifft, die äußeren zuerst. */
const waehle = (n: number, f: (i: number) => boolean): number[] => [0, 6, 1, 5, 2, 4, 3].filter(f).slice(0, n);
/** Gleicht seine Köpfe mit dem Stand im Schritt ab. */
const stimmt = (soll: number): void => { let ist = S.wach.filter(Boolean).length; for (const i of [3, 2, 4, 1, 5, 0, 6]) { if (ist === soll) return; if (ist < soll && !S.wach[i] && !S.tot[i]) { S.wach[i] = true; ist++; } else if (ist > soll && S.wach[i]) { S.wach[i] = false; ist--; } } };

export const MAUS_BILD: Chefbild = {
  hit: .5, abschied: 5.4,
  look: { sprite: 'maus', size: 3.9, scale: MASS, shadow: 92 }, platz: id => id === 'maus' ? [8.3, .1] : undefined, intro: INTRO_MAUS,
  lade: st => laedt ??= (async () => { toeneLaden('maus');
    const hol = async (n: string) => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; }; const [F, q] = await Promise.all([new Blattfigur('maus').lade(), hol('p_maus_schaedel')]); figur = ausBlatt(F); knochen = q;
    st.maler.set('maus', (a, x, y, sy, p, die, born) => male(st, a, x, y, sy, p, die, born));
  })(),
  raeume() { laedt = null; figur = null; knochen = null; blatt = ''; leinwand = null; },
  aufbau(f) { toeneLaden('maus');
    const st = f.st; S = neu(); blatt = ''; art = Math.random() < .5 ? 1 : 0; antreten(st, 'maus');
    const q = knochen; if (q) for (let i = 0; i < 4; i++) { const c = document.createElement('canvas'); c.width = HB.w; c.height = HB.h; c.getContext('2d')!.drawImage(q, (i % 2) * 512, Math.floor(i / 2) * 512, 512, 512, 64, 34, 512, 512); if (i < 3) SCHAEDELAUGEN[i]!.forEach(([u, v], j) => glimmt(c.getContext('2d')!, 320 + u, 290 + v, j ? 11 : 17, 1)); (c as Zeichnung).gemalt = true; /* ohne Flächen: gilt als Foto */ st.r.heroPic(KOPF + i, c); }
    // Auftritt: Er steht mit geschlossenen Augen da, dann wacht ein Kopf nach dem anderen auf
    S.wach.fill(false); for (const [j, i] of [3, 1, 5, 0, 6, 2, 4].entries()) st.after(.12 + .10 * j, () => { if (!S.tot[i]) S.wach[i] = true; }); for (const A of st.actors.values()) if (A.sprite === 'maus') zeige(st, A, [{ bis: .7, p: P.senkt }, { bis: 1.1, p: P.mustert }]);
  },
  schlag(f, A, ziel, hit) {
    const st = f.st, n = S.wach.filter(Boolean).length;
    if (S.rudel > 0) { S.rudel--; ueberrannt(st, ziel, hit); zeige(st, A, takte([{ bis: .5, p: P.hetzt }, { bis: .9, p: P.befiehlt }], hit)); } else { art = 1 - art; if (art && n >= 2 && st.tempo < 6) beisst(st, A, ziel, hit); else sticht(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = ziel.at(ziel.size * .55); bossbild(st, x, y, GELB[1], 'schaedel', 3.0); });
  },
  toene: { satt: 'maus.satt', entthront: 'maus.krone' },
  schritt(f, s, A, vor) {
    const st = f.st, soll = s.wert ?? 0, n = s.tuer ?? 1, [bx, by] = A.at(0);
    if (s.was === 'satt') { // Der Kopf fängt das Glied im Flug und kaut darauf herum, dann fallen ihm die Augen zu
      const L = waehle(n, i => S.wach[i]!); L.forEach((i, j) => { const d = Math.min(vor, .1) + .07 * j, ziel = (): P2 => kopfOrt(A, i); st.stream([bx - rnd(170, 260), by - rnd(150, 320)], ziel, GELB, 6, .24, d * .3); st.after(d, () => { S.wach[i] = false; const [x, y] = kopfOrt(A, i); st.sparks(x, y, 6, GELB, { sp: [40, 200], life: [.15, .4] }); st.licht(x, y, 260, GELB[1], .6, .3); }); st.after(d + .5, () => { const [x, y] = kopfOrt(A, i); rauch(st, x, y - 10, { r: 15, weit: 8, n: 1, al: .35, dur: 1.1, steig: 26, sanft: true, farbe: [.34, .33, .36] }); }); }); // TON: Schnappen, dann ein kleines Schnarchen
      st.after(vor + .3, () => stimmt(soll)); if (!S.erklaert) { S.erklaert = 1; f.ui.banner('Ein Kopf ist satt', 'Er hat sich ein Glied deiner Kette geschnappt und schläft. Was danach kommt, trifft voll.'); }
    }
    if (s.was === 'erwacht') { const L = waehle(n, i => !S.wach[i] && !S.tot[i]).reverse(); st.after(vor, () => { for (const i of L) { S.wach[i] = true; const [x, y] = kopfOrt(A, i); st.r.add.glow(x, y, 40, GELB[1], .8); st.licht(x, y, 300, GELB[1], .55, .5); } stimmt(soll); }); if (!S.kniet && !jetzt(st, A)) zeige(st, A, [{ bis: vor + .5, p: P.lauscht }]); } // TON: leises Klappern von Zähnen
    if (s.was === 'rudel') { stimmt(soll); S.rudel = 2; zeige(st, A, [{ bis: vor * .45, p: P.senkt, sq: .97 }, { bis: vor * .6, p: P.befiehlt, wisch: true, z: .05 }, { bis: vor * .8, p: P.bruellt2, wisch: true, gross: 1.05 }, { bis: vor + .7, p: P.bruellt, zittert: .5, gross: 1.05 }]); st.after(vor * .35, () => { flut(st, A, 1.5 / Math.max(1, st.tempo * .8)); }); st.after(vor * .55, () => { leuchte(st, 'schlag', bx - 330, by - 40, GELB, { r: 900, s: .9, lang: 1.1 }); fetzen(st, bx + 30, by - 90, 1.5); }); }
    if (s.was === 'entthront') { // Keiner frisst mehr für ihn: Die Knie geben nach, die Krone rollt vor ihm über die Dielen
      stimmt(0); A.clip = null; zeige(st, A, [{ bis: vor * .5, p: P.treff1, zittert: .8 }, { bis: vor * .8, p: P.wankt }, { bis: vor + .45, p: P.kniet, sq: .92 }, { bis: vor + 1.0, p: P.sucht }]);
      st.after(vor * .8, () => { S.kniet = true; const [x, y] = [bx - 119 * A.scale, by - 6]; staub(st, bx, by, { r: 170, al: .6, farbe: [.40, .33, .27] }); st.sparks(x, y - 8, 14, STAHL, { sp: [60, 380] }); leuchte(st, 'schild', x, y - 20, STAHL, { r: 900, s: 1.5, lang: 1.3 }); st.welle(bx, by, 560, 14, .45); st.shake(11); fetzen(st, bx + 40, by - 60, 1.6); }); // TON: Krone fällt und rollt aus
      f.ui.banner('Die Krone fällt', S.erklaert > 1 ? 'Er kniet, bevor die Köpfe wieder aufwachen.' : 'Alle Köpfe schlafen. Er kann nichts tun und steckt mehr ein.'); S.erklaert = 2;
    }
    if (s.was === 'gekroent') { // Er setzt sie wieder auf. Ein Kopf bleibt dunkel und bröckelt
      zeige(st, A, [{ bis: vor * .45, p: P.greift }, { bis: vor * .62, p: P.greift, sq: .95, zittert: .5 }, { bis: vor * .92, p: P.kroent }, { bis: vor + .15, p: P.thront, sq: 1.07, wisch: true }, { bis: vor + .9, p: P.thront, gross: 1.04 }, { bis: vor + 1.2, p: P.steht }]); st.after(vor * .4, () => { const [x, y] = [bx - 119 * A.scale, by - 6]; st.licht(x, y - 20, 360, STAHL[1], 1, .8); });
      st.after(vor * .8, () => { S.kniet = false; const tot = KOEPFE - (s.von ?? KOEPFE), i = [2, 4, 1, 5, 6, 0, 3].filter(q => !S.tot[q]).slice(0, Math.max(0, tot - S.tot.filter(Boolean).length)); for (const q of i) { S.tot[q] = true; S.wach[q] = false; st.after(.3, () => { const [x, y] = kopfOrt(A, q); splitter(st, x, y, by, 12, { stoff: 'knochen', kraft: .5, r: [2, 8] }); staub(st, x, y, { r: 34, al: .5, farbe: [.62, .56, .46] }); }); } S.wach.forEach((_, q) => { if (!S.tot[q]) S.wach[q] = true; }); stimmt(soll);
        leuchte(st, 'schlag', bx, by - 250, GELB, { r: 1050, s: 1.6, lang: 1.2 }); st.welle(bx, by - 160, 640, 16, .5); st.shake(10); fetzen(st, bx, by - 120, 2); f.ui.banner('Er krönt sich wieder', 'Ein Kopf bleibt für immer still, aber die anderen sind hungriger als zuvor.'); }); // TON: Alle Köpfe klappern zugleich
    }
  },
};
