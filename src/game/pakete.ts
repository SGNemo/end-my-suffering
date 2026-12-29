/** Bilder, die erst bei Bedarf geladen werden. Der Bau (`tools/build.mjs`) sortiert danach, `nachschub.ts` lädt danach.
 *  Was hier nicht steht, ist von Anfang an da: Ein vergessener Eintrag kostet nur Ladezeit beim Start, kaputt geht nichts. */
export const PAKETE: Record<string, string[]> = {
  // Riese und Kröte kommen im Wald erst ab dem zweiten Feld, Ratte und Scheuche sind von Anfang an da
  waldtief: ['geg_riese_', 'geg_moorkroete_'],
  // Gegner, die sich viele Orte leihen
  muhme: ['geg_roggenmuhme_'], spinne: ['geg_spindelspinne_'], butze: ['geg_butzemann_'], koehler: ['geg_koehler_'],
  // Von der Tinte befallen: überall im ersten Akt
  amt: ['geg_schreiber_', 'geg_pfaender_', 'geg_siegelkaefer_', 'geg_leierkastenmann_', 'geg_schuldtruhe_', 'geg_waeger_', 'geg_wachsmann_', 'geg_aktenmotte_'],
  hof: ['geg_herold_', 'geg_zofe_', 'geg_henker_', 'geg_hofgans_', 'geg_lehnstuhl_', 'geg_leibjaeger_', 'geg_leermantel_', 'geg_mundschenk_'],
  tinte: ['geg_torfmann_', 'geg_tintenhirsch_', 'geg_galgenrabe_', 'geg_alraune_', 'geg_weidenkerl_'],
  // Orte: Boden, Kulissen, Gegner, Landschaft der Map. Der Wald selbst ist beim Start dabei, das Moor kommt gleich danach
  moor: ['boden_moor_', 'platz_moor_'],
  burg: ['sfig_', 'geg_apfel_', 'geg_kerze_', 'geg_ritter_'], schloss: ['boden_schloss_', 'platz_schloss_', 'sumg_', 'weg_schloss_'], dach: ['boden_dach_', 'platz_dach_', 'dumg_', 'weg_dach_'], lebkuchen: ['boden_lebkuchen_', 'platz_lebkuchen_', 'lumg_', 'weg_lebkuchen_'], naschvolk: ['lfig_', 'geg_lebmann_', 'geg_gummi_', 'geg_nussknacker_'], theater: ['platz_theater_', 'weg_theater_'],
  stadt: ['boden_stadt_', 'platz_stadt_', 'tumg_', 'weg_stadt_'], stadtvolk: ['tfig_', 'geg_pfeifratte_', 'geg_waechter_', 'geg_musikanten_'], hoehle: ['boden_hoehle_', 'platz_hoehle_', 'humg_', 'weg_hoehle_'],
  schlaf: ['boden_schlaf_', 'platz_schlaf_', 'fumg_', 'dfig_', 'geg_kuechenjunge_', 'geg_wachhund_', 'geg_koch_', 'weg_schlaf_'],
  hoelle: ['platz_hoelle_', 'weg_hoelle_'], gruft: ['platz_gruft_', 'weg_gruft_'], speicher: ['platz_speicher_'],
  winter: ['platz_winter_', 'weg_winter_'], hohlweg: ['platz_hohlweg_', 'weg_hohlweg_'], heinrich: ['p_blatt_heinrich', 'p_heinrich_', 'p_intro_heinrich_'], frost: ['p_blatt_frost', 'p_intro_frost_', 'p_frost_eis'],
  dorf: ['platz_dorf_'], menschenfresser: ['p_blatt_menschenfresser', 'p_intro_menschenfresser_'],
  dorn: ['platz_dorn_', 'weg_dorn_'], hans: ['p_blatt_hans', 'p_intro_hans_', 'p_hans_stacheln'],
  machandelhof: ['platz_machandel_'], machandel: ['p_blatt_machandel', 'p_intro_machandel_', 'p_machandel_'],
  birken: ['platz_birken_'], rosen: ['platz_rosen_'], schwestern: ['p_blatt_schnee', 'p_blatt_rosenrot', 'p_intro_schwestern_', 'p_schwestern_'], einhorn: ['p_blatt_einhorn', 'p_intro_einhorn_', 'p_einhorn_'],
  teich: ['platz_teich_', 'weg_teich_'], nixe: ['p_blatt_nixe', 'p_intro_nixe_', 'p_nixe_'],
  // Schauplätze der Ereignisse (szenen.ts)
  ereignisse: ['p_ereignis_'],
  // Gefährten, die erst nach einigen Runs frei werden (gefaehrten.ts)
  freunde: ['p_pose_kraehe', 'p_pose_knochen', 'p_pose_ranke', 'p_pose_schwan', 'p_pose_reh', 'p_pose_falada', 'p_pose_zinn', 'p_pose_maeher'],
  // Alle Helden außer dem Kerzenprinzen: Totengräber und Rußgänger, damit der Start klein bleibt (Heldenwahl und `figur()` warten darauf). Schneider, Rotkappe und Trommler werden erst nach zwei, drei und vier Bossen frei, die eigenen Karten der Helden braucht erst ein Run (`heldenBilder`)
  helden: ['p_blatt_grab', 'p_nah_grab_', 'p_blatt_russ', 'p_nah_russ_', 'p_blatt_schneid', 'p_intro_schneid_', 'p_nah_schneid_', 'p_schere_', 'p_blatt_rot', 'p_intro_rot_', 'p_nah_rot_', 'p_rachen_', 'p_blatt_tromm', 'p_intro_tromm_', 'p_nah_tromm_', 'wahl_tromm', 'wahlort_tromm', 'wahl_rot', 'wahlort_rot', 'wahl_schneid', 'wahlort_schneid', ...['wachsklinge', 'heisseswachs', 'laternenglas', 'dochtschere', 'ewigeslicht', 'gezinkt', 'kehrseite', 'straehne', 'russgewitter', 'doppeltnichts', 'frischeerde', 'leichengift', 'faulerboden', 'massengrab', 'keinerliegt', 'feinenadel', 'flickwerk', 'doppelnaht', 'kupferfaden', 'meisterschere', 'trommelwirbel', 'gleichschritt', 'donnerfell', 'zugabe', 'generalmarsch', 'reisszahn', 'korb', 'vomweg', 'grossezaehne', 'wolfsstunde'].map(k => `karte_${k}.`)],
  // Fotos der Builds im Herdfeuer (`herdBilder`)
  herd: ['p_build_'],
  // Zweites Aussehen der Gefährten, sobald sie ausgebaut sind (gefaehrten.ts), und ihre Einblendungen (ruf.ts)
  ausbau: ['p_pose_egel2', 'p_pose_knecht2', 'p_pose_kroete2', 'p_pose_wolf2', 'p_pose_priesterin2', 'p_pose_irrlicht2', 'p_priesterin2', 'p_wolf2', 'p_irrlicht2', 'p_schwan2', 'p_reh2', 'p_falada2', 'p_zinn2', 'p_maeher2', 'p_ruf_'],
  // Anfang, Sieg und Niederlage (geschichte.ts)
  geschichte: ['p_story_'],
  // Bosse: Intro und eigene Gegenstände
  gloeckner: ['p_glocke', 'p_blatt_gloeckner', 'p_intro_gloeckner_'], altwolf: ['p_blatt_altwolf', 'p_intro_wolf_'], dasirrlicht: ['p_blatt_irrlicht', 'p_intro_irrlicht_'],
  koenigin: ['p_blatt_koenigin', 'p_spiegel_', 'p_scherben', 'p_intro_koenigin_'], hexe: ['p_blatt_hexe', 'p_intro_hexe_', 'hfig_'], sandmann: ['p_blatt_sandmann', 'p_intro_sandmann_'], blaubart: ['p_blatt_blaubart', 'p_intro_blaubart_', 'gumg_', 'platz_gang_'],
  marionette: ['p_blatt_marionette', 'p_marionette_puppen', 'p_intro_marionette_'],
  faenger: ['p_blatt_faenger', 'p_intro_faenger_', 'p_noten'], rumpel: ['p_blatt_rumpel', 'p_intro_rumpel_'], zahnfee: ['p_blatt_zahnfee', 'p_intro_zahnfee_', 'p_fee_dinge'], fee: ['p_blatt_fee', 'p_intro_fee_', 'p_fee_rose'], tod: ['p_blatt_tod', 'p_intro_tod_'],
  brunnen: ['platz_brunnen_'], froschkoenig: ['p_blatt_froschkoenig', 'p_intro_froschkoenig_', 'p_frosch_'],
  thronsaal: ['platz_thronsaal_', 'weg_thronsaal_'], kater: ['p_blatt_kater', 'p_intro_kater_'],
  ballsaal: ['platz_ballsaal_', 'weg_ballsaal_'], taenzerin: ['p_blatt_taenzerin', 'p_intro_taenzerin_'],
  kueste: ['platz_kueste_'], dielen: ['weg_speicher_'], ilsebill: ['p_blatt_ilsebill', 'p_ilse_', 'p_intro_ilsebill_'],
  maus: ['p_blatt_maus', 'p_maus_', 'p_intro_maus_'],
  geist: ['p_blatt_geist', 'p_geist_', 'p_intro_geist_'],
  teufel: ['p_blatt_teufel', 'p_teufel_', 'p_intro_teufel_'],
};
/** Welche Pakete ein Schauplatz braucht. In der Kerzenhöhle kämpfen Gegner aus Schloss und Stadt. */
export const ORTPAKETE: Record<string, string[]> = { kueste: ['amt', 'kueste', 'dielen', 'stadtvolk', 'schlaf', 'spinne'], wald: ['waldtief', 'moor', 'muhme', 'koehler', 'tinte'], schloss: ['hof', 'burg', 'schloss'], dach: ['hof', 'burg', 'dach'], schlaf: ['amt', 'schlaf', 'spinne'], lebkuchen: ['hof', 'lebkuchen', 'naschvolk'], theater: ['hof', 'theater', 'naschvolk', 'burg', 'spinne'], stadt: ['amt', 'stadt', 'stadtvolk', 'butze'], winter: ['waldtief', 'winter', 'muhme', 'koehler', 'tinte'], hohlweg: ['hof', 'hohlweg', 'burg', 'stadtvolk', 'muhme', 'butze', 'koehler'], thronsaal: ['hof', 'thronsaal', 'waldtief', 'burg', 'stadtvolk', 'butze'], gruft: ['amt', 'gruft', 'burg', 'stadtvolk', 'schlaf', 'spinne', 'butze'], speicher: ['amt', 'speicher', 'dielen', 'naschvolk', 'stadtvolk', 'schlaf', 'spinne', 'butze'], dorn: ['waldtief', 'dorn', 'muhme', 'koehler', 'tinte'], birken: ['waldtief', 'birken', 'muhme', 'koehler', 'tinte'], rosen: ['waldtief', 'rosen', 'winter', 'muhme', 'koehler', 'tinte'], machandel: ['waldtief', 'machandelhof', 'muhme', 'koehler', 'tinte'], teich: ['waldtief', 'teich', 'muhme', 'koehler', 'tinte'], hoehle: ['hoehle', 'burg', 'stadtvolk'], hoelle: ['amt', 'hoelle', 'burg', 'schlaf', 'koehler'], brunnen: ['hof', 'brunnen', 'waldtief', 'burg', 'stadtvolk', 'moor', 'teich'], ballsaal: ['amt', 'ballsaal', 'burg', 'stadtvolk', 'schlaf'], /* Boden der Karte von der Stadt */ dorf: ['hof', 'dorf', 'stadt', 'stadtvolk', 'muhme', 'butze'] };
/** Paket einer Datei oder null, wenn sie beim Start dabei ist. */
export const paketVon = (datei: string): string | null => Object.keys(PAKETE).find(p => PAKETE[p]!.some(a => datei.startsWith(a))) ?? null;
