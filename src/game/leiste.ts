/** Der Stand des Runs, überall gleich und immer oben rechts: Leben, Zähne, Gefährten, eigene Karten. */
import { TROOPS } from '../core/data.ts';
import type { Run } from '../core/run.ts';
import { BILD } from './assets.ts';
import { balken, gesicht, TRAEGERBILD } from './eisen.ts';
import { icon } from './icons.ts';

export const leisteHtml = (r: Run, deck = true): string => {
  const p = Math.max(0, Math.min(1, r.hp / r.maxHp));
  return `<div class="leiste">${gesicht(TRAEGERBILD[r.spiel ?? 'kerzen'])}<span class="lz leben" title="Leben">${balken(p, `${r.hp}<small> von ${r.maxHp}</small>`)}</span><span class="lz" title="Zähne"><b class="zz">${r.zaehne}</b>${icon('milchzahn')}</span>${r.troops.length ? `<span class="gf">${r.troops.map(t => `<i class="${t.hp > 0 ? '' : 'aus'}" data-id="${t.id}" title="${TROOPS[t.id].name}${t.hp > 0 ? '' : ', ohnmächtig bis zum Lagerfeuer'}"><img src="${BILD['p_' + t.id] ?? ''}" alt=""></i>`).join('')}</span>` : ''}${deck ? `<button class="deck platte">Karten<b>${r.cards.length}</b></button>` : ''}</div>`;
};
