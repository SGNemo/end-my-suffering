/** Formt das gemeinsame Modell für schmale Frauengestalten um (Dreizehnte Fee): enge Taille, blasses Gesicht. */
import { bemale, type Tracht } from './prinz.ts';
import * as T from 'three';
import type { VRM } from '@pixiv/three-vrm';
const glatt = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
type RGB = [number, number, number];
/** Schmale Taille, Brust und schmale Schultern: formt das Oberteil des Grundkörpers. */
export function taille(vrm: VRM): void {
  const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
  vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh || !/Tops/.test(([m.material].flat()[0] as T.Material).name)) return; const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (fertig.has(P)) return; fertig.add(P); i4.copy(m.matrixWorld).invert(); const ix = m.geometry.index!, ids = new Set<number>(); for (let i = 0; i < ix.count; i++) ids.add(ix.getX(i));
    for (const i of ids) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = Math.abs(p.x), innen = 1 - glatt(.13, .19, x), t = innen * g(p.y - 1.15, .11); p.x *= 1 - .24 * t - .08 * innen * g(p.y - 1.34, .12); p.z *= 1 - .20 * t; if (p.z > 0) p.z += .030 * g(x - .058, .044) * g(p.y - 1.325, .050) * innen; if (x > .15) { const y0 = 1.415; p.y = y0 + (p.y - y0) * (1 - .16 * glatt(.15, .24, x)); p.z *= 1 - .16 * glatt(.15, .24, x); } p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; });
}
/** Schmales blasses Gesicht, dunkel um die Augen. Orte bezogen auf den Kopfknochen. */
export function antlitz(vrm: VRM, k: T.Vector3, haende: Tracht['haende'], HAUT: RGB, HOHL: RGB, LIPPE: RGB, mund = 9, dick = .0012): void {
  // Haut an Bauch, Hals und Fingern ist auf mehrere Netze verteilt, alle bekommen Kleid und Handschuhe
  vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Body_00_SKIN/.test(M.name) || !M.map) return; const n = bemale(m, M.map, haende, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
  const fertig = new Set<T.BufferAttribute>(), p = new T.Vector3(), i4 = new T.Matrix4(), g = (a: number, b: number) => Math.exp(-((a / b) ** 2));
  vrm.scene.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return;
    if (/Face/i.test(m.name + (m.parent?.name ?? ''))) { const P = m.geometry.getAttribute('position') as T.BufferAttribute; if (!fertig.has(P)) { fertig.add(P); i4.copy(m.matrixWorld).invert(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = p.x - k.x, y = p.y - k.y; p.x -= x * .03 * g(y + .0, .035) * glatt(.0, .05, p.z - k.z); p.y -= .003 * glatt(.030, -.045, y); p.applyMatrix4(i4); P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true; } }
    const M = [m.material].flat()[0] as unknown as { name: string; map?: T.Texture; shadeMultiplyTexture?: T.Texture }; if (!/Face_00_SKIN/.test(M.name) || !M.map) return;
    const n = bemale(m, M.map, q => { const X = Math.abs(q.x - k.x), y = q.y - k.y; if (q.z < k.z) return HAUT; if (X < .026 && Math.abs(y - (-.012 + mund * X * X)) < dick * (1 - (X / .026) ** 2 * (dick > .002 ? 1 : 0))) return LIPPE; return Math.hypot((X - .034) / .024, (y - .052) / .015) < 1 ? HOHL : HAUT; }, 1024, false); M.map = n; M.shadeMultiplyTexture = n; });
}
