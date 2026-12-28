/** Handgezeichnete Zeichen für Signale und Karten. */
import type { CardId, Sig, TroopId } from '../core/data.ts';
import Z from './zeichenorte.json' with { type: 'json' };
/** Formen der Zeichen. Zu sehen sind sie als geschmiedete Reliefs (assets/ui_zeichen.webp): nach jeder Änderung hier tools/art/ui/zeichen.py laufen lassen. */
const P: Record<string, string> = {
  kerze: '<path d="M24 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 4-7 7-13Z" fill="#ff9a35"/><path d="M24 10c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 2-3 3-6Z" fill="#fff0b8"/><path d="M16 25h16v17H16Z" fill="#efe4d0"/><path d="M16 25h16c0 4-3 3-4 6s-3 1-4-2-3 5-5 2-3-2-3-6Z" fill="#fffaf0"/><path d="M10 41h28v4H10Z" fill="#c79a3c"/>',
  muenze: '<circle cx="24" cy="24" r="19" fill="#d9b25a"/><circle cx="24" cy="24" r="14" fill="none" stroke="#7a5a22" stroke-width="2.6"/><path d="M24 13c5 0 8 3 8 8 0 3-1 4-3 5v5H19v-5c-2-1-3-2-3-5 0-5 3-8 8-8Z" fill="#fff1c4"/>',
  grab: '<path d="M12 42V19a12 12 0 0 1 24 0v23Z" fill="#8f9bb0"/><path d="M24 16v14M18 21h12" stroke="#20283a" stroke-width="3.400" stroke-linecap="round"/><path d="M4 40h40v5H4Z" fill="#4a3a2c"/>',
  schere: '<path d="M36 3 25 24l-3 7-4-2 3-7L31 2ZM12 3l11 21 3 7 4-2-3-7L17 2Z" fill="#dfe7f2"/><circle cx="15" cy="37" r="6" fill="none" stroke="#e3202c" stroke-width="4"/><circle cx="33" cy="37" r="6" fill="none" stroke="#e3202c" stroke-width="4"/>',
  fell: '<path d="M6 18v16c0 6 8 10 18 10s18-4 18-10V18Z" fill="#4a3a28"/><ellipse cx="24" cy="18" rx="18" ry="8" fill="#f4e6c4" stroke="#ffc832" stroke-width="3"/><path d="M6 24l7 17 7-14 7 16 7-16 7 12" fill="none" stroke="#ffc832" stroke-width="2"/><path d="M4 3l17 14M44 3L27 17" stroke="#a8783c" stroke-width="4" stroke-linecap="round"/>',
  wolfskopf: '<path d="M7 3l9 9h16l9-9 1 17-5 9-7 5-4 10h-4l-4-10-7-5-5-9Z" fill="#8a8690"/><path d="M12 22l8 3-2 3-5-2ZM36 22l-8 3 2 3 5-2Z" fill="#ff8a2a"/><path d="M20 38h8l-2 5h-4Z" fill="#17141a"/>',
  korb: '<path d="M10 22C10 4 38 4 38 22" fill="none" stroke="#b98a4c" stroke-width="4"/><path d="M4 22h40l-5 21H9Z" fill="#a8783c"/><path d="M8 29h32M9 36h30M17 23l2 19M31 23l-2 19" stroke="#5a3a18" stroke-width="2.500"/>',
  axt: '<path d="M40 5 43 8 21 33 15 28Z" fill="#dfe7f2"/><path d="M43 8 21 33 18 30.500Z" fill="#9fb0c8"/><path d="M10 25 23 38 20 41 7 28Z" fill="#e0a83c"/><path d="M13 33 15 35 8 43 5 40Z" fill="#5a3f8a"/>',
  tropfen: '<path d="M24 4c7 11 13 17 13 26a13 13 0 0 1-26 0C11 21 17 15 24 4Z" fill="#b8101c"/>',
  blitz: '<path d="M28 3 10 27h11l-4 18 21-27H26Z" fill="#ffc533"/><path d="M28 3 26 18h12" fill="none" stroke="#fff3c4" stroke-width="2"/>',
  herz: '<path d="M24 42C8 31 5 23 7 16c3-8 13-8 17 0 4-8 14-8 17 0 2 7-1 15-17 26Z" fill="#3c9a4c"/>',
  schild: '<path d="M24 4 41 10c1 17-4 28-17 35C11 38 6 27 7 10Z" fill="#17b8ab"/><path d="M24 9v30M12 20h24" stroke="#d8fffa" stroke-width="2.5"/>',
  bruch: '<path d="M22 5 7 10c-1 15 3 25 12 32l3-13-7-7 9-6Z" fill="#17b8ab"/><path d="m28 6 13 4c1 13-2 23-11 30l-1-11 5-8-8-4Z" fill="#0f8f8a"/>',
  schaedel: '<path d="M24 5c11 0 18 7 18 17 0 6-3 9-6 11v8H12v-8c-3-2-6-5-6-11C6 12 13 5 24 5Z" fill="#e9e2cf"/><circle cx="17" cy="23" r="5" fill="#15111c"/><circle cx="31" cy="23" r="5" fill="#15111c"/><path d="M24 28v4M19 36v5M24 36v5M29 36v5" stroke="#15111c" stroke-width="2.4"/>',
  scherben: '<path d="M24 24 6 14l4 14ZM24 24 22 3l10 7ZM24 24l20-9-3 13ZM24 24l14 17-13 3ZM24 24 9 41l1-10Z" fill="#7ff2e8"/>',
  getroffen: '<path d="M24 3l5 11 12-5-5 12 11 5-12 4 4 13-12-6-6 9-3-11-13 2 7-10L2 20l13-1-2-13Z" fill="#ff8a3c"/><circle cx="23" cy="24" r="6" fill="#fff0d8"/>',
  irr: '<path d="M24 5c8 9 11 16 9 24-2 8-8 9-9 16-1-7-7-8-9-16-2-8 1-15 9-24Z" fill="#8df5dd"/><circle cx="20" cy="25" r="2.6" fill="#0c1010"/><circle cx="28" cy="25" r="2.6" fill="#0c1010"/>',
  schirm: '<path d="M4 25C6 11 15 5 24 5s18 6 20 20c-4-3-8-3-10 0-3-3-7-3-10 0-3-3-7-3-10 0-2-3-6-3-10 0Z" fill="#6f9dff"/><path d="M24 25v14c0 5 7 5 7 0" fill="none" stroke="#dfe7ff" stroke-width="3"/>',
  beil: '<path d="M12 6h22l3 20H12Z" fill="#c3cede"/><path d="M12 6v36" stroke="#8a5a34" stroke-width="5" stroke-linecap="round"/>',
  zahn: '<path d="M6 12c10-6 26-6 36 0l-5 9-4-5-3 14-4-14h-4l-4 14-3-14-4 5Z" fill="#fff3d6"/>',
  egel: '<path d="M7 34c0-13 9-18 17-18 5 0 6-8 13-8 5 0 7 7 3 12-5 6-6 20-18 21C13 42 7 40 7 34Z" fill="#e0525e"/><circle cx="37" cy="13" r="3" fill="#15111c"/>',
  kroete: '<path d="M6 36c0-13 7-20 16-20 1-5 10-7 12 0 7 2 10 8 9 13-1 4-5 5-9 5l3 6H12Z" fill="#9aa0b0"/><circle cx="29" cy="16" r="4" fill="#15111c"/>',
  gift: '<path d="M18 3h12v5h-2v9l11 19c3 5 0 9-5 9H14c-5 0-8-4-5-9l11-19V8h-2Z" fill="#8f86a8"/><path d="M18 25h12l7 12c1 3 0 5-3 5H14c-3 0-4-2-3-5Z" fill="#a24bff"/><circle cx="20" cy="35" r="3" fill="#e9ccff"/><circle cx="28" cy="32" r="2.200" fill="#e9ccff"/>',
  feuer: '<path d="M22 2c3 9 15 14 15 28a13 13 0 0 1-26 0c0-6 3-9 5-13 2 2 3 4 4 7 3-6 4-14 2-22Z" fill="#ff5a14"/><path d="M25 20c3 5 6 8 6 13a7 7 0 0 1-14 0c0-4 3-5 4-8 2 1 3 2 3 4 1-3 1-6 1-9Z" fill="#ffd24a"/>',
  krit: '<path d="M24 2l4 16 16 6-16 6-4 16-4-16-16-6 16-6Z" fill="#ff6fae"/><circle cx="24" cy="24" r="5" fill="#fff"/>',
  tempo: '<path d="M6 10 22 24 6 38V28l5-4-5-4ZM24 10l18 14-18 14V28l5-4-5-4Z" fill="#f0b27a"/>',
  glocke: '<path d="M24 5c9 0 12 8 12 17 0 6 3 9 5 12H7c2-3 5-6 5-12 0-9 3-17 12-17Z" fill="#d79a3c"/><circle cx="24" cy="39" r="4.5" fill="#ffe0a0"/><path d="M17 14c1-3 3-4 5-4" stroke="#fff0c8" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
  kette: '<path d="M18 17h-5a7 7 0 0 0 0 14h5M30 17h5a7 7 0 0 1 0 14h-5M16 24h16" fill="none" stroke="#ffd98a" stroke-width="5" stroke-linecap="round"/>',
  schwert: '<path d="M42 4 44 6 42 14 20 34 14 28 34 6Z" fill="#dfe7f2"/><path d="M44 6 42 14 20 34 17 31Z" fill="#ff8a2e"/><path d="M8 24 24 40 21 43 5 27Z" fill="#c79a3c"/><path d="M12 33 15 36 8 43 5 40Z" fill="#5a4630"/>',
  kraehe: '<path d="M4 27 14 18c1-7 6-11 13-11 9 0 15 7 15 16 0 11-8 18-17 18-7 0-11-4-12-10Z" fill="#cfc6da"/><path d="M4 27 14 19l1 11Z" fill="#8d82a0"/><circle cx="26" cy="20" r="5" fill="#1a1226"/><circle cx="26" cy="20" r="2.200" fill="#b06bff"/>',
  schwan: '<path d="M6 40C8 22 20 9 43 6c-2 6-6 9-11 11 4 0 7-1 9-2-2 6-7 9-13 10 3 1 6 0 8-1-3 6-8 9-14 9-5 1-10 3-16 7Z" fill="#3a3848"/><path d="M6 40C8 22 20 9 43 6 26 12 14 24 6 40Z" fill="#ffd23c"/>',
  reh: '<path d="M19 22C10 19 7 12 8 4M13 17 4 14M29 22c9-3 12-10 11-18M35 17l9-3" fill="none" stroke="#c9a878" stroke-width="3.400" stroke-linecap="round"/><path d="M15 23 5 25l9 6 6 14h8l6-14 9-6-10-2-9-3Z" fill="#2f4a48"/><circle cx="18" cy="30" r="2.600" fill="#5cf0b0"/><circle cx="30" cy="30" r="2.600" fill="#5cf0b0"/>',
  falada: '<path d="M12 45C8 28 12 15 24 9l1-7 6 8c5 3 8 9 13 23 1 5-6 9-10 5L25 29c-1 6 0 11 3 16Z" fill="#3c3c4a"/><path d="M29 12c5 3 8 9 12 20l-4 2-9-13Z" fill="#efe9da"/><circle cx="25" cy="18" r="2.400" fill="#fff"/>',
  zinn: '<path d="M14 6h20l-2 22H16Z" fill="#3a4a5c"/><path d="M10 28h30l-4 5H13Z" fill="#20303f"/><path d="M24 2v12" stroke="#5cc8ff" stroke-width="4" stroke-linecap="round"/><path d="M15 34h18v5c0 5-4 7-9 7s-9-2-9-7Z" fill="#e6d6c6"/><path d="M19 38h3M27 38h3" stroke="#2f8fd0" stroke-width="2.600" stroke-linecap="round"/>',
  sense: '<path d="M34 5 20 45" stroke="#8a6238" stroke-width="4" stroke-linecap="round"/><path d="M36 7C22 3 9 9 3 24c9-8 19-10 31-8Z" fill="#d6dbe2"/><path d="M3 24C9 9 22 3 36 7" fill="none" stroke="#ff8a24" stroke-width="2"/>',
  ranke: '<path d="M10 44c-3-13 3-17 11-19s12-6 8-12-11-3-9 2" fill="none" stroke="#7a5a3c" stroke-width="5.500" stroke-linecap="round"/><path d="M9 31 2 27l8-2ZM22 26l3 8-8-6ZM31 18l9-1-7 6ZM25 8l1-7 5 6Z" fill="#c9a878"/><path d="M36 30c6-2 9 1 9 6-6 2-9-1-9-6Z" fill="#6fe05f"/>',
  milchzahn: '<path d="M15 7c4-1 6 2 9 2s5-3 9-2c8 2 7 13 3 19-2 5-1 16-5 16s-2-12-7-12-3 12-7 12-3-11-5-16C8 20 7 9 15 7Z" fill="#fff4e2"/><path d="M15 13c-2 3-1 6 0 8" fill="none" stroke="#c9b79a" stroke-width="2.6" stroke-linecap="round"/>',
  herzdunkel: '<path d="M24 42C8 31 5 23 7 16c3-8 13-8 17 0 4-8 14-8 17 0 2 7-1 15-17 26Z" fill="#2a1230" stroke="#ff3d5a" stroke-width="3"/><path d="m24 14-4 8 7 4-4 9" fill="none" stroke="#ff3d5a" stroke-width="2.6"/>',
  glut: '<path d="M25 3c2 9 13 14 13 27a14 14 0 0 1-28 0c0-7 5-10 7-16 3 3 4 5 4 8 4-5 5-12 4-19Z" fill="#ff7a2a"/><path d="M24 24c4 5 6 8 6 12a6 6 0 0 1-12 0c0-4 4-6 6-12Z" fill="#ffe08a"/>',
};
const zeichenLage = (k: string): string => { const i = Z.namen.indexOf(k); return `${(i % Z.spalten) / (Z.spalten - 1) * 100}% ${Math.floor(i / Z.spalten) / (Z.zeilen - 1) * 100}%`; };
export const icon = (k: string, cls = ''): string => P[k] ? `<svg class="i ${cls}" style="background-position:${zeichenLage(k)}" aria-hidden="true"></svg>` : '';
/** Auslöser und Folge. Ohne Auslöser wirkt die Karte immer und zeigt nur ein Zeichen. */
export const CARD_ICONS: Record<CardId, [string, string, string?, string?]> = {
  klinge: ['axt', 'tropfen'], adern: ['tropfen', 'tropfen', '', '+1'], durst: ['tropfen', 'herz'], henker: ['axt', 'tropfen', '5', '!'], ansteckung: ['schaedel', 'tropfen', '', '×2'], gewitter: ['axt', 'blitz', '3'],
  himmel: ['tropfen', 'blitz', '', 'alle'], wunde: ['blitz', 'tropfen'], groll: ['blitz', 'axt', '', '+'], funke: ['schaedel', 'blitz'], rausch: ['schaedel', 'axt'], ernte: ['schaedel', 'herz'], vergeltung: ['getroffen', 'axt'],
  haut: ['getroffen', 'schild'], ueberfluss: ['herz', 'schild'], funkenpanzer: ['schild', 'blitz'], schwer: ['schild', 'axt', '', '+'], scherben: ['bruch', 'scherben', '', 'alle'],
  flink: ['', 'tempo'], schleif: ['', 'axt', '', '+'], auge: ['', 'krit'], fell: ['', 'schild'], trommel: ['', 'zahn', '', '+'],
  doppel: ['axt', 'axt', '3', '×2'], schwung: ['', 'axt', '', '×3'], fahrt: ['axt', 'tempo', '', '+'], gnade: ['axt', 'schaedel'], meute: ['axt', 'zahn', '2'], schnitt: ['krit', 'tropfen', '', '×3'], donnerauge: ['krit', 'blitz'],
  giftklinge: ['axt', 'gift'], krallen: ['getroffen', 'gift'], eiter: ['tropfen', 'gift'], sporen: ['schaedel', 'gift', '', 'alle'], giftblitz: ['blitz', 'gift', '', '!'],
  brandaxt: ['axt', 'feuer', '2'], fackel: ['axt', 'feuer', '1', 'alle'], oel: ['axt', 'feuer', '', '+1'], funkenflug: ['feuer', 'feuer', '', 'alle'], blitzbrand: ['blitz', 'feuer'], kochblut: ['feuer', 'tropfen', '', '!'], stichflamme: ['feuer', 'gift', '', '!'], lunte: ['', 'feuer', '', '!'], phoenix: ['feuer', 'herz'],
  aderlass: ['', 'tropfen', '', '×2'], sturmauge: ['blitz', 'blitz', '', '+1'], klingentanz: ['axt', 'axt', '', '+1'], bollwerk: ['', 'schild', '', '×2'], pestbeule: ['', 'gift', '', '∞'], scharfrichter: ['', 'krit', '', '×3'], leitwolf: ['zahn', 'zahn', '', '+1'], zehren: ['herz', 'getroffen'],
  crescendo: ['kette', 'axt', '', '+'], blutmond: ['tropfen', 'axt'], himmelszorn: ['blitz', 'blitz', '6', 'alle'], pestbombe: ['gift', 'gift', '10', 'alle'], wirbel: ['axt', 'krit', '4', 'alle'], zweites: ['schaedel', 'herz', '', '1×'],
  glocke: ['', 'glocke', '', 'alle'], nachhall: ['kette', 'kette', '', '×2'], schwarz: ['', 'herzdunkel'],
  wachsklinge: ['kerze', 'feuer'], heisswachs: ['getroffen', 'feuer'], laternenglas: ['kerze', 'schild'], dochtschere: ['feuer', 'kerze', '', '+2'], ewigeslicht: ['', 'kerze', '', '3'],
  gezinkt: ['', 'muenze', '', '¾'], kehrseite: ['muenze', 'axt', '', '+'], straehne: ['krit', 'kette', '1', '×2'], russgewitter: ['krit', 'blitz', '3', '×3'], doppeltnichts: ['axt', 'muenze', '5', '×3'],
  frischeerde: ['grab', 'zahn', '', '+'], leichengift: ['grab', 'gift'], faulboden: ['gift', 'grab', '10'], massengrab: ['grab', 'axt', '3', '×3'], keinerliegt: ['', 'grab', '', '3×'],
  trommelwirbel: ['fell', 'tempo', '', '×2'], gleichschritt: ['fell', 'zahn'], donnerfell: ['fell', 'blitz', '', '!'], zugabe: ['schaedel', 'fell', '', '+1'], generalmarsch: ['fell', 'kette', '', '×½'],
  reisszahn: ['wolfskopf', 'zahn', '', '+1'], korb: ['wolfskopf', 'herz'], vomweg: ['kette', 'wolfskopf', '', '×2'], grossezaehne: ['kette', 'zahn', '8', '+'], wolfsstunde: ['', 'wolfskopf', '', '∞'],
  feinenadel: ['axt', 'tropfen', '2', '×2'], flickwerk: ['schere', 'schild'], doppelnaht: ['tropfen', 'tropfen', '', '+1'], kupferfaden: ['schere', 'blitz', '', 'alle'], meisterschere: ['', 'schere', '', '6'],
};
export const TROOP_ICON: Record<TroopId, string> = { egel: 'egel', priesterin: 'schirm', knecht: 'beil', kroete: 'kroete', wolf: 'zahn', irrlicht: 'irr', kraehe: 'kraehe', knochen: 'schwert', ranke: 'ranke', schwan: 'schwan', reh: 'reh', falada: 'falada', zinn: 'zinn', maeher: 'sense' };
export const COL: Record<Sig, string> = { treffer: '#e8813a', blutung: '#e3202c', blitz: '#ffc533', schild: '#1fd0c0', heilung: '#6fe05f', tod: '#cfc7b4', gift: '#b06bff', krit: '#ff6fae', trupp: '#f0c48a', feuer: '#ff6a1f' };
