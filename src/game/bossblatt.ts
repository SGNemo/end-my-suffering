/** Bosse aus gezeichneten Posen: Jede Haltung ist eine Zeichnung aus dem Posenblatt des Auftraggebers (`p_blatt_<name>`, gebaut mit `tools/art/posen/boss.py`), nie nachgezeichnet.
 *  Gewechselt wird hart wie im Anime, dazwischen halten Atem, Haar und Stoff sie lebendig: `_f` nennt je Punkt die Richtung der Fläche (R, G, für `heldlicht.ts`) und wie frei er weht (B).
 *  Nach außen wie `Held3D` (`male`, `wische`, `leuchten`), deshalb laufen `posen.ts`, Aura und Licht unverändert. Alle Orte in Kampfpunkten ab dem Fuß. */
import { BILD } from './assets.ts';
import { ladeBild } from './intro.ts';
import type { Zeichnung } from './heldlicht.ts';
import { schraffur } from './tusche.ts';
import WOLF from './blatt/altwolf.json' with { type: 'json' };
import GLOCKE from './blatt/gloeckner.json' with { type: 'json' };
import HEXE from './blatt/hexe.json' with { type: 'json' };
import KOENIGIN from './blatt/koenigin.json' with { type: 'json' };
import TOD from './blatt/tod.json' with { type: 'json' };
import FEE from './blatt/zahnfee.json' with { type: 'json' };

type P2 = [number, number];
interface Box { w: number; h: number; x: number; y: number }
interface Blatt { w: number; h: number; fein: number; posen: Record<string, { fuss: number[]; auge: number[][]; ort: Record<string, number[]>; r: number[] }> }
/** Eine Haltung: welche Zeichnung `b` und wie sie steht. `lehn` schert um die Füße (oben nach rechts), `sx`/`sy` strecken, `um` spiegelt. */
export interface Blattpose { b: string; rot?: number; lehn?: number; sx?: number; sy?: number; dx?: number; dy?: number; um?: boolean; /** Ihr Werkzeug ist gerade unterwegs: So weit um den Ort `maul` wird es nicht gezeichnet. */ ohne?: number }
/** Wie sich eine Figur in Ruhe bewegt: `weh` Wind im Stoff (Punkte), `eil` wie schnell, `atem` (Punkte an den Schultern). `hell`: So viel bleibt von ganz hellen Stellen, damit Haut und weißes Haar im Kampflicht nicht ausbrennen. */
interface Art { weh: number; eil: number; atem: number; hell: number; /** Grundton der ganzen Figur, wenn sie im Licht zu blass wird. */ grund?: number }
const ART: Record<string, Art> = { tod: { weh: 3.2, eil: .55, atem: .5, hell: .5, grund: .84 }, hexe: { weh: 2.6, eil: 1.5, atem: 1.3, hell: .62, grund: .8 }, zahnfee: { weh: 5.5, eil: 2.1, atem: 1, hell: .58, grund: .76 }, gloeckner: { weh: 1.6, eil: 1.1, atem: 2.2, hell: .66, grund: .64 }, koenigin: { weh: 3.4, eil: .9, atem: .8, hell: .74, grund: .66 }, altwolf: { weh: 4, eil: .9, atem: 1.8, hell: .7, grund: .54 } };
const BLATT: Record<string, Blatt> = { tod: TOD, hexe: HEXE, zahnfee: FEE, gloeckner: GLOCKE, koenigin: KOENIGIN, altwolf: WOLF };

const VS = `#version 300 es
out vec2 v; void main(){ v=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4(v*2.-1.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC,uF; uniform vec4 uBox,uR; uniform vec2 uFuss,uG; uniform mat3 uM; uniform float uFein,uT,uWind,uForm,uUm,uHell,uGrund; uniform vec3 uA,uO;
void main(){ vec2 p=vec2(v.x*uBox.z-uBox.x,(1.-v.y)*uBox.w-uBox.y),q=(uM*vec3(p,1.)).xy; float h=clamp(-q.y/240.,0.,1.2);
 q.y+=uA.z*sin(uT*1.55)*smoothstep(.25,.85,h); q.x+=uA.z*.5*sin(uT*1.55+1.)*smoothstep(.5,1.,h)*-sign(q.x)*.4;
 vec2 e=uFuss+q*uFein; float w=0.; if(e.x>0.&&e.y>0.&&e.x<uR.z&&e.y<uR.w) w=texture(uF,(uR.xy+e)/uG).b;
 float s=uT*uA.y*6.2831*.35; vec2 d=vec2(sin(s-q.y*.030+q.x*.011)+.45*sin(s*1.7-q.y*.055+2.)-uWind*2.2,.35*sin(s*1.2-q.x*.04+1.)+abs(uWind)*-.5)*uA.x*w;
 e+=d*uFein; if(e.x<0.||e.y<0.||e.x>uR.z||e.y>uR.w){ o=vec4(0.); return; } vec2 u=(uR.xy+e)/uG; vec4 c=texture(uC,u); if(uO.z>0.) c.a*=smoothstep(uO.z-4.,uO.z+2.,distance(q,uO.xy));
 if(uForm>.5){ vec2 n=texture(uF,u).rg*2.-1.; n.x*=uUm; o=vec4(vec3(n,sqrt(max(0.,1.-dot(n,n))))*.5+.5,1.)*c.a; } else { c.rgb*=uGrund*mix(1.,uHell,smoothstep(.25,.95,dot(c.rgb,vec3(.3,.6,.1)))); o=vec4(c.rgb*c.a,c.a); } }`;

