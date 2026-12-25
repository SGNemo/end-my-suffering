/** Wie ein Boss vergeht: Eine weiche, glühende Kante wandert über seine letzte Haltung, und wo sie war, lösen sich feinste Teilchen aus genau seinen Farben und treiben davon.
 *  Dabei wird es im ganzen Raum hell und danach langsam wieder dunkel. Kein Einschlagbild, kein Ausblenden, keine großen Bruchstücke. Je Boss ein eigener Stoff, Wind und Lichtton.
 *  Aufruf einmal aus `stirbt()` seiner Datei; `stage.ts` ruft je Bild `loest()` für alles, was die Figur gezeichnet hat. */
import * as N from './natur.ts';
import type { Sprite, V3 } from './gl.ts';
import { K } from './shaders.ts';
import type { Actor, Pal, Stage } from './stage.ts';

/** glut: verglüht zu Asche. glas, gold: dreht sich und blitzt. sand: fällt und weht. licht: nur weiche Lichtpunkte. */
export type Stoffart = 'glut' | 'glas' | 'gold' | 'sand' | 'licht';
export interface Zerfall {
  stoff: Stoffart; /** heiß, Farbe, tief */ pal: Pal; /** Sekunden nach dem Aufruf */ ab: number; /** So lange wandert die Kante. */ dur?: number;
  /** Wohin die Kante wandert, Länge 1: [0, -1] von den Füßen zum Kopf, [0, 1] vom Kopf abwärts. */ zieht?: [number, number];
  /** Wohin alles treibt, Punkte je Sekunde. */ wind?: [number, number]; /** zieht nach unten */ schwer?: number;
  /** Rauch dazwischen, ohne: keiner */ rauch?: V3; /** Licht im Raum */ hell?: number; /** Anteil, der eigene Farbe behält statt der des Stoffs */ eigen?: number; /** Zahl der Teilchen */ n?: number;
}
export interface Laeuft { t0: number; dur: number; d: [number, number]; lo: number; hi: number; c: V3; bereit: boolean }
const klemm = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), weich = (x: number): number => { x = klemm(x); return x * x * (3 - 2 * x); }, misch = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** So unruhig ist die Kante, in Bildpunkten. */ export const UNRUHE = 150;
/** Zusatzzeit, in der die letzten Teilchen noch treiben. */ const NACH = 2.2;

