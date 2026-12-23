# End My Suffering (Arbeitstitel)

Einhand-Roguelite mit Kettenreaktionen. Der Held kämpft von selbst, du wählst Karten und Truppen, die sich gegenseitig auslösen. Dies ist die Demo: ein Run mit sieben Etappen, 61 Karten in fünf Seltenheiten, sechs Truppen, ein Boss, ein dauerhaftes Upgrade.

**Spielen:** `dist/index.html` nach dem Bauen im Browser öffnen (Chrome, Edge, Firefox). Es ist eine einzige Datei ohne weitere Abhängigkeiten.

```
npm install
npm run build        # baut dist/index.html
npm run dev          # http://localhost:5173, baut bei jedem Laden neu
npm test             # Regeln des Kampfs und des Runs
npm run check        # Typen
npm run sim          # Schwierigkeitskurve nach 0, 5, 20, 50 Runs
npm run sim:builds   # Vergleich der gedachten Builds, ohne und mit Build-Unlocker
```

Technik: TypeScript und WebGL 2 im Browser, weil dieselbe Kampflogik so ohne Grafik simuliert werden kann und Agenten das Spiel selbst starten und ansehen können.

Alle Kampfgeräusche werden im Code berechnet (`src/game/klang.ts`), es gibt keine fremden Tonquellen.
