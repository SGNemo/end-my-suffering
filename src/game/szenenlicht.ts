/** Bewegte Flächen der Ereignisse: ein Bild und ein kurzer Shader je Ereignis. Ein gemeinsamer Zeichner, der nur läuft, solange ein Ereignis offen ist.
 *  Jeder Shader füllt `vec3 bild(vec2 p)`, p in Punkten von 1920 × 1080 mit dem Ursprung oben links.
 *  Zur Hand: m Maus, z Mitte der gewählten Antwort, an 0..1 wie sehr eine gewählt ist, w ihre Nummer (weich), t Sekunden, e Ergebnis (1 gut, -1 schlecht, 0 offen). */
const KOPF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A, B; uniform vec2 m, z; uniform float t, an, w, e;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., k = .5; for(int i = 0; i < 5; i++){ s += k * ns(p); p = p * 2.03 + 17.1; k *= .5; } return s; }
vec3 hol(vec2 p){ return texture(A, p / vec2(1920., 1080.)).rgb; }
vec4 zwei(vec2 p){ return texture(B, p / vec2(1920., 1080.)); }
float hell(vec3 c){ return dot(c, vec3(.3, .55, .15)); }
`;
const FUSS = `
void main(){ vec2 p = vec2(v.x, 1. - v.y) * vec2(1920., 1080.); vec3 c = bild(p); c *= 1. + .30 * exp(-dot(p - m, p - m) / 90000.); // die Maus trägt ein wenig Licht
  o = vec4(c + (h1(v * 900. + fract(t)) - .5) / 160., 1.); }`;
export const LICHT = {
  // Wasser: Ringe laufen von der Maus weg, darunter liegt er
  brunnen: `
float hoehe(vec2 p){ vec2 d = p - m; float r = length(d), a = sin(r * .055 - t * 4.2) * exp(-r * .0065) * .9; vec2 q = p - vec2(960., 300.); r = length(q); a += sin(r * .035 - t * 2.1) * exp(-r * .003) * .35; if(an > .01){ r = length(p - z); a += an * sin(r * .05 - t * 5.) * exp(-r * .006); } return a + 1.3 * fb(p * .0052 + vec2(t * .09, -t * .06)); }
vec3 bild(vec2 p){ float a = hoehe(p); vec2 g = vec2(hoehe(p + vec2(5., 0.)) - a, hoehe(p + vec2(0., 5.)) - a);
  vec3 c = hol(p + g * 62.); float k = fb(p * .006 + g * 2. + t * .05), n = 1. - abs(2. * fb(p * .0042 + vec2(-t * .05, t * .07)) - 1.);
  c *= .82 + .5 * k; c += vec3(.05, .20, .30) * pow(n, 9.) * (.25 + 1.8 * hell(c)); c += vec3(.35, .62, .8) * smoothstep(.10, .42, -g.y - g.x * .6) * .30; c += vec3(.012, .035, .05) * (1. - v.y * .4) * k;
  if(e < 0.) c *= vec3(1.5, .45, .4); return c; }`,
  // Porzellan: B enthält Risse (r), Nummer der Scherbe (g) und ihren weichen Schein (b)
  riesenkind: `
vec3 bild(vec2 p){ vec4 q = zwei(p); float at = .5 + .5 * sin(t * .7), nr = floor(q.g * 16. + .5), da = an * (1. - step(.5, abs(nr - w))); vec3 c = hol(p); float gl = .16 + .16 * at + 1.6 * da;
  float zug = .6 + .7 * fb(p * .012 + vec2(0., t * .35)); c *= .62 + .42 * smoothstep(1100., 100., length(p - m)) + .18 * da; vec3 f = e < 0. ? vec3(1., .10, .05) : vec3(1., .40, .10); if(e != 0.) gl += .7;
  c += f * q.r * gl * zug * 1.5 + f * vec3(1., .8, .6) * q.b * gl * zug * .75; return c; }`,
  // Suppe: der Löffel hat sie in Bewegung gebracht, die Mitte dreht sich schneller
  suppe: `
