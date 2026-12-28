/** Der Stand des Runs, überall gleich und immer oben rechts: Leben, Zähne, Gefährten, eigene Karten. */
import { CARDS, TROOPS } from '../core/data.ts';
import type { Run } from '../core/run.ts';
import { BILD } from './assets.ts';
import { balken, gesicht, TRAEGERBILD } from './eisen.ts';
import { icon } from './icons.ts';

let neu = 0;
/** Nach einem Kampf: Die nächste Leiste zeigt einmal, wie das Leben um `n` steigt. */
export const heilt = (n: number): void => { neu = Math.max(0, n); };

/** Was aus Ereignissen noch nachwirkt, als kleine Zeile unter dem Leben. */
const wirktNach = (r: Run): string => { const l = [r.zins && ['milchzahn', `+${r.zins} nach jedem Kampf`], r.pech && ['tropfen', 'Pech bis zum Boss'], r.teuer && ['wolfskopf', 'Bärenpelz'], r.begleiter && ['schaedel', 'Kegelbruder'], ...(r.schlaeft ?? []).map(c => ['irr', `${CARDS[c].name} schläft`])].filter((x): x is string[] => !!x); return l.length ? `<span class="nach">${l.map(([i, s]) => `<i>${icon(i!)}${s}</i>`).join('')}</span>` : ''; };

export const leisteHtml = (r: Run, deck = true): string => {
  const p = Math.max(0, Math.min(1, r.hp / r.maxHp)), plus = neu; neu = 0;
  return `<div class="leiste">${gesicht(TRAEGERBILD[r.spiel ?? 'kerzen'])}<span class="lz leben${plus ? ' heilt' : ''}" style="--von:${Math.max(0, p - plus / r.maxHp) * 100}%" title="Leben">${balken(p, `${r.hp}<small> von ${r.maxHp}</small>`)}${plus ? `<b class="dazu">+${plus}</b>` : ''}</span><span class="lz" title="Zähne"><b class="zz">${r.zaehne}</b>${icon('milchzahn')}</span>${r.troops.length ? `<span class="gf">${r.troops.map(t => `<i data-id="${t.id}" title="${TROOPS[t.id].name}"><img src="${BILD['p_' + t.id] ?? ''}" alt=""></i>`).join('')}</span>` : ''}${deck ? `<button class="deck platte">Karten<b>${r.cards.length}</b></button>` : ''}${wirktNach(r)}</div>`;
};
