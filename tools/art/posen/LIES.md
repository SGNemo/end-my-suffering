# Bilder des Auftraggebers einbauen (Paket `/mnt/project-files/gemini-paket/`)

Dateinamen und Inhalt stehen in `GESAMT-PROMPT.txt` dort. `pip install opencv-python-headless scipy`. Alles aus diesem Ordner starten.

1. Gefährten (`<id>_kampf`, `<id>_reaktion`; wolfswelpe = `wolf`, moorfunke = `irrlicht`):
   `PROBE=<ordner> python3 einbauen.py wolf wolfswelpe_kampf.png wolfswelpe_reaktion.png`
   Übersichten ansehen (roter Grund zeigt graue Säume, dunkler helle). Schaut die Figur nach links: `spiegeln`. Ist das zweite Blatt anders groß gezeichnet: `reaktion=1.1`. Sitzen die Tiere nicht in zwei Reihen: `breit` weglassen, das Werkzeug erkennt es. Berühren sich Figuren, trennt es an der schmalsten Stelle und sagt es, notfalls `TEILE="0.26,0.5,0.73"`.
   Das zweite Blatt darf fehlen, dann springen andere Posen ein und Ohnmächtige kippen um. Reihenfolge der Posen: Ruhe, Ausholen, Zuschlagen, großer Moment; Getroffen, Taumelt, Ohnmächtig, Rast (Rast hat noch keinen Platz im Spiel).
   Nahbild: `python3 nah.py gefaehrte wolf wolfswelpe_nah_neu.png`.
2. Kerzenprinz: `nah.py intro prinz_nah …` und `nah.py intro prinz_ganz …` mit `PROBE`, am Raster Augen und Flammen ablesen und in `intro_prinz.ts` (`FLAMMEN_NAH`, `FLAMMEN_GANZ`, `AUGEN`, `AUGEN_GANZ`) und `held_gross.ts` (`GROSS.prinz`, dort darf dann dasselbe Bild stehen) eintragen. Auswahlbild: `node tools/wahlbild.mjs`.
   Posen: `schneiden.py prinz_kampf.png prinz_kampf <ordner>`, dann `nah.py krit prinz_1 <ordner>/prinz_kampf_2.png` und in `helden.ts` `nah: [null, { bild, ort, hoehe, augen, klinge }, …]` (Art 1 aus der Luft, Art 2 viele Schnitte). Drehblatt und Reaktionen sind Vorlagen für `prinz3d.ts` und `haltung.ts`: Die Figur im Kampf bleibt das Modell, sonst stünden zwei Zeichenstile derselben Figur nebeneinander.
3. Bosse als gezeichnete Posen: `python3 boss.py tod|hexe|zahnfee <ordner mit <boss>_kampf.jpg, <boss>_drehblatt.jpg>`, Angaben in `boss.json`. `loecher` sind Kästen, in denen umschlossenes Grau entfernt wird (sonst nirgends, Gesichter und Rüstung sind auch grau), `flamme` nimmt eine gemalte Flamme weg, `kopie` holt ein fehlendes Teil aus einer anderen Pose. Händlerin: `haendlerin.py <ordner>`. Intros feiner als 768 breit: letzter Wert von `nah.py intro`, im Intro mit `feiner` angemeldet.
4. Andere Helden genauso. Ansehen: `node tools/wesen.mjs <ordner> wolf ruhe|angriff|treffer|tod|gross 1 30 2`, `node tools/film.mjs <ordner> krit1`.
