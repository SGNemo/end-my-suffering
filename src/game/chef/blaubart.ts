/** Blaubart im Kampf: drei verriegelte Türen hinter ihm (gezeichnet in `world.ts`, `tueren`), hinter zweien ein blauer Schatten, der für dich zuschlägt. Sein Angriff ist das Schlüsselloch: Er stößt den Schlüssel in die Luft, dreht ihn, und im Umriss des Opfers geht ein Schlüsselloch auf. Figur in `blaubart3d.ts`. */
import { zerfaellt } from '../zerfall.ts';
import { antreten, bewegt, bis, eigenesEnde, jetzt, maleSatz, takte, wach, zeige } from '../posen.ts';
import { bossbild } from '../puppenspiel.ts';
import { B } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx, toeneLaden } from '../audio.ts';
import { Blaubart3D, B_POSEN, schlagPose } from '../blaubart3d.ts';
import { HB } from '../gl.ts';
import { INTRO_BLAUBART } from '../intro_blaubart.ts';
import { funken, kegel, rauch, splitter, staub } from '../natur.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { w2s } from '../stage.ts';
import { RIEGEL_X, TUER_X, TUER_Y, riegelHoehe } from '../world.ts';
import type { Chefbild } from './art.ts';

type P2 = [number, number];
const BLAU: Pal = [[.80, .88, 1], [.12, .26, 1], [.02, .04, .42]], STAHL: Pal = [[1, .97, .90], [.70, .78, 1], [.16, .22, .60]];
/** Farbe seiner Aura als Matrix, wie ROSA in stage.ts: Tiefblau, dunkler als beim Totengräber. */ const AURA = [0, 0, .02, 0, 0, .08, 0, 0, .56];
/** Bildplätze: Figur, zwei Türrahmen mit Schatten, die Schatten allein, das Schlüsselloch. */ const FIGUR = HB.n + 2, RAHMEN = HB.n + 50, SCHATTEN = HB.n + 52, LOCH = HB.n + 54;
const HALT = .5, ZUR = .62;
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x), aus = (x: number) => 1 - (1 - x) ** 3;
const bild = (st: Stage, f: number, p: P2, z: number, o: { m?: number; al?: number; rot?: number; sq?: number; wh?: number; flip?: number }): void => { st.r.sprites.push({ atlas: 'hero', f: String(f), x: p[0], y: p[1], z, rot: o.rot ?? 0, sq: o.sq ?? 1, scale: o.m ?? 1, flip: o.flip ?? 1, al: o.al ?? 1, hi: 1, wh: o.wh ?? 0, die: 0, tint: [0, 0, 0, 0], rim: [.10, .20, .9], left: false, ghost: 0 }); };

