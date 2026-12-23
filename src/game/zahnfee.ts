/** Die Zahnfee: als Händlerin im Shop lieb und freundlich, Augen ruhig ohne Glühen (Bild p_gross_zahnfee, Eintrag in GROSS in held_gross.ts). */
import { augenart, irisAus } from './auge.ts';
export const ZAHNFEE_AUGEN = augenart({ iris: irisAus('#ff2ad0', '#a030ff'), pupille: 'oval', haut: { licht: '#b3a6a6', schatten: '#8d7a7e', tief: '#1c1220', glut: '#ff5ab8' }, haar: { dunkel: '#0a0a10', bahn: '#17161f', hell: '#35323f', kante: '#ff3a9a' }, schimmer: '#c04a90', licht: ['#fff0fa', '#ff9ade', '#ff3ab8'] });
