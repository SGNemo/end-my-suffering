# Gemalte Figuren selbst erzeugen (kostenlos, ohne Grafikkarte)

Freies Bildmodell SDXL Base 1.0 (Lizenz CreativeML OpenRAIL++-M) auf dem Prozessor, als Stilvorlage dient der gemalte Schuster. Etwa 90 s für 640 × 832 bei 16 Schritten, drei bis vier Minuten für 832 × 1088 bei 20. Braucht etwa 9 GB Speicher: nicht neben mehreren Browsern laufen lassen.

1. Arbeitsordner `WERK` mit `jobs`, `getan`, `aus`, `lager`; `ref_warm.png` und `ref_kalt.png` von hier hineinlegen. `pip install torch diffusers transformers accelerate` in eine eigene Umgebung.
2. Modell nach `WERK/modell/sdxl`: huggingface.co ist im Container gesperrt, das offizielle Abbild `ai/stable-diffusion` auf Docker Hub enthält es als DDUF-Datei. Das ist ein ZIP, einfach entpacken, vorher die Prüfsumme vergleichen.
3. `WERK=… python lauf.py` laufen lassen, Aufträge als `jobs/<name>.json` ablegen, Bilder kommen nach `aus/<name>.png`:
   `{"p": "portrait of a very old clockmaker, …, black background", "init": "schwarz.png", "noise": 0.97, "ref": "ref_warm", "staerke": 0.9, "saat": 51, "w": 832, "h": 832, "schritte": 16}`

Was funktioniert: Beschreibung kurz (77 Zeichenbausteine samt Stil), mit einem schwarzen Bild beginnen (`noise` .97), damit der Grund dunkel bleibt. Mehrere kleine Versuche, das beste Bild grob zurechtmalen oder zusammensetzen und mit `noise` um .4 groß nacharbeiten, `maske` begrenzt das auf eine Stelle. Hände und Tiere brauchen mehrere Versuche. Die Vorlage liegt zerschnitten vor, sonst malt es den Schuster nach.
Danach freistellen und einbauen: `../ereignisse/malerei.py`.

## Vorhandene Räume übermalen

Das vorhandene Bild in 1344x768 als Ausgangsbild, 20 Schritte, dieselbe Stilvorlage. Rauschen .45 bis .5: Aufbau bleibt genau stehen, Flammen, Lichter und Antworten passen weiter (alle Räume der Ereignisse). .58: viel stärker gemalt, aber einzelne Dinge wechseln Ort oder Art, nur nehmen, wenn das Spiel dort nichts Eigenes einsetzt (Fuchsbude). Schrift und Gesichter übersteht es nicht, die kommen aus dem alten Bild (`ALT` in `malerei.py`). Einbau: `malerei.py raeume <name>`.

## Ganze Orte malen (bester Weg)

`skizzen.py <ort>` zeichnet eine grobe Farbskizze (Flächen, Verläufe, Pinselstriche) und legt den Auftrag an. Mit Rauschen .66 bis .86 wird daraus in zwei bis drei Minuten ein dichtes, gemaltes Bild, dessen Aufbau, Licht und Farbe die Skizze bestimmt. Jeder Ort bekommt eine eigene Farbe, dort wo Schrift steht bleibt die Skizze ruhig. `stil` ersetzt den Stilsatz für Figuren. Einzelne Stellen nachbessern mit `maske` und Rauschen um .66 (so kamen die Heiligen in den Beichtstuhl). Einbau: `../ereignisse/malerei.py orte <name>`. `alt()` nimmt das jetzige Bild im Spiel als Grundlage.

## Lizenz

Gelesen am 24.12.2026 (CreativeML Open RAIL++-M vom 26. Juli 2023, Kopie auf Hugging Face, nicht die Seite von Stability AI selbst): Der Lizenzgeber erhebt keine Rechte an den Bildern, es gibt keine Umsatzgrenze, keine Pflicht zur Nennung und kein Verbot, sie zu verkaufen. Für die Bilder gelten nur die Nutzungsverbote aus Anhang A (nichts Rechtswidriges, keine Schäden für Minderjährige, keine Falschinformationen, Verleumdung oder Diskriminierung und Ähnliches). Weitergabepflichten gelten für das Modell, das wir nicht mitliefern.