// ---------- Schatten der Frauen ----------
type G = CanvasRenderingContext2D;
const blattBild = (): [HTMLCanvasElement, G] => { const c = document.createElement('canvas'); c.width = HB.w * 2; c.height = HB.h * 2; const g = c.getContext('2d')!; g.translate(HB.x * 2, HB.y * 2); g.scale(2, 2); return [c, g]; };
/** Umriss einer Frau in Teilen, die sich überdecken, Füße im Ursprung, 172 Punkte hoch. Die erste trägt offenes Haar und einen langen Schleier zur Seite, die zweite hochgestecktes Haar und einen hohen Kragen. */
function frau(i: number): Path2D[] {
  const T: Path2D[] = [], teil = (f: (p: Path2D) => void) => { const p = new Path2D(); f(p); T.push(p); };
  teil(p => { p.moveTo(-6, -137); p.bezierCurveTo(-22, -133, -21, -118, -17, -108); p.bezierCurveTo(-14, -98, -9, -95, -10, -87); p.bezierCurveTo(-15, -62, -25, -30, -34, 0); p.bezierCurveTo(-18, 6, 20, 6, i ? 34 : 58, 0); p.bezierCurveTo(i ? 25 : 34, i ? -30 : -14, 15, -62, 10, -87); p.bezierCurveTo(9, -95, 14, -98, 17, -108); p.bezierCurveTo(21, -118, 22, -133, 6, -137); p.closePath(); });
  teil(p => p.rect(-4, -147, 8, 15)); teil(p => p.ellipse(0, -154, 8.5, 11.5, 0, 0, 7));
  for (const s of [-1, 1]) teil(p => { p.moveTo(s * 15, -131); p.bezierCurveTo(s * 27, -114, s * 26, -98, s * (i ? 14 : 24), -76); p.lineTo(s * (i ? 9 : 20), -76); p.bezierCurveTo(s * 18, -96, s * 18, -108, s * 11, -122); p.closePath(); });
  if (i) { teil(p => p.ellipse(2, -170, 8, 7, .3, 0, 7)); for (const s of [-1, 1]) teil(p => { p.moveTo(s * 2, -134); p.lineTo(s * 17, -153); p.lineTo(s * 13, -131); p.closePath(); }); }
  else { teil(p => { p.moveTo(-1, -167); p.bezierCurveTo(-14, -167, -13, -152, -12, -142); p.bezierCurveTo(-12, -128, -15, -116, -13, -104); p.lineTo(-5, -112); p.lineTo(5, -112); p.lineTo(13, -106); p.bezierCurveTo(15, -118, 12, -128, 12, -142); p.bezierCurveTo(13, -152, 12, -167, -1, -167); p.closePath(); }); // Schleier weht zur Seite weg
    teil(p => { p.moveTo(2, -167); p.bezierCurveTo(16, -164, 20, -140, 32, -112); p.bezierCurveTo(42, -88, 40, -60, 56, -34); p.bezierCurveTo(44, -38, 36, -46, 30, -40); p.bezierCurveTo(26, -76, 14, -110, 8, -150); p.closePath(); }); }
  return T;
}
/** Bogen der Tür, passend zu `gangraum.py`. */
function bogen(): Path2D { const p = new Path2D(), w = 77, z = 177; p.moveTo(-w, 2); p.lineTo(-w, -z); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 3; p.lineTo(w - 2 * w * Math.cos(a), -z - 2 * 69 * 1.12 * .839 * Math.sin(a)); } for (let i = 12; i >= 0; i--) { const a = i / 12 * Math.PI / 3; p.lineTo(-w + 2 * w * Math.cos(a), -z - 2 * 69 * 1.12 * .839 * Math.sin(a)); } p.lineTo(w, 2); p.closePath(); return p; }
function schatten(st: Stage): void {
  for (const i of [0, 1]) {
    const F = frau(i); { const [c, g] = blattBild(); g.save(); g.clip(bogen()); g.fillStyle = '#01020a'; g.fillRect(-100, -320, 200, 330); const l = g.createRadialGradient(0, -96, 6, 0, -96, 150); l.addColorStop(0, 'rgba(66,108,255,.95)'); l.addColorStop(.4, 'rgba(28,54,214,.75)'); l.addColorStop(1, 'rgba(4,8,60,0)'); g.fillStyle = l; g.fillRect(-100, -320, 200, 330);
      g.shadowColor = '#7f9cff'; g.shadowBlur = 16; g.fillStyle = '#030616'; for (const p of F) g.fill(p); g.shadowBlur = 0; const k = g.createLinearGradient(0, -170, 0, 0); k.addColorStop(0, '#101c6a'); k.addColorStop(1, '#04071e'); g.fillStyle = k; for (const p of F) g.fill(p); g.restore(); st.r.heroPic(RAHMEN + i, c); }
    { const [c, g] = blattBild(), k = g.createLinearGradient(0, -172, 0, 0); g.fillStyle = '#fff'; for (const p of F) g.fill(p); g.globalCompositeOperation = 'source-in'; k.addColorStop(0, 'rgba(96,136,255,.95)'); k.addColorStop(.55, 'rgba(36,66,235,.75)'); k.addColorStop(1, 'rgba(10,22,140,0)'); g.fillStyle = k; g.fillRect(-150, -200, 300, 220); st.r.heroPic(SCHATTEN + i, c); }
  }
  const [c, g] = blattBild(); const L = new Path2D(); L.arc(0, -20, 19, 0, 7); L.moveTo(-9, -8); L.lineTo(9, -8); L.lineTo(17, 46); L.lineTo(-17, 46); L.closePath(); // Schlüsselloch
  g.shadowColor = '#2a50ff'; g.shadowBlur = 60; g.fillStyle = '#8fabff'; g.fill(L); g.fill(L); g.shadowBlur = 14; g.shadowColor = '#fff'; g.fillStyle = '#f4f7ff'; g.fill(L); st.r.heroPic(LOCH, c);
}

