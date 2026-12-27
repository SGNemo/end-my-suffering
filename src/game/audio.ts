/**
 * Spielt die Geräusche ab. Die älteren Kampfklänge kommen fertig berechnet aus klang.ts, neue aus der Ton-KI des Auftraggebers (aufnahmen.ts),
 * die paar Töne der Bedienung entstehen direkt hier.
 */
import { nachladen } from './assets.ts';
import { AUFNAHMEN, fassungen, type Bosston } from './aufnahmen.ts';
import type { Blatt } from './aufnahmen.ts';
import { KLANG, SR, baue, raum } from './klang.ts';
let ctx: AudioContext | null = null, out: GainNode, hall: GainNode, noise: AudioBuffer; let vol = .6;
const roh = new Map<string, Float32Array[]>(), fertig = new Map<string, AudioBuffer[]>(), zuletzt = new Map<string, number>(), dran = new Map<string, number>(), klingt = new Map<string, GainNode>();
let stimmen = 0;
/** Der gemeinsame Tonkasten des Browsers, erst nach dem ersten Klick da. */
export const klangkasten = (): AudioContext | null => ctx;
/** Wird mit der Lautstärke jedes Kampfklangs gerufen, die Musik weicht damit aus. */
export const lauscher: ((g: number) => void)[] = [];

