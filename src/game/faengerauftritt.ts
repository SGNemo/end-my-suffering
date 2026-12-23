/** Auftritt des Rattenfängers: erst sein Auge in Großaufnahme, dann reißt es auf und er steht wie in einem Manga-Panel da. */
import { Augenfilm } from './augenfilm.ts';
import { F_AUGEN, F_POSEN } from './faenger3d.ts';
import type { Faenger3D } from './faenger3d.ts';
type Ctx = CanvasRenderingContext2D;
const W = 1920, H = 1080, TINTE = '#07060d', PAPIER = '#f6f4ec', LIME = '#c6ff3a';
export const FAENGER_S = 3.7;
/** Anteil der Zeit, den das Auge bekommt, danach kommt das Panel. */
const AUGE = .47;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), aus = (x: number) => 1 - (1 - clamp(x)) ** 3;
const leinwand = (): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')!]; };

export class FaengerAuftritt {
  private film = new Augenfilm(1280, 720, true, F_AUGEN); private figur = leinwand(); private grund: HTMLCanvasElement[] = []; private auge = document.createElement('canvas'); bereit = false;
  baue(F: Faenger3D): void {
    this.film.neu(); if (this.bereit) return; this.auge.width = 1280; this.auge.height = 720;
    // Figur mit dicker Kontur
    const [f] = leinwand(); F.gesicht = 'grins'; F.szene(f, { p: F_POSEN.lauer, von: [.30, .92, 1.62], nach: [.04, .98, 0], fov: 50, roll: -9, zu: 0, wind: 5, dicke: 5 } as Parameters<Faenger3D['szene']>[1], 0xd8ffb0);
    const [u, k] = leinwand(); k.drawImage(f, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = TINTE; k.fillRect(0, 0, W, H); const g = this.figur[1]; for (const r of [12, 8, 4]) for (let i = 0; i < 48; i++) g.drawImage(u, r * Math.cos(i / 48 * 6.283), r * Math.sin(i / 48 * 6.283)); g.drawImage(f, 0, 0);
    // Zwei Würfe der Tuschelinien, damit der Grund lebt. Die Flächen bleiben stehen und der Wechsel bleibt langsam, damit nichts flackert
    this.grund = [7, 91].map(s => { const [c, h] = leinwand(); let z = s; const q = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) q(); const mx = 960, my = 470; h.fillStyle = LIME; h.fillRect(0, 0, W, H); const s0 = z; z = 4242; h.beginPath(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, r = i % 2 ? 480 + 200 * q() : 780 + 260 * q(); h.lineTo(mx + Math.cos(a) * r * 1.2, my + Math.sin(a) * r * .8); } h.fillStyle = PAPIER; h.fill(); h.fillStyle = TINTE; z = s0;
      for (let i = 0; i < 230; i++) { const a = q() * 6.283, r0 = 560 + 380 * q(), d = .002 + .011 * q() ** 2; h.beginPath(); h.moveTo(mx + Math.cos(a) * r0 * 1.25, my + Math.sin(a) * r0 * .9); h.lineTo(mx + Math.cos(a - d) * 2400, my + Math.sin(a - d) * 2400); h.lineTo(mx + Math.cos(a + d) * 2400, my + Math.sin(a + d) * 2400); h.fill(); } return c; });
    this.bereit = true;
  }
  /** Nur das Panel, wurf 0 oder 1. */
  panel(g: Ctx, wurf = 0, zoom = 1, dx = 0): void { g.drawImage(this.grund[wurf]!, 0, 0); g.save(); g.translate(1080 + dx, 600); g.scale(zoom, zoom); g.drawImage(this.figur[0], -960, -600); g.restore(); }
  /** q 0..1. ruhig: ohne Rucken, Aufreißen und Zoom. */
  zeichne(g: Ctx, q: number, name: string, ruhig: boolean): void {
    g.clearRect(0, 0, W, H); const ende = clamp((q - .92) / .08); g.save(); g.globalAlpha = 1 - ende;
    const auf = ruhig ? clamp((q - AUGE) / .06) : aus((q - AUGE) / .05), auge = (): void => { const a = this.auge.getContext('2d')!; this.film.zeichne(a, clamp(q / AUGE), AUGE * FAENGER_S, [.8, 1, .3], false); g.drawImage(this.auge, 0, 0, W, H); };
    if (auf <= 0) { auge(); g.restore(); return; }
    const n = q - AUGE, blatt = Math.floor(n * FAENGER_S * 5); this.panel(g, ruhig ? 0 : blatt % 2, ruhig ? 1 : 1.05 + .22 * (1 - aus(n / .06)) + .05 * n, ruhig ? 0 : 4 * (blatt % 2));
    if (auf < 1) { if (ruhig) { g.globalAlpha = (1 - auf) * (1 - ende); auge(); } else for (const s of [-1, 1]) { g.save(); g.translate(0, s * 700 * auf); g.beginPath(); const y = (x: number) => 540 + 250 * (x / W - .5) + 22 * Math.sin(x * .021); if (s < 0) { g.moveTo(0, -400); g.lineTo(W, -400); for (let x = W; x >= 0; x -= 80) g.lineTo(x, y(x)); } else { g.moveTo(0, H + 400); g.lineTo(W, H + 400); for (let x = W; x >= 0; x -= 80) g.lineTo(x, y(x)); } g.closePath(); g.clip(); auge(); g.restore(); } }
    // Name auf schrägem Balken
    const b = aus((n - .05) / .07); if (b > 0) { g.save(); g.translate(960, 905); g.rotate(-.055); g.translate(ruhig ? 0 : -2200 * (1 - b), 0); if (ruhig) g.globalAlpha = b * (1 - ende); g.fillStyle = LIME; g.fillRect(-1300, -92, 2600, 200); g.fillStyle = TINTE; g.fillRect(-1300, -76, 2600, 168); g.font = "700 142px 'Grenze Gotisch'"; g.textAlign = 'center'; g.fillStyle = PAPIER; g.fillText(name, 0, 52); g.restore(); }
    g.restore();
  }
}
