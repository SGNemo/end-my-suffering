/**
 * Klangwerkstatt: berechnet alle Kampfgeräusche als Wellenform, ganz ohne Aufnahmen oder fremde Dateien.
 * Läuft auch in Node (tools/klang.ts schreibt daraus WAV-Dateien zum Anhören und Messen).
 */
export const SR = 44100;
const TAU = Math.PI * 2;
type Env = (t: number) => number;
let seed = 1; const r01 = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, rr = (a: number, b: number) => a + (b - a) * r01();
const klemm = (x: number, a = 0, b = 1) => x < a ? a : x > b ? b : x;

/** Ein Klang im Entstehen: Schichten werden aufaddiert. */
class Spur {
  a: Float32Array; constructor(s: number) { this.a = new Float32Array(Math.ceil(s * SR)); }
  /** Gefiltertes Rauschen. f: Frequenz über die Zeit, q: Schärfe, art: tief | band | hoch */
  rausch(t0: number, d: number, g: Env, f: Env, q: number, art: 'tief' | 'band' | 'hoch', farbe = 0): this {
    let lo = 0, ba = 0, br = 0; const n0 = Math.floor(t0 * SR), n = Math.min(this.a.length - n0, Math.floor(d * SR)); for (let i = 0; i < n; i++) {
      const t = i / SR; let x = r01() * 2 - 1; if (farbe) { br = br * (1 - .02 * farbe) + x * .16; x = br; } const w = 2 * Math.sin(Math.PI * Math.min(.24, f(t) / SR)), k = 1 / q;
      lo += w * ba; const hi = x - lo - k * ba; ba += w * hi; this.a[n0 + i]! += (art === 'tief' ? lo : art === 'band' ? ba * k : hi) * g(t) * Math.min(1, (n - i) / 300);
    } return this;
  }
  /** Ton mit gleitender Höhe und Obertönen durch Übersteuern. */
  ton(t0: number, d: number, g: Env, f: Env, zerr = 0): this { let ph = 0; const n0 = Math.floor(t0 * SR), n = Math.min(this.a.length - n0, Math.floor(d * SR)); for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * f(t) / SR; let x = Math.sin(ph); if (zerr) x = Math.tanh(x * (1 + zerr)) / Math.tanh(1 + zerr); this.a[n0 + i]! += x * g(t) * Math.min(1, (n - i) / 300); } return this; }
  /** Schwingende Körper (Metall, Glas, Holz, Glocke): Teiltöne [Hz, Lautstärke, Abklingzeit]. */
  koerper(t0: number, teile: readonly (readonly [number, number, number])[], an = .0006): this { const n0 = Math.floor(t0 * SR); for (const [f, g, d] of teile) { if (f > SR * .45) continue; const n = Math.min(this.a.length - n0, Math.floor(d * 5 * SR)), k = Math.exp(-1 / (d * SR)), w = TAU * f / SR, c = 2 * Math.cos(w) * k, k2 = k * k, p = rr(0, TAU); let y1 = Math.sin(p - w) / k, y2 = Math.sin(p - 2 * w) / k2; for (let i = 0; i < n; i++) { const y = c * y1 - k2 * y2; y2 = y1; y1 = y; this.a[n0 + i]! += y * g * Math.min(1, i / SR / an); } } return this; }
  /** Luftblase in Flüssigkeit: kurzer Ton, der nach oben zieht. */
  blase(t0: number, f: number, g: number, d: number, zug = 1.7): this { return this.ton(t0, d * 5, t => g * Math.exp(-t / d) * Math.min(1, t / .0015), t => f * (1 + (zug - 1) * klemm(t / (d * 3)))); }
  /** Viele winzige Knackser: Glut, Funken, Tropfen. */
  knister(t0: number, d: number, n: number, g: Env, f0: number, f1: number, q = 2.5): this { for (let i = 0; i < n; i++) { const t = t0 + d * r01() ** 1.35, f = f0 * (f1 / f0) ** r01(), l = rr(.0012, .007), v = g(t - t0) * rr(.25, 1) ** 2; this.rausch(t, l * 5, u => v * Math.exp(-u / l), () => f, q, 'band'); } return this; }
  /** Metallisches Schleifen: Kammfilter mit wandernder Länge. */
  kamm(f: Env, rueck: number, nass: number, t0 = 0): this { const b = new Float32Array(4096); let w = 0; for (let i = Math.floor(t0 * SR); i < this.a.length; i++) { const d = SR / f(i / SR), p = (w - d + 8192) % 4096, k = Math.floor(p), y = b[k]! + (b[(k + 1) & 4095]! - b[k]!) * (p - k), x = this.a[i]!; b[w] = x + y * rueck; w = (w + 1) & 4095; this.a[i] = x * (1 - nass) + y * nass; } return this; }
  mal(g: Env): this { for (let i = 0; i < this.a.length; i++) this.a[i]! *= g(i / SR); return this; }
  zerr(k: number): this { for (let i = 0; i < this.a.length; i++) this.a[i] = Math.tanh(this.a[i]! * k) / Math.tanh(k); return this; }
  tief(f: Env): this { let y = 0, z = 0; for (let i = 0; i < this.a.length; i++) { const k = 1 - Math.exp(-TAU * f(i / SR) / SR); y += k * (this.a[i]! - y); z += k * (y - z); this.a[i] = z; } return this; }
  dazu(o: Spur, g = 1, t0 = 0): this { const n0 = Math.floor(t0 * SR); for (let i = 0; i < o.a.length && i + n0 < this.a.length; i++) this.a[i + n0]! += o.a[i]! * g; return this; }
  /** Gleichanteil raus, auf Spitze bringen, Ende weich ausblenden. */
  fertig(spitze: number): Float32Array { let x1 = 0, y1 = 0, m = 0; const n = this.a.length, aus = Math.min(n, Math.floor(.04 * SR)); for (let i = 0; i < n; i++) { const x = this.a[i]!, y = x - x1 + .9975 * y1; x1 = x; y1 = y; this.a[i] = y * Math.min(1, (n - i) / aus); m = Math.max(m, Math.abs(this.a[i]!)); } if (m) for (let i = 0; i < n; i++) this.a[i]! *= spitze / m; return this.a; }
}
const ab = (g: number, d: number, an = .001): Env => t => g * Math.min(1, t / an) * Math.exp(-t / d);
const glocke = (g: number, mitte: number, breite: number): Env => t => g * Math.exp(-(((t - mitte) / breite) ** 2));
const gleit = (a: number, b: number, d: number): Env => t => a * (b / a) ** klemm(t / d);
/** Zufällig wogende Lautstärke, für Donner und Flammen. */
const wogen = (hz: number, tiefe: number): Env => { const v = Array.from({ length: 80 }, () => r01()); return t => { const x = t * hz, i = Math.floor(x) % 79, k = x - Math.floor(x), s = k * k * (3 - 2 * k); return 1 - tiefe + tiefe * (v[i]! + (v[i + 1]! - v[i]!) * s); }; };

