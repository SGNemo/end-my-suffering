/** Wie der gewöhnliche Hieb eines Bosses den Raum erhellt: Beim Ausholen wandert ein Licht aus seinem Stoff mit ihm zum Opfer, beim Treffer glüht seine Farbe eng am Einschlag, während fast weißes Licht von der Seite kurz die ganze Welt in ihren eigenen Farben zeigt (`erhellt`), dann ist es schnell wieder dunkel, und in dieser Helligkeit treibt etwas, das nur ihm gehört.
 *  Ein Einschlagbild (`bossbild`) gibt es nur bei starken Angriffen (`stage.stark`, gesetzt in `fight.ts`). Aufgerufen einmal je Angriff. */
import * as N from './natur.ts';
import { leuchte, type Stoff } from './schein.ts';
import { schweben, type Stoffart } from './zerfall.ts';
import type { V3 } from './gl.ts';
import type { Actor, Pal, Stage } from './stage.ts';

interface Raum { /** heiß, Farbe, tief */ pal: Pal; licht: Stoff; /** Was danach in der Luft treibt */ schwebt: Stoffart; wind: [number, number]; n: number; schwer?: number; farbe?: V3; /** Dunst, in dem das Licht steht */ dunst?: V3; /** Sein eigener Stoff am Ort des Treffers */ am?: (st: Stage, x: number, y: number, b: number, k: number) => void; hell?: number }
export const RAUM: Partial<Record<string, Raum>> = {
  // Zu groß für den Platz: Mörtel und Schieferstaub rieseln von oben durch blasses Licht
  menschenfresser: { pal: [[1, .96, .88], [.88, .70, .48], [.20, .12, .07]], licht: 'schlag', schwebt: 'sand', wind: [-26, 8], schwer: 70, n: 90, farbe: [.40, .40, .42], dunst: [.24, .23, .23] },
  // Bronze: goldgrünes Licht, Funken prasseln auf den Boden, Staub steht im Schein
  gloeckner: { pal: [[1, .97, .78], [.96, .78, .30], [.36, .30, .06]], licht: 'feuer', schwebt: 'glut', wind: [-20, -70], n: 90, dunst: [.40, .38, .28], am: (st, x, y, b, k) => N.funken(st, x, y, 40 * k, { pal: [[1, .97, .80], [1, .72, .26], [.5, .26, .04]], tempo: [160, 900], boden: b, leben: [.5, 1.3] }) },
  // Glas: Lichtflecken drehen sich langsam durch den Saal
  koenigin: { pal: [[1, .95, .95], [1, .42, .46], [.46, .05, .10]], licht: 'schlag', schwebt: 'glas', wind: [-34, 26], schwer: 46, n: 130, farbe: [.86, .72, .76] },
  faenger: { pal: [[.90, 1, .94], [.44, .90, .68], [.07, .28, .20]], licht: 'gift', schwebt: 'licht', wind: [-60, -40], n: 80, dunst: [.24, .32, .29] },
  hexe: { pal: [[1, .92, .68], [1, .50, .20], [.52, .10, .05]], licht: 'feuer', schwebt: 'glut', wind: [-30, -120], n: 120, dunst: [.34, .22, .18], am: (st, x, y, b) => { void y; st.run(1.3, (q, p) => { void q; for (const [d, h] of [[-90, 90], [-20, 150], [60, 110]] as const) N.feuer(st, x + d, b + 6, h * Math.sin(Math.PI * Math.min(1, p * 1.15)) ** .6, { saat: d * .01, amp: .8 * (1 - p) }); }); } },
  rumpel: { pal: [[1, .97, .76], [1, .76, .26], [.48, .26, .04]], licht: 'feuer', schwebt: 'gold', wind: [-24, 20], schwer: 60, n: 130, farbe: [.95, .68, .22] },
  sandmann: { pal: [[1, .95, .80], [.95, .76, .46], [.38, .27, .14]], licht: 'schild', schwebt: 'sand', wind: [-120, -10], schwer: 60, n: 190, farbe: [.84, .68, .42], dunst: [.46, .38, .26] },
  blaubart: { pal: [[.86, .93, 1], [.30, .46, 1], [.04, .08, .38]], licht: 'schild', schwebt: 'licht', wind: [14, -36], n: 80, dunst: [.14, .20, .40] },
  fee: { pal: [[1, .93, .78], [1, .60, .32], [.50, .12, .12]], licht: 'feuer', schwebt: 'sand', wind: [-40, 16], schwer: 40, n: 90, farbe: [.72, .12, .18] },
  zahnfee: { pal: [[1, .92, .98], [1, .44, .82], [.38, .05, .30]], licht: 'gift', schwebt: 'licht', wind: [10, -50], n: 80, dunst: [.34, .26, .34] },
  marionette: { pal: [[.92, 1, .97], [.26, .94, .68], [.03, .32, .25]], licht: 'schild', schwebt: 'licht', wind: [0, -58], n: 70, dunst: [.12, .26, .23] },
  frost: { pal: [[.94, .99, 1], [.34, .74, 1], [.05, .18, .42]], licht: 'schild', schwebt: 'licht', wind: [-90, 46], schwer: 30, n: 120, dunst: [.36, .46, .58] },
  // Laub, das es vom Boden hebt, im Schein eines Meilers
  taenzerin: { pal: [[1, .93, .90], [1, .12, .10], [.38, .0, .03]], licht: 'schlag', schwebt: 'licht', wind: [60, -34], n: 80, dunst: [.26, .13, .14] },
  // Blütenblätter und Schnee in rosigem Licht
  schwestern: { pal: [[1, .93, .96], [1, .30, .50], [.40, .04, .14]], licht: 'schlag', schwebt: 'licht', wind: [-52, 34], schwer: 30, n: 80, farbe: [.86, .60, .68], dunst: [.26, .20, .24] },
  kater: { pal: [[1, .96, .82], [1, .66, .16], [.40, .18, .02]], licht: 'schlag', schwebt: 'licht', wind: [40, -26], n: 70, dunst: [.28, .22, .12] },
  // Blütenblätter der verwilderten Rosen im Schein aus dem Brunnen
  froschkoenig: { pal: [[1, .96, .76], [.96, .74, .24], [.08, .26, .07]], licht: 'schild', schwebt: 'sand', wind: [34, 22], schwer: 30, n: 80, farbe: [.44, .10, .14], dunst: [.14, .24, .16] },
  hans: { pal: [[1, .90, .70], [1, .52, .16], [.40, .12, .03]], licht: 'feuer', schwebt: 'sand', wind: [-70, -30], schwer: 40, n: 90, farbe: [.44, .20, .09], dunst: [.30, .24, .20] },
  // Mondstaub zwischen den Stämmen, fast weiß
  machandel: { pal: [[1, .95, .80], [1, .52, .18], [.46, .12, .03]], licht: 'feuer', schwebt: 'glut', wind: [-40, -60], n: 90, dunst: [.20, .20, .26] },
  einhorn: { pal: [[1, .97, .96], [.96, .70, .78], [.26, .12, .18]], licht: 'schild', schwebt: 'sand', wind: [-60, -14], schwer: 24, n: 80, farbe: [.62, .50, .26], dunst: [.26, .20, .25] },
  nixe: { pal: [[.90, 1, .98], [.14, .80, .78], [.01, .19, .24]], licht: 'schild', schwebt: 'licht', wind: [-30, 70], schwer: 260, n: 90, dunst: [.12, .26, .27] },
  altwolf: { pal: [[1, 1, 1], [.70, .84, 1], [.14, .22, .40]], licht: 'schlag', schwebt: 'licht', wind: [-70, -20], n: 60, dunst: [.44, .50, .60] },
  licht: { pal: [[.90, 1, 1], [.20, .84, .92], [.03, .26, .50]], licht: 'blitz', schwebt: 'licht', wind: [0, -90], n: 110, hell: 1.1 },
  // Mausekönig: kaltes Stahlgrau, dazwischen schwarze Fetzen aus seinem Umhang
  // Sturmgrün: Gischt treibt durch die offene Rückwand herein
  ilsebill: { pal: [[.93, 1, .96], [.20, .90, .64], [.02, .24, .20]], licht: 'schild', schwebt: 'licht', wind: [-120, 34], schwer: 60, n: 90, dunst: [.14, .26, .25] },
  maus: { pal: [[1, .97, .84], [.86, .78, .46], [.20, .17, .10]], licht: 'schlag', schwebt: 'sand', wind: [-46, 18], schwer: 40, n: 80, farbe: [.16, .15, .18], dunst: [.20, .20, .22] },
  geist: { pal: [[.94, .88, 1], [.50, .24, 1], [.10, .02, .36]], licht: 'gift', schwebt: 'licht', wind: [-20, -60], n: 70, dunst: [.16, .09, .30] },
  teufel: { pal: [[1, .90, .70], [1, .28, .07], [.42, .03, .01]], licht: 'feuer', schwebt: 'glut', wind: [-10, -120], n: 100, dunst: [.22, .08, .06] },
  // Glühendes Eisen: Funken prasseln und springen weit, Rost rieselt im roten Schein
  heinrich: { pal: [[1, .88, .74], [.98, .26, .12], [.34, .02, .02]], licht: 'feuer', schwebt: 'glut', wind: [-46, 40], schwer: 70, n: 110, farbe: [.62, .20, .10], dunst: [.24, .07, .06], am: (st, x, y, b, k) => N.funken(st, x, b - 14, 34 * k, { pal: [[1, .95, .80], [1, .42, .14], [.44, .05, .01]], tempo: [260, 1300], winkel: [2.5, 4.2], boden: b, leben: [.4, 1.2] }) },
  // Der Tod: nur Licht, das kommt und geht. Nichts treibt, nichts wallt
  tod: { pal: [[1, 1, 1], [.76, .84, 1], [.22, .26, .36]], licht: 'heil', schwebt: 'licht', wind: [0, 0], n: 0, hell: .75 },
};
/** Zweierlei Licht (wie in einem Film bei Nacht): Am Einschlag glüht seine eigene Farbe, stark und eng. Die Welt dahinter sieht man in ihren EIGENEN Farben, weil von der Seite kurz fast weißes Licht über Boden, Mauern und Figuren streift und lange Schatten wirft. So wird der Platz hell, ohne einfarbig zu werden, und ist schnell wieder dunkel. */
const NACHT: V3 = [.80, .88, 1.04], welt = (R: Raum): V3 => [0, 1, 2].map(i => R.pal[0][i]! * .38 + NACHT[i]! * .62) as unknown as V3;
/** Schneller Schlag, kurzes Verglimmen: q Sekunden seit dem Treffer, d Dauer des Verglimmens. */ const puls = (q: number, d: number): number => Math.min(1, q / .035) * (.55 * Math.exp(-q / .09) + .7 * Math.exp(-q / d));
function erhellt(st: Stage, R: Raum, x: number, b: number, k: number, d: number): void {
  const c = welt(R), seite = x > 960 ? -640 : 640, K = k * (st.calm ? .5 : 1) * (st.r.ort === 'schlaf' ? .5 : 1); // Abendlicht und heller Stein: dort reicht wenig
  st.run(d * 3.6, (q, p) => { const s = 1.05 * K * puls(q, d) * Math.min(1, (1 - p) * 4); if (s < .02) return; st.r.lights.push({ x: x + seite + 90 * p, y: b - 470, r: 1500, s, c, h: 430 });
    if (R.n && !st.calm) for (let i = 0; i < 3; i++) st.r.wetter[i] = Math.min(1, st.r.wetter[i]! + .34 * K * puls(q, d * .8) * c[i as 0 | 1 | 2]); });
}
const weich = (x: number): number => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** `hit`: Sekunden bis zum Treffer, `stark`: starker Angriff. Liefert false, wenn der Boss hier keinen Eintrag hat. */
export function raumlicht(st: Stage, A: Actor, ziel: Actor, hit: number, stark: boolean): boolean {
  const R = RAUM[A.sprite]; if (!R) return false; const k = (R.hell ?? 1) * (stark ? 1.25 : 1), eile = st.tempo >= 4 || st.calm, still = !R.n, [ax, ab] = A.at(0), ay = ab - 60 * A.size;
  // Ausholen: Das Licht löst sich vom Boss und läuft ihm voraus
  st.run(hit, (_, p) => { const u = weich(p) ** 1.5, [zx, zy] = ziel.at(ziel.size * .5), x = ax + (zx - ax) * u, y = ay + (zy - ay) * u, s = (.25 + .75 * u) * k; st.r.lights.push({ x, y, r: 500 + 500 * u, s: s * .9, c: R.pal[1] }); if (!still) st.r.add.glow(x, y, 120, R.pal[1], .10 * s); });
  st.after(hit, () => {
    const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1], L = eile ? .7 : 1.05;
    leuchte(st, R.licht, x + 30, y - 40, R.pal, { r: 740, s: 2.0 * k, lang: L, h: 190, vx: still ? 0 : 200, vy: still ? 0 : -120 }); erhellt(st, R, x, b, k * (still ? .7 : 1), eile ? .16 : .34);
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
  marionette: { fadenab: [.6, 'er'], knoten: [.44, 'er'], sturz: [1.2, 'er'], aufzug: [1, 'er'] },
  zahnfee: { zange: [.95, 'opfer'], locker: [.36, 'er'], perlen: [1.15, 'er'] },
  frost: { einfrieren: [.7, 'opfer'], erstarrt: [.3, 'mitte'], tauen: [.25, 'mitte'], zapfenhieb: [.45, 'er'], eissturz: [1.2, 'er'] },
  taenzerin: { dreht: [.35, 'er'], aufspitze: [.4, 'er'], strauchelt: [.25, 'er'], gestuerzt: [1.4, 'er'], hochgerissen: [1.1, 'er'], wirbeltanz: [1.0, 'er'] },
  schwestern: { wankt: [.3, 'er'], getauscht: [.6, 'er'], reigen: [.7, 'er'], rankeriss: [1.3, 'er'], verbunden: [.9, 'er'] },
  menschenfresser: { teilweh: [.28, 'er'], handweg: [.9, 'er'], stiefelweg: [1.2, 'er'], augezu: [.45, 'er'], gepackt: [.6, 'opfer'], siebenmeilen: [.7, 'mitte'] },
  kater: { wette: [.7, 'er'], mitgehalten: [.35, 'er'], verspielt: [1.3, 'er'], kassiert: [.7, 'er'], totgestellt: [.4, 'er'], aufgesprungen: [1.1, 'er'] },
  froschkoenig: { kugelzu: [.45, 'mitte'], kugelweg: [.4, 'mitte'], kugelschwer: [.25, 'mitte'], kugelvoll: [.8, 'opfer'], kugelsturz: [1, 'er'], kugelgrab: [1, 'opfer'] },
  hans: { gespickt: [.3, 'opfer'], sackpfeife: [.7, 'er'], salve: [.4, 'er'], rausgerissen: [.55, 'er'], igelnackt: [1.2, 'er'], stachelkleid: [.9, 'er'] },
  machandel: { strophe: [.35, 'er'], federbrand: [.3, 'er'], muehlstein: [1.4, 'mitte'], absturz: [1.3, 'er'] },
  einhorn: { anlauf: [.7, 'er'], abgedraengt: [.25, 'er'], sturmlauf: [.5, 'er'], verrannt: [1.3, 'er'], speertief: [.7, 'er'], losgerissen: [.9, 'er'], vorbei: [.6, 'mitte'] },
  nixe: { hakenwurf: [.8, 'opfer'], zugruck: [.4, 'opfer'], gegenzug: [.3, 'mitte'], anland: [1.2, 'er'], untergang: [.6, 'opfer'] },
  altwolf: { offen: [1.1, 'er'], naht: [.6, 'er'], leckt: [.55, 'er'] },
  licht: { lichter: [.7, 'er'], echt: [.4, 'er'] },
  ilsebill: { giert: [.24, 'er'], wunsch: [1.0, 'er'], zuviel: [1.35, 'er'], vonvorn: [.7, 'er'] },
  maus: { satt: [.22, 'er'], erwacht: [.34, 'er'], rudel: [.95, 'mitte'], entthront: [1.15, 'er'], gekroent: [1, 'er'] },
  geist: { waechst: [.40, 'er'], schrumpft: [.30, 'er'], woge: [.9, 'mitte'], eingesaugt: [.95, 'er'], entkorkt: [1, 'er'], zersprungen: [1.2, 'er'] },
  teufel: { hoellenfeuer: [.75, 'er'], hochmut: [.75, 'er'], zins: [.6, 'er'], flamme: [.8, 'opfer'], zinsen: [.7, 'er'], haarriss: [1.2, 'er'], kahl: [1.1, 'er'] },
  heinrich: { eisenglut: [.34, 'er'], radlast: [.6, 'er'], bandbruch: [1.25, 'er'], herzbruch: [1.1, 'er'], herzschlag: [.3, 'er'] },
  tod: { sechs: [.5, 'mitte'], licht: [.8, 'mitte'] },
};
/** Eine Fähigkeit des Bosses lässt den Raum in seiner Farbe aufgehen, langsamer und weicher als ein Hieb. Einmal je Schritt `kind: 'chef'`, `vor`: Sekunden bis sie wirkt. */
export function faehigkeit(st: Stage, A: Actor, was: string, opfer: Actor, vor: number): void {
  const R = RAUM[A.sprite], F = FAEHIG[A.sprite]?.[was]; if (!R || !F) return; const [k, wo] = F, still = !R.n, eile = st.tempo >= 4 || st.calm, dur = eile ? .8 : 1.1 + .7 * k; if (k > .5) { st.glimmt = A; st.glimmtBis = st.t + vor + .7; }
  st.after(Math.max(0, vor - .15), () => {
    const z = wo === 'er' ? A.at(A.size * .5) : opfer.at(opfer.size * .5), x = wo === 'mitte' ? 1000 : z[0], y = wo === 'mitte' ? 480 : z[1], b = (wo === 'er' ? A : opfer).at(0)[1];
    st.run(dur, (q, p) => { const an = weich(q / .28) * (1 - weich((p - .2) / .8)) * k * (st.calm ? .5 : 1), s = 1.5 * an * (still ? 1 : .96 + .04 * Math.sin(q * 6)); if (s < .02) return; const c = R.pal[1];
      st.r.lights.push({ x, y: y - 30, r: 560 + 380 * Math.min(1, k), s: s * 1.15, c, h: 170 }); if (k > .5) st.r.lights.push({ x: x > 960 ? x - 700 : x + 700, y: 380, r: 1400, s: s * .62, c: welt(R), h: 380 });
      if (!still && !st.calm && k > .5) for (let i = 0; i < 3; i++) st.r.wetter[i] = Math.min(1, st.r.wetter[i]! + .2 * an * welt(R)[i as 0 | 1 | 2]); });
    if (still || k < .5) return;
    schweben(st, x, y - 20, [360, 170], R.n * .7 * k, R.schwebt, R.pal, { wind: R.wind, schwer: R.schwer ?? 0, boden: b + 30, dur: 2.4, ...(R.farbe ? { farbe: R.farbe } : {}) });
  });
}
