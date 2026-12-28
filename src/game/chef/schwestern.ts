/** Schneeweißchen und Rosenrot im Kampf: zwei Figuren, ein Leben. Vorn steht, wer gerade einsteckt, die andere schlägt an ihr vorbei zu.
 *  Zwischen ihren Handgelenken hängt eine echte Rosenranke. Jeder erzwungene Tausch wickelt sie einmal enger um beide und öffnet Blüten daran, beim dritten reißt sie: Das ist die einzige Anzeige, nie ein Balken.
 *  Schneeweißchen sticht (Nadel, zweimal), Rosenrot schneidet (Sichel, im Sprung oder im Ausfall), im Reigen tun es beide nacheinander. Rosenranke, Tausch der Plätze und Blütenblätter in Weiß und Rot gehören nur ihnen.
 *  Jede Schwester hat ihre eigene Spur (`Spur`), weil `posen.ts` nur eine Figur je Boss kennt. Ranke, Rosen und Blätter: `tools/art/quellen/rosen.py`. Regeln: `src/core/chef/schwestern.ts`. */
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { toeneLaden } from '../audio.ts';
import { Blattfigur } from '../bossblatt.ts';
import type { Blattpose } from '../bossblatt.ts';
import { ROSENROT_P, SCHNEE_P, schwesternRuhe } from '../bossposen.ts';
import { ding, ladeDinge, legeDinge } from '../dinge.ts';
import { HB } from '../gl.ts';
import type { V3 } from '../gl.ts';
import { INTRO_SCHWESTERN } from '../intro_schwestern.ts';
import * as N from '../natur.ts';
import { antreten, bewegt, jetzt, maleSatz, nachglut, wach, zeige } from '../posen.ts';
import type { Jetzt, Satz } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { leuchte } from '../schein.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { zerfaellt } from '../zerfall.ts';
import type { Chefbild } from './art.ts';
import { ton } from './ton.ts';

type P2 = [number, number];
/** Kaltes Rosa, die Farbe ihrer Augen. */ const ROSA: Pal = [[1, .92, .96], [1, .24, .46], [.44, .03, .14]], WEISS: Pal = [[1, 1, 1], [.80, .88, 1], [.30, .36, .50]], ROT: Pal = [[1, .84, .80], [1, .12, .16], [.40, .01, .04]], SCHNEE: V3 = [.62, .68, .78];
/** Lila der Aura wird rosa. */ const AURA = [1, 0, 0, .16, 0, 0, .46, 0, 0];
/** Bildplätze 260 und 261, Rosen und Ranke ab 262 (`dinge.ts`). */ const FIGUR = HB.n + 260;
const WROSE = 0, RROSE = 1, STIEL = 2, LAUB = 3, WBLATT = 4, RBLATT = 5;
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, rnd = (a: number, b: number): number => a + (b - a) * Math.random(), hash = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Was eine Schwester gerade tut: `weg` in Bildpunkten zum Ziel, `z` und Sätze wie in `posen.ts`. */ interface Spur { t0: number; T: Satz[]; weg: P2; nach: number }
interface Schwester { F: Blattfigur; blatt: string; spur: Spur | null; /** Platz: 0 vorn, 1 hinten, 2 getrennt. */ von: P2; zu: P2; seit: number; dauer: number; /** Wo sie zuletzt gezeichnet wurde. */ da: [number, number, number]; ranke: P2; spitze: P2; augen: P2[] }
interface Stand { vorn: number; wickel: number; /** Wie eng die Ranke gerade gezeichnet ist, läuft nach. */ eng: number; ruck: number; /** Seit wann sie gerissen ist. */ gerissen: number; /** Wächst sie gerade wieder zusammen? */ waechst: number; los: boolean; reigen: number; stich: number; schnitt: number; bluehen: number; erklaert: boolean; tot: boolean }
const PLATZ: P2[] = [[-60, 12], [62, -16]], GETRENNT: P2[] = [[-150, 14], [128, -18]];
const neu = (): Stand => ({ vorn: 0, wickel: 0, eng: 0, ruck: -9, gerissen: 0, waechst: 0, los: false, reigen: 0, stich: 0, schnitt: Math.floor(Math.random() * 2), bluehen: 0, erklaert: false, tot: false });
let S = neu(), laedt: Promise<void> | null = null, SW: [Schwester, Schwester] | null = null;
const POSEN = [SCHNEE_P, ROSENROT_P] as const;
const brust = (z: Actor): P2 => z.at(z.size * .55);

