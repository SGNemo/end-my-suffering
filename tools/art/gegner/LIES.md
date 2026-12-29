# Fotorealistische Gegner

Jeder normale Gegner ist eine echte 3D-Figur, in Blender aus der Kamera des Spiels gerechnet. Heraus kommt je Figur ein Atlas aus drei Bildern (`assets/geg_<name>_c|l|v.webp`) und ein Eintrag in `assets/gegner.json`:
- `c` Farbe, `l` Anteil von Licht links (R), rechts (G) und Eigenleuchten (B), der Rest ist Licht von hinten oben, `v` Weg jedes Punkts bis zum nächsten Bild.

## Arbeitsordner (`WERK`)
Vorlagen liegen nicht im Repo, alle sind CC0:
- `mod/<name>/<name>.blend`, `tex/…`: Modelle und Oberflächen von Poly Haven (`api.polyhaven.com`), Namen stehen in den Figurendateien (`lade`, `foto`), holen wie in `tools/art/platz/holen.py`.
- `mensch/`: Daten von MakeHuman aus dem npm-Paket `ara3d-data` 1.4.0 (Ordner `assets`). Nur die Datendateien lesen, nichts daraus ausführen.
- `tier/{cat,deer,fox,frog,husky,stag,wolf}.glb`: Quaternius, von `poly.pizza/u/Quaternius`.

`pip install bpy OpenEXR pillow numpy`

## Rechnen
```
export WERK=<ordner>
python3 -I rechne.py $PWD ritter .8 10 r0,a5,a8      # Vorschau: Güte, Proben, Bilder
python3 zeig.py $WERK ritter bild.png r0,a5,a8       # ansehen, je Zeile eine Lichtlage
for i in 0 1 2; do python3 -I rechne.py $PWD ritter 1.25 14 alle $i/3 & done; wait   # alles, `FELL=.6` spart Haare
python3 packen.py $WERK ritter ../../../assets
```
Zwei Prozesse reichen. Je Bild etwa 5 Sekunden, weil nur der Ausschnitt um die Figur gerechnet und entrauscht wird (`rand()`), im ganzen Bild waren es 19. Zustände: `r` Ruhe (14, Schleife), `a` Angriff (39, Einschlag bei `EINSCHLAG` in `figures.ts`), `t` Treffer (10), `d` Tod (16), ihre Stellen im Ablauf stehen in `ZEIT` (`rechne.py`), dicht um den Hieb: Mit 14 gleichmäßigen Bildern sprang die Waffe von Bild zu Bild, dazu `g` Gang (10, Schleife) für alle in `GANG` (`rechne.py`): `schritt` für zwei Beine, `trab` für vier (`basis.py`), beide liegen über dem ersten Bild der Ruhe. Bei Röcken und Mänteln kleine Schritte, sonst stoßen die Knie durch.
Nach jeder Änderung an `MASS` oder `HOCH` die Vorlage neu rechnen (`vor`), sonst passt die Tiefe nicht und das Foto verschwindet ohne Meldung von der Figur.

## Oberfläche vom Foto (`haut.py`, `foto_ki.py`)
Die 3D-Figur gibt Form und Bewegung, Haut, Stoff, Fell und Metall kommen von einem fotoähnlichen Bild derselben Haltung:
```
python3 -I rechne.py $PWD ritter 1 24 vor           # Vorlage: WERK/haut/<name>_vor.png
KI=<ordner> python foto_ki.py ritter:.5:1           # name:rauschen:saat, SDXL wie in ../bildki, etwa 2 Minuten, 9 GB
cp $WERK/haut/ritter_foto_.5_1.png $WERK/haut/ritter_foto.png
```
Danach legt `rechne.py` es von selbst auf die Figur (`HAUT=0` schaltet ab): `haut.lege` merkt sich zu jedem Punkt, wo er im Ruhebild r0 lag, das Bild wandert also mit. Verwendet wird der Unterschied zwischen Foto und Vorlage (Farbe breit, Zeichnung fein, dazu Relief), damit Licht und Schatten echt gerechnet bleiben. Wo das Foto nicht hinsieht, gilt die mittlere Farbe des Stoffs.
- Rauschen .45 bis .6: darunter bleibt es Plastik, darüber stimmt die Form nicht mehr. Die Vorlage ist abgedunkelt und hat Bildkorn, sonst malt das Modell glatte Haut.
- `TIERE`: Das Foto trägt das Fell, der Körper wird bis unter die Haarspitzen aufgedickt, echte Haare stehen nur noch am Umriss.
- `ALT`: wie getragen und fleckig Stoff ist, auch dort, wo das Foto nicht hinreicht. `TON`: Fell nachträglich färben.
- Meldung `ANDERS`: Der Körper hat andere Punktzahl als sein Netz und bekommt kein Foto.

