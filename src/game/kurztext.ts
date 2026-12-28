import * as R from '../core/run.ts';
import { DAUER } from '../core/ereignisse.ts';
/** Kurze Texte für die Antworten der Ereignisse: was man bekommt, was es kostet, wie sicher es ist. Ohne Bildschirm. */
export interface Antwort { text: string; /** Was man bekommt, bei einer Chance mit dem Gegenteil dahinter. */ gewinn: string; /** Alles, was es kostet, und was noch dazugehört. */ rest: string; chance: number; zu: string; }
const pz = (n: number): string => `${Math.round(n * 100)} %`;
const istPreis = (e: R.Effect): boolean => e.t === 'hurt' || e.t === 'weg' || e.t === 'truppeWeg' || e.t === 'maxHp' && e.n < 0;
/** Preis nach dem Wort „kostet“. */
const preis = (e: R.Effect): string => e.t === 'hurt' ? `${pz(e.pct)} Leben` : e.t === 'maxHp' ? `${-e.n} Höchstleben` : e.t === 'weg' ? 'eine Karte' : e.t === 'truppeWeg' ? 'einen Gefährten' : '';
const KARTE = ['eine Karte dazu', 'eine seltene Karte oder besser', 'eine Karte, möglichst episch oder besser', 'eine Karte, möglichst legendär'];
/** Wirkung für sich allein, auch als Ergebnis zu lesen. */
export function wirkung(e: R.Effect): string {
  switch (e.t) {
    case 'heal': return `${pz(e.pct)} Leben zurück`; case 'hurt': return `${pz(e.pct)} weniger Leben`; case 'maxHp': return `${Math.abs(e.n)} ${e.n > 0 ? 'mehr' : 'weniger'} Höchstleben`;
    case 'zaehne': return `${e.n} Zähne`; case 'nothing': return 'nichts'; case 'card': return KARTE[e.ab ?? 0] ?? KARTE[0]!; case 'besser': return 'eine Karte verbessern';
    case 'wunsch': return 'eine Karte der Art, die du dir wünschst'; case 'blick': return `${e.n}-mal fünf Karten zur Wahl statt drei`; case 'zaehneMal': return e.k > 1 ? 'doppelt so viele Zähne' : 'die Hälfte deiner Zähne ist weg';
    case 'zurueck': return 'volles Leben, dafür ist deine letzte Karte weg'; case 'tausch': return 'eine Karte gegen eine seltenere'; case 'truppe': return 'ein neuer Gefährte'; case 'weg': return 'eine Karte ist weg'; case 'truppeWeg': return 'ein Gefährte bleibt zurück';
    case 'pakt': return 'der nächste Kampf wird schwerer, bringt aber doppelt Zähne und verbessert eine Karte'; case 'kampf': return `ein Kampf${e.beute.length ? `, danach ${liste(e.beute)}` : ''}`;
    case 'runde': return e.was; case 'zins': return `${e.n} Zähne mehr nach jedem gewonnenen Kampf`; case 'pech': return 'Pech: Kämpfe heilen dich nur halb, bis der nächste Boss fällt'; case 'teuer': return `im Shop kostet alles ${pz(DAUER.teuer - 1)} mehr`;
    case 'verspinnen': return 'aus zwei Karten eine seltenere, schon verbessert'; case 'begleiter': return 'er kegelt im nächsten Kampf für dich mit'; case 'schlaeft': return 'eine deiner Karten schläft im nächsten Kampf';
    case 'relikt': return 'ein Relikt, eins aus dreien';
  }
}
const und = (l: string[]): string => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`;
export function liste(l: R.Effect[]): string {
  const aus: string[] = [], n = (t: string): number => l.filter(e => e.t === t && !(e.t === 'card' && e.ab)).length;
  if (n('besser') > 1) aus.push('zwei Karten verbessern'); if (n('card') > 1) aus.push('zwei Karten dazu');
  for (const e of l) if (!(e.t === 'besser' && n('besser') > 1 || e.t === 'card' && !e.ab && n('card') > 1)) aus.push(wirkung(e));
  return und(aus);
}
const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export function antwort(r: R.Run, w: R.Choice): Antwort {
  const k = R.chance(r, w), g = R.gibtNochKarte(w.win), s = R.gibtNochKarte(w.lose), echt = (l: R.Effect[], karte: boolean): R.Effect[] => karte ? l.filter(e => e.t !== 'nothing') : l; // „Nichts“ stimmt nicht, wenn es noch eine Karte gibt
  const gut = echt(w.win.filter(e => !istPreis(e)), g), sonst = echt(w.lose, s && !g), kostet = [...w.preis ? [`${w.preis} Zähne`] : [], ...w.win.filter(istPreis).map(preis)], rest: string[] = [];
  if (kostet.length) rest.push(`kostet ${und(kostet)}`);
  if (w.chance >= 1) { if (g) rest.push(gut.length ? 'dazu eine normale Karte' : ''); } else if (g && s) rest.push('immer dazu eine normale Karte'); else if (g) rest.push('klappt es, dazu eine normale Karte'); else if (s && sonst.length) rest.push('sonst immerhin eine normale Karte');
  if (k > w.chance) rest.push(`dein Glück: ${pz(k - w.chance)} mehr Chance`);
  const was = gut.length ? liste(gut) : g ? 'eine normale Karte' : 'nichts';
  return { text: w.text, chance: k, zu: R.fehlt(r, w) ?? '', gewinn: w.chance < 1 ? `<b>${pz(k)}:</b> ${was}, sonst ${sonst.length ? liste(sonst) : 'eine normale Karte'}` : gross(was), rest: rest.filter(Boolean).map(gross).join('. ') };
}
/** Eine Antwort als Beschriftung, überall gleich aufgebaut. Wie sie aussieht, bestimmt allein das Ereignis (`web/szenen.css`). */
export const antwortHtml = (a: Antwort): string => fest(`<h3>${a.text}</h3><p>${a.gewinn}</p>${a.rest || a.zu ? `<small>${a.zu ? `<i>${a.zu}</i>` : a.rest}</small>` : ''}`);
/** Zahl und Einheit bleiben in einer Zeile. */
export const fest = (s: string): string => s.replace(/(\d) (%|Zähne|Leben)/g, '$1\u00a0$2');