// ---------- Bewegung ----------
function geh(st: Stage, i: number, zu: P2, dauer: number): void { const s = SW?.[i]; if (!s) return; s.von = ort(st, s); s.zu = zu; s.seit = st.t; s.dauer = dauer; }
function ort(st: Stage, s: Schwester): P2 { const k = weich((st.t - s.seit) / s.dauer); return [s.von[0] + (s.zu[0] - s.von[0]) * k, s.von[1] + (s.zu[1] - s.von[1]) * k + 0]; }
function spiele(st: Stage, i: number, T: Satz[], weg: P2 = [0, 0], nach = .2): void { const s = SW?.[i]; if (s) s.spur = { t0: st.t, T, weg, nach }; }
/** Bild und Versatz einer Spur: wie `jetzt()` und `bewege()`, nur je Schwester. */
function lage(st: Stage, s: Schwester): { J: Jetzt | null; x: number; y: number; z: number; rot: number; sq: number } {
  const L = s.spur, o = { J: null as Jetzt | null, x: 0, y: 0, z: 0, rot: 0, sq: 1 }; if (!L) return o; const q = st.t - L.t0, ende = L.T.at(-1)!.bis; if (q > ende + L.nach) { s.spur = null; return o; }
  let i = L.T.findIndex(t => q < t.bis); const aus = i < 0; if (aus) i = L.T.length - 1; const p = L.T[i]!, v = i ? L.T[i - 1]! : null, ab = v ? v.bis : 0, k = klemm((q - ab) / (p.bis - ab)), r = aus ? 1 - weich((q - ende) / L.nach) : 1, m = (f: 'weg' | 'z' | 'rot') => { const a = v?.[f] ?? 0, b = p[f] ?? 0; return (p.fliegt ? a + (b - a) * k : b) * r; };
  o.x = L.weg[0] * m('weg'); o.y = L.weg[1] * m('weg'); o.z = 69 * m('z'); o.rot = m('rot'); o.sq = aus ? 1 : 1 + ((p.sq ?? 1) - 1) * Math.exp(-(q - ab) * 9); if (p.zittert && !aus) o.x += (Math.floor(q * 24) % 2 ? 1 : -1) * 2.4 * p.zittert;
  if (!aus) o.J = { s: p, k, key: `s${L.t0}|${i}|${Math.floor(q * (p.wisch || q - ab < .36 ? 24 : 12))}`, vor: v?.p ?? null, sicht: 1, gross: (p.gross ?? 1) * (1 + .03 * k) }; return o;
}

