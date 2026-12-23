/** Geräusche aus der Ton-KI des Auftraggebers. Je Boss ein Blatt `assets/ton_<name>.mp3`, geschnitten mit `tools/musik/toene.py`, das auch diese Zeilen ausgibt.
 *  Je Fassung: Anfang und Länge auf dem Blatt, dann der Einschlag ab ihrem Anfang (alles in Sekunden). */
export type Fassung = readonly [number, number, number];
export const AUFNAHMEN = {
  fee: { teller: [[0.05, 0.655, 0.015], [0.825, 0.31, 0.02]], ihrTeller: [[1.255, 0.635, 0.015], [2.01, 0.535, 0.015]], dreizehnter: [[2.665, 3.98, 0.03]], ranken: [[6.765, 1.2, 0.46], [8.085, 1.15, 0.46], [9.355, 1.02, 0.46]], blaetter: [[10.495, 1.335, 0.18], [11.95, 1.435, 0.28]], schlaeft: [[13.505, 2.36, 0.5], [15.985, 2.38, 0.4]], wacht: [[18.485, 1.62, 0.04], [20.225, 1.51, 0.04], [21.855, 1.24, 0.04]] },
} as const satisfies Record<string, Record<string, readonly Fassung[]>>;
export type Blatt = keyof typeof AUFNAHMEN;
const alle = new Map<string, readonly Fassung[]>(Object.entries(AUFNAHMEN).flatMap(([b, T]) => Object.entries(T).map(([n, f]) => [`${b}.${n}`, f as readonly Fassung[]] as const)));
/** Fassungen eines Geräuschs, Name mit Blatt davor: `fee.teller`. */
export const fassungen = (n: string): readonly Fassung[] | undefined => alle.get(n);
