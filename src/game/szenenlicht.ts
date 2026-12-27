/** Bewegte Flächen der Ereignisse: ein Bild und ein kurzer Shader je Ereignis. Ein gemeinsamer Zeichner, der nur läuft, solange ein Ereignis offen ist.
 *  Jeder Shader füllt `vec3 bild(vec2 p)`, p in Punkten von 1920 × 1080 mit dem Ursprung oben links.
 *  Zur Hand: m Maus, z Mitte der gewählten Antwort, an 0..1 wie sehr eine gewählt ist, w ihre Nummer (weich), t Sekunden, e Ergebnis (1 gut, -1 schlecht, 0 offen), s Sekunden seit der Entscheidung. */
const KOPF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A, B, C; uniform vec2 m, z, mw; uniform float t, an, w, e, s;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., k = .5; for(int i = 0; i < 5; i++){ s += k * ns(p); p = p * 2.03 + 17.1; k *= .5; } return s; }
vec3 hol(vec2 p){ return texture(A, p / vec2(1920., 1080.)).rgb; }
vec4 zwei(vec2 p){ return texture(B, p / vec2(1920., 1080.)); }
vec4 drei(vec2 p){ return texture(C, p / vec2(1920., 1080.)); }
float hell(vec3 c){ return dot(c, vec3(.3, .55, .15)); }
// Gemalte Figuren (Bild B, Farbe schon mit der Deckung verrechnet): q in Bildpunkten der Vorlage, G ihre Größe
vec2 dr(vec2 q, vec2 c, float a){ q -= c; float x = sin(a), y = cos(a); return vec2(y * q.x + x * q.y, y * q.y - x * q.x) + c; }
vec4 mal(vec2 q, vec2 G){ return q.x < 1. || q.y < 1. || q.x > G.x - 1. || q.y > G.y - 1. ? vec4(0.) : texture(B, q / G); }
/** Das gemalte Auge bei E schaut nach M: verschiebt nur, was darin liegt */
vec2 blk(vec2 q, vec2 E, vec2 r, vec2 M, float k){ vec2 d = (q - E) / r; return q - clamp((M - E) / 500., -1., 1.) * k * smoothstep(1., .25, dot(d, d)); }
/** Lid in der Farbe f, zu 0..1 */
vec4 lid(vec4 c, vec2 q, vec2 E, vec2 r, float zu, vec3 f){ vec2 d = (q - E) / r; if(zu < .02 || dot(d, d) > 1.) return c; float y = d.y + d.x * d.x * .25, u = -1. + 1.75 * zu; vec3 h = f * (.75 + .35 * smoothstep(-1., u, y)); h *= 1. - .8 * exp(-abs(y - u) * 9.); c.rgb = mix(c.rgb, h * c.a, smoothstep(u + .06, u - .06, y) * smoothstep(1., .8, dot(d, d))); return c; }
float blz(float d, float ab){ float u = mod(t + ab, d); return u < .26 ? 1. - abs(u / .13 - 1.) : 0.; }
/** Stoff im Wind: Wellen wandern hindurch, mal in Böen, mal fast still */
float wehe(vec2 q, float v){ float b = .45 + .95 * ns(vec2(t * .4, q.y * .0012)), f = q.y * .010 + q.x * .006 - t * v + 1.6 * ns(vec2(q.y * .004 - t * v * .3, 2.)); return b * (sin(f) + .45 * sin(f * 1.9 + 2.)); }
// Lebendige Bewegung. Nie eine ganze Figur um einen Punkt drehen: Der Körper biegt sich, oben kommt später als unten, Köpfe wenden sich im Raum
/** Sucht sich alle d Sekunden eine neue Lage (-1..1), geht hin, schwingt leicht über und bleibt. x ist die Zeit, n unterscheidet */
float hin(float x, float d, float n){ float u = x / d + n * .37, i = floor(u), f = (u - i) * d; return mix(h1(vec2(i - 1., n)), h1(vec2(i, n)), 1. - exp(-4. * f) * (cos(5. * f) + .8 * sin(5. * f))) * 2. - 1.; }
/** Atemzug 0..1: zügig ein, langsam aus, Pause */
float atem(float x, float d){ float u = fract(x / d); return smoothstep(0., .34, u) * (1. - smoothstep(.40, .92, u)); }
/** Biegt alles über c nach rechts (a > 0) oder links, wie ein Rückgrat der Länge L */
vec2 bieg(vec2 q, vec2 c, float L, float a){ float h = max(0., (c.y - q.y) / L), k = min(h, 1.); return q - vec2(a * L * (h < 1. ? h * h * .5 : h - .5), a * (q.x - c.x) * k); }
/** Wendet einen Kopf (Mitte c, Halbmesser r): Die Mitte wandert um v, der Umriss bleibt fast stehen */
vec2 wende(vec2 q, vec2 c, vec2 r, vec2 v){ vec2 d = (q - c) / r; return q - v * smoothstep(0., 1., 1. - dot(d, d)); }
/** Weitet sich um c, etwa ein Brustkorb */
vec2 weite(vec2 q, vec2 c, vec2 r, float k){ vec2 d = (q - c) / r; return c + (q - c) * (1. - k * exp(-dot(d, d))); }
/** Zieht eine Stelle um v mit, weich bis r */
vec2 zieh(vec2 q, vec2 c, vec2 r, vec2 v){ vec2 d = (q - c) / r; return q - v * exp(-dot(d, d)); }
/** Gemalter Ort: rückt um bis zu k Punkte gegen die Maus, das gibt Tiefe */
vec2 tiefe(vec2 p, float k){ return vec2(960., 540.) + (p - vec2(960., 540.)) * (1. - k / 540.) + (mw - vec2(960., 540.)) / vec2(960., 540.) * k * .8; }
/** Warme Lichter im Bild flackern, jedes für sich */
vec3 glimm(vec3 c, vec2 p){ float wa = smoothstep(.30, .80, c.r) * smoothstep(.10, .34, c.r - c.b); return c * (1. + wa * (.95 * ns(p * .011 + t * vec2(1.3, 2.1)) - .38)); }
/** Gemalte Flamme um c züngelt: nur diese Stelle, die Spitze am meisten */
vec2 zuengel(vec2 u, vec2 c, vec2 r, float n){ vec2 d = (u - c) / r; float k = exp(-dot(d, d)) * smoothstep(1., -.8, d.y); return u + k * vec2((ns(vec2(t * 4.2, n + u.y * .02)) - .5) * r.x * .9, (ns(vec2(t * 6.1, n + 4.)) - .5) * r.y * .42); }
/** Nach schlechtem Ausgang wird es langsam dunkler */
vec3 truebe(vec3 c){ return e < 0. ? c * mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)) : c; }
`;
const FUSS = `
void main(){ vec2 p = vec2(v.x, 1. - v.y) * vec2(1920., 1080.); vec3 c = bild(p); c *= 1. + .30 * exp(-dot(p - m, p - m) / 90000.); // die Maus trägt ein wenig Licht
  o = vec4(c + (h1(v * 900. + fract(t)) - .5) / 160., 1.); }`;
export const LICHT = {
  // Hinterhalt: ein Wald aus Krallen im roten Nebel, die Zweige greifen langsam
  hinterhalt: `
vec3 bild(vec2 p){ float ob = smoothstep(760., 200., p.y); vec2 u = tiefe(p, 24.) + ob * vec2(6. * wehe(p * 1.1, .8), 4. * wehe(p.yx * 1.3, .9)); vec3 c = hol(u); c *= mix(1., .30, smoothstep(980., 200., p.x) * smoothstep(420., 180., p.y)); float a = fb(p * vec2(.0014, .0030) + vec2(-t * .05, 0.)), b = fb(p * vec2(.003, .0060) + vec2(t * .08, a * 2.)); c = mix(c, vec3(.46, .07, .04) * (.4 + 1.1 * b), (.12 + .5 * smoothstep(500., 1080., p.y)) * smoothstep(.35, .75, a)); return c * (.86 + .14 * sin(t * .9)); }`,
  // Hochzeit: Die Gäste an der Tafel nicken, tuscheln und sehen zu dir, die Kerzen flackern
  hochzeit: `
vec3 bild(vec2 p){ vec2 u = tiefe(p, 18.); GAESTE vec3 c = glimm(hol(u), p); c *= .92 + .12 * fb(p * .002 + t * .06); return truebe(c); }`,
  // Blick in den Schacht. Unter dem Wasser (B mit Münzen, C ohne) liegt jemand; geht es schief, kommt er herauf
  brunnen: `
