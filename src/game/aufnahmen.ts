/** Geräusche aus der Ton-KI des Auftraggebers. Je Boss ein Blatt `assets/ton_<name>.mp3`, geschnitten mit `tools/musik/toene.py`, das auch diese Zeilen ausgibt.
 *  Je Fassung: Anfang und Länge auf dem Blatt, dann der Einschlag ab ihrem Anfang (alles in Sekunden). */
export type Fassung = readonly [number, number, number];
export const AUFNAHMEN = {
  sandmann: { sand: [[0.05, 2.4, 0.0], [2.57, 1.7, 0.0], [4.39, 2.1, 0.0]], lid: [[6.61, 0.93, 0.555], [7.66, 0.83, 0.28], [8.61, 0.93, 0.38]], weht: [[9.66, 0.95, 0.5], [10.73, 0.95, 0.5]], auge: [[11.8, 1.0, 0.7], [12.92, 1.2, 0.7]], plopp: [[14.24, 0.292, 0.014], [14.652, 0.345, 0.017], [15.117, 0.28, 0.008]], sackriss: [[15.517, 0.87, 0.03], [16.507, 0.64, 0.02]] },
} as const satisfies Record<string, Record<string, readonly Fassung[]>>;
export type Blatt = keyof typeof AUFNAHMEN;
const alle = new Map<string, readonly Fassung[]>(Object.entries(AUFNAHMEN).flatMap(([b, T]) => Object.entries(T).map(([n, f]) => [`${b}.${n}`, f as readonly Fassung[]] as const)));
/** Fassungen eines Geräuschs, Name mit Blatt davor: `fee.teller`. */
export const fassungen = (n: string): readonly Fassung[] | undefined => alle.get(n);
