/** Iris der Heldenfigur, gemalt statt aus dem Modell: dunkler Rand, Schatten vom Lid, kristallene Flächen, die nach unten hin glühen, harte Lichtpunkte.
 *  Aufteilung wie die Textur des Modells: zwei Augen nebeneinander auf 2:1. */
const TAU = Math.PI * 2;
export function iris(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d')!, R = 214;
  for (const [x, y] of [[522, 484], [1526, 484]] as const) {
    const z = (i: number, k: number) => Math.abs(Math.sin(i * 91.3 + k * 47.9) * 43758.5) % 1, kreis = (r: number, X = 0, Y = 0) => { g.beginPath(); g.arc(X, Y, r, 0, TAU); }; g.save(); g.translate(x, y); g.scale(.96, 1);
    kreis(R); g.fillStyle = '#120309'; g.fill(); kreis(R * .93); g.clip();
    const f = g.createLinearGradient(0, -R, 0, R); for (const [s, q] of [[0, '#2a0614'], [.28, '#6b1410'], [.5, '#d2520c'], [.7, '#ffab17'], [.88, '#ffe45e'], [1, '#fff6c4']] as const) f.addColorStop(s, q); g.fillStyle = f; g.fillRect(-R, -R, 2 * R, 2 * R);
    // Kristallflächen: spitze Keile vom Rand zur Pupille, unten hell, oben dunkel
    for (let i = 0; i < 46; i++) { const a = (i + .8 * z(i, 1)) / 46 * TAU, unten = Math.sin(a) * .5 + .5, b = .03 + .05 * z(i, 2), r0 = R * (.40 + .16 * z(i, 3)), r1 = R * (.80 + .16 * z(i, 4)); g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a - b) * r1, Math.sin(a - b) * r1); g.lineTo(Math.cos(a + b) * r1, Math.sin(a + b) * r1); g.closePath(); g.fillStyle = i % 3 ? `rgba(255,${200 + 50 * unten | 0},${90 + 120 * unten | 0},${.10 + .55 * unten * z(i, 5)})` : `rgba(90,8,20,${.30 + .25 * (1 - unten)})`; g.fill(); }
    // Glut als Sichel unten, ein Hauch Rosa am Rand gegen das Gold
    g.globalCompositeOperation = 'lighter'; const l = g.createRadialGradient(0, R * .62, 0, 0, R * .62, R * .75); l.addColorStop(0, 'rgba(255,220,110,.85)'); l.addColorStop(.5, 'rgba(255,130,20,.35)'); l.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = l; g.fillRect(-R, -R, 2 * R, 2 * R); g.globalCompositeOperation = 'source-over';
    g.lineWidth = R * .05; g.strokeStyle = 'rgba(255,92,150,.8)'; g.beginPath(); g.arc(0, 0, R * .87, .16 * Math.PI, .84 * Math.PI); g.stroke();
    // Pupille mit glühendem Saum
    g.save(); g.scale(.78, 1); kreis(R * .40); g.fillStyle = '#ff7a12'; g.fill(); kreis(R * .355); g.fillStyle = '#0a0206'; g.fill(); g.restore();
    // Schatten des Lids, harte Kante
    g.fillStyle = 'rgba(20,3,22,.72)'; g.beginPath(); g.moveTo(-R * 1.1, -R * 1.1); g.lineTo(R * 1.1, -R * 1.1); g.lineTo(R * 1.1, -R * .12); g.quadraticCurveTo(0, -R * .52, -R * 1.1, -R * .12); g.fill();
    // Lichtpunkte: groß oben, klein gegenüber, schmaler Bogen
    g.fillStyle = '#fff'; g.save(); g.translate(-R * .36, -R * .24); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, R * .15, R * .24, 0, 0, TAU); g.fill(); g.restore(); kreis(R * .075, R * .40, R * .38); g.fill(); kreis(R * .04, R * .26, R * .56); g.fill();
    g.restore();
  }
  return c;
}