const vec2 MI = vec2(960., 540.);
float hoehe(vec2 p){ vec2 d = p - m; float r = length(d), a = sin(r * .075 - t * 4.2) * exp(-r * .010) * .7; r = length(p - MI); a += sin(r * .05 - t * 1.8) * .16; if(s > 0.){ float R = s * 330.; a += 2.6 * sin((r - R) * .06) * exp(-abs(r - R) * .018) * exp(-s * .8); } a += 1.1 * an * step(1.5, w) * sin(r * .09 - t * 6.) * exp(-r * .006); return a + 1.2 * fb(p * .009 + vec2(t * .10, -t * .07)); }
vec3 bild(vec2 p){ // Wurzeln, Farn und die Schlange am Rand regen sich, die Münzen im Moos blinken
  vec2 u0 = p + smoothstep(400., 620., length(p - MI)) * vec2(5. * wehe(p * 1.5, .9), 4. * wehe(p.yx * 1.6, .8)); u0 = zieh(u0, vec2(690., 400.), vec2(90., 150.), vec2(16. * hin(t, 4.6, 3.) + 14. * an, 12. * sin(t * .8))); vec3 c = hol(u0); float r = length(p - MI), in_ = smoothstep(384., 372., r) * (1. - smoothstep(-.02, .03, c.g - c.b) * smoothstep(220., 270., r)); c = glimm(c, p); c += vec3(1., .85, .5) * pow(ns(p * .05 + t * vec2(.5, .9)), 6.) * smoothstep(.4, .8, c.r) * 1.4; c *= .80 + .16 * ns(vec2(t * 1.6, 3.)) * smoothstep(700., 380., r); c += vec3(.02, .16, .15) * exp(-abs(r - 392.) * .02) * (.5 + .5 * fb(p * .02 + t * .35)); if(e < 0.) c = mix(c, c * vec3(.42, .46, .50), smoothstep(0., 1.8, s) * .8);
  if(in_ > 0.){ float a = hoehe(p); vec2 g = vec2(hoehe(p + vec2(4., 0.)) - a, hoehe(p + vec2(0., 4.)) - a); float k = 1. + (e < 0. ? .20 * smoothstep(.3, 3.4, s) : 0.); vec2 u = (p + g * 26. - MI) / k + MI + vec2(9. * hin(t, 5., 1.), 8. * atem(t, 7.) - 10.), fe = u - vec2(960., 580.); float fern = smoothstep(110., 330., length(fe * vec2(1.25, .9))); // Haar und Gewand treiben, das Gesicht wendet sich nur träge
    u += fern * vec2(16. * wehe(u.yx * 1.4, 1.1), 13. * wehe(u * 1.3 + 90., .9)); u = wende(u, vec2(960., 575.), vec2(150., 230.), vec2(11. * hin(t - .4, 5., 1.) + 9. * clamp((m.x - 960.) / 700., -1., 1.), 5. * hin(t, 6., 4.)));
    vec3 wa = vec3(.004, .030, .036) + vec3(.01, .12, .12) * exp(-r * r / 60000.) * (.7 + .5 * fb(p * .008 - t * .08)); vec4 q = zwei(u); float ohne = e < 0. ? smoothstep(.5, 1.7, s) : e > 0. && abs(w - 1.) < .4 ? smoothstep(.2, .6, s) : 0.; q = mix(q, drei(u), ohne);
    wa = wa * (1. - q.a) + q.rgb * vec3(.80, 1.02, 1.0) * (e < 0. ? 1.25 : .82 + .25 * an); float n = 1. - abs(2. * fb(p * .011 + vec2(-t * .09, t * .11) + g * .6) - 1.); wa += vec3(.04, .16, .16) * pow(n, 14.) * .6; wa += vec3(.45, .70, .80) * smoothstep(.10, .5, -g.y * 1.4 - g.x) * .40;
    vec2 mo = p + g * 46. - vec2(1110., 372.); wa += vec3(.62, .74, .86) * smoothstep(40., 32., length(mo)) * .8 + vec3(.16, .22, .28) * exp(-length(mo) * .02); wa *= .35 + .65 * smoothstep(384., 250., r); if(e < 0.) wa *= mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)); c = mix(c, wa, in_); }
  return c; }`,
  // A das Kind unter seiner Flickendecke, es wacht nie auf. Himmel und Dorf stehen dahinter, alles atmet mit
  riesenkind: `
vec3 bild(vec2 p){ float at = atem(t, 8.4) * 2. - 1.;
  vec2 gp = tiefe(p, 20.); gp += smoothstep(440., 900., p.y) * vec2(0., -5. * (atem(t - .8, 8.4) * 2. - 1.)) * (.4 + .6 * sin(p.x * .004)); vec3 c = glimm(texture(B, gp / vec2(1920., 1080.)).rgb, p); // die Decke hebt und senkt sich mit ihm
  { float st = smoothstep(.45, .8, hell(c)) * smoothstep(520., 380., p.y) * smoothstep(110., 150., length(p - MOND)); c *= 1. + st * (1.2 * ns(p * .06 + t * vec2(.9, 1.4)) - .5); vec2 g = vec2(fract(t / 9.) * 9. - 5., 0.); vec2 a_ = vec2(1500. - 620. * g.x, 40. + 210. * g.x), d_ = p - a_; float w_ = dot(d_, normalize(vec2(620., -210.))), n_ = abs(dot(d_, normalize(vec2(210., 620.)))); c += vec3(.8, .85, 1.) * smoothstep(3.5, 0., n_) * smoothstep(260., 0., w_) * step(0., w_) * step(0., g.x) * smoothstep(1., .5, g.x); } // Sterne funkeln, ab und zu fällt einer
  // Kopf, Brust und Hand heben sich nacheinander, die Decke geht mit
  float a2 = atem(t - .5, 8.4) * 2. - 1., a3 = atem(t - .9, 8.4) * 2. - 1.; vec2 q = p; q = zieh(q, vec2(640., 380.), vec2(520., 330.), vec2(2., -5.) * at); q = zieh(q, vec2(800., 860.), vec2(420., 200.), vec2(1., -9.) * a2); q = zieh(q, vec2(1500., 760.), vec2(420., 200.), vec2(0., -6.) * a3); q = weite(q, vec2(720., 920.), vec2(330., 190.), .016 * a2);
  // Lippen und Nasenflügel gehen mit dem Atem, unter den Lidern träumt es, ab und zu zuckt ein Finger, die Locken wehen
  q = zieh(q, vec2(868., 556.), vec2(46., 26.), vec2(0., 3.5) * (atem(t - .2, 8.4) * 2. - 1.)); q = zieh(q, vec2(832., 470.), vec2(34., 24.), vec2(-1.5, -1.5) * at);
  { float tr = smoothstep(.35, .9, hin(t, 7.3, 3.)) * sin(t * 7.); q = zieh(q, vec2(682., 410.), vec2(44., 20.), vec2(2.4, .8) * tr); q = zieh(q, vec2(834., 364.), vec2(30., 16.), vec2(1.8, .6) * tr); }
  { float fz = pow(max(0., sin(t * .55 + 1.)), 24.); q = zieh(q, vec2(858., 765.), vec2(34., 40.), vec2(-3., -7.) * fz); q = zieh(q, vec2(900., 815.), vec2(30., 34.), vec2(-2., -6.) * pow(max(0., sin(t * .55 + .8)), 24.)); q = zieh(q, vec2(955., 838.), vec2(34., 30.), vec2(-2., -4.) * pow(max(0., sin(t * .55 + .6)), 24.)); }
  { float lo = max(smoothstep(330., 130., q.x), smoothstep(150., 60., q.y) * smoothstep(900., 760., q.x)) * smoothstep(700., 520., q.y); q += vec2(5. * wehe(q, .8), 3. * wehe(q.yx + 90., .7)) * lo; }
  vec4 k = texture(A, q / vec2(1920., 1080.)); vec3 f = k.rgb; float pu = .72 + .28 * at + .25 * (ns(vec2(t * 3., 4.)) - .5); if(w < .5) pu += an * .45;
  // Mondlicht von rechts oben, und was er in der Hand hält, glüht warm von unten gegen Finger, Hals und Kinn
  f *= mix(vec3(.80, .84, 1.02), vec3(1.10, 1.10, 1.12), smoothstep(250., 1150., p.x - .35 * p.y)); vec2 gd = p - vec2(905., 850.); f += (f * 1.9 + .02 * k.a) * vec3(1., .52, .18) * pu * exp(-dot(gd, gd * vec2(1., 1.5)) / 24000.); f += f * vec3(1., .55, .25) * pu * .35 * exp(-dot(gd, gd) / 90000.);
  if(e != 0.) f *= 1. + (e > 0. ? vec3(1., .6, .25) : vec3(-.3, -.35, -.3)) * (e > 0. ? .7 * exp(-s * 1.2) : smoothstep(0., 1.8, s)); c = c * (1. - k.a) + f; c *= mix(1., .38, smoothstep(760., 940., p.y)); return c; }`,
  // Suppe: der Löffel (Lage kommt aus derselben Rechnung wie in leben.ts) zieht sie im Kreis, hinter ihm läuft eine Welle
  suppe: `