// ---------- Bausteine ----------
/** Klingensirren: viele hohe, leicht verstimmte Teiltöne, die nach oben anziehen. */
function klinge(lang: number, hoch = 1): Spur {
  const s = new Spur(lang * 4 + .1); const f = [2310, 3170, 3890, 4720, 5630, 6480, 7710, 9020, 10900]; s.koerper(.002, f.flatMap((x, i) => { const y = x * hoch * rr(.985, 1.015), g = .13 / (1 + i * .16), d = lang * rr(.55, 1) / (1 + i * .16); return [[y, g, d], [y * 1.0035, g * .8, d * .9]] as const; }), .004);
  const z = new Spur(lang * 1.6 + .1).rausch(0, lang * 1.6, t => .85 * Math.min(1, t / .006) * Math.exp(-t / (lang * .42)), gleit(3100 * hoch, 6800 * hoch, lang), 1.3, 'band').kamm(t => (780 + 900 * klemm(t / lang)) * hoch, .82, .72); return s.dazu(z, .9);
}
/** Dumpfer Körper eines schweren Schlags. */
const wumms = (f0: number, f1: number, d: number, g = 1) => new Spur(d * 5).ton(0, d * 5, ab(g, d, .002), gleit(f0, f1, d * 1.4), 1.4).rausch(0, d * 2, ab(g * .8, d * .35), gleit(700, 90, d), .8, 'tief');
/** Nasses Reißen: schmatzende Formanten, dazu Spritzer. */
function nass(g: number, n: number, d: number): Spur {
  const s = new Spur(d + .35); for (let i = 0; i < n; i++) { const t = d * (i / n) ** 1.25 + rr(0, .012), f = rr(260, 900), auf = r01() < .55, l = rr(.018, .05); s.rausch(t, l * 4, u => g * rr(.75, 1) * Math.min(1, u / .004) * Math.exp(-u / l), gleit(auf ? f : f * 2.1, auf ? f * 2.3 : f, l * 2.4), 3.6, 'band', .5); }
  s.rausch(0, d, t => g * .5 * Math.min(1, t / .003) * Math.exp(-t / (d * .3)), gleit(1500, 420, d), 1.1, 'tief'); return s;
}
const tropfen = (s: Spur, t0: number, d: number, n: number, g: number) => { for (let i = 0; i < n; i++) { const t = t0 + d * r01(); s.blase(t, rr(620, 1700), g * rr(.3, 1), rr(.006, .016), rr(1.3, 2.1)); s.rausch(t, .02, ab(g * .5, .003), () => rr(2500, 6000), 1.4, 'band'); } return s; };

