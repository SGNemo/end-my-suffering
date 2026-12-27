/** Der Schneider: 1 Augenstreifen hinter der runden Brille (unsere gemalten Augen), 2 harter Schnitt auf Nadel und Faden, 3 langsam nach außen, 4 in der Werkstatt mit Namen.
 *  Beide Bilder stammen von der Person und bleiben unverändert, nur die Iris darin ist unsere. Orte (Augen, Nadel, Faden) in Bildpunkten der Vorlage. */
import { BILD } from './assets.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, glut, ladeBild, lage, name, nebel, rand, sanft, schein, seite } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type RGB = readonly [number, number, number]; type P = readonly [number, number]; const TAU = Math.PI * 2, LICHT: RGB = [255, 26, 48], KERN: RGB = [255, 140, 150], NEBEL: RGB = [120, 52, 66], STAHL: RGB = [255, 226, 226], FARBE = [1, .16, .24] as const;
/** Iris in der Vorlage (Mitte, Halbmesser, Seite) und die Öffnung zwischen den Lidern. */
interface Auge { x: number; y: number; R: number; s: 1 | -1; m: P[] }
export const AUGEN: Auge[] = [{ x: 348.5, y: 457, R: 17.6, s: -1, m: [[329.5, 450], [340, 451], [350, 453], [361, 457], [368, 461], [367, 473], [362, 475], [343, 474.6], [334, 470], [329.5, 464]] }, { x: 484.8, y: 463.6, R: 14.8, s: 1, m: [[469, 468.5], [476, 464.5], [484, 461.8], [500, 458], [500, 470], [494, 476.5], [482, 478.6], [473, 476.5]] }];
const AUGEN_GANZ: Auge[] = [{ x: 352.3, y: 410.6, R: 5.2, s: -1, m: [[347, 408.8], [357, 409], [357.3, 413], [348, 413]] }, { x: 383.8, y: 400.4, R: 6.2, s: 1, m: [[377.8, 401], [389, 396.8], [389.6, 401.6], [379, 404]] }];
/** Unsere Augen in seinem Rot. Das Haar ist zurückgebunden, nur wenige Strähnen fallen ins Gesicht. */
export const ART_SCHNEID = augenart({ iris: { ...irisAus('#f00824', '#ff3c8c'), lauf: ['#1c0208', '#4a0412', '#a00a20', '#ee0c28', '#ff2a3c', '#ff6a70', '#ffd6d2'], see: ['#ff7c80', '#fff2ee'], strahl: ['#ff3c48', '#ffd0c8'] }, form: { hoch: .96, schraeg: .04, wimpern: .8, braue: 1 }, haut: { licht: '#a08488', schatten: '#54404a', tief: '#1a0f18', glut: '#d8344a' }, weiss: { oben: '#3e3348', unten: '#e6dce4' }, haar: { dunkel: '#080508', bahn: '#140c12', hell: '#4a1c28', kante: '#e05a68' }, frisur: 'wenig', schimmer: '#8c2438', licht: ['#ffe2e2', '#ff4a5c', '#e00a28'] });
const NADEL: [P, P] = [[561, 704], [706, 720]], FADEN_X = 530;
const blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

/** Rote Fäden als eigene Ebene: von, nach (Bildpunkte der Leinwand), Durchhang, Dicke, Beginn. */
type Garn = readonly [number, number, number, number, number, number, number];
/** Jeder Faden zieht sich ab seinem Beginn quer durchs Bild und strafft sich, danach zittert er kaum merklich. */
function garn(g: Ctx, F: readonly Garn[], t: number, k: number): void {
  for (const [ax, ay, bx, by, hang, dick, ab] of F) {
    const weit = sanft(ab, ab + .75, t), straff = sanft(ab + .1, ab + 1.3, t); if (weit <= 0) continue; const d = hang * (1 - .72 * straff) + 2.5 * Math.sin(t * 21 + ax) * (1 - straff), N = 40, p = (u: number): P => [ax + (bx - ax) * u, ay + (by - ay) * u + 4 * d * u * (1 - u)];
    g.save(); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(...p(i / N * weit)); g.strokeStyle = '#c80a20'; g.globalAlpha = k; g.shadowColor = 'rgba(255,20,44,.9)'; g.shadowBlur = 16; g.lineWidth = dick; g.stroke();
    g.shadowBlur = 0; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 * k; g.strokeStyle = '#ff5a60'; g.lineWidth = dick * .4; g.stroke(); g.restore();
  }
}