const vec2 M = vec2(960., 730.);
vec2 dreh(vec2 p, float a){ float s_ = sin(a), c = cos(a); return vec2(c * p.x - s_ * p.y, s_ * p.x + c * p.y); }
float wog(vec2 p){ float a = t * 1.35; vec2 L = vec2(1010. + 150. * cos(a), 590. + 105. * sin(a)), d = p - L; float r = length(d); vec2 ri = vec2(-sin(a), .7 * cos(a)); float hin = dot(normalize(d + .01), normalize(ri)); float h = 1.6 * exp(-r / 120.) * (.4 - hin) + .9 * sin(r * .045 - t * 7.) * exp(-r * .006) * smoothstep(-.2, -.9, hin); if(s > 0.){ float q = length(p - M), R = s * 620.; h += 3. * sin((q - R) * .04) * exp(-abs(q - R) * .012) * exp(-s); } return h + 1.4 * fb(p * .007 + t * .12); }
vec3 bild(vec2 p){ vec2 d = (p - M) / vec2(1., .86); float r = length(d), in_ = smoothstep(815., 790., r); vec3 c = hol(p); if(in_ <= 0.) return c * (.85 + .2 * ns(vec2(t * 5., 1.)));
  float v1 = .75 * exp(-r / 460.) + .10, f = fract(t / 5.), f2 = fract(t / 5. + .5); float a = wog(p); vec2 g = vec2(wog(p + vec2(5., 0.)) - a, wog(p + vec2(0., 5.)) - a);
  vec3 u = hol(M + dreh(d + g * 40., -v1 * f * 1.9) * vec2(1., .86)), b = hol(M + dreh(d + g * 40., -v1 * f2 * 1.9) * vec2(1., .86)); vec3 k = mix(u, b, abs(f * 2. - 1.)); float ang = atan(d.y, d.x), sp = fb(vec2(ang * 2.2 + log(r + 40.) * 3.4 - t * .9, r * .006)); k *= .62 + .85 * sp; k *= .72 + .5 * smoothstep(0., 520., r);
  k += vec3(.60, .85, .30) * smoothstep(.10, .55, -g.y - g.x * .7) * .55; k *= 1. - .5 * smoothstep(.1, .6, g.y + g.x * .7); k += vec3(.20, .55, .06) * smoothstep(.62, .85, sp) * .28; float q = length((p - z) / vec2(300., 170.)); k += vec3(.16, .42, .05) * an * exp(-q * q) * .55; k += vec3(.30, .55, .10) * .10 * exp(-r / 260.) * (1. + sin(t * 1.7));
  if(e < 0.) k = mix(k, k * vec3(.50, .42, .55), .85 * smoothstep(0., 1.8, s)); if(e > 0.) k += vec3(.8, .6, .1) * exp(-s * 2.) * .5; return mix(c, k, in_); }`,
  // A Leder, B der Schuster (864 × 1008, rechts unten), C wie stark jeder Punkt mitgeht: R Nadelarm um den Ellbogen, G Kopf um den Nacken, B vordere Hand ums Gelenk
  schuster: `
const vec2 O = vec2(1056., 0.), G = vec2(864., 1080.);
vec2 um(vec2 p, vec2 c, float a){ p -= c; float s_ = sin(a), k = cos(a); return vec2(k * p.x + s_ * p.y, k * p.y - s_ * p.x) + c; }
float zug(float x){ float u = fract(x / 4.6); return smoothstep(.06, .46, u) * (1. - smoothstep(.60, .94, u)); }
vec2 weg(vec2 q, vec2 p){ vec3 g = texture(C, clamp(q / G, .002, .998)).rgb; float zur = clamp((m.y - 420.) / 900., -.5, .5), ruhe = e < 0. ? 1. - smoothstep(0., 1.4, s) : 1., za = mix(.35, zug(t - length(p - vec2(520., 958.)) / 2600.), ruhe), zb = mix(.35, zug(t - .22), ruhe); // die Hand kommt nach dem Unterarm
  vec2 r = p; r += g.r * (um(p, vec2(520., 958.), .125 * (za - .4)) - p); vec2 bl = vec2(13. * hin(t, 4.6, 3.) + 16. * clamp((m.x - 1400.) / 900., -1., 1.) * an, 9. * hin(t - .15, 4.6, 6.) + 20. * zur * an + (e < 0. ? 16. : e > 0. ? -8. : 0.) * smoothstep(.2, 1.8, s)); r += g.g * (wende(p, vec2(385., 290.), vec2(280., 290.), bl) - bl * .35 - p); r += g.b * (um(p, vec2(580., 740.), -.030 * zb) - vec2(0., 5. * zb) - p);
  float at = atem(t, 4.4); r.y += 6. * at * smoothstep(1000., 420., p.y); r = weite(r, vec2(560., 640.), vec2(260., 230.), .022 * at); return r; }
vec4 fig(vec2 p){ vec2 q = p - O, r = weg(q, q); r = weg(r, q); if(r.x < 0. || r.x > 864. || r.y < 0. || r.y > 1080.) return vec4(0.);
  vec4 c = texture(B, r / G); vec2 A_ = vec2(381., 271.), d = r - A_; float ov = d.x * d.x / 700. + d.y * d.y / 210., bl = fract(t / 5.3) * 5.3, zu = bl < .30 ? 1. - abs(bl / .15 - 1.) : 0.; if(e != 0.) zu = max(zu, .45 * smoothstep(.2, 1.5, s) * (1. - .0 * e));
  if(ov < 1.){ vec2 bk = clamp((m - O - A_) / 160., -1., 1.) * vec2(3.2, 1.6); c = mix(c, texture(B, (r - bk * smoothstep(1., .35, ov)) / G), 1.); float rand = -12. + 24. * zu - d.x * d.x * .010; if(zu > .02 && d.y < rand){ vec4 l = texture(B, vec2(r.x, 254. - (d.y + 14.) * .25) / G); c = mix(c, l * .92, smoothstep(1., .75, ov)); c.rgb *= 1. - .55 * exp(-abs(d.y - rand) * .8); } }
  return c; }
vec3 bild(vec2 p){ vec3 c = hol(p); float r = length((p - m) * vec2(1., 1.15)), fl = .88 + .18 * ns(vec2(t * 4.2, 1.)) + .05 * ns(vec2(t * 15., 5.)), da = e < 0. ? 1. - .42 * smoothstep(0., 1.8, s) : 1.; c = glimm(c, p) * (.74 + .5 * exp(-r * r / 260000.));
  // Die Lampe steht unten links von ihm, wie im Bild
  float la = length((p - vec2(1010., 1130.)) * vec2(1., .9)); c += (c * 2.2 + vec3(.10, .036, .010)) * exp(-la * la / 190000.) * fl; float sch = 0.; for(int i = 0; i < 8; i++){ float a = float(i) * .785; sch += texture(B, clamp((p - O - vec2(34., -26.) + vec2(cos(a), sin(a)) * 26.) / G, 0., 1.)).a; } c *= 1. - .085 * sch * step(O.x, p.x);
  vec4 f = fig(p); float warm = smoothstep(.02, .30, f.r - f.b); vec3 k = f.rgb * (.90 + .22 * (fl - .9) * 4. * warm); k *= mix(1., 1.16, an * warm); if(e > 0.) k += k * vec3(1., .6, .3) * .5 * exp(-s * 1.4) * warm; k *= .78 + .30 * exp(-la / 900.); c = c * (1. - f.a) + k; return c * da; }`,
  // Der Ritter ohne Kopf: Gewitter hinter dem Torbogen, aus dem Kragen schlägt blaues Feuer. Es wächst mit der Wahl
  ritter: `
