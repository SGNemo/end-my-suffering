/** Kleine erzeugte Geräusche, keine Musik. */
let ctx: AudioContext | null = null, out: GainNode, noise: AudioBuffer; let vol = .6;
export function unlock(): void {
  if (ctx) { void ctx.resume().catch(() => {}); return; }
  try {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = vol * .5; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; }
}
export function volume(v: number): void { vol = v; if (ctx) out.gain.value = v * .5; }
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
export const sfx = {
  schwung: () => hiss(.22, 600, 3200, .16, 'bandpass', 1.4),
  biss: () => {}, blutTakt: () => {}, gift: (_n: number) => {}, giftTakt: () => {}, seuche: () => {}, strahl: () => {}, feuer: (_n: number) => {}, feuerTakt: () => {}, feuerstoss: () => {},
  hieb: (big: boolean, _k = false) => { hiss(.16, 5200, 300, big ? .55 : .3); tone(big ? 130 : 190, 45, big ? .28 : .14, big ? .6 : .28); hiss(.3, 3800, 2600, .06, 'bandpass', 7); },
  blitz: (n: number) => { hiss(.07, 9000, 3000, .4, 'highpass'); hiss(.7, 1500, 90, .34); tone(660 * step(n), 640 * step(n), .28, .06, 'triangle'); },
  arc: (n: number) => { hiss(.3, 5200, 2600, .2, 'bandpass', 5); tone(880 * step(n), 870 * step(n), .3, .07, 'triangle'); },
  blut: (n: number) => { hiss(.15, 900, 260, .22); tone(330 * step(n), 326 * step(n), .22, .06, 'triangle'); },
  platzen: () => { hiss(.35, 1600, 120, .5); tone(95, 38, .35, .55); },
  heil: (n: number) => { tone(523 * step(n), 523 * step(n), .4, .07); tone(784 * step(n), 784 * step(n), .5, .05, 'sine', .08); },
  schild: (n: number) => { tone(392 * step(n), 392 * step(n), .45, .08, 'triangle'); hiss(.2, 2600, 4200, .06, 'bandpass', 6); },
  scherben: () => { hiss(.4, 7000, 3000, .3, 'highpass'); for (let i = 0; i < 5; i++) tone(1800 + Math.random() * 1800, 1500, .18, .035, 'triangle', i * .035); },
  autsch: () => { hiss(.14, 1200, 180, .36); tone(160, 60, .18, .34); },
  tod: () => hiss(.6, 1100, 240, .12, 'bandpass', 1),
  glocke: () => { for (const [f, g, d] of [[110, .3, 3], [220, .16, 2.4], [262, .12, 2], [331, .07, 1.5], [440, .05, 1.2]] as const) tone(f, f * .995, d, g); },
  karte: () => { hiss(.12, 1800, 3600, .1, 'bandpass', 1.5); tone(440, 660, .16, .05); },
  neu: () => { [0, 4, 7, 12].forEach((k, i) => tone(523 * 2 ** (k / 12), 523 * 2 ** (k / 12), .35, .05, 'triangle', i * .06)); },
  sieg: () => { [0, 4, 7, 12, 16].forEach((k, i) => tone(262 * 2 ** (k / 12), 262 * 2 ** (k / 12), .9, .08, 'triangle', i * .12)); },
  aus: () => { [0, -3, -7, -12].forEach((k, i) => tone(220 * 2 ** (k / 12), 216 * 2 ** (k / 12), .9, .09, 'triangle', i * .22)); },
};
