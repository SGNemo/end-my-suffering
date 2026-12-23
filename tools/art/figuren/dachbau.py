"""Daecher des Scherbenschlosses in eigenen Atlas: python dachbau.py ../../../assets umg
Ergebnis: dumg_* (Kulissen), boden_dach_* (danach boden_foto.py fuer den echten Schiefer) und atlas.json. Eigene Gegner gibt es nicht."""
import dachraum, schlossbau as S
S.F, S.U, S.FIG = dachraum, dachraum, {}
if __name__ == '__main__': S.bau('d', 'dach', dachraum.boden_dach)
