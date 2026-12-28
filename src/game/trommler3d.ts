/** Grundkörper des Trommlers für Röntgen-, Lebkuchen- und Nahbilder. Im Kampf liegt seine Zeichnung darüber (heldblatt.ts). */
import { ART_TROMM } from './intro_tromm.ts';
import { Held3D } from './held3d.ts';
import type { Tracht } from './prinz.ts';
import type { WaffenId } from './haltung.ts';
import * as T from 'three';
type RGB = [number, number, number];
const MANTEL: RGB = [30, 29, 31], KRAGEN: RGB = [22, 21, 23], BINDE: RGB = [170, 160, 142];
/** Ein Trommelstock mit rundem Kopf. Nullpunkt = Hand, er zeigt nach +y. */
function stock(): T.Group {
  const G = new T.Group(), M = new T.MeshBasicMaterial({ color: 0x5a3a26 }), s = new T.Mesh(new T.CylinderGeometry(.010, .014, .58, 10), M), k = new T.Mesh(new T.SphereGeometry(.024, 12, 10), M); s.position.y = .17; k.position.y = .47; k.scale.y = 1.3; G.add(s, k); return G;
}
export class Trommler3D extends Held3D {
  protected override tracht: Tracht = { jacke: p => p.y > 1.42 ? KRAGEN : MANTEL, hose: () => [24, 23, 25], haende: p => p.x > .36 && p.y > 1.1 ? BINDE : null, haar: { licht: 0xd8b878, schatten: 0x7a5c34, lang: [] }, iris: ART_TROMM, schultern: 1.08, brauen: 0x6a4c2a, kante: [.50, .38, .06] };
  override nimm(_w: WaffenId): void { this.waffe = 'trommel'; this.axt.clear(); this.axt.add(stock()); }
  protected override schneide(k: number): T.Vector3 { return new T.Vector3(0, .20 + .26 * k, 0); }
  protected override schmuck(_k: T.Vector3): void { /* trägt keinen */ }
}
