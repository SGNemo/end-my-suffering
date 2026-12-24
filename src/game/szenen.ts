/** Der eigene Bildschirm jedes Ereignisses. Regeln und Texte stehen in `ereignisse.ts`, hier steht nur, wie es aussieht und sich bewegt:
 *  `SZENEN` nennt je Ereignis Bilder, Zusätze hinter der Schrift und was sich mit der Wahl bewegt. Wo die Antworten sitzen und wie die Schrift aussieht, steht in `web/szenen.css`. */
import { BILD } from './assets.ts';
import { Flaeche, LICHT, type LichtId } from './szenenlicht.ts';
import { auge, augenart, irisAus } from './auge.ts';
import { belebe, braut, kutte, ladeLeben, leereLeben } from './leben.ts';
type P = [number, number]; type G = CanvasRenderingContext2D;
export interface Lage { /** Nummer der Antwort unter der Maus oder -1. */ wahl: number; /** Weich nachgeführt: 0..1, wie sehr eine gewählt ist. */ an: number; maus: P; ziel: P; t: number; /** 1 gut, -1 schlecht, 0 noch offen. */ ergebnis: number; leben: number; hoechst: number; held: string; /** Kennung des Helden, für seinen Namen im Stein. */ id: string; ruhig: boolean; /** Sekunden seit der Entscheidung, 0 solange noch offen. */ seit: number; }
interface Szene {
  bilder?: string[]; /** HTML zwischen Hintergrund und Schrift. */ dazu?: (l: Lage) => string; /** Gemalte Fläche, höchstens `takt` Bilder je Sekunde. */ male?: (g: G, l: Lage) => void; takt?: number;
  /** Einmal je Auswahl, sobald die Antworten stehen. */ steht?: (s: HTMLElement, l: Lage) => void; /** Bei jedem Wechsel der Antwort unter der Maus. */ zeigt?: (e: HTMLElement, l: Lage) => void;
}
const zufall = (s: number) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------- Beichtstuhl: Augenpaare hinter dem Gitter ----------
const PAARE: [number, number, number, number, number][] = [[150, 330, 17, 1, 0], [330, 250, 22, 0, 0], [255, 185, 10, 3, 0], [120, 820, 20, 2, 0], [300, 790, 13, 0, 0], [400, 838, 15, 3, .1], [1580, 260, 24, 2, 0], [1745, 330, 15, 0, 0], [1665, 185, 11, 1, 0], [1540, 800, 16, 3, 0], [1700, 770, 21, 1, 0], [1810, 640, 10, 0, .1], [770, 560, 11, 3, 0], [1150, 600, 13, 2, 0], [790, 800, 16, 0, 0], [1130, 810, 18, 1, 0], [622, 170, 13, 2, 0], [618, 250, 8, 0, 0], [1318, 175, 14, 0, 0], [1326, 300, 9, 3, 0], [70, 60, 9, 1, 0], [860, 68, 8, 3, 0], [1835, 80, 9, 2, 0]];
let arten: ReturnType<typeof augenart>[] | null = null;
function blicke(g: G, l: Lage): void {
  arten ??= ([['#ffb02a', 'oval'], ['#ff3a1c', 'schlitz'], ['#ffd24a', 'ringe'], ['#ff7a1e', 'oval']] as const).map(([f, pupille]) => augenart({ iris: irisAus(f, '#7a2010'), pupille, haut: { licht: '#2a1c18', schatten: '#150d0c', tief: '#060304', glut: '#ff5a30' }, weiss: { oben: '#3a1410', unten: '#c9a184' }, schimmer: '#ff5a2a', licht: ['#fff2cc', '#ff9a3a', '#c02a10'], form: { hoch: .8, schraeg: .12, wimpern: .5, braue: 0 } }));
  g.clearRect(0, 0, 1920, 1080); const [mx, my] = l.wahl >= 0 && !l.ergebnis ? l.ziel : l.maus;
  // Hinter dem Gitter sitzt er selbst: In seiner Kapuze liegen die meisten Augen. Eine schlechte Lüge, und sie schließen sich, bis nur noch eines schaut
  const K = 1.22, kx = 960 + 6 * Math.sin(l.t * .7), ky = 330 + 5 * Math.sin(l.t * 1.1); kutte(g, kx, ky, K);
  const IN: readonly (readonly [number, number, number, number, number])[] = [[0, -118, 13, 0, 0], [0, -52, 21, 1, 0], [-6, 22, 16, 2, .1], [8, 84, 12, 3, .2]];
  [...IN.map(([x, y, r, a, zu]) => [kx + x * K, ky + y * K, r * K, a, zu] as const), ...PAARE].forEach(([x, y, r, a, zu], i) => {
    // Sie öffnen sich nacheinander, danach blinzelt jedes für sich
    const auf = Math.min(1, Math.max(0, (l.t - .25 - i * .11) * 4)), b = (l.t + i * 1.73) % (4.1 + i % 5), lid = b < .16 ? 1 - Math.abs(b / .08 - 1) : 0, eng = l.ergebnis < 0 ? (i === 1 ? .3 : Math.max(0, Math.min(1, (l.seit - .3 - i * .09) * 1.6))) : i < IN.length ? 0 : l.wahl === 1 ? .22 : 0; const z = Math.max(1 - auf, lid, zu, eng); if (z > .97) return;
    for (const s of [-1, 1] as const) { const ex = x + s * r * 3.1, w = Math.atan2(my - y, mx - ex), k = .62 * Math.min(1, Math.hypot(mx - ex, my - y) / 160); g.save(); g.translate(ex, y); g.rotate(s * .03); g.scale(s * r, r); auge(g, { zu: z, x: Math.cos(w) * k * s, y: Math.sin(w) * k * .5, pup: l.ergebnis > 0 ? 1.15 : .75, dreh: 0 }, 1, arten![a]!); g.restore(); }
  });
}

