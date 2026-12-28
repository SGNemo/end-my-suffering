/** Karten zum Anfassen: Sie kommen verdeckt aus dem Stapel, drehen sich um (seltene zuletzt und mit eigenem Auftritt),
 *  zeigen mit glühenden Fäden, womit sie zusammenspielen, und die gewählte fliegt zu den eigenen. Beim Verbessern wird sie geschmiedet, beim Ablegen verbrennt sie.
 *  Jeder Klick kürzt ab. Im ruhigen Modus und beim automatischen Spiel entfällt alles. */
import { CARDS, STUFEN } from '../core/data.ts';
import type { CardId } from '../core/data.ts';
import { BILD } from './assets.ts';
import type { Opt } from './ui.ts';

export interface Klang { karte: () => void; neu: () => void; schlag: () => void; }
type RGB = [number, number, number]; interface Ort { x: number; y: number; b: number; h: number; }
const rgb = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
/** Licht je Seltenheit, wie die Rahmen. */
const STUFENLICHT = { common: '#b9c2d6', rare: '#5aa0ff', epic: '#b56bff', legendary: '#ffb43a', mythic: '#ff3b52' } as const;
/** Was `ui.choose` nach der Wahl abspielt, bevor der Bildschirm geht. */
export const abschied = new WeakMap<HTMLElement, (i: number) => Promise<void>>();
const warte = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms));

