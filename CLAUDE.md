# Für Agenten

Das Spiel ist auf Deutsch, der Auftraggeber codet nicht, er testet und entscheidet. Konzept und Entscheidungen: https://claude.ai/artifact/SYhs4tWDDkcjJnBCGE84yb

## Zuerst lesen
Diese Datei ist kurz, weil sie jede Sitzung lädt. Alles Weitere steht in `docs/agenten/`. Vor einer Änderung die Datei zu ihrem Bereich ganz lesen, dort stehen Urteile und Entscheidungen des Auftraggebers, die nicht rückgängig gemacht werden dürfen. Nicht alle auf Vorrat lesen. Verweise wie „siehe Bosse als plastische Körper“ findet `grep -rn "<Stichwort>" docs/agenten`.
- `docs/agenten/helden.md`: Helden: Figur, Haltungen, Abläufe, Krits, Augen, Regeln je Held
- `docs/agenten/effekte.md`: Effekte, Wucht der Treffer, Kamera, Licht, Rechenaufwand
- `docs/agenten/ton-und-musik.md`: Geräusche und Musik
- `docs/agenten/karten-und-builds.md`: Karten, Builds, Relikte, Balancing und Siegkurve
- `docs/agenten/gegner.md`: Normale Gegner und Texturen
- `docs/agenten/kampfplaetze.md`: Kampfplätze: Szenen, Luft, Boden, Licht (Ort eines Bosses: in dessen Datei)
- `docs/agenten/bosse.md`: Bosse allgemein: Regeln, Posen, Bewegung, Hiebe, Aura, Ende, Intros
- `docs/agenten/menues.md`: Hauptmenü, Anzeige, Karte, Wahl, Shop, Herdfeuer, Log
- `docs/agenten/geschichte.md`: Geschichte und Akte
- `docs/agenten/ereignisse.md`: Ereignisse, dazu Waren im Shop
- `docs/agenten/gefaehrten.md`: Gefährten: Regeln, Körper, Aussehen
- `docs/agenten/bauen-und-ausgabe.md`: Bau, Grenzen, Nachladen, Speicher, Windows-Programm
- `docs/agenten/boss/<name>.md`: je Boss samt seinem Ort (gloeckner, koenigin, hexe, tod, irrlicht, wolf, rumpel, faenger, zahnfee, sandmann, fee, frost, hans, einhorn, schwestern, machandel, kater, blaubart, marionette, teufel, heinrich, geist, maus, taenzerin, ilsebill, nixe, froschkoenig, menschenfresser)

Neues kommt in die passende Datei dort, Überholtes wird dabei ersetzt statt ergänzt. Hierher nur, was für jede Arbeit gilt.

## Aufbau
- `src/core/` Regeln ohne Grafik. `data.ts` enthält alle Karten, Truppen, Gegner und Zahlen (Balancing nur dort), `combat.ts` Kampf und Ketten, `map.ts` verzweigte Map (Felder und Wege), `run.ts` Angebote und Ablauf eines Runs, `herdfeuer.ts` was über alle Runs bleibt, `ereignisse.ts` alle Ereignisse mit Texten und Wirkungen, `pace.ts` wie lange Schritte auf dem Bildschirm dauern, `fusion.ts` welche Schritte zusammen gezeigt werden.
- `src/game/` Darstellung. `fight.ts` spielt Schritte aus `combat.ts` ab, `stage.ts` Figuren und Effekte, `gl.ts`/`shaders.ts` Zeichner, `ui.ts` HTML-Anzeige, `main.ts` Ablauf, `mapview.ts` Wegkarte mit Wegen und Feldern, `wegboden.ts` ihr beleuchteter Boden, `orte.ts` Zeichner für den Kiosk.

## Ansehen
- `sim/` Simulation mit gedachtem Spieler. `tools/shots.mjs` startet das Spiel und macht Bilder: `node tools/shots.mjs kampf|panzer|boss|run <ordner> <auflösung 0.15..1> <bilder oder sekunden> [stark|sieg|tod]`. Kleine Auflösung ist ohne Grafikkarte viel schneller.
- Film: `node tools/film.mjs <ordner> <szene> [auflösung] [bilder/s] [sekunden] [ab]` nimmt Bild für Bild auf, unabhängig von der Rechnerleistung. Tonspur dazu mit `node tools/klang.ts mix`. Szenen auch: `hieb0`…`hieb4` und jede Fusion (`roterblitz`, …), `MACHT=0..1` stellt die Stärke ein.
- Filme mit `NUR=` überspringen Bilder: Trefferbilder und Federn stimmen dann nicht, dafür immer ohne `NUR` aufnehmen. Die zwei Bilder vor jedem gewählten zeichnet `film.mjs` deshalb scharf mit, sonst steht der Held als schwarzer Umriss da. Höchstens zwei Filme gleichzeitig, sonst reicht der Speicher nicht.
- Bilder an festen Spielzeiten: `node tools/pruef.mjs <ordner> <auflösung> <von> <bis> <schritt> <gegner,…> <truppen,…> <karten,…> [etappe]`, mit `SCHWACH=gegner|truppen` sterben Figuren am ersten Treffer.

