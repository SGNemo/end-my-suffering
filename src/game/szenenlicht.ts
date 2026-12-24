/** Bewegte Flächen der Ereignisse: ein Bild und ein kurzer Shader je Ereignis. Ein gemeinsamer Zeichner, der nur läuft, solange ein Ereignis offen ist.
 *  Jeder Shader füllt `vec3 bild(vec2 p)`, p in Punkten von 1920 × 1080 mit dem Ursprung oben links.
 *  Zur Hand: m Maus, z Mitte der gewählten Antwort, an 0..1 wie sehr eine gewählt ist, w ihre Nummer (weich), t Sekunden, e Ergebnis (1 gut, -1 schlecht, 0 offen), s Sekunden seit der Entscheidung. */
const KOPF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A, B, C; uniform vec2 m, z; uniform float t, an, w, e, s;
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
/** Stoff im Wind: unten weiter als oben */
float wehe(vec2 q, float v){ return sin(q.y * .011 - t * v + q.x * .006) + .5 * sin(q.y * .021 - t * v * 1.7 + 2.); }
/** Nach schlechtem Ausgang wird es langsam dunkler */
vec3 truebe(vec3 c){ return e < 0. ? c * mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)) : c; }
`;
const FUSS = `
void main(){ vec2 p = vec2(v.x, 1. - v.y) * vec2(1920., 1080.); vec3 c = bild(p); c *= 1. + .30 * exp(-dot(p - m, p - m) / 90000.); // die Maus trägt ein wenig Licht
  o = vec4(c + (h1(v * 900. + fract(t)) - .5) / 160., 1.); }`;
export const LICHT = {
  // Blick in den Schacht. Unter dem Wasser (B mit Münzen, C ohne) liegt jemand; geht es schief, kommt er herauf
  brunnen: `
const vec2 MI = vec2(960., 540.);
float hoehe(vec2 p){ vec2 d = p - m; float r = length(d), a = sin(r * .075 - t * 4.2) * exp(-r * .010) * .7; r = length(p - MI); a += sin(r * .05 - t * 1.8) * .16; if(s > 0.){ float R = s * 330.; a += 2.6 * sin((r - R) * .06) * exp(-abs(r - R) * .018) * exp(-s * .8); } a += 1.1 * an * step(1.5, w) * sin(r * .09 - t * 6.) * exp(-r * .006); return a + 1.2 * fb(p * .009 + vec2(t * .10, -t * .07)); }
vec3 bild(vec2 p){ vec3 c = hol(p); float r = length(p - MI), in_ = smoothstep(384., 372., r); c *= .80 + .16 * ns(vec2(t * 1.6, 3.)) * smoothstep(700., 380., r); c += vec3(.02, .16, .15) * exp(-abs(r - 392.) * .02) * (.5 + .5 * fb(p * .02 + t * .35)); if(e < 0.) c = mix(c, c * vec3(.42, .46, .50), smoothstep(0., 1.8, s) * .8);
  if(in_ > 0.){ float a = hoehe(p); vec2 g = vec2(hoehe(p + vec2(4., 0.)) - a, hoehe(p + vec2(0., 4.)) - a); float k = 1. + .02 * sin(t * .5) + (e < 0. ? .34 * smoothstep(.3, 3.4, s) : 0.) + .05 * an; vec2 u = (p + g * 26. - MI) / k + MI + vec2(sin(t * .43) * 5., cos(t * .37) * 6. - 8.);
    vec3 wa = vec3(.004, .030, .036) + vec3(.01, .12, .12) * exp(-r * r / 60000.) * (.7 + .5 * fb(p * .008 - t * .08)); vec4 q = zwei(u); float ohne = e < 0. ? smoothstep(.5, 1.7, s) : e > 0. && abs(w - 1.) < .4 ? smoothstep(.2, .6, s) : 0.; q = mix(q, drei(u), ohne);
    wa = wa * (1. - q.a) + q.rgb * vec3(.80, 1.02, 1.0) * (e < 0. ? 1.25 : .82 + .25 * an); float n = 1. - abs(2. * fb(p * .011 + vec2(-t * .09, t * .11) + g * .6) - 1.); wa += vec3(.04, .16, .16) * pow(n, 14.) * .6; wa += vec3(.45, .70, .80) * smoothstep(.10, .5, -g.y * 1.4 - g.x) * .40;
    vec2 mo = p + g * 46. - vec2(1110., 372.); wa += vec3(.62, .74, .86) * smoothstep(40., 32., length(mo)) * .8 + vec3(.16, .22, .28) * exp(-length(mo) * .02); wa *= .35 + .65 * smoothstep(384., 250., r); if(e < 0.) wa *= mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)); c = mix(c, wa, in_); }
  return c; }`,
  // A das Kind in der Landschaft, es wacht nie auf. Himmel, Berge und Nebel stehen dahinter, alles atmet mit
  riesenkind: `
