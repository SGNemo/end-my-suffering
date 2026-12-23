/** Die Zahnfee im Kampf: Ihre Zange packt zu und zeigt das Opfer als Röntgenbild (`roentgen.ts`). Gezogene Karten hängen sichtbar an ihrem Halsband, jeder Zahn daran ist ein Hieb Halt. Figur in `zahnfee3d.ts`. */
import { B, CARDS, STUFEN } from '../../core/data.ts';
import type { CardId } from '../../core/data.ts';
import { WAIT } from '../../core/pace.ts';
import { datei } from '../assets.ts';
import { sfx } from '../audio.ts';
import { HB } from '../gl.ts';
import { CARD_ICONS, icon } from '../icons.ts';
import { INTRO_ZAHNFEE } from '../intro_zahnfee.ts';
import { aufnahme, aufnehmen } from '../roentgen.ts';
import { K } from '../shaders.ts';
import type { Actor, Pal, Pose, Stage } from '../stage.ts';
import { Z_POSEN, Zahnfee3D } from '../zahnfee3d.ts';
import type { Chefbild } from './art.ts';
import { zahn } from './rumpel.ts';

type P2 = [number, number];
const ROSA: Pal = [[1, .86, .98], [1, .12, .82], [.42, .02, .36]], BEIN: Pal = [[1, .98, 1], [.86, .80, .95], [.38, .32, .46]];
/** Farbe ihrer Aura als Matrix, wie ROSA in stage.ts. */ const AURA = [0, 0, .52, 0, 0, .04, 0, 0, .42];
/** Bildplätze: Figur, Zange in Stufen, Karten am Halsband, Röntgenbild. */ const FIGUR = HB.n + 2, ZANGE = HB.n + 20, STUFE = 5, KARTE = HB.n + 26, RBILD = HB.n + 30;
const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (x: number) => x * x * (3 - 2 * x), aus = (x: number) => 1 - (1 - x) ** 3, mix = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** `platz`: welcher Bildplatz welche Karte zeigt. `da`: ab wann sie am Halsband hängt. `ruck`: letzter Ruck am Band. */
interface Stand { karten: { id: CardId; platz: number; da: number }[]; halt: number; ruck: number; wucht: number; hals: P2; maul: P2; fort: boolean }
const stand = new WeakMap<Actor, Stand>(), von = (a: Actor): Stand => { let s = stand.get(a); if (!s) stand.set(a, s = { karten: [], halt: 0, ruck: -9, wucht: 0, hals: [0, -200], maul: [-90, -190], fort: false }); return s; };
const ort = (a: Actor, p: P2): P2 => { const [x, y] = a.at(0); return [x + p[0] * a.scale, y + p[1] * a.scale]; };

