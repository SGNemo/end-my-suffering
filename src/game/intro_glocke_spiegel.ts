/** Intros von Glöckner und Spiegelkönigin: je zwei Bilder des Auftraggebers, nur zugeschnitten, bewegt und beleuchtet. Beide laufen nach demselben Plan: Augen, ein Detail (der einzige harte Schnitt), Gesicht, ganze Figur mit Name.
 *  Einzig die Augen sind unsere (`auge.ts`): im Streifen ganz gemalt, in den Bildern eingesetzt. */
import { BILD } from './assets.ts';
import { sfx } from './audio.ts';
import { augenart, irisAus, malIris } from './auge.ts';
import type { Augenart } from './auge.ts';
import { Augenfilm } from './augenfilm.ts';
import { H, W, breit, glut, ladeBild, lage, name, nebel, rand, sanft, schein, seite, seiten } from './intro.ts';
import type { Ctx, Einstellung, Intro, Lage } from './intro.ts';
type P = [number, number]; type RGB = readonly [number, number, number];
const TAU = Math.PI * 2, blatt = (w: number, h: number): [HTMLCanvasElement, Ctx] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };

export const GLOCKE_AUGEN = augenart({ iris: irisAus('#c8f000', '#5a7a10'), pupille: 'schlitz', falten: .7, form: { hoch: .66, schraeg: .42, wimpern: 0, braue: .1 }, haut: { licht: '#56686a', schatten: '#1c2a2e', tief: '#05090b', glut: '#b6e020' }, weiss: { oben: '#4c5a08', unten: '#d8ee4a' }, haar: { dunkel: '#0c1210', bahn: '#26321c', hell: '#5e6e2c', kante: '#d8ff4a' }, frisur: 'keine', schimmer: '#5e7a10', licht: ['#fbffd0', '#d8ff3a', '#86b800'] });
export const SPIEGEL_AUGEN = augenart({ iris: irisAus('#ff1226', '#ff5a78'), pupille: 'oval', form: { hoch: .9, schraeg: .26, wimpern: 1.2, braue: .55 }, haut: { licht: '#e6d2cf', schatten: '#75606c', tief: '#1b0f18', glut: '#ff3a48' }, weiss: { oben: '#6b5a68', unten: '#fbf0f0' }, haar: { dunkel: '#07070c', bahn: '#14141c', hell: '#3a323e', kante: '#ff3344' }, frisur: 'straehnen', schimmer: '#b01424', licht: ['#ffe0e0', '#ff5a64', '#ff1a2c'] });