// ---------- Ranke und Blüten ----------
/** Blütenblätter: Sie taumeln, die Luft trägt sie, dann liegen sie kurz im Schnee. */
function blaetter(st: Stage, x: number, y: number, n: number, form: (i: number) => number, o: { kraft?: number; dir?: number; boden: number; weit?: number; steig?: number; delay?: number; dur?: number }): void {
  if (st.calm) n *= .4; if (st.tempo >= 4) n *= .35; const kr = o.kraft ?? 1, P = Array.from({ length: Math.ceil(n) }, (_, i) => ({ x: x + rnd(-1, 1) * (o.weit ?? 20), y: y + rnd(-1, 1) * (o.weit ?? 20), vx: (rnd(-1, 1) * 260 + (o.dir ?? 0) * rnd(200, 760)) * kr, vy: (-rnd(40, 420) - (o.steig ?? 0)) * kr, f: form(i), r: rnd(16, 28), a: rnd(0, 6.3), w: rnd(-5, 5), s: rnd(0, 6.3), b: o.boden + rnd(-14, 26), liegt: 0 })), dur = o.dur ?? 2.8; let alt = 0;
  st.run(dur, (q, u) => { const dt = Math.min(.05, q - alt); alt = q; for (const p of P) { if (!p.liegt) { p.vx += (-46 + 70 * Math.sin(q * 3.1 + p.s) - p.vx) * Math.min(1, dt * 2.5); p.vy += (92 + 50 * Math.sin(q * 4.7 + p.s * 2) - p.vy) * Math.min(1, dt * 2.3); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.y > p.b) { p.y = p.b; p.liegt = 1; } } const dreh = p.liegt ? .42 : .35 + .65 * Math.abs(Math.sin(q * 4 + p.s)); ding(st, 'rosen', p.f, p.x, p.y, p.r * dreh + 5, 0, { rot: p.a, z: p.y + (p.liegt ? -30 : 40), al: klemm((1 - u) * 4) }); } }, o.delay ?? 0);
}
const nur = (f: number) => () => f, beide = (i: number): number => i % 2 ? RBLATT : WBLATT;
/** Ein Stück Ranke von a nach b. */
function glied(st: Stage, a: P2, b: P2, z: number, form: number, al: number, dick: number, rand?: V3): void { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1) ding(st, 'rosen', form, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l * .94 * dick, 0, { rot: Math.atan2(b[1] - a[1], b[0] - a[0]), z, al, ...(rand ? { rand } : {}) }); }
function zieheRanke(st: Stage, P: P2[], z: (i: number) => number, al: number, saat: number, glut: number): void { for (let i = 1; i < P.length; i++) glied(st, P[i - 1]!, P[i]!, z(i), (i + saat) % 3 === 1 ? LAUB : STIEL, al, 1.24, [ROSA[1][0] * glut + .05, ROSA[1][1] * glut + .05, ROSA[1][2] * glut + .06]); }
function rose(st: Stage, f: number, p: P2, z: number, r: number, saat: number, al = 1): void { if (r > 2) ding(st, 'rosen', f, p[0], p[1], r, 0, { rot: .5 * Math.sin(st.t * .8 + saat) + saat, z, al }); }
/** Die Ranke von Handgelenk zu Handgelenk, dazu je Wicklung ein Ring um beide: hinten herum zuerst, vorn darüber. */
function ranke(st: Stage, sy: number): void {
  if (!SW || S.tot && S.gerissen) return; const [a, b] = SW, A: P2 = a.ranke, E: P2 = b.ranke, t = st.t, zug = Math.exp(-(t - S.ruck) * 5), n = S.eng, da = S.waechst ? weich((t - S.waechst) / .8) : 1; if (S.gerissen) return;
  const straff = S.wickel >= 2, bebt = straff && !st.calm ? 1.5 * Math.sin(t * 31) * (.5 + .5 * Math.sin(t * 2.3)) : 0, L = Math.hypot(E[0] - A[0], E[1] - A[1]), hang = Math.max(6, (74 - 24 * n) * (1 - .8 * zug)) * klemm(1.5 - L / 420), gl = klemm(.18 * n + .5 * zug + (straff ? .25 + .15 * Math.sin(t * 5) : 0));
  const m = Math.max(3, Math.round(L / 44)), P = Array.from({ length: m + 1 }, (_, i): P2 => { const u = i / m; return [A[0] + (E[0] - A[0]) * u, A[1] + (E[1] - A[1]) * u + 4 * hang * u * (1 - u) + (i && i < m ? bebt + (st.calm ? 0 : 2 * Math.sin(t * 1.4 + i)) : 0)]; }), M = Math.ceil(m * da);
  zieheRanke(st, P.slice(0, M + 1), () => sy + 30, 1, 0, gl);
  P.forEach((p, i) => { if (i && i < m && i <= M && i % 2) rose(st, i % 4 === 1 ? WROSE : RROSE, [p[0], p[1] + 4], sy + 32, 17 + 5 * n, i * 1.7); });
  // Wicklungen um beide Leiber
  const cx = (a.da[0] + b.da[0]) / 2, cy = (a.da[1] + b.da[1]) / 2, br = Math.abs(a.da[0] - b.da[0]) / 2; if (br > 118) return; // weit auseinander (Angriff, Sprung): Der Ring gibt nach
  for (let w = 0; w < 3; w++) {
    const k = klemm(n - w); if (k < .02) continue; const h = [128, 92, 160][w]! * a.da[2], rx = br + 42 - 6 * n - 5 * w, ry = 15, schief = [.16, -.20, .10][w]!, bogen = (u: number, v: number): P2 => { const c = Math.cos(u), s = Math.sin(u); return [cx + rx * c, cy - h + ry * s * v + rx * c * schief + bebt * .5]; }, q = 7, H: P2[] = [], V: P2[] = [];
    for (let i = 0; i <= q; i++) { V.push(bogen(Math.PI * (1 - i / q), 1)); H.push(bogen(Math.PI * i / q, -1)); }
    zieheRanke(st, V.slice(0, 1 + Math.ceil(q * weich(k * 2))), () => sy + 34 + w, 1, w, gl); if (k > .5) zieheRanke(st, H.slice(0, 1 + Math.ceil(q * weich(k * 2 - 1))), () => sy - 60, .9, w + 1, gl);
    if (k > .6) for (const [j, f] of [[0, w % 2 ? RROSE : WROSE], [w % 2 ? 4 : 3, w % 2 ? WROSE : RROSE], [6, w % 2 ? RROSE : WROSE]] as const) rose(st, f, V[j]!, sy + 38 + w, (24 + 7 * hash(j + w * 5)) * weich((k - .6) / .4) * (1 + .5 * S.bluehen), j + w);
  }
  if (gl > .2) st.r.lights.push({ x: cx, y: cy - 120, r: 300, s: .35 * gl, c: ROSA[1] });
}
/** Sie reißt: Die Stücke fahren auseinander und fallen, dazu Blütenblätter in beiden Farben. */
function reisst(st: Stage): void {
  if (!SW) return; const [a, b] = SW, A = a.ranke, E = b.ranke, cx = (A[0] + E[0]) / 2, cy = (a.da[1] + b.da[1]) / 2 - 116; S.gerissen = st.t; S.eng = 0;
  const T = Array.from({ length: 16 }, (_, i) => ({ x: cx + rnd(-100, 100), y: cy + rnd(-46, 46), vx: rnd(-1, 1) * 620, vy: -rnd(60, 520), a: rnd(0, 6.3), w: rnd(-9, 9), f: i % 4 === 0 ? LAUB : i % 4 === 2 ? i % 8 === 2 ? WROSE : RROSE : STIEL, r: rnd(30, 48), b: a.da[1] + rnd(-16, 34) })); let alt = 0;
  st.run(3, (q, u) => { const dt = Math.min(.05, q - alt); alt = q; for (const p of T) { p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; if (p.y > p.b) { p.y = p.b; p.vy *= -.25; p.vx *= .5; p.w *= .4; if (Math.abs(p.vy) < 60) p.vy = 0; } ding(st, 'rosen', p.f, p.x, p.y, p.r, 0, { rot: p.a, z: p.y + 20, al: klemm((1 - u) * 4) }); } });
  blaetter(st, cx, cy, 34, beide, { boden: a.da[1], kraft: 1.5, weit: 60, dur: 3.4 }); N.funken(st, cx, cy, 26, { pal: ROSA, tempo: [160, 900], boden: a.da[1] }); leuchte(st, 'schlag', cx, cy, ROSA, { r: 1100, s: 1.6 }); st.welle(cx, cy, 520, 15, .45); st.shake(9);
}