interface Korn { x: number; y: number; vx: number; vy: number; c: V3; t: number; l: number; r: number; s: number; gross: boolean }
/** Luft, die sich langsam dreht: zwei übereinanderliegende Wirbelfelder, damit nichts in geraden Bahnen fliegt. */
const luft = (x: number, y: number, t: number): [number, number] => [Math.sin(y * .011 + t * 1.1) + .6 * Math.sin(y * .026 - t * .7 + x * .008), .8 * Math.cos(x * .010 - t * .9) + .5 * Math.sin(x * .023 + y * .011 + t)];
/** Lässt Körner treiben, bis alle vergangen sind. */
function treiben(st: Stage, P: Korn[], dur: number, stoff: Stoffart, pal: Pal, wind: [number, number], schwer: number, boden: number, delay = 0): void {
  let zuvor = 0; st.run(dur, q => {
    const dt = Math.min(.05, Math.max(0, q - zuvor)); zuvor = q; const T = st.t, dunkel = st.calm ? .6 : 1;
    for (const p of P) {
      const k = (q - p.t) / p.l; if (k < 0 || k >= 1) continue; const [u, v] = luft(p.x, p.y, T + p.s * .3), leicht = .5 + p.s, an = Math.min(1, k * 3); // erst haftet es, dann nimmt die Luft es mit
      p.vx += ((wind[0] * leicht + 92 * u + 150 * Math.sin(p.s * 91)) * an - p.vx) * Math.min(1, dt * 2.6); p.vy += ((wind[1] * leicht + 70 * v + 70 * Math.sin(p.s * 57)) * an + schwer * k * leicht - p.vy) * Math.min(1, dt * 2.6); p.x += p.vx * dt; p.y += p.vy * dt; if (schwer > 0 && p.y > boden) { p.y = boden; p.vx *= .8; }
      const al = Math.min(1, k * 14) * (1 - k) ** .8 * dunkel, dreh = Math.sin(T * (3 + 9 * p.s) + p.s * 40), blitz = Math.abs(dreh) ** 14;
      if (p.gross) { st.r.add.glow(p.x, p.y, p.r * 9, pal[1], .16 * al); continue; }
      if (stoff === 'glut') { const h = klemm(1 - k * 1.5), f = .75 + .25 * Math.sin(T * 17 + p.s * 60); st.r.add.glow(p.x, p.y, p.r * (1.9 + 1.6 * h), misch(pal[2], h > .8 ? pal[0] : pal[1], .3 + .7 * h), al * f * (.22 + .95 * h)); if (k > .12) st.r.front.seg(K.SHARD, p.x - p.r * dreh, p.y - p.r * .5, p.x + p.r * dreh, p.y + p.r * .5, p.r * .9, 1, p.c, p.c, p.c, .8 * al); }
      else if (stoff === 'licht') st.r.add.glow(p.x, p.y, p.r * (2.4 + dreh * .4), misch(pal[1], pal[0], .5 * (1 - k)), al * (.8 + .5 * dreh * dreh));
      else { const w = p.s * 6.28 + T * (1 + 3 * p.s), a = Math.cos(w) * p.r * (.4 + .9 * Math.abs(dreh)), b = Math.sin(w) * p.r; st.r.front.seg(K.SHARD, p.x - a, p.y - b, p.x + a, p.y + b, p.r * (stoff === 'sand' ? 1.1 : .8), 1, p.c, p.c, p.c, al); if (stoff !== 'sand' || p.s > .8) st.r.add.glow(p.x, p.y, p.r * (2 + 4 * blitz), blitz > .5 ? pal[0] : pal[1], al * (stoff === 'sand' ? .35 : .14 + 1.2 * blitz)); }
    }
  }, delay);
}
/** Leuchtende Schwebeteilchen über einer Fläche, wie Staub in einem Lichtstrahl. */
export function schweben(st: Stage, x: number, y: number, weit: [number, number], n: number, stoff: Stoffart, pal: Pal, o: { wind?: [number, number]; dur?: number; boden?: number; schwer?: number; farbe?: V3; delay?: number } = {}): void {
  const dur = o.dur ?? 2.6, viel = Math.round(n * (st.calm ? .4 : st.tempo >= 4 ? .3 : 1)), P = Array.from({ length: viel }, (_, i): Korn => { const w = Math.random() * 6.28, d = Math.sqrt(Math.random()); return { x: x + Math.cos(w) * d * weit[0], y: y + Math.sin(w) * d * weit[1], vx: Math.cos(w) * 260 * d, vy: Math.sin(w) * 170 * d, c: o.farbe ?? misch(pal[2], pal[1], .4), t: .25 * Math.random(), l: dur * (.45 + .5 * Math.random()), r: 1.4 + 2.4 * Math.random() ** 2, s: Math.random(), gross: i % 11 === 0 }; });
  treiben(st, P, dur, stoff, pal, o.wind ?? [30, -40], o.schwer ?? 0, o.boden ?? 1e4, o.delay ?? 0);
}

