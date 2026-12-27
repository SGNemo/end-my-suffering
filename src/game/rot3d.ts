/** Rotkappe: fünfte Heldin. Im Kampf steht ihre Zeichnung (heldblatt.ts), dieses schlichte Modell liefert nur Knochen und Umriss für Röntgen- und Lebkuchenbild.
 *  Schwarze Jacke, dunkelrote Kappe, Wolfspelz auf den Schultern, Axt mit kurzem Kopf. */
import { Held3D } from './held3d.ts';
import { ART_ROT } from './intro_rot.ts';
import type { Tracht } from './prinz.ts';
import type { WaffenId } from './haltung.ts';
import * as T from 'three';
type RGB = [number, number, number];
const PELZ: RGB = [66, 62, 64], JACKE: RGB = [26, 25, 29], HANDSCHUH: RGB = [20, 19, 22];
/** Holzstiel und kurzer, breiter Kopf. Nullpunkt = Hand, sie zeigt nach +y. */
function beil(): T.Group {
  const G = new T.Group(), s = new T.Mesh(new T.CylinderGeometry(.018, .022, 1.05, 10), new T.MeshBasicMaterial({ color: 0x4a3226 })), k = new T.Shape(); s.position.y = .26; k.moveTo(-.05, .62); k.lineTo(.05, .64); k.lineTo(.22, .54); k.quadraticCurveTo(.27, .72, .20, .90); k.lineTo(.05, .78); k.lineTo(-.05, .78); k.closePath();
  const b = new T.Mesh(new T.ExtrudeGeometry(k, { depth: .03, bevelEnabled: false }), new T.MeshBasicMaterial({ color: 0x8a8890 })); b.position.z = -.015; G.add(s, b); return G;
}
export class Rot3D extends Held3D {
  protected override tracht: Tracht = { jacke: p => p.y > 1.30 ? PELZ : JACKE, hose: () => [24, 23, 27], haende: p => Math.abs(p.x) > .36 && p.y > 1.1 ? HANDSCHUH : null, haar: { licht: 0x4a2c24, schatten: 0x1a0f0e, lang: [] }, iris: ART_ROT, schultern: 1.02, brauen: 0x2a1612, kante: [.55, .10, .04] };
  override nimm(_w: WaffenId): void { this.waffe = 'axt'; this.axt.clear(); this.axt.add(beil()); }
  protected override schneide(k: number): T.Vector3 { return new T.Vector3(.23, .54 + .36 * k, 0); }
  protected override schmuck(_k: T.Vector3): void { /* trägt keinen */ }
  override async lade(buf: ArrayBuffer): Promise<void> { await super.lade(buf); for (const m of [this.mantel.mesh, this.mantel.innen, this.mantel.rand]) m.visible = false; }
}