vec3 bild(vec2 p){ float q = fract(t / 9.) * 9., bl = exp(-abs(q - 4.) * 6.) * (.5 + .5 * ns(vec2(t * 26., 0.))) + .8 * exp(-abs(q - 4.5) * 11.); if(e > 0.) bl += .5 * exp(-abs(s - .7) * 3.); float a = fb(p * vec2(.0012, .0024) + vec2(t * .03, 0.)), b = fb(p * vec2(.0026, .0050) + vec2(t * .06, a * 2.2)), wo = smoothstep(.30, .80, a * .55 + b * .5);
  vec2 gp = tiefe(p, 18.); vec3 c = hol(gp); float hi = smoothstep(.10, .42, hell(c)) * smoothstep(760., 420., p.y); c *= .86 + .30 * wo * smoothstep(800., 300., p.y); c += vec3(.42, .56, .85) * bl * (.10 + .55 * hi * wo); vec4 h = vec4(c, 1.); // Schwertfeld vor der Ruine, der Himmel zieht
  float an1 = an * (e == 0. ? 1. : 0.), kraft = 1. + .55 * an1 + (e != 0. ? (e > 0. ? .9 : -.35) * exp(-s * .6) : 0.); float at = atem(t, 4.8), beug = .020 * hin(t - .25, 5.2, 2.) - .040 * an1 - (e > 0. ? .07 : e < 0. ? -.03 : 0.) * smoothstep(.1, 1.2, s); vec2 k = vec2(1330. + 329. * beug, 262. - 8. * at); float fl = .8 + .2 * ns(vec2(t * 9., 3.)); vec3 fb_ = e < 0. ? mix(vec3(.16, .42, 1.), vec3(.10, .20, .42), smoothstep(0., 1.8, s)) : vec3(.16, .42, 1.);
  float L = length((p - k + vec2(0., 60.)) * vec2(1., .9)); c = h.rgb * (.82 + .7 * bl) + h.rgb * mix(vec3(.6), fb_, .75) * 1.5 * fl * kraft * exp(-L / 330.);
  // Der gemalte Ritter: Er atmet schwer, der Umhang weht, zur Antwort beugt er sich ein wenig vor
  { const vec2 G = vec2(816., 1088.); vec2 q = (p - vec2(997., 34.)) / .974; float hh = clamp((1000. - q.y) / 900., 0., 1.), tief = smoothstep(330., 900., q.y) * smoothstep(1060., 940., q.y), stoff = smoothstep(125., 60., q.x) * smoothstep(560., 700., q.y) + smoothstep(590., 660., q.x) * smoothstep(560., 700., q.y) + .8 * exp(-pow((q.x - 432.) / 42., 2.)) * smoothstep(420., 800., q.y);
    // Er verlagert das Gewicht vom Standbein her, die Schultern folgen, die Schulterplatten setzen sich zuletzt
    q = bieg(q, vec2(300., 1000.), 900., mix(.020 * hin(t, 5.2, 2.) - .040 * an1 - (e > 0. ? .07 : e < 0. ? -.03 : 0.) * smoothstep(.1, 1.2, s), beug, hh)); q.y += 8. * at * smoothstep(640., 280., q.y); q = weite(q, vec2(310., 420.), vec2(150., 160.), .035 * at);
    { float nach = atem(t - .35, 4.8) - at * .4; q = zieh(q, vec2(110., 165.), vec2(130., 110.), vec2(-3., -7.) * nach); q = zieh(q, vec2(545., 150.), vec2(120., 110.), vec2(3., -7.) * nach); }
    q += vec2(17. * wehe(q, 1.9) + 5. * bl, 6. * wehe(q.yx + 200., 1.5)) * stoff * tief;
    vec4 f = mal(q, G); float o = length((p - k) * vec2(1., .8)), rand = clamp((mal(q + vec2(5., 7.), G).a - mal(q - vec2(5., 7.), G).a), 0., 1.); vec3 g = f.rgb * (.34 + .9 * bl) + f.rgb * mix(vec3(.6), fb_, .5) * 1.35 * fl * kraft * exp(-o / 300.); g += fb_ * f.a * rand * .4 * fl * kraft * exp(-o / 500.); g *= (.52 + 1.25 * hell(f.rgb)) * (1. - .45 * smoothstep(800., 1080., p.y)); c = c * (1. - f.a) + g; }
  float y = (k.y + 16. - p.y) / (185. * kraft), x = (p.x - k.x - 34. * sin(t * 1.3 + y * 2.) * max(y, 0.) * .7) / (78. * mix(1., kraft, .45)); float n = fb(vec2(x * 1.7, y * 1.6 - t * 1.9) + 5.), form = pow(max(1. - abs(x + (n - .5) * 1.5 * max(y, 0.)) / max(1.05 - .62 * y, .02), 0.), .8) * smoothstep(-.10, .10, y) * smoothstep(1.35, .2, y + (n - .5) * 1.1); float hz = smoothstep(.12, .85, form * (.5 + n * 1.1));
  c += (fb_ * 1.6 * hz + vec3(.75, .88, 1.) * pow(hz, 3.) * (1.15 - .5 * y)) * step(-.1, y) * vec3(1.); c += fb_ * fl * kraft * (.22 * exp(-L / 130.) + .07 * exp(-L / 460.)); return c; }`,
  // Mondfenster an der Wand: Wolken ziehen vorbei
  wiege: `
vec3 bild(vec2 p){ vec3 c = hol(vec2(min(p.x + 230., 1900.), p.y)) * smoothstep(1910., 1560., p.x); float k = smoothstep(.25, .7, fb(vec2(p.x * .0011 - t * .035, p.y * .0014))); c *= .95 + .75 * k; float x = abs(p.x - z.x) / 250.; c *= 1. - an * .45 * (1. - exp(-x * x * x * x)); c += c * an * .45 * exp(-x * x * x * x); 
  // Die gemalte Amme wiegt sich mit der Wiege, ihr leeres Gesicht wendet sich dir zu. Trifft man den Ton nicht, tritt sie ins Dunkel zurück
  const vec2 G = vec2(832., 1088.); float weg = e < 0. ? smoothstep(.4, 3.2, s) : 0., hh = clamp((1070. - p.y) / 1000., 0., 1.), wi = sin(1.85 * (t - .42 * hh) - .6); vec2 q = (p - vec2(1236. + 80. * weg, 16.)) / (.985 - .06 * weg); q = bieg(q, vec2(560., 1130.), 900., .042 * wi - .025 * an); q.y += 5. * atem(t, 3.4 * 1.0) * smoothstep(1000., 600., q.y) - 4. * wi * wi * hh; // sie wiegt aus der Hüfte, der Kopf kommt nach
  vec2 bl = vec2(15. * hin(t, 5.5, 3.) - 26. * clamp((960. - m.x) / 960., -.4, 1.), 12. * hin(t - .2, 5.5, 8.) + 14. * clamp((m.y - 540.) / 540., -1., 1.) + (e > 0. ? 26. * smoothstep(.2, 1.6, s) : 0.) - 30. * weg); q += bl * .4 * smoothstep(700., 500., q.y); q = wende(q, vec2(300., 370.), vec2(260., 330.), bl);
  q += vec2(10., 6.) * (hin(t - .5, 5.5, 3.) - hin(t, 5.5, 3.)) * smoothstep(520., 760., q.x) * smoothstep(520., 380., q.y); q.x += 5. * wehe(q, 1.2) * smoothstep(560., 740., q.x) * smoothstep(400., 300., q.y); q += vec2(9., 5.) * wehe(q, 1.4) * smoothstep(560., 900., q.x) * smoothstep(440., 560., q.y) * smoothstep(960., 760., q.y); vec4 f = mal(q, G);
  float mo = .80 + .30 * k; vec3 h = f.rgb * vec3(.80, .92, 1.12) * mo; float ge = exp(-pow(length((q - vec2(290., 390.)) / vec2(170., 230.)), 2.)); h *= .72 + .42 * ge; if(e > 0.) h += f.rgb * vec3(1., .72, .42) * .55 * exp(-s * .5) * ge; c = c * (1. - f.a) + h * (1. - .93 * weg); return c; }`,
  // Totenkarren: Er rumpelt durch Nebel, der von hinten leuchtet
  karren: `
float holper(float x){ return 5. * abs(sin(x * 3.1)) * ns(vec2(x * 1.6, 2.)); }
vec3 bild(vec2 p){ float ho = holper(t) + (e != 0. ? 6. * exp(-s * 3.) * sin(s * 12.) : 0.); vec2 P = p + vec2(2. * sin(t * 1.55), ho); float a = fb(p * vec2(.0012, .0030) + vec2(-t * .05, 0.)), b = fb(p * vec2(.0026, .0060) + vec2(-t * .10, a * 2.)); float M = length((p - vec2(690., 470.)) * vec2(.85, 1.));
  vec3 fa = e < 0. ? mix(vec3(.34, .46, .36), vec3(.20, .24, .20), smoothstep(0., 1.8, s)) : vec3(.34, .46, .36); vec2 gp = tiefe(p, 18.) + vec2(1.5 * sin(t * .8), 0.) + smoothstep(700., 200., p.y) * vec2(2.5 * wehe(p * 1.3, 1.2), 0.); vec3 c = glimm(texture(C, gp / vec2(1920., 1080.)).rgb, p) * (e < 0. ? mix(1., .6, smoothstep(0., 1.8, s)) : 1.); c = mix(c, fa * .55 * (.5 + a), (.10 + .55 * smoothstep(420., 900., p.y)) * smoothstep(.35, .8, a)); c *= 1. + .25 * exp(-M / 330.) * a; vec4 h = texture(A, P / vec2(1920., 1080.)); h.rgb /= max(h.a, .01); float fl = .85 + .15 * ns(vec2(t * 7., 1.)), l1 = exp(-length(p - vec2(334., 627.)) / 230.) + exp(-length(p - vec2(905., 627.)) / 230.);
  // Der gemalte Kutscher sitzt hinter dem Brett, sein Mantel weht im Fahrtwind
  { const vec2 G = vec2(840., 861.3); vec2 q = (P - vec2(338., 100.)) / .72; float hh = clamp((820. - q.y) / 600., 0., 1.), ge = holper(t - .16 * hh) - holper(t); q.y += ge * 1.6 * hh; // jeder Stoß läuft von unten durch ihn hindurch
    q = bieg(q, vec2(430., 820.), 600., .045 * sin(1.55 * (t - .5 * hh) + .6) + .03 * hin(t - .3 * hh, 4.2, 5.) + .04 * an + (e > 0. ? .09 : 0.) * smoothstep(0., 1., s)); q.y += 6. * atem(t, 4.1) * smoothstep(760., 380., q.y); q = weite(q, vec2(430., 520.), vec2(150., 170.), .035 * atem(t, 4.1));
    q = zieh(q, vec2(240., 420.), vec2(120., 260.), vec2(5. * hin(t - .1, 3.1, 7.), -9. * hin(t, 3.6, 4.) - 14. * an)); q = zieh(q, vec2(249., 260.), vec2(110., 170.), vec2(9. * sin(2.6 * t - .9) * (.4 + .6 * ns(vec2(t * .5, 6.))), 0.)); // Laternenarm hebt sich, die Laterne pendelt nach
    { float fl_ = smoothstep(560., 720., q.x) * smoothstep(380., 560., q.y) + smoothstep(520., 800., q.y) * smoothstep(150., 280., abs(q.x - 430.)); q += vec2(11. * wehe(q, 2.6), 8. * wehe(q.yx + 60., 2.9)) * min(fl_, 1.); } vec4 f = mal(q, G) * smoothstep(694., 688., P.y);
    float li = exp(-length(q - vec2(249., 314.)) / 260.) * fl; vec3 k = f.rgb * (.62 + .25 * an) + f.rgb * vec3(1.2, .66, .26) * li * 1.2; if(e < 0.) k *= 1. - .35 * smoothstep(0., 1.8, s); c = c * (1. - f.a) + k; c += vec3(1., .52, .16) * li * (.10 + .10 * an) * smoothstep(720., 640., p.y); }
  c = mix(c, h.rgb * (1. + .6 * an + vec3(1.1, .60, .24) * l1 * fl * .75), h.a); c += vec3(1., .46, .14) * l1 * fl * (.20 + .12 * an); c = mix(c, fa * .30 * (.5 + a), smoothstep(700., 1080., p.y + 260. * (b - .5)) * .62 * (.4 + b)); return c; }`,  // Eine Flamme, sonst nichts. Sie neigt sich zur Antwort
  kerze: `
