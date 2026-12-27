/** Die Gefährten hinter dem Helden: plastische Körper aus den gezeichneten Posen des Auftraggebers (`relief.ts`, Posen aus `tools/art/posen/`), nie nachgezeichnet.
 *  Aufladung zeigt sich an der Figur selbst: `ladung` 0..1 lässt ihre leuchtenden Stellen nacheinander angehen. Der große Moment steht in `moment()`. */
import { ruf, rufLaden } from './ruf.ts';
import { pinselhieb } from './pinsel.ts';
import posen from './gefaehrten/posen.json' with { type: 'json' };
import type { TroopId } from '../core/data.ts';
import { BILD } from './assets.ts';
import * as blitz from './blitz.ts';
import * as fx from './fx.ts';
import { HB } from './gl.ts';
import { K } from './shaders.ts';
import type { V3 } from './gl.ts';
import * as N from './natur.ts';
import { Relief } from './relief.ts';
import type { Pose3, Stand3 } from './relief.ts';
import { ICE, RED, clamp, w2s } from './stage.ts';
import type { Actor, Pal, Pose, Stage } from './stage.ts';
import { WESEN } from './wesen.ts';

type P = [number, number]; type Feder = [ort: number, tempo: number];
const stufe = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Was die Figur gerade tut: ausholen, zuschlagen, getroffen, bewusstlos, in der Luft, großer Moment (jeweils 0..1). */
interface Lage { t: number; holt: number; los: number; au: number; aus: number; luft: number; moment: number; lad: number; /** Großer Moment: Zeit bis zum Einschlag, 0..1, danach mehr. */ vor?: number; /** Wie oft er schon zugeschlagen hat: Wer einen zweiten Schlag hat (`los2`), wechselt ab. */ n?: number; /** Er kommt gerade voran, auch heim: dann sitzt und schaut er nicht. */ geht?: boolean; /** Wie oft er schon getroffen wurde: `treff` und `treff2` wechseln sich ab. */ weh?: number }

/** Wie sich eine Figur bewegt. farbe, hell: ihr Leuchten. weh: Ausschlag von Stoff, Haar, Ketten, bieg: langsames Biegen des Körpers, atem: wie stark sich die Brust weitet (Spielbildpunkte oder Anteil).
 *  wiegt: wie weit sie sich in Ruhe dreht, blick: wie weit der Kopf umherschaut (Bogenmaß), wucht: wie heftig der ganze Körper in einen Schlag geht. */
interface Art { farbe: V3; hell: V3; weh: number; bieg: number; atem: number; wiegt: number; blick: number; wucht: number; /** Wie weit er sich höchstens zum Betrachter und von ihm weg dreht: weiter zeigt die Zeichnung nichts mehr. */ dreh: [number, number] }
const ARTEN: Record<TroopId, Art> = {
  egel: { farbe: [.92, .02, .02], hell: [1, .10, .07], weh: 2, bieg: 7, atem: 1.7, wiegt: .16, blick: .10, wucht: 1.1, dreh: [.5, .28] },
  priesterin: { farbe: [.22, .55, 1], hell: [.75, .93, 1], weh: 6, bieg: 3.5, atem: .8, wiegt: .12, blick: .22, wucht: .8, dreh: [.3, .15] },
  knecht: { farbe: [1, .16, .50], hell: [1, .74, .86], weh: 3, bieg: 2, atem: 1.4, wiegt: .10, blick: .28, wucht: 1.3, dreh: [.24, .16] },
  kroete: { farbe: [.12, .95, .80], hell: [.75, 1, .94], weh: 1, bieg: 1, atem: 2.2, wiegt: .07, blick: .08, wucht: .8, dreh: [.42, .25] },
  wolf: { farbe: [.56, .70, 1], hell: [.95, .98, 1], weh: 3.5, bieg: 2, atem: 1.5, wiegt: .10, blick: .16, wucht: 1.1, dreh: [.32, .25] },
  irrlicht: { farbe: [.25, 1, .34], hell: [.82, 1, .72], weh: 3.5, bieg: 4, atem: 0, wiegt: .26, blick: 0, wucht: 1, dreh: [.3, .3] },
  kraehe: { farbe: [.62, .22, 1], hell: [.88, .70, 1], weh: 5, bieg: 3, atem: .9, wiegt: .14, blick: .30, wucht: 1, dreh: [.3, .18] },
  knochen: { farbe: [1, .46, .10], hell: [1, .84, .48], weh: 3, bieg: 1.6, atem: .6, wiegt: .09, blick: .24, wucht: 1.2, dreh: [.24, .16] },
  ranke: { farbe: [.36, .95, .20], hell: [.80, 1, .60], weh: 2.5, bieg: 7, atem: 1, wiegt: .18, blick: 0, wucht: .9, dreh: [.28, .2] },
  schwan: { farbe: [1, .66, .10], hell: [1, .92, .56], weh: 4.5, bieg: 2.4, atem: 1.1, wiegt: .10, blick: .20, wucht: 1.1, dreh: [.26, .16] },
  reh: { farbe: [.16, .94, .62], hell: [.76, 1, .90], weh: 1.6, bieg: 1.6, atem: 1.2, wiegt: .10, blick: .26, wucht: 1, dreh: [.30, .22] },
  falada: { farbe: [.72, .84, 1], hell: [1, 1, 1], weh: 6, bieg: 4.5, atem: .7, wiegt: .14, blick: .10, wucht: 1.1, dreh: [.28, .2] },
  zinn: { farbe: [.16, .66, 1], hell: [.76, .94, 1], weh: .7, bieg: .6, atem: .5, wiegt: .05, blick: .10, wucht: .9, dreh: [.24, .16] },
  maeher: { farbe: [1, .42, .06], hell: [1, .82, .42], weh: 4.5, bieg: 4, atem: .5, wiegt: .16, blick: .26, wucht: 1.3, dreh: [.26, .18] },
};

