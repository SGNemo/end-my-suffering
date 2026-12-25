/** Gemeinsame Bausteine für Teile der 3D-Figuren (`flach`, `flaeche`) und die Augen des Rattenfängers. */
import { augenart, irisAus } from './auge.ts';
import type { V } from './haltung.ts';
import * as T from 'three';
const v = (a: V) => new T.Vector3(...a);

/** Zwei Töne nach dem Licht. zusatz: GLSL, das c ändert (u = uv, d = 1 im Licht). */
export const flach = (hell: number, dunkel: number, zusatz = '', schwelle = .5) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { L: { value: v([-.52, .62, .58]).normalize() }, a: { value: new T.Color(hell).convertLinearToSRGB() }, b: { value: new T.Color(dunkel).convertLinearToSRGB() } },
  vertexShader: 'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 n;varying vec2 u;uniform vec3 L,a,b;void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=step(${schwelle.toFixed(2)},dot(N,L));vec3 c=mix(b,a,d);${zusatz}gl_FragColor=vec4(c,1.);}` });

/** Fläche aus Ringen: f(Winkel 0..1, Höhe 0..1) liefert den Ort. */
export const flaeche = (n: number, m: number, f: (u: number, w: number) => V) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { P.push(...f(i / n, j / m)); U.push(i / n, j / m); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };

/** Seine Augen am Modell, Farben aus der Nahaufnahme. */
export const F_AUGEN = augenart({ iris: irisAus('#2fe58a', '#0a6a48'), pupille: 'ringe', form: { hoch: .80, schraeg: .30, wimpern: 1, braue: .8 }, haar: { dunkel: '#4d565c', bahn: '#8d989c', hell: '#cfd8d8', kante: '#5ff0a8' }, schimmer: '#5ff0a8' });
type RGB = [number, number, number];
