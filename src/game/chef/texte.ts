/** Alle Texte zu den Bossen und den Orten dazwischen. */
import type { ChefId, Run } from '../../core/run.ts';
import type { Schauplatz } from '../../core/map.ts';

export interface Cheftext {
  name: string; kurz: string;
  /** Unter dem Namen beim Auftritt, am Bossfeld der Karte, einmaliger Hinweis im Kampf. */ auftritt: string; weg: string; tipp?: string;
  /** Überschrift nach dem Sieg über ihn. */ sieg: string;
  /** Rat, wenn man an ihm gescheitert ist. */ rat: string;
}
export const CHEFTEXT: Record<ChefId, Cheftext> = {
  gloeckner: { name: 'Der Glöckner im Moor', kurz: 'der Glöckner', auftritt: 'Erst schickt er seine Meute. Solange sie steht, ist er unantastbar.', weg: 'Hier endet jeder Weg im Moor. Erst schickt er seine Meute, dann kommt er selbst.', sieg: 'Der Glöckner schweigt', rat: 'Mehr Leben vom Herdfeuer hilft hier sehr.' },
  altwolf: { name: 'Der Lahme Wolf', kurz: 'der Lahme Wolf', auftritt: 'Er hinkt, aber er beißt. Reiß seine Naht auf.', weg: 'Er hinkt und beißt schwer. Unter deinen Treffern reißt seine Naht auf. Dann steckt er mehr ein, wird aber schneller.', tipp: 'Jeder Treffer zerrt an der Naht. Ist sie offen, steckt der Wolf mehr ein, beißt aber schneller.', sieg: 'Der Wolf legt sich hin', rat: 'Reißt seine Naht auf, wird er schneller. Heb dir Schild und Heilung für dann auf.' },
  dasirrlicht: { name: 'Das Irrlicht', kurz: 'das Irrlicht', auftritt: 'Viele Lichter, nur eines ist echt.', weg: 'Seine kleinen Lichter sind Köder, und deine Gefährten fallen darauf herein. Ketten über viele Gegner finden das echte.', tipp: 'Deine Gefährten schlagen auf Köder. Trifft eine Kette viele Lichter zugleich, zeigt sich das echte und ist kurz schutzlos.', sieg: 'Das Moor ist wieder dunkel', rat: 'Ketten, die viele Gegner zugleich treffen, finden das echte Licht.' },
  koenigin: { name: 'Die Spiegelkönigin', kurz: 'die Spiegelkönigin', auftritt: 'Ihr Spiegel schützt sie. Zerbrich ihn mit langen Ketten.', weg: 'Ihr Spiegel schützt sie und wirft deine Karten zurück. Lange Ketten zerbrechen ihn.', tipp: 'Lange Ketten machen Risse in den Spiegel. Ist er zerbrochen, ist die Königin kurz schutzlos. Danach setzt er sich wieder zusammen.', sieg: 'Der Spiegel ist blind', rat: 'Lange Ketten zerbrechen ihren Spiegel.' },
  hexe: { name: 'Die Knusperhexe', kurz: 'die Knusperhexe', auftritt: 'Sie füttert deine Gefährten. Rate, warum.', weg: 'Sie mästet deine Gefährten, bis sie stark sind, und holt sich dann den stärksten. Brich den Ofen auf, bevor er zugeht.', tipp: 'Lebkuchen macht deine Gefährten wirklich stärker. Landet einer im Ofen, befreien Treffer auf den Ofen ihn wieder.', sieg: 'Der Ofen ist aus', rat: 'Viel Schaden auf den Ofen holt deinen Gefährten zurück, und er bleibt stark.' },
  sandmann: { name: 'Der Sandmann', kurz: 'der Sandmann', auftritt: 'Schlaf ruhig. Er braucht nur deine Augen.', weg: 'Er stiehlt dir und deinen Gefährten Augen. Wem eins fehlt, der trifft nur jedes zweite Mal. Starke Ketten reißen seinen Sack auf.', tipp: 'Starke Ketten reißen den Sack auf, dann bekommt ihr eure Augen zurück.', sieg: 'Alle Augen sind wieder zu', rat: 'Eine einzige Kette mit viel Schaden reißt seinen Sack auf. Viele kleine helfen hier wenig.' },
  teufel: { name: 'Der Teufel mit den drei goldenen Haaren', kurz: 'der Teufel', auftritt: 'Na los. Du willst doch nur die Haare.', weg: 'In jedem seiner drei goldenen Haare steckt eine Kraft. Eine starke Kette reißt das Haar aus, das gerade glüht.', tipp: 'Glüht ein goldenes Haar, wirkt seine Kraft. Eine starke Kette reißt es aus, dann ist diese Kraft für immer weg.', sieg: 'Der Teufel ist kahl', rat: 'Eine starke Kette reißt ihm ein goldenes Haar aus. Viele kleine lockern es nur.' },
  blaubart: { name: 'Blaubart', kurz: 'Blaubart', auftritt: 'Fühl dich wie zu Hause. Nur nicht in diesem Zimmer.', weg: 'Drei verriegelte Türen schützen ihn. Jede deiner Karten und jeder Gefährte öffnet je Tür nur einen Riegel.', tipp: 'Jede Karte öffnet je Tür nur einen Riegel. Verschiedene Karten öffnen sie schneller.', sieg: 'Alle Türen stehen offen', rat: 'Viele verschiedene Karten öffnen seine Türen schneller als eine starke.' },
  marionette: { name: 'Die Marionette', kurz: 'die Marionette', auftritt: 'Sie verbeugt sich nicht. Sie wird verbeugt.', weg: 'Sie hängt an fünf Fäden, und oben ziehen Hände daran. Lange Ketten schneiden einen Faden durch, bis sie fällt.', tipp: 'Jeder durchgeschnittene Faden macht sie schwächer. Ist der letzte ab, liegt sie kurz hilflos da. Warte nicht zu lange, die Hände knüpfen nach.', sieg: 'Niemand zieht mehr', rat: 'Lange Ketten schneiden ihre Fäden durch. Für jeden weiteren brauchst du eine längere.' },
  faenger: { name: 'Der Rattenfänger', kurz: 'der Rattenfänger', auftritt: 'Sein Lied lockt deine Gefährten zu ihm. Lange Ketten bringen es zum Verstummen.', weg: 'Wer sein Lied hört, folgt ihm, auch deine Gefährten. Lange Ketten brechen den Bann.', tipp: 'Folgt ein Gefährte dem Lied, kreisen Noten über ihm. Lange Ketten löschen die Noten. Sind alle weg, kommt er zurück und der Rattenfänger ist kurz benommen.', sieg: 'Das Lied ist aus', rat: 'Lange Ketten bringen sein Lied zum Verstummen.' },
  rumpel: { name: 'Rumpelstilzchen', kurz: 'Rumpelstilzchen', auftritt: 'Er zählt schon deine Zähne.', weg: 'Er klaut dir Zähne und spinnt sie zu Gold, das ihn heilt. Kritische Treffer reißen den Faden. Oder du gibst vorher alles aus.', tipp: 'Kritische Treffer reißen den Goldfaden. Gewinnst du, bekommst du alle Zähne zurück.', sieg: 'Jetzt weiß es jeder', rat: 'Kritische Treffer reißen seinen Goldfaden. Ohne Zähne in der Tasche hat er wenig zu spinnen.' },
  zahnfee: { name: 'Die Zahnfee', kurz: 'die Zahnfee', auftritt: 'Diesmal nimmt sie sich den Preis selbst.', weg: 'Ein Kiosk in der Gasse, noch Licht an.', tipp: 'Was am Halsband hängt, wirkt nicht. Deine Hiebe lockern es, Klicks am stärksten. Reißt es, zünden alle Karten zugleich.', sieg: 'Der Kiosk hat geschlossen', rat: 'Spar dir den Klick auf, bis Karten an ihrem Halsband hängen.' },
  fee: { name: 'Die Dreizehnte Fee', kurz: 'die Dreizehnte Fee', auftritt: 'Zwölf waren eingeladen. Sie zählt noch einmal nach.', weg: 'Jede deiner Ketten deckt einen Teller, ihre Angriffe auch. Deckt sie den dreizehnten, schläft deine stärkste Karte ein.', tipp: 'Wer den dreizehnten Teller deckt, bestimmt, wen der Fluch trifft.', sieg: 'Das Schloss wacht auf', rat: 'Heb dir den Klick auf, bis zwölf Teller gedeckt sind.' },
  frost: { name: 'Väterchen Frost', kurz: 'Väterchen Frost', auftritt: 'Ist dir kalt? Sag ruhig Nein. Er wartet.', weg: 'Seine Laterne friert deine Karten ein, und was sie getan hätten, bleibt als Eis in der Luft hängen. Damit schlägt er zu. Jede Kette taut, lange mehr.', tipp: 'Eingefrorene Karten sammeln Eiszapfen. Taust du das Eis mit langen Ketten, stürzen alle auf ihn.', sieg: 'Es tropft von den Dächern', rat: 'Lange Ketten tauen das Eis schneller. Warte nicht, sonst schlägt er mit deinen eigenen Treffern zu.' },
  tod: { name: 'Gevatter Tod', kurz: 'Gevatter Tod', auftritt: 'Er hat Zeit. Deine Lichter nicht.', weg: 'Jeder von euch hat hier ein Lebenslicht, und er löscht eins nach dem anderen. Triffst du ihn hart genug, geht eines wieder an.', tipp: 'Mit jedem Viertel, das er verliert, geht ein Licht wieder an.', sieg: 'Der Tod lässt dich gehen', rat: 'Mit jedem Viertel, das er verliert, geht ein Lebenslicht wieder an.' },
};
/** Der Weg zum nächsten Ort: Text und Knopf nach einem Sieg. */
export const ORTTEXT: Record<Schauplatz, { text: string; los: string }> = {
  wald: { text: 'Der Weg führt tiefer in den Wald. Die Bäume rücken zusammen, als hätten sie etwas zu besprechen.', los: 'Tiefer in den Wald' },
  schloss: { text: 'Hinter dem Moor steht ein Schloss aus Scherben. In allen Fenstern brennt Licht, und in jedem Spiegel steht schon jemand, der so aussieht wie du.', los: 'Ins Scherbenschloss' },
  lebkuchen: { text: 'Es riecht nach Zimt. Die Bäume sind mit Zuckerguss geflickt, und jemand hat dir einen Teller hingestellt.', los: 'In den Lebkuchenwald' },
  stadt: { text: 'Der Weg endet in einer Stadt. Es ist Markttag, aber niemand steht auf dem Markt. Hinter einem Fenster zählt jemand leise mit.', los: 'In die stille Stadt' },
  schlaf: { text: 'Am Ende der Straße steht ein Schloss, in dem seit hundert Jahren Abend ist. Alle schlafen, nur die Dornen nicht. Drinnen ist für dreizehn gedeckt.', los: 'Ins schlafende Schloss' },
  hoelle: { text: 'Hinter dem letzten Haus führt eine Treppe nach unten, und mit jeder Stufe wird es wärmer. Unten hat jemand den Kamin angemacht und führt sehr ordentlich Buch.', los: 'Hinunter in die Hölle' },
  hoehle: { text: 'Unter der Stadt liegt eine Höhle voller Kerzen, für jeden Menschen eine. Deine brennt gleich am Eingang.', los: 'In die Kerzenhöhle' },
  theater: { text: 'Am Waldrand steht ein Theater ohne Dach. Heute wird gespielt, sagt das Plakat. Es hängt dort schon sehr lange.', los: 'Ins verlassene Theater' },
  winter: { text: 'Hinter dem Hügel liegt ein Dorf unter Schnee. Auf den Leinen hängt noch die Wäsche, steif wie Bretter. Eine einzige Spur führt hinein, und keine heraus.', los: 'Ins erfrorene Dorf' },
  dach: { text: 'Über dem Scherbenschloss liegt eine Treppe, die nur nachts da ist. Von den Dächern sieht man, wie ein Fenster nach dem anderen dunkel wird.', los: 'Auf die Dächer' },
};
const SCHLUSS: Partial<Record<ChefId, string>> = {
  faenger: 'In der Stadt gehen die Fenster auf, eins nach dem anderen, und jemand beschwert sich über den Lärm.',
};
const reihe = (n: string[]): string => n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`, gross = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
/** Titel und Text am Ende eines Runs. */
export function bilanz(r: Run, vorBoss: boolean): { titel: string; text: string } {
  const c = r.route[r.akt]!, T = CHEFTEXT[c], weg = r.route.slice(0, r.akt).map(x => CHEFTEXT[x].kurz);
  if (r.won) return { titel: T.sieg, text: `Alle Bosse dieses Wegs sind besiegt. ${SCHLUSS[c] ?? ''}`.trim() };
  if (vorBoss) return { titel: '', text: `Diesmal war ${T.kurz} stärker. ${T.rat}` };
  if (weg.length) return { titel: '', text: `Besiegt: ${gross(reihe(weg))}. Als Nächstes wartet ${T.kurz}.` };
  return { titel: '', text: 'Dein Wissen bleibt dir. Gefährten und Karten gehörten nur zu diesem Run.' };
}
