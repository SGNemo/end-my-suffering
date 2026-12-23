# Für Agenten

Das Spiel ist auf Deutsch, der Auftraggeber codet nicht, er testet und entscheidet. Konzept und Entscheidungen: https://claude.ai/artifact/SYhs4tWDDkcjJnBCGE84yb

## Aufbau
- `src/core/` Regeln ohne Grafik. `data.ts` enthält alle Karten, Truppen, Gegner und Zahlen (Balancing nur dort), `combat.ts` Kampf und Ketten, `map.ts` verzweigte Map (Felder und Wege), `run.ts` Angebote, Ereignisse, Fortschritt, `pace.ts` wie lange Schritte auf dem Bildschirm dauern.
- `src/game/` Darstellung. `fight.ts` spielt Schritte aus `combat.ts` ab, `stage.ts` Figuren und Effekte, `gl.ts`/`shaders.ts` Zeichner, `ui.ts` HTML-Anzeige, `main.ts` Ablauf, `mapview.ts` Map mit Wegen und Feldern, `orte.ts` Zeichner für Map-Landschaft und Ereignisorte.
- Held: `anime.ts` zeichnet ihn jedes Bild neu als Anime-Figur (keine Textur). Haltungen, Hiebe und die Idle-Haltung hängen an der Waffe: neue Waffe = neuer Eintrag in `WAFFEN` (Muster: `axt`). Ansehen: `node tools/held.mjs bild.png bogen|ruhe|kopf|gross`.
- Effekte: `fx.ts` (Einschlagbild, Schnitt, Blitz, Blut, Gift, Feuer), Zustände an der Figur in `anhaltend`. Höchstens drei Einschlagbilder je Sekunde (`darfBlitzen` in `stage.ts`), das nicht umgehen.
- Ton: `klang.ts` berechnet alle Kampfgeräusche selbst, keine Aufnahmen, keine fremden Dateien. `audio.ts` spielt sie ab. `node tools/klang.ts <ordner>` schreibt sie als WAV.
- Film: `node tools/film.mjs <ordner> <szene> [auflösung] [bilder/s] [sekunden] [ab]` nimmt Bild für Bild auf, unabhängig von der Rechnerleistung. Tonspur dazu mit `node tools/klang.ts mix`.
- `sim/` Simulation mit gedachtem Spieler. `tools/shots.mjs` startet das Spiel und macht Bilder: `node tools/shots.mjs kampf|panzer|boss|run <ordner> <auflösung 0.15..1> <bilder oder sekunden> [stark|sieg|tod]`. Kleine Auflösung ist ohne Grafikkarte viel schneller.
- `assets/` fertige Texturen, gebaut mit `tools/art/build.py` aus Blender-Bildern (Quellen in `tools/art/quellen`). Ereignisorte und Map-Landschaft: `quellen/orte.py` rendert, `tools/art/orte.py` legt den Stil darüber. Jedes Ereignis hat absichtlich einen eigenen Stil (Sternkarte, Wachskreide, Comic, 8-Bit, Buntglas), der sich in Weg, Feld, Bild und Tafeln wiederholt. Neues Ereignis: Text in `run.ts`, Eintrag in `STILE` (`mapview.ts`), Stil in `orte.ts` und `.o-<id>` in `style.css`.

## Regeln
- Die Darstellung liest nur, was in den Schritten steht (Werte nach dem Schritt), nie den schon weitergerechneten Kampfzustand.
- Nach Änderungen an Zahlen: `npm run sim` und `npm run sim:builds`. Ziel für Siege nach 0/5/20/50 Runs: unter 5, etwa 15, 45, 70 %.
- Look: alles schwarz und gestochen, Farbe kommt nur mit dem Licht. Bildschirm ruhig halten, Ketten nacheinander zeigen. Blutung rot, Blitz gelb, Priesterin blau, Schild türkis, Heilung grün, Gift violett, Feuer orange, kritische Treffer rosa.
- Bedienung nur mit Klicks und großen Flächen, nie Zeitdruck.
- Karten: `stufe` ist die Seltenheit, `ab` die Freischaltung (eine Bedingung genügt), `staerkt` nur bei Episch und höher. Leeres `wenn` heißt „wirkt immer". Kommt eine Karte dazu, braucht sie ein Zeichen in `icons.ts` und einen Platz in `combat.ts`.
- Jedes Glied läuft über `once`/`fresh`+`mark`, damit keine Kette endlos wird. Diese Sperre nie umgehen.

## Branches und Ausgabe
- `main` ist der aktuelle, spielbare Stand. Neue Arbeit auf eigenem Branch, Pull Request gegen `main`.
- `Spiel starten.html` ist das fertig gebaute Spiel für den Auftraggeber (Doppelklick, ohne Installation). Nur beim Zusammenführen auf `main` mit `npm run release` erneuern, nicht in Pull Requests ändern, sonst gibt es Konflikte.