// ---------- Gezeichnete Posen (tools/art/posen/einbauen.py) ----------
interface Blatt extends Pose3 { licht: number[][] }
interface Satz { w: number; h: number; fein: number; posen: Record<string, Blatt> }
const POSEN = posen as unknown as Record<string, Satz>;
/** Welche Pose zur Lage passt. Der Henkersknecht sammelt sich im großen Moment erst auf dem Knie und springt dann. */
function poseVon(id: string, l: Lage, S: Satz): string {
  const da = (...n: string[]) => n.find(q => S.posen[q]) ?? 'ruhe'; if (id === 'knochen' && l.aus > .02 && l.aus < .6) return da('treff2', 'matt'); if (l.aus > .3) return da('liegt'); if (l.aus > .02) return da('matt', 'treff');
  /* `gross2`: zweite Zeichnung des großen Moments. Der Henkersknecht springt damit, die Krähenhexe breitet beim Einschlag die Flügel aus, Priesterin und Knochenritter sammeln sich darin. */
  if (l.vor !== undefined) {
    if (id === 'knecht') return l.vor < .34 ? da('moment') : l.vor < 1 ? da('gross2', 'holt') : da('los');
    if (S.posen['gross2'] && l.vor > .15 && l.vor < .84) return id === 'kraehe' ? 'moment' : 'gross2'; if (l.moment > .2) return id === 'kraehe' ? da('gross2', 'moment') : da('moment');
  }
  /* Mit den Seitenblättern hat ein Schlag vier Zeichnungen: Auftakt, Ausholen, Schlag, Nachschwung */
  const zwei = (l.n ?? 0) % 2 === 1; if (l.los > .4) return zwei ? da('los2', 'los') : da('los'); if (l.luft > .25 && l.holt > .1 && S.posen['sprung']) return 'sprung';
  return l.los > .08 && l.holt < .15 && S.posen['nach'] ? 'nach' : l.holt > .55 ? da('holt', 'auftakt') : l.holt > .1 ? da('auftakt', 'holt') : l.au > .5 ? (l.weh ?? 0) % 2 ? da('treff2', 'treff', 'holt') : da('treff', 'holt') : l.au > .04 ? da('matt') : l.geht ? da('nach', 'ruhe') : nebenbei(l, S);
}
/** Gezeichnete Kleinigkeiten in der Ruhe (`geste1`, …): alle paar Sekunden eine andere. Die erste ist kurz (Blinzeln, Zucken), die übrigen hält er. */
function nebenbei(l: Lage, S: Satz): string {
  let z = 0; while (S.posen[`geste${z + 1}`]) z++; if (!z) return S.posen['steht'] && l.t % 11 > 6.2 ? 'steht' : 'ruhe';
  const n = Math.floor(l.t / 3.7), q = l.t - n * 3.7, g = (n * 5 + 1) % (z + 1); return g === z ? 'ruhe' : q < (g ? 1.5 : .22) ? `geste${g + 1}` : 'ruhe';
}
/** Der Körper hängt an Federn: Er dreht sich gegen den Schlag auf und reißt dann hinein, schwingt nach jedem Wechsel der Pose nach und schaut in der Ruhe umher. So bewegt er sich auch innerhalb einer Zeichnung im Raum. */
interface Schwung { pose: string; lehn: Feder; streck: Feder; gier: Feder; nick: Feder; kopf: Feder; wind: Feder; n: number; weh: number }
const neuerSchwung = (): Schwung => ({ pose: 'ruhe', lehn: [0, 0], streck: [0, 0], gier: [0, 0], nick: [0, 0], kopf: [0, 0], wind: [0, 0], n: 1, weh: 1 });
/** Stoß beim Wechsel in diese Pose: Neigung, Streckung, Drehung, Nicken, Fahrtwind. */
const STOSS: Record<string, [lehn: number, streck: number, gier: number, nick: number, wind: number]> = { los2: [2.8, 1.4, 5, 2.2, 30], sprung: [1.6, 1.2, 2.4, .8, 22], steht: [.3, -.5, .5, .2, 5], auftakt: [-.9, -1, -1.8, -.6, -9], nach: [1.2, .6, 2, 1, 12], ruhe: [-.5, -.7, -.6, -.3, -6], holt: [-1.5, -1.1, -3.2, -1, -14], los: [3.4, 1.9, 6.5, 3, 34], moment: [.4, 2.2, 2.4, -1.6, 20], treff: [-3.2, -1.2, -5, -2.6, -30], treff2: [-3.4, -1, -4.4, -2.2, -28], gross2: [.2, 2.4, 1.8, -1.2, 24], matt: [.8, -.8, 1.6, 1, 8], liegt: [0, -1.6, 0, 0, 10], rast: [0, -.4, 0, 0, 0] };
function schwung(q: Schwung, pose: string, l: Lage, A: Art, vx: number, dt: number): void {
  if (q.pose !== pose) { const z = STOSS[pose] ?? [0, 0, 0, 0, 0], k = A.wucht; if (q.pose === 'los' || q.pose === 'los2') q.n++; if (q.pose === 'treff' || q.pose === 'treff2') q.weh++; q.pose = pose; q.lehn[1] += z[0]; q.streck[1] += z[1]; q.gier[1] += z[2] * k; q.nick[1] += z[3] * k; q.wind[1] += z[4]; }
  const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, liegt = pose === 'liegt', feder = (z: Feder, ziel: number, f: number, d: number) => { const w = f * 6.28; for (let i = 0; i < n; i++) { z[1] += (w * w * (ziel - z[0]) - 2 * d * w * z[1]) * h; z[0] += z[1] * h; } };
  // Blick: alle paar Sekunden ein neues Ziel, dort bleibt er
  const ruhig = Math.max(0, 1 - 2 * (l.holt + l.los + l.au + l.moment)) * (1 - l.aus), m = Math.floor(l.t / 2.3 + .35 * Math.sin(l.t * .31)), hin = [-.9, .25, -.35, 0, -.7, .4, 0][(m * 5 % 7 + 7) % 7]!;
  feder(q.lehn, liegt ? 0 : -.012 * vx, 2.3, .34); feder(q.streck, 0, 3.4, .36); feder(q.wind, liegt ? 0 : .32 * vx, 1.6, .28);
  feder(q.gier, liegt ? 0 : A.wiegt * ruhig * Math.sin(l.t * .62) + A.wucht * (-.36 * l.holt + .15 * l.los - .10 * l.moment) - .26 * l.au, l.los > .1 ? 4.2 : 1.9, .42); feder(q.nick, liegt ? 0 : A.wucht * (-.07 * l.holt + .13 * l.los) - .10 * l.au + .03 * ruhig * Math.sin(l.t * .43 + 1), 2.8, .4); feder(q.kopf, A.blick * ruhig * hin, 1.5, .62);
}
const bild = async (n: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = BILD[n]!; await i.decode(); return i; };
/** Aussehen einer Figur: ihre Posen und der Körper daraus. */
class Figur {
  readonly id: string; readonly art: Art; readonly satz: Satz; readonly farbe: HTMLImageElement; readonly relief: Relief; /** Schlüssel in posen.json, mit `2` für das Aussehen nach dem Ausbau. */ readonly blatt: string;
  constructor(id: string, blatt: string, art: Art, satz: Satz, bilder: HTMLImageElement[]) { this.id = id; this.blatt = blatt; this.art = art; this.satz = satz; this.farbe = bilder[0]!; this.relief = new Relief(bilder, satz, satz.posen.ruhe!); }
  static async lade(id: string, blatt: string): Promise<Figur> { return new Figur(id, blatt, ARTEN[id as TroopId], POSEN[blatt]!, await Promise.all(['', '_l', '_z', '_h'].map(q => bild(`p_pose_${blatt}${q}`)))); }
  /** Wie der Körper jetzt steht. */
  steht(l: Lage, q: Schwung): Stand3 {
    const A = this.art, lebt = 1 - l.aus, wild = 1 + 1.4 * Math.max(l.los, l.au, l.moment), eng = (v: number, a: number, b: number) => v < 0 ? -a * Math.tanh(-v / a) : b * Math.tanh(v / b);
    return { t: l.t, lad: l.lad, lebt, gier: eng(q.gier[0], ...A.dreh), nick: eng(q.nick[0], .3, .3), kopf: q.kopf[0], lehn: q.lehn[0], streck: q.streck[0], bieg: A.bieg * lebt, weh: A.weh * lebt * wild, atem: A.atem * lebt * (1 + .8 * l.holt), wind: eng(q.wind[0], 2.4, 2.4), hebt: this.id === 'irrlicht' || this.id === 'falada' ? 2.5 * lebt * Math.sin(l.t * 1.7) : 0 };
  }
}
/** Schlüssel: Gefährte, mit `2` dahinter sein Aussehen nach dem Ausbau. */
const figuren = new Map<string, Figur>();
/** Kleiner Gegner mit demselben Aussehen. */ const GLEICH: Record<string, string> = { irrlichtG: 'irrlicht', wolfG: 'wolf' };

