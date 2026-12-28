/**
 * Alle Ereignisse auf dem Weg. Ohne Grafik. Regeln: Kosten, Gewinn und Chance stehen immer vorher dran, und bei jedem Ereignis
 * ist mindestens eine Antwort immer möglich. Alle Karten wirken ständig, deshalb ist eine Karte abzugeben ein Preis und nie ein Gewinn.
 * Jedes Ereignis gibt etwas, das es nur dort gibt. Eine normale Karte kommt nur dazu, wenn die Antwort selbst keine Karte und kein Relikt bringt (`gibtNochKarte`).
 */
export type Effect =
  | { t: 'heal'; pct: number } | { t: 'hurt'; pct: number } | { t: 'maxHp'; n: number } | { t: 'zaehne'; n: number } | { t: 'nothing' }
  /** Eine zusätzliche Karte, mit `ab` mindestens so selten (Rang wie in `STUFEN`). */
  | { t: 'card'; ab?: number }
  /** Drei Karten einer Art, die man sich vorher aussucht. */
  | { t: 'wunsch' }
  /** Zähne mal k. blick: die nächsten Kartenwahlen zeigen fünf statt drei. zurueck: volles Leben, dafür ist die zuletzt genommene Karte weg. */
  | { t: 'zaehneMal'; k: number } | { t: 'blick'; n: number } | { t: 'zurueck' }
  /** Es wird sofort gekämpft. Danach gibt es Zähne, eine Karte wie nach jedem Kampf und die Beute. */
  | { t: 'kampf'; beute: Effect[] }
  /** weg: eine Karte abgeben. tausch: eine Karte gegen eine seltenere. truppe: jemand kommt mit. truppeWeg: jemand bleibt zurück. */
  /** besser: eine eigene Karte verbessern. relikt: eins von dreien. */
  | { t: 'besser' } | { t: 'relikt' }
  | { t: 'weg' } | { t: 'tausch' } | { t: 'truppe' } | { t: 'truppeWeg' }
  /** Der nächste Kampf ohne Boss ist schwerer, gibt doppelt Zähne und ein Relikt. */
  | { t: 'pakt' }
  /** Es geht im selben Ereignis weiter, mit den Antworten aus `runden[id]`. `was` steht vorher an der Antwort. Belohnung und normale Karte kommen erst von dort. */
  | { t: 'runde'; id: string; was: string }
  /** zins: ab jetzt nach jedem gewonnenen Kampf so viele Zähne mehr. pech: Kämpfe heilen nur noch zur Hälfte, bis der nächste Boss fällt. teuer: Im Shop kostet alles mehr, bis der Run endet. */
  | { t: 'zins'; n: number } | { t: 'pech' } | { t: 'teuer' }
  /** verspinnen: zwei Karten weg, dafür eine seltenere, schon verbessert. begleiter: Der Kegelbruder kegelt im nächsten Kampf mit. schlaeft: Eine zufällige Karte wirkt im nächsten Kampf nicht. */
  | { t: 'verspinnen' } | { t: 'begleiter' } | { t: 'schlaeft' };
export interface Choice { text: string; /** Kosten in Zähnen, fällig bei der Wahl. */ preis?: number; chance: number; win: Effect[]; lose: Effect[]; winText: string; loseText: string; }
export interface Runde { /** Wie weit es ist (1, 2, …), für das Bild. */ stand: number; text: string; wahl: Choice[]; }
export interface GameEvent { id: string; titel: string; text: string; wahl: Choice[]; /** Wohin es mit `runde` weitergeht. */ runden?: Record<string, Runde>; }
/** Zahlen zu den Wirkungen, die länger halten. */
export const DAUER = { pechHeilt: .5, teuer: 1.4 };

/** Was nach der Antwort noch dazukommt: eine normale Karte, außer es gab schon Karten oder ein Relikt. Nach einem Kampf kommt sie von dort. */
export const gibtNochKarte = (l: Effect[]): boolean => !l.some(e => ['card', 'wunsch', 'relikt', 'kampf', 'verspinnen', 'runde'].includes(e.t));