interface Auge { x: number; y: number; R: number; s: 1 | -1; m: P[]; /** Faden: Drehung */ f: number }
interface Plan {
  id: string; bild: string; art: Augenart; licht: RGB; kern: RGB; dunst: RGB; nacht: RGB; farbe: [number, number, number]; glutKern: string;
  augen: Auge[]; ganzAugen: P[]; ganzR: number;
  detail: { aus: 'nah' | 'ganz'; von: P; bis: P; s: number; blitz: P; ton?: () => void; bebt?: number };
  nah: { /** Läuft das Motiv aus der Vorlage heraus, muss s bildschirmfüllend bleiben (ab 2.6). */ y0: number; y1: number; s0: number; s1: number }; ganz: { x: number; y: number; s: number }; rechts?: boolean; name: [string, string]; schrift: string; leer: [string, string];
}
async function baue(o: Plan): Promise<Einstellung[]> {
  const [nah, ganz] = await Promise.all([ladeBild(BILD[`p_intro_${o.bild}_nah`]!), ladeBild(BILD[`p_intro_${o.bild}_ganz`]!)]), film = new Augenfilm(1920, 560, false, o.art), faden = new Augenfilm(64, 64, true, o.art), [streif, so] = blatt(1920, 560), RI = 60, [iris, ig] = blatt(RI * 3, RI * 3);
  ig.translate(RI * 1.5, RI * 1.5); malIris(ig, RI, 'alles', o.art); { const v = ig.createLinearGradient(0, -RI, 0, RI * .3); v.addColorStop(0, 'rgba(6,2,8,.6)'); v.addColorStop(1, 'rgba(6,2,8,0)'); ig.fillStyle = v; ig.beginPath(); ig.arc(0, 0, RI, 0, TAU); ig.fill(); }
  const puls = (t: number) => .82 + .18 * Math.sin(t * 4), dunst = (g: Ctx, t: number, y: number, h: number, k: number, v: number) => nebel(g, t, y, h, k, v, o.dunst), funken = (g: Ctx, t: number, n: number, seed: number, k = .7) => glut(g, t, n, 4, seed, k, o.licht, o.glutKern), grund = (g: Ctx) => { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, o.leer[0]); v.addColorStop(1, o.leer[1]); g.fillStyle = v; g.fillRect(0, 0, W, H); };
  /** Füllt das Bild den Schirm, wird es ohne weiche Seiten gemalt, sonst sieht man deren Kante. */
  const setze = (g: Ctx, b: HTMLImageElement, L: Lage, innen: number, saum: number) => { grund(g); if (L.x <= 0 && L.x + b.width * L.s >= W) { g.imageSmoothingQuality = 'high'; g.drawImage(b, L.x, L.y, b.width * L.s, b.height * L.s); } else { seiten(g, b, L, innen); breit(g, b, L, saum); } };
  const strahlt = (g: Ctx, X: number, Y: number, s: 1 | -1, R: number, t: number, k: number, w: number) => { schein(g, X, Y, R * 3.6, o.licht, .34 * k); schein(g, X, Y, R * 1.2, o.kern, .30 * k, .7); g.save(); g.translate(X, Y); g.rotate(w); faden.faeden(g, { zu: 0, x: 0, y: 0, pup: 1, dreh: 0 }, t, 1, k * .8, o.farbe, 0, 56, [{ x: 0, y: 0, s, R }]); g.restore(); };
  const augen = (g: Ctx, L: Lage, t: number) => { for (const a of o.augen) { const [X, Y] = L.p(a.x, a.y), R = a.R * L.s; g.save(); g.beginPath(); for (const [x, y] of a.m) g.lineTo(...L.p(x, y)); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(iris, X - R * 1.5, Y - R * 1.5, R * 3, R * 3); g.restore(); strahlt(g, X, Y, a.s, R, t, puls(t), a.f); } };
  return [
    { s: 1.05, ein: 'schnitt', male(g, t, u) { const an = sanft(.05, .8, u), z = 1.03 + .04 * u, oben = H / 2 - 280 * z, unten = H / 2 + 280 * z; so.clearRect(0, 0, 1920, 560); film.zeichne(so, .34 + .28 * Math.min(1, u), 1.6, o.farbe, false); g.drawImage(streif, W / 2 - 960 * z, oben, 1920 * z, 560 * z); g.fillStyle = `rgba(0,0,0,${.9 * (1 - an)})`; g.fillRect(0, 0, W, H);
      for (const [a, b] of [[oben - 1, 1], [unten + 1, -1]] as const) { const v = g.createLinearGradient(0, a, 0, a + b * 70); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, Math.min(a, a + b * 70), W, 70); } rand(g, .5, [...o.nacht]); funken(g, t, 7, 5, an * .5); } },
    { s: .8, ein: 'schnitt', ...(o.detail.ton ? { ton: o.detail.ton } : {}), male(g, t, u) { const d = o.detail, b = d.aus === 'nah' ? nah : ganz, k = 1 - sanft(0, .75, u), bebt = (d.bebt ?? 0) * Math.exp(-u * 5) * Math.sin(u * 90), L = lage(d.von[0] + (d.bis[0] - d.von[0]) * u, d.von[1] + (d.bis[1] - d.von[1]) * u, W / 2 + bebt, H / 2 + bebt * .3, d.s), [X, Y] = L.p(...d.blitz); setze(g, b, L, 120, 160); schein(g, X, Y, 700, o.licht, .12 + .5 * k); schein(g, X, Y, 230, o.kern, .5 * k); rand(g, .75, [...o.nacht]); dunst(g, t, H * .62, H * .55, .4, 70); funken(g, t, 14, 11); } },
    { s: 1.05, ein: 'weich', male(g, t, q) { const u = sanft(0, 1, q), n = o.nah, s = n.s0 + (n.s1 - n.s0) * u, L = lage(nah.width / 2, n.y0 + (n.y1 - n.y0) * u, W / 2, H / 2, s); setze(g, nah, L, 130 * s, 170 * s); augen(g, L, t); rand(g, .7, [...o.nacht]); dunst(g, t, H * .58, H * .6, .5, 60); funken(g, t, 20, 17); } },
    { s: 1.5, ein: 'dunkel', male(g, t, u) { const z = o.ganz.s * (1 + .025 * u), L = lage(o.ganz.x, 640, W * (o.rechts ? .255 : .775), o.ganz.y, z); grund(g); seiten(g, ganz, L, 70); breit(g, ganz, L, o.rechts ? 90 : 80); for (const [i, [x, y]] of o.ganzAugen.entries()) { const [X, Y] = L.p(x, y); strahlt(g, X, Y, i ? 1 : -1, o.ganzR * z, t, puls(t) * .9, 0); }
      g.save(); if (o.rechts) { g.translate(W, 0); g.scale(-1, 1); } seite(g, W * .6, .62, [...o.nacht]); g.restore(); rand(g, .4, [...o.nacht]); dunst(g, t, H * .72, H * .5, .55, 46); dunst(g, t + 5, H * .85, H * .3, .6, 80); funken(g, t, 22, 23); g.save(); if (o.rechts) g.translate(W * .50, 0); name(g, o.name[0], o.name[1], sanft(.10, .42, u), [...o.licht], o.schrift); g.restore(); } },
  ];
}
const GLOCKE: Plan = {
  id: 'gloeckner', bild: 'gloeckner', art: GLOCKE_AUGEN, licht: [190, 240, 30], kern: [250, 255, 190], dunst: [96, 140, 104], nacht: [1, 5, 5], farbe: [.80, 1, .20], glutKern: '#f4ffc0', leer: ['#03100f', '#1b4436'],
  augen: [{ x: 458, y: 562, R: 17, s: -1, f: .1, m: [[410, 557], [420, 558], [440, 558], [452, 559], [463, 563], [475, 567], [491, 575], [470, 575], [450, 573], [430, 568]] }, { x: 691, y: 562, R: 17, s: 1, f: -.1, m: [[658, 576], [672, 570], [686, 563], [700, 558], [732, 556], [722, 562], [704, 571], [690, 575]] }],
  ganzAugen: [[540, 225], [610, 225]], ganzR: 9, detail: { aus: 'ganz', von: [330, 1095], bis: [318, 1082], s: 3.2, blitz: [190, 1120], ton: () => sfx.glocke(), bebt: 26 }, nah: { y0: 575, y1: 600, s0: 2.1, s1: 1.36 }, ganz: { x: 572, y: H / 2, s: .86 }, rechts: true, name: ['Der', 'Glöckner'], schrift: '#f1f7dc',
};
const SPIEGEL: Plan = {
  id: 'koenigin', bild: 'koenigin', art: SPIEGEL_AUGEN, licht: [255, 26, 40], kern: [255, 200, 200], dunst: [130, 40, 56], nacht: [4, 1, 4], farbe: [1, .20, .26], glutKern: '#ffd6d6', leer: ['#050308', '#2a060c'],
  augen: [{ x: 380, y: 819, R: 47, s: -1, f: -.1, m: [[302, 827], [330, 825], [344, 812], [380, 815], [404, 823], [428, 833], [448, 845], [446, 869], [400, 876], [360, 875], [330, 867], [310, 845]] }, { x: 757, y: 819, R: 48, s: 1, f: .1, m: [[670, 853], [708, 835], [722, 827], [750, 819], [778, 813], [806, 812], [830, 829], [840, 831], [810, 865], [770, 874], [740, 872], [710, 865]] }],
  ganzAugen: [[583, 274], [627, 283]], ganzR: 7, detail: { aus: 'ganz', von: [460, 372], bis: [450, 362], s: 3.1, blitz: [455, 360] }, nah: { y0: 815, y1: 720, s0: 1.8, s1: 1.22 }, ganz: { x: 573, y: H / 2, s: .845 }, name: ['Die', 'Spiegelkönigin'], schrift: '#fbeaec',
};
const intro = (o: Plan): Intro => { let fertig: Promise<Einstellung[]> | undefined; return { id: o.id, lade: () => fertig ??= baue(o), frei: () => { fertig = undefined; } }; };
export const INTRO_GLOCKE = intro(GLOCKE), INTRO_SPIEGEL = intro(SPIEGEL);