// Zwei uralte Hände (B links, C rechts) halten sich schützend um die Flamme. Jeder Finger krümmt sich für sich, die Welle läuft vom kleinen Finger zum Daumen
vec2 fin(vec2 q, vec2 ba, vec2 sp, float c){ vec2 ax = sp - ba; float L = length(ax); ax /= L; vec2 d = q - ba, no = vec2(-ax.y, ax.x); float u = clamp(dot(d, ax) / L, 0., 1.2), k = smoothstep(62., 26., abs(dot(d, no))) * u * u; return -k * c * (no * 62. - ax * L * .13 * sign(c)); }
vec4 hand(vec2 p, float n, float zu, float sink){ vec2 q = n < 1. ? p : vec2(1920. - p.x, p.y); q = (q - vec2(305., -120. + sink)) / .84; float at = atem(t - n * .35, 6.5), h = clamp((1000. - q.y) / 750., 0., 1.);
  q = bieg(q, vec2(300., 1000.), 760., .05 * zu + .018 * hin(t - .3 * h, 5.5, 3. + n)); q.y += 9. * at * h; vec2 r = vec2(0.); float w = t - n * .7;
  r += fin(q, vec2(112., 614.), vec2(135., 421.), zu + .30 * hin(w, 2.9, 4.)); r += fin(q, vec2(174., 632.), vec2(247., 325.), zu + .26 * hin(w - .16, 2.9, 4.)); r += fin(q, vec2(253., 667.), vec2(340., 272.), zu + .24 * hin(w - .32, 2.9, 4.)); r += fin(q, vec2(384., 676.), vec2(437., 307.), zu * 1.1 + .26 * hin(w - .48, 2.9, 4.)); r -= fin(q, vec2(472., 842.), vec2(770., 711.), zu * .7 + .20 * hin(w - .7, 3.7, 9.)); q += r;
  return n < 1. ? mal(q, vec2(832., 1088.)) : q.x < 1. || q.y < 1. || q.x > 831. || q.y > 1087. ? vec4(0.) : texture(C, vec2(832. - q.x, q.y) / vec2(832., 1088.)); }
vec3 bild(vec2 p){ float aus = an * (1. - step(.5, abs(w))), kl = mix(1., .42, aus), fl = .9 + .1 * ns(vec2(t * 7., 2.)) + .05 * sin(t * 23.); if(e != 0. && w > -.5 && w < .5) { kl = 0.; }
  // Will man sie ausblasen, schließen sie sich enger; wärmt man sich, öffnen sie sich. Ist sie aus, sinken sie zurück ins Dunkel
  float wa = clamp(w, 0., 2.), zu = .10 + .55 * an * (1. - step(.5, wa)) - .30 * an * step(1.5, wa) + .08 * ns(vec2(t * 5., 7.)), weg = e != 0. && w < .5 ? smoothstep(.8, 4.2, s) : 0.; if(e != 0.) zu = w < .5 ? .7 * (1. - weg) : -.35 * smoothstep(0., 1.6, s); vec4 da = hand(p, p.x < 962. ? 0. : 1., zu, 260. * weg * weg);
  { float dl = length((p - vec2(966., 120.)) * vec2(1., .85)); da.rgb *= (.08 + 2.3 * exp(-dl / 400.)) * fl * mix(.26 * (1. - .8 * weg), 1., kl) * mix(vec3(.6, .7, 1.), vec3(1.05, .92, .78), kl); } vec3 c = texture(A, mix(tiefe(p, 14.), p, clamp(smoothstep(250., 90., abs(p.x - 962.)) + smoothstep(480., 560., p.y), 0., 1.)) / vec2(1920., 1080.)).rgb; { float gl = smoothstep(.12, .4, c.r - c.b) * smoothstep(660., 560., p.y); c *= 1. + gl * (.75 * fb(vec2(p.x * .006, p.y * .004 + t * .35)) - .28); } /* hinten brennt es, das Licht steigt */ float boden = smoothstep(600., 850., p.y); float vx = abs(p.x - 962.), vorn = smoothstep(108., 100., vx) * smoothstep(0., 6., p.y - 172. - 34. * smoothstep(66., 104., vx)); vorn = max(vorn, smoothstep(9., 5., abs(p.x - 964. - .05 * (p.y - 180.))) * step(160., p.y) * step(p.y, 200.)); c *= fl * mix(.16, 1., kl) * mix(1., mix(.80, 1., smoothstep(420., 700., p.y)), 1. - vorn); c = mix(c, c * (1. - da.a) + da.rgb, (1. - boden) * (1. - vorn)); vec2 q = p - DOCHT; float n = clamp((z.x - 960.) / 700., -1., 1.) * an * .55 + .10 * sin(t * 1.3) + .05 * sin(t * 4.1), H = 190. * kl * (.94 + .1 * ns(vec2(t * 5., 7.)));
  float u = -q.y / max(H, 1.); float bx = q.x - (n * 130. * u * u + 9. * u * sin(t * 6. - u * 5.)) ; float br = 27. * kl * pow(clamp(1. - u, 0., 1.), .62) * smoothstep(-.12, .22, u) * 1.25; float d = abs(bx) / max(br, .01); float f = step(-.12, u) * step(u, 1.) * smoothstep(1.05, .35, d);
  vec3 fa_ = mix(vec3(1., .42, .06), vec3(1., .88, .55), smoothstep(.95, .1, d) * smoothstep(1., .35, u)); fa_ = mix(vec3(.10, .22, .9) * .7, fa_, smoothstep(-.05, .30, u)); c = mix(c, fa_ * 1.15, f * step(.01, kl));
  float r = length((p - DOCHT + vec2(-n * 40., 90.))); c += vec3(1., .46, .13) * fl * kl * (.30 * exp(-r / 150.) + .085 * exp(-r / 520.)); if(e < 0.) c *= mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)); return c; }`,
  // Vier Schatten vor leuchtendem Nebel, je ein Feld von 480 Punkten. q und alle Orte in Punkten der Vorlage (768 × 1024). Ihre Ränder sind Rauch, ein Gesicht hat keiner
  markt: `
