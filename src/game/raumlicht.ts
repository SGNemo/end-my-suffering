/** Wie der gewöhnliche Hieb eines Bosses den Raum erhellt: Beim Ausholen wandert ein Licht aus seinem Stoff mit ihm zum Opfer, beim Treffer geht es weich über den ganzen Platz auf und glüht lange nach, und in dieser Helligkeit treibt etwas, das nur ihm gehört.
 *  Ein Einschlagbild (`bossbild`) gibt es nur bei starken Angriffen (`stage.stark`, gesetzt in `fight.ts`). Aufgerufen einmal je Angriff. */
import * as N from './natur.ts';
import { leuchte, type Stoff } from './schein.ts';
import { schweben, type Stoffart } from './zerfall.ts';
import type { V3 } from './gl.ts';
import type { Actor, Pal, Stage } from './stage.ts';

interface Raum { /** heiß, Farbe, tief */ pal: Pal; licht: Stoff; /** Was danach in der Luft treibt */ schwebt: Stoffart; wind: [number, number]; n: number; schwer?: number; farbe?: V3; /** Dunst, in dem das Licht steht */ dunst?: V3; /** Sein eigener Stoff am Ort des Treffers */ am?: (st: Stage, x: number, y: number, b: number, k: number) => void; hell?: number }
const RAUM: Partial<Record<string, Raum>> = {
  // Bronze: goldgrünes Licht, Funken prasseln auf den Boden, Staub steht im Schein
  gloeckner: { pal: [[1, .97, .78], [.96, .78, .30], [.36, .30, .06]], licht: 'feuer', schwebt: 'glut', wind: [-20, -70], n: 90, dunst: [.40, .38, .28], am: (st, x, y, b, k) => N.funken(st, x, y, 40 * k, { pal: [[1, .97, .80], [1, .72, .26], [.5, .26, .04]], tempo: [160, 900], boden: b, leben: [.5, 1.3] }) },
  // Glas: Lichtflecken drehen sich langsam durch den Saal
  koenigin: { pal: [[1, .95, .95], [1, .42, .46], [.46, .05, .10]], licht: 'schlag', schwebt: 'glas', wind: [-34, 26], schwer: 46, n: 130, farbe: [.86, .72, .76] },
  faenger: { pal: [[.90, 1, .94], [.24, .92, .56], [.03, .36, .22]], licht: 'gift', schwebt: 'licht', wind: [-60, -40], n: 80, dunst: [.16, .34, .26] },
  hexe: { pal: [[1, .92, .68], [1, .50, .20], [.52, .10, .05]], licht: 'feuer', schwebt: 'glut', wind: [-30, -120], n: 120, dunst: [.34, .22, .18], am: (st, x, y, b) => { void y; st.run(1.3, (q, p) => { void q; for (const [d, h] of [[-90, 90], [-20, 150], [60, 110]] as const) N.feuer(st, x + d, b + 6, h * Math.sin(Math.PI * Math.min(1, p * 1.15)) ** .6, { saat: d * .01, amp: .8 * (1 - p) }); }); } },
  rumpel: { pal: [[1, .97, .76], [1, .76, .26], [.48, .26, .04]], licht: 'feuer', schwebt: 'gold', wind: [-24, 20], schwer: 60, n: 130, farbe: [.95, .68, .22] },
  sandmann: { pal: [[1, .95, .80], [.95, .76, .46], [.38, .27, .14]], licht: 'schild', schwebt: 'sand', wind: [-120, -10], schwer: 60, n: 190, farbe: [.84, .68, .42], dunst: [.46, .38, .26] },
  blaubart: { pal: [[.86, .93, 1], [.30, .46, 1], [.04, .08, .38]], licht: 'schild', schwebt: 'licht', wind: [14, -36], n: 80, dunst: [.14, .20, .40] },
  fee: { pal: [[1, .93, .78], [1, .60, .32], [.50, .12, .12]], licht: 'feuer', schwebt: 'sand', wind: [-40, 16], schwer: 40, n: 90, farbe: [.72, .12, .18] },
  zahnfee: { pal: [[1, .92, .98], [1, .44, .82], [.38, .05, .30]], licht: 'gift', schwebt: 'licht', wind: [10, -50], n: 80, dunst: [.34, .26, .34] },
  altwolf: { pal: [[1, 1, 1], [.70, .84, 1], [.14, .22, .40]], licht: 'schlag', schwebt: 'licht', wind: [-70, -20], n: 60, dunst: [.44, .50, .60] },
  licht: { pal: [[.90, 1, 1], [.20, .84, .92], [.03, .26, .50]], licht: 'blitz', schwebt: 'licht', wind: [0, -90], n: 110, hell: 1.1 },
  // Der Tod: nur Licht, das kommt und geht. Nichts treibt, nichts wallt
  tod: { pal: [[1, 1, 1], [.76, .84, 1], [.22, .26, .36]], licht: 'heil', schwebt: 'licht', wind: [0, 0], n: 0, hell: .75 },
};
const weich = (x: number): number => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** `hit`: Sekunden bis zum Treffer, `stark`: starker Angriff. Liefert false, wenn der Boss hier keinen Eintrag hat. */
export function raumlicht(st: Stage, A: Actor, ziel: Actor, hit: number, stark: boolean): boolean {
  const R = RAUM[A.sprite]; if (!R) return false; const k = (R.hell ?? 1) * (stark ? 1.25 : 1), eile = st.tempo >= 4 || st.calm, still = !R.n, [ax, ab] = A.at(0), ay = ab - 60 * A.size;
  // Ausholen: Das Licht löst sich vom Boss und läuft ihm voraus
  st.run(hit, (_, p) => { const u = weich(p) ** 1.5, [zx, zy] = ziel.at(ziel.size * .5), x = ax + (zx - ax) * u, y = ay + (zy - ay) * u, s = (.25 + .75 * u) * k; st.r.lights.push({ x, y, r: 500 + 500 * u, s: s * .9, c: R.pal[1] }); if (!still) st.r.add.glow(x, y, 120, R.pal[1], .10 * s); });
  st.after(hit, () => {
    const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1], L = eile ? 1 : 2.1;
    leuchte(st, R.licht, x + 30, y - 40, R.pal, { r: 1500, s: 1.75 * k, lang: L, h: 190, vx: still ? 0 : 260, vy: still ? 0 : -160, wetter: still ? 0 : .34 * k });
    // Ein zweites, weiches Licht aus der Mitte des Raums, damit auch die andere Seite aufgeht
    st.run(eile ? .8 : 2.7, (_, p) => { const s = weich(p * 5) * (1 - weich(p)) * 1.05 * k * (st.calm ? .5 : 1); st.r.lights.push({ x: 960 + 160 * p, y: b - 260, r: 1500, s, c: R.pal[1], h: 260 }); });
    if (still) return;
    schweben(st, x + 120, y - 40, [520, 190], R.n * k, R.schwebt, R.pal, { wind: R.wind, schwer: R.schwer ?? 0, boden: b + 30, dur: 2.7, ...(R.farbe ? { farbe: R.farbe } : {}) });
    if (R.dunst && !eile) N.rauch(st, x + 60, b - 60, { r: 200, weit: 260, n: 4, al: .30, dur: 2.2, steig: 16, zieht: R.wind[0] * .5, farbe: R.dunst, sanft: true });
    if (R.am && !eile) R.am(st, x, y, b, k);
  });
  return true;
}