## Keine Spielfiguren (Urteil des Auftraggebers)
Woran man eine Spielfigur erkennt, und was dagegen steht:
- Blick von oben: `HOCH` in `basis.py` steht auf 17 Grad, fast von vorn wie beim Helden. Nie steiler.
- Großer Kopf, kurze Beine, klein neben Held und Ratte: `MASS` in `rechne.py` (Breite, Höhe, einzelne Knochen). Ein Mensch ist im Spiel etwa so hoch wie der Held (265 Bildpunkte). Ein wenig größer ohne neues Rechnen: `GROSS` in `packen.py`, dazu `size` in `LOOK` (`fight.ts`).
- Glanz: `haut.py` hält alles matt außer Augen, Zähnen, Gummi und Metall.
- Bunt und sauber: Farben gedämpft, alles getragen, schmutzig, abgeblättert. Keine Knopfaugen, bei Märchenfiguren lieber Zähne, Krallen und tief liegende Augen.
- Augen im Foto müssen genau auf den Augen der Vorlage liegen, sonst hat die Figur zwei. Notfalls aus `<name>_vor.png` ins Foto kopieren.

## Neue Figur
`<name>.py` mit `RAHMEN`, `baue()` und `haltung(z, u, i)`. Bausteine: `mensch.py` (Körper aus Reglern, Kleidung, Röcke), `leute.py` (Waffen, Ranken, Wickel, `rechts()` für Rechtshänder), `vierbein.py` (Tiere mit Fell), `form.py` (Körper aus Formen: Lebkuchen, Gummi, Holz). Haltungen sind Drehungen in Achsen der Figur, Füße Zielpunkte (`z_fuss.*`). Anbauteile in der Ruhelage anbringen, erst danach skalieren und drehen. Helle Kleidung in `DUNKLER` (`packen.py`) dämpfen. Danach in `pakete.ts` dem Ort zuordnen.

## Ohne Bildmodell und mit altem Foto
- `korn.py <name>` malt Poren, Krümel und Flecken auf das Ruhebild und ersetzt `foto_ki.py`, wenn das Bildmodell die Form umdeutet (Lebkuchen wurde zum Overall, der Apfel zum Kürbis) oder der Rechner kein AMX hat (dann über zwei Minuten je Schritt, `GROESSE=.7 SCHRITTE=14` halbiert das). Der Grund muss glatt bleiben, daran erkennt `haut.py` den Umriss. So gebaut: `apfel`, `lebmann`, `moorkroete`.
- Ändert sich nur ein Teil der Figur (Schurz des Riesen, Schürze, Mantel), bleibt das alte Foto überall dort, wo altes und neues Ruhebild gleich sind, sonst kommt das neue Ruhebild hinein. Fotos immer ansehen: Beim Riesen hatte das Modell ein Gesicht auf Bauch und Keule gemalt.
- Stoff (`rock` in `mensch.py`): `tief` legt hängende Falten mit scharfen Tälern (`zahl` rundum), `folgt` unter 1 lässt ihn unter dem Bauch nach innen fallen. Ohne beides sieht er wie ein Topf aus.
- Größe im Spiel: `GROSS` in `packen.py`, `size` in `fight.ts` stellt nur Balken und Treffpunkte. `SAUM` nimmt festen Figuren den hellen Plüschrand.
- Netze klein halten: über etwa 150 000 Punkte braucht ein Prozess 5 GB, drei davon beendet der Kernel.

Wege prüfen: `python3 wegtest.py <figur>` nach dem Packen, die letzte Zahl muss klar die kleinste sein (Blender schreibt den Weg mit umgekehrtem Vorzeichen, `FS_GEG` dreht es). `eilig` nur noch über 110 Spielbildpunkten Weg, dort springt das Bild. Immer nur eine Figur gleichzeitig packen (bis 6 GB) und dabei keinen Browser öffnen.

## Körper und Kleidung, die stimmen