// ---------- Figuren ----------
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  if (!SW) return; const t = st.t, matt = S.los && !a.dead; jetzt(st, a); S.eng += (S.wickel - S.eng) * .09; if (a.dead) die = 0;
  const zuckt = !a.dead && a.clip?.n === 't' && t - a.clip.t0 < .1; if (zuckt) { const v = SW[S.vorn]!; if (!v.spur && !matt) { const P = POSEN[S.vorn]!; spiele(st, S.vorn, [{ bis: .15, p: P.treff1, sq: 1.02 }, { bis: .32, p: P.treff2 }], [0, 0], .12); if (Math.random() < .5) blaetter(st, x + v.zu[0], y - 150, 4, nur(S.vorn ? RBLATT : WBLATT), { boden: y + 10, dir: .5, dur: 2 }); } }
  const q = st.calm ? 0 : t % 15.5, eins = !matt && !a.dead && q > 9 && q < 12.2 && !SW[0].spur && !SW[1].spur; // ab und zu stehen sie Rücken an Rücken und halten die Ranke hoch
  const lehnt = eins && t % 31 > 15.5 && ort(st, SW[0])[0] < ort(st, SW[1])[0], droht = !matt && !a.dead && q > 3.4 && q < 5.2 && !SW[0].spur && !SW[1].spur; // jedes zweite Mal lehnen sie stattdessen die Köpfe aneinander (so gezeichnet nur, wenn die Weiße links steht), dazwischen heben beide die Waffen
  SW.forEach((s, i) => {
    const P = POSEN[i]!, L = lage(st, s), [dx, dy] = ort(st, s), zu = eins ? weich(Math.min(q - 9, 12.2 - q) * 3) : 0, ex = dx * (1 - .42 * zu), m = a.scale * (L.J?.gross ?? 1) * (dy < 0 ? .985 : 1.01), X = x + (ex + L.x), Y = y + dy + L.y, H = Y - L.z, z = sy + dy + L.y;
    const key = L.J?.key ?? `r${Math.floor(t * 12)}|${matt ? 1 : 0}|${eins ? 1 : 0}`; if (key !== s.blatt) {
      s.blatt = key; const M = Math.max(.6, 1.4 * st.r.quality), R: Blattpose = matt ? Math.floor(t * 1.7 + i * .5) % 3 ? P.kniet : P.kniet2 : droht ? Math.floor(q * 1.9) % 2 ? P.t2 : P.t2b : eins && zu > .5 ? lehnt ? Math.floor(t * .9) % 2 ? P.t1b : P.t1 : Math.floor(t * 1.1 + i * .4) % 2 ? P.eins : P.eins2 : st.calm ? P.ruhe : schwesternRuhe(P, t + i * 3.7);
      st.r.heroPic(FIGUR + i, L.J ? maleSatz(s.F, L.J, X, H, 1 / 12, t, M, HB) : s.F.male(R, X, H, 1 / 12, t, M, HB)); s.augen = s.F.augen(); const r = s.F.ort('ranke', [30, -140]), sp = s.F.ort('spitze', [-90, -100]); s.ranke = r; s.spitze = sp;
    }
    s.da = [X, H, m]; const glut = a.dead ? 0 : matt ? .25 : 1, vorn = i === S.vorn; if (wach(st, a)) for (const [u, v] of s.augen) { st.r.add.glow(X + u * m, H + v * m, 11, ROSA[1], .62 * glut * born, .5); st.r.add.glow(X + u * m, H + v * m, 2.6, ROSA[0], 1.15 * glut * born, .7); }
    st.r.lights.push({ x: X, y: H - 120, r: 340, s: .26 * born * a.al, c: ROSA[1] });
    st.r.sprites.push({ atlas: 'hero', f: String(FIGUR + i), x: X, y: H, z, rot: L.rot + (a.dead ? 0 : o.rot * .2), sq: L.sq, scale: m, flip: 1, al: a.al * born, hi: Math.max(o.hi, i ? .66 : .56), wh: vorn ? o.wh * .3 : 0, die, tint: vorn ? o.tint : [0, 0, 0, 0], rim: i ? [1, .16, .34] : [.95, .62, .80], left: false, ghost: 0, aura: (a.dead ? .8 * nachglut(st, a) : matt ? .42 : vorn ? .88 : .74) + (st.calm || a.dead ? 0 : .04 * Math.sin(t * 1.9 + i * 2)), auraM: AURA });
  });
  const W = SW.map(s => ({ ...s, ranke: [s.da[0] + s.ranke[0] * s.da[2], s.da[1] + s.ranke[1] * s.da[2]] as P2 })); const roh = SW; SW = W as unknown as [Schwester, Schwester]; if (born > .9) { WELT = [W[0]!.ranke, W[1]!.ranke]; if (!a.dead || t - a.dead < 1.9) ranke(st, sy); } SW = roh;
}
/** Handgelenke auf dem Bildschirm. */ let WELT: [P2, P2] = [[0, 0], [0, 0]];
const spitze = (i: number): P2 => { const s = SW![i]!; return [s.da[0] + s.spitze[0] * s.da[2], s.da[1] + s.spitze[1] * s.da[2]]; };