/** Fähigkeiten: Name des Schritts, wie kräftig (0 bis 1.2) und wo das Licht aufgeht. Kleine, häufige Schritte glimmen nur (unter .5 treibt nichts). Was der Tod auslöscht, bleibt dunkel. */
const FAEHIG: Partial<Record<string, Record<string, [number, 'er' | 'opfer' | 'mitte']>>> = {
  gloeckner: { ruf: [1, 'er'] },
  koenigin: { bruch: [1.2, 'er'], spiegel: [.9, 'er'], zurueck: [.7, 'er'] },
  faenger: { lied: [1, 'er'], ton: [.36, 'opfer'], befreit: [1.1, 'er'] },
  hexe: { mast: [.75, 'opfer'], ofen: [1.1, 'mitte'], ofenfrei: [1.1, 'mitte'], frisst: [1, 'er'] },
  rumpel: { klau: [.8, 'opfer'], gold: [.7, 'er'], fadenriss: [.8, 'er'] },
  fee: { teller: [.34, 'mitte'], gedeck: [.9, 'mitte'], fluch: [1.1, 'mitte'], rueckfall: [1.2, 'er'] },
  sandmann: { augeweg: [.9, 'opfer'], augeheim: [.6, 'opfer'], sackriss: [1.2, 'er'], sackzu: [.4, 'er'] },
  blaubart: { tuerzu: [.45, 'er'], riegel: [.34, 'mitte'], tuer: [1.1, 'mitte'], schatten: [.8, 'er'] },
  zahnfee: { zange: [.95, 'opfer'], locker: [.36, 'er'], perlen: [1.15, 'er'] },
  altwolf: { offen: [1.1, 'er'], naht: [.6, 'er'], leckt: [.55, 'er'] },
  licht: { lichter: [.7, 'er'], echt: [.4, 'er'] },
  tod: { sechs: [.5, 'mitte'], licht: [.8, 'mitte'] },
};
/** Eine Fähigkeit des Bosses lässt den Raum in seiner Farbe aufgehen, langsamer und weicher als ein Hieb. Einmal je Schritt `kind: 'chef'`, `vor`: Sekunden bis sie wirkt. */
export function faehigkeit(st: Stage, A: Actor, was: string, opfer: Actor, vor: number): void {
  const R = RAUM[A.sprite], F = FAEHIG[A.sprite]?.[was]; if (!R || !F) return; const [k, wo] = F, still = !R.n, eile = st.tempo >= 4 || st.calm, dur = eile ? .9 : 1.4 + 1.2 * k; if (k > .5) { st.glimmt = A; st.glimmtBis = st.t + vor + .7; }
  st.after(Math.max(0, vor - .15), () => {
    const z = wo === 'er' ? A.at(A.size * .5) : opfer.at(opfer.size * .5), x = wo === 'mitte' ? 1000 : z[0], y = wo === 'mitte' ? 480 : z[1], b = (wo === 'er' ? A : opfer).at(0)[1];
    st.run(dur, (q, p) => { const an = weich(q / .28) * (1 - weich((p - .2) / .8)) * k * (st.calm ? .5 : 1), s = 1.5 * an * (still ? 1 : .96 + .04 * Math.sin(q * 6)); if (s < .02) return; const c = R.pal[1];
      st.r.lights.push({ x, y: y - 30, r: 700 + 900 * Math.min(1, k), s, c, h: 170 }); if (k > .5) st.r.lights.push({ x: x > 960 ? x - 700 : x + 700, y: 460, r: 1300, s: s * .5, c, h: 260 });
      if (!still && !st.calm && k > .5) for (let i = 0; i < 3; i++) st.r.wetter[i] = Math.min(1, st.r.wetter[i]! + .2 * an * c[i as 0 | 1 | 2]); });
    if (still || k < .5) return;
    schweben(st, x, y - 20, [360, 170], R.n * .7 * k, R.schwebt, R.pal, { wind: R.wind, schwer: R.schwer ?? 0, boden: b + 30, dur: 2.4, ...(R.farbe ? { farbe: R.farbe } : {}) });
  });
}