- Wird ein Körper mit den Reglern allein zu dick, bekommt er Wespentaille und Ballonbauch (alter Riese). `Mensch(…, form=funktion)` verschiebt die Punkte danach selbst: `wanst()` in `riese.py` baut einen einzigen schweren Bauch, der über den Schurz hängt, `schaedel()` in `nussknacker.py` den Klotzkiefer. Gelenke in `J` mitschieben, wenn sich der Kopf ändert.
- Massige Figuren brauchen massige Beine, Füße, Hände (`armslegs/l-…`, `r-…`), sonst kippt die Figur optisch.
- Eine Schürze ist kein Rock: `rock(breite=…)` macht sie nur vorn, `auf=` hält Stoff immer über Haut und Hose, `eng=True` lässt Latz und Gürtel genau mit dem Körper gehen.
- Nie Beine eines Tiers weit aus der Ruhelage strecken, in der sie gefaltet liegen (Moorkröte): Die Haut reißt in Splitter. Kleine Winkel reichen, der Sprung kommt aus dem Rumpf.
- `foto_ki.py` nie neben Renderprozessen laufen lassen (über 8 GB). Ohne AMX `GROESSE=.85 SCHRITTE=18`, Stärke .35 bis .45, sonst passen Hände und Kopf nicht mehr zur Form.

## Aus einem Foto des Auftraggebers
Roggenmuhme, Spindelspinne, Butzemann und Köhler sind nicht gebaut, sondern aus je einem Foto geformt. Das Foto liegt danach selbst auf dem Körper, deshalb sieht die Figur aus wie bestellt.
1. Foto freistellen: `aus_foto_frei.py` (Umriss `<name>_rgba.png`, Eingang für die Form `<name>_form.png`). Boden zwischen den Füßen sauber wegnehmen, sonst wächst er an.
2. Form: freie 3D-KI TripoSG (MIT, ohne Grafikkarte). Einmal einrichten mit `../modell3d/holen.sh` (eigene Python-Umgebung mit `torch`, `transformers`, `diffusers==0.36.0`, `einops`, `jaxtyping`, `safetensors`, `trimesh`, `rtree`, `numba`, `fast-simplification`, `scikit-image`, `opencv-python-headless`), dann `formen.py <name>_form.png form.npy` und `entfalten.py form.npy roh.glb 9`. Zusammen etwa 15 Minuten und 5 GB Speicher je Figur, nichts daneben rechnen.
3. Gelenke in `aus_foto.json` eintragen, in Bildpunkten des Fotos (2000 breit). `rock` hängt Rock und Schöße an die Hüfte, `nur_vorn` (Mitte und Radius) hält ein Gesicht von der Rückseite fern. `zu` (Kasten) entfernt Stoff, der eine Hand mit dem Mantel verbindet und beim Heben mitgezogen würde. `glut` (Kreise) macht helle Risse im Foto zu eigenem Licht (`_glut.png`), die Figur gehört dann in `packen.py` in die Liste bei `LICHT` und braucht einen Eintrag in `LAMPE` (`gegnerbild.ts`). Die übrige Haut mit `DUNKLER` kräftig dämpfen, sonst wird Ruß unter warmem Licht beige.
4. `python -I aus_foto.py <name> roh.glb <name>_rgba.png $WERK/form/<name>.npz pruef.jpg` (10 Sekunden). Im Prüfbild müssen Umriss und Foto aufeinander liegen und die Farben rechts an Gelenken wechseln.
5. `<name>.py` nach dem Muster `roggenmuhme.py` (`figur()` aus `fotofigur.py`), rechnen und packen wie alle anderen.

Weitere Angaben je Figur in `aus_foto.json`: `loch` (dunkle Augenhöhlen), `nur_vorn` (dieser Teil des Fotos liegt nur auf der Vorderseite), `rock` (Saum, der als Ganzes mitgeht), `fest` (Gelenke im Raum statt auf dem Foto), `beine` (Spinnenbeine von selbst finden), `scheibe` (starres Rad, vom Körper gelöst), `drehung` und `flucht` (aus welchem Blick das Foto aufgenommen ist).

