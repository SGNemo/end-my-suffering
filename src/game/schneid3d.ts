/** Der Schneider: vierter Held. Im Kampf steht seine Zeichnung (heldblatt.ts), dieses schlichte Modell liefert nur Knochen und Umriss für Röntgen- und Lebkuchenbild.
 *  Weißes Hemd mit hochgekrempelten Ärmeln, schwarze Weste, zurückgebundenes Haar, Riesenschere. */
import { Held3D } from './held3d.ts';
import { ART_SCHNEID } from './intro_schneid.ts';
import type { Tracht } from './prinz.ts';
import type { WaffenId } from './haltung.ts';
import * as T from 'three';
type RGB = [number, number, number];
const HAUT: RGB = [206, 164, 140], HEMD: RGB = [214, 212, 220], WESTE: RGB = [32, 30, 36];
/** Zwei Klingen, eine Schraube, zwei Griffe. Nullpunkt = Hand, sie zeigt nach +y. */
function schere(): T.Group {
  const G = new T.Group(), M = new T.MeshBasicMaterial({ color: 0x9a98a4 });
  for (const s of [-1, 1]) { const k = new T.Shape(); k.moveTo(-.03, .12); k.lineTo(.035, .12); k.lineTo(.028, .70); k.lineTo(-.005, .98); k.closePath(); const b = new T.Mesh(new T.ExtrudeGeometry(k, { depth: .012, bevelEnabled: false }), M); b.rotation.z = -.10 * s; b.position.set(0, .06, s * .008); const ring = new T.Mesh(new T.TorusGeometry(.075, .014, 8, 28), M); ring.scale.y = 1.35; ring.position.set(.085 * s, -.02, s * .008); G.add(b, ring); }
  return G;
}
export class Schneid3D extends Held3D {
  protected override tracht: Tracht = { jacke: p => Math.abs(p.x) < .17 ? Math.abs(p.x) < .05 && p.y > 1.28 ? HEMD : WESTE : Math.abs(p.x) > .36 ? HAUT : HEMD, hose: () => [30, 29, 34], haende: p => Math.abs(p.x) > .36 && p.y > 1.1 ? HAUT : null, haar: { licht: 0x3a2622, schatten: 0x140c0e, lang: [] }, iris: ART_SCHNEID, schultern: 1.14, brauen: 0x1a1012, kante: [.42, .06, .10] };
  override nimm(_w: WaffenId): void { this.waffe = 'schere'; this.axt.clear(); this.axt.add(schere()); }
  protected override schneide(k: number): T.Vector3 { return new T.Vector3(0, .18 + .8 * k, 0); }
  protected override schmuck(_k: T.Vector3): void { /* trägt keinen */ }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) m.visible = false; }
}
