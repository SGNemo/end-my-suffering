/**
 * Alle Ereignisse auf dem Weg. Ohne Grafik. Regeln: Kosten, Gewinn und Chance stehen immer vorher dran, und bei jedem Ereignis
 * ist mindestens eine Antwort immer möglich. Alle Karten wirken ständig, deshalb ist eine Karte abzugeben ein Preis und nie ein Gewinn.
 * Jedes Ereignis gibt etwas, das es nur dort gibt. Eine normale Karte kommt nur dazu, wenn die Antwort selbst keine Karte und kein Relikt bringt (`gibtNochKarte`).
 */
export type Effect =
  | { t: 'heal'; pct: number } | { t: 'hurt'; pct: number } | { t: 'maxHp'; n: number } | { t: 'troopHeal' } | { t: 'zaehne'; n: number } | { t: 'nothing' }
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
  | { t: 'pakt' };
export interface Choice { text: string; /** Kosten in Zähnen, fällig bei der Wahl. */ preis?: number; chance: number; win: Effect[]; lose: Effect[]; winText: string; loseText: string; }
export interface GameEvent { id: string; titel: string; text: string; wahl: Choice[]; }

/** Was nach der Antwort noch dazukommt: eine normale Karte, außer es gab schon Karten oder ein Relikt. Nach einem Kampf kommt sie von dort. */
export const gibtNochKarte = (l: Effect[]): boolean => !l.some(e => ['card', 'wunsch', 'relikt', 'kampf'].includes(e.t));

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
  { id: 'riesenkind', titel: 'Das schlafende Riesenkind', text: 'Sein Gesicht ist aus Porzellan und hat Sprünge bekommen. Unter seinen Fingern glimmt etwas.', wahl: [
    { text: 'Unter die Finger greifen', chance: .5, win: [{ t: 'card', ab: 1 }], lose: [{ t: 'hurt', pct: .22 }], winText: 'Du ziehst eine seltene Karte heraus. Ein Lid zuckt, mehr nicht.', loseText: 'Die Hand schließt sich im Schlaf. Du hörst deine Rippen.' },
    { text: 'Einen Milchzahn ziehen', chance: .75, win: [{ t: 'zaehne', n: 15 }], lose: [{ t: 'hurt', pct: .15 }], winText: 'Er wackelte schon. Er wiegt so viel wie fünfzehn andere.', loseText: 'Er wackelte noch nicht.' },
    { text: 'Zudecken und danebenlegen', chance: 1, win: [{ t: 'heal', pct: .12 }, { t: 'troopHeal' }], lose: [], winText: 'Es atmet einmal in der Stunde. Du schläfst besser als sonst.', loseText: '' } ] },
  { id: 'suppe', titel: 'Suppe bei der Hexe', text: '„Iss, Kind. Ist fast nichts Lebendiges mehr drin.“ Sie rührt weiter, ohne hinzusehen.', wahl: [
    { text: 'Den Teller leeren', chance: .7, win: [{ t: 'maxHp', n: 20 }], lose: [{ t: 'maxHp', n: -10 }], winText: 'Etwas in dir wächst. Du fragst nicht, was.', loseText: 'Etwas darin hat zurückgegessen.' },
    { text: 'Eine Karte in den Topf werfen', chance: 1, win: [{ t: 'hurt', pct: .1 }, { t: 'tausch' }], lose: [], winText: 'Sie fischt etwas anderes heraus. Du verbrennst dir die Finger daran.', loseText: '' },
    { text: 'Höflich nippen', chance: 1, win: [{ t: 'troopHeal' }, { t: 'heal', pct: .08 }], lose: [], winText: 'Deine Gefährten leeren den Rest. Niemand spricht dabei.', loseText: '' } ] },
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
    { text: 'Leise wieder gehen', chance: 1, win: [{ t: 'troopHeal' }, { t: 'zaehne', n: 5 }], lose: [], winText: 'Im Flur liegt eine Dose mit Milchzähnen. Alle sind beschriftet.', loseText: '' } ] },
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
    { text: 'Vom Tisch stehlen', chance: .7, win: [{ t: 'heal', pct: .28 }, { t: 'troopHeal' }], lose: [{ t: 'kampf', beute: [] }], winText: 'Es schmeckt nach Huhn. Das sagst du besser nicht laut.', loseText: 'Vierzig Köpfe drehen sich gleichzeitig zu dir.' } ] },
  { id: 'uhrmacher', titel: 'Der Uhrmacher', text: 'An seiner Weste hängt eine Uhr. Sie schlägt genau wie dein Herz. „Zeit kaufe und verkaufe ich. Ihre ist gerade im Angebot.“', wahl: [
    { text: 'Lebenszeit verkaufen', chance: 1, win: [{ t: 'maxHp', n: -18 }, { t: 'card' }, { t: 'card' }], lose: [], winText: 'Er zieht dir ein Zahnrad aus der Brust. Du vermisst einen Sommer.', loseText: '' },
    { text: 'Lebenszeit kaufen', preis: 12, chance: 1, win: [{ t: 'maxHp', n: 16 }, { t: 'heal', pct: .15 }], lose: [], winText: 'Es ist die Zeit von jemand anderem. Du träumst jetzt manchmal seine Träume.', loseText: '' },
    { text: 'Die Uhr zurückdrehen', chance: 1, win: [{ t: 'zurueck' }], lose: [], winText: 'Deine Wunden gehen zu. Was du seitdem gelernt hast, auch.', loseText: '' },
    { text: 'Dem Ticken zuhören', chance: 1, win: [{ t: 'heal', pct: .1 }], lose: [], winText: 'Es passt genau zu deinem Herzschlag. Dann passt sich dein Herzschlag an.', loseText: '' } ] },
];
