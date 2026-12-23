/** Eine Schattierung für alle Stile: gleiche Lichtrichtung, gleicher kühler Schattenton, gleiche schwarze Schraffur.
 *  Alle Zahlen stehen in `schatten.json`, dieselben liest `tools/art/schatten.py` für fertige Bilder. Fremde Shader hängen `SCHATTEN` hinter ihre Precision-Zeile. */
import S from './schatten.json' with { type: 'json' };
export { S as SCHATTENWERTE };
const f = (n: number) => n.toFixed(4), v = (a: number[]) => `vec${a.length}(${a.map(f).join(',')})`;
/** GLSL. `schatten(c, hell, p)`: c Farbe, hell 0 (abgewandt) bis 1 (zum Licht), p Bildpunkte bei 1920 x 1080, am Ding verankert, damit die Linien nicht schwimmen.
 *  `schattenT(c, hell, t)`: dasselbe mit eigenen Linien, t 0 (Strichmitte) bis 1, für Figuren, deren Gravur der Form folgt.
 *  `hellAusForm(n)`: Helligkeit aus der Richtung einer Fläche (x rechts, y oben, z zum Betrachter). */
export const SCHATTEN = `
const vec2 S_LICHT=${v(S.licht)}; const vec3 S_RAND=${v(S.randfarbe)}*${f(S.rand)}, S_MOND=${v(S.mondkante)};
float hellAusForm(vec3 n){ return clamp(.5+.5*dot(n,normalize(vec3(S_LICHT.x,-S_LICHT.y,.35))),0.,1.); }
vec3 schattenT(vec3 c,float hell,float t){ float s=1.-smoothstep(${f(S.grenze - S.weich)},${f(S.grenze + S.weich)},hell), tief=clamp(1.-hell/${f(S.grenze + S.weich)},0.,1.);
  float w=${f(S.strich)}*sqrt(tief);
  return mix(mix(c,c*${v(S.farbe)},s),${v(S.schwarz)},smoothstep(t-.16,t+.16,w)*s*${f(S.deckung)}); }
vec3 schatten(vec3 c,float hell,vec2 p){ return schattenT(c,hell,abs(fract((p.x*${f(Math.sin(S.winkel))}+p.y*${f(Math.cos(S.winkel))}+1.1*sin(p.x*.071+p.y*.023))/${f(S.abstand)})-.5)*2.); }
`;