// ---------- Karten ----------
const karten = new Map<CardId, HTMLCanvasElement>();
/** Eine Karte als kleines Bild: dunkle Fläche, Rand in der Farbe ihrer Seltenheit, ihre Zeichen. Oberkante in der Mitte des Fußpunkts. */
async function karte(id: CardId): Promise<void> {
  if (karten.has(id)) return; const c = document.createElement('canvas'); c.width = HB.w * 2; c.height = HB.h * 2; const g = c.getContext('2d')!, X = HB.x * 2, Y = HB.y * 2, b = 164, h = 226, [a, z] = CARD_ICONS[id];
  g.fillStyle = '#100c18'; g.strokeStyle = STUFEN[CARDS[id].stufe].farbe; g.lineWidth = 9; g.beginPath(); g.roundRect(X - b / 2, Y + 4, b, h, 16); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.beginPath(); g.roundRect(X - b / 2 + 12, Y + 16, b - 24, h - 24, 9); g.stroke();
  const male = async (n: string, x: number, y: number, s: number) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(icon(n).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ')); await i.decode(); g.drawImage(i, x - s / 2, y - s / 2, s, s); };
  try { if (a) await male(a, X, Y + 56, 62); await male(z, X, Y + (a ? 150 : 117), a ? 108 : 128); } catch { /* ohne Zeichen bleibt die leere Karte */ } karten.set(id, c);
}
const zeigeKarte = (st: Stage, platz: number, p: P2, m: number, rot: number, al: number, z = 1e4): void => { st.r.sprites.push({ atlas: 'hero', f: String(KARTE + platz), x: p[0], y: p[1], z, rot, sq: 1, scale: .5 * m, flip: 1, al, hi: 1, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [1, .12, .82], left: false, ghost: 0 }); };

// ---------- Halsband ----------
/** Verlauf des Halsbands, u von -1 bis 1. Je mehr Karten daran hängen, desto tiefer hängt es durch. */
function band(st: Stage, a: Actor, u: number): P2 { const s = von(a), n = klemm(s.karten.reduce((q, k) => q + klemm((st.t - k.da) / .3), 0) / 3), d = Math.exp(-(st.t - s.ruck) * 4) * s.wucht; return ort(a, [s.hals[0] + u * (46 + 26 * n) + d * 9 * Math.sin((st.t - s.ruck) * 30 + u * 2), s.hals[1] + 14 + (30 + 34 * n) * (1 - u * u) + d * 7 * Math.sin((st.t - s.ruck) * 38)]); }
const STELLE = [0, -.62, .62];
function halsband(st: Stage, a: Actor, sy: number, al: number): void {
  const s = von(a), da = s.karten[0]?.da ?? Infinity; if (st.t < da) return; al *= klemm((st.t - da) / .25); const L = st.r.lines, n = 22; for (let i = 0; i < n; i++) { const p = band(st, a, i / n * 2 - 1), q = band(st, a, (i + 1) / n * 2 - 1); L.seg(K.LINE, p[0], p[1], q[0], q[1], 1.6, 9, ...ROSA, .85 * al); }
  // Je Zahn ein Hieb Halt
  for (let i = 0; i < s.halt; i++) { const u = (i + .5) / B.zahnfee.halt * 1.84 - .92, p = band(st, a, u); zahn(st, p[0], p[1] + 5, 5, BEIN, .5 * al, 0); }
  s.karten.forEach((k, i) => { const h = klemm((st.t - k.da) / .3); if (h <= 0) return; const p = band(st, a, STELLE[i]!); zeigeKarte(st, k.platz, [p[0], p[1] + 9], .86 * a.scale, (st.calm ? 0 : .05 * Math.sin(st.t * 1.7 + i * 2)) + .35 * Math.exp(-(st.t - Math.max(s.ruck, k.da)) * 3) * Math.sin((st.t - Math.max(s.ruck, k.da)) * 11), al * h, sy + 2 + i); });
}

// ---------- Zange ----------
/** Die große Zange schnellt aus ihrer Hand zum Ziel, packt nach `hit` Sekunden, hält kurz und kehrt zurück. */
function zugriff(st: Stage, a: Actor, ziel: () => P2, hit: number, halten: number, zurueck: number, m = 1): void {
  st.run(hit + halten + zurueck, q => {
    const h = ort(a, von(a).maul), z = ziel(), hin = q < hit, k = hin ? aus(klemm(q / (hit * .78))) : 1 - weich(klemm((q - hit - halten) / zurueck)), p = mix(h, z, k), zu = hin ? klemm((q - hit * .62) / (hit * .38)) : 1, al = klemm(q / .06) * (q > hit + halten ? 1 - klemm((q - hit - halten) / zurueck) ** 2 : 1), r = Math.atan2(h[1] - z[1], h[0] - z[0]), zittern = !hin && q < hit + halten && !st.calm ? 1.6 * Math.sin(q * 90) : 0;
    st.r.sprites.push({ atlas: 'hero', f: String(ZANGE + Math.round(zu * (STUFE - 1))), x: p[0] + zittern, y: p[1], z: 1.1e4, rot: r, sq: 1, scale: m * (.6 + .4 * k), flip: 1, al, hi: .9, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [1, .12, .82], left: false, ghost: 0, aura: .3, auraM: AURA });
    st.r.lines.seg(K.LINE, h[0], h[1], p[0] + Math.cos(r) * 60 * m, p[1] + Math.sin(r) * 60 * m, 2.2, 16, ...ROSA, .55 * al); st.r.lights.push({ x: p[0], y: p[1], r: 280, s: .3 * al, c: [1, .16, .78] });
  });
}
/** Das Opfer als Röntgenbild, solange die Zange es hält. */
function durchleuchten(st: Stage, z: Actor, dauer: number): void {
  const b = aufnahme(z === st.hero ? 'held' : z.sprite); if (!b) return; st.r.heroPic(RBILD, b); const alt = z.al; st.dimTo = Math.max(st.dimTo, .7); let fertig = false;
  const ende = () => { if (!fertig) { fertig = true; z.al = alt; st.dimTo = 0; } }; st.after(dauer, ende);
  st.run(dauer, (q, u) => { if (!fertig) z.al = .001; const [x, y] = z.at(0), an = q < .05 && !st.calm ? .7 : 1, al = an * (1 - klemm((u - .82) / .18) * .4), w = st.calm ? 0 : 2.4 * Math.sin(q * 80) * (1 - u); st.r.sprites.push({ atlas: 'hero', f: String(RBILD), x: x + w, y, z: 1.15e4, rot: 0, sq: 1, scale: z.scale, flip: 1, al, hi: .8, wh: 0, die: 0, tint: [0, 0, 0, 0], rim: [.62, .66, 1], left: false, ghost: 0 }); st.r.lights.push({ x, y: y - 90, r: 420, s: .35 * al, c: [.62, .66, 1] }); });
}

// ---------- Figur ----------
let laedt: Promise<void> | null = null, figur: Zahnfee3D | null = null, blatt = -1, augen: P2[] = [];
/** Alle 1/12 Sekunde ein neues Blatt. Im Tod zerfällt sie zu Motten, sie stirbt ja nicht wirklich. */
function male(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, die: number, born: number): void {
  const F = figur; if (!F) return; const t = st.t, c = a.clip, s = von(a), q = c?.n === 'a' ? t - c.t0 : -1, packt = !!c && q >= 0 && q < c.hit + c.hold + c.back * .35, zieht = !!c && q >= 0 && !packt && q < c.hit + c.hold + c.back, zuckt = c?.n === 't' && t - c.t0 < c.hit + c.back, matt = t < a.benommen || !!a.dead;
  const b = Math.floor(t * (packt || zieht ? 24 : 12)) * 8 + (matt ? 1 : packt ? 3 : zieht ? 2 : zuckt ? 4 : 0); if (b !== blatt) {
    blatt = b; const w = Math.sin(t * 1.7), R = Z_POSEN.ruhe, zu = packt && q > c!.hit * .8; F.miene = matt || zuckt ? 'schmerz' : packt || zieht ? 'kalt' : 'mild'; F.zange += ((zu || zieht ? 1 : 0) - F.zange) * .6; F.spannung += ((packt || zieht ? 1 : matt ? -.25 : s.karten.length * .12) - F.spannung) * (packt ? .5 : .25);
    st.r.heroPic(FIGUR, F.male(matt ? Z_POSEN.matt : packt ? Z_POSEN.pack : zieht ? Z_POSEN.zieh : zuckt ? Z_POSEN.zuck : { ...R, cr: [R.cr[0], R.cr[1] + 2 * w, R.cr[2]] as typeof R.cr, kr: [R.kr[0], R.kr[1], R.kr[2] + 4 * Math.sin(t * .7)] as typeof R.kr }, x, y, 1 / 12, t, Math.max(.6, 1.5 * st.r.quality), HB, (t + 1.3) % 5.1 < .09 ? 1 : 0)); augen = F.leuchten().augen; const O = F.orte(); s.maul = O.maul; s.hals = O.hals; }
  if (a.dead && !s.fort) { s.fort = true; motten(st, a); }
  const L: [number, number, number] = [.85, .16, .66], k = (1 - die) * born, m = a.scale, puls = st.calm ? 1 : .9 + .1 * Math.sin(t * 3.1);
  if (!a.dead && !matt) for (const [u, v] of augen) { st.r.add.glow(x + u * m, y + v * m, 11, [1, .10, .82], .6 * puls, .45); st.r.add.glow(x + u * m, y + v * m, 3.2, [1, .80, .98], 1.4 * puls, .7); }
  st.r.lights.push({ x, y: y - 130, r: 430, s: .42 * k, c: L }); st.r.add.glow(x, y + 4, 170, L, .13 * k, .16);
  st.r.sprites.push({ atlas: 'hero', f: String(FIGUR), x, y, z: sy, rot: a.dead ? 0 : o.rot, sq: o.sq, scale: m, flip: 1, al: a.al * born, hi: Math.max(o.hi, .55), wh: o.wh, die, tint: o.tint, rim: L, left: false, ghost: 0, aura: a.dead ? 0 : matt ? .2 : .55 + .1 * s.karten.length + (st.calm ? 0 : .05 * Math.sin(t * 3)), auraM: AURA });
  if (!a.dead) halsband(st, a, sy, born);
}
/** Motten steigen auf, wo sie stand. */
function motten(st: Stage, a: Actor): void {
  const [x, y] = a.at(0), M = Array.from({ length: st.calm ? 10 : 26 }, (_, i) => { const z = (k: number) => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1; return { x: x + (z(1) - .5) * 130, y: y - 20 - z(2) * 230, vx: (z(3) - .5) * 150, vy: -70 - 120 * z(4), d: z(5) * .7, f: 15 + 9 * z(6), s: 6 + 7 * z(7) }; });
  st.run(2.6, q => { for (const n of M) { const k = (q - n.d) / 1.8; if (k <= 0 || k >= 1) continue; const px = n.x + n.vx * k + 16 * Math.sin(q * 4 + n.f), py = n.y + n.vy * k * 1.4, w = .25 + .75 * Math.abs(Math.sin(q * n.f)), A = .8 * Math.min(1, k * 6, (1 - k) * 3); for (const s of [-1, 1]) { st.r.lines.seg(K.LINE, px, py, px + s * n.s * w, py - n.s * .8, 3.2, 7, ...ROSA, A); st.r.lines.seg(K.LINE, px, py, px + s * n.s * .7 * w, py + n.s * .5, 2.2, 5, ...BEIN, A * .6); } } });
}

/** Maßstab der Zange, damit sie das Opfer ganz umfasst. */
const griff = (z: Actor): number => klemm(z.size * z.scale * .5, .7, 1.7);
const brust = (z: Actor): P2 => z.at(z.size * .5);
export const FEE_BILD: Chefbild = {
  look: { sprite: 'zahnfee', size: 3.5, scale: 1.12, shadow: 70 }, platz: id => id === 'zahnfee' ? [9.2, .4] : undefined, intro: INTRO_ZAHNFEE,
  lade: st => laedt ??= (async () => { const f = new Zahnfee3D(); await f.lade(datei('held.glb')); f.zangenbilder(STUFE, 1.25, HB, (i, c) => st.r.heroPic(ZANGE + i, c)); figur = f; st.maler.set('zahnfee', (a, x, y, sy, o, die, born) => male(st, a, x, y, sy, o, die, born)); })(),
  aufbau(f) { blatt = -1; void aufnehmen(f.st, f.c.troops.map(t => t.id)); for (const c of f.c.cards) void karte(c); },
  schlag(f, A, ziel, hit) { const st = f.st; st.act(A, hit, .45, .40); sfx.zange(hit); zugriff(st, A, () => brust(ziel), hit, .40, .30, griff(ziel)); st.after(hit, () => { durchleuchten(st, ziel, .44); const [x, y] = brust(ziel); st.sparks(x, y, 14, BEIN, { sp: [140, 620] }); }); },
  schritt(f, s, A, vor) {
    const st = f.st, S = von(A), K_ = s.karten ?? [];
    if (s.was === 'zange') {
      const id = K_.at(-1)!, platz = [0, 1, 2].find(p => !S.karten.some(k => k.platz === p)) ?? 0, halt = .56, zur = .44, z = () => brust(st.hero); st.act(A, vor, .55, halt); sfx.zange(vor); zugriff(st, A, z, vor, halt, zur, griff(st.hero)); const da = st.t + vor + halt + zur; S.karten.push({ id, platz, da });
      st.after(vor, () => {
        const c = karten.get(id); if (c) st.r.heroPic(KARTE + platz, c); durchleuchten(st, st.hero, halt - .08); const p = z(); st.sparks(p[0], p[1], 20, ROSA, { sp: [140, 700] }); st.shake(7);
        // Die Karte kommt aus der Brust und wird zum Halsband gezogen
        st.run(halt + zur, q => { const k = weich(klemm((q - halt) / zur)), e = band(st, A, STELLE[S.karten.findIndex(k => k.platz === platz)] ?? 0), a = z(), g = klemm((q - halt + .16) / .2), v = mix([a[0], a[1] - 62], [e[0], e[1] + 9], k); zeigeKarte(st, platz, [v[0], v[1] - 60 * Math.sin(k * Math.PI)], (1.5 - .54 * k) * aus(g), .12 * Math.sin(q * 9) * (1 - k), g, 1.2e4); st.r.add.glow(v[0], v[1] + 34, 80, ROSA[1], .35 * g); });
      });
      st.after(vor + halt + zur, () => { S.halt = s.wert!; S.ruck = st.t; S.wucht = .8; sfx.halsband(); });
      f.ui.banner(`„${CARDS[id].name}“ ist weg`, S.karten.length > 1 ? `${S.karten.length} Karten hängen an ihrem Halsband.` : 'Sie hängt am Halsband. Deine Hiebe reißen es ab, Klicks am stärksten.');
    }
    if (s.was === 'locker') st.after(vor, () => {
      const alt = S.halt, w = s.krit ? 2.2 : 1; for (let i = s.wert!; i < alt; i++) { const p = band(st, A, (i + .5) / B.zahnfee.halt * 1.84 - .92), d = 40 + 50 * ((i * .618) % 1); st.run(.7, (q, u) => zahn(st, p[0] + d * u * w, p[1] - 90 * q * w + 620 * q * q, 6.5, BEIN, 1 - u, 9 * q)); }
      S.halt = s.wert!; S.ruck = st.t; S.wucht = w; sfx.locker(!!s.krit); if (s.krit) { const p = band(st, A, 0); st.sparks(p[0], p[1], 16, ROSA, { sp: [120, 560] }); }
    });
    if (s.was === 'perlen') st.after(vor, () => {
      const alt = S.karten.map((k, i) => ({ ...k, von: band(st, A, STELLE[i]!) })), p = band(st, A, 0); S.karten = []; S.halt = 0; A.benommen = st.t + B.zahnfee.baff * WAIT; A.clip = null;
      if (st.darfBlitzen()) st.flash(p[0], p[1], 240, ROSA[1], 1.3, .34, 1.6); st.halt(.10); st.stoss(.035, p[0], p[1]); st.welle(p[0], p[1], 460, 9, .45); st.sparks(p[0], p[1], 34, ROSA, { sp: [180, 1000] }); st.flinch(A, 1.6); st.shake(10); sfx.perlen();
      for (let i = 0; i < 12; i++) { const a = -2.9 + i * .235, v = 260 + 170 * ((i * .618) % 1); st.run(1, (q, u) => zahn(st, p[0] + Math.cos(a) * v * q, p[1] + Math.sin(a) * v * q + 520 * q * q, 7, BEIN, 1 - u, 8 * q + i)); }
      alt.forEach((k, i) => st.run(.62 + .08 * i, (_, u) => { const w = weich(u), z = brust(st.hero), v = mix([k.von[0], k.von[1] + 9], [z[0], z[1] - 30], w); zeigeKarte(st, k.platz, [v[0], v[1] - (110 + 40 * i) * Math.sin(u * Math.PI)], (1 + .5 * Math.sin(u * Math.PI)) * (u > .85 ? (1 - u) / .15 : 1), -6.28 * w * (i % 2 ? 1 : -1), 1, 1.2e4); st.r.add.glow(v[0], v[1], 70, ROSA[1], .4 * (1 - u)); }));
      f.ui.banner('Das Halsband reißt', `${s.wert === 1 ? 'Deine Karte ist' : `${s.wert} Karten sind`} zurück und ${s.wert === 1 ? 'zündet' : 'zünden'} sofort. Sie ist verdutzt, jetzt trifft alles härter.`);
    });
  },
};