/** Startet das Vergehen. Die Haltung muss bis zum Ende stehen bleiben (`bis: 9`), `abschied` im Chefbild etwa `ab + dur + 1`. */
export function zerfaellt(st: Stage, a: Actor, z: Zerfall): void {
  const dur = z.dur ?? 2.1, d = z.zieht ?? [0, -1], L: Laeuft = a.zerfall = { t0: st.t + z.ab, dur, d, lo: 0, hi: 0, c: z.pal[1], bereit: false }; a.geht = Math.max(a.geht ?? 0, st.t - a.dead + z.ab + dur + .1);
  st.after(z.ab, () => {
    const O = a.gemalt ?? [], P: Korn[] = [], [ax, boden] = a.at(0), wind = z.wind ?? [40, -110]; let lo = 1e9, hi = -1e9, mx = 0, my = 0, n = 0; const alle: { x: number; y: number; c: V3; w: number }[] = [];
    // Aus dem fertigen Bild der Figur lesen, wo sie ist und welche Farbe sie dort hat
    for (const s of O) { const B = st.r.probe(+s.f); if (!B) continue; const sx = s.scale / Math.sqrt(s.sq) * s.flip, sy = s.scale * s.sq, co = Math.cos(s.rot), si = Math.sin(s.rot);
      for (let j = 0; j < B.h; j++) for (let i = 0; i < B.w; i++) { const o = (j * B.w + i) * 4, al = B.d[o + 3]!; if (al < 110) continue; const u = ((i + .5) / B.w * B.bw - B.ax) * sx, v = ((j + .5) / B.h * B.bh - B.ay) * sy, x = s.x + u * co - v * si, y = s.y + u * si + v * co, w = x * d[0] + y * d[1]; if (w < lo) lo = w; if (w > hi) hi = w; mx += x; my += y; n++; alle.push({ x, y, w, c: [B.d[o]! / al, B.d[o + 1]! / al, B.d[o + 2]! / al] }); } }
    if (!n) { mx = ax; my = boden - 150; n = 1; lo = my - 150; hi = my + 150; } mx /= n; my /= n; L.lo = lo - UNRUHE * .5; L.hi = hi + UNRUHE * .5; L.bereit = true;
    const viel = Math.round((z.n ?? 820) * (st.calm ? .4 : st.tempo >= 4 ? .3 : 1)), grund = misch(z.pal[2], z.pal[1], .3), eigen = z.eigen ?? .55;
    for (let i = 0; i < viel && alle.length; i++) { const q = alle[Math.floor(Math.random() * alle.length)]!, hell = .8 + .7 * Math.random(); P.push({ x: q.x + 8 * Math.random() - 4, y: q.y + 8 * Math.random() - 4, vx: 0, vy: 0, c: misch(grund, q.c, eigen).map(v => v * hell) as unknown as V3, t: dur * klemm((q.w + UNRUHE * .62 * (Math.random() - .5) - L.lo) / (L.hi - L.lo)), l: .9 + 1.5 * Math.random(), r: 1.2 + 2.6 * Math.random() ** 2, s: Math.random(), gross: i % 13 === 0 }); }
    treiben(st, P, dur + NACH + .3, z.stoff, z.pal, wind, z.schwer ?? 0, boden + 14);
    if (z.rauch && !st.calm) for (let i = 0; i < 9; i++) { const k = (i + .5) / 9, w = L.lo + (L.hi - L.lo) * k; st.after(dur * k, () => { const u = w - (mx * d[0] + my * d[1]); N.rauch(st, mx + d[0] * u + 60 * (Math.random() - .5), my + d[1] * u, { r: 90 + 40 * Math.random(), weit: 60, n: 2, al: .34, dur: 2.2, steig: -wind[1] * .5, zieht: wind[0] * .8, farbe: z.rauch!, sanft: true }); }); }
    // Das Licht geht mit der Kante, füllt den ganzen Raum und glimmt lange nach
    st.run(dur + NACH, q => { const k = klemm(q / dur), an = .4 + .6 * weich(k * 1.5), aus = q < dur ? 1 : Math.exp(-(q - dur) * 1.5) * klemm((dur + NACH - q) * 3), s = (z.hell ?? 1.5) * an * aus * (st.calm ? .55 : 1) * (.96 + .04 * Math.sin(q * 5.3)), w = L.lo + (L.hi - L.lo) * k - (mx * d[0] + my * d[1]), x = mx + d[0] * w + wind[0] * .4 * q, y = my + d[1] * w * .6 + wind[1] * .3 * q, c = misch(z.pal[1], z.pal[0], .3); if (s < .01) return;
      st.r.lights.push({ x, y, r: 1500, s, c, h: Math.max(80, boden - y) }); st.r.add.glow(x, y, 330, z.pal[1], .16 * s); if (!st.calm) for (let i = 0; i < 3; i++) st.r.wetter[i] = Math.min(1, st.r.wetter[i]! + .22 * s * c[i]!); });
  });
}
/** Je Bild: Alles, was die Figur seit `ab` gezeichnet hat, bekommt die wandernde Kante. */
export function loest(st: Stage, a: Actor, ab: number, lichter: number): void {
  const Z = a.zerfall!, S = st.r.sprites, q = st.t - Z.t0, k = klemm(q / Z.dur), M: Sprite[] = [];
  for (let i = ab; i < S.length; i++) { const s = S[i]!; if (s.atlas !== 'hero' || s.ghost || s.bleibt) continue; s.die = 0; s.al = q >= Z.dur ? 0 : a.al; if (!Z.bereit) { M.push(s); continue; } s.kante = [Z.lo + (Z.hi - Z.lo) * k, Z.d[0], Z.d[1], UNRUHE]; s.glueht = Z.c; if (s.aura) s.aura *= 1 - k; }
  for (let i = lichter; i < st.r.lights.length; i++) st.r.lights[i]!.s *= 1 - k; // sein eigenes Licht geht mit ihm
  if (!Z.bereit) a.gemalt = M;
}
