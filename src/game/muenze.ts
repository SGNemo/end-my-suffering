/** Münzwurf des Rußgängers vor jedem Kampf: Er schnippt sie hoch, sie dreht sich, bleibt kurz stehen und zeigt Kopf oder Zahl. Was fällt, steht im Kampf schon fest (`Combat.muenze`).
 *  Ton: noch keiner, der Auftraggeber lässt ihn mit einer Ton-KI machen. Gedacht: Schnippen mit dem Daumen, helles Sirren beim Drehen, Klacken beim Stehenbleiben, bei Kopf ein warmer Nachhall, bei Zahl ein dumpfes Klimpern auf dem Boden. */
import type { Muenze } from '../core/combat.ts';
import { clamp, sanft, schein } from './intro.ts';
type Ctx = CanvasRenderingContext2D; const TAU = Math.PI * 2, R = 120;
/** Dauer in Sekunden und Zeitpunkte: ab wann sie steht, ab wann sie geht. */
export const WURF_S = 1.9; const STEHT = .82, GEHT = 1.52;
/** Ort auf der Leinwand (1920 breit): Hand des Helden, Scheitel, Boden vor ihm. */
const HAND = [648, 470] as const, OBEN: [number, number] = [760, 300], BODEN = [790, 640] as const;

function seite(zeichen: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 2 * R + 8; const g = c.getContext('2d')!; g.translate(R + 4, R + 4); const kreis = (r: number) => { g.beginPath(); g.arc(0, 0, r, 0, TAU); };
  const v = g.createRadialGradient(-R * .45, -R * .5, R * .1, 0, 0, R * 1.15); v.addColorStop(0, '#ffe9a8'); v.addColorStop(.35, '#d9a441'); v.addColorStop(.75, '#8a5a1c'); v.addColorStop(1, '#3a220a'); g.fillStyle = v; kreis(R); g.fill();
  g.strokeStyle = '#2a1706'; g.lineWidth = 3; kreis(R - 2); g.stroke(); g.lineWidth = 5; kreis(R * .84); g.strokeStyle = '#5a370f'; g.stroke(); g.lineWidth = 2; kreis(R * .815); g.strokeStyle = '#ffdf95'; g.stroke();
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; g.strokeStyle = i % 2 ? '#4a2c0c' : '#e9bd62'; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * R * .89, Math.sin(a) * R * .89); g.lineTo(Math.cos(a) * R * .97, Math.sin(a) * R * .97); g.stroke(); }
  // Prägung: Schatten nach rechts unten, Lichtkante nach links oben, dazwischen die Fläche
  for (const [d, f] of [[4, '#3a2109'], [-3, '#fff0bd'], [0, '#b98032']] as const) { g.save(); g.translate(d, d); g.fillStyle = g.strokeStyle = f; zeichen(g); g.restore(); }
  // Abgegriffen: Ruß in den Vertiefungen
  for (let i = 0; i < 90; i++) { const q = Math.sin(i * 91.7) * 43758.5, a = (q - Math.floor(q)) * TAU, w = Math.sin(i * 47.3) * 24634.6, r = Math.sqrt(w - Math.floor(w)) * R * .8; g.fillStyle = `rgba(30,16,8,${.05 + .10 * (i % 3)})`; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 3 + i % 7, 1.5 + i % 4, a, 0, TAU); g.fill(); }
  return c;
}
/** Kopf: Gesicht im Schatten unter dem schiefen Zylinder. */
const kopf = (g: Ctx): void => { g.save(); g.rotate(-.10); g.beginPath(); g.moveTo(-34, -72); g.quadraticCurveTo(0, -80, 40, -70); g.quadraticCurveTo(30, -44, 32, -18); g.lineTo(-30, -18); g.quadraticCurveTo(-26, -44, -34, -72); g.fill(); g.beginPath(); g.ellipse(0, -10, 58, 9, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-31, 4); g.lineTo(-27, 34); g.quadraticCurveTo(-14, 60, 0, 64); g.quadraticCurveTo(14, 60, 27, 34); g.lineTo(31, 4); g.quadraticCurveTo(0, 12, -31, 4); g.fill(); g.restore(); };
const augen = (g: Ctx): void => { g.fillStyle = '#2a1504'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 6 + 1, 24); g.quadraticCurveTo(s * 15, 15, s * 24, 19); g.quadraticCurveTo(s * 15, 27, s * 6 + 1, 24); g.fill(); } };
const zahl = (g: Ctx): void => { g.font = "700 150px 'Pirata One',serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, 6); for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? 5 : 12; g.lineTo(s * 62 + r * Math.cos(a), r * Math.sin(a)); } g.fill(); } };
let seiten: Record<Muenze, HTMLCanvasElement> | undefined;
const lade = (): Record<Muenze, HTMLCanvasElement> => seiten ??= { kopf: ((): HTMLCanvasElement => { const c = seite(kopf), g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, R + 4, R + 4); g.rotate(-.05); augen(g); return c; })(), zahl: seite(zahl) };