/** Ein Zeichner für alle, damit nur eine Leinwand auf der Grafikkarte liegt. */
let gl: WebGL2RenderingContext | null = null, U: Record<string, WebGLUniformLocation | null> = {};
function zeichner(): WebGL2RenderingContext {
  if (gl && !gl.isContextLost()) return gl; const c = document.createElement('canvas'), g = gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })!, P = g.createProgram()!;
  for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const q = g.createShader(t)!; g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error('bossblatt: ' + g.getShaderInfoLog(q)); g.attachShader(P, q); }
  g.linkProgram(P); g.useProgram(P); U = {}; for (const n of ['uC', 'uF', 'uBox', 'uR', 'uFuss', 'uG', 'uM', 'uFein', 'uT', 'uWind', 'uForm', 'uUm', 'uA', 'uO', 'uHell', 'uGrund']) U[n] = g.getUniformLocation(P, n); g.uniform1i(U.uC!, 0); g.uniform1i(U.uF!, 1); g.bindVertexArray(g.createVertexArray()); return g;
}
/** Vom Bild auf den Kampfplatz, ab dem Fuß: a c e / b d f. */
function lage(p: Blattpose): number[] { const c = Math.cos(p.rot ?? 0), s = Math.sin(p.rot ?? 0), x = (p.sx ?? 1) * (p.um ? -1 : 1), y = p.sy ?? 1, l = -(p.lehn ?? 0) * y; return [c * x, s * x, c * l - s * y, s * l + c * y, p.dx ?? 0, p.dy ?? 0]; }
/** Zwischen zwei Haltungen derselben Zeichnung. */
export const zwischen = (a: Blattpose, b: Blattpose, k: number): Blattpose => { const m = (f: 'rot' | 'lehn' | 'dx' | 'dy' | 'sx' | 'sy', d: number) => (a[f] ?? d) + ((b[f] ?? d) - (a[f] ?? d)) * k; return { b: k < .5 ? a.b : b.b, um: !!(k < .5 ? a : b).um, rot: m('rot', 0), lehn: m('lehn', 0), dx: m('dx', 0), dy: m('dy', 0), sx: m('sx', 1), sy: m('sy', 1) }; };

