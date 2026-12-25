# Bilder des Auftraggebers einbauen (Paket `/mnt/project-files/gemini-paket/`)

Dateinamen und Inhalt stehen in `GESAMT-PROMPT.txt` dort. `pip install opencv-python-headless scipy`. Alles aus diesem Ordner starten.

1. Gefährten (`<id>_kampf`, `<id>_reaktion`; wolfswelpe = `wolf`, moorfunke = `irrlicht`):
   `PROBE=<ordner> python3 einbauen.py wolf wolfswelpe_kampf.png wolfswelpe_reaktion.png`
   Übersichten ansehen (roter Grund zeigt graue Säume, dunkler helle). Schaut die Figur nach links: `spiegeln`. Ist das zweite Blatt anders groß gezeichnet: `reaktion=1.1`. Sitzen die Tiere nicht in zwei Reihen: `breit` weglassen, das Werkzeug erkennt es. Berühren sich Figuren, trennt es an der schmalsten Stelle und sagt es, notfalls `TEILE="0.26,0.5,0.73"`.
   Liegt die Ohnmacht an vierter Stelle: `reihe=1243`. Das zweite Blatt darf fehlen, dann springen andere Posen ein und Ohnmächtige kippen um. Reihenfolge der Posen: Ruhe, Ausholen, Zuschlagen, großer Moment; Getroffen, Taumelt, Ohnmächtig, Rast (Rast hat noch keinen Platz im Spiel).
   Weitere Angaben: `<pose>=<bild>:<nr>[:größe]` nimmt eine einzelne Pose aus einem anderen Blatt, `geste1=…` und weiter sind Kleinigkeiten für die Ruhe, `als=<id>2` legt das Aussehen nach dem Ausbau daneben ab (dann auch in `pakete.ts` unter `ausbau` eintragen).
   Freistellen: `FREI=ganz` lässt Grau im Inneren stehen (graue Haut, Metall), `locker` nimmt mehr weg, `schatten` entfernt gemalte Bodenschatten, `schleier` macht grauen Schleier halb durchsichtig. `LOCH="x,y;x,y"` öffnet genau die Lücken an diesen Punkten des ersten Blatts (etwa zwischen Arm und Körper), `LOCH2` die des zweiten. Alle Aufrufe, wie sie im Spiel stecken: `alle.sh`.
   `FREI=alles` entfernt Grau überall, auch in jeder kleinen Lücke (für Geäst wie die Dornenranke, nicht für graue Metalle oder Knochen). Das Blatt des Knochenritters geht zuerst durch `ritterblatt.py`. Alle Aufrufe mit ihren Angaben stehen in `alle.sh` (`NUR=<id>` für einen).
   Nahbild: `python3 nah.py gefaehrte wolf wolfswelpe_nah_neu.png`.
2. Kerzenprinz: `nah.py intro prinz_nah …` und `nah.py intro prinz_ganz …` mit `PROBE`, am Raster Augen und Flammen ablesen und in `intro_prinz.ts` (`FLAMMEN_NAH`, `FLAMMEN_GANZ`, `AUGEN`, `AUGEN_GANZ`) eintragen, `held_gross.ts` nimmt dieselben Werte. Auswahlbild: `node tools/wahlbild.mjs`.
   Posen: `schneiden.py prinz_kampf.png prinz_kampf <ordner>`, dann `nah.py krit prinz_1 <ordner>/prinz_kampf_2.png` und in `helden.ts` `nah: [null, { bild, ort, hoehe, augen, klinge }, …]` (Art 1 aus der Luft, Art 2 viele Schnitte). Drehblatt und Reaktionen sind Vorlagen für `prinz3d.ts` und `haltung.ts`: Die Figur im Kampf bleibt das Modell, sonst stünden zwei Zeichenstile derselben Figur nebeneinander.
3. Andere Helden genauso. Ansehen: `node tools/wesen.mjs <ordner> wolf ruhe|angriff|treffer|tod|gross 1 30 2`, `node tools/film.mjs <ordner> krit1`.