// ---------- Im Kampf ----------
interface Stand { platz: number; blatt: number; ladung: number; ziel: number; moment: { t0: number; hit: number; dauer: number } | null; tot: boolean; ort: P; flip: number; zuletzt: number; tempo: P; schwung: Schwung; /** Wo er in den letzten Zehntelsekunden war, für die Pinselfahnen hinter ihm. */ bahn: [number, number, number][]; gezeigt?: string; /** Pose und Haltung des Bilds, das gerade zu sehen ist. */ steht?: [Blatt, Stand3]; /** Der Knochenritter ist gerade zerfallen und setzt sich wieder zusammen, seit wann. */ zerlegt?: number; /** Dornen, die bei den Gegnern aus dem Boden stehen: Ort, Größe, seit wann. */ hecke?: { x: number; y: number; k: number; t0: number }[] }
const stand = new WeakMap<Actor, Stand>(); let naechster = 0;
/** Leuchtende Stelle i, vom Fuß aus in Spielbildpunkten, dazu ihre Größe. */
const stelleVon = (F: Figur, s: Stand, i: number): [number, number, number] | null => { const [B, q] = s.steht ?? [F.satz.posen.ruhe!, F.steht({ t: 0, holt: 0, los: 0, au: 0, aus: 0, luft: 0, moment: 0, lad: 0 }, s.schwung)], v = B.licht[i]; return v ? [...F.relief.ort(B, q, v[0]!, v[1]!, v[3]), v[2]! / F.satz.fein] : null; };
const vonAct = (a: Actor): Stand => { let s = stand.get(a); if (!s) rufLaden(a.sprite); if (!s) stand.set(a, s = { platz: HB.n + 74 + 2 * (naechster++ % 8), blatt: -1, ladung: 0, ziel: 0, moment: null, tot: false, ort: [a.x, a.y], flip: 1, zuletzt: 0, tempo: [0, 0], schwung: neuerSchwung(), bahn: [] }); return s; };
/** Wer ausgebaut ist, sieht anders aus: Bilder `p_pose_<id>2`, Eintrag `<id>2` in posen.json. Bis sie geladen sind oder wenn es keine gibt, bleibt das normale Aussehen. */
let laedt = false; const artVon = (a: Actor): Figur | undefined => {
  const n = a.sprite + '2', F = a.stark ? figuren.get(n) : undefined; if (a.stark && !F && !laedt && POSEN[n] && BILD['p_pose_' + n]) { laedt = true; void ladeWeitere().catch(() => {}).finally(() => { laedt = false; }); }
  return F ?? figuren.get(GLEICH[a.sprite] ?? a.sprite);
};
/** Die leuchtende Stelle auf dem Schirm. */
/** Posen, in denen die Zeichnung nach links schaut. Sie werden gespiegelt: Gefährten schauen immer nach rechts zum Gegner (Wunsch des Auftraggebers), nur auf dem Heimweg nicht. */
const LINKS: Record<string, string[]> = { priesterin: ['ruhe', 'steht', 'rast', 'moment'], kraehe: ['ruhe', 'steht'], priesterin2: ['ruhe', 'holt'], maeher2: ['ruhe', 'holt'] };
const herz = (a: Actor, i = 0): P => { const F = artVon(a), s = stand.get(a); if (!F || !s) return a.at(a.size * .6); const p = stelleVon(F, s, i) ?? stelleVon(F, s, 0)!; return [s.ort[0] + p[0] * s.flip * a.scale, s.ort[1] + p[1] * a.scale]; };

