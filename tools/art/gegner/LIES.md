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
for i in 0 1 2; do python3 -I rechne.py $PWD ritter 1 16 alle $i/3 & done; wait   # alles, `FELL=.6` spart Haare
python3 packen.py $WERK ritter ../../../assets
```
Je Figur etwa fünf Minuten auf vier Kernen. Zustände: `r` Ruhe (14, Schleife), `a` Angriff (14, Einschlag bei `EINSCHLAG` in `figures.ts`), `t` Treffer (5), `d` Tod (12).

## Neue Figur
`<name>.py` mit `RAHMEN`, `baue()` und `haltung(z, u, i)`. Bausteine: `mensch.py` (Körper aus Reglern, Kleidung, Röcke), `leute.py` (Waffen, Ranken, Wickel, `rechts()` für Rechtshänder), `vierbein.py` (Tiere mit Fell), `form.py` (Körper aus Formen: Lebkuchen, Gummi, Holz). Haltungen sind Drehungen in Achsen der Figur, Füße Zielpunkte (`z_fuss.*`). Anbauteile in der Ruhelage anbringen, erst danach skalieren und drehen. Helle Kleidung in `DUNKLER` (`packen.py`) dämpfen. Danach in `pakete.ts` dem Ort zuordnen.
