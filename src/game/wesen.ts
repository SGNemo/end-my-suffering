/** Gegner und Truppen: wie schwer jeder ist, wie er angreift, zuckt und stirbt. Kennt keine Spielregeln.
 *  Je Figur ein Eintrag in `WESEN`. Wer keinen hat, bewegt sich wie bisher. */
import type { Actor, Stage } from './stage.ts';

const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (t: number): number => t * t * (3 - 2 * t);
type Gang = 'wucht' | 'satz' | 'taumel';
export interface Wesen {
  gang: Gang;
  /** Sekunden bis zum Einschlag seines eigenen Angriffs bei Tempo 1. Höchstens .5, so lange reserviert `pace.ts` für einen Angriff. */ hit: number;
  /** 0 federleicht, 1 kaum zu bewegen. */ schwer: number;
  /** Sekunden, die der Tote liegen bleibt, bevor er vergeht. */ liegt: number;
}
export const WESEN: Record<string, Wesen> = {
  riese: { gang: 'wucht', hit: .48, schwer: 1, liegt: .75 },
  scheuche: { gang: 'taumel', hit: .40, schwer: .25, liegt: .5 },
  wolf: { gang: 'satz', hit: .26, schwer: .45, liegt: .7 },
  wolfG: { gang: 'satz', hit: .28, schwer: .5, liegt: .7 },
};

/** Anlauf, Einschlag, Rückweg. `hit` ist der Einschlag, `zurueck` wird nach dem Nachschwingen gerechnet. */
export function anlauf(st: Stage, a: Actor, ziel: Actor, hit: number, sp: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false;
  const tx = ziel.x + (ziel.left ? 1 : -1) * (.9 + ziel.size * .28) - a.x, ty = ziel.y - a.y - .05, d = a.left ? 1 : -1;
  if (w.gang === 'wucht') {
    // In die Knie, ein schwerer Satz, Landung mit dem ganzen Gewicht, dann stapft er heim.
    const halt = .22 / sp, weg = 1.0 / sp, N = 4; st.act(a, hit, .3 / sp, halt);
    st.mod(a, hit + halt + weg, (_, q, o) => {
      if (q < hit) { const k = klemm(q / (hit * .34)), u = klemm((q - hit * .34) / (hit * .66)), p = u ** 1.15; o.x += tx * p - d * .55 * weich(k) * (1 - u); o.y += ty * p; o.z += 2.1 * 4 * u * (1 - u); o.sq += -.13 * weich(k) * (1 - klemm(u * 5)) + .05 * Math.sin(Math.PI * u); o.rot += d * (-.13 * weich(k) * (1 - u) + .12 * u * u); o.hi = .5; return; }
      const n = q - hit, p = weich(klemm((n - halt) / weg)); o.x += tx * (1 - p); o.y += ty * (1 - p); o.sq += -.17 * Math.exp(-n * 11) * Math.cos(n * 24); o.rot += d * .12 * Math.exp(-n * 6);
      if (n > halt) { const s = (n - halt) / weg * N; o.z += .17 * Math.abs(Math.sin(Math.PI * s)); o.rot += .045 * Math.sin(Math.PI * s); o.dreh = p < .97 ? -1 : 1; }
    });
    return true;
  }
  if (w.gang === 'satz') {
    // Flacher Sprung, Biss, zwei Sätze zurück mit dem Kopf voran.
    const halt = .10 / sp, weg = .5 / sp; st.act(a, hit, .3 / sp, halt);
    st.mod(a, hit + halt + weg, (_, q, o) => {
      if (q < hit) { const u = klemm((q / hit - .22) / .78), k = klemm(q / hit / .22); o.x += tx * u ** 1.2 - d * .4 * weich(k) * (1 - u); o.y += ty * u; o.z += .85 * 4 * u * (1 - u); o.sq -= .12 * weich(k) * (1 - klemm(u * 4)); o.rot += d * .24 * Math.cos(Math.PI * u) * weich(k); o.hi = .5; return; }
      const n = q - hit, s = klemm((n - halt) / weg), p = weich(s); o.x += tx * (1 - p); o.y += ty * (1 - p);
      if (n < halt) o.rot += d * .16 * Math.sin(n * 70); // reißt am Opfer
      else { o.z += .5 * Math.abs(Math.sin(2 * Math.PI * s)); o.rot -= d * .15 * Math.cos(2 * Math.PI * s) * Math.sign(Math.sin(2 * Math.PI * s) || 1); o.dreh = s < .96 ? -1 : 1; }
    });
    return true;
  }
  // Lose Glieder: holt weit aus, kippt über den Schlag hinaus und pendelt nach.
  const halt = .14 / sp, weg = .7 / sp; st.act(a, hit, .3 / sp, halt);
  st.mod(a, hit + halt + weg, (_, q, o) => {
    if (q < hit) { const u = q / hit; o.x += tx * weich(u) ** 1.2; o.y += ty * weich(u); o.z += .75 * Math.abs(Math.sin(2 * Math.PI * u ** .9)); o.rot += d * (-.42 * Math.sin(Math.PI * klemm(u / .8)) + .30 * klemm((u - .7) / .3)); o.hi = .5; return; }
    const n = q - hit, s = klemm((n - halt) / weg), p = weich(s); o.x += tx * (1 - p); o.y += ty * (1 - p); o.z += .42 * Math.abs(Math.sin(3 * Math.PI * s)) * (1 - s * .5); o.rot += d * (.30 * Math.exp(-n * 5) * Math.cos(n * 19) + .06 * Math.sin(3 * Math.PI * s) * (1 - s));
  });
  return true;
}
/** Rückstoß nach Gewicht: Schwere erzittern, Leichte pendeln. false, wenn die Figur keinen eigenen Eintrag hat. */
export function zucken(st: Stage, a: Actor, k: number): boolean {
  const w = WESEN[a.sprite]; if (!w) return false; const d = a.left ? -1 : 1, L = 1 - w.schwer, dur = .5 + .6 * L;
  st.mod(a, dur, (p, q, o) => { const aus = 1 - p; o.x += d * (.14 + .5 * L) * k * Math.exp(-q * 7) * Math.min(1, q * 40); o.rot += d * (.05 + .24 * L) * k * Math.exp(-q * (9 - 5 * L)) * Math.cos(q * (30 - 14 * L)) * aus; o.sq -= .05 * k * w.schwer * Math.exp(-q * 12) * Math.cos(q * 34); if (q < .05 && !st.calm) o.wh = .38; });
  return true;
}