// ---------- Die Klänge ----------
type Bau = () => Float32Array;
export const KLANG: Record<string, { n: number; bau: Bau }> = {
  schwung: { n: 3, bau: () => new Spur(.34).rausch(0, .34, glocke(1, rr(.15, .18), .062), t => 420 + 2300 * Math.exp(-(((t - .17) / .07) ** 2)), 1.5, 'band').rausch(0, .34, glocke(.28, .19, .04), t => 3200 + 3600 * klemm(t / .3), 1.2, 'band').rausch(0, .34, glocke(.5, .16, .07), () => 210, .9, 'tief').fertig(.34) },
  // Anime-Schnitt: Anriss, Sirren, Reißen, dumpfer Körper
  hieb: { n: 4, bau: () => { const s = new Spur(1.1), h = rr(.94, 1.08); s.rausch(0, .02, ab(1.3, .0035, .0003), () => 6500, .8, 'hoch'); s.rausch(.004, .12, t => 1.7 * Math.exp(-t / .024) * (.55 + .45 * Math.sign(Math.sin(t * TAU * (190 - 700 * t)))), gleit(6800, 1500, .08), 1.2, 'band'); s.dazu(klinge(.22, h), 1.25, .005).dazu(wumms(165 * h, 62, .06), .55, .010).dazu(nass(.55, 5, .12), .9, .020); return s.zerr(1.6).fertig(.82); } },
  krit: { n: 2, bau: () => { const s = new Spur(1.9), h = rr(.96, 1.05); for (const [t, g, k] of [[0, .75, 1.12], [.062, .65, 1.3], [.13, 1, .94]] as const) { s.rausch(t, .02, ab(1.2 * g, .0035, .0003), () => 7000, .8, 'hoch').rausch(t + .003, .1, ab(1.6 * g, .026), gleit(7400, 1700, .08), 1.2, 'band').dazu(klinge(t > .1 ? .42 : .15, h * k), 1.3 * g, t + .004); } s.dazu(wumms(150, 48, .11), .75, .135).dazu(nass(.6, 7, .18), .8, .15); return s.zerr(1.7).fertig(.92); } },
  biss: { n: 3, bau: () => { const s = new Spur(.42); for (const t of [0, .030]) s.koerper(t, [[rr(900, 1150), .5, .006], [rr(1700, 2100), .4, .004], [rr(3000, 3600), .25, .003]]).rausch(t, .03, ab(.8, .005), () => 2600, 1, 'band'); return s.dazu(nass(.6, 5, .12), .9, .02).dazu(wumms(170, 80, .035), .35, .005).zerr(1.3).fertig(.52); } },
  // Schwerer, dumpfer Donner: kurzer Riss, dann tiefer Druck und Grollen
  blitz: { n: 3, bau: () => { const s = new Spur(2.6), w = wogen(8.5, .75), v = wogen(3.2, .5); for (let i = 0; i < 9; i++) { const t = i ? rr(.002, .045) : 0; s.rausch(t, .05, ab(i ? rr(.35, .8) : 1.25, rr(.004, .012), .0004), gleit(3600, 700, .03), .7, 'tief'); }
    s.ton(.004, .9, ab(.85, .17, .003), gleit(96, 34, .30), 2.6); s.rausch(.004, 1.0, ab(2.9, .15, .002), gleit(900, 150, .35), .8, 'tief', .6); s.rausch(.05, 2.5, t => 2.6 * Math.min(1, t / .06) * Math.exp(-t / .58) * w(t) * v(t), gleit(420, 125, 1.5), .8, 'tief', .8); s.knister(.01, .32, 26, ab(.5, .16), 1200, 4200); s.rausch(0, .16, t => .35 * Math.exp(-t / .05) * (Math.sin(t * TAU * 104) > .2 ? 1 : .15), () => 2100, 1.6, 'band'); return s.zerr(2.1).tief(t => 5200 * Math.exp(-t / .35) + 420).fertig(.97); } },
  // Knisternder Kettenblitz
  arc: { n: 3, bau: () => { const s = new Spur(.7), f = rr(96, 118), w = wogen(46, .85); s.rausch(0, .42, t => 1.1 * Math.min(1, t / .002) * Math.exp(-t / .11) * w(t) * 1.7 * (.35 + .65 * Math.abs(Math.sin(t * TAU * f))), gleit(5200, 2100, .3), 1.1, 'band'); s.ton(0, .4, t => .35 * Math.exp(-t / .09) * w(t), t => f * 4 * (1 + .5 * Math.sin(t * TAU * f * 1.5)), 3); s.knister(.03, .5, 30, ab(.8, .2), 2200, 7800, 2); s.dazu(wumms(190, 70, .045), .45); return s.zerr(2).fertig(.56); } },
  blut: { n: 4, bau: () => tropfen(new Spur(.62).dazu(nass(.9, 6, .15), 1).rausch(.01, .22, t => .32 * Math.exp(-t / .06) * (.4 + .6 * r01()), gleit(5200, 2600, .2), .9, 'band'), .08, .32, 5, .085).fertig(.5) },
  blutTakt: { n: 4, bau: () => tropfen(new Spur(.40).dazu(nass(.9, 3, .08), 1), .03, .22, 4, .13).fertig(.34) },
  platzen: { n: 2, bau: () => { const s = new Spur(1.5).dazu(wumms(135, 46, .11), .8).dazu(nass(1.3, 13, .34), 1.5, .004).dazu(nass(.7, 7, .2), .8, .10); s.rausch(0, .4, t => .8 * Math.exp(-t / .09) * (.35 + .65 * r01()), gleit(4600, 1300, .3), .8, 'band'); return tropfen(s, .16, .85, 24, .11).zerr(1.4).fertig(.9); } },
  // Gift: dickflüssiges Blubbern und Zischen; der Takt tickt wie eine Uhr
  gift: { n: 3, bau: () => { const s = new Spur(.95); let t = .0; for (let i = 0; i < 12; i++) { s.blase(t, rr(210, 720) * (1 + i * .05), rr(.35, .9), rr(.014, .036), rr(1.5, 2.4)); t += rr(.02, .085); } s.rausch(.02, .8, t => .16 * Math.min(1, t / .05) * Math.exp(-t / .25) * (.3 + .7 * r01()), () => 6200, .9, 'band'); return s.dazu(nass(.4, 3, .07), .6).fertig(.5); } },
  giftTakt: { n: 3, bau: () => { const s = new Spur(.75), h = rr(.97, 1.03), tick = (t: number, g: number, k: number) => s.koerper(t, [[1650 * h * k, .7 * g, .009], [2740 * h * k, .5 * g, .006], [4380 * h * k, .35 * g, .004], [760 * h * k, .4 * g, .012]]).rausch(t, .01, ab(.6 * g, .0015), () => 5200, 1, 'band'); tick(0, 1, 1); tick(.135, .72, .84); for (let i = 0; i < 4; i++) s.blase(rr(.03, .34), rr(300, 900), rr(.12, .28), rr(.012, .026), 1.9); s.rausch(.01, .6, t => .20 * Math.exp(-t / .16) * (.2 + .8 * r01() ** 2), gleit(7000, 4300, .4), .9, 'band'); return s.fertig(.42); } },
  seuche: { n: 2, bau: () => { const s = new Spur(1.7).dazu(wumms(120, 44, .14), .8).dazu(nass(1.1, 9, .28), 1.2); for (let i = 0; i < 26; i++) s.blase(.05 + 1.1 * r01() ** 1.3, rr(140, 620), rr(.25, .7), rr(.018, .05), rr(1.5, 2.3)); s.rausch(.02, 1.5, t => .55 * Math.min(1, t / .08) * Math.exp(-t / .42) * (.4 + .6 * r01()), gleit(3400, 900, 1.1), .8, 'band'); return s.zerr(1.4).fertig(.84); } },
  // Feuer: Auflodern, Knistern, Explosion
  feuer: { n: 3, bau: () => { const s = new Spur(1.15), w = wogen(19, .6); s.rausch(0, 1, t => 1.5 * Math.min(1, t / .055) * Math.exp(-Math.max(0, t - .06) / .19) * w(t), t => 380 + 2100 * Math.exp(-(((t - .10) / .11) ** 2)), .9, 'tief', .3); s.rausch(0, .6, t => 1.0 * Math.min(1, t / .04) * Math.exp(-t / .13) * w(t), gleit(1800, 4600, .2), .9, 'band'); s.knister(.05, .95, 34, ab(1.6, .40), 1100, 5200, 2.2).ton(0, .5, ab(.2, .11, .02), gleit(95, 48, .3), 1); return s.zerr(1.2).fertig(.6); } },
  feuerTakt: { n: 3, bau: () => { const s = new Spur(.6), w = wogen(23, .7); s.rausch(0, .45, t => .9 * Math.min(1, t / .025) * Math.exp(-t / .09) * w(t), gleit(1500, 380, .3), .9, 'tief', .2); return s.knister(0, .5, 20, ab(2.2, .19), 1300, 5600, 2.4).rausch(0, .4, t => .5 * Math.min(1, t / .02) * Math.exp(-t / .08), gleit(2600, 1500, .3), .9, 'band').fertig(.4); } },
  // Fusionen: tiefer Schlag, darüber der gemischte Charakter beider Elemente
  rotblitz: { n: 2, bau: () => { const s = new Spur(2.6), w = wogen(11, .6); for (let i = 0; i < 6; i++) s.rausch(i ? rr(.004, .06) : 0, .06, ab(i ? .7 : 1.6, rr(.005, .014), .0004), gleit(4200, 700, .03), .7, 'tief'); s.ton(.002, 1.3, ab(1.1, .26, .003), gleit(92, 29, .5), 2.8).rausch(.004, 1.2, ab(2.3, .22, .004), gleit(2300, 180, .5), .8, 'tief', .3); s.rausch(.07, 2.2, t => 1.7 * Math.min(1, t / .10) * Math.exp(-t / .55) * w(t), gleit(1500, 320, 1.2), .8, 'tief', .3); return s.knister(.10, 1.6, 70, ab(1.2, .55), 900, 5200, 2.4).zerr(2).fertig(.97); } },
  pestblitz: { n: 2, bau: () => { const s = new Spur(2.2); for (let i = 0; i < 6; i++) s.rausch(i ? rr(.004, .06) : 0, .06, ab(i ? .6 : 1.4, rr(.005, .013), .0004), gleit(3400, 600, .03), .7, 'tief'); s.ton(.002, 1.2, ab(1, .24, .003), t => 74 * Math.exp(-t * 1.6) + 30 + 5 * Math.sin(t * 34), 2.4).rausch(.05, 1.6, t => .8 * Math.min(1, t / .06) * Math.exp(-t / .4) * (.3 + .7 * r01()), gleit(5200, 1400, 1), 1.1, 'band'); for (let i = 0; i < 20; i++) s.blase(.08 + 1.1 * r01() ** 1.4, rr(150, 620), rr(.4, 1), rr(.02, .05), rr(1.5, 2.6)); return s.zerr(1.8).fertig(.92); } },
  machthieb: { n: 2, bau: () => { const s = new Spur(1.9), h = rr(.95, 1.05); s.rausch(0, .025, ab(1.5, .004, .0003), () => 7000, .8, 'hoch').rausch(.003, .16, ab(1.9, .03, .001), gleit(7600, 1200, .1), 1.3, 'band'); s.dazu(klinge(.4, h * .86), 1.2, .004).dazu(klinge(.3, h * 1.31), .6, .03); return s.ton(.004, 1.4, ab(1.2, .28, .003), gleit(120, 31, .4), 2.4).rausch(.01, .9, ab(1.5, .16, .003), gleit(1700, 160, .4), .8, 'tief', .3).zerr(1.9).fertig(.95); } },
  feuerstoss: { n: 2, bau: () => { const s = new Spur(2.5), w = wogen(13, .55); s.rausch(0, .05, ab(1.5, .009, .0004), gleit(5200, 900, .03), .7, 'tief'); s.ton(.002, 1.1, ab(.9, .19, .003), gleit(110, 34, .38), 2.6); s.rausch(.002, 1.1, ab(2.7, .19, .003), gleit(2600, 260, .5), .8, 'tief', .3); s.rausch(.06, 2.3, t => 1.9 * Math.min(1, t / .07) * Math.exp(-t / .50) * w(t), gleit(1100, 260, 1.4), .8, 'tief', .3); s.knister(.12, 1.7, 60, ab(1.3, .6), 700, 4600, 2.2); return s.zerr(2.2).fertig(.97); } },
  scherben: { n: 3, bau: () => { const s = new Spur(1.2).rausch(0, .06, ab(1, .008, .0004), () => 5200, .8, 'hoch').dazu(wumms(180, 70, .05), .5); for (let i = 0; i < 22; i++) { const f = rr(2100, 8800), t = .22 * r01() ** 1.6 + (i > 14 ? rr(.1, .5) : 0); s.koerper(t, [[f, .22, rr(.02, .09)], [f * rr(1.4, 1.8), .14, rr(.01, .05)]]); } return s.fertig(.55); } },
  schild: { n: 2, bau: () => { const s = new Spur(1.0), f = 294; s.koerper(0, [[f, .5, .22], [f * 1.5, .36, .19], [f * 2.01, .3, .16], [f * 3.02, .16, .10], [f * 5.4, .10, .05]], .012); s.rausch(0, .7, t => .4 * Math.min(1, t / .05) * Math.exp(-t / .14), gleit(700, 3400, .3), 2.2, 'band'); return s.dazu(wumms(130, 75, .05), .3).fertig(.42); } },
  autsch: { n: 3, bau: () => { const s = new Spur(.5).dazu(wumms(rr(160, 190), 72, .055), .8).rausch(0, .1, ab(.9, .02), gleit(2400, 420, .06), .8, 'tief').koerper(.002, [[rr(410, 480), .25, .03], [rr(690, 760), .16, .02]]); return s.zerr(1.6).fertig(.6); } },
  tod: { n: 3, bau: () => { const s = new Spur(1.1), w = wogen(24, .7); s.rausch(0, 1.0, t => Math.min(1, t / .10) * Math.exp(-t / .26) * w(t), gleit(2600, 420, .8), 1.5, 'band'); s.knister(.05, .8, 26, ab(.6, .3), 1800, 6500, 2).ton(0, .6, ab(.18, .15, .02), gleit(210, 58, .5), 1); return s.fertig(.32); } },
  strahl: { n: 1, bau: () => { const s = new Spur(1.0); for (const [k, g] of [[1, .4], [1.5, .3], [2, .25], [3.01, .15]] as const) s.ton(0, .9, t => g * Math.min(1, t / .02) * Math.exp(-t / .20), t => 520 * k * (1 + .35 * klemm(t / .10)) * (1 + .006 * Math.sin(t * TAU * 11)), .6); s.rausch(0, .5, t => .5 * Math.min(1, t / .03) * Math.exp(-t / .10), gleit(1400, 6200, .15), 1.6, 'band'); return s.dazu(wumms(130, 50, .10), .7, .08).fertig(.5); } },
  heil: { n: 1, bau: () => { const s = new Spur(1.4); for (const [f, g, t] of [[523, .4, 0], [784, .34, .07], [1047, .22, .14], [1568, .10, .20]] as const) s.ton(t, 1.1, u => g * Math.min(1, u / .05) * Math.exp(-u / .26), u => f * (1 + .004 * Math.sin(u * TAU * 5.5))); return s.rausch(0, .8, t => .10 * Math.min(1, t / .12) * Math.exp(-t / .2), gleit(2200, 5200, .5), 2, 'band').fertig(.34); } },
  // Leiser Glasklang, dessen Tonhöhe mit der Kette steigt
  /** Ein langer Flötenton (d2): weicher Anstoß mit Atem, Schweben kommt erst nach einem Moment dazu. */
  floete: { n: 1, bau: () => { const f = (t: number) => 587 * (1 - .012 * Math.exp(-t / .03)) * (1 + .0045 * klemm((t - .35) / .5) * Math.sin(TAU * 5.1 * t)), g = (k: number, d: number) => (t: number) => k * Math.min(1, t / .05) * (t < 1.0 ? 1 - .12 * t : .88 * Math.exp(-(t - 1.0) / d));
    return new Spur(2.2).ton(0, 2.2, g(.5, .30), f).ton(0, 2.2, g(.17, .22), t => 2 * f(t)).ton(0, 2.2, g(.07, .16), t => 3 * f(t)).ton(0, 2.2, g(.02, .12), t => 4 * f(t)).rausch(0, .14, t => .22 * Math.exp(-t / .04), () => 2300, 1.2, 'band').rausch(0, 2.0, g(.05, .2), () => 1200, 1.4, 'band').fertig(.5); } },
  glied: { n: 1, bau: () => new Spur(1.1).koerper(0, [[587, .5, .16], [1176, .26, .10], [1768, .12, .06], [3230, .10, .03]], .003).fertig(.4) },
  glocke: { n: 1, bau: () => { const f = 98, s = new Spur(5).koerper(0, [[f * .5, .5, 1.5], [f, .55, 1.2], [f * 1.003, .4, 1.1], [f * 1.19, .42, .85], [f * 1.5, .22, .65], [f * 2, .4, .7], [f * 2.006, .3, .65], [f * 2.51, .2, .42], [f * 2.66, .16, .4], [f * 3.01, .2, .33], [f * 4.17, .15, .2], [f * 5.43, .11, .12], [f * 6.8, .08, .08], [f * 8.2, .06, .05]], .002); return s.rausch(0, .05, ab(.5, .008), () => 1700, .9, 'band').fertig(.8); } },
  // Der Lahme Wolf: tiefes Knurren (rauer Ton, den die Kehle zerhackt), Heulen, reißende Naht, Lecken
  knurren: { n: 2, bau: () => { const s = new Spur(2), g = rr(23, 26), h = rr(.95, 1.05), huelle = (t: number) => Math.min(1, t / .10) * (1 - klemm((t - .85) / .75)) ** 1.4, kehle = (t: number) => .28 + .72 * Math.abs(Math.sin(Math.PI * t * (g + 3 * Math.sin(t * 3)))) ** 1.6;
    s.ton(0, 1.7, t => .75 * huelle(t) * kehle(t), t => h * (58 + 7 * Math.sin(t * 2.4)), 4.5).ton(0, 1.7, t => .34 * huelle(t) * kehle(t + .01), t => h * (117 + 13 * Math.sin(t * 2.4)), 6); s.rausch(0, 1.7, t => 1.5 * huelle(t) * kehle(t), t => 330 + 120 * Math.sin(t * 2.4), 2.2, 'band', .5).rausch(0, 1.7, t => .5 * huelle(t) * kehle(t), () => 950, 2, 'band'); return s.zerr(1.4).fertig(.62); } },
  heult: { n: 2, bau: () => { const s = new Spur(2.2), h = rr(.95, 1.05), f = (t: number) => h * (170 + 210 * klemm(t / .35) - 60 * klemm((t - .8) / .8)) * (1 + .012 * Math.sin(t * 34)), e = (t: number) => Math.min(1, t / .12) * (1 - klemm((t - .7) / .9)) ** 1.5; s.ton(0, 1.7, t => .42 * e(t), f, 1.6).ton(0, 1.7, t => .16 * e(t), t => f(t) * 2.01, 1).ton(0, 1.7, t => .2 * e(t) * (.5 + .5 * Math.sin(t * TAU * 27)), t => f(t) * .5, 4); s.rausch(0, 1.7, t => .5 * e(t), t => f(t) * 2.6, 3, 'band'); return s.fertig(.5); } },
  naht: { n: 3, bau: () => { const s = new Spur(.4); s.rausch(0, .012, ab(1.1, .003, .0003), () => rr(4200, 5600), .8, 'hoch').koerper(0, [[rr(520, 680), .4, .018], [rr(1200, 1500), .22, .009]]); s.rausch(.012, .13, t => .9 * Math.exp(-t / .045) * (.35 + .65 * Math.sign(Math.sin(t * TAU * 95))), gleit(3400, 1200, .1), 1.3, 'band'); return s.dazu(nass(.5, 3, .1), .7, .03).fertig(.42); } },
  leckt: { n: 2, bau: () => { const s = new Spur(1.8); for (let i = 0; i < 4; i++) { const t = .32 + i * .30; s.rausch(t, .2, v => .8 * Math.sin(Math.PI * klemm(v / .2)) ** 2, v => 700 + 2400 * v / .2, 1.6, 'band'); s.dazu(nass(.35, 3, .08), .6, t + .1); } return s.fertig(.3); } },
};
/** Klang mit fester Variante, immer gleich berechnet. */
export function baue(name: string, i: number): Float32Array { let k = 7 + i * 7919; for (const c of name) k = (k * 31 + c.charCodeAt(0)) >>> 0; seed = k; for (let j = 0; j < 5; j++) r01(); return KLANG[name]!.bau(); }
/** Raumklang: dunkler Wald, kurz und dumpf. */
export function raum(d = 1.5): [Float32Array, Float32Array] { seed = 99; return [0, 1].map(() => { const s = new Spur(d); s.rausch(0, d, t => Math.exp(-t / (d * .20)) * Math.min(1, t / .012), gleit(4200, 500, d * .7), .7, 'tief'); return s.fertig(.5); }) as [Float32Array, Float32Array]; }
