/** Vorstellung einer Figur aus fertigen Bildern: Einstellungen nacheinander, 3 bis 4 Sekunden, ein Klick überspringt.
 *  Die Bilder selbst bleiben unverändert, hier kommen nur Ausschnitt, Bewegung, Licht, Glut und Nebel dazu.
 *  Neue Figur: eigene Datei wie intro_prinz.ts, die ein Intro mit ihren Einstellungen liefert. */
export type Ctx = CanvasRenderingContext2D; type P = [number, number]; type RGB = readonly [number, number, number]; type Bild = HTMLImageElement;
export const W = 1920, H = 1080; const TAU = Math.PI * 2;
/** Übergang in die Einstellung hinein: harter Schnitt (höchstens einer je Intro), überblenden oder kurz durchs Dunkel. */
export interface Einstellung { s: number; /** Nur letzte Einstellung: eigene Länge der Kurzfassung und ab welcher Sekunde sie einsteigt, sonst KURZ_S von vorn. */ kurz?: { s: number; ab: number }; ein: 'schnitt' | 'weich' | 'dunkel'; /** t: Sekunden seit Beginn, u: 0..1 in dieser Einstellung (beim Überblenden etwas darüber). */ male(g: Ctx, t: number, u: number): void; /** Klang im Augenblick des Schnitts, nur in der ganzen Fassung. */ ton?: () => void; }
/** Die letzte Einstellung zeigt den Namen und ist zugleich die Kurzfassung. */
export interface Intro { id: string; lade(): Promise<Einstellung[]>; /** Gibt Bilder und Leinwände wieder frei, `lade` baut sie bei Bedarf neu. */ frei(): void; }
export const KURZ_S = 1.15; const WEICH = .20, DUNKEL = .13, HELL = .30, SCHLUSS = .20;

export const clamp = (x: number): number => Math.min(1, Math.max(0, x)), sanft = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const zf = (i: number, k = 0): number => Math.abs(Math.sin(i * 91.7 + k * 47.3) * 43758.5) % 1;
export const ladeBild = async (adresse: string): Promise<Bild> => { const i = new Image(); i.src = adresse; await i.decode(); return i; };
const blatt = (w = W, h = H): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
const fa = (f: RGB, a: number): string => `rgba(${f.join(',')},${a})`;

