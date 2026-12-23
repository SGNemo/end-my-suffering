/** Geräusche aus der Ton-KI des Auftraggebers. Je Boss ein Blatt `assets/ton_<name>.mp3`, geschnitten mit `tools/musik/toene.py`, das auch diese Zeilen ausgibt.
 *  Je Fassung: Anfang und Länge auf dem Blatt, dann der Einschlag ab ihrem Anfang (alles in Sekunden). */
export type Fassung = readonly [number, number, number];
export const AUFNAHMEN = {
  blaubart: { schluessel: [[0.05, 1.7, 0.96], [1.87, 1.75, 0.92], [3.74, 1.77, 0.845]], riegel: [[5.63, 0.385, 0.057], [6.135, 0.44, 0.034], [6.695, 0.385, 0.053], [7.2, 0.442, 0.053]], tuer: [[7.762, 2.55, 1.015], [10.432, 2.49, 1.045], [13.042, 2.44, 1.005]], absetzen: [[15.602, 0.702, 0.018], [16.423, 0.75, 0.022], [17.293, 0.75, 0.022]] },
  fee: { teller: [[0.05, 0.655, 0.015], [0.825, 0.31, 0.02]], ihrTeller: [[1.255, 0.635, 0.015], [2.01, 0.535, 0.015]], dreizehnter: [[2.665, 3.98, 0.03]], ranken: [[6.765, 1.2, 0.46], [8.085, 1.15, 0.46], [9.355, 1.02, 0.46]], blaetter: [[10.495, 1.335, 0.18], [11.95, 1.435, 0.28]], schlaeft: [[13.505, 2.36, 0.5], [15.985, 2.38, 0.4]], wacht: [[18.485, 1.62, 0.04], [20.225, 1.51, 0.04], [21.855, 1.24, 0.04]] },
  sandmann: { sand: [[0.05, 2.4, 0.0], [2.57, 1.7, 0.0], [4.39, 2.1, 0.0]], lid: [[6.61, 0.93, 0.555], [7.66, 0.83, 0.28], [8.61, 0.93, 0.38]], weht: [[9.66, 0.95, 0.5], [10.73, 0.95, 0.5]], auge: [[11.8, 1.0, 0.7], [12.92, 1.2, 0.7]], plopp: [[14.24, 0.292, 0.014], [14.652, 0.345, 0.017], [15.117, 0.28, 0.008]], sackriss: [[15.517, 0.87, 0.03], [16.507, 0.64, 0.02]] },
} as const satisfies Record<string, Record<string, readonly Fassung[]>>;
export type Blatt = keyof typeof AUFNAHMEN;
const alle = new Map<string, readonly Fassung[]>(Object.entries(AUFNAHMEN).flatMap(([b, T]) => Object.entries(T).map(([n, f]) => [`${b}.${n}`, f as readonly Fassung[]] as const)));
/** Fassungen eines Geräuschs, Name mit Blatt davor: `fee.teller`. */
export const fassungen = (n: string): readonly Fassung[] | undefined => alle.get(n);