// ---------- Funken ----------
interface Funke { x: number; y: number; vx: number; vy: number; t: number; d: number; g: number; c: string; fall: number; }
interface Ring { x: number; y: number; t: number; d: number; r: number; c: string; }
const punkte = new Map<string, HTMLCanvasElement>();
function punkt(c: string): HTMLCanvasElement { let p = punkte.get(c); if (!p) { p = document.createElement('canvas'); p.width = p.height = 48; const g = p.getContext('2d')!, v = g.createRadialGradient(24, 24, 0, 24, 24, 24); v.addColorStop(0, '#fff'); v.addColorStop(.14, `rgba(${c},1)`); v.addColorStop(.4, `rgba(${c},.28)`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(0, 0, 48, 48); punkte.set(c, p); } return p; }
/** Zeichenfläche über einem Bildschirm, halbe Auflösung. Läuft nur, solange etwas fliegt. */
class Funkenbild {
  private g: CanvasRenderingContext2D; private f: Funke[] = []; private r: Ring[] = []; private vorher = 0; private an = false; private s: HTMLElement;
  /** Fäden von der gezeigten Karte zu den eigenen. */ faeden: { a: [number, number]; b: [number, number]; c: string; seit: number }[] = []; private zeit = 0;
  constructor(s: HTMLElement) { this.s = s; const c = document.createElement('canvas'); c.className = 'funkenbild'; c.width = 960; c.height = 540; s.append(c); this.g = c.getContext('2d')!; }
  ort(e: Element): Ort { const q = this.s.getBoundingClientRect(), k = q.width / 1920 || 1, r = e.getBoundingClientRect(); return { x: (r.left + r.width / 2 - q.left) / k, y: (r.top + r.height / 2 - q.top) / k, b: r.width / k, h: r.height / k }; }
  /** Funken vom Rand einer Karte nach außen. */
  rand(o: Ort, c: RGB, n: number, wucht = 1): void {
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 * (o.b + o.h), oben = w < o.b ? [w - o.b / 2, -o.h / 2] : w < o.b + o.h ? [o.b / 2, w - o.b - o.h / 2] : w < 2 * o.b + o.h ? [w - o.b - o.h - o.b / 2, o.h / 2] : [-o.b / 2, w - 2 * o.b - o.h - o.h / 2], a = Math.atan2(oben[1]!, oben[0]!) + (Math.random() - .5) * 1.1, v = (120 + 620 * Math.random() ** 2) * wucht; this.f.push({ x: o.x + oben[0]!, y: o.y + oben[1]!, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0, d: .45 + Math.random() * .9, g: 5 + Math.random() * 11, c: c.join(), fall: 420 }); } this.los();
  }
  /** Funken von einem Punkt, wie unter dem Hammer. */
  stoss(x: number, y: number, c: RGB, n: number, wucht = 1): void { for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = (180 + 900 * Math.random() ** 2) * wucht; this.f.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .4 + Math.random() * .8, g: 4 + Math.random() * 10, c: c.join(), fall: 1500 }); } this.los(); }
  /** Glut, die von einer brennenden Karte aufsteigt. */
  glut(o: Ort, y: number, c: RGB, n: number): void { for (let i = 0; i < n; i++) this.f.push({ x: o.x + (Math.random() - .5) * o.b, y: y + (Math.random() - .5) * 16, vx: (Math.random() - .5) * 90, vy: -60 - Math.random() * 260, t: 0, d: .5 + Math.random() * 1.1, g: 5 + Math.random() * 12, c: c.join(), fall: -120 }); this.los(); }
  ring(x: number, y: number, r: number, c: RGB, d = .55): void { this.r.push({ x, y, r, c: c.join(), t: 0, d }); this.los(); }
  los(): void { if (this.an) return; this.an = true; this.vorher = performance.now(); requestAnimationFrame(() => this.bild()); }
  private bild(): void {
    if (!this.s.isConnected) return; const jetzt = performance.now(), dt = Math.min(.05, (jetzt - this.vorher) / 1000), g = this.g; this.vorher = jetzt; this.zeit += dt; g.setTransform(.5, 0, 0, .5, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1920, 1080); g.globalCompositeOperation = 'lighter';
    this.r = this.r.filter(r => (r.t += dt) < r.d); for (const r of this.r) { const k = r.t / r.d, e = 1 - (1 - k) ** 3, q = r.r * (.25 + e), v = g.createRadialGradient(r.x, r.y, q * .55, r.x, r.y, q); v.addColorStop(0, `rgba(${r.c},0)`); v.addColorStop(.82, `rgba(${r.c},${.55 * (1 - k) ** 1.5})`); v.addColorStop(1, `rgba(${r.c},0)`); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(r.x - q, r.y - q, q * 2, q * 2); }
    this.f = this.f.filter(f => (f.t += dt) < f.d);
    for (const f of this.f) { f.vy += f.fall * dt; f.vx *= 1 - 1.3 * dt; f.x += f.vx * dt; f.y += f.vy * dt; const k = f.t / f.d, v = Math.hypot(f.vx, f.vy), q = f.g * (1 - k * .6), l = q * (1 + Math.min(4, v / 190)); g.globalAlpha = (1 - k) * (.7 + .3 * Math.sin(f.t * 40 + f.g * 9)); g.save(); g.translate(f.x, f.y); g.rotate(Math.atan2(f.vy, f.vx)); g.drawImage(punkt(f.c), -l, -q, l * 2, q * 2); g.restore(); }
    for (const l of this.faeden) {
      l.seit += dt; const zu = Math.min(1, l.seit / .28), [ax, ay] = l.a, [bx, by] = l.b, hoch = by < ay, my = hoch ? Math.min(ay, by) - 40 : (ay + by) / 2, c1: [number, number] = [ax, hoch ? ay - 90 : my], c2: [number, number] = [bx, hoch ? by + 90 : my];
      const p = (u: number): [number, number] => { const i = 1 - u; return [i ** 3 * ax + 3 * i * i * u * c1[0] + 3 * i * u * u * c2[0] + u ** 3 * bx, i ** 3 * ay + 3 * i * i * u * c1[1] + 3 * i * u * u * c2[1] + u ** 3 * by]; };
      for (const [b, a] of [[16, .10], [6, .30], [2, .85]] as const) { g.globalAlpha = a * (.85 + .15 * Math.sin(this.zeit * 7 + bx)); g.strokeStyle = b < 3 ? '#fff4dc' : `rgb(${l.c})`; g.lineWidth = b; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); for (let i = 1; i <= 18; i++) g.lineTo(...p(zu * i / 18)); g.stroke(); }
      const bild = punkt(l.c); for (let i = 0; i < 5; i++) { const u = (this.zeit * .9 + i / 5) % 1; if (u > zu) continue; const [x, y] = p(u), q = 13 * Math.sin(u * Math.PI) + 5; g.globalAlpha = .9; g.drawImage(bild, x - q, y - q, q * 2, q * 2); }
      const q = 26 * zu; g.globalAlpha = .8 * zu; g.drawImage(bild, bx - q, by - q, q * 2, q * 2);
    }
    if (this.f.length || this.r.length || this.faeden.length) requestAnimationFrame(() => this.bild()); else { this.an = false; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1920, 1080); }
  }
}

