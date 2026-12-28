/** Rahmen für alle Auswahlbildschirme eines Runs: Lagerplatz dahinter, Stand oben rechts, unten die eigenen Karten.
 *  Zeigt die Maus auf eine Wahl, fällt deren Licht auf den Platz, und unten leuchtet, womit sie zusammenspielt. */
import { CARDS } from '../core/data.ts';
import type { CardId, TroopId } from '../core/data.ts';
import type { Run } from '../core/run.ts';
import { BILD } from './assets.ts';
import type { Lager } from './lager.ts';
import { spieltisch } from './kartenspiel.ts';
import type { Klang } from './kartenspiel.ts';
import { leisteHtml } from './leiste.ts';
import type { Opt } from './ui.ts';

const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(v => v ** 1.6) as [number, number, number]; };
export const kleinbild = (id: CardId): string => `<i class="st-${CARDS[id].stufe}" data-id="${id}" style="--b:url(${BILD['karte_' + id] ?? ''})"><span>${CARDS[id].name}</span></i>`;
export interface Platzwahl { run: Run; lager: Lager; /** Der Platz ist zu sehen. Sonst bleibt der Ort dahinter stehen und wird nur dunkel. */ platz: boolean; deck: () => void; ruhig: boolean; auto: boolean; klang: Klang; }
export function rahmen(s: HTMLElement, opts: Opt[], o: Platzwahl): void {
  const box = s.querySelector<HTMLElement>('.opts')!, r = o.run, karten = s.classList.contains('cards') && !s.classList.contains('viele'); s.classList.add('rund'); if (!o.platz) s.classList.add('ueber');
  s.insertAdjacentHTML('beforeend', leisteHtml(r) + (karten && r.cards.length ? `<div class="hand"><small>Deine Karten</small><div>${r.cards.map(kleinbild).join('')}</div></div>` : '')); s.querySelector<HTMLElement>('.leiste .deck')!.onclick = o.deck;
  const eigene = [...s.querySelectorAll<HTMLElement>('[data-id]')], knopf = [...box.children] as HTMLElement[]; if (opts.length > 10 && s.classList.contains('viele')) { box.classList.add('rollt'); const y = () => { box.classList.toggle('ende', box.scrollTop + box.clientHeight >= box.scrollHeight - 8); }; box.onscroll = y; }
  let tisch: ReturnType<typeof spieltisch> | undefined, blitz = 0;
  /** Grundlicht: jede Wahl gibt ein wenig von ihrer Farbe ab, die gezeigte viel. */
  const licht = (hot: number): void => {
    if (o.platz) o.lager.strahl = opts.slice(0, 8).map((x, i) => { const b = knopf[i]!, q = b.getBoundingClientRect(), k = innerWidth ? Math.min(innerWidth / 1920, innerHeight / 1080) : 1, x0 = (q.left + q.width / 2 - (innerWidth - 1920 * k) / 2) / k; return { x: x0, r: s.classList.contains('lagerplatz') ? 210 : Math.max(150, q.width / k * .62), s: x.off ? 0 : i === hot ? 2.6 * o.lager.daempft : hot >= 0 ? .10 : s.classList.contains('lagerplatz') ? i === 2 ? 1.5 : .75 : .42, c: rgb(x.col ?? '#ffb45a') }; });
    const l = opts[hot]?.passt; s.classList.toggle('zeigt', !!l?.length); for (const e of eigene) e.classList.toggle('passt', !!l?.includes(e.dataset.id as CardId | TroopId)); tisch?.faeden(hot, eigene.filter(e => e.classList.contains('passt')));
  };
  knopf.forEach((b, i) => {
    b.addEventListener('pointerenter', () => { if (!s.classList.contains('nimmt')) licht(i); }); b.addEventListener('pointerleave', () => { if (!s.classList.contains('nimmt')) licht(-1); b.style.removeProperty('--rx'); b.style.removeProperty('--ry'); });
    if (b.classList.contains('card') && !o.ruhig) b.addEventListener('pointermove', e => { const q = b.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height; b.style.setProperty('--ry', `${((x - .5) * 9).toFixed(2)}deg`); b.style.setProperty('--rx', `${((.5 - y) * 7).toFixed(2)}deg`); b.style.setProperty('--mx', `${x * 100}%`); b.style.setProperty('--my', `${y * 100}%`); });
  });
  requestAnimationFrame(() => {
    if (!s.isConnected) return; licht(-1); if (o.ruhig || o.auto || !(s.classList.contains('cards') || s.classList.contains('laden'))) return;
    // Deckt sich eine Karte auf oder fällt ein Hammerschlag, blitzt ihr Licht über den ganzen Platz
    tisch = spieltisch(s, opts, { ruhig: o.ruhig, klang: o.klang, fertig: () => { clearTimeout(blitz); if (!s.classList.contains('nimmt')) licht(knopf.findIndex(b => b.matches(':hover'))); }, licht: (i, k) => { const l = o.platz ? o.lager.strahl[i] : undefined; if (!l) return; l.s = k * o.lager.daempft; l.r = 420; clearTimeout(blitz); blitz = window.setTimeout(() => licht(-1), 260); } });
  });
}