vec2 dreh(vec2 p, float a){ float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 bild(vec2 p){ vec2 M = vec2(960., 730.), d = (p - M) / vec2(1., .86); float r = length(d), in_ = smoothstep(800., 640., r); vec3 c = hol(p);
  if(in_ > 0.){ float v1 = .55 * exp(-r / 420.) + .06, f = fract(t / 7.), f2 = fract(t / 7. + .5); vec2 st = 14. * vec2(fb(d * .006 + t * .1) - .5, fb(d * .006 - t * .1 + 9.) - .5) * 3.;
    vec3 a = hol(M + dreh(d + st, -v1 * f * 1.6) * vec2(1., .86)), b = hol(M + dreh(d + st, -v1 * f2 * 1.6) * vec2(1., .86)); c = mix(c, mix(a, b, abs(f * 2. - 1.)), in_); }
  float q = length((p - z) / vec2(300., 170.)); c *= .78 + .3 * fb(d * .004 + t * .12); c += vec3(.16, .42, .05) * an * exp(-q * q) * .55 * (1. + .25 * sin(t * 9. + p.x * .02)); if(e < 0.) c = mix(c, vec3(c.g * 1.1, c.g * .25, .02), .6); return c; }`,
  // Leder: eine kleine Lampe wandert mit
  schuster: `
vec3 bild(vec2 p){ vec3 c = hol(p); float r = length((p - m) * vec2(1., 1.15)); c *= .42 + 1.5 * exp(-r * r / 260000.) + .05 * sin(t * 7.) * ns(vec2(t * 3., 1.)); return c * vec3(1., .92, .86); }`,
  // Klinge: ein Lichtstreif folgt der Maus über den Stahl
  ritter: `
vec3 bild(vec2 p){ vec3 c = hol(p); float l = hell(c), x = p.x - m.x + (p.y - 540.) * .5; c *= .62; c += vec3(.75, .88, 1.) * l * (1.5 * exp(-x * x / 9000.) + .55 * exp(-x * x / 90000.)); float y = abs(p.y - z.y) / 95.; c += vec3(1., .30, .07) * an * exp(-y * y * y * y) * smoothstep(330., 700., p.x) * (.10 + l * .85); if(e < 0.) c = mix(c, vec3(l * 1.3, .01, .01), .55 * smoothstep(300., 1500., p.x)); return c; }`,
  // Mondfenster an der Wand: Wolken ziehen vorbei
  wiege: `
vec3 bild(vec2 p){ vec3 c = hol(p); float k = smoothstep(.25, .7, fb(vec2(p.x * .0011 - t * .035, p.y * .0014))); c *= .95 + .75 * k; float x = abs(p.x - z.x) / 250.; c *= 1. - an * .45 * (1. - exp(-x * x * x * x)); c += c * an * .45 * exp(-x * x * x * x); return c; }`,
  karren: `
vec3 bild(vec2 p){ vec3 c = hol(p + vec2(0., 2.5 * sin(t * 9.) * step(.6, sin(t * 1.7)))); float r = length(p - m); return c * (.30 + .62 * exp(-r * r / 420000.)) * (1. - .35 * smoothstep(500., 1100., length(p - vec2(960., 540.)))); }`,
  // Eine Flamme, sonst nichts. Sie neigt sich zur Antwort
  kerze: `
vec3 bild(vec2 p){ float aus = an * (1. - step(.5, abs(w))), kl = mix(1., .42, aus), fl = .9 + .1 * ns(vec2(t * 7., 2.)) + .05 * sin(t * 23.); if(e != 0. && w > -.5 && w < .5) { kl = 0.; }
  vec3 c = hol(p) * fl * mix(.10, 1., kl); vec2 q = p - DOCHT; float n = clamp((z.x - 960.) / 700., -1., 1.) * an * .55 + .10 * sin(t * 1.3) + .05 * sin(t * 4.1), H = 190. * kl * (.94 + .1 * ns(vec2(t * 5., 7.)));
  float u = -q.y / max(H, 1.); float bx = q.x - (n * 130. * u * u + 9. * u * sin(t * 6. - u * 5.)) ; float br = 27. * kl * pow(clamp(1. - u, 0., 1.), .62) * smoothstep(-.12, .22, u) * 1.25; float d = abs(bx) / max(br, .01); float f = step(-.12, u) * step(u, 1.) * smoothstep(1.05, .35, d);
  vec3 fa_ = mix(vec3(1., .42, .06), vec3(1., .88, .55), smoothstep(.95, .1, d) * smoothstep(1., .35, u)); fa_ = mix(vec3(.10, .22, .9) * .7, fa_, smoothstep(-.05, .30, u)); c = mix(c, fa_ * 1.15, f * step(.01, kl));
  float r = length((p - DOCHT + vec2(-n * 40., 90.))); c += vec3(1., .46, .13) * fl * kl * (.30 * exp(-r / 150.) + .085 * exp(-r / 520.)); return c; }`,
  // Vier Stände, jeder nur vom eigenen Licht beschienen
  markt: `
vec3 bild(vec2 p){ vec3 c = hol(p); float s = floor(p.x / 480.), fl = .86 + .2 * ns(vec2(t * 2.2 + s * 7., s)), x = (p.x - z.x) / 270., b = exp(-x * x * x * x); c *= fl; c *= mix(1., .5 + .8 * b, an); return c; }`,
  // Nachthimmel hinter dem Galgen
  galgen: `
vec3 bild(vec2 p){ float a = fb(p * vec2(.0011, .0021) + vec2(t * .018, 0.)), b = fb(p * vec2(.0021, .0042) + vec2(t * .04, a * 2.)); vec2 M = vec2(1490., 300.); float r = length(p - M), wo = smoothstep(.32, .78, a * .6 + b * .5);
  vec3 c = vec3(.012, .015, .028) + vec3(.05, .068, .11) * wo * (.25 + 1.7 * exp(-r / 420.)); float mo = smoothstep(152., 148., r); vec3 mk = vec3(.78, .80, .74) * (.58 + .42 * fb(p * .016 + 3.)) * (.55 + .45 * smoothstep(190., -120., p.x - M.x + p.y - M.y)); c = mix(c, mk, mo * (1. - .85 * smoothstep(.40, .72, wo))); c += vec3(.30, .34, .40) * exp(-max(r - 140., 0.) / 130.) * .30;
  float bo = smoothstep(760., 1080., p.y + 120. * (b - .5)); c = mix(c, vec3(.05, .058, .075) * (.3 + b), bo * .8); 
  // Davor der Hügel mit den Galgen; fernes Wetterleuchten zeigt ihn als Schattenriss
  float q = fract(t / 13.) * 13., bl = exp(-abs(q - 6.) * 5.) * (.6 + .4 * ns(vec2(t * 24., 0.))) + .7 * exp(-abs(q - 6.5) * 9.); c += vec3(.30, .36, .50) * bl * (.25 + wo) * smoothstep(1000., 200., p.y); vec4 h = texture(A, p / vec2(1920., 1080.)); c = mix(c, h.rgb * (1. + bl * .8), h.a);
  return c * (e < 0. ? vec3(1.5, .55, .5) : vec3(1.)); }`,
  // Stein im Regen, ab und zu ein fernes Wetterleuchten
  grab: `
float regen(vec2 p, float d, float v1, float s){ p.x += p.y * .16; p = vec2(p.x / d, (p.y - t * v1) / (d * 26.)); vec2 i = floor(p); p.y += h1(vec2(i.x, s)) * 9.; i = floor(p); vec2 f = fract(p); float k = h1(i + s); return step(.55, k) * smoothstep(.5, .0, abs(f.x - .5) * d * .55) * smoothstep(.0, .5, f.y) * smoothstep(1., .72, f.y); }
vec3 bild(vec2 p){ vec3 c = hol(p); float q = fract(t / 17.) * 17., b = exp(-abs(q - 9.) * 1.8) * .55 * (.7 + .3 * ns(vec2(t * 8., 0.))); c *= .92 + b; float y = (p.y - z.y) / 90., x = (p.x - 960.) / 560.; c += vec3(.55, .22, .05) * an * exp(-y * y - x * x * x * x) * (.25 + hell(c)) * .8;
  c += vec3(.55, .68, .85) * (.13 * regen(p, 9., 2300., 1.) + .10 * regen(p, 5., 1700., 7.) + .17 * regen(p, 17., 3000., 13.)) * (1. + b * 2.); if(e < 0.) c *= vec3(1.4, .6, .55); return c; }`,
  uhrmacher: `
vec3 bild(vec2 p){ vec3 c = hol(p); vec2 d = p - vec2(960., 547.), a = z - vec2(960., 547.); float k = max(0., dot(normalize(d + .001), normalize(a + .001))); c *= .72 + .10 * step(.5, fract(t)) * exp(-fract(t) * 3.) + an * 1.0 * pow(k, 9.) * smoothstep(60., 300., length(d)); return c; }`,
} as const;
export type LichtId = keyof typeof LICHT;
export class Flaeche {
  canvas = document.createElement('canvas'); private gl: WebGL2RenderingContext; private p = new Map<string, WebGLProgram>(); private jetzt: WebGLProgram | null = null; private tex: WebGLTexture[] = [];
  constructor(quality: number) {
    this.canvas.width = Math.round(1920 * quality); this.canvas.height = Math.round(1080 * quality); const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false })!; if (!gl) return; gl.bindVertexArray(gl.createVertexArray());
    for (let i = 0; i < 2; i++) { const t = gl.createTexture()!; this.tex.push(t); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]] as const) gl.texParameteri(gl.TEXTURE_2D, k, w); }
  }
  /** Stellt Shader und Bilder bereit. Mit `sofort` werden die Bilder nicht verkleinert gebraucht, sie bleiben bis zum nächsten Ereignis liegen. */
  async nimm(id: LichtId, bilder: string[]): Promise<void> {
    const gl = this.gl; if (!gl) return; let p = this.p.get(id);
    if (!p) { p = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nout vec2 v; void main(){ v = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(v * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, KOPF + LICHT[id].replaceAll('DOCHT', 'vec2(972., 160.)') + FUSS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(`${id}: ${gl.getShaderInfoLog(h)}`); gl.attachShader(p, h); } gl.linkProgram(p); this.p.set(id, p); }
    const ims = await Promise.all(bilder.map(async b => { const i = new Image(); i.src = b; await i.decode(); return i; }));
    ims.forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]!); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); }); this.jetzt = p;
  }
  male(t: number, m: [number, number], z: [number, number], an: number, w: number, e: number): void {
    const gl = this.gl, p = this.jetzt; if (!gl || !p) return; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.useProgram(p); const u = (n: string): WebGLUniformLocation | null => gl.getUniformLocation(p, n);
    gl.uniform1i(u('A'), 0); gl.uniform1i(u('B'), 1); gl.uniform2f(u('m'), ...m); gl.uniform2f(u('z'), ...z); gl.uniform1f(u('t'), t); gl.uniform1f(u('an'), an); gl.uniform1f(u('w'), w); gl.uniform1f(u('e'), e); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Bilder aus der Grafikkarte nehmen, sobald das Ereignis vorbei ist. */
  leere(): void { const gl = this.gl; if (!gl) return; for (let k = 0; k < 2; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]!); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } this.jetzt = null; }
}
