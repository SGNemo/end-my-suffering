/** Das Herdfeuer als eigener Ort: Hier gibt man nach einem Run die Glut aus und sieht, was als Nächstes auf einen wartet.
 *  Regeln und Preise stehen in `core/herdfeuer.ts` und `core/data.ts`, hier steht nur die Darstellung. */
import { BUILDS, BUILD_IDS, type BuildId } from '../core/builds.ts';
import { CARDS, EWIG, FINSTERNIS, HERD, STUFEN_IDS, TROOPS, TROOP_IDS, type CardId, type StufenId } from '../core/data.ts';
import * as H from '../core/herdfeuer.ts';
import type { Meta, Tat } from '../core/herdfeuer.ts';
import { sfx } from './audio.ts';
import { BILD } from './assets.ts';
import { HELDEN, HELD_IDS, type HeldEintrag } from './helden.ts';
import { icon } from './icons.ts';
import { glut, schein } from './intro.ts';

export type Seite = 'staerke' | 'builds' | 'taten' | 'finster';
const NAMEN: Record<Seite, string> = { staerke: 'Stärke', builds: 'Builds', taten: 'Taten', finster: 'Finsternis' };
const BILDCHEN: Record<StufenId, string> = { leben: 'herz', hieb: 'axt', beutel: 'milchzahn', weitblick: 'irr', rast: 'glut' };
/** Wie sich ein Build spielt, in einem Satz. */
const SPIELT: Record<BuildId, [string, string]> = {
  gewitter: ['#ffc533', 'Blutende ziehen Blitze an.'], donner: ['#ffe07a', 'Blitze laden einen riesigen Hieb.'],
  henker: ['#ff4a50', 'Blutung sammeln, dann platzt sie.'], blutpanzer: ['#ff7d6a', 'Blut heilt, Heilung wird zum Schild.'],
  ruestung: ['#1fd0c0', 'Einstecken, bis es zurückblitzt.'], meute: ['#f0c48a', 'Deine Gefährten greifen vereint an.'],
  klingen: ['#ff6fae', 'Schnell und fast immer kritisch.'], brand: ['#ff8a3a', 'Alles anzünden, dann warten.'],
  seuche: ['#b06bff', 'Gift stapeln, bis es überspringt.'], jagd: ['#ff8a3c', 'Lange Ketten wecken den Wolf.'],
};
/** Ausschnitt des Fotos (`p_build_<id>`, vom Auftraggeber) auf der Kachel: Breite in Prozent, dann welcher Teil zu sehen ist (x, y in Prozent). */
const SITZ: Record<BuildId, string> = { gewitter: '150% auto;50% 12%', donner: '150% auto;50% 26%', henker: '118% auto;50% 45%', blutpanzer: '165% auto;50% 44%', ruestung: '145% auto;50% 42%', meute: '135% auto;40% 32%', klingen: '112% auto;50% 62%', brand: '140% auto;48% 74%', seuche: '165% auto;52% 64%', jagd: '150% auto;50% 72%' };
/** Wo im Bild das Feuer brennt, und wo die abgetrennte Flamme sitzt (Zeile von `tools/art/titel/herdfeuer.py`). */
const FEUER = { x: 1531, y: 650 }, FLAMME = { x: 1368, y: 394, b: 326, h: 397 };
export interface Herdwahl { meta: Meta; ruhig: boolean; /** Text des Knopfs, der hier wegführt. */ los: string; seite?: Seite; /** Nach jedem Kauf, zum Speichern. */ gekauft: () => void; tick: (f: (dt: number) => boolean) => void; }

const preis = (m: Meta, k: number): string => `<span class="kosten ${m.glut >= k ? 'geht' : ''}">${icon('glut')}<b>${k}</b></span>`;
const mal = (text: string, n: number | string): string => text.replace('#', String(n));
/** Ein Ziel mit Bild, Aufgabe und Fortschritt. */
const ziel = (m: Meta, name: string, art: string, bild: string, t: Tat | undefined): string => { const da = !t || H.geschafft(m, t), n = t ? Math.min(t.ziel, t.stand(m)) : 0; return `<div class="tat ${da ? 'da' : ''}"><i><img src="${bild}" alt="" draggable="false"></i><div><small>${art}</small><h3>${name}</h3><p>${da ? (t ? 'Geschafft. Ist ab jetzt dabei.' : 'Von Anfang an dabei.') : t!.text}</p>${da ? '' : `<span class="weit"><em style="--n:${n / t!.ziel}"></em><b>${n} von ${t!.ziel}</b></span>`}</div></div>`; };