// Schon beim Laden Stück für Stück berechnen, damit beim ersten Schlag alles bereitliegt
const plan = Object.entries(KLANG).flatMap(([n, k]) => Array.from({ length: k.n }, (_, i) => [n, i] as const)).sort((a, b) => a[1] - b[1]);
function naechster(): void { const p = plan.shift(); if (!p) return; const [n, i] = p, l = roh.get(n) ?? []; l.push(baue(n, i)); roh.set(n, l); setTimeout(naechster, 12); }
if (typeof window !== 'undefined') setTimeout(naechster, 300);
function puffer(n: string): AudioBuffer | null {
  const F = fassungen(n); if (F) { const f = fertig.get(n); if (!f) return null; const i = ((dran.get(n) ?? -1) + 1) % f.length; dran.set(n, i); return f[i]!; }
  if (!roh.has(n)) roh.set(n, [baue(n, 0)]); const l = roh.get(n)!, f = fertig.get(n) ?? []; fertig.set(n, f); if (!ctx) return null;
  let i = (dran.get(n) ?? -1) + 1; if (i >= l.length) i = 0; dran.set(n, i); if (!f[i]) { const b = ctx.createBuffer(1, l[i]!.length, SR); b.getChannelData(0).set(l[i]!); f[i] = b; } return f[i]!;
}
const blaetter = new Set<Blatt>();
/** Lädt die Geräusche eines Bosses nach. Vor dem ersten Klick und beim zweiten Mal geschieht nichts, bis dahin bleiben sie stumm. */
export function toeneLaden(b: Blatt): void {
  const c = ctx; if (!c || blaetter.has(b)) return; blaetter.add(b);
  nachladen(`ton_${b}.mp3`).then(d => c.decodeAudioData(d)).then(g => { const x = g.getChannelData(0); for (const n of Object.keys(AUFNAHMEN[b])) fertig.set(`${b}.${n}`, fassungen(`${b}.${n}`)!.map(([ab, lang]) => { const i = Math.round(ab * g.sampleRate), k = c.createBuffer(1, Math.round(lang * g.sampleRate), g.sampleRate); k.getChannelData(0).set(x.subarray(i, i + k.length)); return k; })); }).catch(() => blaetter.delete(b));
}
export function unlock(): void {
  if (ctx) { void ctx.resume().catch(() => {}); return; }
  try {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = vol; const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.attack.value = .003; c.release.value = .16; out.connect(c); c.connect(ctx.destination);
    const v = ctx.createConvolver(), r = raum(), b = ctx.createBuffer(2, r[0].length, SR); r.forEach((x, i) => b.getChannelData(i).set(x)); v.buffer = b; hall = ctx.createGain(); hall.connect(v); v.connect(out);
    for (const b of ['kampf', 'wuchtig', 'treffer', 'helden', 'geschichte', 'ereignis'] as const) toeneLaden(b); noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; }
}
export function volume(v: number): void { vol = v; if (ctx) out.gain.value = v; }
/** g Lautstärke, r Tonhöhe, pan links/rechts, nass Hallanteil, schlag so viele Sekunden bis zum Einschlag (nur Aufnahmen: der Anlauf davor wird passend gekürzt), pause kleinster Abstand zum gleichen Klang in Sekunden */
type Art = { schlag?: number; g?: number; r?: number; pan?: number; nass?: number; pause?: number; at?: number; streu?: number };
function spiel(n: string, a: Art = {}): void {
  const F = fassungen(n), vor = F?.[((dran.get(n) ?? -1) + 1) % F.length]![2] ?? 0, ab = a.schlag === undefined ? 0 : Math.max(0, vor - a.schlag); if (a.schlag !== undefined) a = { ...a, at: Math.max(0, a.schlag - vor) };
  // tools/film.mjs schreibt mit, was wann erklingt, und mischt daraus die Tonspur
  const ton = (globalThis as { __ton?: object[] }).__ton; if (ton) { const t = performance.now() / 1000 + (a.at ?? 0), her = t - (zuletzt.get(n) ?? -9), pause = a.pause ?? .05; if (her < pause) return; zuletzt.set(n, t); const i = ((dran.get(n) ?? -1) + 1) % (F?.length ?? KLANG[n]!.n); dran.set(n, i); ton.push({ n, i, t, ab, g: (a.g ?? 1) * (.45 + .55 * Math.min(1, her / (pause * 5))), r: a.r ?? 1, pan: a.pan ?? .15, nass: a.nass ?? .12 }); return; }
  if (!ctx || !vol || ctx.state !== 'running') return; const t = ctx.currentTime + (a.at ?? 0), her = t - (zuletzt.get(n) ?? -9), pause = a.pause ?? .05; if (her < pause || stimmen > 34) return;
  const b = puffer(n); if (!b) return; zuletzt.set(n, t); for (const f of lauscher) f(a.g ?? 1);
  // Der gleiche Klang löst sich selbst ab: langer Nachhall stapelt sich bei schnellem Tempo nicht
  klingt.get(n)?.gain.setTargetAtTime(0, t + .02, .07);
  // Dicht aufeinander folgende gleiche Klänge werden leiser, damit schnelles Tempo nicht lärmt
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), st = a.streu ?? .04; s.buffer = b; s.playbackRate.value = (a.r ?? 1) * (1 + (Math.random() * 2 - 1) * st); g.gain.value = (a.g ?? 1) * (.45 + .55 * Math.min(1, her / (pause * 5))); p.pan.value = a.pan ?? .15;
  s.connect(g); g.connect(p); p.connect(out); const h = ctx.createGain(); h.gain.value = a.nass ?? .12; p.connect(h); h.connect(hall); klingt.set(n, g); stimmen++; s.onended = () => { stimmen--; if (klingt.get(n) === g) klingt.delete(n); s.disconnect(); g.disconnect(); p.disconnect(); h.disconnect(); }; if (ab) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((a.g ?? 1) * (.45 + .55 * Math.min(1, her / (pause * 5))), t + .012); } s.start(t, ab);
}
/** Aufnahme aus dem gemeinsamen Blatt `kampf`. Solange es lädt, springt der alte berechnete Klang ein (`sonst`), damit nichts stumm bleibt. */
function auf(n: keyof typeof AUFNAHMEN.kampf, a: Art = {}, sonst?: () => void): void { if (fertig.has(`kampf.${n}`) || (globalThis as { __ton?: object[] }).__ton) spiel(`kampf.${n}`, a); else sonst?.(); }
/** Neuere Aufnahme aus einem Blatt, das für jeden Kampf gilt. Fehlt sie noch, gilt `sonst`. */
function neuer(n: Bosston, a: Art = {}, sonst?: () => void): void { if (fertig.has(n) || (globalThis as { __ton?: object[] }).__ton) spiel(n, a); else sonst?.(); }
/** Schicht um einen schweren Treffer aus dem Blatt `wuchtig`. */
const schicht = (n: keyof typeof AUFNAHMEN.wuchtig, a: Art = {}): void => spiel(`wuchtig.${n}`, a);
/** Die Musik klingt so viele echte Sekunden wie unter Wasser und kommt dann zurück. */
let filter: ((s: number) => void) | null = null; export const beiStille = (f: (s: number) => void): void => { filter = f; };
export function dumpf(s: number): void { filter?.(s); }
function hiss(dur: number, f0: number, f1: number, g: number, type: BiquadFilterType = 'lowpass', q = .8, at = 0): void {
  if (!ctx || !vol) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = noise; s.playbackRate.value = .8 + Math.random() * .4; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(a); a.connect(out); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function tone(f0: number, f1: number, dur: number, g: number, type: OscillatorType = 'sine', at = 0): void {
  if (!ctx || !vol) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(a); a.connect(out); o.start(t); o.stop(t + dur + .05);
}
/** Die Tonhöhe steigt mit jedem Glied der Kette. */
const step = (n: number) => 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, n)]! / 12);
const glied = (n: number, g = .22) => { if (n > 0) auf('glied', { g: g * 1.3, r: step(n - 1) * .476, streu: 0, nass: .3, pause: .04 }, () => spiel('glied', { g, r: step(n - 1), streu: 0, nass: .3, pause: .04 })); };
/** Höher je weiter die Kette ist, aber nur leicht, damit Schweres schwer bleibt. */
const zug = (n: number) => step(n) ** .16;
/** Heller Knall eines Blitzes. */
const knall = (g: number, r = 1, at = 0) => auf('knall', { g, r, at, nass: .28, pause: .07 });
const glas = (g: number, r = 1, at = 0) => auf('scherben', { g, r, at, nass: .22 }, () => spiel('scherben', { g, r, at, nass: .3 }));
/** Der aufgenommene Flötenton liegt bei 437 Hz, das Motiv beginnt bei 587 Hz. */
const NOTE = 1.343;
export const sfx = {
  /** Geräusch aus dem Blatt eines Bosses, siehe `chef/ton.ts`. */ chef: (n: Bosston, a: Art = {}) => spiel(n, { nass: .16, pause: .08, streu: .03, ...a }),
  schwung: () => auf('schwung', { pan: -.15, g: .8, schlag: .06, streu: .07 }, () => spiel('schwung', { pan: -.15, g: .9 })),
  hieb: (big: boolean, krit = false) => { const alt = () => spiel(krit ? 'krit' : 'hieb', { g: big ? .9 : .6, nass: krit ? .22 : .12, pause: .06 }); if (krit) alt(); else neuer('treffer.hieb', { g: big ? .9 : .6, schlag: .02, nass: .12, streu: .06, pause: .06 }, alt); },
  /** Auftritt, Sieg und Fall des Helden, je nach Waffe. */
  held: (waffe: string, was: string) => { const n = ({ schwertauftritt: 'prinz_auftritt', schwertsieg: 'prinz_sieg', schaufelauftritt: 'grab_auftritt', schaufelfall: 'grab_fall', besensieg: 'russ_sieg', besenfall: 'russ_fall' } as const)[waffe + was]; if (n) spiel(`helden.${n}`, { g: .9, pan: -.2, nass: .22, streu: .02, pause: 8 }); },
  /** Gewöhnlicher Treffer des Helden mit seiner Waffe. */
  waffe: (waffe: string) => { if (waffe === 'besen') neuer('helden.besen', { g: .9, schlag: .04, nass: .12, pause: .06 }, () => sfx.hieb(true)); else if (waffe === 'schere') neuer('helden.schere_hieb', { g: .9, schlag: .03, nass: .1, pause: .06 }, () => sfx.hieb(true)); else sfx.hieb(true); },
  /** Schere, kritischer Hieb. */ scherenkrit: () => spiel('helden.schere_krit', { g: 1, schlag: .03, nass: .2, pause: .1 }),
  /** Die große Schere fällt nach `at` Sekunden zu, die Nähte reißen. */ schere: (at: number) => { neuer('helden.schere_zu', { g: 1, schlag: at, nass: .2, pause: .1 }, () => sfx.hieb(true)); spiel('helden.naht', { g: .8, at: at + .04, nass: .16 }); },
  /** Eine Kerze der Krone geht aus. */ kerzeaus: () => spiel('helden.kerze_aus', { g: .8, schlag: .04, pan: -.2, nass: .2, pause: .15 }),
  /** Die Münze landet nach `at` Sekunden. */ muenze: (at = 0) => spiel('helden.muenze', { g: .9, schlag: at, pan: -.1, nass: .2 }),
  /** Ein Gegner holt aus, Hieb in `hit` Sekunden. */ ausholen: (hit: number) => spiel('treffer.ausholen', { g: .7, schlag: hit, pan: .25, streu: .08, pause: .12 }),
  /** Zündpunkte mit eigener Aufnahme. */ zuend: (z: string) => { if (z === 'henker' || z === 'licht') spiel(`treffer.${z}`, { g: 1, schlag: .06, nass: .25, pause: .3 }); },
  /** Große Fähigkeit eines Gefährten, `at` Sekunden bis zur Wirkung. */
  gefaehrte: (id: string, at: number) => { const n = ({ egel: 'aderlass', irrlicht: 'echo', kraehe: 'schwarm' } as const)[id]; if (n) spiel(`treffer.${n}`, { g: .95, ...(n === 'schwarm' ? {} : { schlag: at }), pan: -.1, nass: .25, pause: .3 }); },
  /** Ein Boss betritt den Kampf. */ boss: () => spiel('treffer.boss', { g: .9, pan: 0, nass: .3, streu: 0, pause: 1 }),
  /** Beim Öffnen eines Ereignisses. */ ereignis: (id: string) => { if (fassungen(`ereignis.${id}`)) spiel(`ereignis.${id}`, { g: .9, pan: 0, nass: .2, streu: 0, pause: .5 }); },
  /** Geschichte: Die Wirklichkeit reißt, die Zeit läuft zurück, eine Seite wird umgeblättert. */ geschichte: (n: 'riss' | 'zurueck' | 'seite') => spiel(`geschichte.${n}`, { g: .9, pan: 0, nass: .2, streu: .02 }),
  /** Kritischer Hieb: Das Schwert tobt über dem stehenden Einschlagbild (`lang` nach einer Nahaufnahme), nach `offen` echten Sekunden bricht das Bild auf und der tiefe Schlag folgt. */
  krit: (lang: boolean, offen: number) => { auf(lang ? 'kritlang' : 'kritkurz', { g: 1, schlag: .02, nass: .2, streu: .02, pan: .05, pause: .1 }, () => sfx.hieb(true, true)); auf('wucht', { g: lang ? .85 : .5, at: offen, nass: .3, streu: .03, pan: .1, pause: .1 }); },
  // Schichten um einen Treffer. Bis das Blatt geladen ist, bleiben sie stumm.
  /** Tiefer Schlag im Stillstand. */ bass: () => schicht('bass', { g: .8, schlag: .01, nass: .1, pause: .3, streu: .02 }),
  /** Metallisches Einatmen, das bei `bis` Sekunden abreißt. */ sog: (bis: number) => schicht('sog', { g: .7, schlag: bis, nass: .2, pause: .5, streu: 0 }),
  /** Die Klinge rastet ein. */ klick: (at: number) => schicht('klick', { g: .9, schlag: at, nass: .3, pause: .5, streu: 0 }),
  /** Holz und Knochen brechen. */ bruchholz: () => schicht('holz', { g: .6, schlag: .02, nass: .12, pause: .08, streu: .08 }),
  /** Volle Impact-Frames ohne kritischen Hieb: Musik dumpf, solange das Bild steht, dann der tiefe Schlag. */
  finale: (steht: number) => { dumpf(steht); sfx.bass(); auf('wucht', { g: .75, at: steht, nass: .3, streu: .03, pan: .1, pause: .1 }); },
  biss: () => auf('biss', { g: .9, schlag: .02, streu: .07 }, () => spiel('biss', { g: .9 })),
  blitz: (n: number) => { auf('blitz', { g: 1, r: zug(n), nass: .3, pause: .03 }, () => spiel('blitz', { g: 1, r: zug(n), nass: .3, pause: .08 })); glied(n); },
  arc: (n: number) => { auf('arc', { g: .8, schlag: .01, r: zug(n) }, () => spiel('arc', { g: .8, r: zug(n) })); glied(n); },
  blut: (n: number) => { neuer('treffer.blut', { g: .9, schlag: .03, nass: .12 }, () => { auf('schnitt', { g: .9, schlag: .03, nass: .12 }, () => spiel('blut', { g: .95 })); }); glied(n); },
  blutTakt: () => auf('bluttakt', { g: .9, schlag: .01, streu: .08 }, () => spiel('blutTakt', { g: .8 })),
  platzen: () => { neuer('treffer.platzen', { g: 1, schlag: .03, nass: .16, pause: .08 }, () => { auf('platzen', { g: .9, nass: .15, pause: .08 }, () => spiel('platzen', { g: 1, nass: .2, pause: .08 })); }); },
  gift: (n: number) => { neuer('treffer.gift', { g: .9, nass: .15 }, () => { auf('gift', { g: .9, nass: .15 }, () => spiel('gift', { g: .75 })); }); glied(n); },
  giftTakt: () => { neuer('treffer.gifttakt', { g: .9, schlag: .04, streu: .07, pause: .07 }, () => { auf('gifttakt', { g: 1, streu: .07, pause: .07 }, () => spiel('giftTakt', { g: 1, streu: .015, pause: .07 })); }); },
  seuche: () => auf('seuche', { g: .9, nass: .2, pause: .08 }, () => spiel('seuche', { g: .9, nass: .2, pause: .08 })),
  feuer: (n: number) => { auf('feuer', { g: .95, schlag: .15 }, () => spiel('feuer', { g: .95 })); glied(n); },
  feuerTakt: () => auf('feuertakt', { g: .9, streu: .08 }, () => spiel('feuerTakt', { g: .9 })),
  /** Jede Fusion hat ihren eigenen Klang. */
  fusion: (id: string) => {
    if (/blitz|donner/.test(id) && id !== 'pestblitz') knall(.85, .9); if (/feuer|flammen/.test(id)) auf('feuerkern', { g: .7, schlag: .12, nass: .2 }); if (id.startsWith('pest')) { auf('gas', { g: .9, at: .06, nass: .2 }); auf('gift', { g: .9, at: .1, nass: .2 }); } if (/hieb/.test(id)) auf('wucht', { g: .4, nass: .2, pause: .08 });
    if (id === 'roterblitz') spiel('rotblitz', { g: 1, nass: .32, pause: .1 }); else if (id === 'pestblitz') auf('blitz', { g: .8, r: 1.15, nass: .3, pause: .08 }, () => spiel('pestblitz', { g: 1, nass: .32, pause: .1 }));
    else if (id === 'pestfeuer') spiel('feuerstoss', { g: .7, r: .9, nass: .3, pause: .1 }); else if (id === 'blutfeuer') { spiel('feuerstoss', { g: 1, r: .9, nass: .28, pause: .08 }); spiel('platzen', { g: .8, pause: .08 }); }
    else { neuer('treffer.machthieb', { g: 1, schlag: .04, nass: .2, pause: .08 }, () => spiel('machthieb', { g: 1, nass: .26, pause: .08 })); if (id === 'flammenhieb') spiel('feuerstoss', { g: .6, r: 1.25, nass: .25, pause: .08 }); if (id === 'donnerhieb') spiel('blitz', { g: .75, r: 1.1, nass: .3, pause: .08 }); }
  },
  /** Nahaufnahme: gezogene Klinge, dann Stille. */
  /** wann: Sekunden, bis die Augen aufreißen oder die Klinge blitzt. */
  blick: (wann = .05) => { spiel('schwung', { g: .7, r: .6, nass: .4, at: Math.max(0, wann - .06) }); spiel('scherben', { g: .35, r: .55, nass: .5, streu: 0, at: wann }); if (wann > .1) spiel('feuerstoss', { g: .4, r: 1.2, nass: .3, streu: 0, at: wann }); },
  feuerstoss: () => { knall(.45, .7); auf('feuerkern', { g: .8, schlag: .05, nass: .2 }); spiel('feuerstoss', { g: .8, nass: .28, pause: .08 }); },
  strahl: () => { neuer('treffer.strahl', { g: .9, schlag: .1, nass: .3 }, () => { auf('strahl', { g: .9, schlag: .1, nass: .35 }, () => spiel('strahl', { g: .8, nass: .25 })); }); },
  heil: (n: number) => { neuer('treffer.heil', { g: .9, r: step(n) ** .15, pan: -.2, nass: .35, streu: 0, pause: .12 }, () => { auf('heil', { g: .9, r: step(n) ** .25, pan: -.2, nass: .45, streu: 0, pause: .12 }, () => spiel('heil', { g: .8, r: step(n) ** .5, pan: -.2, nass: .35, streu: 0, pause: .08 })); }); },
  schild: (n: number) => { neuer('treffer.schild', { g: .9, r: step(n) ** .15, pan: -.2, nass: .22, streu: .02 }, () => { auf('schild', { g: .9, r: step(n) ** .25, pan: -.2, nass: .25, streu: .02 }, () => spiel('schild', { g: .8, r: step(n) ** .5, pan: -.2, nass: .25, streu: 0 })); }); },
  scherben: () => glas(.8),
  // Gevatter Tod: Töne kommen vom Auftraggeber (Ton-KI). Bis dahin bleiben diese zwei Stellen still.
  /** Das Hütchen sinkt auf die Flamme: kurzes Zischen, dann leises Messing. g: Lautstärke (Hieb leiser, Intro lauter), at: Sekunden bis zum Ton. */
  loeschen: (_g = 1, _at = 0): void => {},
  /** Ein Docht fängt Feuer: weiches Aufflackern, darüber ein feiner Glaston, der mit n (0..5) höher wird. */
  zuenden: (n: number) => spiel('tod.docht', { g: .8, r: 1 + .04 * n, nass: .3, streu: .02, pause: .1 }),
  /** Seine Flöte: das Lockmotiv, eine kleine Tonfolge, die am Ende offen bleibt. */
  lied: () => { [0, 3, 7, 10, 8, 7, 3, 2].forEach((k, i) => auf('note', { g: .5, r: NOTE * 2 ** (k / 12), at: i * .17, nass: .4, streu: 0, pause: .05 }, () => spiel('floete', { g: .42, r: 2 ** (k / 12), at: i * .17, nass: .4, streu: 0, pause: .05 }))); },
  /** Ein einzelner Ton, im Intro auf den Schnitt. */
  floete: () => auf('note', { g: .9, r: NOTE * .75, nass: .5, streu: 0 }, () => spiel('floete', { g: .8, nass: .5, streu: 0 })),
  pfiff: () => auf('pfiff', { g: .8, schlag: .25, nass: .25 }, () => { tone(880, 1760, .16, .05, 'sine'); tone(1320, 620, .22, .03, 'triangle', .10); }),
  ton: (n: number) => { spiel('scherben', { g: .28, r: 1.9, nass: .3 }); tone(587 * 2 ** (n * 2 / 12), 420 * 2 ** (n * 2 / 12), .22, .05, 'sine'); },
  // Knusperhexe: Stellen für Töne aus der Ton-KI, bis dahin still. at: Sekunden bis zum Einschlag.
  /** Intro, harter Schnitt auf den Lebkuchen: ein trockener Knacks, danach leises Krümeln. */ keks: () => spiel('hexe.lebkuchen', { g: .8, schlag: .06, nass: .15 }),
  /** Lebkuchen landet bei einer Truppe: kurzer, satter Biss. */ mast: (at: number) => spiel('hexe.biss', { g: .7, schlag: at, nass: .12 }),
  /** Ofen wächst aus dem Boden und geht an: Stein schabt, Feuer faucht auf. */ ofen: () => spiel('hexe.ofen', { g: .9, schlag: .9, nass: .2 }),
  /** Ofen bricht aus dem Boden (at), wirft die Truppe hoch, Tür schnappt (at + .74), versinkt, kommt woanders hoch (at + 1.1). */ schluckt: (at: number) => spiel('hexe.ofen', { g: .9, schlag: at, nass: .2 }),
  /** Lebkuchenfigur bricht durch: leises Knirschen bis at, dann ein lauter, trockener Knacks mit Krümeln. */ figur: (at: number) => spiel('hexe.lebkuchen', { g: 1, schlag: at, nass: .12 }),
  /** Eiserne Ofentür fällt zu: schwer, dumpf, kurzes Nachklirren. */ ofenzu: (at: number) => { auf('ofentuer', { g: 1, schlag: at, nass: .22, streu: .02 }); },
  /** Ofen birst: Lebkuchen und Stein brechen, die Tür fliegt scheppernd weg. */ ofenauf: (at: number) => { spiel('hexe.lebkuchen', { g: 1, r: .8, schlag: at, nass: .2 }); auf('ofentuer', { g: .9, r: .9, schlag: at + .12, nass: .25 }); },
  /** Sie frisst: Tür quietscht auf, drei gierige Bissen, tiefes Schlucken. */ frisst: (at: number) => { spiel('hexe.tuer', { g: .8, schlag: at * .7, nass: .2 }); for (const i of [0, 1, 2]) spiel('hexe.biss', { g: 1, r: 1 - .05 * i, schlag: at + .3 * i, nass: .12 }); spiel('hexe.schluck', { g: .9, at: at + 1.1, nass: .15 }); },
  befreit: () => auf('befreit', { g: 1, schlag: .2, nass: .25 }, () => { spiel('hieb', { g: .7, r: .8 }); glas(.45, 1.2); [7, 3, 0, -5].forEach((k, i) => tone(587 * 2 ** (k / 12), 587 * 2 ** ((k - 1.5) / 12), .3, .05, 'triangle', i * .07)); }),
  /** Irrlicht: Lichter gehen nacheinander an. Stumm, bis der Auftraggeber die Töne aus seiner Ton-KI liefert. */
  lichter: () => { for (const i of [0, 1, 2]) spiel('irrlicht.licht', { g: .8, r: 1 + .08 * i, schlag: .1 + .16 * i, pan: -.2 + .35 * i, nass: .35 }); },
  /** Irrlicht: das echte lodert auf. Ebenso stumm. */
  echt: () => {},
  /** Der Lahme Wolf: noch stumm, die Aufnahmen kommen vom Auftraggeber aus einer Ton-KI. Knurren (Intro beim Schnitt auf die Naht, schwerer Biss), Heulen bei offener Naht, reißender Stich, Lecken. */
  knurrt: (g = 1) => spiel('wolf.knurrt', { g, nass: .2, pause: .4 }), heult: () => {}, naht: () => {}, leckt: () => {},
  wolfsbiss: () => { auf('biss', { g: 1, r: .75, schlag: .02, nass: .2, pan: -.1 }); spiel('biss', { g: .7, r: .7, nass: .2, pan: -.1 }); },
  // Rumpelstilzchen: was hier leer ist, liefert der Auftraggeber aus einer Ton-KI. Die Aufrufe sitzen schon an der richtigen Stelle.
  /** Faden schnellt vor, trifft nach `hit` Sekunden. */ peitsche: (hit: number) => auf('schwung', { g: .8, r: 1.7, schlag: hit, streu: .05, pan: 0 }),
  /** Gespannter Faden wird gezupft (Intro). */ zupf: () => spiel('rumpel.zupf', { g: .9, schlag: .03, nass: .3 }),
  /** Blaubart, Aufnahmen aus der Ton-KI (Blatt blaubart): Schwerer Schlüssel dreht sich in der Luft, rastet nach `at` Sekunden ein. */ schluessel: (at: number) => { spiel('blaubart.schluessel', { g: .85, schlag: at, pan: .3, nass: .22, streu: .02, pause: .2 }); auf('schloss', { g: .75, at, pan: .3, nass: .2, pause: .2 }); }, /** Riegel springt auf. */ riegel: () => { spiel('blaubart.riegel', { g: 1, pan: .25, nass: .16, streu: .06, pause: .06 }); auf('riegelfall', { g: .8, pan: .25, at: .16, nass: .2, streu: .06, pause: .06 }); }, /** Schwere Tür öffnet sich und schlägt nach `at` Sekunden an, bei 3 ist dahinter nichts: tiefer und hohler. */ tuer: (n: number, at: number) => spiel('blaubart.tuer', { g: .9, r: n === 3 ? .88 : 1, schlag: at, pan: -.1 + .2 * (n - 1), nass: n === 3 ? .45 : .24, streu: .02, pause: .3 }), /** Schlüssel wird auf Stein abgesetzt. */ absetzen: () => { auf('krachen', { g: .9, pan: .3, nass: .2, streu: .03, pause: .2 }, () => spiel('blaubart.absetzen', { g: .85, pan: .3, nass: .2, streu: .03, pause: .2 })); },
  /** Sandmann, Aufnahmen aus der Ton-KI (Blatt sandmann): Sand rieselt, einmal zu Beginn des Kampfs. */ sand: (g = .5, at = 0) => spiel('sandmann.sand', { g, at, pan: .25, nass: .12, streu: .06, pause: .3 }), /** Das Bild schließt sich wie ein Lid, `at` Sekunden bis zum Treffer. */ blinzeln: (at: number) => { spiel('sandmann.weht', { g: .8, schlag: at, pan: 0, nass: .15, pause: .15 }); spiel('sandmann.lid', { g: .7, schlag: at, pan: 0, nass: .1, streu: .04, pause: .15 }); auf('puff', { g: .8, at, pan: 0, nass: .15, pause: .15 }); }, /** Er zerrinnt vor dem Opfer und ist wieder an seinem Platz. */ zerrinnt: () => sfx.sand(.45), /** Ein Auge wird gestohlen: Der Sand zieht sich zu, nach `at` Sekunden ist es weg. */ auge: (at: number) => { auf('sandzug', { g: .8, schlag: at, pan: 0, nass: .15, streu: .04, pause: .3 }, () => spiel('sandmann.auge', { g: .8, schlag: at, pan: 0, nass: .18, streu: .04, pause: .3 })); spiel('sandmann.plopp', { g: .85, schlag: at, streu: .05, pan: 0, nass: .2, pause: .3 }); }, /** Der Sack reißt auf, Sand bricht heraus und rieselt nach. */ sackriss: () => { auf('stoff', { g: .9, schlag: .02, pan: .25, nass: .14, streu: .03, pause: .4 }, () => spiel('sandmann.sackriss', { g: .9, schlag: .02, pan: .25, nass: .16, streu: .03, pause: .4 })); sfx.sand(1, .22); },
  /** Zahnfee: Große Zange schnellt vor und schnappt nach `at` Sekunden zu. */ zange: (at: number) => { auf('schwung', { g: .5, r: .85, schlag: Math.max(.05, at - .08), pan: 0 }); auf('zange', { g: 1, schlag: at, nass: .18, streu: .04 }); }, /** Karte hängt am Halsband, Zähne klappern. */ halsband: () => { for (const [i, at] of [0, .07, .16].entries()) auf('zahn', { g: .6 - .12 * i, at, pan: .3, nass: .2, streu: .1, pause: .03 }); }, /** Ein Zahn springt vom Halsband, krit: gleich zwei. */ locker: (krit: boolean) => { auf('zahn', { g: 1, pan: .3, nass: .25, pause: .03 }); if (krit) auf('zahn', { g: .9, r: 1.25, at: .09, pan: .3, nass: .25, pause: .03 }); }, /** Halsband reißt, Zähne prasseln. */ perlen: () => { auf('zahn', { g: 1, r: .8, pan: .2, nass: .2, pause: .03 }); auf('zaehne', { g: 1, at: .12, pan: .2, nass: .2 }); },
  /** Dreizehnte Fee, Aufnahmen aus der Ton-KI (Blatt fee): Teller wird abgestellt (deiner oder ihrer). */ teller: (ihrer: boolean, at = 0) => spiel(ihrer ? 'fee.ihrTeller' : 'fee.teller', { g: ihrer ? .75 : .6, r: ihrer ? .94 : 1.04, at, pan: ihrer ? .3 : .05, nass: .22, streu: .05, pause: .05 }), /** Der dreizehnte Teller, tiefer Nachhall. */ dreizehnter: () => spiel('fee.dreizehnter', { g: .9, pan: .1, nass: .3, streu: 0, pause: .5 }), /** Ranken wachsen, nach `at` Sekunden ziehen sie sich zu. */ ranken: (at: number) => spiel('fee.ranken', { g: .8, schlag: at, pan: -.3, nass: .16, streu: .03, pause: .2 }), /** Knospe zerfällt, Blätter rieseln. */ blaetter: () => spiel('fee.blaetter', { g: .6, pan: -.25, nass: .2, pause: .3 }), /** Karte schläft ein. */ schlaeft: (at = 0) => spiel('fee.schlaeft', { g: .8, schlag: at, pan: -.1, nass: .25, pause: .4 }), /** Karten wachen auf. */ wacht: () => spiel('fee.wacht', { g: .85, pan: .05, nass: .2, pause: .3 }),
  /** Er angelt sich `n` Zähne, 0: keine da. */ klau: (n: number) => { if (n) auf('zaehne', { g: .6, r: 1.12, at: .4, pan: -.2 }); },
  /** `n` Zähne landen wieder beim Helden. */ zaehne: (n: number) => { if (n) auf('zaehne', { g: .75, r: .95, pan: -.25 }); },
  /** Das Rad surrt los (Intro und Kampf). */ spinnen: () => spiel('rumpel.spinnrad', { g: .8, nass: .2, pause: .4 }),
  /** Der Goldfaden reißt. */ fadenriss: () => {},
  /** Gold fertig gesponnen, er heilt sich. */ gold: () => {},
  riss: () => glas(.4, 1.45),
  bruch: () => { glas(1.05, .8); glas(.7, 1.1, .09); auf('wucht', { g: .5, nass: .3 }); spiel('hieb', { g: .8, r: .7 }); },
  spiegel: () => auf('spiegelsog', { g: .9, schlag: .3, pan: .1, nass: .45, streu: .02, pause: .2 }, () => { spiel('scherben', { g: .3, r: .42, nass: .6 }); [0, 3, 6, 10].forEach((k, i) => tone(784 * 2 ** (k / 12), 790 * 2 ** (k / 12), .5, .035, 'sine', i * .07)); }),
  autsch: () => { auf('autsch', { g: .9, schlag: .015, pan: -.25, streu: .07 }); spiel('autsch', { g: .5, pan: -.25 }); },
  tod: () => { spiel('tod', { g: .9, r: 1.35, nass: .2 }); auf('zerfall', { g: .8, at: .04, nass: .2, pause: .15 }); },
  glocke: () => { auf('hammer', { g: .8, nass: .35, streu: .03, pause: .3, pan: 0 }); spiel('glocke', { g: 1, nass: .4, streu: 0, pause: .3, pan: 0 }); },
  karte: () => neuer('treffer.klick', { g: 1, schlag: .02, pan: 0, nass: .04, streu: .05 }, () => auf('klick', { g: 1, pan: 0, nass: .04, streu: .05 }, () => { hiss(.12, 1800, 3600, .1, 'bandpass', 1.5); tone(440, 660, .16, .05); })),
  neu: () => auf('neu', { g: .9, pan: 0, streu: 0, nass: .2, pause: .3 }, () => [0, 4, 7, 12].forEach((k, i) => tone(523 * 2 ** (k / 12), 523 * 2 ** (k / 12), .35, .05, 'triangle', i * .06))),
  sieg: () => auf('sieg', { g: .9, pan: 0, streu: 0, nass: .15, pause: 1 }, () => [0, 4, 7, 12, 16].forEach((k, i) => tone(262 * 2 ** (k / 12), 262 * 2 ** (k / 12), .9, .08, 'triangle', i * .12))),
  aus: () => auf('aus', { g: .9, pan: 0, streu: 0, nass: .2, pause: 1 }, () => [0, -3, -7, -12].forEach((k, i) => tone(220 * 2 ** (k / 12), 216 * 2 ** (k / 12), .9, .09, 'triangle', i * .22))),
};