export class Blattfigur {
  readonly name: string; private B: Blatt; private A: Art; private bild: HTMLImageElement[] = []; private tex: WebGLTexture[] = []; private von: WebGL2RenderingContext | null = null; private jetzt: Blattpose = { b: 'k1' }; private wind = 0; private alt = ''; private seit = 0;
  constructor(name: 'tod' | 'hexe' | 'zahnfee' | 'gloeckner' | 'koenigin' | 'altwolf') { this.name = name; this.B = BLATT[name]!; this.A = ART[name]!; }
  async lade(): Promise<this> { this.bild = await Promise.all([ladeBild(BILD[`p_blatt_${this.name}`]!), ladeBild(BILD[`p_blatt_${this.name}_f`]!)]); this.lege(); return this; }
  private lege(): void {
    const g = zeichner(); if (this.von === g && this.tex.length) return; this.von = g; this.tex = this.bild.map(b => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); g.generateMipmap(g.TEXTURE_2D); for (const [k, w] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]] as const) g.texParameteri(g.TEXTURE_2D, k, w); return t; });
  }
  /** Gibt den Platz in der Grafikkarte frei, das nächste Bild legt ihn wieder an. */
  frei(): void { if (this.von) for (const t of this.tex) this.von.deleteTexture(t); this.tex = []; }
  private zeichne(p: Blattpose, t: number, S: number, a: Box, form: boolean): HTMLCanvasElement {
    this.lege(); const g = zeichner(), c = g.canvas as HTMLCanvasElement, W = Math.round(a.w * S), H = Math.round(a.h * S), P = this.B.posen[p.b]!, [A, B, C, D, E, F] = lage(p) as [number, number, number, number, number, number], n = 1 / (A * D - B * C);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.viewport(0, 0, W, H); this.tex.forEach((q, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, q); });
    g.uniform4f(U.uBox!, a.x, a.y, a.w, a.h); g.uniform4f(U.uR!, ...P.r as [number, number, number, number]); g.uniform2f(U.uFuss!, P.fuss[0]!, P.fuss[1]!); g.uniform2f(U.uG!, this.B.w, this.B.h); g.uniform1f(U.uFein!, this.B.fein); g.uniform1f(U.uT!, t % 600); g.uniform1f(U.uWind!, this.wind); g.uniform1f(U.uForm!, +form); g.uniform1f(U.uUm!, p.um ? -1 : 1); g.uniform1f(U.uHell!, this.A.hell); g.uniform1f(U.uGrund!, this.A.grund ?? 1); g.uniform3f(U.uA!, this.A.weh, this.A.eil, this.A.atem);
    const O = P.ort['maul']; g.uniform3f(U.uO!, O?.[0] ?? 0, O?.[1] ?? 0, O ? p.ohne ?? 0 : 0);
    g.uniformMatrix3fv(U.uM!, false, [D * n, -B * n, 0, -C * n, A * n, 0, (C * F - D * E) * n, (B * E - A * F) * n, 1]); g.disable(g.BLEND); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); return c;
  }
  /** Eine Zeichnung, höchstens bis zum nächsten Aufruf gültig. Nach einem Wechsel schwingen Haar und Stoff kurz nach. */
  male(p: Blattpose, _x: number, _y: number, dt: number, t: number, S: number, a: Box): HTMLCanvasElement {
    if (p.b !== this.alt) { this.alt = p.b; this.seit = 0; } this.seit += dt; this.wind = 1.5 * Math.exp(-this.seit * 4.5) * Math.cos(this.seit * 13); this.jetzt = p; const c = this.zeichne(p, t, S, a, false) as Zeichnung, w = this.wind; c.form = () => { this.wind = w; return this.zeichne(p, t, S, a, true); }; c.eng = false; return c;
  }
  private blatt = document.createElement('canvas');
  /** Wischbild: Die vorigen Haltungen schleifen in Schraffur hinterher, die Figur selbst zieht sich in ihre Richtung. */
  wische(p: Blattpose, alt: Blattpose[], t: number, S: number, a: Box): HTMLCanvasElement {
    const c = this.blatt, W = Math.round(a.w * S), H = Math.round(a.h * S); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d')!, n = alt.length; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    alt.forEach((q, i) => { g.drawImage(this.male(q, 0, 0, 1 / 60, t, S, a), 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(schraffur(W, H, S, .5 + .5 * i / n, i), 0, 0); g.globalCompositeOperation = 'source-over'; });
    const l = this.male(p, 0, 0, 1 / 60, t, S, a) as Zeichnung; for (let i = 3; i > 0; i--) { g.globalAlpha = .2; g.drawImage(l, i * 9 * S * (p.um ? -1 : 1), 0); } g.globalAlpha = 1; g.drawImage(l, 0, 0); (c as Zeichnung).form = l.form; (c as Zeichnung).eng = true; return c;
  }
  /** Ein benannter Ort der gezeigten Haltung (`ort` in `boss.json`). */
  ort(n: string, sonst: P2): P2 { const o = this.B.posen[this.jetzt.b]!.ort[n]; return this.hin((o as P2 | undefined) ?? sonst); }
  private hin([x, y]: P2): P2 { const [a, b, c, d, e, f] = lage(this.jetzt) as [number, number, number, number, number, number]; return [a * x + c * y + e, b * x + d * y + f]; }
  /** Ein Ort in irgendeiner Haltung, auch wenn sie gerade nicht zu sehen ist. */
  in(p: Blattpose, n: string, sonst: P2): P2 { const alt = this.jetzt; this.jetzt = p; const o = this.ort(n, sonst); this.jetzt = alt; return o; }
  /** Augen der gezeigten Haltung, leer bei geschlossenen. */
  augen(): P2[] { return this.B.posen[this.jetzt.b]!.auge.map(v => this.hin(v as P2)); }
}
