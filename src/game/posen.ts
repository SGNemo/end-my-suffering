/** Kampfbewegung der 3D-Bosse und der Bosse aus gezeichneten Posen wie gezeichneter Anime: Eine Bewegung ist eine Folge gehaltener Posen (`Satz`), dazwischen höchstens ein Wischbild, nie fließend überblendet.
 *  Je Boss meldet seine Datei in `chef/` mit `bewegt()` an, wie er getroffen wird, wie er stirbt und wie er ruht. Angriffe startet `zeige()`. Einschlagbilder kommen über `bossbild()` (`puppenspiel.ts`). */
import type { Held3D } from './held3d.ts';
import type { Pose as Koerper } from './haltung.ts';
import { Blattfigur, zwischen, type Blattpose } from './bossblatt.ts';
import type { Actor, Pose, Stage } from './stage.ts';

type P2 = [number, number];
/** Haltung eines 3D-Modells oder eine gezeichnete Pose (`bossblatt.ts`). */ type Haltung = Koerper | Blattpose;
const stufe = (a: number, b: number, x: number): number => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Wo eine Figur in einem Bild steht: `weg` am Weg zum Ziel (0 bis 1, darüber hinaus erlaubt), `z` Höhe über dem Boden, `rot` Neigung. `fliegt`: läuft über das ganze Bild dorthin, sonst sitzt sie sofort. `sq` staucht oder streckt beim Beginn, `zittert` in halben Pixeln. */
export interface Ort { /** Ende in Sekunden ab Beginn. */ bis: number; weg?: number; z?: number; rot?: number; sq?: number; fliegt?: boolean; zittert?: number }
/** Bewegt die Figur über den Kampfplatz, danach in `nach` Sekunden zurück an ihren Ort. */
export function bewege(st: Stage, a: Actor, T: Ort[], weg: P2, nach: number): void {
  const ende = T.at(-1)!.bis, von = (i: number, f: 'weg' | 'z' | 'rot') => i < 0 ? 0 : T[i]![f] ?? 0;
  if (T.some(t => t.weg || t.z || t.rot || t.sq || t.zittert)) st.mod(a, ende + nach, (_, q, o) => {
    let i = T.findIndex(t => q < t.bis); const aus = i < 0; if (aus) i = T.length - 1; const t = T[i]!, ab = i ? T[i - 1]!.bis : 0, k = aus ? 1 : t.fliegt ? Math.min(1, (q - ab) / (t.bis - ab)) : 1, ruhe = aus ? 1 - stufe(0, nach, q - ende) : 1, m = (f: 'weg' | 'z' | 'rot') => (von(i - 1, f) + (von(i, f) - von(i - 1, f)) * k) * ruhe, w = m('weg');
    o.x += weg[0] * w; o.y += weg[1] * w; o.z += m('z'); o.rot += m('rot'); o.sq *= 1 + ((t.sq ?? 1) - 1) * ruhe * (aus ? 1 : Math.exp(-(q - ab) * 9)); if (t.zittert && !aus) o.x += (Math.floor(q * 24) % 2 ? 1 : -1) * .035 * t.zittert; o.hi = 1;
  });
}

/** Eine gehaltene Pose. */
export interface Satz extends Ort {
  p: Haltung;
  /** Wischbild: Die Pose schleift die vorige in Schraffur hinter sich her (nur kurze Sätze, etwa .07 s). `true` = vorige Pose, sonst eigene Zwischenposen. */ wisch?: boolean | Haltung[];
  /** Größe, über 1 kommt sie auf die Kamera zu. */ gross?: number;
  /** Wie deutlich sie zu sehen ist, 0 bis 1. Zwei Werte: von, bis. */ sicht?: number | [number, number];
  miene?: string; /** Lider, 1 zu. */ lid?: number;
}
export interface Bewegung {
  /** Getroffen, läuft von selbst: zusammen etwa .3 s. */ treff?: (st: Stage, a: Actor) => Satz[];
  /** Einmal beim Tod: `zeige()` mit den letzten Posen, dazu seine eigenen Effekte. Der letzte Satz muss bis über `geht` reichen. */ stirbt?: (st: Stage, a: Actor) => void;
  /** So viele Sekunden bleibt er dabei zu sehen; `abschied` im `Chefbild` passend setzen. */ geht?: number;
  /** Ab wann im Tod er verblasst und seine Augen aus sind (Sekunden). */ blass?: number; augenAus?: number;
}
const BEW: Record<string, Bewegung> = {};
/** Meldet die Bewegungen einer Figur an (Name ihres `sprite`). */
export const bewegt = (sprite: string, b: Bewegung): void => { BEW[sprite] = b; };
/** In `aufbau` aufrufen: Zustand auf Anfang, eigenes Ende statt Umfallen. */
export function antreten(st: Stage, sprite: string): void { for (const a of st.actors.values()) if (a.sprite === sprite) { LAUF.delete(a); a.geht = BEW[sprite]?.geht ?? 0; } }