float feld(vec2 p){ return clamp(floor(p.x / 480.), 0., 3.); }
vec2 leb(vec2 q, float i, float na){ // na 0..1: seine Antwort ist gemeint
  float at = atem(t + i * 1.7, 4.6 + i * .5), v = 1. + .6 * na; q += 5. * (vec2(fb(q * .012 + vec2(3. * i, -t * .55)), fb(q * .012 + vec2(-t * .3, 9. + i))) - .48); q.x += 12. * wehe(q, 1.3) * smoothstep(860., 1010., q.y);
  if(i < .5){ // Der Lange beugt sich über das Verhüllte, seine Finger streichen darüber, ohne es zu berühren
    float h = clamp((1000. - q.y) / 800., 0., 1.); q = bieg(q, vec2(540., 1000.), 800., -.05 * na + .030 * hin(t - .5 * h, 4.8, 2.)); q.y += (6. * at - 14. * na) * smoothstep(760., 300., q.y);
    q = zieh(q, vec2(270., 590.), vec2(120., 62.), vec2(24. * sin(t * .95) , 11. * sin(t * 1.9 + .7)) * v); q = zieh(q, vec2(350., 690.), vec2(100., 60.), vec2(18. * sin(t * .95 - .9), 9. * sin(t * 1.9 - .6))); q = zieh(q, vec2(400., 215.), vec2(260., 80.), vec2(0., 7. * hin(t - .45, 4.8, 2.)));
    q = weite(q, vec2(275., 730.), vec2(100., 90.), .05 * pow(max(0., sin(t * 2.4)), 6.) * v);
  } else if(i < 1.5){ // Der Schneider: Die Schere geht langsam auf und schnappt zu, die Schatten an der Leine zappeln
    float u = mod(t, 6.5), auf = smoothstep(0., 3.6, u) * (1. - smoothstep(4.2, 4.42, u)); if(na > .02) auf = mix(auf, 1., na); if(e > 0. && w > .5 && w < 1.5) auf = 1. - smoothstep(.35, .55, s); float dx = q.x - 390., so = smoothstep(40., 115., abs(dx)) * smoothstep(260., 175., abs(dx)) * smoothstep(850., 700., q.y); q.x -= sign(dx) * so * mix(-34., 14., auf) * clamp(abs(q.y - 605.) / 300., 0., 1.);
    float h = clamp((980. - q.y) / 900., 0., 1.); q -= vec2(14. * hin(t - .4 * h, 5.1, 7.) * h * h, -5. * at * h) * smoothstep(240., 150., abs(q.x - 390.)); q.x -= 9. * hin(t - .5, 5.1, 7.) * smoothstep(230., 90., q.y) * smoothstep(130., 80., abs(q.x - 400.));
    float se = q.x < 384. ? 0. : 1., le = smoothstep(196., 150., q.x) + smoothstep(585., 630., q.x), H = clamp((q.y - 150.) / 420., 0., 1.); q.x -= le * (30. + 34. * na) * H * H * (sin(1.5 * (t - .45 * H) + se * 2.) * .7 + .5 * wehe(q, 2.)); q.y += le * H * 10. * abs(sin(t * 3.1 + se)) * na;
  } else if(i < 2.5){ // Der Dicke mit den sechs Armen: Jede Hand lebt für sich, die Ware pendelt nach
    q = weite(q, vec2(384., 720.), vec2(270., 280.), .055 * at); q = zieh(q, vec2(384., 390.), vec2(120., 120.), vec2(12. * hin(t, 3.9, 5.), -9. * at));
    for(int k = 0; k < 6; k++){ float f = float(k), l = k < 3 ? 0. : 1., z = f - 3. * l; vec2 c = vec2(z < .5 ? 95. : z < 1.5 ? 195. : 100., z < .5 ? 430. : z < 1.5 ? 420. : 640.); if(l > .5) c.x = 768. - c.x; vec2 m1 = vec2(15. * hin(t, 2.6 + .3 * f, f), 24. * hin(t + f, 3.1 + .2 * z, f + 9.)) * v, m2 = vec2(16. * hin(t - .28, 2.6 + .3 * f, f), 24. * hin(t + f - .06, 3.1 + .2 * z, f + 9.)) * v; q = zieh(q, c, vec2(75., 62.), m1); q = zieh(q, c + vec2(-8., z < .5 ? -105. : 110.), vec2(62., 80.), z > .5 && z < 1.5 ? vec2(0.) : m2); }
  } else { // Der Krämer trägt einen leuchtenden Käfig, er schnuppert und tastet mit dem Stock
    float ga = .5 * sin(t * 1.25) + .5 * hin(t, 3.7, 3.); q.x -= 9. * ga * smoothstep(980., 600., q.y); q.y += 7. * abs(sin(t * 1.25)) * smoothstep(990., 700., q.y); { float H = clamp((q.y - 110.) / 440., 0., 1.); q.x -= (30. + 20. * na) * H * (sin(1.25 * (t - .25 * H) - .7) * .6 + .5 * hin(t - .3, 3.7, 3.)) * smoothstep(420., 470., q.x) * smoothstep(745., 700., q.x) * smoothstep(640., 550., q.y); } // der Käfig pendelt nach
    q = zieh(q, vec2(270., 520.), vec2(170., 120.), vec2(-14. * na + 13. * hin(t, 2.8, 6.), 16. * hin(t - .1, 2.8, 8.) + 3. * sin(t * 15.) * smoothstep(.5, .9, hin(t, 3.1, 12.)))); q = zieh(q, vec2(180., 730.), vec2(80., 70.), vec2(6., -14.) * max(0., sin(t * 1.25)));
  } return q; }
vec3 hau(vec2 p, float i, float na){ vec2 q = leb(vec2((p.x - i * 480. - 240.) / .664 + 384., (p.y - 60.) / .664), i, na); vec2 r = vec2(clamp((q.x - 384.) * .664 + 240., 3., 477.) + i * 480., clamp(q.y * .664 + 60., 62., 738.)); return hol(r); }
vec3 bild(vec2 p){ float i = feld(p), x = p.x - i * 480. - 240., na = an * smoothstep(.6, .1, abs(w - i)); vec3 c; float unten = smoothstep(690., 742., p.y);
  if(p.y < 742.) c = hau(p, i, na); else c = vec3(0.);
  if(unten > 0.){ vec2 k = p; k.x += 9. * sin(p.y * .10 + t * 1.7) + 6. * sin(p.y * .23 - t * 2.3); float d = p.y - 730.; vec3 sp = hau(vec2(clamp(k.x, i * 480. + 6., i * 480. + 474.), 726. - d * 1.3), i, na); vec3 pf = hol(p); c = mix(c, pf * .45 + (sp * .5 + .5 * sp * hell(pf) * 3.) * exp(-d / 150.), unten); }
  float hl = smoothstep(.45, .9, max(c.r, max(c.g, c.b))); c *= .74 + .62 * fb(p * vec2(.0042, .0055) + vec2(t * .05 + i * 7., t * .06)); c *= 1. + hl * (.30 * ns(p * .021 + vec2(t * .9, -t * .7)) + .15 * sin(t * 1.7 + i * 2.)); // jede Flasche, jede Münze glimmt für sich
  c *= smoothstep(240., 210., abs(x)) * .97 + .03; c *= smoothstep(20., 210., p.y); float da = e < 0. ? mix(1., .30, smoothstep(.2, 2., s)) : 1.; c *= mix(1., na > .02 ? 1.08 : .50, an) * da; return c; }`,
  // Nachthimmel hinter dem Galgen
  galgen: `
// A Galgenbaum im Schnee bei Tagesanbruch, die Zweige gehen im Wind
vec3 bild(vec2 p){ float bl = 0., oben = smoothstep(640., 120., p.y); vec2 u = tiefe(p, 16.) + oben * vec2(4. * wehe(p * 1.2, 1.1), 2. * wehe(p.yx * 1.4, 1.3)); vec3 c = glimm(hol(u), p); float ho = fb(p * vec2(.0016, .0040) + vec2(t * .03, 0.)); c = mix(c, vec3(.62, .60, .72), .34 * exp(-pow((p.y - 650.) / 120., 2.)) * ho); c *= .92 + .10 * fb(p * .0015 + t * .04); { vec2 d = (p - vec2(430., 930.)) / vec2(560., 125.); c = mix(c, vec3(.60, .69, .80), .82 * exp(-dot(d, d) * dot(d, d))); } // glatter Schnee unter der Schrift
  // Der gemalte Rabe: Kopf und Hut drehen sich im Hals. Gutes Ende: tiefe Verbeugung. Schlechtes: Er sieht weg
  { const vec2 G = vec2(832., 1088.), E = vec2(333., 358.); float u = mod(t, 9.), v = e > 0. ? smoothstep(.1, 1.2, s) * (1. - .5 * smoothstep(2.4, 3.8, s)) : .55 * smoothstep(5., 5.7, u) * (1. - smoothstep(6.7, 7.6, u)), ab = e < 0. ? smoothstep(.2, 1.8, s) : 0.;
    vec2 q = (p - vec2(1235., 16.)) / .99; float hh = clamp((1080. - q.y) / 900., 0., 1.), vv = e > 0. ? smoothstep(.1 + .35 * hh, 1.2 + .35 * hh, s) * (1. - .5 * smoothstep(2.4, 3.8, s)) : .55 * smoothstep(5. + .3 * hh, 5.7 + .3 * hh, u) * (1. - smoothstep(6.7, 7.6, u));
    // Verbeugung aus der Brust, der Kopf zieht nach. Sonst ruckt er wie ein Vogel: schnell hin, dann ganz still
    q = bieg(q, vec2(560., 1080.), 620., -.17 * vv + .04 * ab + .012 * hin(t - .3 * hh, 4., 9.)); float at = atem(t, 3.6); q = weite(q, vec2(420., 760.), vec2(210., 190.), .030 * at + .025 * vv); q.y += 5. * at * smoothstep(900., 560., q.y);
    { float r1 = t * .62, i = floor(r1), f = smoothstep(0., .10, r1 - i), a1 = mix(h1(vec2(i - 1., 3.)), h1(vec2(i, 3.)), f) * 2. - 1., a2 = mix(h1(vec2(i - 1., 8.)), h1(vec2(i, 8.)), f) * 2. - 1., kopf = smoothstep(640., 500., q.y + .28 * (q.x - 300.)); vec2 bl = (vec2(26. * a1, 12. * a2) + vec2(-22., clamp((m.y - 540.) / 40., -12., 12.)) * an) * (1. - .8 * v) + vec2(50. * ab, 16. * ab + 20. * v);
      q -= bl * .5 * kopf; q = dr(q, vec2(420., 520.), kopf * (.05 * a2 * (1. - v) - .10 * vv)); q = wende(q, vec2(330., 340.), vec2(260., 190.), bl * .7); q.x -= 5. * (a1 - (mix(h1(vec2(i - 1., 3.)), h1(vec2(i, 3.)), smoothstep(.02, .30, r1 - i)) * 2. - 1.)) * smoothstep(280., 120., q.y); }
    q += vec2(3.5 * wehe(q * 1.6, 2.2), 2.5 * wehe(q.yx * 1.5, 1.8)) * smoothstep(560., 1000., q.y); q = zieh(q, vec2(620., 800.), vec2(150., 170.), vec2(5., -8.) * (hin(t, 6., 12.) * .5 + .5));
    vec2 au = blk(q, E, vec2(24., 22.), (m - p) + E, 5.); vec4 f = lid(mal(au, G), q, E, vec2(27., 25.), max(blz(4.7, 0.), .7 * ab), vec3(.07, .10, .19)); float la = exp(-length((p - vec2(244., 1010.)) * vec2(.35, 1.)) / 420.), ei = length(q - E);
    vec3 k = f.rgb * vec3(.98, .92, 1.02) + f.rgb * vec3(1., .55, .22) * la * .8; float ra = clamp(mal(q + vec2(7., 3.), G).a - mal(q - vec2(7., 3.), G).a, 0., 1.); k += vec3(.26, .15, .13) * smoothstep(.0, 1., ra) * f.a; k += f.a * vec3(1., .55, .08) * exp(-ei * ei / 900.) * (.10 + .30 * an) * (1. - ab); c = c * (1. - f.a) + k; }
  return c * (e < 0. ? mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)) : vec3(1.)); }`,
  // Stein im Regen, ab und zu ein fernes Wetterleuchten
  grab: `
