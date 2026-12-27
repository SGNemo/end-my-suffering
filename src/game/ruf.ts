import { BILD } from './assets.ts';
import type { Stage } from './stage.ts';
import type { V3 } from './gl.ts';
/** Großer Moment der Gefährten: Ihr gezeichnetes Gesicht fährt als schräger Streifen ins Bild, wie ein Einschub im Anime, während die Welt dahinter weiterläuft. Hält nichts auf, der Einschlag bleibt, wo er war.
 *  Bilder `p_ruf_<id>` (nur zugeschnitten, tools/art/gefaehrten/ruf.py). Höchstens alle `PAUSE` Sekunden, nicht im ruhigen Modus und nicht ab Tempo 4×. */
const W = 960, H = 400, PAUSE = 5, bilder = new Map<string, HTMLImageElement>(); let zuletzt = -1e9, lauf = 0;
const klemm = (v: number): number => Math.max(0, Math.min(1, v)), zufall = (i: number, k: number): number => Math.abs(Math.sin(i * 127.1 + k * 311.7) * 43758.5) % 1;
/** Gesichter, die im Bild nach links schauen, werden gespiegelt: Alle schauen nach rechts zum Gegner. */
const LINKS = new Set(['knecht', 'knochen', 'kraehe', 'kroete', 'priesterin', 'reh', 'maeher']);
/** Lädt das Bild vor, sobald der Gefährte im Kampf steht, damit im Moment selbst nichts stockt. */
export function rufLaden(id: string): void { const a = BILD['p_ruf_' + id]; if (bilder.has(id) || !a) return; const i = new Image(); i.src = a; bilder.set(id, i); void i.decode().catch(() => bilder.delete(id)); }
export function ruf(st: Stage, id: string, farbe: V3, dauer: number): void {
  rufLaden(id); const box = document.querySelector<HTMLElement>('#ruf'), im = bilder.get(id); if (zuletzt > st.t) zuletzt = -1e9; if (!box || !im?.naturalWidth || st.calm || st.tempo > 2.5 || st.t - zuletzt < PAUSE) return;
  zuletzt = st.t; const ich = ++lauf, g = box.querySelector('canvas')!.getContext('2d')!, rgb = (a: number, h = 0) => `rgba(${farbe.map(v => Math.round(255 * (v + (1 - v) * h))).join(',')},${a})`;
  // Ausgefranster Rand wie mit dem trockenen Pinsel gezogen, je Blatt (1/24 s) ein wenig anders
  const rand = (y: number, auf: number, blatt: number): void => { g.beginPath(); g.moveTo(0, y); for (let i = 0; i <= 24; i++) g.lineTo(i * W / 24, y + auf * (5 + 9 * zufall(i, y + blatt % 3) * (1 - i / 30))); g.lineTo(W, y); g.closePath(); g.fillStyle = rgb(1, .15); g.fill(); };
  // Rückt die Kamera den Helden nach links, weicht der Streifen mit: Sein Kopf bleibt frei
  const platz = (): number => { const h = st.hero, c = st.r.cam; return h ? Math.max(-140, Math.min(0, c.x + (h.jetzt(0)[0] - c.x) * c.z + c.dx - 605)) : 0; };
  st.after(dauer, () => { if (ich === lauf) box.hidden = true; });
  st.run(dauer - .01, el => {
    if (ich !== lauf) return; box.hidden = false; const blatt = Math.floor(el * 24), t = blatt / 24, auf = 1 - (1 - klemm(t / .12)) ** 3, zu = klemm((el - dauer + .14) / .14), z = 1.16 - .10 * klemm(el / dauer), x = -70 * Math.exp(-el * 9) + 14 * el;
    box.style.setProperty('--h', String(auf * (1 - zu * zu))); box.style.setProperty('--x', `${Math.round(-260 * (1 - auf) + 420 * zu * zu + platz())}px`);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.save(); if (LINKS.has(id)) { g.translate(W + 2 * x, 0); g.scale(-1, 1); } g.drawImage(im, x - W * (z - 1) / 2, -H * (z - 1) / 2, W * z, H * z); g.restore();
    let v = g.createLinearGradient(0, 0, W, 0); v.addColorStop(0, 'rgba(4,3,10,.75)'); v.addColorStop(.25, 'rgba(4,3,10,0)'); v.addColorStop(.75, 'rgba(4,3,10,0)'); v.addColorStop(1, 'rgba(4,3,10,.8)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    // Licht in seiner Farbe zieht einmal über das Gesicht
    g.globalCompositeOperation = 'screen'; const l = -200 + 1500 * klemm((el - .06) / .5); v = g.createLinearGradient(l - 170, 0, l + 170, 90); v.addColorStop(0, rgb(0)); v.addColorStop(.5, rgb(.42, .3)); v.addColorStop(1, rgb(0)); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.fillStyle = rgb(.30); for (let i = 0; i < 9; i++) { const y = H * (i < 5 ? .02 + .15 * zufall(i, blatt) : .83 + .15 * zufall(i, blatt)), b = W * (.2 + .5 * zufall(i, 3 + blatt)), a = W * zufall(i, 7 + blatt) - 100; g.beginPath(); g.moveTo(a, y); g.lineTo(a + b, y + 1); g.lineTo(a, y + 3 + 3 * zufall(i, 9)); g.fill(); }
    g.globalCompositeOperation = 'source-over'; if (blatt < 2) { g.fillStyle = blatt ? rgb(.35, .5) : rgb(.85, .7); g.fillRect(0, 0, W, H); } rand(0, 1, blatt); rand(H, -1, blatt);
  });
}
