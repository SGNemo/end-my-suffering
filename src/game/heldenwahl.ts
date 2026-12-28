/** Bühne der Heldenwahl: Einer steht groß im Licht seines Orts, daneben seine Regel und seine fünf eigenen Karten, unten die Reihe aller.
 *  Ein Klick in die Reihe holt den nächsten auf die Bühne, „Losziehen“ nimmt ihn mit. Wer noch gesperrt ist, steht als Schatten da und sagt, was fehlt. */
import { BUILDS, BUILD_IDS } from '../core/builds.ts';
import { CARDS, CARD_IDS } from '../core/data.ts';
import type { Meta } from '../core/run.ts';
import { BILD } from './assets.ts';
import { gesicht } from './eisen.ts';
import { HELDEN, HELD_IDS } from './helden.ts';
import type { HeldEintrag, HeldId } from './helden.ts';
import { glut, nebel } from './intro.ts';
import { cardHtml, stufeCls } from './ui.ts';
import { COL } from './icons.ts';

type C3 = [number, number, number];
/** Dunst (d) und Funken (f) in der Farbe des Helden. */
const F: Record<HeldId, { d: C3; f: C3; n: number }> = { prinz: { d: [120, 84, 46], f: [255, 150, 50], n: 26 }, grab: { d: [70, 110, 170], f: [90, 180, 255], n: 10 }, russ: { d: [104, 84, 140], f: [200, 120, 255], n: 16 }, schneid: { d: [120, 44, 52], f: [255, 60, 70], n: 9 }, rot: { d: [120, 66, 44], f: [255, 110, 40], n: 14 }, tromm: { d: [112, 96, 60], f: [255, 200, 60], n: 8 } };
/** Wo der Held im Bild steht: Größe, dann Mitte und Oberkante auf dem Schirm. Wer breit ausholt, steht kleiner. */
const STAND: Record<HeldId, [number, number, number]> = { prinz: [1330, 560, 10], grab: [1270, 560, 14], russ: [1290, 520, 0], schneid: [1270, 560, 6], rot: [1290, 560, 0], tromm: [1290, 560, 0] };
const eigene = (h: HeldEintrag) => CARD_IDS.filter(c => CARDS[c].eigen === h.spiel);

export const heldenExtra = (da: HeldId[], finster: boolean): string => `<div class="orte">${HELD_IDS.map(id => `<img src="${BILD[`wahlort_${id}`] ?? ''}" alt="" draggable="false">`).join('')}<canvas width="1920" height="1080"></canvas></div>
  <div class="figur"></div><div class="steckbrief"></div>${finster ? '<div class="finsterwahl"></div>' : ''}
  <div class="reihe">${HELD_IDS.map((id, i) => `<button class="held ${da.includes(id) ? '' : 'zu'}" data-held="${id}" style="--c:${HELDEN[id].farbe};--i:${i}" aria-label="${HELDEN[id].name}">${gesicht(id)}<span>${HELDEN[id].name.replace('Der ', '')}</span></button>`).join('')}</div>`;

export interface Wahl { meta: Meta; da: HeldId[]; start: HeldId; ruhig: () => boolean; tick: (f: (dt: number) => boolean) => void; klick: () => void; }
/** Belebt den Bildschirm. Die Rückgabe sagt, wer gerade auf der Bühne steht. */
export function heldenBuehne(w: HTMLElement, o: Wahl): () => HeldId {
  const orte = [...w.querySelectorAll<HTMLElement>('.orte img')], g = w.querySelector('canvas')!.getContext('2d')!, figur = w.querySelector<HTMLElement>('.figur')!, brief = w.querySelector<HTMLElement>('.steckbrief')!, los = w.querySelector<HTMLButtonElement>('.opt.haupt')!, knopf = [...w.querySelectorAll<HTMLElement>('.held')]; let auf = o.start, t = 0, k = 0;
  const zeig = (id: HeldId, erst = false): void => {
    if (id === auf && !erst) return; auf = id; k = 0; const h: HeldEintrag = HELDEN[id], frei = o.da.includes(id), [gr, x, y] = STAND[id]; w.style.setProperty('--h', h.farbe); w.classList.toggle('gesperrt', !frei);
    orte.forEach((b, n) => b.classList.toggle('da', HELD_IDS[n] === id)); knopf.forEach(b => b.classList.toggle('auf', b.dataset.held === id));
    for (const a of [...figur.children] as HTMLElement[]) { a.classList.add('ab'); setTimeout(() => a.remove(), 340); }
    const neu = document.createElement('div'); neu.className = 'steht'; neu.style.cssText = `height:${gr}px;width:${gr * .6}px;left:${x}px;top:${y}px`; neu.innerHTML = `<img class="schein" src="${BILD[`wahl_${id}`] ?? ''}" alt="" draggable="false"><img src="${BILD[`wahl_${id}`] ?? BILD[h.bild] ?? ''}" alt="" draggable="false">`; figur.append(neu);
    const karten = eigene(h), name = h.name.startsWith('Der ') ? `<small>Der</small>${h.name.slice(4)}` : h.name, tat = h.tat;
    brief.innerHTML = frei ? `<h3>${name}</h3><p>${h.satz}</p><div class="stark"><small>Stark mit</small>${BUILD_IDS.filter(b => BUILDS[b].eigen.some(c => CARDS[c].eigen === h.spiel)).map(b => `<b>${BUILDS[b].name}</b>`).join('')}</div><div class="fuenf"><small>Diese Karten findet nur ${h.name.startsWith('Der ') ? 'er' : 'sie'}</small><div>${karten.map((c, i) => `<span class="${stufeCls(c)}" style="--i:${i};--b:url(${BILD['karte_' + c] ?? ''});--c:${COL[CARDS[c].farbe]}"><i></i><em>${CARDS[c].name}</em><span class="card klein ${stufeCls(c)}">${cardHtml(c)}</span></span>`).join('')}</div></div>`
      : `<h3>${name}</h3><p>${tat?.text ?? ''}</p><div class="fort"><i style="--n:${tat ? Math.min(1, tat.stand(o.meta) / tat.ziel) : 0}"></i><b>${tat ? `${Math.min(tat.ziel, tat.stand(o.meta))} von ${tat.ziel}` : ''}</b></div><div class="fuenf"><small>Bringt fünf eigene Karten mit</small><div>${karten.map((_, i) => `<span class="ver" style="--i:${i};--b:url(${BILD.karte_ruecken ?? ''})"><i></i></span>`).join('')}</div></div>`;
    los.disabled = !frei; los.innerHTML = frei ? 'Losziehen' : 'Noch gesperrt'; if (!erst) o.klick();
  };
  zeig(auf, true); for (const b of knopf) b.onclick = () => zeig(b.dataset.held as HeldId);
  w.addEventListener('pointermove', e => { w.style.setProperty('--mx', String(e.clientX / innerWidth * 2 - 1)); w.style.setProperty('--my', String(e.clientY / innerHeight * 2 - 1)); });
  const male = (): void => { const f = F[auf], j = HELD_IDS.indexOf(auf); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1920, 1080); nebel(g, t, 640, 460, .6 * k, 26, f.d); glut(g, t * .7, f.n + 6, 5, 7 + j * 13, k, f.f); };
  k = 1; male(); o.tick(dt => { if (!w.isConnected || w.classList.contains('weg')) return false; if (o.ruhig()) return true; t += dt; k = Math.min(1, k + dt * 1.4); male(); return true; });
  return () => auf;
}