/** Weicher Lichtfleck. */
export function schein(g: Ctx, x: number, y: number, r: number, f: RGB, k: number, mitte = .55): void {
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(k); const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, fa(f, mitte)); v.addColorStop(.35, fa(f, mitte * .45)); v.addColorStop(1, fa(f, 0)); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
const wolken = new Map<string, HTMLCanvasElement>();
/** Nebelband, zieht mit v Bildpunkten je Sekunde nach links. y: Oberkante, h: Höhe. */
export function nebel(g: Ctx, t: number, y: number, h: number, k: number, v: number, f: RGB = [150, 162, 196]): void {
  let c = wolken.get(f.join()); if (!c) { const [n, o] = blatt(512, 512); for (let i = 0; i < 160; i++) { const x = zf(i, 1) * 512, q = 110 + zf(i, 2) * 292, r = 24 + 80 * zf(i, 3); for (const d of [-512, 0, 512]) { const l = o.createRadialGradient(x + d, q, 0, x + d, q, r); l.addColorStop(0, fa(f, .085)); l.addColorStop(1, fa(f, 0)); o.fillStyle = l; o.fillRect(0, 0, 512, 512); } } wolken.set(f.join(), c = n); }
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = k; const w = Math.round(h * 2.2); for (let x = -Math.round((t * v) % w); x < W; x += w) g.drawImage(c, x, Math.round(y), w, Math.round(h)); g.restore();
}
/** Aufsteigende Glut. gr: Größe, seed: Muster, licht und kern: Farben. */
export function glut(g: Ctx, t: number, n: number, gr: number, seed: number, k = 1, licht: RGB = [255, 140, 40], kern = '#ffd890'): void {
  for (let i = 0; i < n; i++) { const p = (zf(i, seed) + t * (.05 + .07 * zf(i, seed + 1))) % 1, a = k * Math.sin(Math.PI * p) * (.6 + .4 * Math.sin(t * 6 + i * 3)); if (a <= 0) continue;
    const x = (zf(i, seed + 2) * 1.1 - .05) * W + 46 * Math.sin(t * 1.3 + i), y = H * (1.08 - 1.16 * p), r = gr * (.35 + .65 * zf(i, seed + 3)); schein(g, x, y, r * 5, licht, a * .7);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.translate(x, y); g.rotate(-1.1 + zf(i, seed + 4) * 1.2 + .4 * Math.sin(t * 2 + i)); g.fillStyle = kern; g.beginPath(); g.ellipse(0, 0, r, r * .42, 0, 0, TAU); g.fill(); g.restore(); }
}
export interface Lage { s: number; x: number; y: number; /** Punkt der Vorlage auf der Leinwand. */ p(a: number, b: number): P; }
/** Vorlage so legen, dass ihr Punkt (px, py) auf (sx, sy) liegt, s: Vergrößerung. */
export const lage = (px: number, py: number, sx: number, sy: number, s: number): Lage => ({ s, x: sx - px * s, y: sy - py * s, p: (a, b) => [sx + (a - px) * s, sy + (b - py) * s] });
/** Vorlagen in mehrfacher Auflösung: Alle Orte und Maße zählen weiter in den einfachen Bildpunkten. */
export const feiner = new WeakMap<Bild, number>(); const mass = (b: Bild): [number, number] => { const f = feiner.get(b) ?? 1; return [b.width / f, b.height / f]; };
export function male(g: Ctx, b: Bild, L: Lage): void { const [bw, bh] = mass(b); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(b, L.x, L.y, bw * L.s, bh * L.s); }
/** Vorlage im Hochformat, ihre Seitenkanten laufen über saum Bildpunkte weich aus. Was daneben zu sehen ist, liegt schon auf g: seiten() oder eine eigene Ebene. */
export function breit(g: Ctx, b: Bild, L: Lage, saum: number): void {
  const [c, o] = breitBlatt ??= blatt(), w = mass(b)[0] * L.s, v = o.createLinearGradient(L.x, 0, L.x + w, 0), q = saum / w; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); male(o, b, L);
  for (const [x, a] of [[0, 0], [q * .5, .45], [q, 1], [1 - q, 1], [1 - q * .5, .45], [1, 0]] as const) v.addColorStop(x, `rgba(0,0,0,${a})`); o.globalCompositeOperation = 'destination-in'; o.fillStyle = v; o.fillRect(0, 0, W, H); g.drawImage(c, 0, 0);
}
let breitBlatt: [HTMLCanvasElement, Ctx] | undefined;
const kanten = new Map<Bild, [HTMLCanvasElement, HTMLCanvasElement]>();
/** Füllt die Seiten neben dem Hochformat mit den verwischten Randfarben der Vorlage. Die Ränder werden einmal gerechnet und danach nur gestreckt. */
export function seiten(g: Ctx, b: Bild, L: Lage, saum: number): void {
  let k = kanten.get(b); if (!k) { k = [0, b.width - 26].map(x => { const [c, o] = blatt(26, b.height); o.filter = 'blur(20px) brightness(.8)'; o.drawImage(b, x, 0, 26, b.height, -60, 0, 146, b.height); return c; }) as [HTMLCanvasElement, HTMLCanvasElement]; kanten.set(b, k); }
  const [bw, bh] = mass(b), h = bh * L.s, l = L.x + saum, r = L.x + bw * L.s - saum; g.imageSmoothingEnabled = true; g.drawImage(k[0], -2, L.y, l + 4, h); g.drawImage(k[1], r - 2, L.y, W + 4 - r, h);
  const v = g.createLinearGradient(0, 0, W, 0); v.addColorStop(0, 'rgba(4,5,10,.9)'); v.addColorStop(Math.max(.02, l / W), 'rgba(4,5,10,.1)'); v.addColorStop(Math.min(.98, r / W), 'rgba(4,5,10,.1)'); v.addColorStop(1, 'rgba(4,5,10,.9)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
/** Dunkler Bildrand. */
export function rand(g: Ctx, k: number, f: RGB = [3, 4, 8]): void { const v = g.createRadialGradient(W / 2, H * .48, H * .42, W / 2, H * .5, W * .62); v.addColorStop(0, fa(f, 0)); v.addColorStop(1, fa(f, k)); g.fillStyle = v; g.fillRect(0, 0, W, H); }
/** Dunkelt die linke Seite ab, dort steht der Name. */
export function seite(g: Ctx, bis = W * .62, k = .86, f: RGB = [3, 4, 8]): void { const v = g.createLinearGradient(0, 0, bis, 0); v.addColorStop(0, fa(f, k)); v.addColorStop(.6, fa(f, k * .58)); v.addColorStop(1, fa(f, 0)); g.fillStyle = v; g.fillRect(0, 0, W, H); }
/** Name in zwei Zeilen links. k: Sichtbarkeit. */
export function name(g: Ctx, klein: string, gross: string, k: number, licht: RGB = [255, 150, 50], farbe = '#f3e6cf'): void {
  if (k <= 0) return;
  g.save(); g.globalAlpha = k; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.shadowColor = fa(licht, .55); g.shadowBlur = 34; g.fillStyle = farbe; g.font = `64px ${SCHRIFT}`; g.fillText(klein, 150, 500); g.font = `138px ${SCHRIFT}`; g.fillText(gross, 142, 628); g.restore();
}
export const SCHRIFT = "'Grenze Gotisch'";

export const dauer = (E: Einstellung[], kurz: boolean): number => kurz ? E[E.length - 1]!.kurz?.s ?? KURZ_S : E.reduce((s, e) => s + e.s, 0);
let zweit: [HTMLCanvasElement, Ctx] | undefined;
/** Ein Bild zur Zeit t. kurz: nur die letzte Einstellung. */
export function zeichne(g: Ctx, E: Einstellung[], t: number, kurz: boolean): void {
  const n = E.length - 1; let i = kurz ? n : 0, ab = 0; while (!kurz && i < n && t >= ab + E[i]!.s) ab += E[i++]!.s; const e = E[i]!, seit = t - ab, ende = dauer(E, kurz);
  const bild = (o: Ctx, q: Einstellung, u: number) => { o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.fillStyle = '#000'; o.fillRect(0, 0, W, H); q.male(o, t, u); };
  bild(g, e, (seit + (kurz ? e.kurz?.ab ?? 0 : 0)) / e.s); let dunkel = sanft(ende - SCHLUSS, ende, t);
  if (i && !kurz && e.ein === 'weich' && seit < WEICH) { const [c, o] = zweit ??= blatt(), v = E[i - 1]!; bild(o, v, 1 + seit / v.s); g.globalAlpha = 1 - sanft(0, WEICH, seit); g.drawImage(c, 0, 0); g.globalAlpha = 1; }
  if (kurz || i && e.ein === 'dunkel') dunkel = Math.max(dunkel, 1 - sanft(0, HELL, seit)); if (!kurz && E[i + 1]?.ein === 'dunkel') dunkel = Math.max(dunkel, sanft(e.s - DUNKEL, e.s, seit));
  if (dunkel > 0) { g.fillStyle = `rgba(0,0,0,${dunkel})`; g.fillRect(0, 0, W, H); }
}
/** Spielt auf der Leinwand c ab, bis es zu Ende ist oder jemand klickt. uhr: Sekunden, warte: bis zum nächsten Bild, los: im Augenblick des ersten Bilds. Liefert true, wenn es übersprungen wurde. */
export async function spiele(c: HTMLCanvasElement, intro: Intro, kurz: boolean, uhr: () => number, warte: () => Promise<void>, los?: () => void): Promise<boolean> {
  const [E] = await Promise.all([intro.lade(), document.fonts.load(`138px ${SCHRIFT}`)]), g = c.getContext('2d')!; let weg = false; c.onclick = () => { weg = true; }; zeichne(g, E, 0, kurz); c.hidden = false;
  try { const t0 = uhr(), ende = dauer(E, kurz); los?.(); let n = 0, ab = 0; for (let t = 0; t < ende && !weg; t = uhr() - t0) { zeichne(g, E, t, kurz); while (!kurz && n < E.length && t >= ab) { E[n]!.ton?.(); ab += E[n++]!.s; } await warte(); } }
  finally { c.hidden = true; c.onclick = null; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); }
  return weg;
}