## Von der Tinte befallen (Stil der neuen Gegner, Wahl des Auftraggebers)
Echtes Foto eines Wesens, ein Teil des Körpers ist zur flachen schwarzweißen Tuschezeichnung geworden. Torfmann, Tintenhirsch, Galgenrabe, Alraune und Weidenkerl entstehen wie oben aus einem Foto, dazu:
- Freistellen mit `tinte_frei.py`: Tintenadern, die in die Luft ragen, fallen weg, sonst formt die 3D-KI Lappen daraus.
- `tinte` in `aus_foto.json` (Vielecke in Bildpunkten des Fotos) sagt, was gezeichnet ist. `aus_foto.py` macht daraus `_tinte.png`, nimmt dort die Farbe heraus und deckelt das Weiß (`papier`): Es darf im Dunkeln nie heller sein als der Held. `fotofigur.py` richtet die Flächen dort zur Kamera, so bleiben sie flach und bekommen keinen Glanz.
- Was eine Figur in Händen hält, gehört nicht in die Form: Es wird aus dem Foto genommen und mit `dinge_frei.py` einzeln freigestellt, `ding.py` führt es als flache, gewölbte Karte (`Ding`: Lage in Achsen der Kamera, `griff` nennt, wo die Hände zufassen, `Fahne` weht hinterher). So reißt es beim Drehen nicht ab und kann wegfallen. Hält er es nur in einer Hand, nimm `AnHand`: Es folgt dem Arm, die Haltung nennt nur den Winkel, so passt es immer in die Hand (Haken, Federkiele, Waagschalen).
- `los` in `aus_foto.json`: zwei Gruppen von Knochen, die nur aneinanderliegen (Klauenarm auf der Armlehne). Was sie verbindet, fällt weg, sonst ziehen sie sich wie ein Tuch. Trifft der Strahl eines Gelenks das falsche Teil (Hand vor dem Sitz), hilft `fest`: Meter der Figur, z ab Boden, x und y ab dem ersten Gelenk.
- Reparaturen in `aus_foto.json`: `flicken` schließt Löcher, die `los` und `zu` hinterlassen, und wirft Krümel weg. `deckel` legt einen Flicken über ein Loch (Kasten in Bildpunkten des Fotos). `rohr` ergänzt einen Unterarm, den die 3D-KI weggelassen hat. `blass` nimmt grau gewordene Flächen an der Seite zurück auf Knochenfarbe. `los` trennt bei Menschen mit Mantel oder Schürze am besten gleich beide Arme vom Rumpf.
- `figur(..., boden=True)` hält Stoff beim Fallen über dem Boden. `karte(..., glut=(r, g, b, Stärke))` in `ding.py` lässt ein Gerät leuchten (Laterne). Die Geräte der acht älteren Gegner schneidet `dinge_frei4.py` aus, im Arbeitsordner starten. Waffen beim Einschlag auf Höhe des Helden halten, den Kopf eher heben als senken, sonst verdeckt der Hut das Gesicht.
- `druck`: drückt zurück, was die Form zu weit vorstehen lässt (Nase unter der Kapuze): Bildpunkt, Umkreis, Tiefe. `haar`: Strähnen für den Hinterkopf, den das Foto nicht zeigt, sonst wirkt er wie eine glatte Kappe: Bildpunkt der Kopfmitte, Umkreis, Farbe.
- Offene Flügel (Galgenrabe, Hofgans): `fluegel.py` schneidet sie aus dem Posenblatt, `offene_fluegel()` und `schlage()` in `galgenrabe.py` bewegen sie.
- `vorne: 90` für Tiere, die auf dem Foto von der Seite zu sehen sind: Danach zeigt die Nase wie bei allen anderen nach -y, gedreht wird in `<name>.py` auf etwa -74 Grad, damit sie nach links schauen.
- Reihe `s` (Scharren, nur der Hirsch) ist eine Schleife wie die Ruhe, das Spiel spielt sie über `film` am `Actor` ab.
- Haltungen folgen den Posenblättern des Auftraggebers (`gemini-paket/ideen-wip/<name>_posen.jpg`: Ausholen, Schlag, Treffer, Tod). Vergleichen, bevor jemand sie ändert.
- Offene Flügel des Galgenraben: Der angelegte Flügel aus dem Foto lässt sich nicht aufklappen, er zerknittert. Deshalb schneidet `fluegel.py <galgenrabe_posen.jpg> <werk>/form` die offenen aus dem Posenblatt, `galgenrabe.py` hängt sie als gewölbte Flächen an die Schulter (`offen` 0 bis 1). Muster für jedes weitere Wesen mit Flügeln.
- Starkes Einknicken (Hirsch geht auf die Knie): Der IK-Löser findet es nur, wenn Elle und Röhre schon vorgebeugt sind.