// ---------- Figur ----------
/** `zorn`: ab wann die dritte Tür offen ist. `offen`: seit wann Tür 1 und 2 offen sind. */
interface Stand { zorn: number; offen: number[]; schlag: number[]; spitze: P2; bart: P2[]; augen: P2[]; stein: P2 }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { zorn: Infinity, offen: [], schlag: [-9, -9], spitze: [-120, -120], bart: [], augen: [], stein: [0, -120] }); return s; };
const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };
let laedt: Promise<void> | null = null, figur: Blaubart3D | null = null, blatt = '';
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), q = c?.n === 'a' ? t - c.t0 : -1, ende = c ? c.hit + c.hold + c.back : 0, schlaegt = !!c && q >= 0 && q < ende, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead, zorn = klemm((t - s.zorn) / .6);
  const J = jetzt(st, a), da = J?.sicht ?? 1, eigen = eigenesEnde(a), b = J?.key ?? String(Math.floor(t * (schlaegt ? 24 : 12)) * 8 + (matt ? 1 : schlaegt ? 2 : zuckt ? 3 : 0)); if (b !== blatt) {
    blatt = b; const R = B_POSEN.ruhe, w = Math.sin(t * 1.1), U = (t + 5) % 13, selten = !st.calm && !matt && !schlaegt && !zuckt && !J && zorn < .5 ? U < 1.5 ? B_POSEN.schaut : U > 7 && U < 8.7 ? B_POSEN.prueft : null : null; F.steht = J ? [B_POSEN.treff1, B_POSEN.treff2].includes(J.s.p as typeof B_POSEN.treff1) : !schlaegt && selten !== B_POSEN.prueft; // Er atmet kaum, erst im Zorn hebt und senkt sich die Brust
    const P = matt ? B_POSEN.matt : schlaegt ? schlagPose(q, c!.hit, c!.hold, c!.back) : zuckt ? B_POSEN.zuck : selten ?? { ...R, cr: [R.cr[0], R.cr[1] + (1 + 3 * zorn) * w, R.cr[2]] as typeof R.cr, kr: [R.kr[0], R.kr[1] + 8 * zorn, R.kr[2]] as typeof R.kr };
    st.r.heroPic(FIGUR, J ? maleSatz(F, J, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB) : F.male(P, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB, (t + .9) % 6.3 < .09 ? 1 : 0)); s.augen = F.leuchten().augen; s.bart = F.spitzen(); const k = F.schluessel(); s.spitze = k.spitze; s.stein = k.stein;
  }
  if (eigen) die = 0; const m = a.scale * (J?.gross ?? 1), k = (1 - die) * born * da, puls = st.calm ? 1 : .88 + .12 * Math.sin(t * 2.1), L: [number, number, number] = [.10, .20, .92];
  if (wach(st, a)) { for (const [u, v] of s.augen) { st.r.add.glow(x + u * m, y + v * m, 10 + 6 * zorn, [.10, .22, 1], (matt ? .3 : .6 + .5 * zorn) * puls * born, .5); st.r.add.glow(x + u * m, y + v * m, 2.6, [.70, .82, 1], (matt ? .5 : 1.2) * puls * born, .7); }
    s.bart.forEach(([u, v], i) => st.r.add.glow(x + u * m, y + v * m, 17, [.05, .12, 1], (.26 + .30 * zorn) * born * (st.calm ? 1 : .8 + .2 * Math.sin(t * 1.6 - i * 1.2)))); st.r.add.glow(x + s.stein[0] * m, y + s.stein[1] * m, 13, [.10, .20, 1], .45 * born); }
  st.r.lights.push({ x, y: y - 130, r: 400, s: (.40 + .25 * zorn) * k, c: L });
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead && !eigen ? 0 : J ? o.rot : o.rot * .3, sq: a.dead || J ? o.sq : 1, scale: m, flip: 1, al: a.al * born * da, hi: Math.max(o.hi, .62), wh: o.wh * .3, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? 0 : matt ? .15 : .42 + .5 * zorn + (st.calm ? 0 : .04 * Math.sin(t * 2.2)), auraM: AURA });
  frauen(st, s);
}
/** Die Schatten stehen in ihren Rahmen, solange der Kampf läuft. */
function frauen(st: Stage, s: Stand): void {
  for (const i of [0, 1]) {
    const seit = s.offen[i]; if (seit === undefined) continue; const [x, y] = w2s(TUER_X[i]!, TUER_Y), q = st.t - seit, al = klemm((q - .35) / .7), w = st.t - s.schlag[i]!; bild(st, RAHMEN + i, [x, y], y - 60, { al }); if (al < .9 || w < .7) continue;
    // Ein zweiter, weicher Umriss atmet darüber
    bild(st, SCHATTEN + i, [x + (st.calm ? 0 : 2.5 * Math.sin(st.t * .7 + i * 2)), y - 1], y - 59, { al: .16 + .06 * Math.sin(st.t * 1.1 + i), m: 1.02 });
  }
}