/** Ein Rätselfeld, hinter dem kein Ereignis steckt, sondern ein Gegner. Je Ort ein Satz. */
export const HINTERHALT = { titel: 'Hinterhalt', beute: [{ t: 'card', ab: 1 }] as Effect[], saetze: [
  'Jemand hat das Fragezeichen auf die Karte gemalt. Er steht jetzt hinter dir.',
  'Du hörst ein Kind weinen. Es ist kein Kind.',
  'Der Weg endet an einem gedeckten Tisch. Gedeckt ist er für die anderen.',
  'Hier liegt ein Schuh. Darin steckt noch jemand, und er ist nicht allein.' ] };

export const EVENTS: GameEvent[] = [
  { id: 'brunnen', titel: 'Der Wunschbrunnen', text: 'Auf seinen Augen liegen zwei Münzen. „Noch eine, und du darfst dir etwas wünschen. Umtausch ausgeschlossen.“', wahl: [
    { text: 'Dir etwas wünschen', preis: 6, chance: 1, win: [{ t: 'wunsch' }], lose: [], winText: 'Die Münze sinkt lange. „Sag es laut“, sagt das Wasser. „Und sag es richtig.“', loseText: '' },
    { text: 'Ihm die Münzen nehmen', chance: .5, win: [{ t: 'zaehne', n: 18 }], lose: [{ t: 'hurt', pct: .18 }], winText: 'Darunter liegen Zähne. Er blinzelt zum ersten Mal seit Jahren.', loseText: 'Er hat die Augen nur geschont. Den Rest von sich nicht.' },
    { text: 'Nur kurz trinken', chance: 1, win: [{ t: 'heal', pct: .15 }], lose: [], winText: 'Es schmeckt nach Eisen und altem Moos.', loseText: '' } ] },
  { id: 'riesenkind', titel: 'Das schlafende Riesenkind', text: 'Seine Decke ist aus Feldern und Hügeln zusammengenäht. Unter seinen Fingern glimmt etwas.', wahl: [
    { text: 'Unter die Finger greifen', chance: .5, win: [{ t: 'card', ab: 1 }], lose: [{ t: 'hurt', pct: .22 }], winText: 'Du ziehst eine seltene Karte heraus. Ein Lid zuckt, mehr nicht.', loseText: 'Die Hand schließt sich im Schlaf. Du hörst deine Rippen.' },
    { text: 'Einen Milchzahn ziehen', chance: .75, win: [{ t: 'zaehne', n: 15 }], lose: [{ t: 'hurt', pct: .15 }], winText: 'Er wackelte schon. Er wiegt so viel wie fünfzehn andere.', loseText: 'Er wackelte noch nicht.' },
    { text: 'Zudecken und danebenlegen', chance: 1, win: [{ t: 'heal', pct: .15 }], lose: [], winText: 'Es atmet einmal in der Stunde. Du schläfst besser als sonst.', loseText: '' } ] },
  { id: 'suppe', titel: 'Suppe bei der Hexe', text: '„Iss, Kind. Ist fast nichts Lebendiges mehr drin.“ Sie rührt weiter, ohne hinzusehen.', wahl: [
    { text: 'Den Teller leeren', chance: .7, win: [{ t: 'maxHp', n: 20 }], lose: [{ t: 'maxHp', n: -10 }], winText: 'Etwas in dir wächst. Du fragst nicht, was.', loseText: 'Etwas darin hat zurückgegessen.' },
    { text: 'Eine Karte in den Topf werfen', chance: 1, win: [{ t: 'hurt', pct: .1 }, { t: 'tausch' }], lose: [], winText: 'Sie fischt etwas anderes heraus. Du verbrennst dir die Finger daran.', loseText: '' },
    { text: 'Höflich nippen', chance: 1, win: [{ t: 'heal', pct: .12 }], lose: [], winText: 'Deine Gefährten leeren den Rest. Niemand spricht dabei.', loseText: '' } ] },
  { id: 'fuchs', titel: 'Der Fuchs mit den Karten', text: '„Eine Runde? Ich betrüge nie. Also, selten. Also, nicht oft genug.“', wahl: [
    { text: 'Um eine Karte spielen', chance: .6, win: [{ t: 'card' }], lose: [{ t: 'hurt', pct: .18 }], winText: 'Er schiebt dir eine zusätzliche Karte hin. Seine Augen lächeln nicht mit.', loseText: 'Er gewinnt. Der Einsatz war offenbar ein Stück von dir.' },
    { text: 'Hoch setzen', preis: 10, chance: .45, win: [{ t: 'card', ab: 2 }], lose: [{ t: 'nothing' }], winText: 'Du deckst auf. Zum ersten Mal hört er auf zu lächeln.', loseText: 'Er deckt auf. Es sind fünf Asse, und er zeigt sie gern.' },
    { text: 'Alle Zähne auf eine Karte', chance: .5, win: [{ t: 'zaehneMal', k: 2 }], lose: [{ t: 'zaehneMal', k: .5 }], winText: 'Er zählt dir die Zähne einzeln hin. Bei jedem lächelt er etwas weniger.', loseText: 'Er nimmt nur die Hälfte. „Damit Sie wiederkommen.“' },
    { text: 'Aufstehen und gehen', chance: 1, win: [{ t: 'nothing' }], lose: [], winText: 'Er mischt weiter, als säßest du noch da.', loseText: '' } ] },
  { id: 'galgen', titel: 'Der höfliche Galgenvogel', text: 'Ein Rabe verbeugt sich. „Ein Tropfen Blut gegen guten Rat. Sehr fairer Kurs heute.“', wahl: [
    { text: 'Blut geben', chance: 1, win: [{ t: 'hurt', pct: .12 }, { t: 'blick', n: 3 }], lose: [], winText: '„Sehen Sie künftig genauer hin.“ Der Tropfen war ein großer Tropfen.', loseText: '' },
    { text: 'Handeln', chance: .4, win: [{ t: 'blick', n: 2 }], lose: [{ t: 'hurt', pct: .12 }], winText: '„Umsonst? Na gut. Aber sagen Sie es nicht dem Galgen.“', loseText: 'Er hackt. Höflich, aber gründlich.' },
    { text: 'Den Gehängten abschneiden', chance: .55, win: [{ t: 'truppe' }], lose: [{ t: 'hurt', pct: .15 }], winText: 'Hinter ihm hat jemand gewartet, der jetzt lieber mit dir geht.', loseText: 'Er war noch nicht fertig mit Hängen und nimmt es persönlich.' } ] },

  { id: 'schuster', titel: 'Der Schuster im Keller', text: '„Ich mache aus Altem Neues. Woraus das Leder ist, fragen nur Leute mit zu viel Zeit.“', wahl: [
    { text: 'Eine Karte nachnähen lassen', preis: 8, chance: 1, win: [{ t: 'besser' }], lose: [], winText: 'Er zieht drei Stiche und beißt den Faden ab. Sie hält jetzt mehr aus als du.', loseText: '' },
    { text: 'Ihm Haut verkaufen', chance: 1, win: [{ t: 'maxHp', n: -12 }, { t: 'zaehne', n: 20 }], lose: [], winText: 'Nur ein kleines Stück vom Rücken. „Da sehen Sie es ja nicht.“', loseText: '' },
    { text: 'Die Stiefel anprobieren', chance: .6, win: [{ t: 'maxHp', n: 14 }], lose: [{ t: 'hurt', pct: .14 }], winText: 'Sie sitzen wie angewachsen. Du prüfst das lieber nicht nach.', loseText: 'Sie sitzen wie angewachsen. Sie waren es kurz auch.' } ] },
  { id: 'grab', titel: 'Das Grab mit deinem Namen', text: 'Der Stein ist frisch gehauen. Das Datum ist von heute, die Uhrzeit fehlt noch.', wahl: [
    { text: 'Weitergraben', chance: 1, win: [{ t: 'kampf', beute: [{ t: 'besser' }, { t: 'besser' }] }], lose: [], winText: 'Der Sarg ist leer bis auf das, was man dir mitgeben wollte. Hinter dir stehen die Trauergäste.', loseText: '' },
    { text: 'Den Namen wegkratzen', chance: 1, win: [{ t: 'hurt', pct: .1 }, { t: 'maxHp', n: 12 }], lose: [], winText: 'Deine Nägel brechen vor dem Stein. Aber dann ist da kein Name mehr.', loseText: '' },
    { text: 'Kurz Probe liegen', chance: 1, win: [{ t: 'heal', pct: .22 }], lose: [], winText: 'Es ist beunruhigend bequem.', loseText: '' } ] },
  { id: 'wiege', titel: 'Die leere Wiege', text: 'Sie schaukelt von allein. Die Amme daneben hat kein Gesicht. Trotzdem schaut sie dich an.', wahl: [
    { text: 'Jemanden hineinlegen', chance: 1, win: [{ t: 'truppeWeg' }, { t: 'card', ab: 3 }, { t: 'heal', pct: .2 }], lose: [], winText: 'Die Wiege hört auf zu schaukeln. Die Amme drückt dir etwas in die Hand. Du gehst, bevor sie wieder anfängt.', loseText: '' },
    { text: 'Ein Schlaflied summen', chance: .6, win: [{ t: 'truppe' }], lose: [{ t: 'hurt', pct: .15 }], winText: 'Unter dem Bett kriecht jemand hervor, dem das Lied gefallen hat.', loseText: 'Du triffst einen Ton nicht. Die Amme trifft dich.' },
    { text: 'Leise wieder gehen', chance: 1, win: [{ t: 'zaehne', n: 7 }], lose: [], winText: 'Im Flur liegt eine Dose mit Milchzähnen. Alle sind beschriftet.', loseText: '' } ] },
  { id: 'ritter', titel: 'Der Ritter ohne Kopf', text: 'Er versperrt die Brücke und fordert dich heraus. Womit er spricht, bleibt unklar.', wahl: [
    { text: 'Die Herausforderung annehmen', chance: 1, win: [{ t: 'kampf', beute: [{ t: 'card', ab: 2 }] }], lose: [], winText: 'Er nickt. Man erkennt es an den Schultern. Dann pfeift er nach seinem Gefolge.', loseText: '' },
    { text: 'Ihm suchen helfen', chance: .5, win: [{ t: 'card', ab: 1 }], lose: [{ t: 'hurt', pct: .15 }], winText: 'Der Kopf lag im Fluss. Er schenkt dir, was er im Mund hatte.', loseText: 'Du findest einen Kopf. Es ist der falsche, und er beißt.' },
    { text: 'Mit ihm schweigen', chance: 1, win: [{ t: 'heal', pct: .15 }], lose: [], winText: 'Darin ist er wirklich gut.', loseText: '' } ] },
  { id: 'markt', titel: 'Der Markt der Schatten', text: 'Die Händler sind nur Umrisse. Ihre Ware wirft Licht, wo sie Schatten werfen sollte.', wahl: [
    { text: 'Das Verhüllte kaufen', preis: 16, chance: 1, win: [{ t: 'card', ab: 2 }], lose: [], winText: 'Das Tuch bleibt beim Händler. Er friert schnell.', loseText: '' },
    { text: 'Deinen Schatten verkaufen', chance: 1, win: [{ t: 'maxHp', n: -15 }, { t: 'zaehne', n: 25 }], lose: [], winText: 'Er geht, ohne sich umzudrehen. Dir ist seitdem etwas kälter.', loseText: '' },
    { text: 'Etwas mitgehen lassen', chance: .45, win: [{ t: 'card' }, { t: 'zaehne', n: 6 }], lose: [{ t: 'hurt', pct: .18 }], winText: 'Niemand ruft dir nach. Sie haben wohl keine Münder.', loseText: 'Schatten sind schneller als du. Immer schon gewesen.' },
    { text: 'Nur schauen', chance: 1, win: [{ t: 'zaehne', n: 4 }], lose: [], winText: 'Unter einem Tisch liegt Wechselgeld.', loseText: '' } ] },
  { id: 'beichte', titel: 'Der Beichtstuhl', text: 'Hinter dem Gitter öffnen sich Augen, eins nach dem anderen. Es sind zu viele. „Sprich, wir haben Zeit.“', wahl: [
    { text: 'Eine Karte beichten', chance: 1, win: [{ t: 'weg' }, { t: 'besser' }, { t: 'besser' }], lose: [], winText: 'Es fällt dir vom Herzen und durch das Gitter. Drüben kaut jemand.', loseText: '' },
    { text: 'Lügen', chance: .5, win: [{ t: 'zaehne', n: 20 }], lose: [{ t: 'maxHp', n: -12 }], winText: 'Alle Augen glauben dir. Du bekommst sogar etwas für deine Tugend.', loseText: 'Ein Auge schließt sich. Etwas in dir auch.' },
    { text: 'Buße tun', chance: 1, win: [{ t: 'hurt', pct: .15 }], lose: [], winText: 'Die Geißel liegt bereit. Der Griff ist schon warm.', loseText: '' } ] },
  { id: 'karren', titel: 'Der Totenkarren', text: 'Er rumpelt im Schritt vorbei. Unter den Tüchern winkt jemand. Der Kutscher hebt höflich den Hut, darunter ist nichts.', wahl: [
    { text: 'Den Winkenden herunterziehen', chance: .65, win: [{ t: 'truppe' }], lose: [{ t: 'kampf', beute: [] }], winText: '„Ich habe denen gleich gesagt, dass ich noch lebe.“', loseText: 'Du hast nur den Arm. Er winkt den anderen, und die steigen ab.' },
    { text: 'Die Taschen durchsuchen', chance: .7, win: [{ t: 'zaehne', n: 14 }], lose: [{ t: 'hurt', pct: .14 }], winText: 'Die Toten haben nichts dagegen. Fast alle.', loseText: 'Einer hatte etwas dagegen.' },
    { text: 'Ein Stück mitfahren', chance: 1, win: [{ t: 'heal', pct: .18 }], lose: [], winText: 'Man liegt weich. Du steigst vor der letzten Station aus.', loseText: '' } ] },
  { id: 'kerze', titel: 'Die letzte Kerze', text: 'Sie steht allein in einem Saal ohne Wände. Etwas Großes hält die Hände um sie, damit sie nicht ausgeht.', wahl: [
    { text: 'Sie ausblasen', chance: 1, win: [{ t: 'pakt' }], lose: [], winText: 'Die Hände sinken. Du hörst, wie es aufsteht. Es geht schon voraus.', loseText: '' },
    { text: 'Die Hand in die Flamme halten', chance: 1, win: [{ t: 'hurt', pct: .22 }, { t: 'card', ab: 2 }], lose: [], winText: 'Im Rauch deiner Haut steht etwas geschrieben. Du schreibst es ab.', loseText: '' },
    { text: 'Dich an ihr wärmen', chance: 1, win: [{ t: 'heal', pct: .2 }], lose: [], winText: 'Sie wird dabei kürzer. Du tust so, als hättest du es nicht gesehen.', loseText: '' } ] },
  { id: 'hochzeit', titel: 'Die Hochzeit der Krähen', text: 'Ein Platz an der Tafel ist noch frei. Vor ihm steht ein Schild mit deinem Namen und dem Wort „Hauptgang“.', wahl: [
    { text: 'Mit der Braut tanzen', chance: .5, win: [{ t: 'maxHp', n: 26 }], lose: [{ t: 'maxHp', n: -12 }], winText: 'Sie führt. Unter dem Schleier ist es sehr still, und du kommst größer heraus.', loseText: 'Sie führt. Du trittst ihr auf die Kralle.' },
    { text: 'Ein Geschenk überreichen', preis: 12, chance: 1, win: [{ t: 'heal', pct: .25 }, { t: 'card', ab: 1 }], lose: [], winText: 'Die Gäste klatschen mit den Flügeln. Man streicht dich von der Karte.', loseText: '' },
    { text: 'Vom Tisch stehlen', chance: .7, win: [{ t: 'heal', pct: .33 }], lose: [{ t: 'kampf', beute: [] }], winText: 'Es schmeckt nach Huhn. Das sagst du besser nicht laut.', loseText: 'Vierzig Köpfe drehen sich gleichzeitig zu dir.' } ] },
  { id: 'uhrmacher', titel: 'Der Uhrmacher', text: 'An seiner Weste hängt eine Uhr. Sie schlägt genau wie dein Herz. „Zeit kaufe und verkaufe ich. Ihre ist gerade im Angebot.“', wahl: [
    { text: 'Lebenszeit verkaufen', chance: 1, win: [{ t: 'maxHp', n: -18 }, { t: 'card' }, { t: 'card' }], lose: [], winText: 'Er zieht dir ein Zahnrad aus der Brust. Du vermisst einen Sommer.', loseText: '' },
    { text: 'Lebenszeit kaufen', preis: 12, chance: 1, win: [{ t: 'maxHp', n: 16 }, { t: 'heal', pct: .15 }], lose: [], winText: 'Es ist die Zeit von jemand anderem. Du träumst jetzt manchmal seine Träume.', loseText: '' },
    { text: 'Die Uhr zurückdrehen', chance: 1, win: [{ t: 'zurueck' }], lose: [], winText: 'Deine Wunden gehen zu. Was du seitdem gelernt hast, auch.', loseText: '' },
    { text: 'Dem Ticken zuhören', chance: 1, win: [{ t: 'heal', pct: .1 }], lose: [], winText: 'Es passt genau zu deinem Herzschlag. Dann passt sich dein Herzschlag an.', loseText: '' } ] },

  { id: 'esel', titel: 'Der Goldesel', text: '„Streck dich“ steht über dem Stall. Dukaten hat er nie gespuckt. Es sind Zähne, und keiner davon ist seiner.', wahl: [
    { text: 'Das Zauberwort sagen', chance: .7, win: [{ t: 'zaehne', n: 20 }], lose: [{ t: 'hurt', pct: .15 }, { t: 'zaehne', n: 6 }], winText: 'Er streckt sich. Es klimpert lange. Einer der Zähne ist noch warm.', loseText: 'Er streckt sich, vor allem hinten. Ein paar Zähne fallen trotzdem, zwei davon sind deine.' },
    { text: 'Ihn füttern', preis: 9, chance: 1, win: [{ t: 'zins', n: 3 }], lose: [], winText: 'Er kaut lange auf deinen Zähnen herum. „Zinsen“, sagt er mit vollem Maul.', loseText: '' },
    { text: 'Ihn losbinden', chance: 1, win: [{ t: 'heal', pct: .22 }], lose: [], winText: 'Er lehnt die Stirn an deine und atmet aus. Zum ersten Mal klimpert dabei nichts.', loseText: '' } ] },
  { id: 'holle', titel: 'Frau Holle', text: 'Ihre Arme sind vom Schütteln zu lang geworden. Hinter ihr steht das Tor. Es regnet Gold oder Pech, und sie sagt nicht, nach welcher Regel.', wahl: [
    { text: 'Die Betten schütteln', chance: 1, win: [{ t: 'heal', pct: .2 }], lose: [], winText: 'Unten schneit es jetzt. Du schläfst in den Federn ein, und niemand schüttelt dich.', loseText: '' },
    { text: 'Durch das Tor gehen', chance: .5, win: [{ t: 'card', ab: 2 }], lose: [{ t: 'pech' }], winText: 'Gold. Es ist warm und schwer. In deiner Hand klebt etwas, das vorher nicht da war.', loseText: 'Pech. Sie schüttelt den Kopf. „Das geht wieder ab. Irgendwann.“' },
    { text: 'Um den Schlüssel bitten', preis: 8, chance: .5, win: [{ t: 'runde', id: 'gold', was: 'über dem Tor sammelt sich Gold' }], lose: [{ t: 'runde', id: 'pech', was: 'siehst du das Pech, bevor es fällt' }], winText: 'Der Schlüssel dreht sich leicht. Über dem Tor wird es hell.', loseText: 'Der Schlüssel klebt. Über dem Tor zieht sich etwas Schwarzes zusammen.' } ],
    runden: {
      gold: { stand: 1, text: 'Der Schlüssel dreht sich leicht. Über dem Tor sammelt sich Gold und wartet nur noch auf dich.', wahl: [
        { text: 'Hindurchgehen', chance: 1, win: [{ t: 'card', ab: 2 }], lose: [], winText: 'Gold. Es ist warm und schwer. In deiner Hand klebt etwas, das vorher nicht da war.', loseText: '' },
        { text: 'Nur den Rahmen abkratzen', chance: 1, win: [{ t: 'zaehne', n: 24 }], lose: [], winText: 'Unter dem Gold sind Zähne. Du fragst lieber nicht, wer vor dir hindurchging.', loseText: '' } ] },
      pech: { stand: 2, text: 'Der Schlüssel klebt. Über dem Tor zieht sich Pech zusammen. Diesmal weißt du es vorher.', wahl: [
        { text: 'Umkehren', chance: 1, win: [{ t: 'heal', pct: .15 }], lose: [], winText: '„Klug“, sagt sie und klopft dir ein Kissen zurecht. „Die Klugen kommen selten wieder.“', loseText: '' },
        { text: 'Trotzdem hindurchgehen', chance: 1, win: [{ t: 'zaehne', n: 30 }, { t: 'pech' }], lose: [], winText: 'An Pech bleibt alles kleben. Auch die Zähne aller, die vor dir hindurchgingen.', loseText: '' } ] } } },
  { id: 'baer', titel: 'Der Bärenhäuter', text: 'Sieben Jahre nicht waschen, dann ist er reich. Heute ist der letzte Tag. Er sitzt neben der Wanne und traut sich nicht.', wahl: [
    { text: 'Den Pelz tauschen', chance: 1, win: [{ t: 'maxHp', n: 28 }, { t: 'teuer' }], lose: [], winText: 'Er passt dir sofort. Das sollte dir Sorgen machen. Der Geruch macht sie allen anderen.', loseText: '' },
    { text: 'In seine Tasche greifen', chance: 1, win: [{ t: 'zaehne', n: 15 }], lose: [], winText: 'Sie ist nie leer. Ganz unten hält kurz jemand deine Hand fest.', loseText: '' },
    { text: 'Ihm die Wanne einlassen', chance: 1, win: [{ t: 'heal', pct: .12 }, { t: 'card', ab: 1 }], lose: [], winText: 'Das Wasser wird schwarz, dann er wieder jemand. Er schenkt dir das Letzte, was in seinem Bart lag.', loseText: '' } ] },
  { id: 'spinnerinnen', titel: 'Die drei Spinnerinnen', text: 'Die eine hat den Fuß vom Treten, die andere die Lippe vom Lecken, die dritte den Daumen vom Drehen. „Dein Faden ist kurz, Liebes. Sollen wir ansetzen?“', wahl: [
    { text: 'Den Faden verlängern', chance: 1, win: [{ t: 'maxHp', n: 14 }], lose: [], winText: 'Sie knüpfen etwas an, das von jemand anderem übrig war. Der Knoten drückt ein wenig.', loseText: '' },
    { text: 'Ihn neu verspinnen', chance: 1, win: [{ t: 'verspinnen' }], lose: [], winText: 'Zwei Fäden laufen durch drei Paar Hände. Heraus kommt einer, der nicht mehr reißt.', loseText: '' },
    { text: 'Ihn abschneiden lassen', chance: 1, win: [{ t: 'maxHp', n: -22 }, { t: 'card', ab: 3 }], lose: [], winText: 'Schnipp. Sie halten das Ende ins Mondlicht. „Schau, wie es glänzt. Das war dein Alter.“', loseText: '' } ] },
  { id: 'kegel', titel: 'Der halbe Kegelbruder', text: 'Durch den Kamin fiel erst ein Bein, dann der Rest. Er baut die Knochen auf und hält dir einen Schädel hin. „Du fängst an.“', wahl: [
    { text: 'Kegeln', chance: .85, win: [{ t: 'runde', id: 'drei', was: '8 Zähne sicher und die Wahl, ob du weiterwirfst' }], lose: [{ t: 'hurt', pct: .12 }], winText: 'Drei fallen.', loseText: 'In die Rinne. Er wirft zurück, und er zielt besser.' },
    { text: 'Um das Fürchten spielen', preis: 12, chance: .55, win: [{ t: 'zaehne', n: 24 }], lose: [{ t: 'nothing' }], winText: 'Er nimmt den Kopf ab. Du gähnst. Er zahlt.', loseText: 'Er nimmt den Kopf ab. Es ist deiner, nur kurz. Du zahlst.' },
    { text: 'Seine zweite Hälfte suchen', chance: 1, win: [{ t: 'begleiter' }], lose: [], winText: 'Sie stand im Kamin und schämte sich. Zusammen sind sie nur halb so höflich, und sie kommen mit.', loseText: '' } ],
    runden: {
      drei: { stand: 1, text: 'Drei liegen. „Anfänger“, sagt der obere Teil. Der untere klatscht mit den Füßen.', wahl: [
        { text: 'Aufhören', chance: 1, win: [{ t: 'zaehne', n: 8 }], lose: [], winText: 'Er zählt dir acht hin. „Vernünftig. Langweilig, aber vernünftig.“', loseText: '' },
        { text: 'Noch ein Wurf', chance: .7, win: [{ t: 'runde', id: 'sechs', was: '12 Zähne und eine seltene Karte sicher' }], lose: [{ t: 'hurt', pct: .15 }], winText: 'Sechs fallen.', loseText: 'Der Schädel beißt dir beim Loslassen in den Daumen. Alles verspielt.' } ] },
      sechs: { stand: 2, text: 'Sechs liegen. Jetzt lächelt keine seiner Hälften mehr. „Alle neune traut sich nie einer.“', wahl: [
        { text: 'Aufhören', chance: 1, win: [{ t: 'zaehne', n: 12 }, { t: 'card', ab: 1 }], lose: [], winText: 'Er gibt dir die Hand und lässt sie dir. Darin liegt eine Karte.', loseText: '' },
        { text: 'Alle neune', chance: .5, win: [{ t: 'zaehne', n: 25 }, { t: 'card', ab: 3 }], lose: [{ t: 'hurt', pct: .2 }], winText: 'Alle neune. Der Schädel lacht als Erster, dann das Schloss.', loseText: 'Acht. Der neunte verbeugt sich und bleibt stehen. Alles verspielt.' } ] } } },
  { id: 'sarg', titel: 'Der siebte Zwerg', text: 'Sechs Betten sind schon lange leer. Er poliert weiter an einem Sarg aus Glas. „Wir haben Maß genommen. Bei dir. Schon vor Jahren.“', wahl: [
    { text: 'Dich hineinlegen', chance: 1, win: [{ t: 'heal', pct: 1 }, { t: 'schlaeft' }], lose: [], winText: 'Du schläfst, wie man nur unter Glas schläft. Als du aufstehst, bleibt etwas von dir liegen.', loseText: '' },
    { text: 'Ihm beim Graben helfen', chance: 1, win: [{ t: 'hurt', pct: .12 }, { t: 'besser' }], lose: [], winText: 'Deine Hände bluten. Dafür schleift er dir etwas, bis es singt.', loseText: '' },
    { text: 'In den Apfel beißen', chance: .55, win: [{ t: 'card', ab: 2 }], lose: [{ t: 'hurt', pct: .1 }, { t: 'schlaeft' }], winText: 'Die rote Seite. Süß. Im Kerngehäuse steckt etwas, das kein Kern ist.', loseText: 'Die andere Seite. Ein Stück bleibt dir im Hals stecken, und etwas in dir schläft ein.' } ] },
];