/** Vor einem Boss steht oben noch sein Name: Dann bleibt sie darunter. */
export const unterNamen = (ja: boolean): void => { OBEN[1] = ja ? 505 : 300; };
/** Ein Bild des Wurfs. t: Sekunden seit Beginn, 0 bis WURF_S. */
export function male(g: Ctx, t: number, m: Muenze): void {
  g.clearRect(0, 0, 1920, 1080); if (t < 0 || t > WURF_S) return; const S = lade(), gut = m === 'kopf', f = sanft(0, STEHT, t), geht = clamp((t - GEHT) / (WURF_S - GEHT)), e = geht * geht;
  // Steil hoch mit Überschwung, am Scheitel wird sie langsam und dreht sich dem Blick zu
  const ueber = Math.sin(Math.PI * clamp(t / STEHT)) * 46, ziel = gut ? HAND : BODEN; let x = HAND[0] + (OBEN[0] - HAND[0]) * f, y = HAND[1] + (OBEN[1] - HAND[1]) * (1 - (1 - clamp(t / STEHT)) ** 3) - ueber, r = 14 + 74 * f;
  x += (ziel[0] - x) * (gut ? e : geht); y += (ziel[1] - y) * e; r *= 1 - (gut ? .86 : .72) * e;
  const u = 1 - clamp(t / STEHT), dreh = u * u * TAU * 3.5 + (gut ? 0 : e * 9), c = Math.cos(dreh), vorn = c >= 0 ? m : m === 'kopf' ? 'zahl' : 'kopf', h = Math.max(.03, Math.abs(c)), dicke = r * .10 * Math.sqrt(1 - Math.min(1, h * h)) + r * .03, a = gut ? 1 - clamp((geht - .8) / .2) : 1 - geht ** 4;
  g.globalAlpha = a; const blitz = Math.max(0, 1 - Math.abs(t - STEHT - .04) / .16);
  if (gut) schein(g, x, y, r * 3.4, [255, 120, 190], a * (.35 * sanft(STEHT - .1, STEHT + .1, t) + .5 * blitz)); schein(g, x, y, r * 2.2, [255, 200, 110], .3 * a);
  g.save(); g.translate(x, y); g.rotate(-.12); g.fillStyle = '#4a2c0c'; for (let i = 6; i > 0; i--) { g.beginPath(); g.ellipse(0, dicke * i / 6, r, r * h, 0, 0, TAU); g.fill(); }
  g.save(); g.scale(1, h); if (!gut && t > STEHT) g.filter = `brightness(${1 - .35 * sanft(STEHT, STEHT + .3, t)}) saturate(${1 - .5 * sanft(STEHT, STEHT + .3, t)})`; g.drawImage(S[vorn], -r, -r, 2 * r, 2 * r); g.restore();
  // Glanz wandert über die Fläche, solange sie sich dreht
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * (.5 * (1 - h) + .35 * blitz); g.fillStyle = '#ffe6b0'; g.beginPath(); g.ellipse(0, 0, r, r * h, 0, 0, TAU); g.fill(); g.restore();
  const w = sanft(STEHT, STEHT + .12, t) * (1 - sanft(GEHT, GEHT + .2, t)); if (w > 0) { g.globalAlpha = w; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = '#000'; g.shadowBlur = 14; g.font = "700 84px 'Pirata One',serif"; g.fillStyle = gut ? '#ff9ccf' : '#a9a2b8'; g.fillText(gut ? 'Kopf' : 'Zahl', OBEN[0] + 112, OBEN[1] + 26); g.shadowBlur = 0; } g.globalAlpha = 1;
}
/** Spielt den Wurf ab, wartet bis er vorbei ist. ruhig: nur die liegende Münze, ohne Flug. */
export async function wirf(c: HTMLCanvasElement, m: Muenze, tempo: number, ruhig: boolean, warte: (s: number) => Promise<void>): Promise<void> {
  const g = c.getContext('2d')!, jetzt = () => performance.now() / 1000, von = ruhig ? STEHT + .15 : 0, bis = ruhig ? GEHT : WURF_S, t0 = jetzt(); c.hidden = false;
  try { for (let t = von; t < bis; t = von + (jetzt() - t0) * tempo) { male(g, t, m); await warte(1 / 60); } } finally { c.hidden = true; }
}