// ---------- Schlüsselloch ----------
const brust = (z: Actor): P2 => z.at(z.size * .58);
/** Das Opfer wird zum schwarzen Umriss, darin geht das Schlüsselloch auf, sobald der Schlüssel sich dreht. Danach schließt es sich, das Opfer steht noch da. */
function schluesselloch(st: Stage, A: Actor, z: Actor, hit: number): void {
  const auf = hit * .4, da = hit * .85, dauer = .82, m = klemm(z.size * z.scale * .36, .72, 1.2), g = (q: number) => q < hit ? weich(klemm((q - auf) / (da - auf))) : 1 - weich(klemm((q - hit - .52) / .28));
  st.mod(z, hit + dauer, (_, q, o) => { const k = g(q); o.tint = [.006, .012, .07, Math.max(o.tint[3], .96 * k)]; });
  st.run(hit + dauer, q => {
    const k = g(q); if (k < .02) return; const [bx, y] = brust(z), x = bx + (z === st.hero ? 26 * klemm((q - hit) / .2) : 0), s = ort(A, von(A).spitze), n = klemm((q - da) / .12), zu = q < hit ? .55 : 1, by = z.at(0)[1], f = st.calm ? 1 : .94 + .06 * Math.sin(q * 70);
    bild(st, LOCH, [x, y], 1.2e4, { m: m * (.35 + .65 * k), al: klemm(k * 1.6), wh: .35 * k, sq: .8 + .2 * k });
    st.r.add.glow(x, y, 120 * m, BLAU[1], .55 * k * zu * f); st.r.add.glow(x, y - 8, 30 * m, [.8, .88, 1], .9 * k * zu);
    // Der schmale Strahl bricht nach vorn durch und fällt schräg auf den Boden
    if (n > 0) { const e: P2 = [x - 250, by + 46], a = k * f * aus(n); kegel(st, x, y, x + (e[0] - x) * aus(n), y + (e[1] - y) * aus(n), 46 * m, [.42, .56, 1], 2.1 * a, .16); kegel(st, x, y, x + (e[0] - x) * aus(n), y + (e[1] - y) * aus(n), 16 * m, [.86, .92, 1], 2 * a, .3); st.r.lights.push({ x: e[0] + 40, y: e[1], r: 330, s: 1.1 * a, c: [.30, .44, 1], h: 0 }); }
    st.r.lights.push({ x, y, r: 460, s: .7 * k * zu, c: [.22, .36, 1] });
    // Haarfeiner Faden Licht zwischen Schlüsselspitze und Loch, solange er dreht
    const v = klemm((q - auf) / .1) * (1 - klemm((q - hit) / .12)); st.r.lines.seg(K.LINE, s[0], s[1], x + 10, y, 1.3, 12, ...BLAU, .7 * v); st.r.add.glow(s[0], s[1], 26, BLAU[1], .8 * v); st.r.add.glow(s[0], s[1], 6, [.85, .92, 1], 1.1 * v);
  });
  st.after(hit, () => { const [x, y] = brust(z), b = z.at(0)[1]; funken(st, x, y, 26, { pal: STAHL, tempo: [120, 620], winkel: [2.4, 3.9], boden: b }); if (st.darfBlitzen()) st.flash(x, y, 200, BLAU[1], 1.1, .3, 1.4); st.stoss(.03, x, y); staub(st, x - 200, b + 44, { r: 90, al: .35, farbe: [.30, .36, .62] }); });
  st.after(hit + HALT + ZUR, () => { if (A.dead) return; sfx.absetzen(); const [x, y] = ort(A, [0, 0]); staub(st, x - 18, y + 8, { r: 60, al: .35, farbe: [.30, .32, .46] }); });
}
/** Ein Schatten löst sich aus seinem Rahmen, fährt durch Blaubart hindurch und steht wieder in der Tür. */
function zuschlagen(st: Stage, A: Actor, i: number, vor: number): void {
  von(A).schlag[i] = st.t; const a = w2s(TUER_X[i]!, TUER_Y), z = brust(A), e: P2 = [z[0] + (i ? 40 : 0), z[1] + 92], dir = e[0] > a[0] ? 1 : -1, weiter: P2 = [e[0] + dir * 90, e[1] + 26];
  st.run(vor + .3, q => { for (let j = 3; j >= 0; j--) { const t = q - j * .035; if (t < 0) continue; const k = t < vor ? weich(klemm(t / vor)) : 1, n = klemm((t - vor) / .26), p: P2 = [a[0] + (e[0] - a[0]) * k + (weiter[0] - e[0]) * aus(n), a[1] + (e[1] - a[1]) * k + (weiter[1] - e[1]) * aus(n) - 34 * Math.sin(k * Math.PI)]; bild(st, SCHATTEN + i, p, 9e3 - j, { m: 1 + .25 * k, al: klemm(t / .07) * (1 - n) * (j ? .30 - .06 * j : .95), rot: dir * .22 * Math.sin(k * Math.PI), sq: 1 + .12 * Math.sin(k * Math.PI) }); if (!j) st.r.lights.push({ x: p[0], y: p[1] - 90, r: 260, s: .7 * (1 - n), c: [.14, .28, 1] }); } });
  st.after(vor, () => { rauch(st, z[0], z[1], { r: 70, farbe: [.12, .18, .55], al: .5, dur: .9, weit: 60 }); st.sparks(z[0], z[1], 16, BLAU, { sp: [140, 700] }); st.licht(z[0], z[1], 420, [.18, .32, 1], 1.2, .35); });
}

