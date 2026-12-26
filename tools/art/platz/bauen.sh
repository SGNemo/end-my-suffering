#!/bin/sh
# WERK=<arbeitsordner> tools/art/platz/bauen.sh <ort> [auflösung 0.3..1] [proben]
# Rechnet einen fotorealistischen Kampfplatz und legt ihn als assets/platz_<ort>_* ins Spiel. Einmal vorher im Arbeitsordner: python3 <repo>/tools/art/platz/holen.py (lädt Modelle und Fotos von Poly Haven).
set -e; H=$(cd "$(dirname "$0")" && pwd); A=$H/../../../assets; export WERK; cd "$WERK"; mkdir -p aus pak
case $1 in wald) N=.8 E=1;; moor) N=.9 E=1;; teich) N=.38 E=1;; stadt) N=.7 E=1;; dach) N=.35 E=1;; lebkuchen) N=.6 E=1;; schloss|hoehle) N=0 E=.5;; *) N=0 E=1;; esac
[ "$1" != schloss ] || [ -f tex/glas.png ] || python3 "$H/glasbild.py" "$WERK"
[ "$1" != theater ] || [ -f tex/kulisse.png ] || python3 "$H/kulisse.py" tex/kulisse.png
[ "$1" != gang ] || [ -f tex/teppich.jpg ] || python3 "$H/teppich.py" tex/teppich.jpg
python3 -I "$H/$1.py" "$H" "${2:-1}" "${3:-9}" && python3 -I "$H/packen.py" "$WERK" "$1" "$WERK/pak" $N $E
cp pak/platz_$1_* "$A/"; [ ! -f "aus/$1_flammen.json" ] || cp "aus/$1_flammen.json" "$H/../../../src/game/platzflammen.json"
echo "Übersicht: $WERK/$1.jpg"