float regen(vec2 p, float d, float v1, float s){ p.x += p.y * .16; p = vec2(p.x / d, (p.y - t * v1) / (d * 26.)); vec2 i = floor(p); p.y += h1(vec2(i.x, s)) * 9.; i = floor(p); vec2 f = fract(p); float k = h1(i + s); return step(.55, k) * smoothstep(.5, .0, abs(f.x - .5) * d * .55) * smoothstep(.0, .5, f.y) * smoothstep(1., .72, f.y); }
vec3 bild(vec2 p){ // Das Relief lebt: Die Flügel im Stein heben sich ganz langsam, die Leiber darin regen sich, mehr, je näher du ihm kommst
  vec2 re = (p - vec2(960., 560.)) / vec2(640., 420.); float in_ = smoothstep(1., .75, max(abs(re.x), abs(re.y))), nah = .5 + .9 * exp(-dot(p - m, p - m) / 70000.) + .5 * an; vec2 u = tiefe(p, 10.) + in_ * nah * 9. * (vec2(fb(p * .006 + vec2(t * .10, 3.)), fb(p * .006 + vec2(7., -t * .09))) - .48);
  { float fl = sin(t * .5) * nah; u = zieh(u, vec2(1480., 400.), vec2(130., 200.), vec2(5., -9.) * fl); u = zieh(u, vec2(420., 380.), vec2(120., 200.), vec2(-5., -9.) * fl); }
  u = zuengel(zuengel(zuengel(zuengel(zuengel(u, vec2(69., 890.), vec2(16., 40.), 1.), vec2(194., 905.), vec2(18., 46.), 2.), vec2(170., 815.), vec2(28., 40.), 3.), vec2(1186., 890.), vec2(18., 42.), 4.), vec2(1737., 668.), vec2(18., 60.), 5.); vec3 c = glimm(hol(u), p); { float gl = .85 + .3 * ns(vec2(t * 5., 2.)); c += vec3(.75, .36, .10) * gl * (.20 * exp(-length(p - vec2(150., 860.)) / 190.) + .13 * exp(-length(p - vec2(1186., 880.)) / 130.) + .12 * exp(-length(p - vec2(1737., 660.)) / 120.)); }
  float q = fract(t / 17.) * 17., b = exp(-abs(q - 9.) * 1.8) * .55 * (.7 + .3 * ns(vec2(t * 8., 0.))); c *= .92 + b; float y = (p.y - z.y) / 90., x = (p.x - 960.) / 560.; c += vec3(.55, .22, .05) * an * exp(-y * y - x * x * x * x) * (.25 + hell(c)) * .8;
  c += vec3(.55, .68, .85) * (.13 * regen(p, 9., 2300., 1.) + .10 * regen(p, 5., 1700., 7.) + .17 * regen(p, 17., 3000., 13.)) * (1. + b * 2.); if(e < 0.) c *= mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)); return c; }`,
  // Der Uhrmacher: das Werk dreht leben.ts, hier nur Licht. Nach der Wahl steht erst alles still, dann bricht es los
  uhrmacher: `
// Räder an der Wand laufen im Takt: nur die runde Stelle dreht sich, mit einem Ruck je Zahn
vec2 rad(vec2 p, vec2 c, float r, float v){ vec2 d = p - c; float x = t * 2., w = (floor(x) + smoothstep(0., .22, fract(x))) * v * (s > .5 ? 3. : 1.); return length(d) < r ? dr(p, c, w) : p; }
vec3 bild(vec2 p){ vec2 u0 = tiefe(p, 14.); u0 = rad(rad(rad(u0, vec2(1680., 530.), 62., .10), vec2(1701., 695.), 42., -.16), vec2(100., 32.), 60., .08); vec3 c = glimm(hol(u0), p) * (.98 + .16 * ns(vec2(t * 2., 1.))); { float st = exp(-pow((p.x - 1180. + .55 * p.y + 30. * sin(t * .2)) / 150., 2.)) + .8 * exp(-pow((p.x - 1010. + .62 * p.y - 20. * sin(t * .17)) / 90., 2.)); c += vec3(.20, .12, .045) * st * (.35 + .9 * fb(p * .006 + vec2(t * .04, -t * .03))) * smoothstep(1000., 100., p.y); } // Licht fällt schräg durch den Staub
  const vec2 G = vec2(853.3), L = vec2(424., 276.), R = vec2(502., 277.5), W = vec2(510., 668.); vec2 q = (p - vec2(478., -48.)) / 1.2; float kopf = smoothstep(470., 340., q.y) * smoothstep(340., 220., length(q - vec2(430., 250.)));
  // Er sieht auf die Uhr, dann zu dir: Der Kopf wendet sich, Bart und Schnurrbart kommen nach, die Schultern atmen. Die Uhr selbst bleibt stehen
  float at = atem(t, 4.6), uhr = smoothstep(120., 75., abs(q.x - W.x)) * smoothstep(500., 580., q.y), schau = hin(t, 3.8, 2.) * (1. - .7 * an); vec2 bl = vec2(9. * schau + 15. * clamp((m.x - 960.) / 960., -1., 1.) * (.3 + .7 * an), 8. * hin(t - .2, 3.8, 5.) * (1. - an) + 7. * clamp((m.y - 640.) / 500., -1., 1.) * an + (s > .5 ? 14. * smoothstep(.5, 1.3, s) : 0.)), bn = vec2(9. * hin(t - .3, 3.8, 2.) * (1. - .7 * an), 0.) - vec2(9. * schau, 0.);
  q.y += 5. * at * smoothstep(620., 460., q.y) * (1. - uhr); q = weite(q, vec2(390., 600.), vec2(170., 120.), .025 * at * (1. - uhr)); q -= bl * .45 * kopf; q = wende(q, vec2(455., 285.), vec2(150., 190.), bl); q = zieh(q, vec2(470., 460.), vec2(75., 60.), bn * .8);
  q = zieh(q, vec2(468., 395.), vec2(60., 26.), vec2(0., 2.5 * sin(t * 5.) * smoothstep(.3, .8, hin(t, 2.9, 11.)))); // er kaut auf den Worten
  // Die Räder im Zifferblatt greifen ineinander: Ruck je Schlag, Nachbarn gegenläufig, die kleineren schneller
  { float x = t * 2., v = (floor(x) + smoothstep(0., .22, fract(x))) * .16 * (s > .5 ? 3. : 1.); if(length(q - vec2(506.2, 649.5)) < 12.) q = dr(q, vec2(506.2, 649.5), v); else if(length(q - vec2(489.8, 678.8)) < 11.8) q = dr(q, vec2(489.8, 678.8), -v); else if(length(q - vec2(514.6, 693.3)) < 15.4) q = dr(q, vec2(514.6, 693.3), v * .78); else if(length(q - vec2(531.2, 677.9)) < 8.) q = dr(q, vec2(531.2, 677.9), -v * 1.5); }
  vec2 M = (m - p) / 1.2 + q, u = blk(blk(q, L, vec2(14., 8.5), M, 4.), R, vec2(12., 8.), M, 4.); vec4 f = mal(u, G); float zu = max(blz(5.2, 1.), .22 * (1. - an)); f = lid(f, q, L, vec2(17., 10.), zu, vec3(.62, .43, .32)); f = lid(f, q, R, vec2(14., 9.5), zu, vec3(.52, .35, .27));
  float he = pow(max(0., sin(t * 6.283)), 8.), d = length(p - vec2(1090., 754.)), k = length(p - vec2(1010., 330.)); vec3 g = f.rgb * (.50 + .75 * exp(-k * k / 90000.)) + f.rgb * vec3(1., .72, .36) * exp(-d / 230.) * (.5 + .45 * he + .5 * an); g *= mix(1., .66, smoothstep(.45, .9, hell(f.rgb))); /* der weiße Bart brennt nicht aus */ c = c * (1. - f.a) + g;
  float x = length((p - z) / vec2(330., 190.)); c += c * vec3(1., .7, .4) * an * exp(-x * x) * .8; if(s > 0.){ c *= mix(1., .35, smoothstep(.0, .2, s) * smoothstep(.75, .5, s)); c += c * vec3(1., .7, .35) * .7 * smoothstep(.5, .9, s) * exp(-(s - .5) * 1.4); } return c; }`,
  // Der Fuchs atmet, das Kerzenlicht um ihn flackert
  fuchs: `