// ---------- Türen ----------
const ZAHL = ['eins', 'zwei', 'drei'];
function riegelAuf(st: Stage, i: number, rest: number): P2 {
  const T = st.world.tueren[i]; if (!T) return w2s(0, 0); const j = Math.max(0, T.riegel - rest - 1), p = w2s(TUER_X[i]! + RIEGEL_X, TUER_Y, riegelHoehe(j, T.riegel)), boden = w2s(0, TUER_Y)[1] + 14; for (let n = 0; n <= j; n++) T.los[n] ??= st.t;
  funken(st, p[0], p[1], 14, { pal: STAHL, tempo: [90, 420], boden }); st.licht(p[0], p[1], 260, [.55, .66, 1], 1.1, .35); splitter(st, p[0], p[1], boden, 3, { stoff: 'blech', kraft: .5 }); st.after(.5, () => staub(st, p[0] + 40, boden, { r: 40, al: .4 })); return p;
}
function tuerAuf(st: Stage, i: number): void {
  const T = st.world.tueren[i]; if (!T) return; const [x, y] = w2s(TUER_X[i]!, TUER_Y), leer = i === 2; for (let n = 0; n < T.riegel; n++) T.los[n] ??= st.t; let fertig = false;
  st.run(1.05, (q, u) => { if (!fertig) { T.auf = Math.max(.03, weich(klemm(u * 1.04))); if (leer) T.licht = 1 - u; } }); st.after(1.06, () => { fertig = true; T.auf = 1; if (leer) T.licht = 0; st.shake(6); staub(st, x - 92, y + 40, { r: 70, al: .5 }); });
  staub(st, x, y + 6, { r: 130, al: .55, dur: 1.5 }); for (let n = 0; n < 4; n++) rauch(st, x - 60 + 40 * n, y + 12, { r: 60, farbe: leer ? [.10, .10, .13] : [.14, .20, .52], al: .38, dur: 2.2, sanft: true, zieht: -26 + 12 * n, steig: 6, delay: .3 + .1 * n });
  if (!leer) { st.licht(x, y + 60, 700, [.18, .32, 1], 1.6, 1.6, .25); if (st.darfBlitzen()) st.flash(x, y - 110, 200, BLAU[1], .8, .6, 1); }
}