/** Getroffen fährt nur die Vordere zusammen. Am Ende sinkt sie, die andere lässt die Waffe fallen und kniet sich zu ihr, die Ranke blüht ein letztes Mal ganz auf, dann verwehen beide zugleich, die eine in Weiß, die andere in Rot. */
bewegt('schwestern', {
  geht: 5.6, augenAus: 1.7,
  stirbt(st, a) {
    const v = S.vorn, h = 1 - v, P = POSEN[v]!, Q = POSEN[h]!, [x, y] = a.at(0); S.los = false; S.tot = true; S.gerissen = 0; S.wickel = Math.max(S.wickel, 1); zeige(st, a, [{ bis: 9, p: P.kniet }], [0, 0], .1);
    spiele(st, v, [{ bis: .26, p: P.treff1, sq: 1.03 }, { bis: .60, p: P.treff2 }, { bis: .72, p: P.kniet2, sq: .92 }, { bis: 9, p: P.kniet }]); spiele(st, h, [{ bis: .62, p: Q.wendet }, { bis: .92, p: Q.eins, wisch: true }, { bis: 1.15, p: Q.kniet2, sq: .94 }, { bis: 9, p: Q.kniet }]); st.after(.6, () => { geh(st, h, h ? [50, -10] : [-50, 8], .3); geh(st, v, v ? [50, -10] : [-50, 8], .5); });
    st.after(.66, () => { N.staub(st, x, y + 4, { r: 120, al: .45, farbe: SCHNEE }); st.shake(4); }); st.run(1.0, (_, u) => { S.bluehen = weich(u); }, 1.0); // TON: Die Ranke blüht auf, dann nur Wind
    st.after(1.5, () => leuchte(st, 'heil', x, y - 90, ROSA, { r: 1200, s: 1.2, lang: 2.8 })); st.after(1.85, () => { blaetter(st, x - 40, y - 110, 44, nur(WBLATT), { boden: y + 10, weit: 70, kraft: .8, steig: 120, dur: 3.8 }); blaetter(st, x + 40, y - 110, 44, nur(RBLATT), { boden: y + 10, weit: 70, kraft: .8, steig: 120, dur: 3.8 }); });
    zerfaellt(st, a, { stoff: 'licht', pal: ROSA, ab: 2.0, dur: 2.2, zieht: [0, -1], wind: [-80, -90], rauch: [.66, .58, .66], hell: 1.25, eigen: .7, n: 820 });
  },
});