vec3 bild(vec2 p){ float at = sin(t * .75), gross = exp(-pow((p.x - 720.) / 460., 2.) - pow((p.y - 640.) / 360., 2.)), huelle = exp(-pow((p.x - 1620.) / 420., 2.)) * smoothstep(980., 500., p.y);
  vec2 M = vec2(1330., 210.); float r = length(p - M), wo = fb(p * vec2(.0013, .0030) + vec2(t * .010, 0.)); vec3 c = mix(vec3(.020, .032, .070), vec3(.075, .080, .120), smoothstep(0., 800., p.y)); vec2 g = floor(p / 7.); float st = h1(g); c += vec3(.75, .82, 1.) * step(.9935, st) * (.35 + .65 * ns(vec2(t * 1.6, st * 900.))) * smoothstep(.62, .40, wo);
  float mo = smoothstep(96., 93., r); c = mix(c, vec3(.95, .90, .78) * (.62 + .38 * fb(p * .022 + 5.)), mo); c += vec3(.36, .34, .32) * exp(-max(r - 90., 0.) / 120.) * .5; c = mix(c, vec3(.085, .095, .145) * (.5 + 1.2 * exp(-r / 420.)), smoothstep(.42, .72, wo) * .85);
  for(int i = 0; i < 3; i++){ float f = float(i), y = 560. + f * 46. - 250. * fb(vec2(p.x * (.0024 + f * .001) + f * 9., f)) ; c = mix(c, mix(vec3(.060, .072, .115), vec3(.022, .026, .044), f * .5), smoothstep(y - 1.5, y + 1.5, p.y)); } c = mix(c, vec3(.13, .14, .19), .55 * smoothstep(420., 760., p.y) * fb(p * vec2(.002, .006) + vec2(t * .03, 0.)));
  vec2 q = p; q.y += 10. + at * 8. * gross; q.x += at * 2. * gross;
  vec4 k = texture(A, q / vec2(1920., 1080.)); float gl = smoothstep(.14, .50, k.r - k.b) * smoothstep(.2, .7, k.r); vec3 f = k.rgb; float pu = .72 + .28 * at + .25 * (ns(vec2(t * 3., 4.)) - .5); if(w < .5) pu += an * .35; f += f * vec3(1., .7, .4) * gl * (pu - .75) * .7; float nl = exp(-dot(p - vec2(1120., 740.), p - vec2(1120., 740.)) / 60000.); f *= 1. + nl * (pu - .75) * .45;
  if(e != 0.) f *= 1. + (e > 0. ? vec3(1., .6, .25) : vec3(-.3, -.35, -.3)) * (e > 0. ? .7 * exp(-s * 1.2) : smoothstep(0., 1.8, s)); c = c * (1. - k.a) + f; c = mix(c, vec3(.16, .17, .22), .42 * smoothstep(860., 1080., p.y) * fb(vec2(p.x * .003 + t * .05, p.y * .008))); return c; }`,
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
float zug(){ float u = fract(t / 4.6); return smoothstep(.06, .46, u) * (1. - smoothstep(.60, .94, u)); }
vec2 weg(vec2 q, vec2 p){ vec3 g = texture(C, clamp(q / G, .002, .998)).rgb; float hin = clamp((m.y - 420.) / 900., -.5, .5), ruhe = e < 0. ? 1. - smoothstep(0., 1.4, s) : 1., za = mix(.35, zug(), ruhe);
  vec2 r = p; r += g.r * (um(p, vec2(520., 958.), .125 * (za - .4) + .008 * sin(t * 1.9)) - p); r += g.g * (um(p, vec2(505., 440.), .022 * sin(t * .62) + .035 * hin * an + (e < 0. ? -.05 : e > 0. ? .04 : 0.) * smoothstep(.2, 1.8, s)) - p); r += g.b * (um(p, vec2(580., 740.), -.030 * za - .010 * sin(t * 1.3)) - p);
  float at = sin(t * 1.25); r.y += 3.2 * at * smoothstep(1000., 420., p.y); r.x += 1.2 * at * smoothstep(1000., 300., p.y); return r; }
vec4 fig(vec2 p){ vec2 q = p - O, r = weg(q, q); r = weg(r, q); if(r.x < 0. || r.x > 864. || r.y < 0. || r.y > 1080.) return vec4(0.);
  vec4 c = texture(B, r / G); vec2 A_ = vec2(381., 271.), d = r - A_; float ov = d.x * d.x / 700. + d.y * d.y / 210., bl = fract(t / 5.3) * 5.3, zu = bl < .30 ? 1. - abs(bl / .15 - 1.) : 0.; if(e != 0.) zu = max(zu, .45 * smoothstep(.2, 1.5, s) * (1. - .0 * e));
  if(ov < 1.){ vec2 bk = clamp((m - O - A_) / 160., -1., 1.) * vec2(3.2, 1.6); c = mix(c, texture(B, (r - bk * smoothstep(1., .35, ov)) / G), 1.); float rand = -12. + 24. * zu - d.x * d.x * .010; if(zu > .02 && d.y < rand){ vec4 l = texture(B, vec2(r.x, 254. - (d.y + 14.) * .25) / G); c = mix(c, l * .92, smoothstep(1., .75, ov)); c.rgb *= 1. - .55 * exp(-abs(d.y - rand) * .8); } }
  return c; }
vec3 bild(vec2 p){ vec3 c = hol(p); float r = length((p - m) * vec2(1., 1.15)), fl = .88 + .18 * ns(vec2(t * 4.2, 1.)) + .05 * ns(vec2(t * 15., 5.)), da = e < 0. ? 1. - .42 * smoothstep(0., 1.8, s) : 1.; c *= .30 + 1.2 * exp(-r * r / 260000.); c *= vec3(1., .92, .86);
  // Die Lampe steht unten links von ihm, wie im Bild
  float la = length((p - vec2(1010., 1130.)) * vec2(1., .9)); c += (c * 2.2 + vec3(.10, .036, .010)) * exp(-la * la / 190000.) * fl; float sch = 0.; for(int i = 0; i < 8; i++){ float a = float(i) * .785; sch += texture(B, clamp((p - O - vec2(34., -26.) + vec2(cos(a), sin(a)) * 26.) / G, 0., 1.)).a; } c *= 1. - .085 * sch * step(O.x, p.x);
  vec4 f = fig(p); float warm = smoothstep(.02, .30, f.r - f.b); vec3 k = f.rgb * (.90 + .22 * (fl - .9) * 4. * warm); k *= mix(1., 1.16, an * warm); if(e > 0.) k += k * vec3(1., .6, .3) * .5 * exp(-s * 1.4) * warm; k *= .78 + .30 * exp(-la / 900.); c = c * (1. - f.a) + k; return c * da; }`,
  // Der Ritter ohne Kopf: Gewitter hinter dem Torbogen, aus dem Kragen schlägt blaues Feuer. Es wächst mit der Wahl
  ritter: `
vec3 bild(vec2 p){ float q = fract(t / 9.) * 9., bl = exp(-abs(q - 4.) * 6.) * (.5 + .5 * ns(vec2(t * 26., 0.))) + .8 * exp(-abs(q - 4.5) * 11.); if(e > 0.) bl += .5 * exp(-abs(s - .7) * 3.); float a = fb(p * vec2(.0012, .0024) + vec2(t * .03, 0.)), b = fb(p * vec2(.0026, .0050) + vec2(t * .06, a * 2.2)), wo = smoothstep(.30, .80, a * .55 + b * .5);
  vec3 c = vec3(.010, .015, .028) + vec3(.05, .08, .14) * wo * (.4 + 1.3 * exp(-length((p - vec2(960., 420.)) * vec2(1., .8)) / 420.)); c += vec3(.42, .56, .85) * bl * (.18 + wo) * smoothstep(1080., 150., p.y); vec4 h = texture(A, p / vec2(1920., 1080.));
  float an1 = an * (e == 0. ? 1. : 0.), kraft = 1. + .55 * an1 + (e != 0. ? (e > 0. ? .9 : -.35) * exp(-s * .6) : 0.); vec2 k = vec2(1330., 262.); float fl = .8 + .2 * ns(vec2(t * 9., 3.)); vec3 fb_ = e < 0. ? mix(vec3(.16, .42, 1.), vec3(.10, .20, .42), smoothstep(0., 1.8, s)) : vec3(.16, .42, 1.);
  float L = length((p - k + vec2(0., 60.)) * vec2(1., .9)); h.rgb /= max(h.a, .01); vec3 fi = h.rgb * (.74 + 1.1 * bl) + h.rgb * mix(vec3(.6), fb_, .75) * 1.5 * fl * kraft * exp(-L / 270.); c = mix(c, fi, h.a);
  // Der gemalte Ritter: Er atmet schwer, der Umhang weht, zur Antwort beugt er sich ein wenig vor
  { vec2 q = (p - vec2(970., 28.)) / 1.03; float at = sin(t * 1.05), tief = smoothstep(180., 900., q.y), stoff = smoothstep(230., 60., q.x) + smoothstep(560., 760., q.x) + .55 * exp(-pow((q.x - 440.) / 70., 2.)) * smoothstep(420., 900., q.y); q = dr(q, vec2(400., 1080.), -.012 * an - (e > 0. ? .05 : e < 0. ? -.02 : 0.) * smoothstep(.1, 1.2, s) + .004 * sin(t * .5)); q.y += 5. * at * smoothstep(900., 300., q.y); q.x += (13. * wehe(q, 1.9) + 5. * bl) * stoff * tief;
    vec4 f = mal(q, vec2(832., 1088.)); float o = length((p - k) * vec2(1., .8)), rand = clamp((mal(q + vec2(5., 7.), vec2(832., 1088.)).a - mal(q - vec2(5., 7.), vec2(832., 1088.)).a), 0., 1.); vec3 g = f.rgb * (.34 + .9 * bl) + f.rgb * mix(vec3(.6), fb_, .5) * 1.35 * fl * kraft * exp(-o / 300.); g += fb_ * f.a * rand * .4 * fl * kraft * exp(-o / 500.); g *= (.52 + 1.25 * hell(f.rgb)) * (1. - .45 * smoothstep(800., 1080., p.y)); c = c * (1. - f.a) + g; }
  float y = (k.y + 16. - p.y) / (185. * kraft), x = (p.x - k.x - 34. * sin(t * 1.3 + y * 2.) * max(y, 0.) * .7) / (78. * mix(1., kraft, .45)); float n = fb(vec2(x * 1.7, y * 1.6 - t * 1.9) + 5.), form = pow(max(1. - abs(x + (n - .5) * 1.5 * max(y, 0.)) / max(1.05 - .62 * y, .02), 0.), .8) * smoothstep(-.10, .10, y) * smoothstep(1.35, .2, y + (n - .5) * 1.1); float hz = smoothstep(.12, .85, form * (.5 + n * 1.1));
  c += (fb_ * 1.6 * hz + vec3(.75, .88, 1.) * pow(hz, 3.) * (1.15 - .5 * y)) * step(-.1, y) * vec3(1.); c += fb_ * fl * kraft * (.22 * exp(-L / 130.) + .07 * exp(-L / 460.)); return c; }`,
  // Mondfenster an der Wand: Wolken ziehen vorbei
  wiege: `
vec3 bild(vec2 p){ vec3 c = hol(vec2(min(p.x + 230., 1900.), p.y)) * smoothstep(1910., 1560., p.x); float k = smoothstep(.25, .7, fb(vec2(p.x * .0011 - t * .035, p.y * .0014))); c *= .95 + .75 * k; float x = abs(p.x - z.x) / 250.; c *= 1. - an * .45 * (1. - exp(-x * x * x * x)); c += c * an * .45 * exp(-x * x * x * x); 
  // Die gemalte Amme wiegt sich mit der Wiege, ihr leeres Gesicht wendet sich dir zu. Trifft man den Ton nicht, tritt sie ins Dunkel zurück
  const vec2 G = vec2(832., 1088.); float weg = e < 0. ? smoothstep(.4, 3.2, s) : 0., wi = sin(t * 1.85 - .6); vec2 q = (p - vec2(1236. + 80. * weg, 16.)) / (.985 - .06 * weg); q = dr(q, vec2(560., 1300.), .012 * wi - .02 * an); q.y += 3. * sin(t * 1.3); float kopf = smoothstep(720., 520., q.y);
  q = dr(q, vec2(480., 560.), kopf * (.030 * sin(t * .47) + .06 * clamp((m.y - 540.) / 540., -1., 1.) - (e > 0. ? .07 * smoothstep(.2, 1.4, s) : 0.) - .10 * weg)); q.x += 7. * wehe(q, 1.4) * smoothstep(560., 900., q.x) * smoothstep(470., 700., q.y); vec4 f = mal(q, G);
  float mo = .80 + .30 * k; vec3 h = f.rgb * vec3(.80, .92, 1.12) * mo; float ge = exp(-pow(length((q - vec2(290., 390.)) / vec2(170., 230.)), 2.)); h *= .72 + .42 * ge; if(e > 0.) h += f.rgb * vec3(1., .72, .42) * .55 * exp(-s * .5) * ge; c = c * (1. - f.a) + h * (1. - .93 * weg); return c; }`,
  // Totenkarren: Er rumpelt durch Nebel, der von hinten leuchtet
  karren: `
vec3 bild(vec2 p){ float ho = 5. * abs(sin(t * 3.1)) * ns(vec2(t * 1.6, 2.)) + (e != 0. ? 6. * exp(-s * 3.) * sin(s * 12.) : 0.); vec2 P = p + vec2(2. * sin(t * 1.55), ho); float a = fb(p * vec2(.0012, .0030) + vec2(-t * .05, 0.)), b = fb(p * vec2(.0026, .0060) + vec2(-t * .10, a * 2.)); float M = length((p - vec2(690., 470.)) * vec2(.85, 1.));
  vec3 fa = e < 0. ? mix(vec3(.34, .46, .36), vec3(.20, .24, .20), smoothstep(0., 1.8, s)) : vec3(.34, .46, .36), c = vec3(.010, .016, .015) + fa * (.55 * exp(-M / 330.) + .16 * exp(-M / 900.)) * (.45 + 1.1 * a); vec4 h = texture(A, P / vec2(1920., 1080.)); h.rgb /= max(h.a, .01); float fl = .85 + .15 * ns(vec2(t * 7., 1.)), l1 = exp(-length(p - vec2(334., 627.)) / 230.) + exp(-length(p - vec2(905., 627.)) / 230.);
  // Der gemalte Kutscher sitzt hinter dem Brett, sein Mantel weht im Fahrtwind
  { const vec2 G = vec2(832., 1088.); vec2 q = (P - vec2(336., 92.)) / .72; q = dr(q, vec2(430., 840.), .014 * sin(t * 1.55 + .6) + .03 * an + (e > 0. ? .06 : 0.) * smoothstep(0., 1., s)); q.x += 9. * wehe(q, 2.6) * smoothstep(420., 800., q.y) * smoothstep(120., 260., abs(q.x - 430.)); q.y += 3. * sin(t * 1.3) * smoothstep(800., 300., q.y); vec4 f = mal(q, G) * smoothstep(694., 688., P.y);
    float li = exp(-length(q - vec2(238., 320.)) / 260.) * fl; vec3 k = f.rgb * (.62 + .25 * an) + f.rgb * vec3(1.2, .66, .26) * li * 1.2; if(e < 0.) k *= 1. - .35 * smoothstep(0., 1.8, s); c = c * (1. - f.a) + k; c += vec3(1., .52, .16) * li * (.10 + .10 * an) * smoothstep(720., 640., p.y); }
  c = mix(c, h.rgb * (1. + .6 * an + vec3(1.1, .60, .24) * l1 * fl * .75), h.a); c += vec3(1., .46, .14) * l1 * fl * (.20 + .12 * an); c = mix(c, fa * .30 * (.5 + a), smoothstep(700., 1080., p.y + 260. * (b - .5)) * .62 * (.4 + b)); return c; }`,  // Eine Flamme, sonst nichts. Sie neigt sich zur Antwort
  kerze: `
vec3 bild(vec2 p){ float aus = an * (1. - step(.5, abs(w))), kl = mix(1., .42, aus), fl = .9 + .1 * ns(vec2(t * 7., 2.)) + .05 * sin(t * 23.); if(e != 0. && w > -.5 && w < .5) { kl = 0.; }
  vec2 dq = (p - vec2(960., 402.)) / vec2(2.15, 1.62) + vec2(412., 546.); dq.y += 2. * sin(t * .6); dq = dr(dq, vec2(412., 760.), .012 * sin(t * .31) + .05 * clamp((m.x - 960.) / 960., -1., 1.) * (e == 0. ? an : 0.)); vec4 da = mal(dq, vec2(832., 1088.)); da.rgb *= vec3(1., .74, .50) * (.35 + .9 * exp(-length((p - vec2(960., 330.)) * vec2(.8, 1.)) / 330.)); float seh = (.34 + .30 * ns(vec2(t * 4., 9.)) + .55 * an) * mix(.35, 1., kl); if(e < 0.) seh = .34 + .35 * smoothstep(0., 2., s); vec4 A4 = texture(A, p / vec2(1920., 1080.)); vec3 c = A4.rgb; float boden = smoothstep(470., 760., p.y), wand = smoothstep(.02, .16, hell(c)); float vx = abs(p.x - 962.), vorn = smoothstep(108., 100., vx) * smoothstep(0., 6., p.y - 172. - 34. * smoothstep(66., 104., vx)); vorn = max(vorn, smoothstep(9., 5., abs(p.x - 964. - .05 * (p.y - 180.))) * step(160., p.y) * step(p.y, 200.)); c = mix(c, da.rgb * seh * 1.9, da.a * (1. - boden) * (1. - vorn)); c *= fl * mix(.10, 1., kl); vec2 q = p - DOCHT; float n = clamp((z.x - 960.) / 700., -1., 1.) * an * .55 + .10 * sin(t * 1.3) + .05 * sin(t * 4.1), H = 190. * kl * (.94 + .1 * ns(vec2(t * 5., 7.)));
  float u = -q.y / max(H, 1.); float bx = q.x - (n * 130. * u * u + 9. * u * sin(t * 6. - u * 5.)) ; float br = 27. * kl * pow(clamp(1. - u, 0., 1.), .62) * smoothstep(-.12, .22, u) * 1.25; float d = abs(bx) / max(br, .01); float f = step(-.12, u) * step(u, 1.) * smoothstep(1.05, .35, d);
  vec3 fa_ = mix(vec3(1., .42, .06), vec3(1., .88, .55), smoothstep(.95, .1, d) * smoothstep(1., .35, u)); fa_ = mix(vec3(.10, .22, .9) * .7, fa_, smoothstep(-.05, .30, u)); c = mix(c, fa_ * 1.15, f * step(.01, kl));
  float r = length((p - DOCHT + vec2(-n * 40., 90.))); c += vec3(1., .46, .13) * fl * kl * (.30 * exp(-r / 150.) + .085 * exp(-r / 520.)); if(e < 0.) c *= mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)); return c; }`,
  // Vier Stände, jeder nur vom eigenen Licht beschienen
  markt: `
// Die Händler atmen und wiegen sich hinter ihrer Theke, die Ware glimmt, unten zittern die Spiegelungen im nassen Pflaster
vec3 bild(vec2 p){ float s = floor(p.x / 480.), mx = p.x - s * 480. - 250., kp = smoothstep(215., 120., abs(mx)) * smoothstep(225., 330., p.y) * smoothstep(545., 470., p.y), na = smoothstep(820., 1000., p.y); vec2 q = p; q.y += kp * 4.5 * sin(t * 1.15 + s * 1.9); q.x += kp * 5. * sin(t * .6 + s * 2.7) * smoothstep(560., 260., p.y) + na * (7. * sin(p.y * .10 + t * 1.7) + 4. * sin(p.y * .23 - t * 2.3));
  vec3 c = hol(q); float hl = smoothstep(.42, .85, max(c.r, max(c.g, c.b))) * smoothstep(300., 420., p.y) * smoothstep(720., 640., p.y); c *= 1. + hl * (.22 * sin(t * 1.4 + s * 2.1) + .16 * ns(vec2(t * 3.1, s * 5.))); float fl = .86 + .2 * ns(vec2(t * 2.2 + s * 7., s)), x = (p.x - z.x) / 270., b = exp(-x * x * x * x); c *= fl; c *= mix(1., .5 + .8 * b, an); return c; }`,
  // Nachthimmel hinter dem Galgen
  galgen: `
vec3 bild(vec2 p){ float a = fb(p * vec2(.0011, .0021) + vec2(t * .018, 0.)), b = fb(p * vec2(.0021, .0042) + vec2(t * .04, a * 2.)); vec2 M = vec2(1490., 300.); float r = length(p - M), wo = smoothstep(.32, .78, a * .6 + b * .5);
  vec3 c = vec3(.012, .015, .028) + vec3(.05, .068, .11) * wo * (.25 + 1.7 * exp(-r / 420.)); float mo = smoothstep(152., 148., r); vec3 mk = vec3(.78, .80, .74) * (.58 + .42 * fb(p * .016 + 3.)) * (.55 + .45 * smoothstep(190., -120., p.x - M.x + p.y - M.y)); c = mix(c, mk, mo * (1. - .85 * smoothstep(.40, .72, wo))); c += vec3(.30, .34, .40) * exp(-max(r - 140., 0.) / 130.) * .30;
  float bo = smoothstep(760., 1080., p.y + 120. * (b - .5)); c = mix(c, vec3(.05, .058, .075) * (.3 + b), bo * .8); 
  // Davor der Hügel mit den Galgen; fernes Wetterleuchten zeigt ihn als Schattenriss
  float q = fract(t / 13.) * 13., bl = exp(-abs(q - 6.) * 5.) * (.6 + .4 * ns(vec2(t * 24., 0.))) + .7 * exp(-abs(q - 6.5) * 9.); c += vec3(.30, .36, .50) * bl * (.25 + wo) * smoothstep(1000., 200., p.y); vec4 h = texture(A, p / vec2(1920., 1080.)); c = c * (1. - h.a) + h.rgb * (1. + bl * .8);
  // Der gemalte Rabe: Kopf und Hut drehen sich im Hals. Gutes Ende: tiefe Verbeugung. Schlechtes: Er sieht weg
  { const vec2 G = vec2(832., 1088.), E = vec2(333., 358.); float u = mod(t, 9.), v = e > 0. ? smoothstep(.1, 1.2, s) * (1. - .5 * smoothstep(2.4, 3.8, s)) : .55 * smoothstep(5., 5.7, u) * (1. - smoothstep(6.7, 7.6, u)), ab = e < 0. ? smoothstep(.2, 1.8, s) : 0.;
    vec2 q0 = (p - vec2(1235., 16.)) / .99, q = dr(q0, vec2(560., 1080.), .05 * v - .03 * ab + .006 * sin(t * .7)); q.y += 4. * sin(t * 1.5) * smoothstep(1000., 500., q.y); float ruck = (floor(ns(vec2(t * .9, 3.)) * 5.) - 2.) * .016, kopf = smoothstep(700., 520., q.y + .28 * (q.x - 300.)); q = dr(q, vec2(420., 600.), kopf * (.24 * v + ruck * (1. - v) - .10 * an * (1. - v) - .14 * ab)); q.x += 2.5 * wehe(q, 2.2) * smoothstep(560., 1000., q.y);
    vec2 au = blk(q, E, vec2(24., 22.), (m - p) + E, 5.); vec4 f = lid(mal(au, G), q, E, vec2(27., 25.), max(blz(4.7, 0.), .7 * ab), vec3(.07, .10, .19)); float la = exp(-length((p - vec2(244., 1010.)) * vec2(.35, 1.)) / 420.), ei = length(q - E);
    vec3 k = f.rgb * (.92 + 1.2 * bl) + f.rgb * vec3(1., .55, .22) * la * .8; k += f.a * vec3(1., .55, .08) * exp(-ei * ei / 900.) * (.10 + .30 * an) * (1. - ab); c = c * (1. - f.a) + k; }
  return c * (e < 0. ? mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)) : vec3(1.)); }`,
  // Stein im Regen, ab und zu ein fernes Wetterleuchten
  grab: `
float regen(vec2 p, float d, float v1, float s){ p.x += p.y * .16; p = vec2(p.x / d, (p.y - t * v1) / (d * 26.)); vec2 i = floor(p); p.y += h1(vec2(i.x, s)) * 9.; i = floor(p); vec2 f = fract(p); float k = h1(i + s); return step(.55, k) * smoothstep(.5, .0, abs(f.x - .5) * d * .55) * smoothstep(.0, .5, f.y) * smoothstep(1., .72, f.y); }
vec3 bild(vec2 p){ vec3 c = hol(p); float q = fract(t / 17.) * 17., b = exp(-abs(q - 9.) * 1.8) * .55 * (.7 + .3 * ns(vec2(t * 8., 0.))); c *= .92 + b; float y = (p.y - z.y) / 90., x = (p.x - 960.) / 560.; c += vec3(.55, .22, .05) * an * exp(-y * y - x * x * x * x) * (.25 + hell(c)) * .8;
  c += vec3(.55, .68, .85) * (.13 * regen(p, 9., 2300., 1.) + .10 * regen(p, 5., 1700., 7.) + .17 * regen(p, 17., 3000., 13.)) * (1. + b * 2.); if(e < 0.) c *= mix(vec3(1.), vec3(.66, .64, .70), smoothstep(0., 1.8, s)); return c; }`,
  // Der Uhrmacher: das Werk dreht leben.ts, hier nur Licht. Nach der Wahl steht erst alles still, dann bricht es los
  uhrmacher: `
vec3 bild(vec2 p){ vec3 c = hol(p) * (.80 + .10 * ns(vec2(t * 2., 1.))); float ruck = floor(t * 2.) + smoothstep(0., .12, fract(t * 2.)); // er nickt im Takt der Uhren, nie dazwischen
  const vec2 G = vec2(832.), L = vec2(416., 216.), R = vec2(496., 216.); vec2 q = (p - vec2(461., -20.)) / 1.2; float kopf = smoothstep(400., 300., q.y) * smoothstep(330., 190., length(q - vec2(420., 220.)));
  q = dr(q, vec2(425., 350.), kopf * (.014 * sin(ruck * 1.5708) + .05 * clamp((m.x - 960.) / 960., -1., 1.) + (s > .5 ? .05 * smoothstep(.5, 1.3, s) : 0.))); q.y += 2.5 * sin(t * 1.1) * smoothstep(120., 330., q.y) * smoothstep(480., 400., q.y);
  q.x += kopf * 3. * sin(t * 1.7 + q.x * .02) * smoothstep(490., 550., q.x) * smoothstep(240., 300., q.y); q.x += 4. * sin(t * 1.3 + q.y * .03) * smoothstep(340., 430., q.y) * smoothstep(60., 20., abs(q.x - 450.)) * smoothstep(450., 425., q.y);
  vec2 M = (m - p) / 1.2 + q, u = blk(blk(q, L, vec2(17., 13.), M, 5.), R, vec2(15., 12.), M, 5.); vec4 f = mal(u, G); float zu = max(blz(5.2, 1.), .22 * (1. - an)); f = lid(f, q, L, vec2(20., 14.), zu, vec3(.46, .30, .20)); f = lid(f, q, R, vec2(18., 13.), zu, vec3(.46, .30, .20));
  float he = pow(max(0., sin(t * 6.283)), 8.), d = length(p - vec2(1049., 636.)), k = length(p - vec2(960., 330.)); vec3 g = f.rgb * (.50 + .75 * exp(-k * k / 90000.)) + f.rgb * vec3(1., .72, .36) * exp(-d / 230.) * (.5 + .45 * he + .5 * an); c = c * (1. - f.a) + g;
  float x = length((p - z) / vec2(330., 190.)); c += c * vec3(1., .7, .4) * an * exp(-x * x) * .8; if(s > 0.){ c *= mix(1., .35, smoothstep(.0, .2, s) * smoothstep(.75, .5, s)); c += c * vec3(1., .7, .35) * .7 * smoothstep(.5, .9, s) * exp(-(s - .5) * 1.4); } return c; }`,
  // Der Fuchs atmet, das Kerzenlicht um ihn flackert
  fuchs: `
vec3 bild(vec2 p){ vec3 c = hol(p); float fl = .84 + .22 * ns(vec2(t * 5., p.x > 960. ? 1. : 7.)) + .06 * ns(vec2(t * 17., 3.)); c *= mix(1., fl, .8); c *= 1. - .92 * smoothstep(470., 330., abs(p.x - 965.)) * smoothstep(60., 330., p.y); c *= .55 + .45 * smoothstep(300., 760., abs(p.x - 960.));
  // Der gemalte Fuchs wiegt den Kopf, seine Ohren zucken, die Augen folgen dir. Er grinst breiter, wenn du setzt
  const vec2 G = vec2(832., 1088.), L = vec2(290., 366.), R = vec2(524., 354.); float at = sin(t * 1.1), froh = e != 0. ? smoothstep(0., .8, s) : .5 * an; vec2 q = (p - vec2(608., 6.)) / .86; q.y += 4. * at * smoothstep(1088., 500., q.y); float kopf = smoothstep(640., 520., q.y);
  q = dr(q, vec2(415., 640.), kopf * (.035 * sin(t * .53) + .05 * clamp((p.x > 0. ? m.x - 960. : 0.) / 960., -1., 1.) + (e < 0. ? .06 : 0.) * smoothstep(.2, 1.5, s))); float zl = pow(max(0., sin(t * 1.3 + 2. * sin(t * .37))), 40.), zr = pow(max(0., sin(t * 1.1 + 1.7 * sin(t * .53) + 2.)), 40.);
  q = dr(q, vec2(230., 270.), .10 * zl * smoothstep(250., 90., q.y) * smoothstep(300., 220., q.x)); q = dr(q, vec2(600., 260.), -.10 * zr * smoothstep(250., 90., q.y) * smoothstep(540., 620., q.x)); vec2 mu = (q - vec2(415., 560.)) / vec2(230., 90.); q.y += 9. * froh * smoothstep(.15, 1., abs(mu.x)) * exp(-dot(mu, mu) * 1.2);
  vec2 M = (m - p) + q, u = blk(blk(q, L, vec2(30., 16.), M, 7.), R, vec2(30., 16.), M, 7.); vec4 f = mal(u, G) * smoothstep(945., 850., p.y); float zu = max(blz(4.6, 0.), .28 * (1. - an)), zw = mod(t, 11.); f = lid(f, q, L, vec2(40., 21.), zu, vec3(.50, .22, .08)); f = lid(f, q, R, vec2(40., 21.), zw > 7. && zw < 7.5 ? 1. : zu, vec3(.50, .22, .08));
  float li = exp(-length(p - vec2(960., 980.)) / 620.); vec3 k = f.rgb * (.36 + 1.05 * li * fl) * vec3(1., .93, .84); k += f.rgb * vec3(1., .55, .2) * .35 * an * li; float ei = min(length(q - L), length(q - R)); k += f.a * vec3(1., .62, .12) * exp(-ei * ei / 110.) * (.05 + .16 * an) * (1. - zu); c = c * (1. - f.a) + k;
  c = truebe(c); if(e != 0.) c += c * vec3(1., .65, .3) * .5 * exp(-s * 1.5); return c; }`,
} as const;
export type LichtId = keyof typeof LICHT;
/** Freigestellte Bilder mit weichem Rand: Farbe schon mit der Deckung verrechnet. */
const PREMUL = new Set<string>(['brunnen', 'riesenkind', 'kerze', 'schuster', 'ritter', 'galgen', 'fuchs', 'karren', 'wiege', 'uhrmacher']);
export class Flaeche {
  canvas = document.createElement('canvas'); private gl: WebGL2RenderingContext; private p = new Map<string, WebGLProgram>(); private jetzt: WebGLProgram | null = null; private tex: WebGLTexture[] = [];
  constructor(quality: number) {
    this.canvas.width = Math.round(1920 * quality); this.canvas.height = Math.round(1080 * quality); const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false })!; if (!gl) return; gl.bindVertexArray(gl.createVertexArray());
    for (let i = 0; i < 3; i++) { const t = gl.createTexture()!; this.tex.push(t); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]] as const) gl.texParameteri(gl.TEXTURE_2D, k, w); }
  }
  /** Stellt Shader und Bilder bereit. Mit `sofort` werden die Bilder nicht verkleinert gebraucht, sie bleiben bis zum nächsten Ereignis liegen. */
  async nimm(id: LichtId, bilder: string[]): Promise<void> {
    const gl = this.gl; if (!gl) return; let p = this.p.get(id);
    if (!p) { p = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nout vec2 v; void main(){ v = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(v * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, KOPF + LICHT[id].replaceAll('DOCHT', 'vec2(972., 160.)') + FUSS]] as const) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(`${id}: ${gl.getShaderInfoLog(h)}`); gl.attachShader(p, h); } gl.linkProgram(p); this.p.set(id, p); }
    const ims = await Promise.all(bilder.map(async b => { const i = new Image(); i.src = b; await i.decode(); return i; }));
    ims.forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]!); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, PREMUL.has(id)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.jetzt = p;
  }
  male(t: number, m: [number, number], z: [number, number], an: number, w: number, e: number, seit = 0): void {
    const gl = this.gl, p = this.jetzt; if (!gl || !p) return; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.useProgram(p); const u = (n: string): WebGLUniformLocation | null => gl.getUniformLocation(p, n);
    gl.uniform1i(u('A'), 0); gl.uniform1i(u('B'), 1); gl.uniform1i(u('C'), 2); gl.uniform1f(u('s'), seit); gl.uniform2f(u('m'), ...m); gl.uniform2f(u('z'), ...z); gl.uniform1f(u('t'), t); gl.uniform1f(u('an'), an); gl.uniform1f(u('w'), w); gl.uniform1f(u('e'), e); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Bilder aus der Grafikkarte nehmen, sobald das Ereignis vorbei ist. */
  leere(): void { const gl = this.gl; if (!gl) return; for (let k = 0; k < 3; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]!); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } this.jetzt = null; }
}