/** Er gibt kaum nach. Besiegt sinkt er auf ein Knie, der Schlüssel fällt, und die Schatten der Frauen holen ihn in das Dunkel seiner dritten Tür. */
bewegt('blaubart', {
  geht: 4.2, augenAus: 2.5,
  treff: () => [{ bis: .16, p: B_POSEN.treff1, sq: 1.02 }, { bis: .42, p: B_POSEN.treff2 }],
  stirbt(st, a) {
    zeige(st, a, [{ bis: .30, p: B_POSEN.treff1 }, { bis: .95, p: B_POSEN.sinkt, sq: .94 }, { bis: 9, p: B_POSEN.liegt }]); const [x, y] = a.at(0), S = von(a); S.offen = []; S.schlag = [-9, -9];
    st.after(.30, () => { st.shake(8); staub(st, x, y + 4, { r: 170, al: .5, farbe: [.30, .32, .46] }); }); st.after(.95, () => { sfx.absetzen(); st.shake(5); splitter(st, x - 90, y - 6, y, 6, { stoff: 'blech', k: .5, glut: BLAU[1] }); funken(st, x - 100, y - 8, 14, { pal: STAHL, tempo: [80, 380], winkel: [-2.9, -.3], boden: y }); });
    // Von beiden Seiten kommen sie heran, legen sich über ihn, dann gehen sie mit ihm
    const T = w2s(TUER_X[2]!, TUER_Y), da = 1.25, zu = 2.35, weg = 4.2, dicht = (q: number) => weich(klemm((q - da) / (zu - da))), zug = (q: number) => weich(klemm((q - zu - .35) / (weg - zu - .35))) ** 1.3; tuerZuletzt(st);
    // Er wird, was sie sind: blauer Dunst, den es durch die offene Tür zieht
    const D = T[0] - x, N_ = Math.hypot(D, 200); zerfaellt(st, a, { stoff: 'licht', pal: [[.80, .90, 1], [.22, .38, 1], [.03, .06, .32]], ab: 1.9, dur: 2.0, zieht: [D / N_, -200 / N_], wind: [D * .55, -34], rauch: [.10, .14, .30], hell: 1.6, n: 760 });
    st.run(weg + .2, q => { for (const [i, s] of [[0, -1], [1, 1], [1, -1], [0, 1]].entries()) { const [n, seite] = s as [number, number], v = i > 1 ? .22 : 0, k = dicht(q - v), z = zug(q), sx = x + seite * (i > 1 ? 380 : 270) * (1 - k) + seite * (i > 1 ? 20 : 48) * (.6 + .4 * k), sy = y + (i > 1 ? -16 : 10), p: P2 = [sx + (T[0] - sx) * z, sy + (T[1] - 6 - sy) * z], al = klemm((q - da - v) / .4) * (1 - klemm((z - .82) / .18)); if (al > 0) { bild(st, SCHATTEN + n, p, 8e3 + i, { m: (1.5 - .12 * (i > 1 ? 1 : 0)) * (1 - .32 * z), al: al * .92, flip: seite, rot: -seite * .16 * k * (1 - z) }); if (i < 2) st.r.lights.push({ x: p[0], y: p[1] - 120, r: 340, s: .55 * al, c: [.16, .28, 1] }); } } });
  },
});
/** Die dritte Tür steht am Ende offen, dahinter ist nur Schwarz. */
const tuerZuletzt = (st: Stage): void => { const q = st.world.tueren[2]; if (!q) return; q.riegel = 0; st.run(.9, (_, u) => { q.auf = Math.max(q.auf, weich(u)); q.licht = 0; }, .5); st.after(4.2, () => { st.run(.35, (_, u) => { q.auf = 1 - weich(u); }); st.after(.35, () => { sfx.absetzen(); st.shake(6); }); }); };
/** Ist er zuletzt selbst hinübergegangen? */ let ging = false;
/** Ein einziger Schritt, und er steht vor dem Opfer. Er hebt es an und dreht den Schlüssel in der Luft: Hinter dem Opfer geht ein Türspalt aus Licht auf und fällt mit dem Treffer zu. */
function wuergt(st: Stage, A: Actor, z: Actor, hit: number): void {
  const s = hit / .5, P = B_POSEN, W = bis(A, z, 2.05, -.05), H = z.size > 2.4 ? 1.15 : .95;
  zeige(st, A, takte([{ bis: .06, p: P.heb }, { bis: .15, p: P.schreitet, weg: .55, sicht: .75, rot: -.07, gross: 1.04 }, { bis: .26, p: P.packt, weg: 1, gross: 1.08 }, { bis: .46, p: P.hebtan, weg: 1, gross: 1.08 }, { bis: 1.02, p: P.oeffnet, weg: 1, gross: 1.08 }, { bis: 1.16, p: P.packt, weg: 1, gross: 1.08 }, { bis: 1.26, p: P.schreitet, weg: .45, sicht: .7, gross: 1.04 }, { bis: 1.4, p: P.heb, weg: 0 }], hit), W, .01);
  st.mod(z, 1.0 * s, (_, q, o) => { const k = weich(klemm((q - .22 * s) / (.14 * s))) * (1 - klemm((q - .80 * s) / (.10 * s)) ** 2); o.z += H * k; o.rot += .10 * k; o.tint = [.006, .012, .07, Math.max(o.tint[3], .82 * k * (q < hit ? 1 : 1 - klemm((q - hit) / .3)))]; });
  st.run(hit + .5, q => { const auf = weich(klemm((q - .24 * s) / (.18 * s))) * (1 - klemm((q - hit) / .09)), [x, y] = z.at(z.size * .55), h = 230, br = 46 * auf, by = z.at(0)[1]; if (auf < .02) return; st.r.add.glow(x + 8, y, 190, BLAU[1], .5 * auf, .9); for (const [w, c, k] of [[12, BLAU[1], .5], [5, [.72, .82, 1], .9]] as const) for (const s of [-1, 1]) st.r.lines.seg(K.LINE, x + s * (br * 1.5 + 6), y - h, x + s * (br * 1.5 + 6), y + h * .62, w, 10, [c[0], c[1], c[2]], BLAU[1], BLAU[2], k * auf); kegel(st, x + 8, by - 30, x - 330, by + 60, 60, [.30, .44, 1], 1.4 * auf, .2); st.r.lights.push({ x, y, r: 620, s: 1.0 * auf, c: [.22, .36, 1] }); const p = ort(A, von(A).spitze), v = klemm((q - .4 * s) / .05) * (1 - klemm((q - hit) / .1)); st.r.add.glow(p[0], p[1], 34, BLAU[1], .9 * v); });
  st.after(hit, () => { const [x, y] = z.at(z.size * .55), b = z.at(0)[1]; funken(st, x, y, 34, { pal: STAHL, tempo: [160, 900], winkel: [-3, -.1], boden: b }); st.stoss(.04, x, y); st.shake(10); st.welle(x, y, 560, 12, .45); });
  st.after(.90 * s, () => { const [x, y] = [z.at(0)[0], z.at(0)[1]]; staub(st, x, y, { r: 130, al: .5, farbe: [.30, .34, .52] }); }); st.after(1.4 * s + .02, () => { if (A.dead) return; sfx.absetzen(); const [x, y] = ort(A, [0, 0]); staub(st, x - 18, y + 8, { r: 80, al: .4, farbe: [.30, .32, .46] }); });
}