const SEITEN: Record<Seite, (m: Meta) => string> = {
  staerke: m => STUFEN_IDS.map(id => {
    const h = HERD[id], n = H.stufe(m, id), k = H.stufenPreis(m, id), voll = k === null;
    return `<button class="zeile2 ${voll ? 'voll' : ''}" data-k="${id}" data-kauf="stufe:${id}" ${voll || m.glut < k ? 'disabled' : ''}><span class="z">${icon(BILDCHEN[id])}</span><span class="t"><h3>${h.name}</h3><p>${voll ? `Ganz ausgebaut: ${mal(h.text, H.herdWert(m, id))}` : mal(h.text, h.wert[n]!)}</p></span><span class="punkte">${h.kosten.map((_, i) => `<i class="${i < n ? 'an' : ''}"></i>`).join('')}</span>${voll ? '' : preis(m, k)}</button>`;
  }).join('') + (() => { const k = H.ewigPreis(m); return k === null ? '' : `<button class="zeile2 ewig" data-k="ewig" data-kauf="ewig" ${m.glut < k ? 'disabled' : ''}><span class="z">${icon('feuer')}</span><span class="t"><h3>Ewige Glut</h3><p>+${EWIG.leben} Leben, ohne Ende${m.ewig ? `. Bisher ${m.ewig} Mal` : ''}</p></span>${preis(m, k)}</button>`; })(),
  builds: m => { const k = H.buildPreis(m); return `<div class="buildliste">${[...BUILD_IDS].sort((a, b) => +(b in H.GEKAUFT) - +(a in H.GEKAUFT)).map(b => {
    const zu = b in H.GEKAUFT && !m.builds.includes(b), karten: readonly CardId[] = b in H.GEKAUFT ? H.GEKAUFT[b as H.KaufBuild] : BUILDS[b].karten, [f, satz] = SPIELT[b];
    return `<button data-k="${b}" class="build ${zu ? 'zu' : ''}" style="--c:${f}" data-karten="${zu ? 'Bringt' : 'Karten'}: ${karten.map(c => CARDS[c].name).join(', ')}" ${zu ? `data-kauf="build:${b}"` : ''} aria-disabled="${!zu || k === null || m.glut < k}"><span class="kb"><i style="background-image:url(${BILD['p_build_' + b] ?? ''});background-size:calc(${SITZ[b].split(' ')[0]} * 1.75) auto;background-position:${SITZ[b].split(';')[1]}"></i></span><h3>${BUILDS[b].name}</h3><p>${satz}</p>${zu && k !== null ? `<small>${karten.length} neue Karten</small>${preis(m, k)}` : '<small>Gehört dir</small>'}</button>`;
  }).join('')}</div>`; },
  taten: m => `<div class="tatliste">${HELD_IDS.map(id => { const h: HeldEintrag = HELDEN[id]; return ziel(m, h.name, 'Held', BILD[h.bild] ?? '', h.tat); }).join('')}${TROOP_IDS.filter(t => H.TATEN[t]).map(t => ziel(m, TROOPS[t].name, 'Gefährte', BILD['p_' + t] ?? '', H.TATEN[t])).join('')}</div>`,
  finster: m => { const frei = H.finsterFrei(m); return `<p class="erkl">${frei ? `Schwerere Fassungen des Wegs. Jede behält die Regeln der Stufen davor und bringt ${Math.round(FINSTERNIS.glut * 100)} % mehr Glut. Du stellst sie bei der Wahl deines Helden ein.` : 'Das öffnet sich, sobald du den ganzen Weg einmal bis zum Ende geschafft hast.'}</p>${FINSTERNIS.stufen.map((s, i) => { const da = H.hatLohn(m, i + 1); return `<div class="stufe2 ${da ? 'da' : i < frei ? 'frei' : 'zu'}"><b>${i + 1}</b><div><h3>${s.regel}</h3><p><em>${da ? 'Dein Lohn' : 'Lohn'}:</em> ${s.lohn}</p></div><small>${da ? 'Geschafft' : i < frei ? 'Offen' : ''}</small></div>`; }).join('')}`; },
};
/** Gibt es auf dieser Seite gerade etwas zu holen? */
const lockt = (m: Meta, s: Seite): boolean => s === 'staerke' || s === 'builds' ? H.angebot(m).some(a => (a.art === 'stufe') === (s === 'staerke') && a.preis <= m.glut) || s === 'staerke' && m.glut >= (H.ewigPreis(m) ?? Infinity) : s === 'finster' && H.finsterFrei(m) > m.finster;

