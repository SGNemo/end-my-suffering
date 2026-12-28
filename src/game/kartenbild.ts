/** Aussehen der Karten: ganzes Bild, Metallrahmen je Seltenheit und kleine einfarbige Zeichen, die sagen, was auslöst und was daraus wird. */
import { CARDS } from '../core/data.ts';
import type { CardId, Sig } from '../core/data.ts';
import { BILD } from './assets.ts';

export type Zeichen = Sig | 'getroffen' | 'kette';
/** Name (steht beim Zeigen dran), Farbe, Form im 48er Feld, Löcher über evenodd. */
const Z: Record<Zeichen, [string, string, string]> = {
  treffer: ['Hieb', '#e8e2d8', 'M41 5 38 15 19.5 33.5 14.5 28.5 33 10ZM10 26.5 21.5 38 18.8 40.7 15.8 37.7 9.5 44 4 38.5 10.3 32.2 7.3 29.2Z'],
  blutung: ['Blutung', '#ff4a4a', 'M24 3.5C30 14 37 21 37 30.5A13 13 0 0 1 11 30.5C11 21 18 14 24 3.5ZM16 30C15.5 35.5 19 39 23 39.5 20 37 18.5 34 18.8 30.3Z'],
  blitz: ['Blitz', '#ffc84a', 'M29.5 3 9.5 27H20.5L16 45 38.5 19.5H26.5Z'],
  schild: ['Schild', '#3fe0d2', 'M24 3.5 41 9C41.5 26 36.5 37 24 44.5 11.5 37 6.5 26 7 9ZM24 9.2 12 13C12.3 25 15.7 32.8 24 38.5Z'],
  heilung: ['Heilung', '#7fe07a', 'M24 43C10 33 4.5 25.5 5 17.5 5.4 11 10.2 7 15.3 7 19.2 7 22.3 9.2 24 12.5 25.7 9.2 28.8 7 32.7 7 37.8 7 42.6 11 43 17.5 43.5 25.5 38 33 24 43ZM21.5 16V21.5H16V26.5H21.5V32H26.5V26.5H32V21.5H26.5V16Z'],
  tod: ['Ein Gegner stirbt', '#d8cfc0', 'M24 4C35 4 42 11.5 42 21.5 42 27.5 39.5 31 35.5 33V42.5H30.5V38H27V42.5H21V38H17.5V42.5H12.5V33C8.5 31 6 27.5 6 21.5 6 11.5 13 4 24 4ZM16.5 18.5A5 5.5 0 1 0 16.5 29.5 5 5.5 0 1 0 16.5 18.5ZM31.5 18.5A5 5.5 0 1 0 31.5 29.5 5 5.5 0 1 0 31.5 18.5ZM24 27.5 21.5 33H26.5Z'],
  gift: ['Gift', '#b774ff', 'M18 4H30V8H28.5V17L39.5 36.5C41.5 40.5 39 44.5 34.5 44.5H13.5C9 44.5 6.5 40.5 8.5 36.5L19.5 17V8H18ZM20.5 24 16 32H32L27.5 24ZM19 35.5A2.5 2.5 0 1 0 19 40.5 2.5 2.5 0 1 0 19 35.5ZM28.5 34A2 2 0 1 0 28.5 38 2 2 0 1 0 28.5 34Z'],
  krit: ['Kritischer Treffer', '#ff7fb8', 'M24 2 27.5 17.5 38 10 30.5 20.5 46 24 30.5 27.5 38 38 27.5 30.5 24 46 20.5 30.5 10 38 17.5 27.5 2 24 17.5 20.5 10 10 20.5 17.5ZM24 20.5A3.5 3.5 0 1 0 24 27.5 3.5 3.5 0 1 0 24 20.5Z'],
  trupp: ['Truppen', '#8fb4ff', 'M12.5 17A5 6.5 0 1 0 12.6 17ZM35.5 17A5 6.5 0 1 0 35.6 17ZM19 5A5 7 0 1 0 19.1 5ZM29 5A5 7 0 1 0 29.1 5ZM24 23C31 23 37 31 36.5 37 36 42 31 43 24 41 17 43 12 42 11.5 37 11 31 17 23 24 23Z'],
  feuer: ['Feuer', '#ff8a3a', 'M25 2C27 11 38.5 17 38.5 30 38.5 38.5 32 45 24 45 16 45 9.5 38.5 9.5 30 9.5 23 14 19.5 15.5 13.5 19 16 20.5 18.5 20.8 21.8 25 16.5 26.5 9.5 25 2ZM24.5 25C24 29 18.5 31 18.5 36 18.5 39 21 41 24 41 27 41 29.5 39 29.5 36 29.5 32 26 29.5 24.5 25Z'],
  getroffen: ['Du wirst getroffen', '#c9b9a8', 'M3 21H20V13L33 24 20 35V27H3ZM36 6H42C46 16 46 32 42 42H36C40 32 40 16 36 6Z'],
  kette: ['Kette', '#ffd98a', 'M19 15H13A9 9 0 0 0 13 33H19V28.5H13A4.5 4.5 0 0 1 13 19.5H19ZM29 15H35A9 9 0 0 1 35 33H29V28.5H35A4.5 4.5 0 0 0 35 19.5H29ZM16 21.8H32V26.2H16Z'],
};
/** Wo die Signale der Regeln nicht das zeigen, was auf der Karte steht. */
const ANDERS: Partial<Record<CardId, [Zeichen[], Zeichen[]]>> = {
  henker: [['treffer'], ['blutung']], scherben: [['schild'], ['treffer']], kochblut: [['feuer'], ['blutung']], stichflamme: [['gift', 'feuer'], ['treffer']], zehren: [['heilung'], ['treffer']], pestbombe: [['gift'], ['treffer']],
  zweites: [['tod'], ['heilung']], schwarz: [['getroffen'], ['treffer']], crescendo: [['kette'], ['treffer']], nachhall: [['kette'], ['kette']], meute: [['treffer'], ['trupp']], wirbel: [['treffer'], ['krit']],
  schnitt: [['krit'], ['blutung']], donnerauge: [['krit'], ['blitz']], himmel: [['blutung'], ['blitz']], fackel: [['treffer'], ['feuer']], ansteckung: [['tod'], ['blutung']], sporen: [['tod'], ['gift']], giftblitz: [['blitz'], ['gift']],
  wachsklinge: [['treffer'], ['feuer']], laternenglas: [['kette'], ['schild']], ewigeslicht: [[], ['feuer']], kehrseite: [[], ['treffer']], straehne: [['krit'], ['kette']], frischeerde: [['tod'], ['trupp']], massengrab: [['tod'], ['trupp']], doppeltnichts: [['treffer'], ['krit']], trommelwirbel: [['treffer'], ['treffer']], gleichschritt: [['treffer'], ['trupp']], donnerfell: [['treffer'], ['blitz']], zugabe: [['tod'], ['treffer']], generalmarsch: [['treffer'], ['kette']], vomweg: [['kette'], ['kette']], grossezaehne: [['kette'], ['treffer']], wolfsstunde: [['kette'], ['treffer']],
};
/** Auslöser und Folge einer Karte. Karten, die immer wirken, haben nur die Folge. */
export function zeichen(id: CardId): [Zeichen[], Zeichen[]] {
  const c = CARDS[id], a = ANDERS[id]; if (a) return a;
  const folge: Zeichen[] = c.makes.length ? c.makes : [c.farbe];
  return !c.wenn ? [[], folge] : [c.on.length ? c.on : c.wenn.includes('getroffen wirst') ? ['getroffen'] : [], folge];
}
const ring = (k: Zeichen): string => `<span class="zi" style="--z:${Z[k][1]}" title="${Z[k][0]}"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill-rule="evenodd" d="${Z[k][2]}"/></svg></span>`;
export const zeichenHtml = (id: CardId): string => { const [a, b] = zeichen(id); return `<span class="zk">${a.map(ring).join('')}${a.length ? '<i></i>' : ''}${b.map(ring).join('')}</span>`; };
/** Bild ganz unten, Rahmen ganz oben, dazwischen liegt der Text. */
export const kartenBild = (id: CardId, text: string): string => `<img class="kb" src="${BILD['karte_' + id] ?? ''}" alt="" draggable="false">${text}<span class="kr" style="border-image-source:url(${BILD['rahmen_' + CARDS[id].stufe] ?? ''})"></span>`;