export const BLAUBART_BILD: Chefbild = {
  hit: .5, abschied: 4.8,
  look: { sprite: 'blaubart', size: 4.1, scale: 1.24, shadow: 92 }, platz: id => id === 'blaubart' ? [7.5, .3] : undefined, intro: INTRO_BLAUBART,
  lade: st => { toeneLaden('blaubart'); return laedt ??= (async () => { const f = new Blaubart3D(); await f.lade(datei('held.glb')); schatten(st); figur = f; st.maler.set('blaubart', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(); },
  aufbau(f) { toeneLaden('blaubart'); blatt = ''; antreten(f.st, 'blaubart'); ging = Math.random() < .5; },
  schlag(f, A, ziel, hit) {
    const st = f.st, P = B_POSEN, nur = st.tempo >= 4 || st.calm; ging = !nur && !ging; sfx.schluessel(hit / st.tempo); if (ging) wuergt(st, A, ziel, hit); else { zeige(st, A, takte([{ bis: .10, p: P.heb }, { bis: .22, p: P.hol, gross: 1.03 }, { bis: .44, p: P.stoss, weg: .10, gross: 1.07 }, { bis: .98, p: P.dreht, weg: .10, gross: 1.07 }, { bis: 1.3, p: P.heb }], hit), bis(A, ziel, 0), .01); schluesselloch(st, A, ziel, hit); }
    st.after(hit, () => { const [x, y] = brust(ziel); bossbild(st, x, y, BLAU[1], 'schloss', 1.57); });
  },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), i = (s.tuer ?? 1) - 1, T = st.world.tueren;
    if (s.was === 'tuerzu') { A.benommen = 0; T.forEach((q, j) => { if (j >= i) q.riegel = s.von ?? 5; q.licht = j <= i ? 1 : .3; }); }
    if (s.was === 'riegel') st.after(vor, () => { const p = riegelAuf(st, i, s.wert!); sfx.riegel(); f.ui.pop([p[0] - 20, p[1] - 26], s.wert ? `noch ${s.wert}` : 'frei', { name: '', icon: '', col: '#a9bcff' }, false); });
    if (s.was === 'tuer') st.after(vor, () => {
      tuerAuf(st, i); sfx.tuer(i + 1, 1.06 / st.tempo + (st.tempo < 2.5 ? .08 : 0)); st.flinch(A, i === 2 ? 1.2 : .8); st.shake(i === 2 ? 12 : 8); st.halt(.08);
      if (i === 2) { S.zorn = st.t + .5; st.after(.5, () => { const [x, y] = A.at(2); st.welle(x, y, 520, 10, .5); st.licht(x, y, 700, [.12, .24, 1], 1.7, .9); for (const d of [-1, 1]) staub(st, x + d * 70, A.at(0)[1], { r: 110, al: .5, zieht: d * 40 }); }); f.ui.banner('Hinter der dritten Tür ist nichts', 'Er verliert die Beherrschung und seinen Schutz.'); }
      else { S.offen[i] = st.t; A.clip = null; A.benommen = st.t + B.blaubart.schutzlos * WAIT; f.ui.banner(`Tür ${ZAHL[i]} ist offen`, 'Eine seiner früheren Frauen steht im Rahmen. Einmal je Kette schlägt sie für dich zu.'); }
    });
    if (s.was === 'schatten') { zuschlagen(st, A, i, vor); }
  },
};
