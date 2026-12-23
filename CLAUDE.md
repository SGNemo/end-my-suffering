# Für Agenten

Das Spiel ist auf Deutsch, der Auftraggeber codet nicht, er testet und entscheidet. Konzept und Entscheidungen: https://claude.ai/artifact/SYhs4tWDDkcjJnBCGE84yb

## Aufbau
- `src/core/` Regeln ohne Grafik. `data.ts` enthält alle Karten, Truppen, Gegner und Zahlen (Balancing nur dort), `combat.ts` Kampf und Ketten, `map.ts` verzweigte Map (Felder und Wege), `run.ts` Angebote, Ereignisse, Fortschritt, `pace.ts` wie lange Schritte auf dem Bildschirm dauern, `fusion.ts` welche Schritte zusammen gezeigt werden.
- `src/game/` Darstellung. `fight.ts` spielt Schritte aus `combat.ts` ab, `stage.ts` Figuren und Effekte, `gl.ts`/`shaders.ts` Zeichner, `ui.ts` HTML-Anzeige, `main.ts` Ablauf, `mapview.ts` Map mit Wegen und Feldern, `orte.ts` Zeichner für Map-Landschaft und Ereignisorte.
- Held: 3D-Anime-Figur, live gezeichnet. `held3d.ts` lädt `assets/held.glb` (three.js, VRM), formt sie um (Ärmel, Haarstacheln, Schattierung), rechnet den Mantel als Stoff und stellt Haltungen über Hand- und Fußziele. `haltung.ts` enthält nur Zahlen: Ruhe, Kunststück, fünf Hiebe über einer Zeitachse (Einschlag bei 1.74), je Waffe ein Eintrag in `WAFFEN`. Eine zweite Figur kann dieselben Haltungen nutzen: anderes Modell laden, Proportionen gleicht die Zielrechnung aus. Ansehen: `node tools/held.mjs bild.png bogen|ruhe|gross|kopf|portrait`. Modell neu bauen und Herkunft/Lizenz: `tools/art/held/held.py`.
- Der Held wirkt gezeichnet, die Effekte realistisch: das ist der gewollte Stilbruch. `tusche.ts` macht aus dem Modell flache Farben mit Tuschelinien und malt Wischbilder. `blattZeit()` in `stage.ts` legt fest, welches Blatt wann steht (geduckt halten, Schraffur übers Feld, Pose halten, Wischbild, Einschlag halten, Rücksprung). Nie fließend überblenden, neu gezeichnet wird nur bei neuem Blatt. `stage.extrem` ist eine stärker überzeichnete Fassung (`EXTREM=1` bei `film.mjs`).
- Waffe: zurzeit das Schwert (`stage.waffe`, `held3d.waffe`). Die Axt bleibt für später im Code und braucht dann eigene Haltungen im neuen Stil.
- Stärke: `stage.macht` (0..1, aus dem Wert der Karten in `main.ts`) steuert Aura, Lichtspur der Klinge und welche Hiebe vorkommen. Die Lichtspur rechnet mit `klinge()` aus denselben Haltungen.
- Nahaufnahme der Augen: `stage.blick()` (Bild aus `held3d.nah()`, Rahmen `#blick` in `style.css`), ausgelöst in `fight.ts` vor starken Hieben. Nur ab `macht` .3, bei Tempo 1×, nicht im ruhigen Modus, höchstens alle 24 s. Ansehen: `node tools/film.mjs <ordner> blick`.
- Effekte: `blitz.ts` (verästelte Blitze in fünf Arten), `fx.ts` (Fusionen, Einschlagbild, Schnitt, Blitz, Blut, Gift, Feuer), Zustände an der Figur in `anhaltend`. Höchstens drei Einschlagbilder je Sekunde (`darfBlitzen` in `stage.ts`), das nicht umgehen.
- Ton: `klang.ts` berechnet alle Kampfgeräusche selbst, keine Aufnahmen, keine fremden Dateien. `audio.ts` spielt sie ab. `node tools/klang.ts <ordner>` schreibt sie als WAV.
- Film: `node tools/film.mjs <ordner> <szene> [auflösung] [bilder/s] [sekunden] [ab]` nimmt Bild für Bild auf, unabhängig von der Rechnerleistung. Tonspur dazu mit `node tools/klang.ts mix`. Szenen auch: `hieb0`…`hieb4` und jede Fusion (`roterblitz`, …), `MACHT=0..1` stellt die Stärke ein.
- `sim/` Simulation mit gedachtem Spieler. `tools/shots.mjs` startet das Spiel und macht Bilder: `node tools/shots.mjs kampf|panzer|boss|run <ordner> <auflösung 0.15..1> <bilder oder sekunden> [stark|sieg|tod]`. Kleine Auflösung ist ohne Grafikkarte viel schneller.
- Gegner und Truppen: `tools/art/figuren/` zeichnet sie komplett selbst (Python, kein Blender; `pip install numba scikit-image scipy opencv-python-headless pillow`). Jede Figur steht in `figuren.py`, dazu `<name>_b()` mit Ruhe, Angriff, Treffer, Tod. Ansehen: `python3 probe.py bild.png wolf`. Einbauen: `python3 bauen.py ../../../assets`. Welches Bild wann läuft: `src/game/figures.ts`, starten mit `st.act(...)`.
- Kampfplatz: `src/game/world.ts` ordnet Wald und Moor an (Wind, Krähen, Augen, Glühwürmchen, Laterne), `World.setze` wählt den Ort. Bilder dazu: `umgebung.py`, gebaut mit `python3 umbau.py ../../../assets`.
- Texturen je Atlas: `_c` Farbe, `_s` Umriss, `_t` Schwelle der Stichlinien, `_l` Licht, `_x`/`_y` Relief. Ohne Licht zeigt der Zeichner nur Linien, mit Licht Farbe.
- Bilder an festen Spielzeiten: `node tools/pruef.mjs <ordner> <auflösung> <von> <bis> <schritt> <gegner,…> <truppen,…> <karten,…> [etappe]`, mit `SCHWACH=gegner|truppen` sterben Figuren am ersten Treffer.
- `assets/` fertige Texturen. Ereignisorte und Map-Landschaft: `quellen/orte.py` rendert, `tools/art/orte.py` legt den Stil darüber. Jedes Ereignis hat absichtlich einen eigenen Stil (Sternkarte, Wachskreide, Comic, 8-Bit, Buntglas), der nur im Ereignis selbst zu sehen ist (Bild und Tafeln). Die Map bleibt einheitlich schwarzer Stich mit denselben Zeichen für jede Feldart, dort keine Stilbrüche. Der Shop (Nachtkiosk der Zahnfee, Neonröhren) läuft genauso, Waren und Kauf in `run.ts` (`waren`, `kaufen`), Preise und Zähne je Kampf in `data.ts` (`LADEN`, `ZAEHNE`). Neues Ereignis: Text in `run.ts`, Eintrag in `STILE` (`mapview.ts`), Stil in `orte.ts` und `.o-<id>` in `style.css`.