function zeichne(st: Stage, a: Actor, x: number, y: number, sy: number, o: Pose, born: number): void {
  const F = artVon(a); if (!F) return; const s = vonAct(a), t = st.t, c = a.clip, A = F.art, m = a.scale, schaut = a.flip * (o.dreh ?? 1) * (GLEICH[a.sprite] ? -1 : 1), tot = !!a.dead && !a.left, dt = Math.min(.1, Math.max(0, t - s.zuletzt)), vx = dt ? clamp((x - s.ort[0]) / dt / 60, -14, 14) * schaut : s.tempo[0], vy = dt ? clamp((y - s.ort[1]) / dt / 60, -14, 14) : s.tempo[1]; s.ort = [x, y]; s.tempo = [vx, vy]; s.zuletzt = t;
  if (a.dead && !s.tot) { s.tot = true; s.moment = null; s.ziel = 0; } if (!a.dead) s.tot = false;
  if (!a.left) s.ziel = s.ladung = .5; else { const d = s.ziel - s.ladung; s.ladung += d * Math.min(1, dt * (d > 0 ? 9 : 5)); if (Math.abs(d) < .003) s.ladung = s.ziel; }
  let holt = 0, los = 0, au = 0, mo = 0; if (c?.n === 'a' && !a.dead) { const q = t - c.t0, u = q / c.hit; holt = stufe(0, .5, u) * (1 - stufe(.68, 1, u)); los = stufe(.7, 1, u) * (1 - stufe(c.hit + c.hold + c.back * .3, c.hit + c.hold + c.back, q)); }
  if (c?.n === 't' && !a.dead) { const q = t - c.t0; au = stufe(-.02, .05, q) * (1 - stufe(.12, .42, q)); }
  if (s.moment) { const q = t - s.moment.t0; if (q > s.moment.dauer) s.moment = null; else mo = stufe(s.moment.hit * .6, s.moment.hit, q) * (1 - stufe(s.moment.dauer - .35, s.moment.dauer, q)); }
  const z0 = s.zerlegt === undefined ? 9 : t - s.zerlegt; if (z0 >= 1.5) delete s.zerlegt;
  const aus = a.dead ? stufe(0, .5, t - a.dead) ** 1.4 : z0 < 1.5 ? stufe(0, .16, z0) * (1 - stufe(1, 1.4, z0)) : 0, still0 = !!a.dead && t - a.dead > .9, l: Lage = { t: t + a.phase * 3, holt, los, au, aus, luft: o.z, moment: mo, lad: s.ladung, n: s.schwung.n, weh: s.schwung.weh, geht: Math.abs(vx) > .8 || o.z > .05, ...(s.moment ? { vor: (t - s.moment.t0) / s.moment.hit } : {}) };
  schwung(s.schwung, poseVon(F.id, l, F.satz), l, A, vx, dt);
  const links = !!(LINKS[F.blatt] ?? LINKS[F.id])?.includes(s.schwung.pose), flip = s.flip = links ? -schaut : schaut;
  // In Ruhe zwanzig Blätter je Sekunde, in schnellen Bewegungen dreißig. Bewusstlose werden nicht mehr neu gemalt.
  const neu = s.gezeigt !== s.schwung.pose, b = still0 ? -2 : Math.floor(t * (c || a.dead || mo || Math.abs(s.schwung.gier[1]) > .5 ? 30 : 20) + s.platz * .17 /* nicht alle im selben Bild */) * 2 + (c ? 1 : 0);
  if (b !== s.blatt || neu) {
    s.blatt = b; s.gezeigt = s.schwung.pose; const B = F.satz.posen[s.schwung.pose]!, q0 = F.steht(l, s.schwung), q = links ? { ...q0, gier: -q0.gier, kopf: -q0.kopf, lehn: -q0.lehn, bieg: -q0.bieg, wind: -q0.wind } : q0, f = F.satz.fein, [, , w, h] = B.r as [number, number, number, number], X = HB.x - B.fuss[0]! / f, Y = HB.y - B.fuss[1]! / f; s.steht = [B, q];
    const rahmen: [number, number, number, number] = [Math.max(0, X - 45), Math.max(0, Y - 40), Math.min(HB.w, X + w / f + 45), Math.min(HB.h, Y + h / f + 25)]; F.relief.male(B, q, Math.max(.6, 1.6 * st.r.quality), HB, flip, A.farbe, (licht, bild) => st.r.heroPic(s.platz + (licht ? 1 : 0), bild, rahmen));
  }
  const k = born * a.al * (1 - aus) * (tot ? 0 : 1), voll = s.ladung > .985 ? 1 : 0, puls = st.calm ? 1 : 1 + (.05 + .13 * voll) * Math.sin(t * (voll ? 6.5 : 2.6) + a.phase), glut = (.16 + .62 * s.ladung + .35 * voll + 1.1 * mo) * puls;
  if (k > .02) { [0, 1, 2].forEach(i => { const p = stelleVon(F, s, i); if (!p) return; const X = x + p[0] * flip * m, Y = y + p[1] * m, r = p[2]; st.r.add.glow(X, Y, r * (1 + .6 * mo) * m, A.farbe, (i ? .05 : .09) * glut * k, .9); if (!i) st.r.lights.push({ x: X, y: Y, r: 170 + 130 * s.ladung + 300 * mo, s: Math.min(1.5, .20 * glut + .05) * k, c: A.farbe, h: Math.max(20, sy - Y) }); }); }
  const farbig = [0, 1, 2].flatMap(i => [.36, .10, .50].map(q => q * A.farbe[i]!)), al = a.al * born * (tot ? 1 - aus : 1), gemein = { atlas: 'hero' as const, x, y, rot: o.rot * (a.dead ? .25 : .35), sq: o.sq, scale: m, flip, wh: o.wh, die: 0, tint: o.tint, rim: A.farbe.map(q => q * (.10 + .10 * voll + /* sein Körper bekommt das Licht der Szene schon über seine Form */ .1 * mo)) as unknown as V3, left: false };
  // Im Angriff reißt sein Umriss in Pinselfahnen seiner Farbe ab, und ein Licht läuft vor ihm her, damit man ihn über das dunkle Feld kommen sieht
  s.bahn = s.bahn.filter(p => t - p[2] < .22); if (a.left && !a.dead && !st.calm && st.tempo < 4) {
    const alt = s.bahn[0], weg = alt ? Math.hypot(x - alt[0], y - alt[1]) / Math.max(.03, t - alt[2]) : 0, k = stufe(420, 1100, weg) * Math.max(holt, los, .6 * mo);
    if (k > .05) { const n = 9, ziel = (u: number): P => { const T = t - .15 * u; let i = s.bahn.length - 1; while (i > 0 && s.bahn[i]![2] > T) i--; const p = s.bahn[i] ?? [x, y, t], q = s.bahn[i + 1] ?? [x, y, t], f = clamp((T - p[2]) / Math.max(.001, q[2] - p[2])); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
      for (let i = n; i > 0; i--) { const [u, v] = ziel(i / n); st.r.sprites.push({ ...gemein, x: u, y: v, f: String(s.platz), z: sy - .5 - i * .1, al: 1, hi: 0, wh: 0, tint: [0, 0, 0, 0], rim: A.farbe.map((h, j) => .5 * h + .35 * A.hell[j]!) as unknown as V3, ghost: 1.03 + .62 * (1 - i / (n + 1)) ** 1.3 * k }); } }
    const an = Math.max(los, .55 * holt); if (an > .05) st.r.lights.push({ x: x + 190 * schaut, y: y - 170, r: 520, s: 1.05 * an, c: A.farbe.map((h, i) => .55 * h + .45 * A.hell[i]!) as unknown as V3, h: 170 });
  } s.bahn.push([x, y, t]);
  st.r.sprites.push({ ...gemein, f: String(s.platz), z: sy, al: al * (a.dead ? 1 - .15 * aus : 1), hi: Math.max(o.hi, .30 + .2 * s.ladung) * (1 - aus), ghost: 0, aura: (.05 + .08 * s.ladung + .16 * voll + (a.sprite === 'wolf' ? .08 : .4) * mo + (a.left ? .45 : 0) * Math.max(los, .6 * holt)) * puls * (1 - aus), auraM: farbig });
  if (k > .02) st.r.sprites.push({ ...gemein, f: String(s.platz + 1), z: sy + .05, al, hi: 1, wh: 0, rim: A.hell.map((h, i) => A.farbe[i]! * .65 + h * .35) as unknown as V3, ghost: Math.min(1, .95 * k * puls), aura: 0, weiss: true /* leuchtet in den eigenen Farben */ });
  // Dieselben Ranken brechen bei jedem Gegner aus dem Boden und ziehen sich danach zurück.
  if (s.hecke) { for (const h of s.hecke) { const q = t - h.t0, g = stufe(0, .16, q) * (1 - stufe(.62, .95, q)); if (g < .02) continue; const p = { ...gemein, f: String(s.platz), x: h.x, y: h.y, rot: 0, sq: g * (1 + .08 * Math.sin(q * 30) * Math.exp(-q * 6)), scale: m * h.k * Math.sqrt(g), wh: 0, tint: gemein.tint };
    st.r.sprites.push({ ...p, z: h.y + 2, al: 1, hi: .8, ghost: 0, aura: .2, auraM: farbig }, { ...p, f: String(s.platz + 1), z: h.y + 2.05, al: 1, hi: 1, rim: A.hell, ghost: .9, aura: 0 }); } if (t - s.hecke[0]!.t0 > 1) delete s.hecke; }
}
/** Baut jeden, dessen Bilder da sind und der noch fehlt: Ausgebaute und später Freigeschaltete kommen erst nach dem Start (`freundeBilder`, `ausbauBilder` in nachschub.ts). */
export async function ladeWeitere(): Promise<void> {
  await Promise.all(Object.keys(ARTEN).flatMap(n => [n, n + '2'].map(async k => { if (POSEN[k] && !figuren.has(k) && BILD['p_pose_' + k]) { const F = await Figur.lade(n, k); if (!figuren.has(k)) figuren.set(k, F); } })));
}
/** Lädt alle sechs und meldet sie auf der Bühne an. Bis dahin stehen die alten Bilder da. */
export async function ladeGefaehrten(st: Stage): Promise<void> {
  await ladeWeitere();
  for (const n of [...Object.keys(ARTEN), ...Object.keys(GLEICH)]) st.maler.set(n, (a, x, y, sy, o, die, born) => zeichne(st, a, x, y, sy, o, born * (a.left ? 1 : 1 - die)));
  const alt = st.priestTip.bind(st); st.priestTip = a => a.sprite === 'priesterin' && stand.has(a) ? herz(a) : alt(a);
}
/** Hat diese Figur ihr neues Bild schon? */ export const istNeu = (sprite: string): boolean => figuren.has(sprite);
/** Ruhebild als Leinwand, für Umrisse (Lebkuchen, Röntgen), dazu Größe und Fußpunkt in Spielbildpunkten. */
export function gefaehrtBild(id: string): { bild: HTMLCanvasElement; b: number; h: number; ax: number; ay: number } | null {
  const F = figuren.get(id); if (!F) return null; const c = document.createElement('canvas'), { r, fuss } = F.satz.posen.ruhe!, f = 1 / F.satz.fein, [x, y, w, h] = r as [number, number, number, number];
  c.width = w; c.height = h; c.getContext('2d')!.drawImage(F.farbe, x, y, w, h, 0, 0, w, h); return { bild: c, b: w * f, h: h * f, ax: fuss[0]! * f, ay: fuss[1]! * f };
}

/** Neuer Ladestand. Ein Funke fliegt vom auslösenden Glied zur Figur, dann geht dort das nächste Stück an. */
export function laden(st: Stage, a: Actor, wert: number, von: P): void {
  if (a.dead) return; const s = vonAct(a), auf_ = wert > s.ziel + .001; if (!auf_) { s.ziel = wert; return; } const F = artVon(a), pal: Pal = F ? [F.art.hell, F.art.farbe, F.art.farbe] : [[1, 1, 1], [.80, .88, 1], [.40, .46, .62]], voll = wert >= .999 && s.ziel < .999; s.ziel = wert;
  if (st.tempo < 3.5) { st.stream(von, () => herz(a), pal, voll ? 10 : 4, .28); if (voll) st.after(.28, () => { const [x, y] = herz(a); st.licht(x, y, 420, pal[1], 1.3, .7); N.glut(st, x, y, 12, { pal, weit: 40, steig: 70, dur: 1.1 }); }); }
}
/** Eine passive Fähigkeit hat gewirkt: Die Figur glimmt kurz, mehr nicht. */
export function passiv(st: Stage, a: Actor): void { const F = artVon(a), c: V3 = F?.art.farbe ?? [.80, .88, 1]; st.mod(a, .5, (p, _, o) => { o.hi = Math.max(o.hi, 1 - p); }); const [x, y] = herz(a); st.licht(x, y, 260, c, .8, .45); }
/** Der Knochenritter fällt auseinander, seine Augen gehen aus. Dann fängt das Feuer wieder an zu brennen, und er steht auf. */
export function zusammen(st: Stage, a: Actor): void {
  vonAct(a).zerlegt = st.t; const [x, y] = a.at(0); N.splitter(st, x, y - 90, y, 12, { stoff: 'knochen', kraft: .7, r: [5, 14], liegt: .6 }); N.splitter(st, x, y - 80, y, 6, { stoff: 'blech', kraft: .7, r: [5, 12], liegt: .6 }); N.staub(st, x, y, { r: 130, al: .5, dur: .9, delay: .1 });
  st.after(1, () => { const [u, v] = a.at(.8), pal: Pal = [[1, .84, .48], [1, .46, .10], [.5, .12, .02]]; N.glut(st, u, v, 22, { pal, weit: 70, steig: 130, dur: 1.1 }); N.funken(st, u, v, 14, { pal, k: .6, boden: y }); st.licht(u, v, 760, [1, .46, .10], 1.5, .8); });
}

/** Der große Moment: Es wird dunkel, er tritt vor den Helden, ein starkes Licht, zurück. `vor`: Sekunden bis zum Einschlag. */
export function moment(st: Stage, a: Actor, ziele: Actor[], vor: number, treffe: (a: Actor, k: number) => void): void {
  const id = a.sprite as TroopId, s = vonAct(a), F = artVon(a), farbe: V3 = F?.art.farbe ?? [.80, .88, 1], hell: V3 = F?.art.hell ?? [1, 1, 1], pal: Pal = [hell, farbe, farbe.map(v => v * .4) as unknown as V3], ganz = st.tempo < 3.5, dauer = vor + (id === 'ranke' ? 1.25 : id === 'reh' ? 1.1 : .85); s.moment = { t0: st.t, hit: vor, dauer }; s.ziel = 1; const leise = () => void st.darfBlitzen(); // ein starkes Licht reicht: kein Einschlagbild über den ganzen Schirm
  if (ganz) { st.dimTo = .9; st.after(vor + .02, () => { st.dimTo = .9; }); st.after(vor + .5, () => { st.dimTo = 0; }); }
  ruf(st, id, farbe, Math.max(.75, vor + .3));
  const licht = (x: number, y: number, r = 1000, k = 1.7, d = .8) => st.licht(x, y, r, farbe, k, d);
  if (id === 'knecht' && ziele[0]) {
    // Springt über das halbe Feld, das Beil fällt von oben
    const z = ziele[0], tx = z.x - 1.5 - z.size * .22 - a.x, ty = z.y - .1 - a.y; st.act(a, vor, .35, .26);
    st.mod(a, dauer + .15, (_, q, o) => { const hin = q < vor ? stufe(vor * .3, vor, q) : 1 - stufe(vor + .38, dauer + .12, q), u = q < vor ? stufe(vor * .3, vor, q) : stufe(vor + .38, dauer + .12, q); o.x += tx * hin; o.y += ty * hin; o.z += (q < vor ? 3.4 : 1.3) * 4 * u * (1 - u); if (q >= vor) o.sq -= .16 * Math.exp(-(q - vor) * 11) * Math.cos((q - vor) * 24); o.hi = 1; });
    st.after(vor, () => { const [x, y] = z.at(z.size * .55), b = z.at(0)[1]; leise(); treffe(z, 0); fx.treffer(st, z, { big: true, power: 1.7, krit: true, pal, winkel: 1.35 }); fx.bluten(st, z, 1.5, 1, 1.2); st.slash(z, true, pal, 1); N.druck(st, x, b, 620, 1); N.splitter(st, x, b - 8, b, 22, { stoff: 'stein', kraft: 1, r: [4, 13] }); licht(x, y, 1100, 2, .9); st.halt(.11); st.stoss(.06, x, y); st.shake(16); });
    return;
  }
  st.act(a, vor, .35, .35);
  if (ganz) { const tx = (id === 'priesterin' ? -2.9 : id === 'kroete' ? -2.4 : id === 'kraehe' ? -2.25 /* Platz für die Flügel */ : -2.9) - a.x, ty = -1.2 - a.y; st.mod(a, dauer + .2, (_, q, o) => { const u = q < vor ? stufe(0, vor * .85, q) : stufe(vor + .45, dauer + .2, q), k = q < vor ? u : 1 - u; o.x += tx * k; o.y += ty * k; if (!a.float) o.z += (id === 'priesterin' ? 0 : id === 'zinn' ? .25 : .8) * 4 * u * (1 - u); if (id === 'priesterin') o.z += .55 * k; o.hi = id === 'wolf' ? .55 : 1; }); }
  const nun = (): P => herz(a);
  if (id === 'egel') {
    // Alle Wunden brechen auf, das Blut fliegt in seinen Bauch
    ziele.forEach((z, k) => st.after(vor + .06 * k, () => { leise(); fx.platzen(st, z); fx.bluten(st, z, 1.1, -1, 1.3); treffe(z, k); const [x, y] = z.at(z.size * .5); st.stream([x, y], nun, RED, 22, .5); st.stream([x, y - 30], nun, RED, 14, .6, .08); }));
    st.after(vor, () => { const [x, y] = nun(); licht(x, y, 900, 1.5, 1); st.shake(9); }); st.after(vor + .6, () => { const [x, y] = nun(); N.spritzer(st, x, y, { r: 110, farbe: [.5, .01, .03], glanz: 1 }); st.licht(x, y, 520, farbe, 1.4, .5); });
  } else if (id === 'priesterin') {
    // Ihr Schirm zieht das Gewitter an, dann schlägt es überall ein
    st.run(vor, (q, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 130 * p, farbe, 1.2 * p, .8); st.r.lights.push({ x, y, r: 700 * p, s: 1.3 * p, c: farbe }); void q; });
    st.after(vor, () => { const [x, y] = nun(); st.arc(() => nun(), ziele, .05, .35); if (st.darfBlitzen()) st.flash(x, y, 240, farbe, 1.2, .35, 1.4); st.shake(14); });
    ziele.forEach((z, k) => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; blitz.entladung(st, x, y, b, vor + .05 + .05 * k, ICE, k % 2 ? 'boden' : blitz.naechste(), k ? 1.1 : 1.5); st.after(vor + .05 + .05 * k, () => { treffe(z, k); fx.funkenschlag(st, z, 0); N.rauch(st, x, b - 20, { r: 70, n: 3, weit: 60, al: .5, farbe: [.40, .46, .60], steig: 60, dur: 1.4 }); if (!k) licht(x, y, 1300, 2, .7); }); });
  } else if (id === 'kroete') {
    // Reißt das Maul auf und saugt den Dunst des Felds ein
    st.after(vor * .5, () => { for (let i = 0; i < 5; i++) { const w = -.5 + i * .25; st.stream([nun()[0] + 420 * Math.cos(w), nun()[1] + 60 + 260 * Math.sin(w)], () => herz(a, 2), pal, 9, .5, .05 * i); } });
    st.run(dauer - .2, (q) => { const [x, y] = herz(a, 2), k = stufe(vor * .6, vor, q) * (1 - stufe(dauer - .5, dauer - .2, q)); N.kegel(st, x, y, x + 520, y + 30, 330, farbe, .55 * k, .2); });
    st.after(vor, () => { const [x, y] = herz(a, 2), b = a.at(0)[1]; licht(x, y, 1000, 1.7, 1); N.druck(st, x, b, 520, .8); N.splitter(st, x, b - 8, b, 16, { stoff: 'stein', kraft: .8, r: [4, 12] }); st.shake(12); });
  } else if (id === 'irrlicht') {
    // Die Flamme sprengt das Glas und springt auf den Helden über
    st.after(vor, () => { const [x, y] = nun(); if (st.darfBlitzen()) st.flash(x, y, 260, farbe, 1.2, .4, 1.4); N.funken(st, x, y, 26, { pal, k: .9 }); st.stream([x, y], () => st.hero.at(1.6), pal, 26, .45); licht(x, y, 1100, 1.8, 1); st.shake(8); st.after(.42, () => { const [u, v] = st.hero.at(1.5); st.licht(u, v, 620, farbe, 1.5, .6); N.glut(st, u, v, 18, { pal, weit: 60, steig: 110, dur: 1.2 }); }); });
    st.run(dauer - .15, q => { const [x, y] = nun(), k = stufe(vor * .8, vor, q) * (1 - stufe(dauer - .5, dauer - .15, q)); if (k > .02) N.feuer(st, x, y + 40, 250 * k, { breite: 74 * k, pal, amp: .9 * k, saat: .37 }); });
  } else if (id === 'kraehe') {
    // Ein Schwarm Krähen stürzt aus dem Himmel über ihr auf jeden Gegner, wo er einschlägt, steht giftiger Dunst
    st.run(vor, (_, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 150 * p, farbe, 1.1 * p, .8); st.r.lights.push({ x, y, r: 760 * p, s: 1.2 * p, c: farbe }); });
    const voegel = ganz ? ziele.flatMap((z, k) => Array.from({ length: Math.max(2, Math.ceil(9 / ziele.length)) }, (_, i) => ({ z, los: vor - .5 + .05 * k + .045 * i, hoch: 190 + 70 * ((i * 7 + k * 3) % 5), seit: -90 + 45 * ((i * 3 + k) % 5), s: .44 + .07 * (i % 3), n: i * 1.7 }))) : [];
    st.run(dauer + .4, q => { for (const v of voegel) { const u = (q - v.los) / .55; if (u < 0 || u > 1.9) continue; const [hx, hy] = nun(), [zx, zy] = v.z.at(v.z.size * .55), w = Math.min(u, 1), r = Math.max(0, u - 1), x = hx + (zx - hx) * w + v.seit * Math.sin(3.14 * w) + 620 * r, y = hy + (zy - hy) * w * w - v.hoch * Math.sin(3.14 * w) - 520 * r * (1 + r); st.world.flug.push({ x, y, s: v.s * (1 + .25 * w), n: 2 + Math.floor(st.t * 15 + v.n) % 4 }); } });
    st.after(vor, () => { const [x, y] = nun(); licht(x, y, 1000, 1.6, 1); st.shake(8); });
    ziele.forEach((z, k) => st.after(vor + .05 + .07 * k, () => { leise(); treffe(z, k); fx.vergiften(st, z); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; N.splitter(st, x, y, b, 8, { stoff: 'fetzen', farbe: [[.02, .02, .03], [.16, .13, .22]], r: [4, 11], kraft: .7 }); N.rauch(st, x, b - 30, { r: 80, n: 4, weit: 60, al: .55, farbe: [.42, .20, .62], steig: 40, dur: 1.7 }); st.r.arena.qualm('gas', x, b - 30, 120, .5); if (k < 3) st.licht(x, y, 620, farbe, 1.3, .8); }));
  } else if (id === 'knochen') {
    // Das Schwert fängt Feuer, dann rennt er mitten durch alle hindurch und ist wieder zurück
    const weit = Math.max(...ziele.map(z => z.x), a.x + 3) - .1 - a.x, tief = ziele.reduce((s_, z) => s_ + z.y, 0) / Math.max(1, ziele.length) - a.y;
    st.mod(a, dauer + .2, (_, q, o) => { const v = (q - vor + .10) / .30, k = v < 0 ? 0 : v < 1 ? v : 1 - stufe(vor + .42, dauer + .15, q); o.x += (weit + 1.4) * k * (ganz ? 1 : 0) + (ganz ? 0 : weit * k); o.y += (tief + 1.2) * k; o.hi = 1; if (v > 1 && k > 0) o.z += .9 * 4 * k * (1 - k); });
    st.run(vor + .3, (q, p) => { const [x, y] = vonAct(a).ort /* wo er gerade wirklich steht, mitten im Lauf */; if (q > vor * .35) N.feuer(st, x + 26, y - 175, 190 * Math.min(1, p * 1.6), { breite: 58, pal, amp: .7, saat: .61, neigung: q > vor - .1 && q < vor + .2 ? -.5 : 0 }); });
    ziele.forEach((z, k) => st.after(vor + .05 + .05 * k, () => { leise(); treffe(z, k); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; if (!k) st.slash(z, true, pal, 0); N.funken(st, x, y, 16, { pal, boden: b, winkel: [-1.1, .3] }); N.glut(st, x, y, 9, { pal, weit: 60, steig: 90, dur: 1.2 }); if (!k) { licht(x, y, 1250, 2, .9); st.stoss(.05, x, y); st.halt(.08); } }));
    st.after(vor, () => st.shake(14));
  } else if (id === 'ranke') {
    // Sie krallt sich in die Erde, die Wurzeln laufen unter dem Feld hindurch und brechen bei jedem Gegner heraus
    st.after(vor * .45, () => { for (const z of ziele) wurzeln(st, a, z, vor * .55); });
    st.after(vor, () => { vonAct(a).hecke = ziele.map((z, k) => { const [x, y] = z.at(0); return { x: x - 6, y: y + 5, k: Math.min(1.25, .42 + z.size * .16) * (k % 2 ? .94 : 1), t0: st.t + .03 * k }; }); const [x, y] = nun(); licht(x, y, 900, 1.3, 1); st.shake(13); });
    ziele.forEach((z, k) => st.after(vor + .03 * k, () => { leise(); treffe(z, k); const [x, b] = z.at(0); N.splitter(st, x, b - 10, b, 12, { stoff: 'holz', kraft: .9, r: [4, 13] }); N.splitter(st, x, b - 8, b, 8, { stoff: 'stein', kraft: .8, r: [4, 11] }); N.staub(st, x, b, { r: 170, al: .7, dur: 1.1 }); if (k < 3) st.licht(x, b - 60, 620, farbe, 1.3, 1); }));
  } else if (id === 'schwan') {
    // Er hebt den Flügel, dann fegt ein Sturm aus schwarzen Federn über das Feld und legt sich um den Helden
    st.run(vor, (_, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 170 * p, farbe, .9 * p, .8); st.r.lights.push({ x, y, r: 760 * p, s: 1.1 * p, c: farbe }); });
    st.after(vor * .8, () => { for (const z of ziele) federn(st, a, z, vor * .2 + .12, ganz ? 16 : 7); });
    st.after(vor, () => { const [x, y] = nun(), b = a.at(0)[1]; pinselhieb(st, x + 190, y + 20, b, -.12, pal, 1.35, 'beil'); N.druck(st, x + 60, b, 620, 1.1); N.splitter(st, x, y, b, 26, { stoff: 'fetzen', farbe: FEDER, r: [6, 18], winkel: [-1.0, .15], kraft: 1.1, liegt: 1.6 }); licht(x + 120, y, 1150, 1.8, .9); st.stoss(.05, x, y); st.shake(13); });
    ziele.forEach((z, k) => st.after(vor + .10 + .04 * k, () => { leise(); treffe(z, k); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; N.splitter(st, x, y, b, 9, { stoff: 'fetzen', farbe: FEDER, r: [4, 13], winkel: [-1.2, .2], kraft: .8, liegt: 1.4 }); N.staub(st, x, b, { r: 130, al: .5, dur: .9 }); }));
  } else if (id === 'reh') {
    // Unter dem Helden geht eine Quelle auf: Wasser steigt, Licht läuft an ihm hoch
    const quell = (): P => st.hero.at(0);
    st.run(vor, (_, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 130 * p, farbe, 1.1 * p, .8); st.r.lights.push({ x, y, r: 700 * p, s: 1.1 * p, c: farbe }); });
    st.after(vor * .45, () => st.stream(nun(), () => { const [x, y] = quell(); return [x, y - 20]; }, pal, 18, vor * .5));
    st.after(vor, () => { const [x, y] = quell(); for (let i = 0; i < 3; i++) st.ring(x, y + 6, 20, 300 + 90 * i, farbe, 1.1, .32, .8 - .2 * i, .13 * i); for (const d of [-1, 1]) for (let i = 0; i < 2; i++) N.spritzer(st, x + d * (40 + 30 * i), y + 2, { r: 150 + 40 * i, dir: d, farbe: [.12, .46, .36], glanz: 1, durch: .8, boden: y, delay: .05 * i }); N.glut(st, x, y - 20, 26, { pal, weit: 90, steig: 240, dur: 1.5 }); N.rauch(st, x, y - 14, { r: 110, n: 4, weit: 120, al: .35, farbe: [.42, .72, .62], steig: 34, dur: 1.6 }); licht(x, y - 60, 1050, 1.6, 1.1); st.shake(5); });
    st.run(dauer - vor, (q, p) => { const [x, y] = quell(), k = Math.min(1, q * 7) * (1 - p) ** 1.4; for (let i = 0; i < 7; i++) { const w = i * .9 + q * 5.2, h = ((q * 1.5 + i * .143) % 1) * 300; st.r.lines.seg(K.FUNKE, x + 74 * Math.cos(w - .3), y - h + 26, x + 74 * Math.cos(w), y - h, 3.4 * k + .4, 8, hell, farbe, pal[2], 1.1 * k); } }, vor);
  } else if (id === 'falada') {
    // Ihr Schädel leuchtet auf, ihr weißer Atem zieht über das Feld und legt jeden Gegner bloß
    st.run(vor, (_, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 190 * p * p, hell, 1.2 * p, .8); st.r.lights.push({ x, y, r: 820 * p, s: 1.4 * p, c: hell }); });
    st.run(.75, (q, p) => { const [x, y] = nun(), k = Math.min(1, q * 9) * (1 - p) ** 1.2; N.kegel(st, x + 30, y + 30, x + 1080, y + 60, 300, farbe, .62 * k, .05); }, vor);
    st.after(vor, () => { const [x, y] = nun(); for (let i = 0; i < (ganz ? 9 : 4); i++) N.rauch(st, x + 60 + 95 * i, y + 40 + 26 * Math.sin(i * 2.1), { r: 74 + 9 * i, n: 2, weit: 40, al: .42, farbe: [.78, .82, .92], steig: 22, zieht: 130, dur: 1.2 + .05 * i, delay: .035 * i }); st.welle(x + 100, y, 900, 16, .7); licht(x + 60, y, 1300, 1.9, .9); st.shake(8); });
    for (const [k, z] of [...st.actors.values()].filter(q => !q.left && !q.dead && q.al > 0).entries()) st.after(vor + .12 + .05 * k, () => { const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; st.flinch(z, .7); st.ring(x, b, 16, 120 + 40 * z.size, hell, .9, .3, .7); N.glut(st, x, y, 8, { pal, weit: 60, steig: 90, dur: 1.1 }); if (k < 3) st.licht(x, y, 600, hell, 1.2, .8); });
  } else if (id === 'zinn') {
    // Salut, anlegen, ein einziger Schuss durch alle
    const letzter = ziele.reduce<Actor | null>((m, z) => !m || z.x > m.x ? z : m, null), lauf = (): P => { const [x, y] = nun(); return [x + 150, y + 26]; };
    st.run(vor * .35, (_, p) => { const [x, y] = lauf(); st.r.add.glow(x, y, 46 * p, hell, 1.5 * p); st.r.lights.push({ x, y, r: 420 * p, s: .9 * p, c: farbe }); }, vor * .65);
    st.after(vor, () => { const [x, y] = lauf(), [zx, zy] = letzter ? letzter.at(letzter.size * .5) : [x + 900, y], weg = clamp(Math.atan2(zy - y, zx - x), -.12, .12), l = Math.hypot(zx - x, zy - y) + 420, ex = x + Math.cos(weg) * l, ey = y + Math.sin(weg) * l;
      st.run(.42, (q, p) => { const k = (1 - p) ** 1.8, u = Math.min(1, q / .05), v = Math.min(.96, q / .30); st.r.lines.seg(K.FUNKE, x + (ex - x) * v, y + (ey - y) * v, x + (ex - x) * u, y + (ey - y) * u, 11 * k + .5, 22, hell, farbe, pal[2], 1.5 * k); });
      N.funken(st, x, y, 30, { pal, winkel: [-.5, .4] }); N.rauch(st, x + 20, y - 4, { r: 70, n: 4, weit: 50, al: .6, farbe: [.62, .66, .74], steig: 40, zieht: 90, dur: 1.6 }); licht(x + 40, y, 1250, 2.1, .6); st.stoss(.06, x, y); st.halt(.08); st.shake(13); });
    ziele.forEach((z, k) => st.after(vor + .02 + .03 * k, () => { leise(); treffe(z, k); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; N.druck(st, x, b, 260, .5); N.splitter(st, x, y, b, 8, { stoff: 'blech', r: [3, 9], winkel: [-1, .3], kraft: 1 }); N.funken(st, x, y, 22, { pal, boden: b, winkel: [-.6, .5] }); if (k < 3) st.licht(x, y, 560, farbe, 1.3, .5); }));
  } else if (id === 'maeher') {
    // Er geht einmal quer durch das ganze Feld wie durch reifes Korn, die Sense zieht einen einzigen Schnitt
    const weit = Math.min(Math.max(...ziele.map(z => z.x), a.x + 3) - .4 - a.x + (ganz ? 1.2 : 0), /* bleibt ganz im Bild */ 10.4 - (ganz ? -2.9 : a.x)), tief = ziele.reduce((s_, z) => s_ + z.y, 0) / Math.max(1, ziele.length) - a.y;
    st.mod(a, dauer + .2, (_, q, o) => { const v = stufe(vor - .16, vor + .14, q), k = q < vor + .3 ? v : 1 - stufe(vor + .42, dauer + .15, q); o.x += weit * k; o.y += (tief + 1) * k; o.hi = 1; if (q > vor + .42 && k > 0) o.z += 1.1 * 4 * k * (1 - k); });
    st.run(vor, (_, p) => { const [x, y] = nun(); st.r.add.glow(x, y, 120 * p, farbe, p, .8); st.r.lights.push({ x, y, r: 700 * p, s: 1.2 * p, c: farbe }); });
    ziele.forEach((z, k) => st.after(vor + .03 + .05 * k, () => { leise(); treffe(z, k); const [x, y] = z.at(z.size * .5), b = z.at(0)[1]; if (k < 3) pinselhieb(st, x, y, b, .06 - .1 * k, pal, k ? .8 : 1.35, 'beil'); fx.bluten(st, z, 1, 1, 1.1); N.splitter(st, x, b - 20, b, 14, { stoff: 'holz', farbe: [[.30, .20, .06], [.92, .74, .36]], r: [3, 10], winkel: [-2.2, -.4], kraft: .9, liegt: 1.4 }); N.staub(st, x, b, { r: 140, al: .5, dur: 1 }); if (!k) { licht(x, y, 1200, 2, .9); st.stoss(.06, x, y); st.halt(.09); } }));
    st.after(vor, () => st.shake(14));
  } else {
    // Wolfswelpe: heult, und alle hören es
    st.after(vor, () => { const [x, y] = ganz ? w2s(-2.6, -1.2, a.size) : a.at(a.size); st.ring(x, y, 30, 620, farbe, .8, .8, .8); st.ring(x, y, 30, 460, farbe, .8, .8, .6, .16); st.welle(x, y, 760, 14, .7); licht(x, y, 1000, 1.6, 1); const [u, v] = F ? herz(a) : [x + 26, y + 6]; N.rauch(st, u + 26, v - 34, { r: 40, n: 4, weit: 26, al: .55, farbe: [.70, .78, .92], steig: 50, zieht: 70, dur: 1.5, sanft: true }); st.shake(7); });
  }
}
/** Der gemalte Hieb eines Gefährten, in seiner Farbe: Beil und Schwert ein breiter Pinselstrich, der Welpe drei Krallen. Wer beißt oder wirft, malt nichts. */
export function hieb(st: Stage, a: Actor, ziel: Actor): void {
  const A = ARTEN[a.sprite as TroopId]; if (!A || st.calm) return; const [x, y] = ziel.at(ziel.size * .5), b = ziel.at(0)[1], pal: Pal = [A.hell.map((h, i) => .45 * h + .5 * A.farbe[i]!) as unknown as V3, A.farbe.map(h => h * .6 + .04) as unknown as V3, A.farbe.map(h => h * .30) as unknown as V3];
  if (a.sprite === 'maeher') pinselhieb(st, x, y, b, .08, pal, 1, 'beil'); else if (a.sprite === 'schwan') pinselhieb(st, x, y, b, -.2, pal, .9, 'zweihand'); else if (a.sprite === 'knecht') pinselhieb(st, x, y, b, .55, pal, 1, 'beil'); else if (a.sprite === 'knochen') pinselhieb(st, x, y, b, -.35, pal, 1, 'zweihand');
  else if (a.sprite === 'wolf') for (let i = 0; i < 3; i++) pinselhieb(st, x - 26 + 30 * i, y - 34 + 30 * i, b, .55, pal, .55, 'kralle', .02 * i);
}
const FEDER: readonly [V3, V3] = [[.02, .02, .03], [.22, .20, .27]];
/** Schwarze Federn schießen von `a` zu `z`, jede mit einem goldenen Kiel. */
export function federn(st: Stage, a: Actor, z: Actor, dauer: number, n = 9): void {
  const A = ARTEN.schwan, P_ = Array.from({ length: n }, (_, i) => ({ d: .012 * i, h: -70 + 150 * ((i * 5 % n) / n), b: 40 + 26 * (i % 4), r: 13 + 3 * (i % 3) }));
  st.run(dauer + .012 * n, q => { const [x0, y0] = herz(a), [x1, y1] = z.at(z.size * .5); for (const p of P_) { const u = (q - p.d) / dauer; if (u < 0 || u > 1) continue; const f = (v: number): P => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v + p.h * (1 - v) * Math.min(1, v * 4) - p.b * 4 * v * (1 - v)], [x, y] = f(u), [X, Y] = f(Math.max(0, u - .10)), w = Math.atan2(y - Y, x - X);
    st.r.front.box(K.STUECK, x, y, p.r * 2.1, p.r * .52, 1, 1, [p.b, w, .3, 1], FEDER[0], FEDER[1], undefined, 1, w); st.r.lines.seg(K.FUNKE, X, Y, x, y, 2.4, 7, A.hell, A.farbe, [.4, .2, .02], .9); } });
  st.after(dauer, () => { const [x, y] = z.at(z.size * .5); N.splitter(st, x, y, z.at(0)[1], Math.ceil(n * .6), { stoff: 'fetzen', farbe: FEDER, r: [4, 11], kraft: .6, liegt: 1.3 }); st.licht(x, y, 460, A.farbe, 1, .5); });
}
/** Das Reh springt aus dem Hieb heraus, zurück bleibt nur sein Schimmer. */
export function weicht(st: Stage, a: Actor, hit: number): void {
  const A = ARTEN.reh; st.mod(a, hit + .55, (_, q, o) => { const u = clamp((q - hit + .16) / .5), k = Math.sin(3.14159 * u); o.x -= 1.1 * k; o.y -= .35 * k; o.z += 1.15 * k; o.hi = Math.max(o.hi, k); });
  st.after(Math.max(0, hit - .12), () => { const [x, y] = a.at(0); N.staub(st, x, y, { r: 95, al: .5, dur: .7 }); N.glut(st, x, y - 50, 12, { pal: [A.hell, A.farbe, A.farbe.map(v => v * .4) as unknown as V3], weit: 50, steig: 70, dur: .9 }); st.licht(x, y - 50, 380, A.farbe, .9, .5); });
}
/** Wurzeln laufen unter der Erde von `a` zu `z`: Der Boden bricht der Reihe nach auf. */
export function wurzeln(st: Stage, a: Actor, z: Actor, dauer: number): void {
  const [x0, y0] = a.at(0), [x1, y1] = z.at(0); for (let i = 1; i <= 6; i++) st.after(dauer * i / 6.5, () => { const u = i / 6.5, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + 9 * Math.sin(i * 2.6); N.staub(st, x, y, { r: 62, al: .55, dur: .7 }); N.splitter(st, x, y - 4, y, 3, { stoff: i % 2 ? 'stein' : 'holz', kraft: .45, r: [3, 8], liegt: .5 }); st.licht(x, y - 14, 260, [.36, .95, .20], .9, .3); });
}
