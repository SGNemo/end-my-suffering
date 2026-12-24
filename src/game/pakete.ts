/** Bilder, die erst bei Bedarf geladen werden. Der Bau (`tools/build.mjs`) sortiert danach, `nachschub.ts` lädt danach.
 *  Was hier nicht steht, ist von Anfang an da: Ein vergessener Eintrag kostet nur Ladezeit beim Start, kaputt geht nichts. */
export const PAKETE: Record<string, string[]> = {
  // Orte: Boden, Kulissen, Gegner, Landschaft der Map
  burg: ['sfig_', 'ort_schloss'], schloss: ['boden_schloss_', 'platz_schloss_', 'sumg_'], dach: ['boden_dach_', 'platz_dach_', 'dumg_'], lebkuchen: ['boden_lebkuchen_', 'platz_lebkuchen_', 'lumg_', 'lfig_', 'ort_lebkuchen'],
  stadt: ['boden_stadt_', 'platz_stadt_', 'tumg_', 'ort_stadt'], stadtvolk: ['tfig_'], hoehle: ['boden_hoehle_', 'platz_hoehle_', 'humg_', 'ort_hoehle'],
  schlaf: ['boden_schlaf_', 'platz_schlaf_', 'fumg_', 'dfig_', 'ort_schlaf'],
  // Schauplätze der Ereignisse (szenen.ts)
  ereignisse: ['p_ereignis_'],
  // Bosse: Intro und eigene Gegenstände
  gloeckner: ['p_glocke', 'p_puppe_gloeckner', 'p_intro_gloeckner_'], altwolf: ['p_altwolf_', 'p_intro_wolf_'], dasirrlicht: ['p_intro_irrlicht_'],
  koenigin: ['p_puppe_koenigin', 'p_spiegel_rahmen', 'p_scherben', 'p_intro_koenigin_'], hexe: ['p_intro_hexe_', 'hfig_'], sandmann: ['p_intro_sandmann_'], blaubart: ['p_intro_blaubart_', 'gumg_', 'platz_gang_'],
  faenger: ['p_intro_faenger_', 'p_noten'], rumpel: ['p_intro_rumpel_'], zahnfee: ['p_intro_zahnfee_', 'p_fee_dinge', 'p_fee_fluegel'], fee: ['p_intro_fee_', 'p_fee_rose'], tod: ['p_intro_tod_'],
};
/** Welche Pakete ein Schauplatz braucht. In der Kerzenhöhle kämpfen Gegner aus Schloss und Stadt. */
export const ORTPAKETE: Record<string, string[]> = { wald: [], schloss: ['burg', 'schloss'], dach: ['burg', 'dach'], schlaf: ['schlaf'], lebkuchen: ['lebkuchen'], stadt: ['stadt', 'stadtvolk'], hoehle: ['hoehle', 'burg', 'stadtvolk'] };
/** Paket einer Datei oder null, wenn sie beim Start dabei ist. */
export const paketVon = (datei: string): string | null => Object.keys(PAKETE).find(p => PAKETE[p]!.some(a => datei.startsWith(a))) ?? null;