## Regeln
- Takt: `plan()` in `pace.ts` plant die Einschläge, nicht die Anfänge. Was ein Schlag auslöst, zündet auf dem Schlag, Anläufe überlappen mit dem Schritt davor. Der Name eines Glieds erscheint mit seinem Einschlag. Lange Ketten ziehen an (`zug`), zwei gleiche Treffer liegen nie enger als `ECHT`. Ansehen: `node tools/film.mjs <ordner> kette:schlag,blitz,blitz,feuer,platzen` (`NEU=1` wie beim ersten Mal, `blitz+` trifft zwei).
- Die Darstellung liest nur, was in den Schritten steht (Werte nach dem Schritt), nie den schon weitergerechneten Kampfzustand.
- Look: alles schwarz und gestochen, Farbe kommt nur mit dem Licht. Bildschirm ruhig halten, Ketten nacheinander zeigen. Blutung rot, Blitz gelb, Priesterin blau, Schild türkis, Heilung grün, Gift violett, Feuer orange, kritische Treffer rosa.
- Bedienung nur mit Klicks und großen Flächen, nie Zeitdruck.
- Karten: `stufe` ist die Seltenheit, `ab` die Freischaltung (eine Bedingung genügt, dazu muss ihr Build gekauft sein, siehe Herdfeuer), `staerkt` nur bei Episch und höher. Leeres `wenn` heißt „wirkt immer". Kommt eine Karte dazu, braucht sie ein Zeichen in `icons.ts` und einen Platz in `combat.ts`.
- Jedes Glied läuft über `once`/`fresh`+`mark`, damit keine Kette endlos wird. Diese Sperre nie umgehen.
- Fusionen (`fusion.ts`) fassen nur die Anzeige zusammen, `combat.ts` weiß nichts davon. Schaden und Wirkungen sind immer die Summe der Teile, deshalb bleibt die Siegkurve gleich. Neue Fusion: Eintrag in `FUSIONEN` in `FUSION_BILD` (`fight.ts`), in `fusion()` in `fx.ts` (Bild) und in `audio.ts` (Ton), nur wenige und klar erkennbare Paare. Gleiches mit Gleichem verschmilzt nie: Zwei Blitze schlagen zweimal ein, jeder mit eigenem Effekt, eigener Zahl, eigenem Glied in der Leiste und vollem Schaden (Entscheidung des Auftraggebers).
- Nach Änderungen an Zahlen `npm run sim` und `npm run sim:builds`, Ziele und Hebel in `docs/agenten/karten-und-builds.md`.
- Stil: Helden, Bosse und Gefährten sind gezeichneter Anime, Welt, normale Gegner und Effekte fotorealistisch. Zeichnungen des Auftraggebers nie nachzeichnen oder vereinfachen.
- Helden und Gefährten schauen im Kampf immer nach rechts, nur auf dem Heimweg nach links.
- Aura und leuchtender Rand von Helden und Bossen nie abschwächen. Höchstens drei Einschlagbilder je Sekunde (`darfBlitzen`), nie umgehen.
- Keine Jumpscares, kein Rütteln in Ereignissen. Zustände im Kampf nie als zusätzlicher Balken, sondern an der Figur.
- Neue Geräusche kommen nur aus der Ton-KI des Auftraggebers, stumme Stellen mit `TON` markieren.

## Branches und Ausgabe
- `main` ist der aktuelle, spielbare Stand. Neue Arbeit auf eigenem Branch, Pull Request gegen `main`.
- `Spiel starten.html` und der Ordner `spieldaten/` daneben sind das fertig gebaute Spiel für den Auftraggeber (Doppelklick, ohne Installation). Nur beim Zusammenführen auf `main` mit `npm run release` erneuern, nicht in Pull Requests ändern, sonst gibt es Konflikte.
- Große Dateien nach `assets/`, nie `fetch`, nichts Großes in Code einbetten. Der Demo-Link ist fast voll: vor neuen Dateien `docs/agenten/bauen-und-ausgabe.md` lesen (Grenzen für Dateien, Start und Demo).
