/** Nach einem Boss und nach einem Run: Der Besiegte verbrennt in seinem Bild, und der ganze Weg liegt als Reihe von Gesichtern da. */
import * as R from '../core/run.ts';
import type { ChefId, Run } from '../core/run.ts';
import { Brandbild, GLUT } from './brand.ts';
import { AKTE, aktVon } from './akte.ts';
import { CHEFTEXT } from './chef/texte.ts';
import { gesicht } from './eisen.ts';
import { icon } from './icons.ts';
import { zielbild } from './mapview.ts';

/** Alle Bosse des Wegs. `bis` ist die Etappe, in der man steht: davor ausgebrannt, danach nur Schatten.
 *  `felder` malt dazwischen die Stationen bis zum Ende, `neu` ist der eben Besiegte. Auf dem langen Weg sieht man nur die Etappen ringsum. */
export function kette(r: Run, bis: number, o: { felder?: boolean; neu?: number; ganz?: boolean } = {}): string {
  const n = r.route.length, ab = n <= 7 ? 0 : Math.max(0, Math.min(n - 7, bis - 3)), schau = r.route.slice(ab, ab + 7); let i = 0, akt = -1;
  const glied = (c: ChefId, k: number): string => {
    const e = ab + k, f = R.felder(c), stand = o.ganz ? f : Math.max(0, Math.min(f, r.stage - e * R.STAGES)), tot = o.ganz || e < bis, a = aktVon(c), titel = a !== akt ? AKTE[a].nr : ''; akt = a;
    const punkte = o.felder ? Array.from({ length: f - 1 }, (_, q) => `<b class="${q < stand ? 'war' : q === stand && e === bis ? 'fiel' : ''}" style="--i:${i++}"></b>`).join('') : ''; const j = i++;
    return `<span class="etappe ${tot ? 'tot' : e === bis ? 'jetzt' : 'fern'} ${e === o.neu ? 'neu' : ''} ${o.felder && !tot && e === bis && stand >= f - 1 ? 'sieger' : ''}" style="--i:${j}">${punkte ? `<em>${punkte}</em>` : ''}<span class="kopf">${titel ? `<small>${titel}</small>` : ''}${gesicht(c)}<strong>${tot || e === bis ? CHEFTEXT[c].kurz.replace(/^(der|die|das) /, '') : ''}</strong></span></span>`;
  };
  return `<div class="bosskette ${o.felder ? 'felder' : ''} n${schau.length}">${ab ? `<u>+${ab}</u>` : ''}${schau.map(glied).join('')}${ab + 7 < n ? `<u>+${n - ab - 7}</u>` : ''}</div>`;
}
/** Was hinter „Boss besiegt“ liegt: links sein Bild, rechts Beute und Weg. */
export const siegHtml = (r: Run, c: ChefId, o: { zaehne: number; kette: number }): string => `<div class="besiegt"><canvas width="760" height="1080"></canvas><i class="stempel">Besiegt</i></div>
  <div class="beute"><span style="--i:0"><b>+<q data-zahl="${o.zaehne}">${o.zaehne}</q>${icon('milchzahn')}</b>Zähne</span><span class="heil" style="--i:1"><b><q data-zahl="${r.hp}">${r.hp}</q>${icon('herz')}</b>wieder volles Leben</span><span style="--i:2"><b><q data-zahl="${o.kette}">${o.kette}</q></b>längste Kette</span></div>${kette(r, r.akt, { neu: r.akt - 1 })}`;
/** Startet den Brand im eben geöffneten Bildschirm. */
export async function verbrenne(s: ParentNode, c: ChefId, ruhig: boolean): Promise<void> {
  const l = s.querySelector<HTMLCanvasElement>('.besiegt canvas'); if (!l) return; const i = new Image(); i.src = zielbild(c)[0]; try { await i.decode(); } catch { return; } if (!l.isConnected) return;
  const b = new Brandbild(l, i, (g, w, h) => { g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, '#000'); v.addColorStop(.62, '#000'); v.addColorStop(1, '#0000'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  l.parentElement!.classList.add('da'); if (ruhig) b.male(.3); else b.brenne(1.1, 3.4, .4, GLUT);
}
/** Zahlen laufen hoch, eine nach der anderen. */
export function zaehle(s: ParentNode, ruhig: boolean): void {
  if (ruhig) return; const an = performance.now(); const l = [...s.querySelectorAll<HTMLElement>('[data-zahl]')].map((e, i) => ({ e, n: +e.dataset.zahl!, ab: .55 + i * .22 })); for (const x of l) x.e.textContent = '0';
  const bild = (): void => { const t = (performance.now() - an) / 1000; let offen = false; for (const x of l) { const k = Math.max(0, Math.min(1, (t - x.ab) / .8)); x.e.textContent = String(Math.round(x.n * (1 - (1 - k) ** 3))); offen ||= k < 1; } if (offen && l[0]?.e.isConnected) requestAnimationFrame(bild); }; if (l.length) bild();
}