## Regeln
- Takt: `plan()` in `pace.ts` plant die Einschläge, nicht die Anfänge. Was ein Schlag auslöst, zündet auf dem Schlag, Anläufe überlappen mit dem Schritt davor. Der Name eines Glieds erscheint mit seinem Einschlag.
- Die Darstellung liest nur, was in den Schritten steht (Werte nach dem Schritt), nie den schon weitergerechneten Kampfzustand.
- Nach Änderungen an Zahlen: `npm run sim` und `npm run sim:builds`. Ziel für Siege nach 0/5/20/50 Runs: unter 5, etwa 15, 45, 70 %.
- Look: alles schwarz und gestochen, Farbe kommt nur mit dem Licht. Bildschirm ruhig halten, Ketten nacheinander zeigen. Blutung rot, Blitz gelb, Priesterin blau, Schild türkis, Heilung grün, Gift violett, Feuer orange, kritische Treffer rosa.
- Bedienung nur mit Klicks und großen Flächen, nie Zeitdruck.
- Karten: `stufe` ist die Seltenheit, `ab` die Freischaltung (eine Bedingung genügt), `staerkt` nur bei Episch und höher. Leeres `wenn` heißt „wirkt immer". Kommt eine Karte dazu, braucht sie ein Zeichen in `icons.ts` und einen Platz in `combat.ts`.
- Jedes Glied läuft über `once`/`fresh`+`mark`, damit keine Kette endlos wird. Diese Sperre nie umgehen.
- Fusionen (`fusion.ts`) fassen nur die Anzeige zusammen, `combat.ts` weiß nichts davon. Schaden und Wirkungen sind immer die Summe der Teile, deshalb bleibt die Siegkurve gleich. Neue Fusion: Eintrag in `FUSIONEN` in `FUSION_BILD` (`fight.ts`), in `fusion()` in `fx.ts` (Bild) und in `audio.ts` (Ton), nur wenige und klar erkennbare Paare.

## Branches und Ausgabe
- `main` ist der aktuelle, spielbare Stand. Neue Arbeit auf eigenem Branch, Pull Request gegen `main`.
- `Spiel starten.html` ist das fertig gebaute Spiel für den Auftraggeber (Doppelklick, ohne Installation). Nur beim Zusammenführen auf `main` mit `npm run release` erneuern, nicht in Pull Requests ändern, sonst gibt es Konflikte.
- Der Demo-Link sperrt `fetch`, auch auf `blob:`. Bilder und Modelle immer über `<img>` oder eingebettete Daten laden, sonst fehlen sie nur dort. Die Datei muss unter 16 MB bleiben.
