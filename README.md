# End My Suffering (Arbeitstitel)

**Neuesten Stand holen:** in diesem Ordner `git pull` ausführen, oder in GitHub Desktop auf „Pull origin“ klicken.
**Spielen:** Doppelklick auf [`Spiel starten.html`](Spiel%20starten.html), das Spiel öffnet sich im Browser und braucht keine Installation und kein Internet. Der Ordner `spieldaten` muss daneben liegen bleiben.

Einhand-Roguelite mit Kettenreaktionen. Der Held kämpft von selbst, du wählst Karten und Truppen, die sich gegenseitig auslösen. Dies ist die Demo: ein Run mit zwei Etappen zu je neun Stationen auf verzweigten Maps, 61 Karten in fünf Seltenheiten, sechs Truppen, zwei Bosse, ein dauerhaftes Upgrade.

```
npm install
npm run build        # baut dist/index.html und dist/spieldaten
npm run release      # baut und legt „Spiel starten.html“ und „spieldaten“ nach oben
npm run dev          # http://localhost:5173, baut bei jedem Laden neu
npm test             # Regeln des Kampfs und des Runs
npm run check        # Typen
npm run sim          # Schwierigkeitskurve nach 0, 5, 20, 50 Runs
npm run sim:builds   # Vergleich der gedachten Builds, ohne und mit Build-Unlocker
```

Technik: TypeScript und WebGL 2 im Browser, weil dieselbe Kampflogik so ohne Grafik simuliert werden kann und Agenten das Spiel selbst starten und ansehen können.

Alle Kampfgeräusche werden im Code berechnet (`src/game/klang.ts`), es gibt keine fremden Tonquellen.

## Windows-Programm (.exe)
- Herunterladen: https://github.com/SGNemo/end-my-suffering/releases/latest/download/End-My-Suffering.exe . Doppelklick richtet das Spiel ein, legt ein Symbol auf den Desktop und startet es.
- Danach holt es sich jeden neuen Stand selbst, eingerichtet wird er beim Beenden.
- Es ist nicht signiert, deshalb warnt Windows beim ersten Mal: „Weitere Informationen“, dann „Trotzdem ausführen“.