async function baue(): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD['p_intro_schneid_nah']!), ladeBild(BILD['p_intro_schneid_ganz']!)]), puls = (t: number) => .8 + .2 * Math.sin(t * 4.2);
  /** Seiten neben dem Hochformat: der Rand der Vorlage, an der Bildkante gespiegelt, also ohne Naht, nach außen unscharf und dunkel. Spalte 0 liegt an der Bildkante, um achse nach innen gerückt. ab: darunter nur Dunkel (dort schneidet der Bildrand die Figur an). */
  const flanke = (b: HTMLImageElement | HTMLCanvasElement, breite: number, rechts: boolean, ab = b.height, achse = 0): HTMLCanvasElement => {
    const B = 1300, h = b.height, [r, q] = blatt(breite, h), [c, o] = blatt(B, h), [d, e] = blatt(B, h); if (rechts) { q.translate(breite, 0); q.scale(-1, 1); } q.drawImage(b, rechts ? b.width - achse - breite : achse, 0, breite, h, 0, 0, breite, h);
    const reihe = (z: Ctx) => { for (let i = 0; i * breite < B; i++) { z.save(); z.translate((i + i % 2) * breite, 0); z.scale(i % 2 ? -1 : 1, 1); z.drawImage(r, 0, 0); z.restore(); } };
    reihe(o); e.filter = 'blur(16px)'; reihe(e); e.filter = 'none'; e.globalCompositeOperation = 'destination-in'; const v = e.createLinearGradient(0, 0, breite, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); e.fillStyle = v; e.fillRect(0, 0, B, h); o.drawImage(d, 0, 0);
    const w = o.createLinearGradient(0, 0, 760, 0); w.addColorStop(0, 'rgba(5,3,7,0)'); w.addColorStop(.35, 'rgba(5,3,7,.45)'); w.addColorStop(1, 'rgba(5,3,7,.93)'); o.fillStyle = w; o.fillRect(0, 0, B, h);
    if (ab < h) { const u = o.createLinearGradient(0, ab, 0, ab + 170); u.addColorStop(0, 'rgba(5,3,7,0)'); u.addColorStop(1, 'rgb(5,3,7)'); o.fillStyle = u; o.fillRect(0, ab, B, h - ab); } return c; };
  // In der Nahaufnahme liegt die Naht in der Mitte der beiden Büsten, so werden sie ganz
  const NA = [8, 32] as const, FN = [flanke(nah, 132, false, 440, NA[0]), flanke(nah, 150, true, 440, NA[1])] as const;
  // Unten links ragt ein angeschnittener Ständer ins Werkstattbild, er verschwindet im Dunkel
  const [werk, we] = blatt(ganz.width, ganz.height); we.drawImage(ganz, 0, 0); { const v = we.createRadialGradient(0, 1190, 20, 0, 1190, 105); v.addColorStop(0, 'rgb(9,8,10)'); v.addColorStop(.6, 'rgba(9,8,10,.95)'); v.addColorStop(1, 'rgba(9,8,10,0)'); we.fillStyle = v; we.fillRect(0, 1080, 110, 200); }
  // Haut und Hemd sind in der Werkstatt heller als in der Nahaufnahme: so weit abgedunkelt, dass beide zusammenpassen
  we.globalCompositeOperation = 'multiply'; for (const [x, y, q, f] of [[362, 400, 105, '150,120,128'], [385, 540, 190, '196,172,184']] as const) { const v = we.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, `rgba(${f},1)`); v.addColorStop(.6, `rgba(${f},.9)`); v.addColorStop(1, `rgba(${f},0)`); we.fillStyle = v; we.fillRect(x - q, y - q, 2 * q, 2 * q); } we.globalCompositeOperation = 'source-over';
  const FG = [flanke(werk, 112, false), flanke(werk, 88, true)] as const;
  // Die Ärmel reichen bis an die Bildkante: dort laufen sie weich ins Dunkel aus
  const [weich, wo] = blatt(nah.width, nah.height); wo.drawImage(nah, 0, 0); for (const rechts of [false, true]) { const [c, o] = blatt(170, 1280), v = o.createLinearGradient(rechts ? 170 : 0, 0, rechts ? 0 : 170, 0), u = o.createLinearGradient(0, 560, 0, 660); v.addColorStop(0, 'rgb(5,3,7)'); v.addColorStop(.45, 'rgba(5,3,7,.5)'); v.addColorStop(1, 'rgba(5,3,7,0)'); o.fillStyle = v; o.fillRect(0, 0, 170, 1280); o.globalCompositeOperation = 'destination-in'; u.addColorStop(0, 'rgba(0,0,0,0)'); u.addColorStop(1, '#000'); o.fillStyle = u; o.fillRect(0, 0, 170, 1280); wo.drawImage(c, rechts ? nah.width - 170 : 0, 0);
    const a = NA[rechts ? 1 : 0], x = rechts ? nah.width - a : 0, m = wo.createLinearGradient(0, 520, 0, 600); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); wo.save(); wo.globalCompositeOperation = 'destination-out'; wo.fillStyle = m; wo.fillRect(x, 0, a, 600); wo.restore(); }
  const szene = (g: Ctx, F: readonly [HTMLCanvasElement, HTMLCanvasElement], b: HTMLImageElement | HTMLCanvasElement, L: Lage, [al, ar]: readonly [number, number] = [0, 0]) => { const s = L.s, w = F[0].width * s, h = b.height * s; g.imageSmoothingQuality = 'high'; g.save(); g.translate(L.x + 1 + al * s, 0); g.scale(-1, 1); g.drawImage(F[0], 0, L.y, w, h); g.restore(); g.drawImage(F[1], L.x + (b.width - ar) * s - 1, L.y, w, h); g.drawImage(b, L.x, L.y, b.width * s, h); };
  const film = new Augenfilm(1920, 400, false, ART_SCHNEID), faden = new Augenfilm(64, 64, true, ART_SCHNEID), [streif, so] = blatt(1920, 400), RI = 60, [iris, ig] = blatt(RI * 3, RI * 3);
  // Unsere Iris, einmal gemalt, oben im Schatten des Lids
  ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', ART_SCHNEID); { const v = ig.createLinearGradient(0, -RI, 0, RI * .5); v.addColorStop(0, 'rgba(22,2,10,.75)'); v.addColorStop(.6, 'rgba(22,2,10,.22)'); v.addColorStop(1, 'rgba(22,2,10,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); ig.fillStyle = '#fff'; for (const [x, y, r] of [[-.36, .10, .13], [.42, .44, .10]] as const) { ig.beginPath(); ig.ellipse(x * RI, y * RI, r * RI, r * 1.25 * RI, .3, 0, TAU); ig.fill(); } }
  const augen = (g: Ctx, O: Auge[], L: Lage, t: number, f = .95) => { const k = puls(t); for (const a of O) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s; g.save(); g.beginPath(); for (const p of a.m) g.lineTo(...L.p(...p)); g.closePath(); g.clip(); g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); schein(g, X, Y + R * .2, R * 3.4, LICHT, .42 * k); schein(g, X, Y + R * .3, R * 1.1, KERN, .3 * k, .7); g.save(); faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, f * k, FARBE, 0, 56, [{ x: X, y: Y, s: a.s, R: R * 1.15 }]); g.restore(); } };
  /** Runde Drahtbrille vor dem Augenstreifen (1920 × 400), wie in der Nahaufnahme: dunkles Metall, feine Lichtkanten, leicht spiegelndes Glas. */
  const brille = (g: Ctx, u: number) => { const R = 226, Y = 248, X = [538, 1382] as const; g.save(); g.lineCap = 'round';
    for (const x of X) { g.save(); g.beginPath(); g.arc(x, Y, R, 0, TAU); g.clip(); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(60,74,104,.07)'; g.fillRect(x - R, 0, 2 * R, 400); const q = x - R * .62 + R * .3 * u; g.translate(q, Y); g.rotate(.5); for (const [d, b, a] of [[0, 60, .10], [82, 14, .09]] as const) { const v = g.createLinearGradient(0, -R, 0, R); v.addColorStop(0, `rgba(210,215,235,${a})`); v.addColorStop(1, 'rgba(210,215,235,0)'); g.fillStyle = v; g.fillRect(d, -R * 1.4, b, R * 2.8); } g.restore(); }
    const gestell = () => { for (const x of X) { g.beginPath(); g.arc(x, Y, R, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(X[0] + R - 5, Y - 44); g.bezierCurveTo(X[0] + R + 90, Y - 112, X[1] - R - 90, Y - 112, X[1] - R + 5, Y - 44); g.stroke(); for (const [x, s] of [[X[0], -1], [X[1], 1]] as const) { g.beginPath(); g.moveTo(x + s * (R - 4), Y - 40); g.lineTo(x + s * 640, Y - 74); g.stroke(); } };
    g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 16; g.shadowOffsetY = 12; g.strokeStyle = '#0c0a10'; g.lineWidth = 15; gestell(); g.shadowColor = 'transparent'; g.strokeStyle = '#3a3440'; g.lineWidth = 5; gestell();
    for (const x of X) for (const [a, b, f, w] of [[3.5, 4.6, 'rgba(238,232,242,.85)', 3.5], [5.2, 6.0, 'rgba(255,92,104,.8)', 4], [.55, 1.1, 'rgba(255,70,86,.55)', 3]] as const) { g.beginPath(); g.arc(x, Y, R - 1, a, b); g.strokeStyle = f; g.lineWidth = w; g.stroke(); } g.restore(); };
  /** Eine Kamerafahrt von der Nadel bis zur ganzen Nahaufnahme, sie beginnt dort, wo Einstellung 2 endet. */
  const NADEL_S = .65, FAHRT_S = 1.45, fahrt = (q: number): Lage => { const u = sanft(0, 1, q); return lage(384, 800 - 160 * u, W / 2, H / 2, 2.5 * (.845 / 2.5) ** u); };
  const G2: Garn[] = [[-40, 640, 820, 1120, 90, 3, .35], [1580, -40, 1960, 860, -70, 2.6, .3]], G3: Garn[] = [[-40, 330, 760, -40, 90, 2.4, 1.5], [-40, 930, 1960, 760, 110, 2.6, 1.7], [1330, -40, 1960, 560, 80, 2.2, 1.9]], G4: Garn[] = [[-40, 250, 1010, -40, 110, 2.4, 2.9], [-40, 800, 1100, 1110, -70, 2.4, 3.0], [1560, -40, 1960, 620, 60, 2.2, 3.1]];
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 200 * z, unten = H / 2 + 200 * z; so.clearRect(0, 0, 1920, 400); film.zeichne(so, .34 + .40 * Math.min(1, u), 1.6, FARBE, false); brille(so, Math.min(1, u)); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 400 * z); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(246,176,184)'; g.fillRect(0, 0, W, H); g.restore(); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 60); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 60), W, 60); } rand(g, .8, [0, 0, 0]); nebel(g, t, H * .4, H * .4, .12 * an, 60, NEBEL); } },
    { s: NADEL_S, ein: 'schnitt', male(g, t, u) { const L = fahrt(0), s = L.s; szene(g, FN, weich, L, NA); rand(g, .72);
      // Der eine harte Akzent: der Faden strafft sich mit einem Ruck, die Nadel blitzt auf und verglimmt
      const k = Math.min(1, .55 + u * 5) * (1 - sanft(.18, .85, u)), [ax, ay] = L.p(...NADEL[0]), [bx, by] = L.p(...NADEL[1]), w = Math.atan2(by - ay, bx - ax), q = .35 + .5 * sanft(0, .5, u), X = ax + (bx - ax) * q, Y = ay + (by - ay) * q, [fx, fy] = L.p(FADEN_X, 735);
      for (let i = 0; i < 7; i++) schein(g, fx, fy + 40 + i * 105, 120, LICHT, .16 + .26 * k, .4);
      schein(g, X, Y, 190 * s * .6, STAHL, .30 * k, .45); schein(g, X, Y, 16 * s, [255, 250, 248], k, .95); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.translate(X, Y); g.rotate(w); g.beginPath(); g.rect(ax - X, -300, 900, 600); g.clip(); g.scale(1, .014); const v = g.createRadialGradient(0, 0, 0, 0, 0, 230 * s); v.addColorStop(0, 'rgba(255,252,250,1)'); v.addColorStop(.3, 'rgba(255,190,190,.5)'); v.addColorStop(1, 'rgba(255,60,70,0)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 230 * s, 0, TAU); g.fill(); g.restore();
      garn(g, G2, t, .8); nebel(g, t, H * .60, H * .6, .22, 70, NEBEL); } },
    { s: FAHRT_S, ein: 'weich', male(g, t, q) { const L = fahrt(q); szene(g, FN, weich, L, NA); augen(g, AUGEN, L, t); rand(g, .6); garn(g, G3, t, .75); nebel(g, t, H * .56, H * .6, .40, 60, NEBEL); glut(g, t, 9, 4, 17, .5, LICHT, '#ffc0c0'); } },
    { s: 1.4, ein: 'dunkel', male(g, t, u) { const z = .86 + .02 * u, L = lage(384, 1268, W * .665, H, z); szene(g, FG, werk, L); augen(g, AUGEN_GANZ, L, t, .5); seite(g, W * .56, .85); rand(g, .45); garn(g, G4, t, .7); nebel(g, t, H * .68, H * .5, .40, 46, NEBEL); glut(g, t, 10, 4, 23, .5, LICHT, '#ffc0c0'); name(g, 'Der', 'Schneider', sanft(.10, .42, u), [255, 40, 60], '#f4e8e8'); } },
  ];
}
let fertig: Promise<Einstellung[]> | undefined;
export const INTRO_SCHNEID: Intro = { id: 'schneid', lade: () => fertig ??= baue(), frei: () => { fertig = undefined; } };
