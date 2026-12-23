/** Das Blinzeln: Der ganze Bildschirm schließt sich von oben und unten wie ein Lid. Markenzeichen des Sandmanns, kein anderer Boss benutzt es. Liegt über dem Kampf, aber unter der Anzeige. */
export interface Blinzeln { t0: number; /** Sekunden bis zu, zu, wieder auf */ zu: number; dunkel: number; auf: number; /** 1 ganz zu, darunter nur halb */ tief: number; }
let c: HTMLCanvasElement | null = null, leer = true;
const weich = (x: number): number => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
/** Wie weit das Lid zu ist, 0 bis 1. */
export function lidstand(b: Blinzeln, t: number): number { const q = t - b.t0; return b.tief * (q < 0 ? 0 : q < b.zu ? weich(q / b.zu) : q < b.zu + b.dunkel ? 1 : 1 - weich((q - b.zu - b.dunkel) / b.auf)); }
export function lidWeg(): void { if (!leer) { c?.getContext('2d')!.clearRect(0, 0, 1920, 1080); leer = true; } }
/** Zeichnet das Lid, k: wie weit zu. Im ruhigen Modus bewegt sich nichts, das Bild wird nur dunkel. */
export function lid(k: number, ruhig: boolean): void {
  if (k <= .002) { lidWeg(); return; } if (!c) { c = document.createElement('canvas'); c.width = 1920; c.height = 1080; c.id = 'lid'; c.style.cssText = 'position:absolute;inset:0;width:1920px;height:1080px;pointer-events:none'; document.querySelector('#bild')!.after(c); }
  const g = c.getContext('2d')!; g.clearRect(0, 0, 1920, 1080); leer = false; if (ruhig) { g.fillStyle = `rgba(3,3,6,${.86 * k})`; g.fillRect(0, 0, 1920, 1080); return; }
  // Die Lidspalte: oben fällt das Lid weit, unten kommt es nur wenig entgegen
  const M = 520, oben = M - 1000 * (1 - k), unten = M + 760 * (1 - k), rand = (y: number, tiefe: number) => { g.quadraticCurveTo(960, y * 2 - tiefe, 2260, tiefe); };
  const stufen = 14, weite = 26 + 90 * (1 - k);
  for (const s of [-1, 1]) for (let i = 0; i < stufen; i++) { const v = (i / (stufen - 1) - .5) * weite * 2 * s, y = (s < 0 ? oben : unten) + v, ecke = M + v * .4 + (s < 0 ? -1 : 1) * 190 * (1 - k); g.fillStyle = `rgba(3,3,6,${i === stufen - 1 ? 1 : .20})`; g.beginPath(); g.moveTo(-340, s < 0 ? -40 : 1120); g.lineTo(-340, ecke); if (s < 0) rand(Math.min(y, ecke), ecke); else rand(Math.max(y, ecke), ecke); g.lineTo(2260, s < 0 ? -40 : 1120); g.closePath(); g.fill(); }
  // Auf der Lidkante liegt Sand
  if (k > .25) { g.fillStyle = 'rgba(201,170,116,.34)'; for (let i = 0; i < 90; i++) { const u = (i * .618) % 1, x = 1920 * u, w = (x + 340) / 2600, ecke = M - 190 * (1 - k), y0 = Math.min(oben, ecke), y = (1 - w) ** 2 * ecke + 2 * w * (1 - w) * (y0 * 2 - ecke) + w * w * ecke + (i * 37 % 17) - 15 - weite * .6; g.fillRect(x, y, 1.5 + (i % 3) * .7, 1.5 + (i % 2)); } }
  if (k > .985) { g.fillStyle = `rgba(3,3,6,${(k - .985) / .015})`; g.fillRect(0, 0, 1920, 1080); }
}