// ---------- Angriffe ----------
/** Schneeweißchens Nadel: ein Schritt, und sie steckt schon. Weiße Linie, kaum breiter als ein Haar, dahinter stäuben weiße Blütenblätter. */
function nadel(st: Stage, z: Actor, hit: number, zwei: boolean): void {
  ton(st, 'schwestern.nadel', hit);
  const s = SW?.[0]; if (!s) return; const P = SCHNEE_P, [zx, zy] = z.at(0), [ox, oy] = ort(st, s), m = s.da[2] || 1, [x0, y0] = [s.da[0] - 0, s.da[1]], k = hit / .5, w: P2 = [zx + 118 * m + (zwei ? 26 : 0) - (heim[0] + ox), zy + 6 - (heim[1] + oy)]; void x0; void y0;
  spiele(st, 0, takt([{ bis: .16, p: P.zieht, sq: .97 }, { bis: .24, p: P.l1, weg: .10 }, { bis: .32, p: P.l1b, weg: .24 }, { bis: .42, p: P.sticht, weg: .74, wisch: true, gross: 1.03, z: zwei ? .35 : 0 }, { bis: .50, p: zwei ? P.sticht2 : P.sticht, weg: 1, wisch: true, gross: 1.06, z: zwei ? .22 : 0 }, { bis: .60, p: zwei ? P.sticht2 : P.sticht, weg: 1.03, gross: 1.06, z: zwei ? .22 : 0 }, { bis: .80, p: P.l2, weg: 1.02, gross: 1.05 }, { bis: .92, p: P.wendet, weg: .45, wisch: true }, { bis: 1.12, p: P.ruhe }], k), w, .02);
  st.run(.28, (_, u) => { const [cx, cy] = brust(z), a = 1 - weich((u - .2) / .8), dy = zwei ? 26 : -8, e: P2 = [cx - 270 * weich(u * 5), cy + dy + (zwei ? 40 : -10)], v: P2 = u < .3 ? spitze(0) : [cx + 90, cy + dy]; st.r.lines.seg(K.LINE, ...v, ...e, 2.8 * a, 4, WEISS[0], WEISS[0], WEISS[1], a); st.r.add.seg(K.LINE, ...v, ...e, 2.4, 20, WEISS[1], ROSA[1], ROSA[2], .5 * a); }, Math.max(0, hit - .02));
  st.after(.34 * k, () => N.staub(st, heim[0] + ox - 30, heim[1] + oy + 2, { r: 60, al: .4, farbe: SCHNEE })); st.after(hit, () => { const [cx, cy] = brust(z); blaetter(st, cx - 20, cy, 9, nur(WBLATT), { boden: zy, dir: -1, dur: 2.4 }); N.funken(st, cx - 20, cy, 9, { pal: WEISS, tempo: [200, 800], winkel: [Math.PI - .4, Math.PI + .4], boden: zy }); });
}
/** Rosenrots Sichel: ein Mond aus Stahl. Aus dem Sprung fällt er von oben, aus dem Ausfall fährt er quer von unten herauf. */
function sichel(st: Stage, z: Actor, hit: number, hoch: boolean): void {
  const s = SW?.[1]; if (!s) return; const P = ROSENROT_P, [zx, zy] = z.at(0), [ox, oy] = ort(st, s), m = s.da[2] || 1, k = hit / .5, w: P2 = [zx + (hoch ? 84 : 96) * m - (heim[0] + ox), zy + 8 - (heim[1] + oy)];
  spiele(st, 1, takt(hoch ? [{ bis: .16, p: P.duckt, sq: .94 }, { bis: .26, p: P.springt, weg: .34, z: 1.5, wisch: true }, { bis: .40, p: P.springt, weg: .72, z: 2.3, gross: 1.06 }, { bis: .50, p: P.schneidet, weg: 1, z: .1, wisch: true, gross: 1.10 }, { bis: .62, p: P.schneidet, weg: 1.03, gross: 1.10 }, { bis: .84, p: P.l2, weg: 1.03, gross: 1.09 }, { bis: .96, p: P.springt2, weg: .5, z: 1.1, wisch: true }, { bis: 1.18, p: P.duckt }] : [{ bis: .18, p: P.holt, sq: .97 }, { bis: .26, p: P.l1, weg: .10 }, { bis: .34, p: P.l1b, weg: .28 }, { bis: .43, p: P.eins, weg: .70, wisch: true, gross: 1.04 }, { bis: .50, p: P.schneidet, weg: 1, wisch: true, gross: 1.09 }, { bis: .62, p: P.schneidet, weg: 1.04, gross: 1.09 }, { bis: .84, p: P.l2, weg: 1.03, gross: 1.08 }, { bis: .96, p: P.wendet, weg: .5, wisch: true }, { bis: 1.16, p: P.ruhe }], k), w, .02);
  st.run(.34, (_, u) => { const [cx, cy] = brust(z), R = hoch ? 178 : 160, a0 = hoch ? -2.0 : .9, a1 = hoch ? 1.05 : -2.2, k_ = weich(u * 3.4), al = 1 - weich((u - .28) / .72), n = 16, O: P2 = [cx + 74, cy + (hoch ? 10 : -10)]; for (let i = 0; i < n * k_; i++) { const u0 = i / n, u1 = (i + 1) / n, d = Math.sin((u0 + .5 / n) * Math.PI) ** .8, f = (v: number): P2 => { const w_ = Math.PI + (a0 + (a1 - a0) * v) * .62; return [O[0] + R * 1.12 * Math.cos(w_), O[1] + R * Math.sin(w_)]; }; st.r.lines.seg(K.LINE, ...f(u0), ...f(u1), 17 * d * al, 5, ROT[0], ROSA[0], ROT[1], al); st.r.add.seg(K.LINE, ...f(u0), ...f(u1), 8 * d, 34, ROT[1], ROT[1], ROT[2], .55 * al * d); } }, Math.max(0, hit - .04));
  st.after((hoch ? .16 : .32) * k, () => N.staub(st, heim[0] + ox, heim[1] + oy + 2, { r: 84, al: .5, farbe: SCHNEE })); st.after(hit, () => { const [cx, cy] = brust(z); blaetter(st, cx, cy, 15, nur(RBLATT), { boden: zy, dir: -.8, dur: 2.7, kraft: 1.2 }); N.staub(st, zx + 20, zy + 4, { r: hoch ? 120 : 80, al: .45, farbe: SCHNEE }); if (hoch) st.shake(5); });
}
const takt = (T: Satz[], k: number): Satz[] => T.map(s => ({ ...s, bis: s.bis * k }));
/** Fußpunkt des Bosses auf dem Bildschirm. */ let heim: P2 = [0, 0];
/** Plätze tauschen: Die Hintere tritt vor, die andere dreht sich hinter sie. */
function tausche(st: Stage, vorn: number, dauer: number): void { S.vorn = vorn; geh(st, vorn, PLATZ[0]!, dauer); geh(st, 1 - vorn, PLATZ[1]!, dauer); S.ruck = st.t; }