// ---------- Krähen: die Hochzeitsgäste und der Galgenvogel ----------
/** Eine Krähe aus Schatten, nach rechts gewandt. k: Größe, tief: 0 fern bis 1 nah, rand: Farbe des Streiflichts, zu: Lid. */
function kraehe(g: G, x: number, y: number, k: number, links: boolean, tief: number, R: () => number, farbe: [string, string], rand: string, zu: number, kopf = 0): void {
  g.save(); g.translate(x, y); g.scale(links ? -k : k, k); g.rotate(kopf); g.fillStyle = farbe[0]; g.beginPath(); g.moveTo(-90, 420); g.bezierCurveTo(-96, 120, -78, 30, -46, -14);
  for (let i = 0; i < 7; i++) { const u = i / 7; g.lineTo(-46 + u * 50 + (R() - .5) * 3, -14 - 34 * Math.sin(u * 1.6) - R() * 7); } g.bezierCurveTo(22, -46, 40, -28, 47, -15); g.bezierCurveTo(78, -13, 102, 0, 118, 24); g.bezierCurveTo(96, 14, 68, 13, 44, 14);
  for (let i = 0; i < 8; i++) { const u = i / 8; g.lineTo(42 + u * 26 + R() * 9, 18 + u * 110); g.lineTo(38 + u * 26, 26 + u * 110); } g.lineTo(90, 420); g.closePath(); g.fill();
  g.strokeStyle = rand; g.globalAlpha = .22 + .3 * tief; g.lineWidth = .8; g.shadowColor = rand; g.shadowBlur = 9; g.beginPath(); g.moveTo(24, -41); g.bezierCurveTo(38, -31, 43, -22, 47, -15); g.bezierCurveTo(78, -13, 102, 0, 118, 24); g.stroke(); g.shadowBlur = 0; g.globalAlpha = 1;
  if (zu < 1) {
    const e = g.createRadialGradient(21, -16, 0, 21, -16, 11); e.addColorStop(0, farbe[1] + '80'); e.addColorStop(1, farbe[1] + '00'); g.fillStyle = e; g.fillRect(8, -30, 26, 26); g.translate(21, -16); g.rotate(.15); g.beginPath(); g.ellipse(0, 0, 5.4, 4.3 * (1 - zu), 0, 0, 7); g.clip();
    const I = g.createRadialGradient(0, 1, 0, 0, 1, 5.4); I.addColorStop(0, '#ffd890'); I.addColorStop(.55, farbe[1]); I.addColorStop(1, '#200206'); g.fillStyle = I; g.fillRect(-6, -6, 12, 12); g.fillStyle = '#0a0103'; g.beginPath(); g.arc(.6, .2, 2.2, 0, 7); g.fill(); g.fillStyle = '#fff4e0'; g.beginPath(); g.arc(-1.2, -1.6, .75, 0, 7); g.fill(); g.fillStyle = '#0a0103c0'; g.fillRect(-6, -6, 12, 3.1);
  } g.restore();
}
let nebelrot: HTMLCanvasElement | null = null;
/** Die Gäste hocken fast still und werden nur zehnmal je Sekunde neu gemalt, die Braut davor bewegt sich flüssig. */
let gaesteBild: HTMLCanvasElement | null = null, gaesteZeit = -9;
function gaeste(ziel: G, l: Lage): void {
  if (!gaesteBild) { gaesteBild = document.createElement('canvas'); gaesteBild.width = ziel.canvas.width; gaesteBild.height = ziel.canvas.height; }
  if (Math.abs(l.t - gaesteZeit) > .1 || l.ruhig) { gaesteZeit = l.t; const q = gaesteBild.getContext('2d')!; q.setTransform(ziel.getTransform()); schar(q, l); }
  ziel.save(); ziel.resetTransform(); ziel.drawImage(gaesteBild, 0, 0); ziel.restore(); braut(ziel, l);
  const f = ziel.createLinearGradient(0, 0, 0, 1080); f.addColorStop(0, '#030205'); f.addColorStop(.25, '#03020500'); f.addColorStop(.75, '#03020500'); f.addColorStop(1, '#030205'); ziel.fillStyle = f; ziel.fillRect(0, 0, 1920, 1080);
}
function schar(g: G, l: Lage): void {
  if (!nebelrot) { nebelrot = document.createElement('canvas'); nebelrot.width = 1920; nebelrot.height = 1080; const n = nebelrot.getContext('2d')!, R = zufall(11); n.fillStyle = '#050103'; n.fillRect(0, 0, 1920, 1080); for (let i = 0; i < 90; i++) { const x = (i % 2 ? 1650 : 270) + (R() - .5) * 620, y = 430 + (R() - .5) * 620, r = 90 + R() * 230, q = n.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(190,26,34,${.05 + R() * .06})`); q.addColorStop(1, 'rgba(120,8,20,0)'); n.fillStyle = q; n.fillRect(x - r, y - r, 2 * r, 2 * r); } }
  g.drawImage(nebelrot, 0, 0); const R = zufall(77), V: [number, number, number, boolean, number][] = [];
  for (const S of [false, true]) for (let i = 0; i < 13; i++) { const X = [60, 330, 480, 190, 400, 20, 290, 500, 130, 390, 10, 250, 440][i]! + R() * 30, Y = [190, 170, 235, 270, 330, 350, 430, 470, 540, 610, 690, 760, 860][i]!; V.push([S ? 1920 - X - R() * 50 : X, Y + (S ? R() * 70 : 0), .8 + i / 12 * 2.1, S, i + (S ? 13 : 0)]); }
  for (const [x, y, k, S, i] of V.sort((a, b) => a[2] - b[2])) {
    const h = (k - .8) / 2.1, c = Math.round(26 * (1 - h)), b = (l.t + i * 2.37) % (5.3 + i % 4), ruck = l.ergebnis < 0 ? 0 : Math.round(ns1(Math.floor(l.t * 1.4 + i * 7.3) + i * 31) * 3 - 1.5) * .035;
    // Bei einem Fehlgriff starren alle still herüber
    kraehe(g, x, y + (l.ruhig ? 0 : Math.sin(l.t * .9 + i) * 2), k, S, h, zufall(100 + i), [`rgb(${c + 3},${Math.round(c * .2) + 1},${Math.round(c * .3) + 3})`, '#e8481c'], '#e13c38', l.ergebnis < 0 ? 0 : b < .2 ? 1 - Math.abs(b / .1 - 1) : 0, l.ruhig ? 0 : ruck);
  }
}
const ns1 = (n: number): number => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

// ---------- Schatten vor dem Mondfenster ----------
const WIEGE = `<svg class="schatten" width="1920" height="1080"><g transform="translate(560 420) scale(.57)"><g class="amme"><path d="M1500 1100C1496 900 1470 760 1476 640 1480 560 1520 520 1556 506 1530 486 1514 452 1516 410 1518 352 1556 316 1604 316 1654 316 1690 354 1690 410 1690 452 1674 486 1648 506 1696 520 1732 566 1738 640 1748 780 1722 900 1724 1100Z"/><path d="M1500 640C1440 660 1400 640 1420 560 1434 500 1476 460 1520 438L1536 462C1500 490 1474 530 1470 566 1468 590 1480 596 1512 584Z"/><path d="M1512 452 1500 436 1552 408 1560 424Z"/></g></g><g transform="translate(436 420) scale(.54)"><g class="kufe"><path d="M640 690 C650 640 700 620 760 640 L1130 690 1290 676 C1300 760 1280 850 1230 884 L716 884 C660 850 632 770 640 690Z"/><path d="M640 700C600 560 660 470 790 470 850 470 880 500 884 540L872 652Z"/><path d="M620 960C780 1010 1150 1010 1320 960L1316 940C1150 984 784 984 626 938Z"/><path d="M742 880H766L752 976H726ZM1178 880H1202L1222 972H1196Z"/><path d="M880 520 C900 430 960 400 1010 420 L1006 428 C960 414 912 440 894 528Z"/><path class="mobile" d="M1006 420V500M1006 500 986 530 1006 560 1026 530Z"/></g></g></svg>`;

export const SZENEN: Record<string, Szene> = {
  grab: { bilder: ['grab'], dazu: l => { const n = BILD['p_ereignis_stein_' + l.id]; return n ? `<img class="name" src="${n}" alt="">` : ''; } },
  beichte: { male: blicke, takt: 24, dazu: () => `<img src="${BILD.p_ereignis_gitter}" alt=""><i class="kerzenschein"></i>` },
  uhrmacher: { bilder: ['uhr', 'uhrmacher'], dazu: l => `<canvas class="leben"></canvas><i class="dunkel"></i><div class="zeit">Deine Zeit <b>${l.leben}</b> von ${l.hoechst}</div>` },
  hochzeit: { male: gaeste, takt: 30, dazu: () => `<img src="${BILD.p_ereignis_tafel}" alt=""><canvas class="leben"></canvas><img class="papier" src="${BILD.p_ereignis_papier}" alt="">`, steht: (s, l) => { if (l.ergebnis) return; const h = document.createElement('div'); h.className = 'hauptgang'; h.innerHTML = `<i>Hauptgang</i><h3>${l.held}</h3><p>im eigenen Saft, für vierzig Gäste</p>`; s.querySelector('.opts')!.insertBefore(h, s.querySelectorAll('.opt')[2]!); } },
  brunnen: { bilder: ['schacht', 'tief', 'tief2'] },
  riesenkind: { bilder: ['riese', 'decke'], dazu: () => '<i class="dunkel"></i>' },
  suppe: { bilder: ['kessel'], steht: s => { // Jeder Buchstabe treibt für sich
    const R = zufall(5); s.querySelectorAll<HTMLElement>('h2,h3').forEach(e => { e.innerHTML = (e.textContent ?? '').split(' ').map(w => `<span class="wort">${[...w].map(b => `<i style="--a:${(R() * 16 - 8).toFixed(1)}deg;--y:${(R() * 8 - 4).toFixed(1)}px;--d:${(-R() * 6).toFixed(2)}s">${b}</i>`).join('')}</span>`).join(' '); }); } },
  fuchs: { bilder: ['fuchs', 'fuchsmann'], steht: (s, l) => { // Seine Antworten sind Karten in seinen Pfoten
    const o = s.querySelector('.opts')!; s.style.setProperty('--karte', `url("${BILD.p_ereignis_spielkarte}")`); if (l.ergebnis) return; o.querySelectorAll('.opt').forEach((e, i) => e.insertAdjacentHTML('afterbegin', `<svg class="bild" viewBox="0 0 200 200">${BLATT[i]}</svg>`)); for (const q of ['links', 'rechts']) o.insertAdjacentHTML('beforeend', `<img class="pfote ${q}" src="${BILD.p_ereignis_pfote}" alt="">`); } },
  galgen: { bilder: ['galgenberg', 'rabe'],
    steht: s => s.querySelectorAll('.opt').forEach(o => o.insertAdjacentHTML('afterbegin', `<img src="${BILD.p_ereignis_schild}" alt="">`)) },
  schuster: { bilder: ['leder', 'schuster', 'schuster_g'], steht: s => { s.insertAdjacentHTML('afterbegin', GARN); s.querySelectorAll<HTMLElement>('h2,h3').forEach(naht); } },
  wiege: { bilder: ['wand', 'amme'], dazu: () => WIEGE },
  ritter: { bilder: ['reiter', 'ritter'], steht: s => s.querySelectorAll('.opt:not(.los)').forEach(o => o.insertAdjacentHTML('afterbegin', `<img src="${BILD.p_ereignis_klinge}" alt="">`)) },
  markt: { bilder: ['markt'] },
  karren: { bilder: ['kutscher', 'kutschmann', 'gasse'], steht: s => s.querySelectorAll('.opt:not(.los)').forEach((o, i) => o.insertAdjacentHTML('afterbegin', `<img src="${BILD.p_ereignis_zettel}" alt=""><u>Nr. ${[417, 418, 419][i]}</u>`)) },
  kerze: { bilder: ['kerze', 'handl', 'handr'] },
  hinterhalt: { dazu: () => `<img class="wald" src="${BILD.p_ereignis_galgenberg}" alt="">` },
};
/** Bilder auf den Karten des Fuchses: Pfote, Turm aus Zähnen, alles auf eine Karte, offene Tür. */
const zahn = (x: number, y: number, k: number, d = 0): string => `<path transform="translate(${x} ${y}) rotate(${d}) scale(${k})" d="M-20-26C-10-34-4-26 0-26 4-26 10-34 20-26 30-14 22 2 18 14 15 26 13 40 8 40 3 40 4 18 0 18-4 18-3 40-8 40-13 40-15 26-18 14-22 2-30-14-20-26Z"/>`, STRAHL = Array.from({ length: 16 }, (_, i) => `<path d="M100 ${i % 2 ? 14 : 4}V${i % 2 ? 30 : 34}" transform="rotate(${i * 22.5} 100 100)"/>`).join('');
const BLATT = [`<g class="l">${STRAHL}<circle cx="100" cy="100" r="60"/></g><g class="f"><ellipse cx="100" cy="118" rx="26" ry="21"/><ellipse cx="66" cy="96" rx="10" ry="14" transform="rotate(-24 66 96)"/><ellipse cx="87" cy="76" rx="10" ry="15" transform="rotate(-8 87 76)"/><ellipse cx="113" cy="76" rx="10" ry="15" transform="rotate(8 113 76)"/><ellipse cx="134" cy="96" rx="10" ry="14" transform="rotate(24 134 96)"/></g>`,
  `<g class="l"><path d="M20 172H180M34 182H166"/>${STRAHL}</g><g class="f">${zahn(62, 138, .8)}${zahn(100, 138, .8)}${zahn(138, 138, .8)}${zahn(81, 88, .8)}${zahn(119, 88, .8)}${zahn(100, 38, .8)}</g>`,
  `<g class="l"><path d="M100 8 192 100 100 192 8 100Z"/><path d="M100 26 174 100 100 174 26 100Z"/></g><g class="f">${zahn(100, 94, 1.7)}</g><g class="l">${[0, 90, 180, 270].map(d => `<circle cx="100" cy="16" r="5" transform="rotate(${d} 100 100)"/>`).join('')}</g>`,
  `<g class="l"><path d="M48 184V74A52 52 0 0 1 152 74V184ZM30 184H170"/>${[0, 1, 2, 3].map(i => `<path d="M${60 - i * 12} ${190 + i * 4}H${140 + i * 12}" opacity=".5"/>`).join('')}</g><g class="f"><path d="M64 184V78A36 36 0 0 1 100 42V184Z" opacity=".85"/><circle cx="128" cy="78" r="5"/><circle cx="120" cy="104" r="2.6"/><circle cx="136" cy="120" r="3"/></g>`];
const faden = (id: string, a: string, b: string, c: string): string => `<pattern id="${id}" width="5" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><path fill="${c}" d="M0 0H5V40H0Z"/><path fill="${a}" d="M.6 0H4.2V40H.6Z"/><path fill="${b}" d="M1.5 0H2.8V40H1.5Z"/></pattern>`;
/** Garn im Plattstich: jeder Faden dunkel gefasst mit einem Glanz in der Mitte. */
const GARN = `<svg width="0" height="0" style="position:absolute"><defs>${faden('garn', '#a8241c', '#e8604c', '#3a0805')}${faden('gold', '#d8821c', '#ffd890', '#5a2404')}</defs></svg>`;
/** Schrift aus Garn: derselbe Buchstabe als Loch, als Fäden und als Lichtkante. */
function naht(e: HTMLElement): void { const t = e.textContent ?? ''; e.setAttribute('aria-label', t); e.classList.add('naht'); e.innerHTML = `<svg><text class="loch" y="1em" dy="3">${t}</text><text class="garn" y="1em">${t}</text><text class="glanz" y="1em" dy="-1">${t}</text></svg>`; }

export class Szenen {
  /** Läuft gerade ein Ereignis? Solange wird der Wald dahinter nicht gezeichnet. */ an = false; private e: HTMLElement; private f: Flaeche | null = null; private id = ''; private z = 0; private g: G | null = null; private naechstes = 0; private wahlweich = 0; private b: G | null = null; private bald = 0;
  l: Lage = { wahl: -1, an: 0, maus: [960, 540], ziel: [960, 540], t: 0, ergebnis: 0, leben: 0, hoechst: 0, held: '', id: '', ruhig: false, seit: 0 };
  constructor(vor: Element) { this.e = document.createElement('div'); this.e.id = 'szene'; this.e.hidden = true; vor.before(this.e); addEventListener('pointermove', e => { if (!this.an) return; const b = this.e.getBoundingClientRect(); this.l.maus = [(e.clientX - b.left) / b.width * 1920, (e.clientY - b.top) / b.height * 1080]; }); }
  async auf(id: string, l: Partial<Lage>, quality = 1): Promise<void> {
    const s = SZENEN[id]!; this.id = id; this.l = { ...this.l, wahl: -1, an: 0, t: 0, ergebnis: 0, seit: 0, ziel: [960, 540], ...l }; this.e.className = 's-' + id; this.e.innerHTML = ''; this.g = null; this.b = null; this.naechstes = 0; this.bald = 0; await ladeLeben(id);
    if (id in LICHT) { this.f ??= new Flaeche(quality); await this.f.nimm(id as LichtId, (s.bilder ?? []).map(b => BILD['p_ereignis_' + b]!)); this.e.append(this.f.canvas); }
    if (s.male) { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; this.g = c.getContext('2d')!; this.e.append(c); } if (s.dazu) this.e.insertAdjacentHTML('beforeend', s.dazu(this.l));
    // Lebendiges liegt über allen Bildern, außer eine Szene gibt ihm selbst einen Platz
    let c = this.e.querySelector<HTMLCanvasElement>('canvas.leben'); if (!c) { c = document.createElement('canvas'); c.className = 'leben'; this.e.append(c); } c.width = 1920; c.height = 1080; this.b = c.getContext('2d')!;
    await Promise.all([...this.e.querySelectorAll('img')].map(i => i.decode().catch(() => {}))); s.zeigt?.(this.e, this.l); this.e.hidden = false; this.an = true; this.takt(0);
  }
  /** Verbindet die Antworten auf dem Bildschirm mit der Szene. */
  steht(schirm: HTMLElement): void {
    const s = SZENEN[this.id]!, o = [...schirm.querySelectorAll<HTMLElement>('.opt')]; s.steht?.(schirm, this.l); if (this.l.ergebnis) return;
    o.forEach((b, i) => { const rein = (): void => { if (this.l.ergebnis || (b as HTMLButtonElement).disabled) return; const r = b.getBoundingClientRect(), q = this.e.getBoundingClientRect(); this.l.wahl = i; this.l.ziel = [((r.left + r.right) / 2 - q.left) / q.width * 1920, ((r.top + r.bottom) / 2 - q.top) / q.height * 1080]; this.z = 1; this.e.dataset.wahl = String(i); s.zeigt?.(this.e, this.l); };
      b.addEventListener('pointerenter', rein); b.addEventListener('focus', rein); b.addEventListener('pointerleave', () => { if (this.l.ergebnis || schirm.classList.contains('weg')) return; this.z = 0; this.l.wahl = -1; delete this.e.dataset.wahl; s.zeigt?.(this.e, this.l); }); });
  }
  ergebnis(wahl: number, gut: boolean): void { this.l.wahl = wahl; this.l.ergebnis = gut ? 1 : -1; this.z = .35; this.e.dataset.wahl = String(wahl); this.l.seit = this.l.ruhig ? 9 : .001; this.e.classList.add('danach', gut ? 'gut' : 'schlecht'); if (!this.l.ruhig) this.e.classList.add('schlag'); SZENEN[this.id]!.zeigt?.(this.e, this.l); }
  takt(dt: number): void {
    if (!this.an) return; const l = this.l; if (!l.ruhig) l.t += dt; else l.t = Math.max(l.t, 6); if (l.ergebnis) l.seit += dt; l.an += (this.z - l.an) * Math.min(1, dt * 7); if (l.wahl >= 0) this.wahlweich = l.wahl; if (this.id in LICHT) this.f?.male(l.t, l.maus, l.ziel, l.an, this.wahlweich, l.ergebnis, l.seit);
    this.naechstes -= dt; if (this.g && this.naechstes <= 0) { this.naechstes = 1 / (SZENEN[this.id]!.takt ?? 24); SZENEN[this.id]!.male!(this.g, l); }
    this.bald -= dt; if (this.b && this.bald <= 0) { const d = 1 / (l.ruhig ? 8 : 30); belebe(this.b, this.id, l, d - this.bald); this.bald = Math.max(0, this.bald + d); }
  }
  /** Tritt zurück, solange davor noch Karten gewählt werden. */
  leise(): void { this.e.classList.add('leise'); }
  /** Hinterhalt: Krallen reißen das Bild auf, dahinter stehen die Gegner. */
  risse(gegner: string[]): void { const n = Math.min(4, Math.max(3, gegner.length)); for (let i = 0; i < n; i++) { const x = 560 + i * (1180 / n), b = 1080 / n + 40, form = (r: number): string => `polygon(${x + 330 - r}px ${-20 + i * 26}px,${x + 330 + b * .55 + r}px ${-20}px,${x + b * .82 + r}px 520px,${x - 60 + b * .30 + r * .2}px ${1110 - i * 34}px,${x - 20 - r}px 560px)`, g = gegner[i % gegner.length]!;
    this.e.insertAdjacentHTML('beforeend', `<div class="riss" style="--i:${i};clip-path:${form(7)}"><div style="clip-path:${form(0)}">${g.replace('<img', `<img style="left:${x + b * .5 - 330}px;top:${i % 2 ? 250 : 170}px;width:720px;height:820px;object-fit:contain"`)}</div></div>`); } }
  weg(): void { if (!this.an) return; this.an = false; this.e.hidden = true; this.e.innerHTML = ''; delete this.e.dataset.wahl; this.g = null; this.b = null; gaesteBild = null; leereLeben(); this.f?.leere(); }
}
