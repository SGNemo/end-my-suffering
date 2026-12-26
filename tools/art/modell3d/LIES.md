# Eine Zeichnung wird ein echtes 3D-Modell

Vorlage ist ein Drehblatt: dieselbe Figur viermal nebeneinander (vorn, von links, hinten, von rechts), Arme leicht abgespreizt, leere Hände, einfarbiger grauer Grund. Mehr braucht es nicht, kein Abo und keine Grafikkarte.

1. Einrichten: Python-Umgebung mit `torch` (CPU), `transformers`, `diffusers==0.36.0`, `einops`, `jaxtyping`, `safetensors`, `trimesh`, `numba`, `xatlas`, `fast-simplification`, `scikit-image`, `scipy`, `opencv-python-headless`, `pillow`. Danach `WERK=<ordner> bash holen.sh` (Modell TripoSG, MIT, etwa 5 GB von huggingface.co). Die mitgelieferte Freistellung (RMBG) und `diso` nicht benutzen, beide sind nicht für kommerzielle Spiele frei.
2. Form: `WERK=<ordner> python formen.py <vorderansicht.png> form.npy` (etwa 3 Minuten), dann `WERK=<ordner> python entfalten.py form.npy roh.glb 9` (etwa 4 Minuten). Gefällt die Form nicht, andere Saat als dritte Zahl.
3. Figur: `<figur>.json` nach dem Muster `graeber.json` (Mitte jeder Ansicht im Blatt, Gelenke in Metern, Umhang), dann `python bauen.py <figur>.json roh.glb <ordner mit drehblatt> ../../../assets/modell_<figur>.glb 32000` (etwa eine Minute): legt die Form auf die Umrisse, trennt Umhang, Schurz und Beine, bindet sie an die Knochen und malt die Zeichnung auf.
4. Prüfen: `python ansehen.py <figur>.glb bild.png`, dann `MODELL3D=1 node tools/held.mjs bild.png stand|bogen|treff|drehung schaufel` und `MODELL3D=1 HELD=grab node tools/film.mjs …`.

Im Spiel zeichnet `src/game/modell3d.ts`. Die Hände kommen vom Grundmodell, damit sie greifen können.