interface Lauf { t0: number; T: Satz[]; nach: number; tot: boolean }
const LAUF = new WeakMap<Actor, Lauf>();
/** Spielt eine Folge ab. `weg`: Weg bis zum Ziel auf dem Kampfplatz (dx, dy), `nach`: Sekunden für den Rückweg in die Ruhe. Zeiten sind Sekunden der Bühne, `takte()` rechnet sie auf den Einschlag um. */
export function zeige(st: Stage, a: Actor, T: Satz[], weg: P2 = [0, 0], nach = .25): void { LAUF.set(a, { t0: st.t, T, nach, tot: !!a.dead }); a.mods = a.dead ? [] : a.mods; bewege(st, a, T, weg, nach); }
/** Aura eines Gefallenen, 1 bis 0: Sie flackert noch und verlischt über gut zwei Sekunden, nie auf einen Schlag. */
export function nachglut(st: Stage, a: Actor): number { const q = a.dead ? st.t - a.dead : 0, k = Math.max(0, 1 - q / 2.3); return k * k * (3 - 2 * k) * (st.calm ? 1 : .9 + .1 * Math.sin(q * 11)); }
/** Streckt eine Folge, die auf Einschlag bei .5 s geschrieben ist, auf `hit`. */
export const takte = <S extends Ort>(T: S[], hit: number): S[] => T.map(t => ({ ...t, bis: t.bis * hit / .5 }));
/** Weg von a bis `vor` Einheiten vor das Ziel. */
export const bis = (a: Actor, ziel: Actor, vor: number, dy = -.15): P2 => [ziel.x + vor - a.x, ziel.y + dy - a.y];

export interface Jetzt { s: Satz; /** Ändert sich mit jedem neuen Bild. */ key: string; /** 0 bis 1 im Satz. */ k: number; vor: Haltung | null; sicht: number; gross: number }
/** Was die Figur gerade zeigt, oder null in der Ruhe. Löst Treffer und Tod selbst aus. In jedem Zeichner einmal je Bild aufrufen. */
export function jetzt(st: Stage, a: Actor): Jetzt | null {
  const B = BEW[a.sprite], t = st.t; if (!B) return null; let L = LAUF.get(a);
  if (a.dead && B.stirbt && !L?.tot) { B.stirbt(st, a); L = LAUF.get(a); }
  if (!a.dead && B.treff && a.clip?.n === 't' && t - a.clip.t0 < .1 && !(L && t - L.t0 < L.T.at(-1)!.bis)) { zeige(st, a, B.treff(st, a), [0, 0], .2); L = LAUF.get(a); }
  if (!L) return null; const q = t - L.t0; let i = L.T.findIndex(s => q < s.bis); if (i < 0) { if (!a.dead) return null; i = L.T.length - 1; }
  const s = L.T[i]!, ab = i ? L.T[i - 1]!.bis : 0, k = Math.min(1, (q - ab) / (s.bis - ab)), v = s.sicht ?? 1, blass = a.dead && B.blass !== undefined ? 1 - stufe(B.blass, B.geht ?? 9, t - a.dead) : 1;
  return { s, k, key: `s${L.t0}|${i}|${Math.floor(q * (s.wisch || q - ab < .36 ? 24 : 12))}`, vor: i ? L.T[i - 1]!.p : null, sicht: (typeof v === 'number' ? v : v[0] + (v[1] - v[0]) * k) * blass, gross: (s.gross ?? 1) * (a.dead ? 1 : 1 + .03 * k) /* eine gehaltene Pose rückt langsam näher */ };
}
/** Leben seine Augen noch? */
export const wach = (st: Stage, a: Actor): boolean => !a.dead || (BEW[a.sprite]?.augenAus ?? 0) > st.t - a.dead;
/** Hat er ein eigenes Ende (dann nicht umfallen, nicht zerfallen)? */
export const eigenesEnde = (a: Actor): boolean => !!BEW[a.sprite]?.stirbt;
/** Malt die Pose eines Satzes, mit Wischbild, wo er eins hat. */
export function maleSatz(F: Held3D | Blattfigur, J: Jetzt, x: number, y: number, dt: number, t: number, S: number, box: { w: number; h: number; x: number; y: number }): HTMLCanvasElement {
  const { s } = J;
  if (F instanceof Blattfigur) { const p = s.p as Blattpose, v = J.vor as Blattpose | null; return s.wisch ? F.wische(p, s.wisch !== true ? s.wisch as Blattpose[] : v ? [v, zwischen(v, p, .5)] : [], t, S, box) : F.male(p, x, y, dt, t, S, box); }
  if (s.miene !== undefined && 'miene' in F) (F as unknown as { miene: string }).miene = s.miene;
  if (s.wisch) { const alt = s.wisch === true ? J.vor ? [misch(J.vor as Koerper, s.p as Koerper, .35), misch(J.vor as Koerper, s.p as Koerper, .7)] : [] : s.wisch as Koerper[]; return F.wische(s.p as Koerper, alt, [], x, y, t, S, box, ['#000', '#000', '#000']); }
  return F.male(s.p as Koerper, x, y, dt, t, S, box, s.lid ?? 0);
}
const misch = (a: Koerper, b: Koerper, k: number): Koerper => { const o = {} as Record<string, unknown>; for (const n of Object.keys(b) as (keyof Koerper)[]) { const u = a[n], v = b[n]; o[n] = Array.isArray(u) && Array.isArray(v) ? u.map((q, i) => q + (v[i]! - q) * k) : (u as number) + ((v as number) - (u as number)) * k; } return o as unknown as Koerper; };
export type { Pose };