// ---------- Ablauf ----------
export interface Tisch { ruhig: boolean; klang: Klang; /** Licht auf dem Platz dahinter, 0 bis etwa 6. */ licht: (i: number, s: number) => void; /** Alles liegt offen. */ fertig: () => void; }
const DREH = 'perspective(1700px)';
/** Verdeckt austeilen und umdrehen. Gibt zurück, wie man eigene Karten mit der gezeigten verbindet. */
export function spieltisch(s: HTMLElement, opts: Opt[], o: Tisch): { faeden: (i: number, ziele: HTMLElement[]) => void } {
  const knopf = [...s.querySelectorAll<HTMLElement>('.opts>.opt')], F = new Funkenbild(s), farbe = (i: number): RGB => rgb(opts[i]?.col ?? '#ffb45a'), viele = s.classList.contains('viele');
  const id = (b: HTMLElement): CardId | undefined => b.dataset.karte as CardId | undefined, stufe = (b: HTMLElement): keyof typeof STUFENLICHT => id(b) ? CARDS[id(b)!].stufe : 'common';
  if (!viele && !s.classList.contains('laden')) austeilen(); else o.fertig();
  abschied.set(s, i => { F.faeden = []; const b = knopf[i], steht = (): Promise<void> => { b?.classList.add('gewaehlt'); return Promise.resolve(); }; if (!b?.classList.contains('card') && !b?.classList.contains('karte')) return steht(); return s.classList.contains('schmiede') ? schmieden(i) : s.classList.contains('opfer') ? verbrennen(i) : viele ? steht() : nehmen(i); });
  return { faeden(i, ziele) { if (i < 0 || !ziele.length || s.classList.contains('teilt')) { F.faeden = []; return; } const a = F.ort(knopf[i]!), c = farbe(i).join(); F.faeden = ziele.map(z => { const b = F.ort(z), hoch = b.y < a.y - a.h / 2; return { a: [a.x, a.y + (hoch ? -1 : 1) * (a.h / 2 - 8)], b: [b.x, b.y + (hoch ? 1 : -1) * (b.h / 2)], c, seit: 0 }; }); F.los(); } };

  function austeilen(): void {
    const K = knopf.filter(b => b.classList.contains('card')); if (!K.length) return o.fertig(); s.classList.add('teilt');
    const lauf: Animation[] = [], zeiten: number[] = [], rang = (b: HTMLElement) => STUFEN[stufe(b)].rang, reihe = [...K].sort((a, b) => rang(a) - rang(b) || K.indexOf(a) - K.indexOf(b));
    let t = 330 + K.length * 85; const auf = new Map<HTMLElement, number>(); for (const b of reihe) { const r = rang(b); if (r >= 2) t += r >= 3 ? 620 : 330; auf.set(b, t); t += 105; }
    const spaeter = (ms: number, f: () => void): void => { zeiten.push(window.setTimeout(f, ms)); };
    K.forEach((b, i) => {
      b.style.animation = 'none'; const r = document.createElement('span'); r.className = 'ruecken'; r.style.backgroundImage = `url(${BILD.karte_ruecken ?? ''})`; b.append(r);
      const q = F.ort(b), dx = 960 - q.x, dy = 1330 - q.y, da = auf.get(b)!, st = rang(b), c = rgb(STUFENLICHT[stufe(b)]), nr = knopf.indexOf(b);
      lauf.push(b.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${(i - (K.length - 1) / 2) * 9}deg) scale(.55) ${DREH} rotateY(180deg)`, easing: 'cubic-bezier(.16,.8,.3,1)' }, { transform: `translate(0,-10px) rotate(0deg) scale(1.02) ${DREH} rotateY(180deg)`, offset: .82, easing: 'ease-in-out' }, { transform: `translate(0,0) rotate(0deg) scale(1) ${DREH} rotateY(180deg)` }], { duration: 440, delay: i * 85, fill: 'both' })); spaeter(i * 85 + 60, o.klang.karte);
      // Seltenes zittert vorher, Licht drückt durch den Rücken
      if (st >= 1) lauf.push(r.animate([{ filter: 'brightness(1)', boxShadow: `0 0 0 0 rgba(${c},0)` }, { filter: `brightness(${1.2 + st * .3}) drop-shadow(0 0 ${14 + st * 12}px rgb(${c}))`, boxShadow: `0 0 0 0 rgba(${c},0)` }], { duration: st >= 2 ? 520 : 260, delay: da - (st >= 2 ? 520 : 260), fill: 'forwards', easing: 'ease-in' }));
      if (st >= 2) { lauf.push(b.animate(Array.from({ length: 15 }, (_, k) => ({ transform: `translate(${k && k < 14 ? (k % 2 ? 1 : -1) * k * .42 * (st - 1) : 0}px,${k && k < 14 ? (k % 3 - 1) * k * .24 * (st - 1) : 0}px) scale(${1 + k * .004}) ${DREH} rotateY(180deg)` })), { duration: 520, delay: da - 520, fill: 'forwards' })); spaeter(da - 520, () => { s.classList.add('dunkler'); }); }
      const hub = 1.06 + st * .035; lauf.push(b.animate([{ transform: `scale(1) ${DREH} rotateY(180deg)`, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `scale(${hub}) ${DREH} rotateY(90deg)`, offset: .42, easing: 'cubic-bezier(.1,.5,.3,1)' }, { transform: `scale(${1 + (hub - 1) * .6}) ${DREH} rotateY(-9deg)`, offset: .78, easing: 'ease-in-out' }, { transform: `scale(1) ${DREH} rotateY(0deg)` }], { duration: 430, delay: da, fill: 'forwards' }));
      lauf.push(r.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: da + 180, fill: 'forwards' }));
      spaeter(da + 180, () => {
        b.classList.add('offen'); const p = F.ort(b); p.b = q.b; p.x = q.x; if (st) { F.rand(p, c, [0, 26, 70, 130, 170][st]!, .7 + st * .22); F.ring(q.x, q.y, 260 + st * 130, c, .5 + st * .1); if (st >= 2) o.klang.neu(); else o.klang.karte(); } else { F.rand(p, farbe(nr), 9, .5); o.klang.karte(); } o.licht(nr, 1.6 + st * 1.5);
        lauf.push(b.animate([{ filter: `brightness(${1.7 + st * .5}) drop-shadow(0 0 ${20 + st * 16}px rgb(${st ? c : farbe(nr)}))` }, { filter: 'brightness(1) drop-shadow(0 14px 18px #000)' }], { duration: 420 + st * 160, easing: 'ease-out' }));
      });
    });
    let zu = false; const ende = (): void => { if (zu) return; zu = true; for (const z of zeiten) clearTimeout(z); for (const a of lauf) a.cancel(); for (const b of K) { b.querySelector('.ruecken')?.remove(); b.classList.add('offen'); } s.classList.remove('teilt', 'dunkler'); s.removeEventListener('pointerdown', ende); o.fertig(); };
    spaeter(t + 330, ende); setTimeout(() => s.addEventListener('pointerdown', ende), 250);
  }
  /** Die anderen fallen ins Dunkel, die gewählte fliegt zu den eigenen Karten. */
  async function nehmen(i: number): Promise<void> {
    const b = knopf[i]!, laden = s.classList.contains('laden'), karte = laden ? b.querySelector<HTMLElement>('.card') ?? b : b, k = id(karte) ?? id(b), q = F.ort(karte), c = farbe(i);
    if (!laden) knopf.forEach((x, j) => { if (j !== i) x.animate([{ transform: 'none', opacity: 1, filter: 'brightness(1)' }, { transform: `translateY(90px) rotate(${(j - i) * 2.2}deg) scale(.94)`, opacity: 0, filter: 'brightness(.15)' }], { duration: 300, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' }); });
    // Der neue Platz: letzte in der Reihe unten, sonst der Knopf „Karten“ oben. Gefährten setzen sich zu den anderen.
    let ziel: HTMLElement | null = null; const hand = s.querySelector<HTMLElement>('.hand>div'); if (hand && k && !laden) { const alt = [...hand.children].map(e => F.ort(e).x); ziel = document.createElement('i'); ziel.className = `st-${CARDS[k].stufe} frisch`; ziel.style.setProperty('--b', `url(${BILD['karte_' + k] ?? ''})`); ziel.style.opacity = '0'; hand.append(ziel); [...hand.children].forEach((e, j) => { if (j < alt.length) e.animate([{ transform: `translateX(${alt[j]! - F.ort(e).x}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); }); }
    ziel ??= !k ? s.querySelector<HTMLElement>('.leiste .gf') ?? s.querySelector<HTMLElement>('.leiste .deck') : s.querySelector<HTMLElement>('.leiste .deck'); if (!ziel) return warte(120);
    const z = F.ort(ziel), dx = z.x - q.x, dy = z.y - q.y, m = Math.min(.9, z.h * 1.05 / q.h), hoch = dy > 0 ? -70 : 60; F.ring(q.x, q.y, 330, c); F.rand(q, c, 34, .8); karte.style.zIndex = '9'; b.style.zIndex = '9';
    const flug = karte.animate([{ transform: 'scale(1)', filter: `brightness(1.5) drop-shadow(0 0 46px rgb(${c}))`, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translateY(${hoch * .5}px) scale(1.08)`, filter: `brightness(1.15) drop-shadow(0 0 40px rgb(${c}))`, offset: .3, easing: 'cubic-bezier(.6,0,.8,.5)' }, { transform: `translate(${dx}px,${dy}px) scale(${m})`, filter: `brightness(1.9) drop-shadow(0 0 30px rgb(${c}))` }], { duration: 620, fill: 'forwards' });
    let an = true; const spur = (): void => { if (!an) return; const p = F.ort(karte); F.glut({ ...p, b: p.b * .7 }, p.y, c, 2); requestAnimationFrame(spur); }; setTimeout(spur, 190); await flug.finished.catch(() => {}); an = false;
    karte.style.opacity = '0'; ziel.style.opacity = '1'; const neu = F.ort(ziel); F.rand(neu, c, 40, .75); F.ring(neu.x, neu.y, 190, c, .5); o.klang.karte(); ziel.animate([{ transform: 'scale(1.32)', filter: 'brightness(2.6)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' });
    if (k) { const n = s.querySelector('.leiste .deck b'); if (n) { n.textContent = String(+(n.textContent ?? 0) + 1); n.animate([{ transform: 'scale(1.9)', color: '#fff' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); } }
    // Wer mit ihr zusammenspielt, antwortet
    const freunde = [...s.querySelectorAll<HTMLElement>('[data-id]')].filter(e => (opts[i]?.passt as string[] | undefined)?.includes(e.dataset.id!)); freunde.forEach((e, j) => { e.classList.add('passt'); e.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateY(-10px) scale(1.12)', filter: 'brightness(1.9)', offset: .35 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 380, delay: 60 + j * 70 }); });
    await warte(freunde.length ? 400 : 260);
  }
  /** Auf den Amboss: drei Schläge, dann glüht die verbesserte Karte nach. */
  async function schmieden(i: number): Promise<void> {
    const b = knopf[i]!, box = b.parentElement!; const q = F.ort(b), m = Math.min(1.75, 760 / q.h), feuer: RGB = [255, 140, 40]; box.style.overflow = 'visible'; b.style.zIndex = '9'; b.style.position = 'relative';
    knopf.forEach((x, j) => { if (j !== i) x.animate([{ opacity: 1 }, { opacity: 0, filter: 'brightness(.1)' }], { duration: 260, fill: 'forwards' }); }); s.querySelector('header')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    const zur = `translate(${960 - q.x}px,${560 - q.y}px)`; await b.animate([{ transform: 'none' }, { transform: `${zur} scale(${m})` }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).finished.catch(() => {});
    for (let n = 0; n < 3; n++) { const x = 960 + (n - 1) * 110, y = 560 + (n % 2 ? -70 : 90), w = 1 + n * .35; o.klang.schlag(); F.stoss(x, y, feuer, 34 + n * 26, w); F.ring(x, y, 220 + n * 90, feuer, .4); o.licht(i, 3 + n * 1.6);
      await b.animate([{ transform: `${zur} translateY(${10 + n * 5}px) scale(${m * .975}) rotate(${(n - 1) * 1.3}deg)`, filter: `brightness(${2 + n * .8}) sepia(.5) saturate(2.2) drop-shadow(0 0 40px #ff7a1f)` }, { transform: `${zur} scale(${m})`, filter: `brightness(${1.1 + n * .15}) drop-shadow(0 0 ${24 + n * 14}px #ff7a1f)` }], { duration: n < 2 ? 230 : 300, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }).finished.catch(() => {}); }
    const plus = b.querySelector('p.plus'); if (plus) plus.textContent = plus.textContent!.replace('Danach', 'Verbessert'); const h = b.querySelector('h3'); if (h && id(b)) h.insertAdjacentHTML('beforeend', ' <i class="plus">+</i>'); b.classList.add('geschmiedet'); o.klang.neu(); F.rand({ x: 960, y: 560, b: q.b * m, h: q.h * m }, [255, 210, 120], 110, 1.1); F.ring(960, 560, 620, [255, 190, 90], .7);
    b.animate([{ filter: 'brightness(2.4) drop-shadow(0 0 90px #ffb14e)' }, { filter: 'brightness(1.06) drop-shadow(0 0 34px #ff8a2a)' }], { duration: 520, easing: 'ease-out', fill: 'forwards' }); await warte(900);
  }
  /** Eine Karte ablegen: Sie verbrennt von unten. */
  async function verbrennen(i: number): Promise<void> {
    const b = knopf[i]!, q = F.ort(b), c: RGB = [255, 120, 30]; o.klang.karte(); b.style.zIndex = '9'; const d = 760, an = performance.now(); b.style.setProperty('mask', 'linear-gradient(0deg,#0000 46%,#000 54%) 0 100%/100% 220% no-repeat');
    b.animate([{ maskPosition: '0 0%', filter: 'brightness(1)' }, { filter: 'brightness(1.5) sepia(.7) saturate(2)', offset: .3 }, { maskPosition: '0 100%', filter: 'brightness(.5) sepia(1)' }], { duration: d, fill: 'forwards', easing: 'ease-in' });
    const feuer = (): void => { const k = (performance.now() - an) / d; if (k >= 1) return; F.glut(q, q.y + q.h * (.5 - k * k), c, 7); requestAnimationFrame(feuer); }; feuer(); await warte(d + 120);
  }
}
