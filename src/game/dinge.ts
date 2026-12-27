/** Kleine echte Gegenstände der Bosse: Noten, Spiegelscherben, Münzen, Zähne, Lebkuchenherzen. Fotorealistisch vorgerendert (`tools/art/quellen/dinge.py`), je Form mehrere Winkel, damit das Licht beim Drehen stehen bleibt. */
import { BILD } from './assets.ts';
import { HB } from './gl.ts';
import type { V3 } from './gl.ts';
import type { Zeichnung } from './heldlicht.ts';
import { K } from './shaders.ts';
import type { Stage } from './stage.ts';

/** Winkel je Form in Grad, `ab`: erster Platz im Bildspeicher. Ein Kampf hat immer nur einen Boss, deshalb dürfen sich verschiedene Bosse Plätze teilen. */
const SATZ = { noten: { formen: 2, winkel: [-54, -36, -18, 0, 18, 36, 54], ab: 35 }, scherben: { formen: 3, winkel: [-58, -28, 0, 30, 60], ab: 35 }, muenze: { formen: 1, winkel: [0, 24, 46, 66, 84], ab: 35 }, zahn: { formen: 1, winkel: [-58, -28, 0, 30, 60], ab: 40 }, herz: { formen: 1, winkel: [-58, -28, 0, 30, 60], ab: 35 }, /** Zapfen, Brocken, Platte, Kristallnester (Väterchen Frost) */ eis: { formen: 10, winkel: [0], ab: 150 }, /** Zwei ganze, zwei steckende, Spitze unten (Hans mein Igel) */ stacheln: { formen: 4, winkel: [0], ab: 201 }, /** Weiße Rose, rote Rose, Ranke, Ranke mit Laub, weißes und rotes Blütenblatt (Schwestern) */ rosen: { formen: 6, winkel: [0], ab: 262 }, /** Haken an der Kette (Nixe) */ haken: { formen: 1, winkel: [0], ab: 182 } } as const;
export type DingName = keyof typeof SATZ;
const BW = 320, BH = 290, laedt = new Map<DingName, Promise<void>>(), fertig = new Map<DingName, HTMLImageElement>();
export const ladeDinge = (name: DingName): Promise<void> => { let p = laedt.get(name); if (!p) laedt.set(name, p = (async () => { const i = new Image(); i.src = BILD[name === 'eis' ? 'p_frost_eis' : name === 'stacheln' ? 'p_hans_stacheln' : name === 'rosen' ? 'p_schwestern_rosen' : name === 'haken' ? 'p_nixe_haken' : 'p_' + name]!; await i.decode(); fertig.set(name, i); })()); return p; };
/** Legt die Bilder für diesen Kampf bereit. In `aufbau` rufen: Der Kampf davor kann dieselben Plätze benutzt haben. */
export function legeDinge(st: Stage, name: DingName): void {
  const q = fertig.get(name), S = SATZ[name], reihe = name === 'eis' || name === 'stacheln' || name === 'rosen'; /* alle Formen nebeneinander, nur ein Winkel */ if (!q) return;
  for (let i = 0; i < S.formen * S.winkel.length; i++) { const c = document.createElement('canvas'); c.width = BW; c.height = BH; c.getContext('2d')!.drawImage(q, (reihe ? i : i % S.winkel.length) * BW, reihe ? 0 : Math.floor(i / S.winkel.length) * BH, BW, BH, 0, 0, BW, BH); (c as Zeichnung).gemalt = true; /* ohne Flächen: gilt als Foto */ st.r.heroPic(HB.n + S.ab + i, c); }
}
export interface Lage { rot?: number; z?: number; al?: number; /** Schein am Rand in dieser Farbe */ rand?: V3; hell?: number }
/** Wie viel davon ohne Licht zu sehen ist. Höher brennt es weiß aus. */ const HELL: Record<DingName, number> = { noten: 1.3, scherben: 1.1, muenze: .8, zahn: .6, herz: .9, eis: .8, stacheln: .75, rosen: .62, haken: .75 };
/** Zeichnet ein Ding mittig auf (x, y). `hoch`: Kantenlänge des Bildes in Punkten, `dreh`: Drehung um die Hochachse in Bogenmaß, darf endlos weiterlaufen. */
export function ding(st: Stage, name: DingName, form: number, x: number, y: number, hoch: number, dreh: number, o: Lage = {}): void {
  const S = SATZ[name], W: readonly number[] = S.winkel, scale = hoch / HB.h, rot = o.rot ?? 0; if (!fertig.has(name)) return;
  // Münze: ganz herum, die Rückseite ist die gespiegelte Vorderseite. Andere pendeln, weil von ihnen nur die Vorderseite gerendert ist.
  let g: number, flip = 1; if (name === 'muenze') { const a = ((dreh * 57.3 + 90) % 180 + 180) % 180 - 90; g = Math.abs(a); flip = a < 0 ? -1 : 1; } else g = W.at(-1)! * Math.sin(dreh);
  let b = 0; W.forEach((w, i) => { if (Math.abs(w - g) < Math.abs(W[b]! - g)) b = i; }); const u = 170 * scale;
  st.r.sprites.push({ atlas: 'hero', f: String(HB.n + S.ab + form % S.formen * W.length + b), x: x - Math.sin(rot) * u, y: y + Math.cos(rot) * u, z: o.z ?? 1e4, rot, sq: 1, scale, flip, al: o.al ?? 1, hi: o.hell ?? HELL[name], wh: 0, die: 0, tint: [0, 0, 0, 0], rim: o.rand ? name === 'noten' ? [o.rand[0] * .3, o.rand[1] * .3, o.rand[2] * .3] : o.rand : [0, 0, 0], left: false, ghost: 0 });
}
const rnd = (a: number, b: number): number => a + (b - a) * Math.random();
export interface Wurf { kraft?: number; /** Größe von, bis */ hoch?: [number, number]; winkel?: [number, number]; liegt?: number; rand?: V3; delay?: number; schwer?: number }
/** Wirft Dinge aus (x, y). Sie fallen, prallen am Boden ab, werfen Schatten und bleiben kurz liegen. */
export function wirf(st: Stage, name: DingName, x: number, y: number, boden: number, n: number, o: Wurf = {}): void {
  const k = o.kraft ?? 1, h = o.hoch ?? [60, 120], w = o.winkel ?? [-2.75, -.4], liegt = o.liegt ?? 1.1, dur = 1.3 + liegt, G = 1900 * (o.schwer ?? 1); let vor = 0;
  const P = Array.from({ length: n }, (_, i) => { const a = rnd(...w), v = rnd(330, 1050) * k; return { f: i, x: x + rnd(-24, 24), y: y + rnd(-30, 30), u: Math.cos(a) * v, v: Math.sin(a) * v, h: rnd(...h), d: rnd(0, 6), dd: rnd(-14, 14), r: rnd(-3, 3), rr: rnd(-9, 9), b: boden + rnd(-26, 60), ruht: false }; });
  st.run(dur, q => { const dt = Math.min(.05, q - vor), al = Math.min(1, (dur - q) / .45); vor = q;
    for (const p of P) { if (!p.ruht) { p.v += G * dt; p.x += p.u * dt; p.y += p.v * dt; p.d += p.dd * dt; p.r += p.rr * dt; if (p.y > p.b - p.h * .22 && p.v > 0) { p.y = p.b - p.h * .22; if (p.v < 170) { p.ruht = true; p.d %= 6.283; p.r %= 6.283; } p.v *= -.36; p.u *= .6; p.dd *= .5; p.rr *= .5; } }
      const l = Math.max(0, Math.min(1, (p.b - p.y) / 320)); st.r.img.box(K.FLECK, p.x, p.b + 4, p.h * .42 * (1 + l), p.h * .13 * (1 + l), 1, 1, [p.f * 7], [0, 0, 0], [0, 0, 0], undefined, .6 * (1 - l) * al); if (p.ruht && name === 'muenze') { const e = Math.min(1, dt * 12), z = 1.15 + (p.f % 3) * .12; p.d += (z - p.d) * e; p.r += (1.57 + (p.f % 5 - 2) * .05 - p.r) * e; } // Münzen legen sich flach hin
      ding(st, name, p.f, p.x, p.y + (p.ruht && name === 'muenze' ? p.h * .12 : 0), p.h, p.d, { rot: p.r, z: p.b, al, ...(o.rand ? { rand: o.rand } : {}) }); }
  }, o.delay ?? 0);
}
/** Dinge schießen von a zum Ziel. Ankunft nach `dur`, `an` läuft je Stück beim Aufprall. */
export function schiess(st: Stage, name: DingName, a: readonly [number, number], ziel: () => readonly [number, number], n: number, dur: number, o: { hoch?: number; bogen?: number; weit?: number; rand?: V3; schweif?: (x: number, y: number, i: number) => void; an?: (x: number, y: number, i: number) => void } = {}): void {
  for (let i = 0; i < n; i++) {
    const spaet = n > 1 ? .28 * dur * i / (n - 1) : 0, d = dur - .28 * dur + spaet, start = d * .30, s = rnd(-1, 1), w0 = i / Math.max(1, n) * 6.28, weit = o.weit ?? 90, h = (o.hoch ?? 100) * rnd(.8, 1.15), dreh = rnd(0, 6); let zuletzt = -1;
    const wo = (q: number): [number, number, number] => { const e = ziel(), auf = Math.min(1, q / start), f = Math.max(0, (q - start) / (d - start)), k = f * f * (.35 + .65 * f), m = 1 - (1 - auf) ** 3, ax = a[0] + Math.cos(w0) * weit * m, ay = a[1] + Math.sin(w0) * weit * .8 * m; return [ax + (e[0] - ax) * k, ay + (e[1] + s * 26 - ay) * k - (o.bogen ?? 40) * Math.sin(Math.PI * k), m]; };
    st.run(d, q => { const [x, y, m] = wo(q), v = wo(Math.min(d, q + .01)), f = Math.max(0, (q - start) / (d - start)), rot = name === 'noten' ? .3 * Math.sin(q * 9 + i) : Math.atan2(v[1] - y, v[0] - x) * Math.min(1, f * 4) + w0 * .3; ding(st, name, i, x, y, h * (.3 + .7 * m), dreh + q * 5, { rot, ...(o.rand ? { rand: o.rand } : {}) }); if (o.schweif && Math.floor(q / .045) !== zuletzt) { zuletzt = Math.floor(q / .045); o.schweif(x, y, i); } });
    if (o.an) st.after(d, () => { const e = ziel(); o.an!(e[0], e[1] + s * 26, i); });
  }
}
