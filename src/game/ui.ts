/** Anzeige über der Bühne: Leisten, Kettenzeile, Karten und Auswahlbildschirme. Alles HTML, große Flächen, nur Klicks. */
import type { Glied } from '../core/fusion.ts';
import { CARDS, STUFEN, TROOPS } from '../core/data.ts';
import type { CardId, EnemyId, Sig, Spielweise, TroopId } from '../core/data.ts';
import type { Fight } from './fight.ts';
import { Buch } from './log.ts';
import type { Label, Zeile } from './log.ts';
import { BILD } from './assets.ts';
import { CARD_ICONS, COL, TROOP_ICON, icon } from './icons.ts';
import { TRAEGERBILD, balken, gesicht, schmiede } from './eisen.ts';
import type { Run } from '../core/run.ts';
import { kartenBild, zeichenHtml } from './kartenbild.ts';
import { abschied } from './kartenspiel.ts';
import { PLUS, RELIKTE } from '../core/relikte.ts';
import type { RelikId } from '../core/relikte.ts';
import { GEFAEHRTEN } from '../core/gefaehrten.ts';
import type { Art } from '../core/gefaehrten.ts';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const el = (cls: string, html = '', tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export const bild = (n: string, cls = ''): string => `<img class="${cls}" src="${BILD['p_' + n] ?? ''}" alt="" draggable="false">`;
const sigIcon = (k: string, badge?: string): string => `<span class="sig">${icon(k)}${badge ? `<b>${badge}</b>` : ''}</span>`;
export const chip = (id: CardId | TroopId): string => id in TROOPS ? `<span class="chip">${icon(TROOP_ICON[id as TroopId])}${TROOPS[id as TroopId].name}</span>` : `<span class="chip ${stufeCls(id as CardId)}">${icon(CARD_ICONS[id as CardId][1])}${CARDS[id as CardId].name}</span>`;

/** Was die Karte mit den eigenen Karten und Gefährten anstellt: Wen löst sie aus, oder worauf folgt sie? */
export function verbund(id: CardId, eigene: (CardId | TroopId)[]): string {
  const c = CARDS[id], von = (x: CardId | TroopId) => x in TROOPS ? TROOPS[x as TroopId] : CARDS[x as CardId], klar = (a: Sig[], b: Sig[]) => a.some(s => s !== 'treffer' && s !== 'trupp' && b.includes(s)), irgend = (a: Sig[], b: Sig[]) => a.some(s => b.includes(s));
  // Platzende Blutung macht keine neue Wunde: Sie zehrt von den Offenen Adern, statt sie auszulösen. Karten, die immer wirken, löst niemand aus.
  const zehrt = id === 'henker' || id === 'kochblut', satz = (x: CardId | TroopId) => zehrt && x === 'adern' ? `wächst mit ${von(x).name}` : !(x in TROOPS) && !CARDS[x as CardId].wenn ? `stärker durch ${von(x).name}` : `löst ${von(x).name} aus`;
  for (const trifft of [klar, irgend]) { const x = eigene.find(e => trifft(c.makes, von(e).on)); if (x) return satz(x); const y = eigene.find(e => trifft(c.on, von(e).makes)); if (y) return `folgt auf ${von(y).name}`; }
  return `passt zu ${von(eigene[0]!).name}`;
}
/** Wem die eigenen Karten gehören. */
const TRAEGER: Record<Spielweise, string> = { kerzen: 'Kerzenprinz', glueck: 'Rußgänger', tote: 'Totengräber', faden: 'Schneider', pelz: 'Rotkappe', takt: 'Trommler' };
export function cardHtml(id: CardId, syn?: { cards: CardId[]; troops: TroopId[] } | null, first = false, /** Schon verbessert (`ist`) oder gerade zur Wahl (`wird`). */ plus?: 'ist' | 'wird' | false): string {
  const c = CARDS[id], s = syn ? [...syn.cards, ...syn.troops] : [];
  const passt = !syn ? '' : s.length ? verbund(id, s) : first ? c.eigen ? '' : 'damit beginnt deine Kette' : c.wenn || c.makes.length ? 'eröffnet einen neuen Weg' : 'hilft jedem Build';
  return kartenBild(id, `<span class="kt">${zeichenHtml(id)}<h3>${c.name}${plus === 'ist' ? ' <i class="plus">+</i>' : ''}</h3><p>${(c.wenn ? `Wenn ${c.wenn}, ${c.dann}.` : `Immer ${c.dann}.`).replaceAll(' %', '\u00a0%')}</p>${plus ? `<p class="plus">${plus === 'ist' ? 'Verbessert' : 'Danach'}: ${PLUS[id].text}.</p>` : ''}<span class="kf${(c.eigen ? 11 : 8) + passt.length > 34 ? ' zwei' : ''}"><b>${c.eigen ? `Nur ${TRAEGER[c.eigen]}` : STUFEN[c.stufe].name}</b>${passt ? `<i>${passt}</i>` : ''}</span></span>`);
}
/** Zeichen je Relikt. Platzhalter, bis die echten Gegenstände gezeichnet sind. */
const RELIK_ICON: Record<RelikId, string> = { uhr: 'tempo', stummel: 'feuer', schuh: 'zahn', fingerhut: 'tropfen', zahnrad: 'tempo', spiegel: 'scherben', pfeife: 'zahn', nagel: 'krit', puppe: 'schild', flakon: 'gift', zunder: 'feuer', gabel: 'blitz', beutel: 'milchzahn', laterne: 'glut', blatt: 'kette', wuerfel: 'krit', herz: 'herz', maske: 'schaedel', kranz: 'herzdunkel', augen: 'krit', blei: 'axt' };
export const reliktIcon = (id: RelikId): string => icon(RELIK_ICON[id]);
export const reliktText = (id: RelikId): string => { const x = RELIKTE[id]; return `${x.text}${x.haken ? ` <em class="haken">${x.haken}</em>` : ''}`; };
export const reliktHtml = (id: RelikId): string => `<span class="glow"></span><span class="stufe">Relikt</span><span class="flow"><span class="sig">${reliktIcon(id)}</span></span><h3>${RELIKTE[id].name}</h3><p>${RELIKTE[id].text.replaceAll(" %", "&nbsp;%")}</p>${RELIKTE[id].haken ? `<p class="haken">${RELIKTE[id].haken}</p>` : ''}`;
/** Kleine Reihe der getragenen Relikte, der Text erscheint beim Darüberfahren. */
export const reliktReihe = (l: RelikId[]): string => l.map(id => `<span class="relikt${RELIKTE[id].haken ? ' stark' : ''}">${reliktIcon(id)}<span><b>${RELIKTE[id].name}</b>${reliktText(id)}</span></span>`).join('');
/** Fähigkeit eines Gefährten, ausgebaut mit dem, was dazukommt. */
export const gabe = (id: TroopId, art: Art, mehr = false): string => { const g = GEFAEHRTEN[id]; return art === 'passiv' ? `<em>Immer:</em> ${mehr ? g.passiv.plus : g.passiv.text}` : `<em>${g.aktiv.name}:</em> ${g.aktiv.text} Lädt durch ${g.aktiv.laedt}${mehr ? ', ausgebaut ein Drittel schneller' : ''}.`; };
/** Gefährte als Karte: dieselbe Fassung wie bei den Karten, oben er selbst im Licht seiner Farbe. */
/** `stark`: das Aussehen nach dem Ausbau, wenn es eins gibt. */
export const gefKarte = (id: TroopId, text: string, stark = false): string => `<span class="kb gk"><img src="${(stark ? BILD[`p_${id}2`] : undefined) ?? BILD['p_' + id] ?? ''}" alt="" draggable="false"></span><span class="kt"><h3>${TROOPS[id].name}</h3>${text}</span><span class="kr" style="border-image-source:url(${BILD.rahmen_common ?? ''})"></span>`;
export const TROOP_CLS = 'card troop st-common';
export function troopHtml(id: TroopId, syn?: CardId[]): string {
  const t = TROOPS[id], g = GEFAEHRTEN[id];
  return gefKarte(id, `<p>${t.ruf}</p><p class="ga"><b>Immer</b>${g.passiv.text}</p><p class="ga"><b>Großer Moment: ${g.aktiv.name}</b>${g.aktiv.text} Lädt durch ${g.aktiv.laedt}.</p>${syn?.length ? `<span class="kf"><i>passt zu ${CARDS[syn[0]!].name}${syn.length > 2 ? ` und ${syn.length - 1} weiteren` : syn[1] ? ` und ${CARDS[syn[1]].name}` : ''}</i></span>` : ''}`);
}
/** Farbe des Rahmens und Klasse für die Seltenheit. */
export const stufeCls = (id: CardId): string => `st-${CARDS[id].stufe}`;
export interface Opt { html: string; col?: string; cls?: string; off?: boolean; /** Eigene Karten und Gefährten, die damit zusammenspielen. */ passt?: (CardId | TroopId)[]; /** Diese Karte ist es, dann kann sie fliegen (`kartenspiel.ts`). */ /** Der Bildschirm verbrennt, bevor er verschwindet. */ feuer?: () => Promise<void>; karte?: CardId; }

/** Medaillon eines Glieds: Bild der Karte oder des Gefährten, sonst sein Zeichen. */
const medaillon = (l: Label): string => { const b = l.bild && BILD[l.bild]; return `<span class="med${l.bild?.startsWith('p_') ? ' wer' : ''}"${b ? ` style="background-image:url(${b})"` : ''}>${b ? '' : icon(l.icon) + (l.zwei ? icon(l.zwei) : '')}</span>`; };
/** Drei Zustände an jeder Leiste: Blutung, Gift, Brand. */
const ZUSTAND = `<span class="zst">${['tropfen', 'gift', 'feuer'].map((k, i) => `<span class="bl${['', ' gi', ' fe'][i]}" style="display:none">${icon(k)}<b></b></span>`).join('')}</span>`;
/** Eine Zeile des Logs. Links die Kette mit Schaden, rechts wer wen trifft. */
function zeileHtml(z: Zeile): string {
  const mal = z.mal > 1 ? `<i class="mal">${z.mal}. Mal</i>` : '';
  if (z.seite === 'ein') return `${mal}<span class="wer">${z.text}</span>${z.block ? `<span class="plus sch">${icon('schild')}${z.block}</span>` : ''}${z.dmg ? `<b class="zahl">−${z.dmg}</b>` : ''}`;
  const kette = z.links.map((k, i) => `<span class="link${i === z.an ? ' on' : ''}${k.l.zwei ? ' fusion' : ''}${k.krit ? ' krit' : ''}" style="--c:${k.krit ? COL.krit : k.l.col}">${medaillon(k.l)}<span class="wie">${k.l.name}</span>${k.mods.map(m => `<i class="mod" title="${m.name}">${icon(m.icon)}</i>`).join('')}</span>`).join('<i class="arr"></i>');
  return `${mal}<span class="kette">${kette}</span>${z.heal ? `<span class="plus hei">${icon('herz')}+${z.heal}</span>` : ''}${z.schild ? `<span class="plus sch">${icon('schild')}+${z.schild}</span>` : ''}${z.dmg ? `<b class="zahl">${z.dmg}</b>` : ''}`;
}

/** Je länger die Kette, desto kleiner ihre Medaillons: --gr für die Kette, die gerade läuft, --kl für die vergangenen. Passt sie gar nicht mehr, ist ihr Ende zu sehen. */
function passend(e: HTMLElement): void {
  const k = e.querySelector('.kette'), n = k?.querySelectorAll('.link').length ?? 0; if (!k || !n) return; const b = ((k.closest<HTMLElement>('.spalte')?.clientWidth ?? 0) || 900) - 150, m = (max: number, min: number): string => Math.max(min, Math.min(max, b / (n * 1.36 + .2))).toFixed(1) + 'px';
  e.style.setProperty('--gr', m(86, 40)); e.style.setProperty('--kl', m(36, 24)); e.classList.toggle('weit', n < 6); k.classList.toggle('voll', b < n * 56); k.scrollLeft = 1e5;
}

export class UI {
  constructor() { schmiede(); }
  root = $('#ui'); private bars = $('#bars'); private pops = $('#pops'); private barEls = new Map<string, HTMLElement>();
  /** Mitschrift des ganzen Runs. Unten im Kampf stehen die letzten Zeilen, auf Klick alles. */ log = new Buch(); private zeilen = new Map<Zeile, HTMLElement>();
  auto: () => boolean = () => false; delay = 60; /** Läuft für jeden neuen Auswahlbildschirm, bevor er erscheint. */ rahmen: (s: HTMLElement, opts: Opt[]) => void = () => {};
  show(k: 'hud', on: boolean): void { $('#' + k).hidden = !on; if (!on) { this.barEls.clear(); this.bars.replaceChildren(); this.pops.replaceChildren(); } }

  /** Tempo der Einblendungen, passend zum Tempo des Kampfs. */
  private v = 1;
  speed(v: number): void { this.v = v; $('#spiel').style.setProperty('--v', String(v)); for (const b of document.querySelectorAll<HTMLElement>('#tempo [data-v]')) { b.classList.toggle('an', b.dataset.v === String(v)); b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); } }

  // ---------- Kampf ----------
  /** Tafeln oben: links der Held mit seinen Gefährten, rechts der Boss. `chef` nur im Bosskampf. */
  tafeln(r: Run, chef: { id: string; name: string } | null): void {
    const bau = (): string => balken(1, '', ZUSTAND);
    $('#heldtafel').innerHTML = `${gesicht(TRAEGERBILD[r.spiel ?? 'kerzen'])}${bau()}<span class="gf">${r.troops.map(t => `<i data-id="${t.id}" title="${TROOPS[t.id].name}"><img src="${BILD['p_' + t.id] ?? ''}" alt=""></i>`).join('')}</span><button id="karten" class="deck platte">Karten<b>${r.cards.length}</b></button>`;
    const c = $('#cheftafel'); c.hidden = !chef; c.innerHTML = chef ? `${gesicht(chef.id)}<h3 style="font-size:${Math.min(52, Math.round(52 * 28 / chef.name.length))}px">${chef.name}</h3>${bau()}` : '';
  }
  frame(f: Fight, ready: boolean): void {
    const seen = new Set<string>();
    for (const b of f.bars()) {
      seen.add(b.key); let e = this.barEls.get(b.key);
      if (!e) { const t = b.key === 'main' ? '#heldtafel' : b.boss && !$('#cheftafel').hidden && ![...this.barEls.values()].some(x => x.closest('#cheftafel')) ? '#cheftafel' : ''; if (t) { e = $(`${t} .balken`); this.barEls.set(b.key, e); } }
      if (!e) { e = el(`bar ${b.left ? 'l' : 'r'}`, `<i class="lag"></i><i class="hp"></i><i class="sh"></i>${ZUSTAND}`); e.style.width = b.w + 'px'; this.bars.append(e); this.barEls.set(b.key, e); }
      if (!e.closest('.stand')) e.style.transform = `translate(${Math.round(b.x - b.w / 2)}px,${Math.round(b.y)}px)`; const p = `${Math.max(0, b.p) * 100}%`; if ((e.children[1] as HTMLElement).style.width !== p) { (e.children[1] as HTMLElement).style.width = p; (e.children[0] as HTMLElement).style.width = p; } (e.children[2] as HTMLElement).style.width = `${b.sh * 100}%`;
      [b.bleed, b.gift, b.brand].forEach((v, k) => { const q = e.children[3]!.children[k] as HTMLElement, t = q.lastChild as HTMLElement; q.style.display = v ? '' : 'none'; if (t.textContent !== String(v)) t.textContent = String(v); if (k === 2) q.classList.toggle('bald', b.zunder === 1); });
      if (b.key === 'main') { const n = e.children[4] as HTMLElement, t = `${Math.max(0, f.mainHp)}<small> von ${f.mainMax}</small>${f.mainShield ? `<em>${icon('schild')}${f.mainShield}</em>` : ''}`; if (n.dataset.t !== t) { n.dataset.t = t; n.innerHTML = t; } $('#heldtafel').classList.toggle('matt', b.p < .3); }
    }
    for (const [k, e] of this.barEls) if (!seen.has(k)) { if (e.closest('.stand')) for (const i of [0, 1]) (e.children[i] as HTMLElement).style.width = '0'; else e.remove(); this.barEls.delete(k); }
    $('#strike').classList.toggle('ready', ready);
  }
  /** Mehrere Treffer kurz nacheinander am selben Ziel: Jede Zahl bekommt ihren eigenen Platz, abwechselnd links und rechts, damit man sie zählen kann. */
  private zuletzt: { x: number; y: number; t: number }[] = [];
  private platz([x, y]: [number, number]): [number, number] {
    const t = performance.now(), frei = (u: number, v: number) => this.zuletzt.every(z => Math.abs(z.x - u) > 118 || Math.abs(z.y - v) > 52); this.zuletzt = this.zuletzt.filter(z => t - z.t < 700 / this.v);
    let u = x, v = Math.max(70, y); for (let k = 1; k < 14 && !frei(u, v); k++) { u = x + (k % 2 ? 1 : -1) * 126 * Math.ceil(k % 6 / 2); v = Math.max(70, y - 34 * Math.floor(k / 2)); } this.zuletzt.push({ x: u, y: v, t }); return [u, v];
  }
  /** Steht oben gerade eine Meldung, weicht ein Wort oder eine Zahl nach unten aus, sonst liest man beides nicht. */
  private unterMeldung(e: HTMLElement): void {
    const b = $('#banner'), s = b.lastElementChild as HTMLElement | null; if (!s || !b.getAnimations().some(a => a.playState === 'running')) return;
    const x = parseFloat(e.style.left), y = parseFloat(e.style.top), unten = b.offsetTop + b.offsetHeight, H = e.offsetHeight / 2;
    if (y + H > b.offsetTop && y - H < unten && Math.abs(x - b.offsetWidth / 2) < (Math.max(s.offsetWidth, 900) + e.offsetWidth) / 2 + 20) e.style.top = `${unten + H + 6}px`;
  }
  pop(at0: [number, number], text: string, l: Label, big: boolean): void { const at = this.platz(at0);
    const e = el(`pop${big ? ' big' : ''}`, `${l.icon ? icon(l.icon) : ''}<b></b>`); e.lastElementChild!.textContent = text; e.style.color = big ? '#fff' : l.col; e.style.left = `${at[0] + (Math.random() - .5) * 14}px`; e.style.top = `${Math.max(70, at[1] + (Math.random() - .5) * 10)}px`; this.pops.append(e); this.unterMeldung(e); setTimeout(() => e.remove(), 950 / this.v);
  }
  bleedPulse(key: string, k: 'blut' | 'gift' | 'feuer' = 'blut'): void { const e = this.barEls.get(key)?.children[3]?.children[k === 'feuer' ? 2 : k === 'gift' ? 1 : 0]; e?.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); }
  /** Neuer Run: Mitschrift leeren. */
  logLeer(): void { this.log.leer(); this.zeilen.clear(); for (const c of document.querySelectorAll('.spalte .rolle')) c.replaceChildren(); }
  /** Neuer Kampf: Die letzten Zeilen des vorigen bleiben über einem Strich stehen, auch wenn er übersprungen wurde. */
  logKampf(titel: string, gegner: { uid: number; id: EnemyId }[]): void {
    const vorher = this.log.kaempfe.at(-1)?.zeilen ?? []; this.log.kampf(titel, gegner); this.zeilen.clear(); $('#chainbox').classList.remove('neu');
    for (const seite of ['aus', 'ein'] as const) {
      const c = $(`.spalte.${seite} .rolle`), alt = vorher.filter(z => z.seite === seite).slice(-3); c.replaceChildren();
      for (const z of alt) { const e = el('zl alt', zeileHtml(z)); c.append(e); passend(e); } if (alt.length) c.append(el('strich', '<span>Neuer Kampf</span>'));
    }
  }
  chainStart(G: Glied[], isNew: boolean): void { this.log.impuls(G, isNew); for (const e of document.querySelectorAll('.zl.jetzt')) e.classList.remove('jetzt'); $('#chainbox').classList.toggle('neu', isNew); }
  chainStep(g: Glied): void {
    const z = this.log.glied(g), c = $(`.spalte.${z.seite} .rolle`); let e = this.zeilen.get(z); if (!e) { e = el('zl'); this.zeilen.set(z, e); c.append(e); while (c.children.length > 9) c.firstElementChild!.remove(); }
    e.className = `zl jetzt${(g.parts ?? [g]).some(s => s.zuend) ? ' zuend' : ''}`; e.innerHTML = zeileHtml(z); passend(e);
  }
  /** Die ganze Mitschrift als Fenster, neueste Zeile unten. */
  protokoll(onClose: () => void): void {
    const s = this.sheet(`<h2>Kampf-Log</h2><div class="prot"><div class="kopf"><b class="aus">Du teilst aus</b><b class="ein">Du steckst ein</b></div><div class="lauf">${this.log.kaempfe.map(k => `<section><h3>${k.titel}<small>${k.aus} ausgeteilt, ${k.ein} eingesteckt</small></h3>${k.zeilen.map(z => `<div class="zl ${z.seite}">${zeileHtml(z)}</div>`).join('')}</section>`).join('')}</div></div>`, onClose);
    const l = s.querySelector('.lauf')!; l.scrollTop = l.scrollHeight;
  }
  chainSum(n: number, links: number): void { const e = $('#sum'); /* Steht gerade eine Meldung da, rückt die Summe darunter */ e.style.top = $('#banner').getAnimations().length ? '390px' : ''; e.innerHTML = `<b>${n}</b><span>Schaden in einer Kette aus ${links} Gliedern</span>`; e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: .14 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1500 / this.v ** .5, easing: 'ease-out' }); }
  banner(a: string, b: string): void { if ($('#sum').getAnimations().length) $('#sum').style.top = '390px'; const e = $('#banner'); e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.getAnimations().forEach(x => x.cancel()); e.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2800 / this.v ** .5 }); for (const p of this.pops.children) this.unterMeldung(p as HTMLElement); }
  /** `sacht`: nur ein Hauch Rot, damit das Licht des Hiebs zu sehen bleibt. */ hurt(p: number, sacht = false): void { const e = $('#hurt'); e.animate([{ opacity: Math.min(.9, .25 + p * 2.5) * (sacht ? .45 : 1) }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }); if (!sacht || p > .05) $('#heldtafel .gesicht')?.animate([{ transform: 'translate(-7px,4px) rotate(-3deg)', filter: 'brightness(2.2) saturate(1.6)' }, { transform: 'translate(6px,-3px) rotate(2deg)', offset: .3 }, { transform: 'none', filter: 'none' }], { duration: 340, easing: 'ease-out' }); }
  hint(t: string): void { const e = $('#hint'); e.textContent = t; e.hidden = !t; }
  route(stage: number, n: number): void { $('#route').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < stage ? 'done' : i === stage ? 'now' : ''} ${i === n - 1 ? 'boss' : i === n - 2 ? 'fire' : ''}"></i>`).join(''); }

  // ---------- Auswahl ----------
  /** Zeigt große Flächen und wartet auf einen Klick. Liefert die Nummer. */
  choose(o: { title: string; sub?: string; cls: string; opts: Opt[]; foot?: string; extra?: string }): Promise<number> {
    return new Promise(res => {
      const s = el(`screen ${o.cls}`, `<header><h2>${o.title}</h2>${o.sub ? `<p>${o.sub}</p>` : ''}</header>${o.extra ?? ''}<div class="opts"></div>${o.foot ? `<footer>${o.foot}</footer>` : ''}`), box = s.querySelector('.opts')!, auf = performance.now(); let done = false;
      const pick = (i: number) => {
        if (done) return; done = true; const geh = (): void => { if (s.classList.contains('weg')) return; s.classList.add('weg'); setTimeout(() => s.remove(), 260); setTimeout(() => res(i), 200); }, spiel = this.auto() ? undefined : abschied.get(s);
        if (o.opts[i]?.feuer) { box.children[i]?.classList.add('gewaehlt'); void o.opts[i]!.feuer!().then(geh, geh); return; } if (!spiel) { box.children[i]?.classList.add('gewaehlt'); return geh(); } s.classList.add('nimmt'); setTimeout(() => s.addEventListener('pointerdown', geh, { once: true }), 180); void spiel(i).catch(() => {}).then(geh); // ein zweiter Klick kürzt ab
      };
      o.opts.forEach((x, i) => { const b = el(`opt ${x.cls ?? ''}`, x.html, 'button') as HTMLButtonElement; b.style.setProperty('--c', x.col ?? '#ffb45a'); b.style.setProperty('--i', String(i)); b.disabled = !!x.off; if (x.karte) b.dataset.karte = x.karte; b.onclick = () => { if (performance.now() - auf > 400) pick(i); }; box.append(b); }); // Sperre: ein Doppelklick beim Überspringen wählt nichts aus
      $('#screens').append(s); this.rahmen(s, o.opts); if (this.auto()) { const ok = o.opts.map((x, i) => x.off ? -1 : i).filter(i => i >= 0); setTimeout(() => pick(ok[Math.floor(Math.random() * ok.length)] ?? 0), this.delay); }
    });
  }
  pickCard(title: string, sub: string, ids: CardId[], syn: (c: CardId) => { cards: CardId[]; troops: TroopId[] }, first = false): Promise<number> {
    return this.choose({ title, sub, cls: 'cards', opts: ids.map(c => ({ karte: c, html: cardHtml(c, syn(c), first), passt: [...syn(c).cards, ...syn(c).troops], col: COL[CARDS[c].farbe], cls: `card ${stufeCls(c)}` })) });
  }
  pickTroop(title: string, sub: string, ids: TroopId[], syn: (t: TroopId) => CardId[]): Promise<number> {
    return this.choose({ title, sub, cls: 'cards', opts: ids.map(t => ({ html: troopHtml(t, syn(t)), passt: syn(t), col: COL[TROOPS[t].farbe], cls: TROOP_CLS })) });
  }
  async say(title: string, text: string, btn = 'Weiter', cls = ''): Promise<void> { await this.choose({ title, sub: text, cls: 'say ' + cls, opts: [{ html: btn, cls: 'btn' }] }); }
  /** Fenster über dem laufenden Spiel (Karten, Pause). */
  sheet(html: string, onClose: () => void): HTMLElement { const s = el('sheet', `<div class="blatt">${html}<div class="fuss"><button class="opt btn zu">Weiterspielen</button></div></div>`); const close = () => { s.remove(); onClose(); }; s.querySelector<HTMLButtonElement>('.zu')!.onclick = close; s.onclick = e => { if (e.target === s) close(); }; $('#screens').append(s); return s; }
}