export const SCHWESTERN_BILD: Chefbild = {
  hit: .5, abschied: 5.8,
  look: { sprite: 'schwestern', size: 3.6, scale: 1.12, shadow: 0 }, platz: id => id === 'schwestern' ? [7.6, .2] : undefined, intro: INTRO_SCHWESTERN,
  lade: st => laedt ??= (async () => { toeneLaden('schwestern');
    const [a, b] = await Promise.all([new Blattfigur('schnee').lade(), new Blattfigur('rosenrot').lade(), ladeDinge('rosen')]), eine = (F: Blattfigur, i: number): Schwester => ({ F, blatt: '', spur: null, von: PLATZ[i]!, zu: PLATZ[i]!, seit: -9, dauer: 1, da: [0, 0, 1], ranke: [0, -140], spitze: [-90, -100], augen: [] });
    SW = [eine(a, 0), eine(b, 1)]; st.maler.set('schwestern', (A, x, y, sy, o, die, born) => { heim = [x, y]; male(st, A, x, y, sy, o, die, born); });
  })(),
  raeume() { if (!laedt) return; laedt = null; SW?.forEach(s => s.F.frei()); SW = null; },
  aufbau(f) { toeneLaden('schwestern'); const st = f.st; S = neu(); legeDinge(st, 'rosen'); antreten(st, 'schwestern'); SW?.forEach((s, i) => { s.blatt = ''; s.spur = null; s.von = s.zu = PLATZ[i]!; s.seit = -9; }); },
  schlag(f, _A, ziel, hit) {
    const st = f.st, wer = S.reigen ? 2 - S.reigen : 1 - S.vorn; if (S.reigen) S.reigen--; S.ruck = st.t; if (wer) { S.schnitt++; sichel(st, ziel, hit, S.schnitt % 2 === 0 && st.tempo < 4 && !st.calm); } else { S.stich++; nadel(st, ziel, hit, S.stich % 2 === 0); }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, ROSA[1], 'schwestern', wer ? 2.2 : 3.1); }); // TON: Nadelstich, Sichelhieb
  },
  toene: { reigen: 'schwestern.spannt', verbunden: 'schwestern.waechst' },
  schritt(f, s, A, vor) {
    const st = f.st, v = s.von ?? 0, sag = (t: string): void => { const [x, y] = A.at(A.size + .95); f.ui.pop([x, y], t, { name: '', icon: '', col: '#ff5c8a' }, false); };
    if (s.was === 'wankt') st.after(vor, () => { const P = POSEN[v]!; if (!SW?.[v]!.spur) spiele(st, v, [{ bis: .34, p: P.wankt, zittert: .8 }], [0, 0], .15); S.ruck = st.t; sag(`Noch ${s.wert} Glieder`); });
    if (s.was === 'getauscht') st.after(Math.max(0, vor - .12), () => { // TON: Rollentausch
      const alt = 1 - v, P = POSEN[alt]!, Q = POSEN[v]!; S.wickel = s.tuer ?? 0; spiele(st, alt, [{ bis: .20, p: P.treff1, sq: 1.03 }, { bis: .46, p: P.wendet, wisch: true }, { bis: .7, p: P.eins2 }], [0, 0], .1); spiele(st, v, [{ bis: .12, p: Q.duckt }, { bis: .24, p: Q.eins, wisch: true, gross: 1.03 }, { bis: .62, p: Q.eins2 }], [0, 0], .1); tausche(st, v, .42);
      const [x, y] = brust(A), b = A.at(0)[1]; blaetter(st, x, y, 16, beide, { boden: b, weit: 60, kraft: 1.1 }); leuchte(st, 'schlag', x, y, ROSA, { r: 700, s: .9 }); N.staub(st, x, b, { r: 110, al: .42, farbe: SCHNEE }); st.shake(4); sag(s.tuer === 2 ? 'Die Ranke spannt sich' : 'Zum Tausch gezwungen');
      if (!S.erklaert) { S.erklaert = true; f.ui.banner('Sie tauschen die Plätze', 'Jeder erzwungene Tausch wickelt die Ranke enger. Beim dritten reißt sie.'); }
    });
    if (s.was === 'reigen') { S.wickel = s.tuer ?? 0; S.reigen = 2; const P = POSEN; for (const i of [0, 1] as const) { geh(st, i, [i ? 56 : -56, i ? -6 : 0], .16); spiele(st, i, [{ bis: vor * .5, p: P[i].wirbelt, wisch: true }, { bis: vor + .06, p: P[i].wirbelt2 }, { bis: vor + .26, p: P[i].wendet, wisch: true }], [0, 0], .1); } st.after(vor * .8, () => { tausche(st, v, .36); const [x, y] = brust(A); blaetter(st, x, y, 14, beide, { boden: A.at(0)[1], weit: 90, steig: 160 }); }); sag('Reigen'); }
    if (s.was === 'rankeriss') st.after(vor, () => { // TON: Ranke reißt, Dornen prasseln
      S.vorn = v; S.wickel = 0; S.los = true; reisst(st); A.benommen = st.t + B.schwestern.getrennt * WAIT; [0, 1].forEach(i => { const P = POSEN[i]!; geh(st, i, GETRENNT[i === v ? 0 : 1]!, .3); spiele(st, i, [{ bis: .28, p: P.treff1, sq: 1.05, z: .25, wisch: false }, { bis: .5, p: P.treff2 }, { bis: .62, p: P.kniet2, sq: .92 }], [0, 0], .1); }); f.ui.banner('Die Ranke ist gerissen', 'Getrennt sind sie kurz schutzlos.');
    });
    if (s.was === 'verbunden') { S.los = false; S.wickel = 0; A.benommen = 0; S.vorn = v; [0, 1].forEach(i => { const P = POSEN[i]!; geh(st, i, [i ? 32 : -32, i ? -6 : 0], .4); spiele(st, i, [{ bis: .16, p: P.duckt }, { bis: vor + .06, p: P.wendet, wisch: true }, { bis: vor + .62, p: P.droht }, { bis: vor + 1.1, p: P.droht2 }], [0, 0], .2); }); st.after(vor + 1.1, () => { if (!S.los && !A.dead) [0, 1].forEach(i => geh(st, i, PLATZ[i === S.vorn ? 0 : 1]!, .3)); }); st.after(vor, () => { S.gerissen = 0; S.waechst = st.t; const [x, y] = brust(A); leuchte(st, 'heil', x, y, ROSA, { r: 980, s: 1.2 }); N.glut(st, x, y, 22, { pal: ROSA, weit: 110 }); st.welle(x, y, 420, 10, .4); f.ui.banner('Hand in Hand', 'Die Ranke wächst wieder zusammen. Jetzt sind sie zorniger.'); }); st.after(vor + 1.2, () => { S.waechst = 0; }); }
  },
};