vec3 bild(vec2 p){ vec2 u0 = tiefe(p, 18.); u0 = zuengel(zuengel(zuengel(zuengel(u0, vec2(280., 255.), vec2(42., 95.), 1.), vec2(527., 235.), vec2(24., 60.), 2.), vec2(1345., 215.), vec2(56., 120.), 3.), vec2(1447., 200.), vec2(20., 46.), 4.); u0.x += 7. * wehe(p, .7) * smoothstep(1500., 1800., p.x) + 7. * wehe(p + 300., .7) * smoothstep(420., 120., p.x); vec3 c = glimm(hol(u0), p); float fl = .84 + .22 * ns(vec2(t * 5., p.x > 960. ? 1. : 7.)) + .06 * ns(vec2(t * 17., 3.)); c *= mix(1., fl, .6); c *= 1. - .80 * smoothstep(470., 330., abs(p.x - 965.)) * smoothstep(60., 330., p.y); c *= .75 + .25 * smoothstep(300., 760., abs(p.x - 960.)); c += vec3(.9, .42, .12) * fl * (.16 * exp(-length(p - vec2(1345., 230.)) / 190.) + .13 * exp(-length(p - vec2(285., 260.)) / 160.));
  // Der gemalte Fuchs wiegt den Kopf, seine Ohren zucken, die Augen folgen dir. Er grinst breiter, wenn du setzt
  const vec2 G = vec2(832., 1088.), L = vec2(290., 366.), R = vec2(524., 354.); float at = atem(t, 4.2), froh = e < 0. ? smoothstep(0., .8, s) : e > 0. ? .5 - 1. * smoothstep(0., .9, s) : .5 * an; vec2 q = (p - vec2(608., 6.)) / .86; q.y += 7. * at * smoothstep(1088., 640., q.y); q = weite(q, vec2(415., 860.), vec2(260., 190.), .022 * at); float kopf = smoothstep(700., 540., q.y);
  // Der Kopf wendet sich im Raum, die Schnauze am weitesten, erst danach legt er sich schief
  float zur = clamp((m.x - 960.) / 960., -1., 1.), sch = e < 0. ? smoothstep(.2, 1.5, s) : 0.; vec2 bl = vec2(16. * hin(t, 4.4, 2.) * (1. - .6 * an) + 24. * zur, 10. * hin(t - .1, 4.4, 5.) * (1. - an) + 12. * clamp((m.y - 500.) / 500., -1., 1.) * an + 12. * sch); q -= bl * vec2(.45, .3) * kopf; q = dr(q, vec2(415., 660.), kopf * (.045 * hin(t - .35, 4.4, 2.) + .06 * sch)); q = wende(q, vec2(415., 380.), vec2(330., 330.), bl); q = wende(q, vec2(400., 510.), vec2(150., 120.), bl * .55);
  { float sn = smoothstep(.45, .9, hin(t, 3.3, 14.)) * sin(t * 17.); q = zieh(q, vec2(400., 505.), vec2(75., 55.), vec2(0., 3.) * sn); q = zieh(q, vec2(415., 280.), vec2(230., 60.), vec2(0., -9.) * smoothstep(.2, .9, hin(t - .2, 5.1, 21.))); } // er schnuppert, hebt die Brauen
  float zl = pow(max(0., sin(t * 1.3 + 2. * sin(t * .37))), 40.), zr = pow(max(0., sin(t * 1.1 + 1.7 * sin(t * .53) + 2.)), 40.);
  { float o = clamp((250. - q.y) / 250., 0., 1.); q -= vec2(-34. * zl - 14. * (hin(t - .25, 4.4, 2.) - hin(t, 4.4, 2.)), 12. * zl) * o * o * smoothstep(330., 260., q.x); q -= vec2(34. * zr - 14. * (hin(t - .25, 4.4, 2.) - hin(t, 4.4, 2.)), 12. * zr) * o * o * smoothstep(510., 580., q.x); } vec2 mu = (q - vec2(415., 560.)) / vec2(230., 90.); q.y += 9. * froh * smoothstep(.15, 1., abs(mu.x)) * exp(-dot(mu, mu) * 1.2);
  vec2 M = (m - p) + q, u = blk(blk(q, L, vec2(30., 16.), M, 7.), R, vec2(30., 16.), M, 7.); vec4 f = mal(u, G) * smoothstep(945., 850., p.y); float zu = max(blz(4.6, 0.), .28 * (1. - an)), zw = mod(t, 11.); f = lid(f, q, L, vec2(40., 21.), zu, vec3(.50, .22, .08)); f = lid(f, q, R, vec2(40., 21.), zw > 7. && zw < 7.5 ? 1. : zu, vec3(.50, .22, .08));
  float li = exp(-length(p - vec2(960., 980.)) / 620.); vec3 k = f.rgb * (.36 + 1.05 * li * fl) * vec3(1., .93, .84); k += f.rgb * vec3(1., .55, .2) * .35 * an * li; float ei = min(length(q - L), length(q - R)); k += f.a * vec3(1., .62, .12) * exp(-ei * ei / 110.) * (.05 + .16 * an) * (1. - zu); c = c * (1. - f.a) + k;
  c = truebe(c); if(e != 0.) c += c * vec3(1., .65, .3) * .5 * exp(-s * 1.5); return c; }`,
} as const;
/** Köpfe der Hochzeitsgäste im Bild: Mitte und Größe. Jeder ruckt wie ein Vogel, für sich */
const GAESTE = ([[1071, 535, 62], [1183, 552, 58], [1281, 555, 52], [1379, 575, 55]] as const).map(([x, y, r], i) => `{ float k = t * ${(.45 + i % 4 * .11).toFixed(2)} + ${i}.3, f = smoothstep(0., .12, fract(k)); vec2 v = mix(vec2(h1(vec2(floor(k) - 1., ${i}.)), h1(vec2(floor(k), ${i}.5))), vec2(h1(vec2(floor(k), ${i}.)), h1(vec2(floor(k) + 1., ${i}.5))), f) * 2. - 1.; u = zieh(u, vec2(${x}., ${y}.), vec2(${r}.), v * vec2(${(r * .16).toFixed(1)}, ${(r * .10).toFixed(1)})); }`).join('\n');
export type LichtId = keyof typeof LICHT;
/** Freigestellte Bilder mit weichem Rand: Farbe schon mit der Deckung verrechnet. */
const PREMUL = new Set<string>(['brunnen', 'riesenkind', 'kerze', 'schuster', 'ritter', 'galgen', 'fuchs', 'karren', 'wiege', 'uhrmacher']);
export class Flaeche {
  canvas = document.createElement('canvas'); private gl: WebGL2RenderingContext; private p = new Map<string, WebGLProgram>(); private jetzt: WebGLProgram | null = null; private tex: WebGLTexture[] = []; private weich: [number, number] = [960, 540];
  constructor(quality: number) {
    this.canvas.width = Math.round(1920 * quality); this.canvas.height = Math.round(1080 * quality); const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false })!; if (!gl) return; gl.bindVertexArray(gl.createVertexArray());
    for (let i = 0; i < 3; i++) { const t = gl.createTexture()!; this.tex.push(t); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]] as const) gl.texParameteri(gl.TEXTURE_2D, k, w); }
  }
  /** Stellt Shader und Bilder bereit. Mit `sofort` werden die Bilder nicht verkleinert gebraucht, sie bleiben bis zum nächsten Ereignis liegen. */
  async nimm(id: LichtId, bilder: string[]): Promise<void> {
    const gl = this.gl; if (!gl) return; let p = this.p.get(id);
    if (!p) { p = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nout vec2 v; void main(){ v = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(v * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, KOPF + LICHT[id].replaceAll('DOCHT', 'vec2(972., 160.)').replaceAll('MOND', 'vec2(1330., 210.)').replace('GAESTE', GAESTE) + FUSS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(`${id}: ${gl.getShaderInfoLog(h)}`); gl.attachShader(p, h); } gl.linkProgram(p); this.p.set(id, p); }
    const ims = await Promise.all(bilder.map(async b => { const i = new Image(); i.src = b; await i.decode(); return i; }));
    // Ein Bild nach dem anderen: Alle auf einmal hielten das Spiel beim Öffnen spürbar an
    for (const [k, i] of ims.entries()) { if (k) await new Promise(r => setTimeout(r)); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]!); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, PREMUL.has(id)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } this.jetzt = p;
  }
  male(t: number, m: [number, number], z: [number, number], an: number, w: number, e: number, seit = 0): void {
    const gl = this.gl, p = this.jetzt; if (!gl || !p) return; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.useProgram(p); const u = (n: string): WebGLUniformLocation | null => gl.getUniformLocation(p, n);
    gl.uniform1i(u('A'), 0); gl.uniform1i(u('B'), 1); gl.uniform1i(u('C'), 2); gl.uniform1f(u('s'), seit); gl.uniform2f(u('m'), ...m); this.weich[0] += (m[0] - this.weich[0]) * .08; this.weich[1] += (m[1] - this.weich[1]) * .08; gl.uniform2f(u('mw'), ...this.weich); gl.uniform2f(u('z'), ...z); gl.uniform1f(u('t'), t); gl.uniform1f(u('an'), an); gl.uniform1f(u('w'), w); gl.uniform1f(u('e'), e); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Bilder aus der Grafikkarte nehmen, sobald das Ereignis vorbei ist. */
  leere(): void { const gl = this.gl; if (!gl) return; for (let k = 0; k < 3; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]!); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } this.jetzt = null; }
}