/** Zeigt den Ort und kehrt zurück, wenn man geht. */
export function herdplatz(o: Herdwahl): Promise<void> {
  const m = o.meta, e = document.createElement('div'); e.className = 'screen feuerstelle'; let seite: Seite = o.seite ?? 'staerke', loder = 0, t = 0;
  e.innerHTML = `<img class="ort" src="${BILD.p_herdfeuer ?? ''}" alt="" draggable="false"><canvas width="1920" height="1080"></canvas><div class="schau"><img alt="" draggable="false"></div><header><h2>Das Herdfeuer</h2><p class="hat"></p></header><nav></nav><section></section><footer></footer><button class="opt btn haupt gehen">${o.los}</button>`;
  const q = <T extends HTMLElement>(s: string): T => e.querySelector<T>(s)!, g = q<HTMLCanvasElement>('canvas').getContext('2d')!, orte = q('.ort');
  const flamme = new Image(); flamme.src = BILD.p_herdfeuer_f ?? ''; flamme.onload = () => male(); const blatt = document.createElement('canvas'), bg = blatt.getContext('2d')!;
  /** Die gemalte Flamme in Streifen: unten steht sie, nach oben züngelt sie immer weiter aus. `s` ist ihre Höhe. */
  const zuengle = (s: number, a: number, ph: number, seite: number): void => {
    if (!flamme.naturalWidth) return; blatt.width = FLAMME.b + 60; blatt.height = FLAMME.h;
    for (let y = 0; y < FLAMME.h; y += 3) { const h = 1 - y / FLAMME.h, w = o.ruhig ? 0 : h ** 1.4 * (15 * Math.sin(t * 5.1 + ph - h * 5.5) + 7 * Math.sin(t * 9.7 + ph * 2 - h * 11)); bg.drawImage(flamme, 0, y, FLAMME.b, 3, 30 + w, y, FLAMME.b, 3); }
    g.save(); g.globalAlpha = a; g.translate(FEUER.x, FLAMME.y + FLAMME.h); g.scale(seite * (.72 + .28 * s), s); g.drawImage(blatt, FLAMME.x - FEUER.x - 30, -FLAMME.h); g.restore();
  };
  const fuss = (): string => seite === 'taten' ? H.nextUnlock(m) : seite === 'builds' ? (H.buildPreis(m) === null ? 'Alle zehn Builds gehören dir.' : 'Du kaufst sie in deiner Reihenfolge. Der nächste kostet immer mehr als der davor.') : seite === 'staerke' ? 'Bleibt für immer, in jedem Run.' : '';
  const zeig = (): void => {
    q('.hat').innerHTML = `${icon('glut')}<b>${m.glut}</b> Glut`; q('nav').innerHTML = (Object.keys(NAMEN) as Seite[]).map(s => `<button data-s="${s}" class="${s === seite ? 'an' : ''} ${lockt(m, s) ? 'lockt' : ''}">${NAMEN[s]}</button>`).join('');
    q('section').className = seite; q('section').innerHTML = SEITEN[seite](m); q('footer').textContent = fuss();
  };
  const male = (): void => {
    const k = H.herdGlanz(m), f = .5 + .5 * k + loder * .6 + (o.ruhig ? 0 : .07 * Math.sin(t * 7.3) + .05 * Math.sin(t * 12.7 + 1)); orte.style.filter = `brightness(${(.34 + .62 * f).toFixed(3)})`;
    g.clearRect(0, 0, 1920, 1080); const s = .5 + .5 * k + .16 * loder + (o.ruhig ? 0 : .03 * Math.sin(t * 6.1)); zuengle(s * .8, .4, 2.6, -1); zuengle(s, .95, 0, 1); schein(g, FEUER.x, FEUER.y, 620 + 260 * k + 160 * loder, [255, 120, 36], .20 * f); schein(g, FEUER.x, FEUER.y + 40, 240 + 90 * k, [255, 190, 96], .16 * f); if (!o.ruhig) glut(g, t, Math.round(10 + 26 * k + 30 * loder), 4, 31, Math.min(1, .6 + loder));
  };
  /** Zeigt die Maus auf einen Build, steht sein zweites Bild (`_gross`) groß vor dem Kamin. */
  const schau = (b: BuildId | null): void => { const x = q('.schau'); if (b) { const i = x.querySelector('img')!, n = BILD[`p_build_${b}_gross`] ?? ''; if (i.src !== n) i.src = n; x.style.setProperty('--c', SPIELT[b][0]); } x.classList.toggle('an', !!b); };
  zeig(); male(); document.querySelector('#screens')!.append(e);
  o.tick(dt => { if (!e.isConnected) return false; t += dt; if (loder > 0 || !o.ruhig) { loder = Math.max(0, loder - dt * .9); male(); } return true; });
  e.addEventListener('pointerover', ev => { if (seite !== 'builds') return; const x = ev.target as HTMLElement, b = x.closest<HTMLElement>('[data-karten]'); if (!b && x.closest('section')) return; /* in der Lücke zwischen zwei Kacheln bleibt alles stehen */ q('footer').textContent = b?.dataset.karten ?? fuss(); schau(b ? b.dataset.k as BuildId : null); });
  return new Promise(weg => e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b || e.classList.contains('weg')) return;
    if (b.classList.contains('gehen')) { e.classList.add('weg'); sfx.karte(); setTimeout(() => { e.remove(); weg(); }, 240); return; }
    if (b.dataset.s) { seite = b.dataset.s as Seite; sfx.karte(); schau(null); zeig(); return; }
    const [art, id] = (b.dataset.kauf ?? '').split(':'); if (!(art === 'stufe' ? H.kaufeStufe(m, id as StufenId) : art === 'build' ? H.kaufeBuild(m, id as H.KaufBuild) : art === 'ewig' && H.kaufeEwig(m))) return;
    o.gekauft(); sfx.neu(); loder = 1; zeig(); e.querySelector(`[data-k="${b.dataset.k}"]`)?.classList.add('neu');
  }));
}
