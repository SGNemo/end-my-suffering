"""Packt die Kulissen des Gangs (Kampf gegen Blaubart): python gangbau.py ../../../assets umg
Ergebnis: gumg_* und atlas.json. Der Boden bleibt der des Schlosses, gebaut wird hier keiner."""
import sys; import gangraum as G, schlossbau as S
S.U = G; S.FIG = {}
if __name__ == '__main__': S.bau('g', None)
